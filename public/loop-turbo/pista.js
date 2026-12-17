/* Loop Turbo: pistas e física (sem DOM).
   Mundo com y para baixo (como o canvas). Rumo θ: direção (cos θ, sin θ); subir = θ negativo.
   O "teto" do carro aponta para n = (sin θ, −cos θ). Dobra b = −dθ/ds (positiva = curva para o lado do teto, ex.: looping). */
(function(root){
'use strict';
const G = 1500, DS = 6;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

/* ===== Montagem da pista =====
   Peças:
   ['reta', comp, {m}]           reta (m: fileira de moedas)
   ['curva', raio, graus, {m}]   graus > 0 dobra para cima (lado do teto)
   ['rampa', graus, raio]        dobra até o rumo absoluto 'graus' (positivo = nariz para cima)
   ['loop', raio]                looping completo de 360°
   ['salto', vel, queda]         vão sem pista: trajetória balística na velocidade 'vel' até cair 'queda' (negativo = sobe)
   ['booster', comp]             reta com booster
   ['check']                     ponto de retorno depois de batida
   ['fim', comp]                 linha de chegada e reta final */
function construir(plano){
  const X = [], Y = [], A = [], B = [], S = [];   // S: sólido (1) ou vão (0)
  const loops = [], saltos = [], boosters = [], moedas = [], checks = [0], pilares = [];
  let x = 0, y = 0, th = 0, fim = 0;
  const pt = (b, sol) => { X.push(x); Y.push(y); A.push(th); B.push(b); S.push(sol); };
  const sAgora = () => (X.length - 1) * DS;
  pt(0, 1);
  function andar(n, dth, sol){
    const b = -dth / DS;
    for (let i = 0; i < n; i++){
      th += dth / 2; x += Math.cos(th) * DS; y += Math.sin(th) * DS; th += dth / 2;
      pt(b, sol);
    }
  }
  function fileira(s0, s1, passo, alt){
    for (let s = s0; s <= s1; s += passo) moedas.push({ s, alt: alt || 46 });
  }
  for (const p of plano){
    const tipo = p[0], op = p[p.length - 1] && typeof p[p.length - 1] === 'object' ? p[p.length - 1] : {};
    if (tipo === 'reta' || tipo === 'booster' || tipo === 'fim'){
      const s0 = sAgora(), n = Math.round(p[1] / DS);
      if (tipo === 'fim') fim = s0;
      andar(n, 0, 1);
      if (tipo === 'booster') boosters.push({ s0, s1: sAgora() });
      if (op.m) fileira(s0 + 60, sAgora() - 60, 64);
      if (tipo === 'reta' && !op.semPilar) pilares.push([s0, sAgora()]);
    } else if (tipo === 'curva'){
      const r = p[1], ang = p[2] * Math.PI / 180, s0 = sAgora();
      const comp = Math.abs(ang) * r, n = Math.max(1, Math.round(comp / DS));
      andar(n, -ang / n, 1);
      if (op.m) fileira(s0 + 30, sAgora() - 30, 64);
      pilares.push([s0, sAgora()]);
    } else if (tipo === 'rampa'){
      const alvo = -p[1] * Math.PI / 180, r = p[2] || 400, s0 = sAgora();
      const d = alvo - th, n = Math.max(1, Math.round(Math.abs(d) * r / DS));
      andar(n, d / n, 1);
      pilares.push([s0, sAgora()]);
    } else if (tipo === 'loop'){
      const r = p[1], s0 = sAgora(), n = Math.round(TAU * r / DS);
      andar(n, -TAU / n, 1);
      th = 0;
      A[A.length - 1] = 0;
      loops.push({ s0, s1: sAgora(), r, cx: X[X.length - 1], cy: Y[Y.length - 1] - r });
      for (let k = 1; k < 12; k++){ moedas.push({ s: s0 + (sAgora() - s0) * k / 12, alt: 44 }); }
    } else if (tipo === 'salto'){
      const v = p[1], queda = p[2];
      const vx = v * Math.cos(th), vy = v * Math.sin(th);
      // y(t) = vy t + G t²/2 = queda → t = (−vy + √(vy² + 2 G queda)) / G
      const disc = vy * vy + 2 * G * queda;
      const t = (-vy + Math.sqrt(Math.max(0, disc))) / G;
      const x0 = x, y0 = y, s0 = sAgora();
      const dx = vx * t, dy = queda;
      const L = Math.hypot(dx, dy), n = Math.max(1, Math.round(L / DS)), ang = Math.atan2(dy, dx);
      th = ang;
      for (let i = 0; i < n; i++){ x += dx / n; y += dy / n; pt(0, 0); }
      th = Math.atan2(vy + G * t, vx);
      A[A.length - 1] = th;
      S[S.length - 1] = 1;
      saltos.push({ s0, s1: sAgora(), x0, y0, x1: x, y1: y });
      // moedas no arco do salto, um pouco mais rápido que o de projeto
      const v2 = v * 1.08, vx2 = v2 * Math.cos(A[Math.round(s0 / DS)]), vy2 = v2 * Math.sin(A[Math.round(s0 / DS)]);
      for (let k = 1; k <= 6; k++){
        const tt = t * k / 7;
        moedas.push({ x: x0 + vx2 * tt, y: y0 + vy2 * tt + G * tt * tt / 2 - 40 });
      }
    } else if (tipo === 'check'){
      checks.push(sAgora());
    }
  }
  if (!fim) fim = sAgora() - 600;
  const N = X.length, len = (N - 1) * DS;
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < N; i++){ if (Y[i] < minY) minY = Y[i]; if (Y[i] > maxY) maxY = Y[i]; }
  // posição das moedas em x,y
  for (const m of moedas){
    if (m.s == null) continue;
    const i = clamp(Math.round(m.s / DS), 0, N - 1), th2 = A[i];
    m.x = X[i] + Math.sin(th2) * m.alt; m.y = Y[i] - Math.cos(th2) * m.alt;
  }
  // blocos para recorte e busca de pouso
  const BL = 40, blocos = [];
  for (let i = 0; i < N - 1; i += BL){
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let j = i; j <= Math.min(N - 1, i + BL); j++){ x0 = Math.min(x0, X[j]); x1 = Math.max(x1, X[j]); y0 = Math.min(y0, Y[j]); y1 = Math.max(y1, Y[j]); }
    blocos.push({ i0: i, i1: Math.min(N - 1, i + BL), x0, y0, x1, y1 });
  }
  return { X, Y, A, B, S, N, len, fim, loops, saltos, boosters, moedas, checks, pilares, minY, maxY, blocos, chao: maxY + 520 };
}

