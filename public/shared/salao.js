/* Salão de Jogos — utilidades compartilhadas: sons sintetizados, toast, armazenamento */
(function(){
  'use strict';
  const S = {};
  let ctx = null, on = true, bus = null, tom = 1, ecoVol = 0;

  // Progresso de jogo longo (S.progresso): o último valor visto de cada chave e as travadas
  // enquanto o jogador escolhe qual progresso fica (nada da memória grava por cima).
  const vistos = {}, travadas = new Set();
  const ordena = x => {
    if (Array.isArray(x)) return x.map(ordena);
    if (x && typeof x === 'object'){ const o = {}; Object.keys(x).sort().forEach(k => { o[k] = ordena(x[k]); }); return o; }
    return x;
  };
  /** Valor guardado da chave: texto bruto e forma canônica (chaves ordenadas, como o conta.js grava). */
  const lerBruto = k => { try { const s = localStorage.getItem('salao:' + k); return s == null ? {} : { raw: s, c: JSON.stringify(ordena(JSON.parse(s))) }; } catch(e){ return {}; } };

  /* Demonstração (?demo=1, a telinha "IA jogando" do dashboard, components/DemoJogo.tsx): sem som, sem cabeçalho,
     nada é gravado (o Salao.store guarda só na memória), sem estatística, nuvem, anúncio nem aviso de idade.
     O jogo que oferece demo lê Salao.demo, começa sozinho e deixa a IA jogar (e marca `demo: true` em GAMES). */
  let DEMO = false;
  /* #demo=1 (o que o dashboard usa: o fragmento sobrevive ao redirecionamento /x.html → /x da Vercel) ou ?demo=1 */
  try { DEMO = /(?:^|[?&#])demo=1(?:&|$)/.test(location.search.slice(1) + '#' + location.hash.slice(1)); } catch(e){}
  S.demo = DEMO;
  if (DEMO) document.documentElement.classList.add('salao-demo');
  const memDemo = {};
  /* Pausa da demonstração: o dashboard manda postMessage({ salaoDemo: 'pausar' | 'continuar' }) (mouse sobre o bloco).
     Pausado, os quadros pedidos pelo jogo (requestAnimationFrame) ficam na fila e a tela congela no último quadro;
     ao continuar, eles voltam a rodar (os jogos já limitam o dt, então nada "pula"). Vale para qualquer jogo com demo. */
  if (DEMO){
    const rafOrig = window.requestAnimationFrame.bind(window), cafOrig = window.cancelAnimationFrame.bind(window);
    let parado = false, fila = new Map(), seq = 0;
    window.requestAnimationFrame = cb => {
      if (!parado) return rafOrig(cb);
      const id = -(++seq); fila.set(id, cb); return id;
    };
    window.cancelAnimationFrame = id => { if (id < 0) fila.delete(id); else cafOrig(id); };
    window.addEventListener('message', e => {
      if (e.origin !== location.origin || !e.data || typeof e.data.salaoDemo !== 'string') return;
      const p = e.data.salaoDemo === 'pausar';
      if (p === parado) return;
      parado = p;
      if (!parado){ const f = [...fila.values()]; fila = new Map(); f.forEach(cb => rafOrig(cb)); }
    });
  }

  /* Proteção de conteúdo, em todas as páginas (dashboard, painel e jogos): sem copiar, recortar, colar, menu de
     contexto, seleção de texto, arrastar conteúdo nem imprimir. Captura de tela: o navegador não deixa o site
     bloqueá-la; aqui a página é coberta quando o atalho passa por ela (PrintScreen, Win+Shift+S, Cmd+Shift+3/4/5).
     No app Android o bloqueio é de verdade (FLAG_SECURE em MainActivity.java). */
  (function proteger(){
    const st = document.createElement('style');
    st.textContent = 'html{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}'
      + 'input,textarea,[contenteditable="true"]{-webkit-user-select:text;user-select:text}'
      + '.salao-capa{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;background:var(--bg);color:var(--ink);font-family:var(--body)}'
      + '@media print{body,.salao-capa{display:none !important}}';
    document.head.appendChild(st);

    const barra = e => e.preventDefault();
    ['copy', 'cut', 'paste', 'contextmenu'].forEach(t => window.addEventListener(t, barra, true));
    window.addEventListener('beforeinput', e => { if (/^insertFrom(Paste|Drop|Yank)/.test(e.inputType || '')) e.preventDefault(); }, true);
    /* só o que a página marcou como arrastável (ex.: ordem dos destaques no painel admin) continua arrastando */
    window.addEventListener('dragstart', e => {
      const el = e.target && e.target.nodeType === 1 ? e.target : null;
      if (!el || !el.closest('[draggable="true"]')) e.preventDefault();
    }, true);

    let capa = null, desde = 0;
    function cobrir(){
      desde = Date.now();
      if (capa) return;
      capa = document.createElement('div');
      capa.className = 'salao-capa'; capa.setAttribute('role', 'status');
      capa.textContent = 'Captura de tela não permitida. Mova o mouse ou toque para continuar.';
      document.documentElement.appendChild(capa);
    }
    /* fica até a pessoa voltar a interagir: o recorte do sistema não manda eventos para a página */
    const descobrir = () => { if (capa && Date.now() - desde > 1500){ capa.remove(); capa = null; } };
    ['pointermove', 'pointerdown', 'keydown'].forEach(t => window.addEventListener(t, descobrir, true));
    const ehPrint = e => e.key === 'PrintScreen' || e.code === 'PrintScreen';
    window.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key).toLowerCase() === 'p') e.preventDefault();
      if (ehPrint(e) || (e.metaKey && e.shiftKey)) cobrir();
    }, true);
    window.addEventListener('keyup', e => {
      if (!ehPrint(e)) return;
      cobrir();
      /* no Windows a imagem já foi para a área de transferência: troca por um texto vazio */
      try { navigator.clipboard.writeText(' ').catch(() => {}); } catch(err){}
    }, true);
  })();

  /* Tab em toda a plataforma: nunca anda por botões e campos; só mostra o status do jogo ou do personagem enquanto
     está apertada. Nenhum jogo recebe a tecla: quem quer um status próprio usa S.status.definir.
       S.status.definir(() => ({ titulo, texto, barras: [['Vida', 0..1]], linhas: [['Nível', 3]] }))   painel padrão com esses dados
       S.status.definir({ abrir: () => {...}, fechar: () => {...} })   tela do próprio jogo (abrir devolve false = painel padrão)
     Sem definir, o painel lê da página: barras e textos do HUD (#hud .barras, #hud .canto, #tarefa), os .stat e o
     que tiver data-status="Rótulo". */
  (function status(){
    let proprio = null, aberto = null, painel = null, timer = 0;
    const digitando = t => t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]');
    const txt = el => (el.innerText || el.textContent || '').replace(/\s*\n\s*/g, ' · ').replace(/\s+/g, ' ').trim();
    const visivel = el => !el.closest('[hidden]');
    function daPagina(){
      const h = document.querySelector('[data-header]'), barras = [], linhas = [], textos = [], ja = new Set();
      const linha = (n, v) => { if (v && !ja.has(n)){ ja.add(n); linhas.push([n, v]); } };
      const hud = document.getElementById('hud');
      if (hud && visivel(hud)){
        hud.querySelectorAll('.barras > i').forEach(i => {
          const b = i.querySelector('b'), r = i.getBoundingClientRect(), a = i.previousElementSibling;
          const nome = i.title || (a && a.tagName === 'SPAN' ? txt(a) : '') || { bVida: 'Vida', bColete: 'Colete' }[b && b.id];
          if (b && nome && visivel(i) && r.width) barras.push([nome, b.getBoundingClientRect().width / r.width]);
        });
        hud.querySelectorAll('#tarefa, .canto > *').forEach(el => { const t = visivel(el) ? txt(el) : ''; if (t) textos.push(t); });
      }
      document.querySelectorAll('[data-status]').forEach(el => { if (visivel(el)) linha(el.dataset.status, txt(el)); });
      document.querySelectorAll('.stat').forEach(el => {
        const n = el.querySelector('span'), v = el.querySelector('b');
        if (n && v && visivel(el)) linha(n.textContent.trim(), txt(v)); // textContent: o rótulo é maiúsculo só no CSS
      });
      return { titulo: h ? [h.dataset.title, h.dataset.em].filter(Boolean).join(' ') : document.title.split('·')[0].trim(), textos, barras, linhas };
    }
    const el = (tag, cls, t) => { const e = document.createElement(tag); if (cls) e.className = cls; if (t != null) e.textContent = t; return e; };
    function desenha(){
      let d = null;
      try { d = typeof proprio === 'function' ? proprio() : null; } catch(e){}
      d = d || daPagina();
      const cx = el('div', 'salao-status-cx');
      cx.append(el('p', 'eyebrow', 'Status'), el('h2', '', d.titulo || 'Jogo'));
      (d.textos || (d.texto ? [d.texto] : [])).forEach(t => cx.append(el('p', 'salao-status-txt', t)));
      if (d.barras && d.barras.length){
        const g = el('div', 'salao-status-barras');
        d.barras.forEach(([n, v]) => {
          const k = Math.round(Math.max(0, Math.min(1, v || 0)) * 100), i = el('i'), b = el('b');
          b.style.width = k + '%'; i.append(b); g.append(el('span', '', n), i, el('em', '', k + '%'));
        });
        cx.append(g);
      }
      if (d.linhas && d.linhas.length){
        const g = el('dl', 'salao-status-linhas');
        d.linhas.forEach(([n, v]) => g.append(el('dt', '', n), el('dd', '', v)));
        cx.append(g);
      }
      painel.replaceChildren(cx);
    }
    function abre(){
      if (aberto) return;
      if (proprio && proprio.abrir && proprio.abrir() !== false){ aberto = 'jogo'; return; }
      if (!document.body.dataset.game && !proprio) return;
      aberto = 'painel';
      painel = el('div', 'salao-status'); painel.setAttribute('role', 'status');
      desenha();
      document.body.appendChild(painel);
      timer = setInterval(desenha, 250);
    }
    function fecha(){
      if (aberto === 'jogo'){ try { if (proprio && proprio.fechar) proprio.fechar(); } catch(e){} }
      if (painel){ clearInterval(timer); painel.remove(); painel = null; }
      aberto = null;
    }
    const tab = e => e.code === 'Tab' || e.key === 'Tab';
    window.addEventListener('keydown', e => {
      if (!tab(e) || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (DEMO || e.repeat || !document.body || digitando(e.target) || (S.teclas && S.teclas.capturando())) return;
      if (document.querySelector('#duotri-acesso, #duotri-banido, #duotri-adulto, #duotri-testado, #duotri-avaliar, #duotri-indisponivel')) return;
      abre();
    }, true);
    window.addEventListener('keyup', e => { if (tab(e)){ e.stopImmediatePropagation(); fecha(); } }, true);
    window.addEventListener('blur', fecha);
    S.status = { definir(s){ fecha(); proprio = s || null; }, aberto: () => !!aberto };
  })();

  /* Pausa: só o jogador pausa (Esc, P ou o botão de pausa) e só ele continua. Trocar de aba ou de janela não pausa.
     No 'blur', o jogo solta as teclas e só pausa se !e.isTrusted: é o aviso do editor de teclas, aberto pelo jogador. */
  /* Esc/P segurados não ficam pausando e continuando */
  window.addEventListener('keydown', e => {
    if (e.repeat && (e.code === 'Escape' || e.code === 'KeyP') && !(e.target && e.target.closest && e.target.closest('input, textarea'))) e.stopImmediatePropagation();
  }, true);
  /** Mouse solto (pointerlockchange): chama fn só se foi pelo Esc. O navegador também solta o mouse ao trocar de aba ou
      janela, e isso não é pausa; a espera dá tempo de a perda de foco chegar. */
  S.soltouMouse = fn => setTimeout(() => { if (document.hasFocus() && !document.hidden && !document.pointerLockElement) fn(); }, 80);

  /* Aba escondida: o navegador para o requestAnimationFrame, o que congelaria a partida. Nos jogos, um Worker (que não é
     freado em segundo plano) dá o ritmo dos quadros até a aba voltar. */
  if (!DEMO){
    const rafOrig = window.requestAnimationFrame.bind(window);
    let fila = new Map(), rodando = fila, seq = 0, pedido = false, ultimo = 0, relogio = null, semWorker = false;
    const roda = t => {
      ultimo = t = Math.max(t, ultimo);
      rodando = fila; fila = new Map();
      rodando.forEach(cb => { try { cb(t); } catch(e){ setTimeout(() => { throw e; }, 0); } });
    };
    window.requestAnimationFrame = cb => {
      const id = ++seq; fila.set(id, cb);
      if (!pedido){ pedido = true; rafOrig(t => { pedido = false; roda(t); }); }
      return id;
    };
    window.cancelAnimationFrame = id => { fila.delete(id); rodando.delete(id); };
    const batida = () => { if (document.hidden && relogio) relogio.postMessage(0); };
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden || semWorker || !document.body || !document.body.dataset.game) return;
      if (!relogio){
        try {
          relogio = new Worker(URL.createObjectURL(new Blob(['let t=0;onmessage=()=>{clearTimeout(t);t=setTimeout(()=>postMessage(0),16)}'], { type: 'text/javascript' })));
          relogio.onmessage = () => { if (document.hidden){ roda(performance.now()); batida(); } };
        } catch(e){ semWorker = true; return; }
      }
      batida();
    });
  }

  /* Partida de um evento da Miolim City (jogador contra jogador, lib/cidade/eventos.ts): o jogo aberto por ela traz { jogo, evento }
     em sessionStorage "duotri-cidade". shared/evento.js conduz a partida (espera o adversário, relógio, lances, resultado).
     Duelo de pontos: a chave do recorde (evento.chave) passa a ter um valor só da partida, que começa do zero para os dois; o
     recorde de sempre continua sendo gravado.
     Frente a frente: o jogo usa Salao.evento.partida(). */
  let evento = null, eventoLido = false, mesa = null;
  const lerCidade = () => { try { return JSON.parse(sessionStorage.getItem('duotri-cidade') || 'null'); } catch(e){ return null; } };
  function eventoDe(){
    if (eventoLido || DEMO || !document.body) return evento;
    eventoLido = true;
    const c = lerCidade(), e = c && c.jogo && c.jogo === document.body.dataset.game && c.evento;
    if (e && typeof e.chave === 'string' && e.partida && !e.acabou) evento = e;
    return evento;
  }
  function guardaEvento(){
    const c = lerCidade();
    if (!c || !c.evento || c.evento.partida !== evento.partida) return;
    c.evento = evento;
    try { sessionStorage.setItem('duotri-cidade', JSON.stringify(c)); } catch(e){}
  }
  /** O jogo gravou "v" na chave do duelo: atualiza os pontos da partida e devolve o valor a gravar no recorde de sempre. */
  function placarEvento(e, v){
    const menor = /:melhor$/.test(e.chave), t = Date.now() + (e.desvio || 0);
    let real = 0; try { real = Number(JSON.parse(localStorage.getItem('salao:' + e.chave) || '0')) || 0; } catch(err){}
    e.valor = v;
    if (v > 0 && t >= e.inicio && t < e.fim && (!e.placar || (menor ? v < e.placar : v > e.placar))) e.placar = v;
    guardaEvento();
    setTimeout(() => window.dispatchEvent(new CustomEvent('duotri:evento')), 0);
    return menor ? (real ? Math.min(real, v) : v) : Math.max(real, v);
  }
  /** Partida frente a frente, para o jogo (null = jogo normal). Chame ao iniciar:
      primeiro          true = eu começo
      eu, rival         nomes, já seguros para innerHTML ("Você" e o apelido do adversário)
      embaralhar(a)     sorteio igual nos dois aparelhos
      receber           o jogo põe aqui async (texto, rapido) => false se o lance não vale. Recebe os lances do adversário e, ao
                        recarregar a página, todos desde o começo (rapido = sem animação, só para chegar à posição atual)
      jogar(texto, passa)  envia um lance meu (até 600 caracteres); passa = a vez vai para o adversário
      acabou(r)         fim pelas regras do jogo: true = venci, false = perdi, null = empate
      Esconda controles de modo, nova partida e desfazer com data-sem-partida. */
  function partidaDireta(){
    const e = eventoDe();
    if (mesa || !e || !e.direto) return mesa;
    let s = e.semente >>> 0;
    const sorteio = () => { s = (s + 0x6D2B79F5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const avisa = () => { if (mesa.mudou) mesa.mudou(); };
    return mesa = {
      primeiro: e.lado === (e.semente % 2 ? 'b' : 'a'), eu: 'Você', rival: String(e.rival || '').replace(/[<>&"'`]/g, '').trim() || 'Adversário',
      embaralhar(a){ for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(sorteio() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
      receber: null, saida: [], fim: undefined, mudou: null,
      jogar(texto, passa){ mesa.saida.push({ texto: String(texto), passa: !!passa }); avisa(); },
      acabou(r){ if (mesa.fim === undefined){ mesa.fim = r; avisa(); } },
    };
  }
  S.evento = { atual: eventoDe, guardar: guardaEvento, partida: partidaDireta };
  S.store = {
    get(k, d){
      const ev = eventoDe();
      if (ev && !ev.direto && k === ev.chave) return ev.valor || d;
      if (DEMO && Object.prototype.hasOwnProperty.call(memDemo, k)) return memDemo[k] === undefined ? d : JSON.parse(memDemo[k]);
      try { const v = localStorage.getItem('salao:' + k); return v == null ? d : JSON.parse(v); } catch(e){ return d; }
    },
    set(k, v){
      if (DEMO){ memDemo[k] = JSON.stringify(v); return; }
      if (travadas.has(k)) return;
      const ev = eventoDe();
      if (ev && !ev.direto && k === ev.chave && typeof v === 'number' && isFinite(v)) v = placarEvento(ev, v);
      try { localStorage.setItem('salao:' + k, JSON.stringify(v)); } catch(e){}
      if (k in vistos) vistos[k] = lerBruto(k);
    }
  };
  on = DEMO ? false : S.store.get('som', true);

  /* Progresso que a nuvem traz com o jogo já aberto (o conta.js grava no localStorage e dispara
     'duotri:dados'). Jogos que leem o save só ao abrir gravariam por cima dele na próxima vez.
     S.progresso(chaves, { jogando, pausar, salvar }):
       - antes de começar e sem progresso no aparelho: recarrega a página com o da conta;
       - jogando, ou com progresso próprio no aparelho: pausa e pergunta qual fica.
     Com a chave registrada, o conta.js não mescla sozinho quando os dois lados mudaram:
     traz o da conta e deixa a escolha para cá. */
  S.progressoChaves = new Set();
  S.progressoConflitos = new Set();
  S.progresso = function(chaves, o){
    chaves = [].concat(chaves); o = o || {};
    chaves.forEach(k => { vistos[k] = lerBruto(k); S.progressoChaves.add(k); });
    let aberto = false;
    window.addEventListener('duotri:dados', () => {
      if (aberto) return;
      const antes = {};
      const mudou = chaves.filter(k => { const r = lerBruto(k); return r.c !== undefined && r.c !== vistos[k].c; });
      if (!mudou.length) return;
      chaves.forEach(k => { antes[k] = vistos[k]; vistos[k] = lerBruto(k); travadas.add(k); });
      const jogando = !!(o.jogando && o.jogando());
      // Conflito: o conta.js viu as duas versões mudarem (ex.: progresso offline aqui e em outro aparelho).
      const conflito = mudou.some(k => S.progressoConflitos.has(k) && antes[k].c !== undefined && antes[k].c !== 'null');
      mudou.forEach(k => S.progressoConflitos.delete(k));
      if (!jogando && !conflito){ location.reload(); return; }

      aberto = true;
      try { o.pausar && o.pausar(); } catch(e){}
      try { document.exitPointerLock && document.exitPointerLock(); } catch(e){}
      const m = document.createElement('div');
      m.className = 'salao-progresso';
      m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
      m.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;overflow:auto;padding:16px;background:rgba(0,0,0,.62)';
      m.innerHTML = '<div style="margin:auto;max-width:420px;width:100%;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:20px 20px 16px;box-shadow:0 18px 50px rgba(0,0,0,.5)">'
        + '<div class="eyebrow">Sua conta</div><h2 style="margin:.2em 0 .4em">Progresso de outro aparelho</h2>'
        + '<p style="color:var(--muted);margin:0 0 14px">Chegou da nuvem um progresso salvo em outro aparelho. Qual você quer manter?</p>'
        + '<div class="row" style="display:flex;flex-wrap:wrap;gap:8px"><button class="btn primary" data-p="conta">Carregar o da conta</button><button class="btn" data-p="aqui">Manter o deste aparelho</button></div></div>';
      document.body.appendChild(m);
      m.querySelector('[data-p="conta"]').onclick = () => location.reload();
      m.querySelector('[data-p="aqui"]').onclick = () => {
        m.remove(); aberto = false;
        chaves.forEach(k => travadas.delete(k));
        // Regrava o que havia aqui (novo horário: sobe e vence na nuvem) e, jogando, o estado atual.
        mudou.forEach(k => { if (antes[k].raw != null){ try { S.store.set(k, JSON.parse(antes[k].raw)); } catch(e){} } });
        if (jogando){ try { o.salvar && o.salvar(); } catch(e){} }
      };
      setTimeout(() => { const b = m.querySelector('.primary'); b && b.focus(); }, 0);
    });
  };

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
  S.markPlayed = function(id){ const r = S.store.get('recentes', []).filter(x => x !== id); r.unshift(id); S.store.set('recentes', r.slice(0, 8)); S.store.set(id + ':aberturas', (+S.store.get(id + ':aberturas', 0) || 0) + 1); contarJogo(id); };

  /* Estatística de cada jogo (aba "Estatísticas" do painel admin): toda abertura entra numa fila em
     localStorage "duotri-estat" ({ "<id>|<AAAA-MM-DD>": { a: aberturas, j: 1 se é o 1º acesso deste navegador } })
     e é enviada ao Firestore quando há nuvem: estatisticas/{id} (aberturas, jogadores, ultima) e
     estatisticas_dia/{dia}_{id} (aberturas do dia). Offline, acumula e envia depois. */
  const ESTAT = 'duotri-estat', JOGOU = 'duotri-jogou';
  const lerJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch(e){ return d; } };
  const gravarJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
  function diaLocal(){ const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function contarJogo(id){
    if (!/^[a-z0-9-]{1,40}$/.test(id)) return;
    const fila = lerJSON(ESTAT, {}), k = id + '|' + diaLocal();
    const e = fila[k] || { a: 0, j: 0 };
    e.a = Math.min(e.a + 1, 100);
    const jogou = lerJSON(JOGOU, []);
    if (Array.isArray(jogou) && !jogou.includes(id)){ e.j = 1; jogou.push(id); gravarJSON(JOGOU, jogou); }
    fila[k] = e; gravarJSON(ESTAT, fila);
    enviarEstatisticas();
  }
  let enviandoEstat = false;
  function enviarEstatisticas(){
    const N = S.nuvem;
    if (enviandoEstat || !N || !N.ativo || (window.DUOTRI_CONFIG || {}).estatisticas === false) return;
    const fila = lerJSON(ESTAT, {}), chaves = Object.keys(fila).slice(0, 100);
    if (!chaves.length) return;
    const escritas = [];
    chaves.forEach(k => {
      const [id, dia] = k.split('|'), e = fila[k];
      if (!e || !(e.a > 0)) return;
      escritas.push(N.escrita('estatisticas/' + id, {}, { mesclar: true, agora: ['ultima'], somar: { aberturas: e.a, jogadores: e.j ? 1 : 0 } }));
      escritas.push(N.escrita('estatisticas_dia/' + dia + '_' + id, { jogo: id, dia }, { mesclar: true, somar: { aberturas: e.a } }));
    });
    enviandoEstat = true;
    (escritas.length ? N.gravar(escritas) : Promise.resolve())
      .then(() => {
        // tira da fila só o que foi enviado (o que chegou durante o envio fica para a próxima)
        const agora = lerJSON(ESTAT, {});
        chaves.forEach(k => {
          const e = agora[k], s = fila[k];
          if (!e || !s) return;
          e.a -= s.a; if (s.j) e.j = 0;
          if (e.a <= 0) delete agora[k];
        });
        gravarJSON(ESTAT, agora);
      })
      .catch(err => { if (err && err.http >= 400 && err.http < 500) gravarJSON(ESTAT, {}); }) // recusado pelas regras: descarta
      .then(() => { enviandoEstat = false; });
  }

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
    if (id && !DEMO) S.markPlayed(id);
    if (eventoDe()) S.loadScript('evento.js').catch(() => {});
  });

  /* Tela cheia, igual em todos os jogos.
     Padrão: a página inteira (título some, área de jogo cresce; ver html.tela-cheia em salao.css).
     Com <... data-imersivo> (o palco), ele ocupa a tela toda (classe .cheio + html.semrolar).
     <body data-orientacao="paisagem|retrato"> trava a orientação no celular quando dá.
     Sem a API do navegador (iPhone, app), o modo em CSS sozinho já ocupa a tela. */
  const raiz = document.documentElement;
  const nativo = () => document.fullscreenElement || document.webkitFullscreenElement;
  let cheia = false;
  const ouvintes = [];
  function syncCheia(b){
    b.setAttribute('aria-pressed', String(cheia));
    b.title = cheia ? 'Sair da tela cheia' : 'Tela cheia';
    const l = b.querySelector('[data-tela-cheia-label]'); if (l) l.textContent = cheia ? 'Sair' : 'Tela cheia';
    const a = b.querySelector('[data-fs-in]'), z = b.querySelector('[data-fs-out]');
    if (a) a.style.display = cheia ? 'none' : ''; if (z) z.style.display = cheia ? '' : 'none';
  }
  function aplica(v){
    cheia = v;
    raiz.classList.toggle('tela-cheia', v);
    const im = document.querySelector('[data-imersivo]');
    if (im){ im.classList.toggle('cheio', v); raiz.classList.toggle('semrolar', v); }
    document.querySelectorAll('[data-tela-cheia-btn]').forEach(syncCheia);
    medeTopo();
    /* jogos que só escutam window.resize também se reajustam no modo só-CSS */
    requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
      ouvintes.forEach(f => { try { f(v); } catch(e){} });
    });
  }
  function trava(){
    const o = document.body && document.body.dataset.orientacao, so = screen.orientation;
    if (o && so && so.lock) so.lock(o === 'retrato' ? 'portrait' : 'landscape').catch(() => {});
  }
  S.telaCheia = {
    ativa: () => cheia,
    /* alternar() inverte; alternar(true|false) força */
    alternar(v){
      v = v == null ? !cheia : !!v;
      if (v === cheia) return;
      aplica(v);
      try {
        if (v && !nativo()){
          const f = raiz.requestFullscreen || raiz.webkitRequestFullscreen;
          const p = f && f.call(raiz, {navigationUI: 'hide'});
          if (p && p.then) p.then(trava, () => {});
        } else if (!v && nativo()){
          const f = document.exitFullscreen || document.webkitExitFullscreen;
          const p = f && f.call(document);
          if (p && p.catch) p.catch(() => {});
        }
      } catch(e){}
    },
    /* fn(ativa) depois de cada troca, com o layout já aplicado */
    on(fn){ ouvintes.push(fn); }
  };
  /* Saiu pelo Esc/gesto do navegador: desfaz o modo em CSS */
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { if (!nativo() && cheia) aplica(false); }));
  /* Qualquer botão com data-tela-cheia-btn alterna (cabeçalho e menus dos jogos) */
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-tela-cheia-btn]');
    if (!b) return;
    S.telaCheia.alternar(); b.blur(); /* sem foco, Espaço/Enter seguem para o jogo */
  });

  /* --topo: onde a área de jogo começa (fim do cabeçalho + respiro), usado por --palco-h */
  function medeTopo(){
    const h = document.querySelector('header[data-header]'); if (!h) return;
    const gap = parseFloat(getComputedStyle(h.parentElement).rowGap) || 0;
    raiz.style.setProperty('--topo', Math.round(h.getBoundingClientRect().bottom + window.scrollY + gap + 16) + 'px');
  }

  /* Jogo aberto por um estande da Miolim City (/miolim-city, components/Cidade.tsx): a aba guarda { jogo } em sessionStorage
     "duotri-cidade" e, só nesse jogo, todo link de volta à plataforma (href="../") leva de novo à cidade, no mesmo estande.
     O endereço é trocado no clique, antes de qualquer outro ouvinte, para valer também nos links que o jogo cria depois;
     data-saida mantém a saída como oportunidade de anúncio (anuncios.js). O dashboard apaga a marca ao abrir. */
  S.daCidade = function(){
    try { const c = JSON.parse(sessionStorage.getItem('duotri-cidade') || 'null'); return !!c && !!document.body && !!document.body.dataset.game && c.jogo === document.body.dataset.game; } catch(e){ return false; }
  };
  window.addEventListener('click', e => {
    const a = e.target && e.target.closest && e.target.closest('a[href="../"]');
    if (!a || DEMO || !S.daCidade()) return;
    a.setAttribute('href', '../miolim-city'); a.setAttribute('data-saida', '');
  }, true);

  /* Cabeçalho padrão: <header data-header data-title="..." data-em="..." data-sub="..."> */
  /* Marca Miolim (mesma de components/Logo.tsx) */
  S.LOGO_MARK = '<svg class="logo-mark" viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="11" fill="#171c24" stroke="#2a323e"/><circle cx="14.5" cy="15" r="6.5" fill="#e9b75f"/><path d="M26 8.5 L33 20.5 H19Z" fill="#ff7f8e" style="mix-blend-mode:screen"/><rect x="16" y="20.5" width="13" height="13" rx="3" fill="#5ad2e6" style="mix-blend-mode:screen"/></svg>';

  S.header = function(el){
    const t = el.dataset;
    el.className = 'top';
    el.innerHTML = `
      <nav class="duo-nav" aria-label="Miolim">
        <a class="duo-logo" href="../" aria-label="Miolim — início">${S.LOGO_MARK}<span class="wordmark">mio<b>lim</b></span></a>
        <span class="nav-title" aria-hidden="true">${t.title}${t.em ? ' <em>' + t.em + '</em>' : ''}</span>
        <div class="top-actions">
          <button class="icon-btn" data-sound-btn aria-pressed="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path data-sound-waves d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>
            <span data-sound-label>Som ligado</span>
          </button>
          <button class="icon-btn" data-tela-cheia-btn aria-pressed="false" title="Tela cheia">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path data-fs-in d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/><path data-fs-out style="display:none" d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/></svg>
            <span data-tela-cheia-label>Tela cheia</span>
          </button>
          <a class="back" href="../">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            <span>${S.daCidade() ? 'Voltar à cidade' : 'Todos os jogos'}</span>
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
    /* Jogo feito para a tela deitada: no celular em pé, convite para girar ou entrar em tela cheia (só CSS decide quando aparece) */
    if (document.body && document.body.dataset.orientacao === 'paisagem'){
      const g = document.createElement('button');
      g.type = 'button'; g.className = 'gire'; g.setAttribute('data-tela-cheia-btn', '');
      g.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 12a9 9 0 0 0 6 8.5M21 12a9 9 0 0 0-6-8.5"/></svg><span>Melhor com o celular deitado: gire a tela ou toque para jogar em tela cheia</span>';
      el.appendChild(g);
    }
  };
  document.querySelectorAll('header[data-header]').forEach(S.header);
  const cab = document.querySelector('header[data-header]');
  if (cab){
    medeTopo();
    if (window.ResizeObserver) new ResizeObserver(medeTopo).observe(cab);
    window.addEventListener('load', medeTopo);
  }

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

  /* Nuvem (Firebase: shared/config.js + shared/nuvem.js) e conta (shared/conta.js), sem bloquear o jogo */
  if (!DEMO) S.loadScript('config.js').catch(() => {})
    .then(() => { exigirSemBloqueador(); return S.loadScript('nuvem.js').catch(() => {}); })
    .then(() => { contarVisita(); enviarEstatisticas(); lerPlataforma(); carregarAnuncios(); return S.loadScript('conta.js'); })
    .catch(() => {});

  /* Anúncios (shared/anuncios.js): só com o ID do AdSense em config.js, fora do app nativo e do painel admin.
     Ligar/desligar fica em plataforma.anuncios (painel admin); o módulo decide sozinho a cada mudança. */
  function carregarAnuncios(){
    const a = (window.DUOTRI_CONFIG || {}).anuncios;
    if (!a || !/^ca-pub-\d+$/.test(String(a.adsense || '').trim()) || window.Capacitor || /painel_admin/.test(location.pathname)) return;
    S.loadScript('anuncios.js').catch(() => {});
  }

  /* Bloqueador de anúncios ligado = página travada até pausar (shared/acesso.js). Fora do painel admin (para nunca
     trancar o admin) e das páginas legais, que precisam continuar abertas a todos. */
  function exigirSemBloqueador(){
    const a = (window.DUOTRI_CONFIG || {}).anuncios;
    if (!a || !a.exigirSemBloqueador || !/^ca-pub-\d+$/.test(String(a.adsense || '').trim())) return;
    if (window.Capacitor || /^\/(painel_admin|privacidade|termos)(\/|\.html|$)/.test(location.pathname)) return;
    S.loadScript('acesso.js').catch(() => {});
  }

  /* Configuração geral editada em /painel_admin (documento plataforma/config no Firestore):
     { desativados: [ids], destaques: [ids], adultos: [ids], lancamentos: { id: { data, novo } }, fases: { id: { fase, destacar } }, anuncios: { ativo, banners, intervalos, frequencia } }. Fica em S.plataforma, sai no evento "duotri:plataforma"
     e é guardada no aparelho (fora do Salao.store, para não ir para a conta) para valer offline. */
  const PLAT_KEY = 'duotri-plataforma';
  S.plataforma = null;
  try { const c = JSON.parse(localStorage.getItem(PLAT_KEY) || 'null'); if (c && Array.isArray(c.desativados)) S.plataforma = c; } catch(e){}
  /* Fila de lançamento (aba "Lançamentos" do painel; mesma regra de faseGravada/faseDe em lib/plataforma.ts):
     fases[id].fase = desenvolvimento | implantacao | agendado | lancado. Sem fase gravada: registrado em
     lancamentos = lançado; não registrado (jogo novo) = desenvolvimento; sem registro nenhum = lançado.
     Agendado com a data já passada = lançado. Só "desenvolvimento" bloqueia o link, menos na prévia do admin. */
  function faseDe(p, id){
    const l = (p && p.lancamentos) || {};
    const f = p && p.fases && p.fases[id] && p.fases[id].fase;
    if (f === 'agendado'){
      const d = l[id] && l[id].data;
      const t = d ? new Date(d.length === 10 ? d + 'T00:00' : d).getTime() : NaN;
      return t <= Date.now() ? 'lancado' : 'agendado';
    }
    if (f) return f;
    return !Object.keys(l).length || l[id] ? 'lancado' : 'desenvolvimento';
  }
  S.fase = id => faseDe(S.plataforma, id || (document.body && document.body.dataset.game));
  /* Painel admin logado neste navegador (marca gravada por lib/plataforma.ts, vale 12 h). */
  function previaAdmin(){
    try { return Number(localStorage.getItem('duotri-admin-previa')) > Date.now(); } catch(e){ return false; }
  }
  /* Testador aprovado neste aparelho (marca gravada pelo conta.js ao conferir testadores/{uid}, vale 7 dias):
     nos jogos em homologação (fase implantacao) e nos já lançados que ele pediu para avaliar e o admin aprovou
     ("jogos" da marca), mostra o botão de avaliação (shared/testes.js). */
  function marcaTestador(){
    try { const m = JSON.parse(localStorage.getItem('duotri-testador') || 'null'); return m && m.ate > Date.now() ? m : null; } catch(e){ return null; }
  }
  const pedidoAprovado = id => { const m = marcaTestador(); return !!m && Array.isArray(m.jogos) && m.jogos.indexOf(id) >= 0; };
  /* Já avaliado neste aparelho (cópia gravada por shared/testes.js): segue travado mesmo sem a conta conectada.
     Devolve o uid de quem avaliou, ou ''. */
  S.testadoAqui = function(id){
    try {
      for (let i = 0; i < localStorage.length; i++){
        const k = localStorage.key(i) || '';
        if (k.indexOf('duotri-teste:') !== 0 || !k.endsWith(':' + id)) continue;
        const r = JSON.parse(localStorage.getItem(k) || 'null');
        if (r && r.feito) return k.split(':')[1];
      }
    } catch(e){}
    return '';
  };
  let testesJs = null, querTeste = false;
  function botaoTeste(on){
    querTeste = on;
    if (!on){ if (S.testesUI) S.testesUI.esconder(); return; }
    if (S.testesUI){ S.testesUI.mostrar(); return; }
    if (!testesJs) testesJs = S.loadScript('testes.js').then(() => { if (S.testesUI && querTeste) S.testesUI.mostrar(); }).catch(() => { testesJs = null; });
  }
  S.reaplicarPlataforma = () => { if (S.plataforma) aplicarPlataforma(S.plataforma); };
  function aplicarPlataforma(p){
    S.plataforma = p;
    window.dispatchEvent(new CustomEvent('duotri:plataforma', { detail: p }));
    avisoAdulto();
    const id = document.body && document.body.dataset.game;
    const fase = id && p ? faseDe(p, id) : 'lancado';
    const desativado = !!(id && p && p.desativados.indexOf(id) >= 0);
    const emDev = fase === 'desenvolvimento';
    const testando = !!id && !desativado && (fase === 'implantacao' ? !!marcaTestador() || !!S.testadoAqui(id) : fase === 'lancado' && pedidoAprovado(id));
    const fora = desativado || (emDev && !previaAdmin());
    botaoTeste(testando);
    let selo = document.getElementById('duotri-previa');
    if (emDev && !fora && !testando && !selo){
      selo = document.createElement('div');
      selo.id = 'duotri-previa';
      selo.className = 'previa-admin';
      selo.textContent = 'Em desenvolvimento · prévia do admin';
      document.body.appendChild(selo);
    } else if (!(emDev && !fora && !testando) && selo) selo.remove();
    let aviso = document.getElementById('duotri-indisponivel');
    if (!fora){ if (aviso) aviso.remove(); return; }
    if (aviso) return;
    aviso = document.createElement('div');
    aviso.id = 'duotri-indisponivel';
    aviso.className = 'indisponivel';
    aviso.setAttribute('role', 'alertdialog');
    aviso.innerHTML = desativado
      ? '<div><strong>Jogo indisponível</strong><p>Este jogo foi desativado temporariamente na plataforma.</p><a class="btn" href="../">Ver todos os jogos</a></div>'
      : '<div><strong>Jogo em desenvolvimento</strong><p>Este jogo ainda está sendo preparado e logo chega ao Miolim.</p><a class="btn" href="../">Ver todos os jogos</a></div>';
    document.body.appendChild(aviso);
  }
  /* Jogo para maiores de 18 anos: marcado no painel admin (plataforma.adultos). Sem essa lista (primeira visita
     offline, nuvem desligada), vale o <body data-adulto> da página. O aviso aparece TODA vez que o jogo abre
     (nada é guardado) e cobre a página até a confirmação; "não" leva de volta à plataforma.
     <body data-adulto="texto"> troca a descrição padrão pelo motivo do jogo. */
  let adultoOk = false;
  S.adulto = { ativo: () => !!document.getElementById('duotri-adulto'), confirmado: () => adultoOk };
  function ehAdulto(){
    const b = document.body, id = b && b.dataset.game;
    if (!id) return false;
    const lista = S.plataforma && Array.isArray(S.plataforma.adultos) ? S.plataforma.adultos : null;
    return lista ? lista.indexOf(id) >= 0 : b.hasAttribute('data-adulto');
  }
  function travaTeclas(e){
    // Travado pelo bloqueador de anúncios (shared/acesso.js): só a tela de aviso usa o teclado.
    const ac = document.getElementById('duotri-acesso');
    const ban = document.getElementById('duotri-banido');
    if (ac && !(ban && ban.contains(e.target))){ e.stopImmediatePropagation(); if (e.key === 'Escape' || (e.key !== 'Tab' && !ac.contains(e.target))) e.preventDefault(); return; }
    // Digitando na avaliação de teste (shared/testes.js): as teclas não chegam ao jogo.
    const fb = document.getElementById('duotri-avaliar');
    if (fb && fb.contains(e.target)){ e.stopImmediatePropagation(); return; }
    const g = ban || document.getElementById('duotri-adulto') || document.getElementById('duotri-testado');
    if (!g) return;
    if (!g.contains(e.target)) { e.stopImmediatePropagation(); if (e.key !== 'Tab') e.preventDefault(); }
  }
  function avisoAdulto(){
    if (!document.body) return;
    let gate = document.getElementById('duotri-adulto');
    if (adultoOk || !ehAdulto()){
      if (gate){ gate.remove(); document.body.classList.remove('duotri-gate'); }
      return;
    }
    if (gate) return;
    const h = document.querySelector('[data-header]');
    const nome = h ? [h.dataset.title, h.dataset.em].filter(Boolean).join(' ') : (document.title.split('·')[0] || '').trim();
    const motivo = document.body.getAttribute('data-adulto');
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    gate = document.createElement('div');
    gate.id = 'duotri-adulto';
    gate.className = 'adulto';
    gate.setAttribute('role', 'alertdialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'duotri-adulto-tit');
    gate.innerHTML = '<div class="adulto-box"><span class="adulto-selo" aria-hidden="true">18+</span>'
      + '<h2 id="duotri-adulto-tit">Jogo para maiores de 18 anos</h2>'
      + '<p>' + (nome ? '<b>' + esc(nome) + '</b> ' : 'Este jogo ') + 'tem conteúdo indicado só para adultos'
      + (motivo ? ': ' + esc(motivo) : ', como violência intensa') + '. Você tem 18 anos ou mais?</p>'
      + '<div class="adulto-row"><button type="button" class="btn primary" data-sim>Sim, tenho 18 anos ou mais</button>'
      + '<button type="button" class="btn" data-nao>Não, tenho menos de 18</button></div></div>';
    gate.querySelector('[data-sim]').onclick = () => {
      adultoOk = true;
      gate.remove();
      document.body.classList.remove('duotri-gate');
      window.dispatchEvent(new CustomEvent('duotri:adulto', { detail: true }));
    };
    gate.querySelector('[data-nao]').onclick = () => {
      gate.querySelector('.adulto-box').innerHTML = '<span class="adulto-selo" aria-hidden="true">18+</span>'
        + '<h2 id="duotri-adulto-tit">Este jogo não é para você</h2>'
        + '<p>' + (nome ? esc(nome) : 'Este jogo') + ' é indicado só para maiores de 18 anos. O Miolim tem muitos outros jogos para você se divertir.</p>'
        + '<div class="adulto-row"><a class="btn primary" href="../">Ver todos os jogos</a></div>';
      const a = gate.querySelector('a'); if (a) a.focus();
    };
    document.body.classList.add('duotri-gate');
    document.body.appendChild(gate);
    setTimeout(() => { const b = gate.querySelector('[data-sim]'); if (b) b.focus(); }, 0);
  }
  ['keydown', 'keyup', 'keypress'].forEach(t => window.addEventListener(t, travaTeclas, true));
  const iniciarPlataforma = () => (S.plataforma ? aplicarPlataforma(S.plataforma) : avisoAdulto());
  if (DEMO){ /* demonstração: sem aviso de idade nem bloqueio de fase (quem decide mostrar é o dashboard) */ }
  else if (document.body) iniciarPlataforma();
  else document.addEventListener('DOMContentLoaded', iniciarPlataforma);
  function lerPlataforma(){
    if (!S.nuvem || !S.nuvem.ativo) return;
    S.nuvem.ler('plataforma/config')
      .then(p => {
        if (!p || !Array.isArray(p.desativados) || !Array.isArray(p.destaques)) return;
        const l = p.lancamentos;
        const fs = p.fases;
        const an = p.anuncios;
        const novo = {
          desativados: p.desativados, destaques: p.destaques,
          lancamentos: l && typeof l === 'object' && !Array.isArray(l) ? l : {},
          fases: fs && typeof fs === 'object' && !Array.isArray(fs) ? fs : {},
          anuncios: an && typeof an === 'object' && !Array.isArray(an) ? an : { ativo: false },
        };
        if (Array.isArray(p.adultos)) novo.adultos = p.adultos.map(String);
        try { localStorage.setItem(PLAT_KEY, JSON.stringify(novo)); } catch(e){}
        aplicarPlataforma(novo);
      })
      .catch(() => {});
  }

  /* Contador geral de visitas (documento visitas/geral no Firestore): uma por sessão do navegador.
     total = sessões; visitantes = navegadores diferentes. Incremento atômico, limitado a +1 pelas regras.
     O resultado fica em S.visitas = { total, visitantes } e sai no evento "duotri:visitas". */
  S.visitas = null;
  function contarVisita(){
    const cfg = window.DUOTRI_CONFIG || {};
    const N = S.nuvem;
    if (!N || !N.ativo || cfg.visitas === false) return;
    let nova = false, visitante = false;
    try { nova = !sessionStorage.getItem('duotri-visita'); } catch(e){}
    try { visitante = !localStorage.getItem('duotri-visitante'); } catch(e){}
    const pedido = nova || visitante
      ? N.gravar([N.escrita('visitas/geral', {}, { mesclar: true, somar: { total: nova ? 1 : 0, visitantes: visitante ? 1 : 0 } })])
          .then(r => ({ total: r[0][0], visitantes: r[0][1] }))
      : N.ler('visitas/geral').then(d => d && { total: d.total || 0, visitantes: d.visitantes || 0 });
    pedido
      .then(v => {
        if (!v || typeof v.total !== 'number') return;
        // só marca depois de gravar: offline, a visita é contada na próxima vez
        try { sessionStorage.setItem('duotri-visita', '1'); } catch(e){}
        try { localStorage.setItem('duotri-visitante', '1'); } catch(e){}
        S.visitas = v;
        window.dispatchEvent(new CustomEvent('duotri:visitas', { detail: v }));
      })
      .catch(() => {});
  }

  /* Funcionar offline no navegador: service worker na raiz do site (não usado dentro do app nativo) */
  if (!DEMO && 'serviceWorker' in navigator && !window.Capacitor && (location.protocol === 'https:' || location.hostname === 'localhost')){
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(new URL('../sw.js', S.base).href).catch(() => {});
    });
  }
})();
