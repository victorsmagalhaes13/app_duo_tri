/* Duotri — conta e sincronização na nuvem (Supabase). Carregado por salao.js.
   Offline-first: os jogos continuam lendo/gravando só no localStorage (Salao.store).
   Este módulo espelha essas chaves na tabela user_kv quando há conta e internet.
   Sem configuração em shared/config.js, fica desligado e nada muda. */
(function(){
  'use strict';
  const S = window.Salao;
  if (!S || S.conta) return;

  const cfg = window.DUOTRI_CONFIG || {};
  const enabled = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
  const P = 'salao:', M = 'duotri-sync:';

  // Preferências do aparelho: nunca sobem.
  const LOCAL_ONLY = new Set(['som', 'hub:filtro']);
  // Regras de mesclagem quando o mesmo dado mudou offline em dois aparelhos.
  const COUNTERS = /:(vitorias|derrotas|partidas|titulos|gols|aparos)$/; // soma o que cada lado ganhou
  const HIGHER = /:(recorde|torre)$/;                                   // maior vence
  const LOWER = /:melhor$/;                                             // menor vence (tempo, palpites)

  const listeners = new Set();
  const st = {
    enabled,
    status: enabled ? 'iniciando' : 'desligado', // desligado | iniciando | ok | sincronizando | offline | erro
    user: null,      // { id, email, anonimo, nome }
    apelido: null,
    ultimaSync: readJ(M + 'ultima', null),
    erro: null,
  };
  let client = null, running = null, again = false, timer = 0;

  function readJ(k, d){ try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } }
  function writeJ(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
  function parse(s){ try { return JSON.parse(s); } catch(e){ return undefined; } }
  function sortK(v){
    if (Array.isArray(v)) return v.map(sortK);
    if (v && typeof v === 'object'){ const o = {}; Object.keys(v).sort().forEach(k => { o[k] = sortK(v[k]); }); return o; }
    return v;
  }
  // jsonb reordena chaves: comparamos sempre a forma canônica.
  const canon = v => JSON.stringify(sortK(v));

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

  async function syncOnce(){
    const uid = st.user.id;
    const baseK = M + 'base:' + uid, curK = M + 'cursor:' + uid;
    const base = readJ(baseK, {}), ts = readJ(M + 'ts', {});
    let cur = readJ(curK, null);

    // 1) Puxa o que mudou na nuvem desde a última vez.
    let q = client.from('user_kv').select('key,value,updated_at').eq('user_id', uid).order('updated_at', { ascending: true }).limit(1000);
    if (cur) q = q.gt('updated_at', cur);
    const { data, error } = await q;
    if (error) throw error;

    const local = snapshot();
    let mudou = false;
    for (const row of data || []){
      const k = row.key;
      if (!cur || row.updated_at > cur) cur = row.updated_at;
      if (LOCAL_ONLY.has(k)) continue;
      const rs = canon(row.value), ls = local[k], bs = base[k];
      if (ls === rs){ base[k] = rs; continue; }
      if (ls === undefined || ls === bs){ // só a nuvem mudou
        writeLocal(k, rs); local[k] = rs; base[k] = rs; mudou = true; continue;
      }
      // Os dois lados mudaram: mescla e o resultado sobe no passo 2.
      const m = canon(merge(k, parse(ls), row.value, bs === undefined ? undefined : parse(bs), ts[k] || 0, Date.parse(row.updated_at) || 0));
      base[k] = rs;
      if (m !== ls){ writeLocal(k, m); local[k] = m; mudou = true; }
    }
    // Grava a base antes de enviar: se o envio falhar, a mesclagem não é repetida.
    writeJ(baseK, base); writeJ(curK, cur);
    if (mudou){ try { window.dispatchEvent(new CustomEvent('duotri:dados')); } catch(e){} }

    // 2) Envia o que mudou no aparelho.
    const keys = Object.keys(local).filter(k => local[k] !== base[k]);
    if (keys.length){
      const rows = keys.map(k => ({ user_id: uid, key: k, value: parse(local[k]) }));
      const { error: e2 } = await client.from('user_kv').upsert(rows, { onConflict: 'user_id,key' });
      if (e2) throw e2;
      keys.forEach(k => { base[k] = local[k]; });
      writeJ(baseK, base);
    }
  }

  /** Sincroniza agora (no máximo uma por vez; pedidos durante a execução viram mais uma rodada). */
  C.sync = function(){
    if (!client || !st.user) return Promise.resolve(false);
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
    const m = (e && (e.message || e.error_description || e.msg)) || String(e || 'Erro desconhecido');
    if (/fetch|network|Failed to/i.test(m)) return 'Sem conexão com o servidor.';
    if (/rate limit|security purposes/i.test(m)) return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
    if (/expired|invalid/i.test(m) && /otp|token/i.test(m)) return 'Código inválido ou expirado.';
    if (/anonymous sign-ins are disabled/i.test(m)) return 'Login anônimo desativado no Supabase.';
    return m;
  }
  function falhou(r){ if (r && r.error) throw new Error(msg(r.error)); return r ? r.data : null; }
  function exigir(){ if (!client) throw new Error(enabled ? 'Conta ainda carregando. Tente de novo.' : 'Contas não configuradas.'); }
  // Volta para o dashboard (pasta acima de shared/).
  const inicio = () => new URL('../', S.base || location.href).href;

  function setUser(u){
    const prev = st.user && st.user.id;
    const meta = (u && u.user_metadata) || {};
    const user = u ? { id: u.id, email: u.email || null, anonimo: !!u.is_anonymous, nome: meta.full_name || meta.name || null } : null;
    emit({ user, apelido: user && prev === user.id ? st.apelido : null, status: user ? (navigator.onLine ? 'ok' : 'offline') : 'ok' });
    if (user && !user.anonimo){ try { localStorage.removeItem(M + 'semAnonimo'); } catch(e){} }
    if (user && prev !== user.id){ carregarPerfil(); C.sync(); }
  }
  async function carregarPerfil(){
    try {
      const { data } = await client.from('profiles').select('apelido').eq('id', st.user.id).maybeSingle();
      if (data) emit({ apelido: data.apelido });
    } catch(e){}
  }

  /* ---------------- API pública ---------------- */
  C.entrarGoogle = async function(){
    exigir();
    falhou(await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: inicio() } }));
  };
  /** Envia um e-mail com link e código de 6 dígitos (o código funciona também no app). */
  C.enviarCodigo = async function(email){
    exigir();
    falhou(await client.auth.signInWithOtp({ email: String(email).trim(), options: { emailRedirectTo: inicio(), shouldCreateUser: true } }));
  };
  C.confirmarCodigo = async function(email, codigo){
    exigir();
    falhou(await client.auth.verifyOtp({ email: String(email).trim(), token: String(codigo).replace(/\D/g, ''), type: 'email' }));
  };
  C.sair = async function(){
    exigir();
    writeJ(M + 'semAnonimo', true); // depois de sair, não cria convidado sozinho
    falhou(await client.auth.signOut());
  };
  C.definirApelido = async function(nome){
    exigir();
    nome = String(nome || '').trim().slice(0, 24);
    if (nome.length < 2) throw new Error('O apelido precisa de pelo menos 2 letras.');
    falhou(await client.from('profiles').update({ apelido: nome }).eq('id', st.user.id));
    emit({ apelido: nome });
  };
  /** Ranking de uma chave do Salao.store (ex.: 'pinball:recorde'). */
  C.ranking = async function(key, limite){
    exigir();
    if (st.user) await C.sync(); // envia o próprio placar antes de ler
    return falhou(await client.rpc('ranking', { p_key: key, p_limite: limite || 10 })) || [];
  };

  S.conta = C;

  async function init(){
    await S.loadScript('vendor/supabase.js');
    client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storageKey: 'duotri-auth' },
    });
    // Não chamar o Supabase dentro do callback (trava o auth): adia para o próximo tick.
    client.auth.onAuthStateChange((_ev, session) => setTimeout(() => setUser(session ? session.user : null), 0));
    const { data } = await client.auth.getSession();
    if (!data.session){
      emit({ status: navigator.onLine ? 'ok' : 'offline' });
      if (cfg.anonymous !== false && navigator.onLine && !readJ(M + 'semAnonimo', false)){
        const r = await client.auth.signInAnonymously();
        if (r.error) emit({ erro: msg(r.error) });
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
