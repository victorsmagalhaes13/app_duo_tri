/* Todo Mundo Vendo — mundo 3D: materiais, personagem, cenário, partículas, câmera e física. */
(function(){
'use strict';
const S = window.Salao, V = window.TMV = {};
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const pick = a => a[Math.random() * a.length | 0];
const angDif = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
Object.assign(V, { TAU, rand, clamp, lerp, pick, angDif });

/* ===== Renderizador ===== */
const cv = V.cv = document.getElementById('c');
const leve = V.leve = S.demo || matchMedia('(pointer:coarse)').matches;
const R = V.R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
R.outputEncoding = THREE.sRGBEncoding;
R.shadowMap.enabled = !leve;
R.shadowMap.type = THREE.PCFSoftShadowMap;
const cena = V.cena = new THREE.Scene();
const cam = V.cam = new THREE.PerspectiveCamera(52, 16 / 9, .1, 420);
cena.add(new THREE.HemisphereLight(0xffffff, 0x9a7ad0, .64));
const sol = new THREE.DirectionalLight(0xfff3dc, .72);
sol.castShadow = !leve;
sol.shadow.mapSize.set(1024, 1024);
Object.assign(sol.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 });
sol.shadow.bias = -.0012; sol.shadow.normalBias = .03;
cena.add(sol, sol.target);
V.luzEm = (x, z) => { sol.position.set(x + 7, 24, z + 9); sol.target.position.set(x, 0, z); };
V.luzEm(0, 0);

/* a área livre do palco (sem o painel da tela) desloca o centro da câmera */
let desvio = [0, 0];
V.desvio = (x, y) => { desvio = [x, y]; ajusta(); };
function ajusta(){
  const w = Math.max(1, cv.clientWidth), h = Math.max(1, cv.clientHeight);
  R.setPixelRatio(Math.min(leve ? 1.5 : 2, window.devicePixelRatio || 1));
  R.setSize(w, h, false);
  cam.aspect = w / h;
  cam.fov = cam.aspect < 1 ? 66 : 52;
  if (desvio[0] || desvio[1]) cam.setViewOffset(w, h, w * desvio[0], h * desvio[1], w, h); else cam.clearViewOffset();
  cam.updateProjectionMatrix();
}
V.ajusta = ajusta;
new ResizeObserver(ajusta).observe(cv);
addEventListener('resize', ajusta);

/* ===== Materiais e geometrias ===== */
const cor = V.cor = h => new THREE.Color(h).convertSRGBToLinear();
const degrau = new THREE.DataTexture(new Uint8Array([120, 176, 226, 255]), 4, 1, THREE.LuminanceFormat);
degrau.magFilter = degrau.minFilter = THREE.LinearFilter; degrau.needsUpdate = true;
const mats = {};
V.mat = h => mats[h] || (mats[h] = new THREE.MeshToonMaterial({ color: cor(h), gradientMap: degrau }));
V.brilho = (h, op) => { const k = 'b' + h + (op || 1); return mats[k] || (mats[k] = new THREE.MeshBasicMaterial({ color: cor(h), transparent: op < 1, opacity: op || 1, depthWrite: !(op < 1) })); };
const matVert = V.matVert = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: degrau });
V.matInst = () => new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: degrau });

const geos = {};
const geo = V.geo = (k, f) => geos[k] || (geos[k] = Object.assign(f(), { fixa: true }));
const esf = V.esf = (r, n) => geo('e' + r + (n || 16), () => new THREE.SphereGeometry(r, n || 16, Math.round((n || 16) * .7)));
const cil = V.cil = (a, b, h, n) => geo('c' + [a, b, h, n], () => new THREE.CylinderGeometry(a, b, h, n || 16));
const toro = V.toro = (r, t, arco) => geo('t' + [r, t, arco], () => new THREE.TorusGeometry(r, t, 8, 24, arco || TAU));
V.rbox = (w, h, d, r) => geo('r' + [w, h, d, r], () => {
  const b = Math.min(r == null ? .12 : r, h * .45, w * .45, d * .45), x = w / 2 - b, z = d / 2 - b, q = Math.min(b * 1.5, x, z), s = new THREE.Shape();
  s.moveTo(-x + q, -z); s.lineTo(x - q, -z); s.quadraticCurveTo(x, -z, x, -z + q); s.lineTo(x, z - q); s.quadraticCurveTo(x, z, x - q, z);
  s.lineTo(-x + q, z); s.quadraticCurveTo(-x, z, -x, z - q); s.lineTo(-x, -z + q); s.quadraticCurveTo(-x, -z, -x + q, -z);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 5 });
  g.rotateX(-Math.PI / 2); g.translate(0, -h / 2 + b, 0); return g;
});
V.malha = (g, m, x, y, z, pai) => { const o = new THREE.Mesh(g, typeof m === 'string' ? V.mat(m) : m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = o.receiveShadow = !leve; if (pai) pai.add(o); return o; };

/* Junta várias peças coloridas numa malha só: [{g, c, p, r, s}] */
const funde = V.funde = pecas => {
  const pos = [], nor = [], col = [], m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const p of pecas){
    const g = p.g.index ? p.g.toNonIndexed() : p.g, a = g.attributes.position, n = g.attributes.normal, c = cor(p.c);
    e.set(...(p.r || [0, 0, 0])); q.setFromEuler(e);
    const s = p.s == null ? [1, 1, 1] : typeof p.s === 'number' ? [p.s, p.s, p.s] : p.s;
    m.compose(new THREE.Vector3(...(p.p || [0, 0, 0])), q, new THREE.Vector3(...s)); nm.getNormalMatrix(m);
    for (let i = 0; i < a.count; i++){
      v.fromBufferAttribute(a, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
      col.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
};
V.fundida = (pecas, pai) => V.malha(funde(pecas), matVert, 0, 0, 0, pai);

const texs = {};
V.tex = (k, w, h, f) => {
  if (texs[k]) return texs[k];
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return texs[k] = t;
};
V.limpa = g => { if (!g) return; g.parent && g.parent.remove(g); g.traverse(o => { if (o.geometry && !o.geometry.fixa) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); };

/* ===== Personagem ===== */
V.OP = {
  pele: ['#ffe0c7', '#f6c8a0', '#e0a877', '#c4854f', '#99602f', '#74441f', '#4f2d17'],
  corCabelo: ['#231815', '#54331f', '#90592c', '#efc053', '#d9532c', '#d8d5dd', '#ff5fae', '#37b8ff', '#8b5cff', '#30d08a'],
  cabelo: ['Curto', 'Topete', 'Longo', 'Cachos', 'Black', 'Coque', 'Rabo', 'Moicano', 'Tranças', 'Chanel', 'Careca'],
  barba: ['Sem', 'Bigode', 'Cavanhaque', 'Cheia'],
  roupa: ['Camiseta', 'Regata', 'Listrada', 'Moletom', 'Vestido', 'Macacão'],
  estampa: ['Lisa', 'Estrela', 'Coração', 'Raio', 'Flor'],
  cor: ['#ff4d6d', '#ff8a3d', '#ffd23f', '#54d66a', '#1fc8b4', '#38a3ff', '#7a5cff', '#ff6fcf', '#ffffff', '#2c2a4a'],
  acessorio: ['Nenhum', 'Óculos', 'Óculos escuros', 'Boné', 'Fone', 'Flor', 'Faixa', 'Coroa', 'Gorro', 'Chapéu']
};
const LOOK = V.LOOK = { nome: 'Você', pele: 2, corCabelo: 1, cabelo: 0, barba: 0, roupa: 0, estampa: 1, cor1: 0, cor2: 5, tenis: 8, acessorio: 0 };
V.lookOk = l => { const o = Object.assign({}, LOOK, l || {}), L = V.OP; const f = (k, a) => { o[k] = clamp(o[k] | 0, 0, a.length - 1); };
  ['pele', 'corCabelo', 'cabelo', 'barba', 'roupa', 'estampa', 'acessorio'].forEach(k => f(k, L[k])); ['cor1', 'cor2', 'tenis'].forEach(k => f(k, L.cor));
  o.nome = String(o.nome || 'Você').slice(0, 12); return o; };

function gEstrela(){ const s = new THREE.Shape(); for (let i = 0; i < 10; i++){ const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .05 : .115; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }); }
function gRaio(){ const s = new THREE.Shape(); [[.03, .13], [-.07, -.02], [-.01, -.02], [-.04, -.14], [.08, .03], [.01, .03]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](p[0], p[1])); return new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }); }
function gCoracao(){ const s = new THREE.Shape(); s.moveTo(0, -.1); s.bezierCurveTo(-.17, .01, -.1, .13, 0, .05); s.bezierCurveTo(.1, .13, .17, .01, 0, -.1); return new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }); }

