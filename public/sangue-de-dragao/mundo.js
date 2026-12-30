/* Sangue de Dragão — mundo: relevo, mar, castelos, vilas, árvores, céu e colisão.
   criaMundo(THREE, toque, visual) devolve tudo o que jogo.js usa. */
window.criaMundo = function(T, toque, V){
'use strict';
const PI = Math.PI, TAU = PI * 2, LADO = 2640, M = LADO / 2, NG = 300, PASSO = LADO / NG;
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mist = (a, b, t) => a + (b - a) * t;
let sem = 48271; const sr = () => (sem = sem * 16807 % 2147483647) / 2147483647; // sorteio fixo: o mundo é sempre igual
const entre = (a, b) => a + sr() * (b - a);

/* ---------- ruído ---------- */
function hash(i, j){ let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function ruido(x, z){
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return mist(mist(hash(i, j), hash(i + 1, j), a), mist(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
const fbm = (x, z) => ruido(x, z) * .55 + ruido(x * 2.1 + 9, z * 2.1) * .28 + ruido(x * 4.3, z * 4.3 + 5) * .17;

/* ---------- lugares ---------- */
const LUGARES = [
  {id: 'ilha', nome: 'Ilha da Fumaça', sub: 'Berço dos cavaleiros de dragão', x: -850, z: 600, r: 60, vila: true},
  {id: 'rocha', nome: 'Rocha Negra', sub: 'Sede dos Negros', x: -620, z: 980, r: 62, cast: 'negro'},
  {id: 'alta', nome: 'Altaguarda', sub: 'Capital e sede dos Verdes', x: 700, z: -100, r: 70, cast: 'verde'},
  {id: 'gelo', nome: 'Forte do Inverno', sub: 'Guardião do norte', x: 120, z: -800, r: 62, cast: 'negro'},
  {id: 'rio', nome: 'Três Vaus', sub: 'Castelo das terras do centro', x: 80, z: -200, r: 62, cast: 'negro'},
  {id: 'sol', nome: 'Torre do Sol', sub: 'Senhora das areias', x: 420, z: 760, r: 62, cast: 'verde'},
  {id: 'oeste', nome: 'Rochedo Dourado', sub: 'Minas de ouro do oeste', x: -640, z: -300, r: 62, cast: 'verde'},
  {id: 'moinho', nome: 'Vau do Moinho', sub: 'Vila de mercadores', x: 250, z: 300, r: 58, vila: true},
  {id: 'ruina', nome: 'Cidade Queimada', sub: 'O fogo de dragão derreteu as torres', x: -220, z: 330, r: 60},
  {id: 'ninhoA', nome: 'Ninho do Inverno', sub: 'Toca de um dragão selvagem', x: -330, z: -800, r: 34, ninho: 'geada'},
  {id: 'ninhoB', nome: 'Ninho da Serra', sub: 'Toca de um dragão selvagem', x: 480, z: -480, r: 34, ninho: 'ladrao'},
  {id: 'ninhoC', nome: 'Ninho das Dunas', sub: 'Toca de um dragão selvagem', x: 760, z: 440, r: 34, ninho: 'canibal'},
];
const lugar = id => LUGARES.find(l => l.id === id);
const VULC = {x: -960, z: 430};

/* ---------- relevo ---------- */
function base(x, z){
  let m = (1 - Math.hypot((x - 100) / 900, (z + 30) / 1050)) * 900 + (fbm(x / 210 + 3, z / 210) - .5) * 300;
  const rr = (ruido(x / 60, z / 60 + 8) - .5) * 70;
  m = Math.max(m, 235 - Math.hypot(x + 870, z - 570) + rr, 165 - Math.hypot(x + 620, z - 980) + rr);
  if (m <= 0) return Math.max(-25, m * .28);
  let h = 8 * suave(0, 70, m) + (fbm(x / 190 + 40, z / 190 + 40) * 34 - 6) * suave(30, 190, m);
  const cr = Math.pow(1 - Math.abs(ruido(x / 120 + 7, z / 120) * 2 - 1), 1.7);
  h += suave(60, 230, m) * cr * (suave(-480, -760, z) * 110 + 130 * Math.exp(-Math.pow((x + 380) / 130, 2)) * suave(150, -150, z) + 100 * Math.exp(-(Math.pow((x - 480) / 160, 2) + Math.pow((z + 480) / 200, 2))));
  const v = Math.hypot(x - VULC.x, z - VULC.z);
  if (v < 125) h = Math.max(h, v < 26 ? 88 + v * .7 : (1 - v / 125) * 134 + (ruido(x / 14, z / 14) - .5) * 6);
  return h;
}
for (const l of LUGARES) l.h = lim(base(l.x, l.z), 8, 46);
const G = new Float32Array((NG + 1) * (NG + 1));
for (let j = 0; j <= NG; j++) for (let i = 0; i <= NG; i++){
  const x = -M + i * PASSO, z = -M + j * PASSO; let h = base(x, z);
  for (const l of LUGARES){ const d = Math.hypot(x - l.x, z - l.z); if (d < l.r * 2) h = mist(l.h, h, suave(l.r * 1.08, l.r * 2, d)); }
  G[j * (NG + 1) + i] = h;
}
/* mesma divisão em triângulos da malha desenhada */
function altura(x, z){
  const fx = lim((x + M) / PASSO, 0, NG - .001), fz = lim((z + M) / PASSO, 0, NG - .001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * (NG + 1) + i;
  const a = G[k], d = G[k + 1], b = G[k + NG + 1], c = G[k + NG + 2];
  return u + v <= 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v);
}

/* ---------- construtor de malhas com cor por vértice ---------- */
const mats = {cor: V.mat({vertexColors: true}), obra: V.obra(false, 1.5, .75), pedra: V.obra(true, 1.7, .85), janela: V.mat({color: '#241a12', emissive: '#ffa838', emissiveIntensity: 0})};
const cor = new T.Color(), mx = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler(), v3 = new T.Vector3(), esc = new T.Vector3();
class Malha {
  constructor(){ this.p = []; this.n = []; this.c = []; }
  poe(g, x, y, z, c, o = {}){
    g = g.index ? g.toNonIndexed() : g;
    eu.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); mx.compose(v3.set(x, y, z), qt.setFromEuler(eu), esc.set(o.sx || 1, o.sy || 1, o.sz || 1)); g.applyMatrix4(mx);
    const P = g.attributes.position.array, N = g.attributes.normal.array; cor.set(c);
    for (let i = 0; i < P.length; i += 3){ this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]); this.c.push(cor.r, cor.g, cor.b); }
    g.dispose(); return this;
  }
  caixa(x, y, z, w, h, d, c, o){ return this.poe(new T.BoxGeometry(w, h, d), x, y + h / 2, z, c, o); }
  cil(x, y, z, r1, r2, h, c, l, o){ return this.poe(new T.CylinderGeometry(r2, r1, h, l || 8), x, y + h / 2, z, c, o); }
  bola(x, y, z, r, c, o){ return this.poe(new T.IcosahedronGeometry(r, o && o.det != null ? o.det : 1), x, y, z, c, o); }
  tri(a, b, c, k){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); return this.poe(g, 0, 0, 0, k); }
  /* telhado de duas águas com beiral; ao: cumeeira ao longo de x (true) ou z */
  telhado(x, y, z, w, h, d, c, ao){ const a = w / 2, b = d / 2, P = ao ? [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b], [-a, h, 0], [a, h, 0]] : [[a, 0, -b], [a, 0, b], [-a, 0, b], [-a, 0, -b], [0, h, -b], [0, h, b]], q = P.map(v => [v[0] + x, v[1] + y, v[2] + z]); for (const [i, j, k] of [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [0, 3, 4], [2, 1, 5], [0, 1, 2], [0, 2, 3]]) this.tri(q[i], q[j], q[k], c); return this; }
  geo(){
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    return g;
  }
  mesh(sombra, mat){ const m = new T.Mesh(this.geo(), mat || mats.cor); m.castShadow = sombra !== false; m.receiveShadow = true; return m; }
}

