/* Duotri — conta e sincronização na nuvem (Firebase). Carregado por salao.js depois do nuvem.js.
   Offline-first: os jogos continuam lendo/gravando só no localStorage (Salao.store).
   Este módulo espelha essas chaves no Firestore (usuarios/{uid}/kv) quando há conta e internet.
   Login: Firebase Auth (convidado anônimo + link no e-mail); dados pela API REST (Salao.nuvem).
   Sem config.firebase em shared/config.js, fica desligado e nada muda. */
(function(){
  'use strict';
  const S = window.Salao;
  if (!S || S.conta) return;

  const cfg = window.DUOTRI_CONFIG || {};
  const N = S.nuvem;
  const enabled = cfg.contas !== false && !!(N && N.ativo);
  const P = 'salao:', M = 'duotri-sync:';

  // Preferências do aparelho: nunca sobem.
  const LOCAL_ONLY = new Set(['som', 'hub:filtro']);
  // Regras de mesclagem quando o mesmo dado mudou offline em dois aparelhos.
  const COUNTERS = /:(vitorias|derrotas|partidas|titulos|gols|aparos|aberturas)$/; // soma o que cada lado ganhou
  const HIGHER = /:(recorde|torre)$/;                                   // maior vence
  const LOWER = /:melhor$/;                                             // menor vence (tempo, palpites)
  // Chaves de placar publicadas no ranking (placares/{chave}/jogadores/{uid}); iguais às de firestore.rules.
  const RANKEIA = k => /:(recorde|vitorias|titulos|melhor)$/.test(k) || k === '21:saldo';

  const listeners = new Set();
  const st = {
    enabled,
    status: enabled ? 'iniciando' : 'desligado', // desligado | iniciando | ok | sincronizando | offline | erro
    user: null,      // { id, email, anonimo, nome }
    apelido: null,
    ultimaSync: readJ(M + 'ultima', null),
    erro: null,
  };
  let auth = null, running = null, again = false, timer = 0;

  function readJ(k, d){ try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } }
  function writeJ(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
  function parse(s){ try { return JSON.parse(s); } catch(e){ return undefined; } }
  function sortK(v){
    if (Array.isArray(v)) return v.map(sortK);
    if (v && typeof v === 'object'){ const o = {}; Object.keys(v).sort().forEach(k => { o[k] = sortK(v[k]); }); return o; }
    return v;
  }
  // Comparamos sempre a forma canônica (chaves ordenadas).
  const canon = v => JSON.stringify(sortK(v));
  // Horários do Firestore vêm com 0, 3, 6 ou 9 casas: normaliza para 9 e compara como texto.
  const tsNorm = s => String(s || '').replace(/(?:\.(\d{1,9}))?Z$/, (_, f) => '.' + (f || '').padEnd(9, '0') + 'Z');
  const tsMs = s => Date.parse(String(s || '').replace(/(\.\d{3})\d+/, '$1')) || 0;
  const padrao = uid => 'Jogador ' + String(uid).slice(0, 4).toUpperCase();

  /** Chaves sincronizáveis do aparelho, em forma canônica. */
  function snapshot(){
    const out = {};
    try {
      for (let i = 0; i < localStorage.length; i++){
        const k = localStorage.key(i);
        if (!k || !k.startsWith(P)) continue;
        const key = k.slice(P.length);
        if (LOCAL_ONLY.has(key)) continue;
        const v = parse(localStorage.getItem(k));
        if (v !== undefined) out[key] = canon(v);
      }
    } catch(e){}
    return out;
  }
  function writeLocal(key, canonStr){ try { localStorage.setItem(P + key, canonStr); } catch(e){} }

  function pendentes(){
    if (!st.user) return 0;
    const base = readJ(M + 'base:' + st.user.id, {}), local = snapshot();
    return Object.keys(local).filter(k => local[k] !== base[k]).length;
  }

  const C = {};
  C.state = () => Object.assign({}, st, { pendentes: pendentes(), online: navigator.onLine });
  C.onChange = function(fn){ listeners.add(fn); return () => listeners.delete(fn); };
  function emit(patch){
    Object.assign(st, patch || {});
    const s = C.state();
    listeners.forEach(fn => { try { fn(s); } catch(e){} });
  }

  function merge(key, l, r, b, lt, rt){
    const num = x => typeof x === 'number' && isFinite(x);
    if (num(l) && num(r)){
      if (COUNTERS.test(key)) return r + Math.max(0, l - (num(b) ? b : 0));
      if (HIGHER.test(key)) return Math.max(l, r);
      if (LOWER.test(key)) return l && r ? Math.min(l, r) : (l || r);
    }
    if (key === 'recentes' && Array.isArray(l) && Array.isArray(r)){
      const [a, z] = lt >= rt ? [l, r] : [r, l];
      return Array.from(new Set(a.concat(z))).slice(0, 8);
    }
    return lt >= rt ? l : r; // o mais recente vence
  }

  const token = () => auth.currentUser.getIdToken();

  /** Gravação do placar público de uma chave (ou null se ela não entra no ranking). */
  function placar(uid, key, v, apelido){
    if (!RANKEIA(key) || typeof v !== 'number' || !isFinite(v) || v <= 0) return null;
    return N.escrita('placares/' + N.id(key) + '/jogadores/' + uid, { apelido: apelido || padrao(uid), valor: v }, { agora: ['atualizado'] });
  }
  async function gravarTudo(escritas, tk){
    for (let i = 0; i < escritas.length; i += 400) await N.gravar(escritas.slice(i, i + 400), tk);
  }

  async function syncOnce(){
    const uid = st.user.id, tk = await token();
    const baseK = M + 'base:' + uid, curK = M + 'cursor:' + uid;
    const base = readJ(baseK, {}), ts = readJ(M + 'ts', {});
    let cur = readJ(curK, null);

    // 1) Puxa o que mudou na nuvem desde a última vez (horário do servidor como cursor).
    const q = {
      from: [{ collectionId: 'kv' }],
      orderBy: [{ field: { fieldPath: 'atualizado' }, direction: 'ASCENDING' }],
      limit: 1000,
    };
    if (cur) q.where = { fieldFilter: { field: { fieldPath: 'atualizado' }, op: 'GREATER_THAN', value: { timestampValue: cur } } };
    const data = await N.consultar('usuarios/' + uid, q, tk);

    const local = snapshot();
    let mudou = false;
    for (const row of data){
      const k = row.dados.k, at = tsNorm(row.dados.atualizado);
      if (at && (!cur || at > cur)) cur = at;
      if (typeof k !== 'string' || LOCAL_ONLY.has(k)) continue;
      const rv = parse(row.dados.v);
      if (rv === undefined) continue;
      const rs = canon(rv), ls = local[k], bs = base[k];
      if (ls === rs || rs === bs){ base[k] = rs; continue; } // igual, ou a nuvem não mudou desde a base
      if (ls === undefined || ls === bs){ // só a nuvem mudou
        writeLocal(k, rs); local[k] = rs; base[k] = rs; mudou = true; continue;
      }
      // Os dois lados mudaram: mescla e o resultado sobe no passo 2.
      const m = canon(merge(k, parse(ls), rv, bs === undefined ? undefined : parse(bs), ts[k] || 0, tsMs(row.dados.atualizado)));
      base[k] = rs;
      if (m !== ls){ writeLocal(k, m); local[k] = m; mudou = true; }
    }
    // Grava a base antes de enviar: se o envio falhar, a mesclagem não é repetida.
    writeJ(baseK, base); writeJ(curK, cur);
    if (mudou){ try { window.dispatchEvent(new CustomEvent('duotri:dados')); } catch(e){} }

    // 2) Envia o que mudou no aparelho (e o placar público das chaves de ranking).
    const keys = Object.keys(local).filter(k => local[k] !== base[k]);
    if (keys.length){
      const escritas = [];
      keys.forEach(k => {
        escritas.push(N.escrita('usuarios/' + uid + '/kv/' + N.id(k), { k, v: local[k] }, { agora: ['atualizado'] }));
        const p = placar(uid, k, parse(local[k]), st.apelido);
        if (p) escritas.push(p);
      });
      await gravarTudo(escritas, tk);
      keys.forEach(k => { base[k] = local[k]; });
      writeJ(baseK, base);
    }
  }

  /** Sincroniza agora (no máximo uma por vez; pedidos durante a execução viram mais uma rodada). */
  C.sync = function(){
    if (!auth || !st.user) return Promise.resolve(false);
    if (!navigator.onLine){ emit({ status: 'offline' }); return Promise.resolve(false); }
    if (running){ again = true; return running; }
    emit({ status: 'sincronizando' });
    running = syncOnce().then(() => {
      const t = Date.now(); writeJ(M + 'ultima', t);
      emit({ status: 'ok', ultimaSync: t, erro: null });
      return true;
    }, err => {
      emit({ status: navigator.onLine ? 'erro' : 'offline', erro: msg(err) });
      return false;
    }).finally(() => {
      running = null;
      if (again){ again = false; C.sync(); }
    });
    return running;
  };
  function agendar(ms){ clearTimeout(timer); timer = setTimeout(C.sync, ms == null ? 2500 : ms); }

  // Toda gravação dos jogos passa por aqui: carimba o horário e agenda o envio.
  const rawSet = S.store.set;
  S.store.set = function(k, v){
    rawSet.call(S.store, k, v);
    if (LOCAL_ONLY.has(k)) return;
    const ts = readJ(M + 'ts', {}); ts[k] = Date.now(); writeJ(M + 'ts', ts);
    if (st.user){ emit(); agendar(); }
  };

  function msg(e){
    const code = (e && e.code) || '';
    const m = (e && e.message) || String(e || 'Erro desconhecido');
    if (code === 'rede' || code === 'auth/network-request-failed' || /fetch|network|Failed to/i.test(m)) return 'Sem conexão com o servidor.';
    if (code === 'auth/too-many-requests' || code === 'RESOURCE_EXHAUSTED') return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
    if (code === 'auth/invalid-action-code' || code === 'auth/expired-action-code') return 'Link inválido ou expirado. Peça outro.';
    if (code === 'auth/invalid-email') return 'E-mail inválido.';
    if (code === 'auth/admin-restricted-operation' || code === 'auth/operation-not-allowed') return 'Esse tipo de login está desativado no Firebase (Authentication → Sign-in method).';
    if (code === 'auth/unauthorized-continue-uri' || code === 'auth/unauthorized-domain') return 'Domínio do site não autorizado no Firebase (Authentication → Settings → Authorized domains).';
    if (code === 'PERMISSION_DENIED') return 'Sem permissão no banco: publique as regras de firebase/firestore.rules.';
    return m;
  }
  function exigir(){ if (!auth) throw new Error(enabled ? 'Conta ainda carregando. Tente de novo.' : 'Contas não configuradas.'); }
  // Volta para o dashboard (pasta acima de shared/).
  const inicio = () => new URL('../', S.base || location.href).href;

  function setUser(u){
    const prev = st.user && st.user.id;
    const user = u ? { id: u.uid, email: u.email || null, anonimo: !!u.isAnonymous, nome: u.displayName || null } : null;
    emit({ user, apelido: user && prev === user.id ? st.apelido : null, status: user ? (navigator.onLine ? 'ok' : 'offline') : 'ok' });
    if (user && !user.anonimo){ try { localStorage.removeItem(M + 'semAnonimo'); } catch(e){} }
    if (user && prev !== user.id) carregarPerfil(u).then(() => C.sync());
  }
  /** Lê o apelido; na primeira vez cria o perfil (nome da conta ou "Jogador XXXX"). */
  async function carregarPerfil(u){
    const uid = u.uid;
    try {
      const tk = await token();
      const p = await N.ler('perfis/' + uid, tk);
      if (st.user && st.user.id !== uid) return;
      if (p && p.apelido){ emit({ apelido: p.apelido }); return; }
      let nome = String(u.displayName || '').trim().slice(0, 24);
      if (nome.length < 2) nome = padrao(uid);
      await N.gravar([N.escrita('perfis/' + uid, { apelido: nome })], tk);
      if (st.user && st.user.id === uid) emit({ apelido: nome });
    } catch(e){}
  }

  /* ---------------- Login por link no e-mail ---------------- */
  function limparUrl(){
    try {
      const u = new URL(location.href);
      ['apiKey', 'oobCode', 'mode', 'continueUrl', 'lang', 'tenantId'].forEach(p => u.searchParams.delete(p));
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch(e){}
  }
  /** Ao abrir o link do e-mail: entra (convidado vira conta, mantendo o progresso) ou troca de conta. */
  async function concluirLink(){
    const href = location.href;
    if (!auth.isSignInWithEmailLink(href)) return;
    let email = readJ(M + 'email', null);
    if (!email) email = window.prompt('Confirme o e-mail usado para entrar no Duotri:') || '';
    limparUrl();
    if (!email) return;
    try {
      const atual = auth.currentUser;
      if (atual && atual.isAnonymous){
        const cred = window.firebase.auth.EmailAuthProvider.credentialWithLink(email, href);
        try {
          await atual.linkWithCredential(cred);
          await atual.reload();
          setUser(auth.currentUser);
        } catch(e){
          if (!/credential-already-in-use|email-already-in-use|provider-already-linked/.test(e.code || '')) throw e;
          await auth.signInWithEmailLink(email, href); // e-mail já tem conta: entra nela
        }
      } else {
        await auth.signInWithEmailLink(email, href);
      }
      try { localStorage.removeItem(M + 'email'); } catch(e){}
    } catch(e){
      emit({ erro: msg(e) });
    }
  }

  /* ---------------- API pública ---------------- */
  /** Envia um e-mail com o link de entrada (abra no mesmo aparelho/navegador). */
  C.enviarLink = async function(email){
    exigir();
    email = String(email).trim();
    try {
      await auth.sendSignInLinkToEmail(email, { url: inicio(), handleCodeInApp: true });
    } catch(e){ throw new Error(msg(e)); }
    writeJ(M + 'email', email);
    emit({ erro: null });
  };
  C.sair = async function(){
    exigir();
    writeJ(M + 'semAnonimo', true); // depois de sair, não cria convidado sozinho
    try { await auth.signOut(); } catch(e){ throw new Error(msg(e)); }
  };
  C.definirApelido = async function(nome){
    exigir();
    nome = String(nome || '').trim().slice(0, 24);
    if (nome.length < 2) throw new Error('O apelido precisa de pelo menos 2 letras.');
    const uid = st.user.id;
    const escritas = [N.escrita('perfis/' + uid, { apelido: nome })];
    // Atualiza o nome nos placares que já estão no ranking.
    const local = snapshot();
    Object.keys(local).forEach(k => { const p = placar(uid, k, parse(local[k]), nome); if (p) escritas.push(p); });
    try { await gravarTudo(escritas, await token()); } catch(e){ throw new Error(msg(e)); }
    emit({ apelido: nome });
  };
  /** Ranking de uma chave do Salao.store (ex.: 'pinball:recorde'): top N e, se fora dele, a posição de quem pergunta. */
  C.ranking = async function(key, limite){
    exigir();
    if (st.user) await C.sync(); // envia o próprio placar antes de ler
    limite = Math.min(Math.max(limite || 10, 1), 50);
    const menor = LOWER.test(key);
    const pai = 'placares/' + N.id(key);
    const de = [{ collectionId: 'jogadores' }];
    try {
      const top = await N.consultar(pai, { from: de, orderBy: [{ field: { fieldPath: 'valor' }, direction: menor ? 'ASCENDING' : 'DESCENDING' }], limit: limite });
      const uid = st.user && st.user.id;
      const rows = top.map((d, i) => ({ posicao: i + 1, apelido: d.dados.apelido, valor: d.dados.valor, eu: d.id === uid }));
      if (uid && !rows.some(r => r.eu)){
        const meu = await N.ler(pai + '/jogadores/' + uid);
        if (meu && meu.valor > 0){
          const antes = await N.contar(pai, {
            from: de,
            where: { fieldFilter: { field: { fieldPath: 'valor' }, op: menor ? 'LESS_THAN' : 'GREATER_THAN', value: N.enc(meu.valor) } },
          });
          rows.push({ posicao: antes + 1, apelido: meu.apelido, valor: meu.valor, eu: true });
        }
      }
      return rows;
    } catch(e){ throw new Error(msg(e)); }
  };

  S.conta = C;

  async function init(){
    await S.loadScript('vendor/firebase-app-compat.js');
    await S.loadScript('vendor/firebase-auth-compat.js');
    const fb = window.firebase;
    const app = fb.apps.length ? fb.app() : fb.initializeApp(cfg.firebase);
    auth = app.auth();
    auth.useDeviceLanguage();
    // Espera a sessão salva ser restaurada antes de decidir o que fazer.
    await new Promise(ok => { const off = auth.onAuthStateChanged(() => { off(); ok(); }); });
    await concluirLink();
    auth.onAuthStateChanged(u => setUser(u));
    if (!auth.currentUser){
      emit({ status: navigator.onLine ? 'ok' : 'offline' });
      if (cfg.anonymous !== false && navigator.onLine && !readJ(M + 'semAnonimo', false)){
        try { await auth.signInAnonymously(); } catch(e){ emit({ erro: msg(e) }); }
      }
    }
  }

  if (enabled){
    window.addEventListener('online', () => { emit({ status: 'ok' }); C.sync(); });
    window.addEventListener('offline', () => emit({ status: 'offline' }));
    document.addEventListener('visibilitychange', () => { if (st.user) agendar(document.hidden ? 0 : 500); });
    init().catch(e => emit({ status: navigator.onLine ? 'erro' : 'offline', erro: msg(e) }));
  }
  try { window.dispatchEvent(new CustomEvent('duotri:conta')); } catch(e){}
})();