function ponto(T, s){
  const f = clamp(s / DS, 0, T.N - 1.001), i = Math.floor(f), t = f - i;
  const a0 = T.A[i], a1 = T.A[i + 1];
  return { x: T.X[i] + (T.X[i + 1] - T.X[i]) * t, y: T.Y[i] + (T.Y[i + 1] - T.Y[i]) * t, th: a0 + wrap(a1 - a0) * t, b: T.B[i + 1], sol: T.S[i] && T.S[i + 1], i };
}

/* ===== Corredor ===== */
function novoCorredor(T, P){
  const p = ponto(T, 0);
  return { P, chao: true, s: 0, v: 0, x: p.x, y: p.y, vx: 0, vy: 0, ang: 0, angV: 0, nitro: P.nitroIni, usandoNitro: false,
    ar: 0, giro: 0, sSaida: 0, xSaida: 0, prog: 0, batido: 0, check: 0, chegou: false, tempo: 0, loopIn: -1, escudo: P.escudo, pulo: 0,
    eventos: [] };
}

/* entrada: { gas, freio, tras (nariz para cima), frente (nariz para baixo), nitro, pulo } */
function passo(T, r, inp, dt){
  const P = r.P;
  r.eventos.length = 0;
  if (r.batido > 0){
    r.batido -= dt;
    r.ang += r.angV * dt; r.vy += G * dt; r.x += r.vx * dt; r.y += r.vy * dt;
    if (r.batido <= 0) renascer(T, r);
    return;
  }
  // nitro
  r.usandoNitro = !!(inp.nitro && r.nitro > 0.01);
  if (r.usandoNitro) r.nitro = Math.max(0, r.nitro - dt / P.nitroDur);
  else r.nitro = Math.min(1, r.nitro + dt * P.nitroRec);
  if (r.pulo > 0) r.pulo -= dt;

  if (r.chao){
    let p = ponto(T, r.s);
    let a = 0;
    const vmax = P.vmax * (r.usandoNitro ? 1.32 : 1);
    if (inp.gas && !r.chegou) a += P.acc * clamp(1 - r.v / vmax, -0.6, 1) + (r.v < 200 ? P.acc * .4 : 0);
    if (r.usandoNitro) a += P.nitroAcc * clamp(1.15 - r.v / vmax, 0, 1);
    if (inp.freio || r.chegou) a -= r.v > 0 ? P.freio : 0;
    a -= G * Math.sin(p.th);
    a -= r.v * 0.08;
    r.v += a * dt;
    if (r.chegou && r.v < 0) r.v = 0;
    // boosters
    for (const bo of T.boosters) if (r.s >= bo.s0 && r.s <= bo.s1){
      const alvo = P.booster;
      if (r.v < alvo){ r.v = Math.min(alvo, r.v + 5200 * dt); if (!r.noBooster){ r.noBooster = true; r.eventos.push(['booster']); } }
      break;
    }
    if (!T.boosters.some(bo => r.s >= bo.s0 && r.s <= bo.s1)) r.noBooster = false;
    // pulo turbo
    if (inp.pulo && P.pulo && r.pulo <= 0){
      r.pulo = 1.4;
      decolar(T, r, p, 620);
      r.eventos.push(['pulo']);
      return;
    }
    const s2 = clamp(r.s + r.v * dt, 0, T.len - 0.01);
    // looping: entrou/saiu
    for (let k = 0; k < T.loops.length; k++){
      const L = T.loops[k];
      if (r.s < L.s0 + 20 && s2 >= L.s0 + 20) r.loopIn = k;
      if (r.loopIn === k && r.s < L.s1 - 20 && s2 >= L.s1 - 20){ r.loopIn = -1; r.eventos.push(['loop']); }
    }
    r.s = s2;
    p = ponto(T, r.s);
    r.x = p.x; r.y = p.y; r.ang = p.th; r.angV = r.v * p.b * -1;
    // força normal: N = v² b + G cos θ; descola se faltar aderência
    const N = r.v * r.v * p.b + G * Math.cos(p.th);
    if (!p.sol || N < -P.grip * G){
      if (r.loopIn >= 0 && p.sol) r.eventos.push(['caiuLoop']);
      r.loopIn = -1;
      if (!p.sol){
        let j = p.i; while (j > 0 && !T.S[j]) j--;
        p.th = T.A[j]; p.x = T.X[j]; p.y = T.Y[j]; p.i = j; r.s = j * DS;
      }
      decolar(T, r, p, 0);
      return;
    }
    if (r.s > r.prog) r.prog = r.s;
  } else {
    // no ar
    r.ar += dt;
    const px = r.x, py = r.y;
    r.vy += G * dt;
    r.x += r.vx * dt; r.y += r.vy * dt;
    let alvoV = 0;
    if (inp.tras) alvoV = -P.giro; else if (inp.frente) alvoV = P.giro;
    if (!alvoV && P.giroscopio){
      const alvo = rumoPouso(T, r);
      alvoV = clamp(wrap(alvo - r.ang) * 6, -P.giro, P.giro);
    }
    r.angV += (alvoV - r.angV) * Math.min(1, dt * (alvoV ? 7 : 2.5));
    r.ang += r.angV * dt; r.giro += r.angV * dt;
    if (r.usandoNitro){ r.vx += Math.cos(r.ang) * P.nitroAcc * .35 * dt; r.vy += Math.sin(r.ang) * P.nitroAcc * .35 * dt; }
    const est = r.sSaida + Math.max(0, r.x - r.xSaida);
    if (est > r.prog) r.prog = Math.min(est, T.len);
    if (pousar(T, r, px, py)) return;
    if (r.y > T.chao + 300 || r.ar > 7){ bater(T, r, 'queda'); }
  }
  if (!r.chegou && r.prog >= T.fim){ r.chegou = true; r.eventos.push(['chegada']); }
}

