/* Terras do Anel — jogo: herói, inimigos, missões, interface. O mundo vem de mundo.js e os textos de historia.js. */
(function(){
'use strict';
const S = Salao, fx = S.fx, T = window.THREE, $ = id => document.getElementById(id), K = 'terras-do-anel:';
const cv = $('c'), ov2 = $('marcas'), g2 = ov2.getContext('2d'), st = $('stage');
function caixaSimples(t, p){ $('cx').innerHTML = `<h2>${t}</h2><p>${p}</p>`; }
if (!T){ caixaSimples('Não deu para carregar o 3D', 'Recarregue a página com internet ligada.'); return; }
const toque = window.matchMedia('(pointer: coarse)').matches;
let renderer;
try { renderer = new T.WebGLRenderer({canvas: cv, antialias: false, powerPreference: 'high-performance'}); }
catch(e){ caixaSimples('Seu navegador não abre jogos em 3D', 'Ative a aceleração de vídeo ou tente outro navegador.'); return; }
const V = S.visual3d(T, renderer, {leve: toque, raio: 60, chao: '#56653a', sat: 1.16, nubla: .54, pal: {dia: ['#2068c4', '#c0e0f0'], tarde: ['#3e4690', '#ffa060']}});
if (toque) st.classList.add('toque');

const PI = Math.PI, TAU = PI * 2;
const lim = (v, a, b) => v < a ? a : v > b ? b : v, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), distP = (a, x, z) => Math.hypot(a.x - x, a.z - z);
const angDif = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const rnd = (a, b) => a + Math.random() * (b - a), ri = n => Math.floor(Math.random() * n);
const num = n => Math.floor(n).toLocaleString('pt-BR');

const W = criaMundo(T, toque, V), H = window.HISTORIA, {altura, lugar, LUGARES, ACAMPS, FAROIS, VULC, FIM, OLHO, Malha, matCor, M} = W;
const cena = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, .25, 1000);
cena.fog = new T.Fog('#c4def0', 120, toque ? 360 : 600); cena.add(W.grupo); V.monta(cena, cam, W.sol, W.hemi);

/* ---------- estado salvo ---------- */
const NOVO = () => ({v: 1, x: -396, z: 322, hora: 9, vida: 100, xp: 0, nivel: 1, moedas: 20, pocoes: 2, flechas: 15, espada: 0, arco: 0, armadura: 0, anel: false, corr: 0, mis: 0, passo: 0, lado: {}, vistos: ['vale'], farois: [], folhas: [], acamps: [], comp: null, comps: [], fim: false, gloria: 0, dif: 1});
let J = S.store.get(K + 'jogo', null), temSalvo = !!(J && J.v === 1); if (!temSalvo) J = NOVO(); else J = Object.assign(NOVO(), J);
W.setAcesos(id => J.farois.includes(id));
const vidaMax = () => 100 + (J.nivel - 1) * 12, folMax = () => 100 + (J.nivel - 1) * 4;
const precisa = n => Math.floor(90 * Math.pow(n, 1.35));
const danoEsp = () => 15 + J.espada * 7 + J.nivel * 2, danoArco = () => 20 + J.arco * 8 + J.nivel * 2;
const LIM_FOLHAS = 30;
function salva(){ if (!iniciado) return; J.x = p.x; J.z = p.z; J.hora = hora; J.vida = Math.max(1, p.vida); J.corr = p.corr; S.store.set(K + 'jogo', J); placar(); }
function placar(){ const r = Math.max(S.store.get(K + 'recorde', 0), J.gloria); if (r > S.store.get(K + 'recorde', 0)) S.store.set(K + 'recorde', r); $('sMis').textContent = Math.min(J.mis, H.missoes.length) + '/' + H.missoes.length; $('sRec').textContent = num(r); $('sFol').textContent = J.folhas.length + '/' + LIM_FOLHAS; $('sVit').textContent = S.store.get(K + 'vitorias', 0); }

/* ---------- bonecos ---------- */
function peca(m, x, y, z, pai){ const o = new T.Mesh(m.geo(), matCor); o.castShadow = true; o.position.set(x, y, z); pai.add(o); return o; }
const pecaG = (geo, x, y, z, pai, mat) => { const o = new T.Mesh(geo, mat || V.matGente); o.castShadow = o.receiveShadow = !toque; o.position.set(x, y, z); pai.add(o); return o; };
function boneco(o){
  const g = new T.Group(), c = new T.Group(); g.add(c); const pele = o.pele || '#e0b48c', rp = o.roupa || '#5a6a4a', cl = o.calca || '#4a3a2c', lg = o.largo || 1;
  const f = {pele, roupa: rp, calca: cl, largo: lg, metal: o.metal || undefined, saia: o.saia, olho: o.olho, cabelo: o.cabelo, longo: !!(o.cabelo && o.saia), barba: o.barba, barbao: !!(o.barba && o.saia), orelha: o.orelha, chapeu: o.chapeu, elmo: o.elmo || undefined, coroa: o.coroa, chifre: o.chifre, capuz: o.capuz, vazio: o.vazio, bota: o.bota, gola: o.metal ? undefined : '#2e261c'}, G = V.gente;
  const tr = pecaG(G.tronco(f), 0, .82, 0, c), cb = pecaG(G.cabeca(f), 0, 1.52, 0, c), bg = G.braco(f), pg = G.perna(f);
  const be = pecaG(bg, .355 * lg, 1.42, 0, c), bd = pecaG(bg, -.355 * lg, 1.42, 0, c), pe = pecaG(pg, .13 * lg, .84, 0, c), pd = pecaG(pg, -.13 * lg, .84, 0, c);
  let capa = null; if (o.capa){ capa = pecaG(G.capa({capa: o.capa, largo: lg}), 0, 1.46, -.2 * lg, c); capa.rotation.x = .12; }
  if (o.arma){ const w = pecaG(ARMAS[o.arma](new V.Corpo(), o).geo(), 0, -.66, .06, bd, o.arma === 'chicote' ? matFogo : null); w.rotation.x = PI / 2 - .25; g.userData.arma = w; }
  if (o.escudo) pecaG(new V.Corpo().bola(0, 0, 0, .05, .4, .32, o.escudo).bola(-.012, 0, 0, .045, .43, .35, '#a8a298', {br: .92}).bola(.05, 0, 0, .05, .1, .1, '#d8b050', {br: 1}).geo(), .14, -.42, .06, be);
  let arco = null; if (o.arco){ arco = pecaG(new V.Corpo().tubo([[0, -.62, -.12, .012], [0, -.42, .1, .024], [0, 0, .2, .032], [0, .42, .1, .024], [0, .62, -.12, .012]], '#7a4520').tubo([[0, -.61, -.12, .006], [0, .61, -.12, .006]], '#efe6d0', {seg: 4, n: 1}).geo(), 0, -.64, .05, be); arco.visible = o.arco === 2; }
  g.scale.setScalar(o.esc || 1); cena.add(g);
  return {g, c, tr, cb, be, bd, pe, pd, capa, arco, f: 0, tipo: 'h'};
}
const matFogo = V.brilha(new T.MeshBasicMaterial({vertexColors: true}), 5);
const cabo = (a, h) => a.torno([[.03, 0], [.036, h * .3], [.03, h * .65], [.034, h]], '#4a2a18').bola(0, -.02, 0, .05, .05, .05, '#d8a83a', {br: 1});
const ARMAS = {
  espada: (a, o) => cabo(a, .2).bola(0, .235, 0, .19, .028, .045, '#d8a83a', {br: 1}).poe(new T.CylinderGeometry(.045, .062, .82, 4), 0, .66, 0, o.lamina || '#eef4fa', {sz: .24, br: 1}).cone(0, 1.14, 0, .045, .16, o.lamina || '#eef4fa', {sz: .24, br: 1}),
  cutelo: a => cabo(a, .26).poe(new T.CylinderGeometry(.13, .06, .7, 4), .04, .6, 0, '#8a8680', {sz: .16, br: .95}).cone(.1, 1.02, 0, .13, .2, '#8a8680', {sz: .16, rz: -.3, br: .95}),
  machado: a => a.tubo([[0, -.15, 0, .035], [.02, .4, 0, .03], [0, .98, 0, .035]], '#5a3a22').poe(new T.CylinderGeometry(.24, .24, .05, 20, 1, false, PI * .15, PI * .7), .02, .74, 0, '#c8d0d8', {rx: PI / 2, br: .95}).poe(new T.CylinderGeometry(.2, .2, .05, 20, 1, false, PI * 1.15, PI * .7), -.02, .74, 0, '#a8b0b8', {rx: PI / 2, br: .95}).cone(0, 1.08, 0, .035, .2, '#c8d0d8', {br: .95}),
  clava: a => { a.torno([[.03, -.15], [.05, .2], [.1, .6], [.17, .95], [.15, 1.12], [.02, 1.2]], '#5a4028'); for (let i = 0; i < 9; i++){ const q = i * 2.4, y = .72 + i * .045; a.cone(Math.cos(q) * .17, y, Math.sin(q) * .17, .03, .14, '#b8b4ac', {rz: -Math.cos(q) * 1.5, rx: Math.sin(q) * 1.5, br: .9}); } return a; },
  cajado: a => a.tubo([[0, -.7, 0, .028], [.02, .2, .01, .034], [-.02, .9, 0, .036], [.09, 1.14, 0, .04], [.1, 1.36, 0, .03], [-.03, 1.44, 0, .012]], '#8a6a48').bola(0, 1.26, 0, .085, .085, .085, '#e8f6ff', {br: .6}),
  lanca: a => a.tubo([[0, -.7, 0, .024], [0, 1.5, 0, .024]], '#6a4a30').cone(0, 1.68, 0, .075, .4, '#e4ecf4', {sz: .35, br: 1}),
  chicote: a => a.tubo([[0, 0, 0, .06], [0, .8, .1, .07], [.1, 1.6, -.1, .05], [-.1, 2.6, .1, .015]], '#ff7a1a'),
};
function quadrupede(o){ // lobo e cavalo
  const g = new T.Group(), c = new T.Group(); g.add(c); const k = o.cor, C = V.Corpo, esc = '#' + new T.Color(k).multiplyScalar(.6).getHexString(), cla = '#' + new T.Color(k).lerp(new T.Color('#ffffff'), .16).getHexString(), t = new C(), kb = new C(), r = new C(), pg = new C(), cv = o.cavalo;
  if (cv){ t.torno([[.02, -.78], [.24, -.66], [.3, -.42], [.26, -.02], [.3, .36], [.24, .6], [.06, .74]], k, {rx: PI / 2, y: .24, sz: 1.08}).bola(.1, .22, -.5, .2, .3, .28, k).bola(-.1, .22, -.5, .2, .3, .28, k).bola(0, .5, .02, .29, .1, .32, '#6a3a22').bola(0, .6, -.24, .22, .1, .06, '#4a2616').bola(0, .6, .24, .08, .1, .06, '#4a2616').tubo([[.31, .3, .04, .05], [0, .56, .04, .055], [-.31, .3, .04, .05]], '#3a1e12');
    kb.tubo([[0, -.24, -.06, .22], [0, .16, .12, .17], [0, .5, .26, .13], [0, .62, .34, .12]], k).bola(0, .58, .42, .125, .14, .2, k, {rx: .5}).bola(0, .44, .66, .085, .09, .19, k, {rx: .6}).bola(0, .37, .79, .078, .075, .07, esc); for (const s of [-1, 1]) kb.cone(s * .07, .78, .34, .04, .17, k, {rz: -s * .2}).bola(s * .105, .6, .5, .02, .026, .03, '#140c08', {br: .5}).tubo([[s * .09, .4, .74, .01], [s * .15, .3, .4, .01], [s * .2, .2, -.1, .01]], '#3a1e12', {seg: 4}); for (let i = 0; i < 9; i++) kb.bola(i % 2 * .05 - .025, .7 - i * .1, .2 - i * .055, .045, .12, .11, o.crina, {rx: .5}); kb.bola(0, .74, .48, .04, .05, .12, o.crina, {rx: .7});
    r.tubo([[0, 0, 0, .05], [0, -.12, -.12, .09], [0, -.45, -.14, .08], [0, -.8, -.1, .015]], o.crina); pg.tubo([[0, .06, 0, .15], [0, -.22, .02, .095], [0, -.42, .03, .066], [0, -.68, 0, .046], [0, -.76, .02, .055]], k).torno([[.062, -.84], [.055, -.76], [.03, -.75]], '#1c130e', {z: .02}); }
  else { t.torno([[.02, -.68], [.17, -.56], [.2, -.3], [.19, 0], [.27, .34], [.24, .56], [.05, .72]], k, {rx: PI / 2, y: .26, sz: 1.12}).bola(0, .3, .38, .28, .3, .3, cla).bola(.09, .2, -.46, .13, .24, .2, k).bola(-.09, .2, -.46, .13, .24, .2, k); for (let i = 0; i < 7; i++) t.cone(Math.sin(i * 2) * .05, .54, .42 - i * .12, .07, .2, esc, {rx: -1.1});
    kb.bola(0, .02, -.02, .22, .22, .26, cla).bola(0, .14, .18, .165, .155, .19, k).bola(0, .07, .42, .085, .075, .19, k).bola(0, .1, .6, .035, .03, .035, '#0e0a0a').bola(0, .0, .4, .06, .03, .15, esc); for (const s of [-1, 1]) kb.cone(s * .1, .33, .1, .055, .2, esc, {rz: -s * .15}).bola(s * .078, .18, .33, .026, .02, .02, o.olho || '#ffd23f').cone(s * .045, .0, .52, .012, .06, '#fff', {rx: PI}); r.tubo([[0, 0, 0, .05], [0, -.18, 0, .1], [0, -.42, .02, .09], [0, -.62, .04, .01]], k); pg.tubo([[0, .06, 0, .13], [0, -.24, .03, .08], [0, -.44, -.04, .048], [0, -.72, .02, .042], [0, -.79, .06, .05]], k).bola(0, -.81, .08, .055, .035, .09, esc); }
  const tr = pecaG(t.geo(), 0, .78, 0, c), cb = pecaG(kb.geo(), 0, cv ? 1.14 : 1.02, .56, c), pGe = pg.geo(), pn = (x, z) => pecaG(pGe, x, .84, z, c);
  const ps = [pn(.15, .5), pn(-.15, .5), pn(.15, -.5), pn(-.15, -.5)]; pecaG(r.geo(), 0, 1.2, -.66, c).rotation.x = cv ? .35 : 1.1;
  g.scale.setScalar(o.esc); cena.add(g); return {g, c, tr, cb, ps, f: 0, tipo: 'q'};
}
function aranhaM(o){
  const g = new T.Group(), c = new T.Group(); g.add(c); const C = V.Corpo, mc = o.marca || '#a02a2a', t = new C().bola(0, .1, -.75, .62, .56, .76, o.cor).bola(0, -.02, .16, .38, .3, .42, o.cor).bola(0, 0, .48, .24, .2, .22, o.cor); for (let i = 0; i < 4; i++) t.bola(0, .62 - i * .06, -.5 - i * .2, .16 - i * .025, .04, .07, mc).bola((i % 2 ? 1 : -1) * .3, .5, -.6 - i * .1, .07, .06, .07, mc);
  for (const [x, y, r] of [[-.13, .1, .07], [.13, .1, .07], [-.06, .17, .045], [.06, .17, .045], [-.19, .16, .035], [.19, .16, .035]]) t.bola(x, y, .64, r, r, r, '#ff2a1a', {br: .5}); for (const s of [-1, 1]) t.tubo([[s * .09, -.08, .62, .055], [s * .12, -.26, .74, .04], [s * .05, -.4, .68, .006]], '#140c0c'); for (let i = 0; i < 26; i++){ const a = i * 2.4, y = 1 - i / 13, q = Math.sqrt(Math.max(0, 1 - y * y)); t.cone(Math.cos(a) * q * .62, .1 + y * .5, -.75 + Math.sin(a) * q * .74, .016, .16, '#5a4a52', {rz: -Math.cos(a) * q * 1.4, rx: Math.sin(a) * q * 1.4}); }
  const tr = pecaG(t.geo(), 0, .8, 0, c), ps = [], perna = s => new C().tubo([[0, 0, 0, .075], [s * .5, .42, 0, .062], [s * .92, .46, 0, .05], [s * 1.12, -.2, 0, .036], [s * 1.24, -.82, 0, .008]], o.cor).bola(s * .92, .46, 0, .07, .065, .065, mc).geo(), ge = perna(1), gd = perna(-1); for (const s of [-1, 1]) for (let i = 0; i < 4; i++){ const l = pecaG(s > 0 ? ge : gd, s * .2, .8, .35 - i * .28, c); l.rotation.y = s * (i - 1.5) * .32; ps.push(l); }
  g.scale.setScalar(o.esc); cena.add(g); return {g, c, tr, ps, f: 0, tipo: 'a'};
}
function anima(b, v, dt){
  b.f += v * dt * (b.tipo === 'q' ? 1.5 : 1.9) / Math.max(.6, b.g.scale.x * .8); const s = Math.sin(b.f), a = Math.min(1, v / 5);
  if (b.tipo === 'h'){ b.pe.rotation.x = s * a * .85; b.pd.rotation.x = -s * a * .85; b.be.rotation.x = -s * a * .7; b.bd.rotation.x = s * a * .7; b.be.rotation.z = .08; b.bd.rotation.z = -.08; b.c.position.y = Math.abs(s) * a * .06; b.c.rotation.x = a * .08; b.tr.rotation.y = 0; if (b.capa) b.capa.rotation.x = .12 + a * .5 + Math.sin(b.f * .7) * .06 * a; }
  else if (b.tipo === 'q'){ b.ps[0].rotation.x = s * a * .9; b.ps[1].rotation.x = Math.sin(b.f + .8) * a * .9; b.ps[2].rotation.x = -s * a * .9; b.ps[3].rotation.x = -Math.sin(b.f + .8) * a * .9; b.c.position.y = Math.abs(Math.cos(b.f)) * a * .12; if (b.cb) b.cb.rotation.x = Math.sin(b.f * 2) * a * .06; }
  else b.ps.forEach((l, i) => { l.rotation.z = Math.sin(b.f * 2 + i * 1.7) * .22 * a; });
}
function tira(b){ cena.remove(b.g); b.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }

