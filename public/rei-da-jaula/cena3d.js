/* Rei da Jaula: cena 3D (three.js). O corpo é uma superfície contínua gerada por campos de distância
   (músculos somados com união suave), com esqueleto e pele deformável. A luta em si continua em rei-da-jaula.html,
   que só manda as poses: ângulos no plano do golpe + extras P.x = [giro do tronco, inclinação lateral,
   abertura braço da frente, de trás, abertura perna da frente, de trás, giro do quadril, abertura da canela da frente,
   de trás, pivô do pé da frente, de trás, giro da cabeça, virada da perna da frente, de trás (chute rodado)].
   b.mira = {m:membro, q:'cab'|'tor', w:peso, vivo} leva o punho ou o pé até o corpo do rival. */
(() => {
'use strict';
if (!window.THREE) return;
const T3 = window.THREE, V = (x, y, z) => new T3.Vector3(x, y, z);
const M = 1 / 105, CX = 480, CHAO = 452, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const suave = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const linear = h => new T3.Color(h).convertSRGBToLinear();

/* ===== Campos de distância ===== */
/* [osso, suavidade, 'c', ax,ay,az, bx,by,bz, ra, rb] cápsula cônica · [osso, suavidade, 'e', cx,cy,cz, rx,ry,rz] elipsoide */
function dPrim(p, x, y, z){
  if (p[2] === 'c'){
    const ax = p[3], ay = p[4], az = p[5], bx = p[6] - ax, by = p[7] - ay, bz = p[8] - az, px = x - ax, py = y - ay, pz = z - az;
    let t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (p[9] + (p[10] - p[9]) * t);
  }
  const dx = (x - p[3]) / p[6], dy = (y - p[4]) / p[7], dz = (z - p[5]) / p[8], k0 = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const ex = dx / p[6], ey = dy / p[7], ez = dz / p[8], k1 = Math.sqrt(ex * ex + ey * ey + ez * ez);
  return k1 < 1e-6 ? -Math.min(p[6], p[7], p[8]) : k0 * (k0 - 1) / k1;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
function campo(prims){
  /* só importa perto da superfície: parte de .1 e pula o que está longe na altura (gera os corpos várias vezes mais rápido) */
  const y0 = prims.map(p => p[2] === 'c' ? Math.min(p[4] - p[9], p[7] - p[10]) : p[4] - p[7]), y1 = prims.map(p => p[2] === 'c' ? Math.max(p[4] + p[9], p[7] + p[10]) : p[4] + p[7]);
  return (x, y, z) => { z = Math.abs(z); let d = .1; for (let i = 0; i < prims.length; i++){ const k = prims[i][1], g = d + k; if (y < y0[i] - g || y > y1[i] + g) continue; d = smin(d, dPrim(prims[i], x, y, z), k); } return d; };
}
/* Malha por "surface nets": um vértice por célula cortada, depois encostado na superfície */
function malhar(f, mi, ma, h, corta){
  const nx = Math.ceil((ma[0] - mi[0]) / h) + 1, ny = Math.ceil((ma[1] - mi[1]) / h) + 1, nz = Math.ceil((ma[2] - mi[2]) / h) + 1;
  const g = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[I(i, j, k)] = f(mi[0] + i * h, mi[1] + j * h, mi[2] + k * h);
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const C = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]], E = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++){
    let m = 0; const v = [];
    for (let c = 0; c < 8; c++){ const q = g[I(i + C[c][0], j + C[c][1], k + C[c][2])]; v.push(q); if (q < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)){ const t = v[a] / (v[a] - v[b]); sx += lerp(C[a][0], C[b][0], t); sy += lerp(C[a][1], C[b][1], t); sz += lerp(C[a][2], C[b][2], t); n++; }
    vid[I(i, j, k)] = pos.length / 3; pos.push(mi[0] + (i + sx / n) * h, mi[1] + (j + sy / n) * h, mi[2] + (k + sz / n) * h);
  }
  const quad = (a, b, c, d, inv) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (inv) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++){
    const a = g[I(i, j, k)], s = a < 0;
    if (s !== (g[I(i + 1, j, k)] < 0)) quad(vid[I(i, j - 1, k - 1)], vid[I(i, j, k - 1)], vid[I(i, j, k)], vid[I(i, j - 1, k)], !s);
    if (s !== (g[I(i, j + 1, k)] < 0)) quad(vid[I(i - 1, j, k - 1)], vid[I(i - 1, j, k)], vid[I(i, j, k)], vid[I(i, j, k - 1)], !s);
    if (s !== (g[I(i, j, k + 1)] < 0)) quad(vid[I(i - 1, j - 1, k)], vid[I(i, j - 1, k)], vid[I(i, j, k)], vid[I(i - 1, j, k)], !s);
  }
  const nor = new Float32Array(pos.length), ao = new Float32Array(pos.length / 3), e = .0025;
  for (let v = 0; v < pos.length; v += 3){
    let x = pos[v], y = pos[v + 1], z = pos[v + 2], gx, gy, gz;
    for (let r = 0; r < 2; r++){
      gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e);
      const L = Math.hypot(gx, gy, gz) || 1; gx /= L; gy /= L; gz /= L;
      if (!r){ const d = clamp(f(x, y, z), -h * .6, h * .6); x -= gx * d; y -= gy * d; z -= gz * d; }
    }
    pos[v] = x; pos[v + 1] = y; pos[v + 2] = z; nor[v] = gx; nor[v + 1] = gy; nor[v + 2] = gz;
    const q = h * 1.8; ao[v / 3] = clamp(f(x + gx * q, y + gy * q, z + gz * q) / q, 0, 1);
  }
  const fi = corta ? [] : idx;
  if (corta) for (let t = 0; t < idx.length; t += 3){ const c = a => corta(pos[idx[t + a] * 3], pos[idx[t + a] * 3 + 1], pos[idx[t + a] * 3 + 2]); if (!(c(0) && c(1) && c(2))) fi.push(idx[t], idx[t + 1], idx[t + 2]); }
  const G = new T3.BufferGeometry();
  G.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T3.BufferAttribute(nor, 3)); G.setIndex(fi);
  G.ao = ao; return G;
}

