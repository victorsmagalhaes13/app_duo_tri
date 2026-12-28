/* Miolim — anúncios (Google AdSense + H5 Games Ads / Ad Placement API). Carregado pelo salao.js só quando
   config.js tem anuncios.adsense, fora do app nativo e do painel admin.
   Ligar/desligar fica no /painel_admin (plataforma.anuncios: { ativo, banners, intervalos, frequencia }):
   enquanto estiver desligado, o script do Google nem é baixado.

   Privacidade: os anúncios são sempre não personalizados, e o script do Google só é baixado depois que o jogador
   aceita os cookies (localStorage "duotri-cookies" = "aceito"; aviso em components/Cookies.tsx).

   API (Salao.anuncios):
     ativo()               — anúncios ligados agora (script do Google carregado ou carregando)
     intervalo(nome)       — oportunidade de anúncio de tela cheia (fim de partida, "jogar de novo").
                             Mostra 1 a cada `frequencia` oportunidades; devolve Promise que resolve
                             quando o jogo pode seguir (com ou sem anúncio). Ex.: await Salao.anuncios.intervalo('fim-partida')
     recompensa(nome)      — anúncio recompensado (o jogador escolheu ver). Promise<boolean>: true = assistiu
                             até o fim, false = fechou antes ou não havia anúncio.
   Durante o anúncio o som do jogo é suspenso e sai o evento "duotri:anuncio" (detail: 'inicio' | 'fim')
   para o jogo pausar, se quiser. Ao sair de um jogo pelo "Todos os jogos"/logo também conta como oportunidade. */
(function(){
  'use strict';
  const S = window.Salao;
  if (!S || S.anuncios) return;
  const cfg = (window.DUOTRI_CONFIG || {}).anuncios || {};
  const CLIENTE = String(cfg.adsense || '').trim();
  if (!/^ca-pub-\d+$/.test(CLIENTE)) return;
  const TESTE = !!cfg.teste || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const CONTA = 'duotri-anuncios-n'; // fora do Salao.store: não vai para a conta

  let carregado = false, falhou = false, injetado = false;
  window.adsbygoogle = window.adsbygoogle || [];
  window.adsbygoogle.requestNonPersonalizedAds = 1;
  const push = o => window.adsbygoogle.push(o);

  const aceitou = () => { try { return localStorage.getItem('duotri-cookies') === 'aceito'; } catch(e){ return false; } };
  function opcoes(){
    if (!aceitou()) return null;
    const a = S.plataforma && S.plataforma.anuncios;
    return a && a.ativo === true ? a : null;
  }
  const ligado = () => !!opcoes() && !falhou;

  function injetar(){
    if (injetado) return;
    const a = opcoes();
    if (!a || (a.banners === false && a.intervalos === false)) return;
    injetado = true;
    const s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(CLIENTE);
    s.setAttribute('data-ad-client', CLIENTE);
    s.setAttribute('data-ad-frequency-hint', '45s');
    if (TESTE) s.setAttribute('data-adbreak-test', 'on');
    s.onload = () => { carregado = true; };
    s.onerror = () => { falhou = true; }; // bloqueador de anúncios ou sem internet: o jogo segue normal
    document.head.appendChild(s);
    push({ preloadAdBreaks: 'on', sound: S.isSoundOn() ? 'on' : 'off', onReady(){ carregado = true; } });
  }
  window.addEventListener('duotri:plataforma', injetar);
  window.addEventListener('duotri:cookies', injetar);
  injetar();

  /* Som do jogo parado durante o anúncio (a música do Salao.fx também para com o áudio suspenso) */
  let suspenso = false;
  function inicio(){
    const a = S.audio && S.audio();
    if (a && a.state === 'running'){ a.suspend().catch(() => {}); suspenso = true; }
    window.dispatchEvent(new CustomEvent('duotri:anuncio', { detail: 'inicio' }));
  }
  function fim(){
    const a = S.audio && S.audio();
    if (suspenso && a) a.resume().catch(() => {});
    suspenso = false;
    window.dispatchEvent(new CustomEvent('duotri:anuncio', { detail: 'fim' }));
  }

  /* Uma chamada ao adBreak que sempre termina: se o Google não responder (bloqueado, sem anúncio), segue sozinho */
  function pedir(o){
    return new Promise(ok => {
      let feito = false, comecou = false, tocando = false;
      const acabar = r => { if (feito) return; feito = true; ok(r || {}); };
      const parar = () => { if (tocando){ tocando = false; fim(); } };
      const espera = setTimeout(() => { if (!comecou) acabar({ breakStatus: 'timeout' }); }, 2500);
      const seguranca = setTimeout(() => { parar(); acabar({ breakStatus: 'timeout' }); }, 90000);
      push(Object.assign({}, o, {
        beforeAd(){ comecou = true; tocando = true; inicio(); },
        afterAd: parar,
        adBreakDone(info){ clearTimeout(espera); clearTimeout(seguranca); parar(); acabar(info); },
      }));
    });
  }

  function contar(){ try { return +localStorage.getItem(CONTA) || 0; } catch(e){ return 0; } }
  function guardar(n){ try { localStorage.setItem(CONTA, String(n)); } catch(e){} }

  async function intervalo(nome, tipo){
    const a = opcoes();
    if (!a || falhou || !a.intervalos || (S.evento && S.evento.atual())) return; // partida de evento: o relógio não para
    const n = contar() + 1;
    if (n < (a.frequencia || 3)){ guardar(n); return; }
    guardar(n);
    push({ sound: S.isSoundOn() ? 'on' : 'off' });
    const r = await pedir({ type: tipo || 'next', name: String(nome || 'intervalo') });
    if (r.breakStatus === 'viewed') guardar(0);
  }

  function recompensa(nome){
    if (!ligado()) return Promise.resolve(false);
    return new Promise(ok => {
      let viu = false;
      pedir({
        type: 'reward',
        name: String(nome || 'recompensa'),
        beforeReward(mostrar){ mostrar(); },
        adViewed(){ viu = true; },
        adDismissed(){ viu = false; },
      }).then(() => ok(viu));
    });
  }

  S.anuncios = {
    ativo: ligado,
    teste: TESTE,
    cliente: CLIENTE,
    intervalo: nome => intervalo(nome, 'next'),
    recompensa,
  };

  /* Saindo de um jogo para a plataforma (logo, "Todos os jogos", "Jogo indisponível"): oportunidade de intervalo */
  document.addEventListener('click', e => {
    if (!document.body || !document.body.dataset.game) return;
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest && e.target.closest('a[href="../"], a[data-saida]');
    if (!link || !ligado() || !(opcoes().intervalos)) return;
    e.preventDefault();
    intervalo('saida-' + document.body.dataset.game, 'browse').then(() => { location.href = link.href; });
  }, true);
})();