/* ---------- herói ---------- */
const p = {x: J.x, y: 0, z: J.z, vy: 0, vx: 0, vz: 0, a: 0, v: 0, chao: true, vida: Math.min(J.vida, vidaMax()), fol: 100, corr: J.corr || 0, inv: 0, rola: 0, atq: 0, combo: 0, bateu: false, espera: 0, bloq: 0, mira: false, carga: 0, dor: 0, anel: false, mont: false, vivo: true, tMorte: 0};
let B = null;
function vesteHeroi(){ if (B) tira(B); B = boneco({roupa: '#6f7d4a', calca: '#6a4f36', cabelo: '#6a4426', capa: J.armadura > 1 ? '#2f4a7a' : '#3f6a3f', metal: [null, '#a08a5a', '#b8c0c8', '#e8f0ff'][J.armadura], arma: 'espada', lamina: ['#cfd6dc', '#dfe8f0', '#9fe0ff', '#b8fff0'][Math.min(3, J.espada)], escudo: '#5a4630', arco: 1, esc: .92}); }
vesteHeroi();
const cavalo = {b: quadrupede({esc: 1.25, cor: '#8a5a36', crina: '#2e1e14', cavalo: true}), x: p.x + 8, z: p.z + 6, a: 0, vf: 0, vem: false};

/* ---------- inimigos ---------- */
const TIPOS = {
  orc: {n: 'Orc', hp: 46, d: 9, v: 4.5, alc: 2.1, xp: 14, m: [3, 8], f: () => boneco({pele: '#6f8a4a', roupa: '#4a3a30', calca: '#3a2e28', metal: ri(2) ? '#5a5652' : null, elmo: ri(2) ? '#4a4642' : null, arma: 'cutelo', olho: '#ffd23f', largo: 1.15, orelha: true})},
  arq: {n: 'Orc arqueiro', hp: 34, d: 9, v: 4.2, alc: 20, xp: 15, m: [3, 8], tiro: true, f: () => boneco({pele: '#7f8a4a', roupa: '#5a4a38', capuz: '#4a3c2e', vazio: '#7f8a4a', arco: 2, olho: '#ffd23f'})},
  bruto: {n: 'Capitão orc', hp: 120, d: 16, v: 4.2, alc: 2.4, xp: 40, m: [12, 24], f: () => boneco({pele: '#4a5a3a', roupa: '#2e2620', metal: '#3a3636', elmo: '#2e2a2a', arma: 'machado', escudo: '#4a2a22', olho: '#ff5a2a', largo: 1.35, esc: 1.15, orelha: true})},
  lobo: {n: 'Lobo selvagem', hp: 36, d: 8, v: 8, alc: 1.9, xp: 12, m: [0, 3], r: .7, f: () => quadrupede({esc: 1, cor: ['#5a554e', '#47423e', '#6a6258'][ri(3)]})},
  troll: {n: 'Troll', hp: 260, d: 26, v: 3.4, alc: 3.4, xp: 90, m: [25, 45], r: 1.3, lento: true, f: () => boneco({pele: '#8a9088', roupa: '#7a807a', calca: '#5a4a3a', arma: 'clava', olho: '#201810', largo: 1.6, esc: 2.1, orelha: true})},
  aranha: {n: 'Aranha', hp: 48, d: 10, v: 6, alc: 2.2, xp: 16, m: [0, 4], r: 1, f: () => aranhaM({esc: 1.05, cor: '#2e2a30'})},
  espectro: {n: 'Espectro', hp: 110, d: 15, v: 5.2, alc: 2.4, xp: 55, m: [0, 0], sente: true, f: () => boneco({pele: '#101014', roupa: '#16161c', calca: '#101014', capuz: '#0c0c12', vazio: '#050508', olho: '#d8f0ff', saia: true, capa: '#0c0c12', arma: 'espada', lamina: '#9fc6d8', esc: 1.15})},
  rainha: {n: 'Laracna-Mãe, a Rainha das Teias', hp: 560, d: 22, v: 5, alc: 4.2, xp: 220, m: [80, 100], r: 2.2, chefe: true, f: () => aranhaM({esc: 2.7, cor: '#1e1a22', marca: '#b8d02a'})},
  demonio: {n: 'Demônio de Fogo', hp: 720, d: 24, v: 4.2, alc: 4.6, xp: 300, m: [100, 130], r: 1.6, chefe: true, f: () => boneco({pele: '#3a1a12', roupa: '#2a120c', calca: '#1e0e0a', chifre: true, olho: '#ffb02a', arma: 'chicote', capa: '#1a0c0a', largo: 1.5, esc: 2.5})},
  mago: {n: 'Saurion, o mago traidor', hp: 420, d: 18, v: 4.4, alc: 17, xp: 200, m: [70, 90], tiro: true, magia: true, chefe: true, f: () => boneco({pele: '#d8c0a0', roupa: '#e8e8ec', saia: true, barba: '#f4f4f4', cabelo: '#f4f4f4', arma: 'cajado', capa: '#d0d0d8', esc: 1.1})},
  rei: {n: 'O Rei dos Espectros', hp: 950, d: 26, v: 5, alc: 3.4, xp: 500, m: [0, 0], r: .9, sente: true, chefe: true, f: () => boneco({pele: '#101014', roupa: '#121218', calca: '#101014', capuz: '#08080c', vazio: '#020204', olho: '#ff5a2a', saia: true, capa: '#08080c', coroa: true, metal: '#3a3e48', arma: 'espada', lamina: '#ff8a5a', esc: 1.6})},
};
TIPOS.rainha.n = 'A Rainha das Teias';
const inis = [];
function nasce(tipo, x, z, o){
  const t = TIPOS[tipo], q = {x, z}; W.colide(q, t.r || .5, altura(x, z)); const hp = t.hp * (1 + (J.nivel - 1) * .045) * [.75, 1, 1.35][J.dif];
  const e = Object.assign({tipo, T: t, x: q.x, z: q.z, y: altura(q.x, q.z), cx: q.x, cz: q.z, a: rnd(0, TAU), hp, max: hp, est: 'calmo', t: rnd(0, 3), b: t.f(), v: 0, vista: 0, emp: 0, ex: 0, ez: 0, esp: 3, vivo: true}, o || {});
  e.b.g.position.set(e.x, e.y, e.z); inis.push(e); return e;
}
function some(e){ const i = inis.indexOf(e); if (i >= 0) inis.splice(i, 1); tira(e.b); }
const projs = [], gFl = new Malha().caixa(0, 0, 0, .04, .04, .9, '#8a6a48').caixa(0, 0, .46, .07, .07, .12, '#c8ccd0').caixa(0, 0, -.42, .14, .02, .16, '#e8e0d0').geo(), gMag = new T.SphereGeometry(.28, 8, 6), matMag = V.brilha(new T.MeshBasicMaterial({color: '#7ac8ff'}), 5);
function atira(x, y, z, vx, vy, vz, o){ const m = new T.Mesh(o.magia ? gMag : gFl, o.magia ? matMag : matCor); m.position.set(x, y, z); cena.add(m); projs.push(Object.assign({x, y, z, vx, vy, vz, m, t: 3}, o)); }

/* partículas 3D */
const NP = 180, part = [], mPart = new T.InstancedMesh(new T.PlaneGeometry(.5, .5), V.matHalo('#fff', 2.4), NP), ob = new T.Object3D(), cor = new T.Color(); mPart.frustumCulled = false; cena.add(mPart);
for (let i = 0; i < NP; i++){ mPart.setColorAt(i, cor.set('#fff')); ob.scale.setScalar(.001); ob.updateMatrix(); mPart.setMatrixAt(i, ob.matrix); }
function solta(x, y, z, n, c, vel, sobe){ if (fx.menosMovimento()) n = Math.min(n, 3); for (let i = 0; i < n && part.length < NP; i++){ const a = rnd(0, TAU), v = rnd(.3, 1) * (vel || 3); part.push({x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(.5, 1.4) * (sobe || 3), t: rnd(.4, .9), c, s: rnd(.6, 1.5)}); } }
function passoPart(dt){ for (let i = part.length - 1; i >= 0; i--){ const q = part[i]; q.t -= dt; if (q.t <= 0){ part.splice(i, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy -= 9 * dt; } for (let i = 0; i < NP; i++){ const q = part[i]; if (q){ ob.quaternion.copy(cam.quaternion); ob.position.set(q.x, q.y, q.z); ob.scale.setScalar(q.s * Math.min(1, q.t * 2.5)); mPart.setColorAt(i, cor.set(q.c)); } else ob.scale.setScalar(.001); ob.updateMatrix(); mPart.setMatrixAt(i, ob.matrix); } mPart.instanceMatrix.needsUpdate = true; mPart.instanceColor.needsUpdate = true; }
const numeros = []; // textos que sobem
function texto(x, y, z, s, c){ numeros.push({x, y, z, s, c, t: 1}); if (numeros.length > 24) numeros.shift(); }

/* marcas no chão */
const aneis = []; const geoAnel = new T.RingGeometry(.94, 1, 40); geoAnel.rotateX(-PI / 2);
function marcaChao(x, z, r, t, e){ const g = new T.Group(), y = altura(x, z) + .15, a = new T.Mesh(geoAnel, new T.MeshBasicMaterial({color: '#ff4a2a', transparent: true, opacity: .95, depthWrite: false})), b = new T.Mesh(new T.CircleGeometry(1, 36), new T.MeshBasicMaterial({color: '#ff4a2a', transparent: true, opacity: .28, depthWrite: false})); b.rotation.x = -PI / 2; g.add(a, b); g.position.set(x, y, z); g.scale.set(r, 1, r); cena.add(g); aneis.push({g, b, x, z, r, t, t0: t, e}); }
const pilar = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 90, 12, 1, true), new T.MeshBasicMaterial({color: '#ffd23f', transparent: true, opacity: .25, side: T.DoubleSide, depthWrite: false, fog: false})); cena.add(pilar);
const feixe = new T.Mesh(new T.ConeGeometry(1, 1, 24, 1, true), new T.MeshBasicMaterial({color: '#ff6a1a', transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false, fog: false})); cena.add(feixe);
const alvoOlho = {x: 400, z: 330, cd: 0, r: 13}; const disco = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({color: '#ff7a2a', transparent: true, opacity: .3, depthWrite: false, depthTest: false})); disco.rotation.x = -PI / 2; cena.add(disco);