/* ===== Anatomia (posição de repouso: frente = +x, cima = +y, direita = +z; origem no quadril) ===== */
const UA = .29, AN = .26, CO = .45, CA = .44;
const dB = [0, -.643, .766], dP = [0, -Math.cos(.12), Math.sin(.12)];
const S0 = [0, .475, .185], Q0 = [0, 0, .095];
const ao = (o, d, t, x, z) => [o[0] + d[0] * t + (x || 0), o[1] + d[1] * t + (z || 0) * d[2], o[2] + d[2] * t - (z || 0) * d[1]];
const E0 = ao(S0, dB, UA), W0 = ao(E0, dB, AN), K0 = ao(Q0, dP, CO), A0 = ao(K0, dP, CA);
/* ossos: 0 quadril, 1 cintura, 2 tórax, 3 pescoço, 4 cabeça, 5-10 lado direito (braço, antebraço, mão, coxa, canela, pé), 11-16 esquerdo */
const REPOUSO = [[0,0,0], [0,.12,0], [0,.28,0], [0,.55,0], [0,.63,0], S0, E0, W0, Q0, K0, A0];
const VIZ = {0:[1,8], 1:[0,2], 2:[1,3,5], 3:[2,4], 4:[3], 5:[2,6], 6:[5,7], 7:[6], 8:[0,9], 9:[8,10], 10:[9]};
const cap = (b, k, a, c, r1, r2) => [b, k, 'c', ...a, ...c, r1, r2], eli = (b, k, c, r) => [b, k, 'e', ...c, ...r];
const CORPO = [
  eli(0, .05, [0,.04,0], [.1,.11,.15]), eli(0, .05, [-.065,-.02,.072], [.082,.09,.078]),
  eli(1, .07, [0,.17,0], [.092,.14,.128]), eli(1, .03, [.035,.14,.105], [.062,.085,.036]),
  eli(2, .06, [-.005,.35,0], [.12,.17,.158]), eli(2, .05, [-.005,.43,0], [.1,.09,.17]),
  eli(2, .026, [.084,.395,.082], [.052,.06,.088]), eli(2, .035, [-.045,.33,.12], [.07,.15,.058]),
  cap(2, .05, [-.03,.585,.035], [-.015,.512,.165], .056, .042), eli(2, .03, [-.085,.41,.055], [.04,.12,.06]),
  cap(1, .03, [-.08,.05,.034], [-.088,.3,.038], .032, .034),
  eli(1, .018, [.08,.105,.032], [.024,.033,.034]), eli(1, .018, [.084,.172,.034], [.024,.032,.035]), eli(1, .018, [.09,.238,.035], [.024,.032,.036]),
  cap(3, .04, [-.012,.52,0], [.006,.65,0], .068, .06), cap(3, .014, [.055,.515,.014], [-.01,.64,.052], .013, .015),
  cap(2, .018, [.07,.487,.018], [.025,.512,.17], .012, .013),
  eli(5, .03, [.004,.478,.205], [.066,.078,.062]), cap(5, .03, S0, E0, .047, .035),
  cap(5, .016, ao(S0, dB, .1, .024), ao(S0, dB, .215, .02), .033, .03), cap(5, .018, ao(S0, dB, .07, -.024, .008), ao(S0, dB, .2, -.018), .036, .028),
  cap(6, .03, E0, W0, .036, .026), cap(6, .02, ao(E0, dB, .0, .012, .012), ao(E0, dB, .12, .008, .008), .034, .026), cap(6, .02, ao(E0, dB, .02, -.008, -.01), ao(E0, dB, .13, -.004, -.006), .032, .024),
  cap(7, .02, W0, ao(W0, dB, .04), .027, .027),
  cap(8, .05, Q0, K0, .082, .048), cap(8, .022, ao(Q0, dP, .1, .045), ao(Q0, dP, .32, .03), .045, .034), cap(8, .022, ao(Q0, dP, .12, .022, .038), ao(Q0, dP, .34, .012, .026), .046, .034),
  cap(8, .016, ao(Q0, dP, .34, .022, -.026), ao(Q0, dP, .39, .018, -.024), .034, .028), cap(8, .03, ao(Q0, dP, .1, -.035), ao(Q0, dP, .36, -.022), .05, .034),
  eli(9, .016, ao(K0, dP, 0, .03), [.026,.034,.03]), cap(9, .03, K0, A0, .044, .03),
  cap(9, .02, ao(K0, dP, .07, -.028, .018), ao(K0, dP, .19, -.02, .014), .038, .026), cap(9, .02, ao(K0, dP, .07, -.028, -.018), ao(K0, dP, .2, -.02, -.012), .038, .026), cap(9, .03, ao(K0, dP, .06, .014, .008), ao(K0, dP, .28, .006), .032, .024),
  eli(10, .025, ao(A0, dP, .03, -.035), [.036,.042,.03]), cap(10, .03, ao(A0, dP, .01, .012), ao(A0, dP, .048, .1), .036, .024), cap(10, .02, ao(A0, dP, .052, .09, .018), ao(A0, dP, .054, .15, .012), .022, .015), cap(10, .02, ao(A0, dP, .052, .09, -.016), ao(A0, dP, .052, .165, -.018), .022, .016)
];
/* porte de peso-médio: braços e pernas mais grossos */
CORPO.forEach(q => { const f = {5:1.16, 6:1.12, 8:1.1, 9:1.13}[q[0]]; if (!f) return; if (q[2] === 'c'){ q[9] *= f; q[10] *= q[0] === 9 || q[0] === 6 ? 1.02 : f; } else { q[6] *= f; q[7] *= f; q[8] *= f; } });
const fCorpo = campo(CORPO);
function pesos(G, prims, f){
  const p = G.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), d = new Float32Array(11);
  for (let v = 0; v < n; v++){
    const x = p.getX(v), y = p.getY(v), z = p.getZ(v); d.fill(9);
    for (const q of prims) d[q[0]] = Math.min(d[q[0]], dPrim(q, x, y, Math.abs(z)));
    let b = 0; for (let i = 1; i < 11; i++) if (d[i] < d[b]) b = i;
    const l = [[b, 1]].concat(VIZ[b].map(i => [i, Math.exp(-Math.max(0, d[i] - d[b]) / (f || .024))])).sort((a, c) => c[1] - a[1]).slice(0, 4);
    const s = l.reduce((a, c) => a + c[1], 0);
    l.forEach(([i, w], k) => { si[v * 4 + k] = i > 4 && z < 0 ? i + 6 : i; sw[v * 4 + k] = w / s; });
  }
  G.setAttribute('skinIndex', new T3.BufferAttribute(si, 4)); G.setAttribute('skinWeight', new T3.BufferAttribute(sw, 4));
  return G;
}
/* Cabeça: origem no centro do crânio */
const CRANIO = eli(4, .05, [-.014,.034,0], [.098,.096,.077]);
const CABECA = [CRANIO, eli(4, .04, [.026,-.03,0], [.066,.092,.06]), cap(4, .03, [.052,-.098,0], [.056,-.098,.012], .026, .022),
  cap(4, .03, [-.004,-.05,.052], [.05,-.1,.018], .02, .018), eli(4, .02, [.058,-.016,.043], [.024,.016,.02]),
  cap(4, .014, [.082,.03,.008], [.064,.032,.05], .011, .01), cap(4, .012, [.086,.016,0], [.112,-.024,0], .0085, .0125), eli(4, .008, [.1,-.028,.0125], [.012,.0085,.0085]),
  eli(4, .009, [.09,-.056,0], [.0125,.0065,.026]), eli(4, .007, [.0885,-.069,0], [.0125,.008,.022]),
  eli(4, .01, [-.014,-.004,.078], [.026,.034,.009]), cap(4, .04, [-.012,-.17,0], [-.008,-.06,0], .058, .056)];
const fCab0 = campo(CABECA);
const fCabeca = (x, y, z) => { const a = Math.abs(z); const olho = Math.hypot(x - .094, (y - .006) * 2.05 + (a - .033) * .25, (a - .033) * .82) - .0178; const d = fCab0(x, y, z); const h = Math.max(.012 - Math.abs(d + olho), 0) / .012; return Math.max(d, -olho) + h * h * .003; };
const MAO = (() => { const l = [['e', [.045,-.004,0], [.044,.027,.04]], ['e', [.055,-.018,0], [.046,.02,.045]], ['c', [-.055,0,0], [.015,0,0], .034, .033], ['c', [.03,.02,.036], [.082,.036,.018], .0125, .0115]];
  for (let i = 0; i < 4; i++){ const z = -.032 + i * .0212; l.push(['c', [.08,-.016,z], [.1,.01,z], .0125, .012], ['c', [.1,.01,z], [.066,.031,z], .0118, .011]); }
  return l.map(q => [7, .008, q[0], ...q[1], ...q[2], ...(q.slice(3))]); })();
const fMao = (x, y, z) => { let d = 9; for (const q of MAO) d = smin(d, dPrim(q, x, y, z), q[1]); return d; };

