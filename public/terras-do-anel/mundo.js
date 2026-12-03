/* Terras do Anel — mundo: relevo, estradas, lugares, árvores, céu e colisão.
   criaMundo(THREE, toque) devolve tudo o que o jogo (jogo.js) usa. */
window.criaMundo = function(T, toque){
'use strict';
const PI = Math.PI, TAU = PI * 2, LADO = 1200, M = LADO / 2, NG = 300, PASSO = LADO / NG;
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mist = (a, b, t) => a + (b - a) * t;
let sem = 73191; const sr = () => (sem = sem * 16807 % 2147483647) / 2147483647; // sorteio fixo: o mundo é sempre o mesmo
const entre = (a, b) => a + sr() * (b - a), pega = a => a[Math.floor(sr() * a.length)];

/* ---------- ruído ---------- */
function hash(i, j){ let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function ruido(x, z){
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return mist(mist(hash(i, j), hash(i + 1, j), a), mist(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
const fbm = (x, z) => ruido(x, z) * .53 + ruido(x * 2.1 + 9, z * 2.1) * .27 + ruido(x * 4.3, z * 4.3 + 5) * .13 + ruido(x * 8.7 + 3, z * 8.7) * .07;

/* ---------- lugares ---------- */
const VULC = {x: 420, z: 410};
const LUGARES = [
  {id: 'vale', nome: 'Vale Verde', sub: 'Lar do povo pequeno', x: -400, z: 300, r: 62},
  {id: 'encruz', nome: 'Encruzilhada', sub: 'A Estalagem do Javali', x: -190, z: 170, r: 42},
  {id: 'torre', nome: 'Torre Partida', sub: 'Fortaleza do mago traidor', x: -330, z: -60, r: 46},
  {id: 'mina', nome: 'Minas Fundas', sub: 'O reino perdido dos anões', x: -120, z: -330, r: 48},
  {id: 'cav', nome: 'Campo dos Cavaleiros', sub: 'Terra dos senhores dos cavalos', x: 10, z: 10, r: 52},
  {id: 'bosque', nome: 'Bosque Dourado', sub: 'Refúgio dos elfos', x: 60, z: 330, r: 70},
  {id: 'cidade', nome: 'Pedralta', sub: 'A Cidade Branca', x: 290, z: -190, r: 90},
  {id: 'aranha', nome: 'Toca das Teias', sub: 'Algo se mexe no escuro', x: 330, z: 130, r: 30},
  {id: 'portao', nome: 'Portão Sombrio', sub: 'A entrada da Terra de Cinzas', x: 250, z: 300, r: 24},
];
const lugar = id => LUGARES.find(l => l.id === id);
const RIO = [[30, -600], [60, -300], [125, -120], [115, 60], [-40, 200], [-50, 300], [-60, 400], [-20, 600]];
function distSeg(x, z, a, b){
  const dx = b[0] - a[0], dz = b[1] - a[1], t = lim(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t];
}
function distRio(x, z){ let m = 1e9; for (let i = 1; i < RIO.length; i++) m = Math.min(m, distSeg(x, z, RIO[i - 1], RIO[i])[0]); return m; }

function base(x, z){
  let h = 5 + fbm(x / 170 + 40, z / 170 + 40) * 16 + ruido(x / 28, z / 28) * 1.6;
  const cidade = suave(90, 190, Math.hypot(x - 290, z + 190));
  h += suave(-230, -480, z) * cidade * (25 + Math.pow(1 - Math.abs(ruido(x / 95 + 7, z / 95) * 2 - 1), 1.6) * 85 + ruido(x / 30, z / 30) * 14);
  h += suave(-170, -90, -Math.hypot(x + 400, z + 180)) * (20 + ruido(x / 50, z / 50) * 45); // serra do oeste
  const b = Math.max(Math.abs(x), Math.abs(z)); h += suave(535, 600, b) * (45 + ruido(x / 40, z / 40) * 40);
  const d = Math.hypot(x - VULC.x, z - VULC.z);
  h = mist(h, 9 + ruido(x / 34, z / 34) * 7, suave(230, 190, d));
  h += 62 * Math.exp(-Math.pow((d - 218) / 24, 2)) * (.65 + ruido(x / 22, z / 22) * .6);
  if (d < 150){ const c = 9 + (1 - d / 150) * 112; h = Math.max(h, c + (ruido(x / 16, z / 16) - .5) * 7); if (d < 27) h = mist(62, h, suave(17, 27, d)); }
  else h = Math.max(h, 3);
  const r = distRio(x, z); if (d > 240) h = mist(-2.6, h, suave(7, 30, r));
  return h;
}
for (const l of LUGARES) l.h = lim(base(l.x, l.z), 6, l.id === 'mina' ? 46 : l.id === 'torre' ? 24 : 16);

/* ---------- estradas: [x, z, altura?] ---------- */
const P = id => { const l = lugar(id); return [l.x, l.z, l.h]; };
const espiral = []; for (let i = 0; i <= 40; i++){ const t = i / 40, a = -2.4 + t * TAU * 1.15, r = 142 - t * 114; espiral.push([VULC.x + Math.cos(a) * r, VULC.z + Math.sin(a) * r, 11 + t * 79]); }
{ const f = espiral[40], k = .34; espiral.push([VULC.x + (f[0] - VULC.x) * .6, VULC.z + (f[1] - VULC.z) * .6, 84], [VULC.x + (f[0] - VULC.x) * k, VULC.z + (f[1] - VULC.z) * k, 81]); }
const FIM = espiral[espiral.length - 1];
const cid = lugar('cidade');
const ESTRADAS = [
  {n: [P('vale'), [-300, 240], P('encruz')]}, {n: [P('encruz'), [-100, 110], P('cav')]},
  {n: [P('cav'), [80, -18, 6], [104, -28, 3.6], [136, -44, 3.6], [165, -70], [205, -130], [cid.x - 92, cid.z, cid.h]]},
  {n: [P('encruz'), [-140, 250], [-70, 295, 3.6], [-30, 303, 3.6], P('bosque')]},
  {n: [P('bosque'), [160, 320], P('portao'), [300, 312]]},
  {n: [[300, 312, 10.5], ...espiral], larg: 3.6, mescla: 10},
  {n: [P('encruz'), [-260, 60], P('torre')]}, {n: [P('torre'), [-240, -180], P('mina')]},
  {n: [P('cav'), [-60, -150], P('mina')]}, {n: [[cid.x, cid.z + 92, cid.h], [310, -20], P('aranha')]}, {n: [P('aranha'), [265, 220], P('portao')]},
];
for (const e of ESTRADAS) for (const n of e.n) if (n[2] == null) n[2] = lim(base(n[0], n[1]), 3.4, 60);
{ const g = lugar('portao').h; ESTRADAS[4].n[3][2] = 10.5; ESTRADAS[4].n[2][2] = g; }
function estrada(x, z){ // [peso, altura, distância]
  let melhor = 0, alt = 0, dm = 1e9;
  for (const e of ESTRADAS){ const lg = e.larg || 4, me = e.mescla || 20;
    for (let i = 1; i < e.n.length; i++){
      const a = e.n[i - 1], b = e.n[i], alc = lg + me;
      if (x < Math.min(a[0], b[0]) - alc || x > Math.max(a[0], b[0]) + alc || z < Math.min(a[1], b[1]) - alc || z > Math.max(a[1], b[1]) + alc) continue;
      const [d, t] = distSeg(x, z, a, b); if (d < dm) dm = d;
      const w = 1 - suave(lg, alc, d) ; if (w > melhor){ melhor = w; alt = mist(a[2], b[2], t); }
      else if (w === melhor && w === 1 && d <= dm) alt = mist(a[2], b[2], t);
    } }
  return [melhor, alt, dm];
}
function alturaCidade(x, z, h){
  const dx = x - cid.x, dz = z - cid.z, d = Math.hypot(dx, dz);
  const deg = h + 8 * suave(58, 53, d) + 8 * suave(31, 26, d);
  if (dx < 0){ const rampa = h + 16 * lim((84 - d) / 60, 0, 1); return mist(rampa, deg, suave(5, 9, Math.abs(dz))); }
  return deg;
}
function calcula(x, z){
  let h = base(x, z);
  for (const l of LUGARES){ const d = Math.hypot(x - l.x, z - l.z); if (d < l.r + 32) h = mist(l.id === 'cidade' ? alturaCidade(x, z, l.h) : l.h, h, suave(l.r, l.r + 30, d)); }
  const [w, a] = estrada(x, z); if (w > 0 && Math.hypot(x - cid.x, z - cid.z) > 88) h = mist(h, a, w);
  return h;
}
const AL = new Float32Array((NG + 1) * (NG + 1)), ES = new Float32Array(AL.length);
for (let j = 0; j <= NG; j++) for (let i = 0; i <= NG; i++){ const x = i * PASSO - M, z = j * PASSO - M, k = j * (NG + 1) + i; AL[k] = calcula(x, z); ES[k] = estrada(x, z)[2]; }
/* mesma divisão em triângulos da malha desenhada */
function altura(x, z){
  const fx = lim((x + M) / PASSO, 0, NG - .001), fz = lim((z + M) / PASSO, 0, NG - .001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * (NG + 1) + i;
  const a = AL[k], b = AL[k + 1], c = AL[k + NG + 1], d = AL[k + NG + 2];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
const inclina = (x, z) => Math.hypot(altura(x + 1.5, z) - altura(x - 1.5, z), altura(x, z + 1.5) - altura(x, z - 1.5)) / 3;
const sombrio = (x, z) => suave(235, 200, Math.hypot(x - VULC.x, z - VULC.z));
const dourado = (x, z) => suave(120, 70, Math.hypot(x - 60, z - 330));
function corChao(x, z, h, inc, est){
  const n = ruido(x / 11, z / 11), c = [mist(.25, .34, n), mist(.4, .48, n), mist(.16, .22, n)];
  const mix = (r, g, b, t) => { c[0] = mist(c[0], r, t); c[1] = mist(c[1], g, t); c[2] = mist(c[2], b, t); };
  mix(.62, .6, .3, suave(-40, 60, 120 - Math.hypot(x - 10, z - 10)) * .55 * suave(-100, 60, z + 120)); // campos secos
  mix(.66, .56, .22, dourado(x, z) * .75);
  mix(.22, .22, .21, suave(62, 30, Math.hypot(x - 330, z - 130)) * .85);
  mix(.44, .42, .4, suave(.65, 1, inc));
  mix(.92, .94, .98, suave(38, 58, h + n * 10) * suave(-150, -260, z) * suave(1.7, .9, inc));
  mix(.72, .66, .45, suave(1.6, .3, h));
  const s = sombrio(x, z); mix(mist(.17, .24, n), mist(.14, .18, n), mist(.14, .16, n), s); if (s > .5) mix(.5, .16, .06, suave(.7, .78, ruido(x / 7, z / 7)) * .5);
  mix(.82, .8, .76, suave(92, 84, Math.hypot(x - cid.x, z - cid.z)) * .7);
  mix(s > .5 ? .3 : .55, s > .5 ? .25 : .44, s > .5 ? .22 : .3, suave(5.2, 2.6, est) * .85);
  return c;
}

const grupo = new T.Group();
const matCor = new T.MeshLambertMaterial({vertexColors: true}), matChao = new T.MeshLambertMaterial({vertexColors: true});
/* chão em pedaços, para só desenhar o que a câmera vê */
const mapaCor = new Uint8ClampedArray(NG * NG * 4);
{ const CH = 6, q = NG / CH, nor = (i, j) => { const A = (a, b) => AL[lim(b, 0, NG) * (NG + 1) + lim(a, 0, NG)]; const v = new T.Vector3(A(i - 1, j) - A(i + 1, j), PASSO * 2, A(i, j - 1) - A(i, j + 1)); return v.normalize(); };
  for (let cj = 0; cj < CH; cj++) for (let ci = 0; ci < CH; ci++){
    const p = [], c = [], nn = [], ix = [];
    for (let j = 0; j <= q; j++) for (let i = 0; i <= q; i++){
      const gi = ci * q + i, gj = cj * q + j, k = gj * (NG + 1) + gi, x = gi * PASSO - M, z = gj * PASSO - M, v = nor(gi, gj), inc = Math.hypot(v.x, v.z) / Math.max(.05, v.y), co = corChao(x, z, AL[k], inc, ES[k]);
      p.push(x, AL[k], z); nn.push(v.x, v.y, v.z); c.push(...co);
      if (gi < NG && gj < NG){ const m = (gj * NG + gi) * 4, luz = lim(.8 - v.x * .5 - v.z * .4, .4, 1.25) * 255, agua = AL[k] < 0; mapaCor[m] = agua ? 62 : co[0] * luz; mapaCor[m + 1] = agua ? 118 : co[1] * luz; mapaCor[m + 2] = agua ? 160 : co[2] * luz; mapaCor[m + 3] = 255; }
      if (i < q && j < q){ const a = j * (q + 1) + i; ix.push(a, a + q + 1, a + 1, a + 1, a + q + 1, a + q + 2); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix);
    const m = new T.Mesh(g, matChao); m.receiveShadow = true; grupo.add(m);
  } }
const agua = new T.Mesh(new T.PlaneGeometry(LADO, LADO), new T.MeshLambertMaterial({color: '#3f86ac', transparent: true, opacity: .82})); agua.rotation.x = -PI / 2; grupo.add(agua);
const lava = new T.Mesh(new T.CircleGeometry(25, 28), new T.MeshBasicMaterial({color: '#ff7a1e', fog: false})); lava.rotation.x = -PI / 2; lava.position.set(VULC.x, 74, VULC.z); grupo.add(lava);

/* ---------- malha estática: junta muitas peças num objeto só ---------- */
function Malha(){ this.p = []; this.c = []; this.n = []; }
const aux = new T.Object3D(), vv = new T.Vector3(), nm = new T.Matrix3();
Malha.prototype.poe = function(geo, x, y, z, cor, o){
  o = o || {}; const g = geo.index ? geo.toNonIndexed() : geo, c = new T.Color(cor), p = g.attributes.position;
  if (o.plano !== false) g.computeVertexNormals();
  aux.position.set(x, y, z); aux.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); aux.scale.set(o.sx || 1, o.sy || 1, o.sz || 1); aux.updateMatrix(); nm.getNormalMatrix(aux.matrix);
  for (let i = 0; i < p.count; i++){
    vv.fromBufferAttribute(p, i).applyMatrix4(aux.matrix); this.p.push(vv.x, vv.y, vv.z);
    vv.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); this.n.push(vv.x, vv.y, vv.z); this.c.push(c.r, c.g, c.b);
  }
  return this;
};
/* y é sempre a base da peça */
Malha.prototype.caixa = function(x, y, z, w, h, d, cor, o){ return this.poe(new T.BoxGeometry(w, h, d), x, y + h / 2, z, cor, o); };
Malha.prototype.cil = function(x, y, z, r0, r1, h, cor, n, o){ return this.poe(new T.CylinderGeometry(r1, r0, h, n || 8), x, y + h / 2, z, cor, o); };
Malha.prototype.bola = function(x, y, z, r, cor, o){ return this.poe(new T.IcosahedronGeometry(r, 1), x, y, z, cor, o); };
Malha.prototype.telhado = function(x, y, z, w, h, d, cor, o){ o = o || {}; // duas águas, cumeeira no eixo z
  const a = w / 2, b = d / 2, g = new T.BufferGeometry(), V = [[-a, 0, b], [a, 0, b], [0, h, b], [a, 0, -b], [-a, 0, -b], [0, h, -b]], F = [0, 1, 2, 3, 4, 5, 1, 3, 5, 1, 5, 2, 4, 0, 2, 4, 2, 5, 0, 4, 3, 0, 3, 1];
  g.setAttribute('position', new T.Float32BufferAttribute(F.flatMap(i => V[i]), 3)); g.computeVertexNormals(); return this.poe(g, x, y, z, cor, o); };
Malha.prototype.geo = function(){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); return g; };
Malha.prototype.malha = function(sombra){ const m = new T.Mesh(this.geo(), matCor); m.castShadow = sombra !== false; m.receiveShadow = true; return m; };

/* ---------- colisão ---------- */
const CG = 16, celas = new Map();
function marca(o, r){ for (let i = Math.floor((o.x - r) / CG); i <= Math.floor((o.x + r) / CG); i++) for (let j = Math.floor((o.z - r) / CG); j <= Math.floor((o.z + r) / CG); j++){ const k = i * 1000 + j; if (!celas.has(k)) celas.set(k, []); celas.get(k).push(o); } }
function bloqueio(x, z, r, topo){ marca({x, z, r, y: topo == null ? 1e3 : topo}, r + 2); }
function bloqCaixa(x, z, w, d, ry, topo){ marca({x, z, w: w / 2, d: d / 2, s: Math.sin(ry || 0), c: Math.cos(ry || 0), y: topo == null ? 1e3 : topo}, Math.hypot(w, d) / 2 + 2); }
/* empurra o círculo (o.x, o.z, r) para fora dos obstáculos */
function colide(o, r, y){
  const l = celas.get(Math.floor(o.x / CG) * 1000 + Math.floor(o.z / CG)); if (!l) return false;
  let bateu = false;
  for (const b of l){
    if (y > b.y) continue;
    const dx = o.x - b.x, dz = o.z - b.z;
    if (b.r){ const d = Math.hypot(dx, dz), m = b.r + r; if (d < m){ bateu = true; if (d < .001) o.x += m; else { o.x = b.x + dx / d * m; o.z = b.z + dz / d * m; } } }
    else { const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, px = b.w + r - Math.abs(lx), pz = b.d + r - Math.abs(lz);
      if (px > 0 && pz > 0){ bateu = true; let nx = lx, nz = lz; if (px < pz) nx = Math.sign(lx || 1) * (b.w + r); else nz = Math.sign(lz || 1) * (b.d + r); o.x = b.x + nx * b.c + nz * b.s; o.z = b.z - nx * b.s + nz * b.c; } }
  }
  return bateu;
}
function dentro(x, y, z){ // dentro de uma casa? (câmera)
  const l = celas.get(Math.floor(x / CG) * 1000 + Math.floor(z / CG)); if (!l) return false;
  for (const b of l) if (y < b.y && b.w){ const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) < b.w + .2 && Math.abs(dx * b.s + dz * b.c) < b.d + .2) return true; }
  return false;
}

/* ---------- construções ---------- */
const luzes = [], fogos = [];
const matBrilho = new T.MeshBasicMaterial({vertexColors: true});
const loc = (l, a, d) => [l.x + Math.cos(a) * d, l.z + Math.sin(a) * d];
function casa(m, x, z, w, h, d, ry, par, tel, o){
  o = o || {}; const y = altura(x, z) - .3, p = (a, b) => [x + a * Math.cos(ry) + b * Math.sin(ry), z - a * Math.sin(ry) + b * Math.cos(ry)];
  m.caixa(x, y, z, w, h + .3, d, par, {ry}).telhado(x, y + h + .3, z, w + 1.4, o.th || h * .8, d + 1.4, tel, {ry});
  let q = p(0, d / 2 + .05); m.caixa(q[0], y + .3, q[1], 1.5, 2.5, .2, o.porta || '#5a3a22', {ry});
  for (const s of [-1, 1]){ q = p(s * w * .32, d / 2 + .05); m.caixa(q[0], y + 1.6, q[1], 1, 1, .16, '#ffd98a', {ry}); for (const t of [-1, 1]){ q = p(s * (w / 2), t * d / 2); m.caixa(q[0], y, q[1], .4, h + .3, .4, o.viga || '#5a3f28', {ry}); } }
  bloqCaixa(x, z, w + .2, d + .2, ry, y + h + 1);
}
function tocha(m, x, z){ const y = altura(x, z); m.cil(x, y, z, .12, .1, 2.2, '#4a3524', 5); fogos.push([x, y + 2.35, z, .5]); }
function fogueira(m, x, z){ const y = altura(x, z); for (let i = 0; i < 4; i++) m.caixa(x, y, z, 1.5, .25, .25, '#4a3020', {ry: i * .8}); fogos.push([x, y + .5, z, 1]); }
function poeMalha(m){ const o = m.malha(); grupo.add(o); return o; }
const ilha = new Malha(); // brilho sem luz (runas, lanternas)

{ // Vale Verde: tocas redondas
  const l = lugar('vale'), m = new Malha(), cores = ['#3f8f4a', '#d9a13a', '#3f6fae', '#b8473f', '#7a52a8', '#2f8f8a', '#c86a2e'];
  cores.forEach((c, i) => { const a = i / 7 * TAU + .8, [x, z] = loc(l, a, 40), ry = Math.atan2(l.x - x, l.z - z), y = altura(x, z), p = (s, f) => [x + s * Math.cos(ry) + f * Math.sin(ry), z - s * Math.sin(ry) + f * Math.cos(ry)];
    m.bola(x, y - .4, z, 7, '#5f9c45', {sy: .72}); let q = p(0, 5.9); m.caixa(q[0], y, q[1], 6.4, 3.6, 2, '#d9c39a', {ry});
    q = p(0, 7.02); m.poe(new T.CircleGeometry(1.35, 20), q[0], y + 1.4, q[1], c, {ry}); q = p(.75, 7.1); m.bola(q[0], y + 1.4, q[1], .13, '#ffd23f');
    for (const s of [-1, 1]){ q = p(s * 2.35, 7.02); m.poe(new T.CircleGeometry(.6, 14), q[0], y + 1.7, q[1], '#ffe2a0', {ry}); }
    q = p(-2.6, -1); m.cil(q[0], y + 3.6, q[1], .5, .4, 2.6, '#9a7a5a', 6); bloqueio(x, z, 6.6, y + 5); q = p(0, 5.9); bloqCaixa(q[0], q[1], 6.6, 2.4, ry, y + 4);
    for (let k = -4; k <= 4; k++) if (Math.abs(k) > 1){ q = p(k * 1.2, 9.6); m.caixa(q[0], altura(q[0], q[1]), q[1], .18, .9, .18, '#efe6d2').bola(q[0], altura(q[0], q[1]) + .3, q[1], .34, pega(['#e85a6a', '#f2c14e', '#f5f0e0', '#9a6ad0'])); } });
  m.cil(l.x, l.h, l.z, 1.6, 1, 8, '#6a4a30', 9).bola(l.x, l.h + 10, l.z, 6, '#5da545', {sy: .75}).bola(l.x + 3, l.h + 8.6, l.z + 2, 3.6, '#4f9440').bola(l.x - 3, l.h + 8.4, l.z - 2, 3.8, '#68b04d'); bloqueio(l.x, l.z, 1.6);
  for (let i = 0; i < 5; i++){ const [x, z] = loc(l, i * 1.26 + 1, 12); m.caixa(x, l.h + .8, z, 3.4, .18, 1.2, '#a8784a', {ry: i}).caixa(x, l.h, z, .5, .8, .8, '#7a5434', {ry: i}); bloqueio(x, z, 1.2, l.h + 1); }
  for (let i = 0; i < 10; i++){ const [x, z] = loc(l, i * .63, 20); tocha(m, x, z); }
  poeMalha(m);
}
{ // Encruzilhada: estalagem
  const l = lugar('encruz'), m = new Malha();
  casa(m, l.x + 4, l.z - 24, 22, 7, 12, 0, '#e2cfa6', '#7a3f2c', {th: 6}); casa(m, l.x + 24, l.z - 12, 9, 4, 8, -PI / 2, '#d8bf94', '#8a4a32'); casa(m, l.x - 27, l.z - 10, 9, 4, 8, PI / 2, '#d2c0a0', '#6f4a34'); casa(m, l.x - 20, l.z + 24, 10, 4.5, 8, PI * .8, '#e0c8a0', '#8a4a32');
  m.cil(l.x - 8, l.h, l.z + 6, 1.7, 1.7, 1.1, '#8f8a82', 10).caixa(l.x - 8, l.h + 2.7, l.z + 6, 3.6, .3, 3, '#6a4a30').caixa(l.x - 9.5, l.h, l.z + 6, .25, 2.8, .25, '#6a4a30').caixa(l.x - 6.5, l.h, l.z + 6, .25, 2.8, .25, '#6a4a30'); bloqueio(l.x - 8, l.z + 6, 1.8, l.h + 2);
  m.caixa(l.x + 11, l.h, l.z - 17, .25, 4, .25, '#4a3524').caixa(l.x + 12, l.h + 2.6, l.z - 17, 1.8, 1.2, .15, '#c8a04a');
  for (const [a, b] of [[8, -16], [-2, -16], [16, 10], [-16, 10], [4, 22]]) tocha(m, l.x + a, l.z + b); poeMalha(m);
}
{ // Torre Partida
  const l = lugar('torre'), m = new Malha(), k = '#24262c';
  for (let i = 0; i < 4; i++){ const a = i * PI / 2 + PI / 4; m.cil(l.x + Math.cos(a) * 5, l.h, l.z + Math.sin(a) * 5, 4.6, 2.6, 46, k, 5).cil(l.x + Math.cos(a) * 5, l.h + 46, l.z + Math.sin(a) * 5, 2.6, 0, 11, k, 5); }
  m.cil(l.x, l.h, l.z, 8, 5.5, 47, '#2b2e36', 8).cil(l.x, l.h, l.z, 11, 10, 1.4, '#3a3d45', 10); bloqueio(l.x, l.z, 10.4);
  for (let i = 0; i < 26; i++){ const a = i / 26 * TAU; if (Math.abs(Math.cos(a - .9)) > .97 || Math.abs(Math.cos(a + .9)) > .97) continue; const [x, z] = loc(l, a, 44); m.caixa(x, altura(x, z) - 1, z, 11, 6, 2, '#33363d', {ry: -a + PI / 2}); bloqCaixa(x, z, 11, 2, -a + PI / 2, altura(x, z) + 5); }
  for (let i = 0; i < 9; i++){ const [x, z] = loc(l, i * .7 + .2, 24 + i % 3 * 5); m.cil(x, l.h, z, .9, .6, .8, '#5a4030', 6); }
  for (let i = 0; i < 6; i++){ const [x, z] = loc(l, i * 1.05, 18); tocha(m, x, z); } poeMalha(m);
}
{ // Minas Fundas: portal dos anões
  const l = lugar('mina'), m = new Malha(), z0 = l.z - 40, c = '#8a8d94';
  m.caixa(l.x, l.h - 1, z0 - 4, 46, 24, 8, '#6a6d75').caixa(l.x, l.h + 22, z0 - 4, 36, 8, 8, '#62656d').caixa(l.x, l.h - .5, z0 + .2, 12, 15, .6, '#15161b'); bloqCaixa(l.x, z0 - 4, 46, 8, 0);
  for (const s of [-1, 1]){ for (const q of [9, 17]){ m.cil(l.x + s * q, l.h, z0 + 2, 2, 1.7, 19, c, 8).caixa(l.x + s * q, l.h, z0 + 2, 5, 1.6, 5, '#74777f').caixa(l.x + s * q, l.h + 18, z0 + 2, 5, 1.6, 5, '#74777f'); bloqueio(l.x + s * q, z0 + 2, 2.4); }
    m.caixa(l.x + s * 25, l.h, z0 + 8, 5, 2, 5, c).cil(l.x + s * 25, l.h + 2, z0 + 8, 2.3, 1.7, 5, c, 6).bola(l.x + s * 25, l.h + 8, z0 + 8, 1.5, c).cil(l.x + s * 25, l.h + 4.6, z0 + 9.6, 1.4, .3, 2.6, '#a0a3aa', 5).caixa(l.x + s * 22.4, l.h + 1, z0 + 9, .6, 8, .6, '#50535a').caixa(l.x + s * 22.4, l.h + 7.4, z0 + 9, 2.6, 1.8, .9, '#9a9da5'); bloqueio(l.x + s * 25, z0 + 8, 3); }
  ilha.poe(new T.TorusGeometry(6.6, .22, 5, 20, PI), l.x, l.h + 9, z0 + .7, '#8fe8ff'); for (const s of [-1, 1]) ilha.caixa(l.x + s * 6.6, l.h, z0 + .7, .4, 9, .3, '#8fe8ff');
  ilha.poe(new T.OctahedronGeometry(.9), l.x, l.h + 17.6, z0 + .6, '#8fe8ff');
  for (let i = 0; i < 12; i++){ const [x, z] = loc(l, i * .52 + .1, 34); if (z > z0 + 12){ m.poe(new T.DodecahedronGeometry(entre(1, 2.4)), x, altura(x, z) + .4, z, '#777a82', {ry: i}); bloqueio(x, z, 1.7); } }
  for (const [a, b] of [[-12, -28], [12, -28], [-20, 0], [20, 0], [0, 24]]) tocha(m, l.x + a, l.z + b); poeMalha(m);
}
{ // Campo dos Cavaleiros: salão dourado
  const l = lugar('cav'), m = new Malha();
  casa(m, l.x, l.z - 30, 15, 7, 26, 0, '#b98a52', '#d9a83a', {th: 8, viga: '#6a4526', porta: '#7a2f22'});
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) m.caixa(l.x + s * 8.6, l.h, l.z - 40 + i * 5, .5, 6.6, .5, '#e0b65a');
  [[26, -18, -1.2], [-26, -18, 1.2], [30, 8, -1.7], [-30, 8, 1.7], [20, 30, -2.6], [-20, 30, 2.6]].forEach(([a, b, r]) => casa(m, l.x + a, l.z + b, 8, 3.4, 9, r, '#a9845a', '#c9a862', {th: 4}));
  for (let i = 0; i < 64; i++){ const a = i / 64 * TAU; const [x, z] = loc(l, a, 50); if (ES[Math.round((z + M) / PASSO) * (NG + 1) + Math.round((x + M) / PASSO)] < 8) continue; m.cil(x, altura(x, z) - .5, z, .5, .34, 4.4, '#7a5836', 6); bloqueio(x, z, 1.7, altura(x, z) + 3.5); }
  for (const s of [-1, 1]){ m.caixa(l.x + s * 11, l.h, l.z - 14, .25, 8, .25, '#5a3f28').caixa(l.x + s * 11 + .9, l.h + 5.4, l.z - 14, 1.7, 2.4, .1, '#2f7a3f'); tocha(m, l.x + s * 5, l.z - 13); tocha(m, l.x + s * 16, l.z + 16); } poeMalha(m);
}
{ // Bosque Dourado: casas nas árvores
  const l = lugar('bosque'), m = new Malha();
  for (let i = 0; i < 9; i++){ const [x, z] = i ? loc(l, i * .785 + .2, 46) : [l.x, l.z - 14], y = altura(x, z), e = i ? 1 : 1.5;
    m.cil(x, y - .5, z, 2.4 * e, 1.3 * e, 22 * e, '#d8d2c4', 9).cil(x, y - .5, z, 4 * e, 2.2 * e, 2.5, '#cdc6b6', 7).bola(x, y + 23 * e, z, 8 * e, '#e6b93f', {sy: .65}).bola(x + 5, y + 20 * e, z + 2, 5 * e, '#d9a52e', {sy: .7}).bola(x - 5, y + 20.5 * e, z - 2, 5 * e, '#f0cc5c', {sy: .7});
    m.cil(x, y + 11 * e, z, 4.6, 5, .5, '#efe8d8', 12); for (let k = 0; k < 8; k++){ const a = k * .785; m.caixa(x + Math.cos(a) * 4.6, y + 11 * e + .5, z + Math.sin(a) * 4.6, .18, 1.1, .18, '#fff8e6'); } m.cil(x, y + 13.6 * e, z, 3.8, .2, 2.4, '#b9cfd8', 10); bloqueio(x, z, 2.6 * e);
    for (let k = 0; k < 4; k++){ const a = k * 1.57 + i; ilha.bola(x + Math.cos(a) * 4.8, y + 10.4 * e, z + Math.sin(a) * 4.8, .3, '#fff2c0'); } }
  m.cil(l.x, l.h, l.z + 14, 3, 3.2, .9, '#e8e4da', 12).cil(l.x, l.h + .9, l.z + 14, 2.6, 2.6, .05, '#7fc8e8', 12); bloqueio(l.x, l.z + 14, 3.1, l.h + 1);
  for (let i = 0; i < 12; i++){ const [x, z] = loc(l, i * .52 + .2, 24), y = altura(x, z); m.cil(x, y, z, .1, .08, 2.4, '#d8d2c4', 5); ilha.bola(x, y + 2.6, z, .26, '#fff2c0'); luzes.push([x, y + 2.6, z]); } poeMalha(m);
}
{ // Pedralta
  const l = cid, m = new Malha(), br = '#e9e6de', br2 = '#d4d0c6';
  const anel = (r, n, h, falhas) => { for (let i = 0; i < n; i++){ const a = i / n * TAU, w = TAU * r / n + .7; if (falhas.some(f => Math.abs(((a - f[0] + PI) % TAU + TAU) % TAU - PI) < f[1])) continue; const [x, z] = loc(l, a, r), y = Math.min(altura(x, z), altura(...loc(l, a, r + 4))) - 2; m.caixa(x, y, z, w, h + 2, 2.2, br, {ry: -a + PI / 2}).caixa(x, y + h + 2, z, w * .55, 1, 2.4, br2, {ry: -a + PI / 2}); bloqCaixa(x, z, w, 2.4, -a + PI / 2, y + h + 2); } };
  anel(82, 48, 8, [[PI, .12], [PI / 2, .12]]); anel(56, 36, 10, [[PI, .2]]); anel(29, 22, 10, [[PI, .34]]);
  for (const [g, sa] of [[PI, 1], [PI / 2, 1]]) for (const s of [-1, 1]){ const [x, z] = loc(l, g + s * .165, 82), y = altura(x, z) - 1; m.cil(x, y, z, 4, 3.6, 16, br, 10).cil(x, y + 16, z, 4.4, 0, 6, '#5f7688', 10); bloqueio(x, z, 4); }
  for (let i = 0; i < 18; i++){ const a = PI + .5 + i / 17 * (TAU - 1); if (Math.abs(a - 2.5 * PI) < .24) continue; const [x, z] = loc(l, a, 69); casa(m, x, z, 7, entre(4, 6), 7, Math.atan2(l.x - x, l.z - z), br2, '#6f8596', {th: 3, viga: br}); }
  for (let i = 0; i < 9; i++){ const a = PI + .65 + i / 8 * (TAU - 1.3), [x, z] = loc(l, a, 42); casa(m, x, z, 7, entre(5, 7), 7, Math.atan2(l.x - x, l.z - z), br, '#5f7688', {th: 3.4, viga: br2}); }
  const y = l.h + 16, tx = l.x + 12; m.cil(tx, y - 1, l.z, 8, 6.4, 18, br, 12).cil(tx, y + 17, l.z, 5.4, 4.2, 22, br, 12).cil(tx, y + 39, l.z, 4.8, 0, 14, '#5f7688', 12).cil(tx, y + 16.5, l.z, 7.4, 7.4, 1, br2, 12); bloqueio(tx, l.z, 8);
  for (const s of [-1, 1]){ m.cil(tx - 2, y - 1, l.z + s * 11, 2.6, 2.2, 20, br, 8).cil(tx - 2, y + 19, l.z + s * 11, 2.8, 0, 6, '#5f7688', 8); bloqueio(tx - 2, l.z + s * 11, 2.6); m.caixa(l.x - 4, y, l.z + s * 8, .25, 9, .25, '#8a8d94').caixa(l.x - 4, y + 6, l.z + s * 8 + .9, .1, 2.6, 1.8, '#1f2a3f'); }
  m.cil(l.x - 4, y, l.z, 2.4, 2.4, .7, br2, 10).cil(l.x - 4, y, l.z, .5, .25, 5, '#f4f2ec', 6).bola(l.x - 4, y + 6, l.z, 2.4, '#fffdf4', {sy: .8}); bloqueio(l.x - 4, l.z, 2.4, y + 1);
  for (const [a, b] of [[-74, 7], [-74, -7], [-48, 10], [-48, -10], [-21, 8], [-21, -8]]) tocha(m, l.x + a, l.z + b); poeMalha(m);
}
{ // Portão Sombrio
  const l = lugar('portao'), m = new Malha(), dx = .83, dz = .55, k = '#1d1a1c', ry = Math.atan2(dx, dz);
  for (const s of [-1, 1]){ const x = l.x - dz * s * 13, z = l.z + dx * s * 13, y = altura(x, z) - 3; m.cil(x, y, z, 6, 4.4, 26, k, 7); for (let i = 0; i < 6; i++) m.cil(x + Math.cos(i) * 4, y + 26, z + Math.sin(i) * 4, .7, 0, 4, k, 4); bloqueio(x, z, 6); ilha.bola(x - dx * 4.8, y + 20, z - dz * 4.8, .6, '#ff5a2a'); }
  m.caixa(l.x, l.h + 13, l.z, 20, 3, 2.4, k, {ry}); for (let i = -3; i <= 3; i++) m.cil(l.x - dz * i * 2.6, l.h + 16, l.z + dx * i * 2.6, .5, 0, 3, k, 4);
  tocha(m, l.x - 15, l.z - 2); tocha(m, l.x - 8, l.z - 13); poeMalha(m);
}
{ // Toca das Teias
  const l = lugar('aranha'), m = new Malha(), teia = new Malha();
  for (let i = 0; i < 16; i++){ const [x, z] = loc(l, i * .393, 27 + i % 3 * 2); if (ES[Math.round((z + M) / PASSO) * (NG + 1) + Math.round((x + M) / PASSO)] < 7) continue; m.poe(new T.DodecahedronGeometry(entre(3, 5)), x, altura(x, z) + 1, z, pega(['#4a484c', '#55525a', '#3f3d44']), {sy: 1.7, ry: i}); bloqueio(x, z, 3.6); }
  for (let i = 0; i < 8; i++){ const [x, z] = loc(l, i * .785, 19), y = altura(x, z); m.cil(x, y, z, .8, .2, 8, '#35302f', 5, {rz: (i % 3 - 1) * .2}); bloqueio(x, z, .8); for (let k = 0; k < 5; k++) teia.caixa(x, y + 1.5 + k * 1.2, z, .05, .05, 8, '#e8e8f0', {ry: k * .6 + i}); if (i % 2) m.bola(x + 1.5, y + 2.6, z, .7, '#dcdce4', {sy: 1.6}); }
  poeMalha(m); grupo.add(teia.malha(false));
}
/* Torre do Olho */
const OLHO = {x: 500, z: 270}; OLHO.y = altura(OLHO.x, OLHO.z) + 58;
{ const m = new Malha(), y = OLHO.y - 58, k = '#17151a'; m.cil(OLHO.x, y - 4, OLHO.z, 14, 6, 50, k, 8); for (let i = 0; i < 8; i++){ const a = i * .785; m.cil(OLHO.x + Math.cos(a) * 9, y - 4, OLHO.z + Math.sin(a) * 9, 3, .4, 30, k, 5); } for (const s of [-1, 1]) m.cil(OLHO.x + s * 5, y + 44, OLHO.z, 2.2, .3, 22, k, 5, {rz: s * .12}); bloqueio(OLHO.x, OLHO.z, 13); poeMalha(m); }
const olho = new T.Group();
olho.add(new T.Mesh(new T.SphereGeometry(5, 18, 12), new T.MeshBasicMaterial({color: '#ff6a1a', fog: false}))); olho.children[0].scale.set(1.25, .8, .7);
{ const p = new T.Mesh(new T.SphereGeometry(2.6, 10, 8), new T.MeshBasicMaterial({color: '#160602', fog: false})); p.scale.set(.32, 1.3, .6); p.position.z = 2.4; olho.add(p); }
olho.position.set(OLHO.x, OLHO.y, OLHO.z); grupo.add(olho);

/* acampamentos inimigos, ruínas e baús */
const ACAMPS = [[-300, 400], [-90, 40], [-420, 120], [-200, -100], [170, -20], [200, 60], [-20, -130], [130, 420], [400, 0], [-110, 440], [350, 260], [520, 480]].map(([x, z], i) => ({x, z, i}));
{ const m = new Malha(); for (const a of ACAMPS){ for (let t = 0; t < 4; t++){ const g = t * 1.5 + a.i, x = a.x + Math.cos(g) * 10, z = a.z + Math.sin(g) * 10; m.cil(x, altura(x, z) - .3, z, 2.6, .1, 3.4, pega(['#6a4f3a', '#5a4434', '#70503a']), 6); bloqueio(x, z, 2, altura(x, z) + 2); }
  fogueira(m, a.x, a.z); const x = a.x + 4, z = a.z - 5, y = altura(x, z); m.caixa(x, y, z, .25, 5, .25, '#3a2a1e').caixa(x + .8, y + 3.2, z, 1.6, 1.6, .1, '#7a1f1a'); a.bau = [a.x - 4, a.z + 3]; } poeMalha(m); }
{ const m = new Malha(); for (let i = 0; i < 16; i++){ const x = entre(-520, 520), z = entre(-260, 520); if (altura(x, z) < 2 || inclina(x, z) > .5 || LUGARES.some(l => Math.hypot(l.x - x, l.z - z) < l.r + 25) || sombrio(x, z) > 0) continue;
  for (let k = 0; k < 7; k++){ const a = k * .9, px = x + Math.cos(a) * 6, pz = z + Math.sin(a) * 6, h = entre(1.5, 6); m.cil(px, altura(px, pz) - .5, pz, .7, .6, h, '#a9a69c', 8); bloqueio(px, pz, .8, altura(px, pz) + h); } } poeMalha(m); }
/* faróis: um por lugar (viagem rápida) */
const FAROIS = []; { const m = new Malha(); for (const [id, a, d] of [['vale', .1, 52], ['encruz', 1.9, 34], ['torre', 1.6, 60], ['mina', .8, 38], ['cav', 1.2, 40], ['bosque', 2.6, 58], ['cidade', 3.7, 100], ['portao', 3.6, 26]]){ const l = lugar(id), [x, z] = loc(l, a, d), y = altura(x, z); m.cil(x, y - 1, z, 2.2, 1.6, 4.2, '#8f8a80', 8).cil(x, y + 3.2, z, 2, 2.2, .6, '#74706a', 8).caixa(x, y + 3.8, z, 1.8, .5, 1.8, '#5a4030'); bloqueio(x, z, 2.2); FAROIS.push({id, x, y: y + 4.7, z}); } poeMalha(m); }
/* parapeitos das pontes */
{ const m = new Malha(); for (const [a, b] of [[[96, -24], [142, -48]], [[-76, 294], [-26, 304]]]) for (const s of [-1, 1]){ const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), ry = Math.atan2(dx, dz); for (let k = 0; k <= 10; k++){ const x = a[0] + dx * k / 10 - dz / d * s * 4.6, z = a[1] + dz * k / 10 + dx / d * s * 4.6; m.caixa(x, 1.5, z, .7, 3.4, d / 10 + .2, '#a39f94', {ry}); if (k % 5 === 0) m.caixa(x, 1.5, z, 1.2, 4.6, 1.2, '#8f8b80', {ry}); bloqueio(x, z, .8, 5); } } poeMalha(m); }
grupo.add(new T.Mesh(ilha.geo(), matBrilho));

/* ---------- árvores e pedras ---------- */
function longe(x, z, folga){ if (ES[Math.round((z + M) / PASSO) * (NG + 1) + Math.round((x + M) / PASSO)] < 7) return false; for (const l of LUGARES) if (Math.hypot(l.x - x, l.z - z) < l.r + folga) return false; for (const a of ACAMPS) if (Math.hypot(a.x - x, a.z - z) < 17) return false; for (const f of FAROIS) if (Math.hypot(f.x - x, f.z - z) < 6) return false; return true; }
const GEO = {
  folha: new Malha().cil(0, 0, 0, .42, .28, 3.4, '#6a4a30', 5).bola(0, 4.6, 0, 2.3, '#4f8f3f', {sy: .85}).bola(1.1, 3.9, .5, 1.5, '#5d9c48').bola(-1, 4, -.6, 1.5, '#457f38').geo(),
  pinho: new Malha().cil(0, 0, 0, .34, .26, 2, '#5a4030', 5).cil(0, 1.5, 0, 2.2, .9, 2.6, '#2f5f40', 7).cil(0, 3.4, 0, 1.7, .6, 2.4, '#35694a', 7).cil(0, 5.2, 0, 1.2, 0, 2.6, '#3d7452', 7).geo(),
  ouro: new Malha().cil(0, 0, 0, .45, .3, 5, '#d8d2c4', 6).bola(0, 6.6, 0, 2.6, '#e0b03a', {sy: .9}).bola(1.2, 5.6, .5, 1.7, '#efc754').bola(-1.1, 5.8, -.5, 1.7, '#cf9a2a').geo(),
  seca: new Malha().cil(0, 0, 0, .4, .12, 4.6, '#2a2422', 5).cil(.6, 2.4, 0, .16, .04, 2.2, '#2a2422', 4, {rz: -.8}).cil(-.5, 2, .2, .14, .04, 1.9, '#2a2422', 4, {rz: .9}).geo(),
  pedra: new Malha().poe(new T.DodecahedronGeometry(1.1), 0, .4, 0, '#8a8880', {sy: .8}).geo(),
};
const cels = {};
for (let i = 0, n = toque ? 4200 : 7600; i < n; i++){
  const x = entre(-575, 575), z = entre(-560, 575), h = altura(x, z); if (h < 1.4 || inclina(x, z) > .85 || !longe(x, z, 4)) continue;
  const s = sombrio(x, z), dens = ruido(x / 75 + 20, z / 75), ou = dourado(x, z); let tp;
  if (s > .4){ if (sr() > .28) continue; tp = sr() < .5 ? 'seca' : 'pedra'; }
  else if (ou > .15) tp = sr() < .9 ? 'ouro' : 'folha';
  else { const campo = suave(160, 60, Math.hypot(x - 10, z - 10)); if (dens < .44 + campo * .4){ if (sr() > .05) continue; tp = sr() < .5 ? 'pedra' : 'folha'; } else tp = h > 64 ? 'pedra' : h > 24 || z < -200 ? 'pinho' : sr() < .85 ? 'folha' : 'pinho'; }
  const e = entre(.8, 1.7), k = Math.floor((x + M) / 200) + ',' + Math.floor((z + M) / 200) + ',' + tp; (cels[k] = cels[k] || []).push([x, h - .15, z, e, sr() * TAU]);
  bloqueio(x, z, (tp === 'pedra' ? 1 : .45) * e, tp === 'pedra' ? h + 1 * e : 1e3);
}
const instancias = [];
for (const k in cels){
  const [ci, cj, tp] = k.split(','), l = cels[k], g = new T.BufferGeometry(); for (const n in GEO[tp].attributes) g.setAttribute(n, GEO[tp].attributes[n]);
  const bs = new T.Box3(); l.forEach(a => bs.expandByPoint(new T.Vector3(a[0], a[1], a[2]))); g.boundingSphere = bs.getBoundingSphere(new T.Sphere()); g.boundingSphere.radius += 14;
  const m = new T.InstancedMesh(g, matCor, l.length); l.forEach((a, i) => { aux.position.set(a[0], a[1], a[2]); aux.rotation.set(0, a[4], 0); aux.scale.setScalar(a[3]); aux.updateMatrix(); m.setMatrixAt(i, aux.matrix); });
  m.castShadow = true; m.userData = {c: g.boundingSphere.center, r: g.boundingSphere.radius}; grupo.add(m); instancias.push(m);
}
/* capim e flores em volta do jogador */
const NC = toque ? 22 : 40, EC = 2.2, gC = new Malha();
for (let i = 0; i < 3; i++) gC.poe(new T.ConeGeometry(.09, .75, 3), Math.cos(i * 2.1) * .16, .34, Math.sin(i * 2.1) * .16, '#ffffff', {rz: (i - 1) * .3});
const capim = new T.InstancedMesh(gC.geo(), new T.MeshLambertMaterial({vertexColors: true}), NC * NC); capim.frustumCulled = false; grupo.add(capim);
{ const c = new T.Color('#fff'); for (let i = 0; i < NC * NC; i++) capim.setColorAt(i, c); }
let capX = 1e9, capZ = 1e9; const cCap = new T.Color();
function atualizaCapim(x, z){
  const gx = Math.round(x / EC), gz = Math.round(z / EC); if (Math.abs(gx - capX) < 2 && Math.abs(gz - capZ) < 2) return; capX = gx; capZ = gz; let n = 0;
  for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++){
    const cx = gx + i - NC / 2, cz = gz + j - NC / 2, a = hash(cx, cz), px = (cx + a) * EC, pz = (cz + hash(cz, cx + 91)) * EC; let e = 0;
    if (Math.abs(px) < M - 4 && Math.abs(pz) < M - 4){ const h = altura(px, pz), k = Math.round((pz + M) / PASSO) * (NG + 1) + Math.round((px + M) / PASSO); if (h > 1 && ES[k] > 5 && sombrio(px, pz) < .3 && !(h > 34 && pz < -150) && Math.hypot(px - cid.x, pz - cid.z) > 92 && Math.hypot(px - 330, pz - 130) > 46 && inclina(px, pz) < .8){ e = .55 + a * .7; aux.position.set(px, h, pz); } }
    aux.rotation.set(0, a * 7, 0); aux.scale.setScalar(e || .001); aux.updateMatrix(); capim.setMatrixAt(n, aux.matrix);
    const f = hash(cx + 5, cz + 17); if (f > .965) cCap.set(['#f2d24e', '#f5f0f0', '#d87ad8', '#e86a5a'][Math.floor(a * 4)]); else cCap.setRGB(.32 + f * .16, .5 + f * .12, .18).lerp(new T.Color('#d8b040'), dourado(px, pz) * .7); capim.setColorAt(n, cCap); n++;
  }
  capim.instanceMatrix.needsUpdate = true; capim.instanceColor.needsUpdate = true;
}
/* chamas */
const chama = new T.InstancedMesh(new T.ConeGeometry(.35, 1, 5), new T.MeshBasicMaterial({color: '#ffb03a'}), fogos.length + FAROIS.length); chama.frustumCulled = false; grupo.add(chama);
let acesos = () => false, relogioFogo = 0;
function chamas(t, px, pz){
  if (t - relogioFogo < .06) return; relogioFogo = t;
  fogos.forEach((f, i) => { const e = Math.abs(f[0] - px) < 160 && Math.abs(f[2] - pz) < 160 ? f[3] : .001; aux.position.set(f[0], f[1] + e * .3, f[2]); aux.rotation.set(0, t * 3 + i, 0); aux.scale.set(e * 1.3, e * (1.3 + Math.sin(t * 11 + i * 3) * .35), e * 1.3); aux.updateMatrix(); chama.setMatrixAt(i, aux.matrix); });
  FAROIS.forEach((f, i) => { const e = acesos(f.id) ? 3 : .001; aux.position.set(f.x, f.y + e * .4, f.z); aux.rotation.set(0, t * 2, 0); aux.scale.set(e, e * (1.2 + Math.sin(t * 9 + i) * .2), e); aux.updateMatrix(); chama.setMatrixAt(fogos.length + i, aux.matrix); });
  chama.instanceMatrix.needsUpdate = true;
}