/* ---------- personagens ---------- */
const npcs = H.npcs.map(n => { const l = lugar(n.l), x = l.x + n.d[0], z = l.z + n.d[1], q = {x, z}; W.colide(q, .6, altura(x, z)); const b = boneco(Object.assign({}, n.b)); const o = Object.assign({}, n, {x: q.x, z: q.z, a: n.a != null ? n.a : Math.atan2(l.x - q.x, l.z - q.z), bo: b}); b.g.position.set(o.x, altura(o.x, o.z), o.z); b.g.rotation.y = o.a; W.bloqueio(o.x, o.z, .4, altura(o.x, o.z) + 2); return o; });
const npc = id => npcs.find(n => n.id === id);
/* povo andando */
const povo = []; for (const [id, n, o] of [['vale', 6, {esc: .78}], ['encruz', 3, {}], ['cav', 4, {cabelo: '#d8b04a'}], ['bosque', 4, {cabelo: '#f0dfa0', orelha: true, capa: '#a9b8a0', saia: true}], ['cidade', 5, {}]]) for (let i = 0; i < n; i++){ const l = lugar(id), bs = Object.assign({roupa: ['#8a5a4a', '#4a6a8a', '#7a8a4a', '#a07a3a', '#7a4a7a'][ri(5)], cabelo: ['#3a2a1e', '#7a4a2a', '#b88a4a'][ri(3)], saia: ri(2) === 0}, o); const q = {l, rr: id === 'cidade' ? 24 : l.r * .55, x: l.x + rnd(-16, 16), z: l.z + rnd(-16, 16), a: 0, t: 0, b: boneco(bs), v: 0}; if (id === 'cidade'){ q.x = l.x - 68; q.z = l.z + rnd(-5, 5); } povo.push(q); }
/* companheiro */
let comp = null;
function chamaComp(id){ if (comp){ tira(comp.b); comp = null; } J.comp = id; if (!id) return; const c = H.comps[id]; comp = {id, C: c, b: boneco(c.b), x: p.x - 2, z: p.z - 2, a: 0, t: 0, v: 0, golpe: 0}; npcs.forEach(n => { n.bo.g.visible = n.comp !== id; }); }
/* folhas de prata */
const folhas = []; { let s = 4711; const r = () => (s = s * 16807 % 2147483647) / 2147483647, m = new Malha().poe(new T.OctahedronGeometry(.4), 0, 0, 0, '#eaf6ff', {sy: 1.5, sz: .35}), g = m.geo(), mt = new T.MeshBasicMaterial({color: '#dff4ff'}); let guarda = 0; while (folhas.length < LIM_FOLHAS && guarda++ < 5000){ const x = (r() - .5) * 1060, z = (r() - .5) * 1000 + 40, h = altura(x, z); if (h < 2 || h > 70 || W.inclina(x, z) > .55 || W.sombrio(x, z) > .3 || folhas.some(f => distP(f, x, z) < 70)) continue; const i = folhas.length, o = new T.Mesh(g, mt); o.position.set(x, h + 1.1, z); o.visible = !J.folhas.includes(i); cena.add(o); folhas.push({x, z, i, o}); } }
const baus = ACAMPS.map(a => { const m = new Malha().caixa(0, 0, 0, 1.1, .6, .7, '#7a4f2a').caixa(0, .6, 0, 1.14, .26, .74, '#8f5f34').caixa(0, .4, .36, .2, .26, .06, '#f2cc4e').malha(); m.position.set(a.bau[0], altura(...a.bau), a.bau[1]); m.visible = !J.acamps.includes(a.i); cena.add(m); return m; });

/* ---------- avisos e janelas ---------- */
let modo = 'menu', iniciado = false, tAviso = 0, hora = J.hora, agora = 0;
S.progresso(K + 'jogo', {jogando: () => iniciado, pausar: () => pausa(), salvar: () => salva()}); // jornada que chega da nuvem com a página aberta
function aviso(t, s, ms, mal){ const a = $('aviso'); a.firstElementChild.textContent = t; a.lastElementChild.textContent = s || ''; a.className = 'on' + (mal ? ' mal' : ''); tAviso = ms || 3; }
function abre(html, largo){ modo = 'menu'; soltaMouse(); limpaTeclas(); $('cx').className = 'result' + (largo ? ' largo' : ''); $('cx').innerHTML = html; $('ov').hidden = false; const b = $('cx').querySelector('.primary') || $('cx').querySelector('button'); if (b) b.focus({preventScroll: true}); }
function fecha(){ $('ov').hidden = true; modo = 'jogo'; st.classList.add('jogando'); $('hud').hidden = false; prendeMouse(); }
let fila = null;
function fala(quem, linhas, fim){ fila = {quem, l: linhas.slice(), i: 0, fim}; modo = 'fala'; limpaTeclas(); $('falaCx').hidden = false; mostraFala(); }
function mostraFala(){ $('falaQ').textContent = fila.quem; $('falaT').textContent = fila.l[fila.i]; S.sfx('tick'); }
function avancaFala(){ if (!fila || agora - (fila.t || 0) < .15) return; fila.t = agora; if (++fila.i < fila.l.length) return mostraFala(); const f = fila.fim; fila = null; $('falaCx').hidden = true; modo = 'jogo'; if (f) f(); }

/* ---------- ganhos ---------- */
function ganhaXp(n){ J.xp += n; J.gloria += n; while (J.xp >= precisa(J.nivel)){ J.xp -= precisa(J.nivel); J.nivel++; p.vida = vidaMax(); p.fol = folMax(); S.sfx('power'); aviso('Nível ' + J.nivel, 'Mais vida, mais fôlego e golpes mais fortes', 2.6); solta(p.x, p.y + 1, p.z, 24, '#ffe27a', 4, 5); } }
function ganhaMoedas(n){ if (!n) return; J.moedas += n; texto(p.x, p.y + 2.2, p.z, '+' + n + ' moedas', '#ffe27a'); S.sfx('coin', .6); }

/* ---------- combate ---------- */
const tremor = {f: 0, bater(v){ if (!fx.menosMovimento()) this.f = Math.min(.6, Math.max(this.f, v)); }};
function fere(e, d, dx, dz, forte){
  if (!e.vivo) return; e.hp -= d; e.vista = 6; const k = Math.hypot(dx, dz) || 1; if (!e.T.chefe){ e.ex = dx / k * (forte ? 9 : 5); e.ez = dz / k * (forte ? 9 : 5); e.emp = .16; if (e.T.hp < 200 || forte){ if (e.est !== 'tonto') { e.est = 'dor'; e.t = forte ? .5 : .28; } } }
  if (e.est === 'calmo') e.est = 'caca'; alerta(e); texto(e.x, e.y + 2 * e.b.g.scale.x, e.z, Math.round(d), forte ? '#ffd23f' : '#fff'); solta(e.x, e.y + 1.1 * e.b.g.scale.x, e.z, 6, e.tipo === 'espectro' || e.tipo === 'rei' ? '#9fc6d8' : '#7a1f1a', 3, 3); S.sfx('hit', .8, .7);
  if (e.hp <= 0) mata(e);
}
function alerta(e){ for (const o of inis) if (o !== e && o.est === 'calmo' && dist(o, e) < 18) o.est = 'caca'; }
function mata(e){ e.vivo = false; e.est = 'morto'; e.t = 1.6; S.sfx('thud', 1, .7); ganhaXp(e.T.xp); ganhaMoedas(e.T.m[0] + ri(e.T.m[1] - e.T.m[0] + 1)); if (Math.random() < .14 && J.pocoes < 9 && !e.T.chefe){ J.pocoes++; S.toast('Achou uma poção'); } if (Math.random() < .4) J.flechas = Math.min(40, J.flechas + 2); if (e.T.chefe){ aviso(e.T.n, 'Vencido!', 3.5); S.sfx('win'); tremor.bater(.5); }
  if (e.acamp != null && !inis.some(o => o.acamp === e.acamp && o.vivo) && !J.acamps.includes(e.acamp)) { aviso('Acampamento livre', 'Abra o baú', 3); ACAMPS[e.acamp].limpo = true; }
  for (const q of ativas) q.matou(e); }
function golpe(){
  const c = p.combo, forte = c === 2; let n = 0; const alc = p.mont ? 3.4 : 2.7;
  for (const e of inis.slice()){ if (!e.vivo) continue; const d = dist(p, e) - (e.T.r || .5) * .7, an = Math.abs(angDif(Math.atan2(e.x - p.x, e.z - p.z), p.a)); if (d < alc && an < (forte ? 1.5 : 1.15) && Math.abs(e.y - p.y) < 3.5){ fere(e, danoEsp() * (forte ? 1.7 : 1) * (p.mont ? 1.3 : 1) * rnd(.9, 1.1) * (e.est === 'tonto' ? 1.6 : 1), e.x - p.x, e.z - p.z, forte); n++; } }
  if (n){ tremor.bater(forte ? .22 : .1); fx.vibrar(forte ? 45 : 22); }
}
function ataca(){
  if (modo !== 'jogo' || !p.vivo || p.rola > 0) return; if (p.mira && !p.mont) return dispara();
  if (p.atq > .18 || p.fol < 5) return; p.combo = agora - p.espera < .55 ? (p.combo + 1) % 3 : 0; p.atq = p.combo === 2 ? .52 : .4; p.bateu = false; p.fol -= p.combo === 2 ? 11 : 7; p.espera = agora + p.atq; p.bloq = 0;
  let m = null, md = 7; for (const e of inis) if (e.vivo){ const d = dist(p, e), an = Math.abs(angDif(Math.atan2(e.x - p.x, e.z - p.z), p.v > .5 ? p.a : yaw)); if (d < md && an < 1.4){ md = d; m = e; } } if (!p.mont) { p.a = m ? Math.atan2(m.x - p.x, m.z - p.z) : p.v > .5 ? p.a : yaw; if (m && md > 2 && md < 5.5) p.avanco = .14; } S.sfx('whoosh', .7, 1.2 + p.combo * .1);
}
function dispara(){ if (p.carga > 0) return; if (J.flechas <= 0){ S.toast('Sem flechas. Compre no ferreiro.'); S.sfx('error'); p.carga = .5; return; } J.flechas--; p.carga = .62; S.sfx('whoosh', 1, 1.6); const d = new T.Vector3(); cam.getWorldDirection(d); const ox = p.x - Math.cos(yaw) * .3, oz = p.z + Math.sin(yaw) * .3, oy = p.y + 1.5; /* mira no ponto que está no centro da tela */ let t = 60; for (const e of inis) if (e.vivo){ const vx = e.x - cam.position.x, vy = e.y + e.b.g.scale.x - cam.position.y, vz = e.z - cam.position.z, k = vx * d.x + vy * d.y + vz * d.z; if (k > 2 && k < t && Math.hypot(vx - d.x * k, vy - d.y * k, vz - d.z * k) < 1.3) t = k; } const ax = cam.position.x + d.x * t - ox, ay = cam.position.y + d.y * t - oy, az = cam.position.z + d.z * t - oz, l = Math.hypot(ax, ay, az), V = 52; atira(ox, oy, oz, ax / l * V, ay / l * V + 4.5 * l / V, az / l * V, {meu: true, d: danoArco()}); }
function rolar(){ if (modo !== 'jogo' || !p.vivo || p.rola > 0 || p.fol < 18 || p.mont || p.nada) return; p.fol -= 18; p.rola = .5; p.inv = Math.max(p.inv, .38); p.bloq = 0; p.mira = false; S.sfx('step', 1, .8); const [mx, mz] = entradaMov(); p.ra = mx || mz ? Math.atan2(Math.sin(yaw) * mz - Math.cos(yaw) * mx, Math.cos(yaw) * mz + Math.sin(yaw) * mx) : p.a; p.a = p.ra; }
function levaDano(d, e, semBloq){
  if (!p.vivo || p.inv > 0 || modo !== 'jogo') return false; d *= [.6, 1, 1.35][J.dif] * (1 - J.armadura * .13);
  if (p.bloq > 0 && !semBloq && (!e || Math.abs(angDif(Math.atan2(e.x - p.x, e.z - p.z), p.a)) < 1.5)){
    if (agora - p.bloqT < .24 && e && e.est){ if (!e.T.chefe){ e.est = 'tonto'; e.t = 1.7; } else { e.est = 'tonto'; e.t = .9; } S.sfx('clack'); S.sfx('power', 1, 1.2); texto(p.x, p.y + 2.2, p.z, 'Aparou!', '#8fe8ff'); solta(p.x + Math.sin(p.a), p.y + 1.2, p.z + Math.cos(p.a), 10, '#ffe9a0', 5, 3); tremor.bater(.15); fx.vibrar(40); return true; }
    if (p.fol > d * .7){ p.fol -= d * .9; S.sfx('clack', .8, .8); p.vida -= d * .15; return true; }
    p.fol = 0; p.bloq = 0;
  }
  p.vida -= d; p.inv = .45; p.dor = 1; S.sfx('hurt'); tremor.bater(.25); fx.vibrar(70); if (e){ p.kx = (p.x - e.x); p.kz = (p.z - e.z); const k = Math.hypot(p.kx, p.kz) || 1; p.kx = p.kx / k * 5; p.kz = p.kz / k * 5; p.kt = .15; }
  if (p.mont && d > 14) desmonta(); if (p.vida <= 0) morre(); return true;
}
function morre(txt){ if (!p.vivo) return; p.vivo = false; p.vida = 0; p.tMorte = 3.2; if (p.mont) desmonta(); p.anel = false; S.sfx('lose'); aviso(txt || 'Você caiu', 'Voltando ao último refúgio…', 3.2, true); }
function renasce(){
  const perdeu = Math.floor(J.moedas * .1); J.moedas -= perdeu; p.vivo = true; p.vida = vidaMax(); p.fol = folMax(); p.corr = Math.min(p.corr, 40); p.inv = 2; inis.slice().forEach(e => { if (!e.T.chefe || dist(e, p) < 200) some(e); }); ativas.forEach(q => q.volta());
  let m = null, md = 1e9; for (const l of LUGARES) if (J.vistos.includes(l.id) && l.id !== 'aranha' && l.id !== 'torre'){ const d = dist(l, p); if (d < md){ md = d; m = l; } } vaiPara(m || lugar('vale')); if (perdeu) S.toast('Você perdeu ' + perdeu + ' moedas'); salva();
}
function vaiPara(l){ const f = FAROIS.find(q => q.id === l.id), q = f ? {x: f.x + 4, z: f.z + 4} : {x: l.x + 3, z: l.z + 6}; W.colide(q, .6, altura(q.x, q.z)); p.x = q.x; p.z = q.z; p.y = altura(p.x, p.z); p.vy = 0; cavalo.x = p.x + 5; cavalo.z = p.z + 3; if (comp){ comp.x = p.x - 2; comp.z = p.z; } }
function pocao(){ if (modo !== 'jogo' || !p.vivo) return; if (!J.pocoes) return S.toast('Você não tem poções'); if (p.vida >= vidaMax()) return S.toast('Sua vida já está cheia'); J.pocoes--; p.vida = Math.min(vidaMax(), p.vida + vidaMax() * .5); S.sfx('oneup'); solta(p.x, p.y + 1, p.z, 14, '#8fe0a8', 2, 4); }
function poeAnel(){ if (modo !== 'jogo' || !p.vivo) return; if (!J.anel) return S.toast(J.fim ? 'O Anel foi destruído' : 'Você ainda não tem o Anel'); p.anel = !p.anel; S.sfx(p.anel ? 'zap' : 'whoosh', 1, p.anel ? .6 : 1); if (p.anel){ for (const e of inis) if (!e.T.sente && !e.T.chefe && e.est !== 'morto') e.est = 'calmo'; } }
function chamaCavalo(){ if (modo !== 'jogo' || !p.vivo) return; if (p.mont) return desmonta(); if (dist(p, cavalo) < 3.4){ p.mont = true; p.mira = false; p.rola = 0; cavalo.vf = 0; p.a = cavalo.a; S.sfx('step'); return; } S.nota(1200, .18, 'sine', .06); S.nota(1600, .25, 'sine', .06, .18); if (dist(p, cavalo) > 45){ const q = {x: p.x - Math.sin(yaw) * 22, z: p.z - Math.cos(yaw) * 22}; W.colide(q, 1, altura(q.x, q.z)); if (altura(q.x, q.z) > .2 && Math.abs(altura(q.x, q.z) - p.y) < 14){ cavalo.x = q.x; cavalo.z = q.z; } else { cavalo.x = p.x - Math.sin(yaw) * 4; cavalo.z = p.z - Math.cos(yaw) * 4; } } cavalo.vem = true; }
function desmonta(){ p.mont = false; cavalo.x = p.x; cavalo.z = p.z; cavalo.a = p.a; cavalo.vem = false; const q = {x: p.x + Math.cos(p.a) * 1.5, z: p.z - Math.sin(p.a) * 1.5}; W.colide(q, .4, p.y); p.x = q.x; p.z = q.z; }