function pecasCabeca(l){
  const O = V.OP, pele = O.pele[l.pele], cab = O.corCabelo[l.corCabelo], c2 = O.cor[l.cor2], P = [], bola = esf(1, 14);
  const add = (g, c, p, s, r) => P.push({ g, c, p, s, r });
  add(esf(.36, 22), pele, [0, .3, 0], [1, .96, .95]);
  for (const x of [-1, 1]){
    add(bola, pele, [x * .355, .27, 0], [.06, .085, .06]);
    add(bola, '#ffffff', [x * .13, .32, .295], [.073, .092, .05]);
    add(bola, '#2a1a2e', [x * .125, .315, .325], [.045, .064, .032]);
    add(bola, '#ffffff', [x * .125 + .016, .342, .35], [.015, .018, .012]);
    add(bola, l.cabelo === 10 ? '#4a2f20' : cab, [x * .135, .445, .29], [.072, .016, .03], [0, 0, -x * .14]);
    add(bola, '#ff8c94', [x * .215, .215, .268], [.05, .03, .022]);
  }
  add(bola, pele, [0, .245, .35], [.034, .03, .034]);
  add(toro(.075, .015, Math.PI), '#7c2033', [0, .185, .315], 1, [.18, 0, Math.PI]);
  if (l.barba === 1 || l.barba === 3) for (const x of [-1, 1]) add(bola, cab, [x * .055, .208, .332], [.068, .024, .024], [0, 0, x * .3]);
  if (l.barba === 2) add(bola, cab, [0, .06, .27], [.075, .06, .05]);
  if (l.barba === 3) add(geo('barba', () => new THREE.SphereGeometry(.373, 18, 8, 0, Math.PI, 1.98, .85)), cab, [0, .3, .002], [1, .97, .98]);
  const touca = (r, th, rx) => add(geo('touca' + r + th, () => new THREE.SphereGeometry(r, 20, 10, 0, TAU, 0, th)), cab, [0, .31, -.012], 1, [rx, 0, 0]);
  const cobre = [3, 7, 8, 9].includes(l.acessorio), k = l.cabelo;
  if (k !== 10 && k !== 7) touca(.392, 1.66, -.42);
  if (k === 0) for (const x of [-.18, -.02, .14]) add(bola, cab, [x, .56, .22], [.12, .07, .1], [0, 0, .3]);
  if (k === 1 && !cobre) for (let i = 0; i < 5; i++) add(bola, cab, [-.16 + i * .08, .65 + Math.sin(i) * .02, .17 - i * .015], [.09, .15, .13], [.5, 0, -.3]);
  if (k === 2){ add(V.rbox(.7, .72, .2, .09), cab, [0, .08, -.27]); for (const x of [-1, 1]) add(bola, cab, [x * .335, .12, -.02], [.085, .32, .13]); add(bola, cab, [-.16, .55, .22], [.18, .08, .12], [0, 0, .5]); }
  if (k === 3) for (let i = 0; i < 26; i++){ const a = i * 2.4, y = 1 - i / 25 * 1.35, r = Math.sqrt(1 - y * y), z = Math.cos(a) * r; if (z > .52 && y < .55) continue; add(bola, cab, [Math.sin(a) * r * .37, .32 + y * .34, z * .35 - .03], .125); }
  if (k === 4){ add(bola, cab, [0, .47, -.13], cobre ? [.47, .36, .42] : [.53, .5, .47]); }
  if (k === 5){ if (!cobre) add(bola, cab, [0, .77, -.05], .17); add(bola, cab, [0, .3, -.36], [.24, .2, .1]); }
  if (k === 6){ add(bola, c2, [0, .46, -.4], .075); add(bola, cab, [0, .22, -.5], [.12, .3, .12], [.35, 0, 0]); }
  if (k === 7){ if (!cobre) for (let i = 0; i < 7; i++){ const a = -1 + i * .42; add(cil(.02, .085, .3, 7), i % 2 ? cab : c2, [0, .3 + Math.cos(a) * .45, -Math.sin(a) * .42], 1, [-a, 0, 0]); } }
  if (k === 8) for (const x of [-1, 1]) for (let i = 0; i < 5; i++) add(bola, i === 4 ? c2 : cab, [x * (.35 + i * .012), .22 - i * .125, -.08], i === 4 ? .055 : .088);
  if (k === 9){ for (const x of [-1, 1]) add(bola, cab, [x * .335, .21, -.02], [.1, .23, .2]); add(bola, cab, [0, .2, -.25], [.32, .23, .17]); add(V.rbox(.5, .11, .1, .04), cab, [0, .52, .285], 1, [-.35, 0, 0]); }
  const a = l.acessorio;
  if (a === 1 || a === 2){
    for (const x of [-1, 1]){ if (a === 2) add(cil(.1, .1, .02, 16), '#20203a', [x * .135, .32, .365], [1.08, 1, .92], [Math.PI / 2, 0, 0]); add(toro(.1, .017), a === 2 ? '#ffd23f' : c2, [x * .135, .32, .37]); add(V.rbox(.02, .02, .38, .005), a === 2 ? '#ffd23f' : c2, [x * .3, .34, .19], 1, [0, -x * .32, 0]); }
    add(V.rbox(.07, .02, .02, .005), a === 2 ? '#ffd23f' : c2, [0, .335, .375]);
  }
  if (a === 3){ add(geo('bone', () => new THREE.SphereGeometry(.41, 20, 8, 0, TAU, 0, 1.45)), c2, [0, .35, -.01], 1, [-.12, 0, 0]); add(cil(.25, .25, .035, 20), c2, [0, .435, .34], [1.05, 1, 1], [.12, 0, 0]); add(bola, '#ffffff', [0, .77, -.06], .035); }
  if (a === 4){ add(toro(.41, .028, Math.PI), '#2c2a4a', [0, .32, 0]); for (const x of [-1, 1]){ add(cil(.115, .115, .09, 16), c2, [x * .4, .28, 0], 1, [0, 0, Math.PI / 2]); add(cil(.08, .08, .1, 16), '#ffffff', [x * .41, .28, 0], 1, [0, 0, Math.PI / 2]); } }
  if (a === 5){ for (let i = 0; i < 6; i++) add(bola, c2, [.29 + Math.cos(i * TAU / 6) * .075, .52 + Math.sin(i * TAU / 6) * .075, .2], [.05, .05, .035]); add(bola, '#ffd23f', [.29, .52, .225], .04); }
  if (a === 6) add(cil(.398, .39, .09, 24), c2, [0, .47, -.02], [.96, 1, .96], [-.16, 0, 0]);
  if (a === 7){ add(cil(.27, .24, .1, 16), '#ffc928', [0, .68, -.03]); for (let i = 0; i < 6; i++){ const g = i * TAU / 6; add(cil(.004, .06, .15, 6), '#ffc928', [Math.sin(g) * .24, .79, Math.cos(g) * .24 - .03]); add(bola, i % 2 ? '#ff4d8d' : '#38d0ff', [Math.sin(g) * .24, .87, Math.cos(g) * .24 - .03], .03); } }
  if (a === 8){ add(geo('gorro', () => new THREE.SphereGeometry(.415, 20, 8, 0, TAU, 0, 1.4)), c2, [0, .36, -.02], [1, 1.12, 1], [-.14, 0, 0]); add(cil(.415, .405, .11, 24), '#ffffff', [0, .43, -.03], [.98, 1, .98], [-.14, 0, 0]); add(bola, '#ffffff', [0, .85, -.08], .1); }
  if (a === 9){ add(cil(.58, .6, .035, 28), '#d79b52', [0, .5, -.03], 1, [-.1, 0, 0]); add(cil(.24, .33, .26, 20), '#d79b52', [0, .62, -.04], 1, [-.1, 0, 0]); add(cil(.335, .34, .06, 20), c2, [0, .54, -.03], 1, [-.1, 0, 0]); }
  return P;
}
function pecasCorpo(l){
  const O = V.OP, c1 = O.cor[l.cor1], c2 = O.cor[l.cor2], pele = O.pele[l.pele], bola = esf(1, 14), P = [], add = (g, c, p, s, r) => P.push({ g, c, p, s, r });
  const t = l.roupa, base = t === 5 ? c2 : c1;
  add(cil(.1, .12, .12, 12), pele, [0, 1.09, 0]);
  add(cil(.215, .265, .42, 18), base, [0, .82, 0], [1, 1, .8]);
  add(bola, base, [0, 1.02, 0], [.225, .1, .18]);
  if (t === 4) add(cil(.24, .46, .36, 20), c1, [0, .6, 0], [1, 1, .85]);
  else add(bola, c2, [0, .6, 0], [.272, .13, .222]);
  if (t === 1){ for (const x of [-1, 1]) add(bola, pele, [x * .2, 1.03, 0], [.085, .075, .11]); }
  if (t === 2) for (const y of [.72, .86, 1]) add(cil(.246 - (y - .72) * .1, .254 - (y - .72) * .1, .06, 18), '#ffffff', [0, y, 0], [1, 1, .81]);
  if (t === 3){ add(toro(.17, .07), c1, [0, 1.08, -.05], [1, .9, 1], [1.2, 0, 0]); add(V.rbox(.28, .14, .06, .03), c2, [0, .74, .2]); for (const x of [-.05, .05]) add(cil(.008, .008, .14, 6), '#ffffff', [x, .96, .185]); }
  if (t === 5){ add(V.rbox(.3, .2, .05, .03), c1, [0, .9, .18]); for (const x of [-1, 1]){ add(V.rbox(.06, .2, .05, .02), c1, [x * .12, 1.02, .16], 1, [-.25, 0, 0]); add(bola, '#ffd23f', [x * .12, .95, .215], .022); } add(cil(.262, .275, .2, 18), c1, [0, .7, 0], [1, 1, .82]); }
  if (t === 4) add(cil(.24, .245, .05, 18), c2, [0, .77, 0], [1, 1, .84]);
  const e = t === 2 ? 0 : l.estampa, ce = c1 === '#ffffff' || c1 === '#ffd23f' ? '#ff4d6d' : '#fff6d8', y = t === 5 ? .9 : .93, z = t === 5 ? .206 : .165;
  if (e === 1) add(geo('gEst', gEstrela), ce, [0, y, z], .95, [-.09, 0, 0]);
  if (e === 2) add(geo('gCor', gCoracao), ce, [0, y, z], .95, [-.09, 0, 0]);
  if (e === 3) add(geo('gRai', gRaio), ce, [0, y, z], .95, [-.09, 0, 0]);
  if (e === 4){ for (let i = 0; i < 5; i++) add(bola, ce, [Math.cos(i * TAU / 5) * .06, y + Math.sin(i * TAU / 5) * .06, z + .012], [.036, .036, .018]); add(bola, '#ff9f2e', [0, y, z + .02], [.03, .03, .02]); }
  return P;
}
const pecasBraco = (l, x) => { const O = V.OP, pele = O.pele[l.pele], t = l.roupa, longa = t === 3 || t === 2, c = t === 5 ? O.cor[l.cor2] : O.cor[l.cor1], P = [];
  P.push({ g: cil(.066, .06, .34, 10), c: longa ? c : pele, p: [0, -.18, 0] }, { g: esf(1, 14), c: pele, p: [0, -.38, 0], s: [.082, .09, .082] });
  P.push({ g: esf(1, 14), c: t === 1 ? pele : c, p: [0, -.02, 0], s: [.095, .1, .1] });
  if (!longa && t !== 1) P.push({ g: cil(.09, .1, .15, 12), c, p: [0, -.08, 0] });
  if (t === 2) P.push({ g: cil(.07, .07, .05, 10), c: '#ffffff', p: [0, -.16, 0] });
  if (x < 0) P.push({ g: cil(.066, .066, .045, 10), c: '#ffd23f', p: [0, -.29, 0] });
  return P; };