const grupo = new T.Group();
const chaoCor = (x, z, h, inc) => {
  const n = ruido(x / 24, z / 24) * .12;
  if (h < 2.2) return cor.set(z < -560 ? '#c9d2d6' : '#d9c690').offsetHSL(0, 0, n - .06);
  const v = Math.hypot(x - VULC.x, z - VULC.z); if (v < 140) return cor.set(v < 24 ? '#ff6a1a' : '#3c3436').offsetHSL(0, 0, n - .05);
  if (inc > .85) return cor.set(z < -500 ? '#8d949c' : '#776d64').offsetHSL(0, 0, n - .05);
  if (z < -520 + ruido(x / 80, z / 80) * 160 || h > 84) return cor.set('#e9eff4').offsetHSL(0, 0, n - .08);
  if (Math.hypot((x - 560) / 480, (z - 700) / 400) < .75 + ruido(x / 70, z / 70) * .3) return cor.set('#d8b070').offsetHSL(0, 0, n - .06);
  if (Math.hypot(x + 220, z - 330) < 110) return cor.set('#4c453f').offsetHSL(0, 0, n - .05);
  return cor.set(h > 46 ? '#6d7a4c' : '#5f8a42').offsetHSL((ruido(x / 90, z / 90) - .5) * .05, 0, n - .06);
};
{
  const P = new Float32Array(G.length * 3), C = new Float32Array(G.length * 3), I = new Uint32Array(NG * NG * 6); let k = 0;
  for (let j = 0; j <= NG; j++) for (let i = 0; i <= NG; i++){
    const q = j * (NG + 1) + i, x = -M + i * PASSO, z = -M + j * PASSO, h = G[q];
    const hx = G[q + (i < NG ? 1 : -1)], hz = G[j < NG ? q + NG + 1 : q - NG - 1];
    P[q * 3] = x; P[q * 3 + 1] = h; P[q * 3 + 2] = z; chaoCor(x, z, h, Math.hypot(hx - h, hz - h) / PASSO); C[q * 3] = cor.r; C[q * 3 + 1] = cor.g; C[q * 3 + 2] = cor.b;
    if (i < NG && j < NG){ const a = q, b = q + NG + 1, c = b + 1, d = q + 1; I[k++] = a; I[k++] = b; I[k++] = d; I[k++] = b; I[k++] = c; I[k++] = d; }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeVertexNormals();
  const m = new T.Mesh(g, V.mat({vertexColors: true, roughness: .95}, 'chao', {relevo: .16})); m.receiveShadow = true; grupo.add(m);
}
const mar = new T.Mesh(new T.PlaneGeometry(9000, 9000), V.agua({altura, lado: LADO, n: toque ? 256 : 512, fundo: '#0a3f66', raso: '#2fc2bc'}));
mar.rotation.x = -PI / 2; grupo.add(mar);

/* ---------- colisão: caixas retas {x0,x1,z0,z1,topo} ---------- */
const caixas = [];
const bloco = (x, z, w, d, topo) => caixas.push({x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, topo});
/* piso onde alguém na altura y pode pisar */
function piso(x, z, y){ let h = altura(x, z); for (const b of caixas) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y >= b.topo - .9 && b.topo > h) h = b.topo; return h; }
/* a caixa que barra quem está em (x, y, z) com raio r */
function bate(x, y, z, r){ for (const b of caixas) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && y < b.topo - .9) return b; return null; }