/* ---------- missões ---------- */
/* Cada missão tem passos: fala, ir, mata, pega, usa, ondas, corrida, anel. Só o passo atual guarda estado. */
const ativas = [];
function Missao(def, ehPrincipal){
  const q = {def, principal: ehPrincipal, i: 0, est: null};
  q.passo = () => def.passos[q.i];
  q.volta = () => { limpaPasso(q); q.est = {}; };
  q.comeca = () => { q.est = {}; const s = q.passo(); if (!s) return; if (s.t === 'fala' || s.t === 'ir'){ const l = s.npc ? npc(s.npc) : s; q.alvo = l; } if (s.t === 'pega' || s.t === 'usa') q.est.obj = s.pts.map(([x, z], i) => ({x, z, i, m: objeto(s.obj, x, z)})), q.est.n = 0; };
  q.matou = e => { const s = q.passo(); if (!s || e.mis !== q) { if (s && s.t === 'caca' && s.tipos.includes(e.tipo)){ q.est.n = (q.est.n || 0) + 1; if (q.est.n >= s.n) q.avanca(); } return; } if (s.t === 'mata'){ if (!inis.some(o => o.mis === q && o.vivo)) q.avanca(); } else if (s.t === 'ondas'){ if (!inis.some(o => o.mis === q && o.vivo)){ q.est.onda++; q.est.esp = 3; if (q.est.onda >= s.ondas.length) q.avanca(); else aviso('Onda ' + (q.est.onda + 1) + ' de ' + s.ondas.length, '', 2); } } };
  q.avanca = () => { limpaPasso(q); q.i++; S.sfx('score'); if (q.principal) J.passo = q.i; else J.lado[def.id] = q.i; if (q.i >= def.passos.length) conclui(q); else { q.comeca(); salva(); } };
  return q;
}
function limpaPasso(q){ if (q.est && q.est.obj) q.est.obj.forEach(o => { if (o.m) { cena.remove(o.m); o.m = null; } }); inis.filter(e => e.mis === q && e.vivo).forEach(some); if (q.est && q.est.obj && q.est.obj.length) q.est.obj = null; }
function objeto(tp, x, z){ const m = new Malha(); if (tp === 'flor') m.cil(0, 0, 0, .04, .04, .7, '#4f9440', 4).bola(0, .8, 0, .28, '#dff0ff'); else if (tp === 'maca') m.bola(0, .3, 0, .3, '#e0413a').caixa(0, .55, 0, .05, .2, .05, '#4a3020'); else if (tp === 'maquina') m.caixa(0, 0, 0, 3, 2.4, 3, '#4a4038').cil(0, 2.4, 0, .7, .5, 2.6, '#33302e', 8).poe(new T.TorusGeometry(1.2, .25, 5, 12), 1.7, 1.4, 0, '#6a5a48', {ry: PI / 2}); else if (tp === 'carta') m.caixa(0, .5, 0, .6, .05, .4, '#f4e8c8').caixa(0, 0, 0, .8, .5, .6, '#7a5434'); else if (tp === 'anel') m.cil(0, 0, 0, .6, .5, .9, '#8f8a80', 8).poe(new T.TorusGeometry(.22, .06, 6, 16), 0, 1.3, 0, '#ffd23f'); else m.caixa(0, 0, 0, 1, .7, .7, '#8f5f34'); const o = m.malha(); o.position.set(x, altura(x, z), z); cena.add(o); return o; }
function conclui(q){
  ativas.splice(ativas.indexOf(q), 1); const d = q.def; S.sfx('win'); ganhaXp(d.xp); J.moedas += d.moedas || 0; if (d.da) d.da(J, {vesteHeroi, novoComp(id){ if (!J.comps.includes(id)) J.comps.push(id); chamaComp(id); }});
  solta(p.x, p.y + 1.4, p.z, 30, '#ffe27a', 5, 6);
  if (q.principal){ J.mis++; J.passo = 0; if (J.mis >= H.missoes.length) return final(); aviso('Missão cumprida', d.n, 3.4); iniciaPrincipal(); } else { J.lado[d.id] = 99; aviso('Pedido cumprido', d.n, 3); }
  salva(); setTimeout(() => S.toast('Prêmio: ' + d.xp + ' de experiência' + (d.moedas ? ' e ' + d.moedas + ' moedas' : '') + (d.premio ? ' · ' + d.premio : ''), 4500), 400);
}
function iniciaPrincipal(){ const d = H.missoes[J.mis]; if (!d) return; const q = Missao(d, true); q.i = Math.min(J.passo, d.passos.length - 1); ativas.unshift(q); q.comeca(); }
function iniciaLado(d){ const q = Missao(d, false); q.i = J.lado[d.id] || 0; if (!(d.id in J.lado)) J.lado[d.id] = 0; ativas.push(q); q.comeca(); }
function refazMissoes(){ ativas.slice().forEach(limpaPasso); ativas.length = 0; iniciaPrincipal(); for (const d of H.lados) if (d.id in J.lado && J.lado[d.id] < 99) iniciaLado(d); }
function alvoDe(q){ const s = q.passo(); if (!s) return null; if (s.t === 'fala') return npc(s.npc); if (s.t === 'caca') return null; if (s.t === 'corrida') return {x: s.pts[q.est.k || 0][0], z: s.pts[q.est.k || 0][1]}; if (q.est && q.est.obj){ let m = null, md = 1e9; for (const o of q.est.obj) if (o.m){ const d = dist(o, p); if (d < md){ md = d; m = o; } } return m; } if (s.t === 'mata' || s.t === 'ondas'){ let m = null, md = 1e9; for (const e of inis) if (e.mis === q && e.vivo){ const d = dist(e, p); if (d < md){ md = d; m = e; } } return m || {x: s.x, z: s.z}; } return {x: s.x, z: s.z}; }
function textoDe(q){ const s = q.passo(); if (!s) return ''; let t = s.o; if (s.t === 'pega' || s.t === 'usa') t += ` (${q.est.n || 0}/${s.pts.length})`; if (s.t === 'caca') t += ` (${q.est.n || 0}/${s.n})`; if (s.t === 'mata' && q.est.ok){ const n = inis.filter(e => e.mis === q && e.vivo).length; if (n > 1) t += ` (faltam ${n})`; } if (s.t === 'ondas' && q.est.ok) t += ` (onda ${Math.min(s.ondas.length, q.est.onda + 1)}/${s.ondas.length})`; if (s.t === 'corrida' && q.est.on) t += ` (${q.est.k}/${s.pts.length} · ${Math.ceil(q.est.tempo)} s)`; return t; }
function passoMissao(q, dt){
  const s = q.passo(); if (!s || !p.vivo) return; const e = q.est;
  if (s.t === 'ir'){ if (distP(p, s.x, s.z) < (s.r || 12) && (!s.alt || p.y > s.alt)){ if (s.d) fala(s.quem, s.d, q.avanca); else q.avanca(); } }
  else if (s.t === 'mata' || s.t === 'ondas'){
    const d = distP(p, s.x, s.z);
    if (!e.ok && d < (s.perto || 55)){ e.ok = true; e.onda = 0; e.esp = 1; if (s.t === 'mata') cria(q, s.ini, s); if (s.aviso) aviso(s.aviso, '', 2.6, true); }
    if (e.ok && d > 190){ inis.filter(o => o.mis === q).forEach(some); e.ok = false; }
    if (e.ok && s.t === 'ondas' && e.esp > 0 && (e.esp -= dt) <= 0) cria(q, s.ondas[e.onda], s, 26);
  } else if (s.t === 'pega'){ for (const o of e.obj || []) if (o.m){ o.m.rotation.y += dt * 1.5; if (dist(p, o) < (p.mont ? 2.6 : 1.8)){ cena.remove(o.m); o.m = null; e.n++; S.sfx('coin'); solta(o.x, p.y + .6, o.z, 8, '#dff0ff'); if (e.n >= s.pts.length) { if (s.d) fala(s.quem, s.d, q.avanca); else q.avanca(); break; } } } }
  else if (s.t === 'corrida'){ const pt = s.pts[e.k || 0]; if (distP(p, pt[0], pt[1]) < 9){ e.k = (e.k || 0) + 1; S.sfx('score'); if (!e.on){ e.on = true; e.tempo = s.tempo; aviso('Valendo!', '', 1.4); } if (e.k >= s.pts.length) return q.avanca(); } if (e.on && (e.tempo -= dt) <= 0){ q.est = {}; aviso('Tempo esgotado', 'Volte ao primeiro ponto', 2.6, true); S.sfx('lose'); } }
  else if (s.t === 'anel'){ if (distP(p, s.x, s.z) < 7 && p.y > 76) e.perto = true; else e.perto = false; if (e.on){ e.f = Math.max(0, e.f - dt * .22); p.corr = 60 + (1 - e.f) * 35; tremor.bater(.06); if (e.f >= 1) q.avanca(); } }
}
function cria(q, lista, s, raio){ for (const [tp, n] of lista) for (let i = 0; i < n; i++){ const a = rnd(0, TAU), r = raio || rnd(4, 12); let x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; if (s.alt){ x = s.x + rnd(-2, 2); z = s.z + rnd(-2, 2); } if (altura(x, z) < .5){ x = s.x; z = s.z; } const e = nasce(tp, x, z, {mis: q}); if (raio) e.est = 'caca'; } }

/* o que está perto para apertar E */
function perto(){
  if (!p.vivo) return null;
  for (const q of ativas){ const s = q.passo(); if (!s) continue; if (s.t === 'fala'){ const n = npc(s.npc); if (dist(n, p) < 3.4) return {n: 'Falar com ' + n.nome, f: () => fala(n.nome, s.d, q.avanca)}; } if (s.t === 'usa' && q.est.obj) for (const o of q.est.obj) if (o.m && dist(o, p) < 4) return {n: s.acao, f: () => { cena.remove(o.m); o.m = null; S.sfx(s.som || 'break'); solta(o.x, altura(o.x, o.z) + 1, o.z, 22, '#ffb04a', 5, 5); if (++q.est.n >= s.pts.length){ if (s.d) fala(s.quem || '', s.d, q.avanca); else q.avanca(); } }}; if (s.t === 'anel' && q.est.perto) return {n: q.est.on ? 'Resista! Aperte sem parar' : 'Jogar o Anel no fogo', f: () => { if (!q.est.on){ q.est.on = true; q.est.f = .25; p.anel = false; aviso('O Anel não quer ser destruído', 'Aperte E sem parar', 2.5, true); } else { q.est.f += .085; S.sfx('tick', 1, .6 + q.est.f); } }}; }
  for (const n of npcs) if (n.bo.g.visible && dist(n, p) < 3) return {n: (n.loja ? 'Loja: ' : 'Falar com ') + n.nome, f: () => conversa(n)};
  for (const f of FAROIS) if (!J.farois.includes(f.id) && Math.hypot(f.x - p.x, f.z - p.z) < 4.6) return {n: 'Acender o farol', f: () => { J.farois.push(f.id); S.sfx('power'); aviso('Farol aceso', 'Agora você pode viajar para cá pelo mapa', 3); ganhaXp(25); salva(); }};
  for (const a of ACAMPS) if (baus[a.i].visible && Math.hypot(a.bau[0] - p.x, a.bau[1] - p.z) < 2.6) return {n: 'Abrir o baú', f: () => { if (inis.some(e => e.acamp === a.i && e.vivo)) return S.toast('Derrote os inimigos primeiro'); J.acamps.push(a.i); baus[a.i].visible = false; ganhaMoedas(40 + ri(30)); J.pocoes = Math.min(9, J.pocoes + 1); J.flechas = Math.min(40, J.flechas + 8); ganhaXp(40); S.toast('Baú: moedas, uma poção e 8 flechas'); S.sfx('win'); salva(); }};
  if (!p.mont && dist(p, cavalo) < 2.8) return {n: 'Montar', f: chamaCavalo};
  return null;
}
function usa(){ if (modo === 'fala') return avancaFala(); if (modo !== 'jogo') return; const q = perto(); if (q) q.f(); }
function conversa(n){
  const d = H.lados.find(l => l.npc === n.id);
  if (d && !(d.id in J.lado)) return fala(n.nome, d.pede, () => { iniciaLado(d); aviso('Novo pedido', d.n, 2.6); salva(); });
  if (n.loja) return loja(n);
  if (n.comp && J.comps.includes(n.comp) && J.comp !== n.comp) return fala(n.nome, ['Vou com você!'], () => { chamaComp(n.comp); salva(); });
  const f = n.falas || ['Boa viagem.']; fala(n.nome, [J.fim && n.fimF ? n.fimF : f[ri(f.length)]]);
}

