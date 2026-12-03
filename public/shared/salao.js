/* Salão de Jogos — utilidades compartilhadas: sons sintetizados, toast, armazenamento */
(function(){
  'use strict';
  const S = {};
  let ctx = null, on = true, bus = null, tom = 1, ecoVol = 0;

  S.store = {
    get(k, d){ try { const v = localStorage.getItem('salao:' + k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } },
    set(k, v){ try { localStorage.setItem('salao:' + k, JSON.stringify(v)); } catch(e){} }
  };
  on = S.store.get('som', true);

  S.unlock = function(){
    if (!on) return;
    if (!ctx){ try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){ ctx = null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  };
  document.addEventListener('pointerdown', S.unlock, true);
  document.addEventListener('keydown', S.unlock, true);

  /* Saída única dos sons; o eco só entra se o jogo pedir com Salao.eco(v) */
  function saida(){
    if (bus) return bus;
    bus = ctx.createGain(); bus.connect(ctx.destination);
    if (ecoVol > 0){
      const d = ctx.createDelay(.5), r = ctx.createGain(), w = ctx.createGain();
      d.delayTime.value = .13; r.gain.value = .3; w.gain.value = ecoVol;
      bus.connect(d); d.connect(r).connect(d); d.connect(w).connect(ctx.destination);
    }
    return bus;
  }
  S.eco = function(v){ ecoVol = v; if (bus){ bus.disconnect(); bus = null; } };
  S.audio = () => on ? ctx : null;
  S.nota = function(f, dur, type, vol, delay){ if (on && ctx) try { tone(f, dur, type, vol, delay); } catch(e){} };

  function tone(f, dur, type, vol, delay, slide){
    f *= tom; if (slide) slide *= tom;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012);
    g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(saida()); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, freq, q, vol, delay){
    const t = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq * tom; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(saida()); src.start(t);
  }

  /* tomRel: 1 = normal, 1.5 = mais agudo, .7 = mais grave */
  S.sfx = function(kind, strength, tomRel){
    if (!on) return;
    S.unlock(); if (!ctx) return;
    tom = tomRel || 1;
    const k = strength == null ? 1 : Math.max(.05, Math.min(1, strength));
    try {
      switch (kind){
        case 'tick':    noise(.04, 3200, 3, .25); break;
        case 'move':    noise(.06, 1700, 3, .6); break;
        case 'capture': noise(.08, 900, 3, .9); break;
        case 'card':    noise(.07, 2600, 1.2, .5); break;
        case 'shuffle': for (let i = 0; i < 6; i++) noise(.05, 2400 + i * 120, 1.2, .35, i * .05); break;
        case 'chip':    tone(2200, .08, 'triangle', .12); tone(3100, .06, 'triangle', .06, .02); break;
        case 'dice':    for (let i = 0; i < 4; i++) noise(.05, 1200 + Math.random() * 900, 4, .5, i * .07); break;
        case 'clack':   noise(.05, 2800, 6, 1.2 * k); tone(1800, .05, 'sine', .08 * k); break;
        case 'cushion': noise(.07, 300, 2, .6 * k); break;
        case 'pocket':  noise(.15, 220, 1.5, .9); tone(140, .18, 'sine', .15, .03); break;
        case 'bump':    tone(520, .12, 'square', .07, 0, 880); break;
        case 'sling':   tone(330, .1, 'sawtooth', .06, 0, 660); break;
        case 'flip':    noise(.05, 500, 2, .7); break;
        case 'launch':  tone(120, .35, 'sawtooth', .08, 0, 600); break;
        case 'drain':   tone(400, .6, 'triangle', .1, 0, 90); break;
        case 'score':   tone(880, .08, 'square', .05); tone(1320, .1, 'square', .05, .06); break;
        case 'error':   tone(180, .18, 'square', .06); break;
        case 'win':     [523, 659, 784, 1047].forEach((f, i) => tone(f, .45, 'triangle', .12, i * .12)); break;
        case 'lose':    [392, 330, 262].forEach((f, i) => tone(f, .5, 'triangle', .1, i * .16)); break;
        case 'shot':    noise(.1, 950, .7, 1.1 * k); tone(110, .07, 'square', .07 * k, 0, 50); break;
        case 'sniper':  noise(.32, 600, .5, 1.4 * k); tone(80, .25, 'sawtooth', .1 * k, 0, 35); break;
        case 'hit':     tone(1600, .05, 'square', .045); break;
        case 'head':    tone(2400, .05, 'square', .05); tone(3600, .09, 'triangle', .05, .03); break;
        case 'hurt':    noise(.12, 260, 1.2, .9); break;
        case 'reload':  noise(.04, 2200, 5, .6); noise(.05, 1500, 5, .7, .25); break;
        case 'boom':    noise(.7, 160, .6, 1.6 * k); tone(70, .5, 'sine', .3 * k, 0, 30); break;
        case 'whoosh':  noise(.3, 1200, .5, .5 * k); break;
        case 'zap':     tone(1200, .25, 'sawtooth', .06 * k, 0, 180); break;
        case 'step':    noise(.05, 380, 1.4, .35 * k); break;
        case 'flash':   tone(3200, .5, 'sine', .05, 0, 2600); noise(.15, 4000, .8, .6); break;
        case 'jump':    tone(280, .16, 'square', .04, 0, 640); break;
        case 'coin':    tone(988, .06, 'square', .04); tone(1319, .22, 'square', .04, .06); break;
        case 'power':   [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, .12, 'square', .035, i * .06)); break;
        case 'stomp':   tone(260, .1, 'square', .06, 0, 90); noise(.06, 600, 2, .5); break;
        case 'break':   noise(.18, 700, 1, 1); tone(160, .12, 'square', .05, 0, 60); break;
        case 'thud':    tone(150, .08, 'square', .06, 0, 90); break;
        case 'oneup':   [660, 784, 1319, 1047, 1175, 1568].forEach((f, i) => tone(f, .1, 'square', .035, i * .08)); break;
      }
    } catch(e){}
    tom = 1;
  };

  S.isSoundOn = () => on;
  S.setSound = function(v){
    on = !!v; S.store.set('som', on);
    document.querySelectorAll('[data-sound-btn]').forEach(syncBtn);
    if (on) S.unlock();
  };
  function syncBtn(b){
    b.setAttribute('aria-pressed', String(on));
    const l = b.querySelector('[data-sound-label]'); if (l) l.textContent = on ? 'Som ligado' : 'Som desligado';
    const w = b.querySelector('[data-sound-waves]'); if (w) w.style.display = on ? '' : 'none';
  }

  let toastTimer = 0;
  S.toast = function(msg, ms){
    let t = document.getElementById('salaoToast');
    if (!t){ t = document.createElement('div'); t.id = 'salaoToast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms || 2200);
  };

  S.sleep = ms => new Promise(r => setTimeout(r, ms));
  S.shuffle = function(a){ for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  S.markPlayed = function(id){ const r = S.store.get('recentes', []).filter(x => x !== id); r.unshift(id); S.store.set('recentes', r.slice(0, 8)); };

  /* Baralho */
  S.SUITS = ['♠','♥','♦','♣'];
  S.RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  S.isRed = s => s === '♥' || s === '♦';
  S.cardHTML = function(c, faceUp){
    if (!faceUp) return '<div class="pcard back"></div>';
    const r = S.RANKS[c.rank - 1], red = S.isRed(c.suit);
    const vs = '︎';
    const center = c.rank > 10 ? `<div class="pip face">${r}</div>` : `<div class="pip">${c.suit}${vs}</div>`;
    return `<div class="pcard${red ? ' red' : ''}"><div class="ix tl">${r}<i>${c.suit}${vs}</i></div>${center}<div class="ix br">${r}<i>${c.suit}${vs}</i></div></div>`;
  };

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-sound-btn]').forEach(b => {
      syncBtn(b);
      b.addEventListener('click', () => S.setSound(!on));
    });
    const id = document.body.dataset.game;
    if (id) S.markPlayed(id);
  });

  /* Cabeçalho padrão: <header data-header data-title="..." data-em="..." data-sub="..."> */
  /* Marca Duotri (mesma de components/Logo.tsx) */
  S.LOGO_MARK = '<svg class="logo-mark" viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="11" fill="#171c24" stroke="#2a323e"/><circle cx="14.5" cy="15" r="6.5" fill="#e9b75f"/><path d="M26 8.5 L33 20.5 H19Z" fill="#ff7f8e" style="mix-blend-mode:screen"/><rect x="16" y="20.5" width="13" height="13" rx="3" fill="#5ad2e6" style="mix-blend-mode:screen"/></svg>';

  S.header = function(el){
    const t = el.dataset;
    el.className = 'top';
    el.innerHTML = `
      <nav class="duo-nav" aria-label="Duotri">
        <a class="duo-logo" href="../" aria-label="Duotri — início">${S.LOGO_MARK}<span class="wordmark">duo<b>tri</b></span></a>
        <div class="top-actions">
          <button class="icon-btn" data-sound-btn aria-pressed="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path data-sound-waves d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>
            <span data-sound-label>Som ligado</span>
          </button>
          <a class="back" href="../">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            <span>Todos os jogos</span>
          </a>
        </div>
      </nav>
      <div class="game-head">
        <div class="brand">
          ${el.innerHTML}
          <div><h1>${t.title}${t.em ? ' <em>' + t.em + '</em>' : ''}</h1><p class="sub">${t.sub || ''}</p></div>
        </div>
      </div>`;
    /* Apelido do convidado (components/Apelido.tsx): textContent, pois vem do jogador */
    let apelido = '';
    try { apelido = (localStorage.getItem('duotri-apelido') || '').trim().slice(0, 24); } catch(e){}
    const tag = document.createElement('span');
    tag.className = 'apelido'; tag.title = 'Jogador';
    tag.textContent = apelido || 'Convidado';
    el.querySelector('.top-actions').prepend(tag);
  };
  document.querySelectorAll('header[data-header]').forEach(S.header);

  window.Salao = S;

  /* Pasta shared/ (funciona tanto em /shared/ no dashboard quanto em ../shared/ nos jogos) */
  const me = document.currentScript || document.querySelector('script[src*="salao.js"]');
  S.base = me && me.src ? me.src.replace(/salao\.js(\?.*)?$/, '') : new URL('../shared/', location.href).href;
  S.loadScript = function(src){
    return new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = S.base + src; s.onload = ok; s.onerror = () => fail(new Error('Falha ao carregar ' + src));
      document.head.appendChild(s);
    });
  };

  /* Conta e sincronização na nuvem (shared/config.js + shared/conta.js), sem bloquear o jogo */
  S.loadScript('config.js').catch(() => {}).then(() => S.loadScript('conta.js')).catch(() => {});

  /* Funcionar offline no navegador: service worker na raiz do site (não usado dentro do app nativo) */
  if ('serviceWorker' in navigator && !window.Capacitor && (location.protocol === 'https:' || location.hostname === 'localhost')){
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(new URL('../sw.js', S.base).href).catch(() => {});
    });
  }
})();