/* ---------- castelos ---------- */
const CORES = {negro: {pano: '#1c1a20', det: '#c8322e'}, verde: {pano: '#1f5a3a', det: '#d8b04a'}};
const PEDRA = {rocha: '#3d3a42', alta: '#b98a72', gelo: '#8a949e', rio: '#8a7f72', sol: '#d0a870', oeste: '#a89468'};
const bandeiras = {}, vidros = []; // [malha com as janelas, lugar]
const poeVidros = (w, l, y) => { const m = new T.Mesh(w.geo(), mats.janela); m.position.set(l.x, y, l.z); grupo.add(m); };
function castelo(l){
  const s = new Malha(), c = PEDRA[l.id], cor2 = '#' + new T.Color(c).multiplyScalar(.78).getHexString(), H = 11, S = l.id === 'alta' ? 48 : 42, y = l.h - 3, w = new Malha();
  const fresta = (x, z, r, h) => { for (let i = 0; i < 4; i++){ const a = i * PI / 2 + PI / 4; w.caixa(x + Math.cos(a) * r, h, z + Math.sin(a) * r, .5, 1.7, .5, '#fff', {ry: -a}); } };
  const muro = (x, z, w, d) => { s.caixa(x, 0, z, w, H + 3, d, c); bloco(l.x + x, l.z + z, w, d, l.h + H); const n = Math.floor(Math.max(w, d) / 4); for (let i = 0; i < n; i++){ const t = (i + .5) / n - .5; s.caixa(x + (w > d ? t * w : 0), H + 3, z + (w > d ? 0 : t * d), w > d ? 2 : w, 1.4, w > d ? d : 2, cor2); } };
  muro(0, -S, S * 2, 4); muro(-S, 0, 4, S * 2); muro(S, 0, 4, S * 2); muro(-S / 2 - 4, S, S - 8, 4); muro(S / 2 + 4, S, S - 8, 4);
  const torre = (x, z, r, h, lados) => { s.cil(x, 0, z, r * 1.12, r, h + 3, c, lados || 9).cil(x, h + 3, z, r * 1.15, r * 1.15, 2, cor2, lados || 9); bloco(l.x + x, l.z + z, r * 1.9, r * 1.9, l.h + h + 2); s.cil(x, h * .62, z, r * 1.13, r * 1.13, .5, cor2, lados || 9); for (let i = 0; i < 8; i++){ const a = i / 8 * TAU; s.caixa(x + Math.cos(a) * r * 1.02, h + 5, z + Math.sin(a) * r * 1.02, 1.3, 1.3, 1.3, cor2, {ry: -a}); } fresta(x, z, r * 1.0, h * .75); };
  for (const a of [-1, 1]) for (const b of [-1, 1]) torre(a * S, b * S, 6, 17);
  torre(-9, S, 4, 15); torre(9, S, 4, 15); s.caixa(0, 10 + 3, S, 14, 4, 5, cor2);
  /* fortaleza do meio, encostada no fundo */
  s.caixa(0, 0, -18, 30, 20, 24, c).caixa(0, 20, -18, 32, 2, 26, cor2); bloco(l.x, l.z - 18, 30, 24, l.h + 19);
  if (l.id === 'rocha'){ for (const a of [-1, 1]) s.cil(a * 11, 20, -18, 5, .4, 24, c, 5); s.cil(0, 20, -22, 7, .4, 34, cor2, 5); }
  else if (l.id === 'sol') s.cil(0, 20, -18, 6, 5, 26, c, 10).bola(0, 50, -18, 7, '#e8b84a');
  else if (l.id === 'alta'){ s.cil(0, 20, -18, 9, 8, 14, c, 10).cil(0, 34, -18, 9.5, .2, 12, '#7a2f2a', 10); for (const a of [-1, 1]) s.cil(a * 12, 20, -10, 3, 2.6, 16, c, 8).cil(a * 12, 36, -10, 3.4, .1, 8, '#7a2f2a', 8); }
  else { s.cil(0, 20, -18, 8, 7, 12, c, 8).cil(0, 32, -18, 8.6, .2, 11, l.id === 'gelo' ? '#dfe8ee' : l.id === 'oeste' ? '#c89a3a' : '#4a5a72', 8); }
  s.caixa(0, 3, -5.8, 7, 8, .5, '#3a2a1e');
  for (const a of [-1, 1]) for (const b of [0, 1]) for (const c2 of [6, 12]) w.caixa(a * (6.5 + b * 5), 5 + c2, -5.95, 1.5, 3, .3, '#fff'); for (const a of [-1, 1]) for (const b of [-26, -18, -10]) w.caixa(a * 15.1, 13, b, .3, 3, 1.5, '#fff'); fresta(0, -18, l.id === 'rocha' ? 5 : 6.4, 27);
  for (let i = -3; i <= 3; i++){ s.caixa(i * 5 - .7, 0, -5.6, 1.2, 20, 1, cor2); s.caixa(i * 4.6, 22, -5.8, 2.2, 1.8, 1.6, cor2); }
  for (const [x, z, w, d] of [[-28, 14, 13, 10], [28, 14, 13, 10], [-29, -14, 11, 14], [29, -14, 11, 14]]){ s.caixa(x, 0, z, w, 8, d, '#b8a488').telhado(x, 7.8, z, w + 1.4, 4.6, d + 1.4, '#7a4632', w > d); for (const a of [-1, 1]) for (const b of [-1, 1]) s.caixa(x + a * w / 2, 0, z + b * d / 2, .5, 8, .5, '#4a3220'); bloco(l.x + x, l.z + z, w, d, l.h + 6); }
  const m = s.mesh(true, mats.pedra); m.position.set(l.x, y, l.z); grupo.add(m); poeVidros(w, l, y);
  const bs = bandeiras[l.id] = [];
  for (const [x, z, h] of [[-S, -S, 19], [S, -S, 19], [-S, S, 19], [S, S, 19], [-9, S, 17], [9, S, 17]]){
    const g = new T.Group(), mt = new T.Mesh(new T.CylinderGeometry(.14, .14, 8, 5), new T.MeshLambertMaterial({color: '#4a3a2e'})); mt.position.y = 4; g.add(mt);
    const p = new T.Mesh(new T.PlaneGeometry(4.6, 2.8, 12, 3).translate(2.3, 0, 0), new T.MeshLambertMaterial({side: T.DoubleSide})); p.castShadow = true; p.position.y = 6.4; g.add(p); g.position.set(l.x + x, l.h + h, l.z + z); grupo.add(g); bs.push(p);
  }
  l.meio = S; l.bestas = [[-S, S, 19], [S, S, 19], [-S, -S, 19], [S, -S, 19]].map(([x, z, h]) => ({x: l.x + x, z: l.z + z, y: l.h + h})); pinta(l.id, l.cast);
}
function pinta(id, lado){ for (const b of bandeiras[id]) b.material.color.set(CORES[lado].pano).lerp(new T.Color(CORES[lado].det), lado === 'negro' ? .35 : .1); }
for (const l of LUGARES) if (l.cast) castelo(l);

