/* Miolim — conta e sincronização na nuvem (Firebase). Carregado por salao.js depois do nuvem.js.
   Offline-first: os jogos continuam lendo/gravando só no localStorage (Salao.store).
   Este módulo espelha essas chaves no Firestore (usuarios/{uid}/kv) quando há conta e internet.
   Login: Firebase Auth (link no e-mail ou conta Google); dados pela API REST (Salao.nuvem).
   Sem login, o jogador é convidado: escolhe um apelido (só neste navegador), joga normalmente
   e não entra no ranking. Ranking e sincronização são só para quem entra com uma conta.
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
  const COUNTERS = /:(vitorias|derrotas|partidas|titulos|gols|aparos|aberturas|acertos)$/; // soma o que cada lado ganhou
  const HIGHER = /:(recorde|torre)$/;                                   // maior vence
  const LOWER = /:melhor$/;                                             // menor vence (tempo, palpites)
  // Chaves de placar publicadas no ranking (placares/{chave}/jogadores/{uid}); iguais às de firestore.rules.
  const RANKEIA = k => /:(recorde|vitorias|titulos|melhor)$/.test(k) || k === '21:saldo';

  const listeners = new Set();
  const st = {
    enabled,
    status: enabled ? 'iniciando' : 'desligado', // desligado | iniciando | ok | sincronizando | offline | erro
    user: null,      // { id, email, anonimo, nome, provedor, criado, ultimoLogin }
    apelido: null,   // apelido da conta (ranking) ou, sem login, o do convidado
    convidado: null, // apelido do convidado neste navegador (sem login; fora do ranking)
    teste: null,     // testador: { status: nenhum | pendente | aprovado | recusado, inscricao, resposta, desde, pedidos }; null = ainda não lido
    ban: null,       // conta banida: { motivo, ate (ms; 0 = permanente), desde }
    passaporte: undefined, // número do passaporte da conta; null = ainda não tem; undefined = ainda não lido
    ultimaSync: readJ(M + 'ultima', null),
    erro: null,
  };
  let auth = null, running = null, again = false, timer = 0, excluindo = false;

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
  // Apelido exibido no cabeçalho dos jogos (salao.js): o da conta, ou o do convidado.
  const APELIDO = 'duotri-apelido';
  const lerConvidado = () => { try { return String(localStorage.getItem(APELIDO) || '').trim().slice(0, 24) || null; } catch(e){ return null; } };
  C.state = () => Object.assign({}, st, { pendentes: pendentes(), online: navigator.onLine, convidado: st.user ? null : lerConvidado() });
  C.onChange = function(fn){ listeners.add(fn); return () => listeners.delete(fn); };
  function emit(patch){
    Object.assign(st, patch || {});
    if (patch && patch.apelido){ try { localStorage.setItem(APELIDO, patch.apelido); } catch(e){} }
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

  /** Gravação do placar público de uma chave (ou null se ela não entra no ranking).
      Só contas de verdade (Google ou e-mail) entram no ranking; convidado nunca. */
  function placar(uid, key, v, apelido){
    if (!st.user || st.user.anonimo) return null;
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
      // Progresso de jogo aberto nesta página (Salao.progresso): traz o da conta e o jogo pergunta qual fica.
      if (S.progressoChaves && S.progressoChaves.has(k)){
        S.progressoConflitos && S.progressoConflitos.add(k);
        writeLocal(k, rs); local[k] = rs; base[k] = rs; mudou = true; continue;
      }
      // Os dois lados mudaram: mescla e o resultado sobe no passo 2.
      const m =canon(merge(k, parse(ls), rv, bs === undefined ? undefined : parse(bs), ts[k] || 0, tsMs(row.dados.atualizado)));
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
    if (!auth || !st.user || excluindo || st.ban) return Promise.resolve(false); // banida: o progresso fica no aparelho
    if (!navigator.onLine){ emit({ status: 'offline' }); return Promise.resolve(false); }
    if (running){ again = true; return running; }
    emit({ status: 'sincronizando' });
    running = syncOnce().then(() => {
      const t = Date.now(); writeJ(M + 'ultima', t);
      emit({ status: 'ok', ultimaSync: t, erro: null });
      return true;
    }, err => {
      emit({ status: navigator.onLine ? 'erro' : 'offline', erro: msg(err) });
      if (err && err.code === 'PERMISSION_DENIED') lerBan(true); // recusado pelas regras: pode ter acabado de ser banida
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
    if (code === 'auth/popup-blocked') return 'O navegador bloqueou a janela do Google. Libere pop-ups para este site e tente de novo.';
    if (code === 'auth/account-exists-with-different-credential') return 'Este e-mail já tem conta no Miolim. Entre pelo link no e-mail.';
    if (code === 'auth/web-storage-unsupported' || code === 'auth/operation-not-supported-in-this-environment') return 'Este navegador não permite entrar com Google. Use o link no e-mail.';
    if (code === 'auth/admin-restricted-operation' || code === 'auth/operation-not-allowed') return 'Esse tipo de login está desativado no Firebase (Authentication → Sign-in method).';
    if (code === 'auth/unauthorized-continue-uri' || code === 'auth/unauthorized-domain') return 'Domínio do site não autorizado no Firebase (Authentication → Settings → Authorized domains).';
    if (code === 'PERMISSION_DENIED' && st.ban) return 'Sua conta está suspensa.';
    if (code === 'PERMISSION_DENIED') return 'Sem permissão no banco: publique as regras de firebase/firestore.rules.';
    return m;
  }
  function exigir(){ if (!auth) throw new Error(enabled ? 'Conta ainda carregando. Tente de novo.' : 'Contas não configuradas.'); }
  // Volta para o dashboard (pasta acima de shared/).
  const inicio = () => new URL('../', S.base || location.href).href;

  function provedor(u){
    const ids = (u.providerData || []).map(p => p && p.providerId);
    return ids.includes('google.com') ? 'google' : ids.includes('password') || ids.includes('emailLink') || u.email ? 'email' : null;
  }
  function setUser(u){
    // Convidado anônimo de versões antigas: não é mais conta (ver retirarAnonimo).
    if (u && u.isAnonymous){ retirarAnonimo(u); u = null; }
    const prev = st.user && st.user.id;
    const meta = (u && u.metadata) || {};
    const user = u ? {
      id: u.uid, email: u.email || null, anonimo: false, nome: u.displayName || null,
      provedor: provedor(u),
      criado: Date.parse(meta.creationTime || '') || null,
      ultimoLogin: Date.parse(meta.lastSignInTime || '') || null,
    } : null;
    emit({ user, apelido: user && prev === user.id ? st.apelido : null, teste: user && prev === user.id ? st.teste : null, ban: user && prev === user.id ? st.ban : null, passaporte: user && prev === user.id ? st.passaporte : undefined, status: user ? (navigator.onLine ? 'ok' : 'offline') : 'ok' });
    aplicarBan();
    if (user && prev !== user.id) (perfilLido = Promise.all([carregarPerfil(u), lerBan(true)])).then(() => { carregarTeste(u.uid); C.sync(); marcarPresenca(); carregarPassaporte(u.uid); });
    if (!user) marcarTestador(null);
  }
  /** Antes só havia ranking para convidados anônimos; agora não: tira os placares dele do ranking e sai.
      O progresso continua no aparelho (localStorage) e sobe para a conta quando o jogador entrar. */
  let retirando = null;
  function retirarAnonimo(u){
    if (retirando) return retirando;
    retirando = (async () => {
      try {
        const tk = await u.getIdToken(), local = snapshot();
        const apagar = Object.keys(local).filter(RANKEIA).map(k => N.apagar('placares/' + N.id(k) + '/jogadores/' + u.uid));
        if (apagar.length) await gravarTudo(apagar, tk);
      } catch(e){}
      try { await auth.signOut(); } catch(e){}
      retirando = null;
    })();
    return retirando;
  }
  /** Lê o apelido; na primeira vez cria o perfil (nome da conta ou "Jogador XXXX"). */
  async function carregarPerfil(u){
    const uid = u.uid;
    try {
      const tk = await token();
      const p = await N.ler('perfis/' + uid, tk);
      if (st.user && st.user.id !== uid) return;
      if (p && p.apelido){ emit({ apelido: p.apelido }); return; }
      // O apelido já escolhido neste navegador; senão, só o primeiro nome da conta
      // (o ranking é público; o nome completo da conta Google nunca vai para lá).
      let nome = '';
      try { nome = String(localStorage.getItem(APELIDO) || '').trim().slice(0, 24); } catch(e){}
      if (nome.length < 2) nome = String(u.displayName || '').trim().split(/\s+/)[0].slice(0, 24);
      if (nome.length < 2) nome = padrao(uid);
      await N.gravar([N.escrita('perfis/' + uid, { apelido: nome })], tk);
      if (st.user && st.user.id === uid) emit({ apelido: nome });
    } catch(e){}
  }

  /* ---------------- Passaporte ----------------
     Número de 8 algarismos de cada conta, gerado sozinho no login: passaportes/{numero} = { uid, apelido, criado } e
     passaporte_de/{uid} = { numero, criado }, sempre gravados juntos (as regras conferem). É o número do celular da
     Miolim City (lib/cidade/celular.ts). O perfil mostra e troca; trocar apaga o antigo, que para de funcionar.
     O número lido fica no aparelho, para não consultar o banco a cada página aberta. */
  const PASSAPORTE = M + 'passaporte:';
  const sorteia = () => { const a = crypto.getRandomValues(new Uint32Array(1))[0]; return String(10000000 + (a % 90000000)); };
  function guardarPassaporte(uid, numero){
    if (excluindo || !st.user || st.user.id !== uid) return;
    writeJ(PASSAPORTE + uid, numero);
    emit({ passaporte: numero });
  }
  async function lerPassaporte(uid, tk){ const d = await N.ler('passaporte_de/' + uid, tk); return (d && d.numero) || null; }
  /** Grava um número novo no lugar de `antigo` (null = primeiro). Número já usado por outra conta: sorteia de novo. */
  async function novoPassaporte(uid, antigo, tk){
    for (let i = 0; ; i++){
      const numero = sorteia();
      const cria = N.escrita('passaportes/' + numero, { uid, apelido: st.apelido }, { agora: ['criado'] });
      const meu = N.escrita('passaporte_de/' + uid, { numero }, { agora: ['criado'] });
      cria.currentDocument = { exists: false };
      meu.currentDocument = { exists: !!antigo };
      try {
        await N.gravar((antigo ? [N.apagar('passaportes/' + antigo)] : []).concat(cria, meu), tk);
        return numero;
      } catch(e){
        if (i >= 2 || !/ALREADY_EXISTS|FAILED_PRECONDITION|PERMISSION_DENIED|NOT_FOUND|ABORTED/.test((e && e.code) || '')) throw e;
        const agora = await lerPassaporte(uid, tk); // outra aba ou aparelho pode ter gerado agora mesmo
        if (agora && !antigo) return agora;
        antigo = agora;
      }
    }
  }
  let passando = null;
  let perfilLido = Promise.resolve(); // o apelido precisa estar lido antes de gerar
  /** Lê o número da conta e gera se ela ainda não tem. `forcar` confere no banco, mesmo com o número guardado aqui. */
  function carregarPassaporte(uid, forcar){
    if (passando) return passando;
    const c = readJ(PASSAPORTE + uid, null);
    if (c && !forcar){ guardarPassaporte(uid, c); return Promise.resolve(); }
    passando = (async () => {
      try {
        const tk = await token();
        let numero = await lerPassaporte(uid, tk);
        if (!numero && st.apelido && !st.ban && !excluindo) numero = await novoPassaporte(uid, null, tk);
        else if (numero && forcar && st.apelido) await apelidoNoPassaporte(uid, numero, tk);
        guardarPassaporte(uid, numero);
      } catch(e){
        // Sem internet fica o que já se sabia; regras ainda não publicadas: sem número (o perfil oferece gerar).
        if (st.passaporte === undefined && e && e.code === 'PERMISSION_DENIED') guardarPassaporte(uid, null);
      } finally { passando = null; }
    })();
    return passando;
  }
  /** O apelido que aparece para quem procura o número acompanha o do perfil. */
  async function apelidoNoPassaporte(uid, numero, tk){
    const d = await N.ler('passaportes/' + numero, tk);
    if (d && d.uid === uid && d.apelido !== st.apelido) await N.gravar([N.escrita('passaportes/' + numero, { apelido: st.apelido }, { mesclar: true })], tk);
  }
  C.passaporte = {
    /** Confere o número no banco (ex.: ao abrir o perfil ou a cidade). */
    async atualizar(){
      await perfilLido;
      if (st.user && navigator.onLine) await carregarPassaporte(st.user.id, true);
    },
    /** Gera o número ou, se já houver, troca por outro (o antigo deixa de funcionar). */
    async gerar(){
      exigirConta();
      await perfilLido;
      if (passando) await passando;
      const uid = st.user.id;
      try {
        if (!st.apelido) await carregarPerfil(auth.currentUser);
        const tk = await token();
        guardarPassaporte(uid, await novoPassaporte(uid, await lerPassaporte(uid, tk), tk));
      } catch(e){ throw new Error(msg(e)); }
      return st.passaporte;
    },
  };

  /* ---------------- Cadastro e presença ----------------
     cadastros/{uid}: quem tem conta e quando foi visto (aba "Usuários" do painel admin; só o dono e admins leem).
     Com a página visível, renova "visto" a cada 3 min (uma vez por navegador, não por aba); o painel considera
     online quem foi visto há menos de 5 min (ONLINE_MS em lib/plataforma.ts). Sair da conta marca offline na hora. */
  const VISTO = M + 'visto:', VISTO_MS = 3 * 60000;
  let presenca = null, saindo = false;
  function marcarPresenca(forcar){
    if (!auth || !st.user || excluindo || saindo || presenca || document.hidden || !navigator.onLine) return;
    const u = st.user;
    if (!forcar && Math.abs(Date.now() - readJ(VISTO + u.id, 0)) < VISTO_MS) return;
    const dados = { online: true };
    if (st.apelido) dados.apelido = st.apelido.slice(0, 24);
    if (u.email) dados.email = u.email;
    if (u.provedor) dados.provedor = u.provedor;
    if (u.criado) dados.criado = u.criado;
    presenca = token()
      .then(tk => N.gravar([N.escrita('cadastros/' + u.id, dados, { mesclar: true, agora: ['visto'] })], tk))
      .then(() => writeJ(VISTO + u.id, Date.now()))
      .catch(() => {}) // sem internet ou regras ainda não publicadas: tenta de novo depois
      .finally(() => { presenca = null; });
  }
  async function marcarSaida(){
    if (!st.user || !navigator.onLine) return;
    const uid = st.user.id;
    if (presenca) await presenca;
    if (!readJ(VISTO + uid, 0)) return;
    try {
      await N.gravar([N.escrita('cadastros/' + uid, { online: false }, { mesclar: true, agora: ['visto'] })], await token());
      localStorage.removeItem(VISTO + uid);
    } catch(e){}
  }

  /* ---------------- Banimento ----------------
     banidos/{uid} é gravado pelo admin (aba "Usuários" do painel). As regras do Firestore recusam as gravações da conta
     na hora; aqui fica a tela com o motivo, que cobre toda página (menos o painel admin) até o prazo acabar ou o jogador
     sair da conta, a única ação que ela oferece. A última situação lida fica no aparelho (vale offline e entre abas) e é
     conferida de novo a cada página aberta e a cada 5 min. Revisão e exclusão da conta: pelo e-mail mostrado nela. */
  const BAN = M + 'ban:', BAN_MS = 5 * 60000;
  const CONTATO = 'contato.miolim@gmail.com'; // o mesmo de lib/legal.ts
  const semTelaBan = () => /\/painel_admin(\/|\.html|$)/.test(location.pathname);
  function banLocal(){
    const c = st.user && readJ(BAN + st.user.id, null), b = c && c.ban;
    return b && (!b.ate || b.ate > Date.now()) ? b : null;
  }
  function aplicarBan(){
    const b = banLocal(), tinha = !!st.ban;
    if (JSON.stringify(b) !== JSON.stringify(st.ban)) emit({ ban: b });
    telaBan(b);
    if (tinha && !b && st.user) C.sync(); // acabou o prazo (ou foi desbanida): envia o que ficou no aparelho
  }
  async function lerBan(forcar){
    if (!auth || !st.user || excluindo || !navigator.onLine) return;
    const uid = st.user.id, c = readJ(BAN + uid, null);
    if (!forcar && c && Math.abs(Date.now() - c.em) < BAN_MS) return;
    let ban = (c && c.ban) || null;
    try {
      const d = await N.ler('banidos/' + uid, await token());
      ban = d ? { motivo: String(d.motivo || ''), ate: Number(d.ate) || 0, desde: d.desde || null } : null;
    } catch(e){
      if (!e || e.code !== 'PERMISSION_DENIED') return; // sem internet: tenta de novo depois
    }
    if (excluindo) return;
    writeJ(BAN + uid, { em: Date.now(), ban });
    aplicarBan();
  }
  let telaB = null;
  /* Outro aviso da página (boas-vindas, entrar) que abrir depois não pode ficar por cima; só o do bloqueador (acesso.js) */
  const abrirModal = window.HTMLDialogElement && HTMLDialogElement.prototype.showModal;
  if (abrirModal) HTMLDialogElement.prototype.showModal = function(){
    abrirModal.apply(this, arguments);
    if (telaB && telaB.open && this !== telaB && this.id !== 'duotri-acesso'){ telaB.close(); abrirModal.call(telaB); }
  };
  function telaBan(b){
    if (!b || semTelaBan()){
      if (telaB){ const t = telaB; telaB = null; t.close(); t.remove(); }
      return;
    }
    const chave = b.ate + '|' + b.motivo;
    if (telaB && telaB.dataset.chave === chave) return;
    if (!telaB){
      const t = telaB = document.createElement('dialog');
      t.id = 'duotri-banido'; // o salao.js não deixa as teclas chegarem ao jogo enquanto este id existir
      t.setAttribute('aria-labelledby', 'duotri-banido-tit');
      t.addEventListener('cancel', e => e.preventDefault());
      t.addEventListener('close', () => { if (telaB === t && !t.open) t.showModal(); }); // o segundo Esc fecha mesmo com o cancel barrado
      t.innerHTML = '<style>#duotri-banido{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:16px;border:0;box-sizing:border-box;display:flex;overflow:auto;background:var(--bg);color:var(--ink);font-family:var(--body);line-height:1.5}'
        + '#duotri-banido>div{margin:auto;width:100%;max-width:460px;box-sizing:border-box;padding:26px 22px;border-radius:20px;background:var(--surface);border:1px solid var(--line);text-align:center}'
        + '#duotri-banido h2{margin:0 0 8px;font-family:var(--display);font-size:1.45rem;line-height:1.2}'
        + '#duotri-banido p{margin:0 0 14px;color:var(--muted);font-size:.95rem;overflow-wrap:anywhere}'
        + '#duotri-banido b{color:var(--ink)}'
        + '#duotri-banido button{width:100%;padding:13px 18px;border:0;border-radius:12px;background:var(--brand);color:var(--on-brand,var(--bg));font:inherit;font-weight:800;cursor:pointer}'
        + '#duotri-banido button:focus-visible{outline:2px solid var(--ink);outline-offset:3px}'
        + '#duotri-banido .ban-pe{margin:14px 0 0;font-size:.82rem}'
        + '</style>'
        + '<div><h2 id="duotri-banido-tit">Conta suspensa</h2><p data-prazo></p><p>Motivo: <b data-motivo></b></p>'
        + '<button type="button">Sair da conta</button>'
        + '<p class="ban-pe" data-erro role="status" hidden></p>'
        + '<p class="ban-pe">Para pedir uma revisão ou excluir a conta, escreva para <b>' + CONTATO + '</b>.</p></div>';
      const bt = t.querySelector('button');
      bt.onclick = () => {
        bt.disabled = true;
        C.sair().catch(e => { const p = t.querySelector('[data-erro]'); p.hidden = false; p.textContent = e.message; }).then(() => { bt.disabled = false; });
      };
      document.documentElement.appendChild(t);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      t.showModal();
    }
    telaB.dataset.chave = chave;
    // Textos do admin: sempre textContent.
    telaB.querySelector('[data-prazo]').textContent = b.ate
      ? 'Sua conta está suspensa até ' + new Date(b.ate).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' }) + '.'
      : 'Sua conta foi suspensa por tempo indeterminado.';
    telaB.querySelector('[data-motivo]').textContent = b.motivo;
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
    if (!email) email = window.prompt('Confirme o e-mail usado para entrar no Miolim:') || '';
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

  /* ---------------- Login com Google ----------------
     Só no navegador/PWA: no app nativo (Capacitor) o Google bloqueia login dentro do WebView. */
  C.google = !window.Capacitor;
  const ignorar = e => /popup-closed-by-user|cancelled-popup-request|user-cancelled/.test((e && e.code) || '');
  function provedorGoogle(){
    const p = new window.firebase.auth.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    return p;
  }
  /** Convidado vira conta Google (o progresso vai junto); se a conta Google já existe, entra nela. */
  async function vincularGoogle(fn){
    const atual = auth.currentUser;
    try {
      await fn(atual);
      await atual.reload();
      setUser(auth.currentUser); // vincular não dispara onAuthStateChanged
    } catch(e){
      if (!/credential-already-in-use|email-already-in-use/.test(e.code || '') || !e.credential) throw e;
      await auth.signInWithCredential(e.credential);
    }
  }
  /** Volta do login por redirecionamento (usado quando o navegador bloqueia a janela). */
  async function concluirRedirect(){
    try { await auth.getRedirectResult(); }
    catch(e){
      if (/credential-already-in-use|email-already-in-use/.test(e.code || '') && e.credential){
        try { await auth.signInWithCredential(e.credential); } catch(e2){ emit({ erro: msg(e2) }); }
      } else if (!ignorar(e)) emit({ erro: msg(e) });
    }
  }
  /** Entra com a conta Google (janela; se bloqueada, redireciona e conclui ao voltar). true = entrou. */
  C.entrarGoogle = async function(){
    exigir();
    if (!C.google) throw new Error('No app, entre pelo link no e-mail.');
    const p = provedorGoogle(), atual = auth.currentUser, anon = atual && atual.isAnonymous;
    try {
      if (anon) await vincularGoogle(u => u.linkWithPopup(p));
      else await auth.signInWithPopup(p);
      emit({ erro: null });
      return true;
    } catch(e){
      if (ignorar(e)) return false;
      if (e.code === 'auth/popup-blocked'){
        try {
          if (anon) await atual.linkWithRedirect(p); else await auth.signInWithRedirect(p);
          return false; // a página sai para o Google e volta
        } catch(e2){ throw new Error(msg(e2)); }
      }
      throw new Error(msg(e));
    }
  };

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
  /** Token da conta logada, para módulos que falam com o Firestore em nome dela (Miolim City). */
  C.token = async () => { exigirConta(); return token(); };
  C.sair = async function(){
    exigir();
    saindo = true;
    try {
      await Promise.race([marcarSaida(), new Promise(ok => setTimeout(ok, 2500))]); // rede lenta não prende o "Sair"
      await auth.signOut();
    } catch(e){ throw new Error(msg(e)); }
    finally { saindo = false; }
  };
  /** Jogar sem conta: guarda o apelido só neste navegador. Convidado não entra no ranking. */
  C.definirConvidado = function(nome){
    nome = String(nome || '').trim().slice(0, 24);
    if (nome.length < 2) throw new Error('O apelido precisa de pelo menos 2 letras.');
    try { localStorage.setItem(APELIDO, nome); } catch(e){}
    emit();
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
    if (st.passaporte) carregarPassaporte(uid, true); // o número também mostra o apelido novo
    marcarPresenca(true); // o painel admin mostra o apelido novo
  };
  /** Exclui a conta e tudo que é dela na nuvem (LGPD): placares, progresso, apelido, cadastro, dados de testador e o login.
      opts: { chaves: chaves de ranking do catálogo, jogos: ids dos jogos, aparelho: true = apaga também o progresso deste aparelho }.
      O Firebase só exclui quem entrou há menos de 5 min: com Google, confirma na janela; pelo e-mail, lança o erro
      de código 'reentrar' (peça um link novo com enviarLink). A confirmação vem antes de apagar qualquer coisa. */
  C.excluir = async function(opts){
    exigirConta();
    opts = opts || {};
    if (!navigator.onLine) throw new Error('Sem internet: a exclusão precisa de conexão.');
    const u = auth.currentUser, uid = u.uid;
    try {
      const entrou = Date.parse((await u.getIdTokenResult()).authTime) || 0;
      if (Date.now() - entrou > 4 * 60000){
        if (C.google && provedor(u) === 'google') await u.reauthenticateWithPopup(provedorGoogle());
        else { const e = new Error('Por segurança, confirme que é você: peça um novo link no e-mail.'); e.code = 'reentrar'; throw e; }
      }
      excluindo = true; // nada sobe de novo durante a exclusão
      clearTimeout(timer);
      if (running) await running;
      if (presenca) await presenca;
      if (passando) await passando;
      const tk = await token();
      const chaves = new Set((opts.chaves || []).concat(Object.keys(snapshot())).filter(RANKEIA));
      const kv = { from: [{ collectionId: 'kv' }], limit: 400 };
      const eventos = new Set([].concat(S.store.get('cidade:eventos', []) || []));
      for (;;){
        const docs = await N.consultar('usuarios/' + uid, kv, tk);
        if (!docs.length) break;
        const escritas = docs.map(d => N.apagar('usuarios/' + uid + '/kv/' + d.id));
        docs.forEach(d => {
          const k = d.dados.k;
          if (k === 'cidade:eventos') [].concat(parse(d.dados.v) || []).forEach(x => eventos.add(x));
          if (typeof k === 'string' && RANKEIA(k)){ chaves.delete(k); escritas.push(N.apagar('placares/' + N.id(k) + '/jogadores/' + uid)); }
        });
        await gravarTudo(escritas, tk);
      }
      await gravarTudo(Array.from(chaves, k => N.apagar('placares/' + N.id(k) + '/jogadores/' + uid)), tk);
      // Banimento já vencido sai junto; um ainda valendo fica (as regras não deixam o dono apagar).
      const ban = await N.ler('banidos/' + uid, tk).catch(() => null);
      if (ban && ban.ate && ban.ate <= Date.now()) await N.gravar([N.apagar('banidos/' + uid)], tk);
      // Miolim City: presença e convites de conexão que sobraram.
      const evs = Array.from(eventos).filter(x => /^[a-z0-9]{4,24}$/.test(x));
      try {
        const de = campo => N.consultar('', { from: [{ collectionId: 'cidade_sinais' }], where: { fieldFilter: { field: { fieldPath: campo }, op: 'EQUAL', value: N.enc(uid) } } }, tk);
        const sinais = (await Promise.all([de('de'), de('para')])).flat();
        await gravarTudo([N.apagar('cidade_presentes/' + uid)].concat(sinais.map(d => N.apagar('cidade_sinais/' + d.id))), tk);
        // Denúncias que a pessoa fez (as recebidas ficam com a equipe).
        const denuncias = await N.consultar('', { from: [{ collectionId: 'cidade_denuncias' }], where: { fieldFilter: { field: { fieldPath: 'de' }, op: 'EQUAL', value: N.enc(uid) } } }, tk)
          .catch(e => { if (e && e.code === 'PERMISSION_DENIED') return []; throw e; });
        await gravarTudo(denuncias.map(d => N.apagar('cidade_denuncias/' + d.id)), tk);
        // Placar e sala de espera dos eventos de que participou (lista gravada por lib/cidade/eventos.ts).
        await gravarTudo(evs.flatMap(x => ['competidores', 'fila'].map(c => N.apagar('cidade_eventos/' + x + '/' + c + '/' + uid))), tk);
      } catch(e){ if (!e || e.code !== 'PERMISSION_DENIED') throw e; } // regras da cidade ainda não publicadas: não há nada lá
      // Celular da Miolim City: a própria caixa e a cópia, com quem recebeu, das mensagens que a pessoa ainda guarda; e o passaporte.
      try {
        const caixa = { from: [{ collectionId: 'mensagens' }], limit: 200 };
        for (;;){
          const l = await N.consultar('cidade_celular/' + uid, caixa, tk);
          if (!l.length) break;
          await gravarTudo(l.flatMap(d => [uid].concat(d.dados.de === uid ? d.dados.para : []).map(q => N.apagar('cidade_celular/' + q + '/mensagens/' + d.id))), tk);
        }
        const numero = await lerPassaporte(uid, tk);
        if (numero) await N.gravar([N.apagar('passaportes/' + numero), N.apagar('passaporte_de/' + uid)], tk);
      } catch(e){ if (!e || e.code !== 'PERMISSION_DENIED') throw e; } // regras do celular ainda não publicadas
      // Tudo do testador numa gravação só: as regras só liberam avaliações e pedidos se o acesso de testador sai junto.
      const pedidos = await N.consultar('pedidos_teste/' + uid, { from: [{ collectionId: 'pedidos' }] }, tk);
      await N.gravar([N.apagar('testadores/' + uid), N.apagar('inscricoes_teste/' + uid), N.apagar('perfis/' + uid), N.apagar('cadastros/' + uid)]
        .concat(pedidos.map(p => N.apagar('pedidos_teste/' + uid + '/pedidos/' + p.id)))
        .concat((opts.jogos || []).map(j => N.apagar('testes/' + j + '/avaliacoes/' + uid))), tk);
      // Partidas dos eventos: as regras só deixam apagar depois que o perfil saiu (senão serviria para fugir de uma derrota).
      try {
        for (const x of evs){
          const minhas = (await Promise.all(['a', 'b'].map(c => N.consultar('cidade_eventos/' + x, { from: [{ collectionId: 'partidas' }], where: { fieldFilter: { field: { fieldPath: c }, op: 'EQUAL', value: N.enc(uid) } } }, tk)))).flat();
          await gravarTudo(minhas.map(d => N.apagar('cidade_eventos/' + x + '/partidas/' + d.id)), tk);
        }
      } catch(e){ if (!e || e.code !== 'PERMISSION_DENIED') throw e; }
      await u.delete();
    } catch(e){
      excluindo = false;
      if (e.code === 'reentrar') throw e;
      if (ignorar(e)) throw new Error('Exclusão cancelada: a confirmação com o Google não foi concluída.');
      if (e.code === 'auth/user-mismatch') throw new Error('Confirme com a mesma conta Google deste perfil.');
      throw new Error(msg(e));
    }
    try {
      Object.keys(localStorage).forEach(k => {
        if (k.startsWith(M) || k === APELIDO || k === TESTADOR || k.startsWith('duotri-teste:') || (opts.aparelho && k.startsWith(P))) localStorage.removeItem(k);
      });
    } catch(e){}
    excluindo = false;
  };
  const DE = [{ collectionId: 'jogadores' }];
  /** Quantos jogadores estão à frente de `valor` no placar `pai` (empate divide a posição). */
  function aFrente(pai, key, valor){
    return N.contar(pai, {
      from: DE,
      where: { fieldFilter: { field: { fieldPath: 'valor' }, op: LOWER.test(key) ? 'LESS_THAN' : 'GREATER_THAN', value: N.enc(valor) } },
    });
  }

  /** Ranking de uma chave do Salao.store (ex.: 'pinball:recorde'): top N e, se fora dele, a posição de quem pergunta. */
  C.ranking = async function(key, limite){
    exigir();
    if (st.user) await C.sync(); // envia o próprio placar antes de ler
    limite = Math.min(Math.max(limite || 10, 1), 50);
    const menor = LOWER.test(key);
    const pai = 'placares/' + N.id(key);
    try {
      const top = await N.consultar(pai, { from: DE, orderBy: [{ field: { fieldPath: 'valor' }, direction: menor ? 'ASCENDING' : 'DESCENDING' }], limit: limite });
      const uid = st.user && st.user.id;
      const rows = top.map((d, i) => ({ posicao: i + 1, apelido: d.dados.apelido, valor: d.dados.valor, eu: d.id === uid }));
      if (uid && !rows.some(r => r.eu)){
        const meu = await N.ler(pai + '/jogadores/' + uid);
        if (meu && meu.valor > 0){
          rows.push({ posicao: (await aFrente(pai, key, meu.valor)) + 1, apelido: meu.apelido, valor: meu.valor, eu: true });
        }
      }
      return rows;
    } catch(e){ throw new Error(msg(e)); }
  };

  /** Posição de quem pergunta em cada placar que ele já pontuou neste aparelho/conta:
      [{ key, posicao, total, valor }], só das chaves de `keys` com placar no ranking. */
  C.posicoes = async function(keys){
    exigir();
    if (!st.user) return [];
    await C.sync(); // envia (e puxa) os placares antes de ler
    const uid = st.user.id, local = snapshot();
    const lista = (keys || []).filter(k => {
      if (!RANKEIA(k) || local[k] === undefined) return false;
      const v = parse(local[k]);
      return typeof v === 'number' && isFinite(v) && v > 0;
    });
    const out = [];
    const uma = async key => {
      const pai = 'placares/' + N.id(key);
      const meu = await N.ler(pai + '/jogadores/' + uid);
      if (!meu || !(meu.valor > 0)) return;
      const [antes, total] = await Promise.all([aFrente(pai, key, meu.valor), N.contar(pai, { from: DE })]);
      out.push({ key, posicao: antes + 1, total: Math.max(total, antes + 1), valor: meu.valor });
    };
    try {
      // Poucas de cada vez, para não abrir dezenas de requisições juntas.
      for (let i = 0; i < lista.length; i += 6) await Promise.all(lista.slice(i, i + 6).map(uma));
    } catch(e){ throw new Error(msg(e)); }
    return out;
  };

  /* ---------------- Testadores ----------------
     O jogador se inscreve no perfil (inscricoes_teste/{uid}); o admin aprova no painel (testadores/{uid}).
     Aprovado, ele joga os jogos em homologação e avalia cada um (testes/{jogo}/avaliacoes/{uid}).
     Ele também pode pedir para avaliar um jogo específico, mesmo lançado (pedidos_teste/{uid}/pedidos/{jogo});
     aprovado pelo admin, o botão de avaliação aparece naquele jogo até ele enviar a avaliação.
     A marca "duotri-testador" (7 dias, renovada a cada abertura) faz o salao.js mostrar o botão de avaliação nos jogos
     em homologação, também offline; quem protege as avaliações são as regras do Firestore. */
  const TESTADOR = 'duotri-testador', TESTADOR_MS = 7 * 86400000;
  function marcarTestador(uid, pedidos){
    const antes = readJ(TESTADOR, null);
    const jogos = (pedidos || []).filter(p => p.status === 'aprovado').map(p => p.jogo).sort();
    try {
      if (uid) localStorage.setItem(TESTADOR, JSON.stringify({ uid, ate: Date.now() + TESTADOR_MS, jogos }));
      else localStorage.removeItem(TESTADOR);
    } catch(e){}
    if ((!!antes !== !!uid || String((antes && antes.jogos) || '') !== String(jogos)) && S.reaplicarPlataforma) S.reaplicarPlataforma();
  }
  // Última situação lida, por conta: as páginas reaproveitam por 15 min (o perfil sempre lê de novo).
  const TESTE_CACHE = M + 'teste:', TESTE_CACHE_MS = 15 * 60000;
  /** Pedidos do testador para avaliar jogos específicos, do mais recente ao mais antigo. */
  async function lerPedidos(uid, tk){
    try {
      const l = await N.consultar('pedidos_teste/' + uid, { from: [{ collectionId: 'pedidos' }] }, tk);
      return l.map(x => Object.assign({}, x.dados, { jogo: x.id })).sort((a, b) => String(b.atualizado).localeCompare(String(a.atualizado)));
    } catch(e){
      if (e && e.code === 'PERMISSION_DENIED') return []; // regras dos pedidos ainda não publicadas
      throw e;
    }
  }
  async function carregarTeste(uid, forcar){
    const c = readJ(TESTE_CACHE + uid, null);
    if (!forcar && c && c.teste && c.teste.admin !== undefined && Date.now() - c.em < TESTE_CACHE_MS){
      marcarTestador(c.teste.status === 'aprovado' ? uid : null, c.teste.pedidos);
      emit({ teste: c.teste });
      return;
    }
    try {
      const tk = await token();
      const [t, i, adm] = await Promise.all([N.ler('testadores/' + uid, tk), N.ler('inscricoes_teste/' + uid, tk), N.ler('admins/' + uid, tk)]);
      const pedidos = t ? await lerPedidos(uid, tk) : [];
      if (!st.user || st.user.id !== uid) return;
      const status = t ? 'aprovado' : i && i.status === 'pendente' ? 'pendente' : i ? 'recusado' : 'nenhum';
      const teste = { status, inscricao: i || null, resposta: (i && i.resposta) || null, desde: (t && t.desde) || null, pedidos, admin: !!adm };
      writeJ(TESTE_CACHE + uid, { em: Date.now(), teste });
      marcarTestador(t ? uid : null, pedidos);
      emit({ teste });
    } catch(e){
      // Offline: fica a marca do aparelho. Regras ainda não publicadas: sem testadores.
      if (e && e.code === 'PERMISSION_DENIED'){ marcarTestador(null); emit({ teste: { status: 'nenhum', inscricao: null, resposta: null, desde: null, pedidos: [], admin: false } }); }
    }
  }
  function exigirConta(){
    exigir();
    if (!st.user) throw new Error('Entre com uma conta para participar dos testes.');
  }
  const VOTOS = ['aprovar', 'ajustes', 'reprovar'];
  const corta = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
  /** Aparelho e navegador, para o admin saber onde o problema aconteceu (sem nada que identifique a pessoa). */
  function aparelho(){
    const ua = navigator.userAgent || '';
    const tipo = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? 'Tablet' : /Mobi|iPhone|Android/i.test(ua) ? 'Celular' : 'Computador';
    const so = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : '';
    const nav = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
    return [tipo, so, nav, window.Capacitor ? 'app' : ''].filter(Boolean).join(' · ');
  }
  C.testes = {
    /** Situação do jogador (null enquanto não foi lida). */
    estado: () => st.teste,
    /** Lê de novo a inscrição/acesso (ex.: ao abrir o perfil). */
    atualizar: () => (st.user ? carregarTeste(st.user.id, true) : Promise.resolve()),
    /** Testador aprovado neste aparelho (vale offline). */
    ativo: () => { try { const m = JSON.parse(localStorage.getItem(TESTADOR) || 'null'); return !!(m && m.ate > Date.now()); } catch(e){ return false; } },
    /** Envia (ou reenvia, depois de recusada) a inscrição: { motivo, aparelhos }. */
    async inscrever(d){
      exigirConta();
      const motivo = corta(d && d.motivo, 600), aparelhos = corta(d && d.aparelhos, 120);
      if (motivo.length < 10) throw new Error('Conte um pouco mais por que você quer testar (pelo menos 10 letras).');
      const uid = st.user.id;
      const dados = { apelido: corta(st.apelido, 24), motivo, aparelhos, status: 'pendente' };
      if (st.user.email) dados.email = st.user.email.slice(0, 120);
      try { await N.gravar([N.escrita('inscricoes_teste/' + uid, dados, { agora: ['criado', 'atualizado'] })], await token()); }
      catch(e){ throw new Error(msg(e)); }
      await carregarTeste(uid, true);
    },
    /** Desiste da inscrição ainda em análise. */
    async cancelar(){
      exigirConta();
      try { await N.gravar([N.apagar('inscricoes_teste/' + st.user.id)], await token()); }
      catch(e){ throw new Error(msg(e)); }
      await carregarTeste(st.user.id, true);
    },
    /** Testador: pede ao admin para avaliar um jogo específico, mesmo já lançado (motivo opcional). */
    async pedir(jogo, motivo){
      exigirConta();
      const uid = st.user.id;
      const dados = { uid, jogo, apelido: corta(st.apelido, 24), motivo: corta(motivo, 300), status: 'pendente' };
      try { await N.gravar([N.escrita('pedidos_teste/' + uid + '/pedidos/' + jogo, dados, { agora: ['criado', 'atualizado'] })], await token()); }
      catch(e){ throw new Error(msg(e)); }
      await carregarTeste(uid, true);
    },
    /** Desiste de um pedido ainda em análise. */
    async cancelarPedido(jogo){
      exigirConta();
      try { await N.gravar([N.apagar('pedidos_teste/' + st.user.id + '/pedidos/' + jogo)], await token()); }
      catch(e){ throw new Error(msg(e)); }
      await carregarTeste(st.user.id, true);
    },
    /** A avaliação que você já deu para o jogo (ou null). */
    async avaliacao(jogo){
      exigirConta();
      try { return await N.ler('testes/' + jogo + '/avaliacoes/' + st.user.id, await token()); }
      catch(e){ throw new Error(msg(e)); }
    },
    /** Grava sua avaliação do jogo (uma vez; de novo só se o admin reativar o teste, liberado: true): { nota 1-5, voto aprovar|ajustes|reprovar, funcionou, problemas, temas[] }. */
    async enviar(jogo, d){
      exigirConta();
      d = d || {};
      const nota = Math.round(Number(d.nota));
      if (!(nota >= 1 && nota <= 5)) throw new Error('Dê uma nota de 1 a 5 estrelas.');
      if (VOTOS.indexOf(d.voto) < 0) throw new Error('Escolha se o jogo está aprovado, precisa de ajustes ou foi reprovado.');
      const antes = await C.testes.avaliacao(jogo);
      if (antes && !antes.liberado){ const e = new Error('Você já avaliou este jogo. Para testar de novo, a equipe precisa reativar o teste.'); e.code = 'ja-avaliado'; throw e; }
      const dados = {
        jogo, apelido: corta(st.apelido, 24), nota, voto: d.voto,
        funcionou: corta(d.funcionou, 1500), problemas: corta(d.problemas, 1500),
        temas: (Array.isArray(d.temas) ? d.temas : []).map(t => corta(t, 20)).filter(Boolean).slice(0, 8),
        aparelho: aparelho().slice(0, 120), tela: (window.innerWidth + '×' + window.innerHeight).slice(0, 20),
      };
      const uid = st.user.id, doPedido = 'pedidos_teste/' + uid + '/pedidos/' + jogo;
      try {
        const tk = await token();
        const pedido = await N.ler(doPedido, tk).catch(e => { if (e && e.code === 'PERMISSION_DENIED') return null; throw e; });
        const escritas = [N.escrita('testes/' + jogo + '/avaliacoes/' + uid, dados, { agora: ['atualizado'] })];
        // Pedido aprovado vale uma avaliação: enviar encerra os dois juntos.
        if (pedido && pedido.status === 'aprovado') escritas.push(N.escrita(doPedido, { status: 'concluido' }, { mesclar: true, agora: ['atualizado'] }));
        await N.gravar(escritas, tk);
      } catch(e){ throw new Error(msg(e)); }
      await carregarTeste(uid, true);
    },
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
    if (auth.currentUser && auth.currentUser.isAnonymous) await retirarAnonimo(auth.currentUser);
    await concluirLink();
    if (C.google) await concluirRedirect();
    auth.onAuthStateChanged(u => setUser(u));
    if (!auth.currentUser) emit({ status: navigator.onLine ? 'ok' : 'offline' });
  }

  if (enabled){
    window.addEventListener('online', () => { emit({ status: 'ok' }); C.sync(); });
    window.addEventListener('offline', () => emit({ status: 'offline' }));
    document.addEventListener('visibilitychange', () => { if (st.user){ agendar(document.hidden ? 0 : 500); marcarPresenca(); } });
    setInterval(() => {
      marcarPresenca();
      if (st.user && !excluindo){ aplicarBan(); if (!document.hidden) lerBan(); }
    }, 30000);
    init().catch(e => emit({ status: navigator.onLine ? 'erro' : 'offline', erro: msg(e) }));
  }
  try { window.dispatchEvent(new CustomEvent('duotri:conta')); } catch(e){}
})();