/* ---------- céu, sol e neblina ---------- */
const U = {alto: {value: new T.Color()}, baixo: {value: new T.Color()}, sol: {value: new T.Vector3(0, 1, 0)}, corSol: {value: new T.Color()}, noite: {value: 0}, t: {value: 0}};
const ceu = new T.Mesh(new T.SphereGeometry(880, 24, 16), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: U,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 alto,baixo,sol,corSol;uniform float noite,t;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(baixo,alto,pow(y,.55));float s=max(dot(v,sol),0.);
  c+=corSol*(pow(s,300.)*1.2+pow(s,12.)*.22);float m=max(dot(v,-sol),0.);c+=vec3(.8,.85,1.)*smoothstep(.9988,.9992,m)*noite;
  if(v.y>.03){vec2 p=v.xz/(v.y+.25)*2.4+t*.006;float k=n(p)*.55+n(p*2.3)*.3+n(p*5.)*.15;c=mix(c,mix(baixo*1.12,vec3(1.),.35*(1.-noite)),smoothstep(.52,.82,k)*.75*smoothstep(.03,.2,v.y));
  vec2 e=v.xz/(v.y+.4)*130.;c+=step(.992,h(floor(e)))*noite*.8*smoothstep(.05,.3,v.y);}
  gl_FragColor=vec4(c,1.);}`}));
ceu.frustumCulled = false; ceu.renderOrder = -1; grupo.add(ceu);
const hemi = new T.HemisphereLight('#dff0ff', '#6b6a50', .7), sol = new T.DirectionalLight('#fff1d6', .9); grupo.add(hemi, sol, sol.target);
if (!toque){ sol.castShadow = true; sol.shadow.mapSize.set(1536, 1536); sol.shadow.bias = -.0012; sol.shadow.normalBias = .04; Object.assign(sol.shadow.camera, {left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260}); }
const lume = new T.PointLight('#ffb05a', 0, 26); grupo.add(lume);
const FAIXAS = [[0, '#060b1e', '#111c38'], [4.5, '#0b1430', '#24305a'], [6, '#4a6aa8', '#f0a878'], [8, '#4f94d8', '#c4def0'], [15, '#4a90d8', '#c8e2f2'], [17.5, '#4a5fa0', '#f2a05a'], [19, '#1e2450', '#7a4a66'], [20.5, '#080e26', '#16203e'], [24, '#060b1e', '#111c38']];
const ca = new T.Color(), cb = new T.Color();
let escuroArea = 0;
function clima(hora, t, dt, p, cena, anel){
  let i = 1; while (FAIXAS[i][0] < hora) i++; const A = FAIXAS[i - 1], B = FAIXAS[i], f = (hora - A[0]) / (B[0] - A[0]);
  U.alto.value.set(A[1]).lerp(ca.set(B[1]), f); U.baixo.value.set(A[2]).lerp(cb.set(B[2]), f);
  escuroArea += (sombrio(p.x, p.z) - escuroArea) * Math.min(1, dt * 1.5);
  U.alto.value.lerp(ca.set('#1a0d10'), escuroArea * .88); U.baixo.value.lerp(ca.set('#5a2418'), escuroArea * .85);
  if (anel){ U.alto.value.lerp(ca.set('#2a3038'), .8); U.baixo.value.lerp(ca.set('#aab4bc'), .7); }
  const a = (hora - 6) / 12 * PI, dia = lim(Math.sin(a) * 3 + .25, 0, 1);
  U.sol.value.set(Math.cos(a), Math.sin(a), .35).normalize(); U.corSol.value.set('#ffdca0').multiplyScalar(dia * (1 - escuroArea * .8)); U.noite.value = (1 - dia) * (1 - escuroArea); U.t.value = t;
  const v = U.sol.value, sg = v.y > 0 ? 1 : -1; sol.position.set(p.x + v.x * 110 * sg, p.y + Math.max(.28, Math.abs(v.y)) * 110, p.z + v.z * 110 * sg); sol.target.position.set(p.x, p.y, p.z); sol.target.updateMatrixWorld();
  sol.intensity = .2 + dia * .6 * (1 - escuroArea * .55); sol.color.set(dia > .1 ? '#fff1d6' : '#9ab4ff').lerp(ca.set('#ff9a6a'), escuroArea * .6);
  hemi.intensity = .4 + dia * .22; hemi.color.set('#dff0ff').lerp(ca.set('#8fa4e0'), 1 - dia).lerp(ca.set('#e08a6a'), escuroArea * .5);
  cena.fog.color.copy(U.baixo.value); const alc = (toque ? 360 : 600) * (1 - escuroArea * .45) * (anel ? .4 : 1); cena.fog.far += (alc - cena.fog.far) * Math.min(1, dt * 2); cena.fog.near = cena.fog.far * .22;
  ceu.position.set(p.x, p.y, p.z); lume.position.set(p.x, p.y + 2.6, p.z); lume.intensity = (1 - dia) * .75;
  lava.material.color.setRGB(1, .42 + Math.sin(t * 2) * .08, .1);
  for (const m of instancias) m.visible = Math.hypot(m.userData.c.x - p.x, m.userData.c.z - p.z) - m.userData.r < cena.fog.far;
  atualizaCapim(p.x, p.z); chamas(t, p.x, p.z); return dia;
}
/* mapa pronto para desenhar */
const telaMapa = document.createElement('canvas'); telaMapa.width = telaMapa.height = NG; telaMapa.getContext('2d').putImageData(new ImageData(mapaCor, NG, NG), 0, 0);

return {grupo, altura, inclina, colide, dentro, bloqueio, sombrio, longe, lugar, LUGARES, ACAMPS, FAROIS, VULC, FIM, OLHO, olho, ESTRADAS, Malha, matCor, clima, telaMapa, M, LADO, ruido, sr, setAcesos(f){ acesos = f; }, PASSO};
};
