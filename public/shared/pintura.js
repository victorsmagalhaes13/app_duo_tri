/* Miolim: pintura realista para jogos em canvas 2D (depois de salao.js).
   Salao.pintura: paisagem (céu, nuvens, montanhas e chão calculados ponto a ponto), corpo com volume (membro, forma),
   ator (contorno de luz e reflexo no piso) e brilho (as partes claras vazam luz). Não muda regra de jogo nenhuma. */
(() => {
'use strict';
const S = window.Salao, TAU = Math.PI * 2;
const lim = (v, a, b) => v < a ? a : v > b ? b : v, suave = (a, b, v) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, mist = (a, b, k) => a + (b - a) * k;
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

/* ---------- cor ---------- */
const memoN = {}, memoT = {};
const rgb = h => memoN[h] || (memoN[h] = (n => [n >> 16, n >> 8 & 255, n & 255])(parseInt(h.slice(1), 16)));
const hex = c => '#' + ((1 << 24) + (Math.round(lim(c[0], 0, 255)) << 16) + (Math.round(lim(c[1], 0, 255)) << 8) + Math.round(lim(c[2], 0, 255))).toString(16).slice(1);
/* k < 0 escurece puxando para o frio; k > 0 clareia puxando para o quente */
function tom(h, k){ const q = h + k; if (memoT[q]) return memoT[q]; const c = rgb(h), p = Math.abs(k), a = k < 0 ? [10, 6, 26] : [255, 244, 222]; return memoT[q] = hex(c.map((v, i) => v + (a[i] - v) * p)); }
const alfa = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

/* ---------- ruído que se repete sem emenda ---------- */
const N = 256; let RU = null;
function ruidos(){
  if (RU) return RU; let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  const campo = (per, oit) => { const f = new Float32Array(N * N); let amp = .5; for (let o = 0; o < oit && per <= N; o++, per *= 2, amp *= .5){ const g = new Float32Array(per * per); for (let i = 0; i < g.length; i++) g[i] = R();
      for (let y = 0; y < N; y++){ const v = y / N * per, a = v | 0, t = v - a, ty = t * t * (3 - 2 * t), l0 = a * per, l1 = (a + 1) % per * per; for (let x = 0; x < N; x++){ const u = x / N * per, b = u | 0, q = u - b, tx = q * q * (3 - 2 * q), c = (b + 1) % per, e = g[l0 + b] + (g[l0 + c] - g[l0 + b]) * tx, d = g[l1 + b] + (g[l1 + c] - g[l1 + b]) * tx; f[y * N + x] += (e + (d - e) * ty) * amp; } } }
    let mi = 9, ma = -9; for (const v of f){ if (v < mi) mi = v; if (v > ma) ma = v; } for (let i = 0; i < f.length; i++) f[i] = (f[i] - mi) / (ma - mi); return f; };
  return RU = [campo(4, 6), campo(12, 5), campo(40, 3), campo(7, 2)];
}
/* valor suave em (u, v), em voltas da textura */
function le(T, u, v){ u = (u - Math.floor(u)) * N; v = (v - Math.floor(v)) * N; const x = u | 0, y = v | 0, a = u - x, b = v - y, x1 = (x + 1) & 255, l0 = (y & 255) * N, l1 = ((y + 1) & 255) * N, x0 = x & 255, p = T[l0 + x0] + (T[l0 + x1] - T[l0 + x0]) * a, q = T[l1 + x0] + (T[l1 + x1] - T[l1 + x0]) * a; return p + (q - p) * b; }

/* ---------- paisagem ----------
   o: {w, h, chao (y do piso), ceu: [alto, meio, horizonte], astro: [x, y, raio, cor], brilho, nuvem: {luz, sombra, quanto}, estrelas,
       camadas: [{tipo: 'monte' | 'mesa', base, amp, f, semente, luz, sombra, nevoa, neve}], bruma, piso: {tipo: 'laje' | 'terra', cor, junta, molhado}} */
function paisagem(o){
  const w = o.w, h = o.h, [A, B, C, D] = ruidos(), cv = tela(w, h), g = cv.getContext('2d'), im = g.createImageData(w, h), px = im.data, ceu = o.ceu.map(rgb), [ax, ay, ar, acor] = o.astro, ac = rgb(acor), nl = rgb(o.nuvem.luz), ns = rgb(o.nuvem.sombra), br = rgb(o.bruma), kg = o.brilho || .6, c = [0, 0, 0];
  const para = (d, k) => { c[0] += (d[0] - c[0]) * k; c[1] += (d[1] - c[1]) * k; c[2] += (d[2] - c[2]) * k; };
  const cam = o.camadas.map(m => { const H = new Float32Array(w + 2), s = m.semente || 0; for (let x = 0; x < w + 2; x++){ const u = x * m.f + s; let v;
      if (m.tipo === 'mesa'){ const p = le(D, u * .8, s * .37) + (le(B, u * 2.4, .3) - .5) * .05; v = suave(.32, .47, p) * .56 + suave(.55, .64, p) * .4 + le(B, u * 2, .7) * .05; v = Math.floor(v * 9) / 9 * .25 + v * .75; }
      else { v = 0; let a = .56, f = 1; for (let i = 0; i < 5; i++){ v += (1 - Math.abs(le(A, u * f + i * .37, s * .21 + i * .11) * 2 - 1)) * a; a *= .46; f *= 2.13; } v = Math.pow(v, 1.9) * .86; }
      H[x] = m.base - m.amp * v; } return Object.assign({H, l: rgb(m.luz), s: rgb(m.sombra), n: m.neve && rgb(m.neve)}, {m}); });
  const chao = Math.min(o.chao, h);
  for (let y = 0; y < chao; y++) for (let x = 0; x < w; x++){
    let feito = false;
    for (let i = cam.length - 1; i >= 0; i--){ const k = cam[i], d = y - k.H[x]; if (d < 0) continue; const m = k.m, lado = ax > x ? 1 : -1, incl = (k.H[Math.min(w, x + 7)] - k.H[Math.max(0, x - 7)]) / 14 * lado * Math.exp(-d / (m.amp * .35)); let lz;
      if (m.tipo === 'mesa'){ const on = le(A, x * .0032, y * .0032) * .16, fa = le(C, .13 + x * .0004, y * .0072 + on), f2 = le(C, .13 + x * .0004, (y - 2) * .0072 + on), u = x * .0042 + m.semente, al = (a, b) => le(A, a, b) * .62 + le(B, a * 1.5, b * 1.5) * .38, ra = al(u, y * .0021), r2 = al(u + lado * .011, y * .0021 - .004), gr = le(C, x * .006, y * .006);
        lz = .4 + (ra - r2) * 3.4 + (fa - .5) * .5 + (fa - f2) * 1.6 + (gr - .5) * .16 + suave(5, 0, d) * .5 - suave(.42, .3, ra) * .22 + lim((k.H[Math.min(w, x + 5)] - k.H[Math.max(0, x - 5)]) * lado * .02, -.2, .2); }
      else { const u = x * m.f * 2.6 + y * .0009, v = y * m.f * 2.7, n0 = le(A, u, v) * .7 + le(B, u * 1.7, v * 1.7) * .3, n1 = le(A, u + lado * .014, v - .012) * .7 + le(B, (u + lado * .014) * 1.7, (v - .012) * 1.7) * .3; lz = .46 + (n0 - n1) * 5.5 + lim(incl * .16, -.25, .25); }
      lz = lim(lz, 0, 1); c[0] = k.s[0] + (k.l[0] - k.s[0]) * lz; c[1] = k.s[1] + (k.l[1] - k.s[1]) * lz; c[2] = k.s[2] + (k.l[2] - k.s[2]) * lz;
      if (k.n) para(k.n, suave(m.amp * .5, m.amp * .12, d + (le(B, x * .013, y * .013) - .5) * m.amp * .6) * (.35 + lz * .65));
      const fu = le(A, x * .0016 + i * .3, y * .006); para(br, lim((m.nevoa || 0) + suave(0, m.amp * 1.3, d) * (.35 + fu * .55), 0, .94)); feito = true; break; }
    if (!feito){
      const t = y / chao; if (t < .6){ const q = t / .6; for (let j = 0; j < 3; j++) c[j] = ceu[0][j] + (ceu[1][j] - ceu[0][j]) * q; } else { const q = (t - .6) / .4; for (let j = 0; j < 3; j++) c[j] = ceu[1][j] + (ceu[2][j] - ceu[1][j]) * q; }
      const dx = x - ax, dy = y - ay, di = Math.sqrt(dx * dx + dy * dy);
      if (o.estrelas){ const q = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, f = q - Math.floor(q); if (f > .9988) para([255, 246, 232], (.35 + (f - .9988) * 500) * (1 - t)); const vl = le(A, x * .0011 + y * .0008, y * .0014 - x * .0006); para(ceu[2], Math.pow(vl, 3) * .4 * (1 - t)); }
      const gl = Math.pow(lim(1 - di / (ar * 7), 0, 1), 2.4) * kg; c[0] += ac[0] * gl; c[1] += ac[1] * gl; c[2] += ac[2] * gl;
      if (di < ar + 1){ const nz = le(A, dx / ar * .13 + .3, dy / ar * .13 + .6) * .6 + le(B, dx / ar * .2, dy / ar * .2) * .4, bo = 1 - .22 * Math.pow(di / ar, 4), z = o.lua === false ? 1.15 : (.72 + nz * .5) * bo; const e = lim(ar + 1 - di, 0, 1); for (let j = 0; j < 3; j++) c[j] += (ac[j] * z - c[j]) * e; }
      /* nuvens: densidade e luz vinda do astro */
      const pe = 1 + (1 - t) * 1.4, u = x * .00135 / pe + .2, v = y * .0041 / pe, d0 = le(A, u, v) * .62 + le(B, u * 1.6, v * 1.6) * .27 + le(C, u * 2.4, v * 2.4) * .11, sx = -.013 * lim(dx / (ar * 2.5), -1, 1), sy = -.016 * lim(dy / (ar * 2), -1, 1), d1 = le(A, u + sx, v + sy) * .62 + le(B, (u + sx) * 1.6, (v + sy) * 1.6) * .27 + .055, q = o.nuvem.quanto, k = suave(1 - q, 1.22 - q, d0 + .1) * (.12 + .88 * suave(ar * .85, ar * 2.1, di)), lz = lim(.42 + (d0 - d1) * 4.6 + Math.exp(-di / (ar * 3.4)) * .75, 0, 1.25);
      if (k > 0){ const e = [mist(ns[0], nl[0], lz), mist(ns[1], nl[1], lz), mist(ns[2], nl[2], lz)]; para(e, k * .94); }
      para(br, suave(.72, 1, t) * .5);
    }
    const p = (y * w + x) * 4; px[p] = c[0]; px[p + 1] = c[1]; px[p + 2] = c[2]; px[p + 3] = 255;
  }
  /* piso em perspectiva, com o reflexo do que está acima */
  const pi = o.piso, pc = pi && rgb(pi.cor), pj = pi && rgb(pi.junta);
  for (let y = chao; y < h; y++) for (let x = 0; x < w; x++){
    const d = y - chao, z = 26 / (d + 15), u = (x - w / 2) * z * .02, v = z * 7; let re = pi.molhado, lz;
    if (pi.tipo === 'laje'){ const fv = v * 1.15, l = Math.floor(fv), fu = u * .62 + (l & 1) * .5, a = fu - Math.floor(fu), b = fv - l, id = le(C, Math.floor(fu) * .137 + .1, l * .219 + .3), bo = Math.min(Math.min(a, 1 - a) * 26 / z * .9, Math.min(b, 1 - b) * 7 / z * 1.1), gr = le(B, u * .32, v * .32) * .6 + le(C, u * .9, v * .9) * .4; lz = (.66 + id * .42) * (.74 + gr * .52); c[0] = pc[0] * lz; c[1] = pc[1] * lz; c[2] = pc[2] * lz; const ju = 1 - suave(.15, 1.1, bo); para(pj, ju * .85); re *= (1 - ju * .7) * (.45 + le(A, u * .11, v * .11) * 1.1); }
    else { const gr = le(A, u * .13, v * .19) * .5 + le(B, u * .5, v * .6) * .3 + le(C, u * 1.5, v * 1.7) * .35, g1 = le(C, u * 1.5 + .012, v * 1.7 - .012) * .35 + le(B, u * .5 + .008, v * .6 - .008) * .3; lz = .62 + gr * .62 + (gr - le(A, u * .13, v * .19) * .5 - g1) * 1.8; c[0] = pc[0] * lz; c[1] = pc[1] * lz; c[2] = pc[2] * lz; para(pj, suave(.55, .3, gr) * .5); re *= suave(.55, .75, le(A, u * .09, v * .12)); }
    const on = (le(B, u * .4, v * .9) - .5) * (4 + d * .16), ry = lim(Math.round(chao - 2 - d * 2.5 + on * 2), 0, chao - 1), rx = lim(Math.round(x + on), 0, w - 1), q = (ry * w + rx) * 4; if (re > 0) for (let j = 0; j < 3; j++) c[j] += (px[q + j] * 1.05 - c[j]) * lim(re, 0, .8);
    if (re > 0){ const f = Math.exp(-Math.abs(x - ax + on * 5) / (ar * 1.1)) * re * .55; c[0] += ac[0] * f; c[1] += ac[1] * f; c[2] += ac[2] * f; }
    para(br, Math.exp(-d / 9) * .45); const e = 1 - d / (h - chao) * .34, p = (y * w + x) * 4; px[p] = c[0] * e; px[p + 1] = c[1] * e; px[p + 2] = c[2] * e; px[p + 3] = 255;
  }
  g.putImageData(im, 0, 0); return cv;
}
/* nuvem solta, com volume, para passar devagar pelo céu */
function nuvem(luz, sombra, semente){
  const w = 260, h = 110, [A, B, C] = ruidos(), cv = tela(w, h), g = cv.getContext('2d'), im = g.createImageData(w, h), l = rgb(luz), s = rgb(sombra), de = (x, y) => { const a = (x - w / 2) / (w * .5), b = (y - h * .6) / (h * (y > h * .6 ? .36 : .6)); return 1 - Math.sqrt(a * a + b * b) + (le(A, x * .0028 + semente, y * .004) - .5) * 1.25 + (le(B, x * .006, y * .008 + semente) - .5) * .5 + (le(C, x * .009, y * .011 + semente) - .5) * .16 - .12; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){ const d = de(x, y), k = suave(0, .34, d) * suave(0, 14, Math.min(x, w - x)) * suave(0, 10, Math.min(y, h - y)); if (k <= 0) continue; const z = lim(.62 + (d - de(x + 4, y - 7)) * 2.3 - (y / h - .5) * .75, 0, 1), p = (y * w + x) * 4; for (let j = 0; j < 3; j++) im.data[p + j] = s[j] + (l[j] - s[j]) * z; im.data[p + 3] = k * 240; }
  g.putImageData(im, 0, 0); return cv;
}

/* ---------- corpo com volume ---------- */
const luz = {x: .5, y: -.85}; // de onde vem a luz, no espaço de quem está sendo desenhado
/* caminho de um membro: pontos [x, y, raio] unidos por tangentes */
function trilho(c, P, k, ox, oy){
  c.beginPath(); for (let i = 0; i < P.length; i++){ const [x, y, r0] = P[i], r = Math.max(.1, r0 * k), X = x + ox * r0, Y = y + oy * r0; c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU);
    if (i){ const [a, b, s0] = P[i - 1], s = Math.max(.1, s0 * k), A = a + ox * s0, B = b + oy * s0, dx = X - A, dy = Y - B, L = Math.hypot(dx, dy); if (L < .01) continue; const nx = -dy / L, ny = dx / L; c.moveTo(A + nx * s, B + ny * s); c.lineTo(A - nx * s, B - ny * s); c.lineTo(X - nx * r, Y - ny * r); c.lineTo(X + nx * r, Y + ny * r); c.closePath(); } }
}
/* membro arredondado; o.liso = uma cor só (silhueta), o.brilho = quanto a pele ou o metal brilha */
function membro(c, P, cor, o){
  o = o || {}; if (o.liso){ c.fillStyle = o.liso; trilho(c, P, 1, 0, 0); c.fill(); return; }
  const b = o.brilho == null ? .3 : o.brilho; c.fillStyle = tom(cor, -.62); trilho(c, P, 1, 0, 0); c.fill(); c.fillStyle = tom(cor, -.26); trilho(c, P, .87, luz.x * .1, luz.y * .1); c.fill(); c.fillStyle = cor; trilho(c, P, .66, luz.x * .24, luz.y * .24); c.fill(); c.fillStyle = tom(cor, b * .6); trilho(c, P, .36, luz.x * .4, luz.y * .4); c.fill(); if (b > .2){ c.fillStyle = tom(cor, b * 1.25); trilho(c, P, .13, luz.x * .52, luz.y * .52); c.fill(); }
}
/* pontos de braço ou perna com músculo entre as juntas a, b, d; r: [ombro, músculo, cotovelo, antebraço, punho] */
const juntas = (a, b, d, r) => [[a[0], a[1], r[0]], [mist(a[0], b[0], .45), mist(a[1], b[1], .45), r[1]], [b[0], b[1], r[2]], [mist(b[0], d[0], .35), mist(b[1], d[1], .35), r[3]], [d[0], d[1], r[4]]];
/* forma fechada com degradê: caminho(c) monta o desenho; x0..y1 vão do claro ao escuro */
function forma(c, cam, cor, x0, y0, x1, y1, o){ o = o || {}; c.beginPath(); cam(c); if (o.liso){ c.fillStyle = o.liso; c.fill(); return; } const g = c.createLinearGradient(x0, y0, x1, y1), k = o.k == null ? .28 : o.k; g.addColorStop(0, tom(cor, k)); g.addColorStop(.42, cor); g.addColorStop(1, tom(cor, -(o.fim || .55))); c.fillStyle = g; c.fill(); if (o.linha !== false){ c.strokeStyle = tom(cor, -.72); c.lineWidth = o.linha || .8; c.stroke(); } }
const poli = pts => c => { pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); };

