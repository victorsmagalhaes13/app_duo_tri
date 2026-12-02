/* Duotri — animações e níveis dos jogos de cartas (carregar depois de salao.js e efeitos.js). */
(function(){
  'use strict';
  const S = window.Salao, C = S.cartas = {};
  const parado = () => S.fx.menosMovimento();
  const meio = r => [r.left + r.width / 2, r.top + r.height / 2];
  const EASE = 'cubic-bezier(.2,.8,.3,1)';

  /* Voa de um retângulo (ou elemento) até o lugar atual. Usa translate/scale/rotate, sem mexer no transform do jogo.
     o.virar: chega virando do verso para a frente. */
  C.voar = function(el, de, o){
    o = o || {};
    if (parado() || !el || !de) return Promise.resolve();
    const a = de.getBoundingClientRect ? de.getBoundingClientRect() : de, b = el.getBoundingClientRect();
    if (!a.width || !b.width) return Promise.resolve();
    const [ax, ay] = meio(a), [bx, by] = meio(b), dx = ax - bx, dy = ay - by;
    if (Math.hypot(dx, dy) < 4) return Promise.resolve();
    const t = {duration: o.ms || 360, delay: o.espera || 0, easing: EASE, fill: 'backwards'};
    const an = el.animate({translate: [`${dx}px ${dy}px`, `${dx * .4}px ${dy * .4 - Math.min(40, Math.abs(dx) * .12)}px`, '0 0'], scale: [String(Math.max(.3, Math.min(2, a.width / b.width))), '1'], zIndex: [50, 50]}, t);
    if (o.virar) C.virar(el, t.duration, t.delay); else el.animate({rotate: [`${o.giro == null ? -10 : o.giro}deg`, '0deg']}, t);
    return an.finished.catch(() => {});
  };

  /* Vira em 3D: a carta nova aparece primeiro de costas e depois de frente */
  C.virar = function(el, ms, espera){
    if (parado() || !el) return;
    const capa = document.createElement('div');
    capa.className = 'pcard back'; capa.setAttribute('aria-hidden', 'true');
    capa.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;margin:0;z-index:3;animation:none;box-shadow:none';
    el.appendChild(capa);
    const t = {duration: ms || 380, delay: espera || 0, easing: 'ease-in-out', fill: 'backwards'};
    el.animate({rotate: ['y 180deg', 'y 90deg', 'y 0deg']}, t);
    capa.animate({opacity: [1, 1, 0, 0], offset: [0, .5, .51, 1]}, Object.assign({}, t, {fill: 'both', easing: 'linear'})).finished.catch(() => {}).then(() => capa.remove());
  };

  /* Fichas deslizando entre dois elementos ou retângulos */
  C.fichas = function(de, para, n, cor){
    if (parado() || !de || !para) return;
    const a = de.getBoundingClientRect ? de.getBoundingClientRect() : de, b = para.getBoundingClientRect ? para.getBoundingClientRect() : para;
    if (!a.width || !b.width) return;
    const [ax, ay] = meio(a), [bx, by] = meio(b);
    for (let i = 0; i < Math.min(n || 4, 8); i++){
      const f = document.createElement('i');
      f.style.cssText = `position:fixed;left:${ax - 11}px;top:${ay - 11}px;width:22px;height:22px;border-radius:50%;z-index:70;pointer-events:none;background:repeating-conic-gradient(${cor || '#c0392b'} 0 30deg,#fbf6ea 30deg 60deg);box-shadow:inset 0 0 0 5px ${cor || '#c0392b'},0 3px 6px rgba(0,0,0,.5)`;
      document.body.appendChild(f);
      const j = () => (Math.random() - .5) * 22;
      f.animate({transform: ['none', `translate(${bx - ax + j()}px,${by - ay + j()}px) rotate(220deg)`], opacity: [1, 1, .9]}, {duration: 460, delay: i * 45, easing: EASE, fill: 'both'}).finished.catch(() => {}).then(() => f.remove());
    }
  };

  /* Observa um jogo que redesenha as cartas com [data-id]: carta que mudou de lugar desliza;
     carta nova vem de origem(el). Antes de redesenhar, nada precisa ser avisado. */
  C.seguir = function(raiz, origem){
    let antes = new Map();
    const le = () => { const m = new Map(); raiz.querySelectorAll('.pcard[data-id]').forEach(e => { const r = e.getBoundingClientRect(); m.set(e.dataset.id, {left: r.left + scrollX, top: r.top + scrollY, width: r.width, height: r.height}); }); return m; };
    const naTela = r => ({left: r.left - scrollX, top: r.top - scrollY, width: r.width, height: r.height});
    new MutationObserver(ms => {
      if (!ms.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches('.pcard[data-id]') || n.querySelector('.pcard[data-id]'))))) return;
      const agora = le(); let k = 0;
      const novas = [];
      raiz.querySelectorAll('.pcard[data-id]').forEach(e => {
        const a = antes.get(e.dataset.id), b = agora.get(e.dataset.id);
        if (a){ if (Math.hypot(a.left - b.left, a.top - b.top) > 6) C.voar(e, naTela(a), {ms: 280, giro: 0}); }
        else novas.push(e);
      });
      for (const e of novas){ const o = origem(e); if (o) C.voar(e, o, {espera: Math.min(k++ * 45, 500), virar: true}); }
      antes = agora;
    }).observe(raiz, {childList: true, subtree: true});
    addEventListener('resize', () => { antes = le(); });
    antes = le();
  };

  /* Seletor de nível dentro de um .card; devolve função que lê o nível (0 fácil, 1 médio, 2 difícil) */
  C.nivel = function(id, antesDe, dica){
    let v = S.store.get(id + ':nivel', 1); if (![0, 1, 2].includes(v)) v = 1;
    const g = document.createElement('div'); g.className = 'group';
    g.innerHTML = '<p class="label">Nível dos rivais</p><div class="seg">' + ['Fácil', 'Médio', 'Difícil'].map((n, i) => `<button data-nv="${i}">${n}</button>`).join('') + '</div>' + (dica ? `<p style="margin:8px 0 0;font-size:.8rem;color:var(--muted)">${dica}</p>` : '');
    antesDe.before(g);
    const sinc = () => g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.nv === v)));
    g.addEventListener('click', e => { const b = e.target.closest('[data-nv]'); if (!b) return; v = +b.dataset.nv; S.store.set(id + ':nivel', v); S.sfx('tick'); sinc(); });
    sinc();
    return () => v;
  };
})();