/* lojas */
const CUSTO = {espada: [60, 140, 260, 420], arco: [50, 120, 220, 360], armadura: [90, 220, 400]};
function loja(n){
  const L = []; const up = (k, nome, desc) => { const c = CUSTO[k][J[k]]; L.push(c == null ? [nome + ' no máximo', '—', null] : [nome + ' ' + (J[k] + 1), c, () => { J[k]++; if (k !== 'arco') vesteHeroi(); S.sfx('power'); }, desc]); };
  if (n.loja === 'ferreiro'){ up('espada', 'Espada nível', '+7 de dano'); up('arco', 'Arco nível', '+8 de dano'); up('armadura', 'Armadura nível', '13% menos dano'); L.push(['10 flechas', 12, J.flechas >= 40 ? null : () => { J.flechas = Math.min(40, J.flechas + 10); }]); }
  if (n.loja === 'ervas'){ L.push(['Poção de vida', 18, J.pocoes >= 9 ? null : () => J.pocoes++]); L.push(['Chá de calma (zera a sombra do Anel)', 25, p.corr < 1 ? null : () => { p.corr = 0; }]); L.push(['10 flechas', 14, J.flechas >= 40 ? null : () => { J.flechas = Math.min(40, J.flechas + 10); }]); }
  if (n.loja === 'estalagem'){ L.push(['Dormir até de manhã', 8, () => { hora = 7.5; p.vida = vidaMax(); p.fol = folMax(); p.corr = 0; }]); L.push(['Dormir até a noite', 8, () => { hora = 20; p.vida = vidaMax(); p.corr = 0; }]); L.push(['Poção de vida', 22, J.pocoes >= 9 ? null : () => J.pocoes++]); }
  abre(`<div class="eyebrow">${n.nome}</div><h2>${{ferreiro: 'Ferreiro', ervas: 'Ervas e poções', estalagem: 'Estalagem'}[n.loja]}</h2><p>Você tem <b>${num(J.moedas)} moedas</b></p><div id="lista">${L.map((l, i) => `<button class="btn" data-i="${i}" ${!l[2] || J.moedas < l[1] ? 'disabled' : ''}><span>${l[0]}${l[3] ? `<small>${l[3]}</small>` : ''}</span><em>${l[1]}</em></button>`).join('')}</div><button class="btn primary" id="dOk">Sair</button>`);
  $('lista').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const l = L[b.dataset.i]; if (!l[2] || J.moedas < l[1]) return; J.moedas -= l[1]; l[2](); S.sfx('chip'); salva(); loja(n); }; $('dOk').onclick = fecha;
}

/* menus */
function pausa(){
  if (modo !== 'jogo') return; salva(); const ab = aba(); abre(`<div class="eyebrow">Pausa</div><h2>Mapa</h2><canvas id="mapa" width="600" height="600"></canvas><div class="legenda"><span><i style="background:#ffd23f"></i>História</span><span><i style="background:#8fe8ff"></i>Pedido</span><span><i style="background:#ff9a3a"></i>Farol aceso</span><span><i style="background:#e8584a"></i>Acampamento</span></div>${ab}<div class="row"><button class="btn primary" id="dOk">Continuar</button><button class="btn" id="dNovo">Nova jornada</button></div>`, true);
  desenhaMapa($('mapa').getContext('2d'), 600, 0, 0, 600 / W.LADO, true); $('dOk').onclick = fecha;
  $('dNovo').onclick = () => { abre('<div class="eyebrow">Tem certeza?</div><h2>Nova jornada</h2><p>Sua jornada atual será apagada. Vitórias e recorde ficam.</p><div class="row"><button class="btn" id="dS">Apagar e começar</button><button class="btn primary" id="dN">Voltar</button></div>'); $('dS').onclick = () => { novaJornada(); }; $('dN').onclick = () => { modo = 'jogo'; pausa(); }; };
  $('cx').querySelectorAll('[data-vai]').forEach(b => b.onclick = () => { if (inis.some(e => e.vivo && e.est !== 'calmo' && dist(e, p) < 40)) return S.toast('Não dá para viajar com inimigos por perto'); if (p.mont) desmonta(); if (p.anel) p.anel = false; vaiPara(lugar(b.dataset.vai)); fecha(); S.sfx('whoosh'); salva(); });
  $('cx').querySelectorAll('[data-comp]').forEach(b => b.onclick = () => { chamaComp(b.dataset.comp || null); if (!b.dataset.comp) npcs.forEach(n => { n.bo.g.visible = true; }); salva(); fecha(); });
  $('cx').querySelectorAll('[data-dif]').forEach(b => b.onclick = () => { J.dif = +b.dataset.dif; salva(); $('cx').querySelectorAll('[data-dif]').forEach(c => c.setAttribute('aria-pressed', c === b)); });
}
function aba(){
  const f = FAROIS.filter(q => J.farois.includes(q.id)); const lado = ativas.filter(q => !q.principal);
  return `<p>Nível ${J.nivel} · ${J.xp}/${precisa(J.nivel)} de experiência · Espada ${J.espada} · Arco ${J.arco} · Armadura ${J.armadura}</p>${lado.length ? `<p class="label">Pedidos</p><p>${lado.map(q => q.def.n + ': ' + textoDe(q)).join('<br>')}</p>` : ''}<p class="label">Viajar para um farol</p><div class="chips">${f.length ? f.map(q => `<button class="btn" data-vai="${q.id}">${lugar(q.id).nome}</button>`).join('') : '<span>Acenda faróis pelo caminho para viajar.</span>'}</div>${J.comps.length ? `<p class="label">Companheiro</p><div class="chips">${J.comps.map(c => `<button class="btn${J.comp === c ? ' primary2' : ''}" data-comp="${c}">${H.comps[c].nome}</button>`).join('')}<button class="btn" data-comp="">Ir só</button></div>` : ''}<p class="label">Dificuldade</p><div class="seg" style="margin-bottom:14px">${['Fácil', 'Normal', 'Difícil'].map((n, i) => `<button data-dif="${i}" aria-pressed="${J.dif === i}">${n}</button>`).join('')}</div>`;
}
function novaJornada(){ const d = J.dif; J = NOVO(); J.dif = d; hora = 9; inis.slice().forEach(some); Object.assign(p, {x: J.x, z: J.z, vida: 100, fol: 100, corr: 0, anel: false, mont: false, vivo: true, a: 0, inv: 1, rola: 0, atq: 0}); p.y = altura(p.x, p.z); cavalo.x = p.x + 8; cavalo.z = p.z + 6; if (comp){ tira(comp.b); comp = null; } npcs.forEach(n => { n.bo.g.visible = true; }); vesteHeroi(); folhas.forEach(f => { f.o.visible = true; }); baus.forEach(b => { b.visible = true; }); ACAMPS.forEach(a => { a.limpo = false; }); iniciado = true; refazMissoes(); temSalvo = true; fecha(); salva(); fala('Terras do Anel', H.abertura); }
function final(){ J.fim = true; J.anel = false; p.anel = false; p.corr = 0; S.store.set(K + 'vitorias', S.store.get(K + 'vitorias', 0) + 1); inis.slice().forEach(some); const f = Math.max(0, hora); salva(); abre(`<div class="eyebrow">Fim da jornada</div><h2>O Anel foi destruído</h2><p>${H.fim}</p><div class="stats" style="margin-bottom:16px"><div class="stat"><span>Nível</span><b>${J.nivel}</b></div><div class="stat"><span>Glória</span><b>${num(J.gloria)}</b></div><div class="stat"><span>Folhas</span><b>${J.folhas.length}/30</b></div></div><div class="row"><button class="btn primary" id="dOk">Continuar explorando</button><button class="btn" id="dNovo">Nova jornada</button></div>`); S.sfx('win'); $('dOk').onclick = () => { vaiPara(lugar('vale')); hora = 10; fecha(); salva(); }; $('dNovo').onclick = novaJornada; }