const pecasPerna = l => { const O = V.OP, saia = l.roupa === 4, c = saia ? O.pele[l.pele] : l.roupa === 5 ? O.cor[l.cor1] : O.cor[l.cor2], tn = O.cor[l.tenis];
  return [{ g: cil(.1, .082, .42, 12), c, p: [0, -.2, 0] }, { g: esf(1, 14), c: tn, p: [0, -.44, .05], s: [.108, .09, .17] }, { g: V.rbox(.2, .045, .33, .02), c: tn === '#ffffff' ? '#ff6fcf' : '#ffffff', p: [0, -.513, .05] }, { g: cil(.09, .09, .06, 12), c: '#ffffff', p: [0, -.36, 0] }]; };

const sombraG = new THREE.CircleGeometry(.42, 20); sombraG.rotateX(-Math.PI / 2); sombraG.fixa = true;
const sombraM = new THREE.MeshBasicMaterial({ color: 0x1a0838, transparent: true, opacity: .3, depthWrite: false });

V.boneco = function(look){
  const root = new THREE.Group(), giro = new THREE.Group(), corpo = new THREE.Group(), cabeca = new THREE.Group();
  root.add(giro); giro.add(corpo); corpo.add(cabeca); cabeca.position.y = 1.1;
  const braE = new THREE.Group(), braD = new THREE.Group(), perE = new THREE.Group(), perD = new THREE.Group();
  braE.position.set(.285, 1.0, 0); braD.position.set(-.285, 1.0, 0); perE.position.set(.125, .535, 0); perD.position.set(-.125, .535, 0);
  corpo.add(braE, braD, perE, perD);
  const sombra = new THREE.Mesh(sombraG, sombraM);
  const b = { root, giro, corpo, cabeca, sombra, fase: Math.random() * 9, pose: '', carga: new THREE.Group() };
  b.carga.position.y = 1.95; corpo.add(b.carga);
  let malhas = [];
  b.veste = function(l){
    malhas.forEach(m => { m.parent.remove(m); m.geometry.dispose(); });
    b.look = l;
    malhas = [[pecasCorpo(l), corpo], [pecasCabeca(l), cabeca], [pecasBraco(l, 1), braE], [pecasBraco(l, -1), braD], [pecasPerna(l), perE], [pecasPerna(l), perD]].map(([p, pai]) => V.fundida(p, pai));
  };
  b.veste(look);
  let lx = 0, lz = 0, sq = 0;
  /* v = velocidade no plano; chao = no chão; vy; abaixa; pose: vibra | triste | joga | segura | tonto | senta | fala | danca | treina */
  b.anima = function(dt, v, chao, vy, abaixa){
    const p = b.pose, k = 1 - Math.exp(-dt * 16);
    b.fase += dt * (v > .4 ? 5 + v * 1.35 : 2.2);
    const f = b.fase, co = clamp(v / 6.5, 0, 1.15), sw = Math.sin(f) * co;
    let bE = sw * 1.05, bD = -sw * 1.05, pE = -sw * .95, pD = sw * .95, zE = .16, zD = -.16, incl = co * .2, y = Math.abs(Math.cos(f)) * .07 * co, cz = 0, cx = -incl * .5, esc = 1;
    if (v < .4){ const r = Math.sin(f); y = r * .008; bE = bD = r * .05; cz = Math.sin(f * .37) * .06; }
    if (!chao){ bE = bD = -2.5; zE = .5; zD = -.5; pE = -.75; pD = .5; incl = vy > 0 ? .06 : .16; }
    if (abaixa){ esc = .62; incl = .3; zE = .7; zD = -.7; cx = -.35; }
    if (p === 'vibra'){ bE = bD = -2.85; zE = .35 + Math.sin(f * 4) * .25; zD = -zE; y = Math.abs(Math.sin(f * 3)) * .26; cz = Math.sin(f * 3) * .13; }
    if (p === 'triste'){ incl = .24; cx = .42; bE = bD = -.12; }
    if (p === 'segura'){ zE = 1.35 + Math.sin(f * 2.4) * .16; zD = -1.35 + Math.cos(f * 2.1) * .16; bE = bD = 0; }
    if (p === 'joga'){ bD = -2.9 + (b.arremesso || 0) * 3.1; bE = -.7; }
    if (p === 'pega'){ bE = bD = -2.95; zE = .1; zD = -.1; }
    if (p === 'tonto'){ cz = Math.sin(f * 5) * .35; bE = bD = -.4 + Math.sin(f * 4) * .5; incl = -.12; }
    if (p === 'aperta'){ bD = -1.45; bE = -.2; }
    if (p === 'senta'){ pE = -1.5 + Math.sin(f * .6) * .05; pD = -1.46; bE = bD = -.55; zE = .1; zD = -.1; y = -.02; }
    if (p === 'fala'){ bD = -.9 + Math.sin(f * 2.3) * .45; bE = -.35 + Math.sin(f * 1.6 + 1) * .3; cz = Math.sin(f * 1.3) * .09; }
    if (p === 'danca'){ bE = -1.6 + Math.sin(f * 3.4) * 1.2; bD = -1.6 - Math.sin(f * 3.4) * 1.2; zE = .4; zD = -.4; pE = Math.sin(f * 3.4) * .35; pD = -pE; y = Math.abs(Math.sin(f * 3.4)) * .12; cz = Math.sin(f * 3.4) * .16; }
    if (p === 'treina'){ const q = .5 + Math.sin(f * 2) * .5; bE = bD = -1.7 - q * 1.2; zE = .5 - q * .35; zD = -zE; }
    const l = (o, e, val) => { o.rotation[e] += (val - o.rotation[e]) * k; };
    l(braE, 'x', bE); l(braD, 'x', bD); l(braE, 'z', zE); l(braD, 'z', zD); l(perE, 'x', pE); l(perD, 'x', pD); l(corpo, 'x', incl); l(cabeca, 'x', cx); l(cabeca, 'z', cz);
    corpo.position.y += (y - corpo.position.y) * k;
    const alvo = esc * (chao ? 1 : 1 + clamp(Math.abs(vy) * .009, 0, .1)); sq += ((alvo - corpo.scale.y) * 260 - sq * 22) * Math.min(dt, .025);
    const sy = clamp(corpo.scale.y + sq * Math.min(dt, .025), .5, 1.25); corpo.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
  };
  b.batida = f => { sq -= f; };
  return b;
};