function decolar(T, r, p, impulso){
  r.chao = false;
  const nx = Math.sin(p.th), ny = -Math.cos(p.th);
  r.vx = Math.cos(p.th) * r.v + nx * impulso; r.vy = Math.sin(p.th) * r.v + ny * impulso;
  r.x = p.x + nx * 2; r.y = p.y + ny * 2;
  r.ar = 0; r.giro = 0; r.sSaida = r.s; r.xSaida = r.x; r.iSaida = p.i;
}

function rumoPouso(T, r){
  // rumo da pista abaixo do carro (procura o ponto sólido mais próximo em x à frente da saída)
  const i0 = r.iSaida || 0;
  let best = 0, bd = Infinity;
  for (let i = i0; i < Math.min(T.N, i0 + 700); i += 3){
    if (!T.S[i] || T.Y[i] < r.y) continue;
    const d = Math.abs(T.X[i] - r.x);
    if (d < bd){ bd = d; best = i; }
  }
  return bd < Infinity ? T.A[best] : Math.atan2(r.vy, r.vx) * .5;
}

function pousar(T, r, px, py){
  const x0 = Math.min(px, r.x) - 4, x1 = Math.max(px, r.x) + 4, y0 = Math.min(py, r.y) - 4, y1 = Math.max(py, r.y) + 4;
  const iMin = Math.max(0, (r.iSaida || 0) - 400), iMax = Math.min(T.N - 1, (r.iSaida || 0) + 1400);
  for (const bl of T.blocos){
    if (bl.i1 < iMin || bl.i0 > iMax) continue;
    if (bl.x1 < x0 || bl.x0 > x1 || bl.y1 < y0 || bl.y0 > y1) continue;
    for (let j = bl.i0; j < bl.i1; j++){
      if (!T.S[j] || !T.S[j + 1]) continue;
      if (j >= (r.iSaida || 0) - 2 && j <= (r.iSaida || 0) + 2 && r.ar < .08) continue;
      const ax = T.X[j], ay = T.Y[j], bx = T.X[j + 1], by = T.Y[j + 1];
      const t = cruza(px, py, r.x, r.y, ax, ay, bx, by);
      if (t < 0) continue;
      const th = T.A[j];
      const nx = Math.sin(th), ny = -Math.cos(th);
      if (r.vx * nx + r.vy * ny > 0) continue;   // vindo por baixo
      const s = (j + t) * DS;
      const dif = Math.abs(wrap(r.ang - th));
      const vt = r.vx * Math.cos(th) + r.vy * Math.sin(th);
      const vn = -(r.vx * nx + r.vy * ny);
      if (dif < 0.62 || (r.P.escudo && r.escudo && dif < 3.3)){
        let tipo = dif < 0.2 ? 'perfeito' : 'bom';
        if (dif >= 0.62){ r.escudo = false; tipo = 'escudo'; }
        r.eventos.push(['pouso', tipo, r.ar, r.giro, vn]);
        r.chao = true; r.s = s; r.v = vt * (tipo === 'escudo' ? .6 : 1); r.angV = 0;
        const p = ponto(T, s); r.x = p.x; r.y = p.y; r.ang = p.th;
        r.loopIn = -1;
        if (r.s > r.prog) r.prog = r.s;
        return true;
      }
      if (dif < 1.25){
        r.eventos.push(['pouso', 'ruim', r.ar, r.giro, vn]);
        r.chao = true; r.s = s; r.v = vt * .45; r.angV = 0;
        const p = ponto(T, s); r.x = p.x; r.y = p.y; r.ang = p.th;
        r.loopIn = -1;
        if (r.s > r.prog) r.prog = r.s;
        return true;
      }
      r.x = ax + (bx - ax) * t; r.y = ay + (by - ay) * t;
      bater(T, r, 'capotou');
      return true;
    }
  }
  return false;
}