/* ---------- entrada ---------- */
let teclas = {}, yaw = 0, pitch = .28, travado = false, arr = null, dBloq = false, dMira = false;
const joy = {id: null, x: 0, y: 0}, tb = {}, pad = {x: 0, y: 0, corre: false, bloq: false, mira: false};
function limpaTeclas(){ teclas = {}; dBloq = dMira = false; for (const k in tb) tb[k] = false; p.mira = false; miraToq = false; }
let miraToq = false;
function prendeMouse(){ if (toque || !cv.requestPointerLock) return; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch(e){} }
function soltaMouse(){ if (document.pointerLockElement) document.exitPointerLock(); }
document.addEventListener('pointerlockchange', () => { const a = document.pointerLockElement === cv; if (travado && !a) S.soltouMouse(() => { if (modo === 'jogo') pausa(); }); travado = a; });
const ACAO = {KeyE: usa, KeyF: chamaCavalo, KeyC: rolar, KeyX: pocao, KeyV: poeAnel, KeyP: pausa, Escape: pausa, KeyG: cheia, KeyJ: ataca};
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (modo === 'fala'){ if (['KeyE', 'Space', 'Enter'].includes(e.code)){ e.preventDefault(); if (!e.repeat) avancaFala(); } return; }
  if (modo !== 'jogo'){ if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat && $('mapa')) fecha(); return; }
  if (/^(Arrow|Space)/.test(e.code) || ACAO[e.code]) e.preventDefault(); teclas[e.code] = true; if (!e.repeat && ACAO[e.code]) ACAO[e.code]();
});
addEventListener('keyup', e => { teclas[e.code] = false; }); addEventListener('blur', e => { limpaTeclas(); if (!e.isTrusted && modo === 'jogo') pausa(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && iniciado) salva(); }); addEventListener('pagehide', salva);
function olha(dx, dy){ const k = p.mira ? .55 : 1; yaw -= dx * k; pitch = lim(pitch + dy * k, -.6, 1.15); }
cv.addEventListener('mousedown', e => { if (modo === 'fala') return avancaFala(); if (modo !== 'jogo' || toque) return; if (!travado){ prendeMouse(); arr = [e.clientX, e.clientY]; } if (e.button === 0) ataca(); if (e.button === 2) dMira = true; });
$('falaCx').addEventListener('click', avancaFala);
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mouseup', e => { arr = null; if (e.button === 2) dMira = false; });
addEventListener('mousemove', e => { if (modo !== 'jogo') return; if (travado) olha(e.movementX * .0024, e.movementY * .0021); else if (arr){ olha((e.clientX - arr[0]) * .005, (e.clientY - arr[1]) * .004); arr = [e.clientX, e.clientY]; } });
let distCam = 5.6; cv.addEventListener('wheel', e => { if (modo === 'jogo'){ e.preventDefault(); distCam = lim(distCam + Math.sign(e.deltaY) * .6, 3.2, 10); } }, {passive: false});
let dedo = null;
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; if (modo !== 'jogo') return; if (!st.classList.contains('toque')) st.classList.add('toque'); const r = cv.getBoundingClientRect(); try { cv.setPointerCapture(e.pointerId); } catch(x){} if (e.clientX - r.left < r.width * .42 && joy.id == null){ joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; } else if (!dedo) dedo = {id: e.pointerId, x: e.clientX, y: e.clientY}; });
cv.addEventListener('pointermove', e => { if (e.pointerId === joy.id){ joy.x = lim((e.clientX - joy.ox) / 46, -1, 1); joy.y = lim((e.clientY - joy.oy) / 46, -1, 1); $('base').firstChild.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; } else if (dedo && e.pointerId === dedo.id){ olha((e.clientX - dedo.x) * .007, (e.clientY - dedo.y) * .005); dedo.x = e.clientX; dedo.y = e.clientY; } });
const solteDedo = e => { if (e.pointerId === joy.id){ joy.id = null; joy.x = joy.y = 0; $('base').firstChild.style.transform = ''; } if (dedo && e.pointerId === dedo.id) dedo = null; };
cv.addEventListener('pointerup', solteDedo); cv.addEventListener('pointercancel', solteDedo);
const BT = {t1: ataca, t2: rolar, t4: () => { miraToq = !miraToq; }, t5: usa, t6: pausa, t7: poeAnel, t8: chamaCavalo, t9: pocao};
$('toq').querySelectorAll('button').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); if (modo === 'fala') return avancaFala(); tb[b.id] = true; b.classList.add('on'); if (BT[b.id]) BT[b.id](); }); const s = () => { tb[b.id] = false; b.classList.remove('on'); }; b.addEventListener('pointerup', s); b.addEventListener('pointercancel', s); b.addEventListener('pointerleave', s); });
const lePad = fx.controle({usa: [3], rola: [1], atq: [2, 7], pausa: [9], anel: [13], cavalo: [12], pocao: [14]}, (a, on) => { if (!on) return; if (modo === 'fala') return avancaFala(); if (modo !== 'jogo'){ const b = $('cx').querySelector('.primary'); if (b && (a === 'usa' || a === 'pausa')) b.click(); return; } if ((a === 'anel' || a === 'cavalo' || a === 'pocao') && Math.hypot(pad.x, pad.y) > .3) return; ({usa, rola: rolar, atq: ataca, pausa, anel: poeAnel, cavalo: chamaCavalo, pocao})[a](); });
function lerPad(dt){ let q = null; try { q = [...navigator.getGamepads()].find(k => k && k.connected); } catch(e){} const z = v => Math.abs(v || 0) < .18 ? 0 : v; if (q){ pad.x = z(q.axes[0]); pad.y = z(q.axes[1]); const rx = z(q.axes[2]), ry = z(q.axes[3]), b = i => q.buttons[i] && q.buttons[i].value > .4; if ((rx || ry) && modo === 'jogo') olha(rx * dt * 2.6, ry * dt * 1.7); pad.corre = b(10) || b(5); pad.bloq = b(4); pad.mira = b(6); pad.pulo = b(0); } else Object.assign(pad, {x: 0, y: 0, corre: false, bloq: false, mira: false, pulo: false}); lePad(); }
function entradaMov(){ const k = c => teclas[c] ? 1 : 0; let x = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + joy.x + pad.x, z = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') - joy.y - pad.y; const l = Math.hypot(x, z); if (l > 1){ x /= l; z /= l; } return [x, z, Math.min(1, l)]; }
function cheia(){ S.telaCheia.alternar(); ajusta(); }
S.telaCheia.on(() => ajusta());

/* ---------- simulação do herói ---------- */
function simHeroi(dt){
  for (const k of ['inv', 'rola', 'atq', 'carga']) p[k] = Math.max(0, p[k] - dt); p.dor = Math.max(0, p.dor - dt * 2);
  if (!p.vivo){ B.g.rotation.x = Math.max(-PI / 2, B.g.rotation.x - dt * 4); if ((p.tMorte -= dt) <= 0){ B.g.rotation.x = 0; renasce(); } return; }
  let [mx, mz, f] = entradaMov(); const anda = f > .08, quer = Math.atan2(Math.sin(yaw) * mz - Math.cos(yaw) * mx, Math.cos(yaw) * mz + Math.sin(yaw) * mx);
  const bloq = (teclas.KeyQ || tb.t3 || pad.bloq) && !p.mont && p.rola <= 0 && p.atq <= .1 && p.fol > 1; if (bloq && !p.bloq) p.bloqT = agora; p.bloq = bloq ? 1 : 0;
  p.mira = !!(dMira || miraToq || pad.mira) && !p.mont && !bloq && p.rola <= 0 && !p.nada; if (p.mont) miraToq = false;
  const corre = (teclas.ShiftLeft || teclas.ShiftRight || pad.corre || (joy.id != null && Math.hypot(joy.x, joy.y) > .97)) && anda && p.fol > 1 && !p.bloq && !p.mira;
  let vel = 0;
  if (p.mont){
    const alvo = anda ? (corre ? 17 : 11) * f : 0; cavalo.vf += (alvo - cavalo.vf) * Math.min(1, dt * 1.6); if (anda) p.a += lim(angDif(quer, p.a), -dt * 2.8, dt * 2.8); vel = cavalo.vf; p.vx = Math.sin(p.a) * vel; p.vz = Math.cos(p.a) * vel; if (p.nada) { p.vx *= .5; p.vz *= .5; } if (corre) p.fol -= dt * 5;
  } else if (p.rola > 0){ vel = 9.5; p.vx = Math.sin(p.ra) * vel; p.vz = Math.cos(p.ra) * vel; }
  else {
    const lento = p.atq > 0 ? .25 : p.bloq ? .45 : p.mira ? .5 : 1; vel = (p.nada ? 3 : corre ? 8.2 : 5) * f * lento * (anda ? 1 : 0); if (corre) p.fol -= dt * 9;
    const ax = Math.sin(quer) * vel, az = Math.cos(quer) * vel, k = Math.min(1, dt * (p.chao ? 12 : 3)); p.vx += (ax - p.vx) * k; p.vz += (az - p.vz) * k;
    if (p.mira) p.a = yaw; else if (p.bloq){ let m = null, md = 9; for (const e of inis) if (e.vivo && dist(e, p) < md){ md = dist(e, p); m = e; } p.a += angDif(m ? Math.atan2(m.x - p.x, m.z - p.z) : yaw, p.a) * Math.min(1, dt * 14); } else if (anda && p.atq <= 0) p.a += angDif(quer, p.a) * Math.min(1, dt * 12);
    if (p.avanco > 0){ p.avanco -= dt; p.vx = Math.sin(p.a) * 15; p.vz = Math.cos(p.a) * 15; }
  }
  let dx = p.vx * dt, dz = p.vz * dt; if (p.kt > 0){ p.kt -= dt; dx += p.kx * dt; dz += p.kz * dt; }
  /* ladeira íngreme: não sobe */
  const h0 = altura(p.x, p.z), mv = Math.hypot(dx, dz); if (mv > 1e-5 && p.chao){ const ux = dx / mv, uz = dz / mv, sob = (altura(p.x + ux * .9, p.z + uz * .9) - h0) / .9; if (sob > 1.15){ /* tenta deslizar de lado */ let ok = false; for (const g of [.8, -.8, 1.3, -1.3]){ const c = Math.cos(g), s = Math.sin(g), vx = ux * c - uz * s, vz = ux * s + uz * c; if ((altura(p.x + vx * .9, p.z + vz * .9) - h0) / .9 < .95){ dx = vx * mv * .6; dz = vz * mv * .6; ok = true; break; } } if (!ok) dx = dz = 0; if (p.mont && !ok) cavalo.vf *= .9; } else { const k = sob > .3 ? 1 - Math.min(.55, (sob - .3) * .7) : 1; dx *= k; dz *= k; } }
  p.x += dx; p.z += dz; if (W.colide(p, p.mont ? .75 : .42, p.y) && p.mont) cavalo.vf *= .96; p.x = lim(p.x, -M + 22, M - 22); p.z = lim(p.z, -M + 22, M - 22);
  for (const e of inis) if (e.vivo){ const d = dist(e, p), r = (e.T.r || .5) + .4; if (d < r && d > .01){ const k = (r - d) * .7; p.x += (p.x - e.x) / d * k; p.z += (p.z - e.z) / d * k; } }
  const h = altura(p.x, p.z), nadaY = p.mont ? -1.1 : -.95, piso = Math.max(h, nadaY); p.nada = h < nadaY - .02 && p.y < nadaY + .3;
  if ((teclas.Space || tb.ta || pad.pulo) && p.chao && p.rola <= 0 && !p.nada && p.fol > 6 && agora - (p.tPulo || 0) > .35){ p.vy = p.mont ? 8 : 6.6; p.chao = false; p.fol -= 6; p.tPulo = agora; S.sfx('jump', .4, .7); }
  p.vy -= 18 * dt; p.y += p.vy * dt; if (p.y <= piso || (p.chao && p.y - piso < .5 && p.vy <= 0)){ if (p.vy < -14 && !p.nada) levaDano((-p.vy - 13) * 5, null, true); p.y = piso; p.vy = 0; p.chao = true; } else p.chao = false;
  if (Math.hypot(p.x - VULC.x, p.z - VULC.z) < 26 && p.y < 74.5){ p.vida = 0; morre('A lava levou você'); }
  p.v = Math.hypot(p.vx, p.vz); p.fol = lim(p.fol + dt * (p.bloq ? 5 : corre ? 0 : p.atq > 0 ? 4 : 22), 0, folMax()); if (agora - (p.tDano || 0) > 0 && !inis.some(e => e.vivo && e.est !== 'calmo' && dist(e, p) < 30)) p.vida = Math.min(vidaMax(), p.vida + dt * 1.6);
  if (p.atq > 0 && !p.bateu && p.atq < (p.combo === 2 ? .3 : .24)){ p.bateu = true; golpe(); }
  /* passos e poeira */
  if (p.chao && p.v > 2 && !p.nada && (p.tPasso = (p.tPasso || 0) - dt * p.v) < 0){ p.tPasso = p.mont ? 4.2 : 2.6; S.sfx('step', p.mont ? .9 : .45, p.mont ? .7 : 1); if (p.v > 9) solta(p.x, p.y + .1, p.z, 2, '#a8946a', 1, 1); }
  /* Anel */
  if (p.anel){ const s = W.sombrio(p.x, p.z); p.corr += dt * (4.2 + s * 6); if (p.corr >= 100){ p.corr = 100; p.vida -= dt * 9; if (p.vida <= 0) morre('A sombra do Anel dominou você'); if (agora > (p.tEsp || 0)){ p.tEsp = agora + 25; for (const s2 of [-1, 1]) nasce('espectro', p.x + s2 * 14, p.z + 12, {est: 'caca', solto: true}); aviso('Os Espectros acharam você', 'Tire o Anel!', 2.6, true); S.sfx('zap', 1, .4); } } } else p.corr = Math.max(0, p.corr - dt * 1.6);
}
function poseHeroi(dt){
  const b = B; anima(b, p.mont ? 0 : p.v, dt); b.g.rotation.x = p.vivo ? 0 : b.g.rotation.x; b.g.position.set(p.x, p.y, p.z); b.g.rotation.y = p.a; b.c.rotation.x = p.v > 1 && !p.mont ? Math.min(.16, p.v * .02) : 0; b.c.position.y = p.mont ? 0 : b.c.position.y; b.arco.visible = p.mira; b.g.userData.arma.visible = !p.mira;
  if (p.mont){ b.g.position.y = p.y + .74 + Math.abs(Math.cos(cavalo.b.f)) * .12 * Math.min(1, p.v / 5); b.pe.rotation.x = b.pd.rotation.x = -1; b.pe.rotation.z = .5; b.pd.rotation.z = -.5; b.be.rotation.x = -.7; if (p.atq <= 0) b.bd.rotation.x = -.7; } else b.pe.rotation.z = b.pd.rotation.z = 0;
  if (p.rola > 0 && p.vivo){ const k = 1 - p.rola / .5; b.c.rotation.x = k * TAU; b.c.position.y = .75 - Math.cos(k * TAU) * .35 - .4 + .4; b.c.position.y = Math.sin(k * PI) * .9; }
  if (p.atq > 0){ const t = p.combo === 2 ? .52 : .4, k = 1 - p.atq / t, g = k < .35 ? k / .35 : 1 - (k - .35) / .65; const w = k < .35 ? -2.6 * g : -2.6 + (k - .35) / .65 * 3.2; if (p.combo === 0){ b.bd.rotation.x = -1.3; b.bd.rotation.z = -1.4 + k * 2.6; b.tr.rotation.y = .5 - k; } else if (p.combo === 1){ b.bd.rotation.x = -1.3; b.bd.rotation.z = 1 - k * 2.4; b.tr.rotation.y = -.5 + k; } else b.bd.rotation.x = w; }
  else if (p.bloq){ b.be.rotation.x = -1.35; b.be.rotation.z = -.35; b.bd.rotation.x = -.5; } else if (p.mira){ b.be.rotation.x = -1.5 + pitch * .5; b.bd.rotation.x = -1.4 + pitch * .5; b.bd.rotation.z = .4; b.be.rotation.z = 0; }
  if (!p.chao && !p.mont && p.rola <= 0){ b.pe.rotation.x = -.5; b.pd.rotation.x = .3; } if (p.nada && !p.mont){ b.c.rotation.x = .5; b.be.rotation.x = Math.sin(agora * 4) * 1.2 - 1; b.bd.rotation.x = -Math.sin(agora * 4) * 1.2 - 1; }
  b.g.visible = !(p.inv > .5 && p.vivo && Math.floor(agora * 14) % 2);
}
function simCavalo(dt){
  const c = cavalo; if (p.mont){ c.x = p.x; c.z = p.z; c.a = p.a; c.v = p.v; c.y = p.y; }
  else { let v = 0; if (c.vem){ const d = dist(c, p); if (d > 2.6){ v = Math.min(13, 4 + d); c.a += angDif(Math.atan2(p.x - c.x, p.z - c.z), c.a) * Math.min(1, dt * 5); c.x += Math.sin(c.a) * v * dt; c.z += Math.cos(c.a) * v * dt; W.colide(c, .6, altura(c.x, c.z)); } else c.vem = false; } c.v = v; c.y = Math.max(-1.1, altura(c.x, c.z)); }
  anima(c.b, c.v || 0, dt); c.b.g.position.set(c.x, c.y, c.z); c.b.g.rotation.y = c.a; const f = [altura(c.x + Math.sin(c.a), c.z + Math.cos(c.a)), altura(c.x - Math.sin(c.a), c.z - Math.cos(c.a))]; c.b.g.rotation.order = 'YXZ'; c.b.g.rotation.x = p.chao || !p.mont ? lim(Math.atan2(f[1] - f[0], 2), -.6, .6) : 0; c.b.g.visible = dist(c, p) < 200;
}

/* ---------- inimigos ---------- */
function simInimigos(dt){
  for (const e of inis.slice()){
    const d = dist(e, p), T0 = e.T, b = e.b; e.vista = Math.max(0, e.vista - dt); e.t -= dt; e.v = 0;
    if (!e.vivo){ b.g.rotation.x = b.tipo === 'h' ? Math.max(-PI / 2, b.g.rotation.x - dt * 5) : 0; if (b.tipo !== 'h') b.g.rotation.z = Math.min(PI, b.g.rotation.z + dt * 6); if (e.t < .6) b.g.position.y -= dt * 1.2; if (e.t <= 0) some(e); continue; }
    if (d > (e.mis ? 230 : 175)){ if (!e.mis){ some(e); continue; } }
    if (d > 110 && !e.mis) { b.g.visible = d < 150; continue; } b.g.visible = true;
    let ve = p.vivo && d < (p.anel ? (T0.sente ? 40 : 3) : T0.sente ? 26 : T0.chefe ? 36 : 21) && (!p.anel || T0.sente || T0.chefe || d < 3);
    if (p.anel && T0.chefe) ve = p.vivo;
    let vx = 0, vz = 0;
    if (e.emp > 0){ e.emp -= dt; vx = e.ex; vz = e.ez; }
    if (e.est === 'calmo'){ if (ve){ e.est = 'caca'; e.t = .3; alerta(e); if (e.tipo === 'lobo') S.sfx('hurt', .4, 1.6); else S.sfx('hurt', .5, .6); } else { if (e.t <= 0){ e.t = rnd(2, 5); e.px = e.cx + rnd(-6, 6); e.pz = e.cz + rnd(-6, 6); e.vai = Math.random() < .6; } if (e.vai && e.px != null && distP(e, e.px, e.pz) > .8){ e.a += angDif(Math.atan2(e.px - e.x, e.pz - e.z), e.a) * Math.min(1, dt * 4); e.v = 1.5; } } }
    else if (e.est === 'caca'){
      if (!p.vivo || (p.anel && !T0.sente && !T0.chefe && d > 3)){ e.est = 'calmo'; e.t = 1; }
      else if (d > 60 && !e.mis || (e.acamp != null && distP(e, e.cx, e.cz) > 60)){ e.est = 'calmo'; e.vai = true; e.px = e.cx; e.pz = e.cz; e.t = 9; }
      else {
        const al = Math.atan2(p.x - e.x, p.z - e.z); e.a += angDif(al, e.a) * Math.min(1, dt * 7); const alc = T0.alc + (p.mont ? .6 : 0);
        if (T0.tiro){ if (d > alc) e.v = T0.v; else if (d < 8) { e.v = -T0.v * .6; } if (d < alc + 4 && e.t <= 0){ e.est = 'prepara'; e.t = .75; } }
        else if (d > alc * .8){ e.v = T0.v * (e.tipo === 'lobo' && d < 7 ? 1.15 : 1); /* rodeia para não empilhar */ let lado = 0; for (const o of inis) if (o !== e && o.vivo && dist(o, e) < 1.8 * (T0.r || .6) + .6) lado += Math.sign(angDif(Math.atan2(o.x - e.x, o.z - e.z), e.a)) || 1; e.a -= lim(lado, -1, 1) * dt * 4; }
        else if (e.t <= 0 && Math.abs(p.y - e.y) < 3.2){ e.est = 'prepara'; e.t = T0.chefe || T0.lento ? .75 : e.tipo === 'lobo' ? .42 : .55; }
        if (T0.chefe && (e.esp -= dt) <= 0){ e.esp = rnd(4.5, 7); const r = 5.5 + (T0.r || 1); if (T0.magia || d > 9) marcaChao(p.x, p.z, 4.5, 1.15, e); else marcaChao(e.x, e.z, r, 1.15, e); if (e.tipo === 'rainha' && inis.filter(o => o.vivo && o.filho).length < 3) for (let i = 0; i < 2; i++) nasce('aranha', e.x + rnd(-5, 5), e.z + rnd(-5, 5), {est: 'caca', filho: true}); if (e.tipo === 'rei' && e.hp < e.max * .5 && !e.ajuda){ e.ajuda = true; for (const s of [-1, 1]) nasce('espectro', e.x + s * 2, e.z, {est: 'caca', filho: true}); } S.sfx('boom', .5); }
      }
    }
    else if (e.est === 'prepara'){
      const al = Math.atan2(p.x - e.x, p.z - e.z); if (e.t > .2) e.a += angDif(al, e.a) * Math.min(1, dt * 6);
      if (e.t <= 0){ e.est = 'golpe'; e.t = .3; S.sfx('whoosh', .6, .8);
        if (T0.tiro){ const oy = e.y + 1.4 * b.g.scale.x, ox = e.x + Math.sin(e.a) * .6, oz = e.z + Math.cos(e.a) * .6, V = T0.magia ? 17 : 26, t = d / V, ex = p.x + p.vx * t * .5 - ox, ez = p.z + p.vz * t * .5 - oz, ey = p.y + 1.1 - oy; atira(ox, oy, oz, ex / t, ey / t + (T0.magia ? 0 : 4.5 * t), ez / t, {d: T0.d, magia: T0.magia, de: e}); }
        else if (d < T0.alc + .5 + (p.mont ? .6 : 0) && Math.abs(angDif(al, e.a)) < 1 && Math.abs(p.y - e.y) < 3.4 && p.vivo) levaDano(T0.d, e); if (e.tipo === 'troll') tremor.bater(.2); }
    } else if (e.est === 'golpe'){ if (e.t <= 0){ e.est = 'caca'; e.t = T0.chefe ? rnd(.5, 1) : T0.tiro ? rnd(1.1, 2) : rnd(.6, 1.4); } }
    else if (e.est === 'dor'){ if (e.t <= 0){ e.est = 'caca'; e.t = .25; } }
    else if (e.est === 'tonto'){ if (e.t <= 0){ e.est = 'caca'; e.t = .2; } }
    vx += Math.sin(e.a) * e.v; vz += Math.cos(e.a) * e.v;
    if (vx || vz){ const ox = e.x, oz = e.z, h = altura(e.x, e.z); e.x += vx * dt; e.z += vz * dt; const h2 = altura(e.x, e.z), mv = Math.hypot(e.x - ox, e.z - oz); if (h2 < -1 || (mv > 0 && (h2 - h) / mv > 1.5) || (h2 < 78 && distP(e, VULC.x, VULC.z) < 30)){ e.x = ox; e.z = oz; e.a += dt * 5; } W.colide(e, (T0.r || .5) * .8, altura(e.x, e.z)); e.x = lim(e.x, -M + 24, M - 24); e.z = lim(e.z, -M + 24, M - 24); }
    for (const o of inis) if (o !== e && o.vivo){ const k = dist(o, e), r = ((T0.r || .5) + (o.T.r || .5)) * .85; if (k < r && k > .01){ e.x += (e.x - o.x) / k * (r - k) * .4; e.z += (e.z - o.z) / k * (r - k) * .4; } }
    e.y = altura(e.x, e.z); anima(b, Math.abs(e.v), dt); b.g.position.set(e.x, e.y + (T0.sente ? .15 + Math.sin(agora * 2 + e.cx) * .1 : 0), e.z); b.g.rotation.y = e.a; b.g.rotation.z = e.est === 'tonto' ? Math.sin(agora * 12) * .12 : 0;
    if (b.tipo === 'h'){ if (e.est === 'prepara'){ b.bd.rotation.x = T0.tiro && !T0.magia ? -1.4 : -2.7; if (T0.tiro) b.be.rotation.x = -1.5; } else if (e.est === 'golpe') b.bd.rotation.x = -.3; else if (e.est === 'dor') b.c.rotation.x = -.3; }
    else { b.c.position.z = e.est === 'golpe' ? .5 : e.est === 'prepara' ? -.3 : 0; }
  }
  /* projéteis */
  for (let i = projs.length - 1; i >= 0; i--){ const q = projs[i]; q.t -= dt; let fim = q.t <= 0; if (!q.magia) q.vy -= 9 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.m.position.set(q.x, q.y, q.z); if (!q.magia) q.m.lookAt(q.x + q.vx, q.y + q.vy, q.z + q.vz); if (q.y < altura(q.x, q.z)) fim = true;
    if (q.meu){ for (const e of inis) if (e.vivo){ const s = e.b.g.scale.x, alt = e.b.tipo === 'h' ? 1.95 * s : 1.5 * s; if (distP(e, q.x, q.z) < (e.T.r || .5) + .35 && q.y > e.y - .2 && q.y < e.y + alt + .2){ const cab = e.b.tipo === 'h' && q.y > e.y + 1.5 * s; if (cab) S.sfx('head'); fere(e, q.d * (cab ? 1.8 : 1) * (q.k || 1), q.vx, q.vz, cab); fim = true; break; } } }
    else if (Math.hypot(q.x - p.x, q.z - p.z) < .65 && q.y > p.y && q.y < p.y + 2.2 && p.vivo){ if (levaDano(q.d, q.de)) fim = true; }
    if (fim){ if (q.magia) solta(q.x, q.y, q.z, 8, '#9fd8ff'); cena.remove(q.m); projs.splice(i, 1); } }
  for (let i = aneis.length - 1; i >= 0; i--){ const a = aneis[i]; a.t -= dt; a.b.scale.setScalar(Math.max(.01, 1 - a.t / a.t0)); if (a.t <= 0 || (a.e && !a.e.vivo)){ if (a.t <= 0 && (!a.e || a.e.vivo)){ S.sfx('boom', .9); tremor.bater(.35); solta(a.x, altura(a.x, a.z) + .3, a.z, 26, a.e && a.e.tipo === 'demonio' ? '#ff8a2a' : '#c8b08a', a.r, 6); if (Math.hypot(a.x - p.x, a.z - p.z) < a.r && p.y - altura(a.x, a.z) < 1.2) levaDano(a.e ? a.e.T.d * 1.2 : 20, null, true); } cena.remove(a.g); a.g.children.forEach(m => m.material.dispose()); a.b.geometry.dispose(); aneis.splice(i, 1); } }
}
/* quem aparece no mundo */
let tSpawn = 0;
function povoa(dt){
  if ((tSpawn -= dt) > 0) return; tSpawn = 1;
  for (const a of ACAMPS){ const d = distP(p, a.x, a.z); if (J.acamps.includes(a.i) || a.limpo) { if (a.limpo && d > 400) a.limpo = false; continue; } const tem = inis.some(e => e.acamp === a.i); if (!tem && d < 105 && d > 30 || (!tem && d < 105 && !a.visto)){ a.visto = true; const L = W.sombrio(a.x, a.z) > .3 ? ['orc', 'orc', 'arq', 'bruto', 'arq'] : a.i % 3 === 1 ? ['orc', 'orc', 'arq', 'lobo', 'lobo'] : ['orc', 'orc', 'arq', 'orc']; if (a.i % 4 === 3) L.push(a.i === 11 ? 'troll' : 'bruto'); L.forEach((t, i) => nasce(t, a.x + Math.cos(i * 1.4) * 5, a.z + Math.sin(i * 1.4) * 5, {acamp: a.i})); } }
  const soltos = inis.filter(e => e.solto && e.vivo).length, noite = hora < 5.5 || hora > 20, s = W.sombrio(p.x, p.z), seguro = LUGARES.some(l => l.id !== 'portao' && l.id !== 'aranha' && l.id !== 'torre' && dist(l, p) < l.r + 45) && s < .3;
  if (!seguro && soltos < (s > .5 ? 5 : noite ? 4 : 2) && Math.random() < (s > .5 ? .12 : noite ? .06 : .022) && modo === 'jogo'){ const a = rnd(0, TAU), x = p.x + Math.cos(a) * 46, z = p.z + Math.sin(a) * 46; if (Math.abs(x) < M - 40 && Math.abs(z) < M - 40 && altura(x, z) > 1.5 && W.inclina(x, z) < .6 && !LUGARES.some(l => distP(l, x, z) < l.r)){ const t = s > .5 ? (Math.random() < .25 ? 'bruto' : 'orc') : Math.random() < .5 ? 'lobo' : z < -220 && Math.random() < .35 ? 'troll' : dist({x, z}, lugar('aranha')) < 110 ? 'aranha' : noite ? 'orc' : 'lobo', n = t === 'lobo' ? 3 : t === 'troll' || t === 'bruto' ? 1 : 2; for (let i = 0; i < n; i++) nasce(t, x + i * 2, z + i, {solto: true}); } }
}
/* o Olho: procura com um feixe de luz na Terra de Cinzas */
function simOlho(dt){
  const s = W.sombrio(p.x, p.z), vis = !J.fim; W.olho.visible = vis; const a = alvoOlho; a.cd -= dt; feixe.visible = disco.visible = vis && dist(a, p) < 400 && (s > .02 || distP(p, VULC.x, VULC.z) < 300); if (!vis) return;
  let tx = VULC.x + Math.sin(agora * .17) * 150 + Math.sin(agora * .43) * 40, tz = VULC.z + Math.cos(agora * .13) * 150; if (p.anel && s > .3){ tx = p.x; tz = p.z; } const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz) || 1, v = Math.min(d, (p.anel ? 16 : 11) * dt); a.x += dx / d * v; a.z += dz / d * v;
  const y = altura(a.x, a.z) + .4; disco.position.set(a.x, y, a.z); disco.scale.setScalar(a.r); const ox = OLHO.x, oy = OLHO.y, oz = OLHO.z, l = Math.hypot(a.x - ox, y - oy, a.z - oz); feixe.position.set((a.x + ox) / 2, (y + oy) / 2, (a.z + oz) / 2); feixe.scale.set(a.r, l, a.r); feixe.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(ox - a.x, oy - y, oz - a.z).normalize()); W.olho.lookAt(a.x, OLHO.y - 20, a.z);
  if (s > .3 && dist(a, p) < a.r && p.vivo && modo === 'jogo'){ p.corr = Math.min(100, p.corr + dt * 16); tremor.bater(.05); if (a.cd <= 0){ a.cd = 22; aviso('O Olho viu você', 'Saia da luz!', 2.2, true); S.sfx('zap', 1, .4); for (let i = 0; i < 2 + (J.dif > 1 ? 1 : 0); i++) nasce('orc', p.x + rnd(-16, 16), p.z + rnd(-16, 16), {est: 'caca', solto: true}); } }
}
function simGente(dt){
  for (const n of npcs){ const d = dist(n, p), ok = d < 150; if (n.comp && J.comp === n.comp) continue; n.bo.g.visible = ok; if (!ok) continue; const al = d < 6 ? Math.atan2(p.x - n.x, p.z - n.z) : n.a; n.bo.g.rotation.y += angDif(al, n.bo.g.rotation.y) * Math.min(1, dt * 4); n.bo.be.rotation.x = Math.sin(agora * 1.4 + n.x) * .06; n.bo.cb.rotation.y = Math.sin(agora * .6 + n.z) * .15; }
  for (const q of povo){ const ok = dist(q, p) < 110; q.b.g.visible = ok; if (!ok) continue; q.t -= dt; if (q.t <= 0){ q.t = rnd(3, 8); q.v = Math.random() < .65 ? 1.3 : 0; q.a = rnd(0, TAU); if (q.l.id === 'cidade' ? Math.abs(q.z - q.l.z) > 5 || q.x > q.l.x - 60 || q.x < q.l.x - 78 : dist(q, q.l) > q.rr) q.a = Math.atan2((q.l.id === 'cidade' ? q.l.x - 68 : q.l.x) - q.x, q.l.z - q.z); } if (q.v){ const h = altura(q.x, q.z), ox = q.x, oz = q.z; q.x += Math.sin(q.a) * q.v * dt; q.z += Math.cos(q.a) * q.v * dt; if (Math.abs(altura(q.x, q.z) - h) > .12){ q.x = ox; q.z = oz; q.t = 0; } if (W.colide(q, .4, h)) q.t = Math.min(q.t, .4); } anima(q.b, q.v, dt); q.b.g.position.set(q.x, altura(q.x, q.z), q.z); q.b.g.rotation.y += angDif(q.a, q.b.g.rotation.y) * Math.min(1, dt * 5); }
  if (comp){ const c = comp; c.t -= dt; c.golpe = Math.max(0, c.golpe - dt); let m = null, md = c.C.longe ? 24 : 14; if (!p.anel) for (const e of inis) if (e.vivo && e.est !== 'calmo'){ const d = dist(e, c); if (d < md){ md = d; m = e; } } let v = 0; const dp = dist(c, p);
    if (dp > 60){ c.x = p.x - Math.sin(yaw) * 6; c.z = p.z - Math.cos(yaw) * 6; }
    if (m && dp < 34){ c.a += angDif(Math.atan2(m.x - c.x, m.z - c.z), c.a) * Math.min(1, dt * 8); const al = c.C.longe ? 16 : 2 + (m.T.r || .5) * .6; if (md > al) v = 6.4; else if (c.t <= 0){ c.t = c.C.longe ? 1.3 : .9; c.golpe = .35; const dm = c.C.d + J.nivel * 1.5; if (c.C.longe){ const V = 42, l = Math.max(1, md); atira(c.x, altura(c.x, c.z) + 1.5, c.z, (m.x - c.x) / l * V, (m.y + m.b.g.scale.x - altura(c.x, c.z) - 1.5) / l * V + 4.5 * l / V, (m.z - c.z) / l * V, {meu: true, d: dm}); S.sfx('whoosh', .4, 1.6); } else fere(m, dm, m.x - c.x, m.z - c.z); } }
    else if (dp > 3.2){ c.a += angDif(Math.atan2(p.x - c.x, p.z - c.z), c.a) * Math.min(1, dt * 7); v = Math.min(18, 2 + (dp - 3) * 2.4); }
    c.x += Math.sin(c.a) * v * dt; c.z += Math.cos(c.a) * v * dt; W.colide(c, .4, altura(c.x, c.z)); anima(c.b, Math.min(v, 9), dt); if (c.golpe > 0) c.b.bd.rotation.x = -2.6 + (1 - c.golpe / .35) * 2.6; c.b.g.position.set(c.x, Math.max(-.95, altura(c.x, c.z)), c.z); c.b.g.rotation.y = c.a; }
}
function simLugar(){ for (const l of LUGARES) if (dist(l, p) < l.r + 8){ if (!J.vistos.includes(l.id)){ J.vistos.push(l.id); ganhaXp(30); S.sfx('score'); salva(); } if (p.lug !== l.id){ p.lug = l.id; if (tAviso <= 0 && modo === 'jogo') aviso(l.nome, l.sub, 2.8); } return; } p.lug = null; }
function simFolhas(){ for (const f of folhas) if (f.o.visible){ f.o.rotation.y = agora * 2; if (distP(p, f.x, f.z) < (p.mont ? 2.4 : 1.7) && Math.abs(p.y - f.o.position.y) < 3){ f.o.visible = false; J.folhas.push(f.i); S.sfx('coin'); ganhaXp(20); solta(f.x, p.y + 1, f.z, 14, '#dff4ff'); S.toast('Folha de prata ' + J.folhas.length + ' de ' + LIM_FOLHAS); if (J.folhas.length % 10 === 0){ J.moedas += 120; S.toast(J.folhas.length + ' folhas! Você ganhou 120 moedas', 3500); S.sfx('win'); } salva(); } } }