/* ---------- halo pronto, por cor ---------- */
const halos = {};
function halo(cor){ if (halos[cor]) return halos[cor]; const c = tela(128, 128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, alfa(cor, 1)); q.addColorStop(.18, alfa(cor, .62)); q.addColorStop(.45, alfa(cor, .2)); q.addColorStop(1, alfa(cor, 0)); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return halos[cor] = c; }
function luzEm(c, x, y, r, cor, a){ c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a == null ? 1 : a; c.drawImage(halo(cor), x - r, y - r, r * 2, r * 2); c.restore(); }

/* ---------- ator: desenha num quadro à parte e devolve com contorno de luz, sombra e reflexo ----------
   ator(c, x, y, lx, ly, desenha(c2), {luz, lado, forca, sombra, branco, alfa, espelho: {y, a}}); lx/ly = meia largura/altura do quadro */
const QA = tela(4, 4), QB = tela(4, 4), ga = QA.getContext('2d'), gb = QB.getContext('2d');
function ator(c, x, y, lx, ly, desenha, o){
  const m = c.getTransform(), e = m.a, w = Math.ceil(lx * 2 * e), h = Math.ceil(ly * 2 * e); if (QA.width !== w || QA.height !== h){ QA.width = QB.width = w; QA.height = QB.height = h; }
  ga.setTransform(1, 0, 0, 1, 0, 0); ga.globalCompositeOperation = 'source-over'; ga.globalAlpha = 1; ga.clearRect(0, 0, w, h); ga.setTransform(e, 0, 0, e, (lx - x) * e, (ly - y) * e); ga.save(); desenha(ga); ga.restore();
  ga.setTransform(1, 0, 0, 1, 0, 0); ga.globalCompositeOperation = 'source-atop'; ga.globalAlpha = 1; const g = ga.createLinearGradient(0, h * .2, 0, h); g.addColorStop(0, alfa(o.sombra || '#0a0820', 0)); g.addColorStop(1, alfa(o.sombra || '#0a0820', .5)); ga.fillStyle = g; ga.fillRect(0, 0, w, h); if (o.branco > 0){ ga.fillStyle = `rgba(255,255,255,${lim(o.branco, 0, 1)})`; ga.fillRect(0, 0, w, h); }
  gb.setTransform(1, 0, 0, 1, 0, 0); gb.globalCompositeOperation = 'source-over'; gb.clearRect(0, 0, w, h); gb.drawImage(QA, 0, 0); gb.globalCompositeOperation = 'destination-out'; const t = 1.7 * e; gb.drawImage(QA, -(o.lado || 1) * t, t * .75); gb.globalCompositeOperation = 'source-in'; gb.fillStyle = o.luz; gb.fillRect(0, 0, w, h);
  c.save(); const al = o.alfa == null ? 1 : o.alfa;
  if (o.espelho){ const s = o.espelho; c.save(); c.beginPath(); c.rect(x - lx, s.y, lx * 2, 70); c.clip(); c.globalAlpha = s.a * al; c.translate(0, s.y); c.scale(1, -.55); c.drawImage(QA, x - lx, y - ly - s.y, lx * 2, ly * 2); c.restore(); }
  c.globalAlpha = al; c.drawImage(QA, x - lx, y - ly, lx * 2, ly * 2); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * (o.forca == null ? .75 : o.forca); c.drawImage(QB, x - lx, y - ly, lx * 2, ly * 2); c.restore();
}