/* ---------- vilas, ruína e ninhos ---------- */
function casa(s, l, x, z, w, d, parede, telha, v){
  const ao = w > d, mad = '#4a3220'; s.caixa(x, 0, z, w, 6.5, d, parede).caixa(x, 0, z, w + .3, 2.7, d + .3, '#7d766c').telhado(x, 6.3, z, w + 1.5, 4.2, d + 1.5, telha, ao).caixa(x, 2, z + d / 2 + .12, 1.7, 2.9, .22, '#3a2416').caixa(x, 4.9, z + d / 2 + .1, 2.3, .25, .4, mad);
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.caixa(x + a * w / 2, 2.6, z + b * d / 2, .42, 3.8, .42, mad); for (const b of [-1, 1]) s.caixa(x, 6.1, z + b * d / 2, w + .2, .35, .4, mad).caixa(x + b * w / 2, 6.1, z, .4, .35, d + .2, mad);
  s.caixa(x + w * .28, 6.5, z - d * .2, 1.1, 5, 1.1, '#6d6660').caixa(x + w * .28, 11.3, z - d * .2, 1.4, .4, 1.4, '#4a4540');
  for (const a of [-1, 1]){ v.caixa(x + a * w * .3, 3.7, z + d / 2 + .06, 1, 1.2, .16, '#fff').caixa(x + a * w * .3, 3.7, z - d / 2 - .06, 1, 1.2, .16, '#fff').caixa(x + a * (w / 2 + .06), 3.7, z, .16, 1.2, 1, '#fff'); for (const b of [-1, 1]) s.caixa(x + a * w * .3 + b * .72, 3.6, z + d / 2 + .08, .4, 1.4, .14, telha); }
  bloco(l.x + x, l.z + z, w, d, l.h + 5);
}
for (const l of LUGARES) if (l.vila){
  const s = new Malha(), v = new Malha(), il = l.id === 'ilha';
  for (let i = 0; i < 11; i++){ const a = i / 11 * TAU + .2; if (Math.abs(Math.sin(a) - 1) < .12) continue; const r = i % 2 ? 46 : 37; casa(s, l, Math.cos(a) * r, Math.sin(a) * r, 8 + sr() * 3, 7 + sr() * 3, il ? '#8a8088' : '#d8c8a4', il ? '#3a3238' : ['#b8502a', '#9a4234', '#7a5a34'][i % 3], v); }
  s.cil(0, 1, 0, 3, 3, 2.4, '#8a8a92', 10).cil(0, 1.6, 0, 2.5, 2.5, 2, '#3a8ab0', 10); bloco(l.x, l.z, 5, 5, l.h + 1.6);
  if (il){ /* viveiro: meia cúpula de pedra */ for (let i = 0; i < 9; i++){ const a = PI * (1 + i / 8); s.caixa(Math.cos(a) * 22, 0, -62 + Math.sin(a) * 18, 7, 16, 5, '#4a4448', {ry: -a + PI / 2}); } s.bola(0, 14, -68, 18, '#3a343a', {sy: .5}); }
  else { s.cil(-14, 0, 16, 4, 3, 16, '#e0d4b8', 8).cil(-14, 16, 16, 3.6, .2, 4, '#7a3a2a', 8); for (let i = 0; i < 4; i++) s.caixa(-14, 14, 20, 1.2, 18, .3, '#f0e8d8', {rz: i * PI / 2 + .4}); bloco(l.x - 14, l.z + 16, 7, 7, l.h + 15); }
  const m = s.mesh(true, mats.obra); m.position.set(l.x, l.h - 2, l.z); grupo.add(m); poeVidros(v, l, l.h - 2);
}
{
  const l = lugar('ruina'), s = new Malha();
  for (let i = 0; i < 5; i++){ const a = i / 5 * TAU + .5, x = Math.cos(a) * 46, z = Math.sin(a) * 46, h = 24 + sr() * 26; s.cil(x, 0, z, 9, 6, h, '#3a3230', 8, {rz: (sr() - .5) * .12}).cil(x + 1, h - 1, z, 6, 3, 6, '#2a2422', 6, {rz: .5}); bloco(l.x + x, l.z + z, 15, 15, l.h + h); }
  for (let i = 0; i < 16; i++){ const a = sr() * TAU, r = 14 + sr() * 24, x = Math.cos(a) * r, z = Math.sin(a) * r; s.caixa(x, 0, z, 2 + sr() * 5, 2 + sr() * 5, 2, '#4a403c', {ry: sr() * 3}); }
  const m = s.mesh(true, mats.pedra); m.position.set(l.x, l.h - 2, l.z); grupo.add(m);
}
for (const l of LUGARES) if (l.ninho){
  const s = new Malha();
  for (let i = 0; i < 15; i++){ const a = i / 15 * TAU; if (i % 5 === 0) continue; s.poe(new T.ConeGeometry(3 + sr() * 2, 9 + sr() * 9, 5), Math.cos(a) * 30, 4, Math.sin(a) * 30, l.id === 'ninhoA' ? '#b8ccd8' : l.id === 'ninhoC' ? '#a87a4a' : '#5a5450', {rz: (sr() - .5) * .5}); }
  for (let i = 0; i < 14; i++) s.caixa((sr() - .5) * 34, 1.8, (sr() - .5) * 34, .4, .4, 2.6, '#e8e0cc', {ry: sr() * 3, rx: .2});
  const m = s.mesh(); m.position.set(l.x, l.h - 2, l.z); grupo.add(m);
}