/* Retratos dos participantes para as telas */
const fotos = {};
V.retrato = function(look){
  const k = JSON.stringify(Object.assign({}, look, { nome: '' }));
  if (fotos[k]) return fotos[k];
  const n = 144, sc = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 10), b = V.boneco(look), rt = new THREE.WebGLRenderTarget(n, n);
  rt.texture.encoding = THREE.sRGBEncoding;
  sc.background = cor(V.OP.cor[(look.cor2 + 3) % 8]);
  sc.add(b.root, new THREE.HemisphereLight(0xffffff, 0xaa88cc, .8)); const d = new THREE.DirectionalLight(0xffffff, .6); d.position.set(1, 2, 3); sc.add(d);
  b.giro.rotation.y = .25; c.position.set(0, 1.42, 2.75); c.lookAt(0, 1.32, 0);
  R.setRenderTarget(rt); R.render(sc, c);
  const px = new Uint8Array(n * n * 4); R.readRenderTargetPixels(rt, 0, 0, n, n, px); R.setRenderTarget(null); rt.dispose(); V.limpa(b.root);
  const e = document.createElement('canvas'); e.width = e.height = n; const x = e.getContext('2d'), im = x.createImageData(n, n);
  for (let i = 0; i < n; i++) im.data.set(px.subarray((n - 1 - i) * n * 4, (n - i) * n * 4), i * n * 4);
  x.putImageData(im, 0, 0);
  return fotos[k] = e.toDataURL();
};