const guarda = {};
const feito = (k, fn) => guarda[k] || (guarda[k] = fn());
const geoCorpo = () => feito('corpo', () => pesos(malhar(fCorpo, [-.2,-1.03,-.68], [.23,.69,.68], .0145, (x, y, z) => y < .05 && y > -.25 && Math.abs(z) < .3), CORPO));
const geoCabeca = () => feito('cabeca', () => malhar(fCabeca, [-.13,-.15,-.1], [.14,.15,.1], .0052));
const geoMao = () => feito('mao', () => malhar(fMao, [-.1,-.06,-.07], [.13,.07,.07], .0048));
const geoShorts = () => feito('shorts', () => {
  const pr = CORPO.filter(q => q[0] === 0).concat([CORPO[2], cap(8, .05, Q0, ao(Q0, dP, .36), .098, .098), cap(8, .04, ao(Q0, dP, .08, .02, .01), ao(Q0, dP, .36, .012, .012), .09, .095)]);
  const base = campo(pr), f = (x, y, z) => Math.max(base(x, y, z) - .013, y - .105, -.275 - y + Math.abs(x) * .05);
  const G = pesos(malhar(f, [-.2,-.31,-.3], [.2,.14,.3], .0135), pr, .04), p = G.attributes.position, uv = [];
  for (let i = 0; i < p.count; i++) uv.push((p.getX(i) + .17) / .34, (p.getY(i) + .28) / .39);
  G.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); return G;
});
/* Cabelo e barba: casca sobre o crânio, cortada na linha do cabelo */
const linhaCab = (x, y, z) => Math.max(-y - .012 + suave(-.04, .075, x) * .085 - Math.abs(z) * .12, x - .078);
const couro = (x, y, z) => linhaCab(x, y, z) < 0 && !(Math.abs(z) > .062 && x > -.04 && y < .035);
function geoCabelo(tipo){
  if (tipo === 'careca' || tipo === 'raspado') return null;
  return feito('cab-' + tipo, () => {
    const casca = (t, x, y, z) => Math.max(dPrim(CRANIO, x, y, z) - t - Math.sin(x * 310 + z * 90) * .0007, linhaCab(x, y, z)), b = [];
    if (tipo === 'cacheado') for (let i = 0; i < 130; i++){ const v = 1 - 1.15 * (i + .5) / 130, r = Math.sqrt(1 - v * v), a = i * 2.39996, x = -.014 + Math.cos(a) * r * .1, y = .036 + v * .1, z = Math.sin(a) * r * .08; if (linhaCab(x, y, z) < .012) b.push([x, y, z, .015 + hash(i) * .007]); }
    const f = (x, y, z) => {
      const a = Math.abs(z);
      if (tipo === 'moicano') return Math.max(dPrim(CRANIO, x, y, z) - .03 - Math.sin(x * 190) * .004, a - .02 + Math.max(0, dPrim(CRANIO, x, y, z)) * .4, -y - .02 + (x > 0 ? .085 : 0));
      let d = casca(tipo === 'topete' ? .011 : .007, x, y, z);
      if (tipo === 'topete') d = smin(d, dPrim(eli(4, 0, [.042,.118,0], [.052,.026,.05]), x, y, z) + Math.sin(z * 260 + x * 60) * .0012, .03);
      if (tipo === 'coque') d = smin(d, Math.hypot(x + .092, y - .1, z) - .034 + Math.sin((x - y) * 260) * .0015, .012);
      if (tipo === 'rabo') d = smin(d, Math.min(dPrim(cap(4, 0, [-.1,.055,0], [-.145,0,0], .02, .024), x, y, z), dPrim(cap(4, 0, [-.145,0,0], [-.135,-.12,0], .024, .008), x, y, z)), .012);
      for (const q of b) d = Math.min(d, Math.hypot(x - q[0], y - q[1], z - q[2]) - q[3]);
      return d;
    };
    return malhar(f, [-.19,-.15,-.12], [.12,.185,.12], .0062);
  });
}
const areaBarba = (tipo, x, y, z) => { const a = Math.abs(z); return tipo === 'cheia' ? Math.max(y + .035 - suave(.055, .02, a) * -.012 - (a > .048 ? .03 : 0), -x - .01, -.135 - y) : Math.max(y + .044, a - .026, .03 - x, -.135 - y); };
const boca = (x, y, z) => .0165 - Math.hypot((y + .063) * 1.35, Math.abs(z) * .62);
const geoBarba = tipo => tipo === 'nenhuma' ? null : feito('barba-' + tipo, () => malhar((x, y, z) => Math.max(fCab0(x, y, z) - .0055, areaBarba(tipo, x, y, z), boca(x, y, z)), [-.03,-.15,-.09], [.13,.02,.09], .0056));

/* ===== Texturas ===== */
function tela(w, h, fn){ const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return t; }
const FONTE = "'Bricolage Grotesque','Segoe UI',system-ui,sans-serif";
const texShorts = v => tela(256, 256, (g, w, h) => {
  g.fillStyle = v.shorts; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++){ g.fillStyle = `rgba(0,0,0,${hash(i) * .05})`; g.fillRect(hash(i * 3) * w, 0, 3 + hash(i * 5) * 8, h); }
  const claro = v.shorts === '#f4f4f8';
  if (v.estampa === 'listras'){ g.fillStyle = claro ? '#1c1c28' : '#f4f4f8'; g.fillRect(w * .42, 0, w * .16, h); g.fillRect(0, h * .9, w, h * .05); }
  if (v.estampa === 'chamas') [['#ff7a1a', 1], ['#ffd23f', .6]].forEach(([c, s]) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 12; i++){ g.lineTo(i * w / 12, h - (i % 2 ? 130 + hash(i) * 50 : 45) * s); } g.lineTo(w, h); g.fill(); });
  if (v.estampa === 'raio'){ g.fillStyle = '#ffd23f'; g.beginPath(); [[.62,.15],[.3,.58],[.48,.58],[.34,.98],[.74,.46],[.54,.46],[.72,.15]].forEach(([x, y]) => g.lineTo(x * w, y * h)); g.fill(); }
  g.fillStyle = '#101014'; g.fillRect(0, 0, w, h * .13); g.fillStyle = '#e9e9ee'; g.font = `800 20px ${FONTE}`; g.textAlign = 'center'; g.fillText('MIOLIM', w / 2, h * .1);
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.setLineDash([5, 4]); g.lineWidth = 2; g.beginPath(); g.moveTo(0, h * .965); g.lineTo(w, h * .965); g.stroke();
});
const texOlho = () => feito('olho', () => tela(128, 64, (g, w, h) => { g.fillStyle = '#b9aca4'; g.fillRect(0, 0, w, h); g.fillStyle = '#2c190e'; g.beginPath(); g.arc(w / 2, h / 2, 13, 0, TAU); g.fill(); g.fillStyle = '#070505'; g.beginPath(); g.arc(w / 2, h / 2, 5.5, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2 + 4, h / 2 - 4, 2, 0, TAU); g.fill(); }));

/* ===== Lutador ===== */
const _m = new T3.Matrix4(), qz = new T3.Quaternion(), qy = new T3.Quaternion(), qx = new T3.Quaternion(), EX = V(1, 0, 0), EY = V(0, 1, 0), EZ = V(0, 0, 1);
const giro = (z, y, x) => { const q = new T3.Quaternion().setFromAxisAngle(EZ, z); q.multiply(qy.setFromAxisAngle(EY, y)); if (x) q.multiply(qx.setFromAxisAngle(EX, x)); return q; };
const quadro = (d, b) => { const c = V().crossVectors(d, b).normalize(), e = V().crossVectors(c, d).normalize(); return new T3.Quaternion().setFromRotationMatrix(_m.makeBasis(d, e, c)); };
const baseInv = (d, sd) => quadro(V(d[0], d[1], d[2] * sd), EX).clone().invert();
const BI = {b1:baseInv(dB, 1), b2:baseInv(dB, -1), p1:baseInv(dP, 1), p2:baseInv(dP, -1)};