/* ---------- árvores e pedras ---------- */
const livre = (x, z, f) => LUGARES.every(l => Math.hypot(x - l.x, z - l.z) > l.r * (f || 1.25)) && Math.hypot(x - VULC.x, z - VULC.z) > 130;
const incl = (x, z) => Math.hypot(altura(x + 4, z) - altura(x - 4, z), altura(x, z + 4) - altura(x, z - 4)) / 8;
{
  const pin = V.arvore('pinho', {tronco: '#5a4030', cores: ['#16361f', '#4c8a48'], alt: 9, r: 3, n: 49}), neve = V.arvore('pinho', {tronco: '#5a4a40', cores: ['#3a5c58', '#f4fbff'], alt: 9, r: 3, n: 49});
  const car = V.arvore('folha', {tronco: '#5f4530', cores: ['#27571c', '#86bf3c'], alt: 5.2, r: 2.9, n: 46}), pal = V.arvore('palmeira', {tronco: '#8a6a42', cores: ['#3f7a2a', '#9ac048'], alt: 6.4, r: 3.4, torta: .9, coco: true});
  const ped = new Malha().bola(0, .4, 0, 1.6, '#7d7870', {det: 0, sy: .8}).geo();
  const LISTA = {pin: [], car: [], neve: [], pal: [], ped: []}, alvo = toque ? 1500 : 3200; let n = 0;
  for (let t = 0; t < 30000 && n < alvo; t++){
    const x = entre(-1000, 1050), z = entre(-1050, 1120), h = altura(x, z); if (h < 3 || h > 80 || !livre(x, z) || incl(x, z) > .75) continue;
    const ar = Math.hypot((x - 560) / 480, (z - 700) / 400) < .85; if (ruido(x / 95 + 20, z / 95) < (ar ? .68 : .42)) continue;
    const q = sr() < .06 ? 'ped' : ar ? 'pal' : z < -440 ? 'neve' : h > 34 || sr() < .25 ? 'pin' : 'car'; LISTA[q].push([x, h, z]); n++;
  }
  const geos = {pin, car, neve, pal, ped};
  for (const q in LISTA){
    /* em quadrantes, para a câmera descartar o que não vê */
    const quad = {}; for (const a of LISTA[q]) (quad[(a[0] + M) / 660 | 0 + 8 * ((a[2] + M) / 660 | 0)] = quad[(a[0] + M) / 660 | 0 + 8 * ((a[2] + M) / 660 | 0)] || []).push(a);
    for (const k in quad){
      const l = quad[k], g = geos[q].clone(), im = new T.InstancedMesh(g, mats.cor, l.length); if (q !== 'ped') V.usaFolha(im); let cx = 0, cy = 0, cz = 0; for (const a of l){ cx += a[0]; cy += a[1]; cz += a[2]; } cx /= l.length; cy /= l.length; cz /= l.length;
      let raio = 0; l.forEach((a, i) => { const e = .8 + sr() * .9; eu.set(0, sr() * TAU, 0); mx.compose(v3.set(a[0], a[1], a[2]), qt.setFromEuler(eu), esc.set(e, e, e)); im.setMatrixAt(i, mx); raio = Math.max(raio, Math.hypot(a[0] - cx, a[1] - cy, a[2] - cz)); });
      g.boundingSphere = new T.Sphere(new T.Vector3(cx, cy, cz), raio + 14); im.castShadow = true; im.receiveShadow = true; grupo.add(im);
    }
  }
}