/* ---------- brilho: o que é claro vaza luz em volta ---------- */
const Q1 = tela(4, 4), Q2 = tela(4, 4), g1 = Q1.getContext('2d'), g2 = Q2.getContext('2d');
function brilho(c, k){
  const cv = c.canvas, w = Math.max(8, cv.width / 5 | 0), h = Math.max(8, cv.height / 5 | 0), w2 = Math.max(4, w / 5 | 0), h2 = Math.max(4, h / 5 | 0); if (Q1.width !== w || Q1.height !== h){ Q1.width = w; Q1.height = h; Q2.width = w2; Q2.height = h2; }
  g1.globalCompositeOperation = 'copy'; g1.drawImage(cv, 0, 0, w, h); g1.globalCompositeOperation = 'multiply'; g1.drawImage(Q1, 0, 0); g1.drawImage(Q1, 0, 0); g2.globalCompositeOperation = 'copy'; g2.imageSmoothingQuality = 'high'; g2.drawImage(Q1, 0, 0, w2, h2);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.imageSmoothingQuality = 'high'; c.globalAlpha = k * .55; c.drawImage(Q1, 0, 0, cv.width, cv.height); c.globalAlpha = k; c.drawImage(Q2, 0, 0, cv.width, cv.height); c.restore();
}
S.pintura = {tom, alfa, lim, suave, mist, tela, le, ruidos, paisagem, nuvem, luz, membro, juntas, forma, poli, halo, luzEm, ator, brilho};
})();