/* ---------- câmera ---------- */
let dcam = 5.6; const pc = {x: 0, y: 0, z: 0};
function camera(dt){
  const alvoD = p.mira ? 2.6 : p.mont ? distCam + 2 : distCam; dcam += (alvoD - dcam) * Math.min(1, dt * 7); const al = (p.mont ? 2.5 : 1.7), lado = p.mira ? .75 : 0, rx = -Math.cos(yaw) * lado, rz = Math.sin(yaw) * lado;
  const cx = p.x + rx, cy = p.y + al, cz = p.z + rz, cp = Math.cos(pitch), sp = Math.sin(pitch); let d = dcam; for (let k = .25; k <= 1; k += .125){ const x = cx - Math.sin(yaw) * cp * dcam * k, y = cy + sp * dcam * k, z = cz - Math.cos(yaw) * cp * dcam * k; if (y < altura(x, z) + .3 && k < .5 || W.dentro(x, y, z)){ d = Math.max(1, dcam * (k - .16)); break; } }
  let x = cx - Math.sin(yaw) * cp * d, y = cy + sp * d, z = cz - Math.cos(yaw) * cp * d; y = Math.max(y, altura(x, z) + .45, .3); const t = tremor.f; tremor.f *= Math.pow(.02, dt); cam.position.set(x + (Math.random() - .5) * t, y + (Math.random() - .5) * t, z + (Math.random() - .5) * t); cam.lookAt(cx + Math.sin(yaw) * 4 * cp, cy - sp * 4, cz + Math.cos(yaw) * 4 * cp);
  const fov = p.mira ? 48 : p.mont && p.v > 13 ? 70 : 62; if (Math.abs(cam.fov - fov) > .1){ cam.fov += (fov - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix(); }
}

/* ---------- interface ---------- */
const mini = $('mini').getContext('2d'); let LV = 1, AV = 1;
function desenhaMapa(g, tam, cx, cz, e, grande){
  g.save(); g.fillStyle = '#1a2a38'; g.fillRect(0, 0, tam, tam); const px = x => tam / 2 + (x - cx) * e, pz = z => tam / 2 + (z - cz) * e; g.imageSmoothingEnabled = true; g.drawImage(W.telaMapa, px(-M), pz(-M), W.LADO * e, W.LADO * e);
  g.strokeStyle = 'rgba(240,222,170,.75)'; g.lineWidth = Math.max(2, 5 * e); g.lineJoin = 'round'; for (const r of W.ESTRADAS){ g.beginPath(); r.n.forEach((n, i) => i ? g.lineTo(px(n[0]), pz(n[1])) : g.moveTo(px(n[0]), pz(n[1]))); g.stroke(); }
  const pt = (x, z, r, c) => { g.beginPath(); g.arc(px(x), pz(z), r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.7)'; g.stroke(); };
  for (const a of ACAMPS) if (!J.acamps.includes(a.i) && (grande || distP(p, a.x, a.z) < 220)) pt(a.x, a.z, grande ? 5 : 7, '#e8584a');
  for (const f of FAROIS) if (J.farois.includes(f.id)) pt(f.x, f.z, grande ? 5 : 7, '#ff9a3a'); else if (J.vistos.includes(f.id)) pt(f.x, f.z, grande ? 4 : 6, '#8a8a8a');
  if (!grande){ for (const n of npcs) if (n.bo.g.visible && n.loja) pt(n.x, n.z, 5, '#8fe0a8'); for (const e2 of inis) if (e2.vivo && e2.est !== 'calmo') pt(e2.x, e2.z, 5, '#ff3b30'); pt(cavalo.x, cavalo.z, 5, '#c98a5a'); }
  else { g.textAlign = 'center'; g.font = '700 15px sans-serif'; g.lineWidth = 4; for (const l of LUGARES) if (J.vistos.includes(l.id)){ g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(l.nome, px(l.x), pz(l.z) - 12); g.fillStyle = '#fff'; g.fillText(l.nome, px(l.x), pz(l.z) - 12); } if (J.vistos.includes('portao')){ g.strokeText('Montanha de Fogo', px(VULC.x), pz(VULC.z)); g.fillStyle = '#ffb08a'; g.fillText('Montanha de Fogo', px(VULC.x), pz(VULC.z)); } }
  for (const q of ativas.slice().reverse()){ const a = alvoDe(q); if (!a) continue; let x = px(a.x), z = pz(a.z); if (!grande){ const d = Math.hypot(x - tam / 2, z - tam / 2), m = tam / 2 - 16; if (d > m){ x = tam / 2 + (x - tam / 2) / d * m; z = tam / 2 + (z - tam / 2) / d * m; } } g.beginPath(); g.arc(x, z, grande ? 8 : 11, 0, 7); g.fillStyle = q.principal ? '#ffd23f' : '#8fe8ff'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#14171d'; g.stroke(); }
  g.translate(px(p.x), pz(p.z)); g.rotate(-p.a + PI); g.beginPath(); g.moveTo(0, -14); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#14171d'; g.stroke(); g.restore();
}
const v3 = new T.Vector3();
function tela(x, y, z){ v3.set(x, y, z).project(cam); return v3.z > 1 ? null : [(v3.x + 1) / 2 * LV, (1 - v3.y) / 2 * AV]; }
function marcas(){
  const g = g2; g.setTransform(ov2.width / LV, 0, 0, ov2.height / AV, 0, 0); g.clearRect(0, 0, LV, AV); g.textAlign = 'center'; g.lineJoin = 'round'; const esc = (s, x, y, c, f) => { g.font = f || '700 14px sans-serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
  let chefe = null;
  for (const e of inis) if (e.vivo){ if (e.T.chefe){ if (dist(e, p) < 60 && e.est !== 'calmo') chefe = e; } const al = (e.b.tipo === 'h' ? 2.15 : 1.75) * e.b.g.scale.x, d = dist(e, p); if (d > 45) continue; const t = tela(e.x, e.y + al, e.z); if (!t) continue; if (e.est === 'prepara') esc('!', t[0], t[1] - 10, '#ff5a3a', '800 26px sans-serif'); else if (e.est === 'tonto') esc('tonto', t[0], t[1] - 10, '#8fe8ff'); if (e.vista > 0 && !e.T.chefe){ g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(t[0] - 26, t[1] - 4, 52, 7); g.fillStyle = '#e8584a'; g.fillRect(t[0] - 25, t[1] - 3, 50 * lim(e.hp / e.max, 0, 1), 5); } }
  for (const n of npcs) if (n.bo.g.visible && dist(n, p) < 16){ const t = tela(n.x, altura(n.x, n.z) + 2.25 * (n.b.esc || 1), n.z); if (t){ const tem = H.lados.some(l => l.npc === n.id && !(l.id in J.lado)), pri = ativas.some(q => q.passo() && q.passo().t === 'fala' && q.passo().npc === n.id); esc((pri ? '★ ' : tem ? '? ' : '') + n.nome, t[0], t[1], pri ? '#ffd23f' : tem ? '#8fe8ff' : '#fff'); } }
  for (const n of numeros){ const t = tela(n.x, n.y + (1 - n.t) * 1.4, n.z); if (t){ g.globalAlpha = Math.min(1, n.t * 2); esc(n.s, t[0], t[1], n.c, '800 18px sans-serif'); g.globalAlpha = 1; } }
  const a = ativas[0] && alvoDe(ativas[0]); pilar.visible = false; if (a && p.vivo){ const d = dist(a, p), y = altura(a.x, a.z); if (d > 9){ pilar.visible = true; pilar.position.set(a.x, y + 45, a.z); const q = tela(a.x, y + 3, a.z); if (q && q[0] > 20 && q[0] < LV - 20) esc(Math.round(d) + ' m', q[0], lim(q[1] - 12, 60, AV - 90), '#ffd23f'); } }
  if (p.mira){ g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(LV / 2, AV / 2, 9, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.fillRect(LV / 2 - 1, AV / 2 - 1, 2, 2); }
  $('chefe').hidden = !chefe; if (chefe){ $('chefeN').textContent = chefe.T.n; $('chefeB').style.width = lim(chefe.hp / chefe.max * 100, 0, 100) + '%'; }
  const fo = ativas[0] && ativas[0].est && ativas[0].est.on && ativas[0].passo() && ativas[0].passo().t === 'anel'; if (fo){ g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(LV / 2 - 130, AV * .62, 260, 18); g.fillStyle = '#ffb03a'; g.fillRect(LV / 2 - 128, AV * .62 + 2, 256 * lim(ativas[0].est.f, 0, 1), 14); esc('Força de vontade', LV / 2, AV * .62 - 8, '#fff'); }
}
let tHud = 0;
function hud(dt){
  if (tAviso > 0 && (tAviso -= dt) <= 0) $('aviso').className = ''; $('dor').style.opacity = Math.max(p.dor * .8, p.vida < vidaMax() * .25 && p.vivo ? .35 + Math.sin(agora * 5) * .15 : 0); if ((tHud -= dt) > 0) return; tHud = .08;
  $('bVida').style.width = p.vida / vidaMax() * 100 + '%'; $('bFol').style.width = p.fol / folMax() * 100 + '%'; $('bAnel').style.width = p.corr + '%'; $('bAnel').parentNode.hidden = !J.anel && p.corr < 1; $('bXp').style.width = J.xp / precisa(J.nivel) * 100 + '%';
  $('moedas').textContent = num(J.moedas) + ' moedas'; $('itens').textContent = `Nível ${J.nivel} · ${J.pocoes} poções · ${J.flechas} flechas`; const hh = Math.floor(hora), mm = Math.floor((hora - hh) * 60 / 10) * 10; $('relogio').textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  const q = ativas[0], tf = $('tarefa'); tf.hidden = !q; if (q){ const l = ativas.find(k => !k.principal); tf.innerHTML = ''; const s = document.createElement('small'); s.textContent = q.def.n; tf.append(s, textoDe(q)); if (l){ const m = document.createElement('em'); m.textContent = l.def.n + ': ' + textoDe(l); tf.append(m); } }
  const pr = modo === 'jogo' && perto(); $('dica').hidden = !pr; if (pr) $('dica').textContent = st.classList.contains('toque') ? pr.n : 'E · ' + pr.n; const m = $('mini'); desenhaMapa(mini, m.width, p.x, p.z, .95, false);
  cv.style.filter = p.anel ? 'grayscale(.85) contrast(1.25) brightness(1.05)' : ''; $('veu').style.opacity = p.anel ? .55 + p.corr / 250 : p.corr > 50 ? (p.corr - 50) / 140 : 0;
}

/* ---------- música ---------- */
const no = n => n ? 440 * Math.pow(2, (n - 69) / 12) : 0;
const MUS = {calma: fx.musica({bpm: 66, vozes: [{notas: [62, 0, 66, 69, 0, 71, 69, 0, 67, 0, 66, 64, 0, 0, 62, 0, 64, 0, 66, 67, 0, 69, 66, 0, 64, 0, 62, 59, 0, 0, 62, 0].map(no), tipo: 'sine', vol: .028, dura: 1.8}, {notas: [38, 0, 45, 0, 50, 0, 45, 0, 43, 0, 47, 0, 50, 0, 47, 0, 40, 0, 47, 0, 52, 0, 47, 0, 45, 0, 49, 0, 52, 0, 49, 0].map(no), tipo: 'triangle', vol: .022, dura: 1.9}]}),
  luta: fx.musica({bpm: 132, vozes: [{notas: [38, 38, 0, 38, 41, 0, 38, 36, 38, 38, 0, 38, 43, 0, 41, 36].map(no), tipo: 'triangle', vol: .055}, {notas: [0, 0, 62, 0, 65, 0, 64, 62, 0, 0, 62, 0, 67, 65, 64, 57].map(no), tipo: 'square', vol: .009}]}),
  sombra: fx.musica({bpm: 58, vozes: [{notas: [38, 0, 0, 39, 0, 0, 38, 0, 36, 0, 0, 38, 0, 0, 33, 0].map(no), tipo: 'sawtooth', vol: .014, dura: 2}, {notas: [0, 0, 62, 0, 0, 63, 0, 0, 0, 0, 57, 0, 0, 56, 0, 0].map(no), tipo: 'sine', vol: .02, dura: 1.8}]})};
let mAtual = null; function musica(){ const q = modo === 'menu' ? null : inis.some(e => e.vivo && e.est !== 'calmo' && dist(e, p) < 32) ? 'luta' : W.sombrio(p.x, p.z) > .4 || p.anel ? 'sombra' : 'calma'; if (q === mAtual) return; if (mAtual) MUS[mAtual].parar(); mAtual = q; if (q) MUS[q].tocar(); }

/* ---------- laço ---------- */
function ajusta(){ const r = cv.parentNode.getBoundingClientRect(); LV = Math.max(1, r.width); AV = Math.max(1, r.height); V.tamanho(LV, AV); const d = Math.min(2, window.devicePixelRatio || 1); ov2.width = LV * d; ov2.height = AV * d; cam.aspect = LV / AV; cam.updateProjectionMatrix(); }
addEventListener('resize', ajusta);
let ant = 0, tSalva = 0, tMus = 0;
function passo(dt){
  agora += dt; lerPad(dt);
  if (modo === 'jogo'){ hora = (hora + dt / 30) % 24; simHeroi(dt); simInimigos(dt); povoa(dt); simFolhas(); simOlho(dt); for (const q of ativas.slice()) if (modo === 'jogo') passoMissao(q, dt); if (modo === 'jogo') simLugar(); if ((tSalva += dt) > 15){ tSalva = 0; if (p.vivo) salva(); } }
  if (modo !== 'menu' || !iniciado){ simCavalo(dt); simGente(dt); if (!iniciado) yaw += dt * .06; }
  poseHeroi(modo === 'menu' && iniciado ? 0 : dt); passoPart(dt); for (let i = numeros.length - 1; i >= 0; i--) if ((numeros[i].t -= dt) <= 0) numeros.splice(i, 1);
  camera(dt); W.clima(hora, agora, dt, p, cena, p.anel); if (iniciado){ marcas(); hud(dt); } if ((tMus -= dt) < 0){ tMus = .5; musica(); }
}
function laco(t){ requestAnimationFrame(laco); const dt = Math.min(.05, (t - ant) / 1000 || .016); ant = t; passo(dt); V.desenha(dt); }

/* ---------- início ---------- */
p.y = altura(p.x, p.z); ajusta(); placar();
function comeca(){ iniciado = true; refazMissoes(); if (J.comp) chamaComp(J.comp); fecha(); salva(); if (toque && !st.classList.contains('cheio')) cheia(); }
abre(`<div class="eyebrow">Mundo aberto</div><h2>Terras do Anel</h2><p>Um anel esquecido pode acabar com o mundo. Leve-o da toca mais tranquila do Vale Verde até a Montanha de Fogo.</p><div class="row">${temSalvo ? `<button class="btn primary" id="bC">Continuar (missão ${Math.min(J.mis + 1, H.missoes.length)})</button><button class="btn" id="bN">Nova jornada</button>` : '<button class="btn primary" id="bN">Começar</button>'}</div>`);
if ($('bC')) $('bC').onclick = comeca;
$('bN').onclick = () => { if (!temSalvo){ novaJornada(); if (toque) cheia(); return; } abre('<div class="eyebrow">Tem certeza?</div><h2>Nova jornada</h2><p>Sua jornada atual será apagada. Vitórias e recorde ficam.</p><div class="row"><button class="btn" id="dS">Apagar e começar</button><button class="btn primary" id="dN">Continuar a atual</button></div>'); $('dS').onclick = novaJornada; $('dN').onclick = comeca; };
requestAnimationFrame(laco);
})();