/* ---------- céu ---------- */
for (let i = 0; i < 34 * 5; i++) sr(); // as nuvens agora são do céu; o sorteio segue igual, para os ovos ficarem no mesmo lugar
const fumaca = new T.Group();
{ for (let i = 0; i < 14; i++){ const m = new T.Sprite(new T.SpriteMaterial({map: V.texHalo, color: '#1a1416', transparent: true, depthWrite: false})); m.userData.t = i / 14; fumaca.add(m); } fumaca.position.set(VULC.x, 92, VULC.z); grupo.add(fumaca);
  const la = new T.Mesh(new T.CircleGeometry(15, 24), V.brilha(new T.MeshBasicMaterial({color: '#ff5a14'}), 5)); la.rotation.x = -PI / 2; la.position.set(VULC.x, 97.5, VULC.z); grupo.add(la);
  const ha = new T.Sprite(new T.SpriteMaterial({map: V.texHalo, color: '#ff4a10', transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending})); ha.scale.setScalar(120); ha.position.set(VULC.x, 108, VULC.z); grupo.add(ha); }
/* capim em volta de quem joga, da cor do chão */
const capim = V.capim({altura, alto: .75, onde(x, z, h, s){ if (h < 3 || h > 78 || z < -470 + ruido(x / 80, z / 80) * 120 || Math.hypot((x - 560) / 480, (z - 700) / 400) < 1.08 || Math.hypot(x + 220, z - 330) < 112 || Math.hypot(x - VULC.x, z - VULC.z) < 142) return 0; for (const l of LUGARES){ const d = Math.hypot(x - l.x, z - l.z); if (d < l.r * (l.vila ? .28 : 1.1)) return 0; } return incl(x, z) > .7 ? 0 : .5 + ruido(x / 9, z / 9) * .9; },
  cor(c, x, z, s, q){ c.copy(chaoCor(x, z, altura(x, z), 0)).offsetHSL((s - .5) * .04, .06, .02 + s * .1); if (q > .982) c.set(s < .3 ? '#ff9ab8' : s < .6 ? '#fff2a0' : '#d8c0ff'); }}); grupo.add(capim);