V.plaquinha = function(txt, c){
  const m = new THREE.SpriteMaterial({ map: V.tex('nome' + txt + c, 256, 64, (x, w, h) => {
    x.font = '800 36px "Bricolage Grotesque",system-ui,sans-serif'; const l = Math.min(w - 8, x.measureText(txt).width + 34); x.fillStyle = 'rgba(28,14,56,.72)';
    x.beginPath(); const a = (w - l) / 2; x.moveTo(a + 24, 8); x.arcTo(a + l, 8, a + l, 56, 24); x.arcTo(a + l, 56, a, 56, 24); x.arcTo(a, 56, a, 8, 24); x.arcTo(a, 8, a + l, 8, 24); x.fill();
    x.fillStyle = c || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 2, w - 34); }), transparent: true, depthWrite: false });
  const s = new THREE.Sprite(m); s.scale.set(1.5, .375, 1); s.position.y = 2.1; return s;
};

/* ===== Dronete: a câmera voadora que apresenta as provas ===== */
V.drone = function(){
  const g = new THREE.Group(), P = [], add = (ge, c, p, s, r) => P.push({ g: ge, c, p, s, r });
  add(V.rbox(1.15, .8, 1, .16), '#ffd23f', [0, 0, -.1]); add(V.rbox(1.18, .18, 1.03, .06), '#ff8a3d', [0, -.12, -.1]); add(V.rbox(.62, .5, .4, .08), '#33235e', [-.12, .02, .5]); add(V.rbox(.8, .66, .16, .06), '#4b3a86', [-.12, .02, .72]); add(V.rbox(.44, .34, .1, .04), '#8fe6ff', [-.12, .02, .78]); add(V.rbox(.2, .12, .1, .03), '#ff3048', [.42, .2, .4]); for (const z of [-.38, .06]) add(cil(.26, .26, .16, 20), '#4b3a86', [0, .5, z], 1, [0, 0, Math.PI / 2]);
  
  for (const x of [-1, 1]) add(V.rbox(.55, .1, .16, .04), '#1fc8b4', [x * .75, .12, 0], 1, [0, 0, x * .2]);
  V.fundida(P, g);
  const helices = [-1, 1].map(x => V.malha(V.rbox(.95, .03, .12, .01), '#ffd23f', x * 1.02, .27, 0, g));
  const lampada = V.malha(esf(.17, 12), new THREE.MeshBasicMaterial({ color: 0x33ff88 }), 0, -.55, .2, g);
  return { g, lampada, passo(dt, t){ helices.forEach((h, i) => { h.rotation.y += dt * (i ? 26 : -26); }); g.rotation.z = Math.sin(t * 1.7) * .07; } };
};

/* ===== Partículas ===== */
const NP = leve ? 130 : 260, partG = new THREE.BoxGeometry(.16, .16, .05), partM = new THREE.MeshBasicMaterial({ color: 0xffffff });
const partI = new THREE.InstancedMesh(partG, partM, NP); partI.frustumCulled = false; cena.add(partI);
const parts = Array.from({ length: NP }, () => ({ t: 0 })), pm = new THREE.Object3D(); let pi = 0;
for (let i = 0; i < NP; i++){ pm.scale.setScalar(0); pm.updateMatrix(); partI.setMatrixAt(i, pm.matrix); partI.setColorAt(i, new THREE.Color(1, 1, 1)); }
V.FESTA = ['#ff4d8d', '#ffd23f', '#38d0ff', '#54d66a', '#9b6bff', '#ff8a3d'];
V.solta = function(x, y, z, o){
  o = o || {}; let n = o.n || 14; if (S.fx.menosMovimento()) n = Math.ceil(n / 4);
  const cs = o.cores || V.FESTA, v = o.vel || 5;
  for (let i = 0; i < n; i++){
    const p = parts[pi], a = Math.random() * TAU, e = rand(.2, 1);
    Object.assign(p, { x, y, z, vx: Math.cos(a) * v * e * .7, vz: Math.sin(a) * v * e * .7, vy: rand(.4, 1.1) * v * (o.sobe || 1), t: 1, d: 1 / (o.vida || .9) * rand(.7, 1.3), g: o.g == null ? 13 : o.g, r: Math.random() * 6, s: (o.r || 1) * rand(.6, 1.3) });
    partI.setColorAt(pi, cor(cs[i % cs.length])); pi = (pi + 1) % NP;
  }
  partI.instanceColor.needsUpdate = true;
};
V.confete = (x, y, z, n) => V.solta(x, y, z, { n: n || 60, vel: 8, vida: 2.6, g: 6, r: 1.3 });
function passoPart(dt){
  let viu = false;
  for (let i = 0; i < NP; i++){
    const p = parts[i]; if (p.t <= 0) continue; viu = true;
    p.t -= p.d * dt; p.vy -= p.g * dt; const k = Math.exp(-dt * 1.4); p.vx *= k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += dt * 7;
    pm.position.set(p.x, p.y, p.z); pm.rotation.set(p.r, p.r * .7, 0); pm.scale.setScalar(p.t > 0 ? p.s * Math.min(1, p.t * 2) : 0); pm.updateMatrix(); partI.setMatrixAt(i, pm.matrix);
  }
  if (viu) partI.instanceMatrix.needsUpdate = true;
}

