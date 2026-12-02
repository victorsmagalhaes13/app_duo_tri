/* Duotri — efeitos compartilhados (opcional; carregar depois de salao.js).
   Salao.fx: vibração, controle de videogame, partículas, tremor, pausa de impacto e música. */
(function(){
  'use strict';
  const S = window.Salao, fx = S.fx = {};

  /* Menos movimento: segue a configuração do aparelho */
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  fx.menosMovimento = () => mq.matches;

  /* Vibração: ms ou [vibra, pausa, vibra...]. Ignorada onde não existe. */
  let vibraLivreEm = 0;
  fx.vibrar = function(padrao){
    if (!navigator.vibrate || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
    const agora = performance.now();
    if (typeof padrao === 'number' && agora < vibraLivreEm) return; // batidas curtas não cortam um padrão longo
    vibraLivreEm = agora + (Array.isArray(padrao) ? padrao.reduce((a, b) => a + b, 0) : 60);
    try { navigator.vibrate(padrao); } catch(e){}
  };

  /* Tremor de tela: const t = fx.tremor(); t.bater(6); t.passo() a 60 Hz; t.aplicar(ctx) */
  fx.tremor = function(){
    let f = 0;
    return {
      bater(v){ if (!mq.matches) f = Math.max(f, v); },
      passo(){ f *= .86; if (f < .25) f = 0; },
      aplicar(ctx){ if (f) ctx.translate((Math.random() - .5) * f, (Math.random() - .5) * f); }
    };
  };

  /* Pausa de impacto, em passos de 60 Hz: if (p.passo()) não simula neste passo */
  fx.pausa = function(){
    let n = 0;
    return { bater(v){ if (!mq.matches) n = Math.max(n, v); }, passo(){ if (n > 0){ n--; return true; } return false; } };
  };

  /* Partículas: passo() a 60 Hz e desenhar(ctx) a cada quadro */
  fx.particulas = function(max){
    let lista = [];
    const lim = max || 220;
    return {
      get total(){ return lista.length; },
      limpar(){ lista = []; },
      soltar(x, y, o){
        if (mq.matches) return;
        o = o || {};
        const cores = o.cores || ['#fff'], n = Math.min(o.n || 8, lim - lista.length), vel = o.vel || 4;
        for (let i = 0; i < n; i++){
          const a = o.ang == null ? Math.random() * Math.PI * 2 : o.ang + (Math.random() - .5) * (o.abre || 1);
          const v = vel * (.35 + Math.random() * .65);
          lista.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 1, d: 1 / (o.vida || 28) * (.7 + Math.random() * .6),
            r: (o.r || 2.5) * (.6 + Math.random() * .6), g: o.g == null ? .12 : o.g, c: cores[i % cores.length], conf: !!o.confete, giro: Math.random() * 6});
        }
      },
      passo(){
        let j = 0;
        for (const p of lista){
          p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= .97; p.t -= p.d; p.giro += .2;
          if (p.t > 0) lista[j++] = p;
        }
        lista.length = j;
      },
      desenhar(ctx){
        if (!lista.length) return;
        ctx.save();
        for (const p of lista){
          ctx.globalAlpha = Math.max(0, Math.min(1, p.t * 1.6)); ctx.fillStyle = p.c;
          if (p.conf){ const w = p.r * 2 * Math.abs(Math.cos(p.giro)) + .6; ctx.fillRect(p.x - w / 2, p.y - p.r, w, p.r * 2); }
          else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * Math.max(.2, p.t), 0, 7); ctx.fill(); }
        }
        ctx.restore();
      }
    };
  };

  /* Controle de videogame. mapa: {acao: [índices de botão]}; mudou(acao, apertado) só quando muda.
     Chamar o retorno uma vez por quadro. Analógico esquerdo vale como direcional (12–15). */
  fx.controle = function(mapa, mudou){
    const antes = {};
    return function(){
      let pads = [];
      try { pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected) : []; } catch(e){}
      for (const acao in mapa){
        const on = pads.some(p => mapa[acao].some(i => {
          if (p.buttons[i] && p.buttons[i].pressed) return true;
          const x = p.axes[0] || 0, y = p.axes[1] || 0;
          return (i === 12 && y < -.6) || (i === 13 && y > .6) || (i === 14 && x < -.6) || (i === 15 && x > .6);
        }));
        if (on !== !!antes[acao]){ antes[acao] = on; mudou(acao, on); }
      }
    };
  };

  /* Música em laço: notas em Hz (0 = silêncio), tocadas em colcheias. Respeita o botão de som. */
  fx.musica = function(o){
    let timer = 0, i = 0, prox = 0;
    const passo = 30 / (o.bpm || 120);
    function agenda(){
      const a = S.audio();
      if (!a || a.state !== 'running' || document.hidden){ prox = 0; return; }
      if (prox < a.currentTime) prox = a.currentTime + .05;
      while (prox < a.currentTime + .25){
        for (const v of o.vozes){
          const f = v.notas[i % v.notas.length];
          if (f) S.nota(f, passo * (v.dura || .9), v.tipo || 'triangle', v.vol || .02, prox - a.currentTime);
        }
        i++; prox += passo;
      }
    }
    return {
      tocar(){ if (!timer) timer = setInterval(agenda, 90); },
      parar(){ clearInterval(timer); timer = 0; prox = 0; }
    };
  };
})();
