/* Salão de Jogos — teclas configuráveis (opcional, depois de salao.js).

   O jogo continua escutando as teclas originais dele. Este módulo só traduz: quando o jogador troca
   "Chute: K" por "Chute: Y", apertar Y chega ao jogo como K, e o K físico deixa de valer.

   Salao.teclas.definir({
     acoes: [{ id:'pass', nome:'Passe', padrao:['KeyJ','Space'] }, ...],    // sempre ativas; ou ['pass', 'Passe', 'KeyJ', 'Space']
     perfis: [{ id:'j1', nome:'Jogador 1', grupo:'2p', acoes:[...] }, ...], // opcional (ex.: 1 jogador × 2 jogadores)
     ativos: () => ['j1','j2'],                                             // perfis ativos agora (padrão: o 1º)
     pausar: () => {}                                                       // opcional, chamado ao abrir o editor
   });
   Salao.teclas.editor(el)   monta o editor dentro de el (o botão "Teclas" do cabeçalho abre um modal com ele)
   Salao.teclas.abrir()      abre o modal; qualquer [data-teclas-btn] também abre
   Salao.teclas.de(acao[, perfil]) → códigos escolhidos;  Salao.teclas.nome(code) → rótulo
   Salao.teclas.on(fn)       depois de cada troca
   Ajuda: <span data-k="acao"> mostra as teclas da ação; <span data-k1="acao"> só a primeira;
   data-k="move" (cima/esquerda/baixo/direita). Os .kbd com a tecla original são atualizados sozinhos.
   Esc nunca é atribuível (pausa/fecha), nem Tab (status do jogo, Salao.status em salao.js). Salvo em <jogo>:teclas. */