function cruza(p0x, p0y, p1x, p1y, ax, ay, bx, by){
  const rx = p1x - p0x, ry = p1y - p0y, sx = bx - ax, sy = by - ay;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return -1;
  const qx = ax - p0x, qy = ay - p0y;
  const u = (qx * ry - qy * rx) / den;   // ao longo da pista
  const t = (qx * sy - qy * sx) / den;   // ao longo do movimento
  if (t < 0 || t > 1 || u < 0 || u > 1) return -1;
  return u;
}

function bater(T, r, motivo){
  r.batido = r.P.fenix ? .45 : 1.15;
  r.chao = false;
  r.angV = (Math.random() < .5 ? -1 : 1) * 9;
  r.vx *= .3; r.vy = -380;
  r.loopIn = -1;
  r.eventos.push(['batida', motivo]);
}

function renascer(T, r){
  let c = 0;
  for (const s of T.checks) if (s <= r.prog - 40) c = s;
  const p = ponto(T, c);
  r.chao = true; r.s = c; r.v = r.P.renasce; r.x = p.x; r.y = p.y; r.ang = p.th; r.angV = 0; r.vx = r.vy = 0;
  r.ar = 0; r.giro = 0; r.loopIn = -1;
  if (r.P.fenix) r.nitro = Math.min(1, r.nitro + .3);
  r.eventos.push(['renasceu']);
}