/* Articulação de dois ossos: direções para a ponta chegar em T, com a dobra apontando para "polo" */
function dobrar(s, T, l1, l2, polo){
  const n = T.clone().sub(s), D = n.length() || 1e-4; n.divideScalar(D); const L = clamp(D, Math.abs(l1 - l2) + .12, (l1 + l2) * .998);
  const p = polo.clone().addScaledVector(n, -polo.dot(n)); if (p.lengthSq() < 1e-6) p.set(-n.y, n.x, 0); p.normalize();
  const c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), d1 = n.clone().multiplyScalar(c).addScaledVector(p, Math.sqrt(1 - c * c));
  return [d1, n.multiplyScalar(L).addScaledVector(d1, -l1).normalize()];
}
/* Onde o pulso (ou tornozelo) para em relação ao alvo, por golpe: [x, y, z para o lado do membro] e para onde a dobra aponta [x, y, z] */
const CHEGA = {reto:[-.15,-.04,.02, -.1,-.45,1], gancho:[-.1,-.03,.17, -.15,.1,1], upper:[-.2,-.13,.02, .1,-1,.15], chute:[-.07,-.02,.16, .35,.7,-.35], joelho:null, chao:[-.06,.19,.03, -.4,.3,1]};
/* Pele: manchas, poros e brilho de suor calculados no shader pela posição de repouso; tatuagem no braço esquerdo */
function shaderPele(m, u){
  m.extensions = {derivatives:true};
  m.onBeforeCompile = s => {
    s.uniforms.uTat = u.uTat; s.uniforms.uSuor = u.uSuor;
    s.vertexShader = 'varying vec3 vRep;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRep = position;');
    s.fragmentShader = `varying vec3 vRep; uniform float uTat, uSuor;
float hP(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float nP(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hP(i), hP(i + vec3(1,0,0)), f.x), mix(hP(i + vec3(0,1,0)), hP(i + vec3(1,1,0)), f.x), f.y), mix(mix(hP(i + vec3(0,0,1)), hP(i + vec3(1,0,1)), f.x), mix(hP(i + vec3(0,1,1)), hP(i + vec3(1,1,1)), f.x), f.y), f.z); }
` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 rp = vRep + 7.; float m1 = nP(rp * 16.), m2 = nP(rp * 55.), poro = nP(rp * 260.);
  diffuseColor.rgb *= mix(vec3(.86, .78, .76), vec3(1.08, 1.06, 1.05), m1 * .65 + m2 * .35); diffuseColor.rgb *= .94 + .1 * poro;
  if (uTat > .5 && vRep.z < -.17){ float t = (.475 - vRep.y) * .643 + (-vRep.z - .185) * .766, a = atan(vRep.x, (vRep.y - .475) * .766 + (-vRep.z - .185) * .643);
    float w = sin(t * 62. + sin(a * 3.) * 1.9 + sin(t * 21.) * 1.2) + .35 * sin(a * 5. + t * 70.), e = fwidth(w) * 1.2;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .016, .02), .86 * smoothstep(.25 - e, .25 + e, w) * smoothstep(.0, .012, t) * (1. - smoothstep(.235, .245, t))); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor + (m2 - .5) * .3 - uSuor * .14 * smoothstep(.45, .75, m1), .22, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition); float b = poro * .00035 + m2 * .0011, perto = 1. - smoothstep(1.5, 5.5, length(vViewPosition)) * .6; vec2 dB = vec2(dFdx(b), dFdy(b)) * perto;
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); normal = normalize(abs(dt) * normal - sign(dt) * (dB.x * r1 + dB.y * r2)); }`)
      /* luz que atravessa a pele: borda quente na passagem para a sombra */
      .replace('#include <tonemapping_fragment>', 'float fb = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.5); gl_FragColor.rgb += diffuseColor.rgb * vec3(.2, .045, .025) * fb;\n#include <tonemapping_fragment>');
  };
}
class Lutador {
  constructor(sombra){
    this.raiz = new T3.Group(); this.giro = new T3.Group(); this.raiz.add(this.giro);
    this.ossos = []; for (let i = 0; i < 17; i++){ const r = REPOUSO[i > 10 ? i - 6 : i], b = new T3.Bone(); b.position.set(r[0], r[1], i > 10 ? -r[2] : r[2]); this.ossos.push(b); this.giro.add(b); }
    this.ossos.forEach(b => b.updateMatrixWorld(true));
    this.esq = new T3.Skeleton(this.ossos, this.ossos.map(b => new T3.Matrix4().makeTranslation(-b.position.x, -b.position.y, -b.position.z)));
    this.pele = new T3.MeshStandardMaterial({vertexColors:true, roughness:.52, skinning:true}); this.peleR = new T3.MeshStandardMaterial({vertexColors:true, roughness:.5});
    this.u = {uTat:{value:0}, uSuor:{value:0}}; shaderPele(this.pele, this.u); shaderPele(this.peleR, {uTat:{value:0}, uSuor:this.u.uSuor});
    this.pano = new T3.MeshStandardMaterial({roughness:.72, skinning:true}); this.pelo = new T3.MeshStandardMaterial({roughness:.82}); this.couro = new T3.MeshStandardMaterial({vertexColors:true, roughness:.42});
    const pe = (g, m) => { const s = new T3.SkinnedMesh(g, m); s.bind(this.esq, new T3.Matrix4()); s.frustumCulled = false; s.castShadow = sombra; s.receiveShadow = sombra; this.giro.add(s); return s; };
    const copia = (g) => { const c = new T3.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.setIndex(g.index); c.ao = g.ao; c.setAttribute('color', new T3.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); return c; };
    this.corpo = pe(copia(geoCorpo()), this.pele); this.shorts = pe(geoShorts(), this.pano);
    this.cab = new T3.Group(); this.cab.position.set(.012, .085, 0); this.ossos[4].add(this.cab);
    const fixo = (g, m, pai) => { const s = new T3.Mesh(g, m); s.castShadow = sombra; pai.add(s); return s; };
    this.rosto = fixo(copia(geoCabeca()), this.peleR, this.cab); this.cabelo = fixo(new T3.BufferGeometry(), this.pelo, this.cab); this.barba = fixo(new T3.BufferGeometry(), this.pelo, this.cab);
    const go = new T3.SphereGeometry(.0158, 16, 12), mo = new T3.MeshStandardMaterial({map:texOlho(), roughness:.15});
    this.olhos = [1, -1].map(s => { const o = fixo(go, mo, this.cab); o.position.set(.0745, .007, s * .033); o.rotation.y = s * -.06 + 0; return o; });
    this.maos = [1, -1].map((s, i) => { const h = new T3.Group(), m = fixo(copia(geoMao()), this.couro, h); if (s < 0) m.scale.z = -1;
      h.quaternion.copy(quadro(V(dB[0], dB[1], dB[2] * s), EX)); this.ossos[i ? 13 : 7].add(h); return m; });
    const ouro = new T3.MeshStandardMaterial({color:linear('#ffc93a'), metalness:.85, roughness:.28, emissive:linear('#5a3500'), emissiveIntensity:.5});
    this.faixa = fixo(new T3.TorusGeometry(1, .09, 8, 36), new T3.MeshStandardMaterial({color:linear('#d3163f'), roughness:.8}), this.cab); this.faixa.rotation.x = Math.PI / 2; this.faixa.rotation.y = .12; this.faixa.scale.set(.1, .08, .12); this.faixa.position.set(-.013, .05, 0);
    this.cinto = new T3.Group(); this.ossos[0].add(this.cinto); this.cinto.position.y = .075;
    const tira = fixo(new T3.CylinderGeometry(1, 1, .065, 32, 1, true), new T3.MeshStandardMaterial({color:linear('#1a1013'), roughness:.6, side:T3.DoubleSide}), this.cinto); tira.scale.set(.122, 1, .163);
    const pl = fixo(new T3.CylinderGeometry(.062, .062, .014, 24), ouro, this.cinto); pl.rotation.z = Math.PI / 2; pl.position.x = .125;
    [1, -1].forEach(s => { const p = fixo(new T3.CylinderGeometry(.033, .033, .012, 16), ouro, this.cinto); p.rotation.set(0, s * -.75, Math.PI / 2); p.position.set(.09, 0, s * .115); });
    this.yaw = 0; this.chave = ''; this.pCab = V(); this.pTor = V(); this.alvo = V(); this.av = 0; this.chaoY = .85; this.trava = [0, 1].map(() => ({x:0, z:0, ox:0, oz:0, on:false}));
  }
  vestir(v, dano){
    const ch = JSON.stringify(v) + dano; if (ch === this.chave) return; const antes = this.roupa; this.chave = ch; this.roupa = JSON.stringify(v);
    this.u.uTat.value = v.tatuagem ? 1 : 0;
    const pele = linear(v.pele).multiply(new T3.Color(.86, .77, .7)), cab = linear(v.corCab), luva = linear(v.luvas === 'ouro' ? '#e0a52a' : v.luvas), c = new T3.Color(), roxo = linear('#6d2340'), verm = linear('#b5302c');
    const pinta = (malha, fn) => { const g = malha.geometry, p = g.attributes.position, k = g.attributes.color; for (let i = 0; i < p.count; i++){ fn(p.getX(i), p.getY(i), p.getZ(i), i); const a = .58 + .42 * g.ao[i]; k.setXYZ(i, c.r * a, c.g * a, c.b * a); } k.needsUpdate = true; };
    pinta(this.rosto, (x, y, z) => {
      const a = Math.abs(z); c.copy(pele); c.lerp(verm, .1 * suave(.04, .1, x) * suave(.03, -.03, y));
      if (Math.hypot((y + .062) * 1.5, a * .6) < .0155 && x > .07) c.lerp(linear('#8e3b38'), .55);
      if (x > .055 && a > .012 && a < .056 && Math.abs(y - .034 + a * .06) < .0048) c.lerp(cab, .85);
      if (Math.hypot(x - .08, (y - .007) * 1.2, a - .033) < .024) c.multiplyScalar(.72);
      if (v.cabelo !== 'careca' && couro(x, y, z) && a < .08) c.lerp(cab, v.cabelo === 'moicano' ? .45 : .82);
      if (v.barba !== 'nenhuma' && areaBarba(v.barba, x, y, z) < 0 && boca(x, y, z) < 0) c.lerp(cab, .75); else if (y < -.04 && x > 0 && boca(x, y, z) < 0) c.lerp(cab, .12);
      if (dano){ /* inchaço e vermelhidão conforme apanha */
        c.lerp(roxo, clamp(dano * .2, 0, .8) * suave(.036, .012, Math.hypot(x - .075, y + .004, z + .036)));
        if (dano > 1) c.lerp(verm, dano * .17 * suave(.034, .008, Math.hypot(x - .07, y + .03, z - .045)));
        if (dano > 2) c.lerp(roxo, dano * .16 * suave(.03, .01, Math.hypot(x - .075, y - .008, z - .035))); }
    });
    pinta(this.corpo, (x, y, z) => {
      const a = Math.abs(z); c.copy(pele);
      if (Math.hypot(y - .365, a - .095) < .014 && x > .06) c.lerp(linear('#5a2a22'), .5);
      if (y < -.9) c.lerp(verm, .08);
      if (dano > 1 && y > .1 && y < .45 && x > 0) c.lerp(verm, dano * .1 * suave(.1, .03, Math.hypot(y - .26, z - .06)));
    });
    this.maos.forEach(m => pinta(m, (x, y) => c.copy(x < .074 && y < .027 || y < -.02 ? luva : pele)));
    this.couro.metalness = v.luvas === 'ouro' ? .5 : 0;
    if (antes === this.roupa) return;
    this.pelo.color.copy(cab); const g1 = geoCabelo(v.cabelo), g2 = geoBarba(v.barba);
    this.cabelo.visible = !!g1; if (g1) this.cabelo.geometry = g1; this.barba.visible = !!g2; if (g2) this.barba.geometry = g2;
    this.faixa.visible = !!v.faixa; if (this.pano.map) this.pano.map.dispose(); this.pano.map = texShorts(v); this.pano.needsUpdate = true;
  }
  posar(b, dt, now, rival){
    const P = b.P, X = P.x, O = this.ossos, pos = (i, p) => O[i].position.copy(p), rot = (i, q) => O[i].quaternion.copy(q);
    const alvo = b.face > 0 ? 0 : Math.PI; this.yaw += (alvo - this.yaw) * (1 - Math.exp(-14 * dt)); if (Math.abs(alvo - this.yaw) < .002 || b.firme) this.yaw = alvo;
    const rf = UA * Math.sin(P.fa[0]) + AN * Math.sin(P.fa[0] + P.fa[1]), rb = UA * Math.sin(P.ba[0]) + AN * Math.sin(P.ba[0] + P.ba[1]);
    const tw = clamp(-(.5 + (rf - rb) * 2.4) + X[0], -1.5, 1.1), hy = clamp(tw * .45 + X[6], -1.5, 1.6), ln = P.lean, resp = Math.sin(now * 2.6 + (b.x || 0)) * .006;
    const qp = giro(-ln * .35, hy, X[1] * .4), qe = giro(-ln * .75, (hy + tw) / 2, X[1] * .7), qt = giro(-(ln + .1), tw, X[1]), qc = giro(-(ln * .45 + P.head * .8 + .06), tw * .22 + X[11], X[1] * .4);
    const p1 = V(0, .12, 0).applyQuaternion(qp), p2 = V(0, .16 + resp, 0).applyQuaternion(qe).add(p1), p3 = V(0, .27, 0).applyQuaternion(qt).add(p2), qn = qt.clone().slerp(qc, .55), p4 = V(0, .085, 0).applyQuaternion(qn).add(p3);
    pos(0, V(0, 0, 0)); rot(0, qp); pos(1, p1); rot(1, qe); pos(2, p2); rot(2, qt); pos(3, p3); rot(3, qn); pos(4, p4); rot(4, qc);
    const apoio = [[p2, .13], [p4.clone().add(V(0, .08, 0).applyQuaternion(qc)), .11], [V(0, 0, 0), .115]], dir = (a, ab, sd) => V(Math.sin(a) * Math.cos(ab), -Math.cos(a) * Math.cos(ab), sd * Math.sin(ab)).normalize();
    /* mira: o alvo é o corpo do rival no quadro anterior; acompanha o recuo por um instante depois do contato e então fica parado */
    const K = b.k || 1, fc = b.face, r = -(b.rot || 0) * fc, mi = b.mira, ch = mi && CHEGA[mi.j], usa = !!(ch && rival && mi.w > .001), rx = (b.x + (b.xOff || 0) - CX) * M; let T = null, avA = 0;
    if (usa){
      if (mi.vivo) this.alvo.copy(mi.q === 'cab' ? rival.pCab : rival.pTor);
      const sd = mi.m[0] === 'f' ? -1 : 1, g = this.alvo; T = V((g.x - rx) * fc / K + ch[0] - (mi.bloq ? .1 : 0), (g.y - this.chaoY) / K + ch[1], g.z * fc / K + ch[2] * sd);
      /* o corpo acerta a distância: longe, o quadril entra no golpe; perto demais, recua para o braço esticar. O pé de apoio fica */
      const s = mi.m[1] === 'l' ? V(0, 0, Q0[2] * sd).applyQuaternion(qp) : V(S0[0] + .05, S0[1] - .28, S0[2] * sd).applyQuaternion(qt).add(p2), al = (mi.m[1] === 'l' ? CO + CA : UA + AN) * .985;
      const dy = T.y - s.y, dz = T.z - s.z; avA = clamp(T.x - s.x - Math.sqrt(Math.max(0, al * al - dy * dy - dz * dz)), mi.j === 'reto' ? -.3 : mi.j === 'chute' ? -.12 : 0, .26) * mi.w;
    }
    this.av = b.firme ? 0 : Math.abs(avA) > Math.abs(this.av) ? avA : avA + (this.av - avA) * Math.exp(-12 * dt); if (T) T.x -= this.av;
    const mirar = (m, s, d1, d2, l1, l2, sd) => {
      if (!T || mi.m !== m) return;
      const w = s.clone().addScaledVector(d1, l1).addScaledVector(d2, l2).lerp(T, mi.w), q = dobrar(s, w, l1, l2, V(ch[3], ch[4], ch[5] * sd)), k = suave(0, .6, mi.w);
      d1.lerp(q[0], k).normalize(); d2.copy(w.sub(s).addScaledVector(d1, -l1)).normalize();
    };
    const braco = (m, i, A, sd, ab, ext) => {
      const s = V(S0[0] + ext * .05, S0[1] - .28, S0[2] * sd).applyQuaternion(qt).add(p2), d1 = dir(A[0], .2 + ab, sd), d2 = dir(A[0] + A[1], -.24 - ab * 1.1 + ext * .14, sd); mirar(m, s, d1, d2, UA, AN, sd);
      const bi = d2.clone().addScaledVector(d1, -d1.dot(d2)).add(V(Math.cos(A[0]), Math.sin(A[0]), 0).multiplyScalar(.12)).addScaledVector(d1, 0); bi.addScaledVector(d1, -bi.dot(d1)).normalize();
      const f = Math.acos(clamp(d1.dot(d2), -1, 1)), b2 = d1.clone().multiplyScalar(-Math.sin(f)).addScaledVector(bi, Math.cos(f)), e = s.clone().addScaledVector(d1, UA), w = e.clone().addScaledVector(d2, AN), inv = sd > 0 ? BI.b1 : BI.b2;
      const q1 = quadro(d1, bi).multiply(inv), q2 = quadro(d2, b2).multiply(inv), tor = -sd * lerp(1.1, 2.7, ext);
      pos(i, s); rot(i, q1); pos(i + 1, e); rot(i + 1, new T3.Quaternion().setFromAxisAngle(d2, tor * .45).multiply(q2)); pos(i + 2, w); rot(i + 2, new T3.Quaternion().setFromAxisAngle(d2, tor).multiply(q2));
      apoio.push([e, .045], [w, .06]);
    };
    const ext = r => clamp((r - .3) / .22, 0, 1);
    braco('fa', 11, P.fa, -1, X[2], ext(rf)); braco('ba', 5, P.ba, 1, X[3], ext(rb));
    /* perna: pv = pivô do pé, vi = virada (joelho aponta para o lado, como no chute rodado) */
    const perna = (m, i, A, sd, ab, cl, pv, vi) => {
      const h = V(0, 0, Q0[2] * sd).applyQuaternion(qp), a2 = A[0] + A[1], d1 = dir(A[0], .1 + ab, sd), d2 = dir(a2, .03 - ab * .15 + cl, sd), ab2 = sd * (sd > 0 ? .55 : .12); mirar(m, h, d1, d2, CO, CA, sd);
      const lado = a => { const f = V(Math.cos(a), Math.sin(a), ab2).applyQuaternion(qy.setFromAxisAngle(EY, pv * .75)); return vi ? f.lerp(V(.1, .2, -sd), vi) : f; };
      return {i, h, d1, d2, sd, pv, vi, f1:lado(A[0]), f2:lado(a2), k:h.clone().addScaledVector(d1, CO), t:h.clone().addScaledVector(d1, CO).addScaledVector(d2, CA)};
    };
    const pernas = [perna('fl', 14, P.fl, -1, X[4], X[7], X[9], X[12]), perna('bl', 8, P.bl, 1, X[5], X[8], X[10], X[13])]; for (const q of pernas) apoio.push([q.k, .055], [q.t, .08]);
    /* apoia no chão a parte mais baixa do corpo, em pé ou caído */
    const s = Math.sin(r), c = Math.cos(r); let y = 0; for (const [p, raio] of apoio) y = Math.max(y, raio - (p.x * s + p.y * c));
    const caido = clamp(Math.abs(r) / 1.2, 0, 1), cx = rx + this.av * K * fc; this.chaoY = y * K - (b.yOff || 0) * M;
    pernas.forEach((q, n) => {
      const L = this.trava[n], nx = cx + q.t.x * fc * K, nz = q.t.z * fc * K; let alt = q.t.x * s + q.t.y * c + y - .08;
      /* pé plantado: enquanto o golpe sai, o pé de apoio não escorrega; o joelho absorve o movimento do quadril */
      if (b.firme || caido > .05){ L.on = false; L.ox = L.oz = 0; }
      else if (b.state === 'atk' && alt < .07 && !(b.yOff < -2)){
        if (!L.on){ L.on = true; L.x = nx + L.ox; L.z = nz + L.oz; }
        L.ox = L.x - nx; L.oz = L.z - nz; const d = Math.hypot(L.ox, L.oz); if (d > .34){ L.ox *= .34 / d; L.oz *= .34 / d; L.x = nx + L.ox; L.z = nz + L.oz; }
      } else { L.on = false; const e = Math.exp(-13 * dt); L.ox *= e; L.oz *= e; }
      if (Math.abs(L.ox) + Math.abs(L.oz) > .001){ const [d1, d2] = dobrar(q.h, q.t.clone().add(V(L.ox * fc / K, 0, L.oz * fc / K)), CO, CA, q.f1); q.d1 = d1; q.d2 = d2; q.k = q.h.clone().addScaledVector(d1, CO); q.t = q.k.clone().addScaledVector(d2, CA); alt = q.t.x * s + q.t.y * c + y - .08; }
      /* chute rodado: a frente do joelho acompanha a dobra */
      if (q.vi > .01){ const j = q.d2.clone().addScaledVector(q.d1, -q.d1.dot(q.d2)).multiplyScalar(-1.2 * q.vi); q.f1.add(j); q.f2.add(j); }
      const inv = q.sd > 0 ? BI.p1 : BI.p2, i = q.i, q2 = quadro(q.d2, q.f2).multiply(inv); pos(i, q.h); rot(i, quadro(q.d1, q.f1).multiply(inv)); pos(i + 1, q.k); rot(i + 1, q2); pos(i + 2, q.t);
      /* calcanhar sobe com a ponta no chão; só depois o pé solta e acompanha a canela */
      const solto = Math.max(caido, suave(.1, .24, alt)), ponta = -Math.asin(clamp(alt / .15, 0, .8)); qz.copy(q2).multiply(giro(lerp(-.55, 0, caido), 0));
      O[i + 2].quaternion.setFromAxisAngle(EY, (q.sd > 0 ? -.6 : -.12) + q.pv).multiply(qx.setFromAxisAngle(EZ, ponta)).slerp(qz, solto);
    });
    this.giro.rotation.z = r; this.raiz.rotation.y = this.yaw; this.raiz.position.set(cx, this.chaoY, b.zOff || 0); this.raiz.scale.setScalar(K);
    const fora = (o, p) => o.copy(p).applyAxisAngle(EZ, r).multiplyScalar(K).applyAxisAngle(EY, this.yaw).add(this.raiz.position); fora(this.pCab, V(.03, .075, 0).applyQuaternion(qc).add(p4)); fora(this.pTor, V(0, .02, 0).applyQuaternion(qt).add(p2));
    const br = b.flash > 0 ? .035 : 0, fu = b.furia > 0 ? .07 + .04 * Math.sin(now * 9) : 0;
    for (const m of [this.pele, this.peleR]){ m.emissive.setRGB(br + fu * 1.6, br + fu * .35, br); m.roughness = clamp(.6 - (b.suor || 0) * .17, .4, .6); } this.u.uSuor.value = b.suor || 0;
    this.cinto.visible = !!b.cinturao;
    const ko = b.state === 'ko' || b.state === 'down'; this.olhos.forEach(o => { o.scale.y = ko ? .25 : 1; });
  }
}

/* ===== Cena ===== */
function criar(canvas, leve){
  let R; try { R = new T3.WebGLRenderer({canvas, antialias:!leve, powerPreference:'high-performance'}); } catch (_) { return null; }
  R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = .92; R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap;
  const cena = new T3.Scene(); cena.background = linear('#07060a'); cena.fog = new T3.Fog(cena.background, 9, 21);
  const cam = new T3.PerspectiveCamera(36, 16 / 9, .1, 40), eixo = new T3.Group(); cena.add(eixo);
  cena.add(new T3.HemisphereLight(linear('#8f9ac0'), linear('#3a2c26'), .42));
  const chave = new T3.SpotLight(linear('#fff0dc'), 1.75, 16, .72, .55, 1.1); chave.position.set(1.2, 6.2, 2.6); chave.castShadow = true; chave.shadow.mapSize.set(leve ? 1024 : 2048, leve ? 1024 : 2048); chave.shadow.bias = -.0004; chave.shadow.normalBias = .02; chave.shadow.camera.near = 2; chave.shadow.camera.far = 11; chave.shadow.radius = 3; cena.add(chave, chave.target);
  const luz = (cor, i) => { const l = new T3.PointLight(linear(cor), i, 13, 1.4); cena.add(l); return l; }, rimV = luz('#ff4a52', 1.5), rimA = luz('#4fa4ff', 1.7), frente = luz('#ffe6cc', .5);
  const std = (cor, r, o) => new T3.MeshStandardMaterial(Object.assign({color:linear(cor), roughness:r == null ? .8 : r}, o)), mesh = (g, m, pai, x, y, z) => { const a = new T3.Mesh(g, m); a.position.set(x || 0, y || 0, z || 0); (pai || cena).add(a); return a; };

  /* jaula */
  const arena = new T3.Group(); cena.add(arena);
  const RA = 4.05, RV = RA / Math.cos(Math.PI / 8);
  const lona = tela(1024, 1024, (g, w) => {
    g.fillStyle = '#6a655e'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 900; i++){ g.fillStyle = `rgba(${hash(i) > .5 ? '40,34,30' : '190,182,170'},${hash(i * 3) * .05})`; g.beginPath(); g.ellipse(hash(i * 7) * w, hash(i * 11) * w, 10 + hash(i * 13) * 60, 6 + hash(i * 17) * 30, hash(i) * 3, 0, TAU); g.fill(); }
    g.translate(w / 2, w / 2); g.strokeStyle = '#8c1b2d'; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 235, 0, TAU); g.stroke(); g.strokeStyle = '#1d1a1c'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 258, 0, TAU); g.stroke();
    g.textAlign = 'center'; g.fillStyle = '#231d20'; g.font = `800 92px ${FONTE}`; g.fillText('REI DA', 0, -8); g.fillStyle = '#8c1b2d'; g.fillText('JAULA', 0, 80);
    for (let i = 0; i < 70; i++){ g.strokeStyle = `rgba(30,26,26,${.04 + hash(i) * .12})`; g.lineWidth = 2 + hash(i * 2) * 5; const a = hash(i * 5) * TAU, r = hash(i * 9) * 440; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * r + (hash(i * 4) - .5) * 130, Math.sin(a) * r + (hash(i * 6) - .5) * 60); g.stroke(); }
  });
  const piso = mesh(new T3.CircleGeometry(RV, 8, Math.PI / 8), new T3.MeshStandardMaterial({map:lona, roughness:.86}), arena); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true;
  const borda = mesh(new T3.CylinderGeometry(RV + .22, RV + .3, .5, 8, 1, false, Math.PI / 8), std('#1b181b'), arena, 0, -.262, 0); borda.receiveShadow = true;
  const fio = tela(128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.lineWidth = 7; for (const [c, o] of [['#16161a', 2], ['#8d9098', -1]]){ g.strokeStyle = c; g.lineWidth = c === '#16161a' ? 10 : 5; g.beginPath(); for (let i = -1; i < 2; i++){ g.moveTo(i * w + o, 0); g.lineTo((i + 1) * w + o, w); g.moveTo((i + 1) * w + o, 0); g.lineTo(i * w + o, w); } g.stroke(); } });
  fio.wrapS = fio.wrapT = T3.RepeatWrapping; fio.repeat.set(30, 17); fio.anisotropy = 8;
  const lado = 2 * RA * Math.tan(Math.PI / 8), mFio = new T3.MeshStandardMaterial({map:fio, transparent:true, depthWrite:false, side:T3.DoubleSide, roughness:.45, metalness:.5}), paineis = [], mPoste = std('#141316', .55), mEspV = std('#a11a2c', .6), mEspA = std('#1a4fa0', .6), mEspP = std('#1c1a1d', .6);
  for (let i = 0; i < 8; i++){
    const g = new T3.Group(), a = i * Math.PI / 4; g.rotation.y = -a; arena.add(g);
    const p = mesh(new T3.PlaneGeometry(lado, 1.85, 8, 4), mFio, g, RA, .95, 0); p.rotation.y = -Math.PI / 2;
    mesh(new T3.BoxGeometry(.11, .11, lado), mEspP, g, RA, 1.92, 0); mesh(new T3.BoxGeometry(.12, .16, lado), mEspP, g, RA, .06, 0);
    const z = lado / 2; mesh(new T3.CylinderGeometry(.05, .05, 2.05, 10), mPoste, g, RA, .95, z); mesh(new T3.CylinderGeometry(.095, .095, 1.5, 12), i === 3 ? mEspV : i === 7 ? mEspA : mEspP, g, RA, .95, z);
    paineis.push({g, a, p, x:0, v:0});
  }
  /* plateia em volta da grade */
  const PESSOA = [[0, .06, 'e', 0,.35,0, .12,.26,.2], [0, .06, 'e', -.01,.6,0, .12,.14,.23], [0, .05, 'c', 0,0,.1, 0,.15,.1, .11, .1]];
  const braco2 = alto => alto ? [[0, .05, 'c', 0,.66,.22, .1,.86,.32, .06, .05], [0, .04, 'c', .1,.86,.32, .12,1.12,.26, .047, .04]] : [[0, .05, 'c', 0,.64,.23, .04,.4,.3, .06, .05], [0, .04, 'c', .04,.4,.3, .24,.5,.18, .047, .04]];
  const povo = []; const gCab = malhar(campo([eli(0, .03, [0,.93,0], [.1,.125,.085]), eli(0, .03, [.03,.88,0], [.07,.085,.06]), cap(0, .03, [-.01,.7,0], [0,.85,0], .06, .055), cap(0, .015, [.1,.93,0], [.112,.9,0], .012, .016)]), [-.16,.68,-.14], [.16,1.1,.14], .026);
  { const p = gCab.attributes.position, c = []; for (let i = 0; i < p.count; i++){ const q = p.getY(i) > .985 || (p.getX(i) < -.015 && p.getY(i) > .9) ? .1 : p.getY(i) > .925 && p.getY(i) < .955 && p.getX(i) > .05 ? .5 : 1; c.push(q, q, q); } gCab.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); }
  { const lst = [[], []]; let n = 0;
    [[4.95,.1], [5.5,.2], [6.1,.45], [6.8,.75], [7.6,1.05]].slice(0, leve ? 3 : 5).forEach(([r, y], f) => { const q = Math.floor(TAU * r / (.56 + f * .03)); for (let i = 0; i < q; i++){ const a = (i + hash(n) * .5) / q * TAU; lst[hash(n * 3.1) > .5 ? 1 : 0].push({a, r:r + hash(n * 7) * .25, y:y - .05 + hash(n * 5) * .14 - .1, f:hash(n * 9) * 9, n:n++, k:.94 + hash(n) * .14}); } });
    const roupas = ['#15151a','#2b2b33','#4b1a20','#1c2c48','#3b3b40','#6b6459','#20342a','#57401f','#7a7a80','#101014'], tons = ['#e0ad85','#b97a4e','#8a5634','#5b3520','#cf9468'];
    lst.forEach((l, v) => { if (!l.length) return; const gc = malhar(campo(PESSOA.concat(braco2(v))), [-.2,-.1,-.45], [.36,1.25,.45], .05);
      const c = new T3.InstancedMesh(gc, new T3.MeshStandardMaterial({roughness:.95, color:linear('#a0a0a8')}), l.length), h = new T3.InstancedMesh(gCab, new T3.MeshStandardMaterial({roughness:.85, color:linear('#857670'), vertexColors:true}), l.length); c.frustumCulled = h.frustumCulled = false;
      l.forEach((p, i) => { c.setColorAt(i, linear(roupas[Math.floor(hash(p.n * 2.3) * roupas.length)])); h.setColorAt(i, linear(tons[Math.floor(hash(p.n * 4.7) * tons.length)])); }); arena.add(c, h); povo.push({l, c, h}); }); }
  /* galpão */
  const tijolo = tela(512, 256, (g, w, h) => { g.fillStyle = '#17110f'; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; y += 16, r++) for (let x = -(r % 2) * 20; x < w; x += 40){ const q = hash(x * 3 + y * 7); g.fillStyle = `rgb(${52 + q * 26 | 0},${32 + q * 14 | 0},${26 + q * 12 | 0})`; g.fillRect(x + 1, y + 1, 37, 13); } });
  tijolo.wrapS = tijolo.wrapT = T3.RepeatWrapping; tijolo.repeat.set(12, 3); const parede = mesh(new T3.CylinderGeometry(12, 12, 9, 40, 1, true), new T3.MeshStandardMaterial({map:tijolo, side:T3.BackSide, roughness:.95}), arena, 0, 3.5, 0); parede.material.emissive = linear('#1a0f12');
  const terra = mesh(new T3.CircleGeometry(12, 32), std('#17151a'), arena, 0, -.5, 0); terra.rotation.x = -Math.PI / 2;
  const neon = (txt, cor, a, y, w) => { const t = tela(512, 128, (g, W, H) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.font = `800 76px ${FONTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = cor; g.shadowBlur = 24; g.strokeStyle = cor; g.lineWidth = 5; g.strokeText(txt, W / 2, H / 2, W - 40); g.shadowBlur = 6; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeText(txt, W / 2, H / 2, W - 40); });
    const m = mesh(new T3.PlaneGeometry(w, w / 4), new T3.MeshBasicMaterial({map:t, blending:T3.AdditiveBlending, transparent:true, depthWrite:false, fog:false, opacity:.6}), arena, Math.cos(a) * 11.5, y, Math.sin(a) * 11.5); m.lookAt(0, y, 0); };
  for (let i = 0; i < 8; i++) neon(['REI DA JAULA', 'VALE TUDO', 'MIOLIM', 'SEM PERDÃO'][i % 4], ['#ff2e4e', '#39a7ff', '#ffc13a', '#ff6a1f'][i % 4], i * Math.PI / 4 + .2, 3.2 + (i % 2) * .7, 4.4);
  const fachoM = new T3.MeshBasicMaterial({color:linear('#ffe9c8'), transparent:true, opacity:.028, blending:T3.AdditiveBlending, depthWrite:false, side:T3.DoubleSide, fog:false});
  for (let i = 0; i < 4; i++){ const a = i * Math.PI / 2 + .6, x = Math.cos(a) * 2.2, z = Math.sin(a) * 2.2; mesh(new T3.CylinderGeometry(.06, .34, .3, 18, 1, true), std('#222226', .5, {side:T3.DoubleSide}), arena, x, 5.2, z); mesh(new T3.CircleGeometry(.28, 18), new T3.MeshBasicMaterial({color:'#fff3d8', side:T3.DoubleSide}), arena, x, 5.06, z).rotation.x = Math.PI / 2; mesh(new T3.CylinderGeometry(.28, 1.7, 5.1, 24, 1, true), fachoM, arena, x, 2.5, z); }
  const flash = [0, 1, 2].map(() => { const s = mesh(new T3.PlaneGeometry(.5, .5), new T3.MeshBasicMaterial({map:tela(64, 64, g => { const q = g.createRadialGradient(32, 32, 1, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.25, '#8fa4c8'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), blending:T3.AdditiveBlending, transparent:true, depthWrite:false}), arena); s.t = 0; return s; });

  /* academia */
  const gym = new T3.Group(); cena.add(gym); gym.visible = false;
  const tatame = mesh(new T3.PlaneGeometry(14, 10), new T3.MeshStandardMaterial({map:tela(512, 512, (g, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++){ g.fillStyle = (i + j) % 2 ? '#2a3347' : '#222a3b'; g.fillRect(i * 128, j * 128, 126, 126); } }), roughness:.85}), gym); tatame.rotation.x = -Math.PI / 2; tatame.receiveShadow = true;
  const tj2 = tijolo.clone(); tj2.needsUpdate = true; tj2.repeat.set(5, 3); mesh(new T3.PlaneGeometry(14, 5), new T3.MeshStandardMaterial({map:tj2, roughness:.95, color:'#ffffff'}), gym, 0, 2.5, -2.6);
  const cartaz = mesh(new T3.PlaneGeometry(4, 1), new T3.MeshBasicMaterial({map:tela(512, 128, g => { g.font = `800 84px ${FONTE}`; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillRect(0, 0, 512, 128); g.shadowColor = '#ff2e4e'; g.shadowBlur = 20; g.fillStyle = '#ff8794'; g.fillText('ACADEMIA', 256, 92); }), blending:T3.AdditiveBlending, transparent:true}), gym, 2.1, 1.7, -2.55); cartaz.scale.setScalar(.55);
  const saco = new T3.Group(); gym.add(saco); saco.position.set(.28, 3.1, 0); const mS = std('#7d1522', .45); { const s = mesh(new T3.CylinderGeometry(.19, .19, 1.25, 24), mS, saco, 0, -1.95, 0); s.castShadow = true; [1, -1].forEach(q => { const e = mesh(new T3.SphereGeometry(.19, 24, 12), mS, saco, 0, -1.95 + q * .625, 0); e.scale.y = .3; mesh(new T3.CylinderGeometry(.194, .194, .07, 24), std('#111'), saco, 0, -1.95 + q * .4, 0); }); for (let i = 0; i < 4; i++){ const c = mesh(new T3.CylinderGeometry(.008, .008, 1.35, 5), std('#888', .3, {metalness:.8}), saco, Math.cos(i * 1.57) * .08, -.68, Math.sin(i * 1.57) * .08); c.rotation.set(Math.sin(i * 1.57) * -.11, 0, Math.cos(i * 1.57) * .11); } }
  const esteira = new T3.Group(); gym.add(esteira); esteira.position.set(-.36, 0, 0); { esteira.position.y = .08; mesh(new T3.BoxGeometry(2, .28, .8), std('#1d1e24', .5), esteira, 0, .06, 0).castShadow = true; mesh(new T3.BoxGeometry(1.85, .02, .6), std('#0b0b0d', .9), esteira, 0, .205, 0); [1, -1].forEach(z => { const h = mesh(new T3.CylinderGeometry(.025, .025, 1.25, 8), std('#777', .3, {metalness:.7}), esteira, 1, .72, z * .36); h.rotation.z = -.12; }); mesh(new T3.BoxGeometry(.1, .3, .78), std('#15161b', .4), esteira, 1.1, 1.38, 0).rotation.z = .3; }
  const faixas = []; for (let i = 0; i < 6; i++) faixas.push(mesh(new T3.BoxGeometry(.03, .004, .6), std('#3a3c44'), esteira, 0, .217, 0));
  const corda = new T3.Mesh(new T3.BufferGeometry(), std('#c9e04a', .5)); gym.add(corda);

  const L = [new Lutador(true), new Lutador(true)]; L.forEach(l => eixo.add(l.raiz));
  const mat = new T3.Matrix4(), q0 = new T3.Quaternion(), e0 = new T3.Euler(), v0 = V(), v1 = V();
  const foco = V(0, 1.05, 0); let camA = 0, dist = 5, alt = 1.5, W = 1, H = 1, qPovo = 0, primeira = true;
  function render(o){
    const dt = Math.min(.05, o.dt || .016), now = o.now, gy = o.modo === 'treino';
    if (primeira || o.modo !== render.modo){ primeira = true; render.modo = o.modo; }
    arena.visible = !gy; gym.visible = gy; eixo.rotation.y = o.eixo || 0;
    L.forEach((l, i) => { const b = o.corpos[i]; l.raiz.visible = !!(b && b.visual); if (!l.raiz.visible) return;
      b.firme = primeira; l.vestir(b.visual, b.hpMax && b.hp != null ? Math.min(4, Math.floor((1 - b.hp / b.hpMax) * 5)) : 0); l.posar(b, dt, now, o.corpos[1 - i] && o.corpos[1 - i].visual ? L[1 - i] : null); });
    /* câmera: acompanha o eixo da luta e fecha nos agarrões e golpes especiais */
    const a = o.corpos[0], b = o.corpos[1] || a, sep = Math.abs(a.x - b.x) * M, meio = ((a.x + (a.xOff || 0) + b.x + (b.xOff || 0)) / 2 - CX) * M, cine = o.cine || 0;
    let aD, aA, aH, aY, aX = meio;
    if (gy){ aD = 5.1; aA = .22; aH = 1.5; aY = 1.4; aX = -.25; }
    else if (o.modo === 'hub'){ aD = 5; aA = Math.sin(now * .25) * .12; aH = 1.3; aY = 1.34; if (o.sozinho) aX = (a.x - CX) * M; }
    else { aD = clamp(2.75 + sep * .82, 3.7, 6.6) - cine * .95 - (o.chao ? .5 : 0); aA = Math.sin(now * .21) * .16 + cine * .6 * Math.sin(now * .9); aH = o.chao ? 1.35 : 1.5 - cine * .55; aY = o.chao ? .62 : 1.08; const sobe = Math.max(0, -(b.yOff || 0), -(a.yOff || 0)) * M; aY += sobe * .38; aD += sobe * .75; }
    aA += o.eixo || 0; const e = primeira ? 1 : 1 - Math.exp(-dt * (cine ? 4.5 : 4)); camA += (aA - camA) * (primeira ? 1 : 1 - Math.exp(-dt * 3)); dist += (aD - dist) * e; alt += (aH - alt) * e; qPovo++;
    const er = o.eixo || 0; v0.set(Math.cos(er) * aX, aY, -Math.sin(er) * aX); foco.lerp(v0, e);
    const cx = Math.sin(camA), cz = Math.cos(camA), tr = (o.tremor || 0) * .0045;
    cam.position.set(foco.x + cx * dist + (Math.random() - .5) * tr, alt + (Math.random() - .5) * tr + Math.sin(now * 1.3) * .008, foco.z + cz * dist + (Math.random() - .5) * tr); cam.lookAt(foco.x, foco.y, foco.z); cam.updateMatrixWorld();
    chave.position.set(foco.x + cx * 2.2 + cz * 1.1, 6.2, foco.z + cz * 2.2 - cx * 1.1); chave.target.position.set(foco.x, .5, foco.z);
    frente.position.set(foco.x + cx * 3, 2.2, foco.z + cz * 3); rimV.position.set(foco.x - cz * 3 - cx * 2, 2.6, foco.z + cx * 3 - cz * 2); rimA.position.set(foco.x + cz * 3 - cx * 2, 2.6, foco.z - cx * 3 - cz * 2);
    if (!gy){
      for (const p of paineis){ const d = Math.cos(p.a) * cx + Math.sin(p.a) * cz; p.g.visible = d < .3; p.v += (-p.x * 420 - p.v * 7) * dt; p.x += p.v * dt; p.p.position.x = RA + p.x; }
      if (primeira || !leve || qPovo % 2 === 0) for (const {l, c, h} of povo){ const hy = o.hype || .3; l.forEach((p, i) => { const pula = Math.max(0, Math.sin(now * (3 + hy * 5) + p.f)) * .09 * hy, lado = Math.cos(p.a) * cx + Math.sin(p.a) * cz; mat.compose(v0.set(Math.cos(p.a) * p.r, p.y + pula, Math.sin(p.a) * p.r), q0.setFromEuler(e0.set(0, Math.PI - p.a + Math.sin(now * .8 + p.f) * .12, Math.sin(now * 2 + p.f) * .04)), v1.setScalar(lado > .42 ? 0 : p.k)); c.setMatrixAt(i, mat); h.setMatrixAt(i, mat); }); c.instanceMatrix.needsUpdate = h.instanceMatrix.needsUpdate = true; }
      flash.forEach((s, i) => { s.t -= dt; if (s.t <= 0 && Math.random() < dt * (.3 + (o.hype || 0) * 3)){ s.t = .09; const q = Math.random() * TAU; s.position.set(Math.cos(q) * 6.3, 1.3 + Math.random() * .8, Math.sin(q) * 6.3); s.lookAt(cam.position); } s.visible = s.t > 0; });
    } else {
      const t = o.treino; saco.visible = t.atr === 'forca'; saco.rotation.z = t.bagA * .3; esteira.visible = t.atr === 'cardio'; faixas.forEach((f, i) => { f.position.x = -.92 + (((i * .308 - t.belt * .0095) % 1.85) + 1.85) % 1.85; });
      corda.visible = t.atr === 'velocidade'; if (corda.visible){ const px = (a.x - CX) * M, cs = Math.cos(t.ropeA), sn = Math.sin(t.ropeA), pts = []; for (let i = 0; i <= 12; i++){ const u = i / 12, ar = Math.sin(u * Math.PI); pts.push(V(px + sn * ar * 1.02 + .05, 1 - cs * ar * .99, lerp(-.42, .42, u))); } corda.geometry.dispose(); corda.geometry = new T3.TubeGeometry(new T3.CatmullRomCurve3(pts), 24, .009, 5); }
    }
    primeira = false; R.render(cena, cam);
  }
  return {
    render, tamanho(w, h){ if (w === W && h === H) return; W = w; H = h; R.setPixelRatio(1); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    /* ponto da luta (px do jogo) → tela 0..1 e escala em relação ao desenho 2D */
    proj(x, y){ v0.set((x - CX) * M, (CHAO - y) * M, .1).applyAxisAngle(EY, eixo.rotation.y); const d = v0.distanceTo(cam.position); v0.project(cam); return {x:v0.x * .5 + .5, y:.5 - v0.y * .5, s:1 / (2 * Math.tan(cam.fov * Math.PI / 360) * d) * M}; },
    baque(x, forca){ const a = -(eixo.rotation.y) + (x > CX ? 0 : Math.PI); for (const p of paineis){ const d = Math.cos(p.a - a); if (d > .8) p.v += forca * d; } },
    get camera(){ return cam; }
  };
}
window.Cena3D = {criar};
})();