(function(){
  'use strict';
  const S = window.Salao; if (!S) return;
  const ESPECIAIS = { Space: 'Espaço', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'Shift E', ShiftRight: 'Shift D',
    ControlLeft: 'Ctrl E', ControlRight: 'Ctrl D', AltLeft: 'Alt', AltRight: 'AltGr', Enter: 'Enter', NumpadEnter: 'Enter (num.)', Tab: 'Tab',
    CapsLock: 'Caps', Backspace: 'Backspace', Delete: 'Delete', Insert: 'Insert', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn',
    MetaLeft: 'Win', MetaRight: 'Win', ContextMenu: 'Menu' };
  const ABNT = { Backquote: "'", Minus: '-', Equal: '=', BracketLeft: '´', BracketRight: '[', Backslash: ']', Semicolon: 'Ç', Quote: '~',
    Comma: ',', Period: '.', Slash: ';', IntlRo: '/', IntlBackslash: '\\' };
  let layout = null;
  try { navigator.keyboard.getLayoutMap().then(m => { layout = m; if (cfg) aplica(); }).catch(() => {}); } catch(e){}

  function nome(c){
    if (!c) return '—';
    if (ESPECIAIS[c]) return ESPECIAIS[c];
    const l = layout && layout.get(c);
    if (l && l.trim()) return l.toUpperCase();
    if (/^Key[A-Z]$/.test(c)) return c.slice(3);
    if (/^Digit\d$/.test(c)) return c.slice(5);
    if (/^Numpad/.test(c)) return 'Num ' + c.slice(6);
    if (/^F\d+$/.test(c)) return c;
    return ABNT[c] || c;
  }
  /* e.key que o jogo esperaria para a tecla original (jogos que leem e.key) */
  function chave(c, shift){
    if (/^Key[A-Z]$/.test(c)) return shift ? c.slice(3) : c.slice(3).toLowerCase();
    if (/^Digit\d$/.test(c)) return c.slice(5);
    if (/^Numpad\d$/.test(c)) return c.slice(6);
    if (c === 'Space') return ' ';
    if (/^Shift/.test(c)) return 'Shift';
    if (/^Control/.test(c)) return 'Control';
    if (/^Alt/.test(c)) return 'Alt';
    if (/^Meta/.test(c)) return 'Meta';
    if (c === 'NumpadEnter') return 'Enter';
    const sim = { Comma: ',', Period: '.', Slash: '/', Minus: '-', Equal: '=', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Backquote: '`' };
    return sim[c] || c;
  }

  let cfg = null, jogo = '', salvo = {}, ouvintes = [], editores = [];
  /* perfis normalizados: [{id, nome, grupo, acoes:[{id, nome, padrao:[...], slots}]}]; o perfil '' guarda as ações gerais */
  let perfis = [];
  const chaveDe = (p, a) => p ? p + '.' + a : a;
  function escolhidas(p, a){
    const v = salvo[chaveDe(p.id, a.id)];
    const base = Array.isArray(v) ? v : a.padrao;
    return Array.from({ length: a.slots }, (_, i) => typeof base[i] === 'string' && base[i] !== 'Escape' && (base[i] !== 'Tab' || a.padrao.includes('Tab')) ? base[i] : null);
  }
  const ativos = () => {
    const ids = cfg.ativos ? cfg.ativos() : (cfg.perfis && cfg.perfis[0] ? [cfg.perfis[0].id] : []);
    return perfis.filter(p => p.id === '' || ids.includes(p.id));
  };
  /* perfis que podem estar ativos juntos não podem repetir tecla */
  const vizinhos = p => perfis.filter(q => q === p || q.id === '' || p.id === '' || (p.grupo && q.grupo === p.grupo));

  let traduz = new Map(), padroes = new Set(), assinatura = '';
  const assina = () => ativos().map(p => p.id).join('|');
  function aplica(){
    traduz = new Map(); padroes = new Set(); assinatura = assina();
    for (const p of ativos()) for (const a of p.acoes){
      a.padrao.forEach(c => padroes.add(c));
      escolhidas(p, a).forEach((c, i) => { if (c && !traduz.has(c)) traduz.set(c, a.padrao[i] || a.padrao[0]); });
    }
    ajuda();
    editores = editores.filter(f => f());
    ouvintes.forEach(f => { try { f(); } catch(e){} });
  }

  /* ===== Tradução das teclas (antes de qualquer ouvinte do jogo) ===== */
  const nossos = new WeakSet(), apertadas = new Map();
  const digitando = t => t && t.closest && t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
  function intercepta(e){
    if (nossos.has(e) || !cfg) return;
    if ((dlg && !dlg.hidden) || captura){ if (e.type === 'keydown') teclaNoModal(e); e.stopImmediatePropagation(); return; }
    if (digitando(e.target) || e.code === 'Escape') return;
    if (assina() !== assinatura) aplica(); /* o jogo trocou de modo (ex.: 1 ↔ 2 jogadores) */
    let alvo;
    if (e.type === 'keyup' && apertadas.has(e.code)){ alvo = apertadas.get(e.code); apertadas.delete(e.code); }
    else alvo = traduz.get(e.code);
    if (alvo == null){ if (padroes.has(e.code)){ e.stopImmediatePropagation(); e.preventDefault(); } return; }
    if (e.type === 'keydown') apertadas.set(e.code, alvo);
    if (alvo === e.code) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const n = new KeyboardEvent(e.type, { code: alvo, key: chave(alvo, e.shiftKey), repeat: e.repeat, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey,
      altKey: e.altKey, metaKey: e.metaKey, location: e.location, bubbles: true, cancelable: true, composed: true });
    nossos.add(n);
    (e.target || window).dispatchEvent(n);
  }
  window.addEventListener('keydown', intercepta, true);
  window.addEventListener('keyup', intercepta, true);
  window.addEventListener('blur', () => apertadas.clear());

  /* ===== Textos de ajuda ===== */
  function ajuda(){
    const cod = (a, i) => { for (const p of ativos()) { const ac = p.acoes.find(x => x.id === a); if (ac) return escolhidas(p, ac).filter(Boolean)[i ?? 0]; } };
    const todas = a => { for (const p of ativos()) { const ac = p.acoes.find(x => x.id === a); if (ac) return escolhidas(p, ac).filter(Boolean); } return []; };
    const kbd = c => `<span class="kbd">${nome(c)}</span>`;
    const mover = () => ['up', 'left', 'down', 'right'].map(a => cod(a)).filter(Boolean).map(kbd).join(' ');
    document.querySelectorAll('[data-k]').forEach(el => {
      const a = el.dataset.k;
      el.innerHTML = a === 'move' ? mover() : (todas(a).map(kbd).join(' / ') || '<i>sem tecla</i>');
    });
    document.querySelectorAll('[data-k1]').forEach(el => {
      const a = el.dataset.k1, c = cod(a);
      el.innerHTML = a === 'move' ? mover() : c ? kbd(c) : '—';
    });
    /* .kbd escritos à mão com a tecla original: troca pelo que o jogador escolheu */
    const porRotulo = new Map(), MANTEM = {};
    for (const p of ativos()) for (const a of p.acoes){
      const esc = escolhidas(p, a);
      a.padrao.forEach((c, i) => {
        let novo = esc[i] || esc.find(Boolean) || null;
        if (novo === c) novo = MANTEM;
        [nome(c), c === 'Space' ? 'Space' : null, /^Shift/.test(c) ? 'Shift' : null, c === 'Space' ? 'Barra' : null]
          .filter(Boolean).forEach(r => { if (!porRotulo.has(r.toUpperCase())) porRotulo.set(r.toUpperCase(), novo); });
      });
    }
    document.querySelectorAll('.kbd, kbd').forEach(el => {
      if (el.closest('[data-k],[data-k1],.teclas-ed') || el.children.length) return;
      if (el.dataset.kOrig == null) el.dataset.kOrig = el.textContent;
      const orig = el.dataset.kOrig;
      const troca = t => { const n = porRotulo.get(t.toUpperCase()); return n === undefined || n === MANTEM ? t : n ? nome(n) : '—'; };
      let txt = orig;
      if (/^[A-Za-z]{2,4}$/.test(orig) && [...orig].every(ch => porRotulo.has(ch.toUpperCase()))){
        if ([...orig].some(ch => porRotulo.get(ch.toUpperCase()) !== MANTEM)) txt = [...orig].map(troca).join(' ');
      } else txt = orig.split(/(\s*[\/·,]\s*|\s+)/).map((t, i) => i % 2 ? t : troca(t)).join('');
      if (el.textContent !== txt) el.textContent = txt;
    });
  }

  /* ===== Editor ===== */
  let captura = null; /* {p, a, i} */
  function salva(){ S.store.set(jogo + ':teclas', salvo); aplica(); }
  function atribui(p, a, i, code){
    if (code){
      for (const q of vizinhos(p)) for (const b of q.acoes){
        const esc = escolhidas(q, b);
        if (esc.includes(code)) salvo[chaveDe(q.id, b.id)] = esc.map(c => c === code ? null : c);
      }
    }
    const esc = escolhidas(p, a); esc[i] = code; salvo[chaveDe(p.id, a.id)] = esc;
    salva();
  }
  function editor(box){
    if (!cfg) return;
    const varios = perfis.filter(p => p.acoes.length).length > 1;
    let aba = (ativos().find(p => p.id !== '') || perfis.find(p => p.acoes.length) || perfis[0]).id;
    box.classList.add('teclas-ed');
    const desenha = () => {
      const visiveis = perfis.filter(p => p.acoes.length && (p.id === '' || p.id === aba || !varios));
      box.innerHTML = (varios ? `<div class="seg teclas-abas">${perfis.filter(p => p.id !== '' && p.acoes.length).map(p =>
          `<button type="button" data-aba="${p.id}" aria-pressed="${p.id === aba}">${p.nome}</button>`).join('')}</div>` : '') +
        visiveis.map(p => `<div class="teclas-lista">${p.id === '' && varios ? '<p class="label">Geral</p>' : ''}${p.acoes.map(a =>
          `<div class="tecla-row" data-p="${p.id}" data-a="${a.id}"><span>${a.nome}</span><div class="tecla-slots">${Array.from({ length: a.slots }, (_, i) =>
            `<button type="button" class="kbtn" data-p="${p.id}" data-a="${a.id}" data-i="${i}" aria-label="${a.nome}, tecla ${i + 1}"></button>`).join('')}</div></div>`).join('')}</div>`).join('') +
        `<p class="tecla-dica">Clique numa tecla e aperte a nova. <span class="kbd">Esc</span> cancela. <span class="kbd">Tab</span> é sempre o status do jogo. Se a tecla já estiver em uso, ela sai da outra ação.</p>
        <div class="teclas-acoes"><button type="button" class="btn" data-limpa disabled>Deixar vazia</button><button type="button" class="btn" data-padrao>Restaurar padrão</button></div>`;
      box.querySelectorAll('[data-aba]').forEach(b => b.addEventListener('click', () => { captura = null; aba = b.dataset.aba; S.sfx('tick'); desenha(); }));
      box.querySelectorAll('.kbtn').forEach(b => b.addEventListener('click', () => {
        captura = { p: perfis.find(p => p.id === b.dataset.p), i: +b.dataset.i };
        captura.a = captura.p.acoes.find(a => a.id === b.dataset.a);
        sync(); b.textContent = 'Aperte…'; b.classList.add('esperando');
        box.querySelector('[data-limpa]').disabled = false; S.sfx('tick');
      }));
      box.querySelector('[data-limpa]').addEventListener('click', () => { if (!captura) return; const { p, a, i } = captura; captura = null; atribui(p, a, i, null); S.sfx('tick'); });
      box.querySelector('[data-padrao]').addEventListener('click', () => {
        captura = null;
        for (const p of perfis) if (!varios || p.id === '' || p.id === aba || (p.grupo && p.grupo === (perfis.find(q => q.id === aba) || {}).grupo))
          for (const a of p.acoes) delete salvo[chaveDe(p.id, a.id)];
        S.sfx('tick'); salva();
      });
      sync();
    };
    const sync = () => {
      if (!box.isConnected) return false;
      box.querySelectorAll('.kbtn').forEach(b => {
        const p = perfis.find(x => x.id === b.dataset.p), a = p.acoes.find(x => x.id === b.dataset.a), c = escolhidas(p, a)[+b.dataset.i];
        b.textContent = nome(c); b.classList.toggle('vazia', !c); b.classList.remove('esperando');
      });
      box.querySelectorAll('.tecla-row').forEach(r => {
        const p = perfis.find(x => x.id === r.dataset.p), a = p.acoes.find(x => x.id === r.dataset.a);
        r.classList.toggle('sem', !escolhidas(p, a).some(Boolean));
      });
      const l = box.querySelector('[data-limpa]'); if (l) l.disabled = !captura;
      return true;
    };
    desenha();
    editores.push(sync);
  }
  /* Tecla apertada com o modal aberto (ou capturando num editor fora dele) */
  function teclaNoModal(e){
    if (captura){
      e.preventDefault();
      const { p, a, i } = captura; captura = null;
      if (e.code === 'Escape' || !e.code){ aplica(); return; }
      S.sfx('tick'); atribui(p, a, i, e.code);
    } else if (e.code === 'Escape' && dlg && !dlg.hidden){ e.preventDefault(); fecha(); }
  }
  document.addEventListener('pointerdown', e => {
    if (captura && !(e.target.closest && e.target.closest('.kbtn, [data-limpa]'))){ captura = null; aplica(); }
  }, true);

  /* ===== Modal ===== */
  let dlg = null;
  function abrir(){
    if (!cfg) return;
    if (!dlg){
      dlg = document.createElement('div');
      dlg.className = 'teclas-modal'; dlg.hidden = true;
      dlg.innerHTML = `<div class="teclas-caixa" role="dialog" aria-modal="true" aria-labelledby="teclasTit">
        <div class="teclas-topo"><h2 id="teclasTit">Teclas</h2><button type="button" class="icon-btn" data-fecha aria-label="Fechar">Fechar</button></div>
        <div data-corpo></div></div>`;
      document.body.appendChild(dlg);
      dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-fecha]')) fecha(); });
    }
    try { if (cfg.pausar) cfg.pausar(); } catch(e){}
    window.dispatchEvent(new Event('blur')); /* jogos pausam e soltam as teclas no blur */
    editor(dlg.querySelector('[data-corpo]'));
    dlg.hidden = false; apertadas.clear();
    const f = dlg.querySelector('[data-fecha]'); if (f) f.focus();
  }
  function fecha(){
    if (!dlg) return;
    captura = null; dlg.hidden = true; dlg.querySelector('[data-corpo]').innerHTML = '';
    aplica();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-teclas-btn]');
    if (!b) return;
    b.blur(); abrir();
  });

  function botaoCabecalho(){
    const top = document.querySelector('header .top-actions');
    if (!top || top.querySelector('[data-teclas-btn]')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'icon-btn teclas-btn'; b.setAttribute('data-teclas-btn', ''); b.title = 'Configurar teclas';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg><span>Teclas</span>';
    const som = top.querySelector('[data-sound-btn]');
    top.insertBefore(b, som || top.firstChild);
  }

  function definir(c){
    cfg = c || {};
    jogo = cfg.jogo || (document.body && document.body.dataset.game) || 'jogo';
    /* ação: {id, nome, padrao:[...]} ou, curto, ['id', 'Nome', 'KeyX', 'Space', ...] (até 3 teclas; outras que o jogo aceite continuam valendo) */
    const norm = a => {
      if (Array.isArray(a)) a = { id: a[0], nome: a[1], padrao: a.slice(2) };
      return { id: a.id, nome: a.nome, padrao: a.padrao.slice(), slots: Math.max(2, a.padrao.length) };
    };
    perfis = [{ id: '', nome: 'Geral', acoes: (cfg.acoes || []).map(norm) }]
      .concat((cfg.perfis || []).map(p => ({ id: p.id, nome: p.nome, grupo: p.grupo, acoes: p.acoes.map(norm) })));
    salvo = S.store.get(jogo + ':teclas', null) || {};
    if (typeof salvo !== 'object' || Array.isArray(salvo)) salvo = {};
    botaoCabecalho();
    aplica();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aplica);
  }

  S.teclas = {
    definir, editor, abrir, fechar: fecha, nome,
    aplicar: aplica,
    de(acao, perfil){
      const p = perfis.find(x => x.id === (perfil || '')) || perfis[0], a = p && p.acoes.find(x => x.id === acao);
      return a ? escolhidas(p, a).filter(Boolean) : [];
    },
    capturando: () => !!captura || !!(dlg && !dlg.hidden),
    on(fn){ ouvintes.push(fn); }
  };
})();