function anima(t, dt){
  mar.position.y = Math.sin(t * .6) * .25;
  for (const m of fumaca.children){ m.userData.t = (m.userData.t + dt * .05) % 1; const k = m.userData.t; m.position.set(k * 60, k * 130, k * 16); m.scale.setScalar(28 + k * 90); m.material.opacity = .75 * (1 - k) * Math.min(1, k * 8); }
  for (const id in bandeiras) bandeiras[id].forEach((b, i) => { b.rotation.y = Math.sin(t * .7 + i) * .3; const P = b.geometry.attributes.position; for (let k = 0; k < P.count; k++) P.setZ(k, Math.sin(P.getX(k) * 1.6 - t * 6 + i) * .09 * P.getX(k)); P.needsUpdate = true; });
}

/* ---------- ovos escondidos ---------- */
const OVOS = [];
{ const fixos = [[VULC.x + 40, VULC.z + 30], [-620, 1070], [120, -910], [-300, 360], [470, -440], [800, 470], [-330, -850], [250, 360]]; for (const [x, z] of fixos) OVOS.push([x, z]);
  for (let t = 0; t < 4000 && OVOS.length < 20; t++){ const x = entre(-700, 900), z = entre(-900, 900); if (altura(x, z) > 5 && livre(x, z, 1.4) && incl(x, z) < .6 && OVOS.every(o => Math.hypot(o[0] - x, o[1] - z) > 190)) OVOS.push([x, z]); } }

/* ---------- mapa em imagem ---------- */
const mapa = document.createElement('canvas');
{ const N = mapa.width = mapa.height = 330, g = mapa.getContext('2d'), im = g.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){ const x = -M + (i + .5) / N * LADO, z = -M + (j + .5) / N * LADO, h = altura(x, z); if (h < .3) cor.set(h < -8 ? '#1f5674' : '#2f7596'); else { const s = (altura(x - 6, z - 6) - h) * .03; chaoCor(x, z, h, 0).offsetHSL(0, 0, lim(-s, -.16, .16)); } const k = (j * N + i) * 4; im.data[k] = cor.r * 255; im.data[k + 1] = cor.g * 255; im.data[k + 2] = cor.b * 255; im.data[k + 3] = 255; }
  g.putImageData(im, 0, 0); }

return {grupo, altura, piso, bate, LUGARES, lugar, VULC, M, LADO, Malha, mats, CORES, pinta, anima, capim, OVOS, mapa, incl, livre, lim, suave, mist};
};
