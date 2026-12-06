/* Ilha do Náufrago — cinemáticas em canvas 2D: a queda do Voo 714 no mar (abertura) e o resgate (final). */
function criaCinema(cv){
  'use strict';
  const S = window.Salao, fx = S.fx, g = cv.getContext('2d');
  const PI = Math.PI, TAU = PI * 2, lim = (v, a, b) => v < a ? a : v > b ? b : v, mist = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a);
  const suave = k => { k = lim(k, 0, 1); return k * k * (3 - 2 * k); };
  let W = 1, H = 1, raf = 0, ini = 0, ant = 0, lista = null, fimCb = null, ativo = false, idx = -1, flash = 0, flashCor = '255,255,255', bolt = null;
  let part = [];

  function ajusta(){ const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); W = Math.max(1, r.width); H = Math.max(1, r.height); cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); }

  /* ---------- pincéis ---------- */
  function ceu(paradas, ate){ const gr = g.createLinearGradient(0, 0, 0, ate); for (const [p, c] of paradas) gr.addColorStop(p, c); g.fillStyle = gr; g.fillRect(0, 0, W, ate + 2); }
  function brilho(x, y, r, cor, a){ const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${cor},${a})`); gr.addColorStop(1, `rgba(${cor},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  function disco(x, y, r, cor){ g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = cor; g.fill(); }
  function nuvem(x, y, s, cor){
    g.fillStyle = cor; g.beginPath();
    for (const [dx, dy, r] of [[0, 0, 1], [.9, .15, .75], [-.9, .2, .7], [.4, -.45, .7], [-.4, -.35, .6], [1.6, .3, .45], [-1.6, .35, .45]]){ g.moveTo(x + dx * s + r * s, y + dy * s); g.arc(x + dx * s, y + dy * s, r * s, 0, TAU); }
    g.fill();
  }
  const rola = (base, vel, t, larg) => { const L = W + larg * 2; return ((base - t * vel) % L + L) % L - larg; };
  function mar(hor, c1, c2, t, amp, linha){
    const gr = g.createLinearGradient(0, hor, 0, H); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, hor, W, H - hor);
    g.strokeStyle = linha; g.lineWidth = 1;
    for (let i = 1; i <= 16; i++){
      const k = i / 16, y = hor + Math.pow(k, 1.8) * (H - hor), a = amp * (.2 + k * 1.6), f = .02 / (.3 + k);
      g.globalAlpha = .25 + k * .5; g.beginPath();
      for (let x = 0; x <= W + 10; x += 10){ const yy = y + Math.sin(x * f + t * (1 + k) + i * 1.7) * a; if (x) g.lineTo(x, yy); else g.moveTo(x, yy); }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  function reflexo(x, hor, larg, cor, t){
    for (let i = 0; i < 14; i++){ const y = hor + 3 + i * i * .9, w = larg * (1 - i / 16) * (.6 + Math.sin(t * 3 + i) * .4); g.fillStyle = `rgba(${cor},${.5 - i * .03})`; g.fillRect(x - w / 2, y, w, 2); }
  }
  /* avião de lado, virado para a direita; s = comprimento em px */
  function aviao(x, y, s, ang, o = {}){
    g.save(); g.translate(x, y); g.rotate(ang); const k = s / 100; g.scale(k, k);
    g.fillStyle = '#9aa0a8'; g.beginPath(); g.moveTo(6, 2); g.lineTo(-16, 2); g.lineTo(-30, 13); g.lineTo(-20, 13); g.closePath(); g.fill(); // asa do outro lado
    g.fillStyle = '#e8ecf0'; g.beginPath(); g.moveTo(-44, -6); g.lineTo(36, -6); g.quadraticCurveTo(51, -5, 54, 1); g.quadraticCurveTo(51, 6, 36, 6.5); g.lineTo(-38, 6.5); g.quadraticCurveTo(-48, 4, -52, -3); g.closePath(); g.fill();
    g.fillStyle = '#c8ccd4'; g.beginPath(); g.moveTo(-38, 2.5); g.lineTo(44, 2.5); g.quadraticCurveTo(50, 4, 36, 6.5); g.lineTo(-38, 6.5); g.closePath(); g.fill();
    g.fillStyle = '#2a5aa8'; g.fillRect(-44, -.6, 92, 1.8);
    g.fillStyle = '#e8ecf0'; g.beginPath(); g.moveTo(-36, -5.5); g.lineTo(-47, -26); g.lineTo(-40, -26); g.lineTo(-26, -5.5); g.closePath(); g.fill();
    g.fillStyle = '#e86a2a'; g.beginPath(); g.moveTo(-38, -12); g.lineTo(-44, -23); g.lineTo(-40.5, -23); g.lineTo(-33, -12); g.closePath(); g.fill();
    g.fillStyle = '#b8bec6'; g.beginPath(); g.ellipse(-42, -2, 9, 1.8, 0, 0, TAU); g.fill();
    g.fillStyle = '#1a2430'; for (let i = -32; i < 34; i += 4.4) g.fillRect(i, -3.8, 2, 2.4);
    g.beginPath(); g.moveTo(42, -4.6); g.lineTo(48, -4); g.lineTo(50.5, -1.5); g.lineTo(43, -1.5); g.closePath(); g.fill();
    g.fillStyle = '#d4d8de'; g.beginPath(); g.moveTo(10, 3); g.lineTo(-10, 3); g.lineTo(-28, 15); g.lineTo(-18, 15); g.closePath(); g.fill(); // asa
    g.fillStyle = o.fogo ? '#3a2a24' : '#6a7078'; g.beginPath(); g.ellipse(-4, 10, 7, 2.6, 0, 0, TAU); g.fill(); g.fillStyle = '#20242a'; g.beginPath(); g.ellipse(3, 10, 1, 2.3, 0, 0, TAU); g.fill();
    if (Math.sin(performance.now() / 160) > .6){ disco(-46, -26, 1.4, '#ff4a3a'); }
    g.restore();
  }
  const motorPos = (x, y, s, ang) => { const k = s / 100, px = -6 * k, py = 10 * k; return [x + px * Math.cos(ang) - py * Math.sin(ang), y + px * Math.sin(ang) + py * Math.cos(ang)]; };
  function raio(x0, y0, x1, y1){
    const p = [[x0, y0]]; let x = x0, y = y0; const n = 9;
    for (let i = 1; i <= n; i++){ x = mist(x0, x1, i / n) + (i < n ? rnd(-1, 1) * W * .03 : 0); y = mist(y0, y1, i / n); p.push([x, y]); }
    return p;
  }
  function desenhaRaio(p, a){
    g.save(); g.strokeStyle = `rgba(230,240,255,${a})`; g.shadowColor = '#bcd8ff'; g.shadowBlur = 18; g.lineWidth = 3; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    g.lineWidth = 1.2; g.beginPath(); const m = p[3]; g.moveTo(m[0], m[1]); g.lineTo(m[0] + W * .05, m[1] + H * .08); g.lineTo(m[0] + W * .04, m[1] + H * .14); g.stroke(); g.restore();
  }
  function ilha(cx, hor, larg, cor, fumaca, t){
    g.fillStyle = cor; g.beginPath(); g.moveTo(cx - larg, hor + 1);
    g.quadraticCurveTo(cx - larg * .7, hor - larg * .06, cx - larg * .42, hor - larg * .1);
    g.lineTo(cx - larg * .12, hor - larg * .36); g.lineTo(cx - larg * .05, hor - larg * .33); g.lineTo(cx + larg * .04, hor - larg * .35); g.lineTo(cx + larg * .14, hor - larg * .3);
    g.quadraticCurveTo(cx + larg * .45, hor - larg * .12, cx + larg * .62, hor - larg * .07); g.quadraticCurveTo(cx + larg * .85, hor - larg * .03, cx + larg, hor + 1); g.closePath(); g.fill();
    for (const [px, ph] of [[-.8, .1], [-.66, .13], [.7, .11], [.82, .09], [.55, .12]]){
      const bx = cx + larg * px, by = hor - larg * .025, h = larg * ph, tx = bx + h * .25, ty = by - h;
      g.strokeStyle = cor; g.lineWidth = Math.max(1.5, larg * .008); g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + h * .05, by - h * .6, tx, ty); g.stroke();
      g.lineWidth = Math.max(1.2, larg * .006);
      for (let i = 0; i < 6; i++){ const a = -PI / 2 + (i - 2.5) * .55 + Math.sin(t * 1.5 + i) * .05, l = h * .45; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * l * .6, ty + Math.sin(a) * l * .6 - l * .1, tx + Math.cos(a) * l, ty + Math.sin(a) * l + l * .35); g.stroke(); }
    }
    if (fumaca) for (let i = 0; i < 7; i++){ const k = ((t * .15 + i / 7) % 1); g.fillStyle = `rgba(${fumaca},${.35 * (1 - k)})`; g.beginPath(); g.arc(cx + larg * .0 + Math.sin(k * 4 + i) * larg * .03 + k * larg * .12, hor - larg * .36 - k * larg * .5, larg * (.03 + k * .07), 0, TAU); g.fill(); }
  }
  function naufrago(x, y, s, t){
    const b = Math.sin(t * 1.8) * s * .06, r = Math.sin(t * 1.3) * .06;
    g.save(); g.translate(x, y + b); g.rotate(r);
    g.fillStyle = '#c8ccd2'; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s * .9, -s * .08); g.lineTo(s, s * .1); g.lineTo(-s * .95, s * .14); g.closePath(); g.fill();
    g.fillStyle = '#e86a2a'; g.fillRect(s * .7, -s * .07, s * .25, s * .18);
    g.fillStyle = '#e8e0d0'; g.beginPath(); g.ellipse(-s * .1, -s * .05, s * .22, s * .1, -.2, 0, TAU); g.fill();
    g.strokeStyle = '#d8a47a'; g.lineWidth = s * .07; g.lineCap = 'round'; g.beginPath(); g.moveTo(-s * .05, -s * .08); g.lineTo(s * .3, -s * .02); g.stroke();
    disco(-s * .32, -s * .14, s * .13, '#d8a47a'); g.fillStyle = '#3a2a1e'; g.beginPath(); g.arc(-s * .34, -s * .18, s * .13, PI, TAU); g.fill();
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y + b + s * .14, s * 1.1, s * .08, 0, 0, TAU); g.stroke();
  }
  function gaivota(x, y, s, t){ const a = Math.sin(t * 6) * .5; g.strokeStyle = '#2a2a3a'; g.lineWidth = Math.max(1.2, s * .12); g.beginPath(); g.moveTo(x - s, y - s * .3 - a * s); g.quadraticCurveTo(x - s * .4, y - s * .5, x, y); g.quadraticCurveTo(x + s * .4, y - s * .5, x + s, y - s * .3 - a * s); g.stroke(); }
  function heli(x, y, s, t, o = {}){
    g.save(); g.translate(x, y); g.scale(o.vira ? -1 : 1, 1); const k = s / 100; g.scale(k, k); g.rotate(o.ang || 0);
    if (o.luz){ const gr = g.createLinearGradient(0, 10, 0, 140); gr.addColorStop(0, 'rgba(255,250,210,.45)'); gr.addColorStop(1, 'rgba(255,250,210,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-6, 10); g.lineTo(6, 10); g.lineTo(40, 140); g.lineTo(-30, 140); g.closePath(); g.fill(); }
    g.fillStyle = '#d8402a'; g.beginPath(); g.ellipse(0, 0, 26, 13, 0, 0, TAU); g.fill();
    g.fillStyle = '#f0f0f0'; g.fillRect(-20, -1, 40, 4);
    g.fillStyle = '#d8402a'; g.beginPath(); g.moveTo(-18, -5); g.lineTo(-62, -3); g.lineTo(-62, 2); g.lineTo(-18, 6); g.closePath(); g.fill();
    g.fillStyle = '#a82a1a'; g.fillRect(-66, -12, 6, 16);
    g.fillStyle = '#9ad0f0'; g.beginPath(); g.ellipse(13, -3, 10, 7, 0, PI * 1.05, PI * 2.05); g.fill();
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-16, 16); g.lineTo(18, 16); g.moveTo(-10, 12); g.lineTo(-10, 16); g.moveTo(10, 12); g.lineTo(10, 16); g.stroke();
    g.fillStyle = '#3a3a3a'; g.fillRect(-2, -17, 4, 5);
    const r = 46 * Math.abs(Math.cos(t * 30)); g.strokeStyle = 'rgba(40,40,40,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-r - 6, -17); g.lineTo(r + 6, -17); g.stroke();
    g.strokeStyle = 'rgba(40,40,40,.25)'; g.beginPath(); g.moveTo(-52, -17); g.lineTo(52, -17); g.stroke();
    const rr = 9 * Math.abs(Math.sin(t * 34)); g.beginPath(); g.moveTo(-63, -4 - rr); g.lineTo(-63, -4 + rr); g.stroke();
    if (Math.sin(t * 9) > .3) disco(0, 13, 2.2, '#ff3a2a');
    if (o.escada){ g.strokeStyle = '#c8b890'; g.lineWidth = 1.4; const L = o.escada; g.beginPath(); g.moveTo(-4, 14); g.lineTo(-4 + Math.sin(t) * 3, 14 + L); g.moveTo(4, 14); g.lineTo(4 + Math.sin(t) * 3, 14 + L); for (let i = 8; i < L; i += 7){ g.moveTo(-4 + Math.sin(t) * 3 * i / L, 14 + i); g.lineTo(4 + Math.sin(t) * 3 * i / L, 14 + i); } g.stroke(); }
    g.restore();
  }
  function estrelas(a){ g.fillStyle = `rgba(255,255,255,${a})`; for (let i = 0; i < 90; i++){ const x = (i * 97.13 % 1) * W, y = (i * 61.7 % 1) * H * .55, s = (i % 3) * .5 + .6; g.fillRect(x, y, s, s); } }

  /* ---------- partículas ---------- */
  function solta(x, y, vx, vy, vida, r, cor, tipo){ if (part.length < 700) part.push({x, y, vx, vy, t: vida, d: vida, r, cor, tipo}); }
  function passoPart(dt){
    let j = 0;
    for (const p of part){
      p.t -= dt; if (p.t <= 0) continue;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.tipo === 'gota') p.vy += H * 1.4 * dt; else if (p.tipo === 'fumaca'){ p.r += dt * H * .03; p.vx *= .99; } else if (p.tipo === 'fogo') p.vy -= H * .05 * dt;
      part[j++] = p;
    }
    part.length = j;
  }
  function desenhaPart(){
    for (const p of part){
      const k = p.t / p.d;
      if (p.tipo === 'chuva'){ g.strokeStyle = 'rgba(170,190,220,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); g.stroke(); continue; }
      g.globalAlpha = p.tipo === 'fumaca' ? k * .5 : Math.min(1, k * 1.5); disco(p.x, p.y, Math.max(.5, p.r * (p.tipo === 'fogo' ? .4 + k * .6 : 1)), p.cor);
    }
    g.globalAlpha = 1;
  }
  function chuva(n){ for (let i = 0; i < n; i++) solta(rnd(0, W * 1.3), rnd(-H * .1, H * .5), -W * .25, H * 1.7, 1, 1, '', 'chuva'); }
  function fogoEm(x, y, s){ solta(x + rnd(-2, 2), y, rnd(-s, s) * 2 - W * .02, rnd(-s * 4, 0), rnd(.25, .5), s * rnd(.8, 1.6), Math.random() < .5 ? '#ffb23a' : '#ff6a1a', 'fogo'); if (Math.random() < .6) solta(x, y, -W * rnd(.04, .09), -H * rnd(.01, .05), rnd(1.2, 2.2), s, Math.random() < .5 ? '#2a2a2e' : '#4a4a50', 'fumaca'); }

  /* ---------- sons ---------- */
  const motor = d => { S.nota(55, d, 'sawtooth', .018); S.nota(82, d, 'triangle', .012); };
  const trovao = f => { S.sfx('boom', f); fx.vibrar(40); };
  const alarme = () => { S.nota(880, .16, 'square', .03); S.nota(660, .16, 'square', .03, .2); };
  const onda = () => S.sfx('whoosh', .25, .5);
  const helice = () => { for (let i = 0; i < 16; i++) S.nota(62, .06, 'square', .025, i * .12); };

  /* ---------- cenas ---------- */
  function abertura(){
    let fogoMotor = false;
    return [
      {dur: 6.5, leg: [[.4, 3.2, 'Voo 714 · em algum lugar sobre o oceano'], [3.4, 6.3, 'Faltavam cinco horas para o pouso.']], ev: [[0, () => motor(6.5)]],
        desenha(t, k){
          const hor = H * .66; ceu([[0, '#1a2350'], [.55, '#6a3a6a'], [1, '#f08a4a']], hor);
          brilho(W * .72, H * .6, H * .4, '255,200,140', .5); disco(W * .72, H * .6, H * .06, '#ffe0a0');
          for (let i = 0; i < 6; i++) nuvem(rola(i * W * .27, 14 * (1 + i % 3), t, W * .2), H * (.16 + (i % 3) * .12), H * .035 * (1 + i % 2), 'rgba(255,170,160,.45)');
          mar(hor, '#4a3a6a', '#141a3a', t * .6, H * .004, 'rgba(255,200,170,.5)'); reflexo(W * .72, hor, W * .14, '255,210,150', t);
          aviao(mist(-W * .2, W * .62, suave(k * 1.05)), H * .34 + Math.sin(t * 1.3) * H * .008, H * .34, -.02);
          nuvem(rola(W * .9, 60, t, W * .3), H * .5, H * .06, 'rgba(255,190,170,.35)');
        }},
      {dur: 6.5, leg: [[.3, 3, 'Então o céu fechou.'], [3.2, 6.3, 'A turbulência sacudia o avião inteiro.']], ev: [[0, () => motor(6.5)], [1.3, () => { flash = 1; bolt = raio(W * .2, 0, W * .3, H * .6); trovao(.6); }], [3.9, () => { flash = .9; bolt = raio(W * .82, 0, W * .7, H * .7); trovao(.8); }], [5.6, () => { flash = .7; bolt = null; trovao(.4); }]],
        desenha(t, k, dt){
          ceu([[0, '#06080e'], [1, '#2a3040']], H);
          for (let i = 0; i < 8; i++) nuvem(rola(i * W * .2, 50 + i * 12, t, W * .25), H * (.1 + (i % 4) * .13), H * .07 * (1 + i % 2), `rgba(${30 + i * 4},${34 + i * 4},${46 + i * 4},.9)`);
          if (bolt && flash > .4) desenhaRaio(bolt, flash);
          const tr = Math.sin(t * 23) * H * .006 + Math.sin(t * 37) * H * .004;
          aviao(W * .5 + Math.sin(t * 2) * W * .02, H * .45 + tr, H * .46, Math.sin(t * 9) * .03);
          chuva(8); desenhaPart();
          for (let i = 0; i < 3; i++) nuvem(rola(i * W * .45, 140, t, W * .3), H * (.75 + i * .07), H * .09, 'rgba(18,20,28,.85)');
        }},
      {dur: 5.5, leg: [[.9, 2.8, 'Um raio atingiu a turbina.'], [3, 5.4, '— Senhoras e senhores, preparar para impacto!']], ev: [[.7, () => { flash = 1; fogoMotor = true; trovao(1); S.sfx('zap'); }], [1.2, alarme], [1.8, alarme], [2.4, alarme], [3, alarme], [3.6, alarme], [4.2, alarme], [4.8, alarme]],
        desenha(t, k, dt){
          ceu([[0, '#06080e'], [1, '#262c3a']], H);
          for (let i = 0; i < 7; i++) nuvem(rola(i * W * .22, 70 + i * 10, t, W * .25), H * (.12 + (i % 4) * .14), H * .07, 'rgba(34,38,50,.9)');
          const ang = t < .7 ? 0 : suave((t - .7) / 4) * .32, x = W * .48 + suave(t / 5.5) * W * .05, y = H * .42 + suave((t - .7) / 4.8) * H * .12 + Math.sin(t * 25) * H * .005, s = H * .5;
          if (t > .6 && t < 1.1) desenhaRaio(raio(x - W * .05, 0, motorPos(x, y, s, ang)[0], motorPos(x, y, s, ang)[1]), 1);
          if (fogoMotor){ const [mx, my] = motorPos(x, y, s, ang); for (let i = 0; i < 4; i++) fogoEm(mx, my, H * .012); brilho(mx, my, H * .12, '255,140,60', .35 + Math.sin(t * 20) * .1); }
          desenhaPart(); aviao(x, y, s, ang, {fogo: fogoMotor});
          chuva(8);
          if (t > 1.2 && Math.sin(t * PI * 2 / .6) > 0){ g.fillStyle = 'rgba(255,30,20,.12)'; g.fillRect(0, 0, W, H); }
        }},
      {dur: 5.2, leg: [], ev: [[0, () => motor(3.4)], [3.3, () => { flash = 1; S.sfx('boom', 1); S.sfx('whoosh', 1, .6); fx.vibrar([120, 60, 200]); }], [3.6, onda]],
        desenha(t, k, dt){
          const hor = H * .55; ceu([[0, '#080a12'], [1, '#2a3444']], hor);
          for (let i = 0; i < 6; i++) nuvem(rola(i * W * .25, 30, t, W * .25), H * (.08 + (i % 3) * .1), H * .06, 'rgba(30,34,46,.9)');
          mar(hor, '#1a2a3a', '#060a12', t * 1.6, H * .01, 'rgba(160,190,210,.35)');
          const q = suave(t / 3.3), x = mist(W * .12, W * .6, q), y = mist(H * .1, hor + H * .02, Math.pow(q, 1.4)), s = mist(H * .16, H * .22, q);
          if (t < 3.3){ const [mx, my] = motorPos(x, y, s, .5); for (let i = 0; i < 3; i++) fogoEm(mx, my, H * .007); desenhaPart(); aviao(x, y, s, .5 + q * .15, {fogo: true}); }
          else {
            if (t < 3.45) for (let i = 0; i < 90; i++) solta(W * .6 + rnd(-W * .05, W * .05), hor + H * .02, rnd(-W * .25, W * .25), -rnd(H * .3, H * 1.3), rnd(.8, 1.6), rnd(1, 3.5), Math.random() < .7 ? '#e8f0f8' : '#9ab8d0', 'gota');
            const e = t - 3.3; g.strokeStyle = `rgba(230,240,250,${lim(1 - e / 1.6, 0, 1)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(W * .6, hor + H * .03, W * .04 + e * W * .12, H * .01 + e * H * .02, 0, 0, TAU); g.stroke();
            desenhaPart();
          }
          chuva(5);
          if (t > 3.9){ g.fillStyle = `rgba(0,0,0,${lim((t - 3.9) / 1.2, 0, 1)})`; g.fillRect(0, 0, W, H); }
        }},
      {dur: 6.8, leg: [[.8, 3.6, 'Você se agarrou a um pedaço da asa.'], [3.8, 6.6, 'A corrente te levou a noite inteira.']], ev: [[.5, onda], [3, onda], [5.5, onda]],
        desenha(t, k){
          const hor = H * .5; ceu([[0, '#02040a'], [1, '#12223a']], hor); estrelas(.8);
          brilho(W * .25, H * .18, H * .2, '210,225,255', .25); disco(W * .25, H * .18, H * .04, '#e8eef8');
          mar(hor, '#0e1e34', '#02060c', t * .7, H * .006, 'rgba(170,200,240,.28)'); reflexo(W * .25, hor, W * .08, '220,230,255', t);
          const fx0 = W * .8, fy = hor + H * .005, a = lim(1 - k * 1.3, 0, 1);
          if (a > 0){ brilho(fx0, fy, H * .1, '255,140,60', .5 * a); g.fillStyle = `rgba(30,30,36,${a})`; g.beginPath(); g.moveTo(fx0 - H * .02, fy); g.lineTo(fx0, fy - H * .06 * a); g.lineTo(fx0 + H * .02, fy); g.closePath(); g.fill(); }
          for (let i = 0; i < 6; i++){ const x = (i * 173 % 100) / 100 * W, y = hor + H * (.05 + (i * 37 % 40) / 100), b = Math.sin(t * 1.6 + i) * H * .006; g.fillStyle = i % 2 ? '#8a8e96' : '#5a4a3a'; g.fillRect(x - H * .02, y + b, H * .04, H * .008); }
          naufrago(W * .45, H * .72, H * .13, t);
        }},
      {dur: 7.2, leg: [[.5, 3.4, 'Ao amanhecer, uma ilha surgiu no horizonte.'], [3.6, 5.3, 'Ninguém sabe onde você está.'], [5.5, 7.1, 'Sobreviva.']], ev: [[.3, onda], [2.6, onda], [4.9, onda], [1.2, () => S.nota(2600, .07, 'sine', .02)], [1.4, () => S.nota(2900, .06, 'sine', .02)], [4.1, () => S.nota(2500, .08, 'sine', .02)]],
        desenha(t, k){
          const hor = H * .58; ceu([[0, '#2a3a6a'], [.6, '#e8a070'], [1, '#ffd8a0']], hor);
          const sy = mist(hor + H * .02, hor - H * .16, suave(k)); brilho(W * .56, sy, H * .5, '255,220,160', .6); disco(W * .56, sy, H * .07, '#fff0c0');
          for (let i = 0; i < 4; i++) nuvem(rola(i * W * .33, 8, t, W * .2), H * (.14 + (i % 2) * .1), H * .04, 'rgba(255,220,200,.5)');
          ilha(W * .52, hor, W * mist(.28, .34, k), '#2a3040', '120,120,130', t);
          mar(hor, '#7a8aa8', '#2a3a5a', t * .8, H * .006, 'rgba(255,230,200,.45)'); reflexo(W * .56, hor, W * .1, '255,230,180', t);
          for (let i = 0; i < 3; i++) gaivota(W * (.25 + i * .09) + t * W * .02, H * (.25 + i * .04), H * .018, t + i);
          naufrago(W * .5, mist(H * .86, H * .78, k), H * .12, t);
        }},
      {dur: 4.2, leg: [], ev: [[.2, () => S.sfx('win')]],
        desenha(t, k){
          const hor = H * .5; ceu([[0, '#4aa8e0'], [1, '#bfe8f8']], hor);
          mar(hor, '#2a9ab8', '#5ac8d8', t, H * .004, 'rgba(255,255,255,.4)');
          g.fillStyle = '#e8d6a0'; g.beginPath(); g.moveTo(0, H * .78); g.quadraticCurveTo(W * .5, H * .7, W, H * .8); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
          g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, H * .78 + Math.sin(t * 2) * 3); g.quadraticCurveTo(W * .5, H * .7 + Math.sin(t * 2) * 3, W, H * .8 + Math.sin(t * 2) * 3); g.stroke();
          ilha(-W * .02, H * .78, W * .2, '#1e3a24', null, t); ilha(W * 1.02, H * .8, W * .2, '#1e3a24', null, t);
          const a = suave(t / 1.2); g.globalAlpha = a; g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 16;
          g.font = `800 ${Math.round(Math.min(W * .09, H * .13))}px "Bricolage Grotesque", system-ui, sans-serif`; g.fillText('Ilha do Náufrago', W / 2, H * .38);
          g.font = `700 ${Math.round(Math.min(W * .03, H * .045))}px Manrope, system-ui, sans-serif`; g.fillText('Dia 1 · Sobreviva', W / 2, H * .48);
          g.shadowBlur = 0; g.globalAlpha = 1;
        }},
    ];
  }
  function final(dias){
    return [
      {dur: 6.5, leg: [[.5, 3.2, 'O fogo no alto do vulcão foi visto do mar.'], [3.4, 6.3, 'Um helicóptero de resgate cruzou a noite até a ilha.']], ev: [[1, helice], [3, helice], [5, helice]],
        desenha(t, k){
          const hor = H * .64; ceu([[0, '#0a1024'], [.7, '#3a3a6a'], [1, '#d88a6a']], hor); estrelas(.6 * (1 - k));
          ilha(W * .5, hor, W * .42, '#14161e', null, t);
          const px = W * .5, py = hor - W * .42 * .36; brilho(px, py, H * .2, '255,150,60', .55 + Math.sin(t * 12) * .08);
          for (let i = 0; i < 2; i++) fogoEm(px, py, H * .008); desenhaPart();
          mar(hor, '#2a2a4a', '#0a0c18', t * .7, H * .004, 'rgba(255,180,140,.3)'); reflexo(px, hor, W * .05, '255,160,90', t);
          heli(mist(W * 1.15, W * .62, suave(k)), mist(H * .2, H * .24, k), H * .16, t, {vira: true, luz: true});
        }},
      {dur: 6.5, leg: [[.4, 3.2, `Depois de ${dias} ${dias === 1 ? 'dia' : 'dias'} na ilha…`], [3.4, 6.3, '…você subiu a escada e foi para casa.']], ev: [[0, helice], [2, helice], [4, helice]],
        desenha(t, k){
          ceu([[0, '#3a4a7a'], [.7, '#f0a878'], [1, '#ffe0b0']], H);
          brilho(W * .2, H * .7, H * .5, '255,220,160', .5);
          g.fillStyle = '#2a2622'; g.beginPath(); g.moveTo(-W * .1, H); g.lineTo(W * .32, H * .7); g.lineTo(W * .42, H * .74); g.lineTo(W * .55, H * .69); g.lineTo(W * 1.1, H); g.closePath(); g.fill();
          const fx0 = W * .46, fy = H * .72; brilho(fx0, fy, H * .25, '255,150,60', .5); for (let i = 0; i < 3; i++) fogoEm(fx0, fy, H * .02); desenhaPart();
          const hx = W * .62 + Math.sin(t * .8) * W * .01, hy = H * .22 + Math.sin(t * 1.1) * H * .01, esc = H * .42;
          heli(hx, hy, H * .3, t, {vira: true, escada: esc / (H * .3) * 100});
          const sub = suave(k * 1.1), px = hx + Math.sin(t) * 3, py = mist(hy + H * .05 + esc, hy + H * .06, sub);
          g.fillStyle = '#e8e0d0'; g.fillRect(px - H * .012, py - H * .03, H * .024, H * .035); disco(px, py - H * .04, H * .011, '#d8a47a'); g.fillStyle = '#4a6a8a'; g.fillRect(px - H * .012, py + H * .005, H * .024, H * .02);
        }},
      {dur: 6, leg: [[.4, 5.8, 'RESGATADO']], ev: [[.3, () => S.sfx('win')], [1, helice], [3, helice]],
        desenha(t, k){
          const hor = H * .62; ceu([[0, '#4a8ad0'], [.7, '#f8c890'], [1, '#ffe8c0']], hor);
          brilho(W * .3, hor - H * .1, H * .6, '255,230,180', .6); disco(W * .3, hor - H * .1, H * .06, '#fff4d0');
          ilha(W * .74, hor, W * mist(.16, .1, k), '#3a4a5a', '200,190,180', t);
          mar(hor, '#5a8ab0', '#1a4a6a', t, H * .005, 'rgba(255,240,210,.45)'); reflexo(W * .3, hor, W * .12, '255,240,200', t);
          heli(mist(W * .55, W * .12, suave(k)), mist(H * .4, H * .12, suave(k)), mist(H * .14, H * .05, k), t, {ang: -.08});
          for (let i = 0; i < 3; i++) gaivota(W * (.6 + i * .05) - t * W * .02, H * (.3 + i * .03), H * .015, t + i);
        }},
    ];
  }

  /* ---------- tocador ---------- */
  function quadro(agora){
    if (!ativo) return;
    raf = requestAnimationFrame(quadro);
    const dt = Math.min(.05, (agora - ant) / 1000); ant = agora;
    let el = (agora - ini) / 1000, i = 0;
    while (i < lista.length && el >= lista[i].dur){ el -= lista[i].dur; i++; }
    if (i >= lista.length){ termina(); return; }
    const c = lista[i];
    if (i !== idx){ idx = i; part = []; c.disp = 0; flash = 0; bolt = null; }
    while (c.ev && c.disp < c.ev.length && el >= c.ev[c.disp][0]){ try { c.ev[c.disp][1](); } catch(e){} c.disp++; }
    passoPart(dt);
    g.save(); c.desenha(el, el / c.dur, dt); g.restore();
    if (flash > 0){ g.fillStyle = `rgba(${flashCor},${flash * .75})`; g.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 2.4); }
    // fade entre cenas
    const fd = Math.min(el / .5, (c.dur - el) / .5, 1); if (fd < 1){ g.fillStyle = `rgba(0,0,0,${1 - Math.max(0, fd)})`; g.fillRect(0, 0, W, H); }
    // faixas de cinema e legenda
    const fb = H * .07; g.fillStyle = '#000'; g.fillRect(0, 0, W, fb); g.fillRect(0, H - fb, W, fb);
    for (const [a, b, txt] of c.leg){
      if (el < a || el > b) continue;
      const al = Math.min(1, (el - a) / .35, (b - el) / .35), grande = txt === 'RESGATADO' || txt === 'Sobreviva.';
      g.globalAlpha = al; g.textAlign = 'center'; g.fillStyle = grande ? '#ffe9b0' : '#f4ecd8'; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 8;
      g.font = grande ? `800 ${Math.round(Math.min(W * .08, H * .12))}px "Bricolage Grotesque", system-ui, sans-serif` : `${txt.startsWith('—') ? 'italic ' : ''}600 ${Math.round(lim(Math.min(W * .032, H * .05), 13, 30))}px Manrope, system-ui, sans-serif`;
      g.fillText(txt, W / 2, grande ? H * .5 : H - fb - H * .05, W * .92); g.shadowBlur = 0; g.globalAlpha = 1;
    }
  }
  function termina(){ if (!ativo) return; ativo = false; cancelAnimationFrame(raf); cv.hidden = true; part = []; const f = fimCb; fimCb = null; if (f) f(); }
  window.addEventListener('resize', () => { if (ativo) ajusta(); });
  return {
    abertura, final,
    tocar(l, cb){ lista = l; fimCb = cb; idx = -1; cv.hidden = false; ajusta(); ativo = true; ini = ant = performance.now(); raf = requestAnimationFrame(quadro); },
    pular: termina,
    ativo: () => ativo,
  };
}