/* ===== IA ===== */
function cerebro(T, r, nivel){
  const i = Math.round(r.s / DS);
  const inp = { gas: true, freio: false, tras: false, frente: false, nitro: false, pulo: false };
  if (r.chao){
    // nitro antes de loops e saltos, ou se estiver lento
    let perto = false;
    for (const L of T.loops) if (L.s0 - r.s > 0 && L.s0 - r.s < 900) perto = true;
    for (const sa of T.saltos) if (sa.s0 - r.s > 0 && sa.s0 - r.s < 800) perto = true;
    if ((perto && r.nitro > .15) || (r.v < r.P.vmax * .6 && r.nitro > .5) || (r.nitro > .97 && nivel.agressivo)) inp.nitro = true;
  } else {
    let alvo = rumoPouso(T, r) + (r.erro || 0);
    const d = wrap(r.ang - alvo);
    if (d > .08) inp.tras = true; else if (d < -.08) inp.frente = true;
  }
  return inp;
}

/* ===== Pistas ===== */
/* Módulos: cada um começa e termina em reta plana. Salto e looping sempre têm booster antes. */
const MOD = {
  reta: (c) => [['reta', c || 900, { m: 1 }]],
  loop: (r) => [['check'], ['booster', 300], ['reta', 120], ['loop', r || 200], ['reta', 500, { m: 1 }]],
  loop2: (r) => [['check'], ['booster', 300], ['reta', 80], ['loop', r || 220], ['loop', r || 220], ['reta', 500, { m: 1 }]],
  salto: (ang, queda) => [['check'], ['booster', 300], ['rampa', ang || 20, 600], ['reta', 120], ['salto', 1420, queda == null ? 120 : queda], ['rampa', 0, 900], ['reta', 900, { m: 1 }]],
  colina: (ang, c) => [['rampa', ang || 14, 1500], ['reta', c || 600, { m: 1 }], ['rampa', 0, 1500], ['reta', 200]],
  descida: (ang, c) => [['rampa', -(ang || 20), 1600], ['reta', c || 700, { m: 1 }], ['rampa', 0, 900], ['reta', 200]],
  ondas: (n) => { const o = [['check']]; for (let i = 0; i < (n || 3); i++) o.push(['rampa', 9, 900], ['rampa', -9, 900], ['rampa', 0, 900]); o.push(['reta', 400, { m: 1 }]); return o; },
  degrau: (q) => [['check'], ['booster', 300], ['reta', 200], ['salto', 1550, q || 260], ['rampa', 0, 900], ['reta', 700, { m: 1 }]],
  fim: () => [['fim', 1500]]
};
function plano(lista){ const out = []; for (const [nome, ...args] of lista) out.push(...MOD[nome](...args)); return out; }
const PLANOS = {
  parque: plano([['reta', 1100], ['descida', 10, 600], ['loop', 190], ['reta', 600], ['salto', 18, 120], ['colina', 12, 700], ['reta', 500],
    ['loop', 210], ['descida', 18, 800], ['salto', 20, 60], ['reta', 700], ['ondas', 2], ['loop', 220], ['colina', 10, 500], ['salto', 22, 160],
    ['reta', 600], ['descida', 14, 900], ['loop', 200], ['salto', 16, 40], ['reta', 800], ['fim']]),
  canion: plano([['reta', 1000], ['salto', 18, 240], ['loop', 210], ['descida', 16, 900], ['salto', 26, 60], ['colina', 12, 700], ['loop2', 220],
    ['degrau', 300], ['reta', 600], ['ondas', 3], ['salto', 22, 140], ['loop', 230], ['descida', 22, 700], ['salto', 20, 200], ['colina', 16, 600],
    ['loop', 240], ['reta', 500], ['salto', 24, 80], ['loop2', 210], ['reta', 800], ['fim']]),
  neon: plano([['reta', 900], ['loop', 200], ['salto', 22, -40], ['descida', 24, 800], ['loop', 260], ['salto', 30, 200], ['colina', 16, 500],
    ['ondas', 3], ['loop2', 220], ['degrau', 320], ['salto', 20, 100], ['descida', 20, 700], ['loop', 240], ['salto', 28, 0], ['colina', 14, 600],
    ['loop', 230], ['ondas', 2], ['salto', 24, 180], ['loop2', 240], ['descida', 18, 600], ['salto', 22, 60], ['reta', 800], ['fim']]),
  geleira: plano([['reta', 900], ['salto', 26, 300], ['loop2', 230], ['descida', 28, 1000], ['salto', 32, 0], ['colina', 18, 600], ['loop', 270],
    ['ondas', 4], ['salto', 22, 180], ['salto', 24, 120], ['degrau', 360], ['loop', 250], ['descida', 22, 800], ['loop2', 240], ['salto', 30, 240],
    ['colina', 14, 700], ['loop', 260], ['ondas', 3], ['salto', 26, 60], ['descida', 18, 600], ['loop', 230], ['reta', 800], ['fim']]),
  vulcao: plano([['reta', 900], ['loop', 240], ['salto', 30, 160], ['descida', 30, 1100], ['loop2', 260], ['salto', 34, -60], ['colina', 20, 600],
    ['descida', 26, 500], ['loop', 280], ['ondas', 4], ['salto', 26, 220], ['salto', 28, 60], ['degrau', 380], ['loop2', 250], ['descida', 24, 600],
    ['salto', 32, 120], ['loop', 270], ['colina', 16, 600], ['ondas', 3], ['loop', 250], ['salto', 28, 200], ['loop2', 230], ['reta', 800], ['fim']])
};
/* m: multiplicadores do modelo; up: níveis das melhorias (0–5); h: habilidades equipadas */
function parametros(m, up, h){
  up = up || {}; h = h || {};
  const n = k => up[k] || 0;
  return {
    vmax: 1250 * m.vel * (1 + .06 * n('motor')),
    acc: 950 * m.ace * (1 + .1 * n('cambio')),
    freio: 2200,
    nitroAcc: 1500,
    nitroDur: (2.2 + .35 * n('nitro')) * m.nitro,
    nitroRec: .03 + .008 * n('nitro'),
    nitroIni: h.foguete ? 1 : .5,
    grip: (.04 + .06 * n('pneus')) * m.ader + (h.ventosa ? .35 : 0),
    giro: 4.2 * m.ar * (1 + .1 * n('chassi')),
    booster: 1650 * (h.booster ? 1.18 : 1),
    renasce: 1100,
    escudo: !!h.escudo, fenix: !!h.fenix, pulo: !!h.pulo, giroscopio: !!h.giro, ima: !!h.ima, acrobata: !!h.acrobata, foguete: !!h.foguete
  };
}

root.LoopPista = { G, DS, PLANOS, plano, construir, ponto, novoCorredor, passo, cerebro, parametros, wrap, clamp };
})(typeof window !== 'undefined' ? window : globalThis);
