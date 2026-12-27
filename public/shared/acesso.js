/* Miolim — bloqueador de anúncios: com ele ligado, a página fica travada numa tela que pede para pausar ou
   desativar. Carregado pelo salao.js só quando config.js tem anuncios.adsense e anuncios.exigirSemBloqueador,
   fora do app nativo, da demonstração, do painel admin e das páginas de privacidade e termos.

   Sinais (basta um):
     1. script-isca do próprio site (shared/ad_manager/ads_controller.js), que as listas bloqueiam pelo nome;
     2. elemento-isca com classes de anúncio, que os bloqueadores escondem;
     3. servidor de anúncios do Google inacessível (Brave, DNS). Só depois do aceite dos cookies, sem cookies na
        requisição: antes disso nada é pedido ao Google.
   Sem internet nada trava: 1 e 3 só valem se um arquivo comum do site chegar pela rede.
   Os endereços com ?acesso= passam direto pelo service worker (sw.js), para a cópia offline não enganar o teste. */
(function(){
  'use strict';
  const S = window.Salao;
  if (!S || S.acesso) return;
  const MARCA = 'duotri-acesso'; // sessionStorage: estava travado, então a página já reabre coberta
  const GOOGLE = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
  const espera = ms => new Promise(ok => setTimeout(ok, ms));
  const url = arq => S.base + arq + '?acesso=' + Date.now() + Math.random().toString(36).slice(2, 6);
  const aceitou = () => { try { return localStorage.getItem('duotri-cookies') === 'aceito'; } catch(e){ return false; } };
  const marcar = v => { try { if (v) sessionStorage.setItem(MARCA, '1'); else sessionStorage.removeItem(MARCA); } catch(e){} };
  const marcado = () => { try { return !!sessionStorage.getItem(MARCA); } catch(e){ return false; } };

  /* Promessa com limite de tempo: demora não é bloqueio */
  const limite = (p, ms, valor) => Promise.race([p, espera(ms).then(() => valor)]);

  /** O arquivo do site chega pela rede com o conteúdo esperado? 'ok' | 'outro' (404, vazio) | 'falha' */
  function buscar(arq, texto){
    return limite(fetch(url(arq), { cache: 'no-store' })
      .then(r => r.ok ? r.text() : '')
      .then(t => t.indexOf(texto) >= 0 ? 'ok' : 'outro', () => 'falha'), 6000, 'outro');
  }

  async function iscaScript(){
    window.__miolimLivre = false;
    const r = await limite(new Promise(ok => {
      const s = document.createElement('script');
      s.onload = () => { s.remove(); ok(window.__miolimLivre ? 'livre' : 'barrado'); };
      s.onerror = () => { s.remove(); ok('barrado'); };
      s.src = url('ad_manager/ads_controller.js');
      document.head.appendChild(s);
    }), 6000, 'livre');
    if (r === 'livre') return false;
    // Falhou: bloqueador, internet ou arquivo fora do ar? 404 não é bloqueio.
    const [isca, comum] = await Promise.all([buscar('ad_manager/ads_controller.js', '__miolimLivre'), buscar('config.js', 'DUOTRI_CONFIG')]);
    return comum === 'ok' && isca !== 'outro';
  }

  async function iscaElemento(){
    const cria = classe => {
      const d = document.createElement('div');
      d.className = classe;
      d.setAttribute('aria-hidden', 'true');
      d.style.cssText = 'position:absolute;left:-9999px;top:0;width:300px;height:50px;pointer-events:none';
      d.textContent = '\u00a0';
      document.body.appendChild(d);
      return d;
    };
    const isca = cria('AdSense ad_banner ad-slot sponsored-ad textAds'), comum = cria('miolim-medida');
    const some = d => { const c = getComputedStyle(d); return c.display === 'none' || c.visibility === 'hidden' || !d.offsetHeight; };
    let r = false;
    for (let i = 0; i < 6 && !r; i++){ await espera(150); r = some(isca) && !some(comum); }
    isca.remove(); comum.remove();
    return r;
  }

  async function google(){
    if (!aceitou()) return false;
    for (let i = 0; i < 3; i++){
      if (i) await espera(1200);
      const ok = await limite(fetch(GOOGLE, { method: 'HEAD', mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' })
        .then(() => true, () => false), 6000, true);
      if (ok) return false;
    }
    return await buscar('config.js', 'DUOTRI_CONFIG') === 'ok';
  }

  /** true se algum sinal acusar; não espera os mais lentos quando um já acusou. */
  function detectar(){
    if (navigator.onLine === false) return Promise.resolve(false);
    return new Promise(ok => {
      const testes = [iscaScript(), iscaElemento(), google()].map(p => p.catch(() => false).then(v => { if (v) ok(true); }));
      Promise.all(testes).then(() => ok(false));
    });
  }

  /* ---------- Tela ---------- */
  let tela = null, travado = false, ocupado = false, denovo = false;
  const abrirModal = HTMLDialogElement.prototype.showModal;
  /* Outro aviso da página (boas-vindas, conta) que abrir depois não pode ficar por cima */
  HTMLDialogElement.prototype.showModal = function(){
    abrirModal.apply(this, arguments);
    if (tela && this !== tela) subir();
  };
  function subir(){
    if (!tela) return;
    const foco = tela.contains(document.activeElement);
    if (tela.open) tela.close();
    abrirModal.call(tela);
    if (foco || travado){ const b = tela.querySelector('button'); if (b) b.focus(); }
  }
  function abrir(conteudo){
    if (!tela){
      const st = document.createElement('style');
      st.textContent = 'html.acesso-travado{overflow:hidden}'
        + '#duotri-acesso{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:16px;border:0;box-sizing:border-box;display:flex;overflow:auto;background:var(--bg);color:var(--ink);font-family:var(--body);line-height:1.5}'
        + '#duotri-acesso::backdrop{background:var(--bg)}'
        + '#duotri-acesso>div{margin:auto;width:100%;max-width:480px;box-sizing:border-box;padding:26px 22px;border-radius:20px;background:var(--surface);border:1px solid var(--line);text-align:center}'
        + '#duotri-acesso h2{margin:0 0 8px;font-family:var(--display);font-size:1.45rem;line-height:1.2;text-wrap:balance}'
        + '#duotri-acesso p{margin:0 0 14px;color:var(--muted);font-size:.95rem}'
        + '#duotri-acesso ol{margin:0 0 18px;padding-left:22px;text-align:left;font-size:.95rem;display:grid;gap:8px}'
        + '#duotri-acesso button{width:100%;padding:13px 18px;border:0;border-radius:12px;background:var(--brand);color:var(--on-brand,var(--bg));font:inherit;font-weight:800;cursor:pointer}'
        + '#duotri-acesso button:focus-visible{outline:2px solid var(--ink);outline-offset:3px}'
        + '#duotri-acesso .acesso-ainda{color:var(--ink);font-weight:700}'
        + '#duotri-acesso .acesso-pe{margin:14px 0 0;font-size:.82rem}'
        + '#duotri-acesso a{color:var(--brand);text-decoration:underline}';
      document.head.appendChild(st);
      tela = document.createElement('dialog');
      tela.id = 'duotri-acesso';
      tela.setAttribute('aria-labelledby', 'duotri-acesso-tit');
      tela.addEventListener('cancel', e => e.preventDefault());
      /* o navegador fecha no segundo Esc mesmo com o cancel barrado */
      tela.addEventListener('close', () => { if (tela && !tela.open) abrirModal.call(tela); });
      document.documentElement.appendChild(tela);
      document.documentElement.classList.add('acesso-travado');
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
    tela.innerHTML = '<div>' + conteudo + '</div>';
    subir();
  }
  function liberar(){
    marcar(false);
    travado = false;
    if (!tela) return;
    const t = tela; tela = null;
    t.close(); t.remove();
    document.documentElement.classList.remove('acesso-travado');
  }
  function travar(insistiu){
    travado = true;
    marcar(true);
    abrir('<h2 id="duotri-acesso-tit">Pause o bloqueador de anúncios para continuar</h2>'
      + (insistiu ? '<p class="acesso-ainda" role="status">O bloqueador ainda está ativo neste site.</p>' : '')
      + '<p>Os jogos do Miolim são gratuitos e mantidos pelos anúncios. Identificamos um bloqueador ligado no seu navegador.</p>'
      + '<ol><li>Clique no ícone do bloqueador, ao lado da barra de endereço (no Brave, o ícone do leão).</li>'
      + '<li>Escolha pausar ou desativar neste site.</li>'
      + '<li>Volte aqui e toque no botão abaixo.</li></ol>'
      + '<button type="button">Já desativei, continuar</button>'
      + '<p class="acesso-pe">Não usa extensão? O bloqueio pode vir do próprio navegador, do antivírus, da VPN ou do DNS da rede. '
      + '<a href="' + new URL('../privacidade', S.base).href + '">Privacidade</a> · <a href="' + new URL('../termos', S.base).href + '">Termos</a></p>');
    /* Recarregar é o que tira de vez os estilos que o bloqueador já aplicou na página */
    tela.querySelector('button').onclick = e => { e.currentTarget.textContent = 'Verificando…'; location.reload(); };
  }

  async function verificar(){
    if (travado) return;
    if (ocupado){ denovo = true; return; } // cookies aceitos no meio da verificação: repete no fim
    ocupado = true; denovo = false;
    const voltou = marcado();
    if (voltou) abrir('<h2 id="duotri-acesso-tit">Verificando…</h2><p>Só um instante.</p>');
    const achou = await detectar();
    ocupado = false;
    if (achou) travar(voltou); else { liberar(); if (denovo) verificar(); }
  }
  /* Travado: ao voltar para a aba, e de tempos em tempos, confere sozinho e recarrega se já foi pausado */
  async function conferir(){
    if (!travado || ocupado || document.hidden || navigator.onLine === false) return;
    ocupado = true;
    const achou = await detectar();
    ocupado = false;
    if (!achou && navigator.onLine !== false && await buscar('config.js', 'DUOTRI_CONFIG') === 'ok') location.reload();
  }

  S.acesso = { travado: () => travado, verificar };
  window.addEventListener('duotri:cookies', verificar);
  window.addEventListener('focus', conferir);
  document.addEventListener('visibilitychange', conferir);
  setInterval(conferir, 8000);
  verificar();
})();