/* ===== Cenário ===== */
const ceuM = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
const ceu = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), ceuM); cena.add(ceu); cena.fog = new THREE.Fog(0xffffff, 60, 190);
V.ceu = function(cs){
  ceuM.map = V.tex('ceu' + cs.join(), 512, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, cs[0]); g.addColorStop(.36, cs[1]); g.addColorStop(.52, cs[2]); g.addColorStop(1, cs[2]); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++){ x.fillStyle = 'rgba(255,255,255,' + rand(.2, .8) + ')'; x.fillRect(Math.random() * w, Math.random() * h * .38, 1.6, 1.6); } });
  ceuM.needsUpdate = true; cena.fog.color.copy(cor(cs[2]));
};
const aguaT = V.tex('agua', 256, 256, (x, w, h) => {
  x.fillStyle = '#23c4e8'; x.fillRect(0, 0, w, h); x.lineWidth = 5; x.lineCap = 'round';
  for (let i = 0; i < 26; i++){ const a = (i * 97) % w, b = (i * 61) % h; x.strokeStyle = i % 3 ? 'rgba(255,255,255,.34)' : 'rgba(10,120,190,.35)'; for (const dx of [0, -w]) for (const dy of [0, -h]){ x.beginPath(); x.moveTo(a + dx, b + dy); x.quadraticCurveTo(a + dx + 16, b + dy - 12, a + dx + 34, b + dy); x.stroke(); } } });
aguaT.wrapS = aguaT.wrapT = THREE.RepeatWrapping; aguaT.repeat.set(34, 34);
const agua = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshBasicMaterial({ map: aguaT })); agua.rotation.x = -Math.PI / 2; cena.add(agua);
V.agua = y => { agua.visible = y != null; if (y != null) agua.position.y = y; };

let torcida = [], feixes = [];
V.arena = function(pai, o){ /* o: {raio} redonda ou {reta: comprimento}; cores */
  torcida = []; feixes = [];
  const cs = o.cores || ['#ff4d8d', '#ffd23f', '#38d0ff'], P = [], lug = [];
  if (o.reta){
    for (const x of [-1, 1]) for (let f = 0; f < 3; f++){
      P.push({ g: new THREE.BoxGeometry(3, 1.6, o.reta + 34), c: cs[f % cs.length], p: [x * (17 + f * 3), -1.6 + f * 1.7, 8 - o.reta / 2] });
      for (let z = 22; z > -o.reta - 8; z -= leve ? 2.3 : 1.45) lug.push([x * (17 + f * 3), -.35 + f * 1.7, z + rand(-.3, .3)]);
    }
    for (let z = 10; z > -o.reta - 12; z -= 24) for (const x of [-1, 1]) P.push({ g: cil(.3, .4, 15, 8), c: '#3a2470', p: [x * 14.5, 4, z] }, { g: esf(.9, 12), c: cs[(-z / 24 | 0) % 3 + 0] || cs[0], p: [x * 14.5, 11.8, z] });
  } else {
    const r = o.raio + 9;
    for (let f = 0; f < 4; f++){
      const a = r + f * 2.6; P.push({ g: new THREE.CylinderGeometry(a + 2.6, a + 2.6, 1.7, 56, 1, true), c: cs[f % cs.length], p: [0, -1.5 + f * 1.7, 0], s: [-1, 1, 1] });
      P.push({ g: new THREE.CylinderGeometry(a, a, 1.7, 56, 1, true, 0, TAU), c: cs[f % cs.length], p: [0, -1.5 + f * 1.7, 0], s: [-1, 1, 1] }, { g: new THREE.RingGeometry(a, a + 2.6, 56), c: '#4b2f8c', p: [0, -.65 + f * 1.7, 0], r: [-Math.PI / 2, 0, 0] });
      const n = Math.floor(TAU * a / (leve ? 2.5 : 1.55)); for (let i = 0; i < n; i++){ const g = i / n * TAU + f * .1; lug.push([Math.sin(g) * (a + 1.1), -.1 + f * 1.7, Math.cos(g) * (a + 1.1)]); }
    }
    for (let i = 0; i < 8; i++){ const g = (i + .5) / 8 * TAU, q = r + 11.5; P.push({ g: cil(.35, .5, 20, 8), c: '#3a2470', p: [Math.sin(g) * q, 6, Math.cos(g) * q] }, { g: esf(1.1, 12), c: cs[i % cs.length], p: [Math.sin(g) * q, 16.6, Math.cos(g) * q] }); }
  }
  const m = V.fundida(P, pai); m.castShadow = false; m.material = matVert;
  const cores = ['#ff4d6d', '#ff8a3d', '#ffd23f', '#54d66a', '#1fc8b4', '#38a3ff', '#7a5cff', '#ff6fcf', '#ffffff'], g3 = [[], [], []]; lug.forEach((l, i) => g3[i % 3].push(l));
  const gp = funde([{ g: esf(.42, 8), c: '#ffffff', p: [0, .3, 0], s: [1, 1.1, .8] }]), gc = esf(.3, 8), ob = new THREE.Object3D();
  g3.forEach((l, k) => {
    const gr = new THREE.Group(), a = new THREE.InstancedMesh(gp, V.matInst(), l.length), b = new THREE.InstancedMesh(gc, V.matInst(), l.length);
    l.forEach((p, i) => { ob.position.set(p[0], p[1], p[2]); ob.updateMatrix(); a.setMatrixAt(i, ob.matrix); a.setColorAt(i, cor(cores[(i * 7 + k * 2) % 9])); ob.position.y += 1; ob.updateMatrix(); b.setMatrixAt(i, ob.matrix); b.setColorAt(i, cor(V.OP.pele[(i * 5 + k) % 7])); });
    a.frustumCulled = b.frustumCulled = false; gr.add(a, b); pai.add(gr); torcida.push(gr);
  });
  if (!leve) for (let i = 0; i < 5; i++){
    const f = new THREE.Mesh(geo('feixe', () => { const q = new THREE.CylinderGeometry(.3, 3.4, 34, 18, 1, true); q.translate(0, -17, 0); return q; }), new THREE.MeshBasicMaterial({ color: cor(cs[i % cs.length]), transparent: true, opacity: .085, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    f.position.set((i - 2) * 9, 27, o.reta ? -i * o.reta / 5 - 8 : -14); pai.add(f); feixes.push(f);
  }
};
V.animo = 1;

/* Casa: sala colorida das telas entre as provas */
V.casa = function(){
  const g = new THREE.Group(), P = [], add = (ge, c, p, s, r) => P.push({ g: ge, c, p, s, r });
  add(cil(11, 11, .4, 48), '#6a3fc4', [0, -.2, 0]); add(cil(7.2, 7.2, .1, 48), '#ffd23f', [0, .02, 0]); add(cil(6.7, 6.7, .1, 48), '#ff5f9e', [0, .04, 0]); add(cil(4.4, 4.4, .1, 48), '#ff8fc0', [0, .06, 0]); add(cil(1.7, 1.85, .22, 36), '#ffffff', [0, .11, 0]); add(cil(1.55, 1.6, .06, 36), '#1fc8b4', [0, .2, 0]);
  const wall = ['#2fb9b0', '#37a6f0', '#7a5cff', '#37a6f0', '#2fb9b0'];
  for (let i = 0; i < 9; i++){ const a = Math.PI + (i - 4) * .36, x = Math.sin(a) * 10.4, z = Math.cos(a) * 10.4; add(V.rbox(3.9, 6.6, .4, .1), wall[i % 5], [x, 3.2, z], 1, [0, a, 0]);
    if (i % 2){ add(V.rbox(2.3, 2.6, .2, .1), '#ffffff', [x * .965, 3.6, z * .965], 1, [0, a, 0]); add(V.rbox(2, 2.3, .2, .08), ['#ffe27a', '#9be8ff'][i >> 1 & 1], [x * .955, 3.6, z * .955], 1, [0, a, 0]); }
    else { for (let k = 0; k < 3; k++) add(V.rbox(.42, 1.1 + (k + i) % 3 * .5, .2, .08), V.FESTA[(i + k * 2) % 6], [x * .96 + Math.cos(a) * (k - 1) * .62, 4, z * .96 - Math.sin(a) * (k - 1) * .62], 1, [0, a, 0]); } }
  for (let i = 0; i < 7; i++){ const a = Math.PI + (i - 3) * .36, c = V.FESTA[i % 6], x = Math.sin(a) * 8.6, z = Math.cos(a) * 8.6; add(V.rbox(2.8, .65, 1.4, .2), c, [x, .42, z], 1, [0, a, 0]); add(V.rbox(2.8, 1.25, .45, .2), c, [x * 1.09, 1.05, z * 1.09], 1, [0, a, 0]); add(V.rbox(.8, .7, .25, .12), V.FESTA[(i + 2) % 6], [x * 1.035 + .5, 1.05, z * 1.035], 1, [.2, a + .2, .2]); }
  for (const x of [-1, 1]){ add(cil(.6, .45, .9, 16), '#ffffff', [x * 8.6, .45, -.6]); for (let i = 0; i < 9; i++) add(esf(1, 14), i % 2 ? '#37c871' : '#209a5a', [x * 8.6 + Math.sin(i * .7) * .7, 1.7 + (i % 3) * .35, -.6 + Math.cos(i * .7) * .7], [.17, .85, .32], [Math.cos(i * .7) * .6, 0, -Math.sin(i * .7) * .6]); }
  for (let i = 0; i < 16; i++){ const a = Math.PI + (i - 7.5) * .2; add(esf(.17, 10), ['#fff3a8', '#ff9ecb', '#9fe9ff'][i % 3], [Math.sin(a) * 9.7, 6.1 + Math.cos(i * 1.57) * .22, Math.cos(a) * 9.7]); }
  V.fundida(P, g);
  const d = V.drone(); d.g.position.set(-2.8, 3.5, -2.6); g.add(d.g); g.drone = d;
  return g;
};

/* ===== Câmera ===== */
const C = V.C = { yaw: 0, alvo: new THREE.Vector3(), dist: 9, alt: 4.6, olho: 1.3, modo: 'segue', t: 0, treme: 0 }, tmp = new THREE.Vector3();
V.camCorta = function(){ C.corta = true; };
V.camera = function(dt, p){
  C.t += dt;
  if (C.modo === 'orbita'){ const a = C.t * .22 + .5; tmp.set(C.cx + Math.sin(a) * C.raio, C.raio * .5, C.cz + Math.cos(a) * C.raio); C.alvo.set(C.cx, .5, C.cz); }
  else if (C.modo === 'fixa'){ tmp.set(...C.pos); C.alvo.set(...C.mira); }
  else {
    const k = C.corta ? 1 : 1 - Math.exp(-dt * 11), ky = C.corta ? 1 : 1 - Math.exp(-dt * 5), q = cam.aspect < 1 ? 1.22 : 1;
    C.alvo.x += (p.x - C.alvo.x) * k; C.alvo.z += (p.z - C.alvo.z) * k; C.alvo.y += (Math.max(p.y, C.piso == null ? -1.5 : C.piso) + C.olho - C.alvo.y) * ky;
    tmp.set(C.alvo.x + Math.sin(C.yaw) * C.dist * q, C.alvo.y + C.alt * q, C.alvo.z + Math.cos(C.yaw) * C.dist * q);
  }
  cam.position.lerp(tmp, C.corta ? 1 : 1 - Math.exp(-dt * (C.modo === 'segue' ? 14 : 3.5))); C.corta = false;
  if (C.treme > .01 && !S.fx.menosMovimento()){ cam.position.x += rand(-1, 1) * C.treme; cam.position.y += rand(-1, 1) * C.treme; }
  C.treme *= Math.exp(-dt * 7);
  if (!C.olha || C.modo === 'segue') C.olha = C.alvo.clone(); else C.olha.lerp(C.alvo, 1 - Math.exp(-dt * 4));
  cam.lookAt(C.olha);
};

/* ===== Física dos participantes ===== */
const VEL = V.VEL = 6.6, G = 23, PULO = 8.5;
V.ator = function(look, o){
  const b = V.boneco(look), a = Object.assign({ b, look, nome: look.nome, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: Math.PI, ix: 0, iz: 0, chao: true, coyote: 0, quer: 0, segura: false, abaixa: false, tonto: 0, arranca: 0, recarga: 0, mult: 1, inclina: 0, vivo: true, pts: 0, sk: .6, mem: {} }, o);
  if (!a.eu){ a.placa = V.plaquinha(a.nome, '#fff'); b.root.add(a.placa); }
  else { a.seta = V.malha(cil(.17, .001, .34, 4), V.brilho('#ffd23f'), 0, 2.35, 0, b.root); a.seta.castShadow = false; }
  return a;
};
V.zera = a => Object.assign(a, { vx: 0, vy: 0, vz: 0, ix: 0, iz: 0, chao: true, quer: 0, segura: false, abaixa: false, tonto: 0, arranca: 0, recarga: 0, mult: 1, inclina: 0, vivo: true, chegou: 0, ordem: 0, pts: 0, prog: 0, travado: false, mem: {} });
V.pular = a => { a.quer = .14; };
V.arrancar = a => { if (a.recarga > 0 || a.tonto > 0) return false; const s = Math.hypot(a.ix, a.iz), dx = s > .2 ? a.ix / s : Math.sin(a.yaw), dz = s > .2 ? a.iz / s : Math.cos(a.yaw); a.vx = dx * 13; a.vz = dz * 13; a.arranca = .2; a.recarga = 1.8; if (a.eu){ S.sfx('whoosh', .8); } V.solta(a.x, a.y + .3, a.z, { n: 6, cores: ['#ffffff'], vel: 2, vida: .4, g: 1 }); return true; };
V.empurra = (a, vx, vy, vz, tonto) => { a.vx = vx; a.vy = vy; a.vz = vz; a.chao = false; a.tonto = Math.max(a.tonto, tonto || .5); if (a.eu){ C.treme = .22; S.sfx('hurt'); S.fx.vibrar(60); } };
V.move = function(a, dt, pr){
  a.recarga -= dt; a.arranca -= dt; a.quer -= dt; a.tonto -= dt; a.coyote = a.chao ? .1 : a.coyote - dt;
  let ix = a.ix, iz = a.iz; const m = Math.hypot(ix, iz); if (m > 1){ ix /= m; iz /= m; }
  if (a.tonto > 0){ ix = iz = 0; }
  if (a.arranca <= 0){
    const v = VEL * a.mult * (a.abaixa && a.chao ? .42 : 1), ac = (a.chao ? (a.tonto > 0 ? 14 : pr.gelo && pr.gelo(a) ? 9 : 58) : (a.tonto > 0 ? 2 : 26)) * dt, dx = ix * v - a.vx, dz = iz * v - a.vz, d = Math.hypot(dx, dz);
    if (d <= ac){ a.vx += dx; a.vz += dz; } else { a.vx += dx / d * ac; a.vz += dz / d * ac; }
  }
  if (a.quer > 0 && a.coyote > 0 && a.tonto <= 0){ a.vy = PULO; a.chao = false; a.quer = a.coyote = 0; a.b.batida(-1.4); if (a.eu) S.sfx('jump'); }
  if (!a.segura && a.vy > 4 && !a.chao && a.tonto <= 0 && a.eu) a.vy -= 26 * dt;
  a.vy -= G * dt;
  a.x += a.vx * dt; a.z += a.vz * dt; const y0 = a.y; a.y += a.vy * dt;
  if (pr.colide) pr.colide(a, dt);
  const h = pr.chao(a.x, a.z, y0, a);
  if (h != null && a.vy <= 0 && y0 >= h - .4 && a.y <= h){
    if (!a.chao && a.vy < -5){ a.b.batida(1.7); V.solta(a.x, h + .1, a.z, { n: 4, cores: ['#ffffff'], vel: 1.8, vida: .35, g: 2, r: .7 }); if (a.eu) S.sfx('step'); }
    a.y = h; a.vy = 0; a.chao = true;
  } else a.chao = false;
};
V.separa = function(as){
  for (let i = 0; i < as.length; i++) for (let j = i + 1; j < as.length; j++){
    const a = as[i], b = as[j]; if (!a.vivo || !b.vivo || Math.abs(a.y - b.y) > 1.2) continue;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= .72 || d < 1e-4) continue;
    const k = (.72 - d) / d * .28; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k;
    for (const [p, q, s] of [[a, b, 1], [b, a, -1]]) if (p.arranca > 0 && q.tonto <= 0){ p.arranca = 0; V.empurra(q, dx / d * s * 7, 3, dz / d * s * 7, .5); q.levou = p; if (p.eu) S.sfx('stomp'); }
  }
};
V.pinta = function(a, dt, pr){
  const b = a.b, v = Math.hypot(a.vx, a.vz);
  if (a.fixaYaw != null) a.yaw += angDif(a.yaw, a.fixaYaw) * (1 - Math.exp(-dt * 12));
  else if (v > .5 && a.tonto <= 0) a.yaw += angDif(a.yaw, Math.atan2(a.vx, a.vz)) * (1 - Math.exp(-dt * 14));
  b.root.position.set(a.x, a.y, a.z); b.giro.rotation.y = a.yaw; b.root.rotation.z = -a.inclina;
  const pose = b.pose; if (a.tonto > .05 && !pose) b.pose = 'tonto';
  b.anima(dt, v, a.chao, a.vy, a.abaixa && a.chao); b.pose = pose;
  if (a.seta){ a.seta.position.y = 2.4 + Math.sin(C.t * 5) * .09 + b.carga.children.length * .5; a.seta.rotation.y += dt * 3; }
  if (a.placa) a.placa.position.y = 2.1 + b.carga.children.length * .5;
  const h = pr && pr.chao ? pr.chao(a.x, a.z, a.y + .1, a) : 0;
  b.sombra.visible = h != null && b.root.visible; if (h != null){ b.sombra.position.set(a.x, h + .025, a.z); const s = clamp(1 - (a.y - h) * .16, .45, 1); b.sombra.scale.set(s, 1, s); }
};
V.mundo = function(dt){
  passoPart(dt); aguaT.offset.x += dt * .025; aguaT.offset.y += dt * .014;
  ceu.position.copy(cam.position); agua.position.x = Math.round(cam.position.x / 12.353) * 12.353; agua.position.z = Math.round(cam.position.z / 12.353) * 12.353;
  torcida.forEach((g, i) => { g.position.y = Math.abs(Math.sin(C.t * (3.2 + V.animo) + i * 1.1)) * .22 * V.animo; });
  feixes.forEach((f, i) => { f.rotation.set(Math.sin(C.t * .6 + i) * .35, 0, Math.cos(C.t * .5 + i * 1.7) * .45); });
};
V.desenha = () => R.render(cena, cam);
})();
