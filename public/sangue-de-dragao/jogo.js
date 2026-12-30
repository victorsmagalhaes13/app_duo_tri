/* Sangue de Dragão — jogo: cavaleiro, dragões, inimigos, missões e interface.
   O mundo vem de mundo.js e os textos de historia.js. */
(function(){
'use strict';
const S = Salao, fx = S.fx, T = window.THREE, $ = id => document.getElementById(id), K = 'sangue-de-dragao:';
const cv = $('c'), marcas = $('marcas'), g2 = marcas.getContext('2d'), st = $('stage');
function caixaSimples(t, p){ $('cx').innerHTML = `<h2>${t}</h2><p>${p}</p>`; }
if (!T){ caixaSimples('Não deu para carregar o 3D', 'Recarregue a página com internet ligada.'); return; }
let toque = window.matchMedia('(pointer: coarse)').matches, renderer;
try { renderer = new T.WebGLRenderer({canvas: cv, antialias: false, powerPreference: 'high-performance'}); }
catch(e){ caixaSimples('Seu navegador não abre jogos em 3D', 'Ative a aceleração de vídeo ou tente outro navegador.'); return; }
const V = S.visual3d(T, renderer, {leve: toque, raio: 78, chao: '#56683a', sat: 1.16, nubla: .52, pal: {dia: ['#1b66c8', '#b9dcf0'], tarde: ['#40428c', '#ff9656']}});
if (toque) st.classList.add('toque');

const PI = Math.PI, TAU = PI * 2, rnd = (a, b) => a + Math.random() * (b - a), ri = n => Math.floor(Math.random() * n);
const angDif = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const distP = (a, x, z) => Math.hypot(a.x - x, a.z - z), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const num = n => Math.floor(n).toLocaleString('pt-BR');
const W = criaMundo(T, toque, V), H = window.HISTORIA, {altura, piso, bate, LUGARES, lugar, Malha, M, lim, mist, suave} = W;
const cena = new T.Scene(), cam = new T.PerspectiveCamera(64, 1, .3, 2600);
cena.fog = new T.Fog('#a8cce0', 200, toque ? 900 : 1500); cena.add(W.grupo);
const hemi = new T.HemisphereLight('#dfeeff', '#6a5a48', .75), sol = new T.DirectionalLight('#fff2d8', .9); cena.add(hemi, sol, sol.target);
V.monta(cena, cam, sol, hemi);

/* ---------- estado salvo ---------- */
const NOVO = () => ({v: 1, x: -850, z: 628, hora: 9, vida: 100, xp: 0, nivel: 1, ouro: 20, pocoes: 2, espada: 0, armadura: 0, sela: 0, dragao: null, dragoes: [], lado: null, cast: {}, mis: 0, passo: 0, ovos: [], corr: {}, gloria: 0, fim: false, dia: 0, visto: ['ilha']});
let J = S.store.get(K + 'jogo', null); const temSalvo = !!(J && J.v === 1); J = Object.assign(NOVO(), temSalvo ? J : {});
const vidaMax = () => 100 + (J.nivel - 1) * 12, danoEsp = () => 16 + J.espada * 8 + J.nivel * 2;
const D = () => H.dragoes[J.dragao], dVidaMax = () => D().vida + J.sela * 60 + J.nivel * 10, danoFogo = () => (34 + J.nivel * 3) * D().fogo;
const precisa = n => Math.floor(100 * Math.pow(n, 1.3)), L = () => H.lados[J.lado || 'negro'];
const CORL = {negro: '#ff5a50', verde: '#5fd39a'};
const inimigo = () => J.lado === 'verde' ? 'negro' : 'verde';
const donoDe = l => J.cast[l.id] || l.cast;
function resolve(id){ return id === '@sede' ? L().sede : id === '@rival' ? L().rivalL : id === '@c1' ? L().c1 : id === '@c2' ? L().c2 : id; }
const txt = s => s.replace(/\{(\w+)\}/g, (_, k) => k === 'heroi' ? 'cavaleiro' : k === 'sede' || k === 'c1' || k === 'c2' ? lugar(L()[k]).nome : k === 'rivalL' ? lugar(L().rivalL).nome : L()[k] || '');
function salva(){ if (!iniciado) return; J.x = p.x; J.z = p.z; J.hora = hora; J.vida = Math.max(1, p.vida); S.store.set(K + 'jogo', J); placar(); }
function placar(){
  const r = Math.max(S.store.get(K + 'recorde', 0), J.gloria); if (r > S.store.get(K + 'recorde', 0)) S.store.set(K + 'recorde', r);
  $('sMis').textContent = Math.min(J.mis, H.missoes.length) + '/' + H.missoes.length; $('sRec').textContent = num(r); $('sOvo').textContent = J.ovos.length + '/' + W.OVOS.length; $('sDra').textContent = J.dragoes.length + '/4';
}
function ganha(xp, ouro){
  J.xp += xp; J.ouro += ouro; J.gloria += xp;
  while (J.xp >= precisa(J.nivel)){ J.xp -= precisa(J.nivel); J.nivel++; p.vida = vidaMax(); aviso('Nível ' + J.nivel, 'Você e seu dragão estão mais fortes'); S.sfx('oneup'); }
}

/* ---------- bonecos ---------- */
function peca(m, x, y, z, pai){ const o = m.mesh(); o.position.set(x, y, z); pai.add(o); return o; }
const malhaG = (geo, x, y, z, pai, mat) => { const o = new T.Mesh(geo, mat || V.matGente); o.castShadow = o.receiveShadow = !toque; o.position.set(x, y, z); pai.add(o); return o; };
const ARMAS = {
  espada: new V.Corpo().torno([[.03, 0], [.036, .06], [.03, .12], [.034, .2]], '#4a2a18').bola(0, -.02, 0, .05, .05, .05, '#d8a83a', {br: 1}).bola(0, .235, 0, .19, .028, .045, '#d8a83a', {br: 1}).poe(new T.CylinderGeometry(.045, .062, .82, 4), 0, .66, 0, '#eef4fa', {sz: .24, br: 1}).cone(0, 1.14, 0, .045, .16, '#eef4fa', {sz: .24, br: 1}).geo(),
  arco: new V.Corpo().tubo([[0, -.62, -.12, .012], [0, -.42, .1, .024], [0, 0, .2, .032], [0, .42, .1, .024], [0, .62, -.12, .012]], '#7a4520').tubo([[0, -.61, -.12, .006], [0, .61, -.12, .006]], '#efe6d0', {seg: 4, n: 1}).geo(),
};
const escudoG = c => new V.Corpo().bola(.0, 0, 0, .05, .42, .32, c).bola(-.012, 0, 0, .045, .45, .35, '#b8b4ac', {br: .92}).bola(.05, 0, 0, .05, .1, .1, '#d8a83a', {br: 1}).geo();
function boneco(o){
  const g = new T.Group(), c = new T.Group(); g.add(c); const pele = o.pele || '#e0b48c', rp = o.roupa || '#5a6a4a', cl = o.calca || '#3a322c', lg = o.largo || 1;
  const f = {pele, roupa: rp, calca: cl, largo: lg, metal: o.metal, saia: o.saia, faixa: o.faixa, olho: o.olho, cabelo: o.cabelo, longo: !!o.cabelo, barba: o.barba, elmo: o.elmo, coroa: o.coroa, gola: o.metal ? undefined : '#2a2018'}, G = V.gente;
  malhaG(G.tronco(f), 0, .82, 0, c); malhaG(G.cabeca(f), 0, 1.52, 0, c); const bg = G.braco(f), pg = G.perna(f);
  const be = malhaG(bg, .355 * lg, 1.42, 0, c), bd = malhaG(bg, -.355 * lg, 1.42, 0, c), pe = malhaG(pg, .13 * lg, .84, 0, c), pd = malhaG(pg, -.13 * lg, .84, 0, c);
  if (o.capa) malhaG(G.capa({capa: o.capa, largo: lg}), 0, 1.46, -.2 * lg, c).rotation.x = .14;
  if (o.arma) malhaG(ARMAS[o.arma], 0, -.66, .06, bd).rotation.x = PI / 2 - .25;
  if (o.escudo) malhaG(escudoG(o.escudo), .14, -.42, .06, be);
  g.scale.setScalar(o.esc || 1); cena.add(g); return {g, c, be, bd, pe, pd, f: 0};
}
function animaBoneco(b, vel, dt, golpe, blo){
  b.f += dt * (3 + vel * 1.25); const a = Math.min(.95, vel * .13), s = Math.sin(b.f) * a;
  b.pe.rotation.x = s; b.pd.rotation.x = -s; b.be.rotation.x = blo ? -1.3 : -s * .8; b.be.rotation.z = blo ? -.5 : 0; b.bd.rotation.x = golpe > 0 ? -2.4 + (1 - golpe) * 3 : s * .8; b.c.position.y = Math.abs(Math.cos(b.f)) * a * .07;
}

/* ---------- dragões ---------- */
const matEscama = V.mat({vertexColors: true, roughness: .5}, 'escama', {relevo: .09}), matAsa = V.mat({vertexColors: true, side: T.DoubleSide, roughness: .62}, 'pele', {relevo: .05}), matOlho = V.brilha(new T.MeshBasicMaterial({color: '#ffc21a'}), 3);
/* couro da asa entre dois dedos, com folga e borda recortada */
function couro(m, lado, o, dedos, cor){
  const a = new T.Color(cor).multiplyScalar(.5), b = new T.Color(cor), n = toque ? 4 : 7, k = new T.Color();
  for (let d = 0; d < dedos.length - 1; d++){ const A = dedos[d], B = dedos[d + 1], q = (i, j) => { const u = i / n, v = j / n, s = Math.sin(u * PI), r = v * (1 - s * .17 * v), p = [0, 1, 2].map(e => o[e] + (mist(A[e], B[e], u) - o[e]) * r); return {p: [p[0] * lado, p[1] - s * v * .24, p[2]], c: k.copy(a).lerp(b, s * .75 + (1 - v) * .2).multiplyScalar(1 - v * .12).toArray()}; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++){ const P = [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]; for (const e of lado > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]){ m.p.push(...P[e].p); m.c.push(...P[e].c); m.n.push(0, 1, 0); m.b.push(0); } } }
  return m;
}
function asaG(m){ const g = m.geo(); g.computeVertexNormals(); return g; }
const modelosD = new Map(); // peças prontas por dragão: o mesmo dragão volta a aparecer sem refazer as malhas
function pecasDragao(d){
  const ch = [d.cor, d.ventre, d.asa].join(); if (modelosD.has(ch)) return modelosD.get(ch);
  const C = V.Corpo, osso = '#e8dcc0', esp = '#' + new T.Color(d.cor).multiplyScalar(.36).getHexString(), claro = '#' + new T.Color(d.cor).lerp(new T.Color('#ffffff'), .12).getHexString(), P = {}, sombreia = m => m.tinge((x, y) => 1.02 - suave(-.2, 1.6, y) * .3);
  const espinho = (m, y, z, h) => m.tubo([[0, y - .15, z + .12, h * .2], [0, y + h * .5, z - h * .12, h * .13], [0, y + h, z - h * .6, .01]], esp, {seg: 5, n: 4});
  { const m = new C().torno([[.02, -2.75], [.62, -2.4], [.95, -1.6], [1.02, -.6], [1.22, .5], [1.2, 1.3], [.86, 2.05], [.6, 2.6]], d.cor, {rx: PI / 2, sx: .98, sz: 1.06}).torno([[.02, -2.3], [.6, -1.7], [.82, -.6], [1, .5], [.98, 1.4], [.6, 2.25], [.3, 2.6]], d.ventre, {rx: PI / 2, y: -.26, sx: .86, sz: 1.03});
    for (const s of [-1, 1]) m.bola(s * .78, .5, 1.05, .5, .62, .85, claro, {rz: -s * .4}).bola(s * .72, -.12, -1.45, .52, .82, .92, claro, {rx: .3}).bola(s * .74, -.3, .95, .42, .7, .6, d.cor);
    sombreia(m); for (let i = 0; i < 11; i++) espinho(m, 1.24 - Math.pow((i - 3.5) / 9, 2) * 1.3, 2.1 - i * .44, .72 - Math.abs(i - 3) * .035);
    m.bola(0, 1.24, .55, .46, .15, .62, '#5a2c18').bola(0, 1.42, .02, .36, .28, .12, '#6e3a20').tubo([[-.98, .2, .6, .06], [-.7, 1.02, .6, .06], [0, 1.36, .6, .06], [.7, 1.02, .6, .06], [.98, .2, .6, .06]], '#3a1e10', {seg: 6}).bola(0, 1.4, 1.05, .1, .16, .1, '#d8a83a', {br: 1}); P.corpo = m.geo(); }
  P.pesc = [0, 1, 2, 3, 4].map(i => { const r = .68 - i * .07, m = new C().torno([[r * .7, -.42], [r, -.12], [r * .96, .35], [r - .06, .85], [r * .74, 1.22]], d.cor, {rx: PI / 2}).torno([[r * .5, -.4], [r * .84, -.1], [r * .8, .4], [r * .7, .9], [r * .5, 1.2]], d.ventre, {rx: PI / 2, y: -r * .24}); sombreia(m.dobra((p, j) => 0)); espinho(m, r * .96, .1, .5); espinho(m, r * .92, .6, .46); return m.geo(); });
  { const m = new C().bola(0, .08, .28, .46, .42, .66, d.cor).torno([[.36, .3], [.34, .8], [.27, 1.35], [.24, 1.72], [.13, 1.95], [.01, 2]], d.cor, {rx: PI / 2, y: .02, sx: 1.08, sz: .8}).bola(0, .2, 1.1, .13, .1, .62, claro).bola(0, .1, 1.82, .2, .13, .16, claro);
    for (const s of [-1, 1]){ m.bola(s * .3, .32, .55, .14, .1, .34, claro, {ry: -s * .2, rz: -s * .3}).bola(s * .34, -.08, .2, .22, .28, .42, d.cor).bola(s * .1, .2, 1.86, .05, .04, .06, '#120a08');
      m.tubo([[s * .26, .36, .05, .15], [s * .42, .66, -.45, .12], [s * .5, .74, -1.05, .075], [s * .42, .98, -1.6, .01]], osso).tubo([[s * .42, .1, -.02, .1], [s * .66, .14, -.42, .065], [s * .74, .3, -.82, .01]], osso).tubo([[s * .38, -.22, .1, .08], [s * .54, -.32, -.24, .05], [s * .58, -.28, -.5, .01]], osso);
      for (let i = 0; i < 6; i++) m.cone(s * (.27 - i * .018), -.2, .85 + i * .19, .035, i === 4 ? .28 : .17, '#fff6e2', {rx: PI, br: .3}); } espinho(m, .42, .5, .3); espinho(m, .46, .1, .42); P.cab = m.geo(); }
  { const m = new C(); for (const s of [-1, 1]) m.bola(s * .375, .2, .66, .075, .085, .12, '#fff'); P.olho = m.geo(); }
  { const m = new C().torno([[.34, -.1], [.3, .5], [.22, 1.1], [.19, 1.42], [.02, 1.6]], d.cor, {rx: PI / 2, y: -.04, sz: .45}).bola(0, .06, .75, .19, .05, .7, '#8a1414').bola(0, .1, .8, .09, .04, .6, '#d84a4a'); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) m.cone(s * (.24 - i * .02), .13, .6 + i * .2, .03, .15, '#fff6e2', {br: .3}); m.tubo([[0, -.15, 1.3, .07], [0, -.34, 1.36, .04], [0, -.46, 1.24, .01]], osso); P.boca = m.geo(); }
  P.cauda = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const r = .76 - i * .088, q = Math.max(.05, r - .09), m = new C().torno([[q * .7, -1.2], [q, -.9], [(r + q) / 2, -.4], [r, .1], [r * .8, .42]], d.cor, {rx: PI / 2}).torno([[q * .5, -1.15], [q * .8, -.8], [r * .82, 0], [r * .5, .4]], d.ventre, {rx: PI / 2, y: -r * .24}); sombreia(m); espinho(m, r * .92, -.05, .5 - i * .035); espinho(m, (r + q) * .45, -.6, .46 - i * .035); if (i === 7) m.bola(0, .02, -1.5, .62, .05, .95, d.asa).cone(0, 0, -2.6, .16, .9, d.asa, {rx: -PI / 2, sz: .4}); return m.geo(); });
  { const m = new C().tubo([[0, .35, -.1, .5], [0, -.25, .22, .42], [0, -.72, -.12, .24], [0, -1.2, -.05, .19], [0, -1.55, .1, .22]], d.cor).bola(0, -1.6, .3, .3, .17, .46, d.cor); for (const k of [-1, 0, 1]) m.bola(k * .19, -1.62, .68, .1, .11, .26, claro, {ry: k * .25}).tubo([[k * .24, -1.58, .88, .075], [k * .27, -1.56, 1.06, .05], [k * .28, -1.7, 1.2, .008]], '#1a1210', {seg: 6}); m.tubo([[0, -1.55, -.1, .07], [0, -1.68, -.36, .01]], '#1a1210', {seg: 6}); P.perna = m.geo(); }
  for (const s of [1, -1]){
    const D0 = [[4.2, .3, .9], [4.4, .1, -2.9], [2.3, 0, -3.5], [0, -.1, -2.9]], m = couro(new C(), s, [0, 0, .2], D0, d.asa), g = asaG(m);
    P['asaA' + s] = g; P['ossoA' + s] = new C().tubo([[-s * .3, -.1, .1, .4], [s * .9, .1, .5, .3], [s * 2.3, .42, .95, .2], [s * 4.2, .3, .9, .17]], d.cor).tubo([[s * 4.2, .3, .9, .16], [s * 4.5, .5, 1.3, .1], [s * 4.45, .44, 1.75, .01]], osso, {seg: 6}).tubo([[s * .8, .06, .2, .09], [s * 1.6, .0, -1.8, .05], [s * 2.3, 0, -3.5, .02]], esp, {seg: 5}).bola(s * 4.2, .3, .9, .24, .22, .24, d.cor).geo();
    const D1 = [[6.4, 0, -.9], [5, 0, -3.1], [2.9, -.05, -4.1], [.2, -.2, -3.2]], h = asaG(couro(new C(), s, [0, 0, .3], D1, d.asa)); P['asaB' + s] = h;
    const o = new C(); D1.slice(0, 3).forEach((t, i) => o.tubo([[0, 0, .3, .15 - i * .02], [s * t[0] * .5, t[1] + .2, mist(.3, t[2], .5) + (i ? .12 : .5), .085], [s * t[0], t[1], t[2], .015]], i ? esp : d.cor, {seg: 6})); P['ossoB' + s] = o.geo();
  }
  modelosD.set(ch, P); return P;
}
function dragaoModelo(d){
  const P = pecasDragao(d), g = new T.Group(), c = new T.Group(); g.add(c); g.rotation.order = 'YXZ'; const poe = (geo, pai, mat, x, y, z) => malhaG(geo, x || 0, y || 0, z || 0, pai, mat || matEscama);
  poe(P.corpo, c); const pesc = [], cauda = []; let pai = new T.Group(); pai.position.set(0, .35, 2.3); c.add(pai);
  for (let i = 0; i < 5; i++){ poe(P.pesc[i], pai); const n = new T.Group(); n.position.z = 1; pai.add(n); pesc.push(pai); pai = n; }
  const cab = new T.Group(); pai.add(cab); pesc.push(cab); poe(P.cab, cab); poe(P.olho, cab, matOlho).castShadow = false; const boca = poe(P.boca, cab, null, 0, -.2, .2);
  pai = new T.Group(); pai.position.set(0, .05, -2.1); c.add(pai); for (let i = 0; i < 8; i++){ poe(P.cauda[i], pai); const n = new T.Group(); n.position.z = -1; pai.add(n); cauda.push(pai); pai = n; }
  const asas = [1, -1].map(s => { const a = new T.Group(); a.position.set(s * .8, .75, 1.1); c.add(a); poe(P['asaA' + s], a, matAsa); poe(P['ossoA' + s], a); const b = new T.Group(); b.position.set(s * 4.2, .3, .6); a.add(b); poe(P['asaB' + s], b, matAsa); poe(P['ossoB' + s], b); return {a, b, s}; });
  const pernas = []; for (const [x, z] of [[.95, .9], [-.95, .9], [.95, -1.4], [-.95, -1.4]]) pernas.push(poe(P.perna, c, null, x, -.45, z));
  g.scale.setScalar(d.esc * 1.25); cena.add(g); return {g, c, pesc, cauda, asas, pernas, boca, cab, f: rnd(0, 6)};
}
function animaDragao(m, dt, t, o){
  m.f += dt * (o.bate || 5); const f = Math.sin(m.f), ch = o.chao;
  for (const w of m.asas){ const k = ch ? .55 : f * (o.plana ? .16 : .6); w.a.rotation.z = w.s * k; w.b.rotation.z = w.s * (ch ? -2.3 : Math.sin(m.f - .9) * (o.plana ? .12 : .6)); w.a.rotation.y = w.s * (ch ? 1 : 0); }
  m.pesc.forEach((n, i) => { n.rotation.x = ch ? [-.5, -.25, .05, .25, .25, .25][i] + Math.sin(t + i) * .02 : [-.2, -.1, .05, .1, .1, .05][i]; n.rotation.y = Math.sin(t * .9 + i * .4) * .04 + (o.vira || 0) * -.1; });
  m.cauda.forEach((n, i) => { n.rotation.y = Math.sin(t * 1.6 - i * .5) * .1 + (o.vira || 0) * .1; n.rotation.x = ch && i < 2 ? -.12 : Math.sin(t * 1.3 - i * .4) * .05; });
  m.pernas.forEach((n, i) => { n.rotation.x = ch ? (o.anda ? Math.sin(t * 8 + (i % 3 ? PI : 0)) * .5 : 0) : 1.1; }); m.boca.rotation.x = mist(m.boca.rotation.x, o.fogo ? .55 : .04, Math.min(1, dt * 10)); m.c.position.y = ch ? 0 : -f * .22;
}
const vt = new T.Vector3();
const bocaDe = m => (m.g.updateMatrixWorld(true), m.cab).localToWorld(vt.set(0, 0, 2)).clone();

/* ---------- partículas 3D ---------- */
const NP = toque ? 220 : 420, partG = new T.IcosahedronGeometry(1, 0), part = new T.InstancedMesh(new T.PlaneGeometry(4.4, 4.4), V.matHalo('#fff', 2.6), NP), escP = new T.Vector3(), posP = new T.Vector3();
part.frustumCulled = false; cena.add(part); const ps = Array.from({length: NP}, () => ({t: 0})), mz = new T.Matrix4(), cz = new T.Color(), cz2 = new T.Color(); let ip = 0;
for (let i = 0; i < NP; i++){ part.setMatrixAt(i, mz.makeScale(0, 0, 0)); part.setColorAt(i, cz.set('#fff')); }
function solta(x, y, z, vx, vy, vz, vida, r, c){ const q = ps[ip = (ip + 1) % NP]; Object.assign(q, {x, y, z, vx, vy, vz, t: vida, d: vida, r, c}); }
function faisca(x, y, z, n, c, v){ for (let i = 0; i < n; i++) solta(x, y, z, rnd(-v, v), rnd(0, v), rnd(-v, v), rnd(.3, .7), rnd(.1, .3) * (v > 6 ? 3 : 1), c); }
function passoPart(dt){
  for (let i = 0; i < NP; i++){ const q = ps[i]; if (q.t <= -1) continue; q.t -= dt; if (q.t <= 0){ q.t = -2; mz.makeScale(0, 0, 0); part.setMatrixAt(i, mz); continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const k = q.t / q.d, r = q.r * (1.4 - k * .8); mz.compose(posP.set(q.x, q.y, q.z), cam.quaternion, escP.set(r, r, r)); part.setMatrixAt(i, mz); part.setColorAt(i, cz.set(q.c).lerp(cz2.set('#ffffff'), k > .75 ? (k - .75) * 3 : 0).multiplyScalar(Math.min(1, k * 1.5))); }
  part.instanceMatrix.needsUpdate = true; part.instanceColor.needsUpdate = true;
}
/* chão em chamas */
const fogos = []; function acende(x, z, y){ if (fogos.length > 24 || fogos.some(f => distP(f, x, z) < 5)) return; fogos.push({x, y: Math.max(.3, y), z, t: 4}); }

/* ---------- cavaleiro ---------- */
const p = {x: J.x, z: J.z, y: 0, vy: 0, yaw: PI, vida: J.vida, fol: 100, rola: 0, rx: 0, rz: 0, blo: 0, atq: 0, rec: 0, bateu: false, inv: 0, voando: false, alvoBoneco: null};
p.y = altura(p.x, p.z);
const heroi = boneco({roupa: '#2c2a34', metal: '#4a4852', cabelo: '#f0ece0', capa: '#8a1f1f', faixa: '#c8322e', arma: 'espada', escudo: '#8a1f1f'});
const dr = {x: p.x + 10, y: 0, z: p.z + 10, yaw: 0, pit: 0, bank: 0, vel: 0, vida: 1, fogo: 100, est: 'chao', m: null, sopra: 0, cd: 0, alvo: null, ult: 0};
function poeDragao(id){ if (dr.m) tira(dr.m.g, true); J.dragao = id; dr.m = dragaoModelo(D()); dr.vida = dVidaMax(); dr.fogo = 100; }
if (J.dragao){ poeDragao(J.dragao); dr.y = altura(dr.x, dr.z); }
let hora = J.hora, iniciado = false, modo = 'menu', yaw = PI, pit = .16, zoom = 1, tempo = 0, patr = 60;
S.progresso(K + 'jogo', {jogando: () => iniciado, pausar: () => pausa(), salvar: () => salva()}); // jornada que chega da nuvem com a página aberta

/* ---------- inimigos ---------- */
const ent = [], proj = [];
const TIPOS = {
  soldado: {v: 46, d: 10, vel: 4.6, xp: 12, ouro: 5, b: () => ({metal: '#7a7e86', elmo: '#8a8e96', arma: 'espada', escudo: '#4a4e56'})},
  arqueiro: {v: 34, d: 9, vel: 3.8, xp: 13, ouro: 6, longe: true, b: () => ({elmo: '#5a5040', arma: 'arco'})},
  capitao: {v: 150, d: 16, vel: 4.8, xp: 50, ouro: 40, b: () => ({metal: '#c8a04a', elmo: '#c8a04a', arma: 'espada', escudo: '#6a5a2a', esc: 1.15, largo: 1.2})},
  morto: {v: 58, d: 12, vel: 4, xp: 18, ouro: 4, b: () => ({pele: '#9ab0a8', roupa: '#3a3a38', olho: '#6fd0ff', arma: 'espada'})},
  chefe: {v: 340, d: 20, vel: 4.6, xp: 140, ouro: 90, b: () => ({pele: '#101014', metal: '#26242c', elmo: '#18161c', olho: '#6fd0ff', arma: 'espada', capa: '#18161c', esc: 1.5, largo: 1.25}), chefe: true},
  besta: {v: 120, xp: 35, ouro: 20, fixo: true}, navio: {v: 190, xp: 45, ouro: 30, fixo: true}, palha: {v: 30, xp: 4, ouro: 0, fixo: true, manso: true}, ovelha: {v: 14, xp: 1, ouro: 0, vel: 2, manso: true},
  rider: {v: 420, xp: 160, ouro: 110, chefe: true, ar: true, d: 24}, reiDragao: {v: 900, xp: 400, ouro: 300, chefe: true, ar: true, d: 32},
};
const geoNavio = new Malha().caixa(0, -1, 0, 6, 4, 18, '#5a3a24').poe(new T.ConeGeometry(4.2, 7, 4), 0, 1, 12, '#5a3a24', {rx: PI / 2, rz: PI / 4}).caixa(0, 3, -7, 6, 3, 4, '#6a4a30').cil(0, 3, 0, .35, .25, 16, '#3a2a1e', 6).geo(), geoPalha = new Malha().cil(0, 0, 0, 1.6, 1.3, 2, '#d8b84a', 8).cil(0, 2, 0, 1.4, .1, 1.2, '#c8a43a', 8).geo();
const geoBesta = new Malha().caixa(0, 0, 0, 1.6, 1.4, 1.6, '#4a3424').caixa(0, 1.4, 0, .5, .5, 4, '#6a4a30').caixa(0, 1.5, 1, 5, .3, .4, '#3a2a1e').caixa(0, 1.9, .6, .14, .14, 4, '#c8ccd4').geo();
const geoOvelha = new Malha().bola(0, .9, 0, .6, '#f2efe6', {sz: 1.4, det: 0}).caixa(0, .9, .9, .34, .4, .4, '#2a2622').caixa(-.25, 0, .4, .14, .6, .14, '#2a2622').caixa(.25, 0, .4, .14, .6, .14, '#2a2622').caixa(-.25, 0, -.4, .14, .6, .14, '#2a2622').caixa(.25, 0, -.4, .14, .6, .14, '#2a2622').geo();
function cria(tipo, x, z, o = {}){
  const t = TIPOS[tipo], e = {tipo, t, x, z, y: 0, yaw: rnd(0, TAU), ox: x, oz: z, cd: rnd(1, 3), prep: 0, tonto: 0, quei: 0, ver: 0, golpe: 0, ...o}; e.max = e.vida = Math.round(t.v * (o.fraco ? .55 : t.manso ? 1 : 1 + J.nivel * .07));
  const lado = o.lado || inimigo();
  if (t.ar){ e.b = dragaoModelo(tipo === 'reiDragao' ? {cor: '#3f5a3a', ventre: '#9aa06a', asa: '#5a4a2a', esc: 2.1} : {cor: '#8a5a2a', ventre: '#d8b07a', asa: '#5a6a7a', esc: 1.1}); e.y = o.y || 95; e.vel = 30; e.fase = 0; e.boca = 0; e.esc = tipo === 'reiDragao' ? 2 : 1; }
  else if (t.b){ const b = t.b(); if (tipo !== 'morto' && tipo !== 'chefe' && !o.fraco){ b.roupa = W.CORES[lado].pano; b.faixa = W.CORES[lado].det; } e.b = boneco(b); e.y = o.y != null ? o.y : piso(x, z, altura(x, z)); }
  else { const g = {navio: geoNavio, palha: geoPalha, besta: geoBesta, ovelha: geoOvelha}[tipo]; e.b = {g: new T.Mesh(g, W.mats.cor)}; e.b.g.castShadow = true; if (tipo === 'navio'){ const v = new T.Mesh(new T.PlaneGeometry(10, 9), new T.MeshLambertMaterial({color: W.CORES[lado].det, side: T.DoubleSide})); v.position.set(0, 12, .6); e.b.g.add(v); } cena.add(e.b.g); e.y = o.y != null ? o.y : tipo === 'navio' ? 0 : altura(x, z); }
  ent.push(e); return e;
}
function some(e){ const i = ent.indexOf(e); if (i >= 0) ent.splice(i, 1); tira(e.b.g, e.t.b || e.t.ar); e.morto = true; }
function tira(g, apaga){ cena.remove(g); if (apaga) g.traverse(o => o.geometry && o.geometry.dispose()); }
function altMeio(e){ return e.t.ar ? 0 : e.tipo === 'navio' ? 5 : 1.1; }
const raioE = e => e.t.ar ? 5 * e.esc : e.tipo === 'navio' ? 10 : e.tipo === 'besta' ? 3 : 1.4;
function dano(e, v, fogo){
  if (e.morto) return; e.vida -= v; e.ver = 4; if (!fogo){ S.sfx('hit'); faisca(e.x, e.y + altMeio(e), e.z, 6, '#ffd98a', 3); }
  if (e.vida > 0) return;
  faisca(e.x, e.y + altMeio(e), e.z, e.t.ar || e.tipo === 'navio' ? 40 : 12, fogo ? '#ff8a3a' : '#e8584a', e.t.ar || e.tipo === 'navio' ? 14 : 4);
  if (e.t.fixo || e.t.ar){ S.sfx('boom', .7); treme = Math.max(treme, .5); }
  if (e.tipo === 'ovelha'){ if (dr.m && dr.vida < dVidaMax()){ dr.vida = Math.min(dVidaMax(), dr.vida + 45); S.toast('Seu dragão comeu: +45 de vida'); } }
  else { S.sfx('score'); ganha(e.t.xp, e.t.ouro); if (Math.random() < .12 && e.t.b){ J.pocoes++; S.toast('Você achou uma poção'); } }
  some(e);
}
function fere(v, src, fogo){
  if (modo !== 'jogo') return;
  if (p.voando){ if (dr.inv > 0) return; dr.vida -= v; S.sfx('hurt'); treme = Math.max(treme, .35); $('dor').style.opacity = .5; fx.vibrar(40); if (dr.vida <= 0) cai('Seu dragão foi derrubado'); return; }
  if (p.inv > 0 || p.rola > 0) return;
  if (p.blo > 0 && src && Math.abs(angDif(Math.atan2(src.x - p.x, src.z - p.z), p.yaw)) < 1.3 && !fogo){
    if (p.blo < .28 && src.t){ src.tonto = 2.2; S.sfx('clack'); S.toast('Defesa perfeita!', 900); return; }
    p.fol -= v * 1.3; S.sfx('clack', .6); if (p.fol > 0) return; v *= .5; p.fol = 0;
  }
  p.vida -= v * (1 - J.armadura * .12); p.inv = .35; S.sfx('hurt'); treme = Math.max(treme, .3); $('dor').style.opacity = .7; fx.vibrar(60); if (p.vida <= 0) cai('Você caiu');
}
function cai(m){
  for (const e of ent.slice()) some(e); for (const q of proj.splice(0)) cena.remove(q.m); for (const c in castV) delete castV[c]; passoE = null; patr = 60; corrida = null; limpaAneis(); doma = null; fogos.length = 0;
  const q = LUGARES.filter(l => l.vila || (l.cast && J.lado && donoDe(l) === J.lado)).sort((a, b) => dist(a, p) - dist(b, p))[0], per = Math.floor(J.ouro * .1); J.ouro -= per;
  p.voando = false; p.x = q.x; p.z = q.z + 22; p.y = piso(p.x, p.z, q.h); p.vy = 0; p.vida = vidaMax(); p.inv = 2; if (dr.m){ dr.est = 'chao'; dr.x = q.x + 12; dr.z = q.z + 32; dr.y = altura(dr.x, dr.z); dr.vida = Math.max(dr.vida, dVidaMax() * .6); dr.vel = 0; }
  S.sfx('lose'); aviso(m, `Você acordou em ${q.nome}` + (per ? ` e perdeu ${per} de ouro` : ''), true); prepara(); salva();
}
function atira(x, y, z, alvo, vel, d, tipo, dono){
  const dx = alvo.x - x, dy = alvo.y - y, dz = alvo.z - z, n = Math.hypot(dx, dy, dz) || 1, m = tipo === 'fogo' ? new T.Mesh(partG, V.brilha(new T.MeshBasicMaterial({color: '#ff8a2e'}), 5)) : new T.Mesh(new T.BoxGeometry(tipo === 'lanca' ? .3 : .06, tipo === 'lanca' ? .3 : .06, tipo === 'lanca' ? 5 : 1), W.matPau || (W.matPau = new T.MeshLambertMaterial({color: '#4a3a2c'})));
  if (tipo === 'fogo') m.scale.setScalar(1.6); cena.add(m); proj.push({x, y, z, vx: dx / n * vel, vy: dy / n * vel, vz: dz / n * vel, d, t: 4, m, tipo, dono, r: tipo === 'fogo' ? 4.5 : tipo === 'lanca' ? 3 : .9});
}
/* mira adiantada: onde o alvo vai estar */
function previsto(x, y, z, vel, erro){ const a = p.voando ? dr : p, t = Math.hypot(a.x - x, a.y - y, a.z - z) / vel, k = p.voando ? t : t * .4; return {x: a.x + (a.vx || 0) * k + rnd(-erro, erro), y: a.y + (p.voando ? (a.vyy || 0) * k : 1) + rnd(-erro, erro) * .5, z: a.z + (a.vz || 0) * k + rnd(-erro, erro)}; }
function anda(o, dx, dz, r){
  const tenta = (x, z) => { if (Math.abs(x) > M - 30 || Math.abs(z) > M - 30 || bate(x, o.y, z, r)) return false; const h = altura(x, z), a = altura(o.x, o.z); if (h < -.7 && h < a) return false; return !(h - a > Math.hypot(x - o.x, z - o.z) * 1.5 + .02 && h > o.y - .2); };
  if (bate(o.x, o.y, o.z, r)){ o.x += dx; o.z += dz; return true; } // preso: deixa sair
  if (tenta(o.x + dx, o.z)) o.x += dx; else dx = 0; if (tenta(o.x, o.z + dz)) o.z += dz; else dz = 0; return dx || dz;
}
function passoEnt(dt){
  const alvo = p.voando ? dr : p;
  for (const e of ent.slice()){
    if (e.morto) continue; const dd = dist(e, alvo); e.ver -= dt; e.cd -= dt; e.tonto -= dt; e.golpe = Math.max(0, e.golpe - dt * 3);
    if (e.quei > 0){ e.quei -= dt; if (Math.random() < dt * 14) solta(e.x + rnd(-1, 1), e.y + rnd(0, 2), e.z + rnd(-1, 1), 0, 3, 0, .6, .5, '#ff8a3a'); dano(e, 9 * dt, true); if (e.morto) continue; }
    if (e.t.ar){ passoRider(e, dt); continue; }
    if (dd > 420 && !e.passo && !e.cast){ some(e); continue; }
    if (e.tipo === 'navio'){ e.y = Math.sin(tempo + e.ox) * .4; e.yaw += dt * .03; e.x += Math.sin(e.yaw) * dt * 1.5; e.z += Math.cos(e.yaw) * dt * 1.5; }
    if ((e.tipo === 'navio' || e.tipo === 'besta') && dd < 170 && p.voando){
      if (e.tipo === 'besta') e.yaw = Math.atan2(dr.x - e.x, dr.z - e.z);
      if (e.cd <= 0){ e.cd = rnd(2.6, 4); const q = previsto(e.x, e.y + 3, e.z, 75, 4 + dd * .04); atira(e.x, e.y + 3, e.z, q, 75, 26, 'lanca', e); S.sfx('whoosh', .6, .6); }
    } else if (e.tipo === 'ovelha'){ if (dr.m && dist(e, dr) < 30 || e.cd < -2){ e.cd = rnd(1, 4); e.yaw = rnd(0, TAU); } if (e.cd > 1.5) anda(e, Math.sin(e.yaw) * 2 * dt, Math.cos(e.yaw) * 2 * dt, .5); e.y = altura(e.x, e.z); }
    else if (e.t.b){
      let vel = 0; const perto = dd < (e.passo || e.cast ? 48 : 36);
      if (e.tonto > 0){}
      else if (p.voando){ if (e.t.longe && Math.hypot(dd, dr.y - e.y) < 90){ e.yaw = Math.atan2(dr.x - e.x, dr.z - e.z); if (e.cd <= 0){ e.cd = rnd(1.6, 3); atira(e.x, e.y + 1.5, e.z, previsto(e.x, e.y, e.z, 55, 4), 55, 5, 'flecha', e); } } }
      else if (perto){
        e.yaw += angDif(Math.atan2(p.x - e.x, p.z - e.z), e.yaw) * Math.min(1, dt * 7);
        if (e.prep > 0){ e.prep -= dt; if (e.prep <= 0){ e.golpe = 1; if (e.t.longe) atira(e.x, e.y + 1.4, e.z, previsto(e.x, e.y + 1.4, e.z, 34, .4), 34, e.t.d, 'flecha', e); else { S.sfx('whoosh', .5); if (dist3(e, p) < 2.5 + (e.t.chefe ? .9 : 0)) fere(e.t.d * (e.fraco ? .6 : 1 + J.nivel * .04), e); } e.cd = rnd(.9, 1.9) + (e.t.longe ? .8 : 0); } }
        else if (dd > (e.t.longe ? 22 : 2 + (e.t.chefe ? .5 : 0)) || Math.abs(e.y - p.y) > 2.4) vel = e.t.vel; else if (e.cd <= 0) e.prep = e.t.chefe ? .5 : .62;
      } else if (distP(e, e.ox, e.oz) > 6){ e.yaw = Math.atan2(e.ox - e.x, e.oz - e.z); vel = 2; }
      let sx = Math.sin(e.yaw) * vel * dt, sz = Math.cos(e.yaw) * vel * dt; for (const q of ent) if (q !== e && q.t.b && dist(q, e) < 1.2){ const n = dist(q, e) || 1; sx += (e.x - q.x) / n * dt * 2; sz += (e.z - q.z) / n * dt * 2; }
      if (sx || sz) anda(e, sx, sz, .5); const h = piso(e.x, e.z, e.y + .4); e.y = mist(e.y, h, Math.min(1, dt * 12)); animaBoneco(e.b, vel, dt, e.prep > 0 ? 1 : e.golpe, false);
      e.b.c.rotation.z = e.tonto > 0 ? Math.sin(tempo * 12) * .15 : 0;
    }
    e.b.g.position.set(e.x, e.y, e.z); e.b.g.rotation.y = e.yaw;
  }
}
/* cavaleiro inimigo no ar: persegue, cospe fogo, passa e dá a volta */
function passoRider(e, dt){
  const a = p.voando ? dr : {x: p.x, y: p.y + 2, z: p.z}; e.fase -= dt;
  const dx = a.x - e.x, dy = a.y - e.y, dz = a.z - e.z, d = Math.hypot(dx, dy, dz); let tx = dx, ty = dy, tz = dz;
  if (d < 38 * Math.sqrt(e.esc)) e.fase = rnd(2.2, 3.6);
  if (e.fase > 0){ const q = (e.giro || (e.giro = Math.random() < .5 ? 1 : -1)); tx = Math.sin(e.yaw + q * .7) * 60; tz = Math.cos(e.yaw + q * .7) * 60; ty = 12; } else e.giro = 0;
  if (d > 500){ e.x += dx * dt * .2; e.z += dz * dt * .2; }
  const difere = angDif(Math.atan2(tx, tz), e.yaw), gira = lim(difere, -1, 1) * dt * (e.esc > 1 ? .75 : .95); e.yaw += gira; e.vira = mist(e.vira || 0, lim(-difere, -1, 1), dt * 3);
  const pp = lim(Math.atan2(ty, Math.hypot(tx, tz)), -.7, .7), vel = e.esc > 1 ? 30 : 33; e.y = Math.max(altura(e.x, e.z) + 14, e.y + Math.sin(pp) * vel * dt, 12); e.x += Math.sin(e.yaw) * Math.cos(pp) * vel * dt; e.z += Math.cos(e.yaw) * Math.cos(pp) * vel * dt;
  e.boca -= dt;
  if (e.cd <= 0 && d < 115 && d > 12 && Math.abs(angDif(Math.atan2(dx, dz), e.yaw)) < .55){ e.cd = rnd(1.5, 2.7) / (e.esc > 1 ? 1.4 : 1); e.boca = .5; const b = bocaDe(e.b); atira(b.x, b.y, b.z, previsto(b.x, b.y, b.z, 62, 3), 62, e.t.d, 'fogo', e); S.sfx('launch', .5, .5); }
  e.b.g.position.set(e.x, e.y, e.z); e.b.g.rotation.set(-pp * .8, e.yaw, e.vira * .7); animaDragao(e.b, dt, tempo + e.ox, {fogo: e.boca > 0, vira: e.vira});
}
function passoProj(dt){
  for (let i = proj.length - 1; i >= 0; i--){
    const q = proj[i]; q.t -= dt; if (q.tipo !== 'fogo') q.vy -= 4 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.m.position.set(q.x, q.y, q.z); if (q.tipo === 'fogo'){ solta(q.x, q.y, q.z, rnd(-2, 2), rnd(-2, 2), rnd(-2, 2), .4, 1.2, '#ff7a2e'); } else q.m.lookAt(q.x + q.vx, q.y + q.vy, q.z + q.vz);
    const a = p.voando ? dr : {x: p.x, y: p.y + 1, z: p.z}; let fim = q.t <= 0;
    if (dist3(q, a) < q.r){ fere(q.d, q.dono || q, q.tipo === 'fogo'); fim = true; }
    else if (q.y < Math.max(altura(q.x, q.z), 0) || (q.tipo === 'flecha' && bate(q.x, q.y, q.z, 0))){ fim = true; if (q.tipo === 'fogo') acende(q.x, q.z, altura(q.x, q.z)); }
    if (fim){ if (q.tipo === 'fogo') faisca(q.x, q.y, q.z, 14, '#ff8a3a', 8); cena.remove(q.m); if (q.tipo === 'fogo') q.m.material.dispose(); proj.splice(i, 1); }
  }
  for (let i = fogos.length - 1; i >= 0; i--){ const f = fogos[i]; f.t -= dt; if (f.t <= 0){ fogos.splice(i, 1); continue; } if (Math.random() < dt * 14) solta(f.x + rnd(-2, 2), f.y + .3, f.z + rnd(-2, 2), 0, rnd(2, 5), 0, .7, .8, '#ff7a2e'); for (const e of ent) if (!e.t.ar && distP(e, f.x, f.z) < 3.4 && Math.abs(e.y - f.y) < 4) e.quei = 2; if (!p.voando && distP(p, f.x, f.z) < 2 && Math.abs(p.y - f.y) < 2 && p.inv <= 0) fere(5, null, true); }
}

/* ---------- castelos ---------- */
const castV = {};
function tomavel(l){ return J.lado && donoDe(l) !== J.lado && (l.id !== L().rivalL || J.mis >= H.missoes.length - 1); }
function passoCast(){
  for (const l of LUGARES) if (l.cast){
    const d = dist(l, p), v = castV[l.id];
    if (!v && d < 260 && tomavel(l)){
      const es = [], seu = {cast: l.id}; for (const b of l.bestas) es.push(cria('besta', b.x, b.z, {...seu, y: b.y}));
      const forte = l.id === L().rivalL ? 3 : 0; for (let i = 0; i < 5 + forte; i++) es.push(cria('soldado', l.x + rnd(-18, 18), l.z + rnd(6, 36), seu)); for (let i = 0; i < 3; i++) es.push(cria('arqueiro', l.x + rnd(-18, 18), l.z + rnd(4, 34), seu)); es.push(cria('capitao', l.x + rnd(-8, 8), l.z + 4, seu));
      castV[l.id] = es; aviso(l.nome, 'Castelo inimigo: destrua as balestras e vença a guarda', true);
    } else if (v){
      const r = v.filter(e => !e.morto);
      if (!r.length){ delete castV[l.id]; J.cast[l.id] = J.lado; W.pinta(l.id, J.lado); ganha(150, 150); aviso('Castelo conquistado!', `${l.nome} agora é seu: +25 de ouro por dia`); S.sfx('win'); salva(); }
      else if (d > 460){ r.forEach(some); delete castV[l.id]; }
    }
  }
}

/* ---------- personagens ---------- */
const npcs = H.npcs.map(n => { const l = lugar(n.l), o = {...n, x: l.x + n.d[0], z: l.z + n.d[1], i: 0}; o.y = piso(o.x, o.z, altura(o.x, o.z)); o.bo = boneco(n.b); o.bo.g.position.set(o.x, o.y, o.z); return o; });
const npcId = id => id === '@lider' ? L().npc : id;
const npcVis = n => !(n.id === 'rei' && J.lado === 'negro') && !(n.id === 'rainha' && J.lado === 'verde');
let fala = null;
function falar(n, linhas, fim){ fala = {q: n, l: linhas.map(txt), i: 0, fim}; modo = 'fala'; mostraFala(); soltaMouse(); solta0(); }
function mostraFala(){ $('falaCx').hidden = false; $('falaQ').textContent = fala.q; $('falaT').textContent = fala.l[fala.i]; S.sfx('tick'); }
function avancaFala(){ if (!fala) return; if (++fala.i < fala.l.length) return mostraFala(); $('falaCx').hidden = true; modo = 'jogo'; const f = fala.fim; fala = null; if (f) f(); if (modo === 'jogo') prendeMouse(); }
$('falaCx').addEventListener('click', avancaFala);

/* ---------- missões ---------- */
let passoE = null, pegos = [], itens = [], aneis = [], anelI = 0, corrida = null, doma = null;
const mis = () => H.missoes[J.mis], passo = () => mis() && mis().passos[J.passo];
function posPasso(s){
  if (!s) return null;
  if (s.t === 'fala'){ const n = npcs.find(q => q.id === npcId(s.npc)); return {x: n.x, y: n.y + 3, z: n.z}; }
  if (s.t === 'aneis'){ const a = aneis[anelI]; return a && !corrida ? {x: a.x, y: a.y, z: a.z} : null; }
  if (s.t === 'pega'){ const q = itens.find(i => !i.ok); return q ? {x: q.x, y: q.y + 2, z: q.z} : null; }
  if (s.t === 'luta' && passoE){ const v = passoE.filter(e => !e.morto).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (v) return {x: v.x, y: v.y + 3, z: v.z}; }
  if (s.t === 'doma'){ const l = LUGARES.filter(q => q.ninho && !J.dragoes.includes(q.ninho) && J.nivel >= H.dragoes[q.ninho].nivel).sort((a, b) => dist(a, p) - dist(b, p))[0] || lugar('ninhoA'); return {x: l.x, y: l.h + 4, z: l.z}; }
  if (s.l){ const l = lugar(resolve(s.l)); return {x: l.x, y: l.h + 6, z: l.z}; }
  return {x: s.x, y: Math.max(0, altura(s.x, s.z)) + 4, z: s.z};
}
const anelMat = V.brilha(new T.MeshBasicMaterial({color: '#ffd23f', transparent: true, opacity: .85}), 2.4), anelMat2 = new T.MeshBasicMaterial({color: '#8fb8d8', transparent: true, opacity: .4});
function fazAneis(pts){ limpaAneis(); anelI = 0; aneis = pts.map(([x, z, y]) => { const a = {x, z, y: Math.max(y, altura(x, z) + 18)}; a.m = new T.Mesh(new T.TorusGeometry(9, .55, 8, 48), anelMat2); a.m.position.set(a.x, a.y, a.z); cena.add(a.m); return a; }); aneis.forEach((a, i) => { const b = aneis[i + 1], c = aneis[i - 1] || a; a.m.lookAt(b ? b.x : 2 * a.x - c.x, a.y, b ? b.z : 2 * a.z - c.z); }); }
function limpaAneis(){ for (const a of aneis){ cena.remove(a.m); a.m.geometry.dispose(); } aneis = []; }
function prepara(){
  for (const i of itens) cena.remove(i.m); itens = []; passoE = null; if (!corrida) limpaAneis(); const s = passo(); if (!s) return;
  if (s.t === 'aneis' && !corrida) fazAneis(s.pts);
  if (s.t === 'pega') itens = s.pts.map(([x, z]) => { const m = new Malha().poe(new T.TorusGeometry(.6, .16, 5, 10, 4), 0, 1, 0, '#e8d8b0').cil(0, 0, 0, .7, .6, .5, '#5a5450', 6).mesh(), y = altura(x, z); m.position.set(x, y, z); cena.add(m); return {x, y, z, m}; });
  if (s.t === 'doma' && J.dragoes.some(d => H.dragoes[d].nivel)) avancaPasso();
  else if (s.t === 'castelo' && J.lado && donoDe(lugar(resolve(s.l))) === J.lado) avancaPasso();
}
function avancaPasso(){
  const m = mis(); if (!m) return; J.passo++; S.sfx('coin');
  if (J.passo >= m.passos.length){
    J.passo = 0; J.mis++; ganha(m.xp, m.ouro); aviso('Missão cumprida', `${m.n} · +${m.ouro} de ouro`); S.sfx('win');
    if (J.mis >= H.missoes.length && !J.fim){ J.fim = true; J.gloria += 1000; S.store.set(K + 'vitorias', S.store.get(K + 'vitorias', 0) + 1); salva(); prepara(); return setTimeout(fimJogo, 1800); }
  }
  prepara(); salva();
}
function passoMissao(dt){
  const s = passo(); if (!s || corrida && s.t === 'aneis') { passoAneis(dt); return; }
  if (s.t === 'ir'){ const q = posPasso(s); if (distP(p, q.x, q.z) < s.r) avancaPasso(); }
  else if (s.t === 'luta'){
    const l = s.l ? lugar(resolve(s.l)) : s;
    if (!passoE){ if (distP(p, l.x, l.z) < s.perto){ passoE = []; let k = 0; for (const [tp, n] of s.ini) for (let i = 0; i < n; i++){ const a = rnd(0, TAU), r = s.mar ? 30 + i * 22 : s.ar ? 70 : 5 + i * 2.5, e = cria(tp, l.x + Math.cos(a) * r, l.z + Math.sin(a) * r, {passo: true, fraco: s.fraco}); e.nome = s.nomes ? s.nomes[k++] : TIPOS[tp].chefe ? s.nome : ''; passoE.push(e); } if (!s.ini.every(q => q[0] === 'palha')) aviso(s.mar ? 'Frota à vista!' : s.ar ? 'Dragão inimigo!' : 'Inimigos!', '', true); } }
    else if (passoE.every(e => e.morto)) avancaPasso();
    else if (passoE.every(e => e.morto || (distP(p, e.x, e.z) > 620 && !e.t.ar))){ passoE.forEach(e => e.morto || some(e)); passoE = null; }
  } else if (s.t === 'castelo'){ if (donoDe(lugar(resolve(s.l))) === J.lado) avancaPasso(); }
  else if (s.t === 'doma'){ if (J.dragoes.some(d => H.dragoes[d].nivel)) avancaPasso(); }
  passoAneis(dt);
}
function passoAneis(dt){
  if (corrida){ corrida.t -= dt; if (corrida.t <= 0){ S.toast('O tempo acabou'); S.sfx('lose'); corrida = null; limpaAneis(); prepara(); return; } }
  if (!aneis.length) return; aneis.forEach((a, i) => { a.m.material = i === anelI ? anelMat : anelMat2; a.m.visible = i >= anelI; });
  const a = aneis[anelI]; if (a && p.voando && dist3(a, dr) < 11.5){ anelI++; S.sfx('coin', 1, 1 + anelI * .06); faisca(a.x, a.y, a.z, 20, '#ffd23f', 10);
    if (anelI >= aneis.length){ if (corrida){ const c = corrida, pri = !J.corr[c.c.nome]; J.corr[c.c.nome] = 1; corrida = null; limpaAneis(); ganha(pri ? 120 : 30, pri ? 120 : 25); aviso('Corrida vencida!', pri ? '+120 de ouro' : '+25 de ouro'); S.sfx('win'); prepara(); salva(); } else { limpaAneis(); avancaPasso(); } } }
}

/* ---------- ovos, ovelhas, ninhos, largadas ---------- */
const ovos = W.OVOS.map(([x, z], i) => { const m = new Malha().bola(0, .7, 0, .6, ['#b3302a', '#4a8a5a', '#d8a840', '#6fa8d8', '#8a5ab0'][i % 5], {sy: 1.35}).cil(0, 0, 0, 1, .8, .3, '#6a5a4a', 7).mesh(); m.position.set(x, altura(x, z), z); m.visible = !J.ovos.includes(i); cena.add(m); return {x, z, y: altura(x, z), i, m}; });
const largadas = H.corridas.map(c => { const [x, z, y] = c.pts[0], m = new T.Mesh(new T.OctahedronGeometry(3), new T.MeshBasicMaterial({color: '#5ad2e6', transparent: true, opacity: .8})), q = {c, x, z, y: Math.max(y, altura(x, z) + 18) + 22, m}; m.position.set(x, q.y, z); cena.add(m); return q; });
const selv = LUGARES.filter(l => l.ninho).map(l => { const d = H.dragoes[l.ninho], m = dragaoModelo(d), q = {l, id: l.ninho, d, m, x: l.x, y: l.h, z: l.z - 6, yaw: rnd(0, 3)}; m.g.position.set(q.x, q.y + 2.45 * d.esc, q.z); return q; });
function passoExtra(dt){
  for (const o of ovos) if (o.m.visible){ o.m.rotation.y += dt; if (!p.voando && dist3(o, p) < 2.6){ o.m.visible = false; J.ovos.push(o.i); ganha(30, 25); S.sfx('power'); S.toast(`Ovo de pedra ${J.ovos.length} de ${ovos.length} · +25 de ouro`); if (J.ovos.length === ovos.length){ ganha(400, 500); aviso('Todos os ovos!', '+500 de ouro'); } salva(); } }
  for (const q of largadas){ q.m.rotation.y += dt; q.m.visible = !corrida && J.mis > 1; }
  let ov = 0; for (const e of ent) if (e.tipo === 'ovelha') ov++;
  if (ov < 5 && Math.random() < dt){ const a = rnd(0, TAU), r = rnd(70, 180), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = altura(x, z); if (h > 4 && h < 60 && W.livre(x, z, 1) && W.incl(x, z) < .5) for (let i = 0; i < 3; i++) cria('ovelha', x + rnd(-5, 5), z + rnd(-5, 5)); }
  if (J.lado && J.mis < H.missoes.length) patr -= dt; else if (J.lado) patr -= dt * .6;
  if (patr <= 0){ patr = rnd(80, 130); const longe = LUGARES.every(l => dist(l, p) > 150); if (longe && !passoE && !corrida){
    if (p.voando && J.nivel >= 4 && Math.random() < .35){ const e = cria('rider', dr.x - Math.sin(yaw) * 160, dr.z - Math.cos(yaw) * 160, {y: dr.y + 30}); e.vida = e.max = e.max * .6; e.nome = 'Cavaleiro errante'; aviso('Dragão inimigo!', 'Um cavaleiro caça você', true); }
    else { const a = rnd(0, TAU), x = p.x + Math.cos(a) * 60, z = p.z + Math.sin(a) * 60; if (altura(x, z) > 2){ for (let i = 0; i < 3; i++) cria(i ? 'soldado' : 'arqueiro', x + i * 2, z); if (!p.voando) S.toast('Patrulha inimiga por perto'); } } } }
  for (const q of selv){ q.m.g.visible = !J.dragoes.includes(q.id) && dist(q, p) < 700; if (!q.m.g.visible) continue; const ol = dist(q, p) < 45; if (ol) q.yaw += angDif(Math.atan2(p.x - q.x, p.z - q.z), q.yaw) * Math.min(1, dt * 2); q.m.g.rotation.y = q.yaw; animaDragao(q.m, dt, tempo, {chao: true, bate: 1, fogo: doma && doma.q === q && doma.bravo > 0}); }
  if (doma) passoDoma(dt);
}
/* domar: segure E enquanto o dragão está calmo; solte quando ele rugir */
function passoDoma(dt){
  const d = doma, seg = tecla.KeyE || tb.t5 || pad.usa; if (p.voando || dist(d.q, p) > 18){ doma = null; S.toast('Você se afastou'); return; }
  if (d.graca > 0) d.graca -= dt;
  if (d.bravo > 0){ d.bravo -= dt; if (seg && d.graca <= 0){ fere(16, null, true); d.v = Math.max(0, d.v - 22); d.graca = .7; faisca(p.x, p.y + 1, p.z, 20, d.q.d.chama, 5); } if (d.bravo <= 0) d.prox = rnd(1.1, 2.6); }
  else { if (seg) d.v += dt * 11; d.prox -= dt; if (d.prox <= 0){ d.bravo = rnd(1, 1.7); d.graca = .5; S.sfx('launch', 1, .35); treme = .25; } }
  if (doma && d.v >= 100){ doma = null; J.dragoes.push(d.q.id); tira(d.q.m.g, true); const ant = J.dragao; poeDragao(d.q.id); dr.est = 'chao'; dr.x = d.q.x; dr.z = d.q.z; dr.y = altura(dr.x, dr.z); dr.yaw = d.q.yaw; ganha(200, 100); aviso(D().nome + ' é seu!', ant ? `${H.dragoes[ant].nome} espera por você no menu de pausa` : ''); S.sfx('win'); salva(); }
}

/* ---------- o que o botão Usar faz ---------- */
function alvoUso(){
  if (p.voando){ const q = largadas.find(a => a.m.visible && dist3(a, dr) < 26); return q ? {t: 'Começar: ' + q.c.nome, f(){ corrida = {c: q.c, t: q.c.tempo}; fazAneis(q.c.pts); S.sfx('launch'); S.toast(`Passe pelos anéis em ${q.c.tempo} segundos`); }} : null; }
  const s = passo();
  if (s && s.t === 'escolha' && distP(p, lugar(s.l).x, lugar(s.l).z) < 70) return {t: s.q === 'lado' ? 'Escolher um lado' : 'Escolher um dragão', f: () => escolha(s.q)};
  for (const n of npcs) if (npcVis(n) && dist3(n, p) < 4.2){
    if (s && s.t === 'fala' && npcId(s.npc) === n.id && !(J.lado && n.id === L().npc && lugar(n.l).cast !== J.lado)) return {t: 'Falar com ' + n.nome, f: () => falar(n.nome, s.d, avancaPasso)};
    if (n.loja) return {t: 'Comprar de ' + n.nome, f: loja}; if (n.falas) return {t: 'Falar com ' + n.nome, f: () => falar(n.nome, [n.falas[n.i++ % n.falas.length]])};
  }
  if (s && s.t === 'pega'){ const q = itens.find(i => !i.ok && dist3(i, p) < 3.4); if (q) return {t: 'Pegar', f(){ q.ok = true; q.m.visible = false; S.sfx('power'); S.toast(`${itens.filter(i => i.ok).length} de ${itens.length}`); if (itens.every(i => i.ok)) avancaPasso(); else for (let i = 0; i < 2; i++) cria('morto', q.x + rnd(-8, 8), q.z + rnd(-8, 8)); }}; }
  if (!doma) for (const q of selv) if (!J.dragoes.includes(q.id) && dist(q, p) < 14) return J.mis < 9 ? {t: 'Arisco demais. Volte na missão 10'} : J.nivel < q.d.nivel ? {t: `Precisa do nível ${q.d.nivel}`} : {t: 'Domar ' + q.d.nome, f(){ doma = {q, v: 0, bravo: 0, prox: 2, graca: 0}; S.toast((toque ? 'Segure Usar' : 'Segure E') + ' com calma. Solte quando ele rugir!', 3500); }};
  return null;
}
function usa(){ if (modo === 'fala') return avancaFala(); if (modo !== 'jogo') return; const a = alvoUso(); if (a && a.f) a.f(); }

/* ---------- ações ---------- */
function ataca(){ if (modo !== 'jogo' || p.voando || p.rec > 0 || p.rola > 0 || p.fol < 6) return; p.rec = .46; p.atq = 1; p.bateu = false; p.fol -= 6; p.yaw = mirado(); S.sfx('whoosh', .5, 1.2); }
/* ajuda de mira: gira para o inimigo mais perto na frente */
function mirado(){ let m = null, md = 6; for (const e of ent) if (e.t.b && !e.morto){ const d = dist(e, p); if (d < md && Math.abs(angDif(Math.atan2(e.x - p.x, e.z - p.z), yaw)) < 1.2){ md = d; m = e; } } return m ? Math.atan2(m.x - p.x, m.z - p.z) : yaw; }
function rolar(){ if (modo !== 'jogo' || p.voando || p.rola > 0 || p.fol < 18) return; p.fol -= 18; p.rola = .42; const d = dirMov(); const a = d ? Math.atan2(d.x, d.z) : p.yaw; p.rx = Math.sin(a) * 12; p.rz = Math.cos(a) * 12; p.yaw = a; S.sfx('whoosh', .4); }
function pula(){ if (modo !== 'jogo' || p.voando) return; if (p.y <= piso(p.x, p.z, p.y + .3) + .12 || p.nada){ p.vy = 7.4; S.sfx('jump', .5); } }
function pocao(){ if (modo !== 'jogo' || !J.pocoes) return; if (p.voando ? dr.vida >= dVidaMax() : p.vida >= vidaMax()) return; J.pocoes--; if (p.voando) dr.vida = Math.min(dVidaMax(), dr.vida + dVidaMax() * .35); else p.vida = Math.min(vidaMax(), p.vida + 55); S.sfx('power'); }
function montar(){
  if (modo !== 'jogo') return; if (!dr.m) return S.toast('Você ainda não tem um dragão');
  if (p.voando){
    const h = altura(dr.x, dr.z), c = piso(dr.x, dr.z, dr.y); if (h < .3) return S.toast('Não dá para pousar na água'); if (dr.y - c > 9) return S.toast('Desça mais para pousar (tecla C)');
    p.voando = false; dr.est = 'chao'; dr.vel = 0; dr.y = c; p.x = dr.x + Math.cos(dr.yaw) * 3; p.z = dr.z - Math.sin(dr.yaw) * 3; if (bate(p.x, c, p.z, .4) || Math.abs(altura(p.x, p.z) - c) > 3){ p.x = dr.x; p.z = dr.z; } p.y = piso(p.x, p.z, c + 1); p.vy = 0; p.yaw = yaw; pit = .16; S.sfx('thud'); return;
  }
  if (dr.est === 'chao' && dist3(dr, p) < 11 || dr.est === 'vem' && dist3(dr, p) < 16){ p.voando = true; doma = null; dr.est = 'montado'; dr.vel = 12; dr.y += 4; dr.yaw = yaw; dr.pit = .25; pit = -.1; S.sfx('launch', .8, .6); if (!J.dica){ J.dica = 1; S.toast('W acelera · Espaço sobe · C desce · clique solta fogo', 5000); } return; }
  if (dr.est !== 'vem'){ dr.est = 'vem'; if (dist(dr, p) > 130){ dr.x = p.x - Math.sin(yaw) * 90; dr.z = p.z - Math.cos(yaw) * 90; dr.y = p.y + 55; } S.sfx('flash', 1, .5); S.toast(D().nome + ' ouviu você'); }
}
/* a pé: manda o dragão soprar fogo no inimigo mais perto */
function ordena(){
  if (modo !== 'jogo' || p.voando || !dr.m) return; if (dr.cd > 0) return S.toast(`Seu dragão descansa: ${Math.ceil(dr.cd)} s`);
  const e = ent.filter(q => !q.t.manso && !q.t.ar && dist(q, p) < 60).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (!e) return S.toast('Nenhum inimigo por perto');
  if (dist(dr, p) > 130){ dr.x = p.x + 60; dr.z = p.z + 60; dr.y = p.y + 45; } dr.est = 'ataca'; dr.alvo = e; dr.lx = dr.x > e.x ? 12 : -12; dr.lz = dr.z > e.z ? 12 : -12; dr.lim = 9; dr.sopra = 2.4; dr.cd = 14; S.sfx('flash', 1, .5); S.toast('Fogo!', 900);
}
function dirMov(){
  let f = (tecla.KeyW || tecla.ArrowUp ? 1 : 0) - (tecla.KeyS || tecla.ArrowDown ? 1 : 0) - joy.y - pad.y, l = (tecla.KeyD || tecla.ArrowRight ? 1 : 0) - (tecla.KeyA || tecla.ArrowLeft ? 1 : 0) + joy.x + pad.x; const n = Math.hypot(f, l); if (n < .15) return null; if (n > 1){ f /= n; l /= n; }
  return {x: Math.sin(yaw) * f - Math.cos(yaw) * l, z: Math.cos(yaw) * f + Math.sin(yaw) * l, f, l, n: Math.min(1, n)};
}
const segFogo = () => mouseE || tb.t1 || pad.atq;
function passoPe(dt){
  p.rec -= dt; p.inv -= dt; p.atq = Math.max(0, p.atq - dt * 3); const d = dirMov(); let vel = 0; const ax = p.x, az = p.z;
  const blo = (tecla.KeyQ || mouseD || tb.t3 || pad.blo) && p.rola <= 0 && p.fol > 2; p.blo = blo ? p.blo + dt : 0;
  if (p.rola > 0){ p.rola -= dt; anda(p, p.rx * dt, p.rz * dt, .4); vel = 8; }
  else if (d){ const corre = (tecla.ShiftLeft || tecla.ShiftRight || pad.turbo || joy.forte) && p.fol > 1 && !blo; vel = (corre ? 8.8 : 5.2) * d.n * (blo ? .5 : p.rec > 0 ? .5 : 1) * (p.nada ? .6 : 1); if (corre) p.fol -= 9 * dt; if (p.rec <= 0 && !blo) p.yaw += angDif(Math.atan2(d.x, d.z), p.yaw) * Math.min(1, dt * 12); const n = Math.hypot(d.x, d.z) || 1; anda(p, d.x / n * vel * dt, d.z / n * vel * dt, .4); }
  if (blo) p.yaw += angDif(mirado(), p.yaw) * Math.min(1, dt * 12);
  p.vx = (p.x - ax) / dt; p.vz = (p.z - az) / dt;
  const h = piso(p.x, p.z, p.y + .4), ag = h < -.4; p.vy -= 20 * dt; p.y += p.vy * dt; p.nada = false; if (ag && p.y < -.9){ p.y = -.9; p.vy = 0; p.nada = true; } else if (p.y <= h){ if (p.vy < -16) fere((-p.vy - 16) * 5, null, true); p.y = h; p.vy = 0; } else if (p.vy <= 0 && p.y - h < .5){ p.y = h; p.vy = 0; }
  p.fol = Math.min(100, p.fol + (blo ? 4 : vel > 6 ? 0 : 20) * dt); if (p.fol < 0) p.fol = 0;
  if (p.atq > 0 && p.atq < .62 && !p.bateu){ p.bateu = true; for (const e of ent.slice()) if (!e.t.ar && !e.morto && Math.abs(e.y - p.y) < 2.5 && dist(e, p) < 2.7 + raioE(e) * .4 && Math.abs(angDif(Math.atan2(e.x - p.x, e.z - p.z), p.yaw)) < 1.1) dano(e, danoEsp() * (e.tonto > 0 ? 2 : 1) * rnd(.9, 1.1)); }
  if (vel > 1 && p.vy === 0 && (p.som = (p.som || 0) - dt * vel) < 0){ p.som = 3; S.sfx('step', .4); }
  heroi.g.position.set(p.x, p.y, p.z); heroi.g.rotation.set(0, p.yaw, 0); heroi.c.rotation.x = p.rola > 0 ? (1 - p.rola / .42) * TAU : 0; heroi.c.position.z = 0; animaBoneco(heroi, vel, dt, p.atq, blo); if (p.rola > 0) heroi.c.position.y = .3; heroi.pe.rotation.z = heroi.pd.rotation.z = 0;
}
function soproEm(dt, dir, mult){
  const b = bocaDe(dr.m), c = D().chama; for (let i = 0; i < (toque ? 2 : 3); i++){ const v = rnd(55, 75); solta(b.x, b.y, b.z, dir.x * v + rnd(-7, 7), dir.y * v + rnd(-7, 7), dir.z * v + rnd(-7, 7), rnd(.5, .85), rnd(.8, 1.7), c); }
  if ((dr.somF = (dr.somF || 0) - dt) < 0){ dr.somF = .22; S.sfx('whoosh', 1, .35); S.sfx('cushion', .6, .7); }
  for (const e of ent.slice()){ const dx = e.x - b.x, dy = e.y + altMeio(e) - b.y, dz = e.z - b.z, al = dx * dir.x + dy * dir.y + dz * dir.z; if (al < -4 || al > 66) continue; const fora = Math.hypot(dx - dir.x * al, dy - dir.y * al, dz - dir.z * al); if (fora < 2.5 + Math.max(0, al) * .1 + raioE(e)){ if (!e.t.fixo && !e.t.ar) e.quei = 3; dano(e, danoFogo() * mult * dt * (e.t.ar ? 1.6 : 1.15), true); } }
  for (let s = 8; s < 64; s += 4){ const x = b.x + dir.x * s, y = b.y + dir.y * s, z = b.z + dir.z * s, h = altura(x, z); if (y < Math.max(0, h)){ if (h > .2) acende(x, z, h); break; } }
}
const dirCam = new T.Vector3();
function passoVoo(dt){
  const d = dirMov(), f = d ? d.f : 0, l = d ? d.l : 0, turbo = (tecla.ShiftLeft || tecla.ShiftRight || tb.t2 || pad.turbo) && p.fol > 1;
  const av = (turbo ? 62 : f > .2 ? 38 : f < -.2 ? 7 : 24) * D().vel; dr.vel = mist(dr.vel, av, Math.min(1, dt * 1.6)); p.fol = lim(p.fol + (turbo ? -13 : 9) * dt, 0, 100); dr.inv = Math.max(0, (dr.inv || 0) - dt);
  if (l) yaw -= l * dt * .9; const dif = angDif(yaw, dr.yaw); dr.yaw += lim(dif, -1.1, 1.1) * Math.min(1, dt * 2.6); dr.bank = mist(dr.bank, lim(-dif * 1.1 + l * .25, -.9, .9), Math.min(1, dt * 4));
  const sob = (tecla.Space || tb.ta || pad.sobe ? 1 : 0) - (tecla.KeyC || tb.t3 || pad.desce ? 1 : 0); dr.pit = mist(dr.pit, lim(-(pit - .12) * 1.15 + sob * .6, -1, .95), Math.min(1, dt * 3));
  const ax = dr.x, ay = dr.y, az = dr.z; dr.x += Math.sin(dr.yaw) * Math.cos(dr.pit) * dr.vel * dt; dr.z += Math.cos(dr.yaw) * Math.cos(dr.pit) * dr.vel * dt; dr.y += (Math.sin(dr.pit) * dr.vel + sob * 12) * dt;
  dr.x = lim(dr.x, -M + 20, M - 20); dr.z = lim(dr.z, -M + 20, M - 20); dr.y = Math.min(dr.y, 290);
  const cx = bate(dr.x, dr.y - 1, dr.z, 1.5); if (cx) dr.y = Math.min(cx.topo + 2, dr.y + 45 * dt); const chao = Math.max(0, piso(dr.x, dr.z, dr.y + 2)) + 2.6; if (dr.y < chao) dr.y = chao;
  dr.vx = (dr.x - ax) / dt; dr.vyy = (dr.y - ay) / dt; dr.vz = (dr.z - az) / dt; dr.ult = tempo;
  p.x = dr.x; p.y = dr.y; p.z = dr.z; p.vy = 0;
  const g = dr.m.g; g.position.set(dr.x, dr.y, dr.z); g.rotation.set(-dr.pit * .85, dr.yaw, dr.bank);
  dr.sop = false; if (segFogo() && dr.fogo > 1 && !dr.seco){ dr.sop = true; dr.fogo -= 22 * dt; if (dr.fogo <= 1) dr.seco = true; cam.getWorldDirection(dirCam); dirCam.y -= .02; soproEm(dt, dirCam, 1); } else { dr.fogo = Math.min(100, dr.fogo + 15 * dt); if (dr.fogo > 25) dr.seco = false; }
  animaDragao(dr.m, dt, tempo, {bate: turbo ? 8 : dr.pit > .1 || f > .2 ? 6 : 4, plana: dr.pit < -.2 && !turbo, fogo: dr.sop, vira: dr.bank});
  g.updateMatrixWorld(true); const q = dr.m.c.localToWorld(vt.set(0, 1.15, .55)); heroi.g.position.set(q.x, q.y - .72, q.z); heroi.g.rotation.order = 'YXZ'; heroi.g.rotation.set(-dr.pit * .8, dr.yaw, dr.bank); heroi.c.rotation.x = .15; heroi.c.position.y = 0; heroi.pe.rotation.set(-1.2, 0, .5); heroi.pd.rotation.set(-1.2, 0, -.5); heroi.be.rotation.x = heroi.bd.rotation.x = -.9;
  if (dr.vel > 50 && Math.random() < dt * 20) solta(dr.x + rnd(-8, 8), dr.y + rnd(-3, 3), dr.z + rnd(-8, 8), -dr.vx * .3, -dr.vyy * .3, -dr.vz * .3, .4, .08, '#ffffff');
}
function passoLivre(dt){
  if (!dr.m || p.voando) return; dr.cd -= dt; dr.sop = false; dr.vida = Math.min(dVidaMax(), dr.vida + 2.5 * dt); dr.fogo = Math.min(100, dr.fogo + 15 * dt); let chao = false;
  const vai = (x, y, z, v) => { const dx = x - dr.x, dy = y - dr.y, dz = z - dr.z, n = Math.hypot(dx, dy, dz), k = Math.min(n, v * dt); if (n > .01){ dr.x += dx / n * k; dr.y += dy / n * k; dr.z += dz / n * k; if (Math.hypot(dx, dz) > 2) dr.yaw += angDif(Math.atan2(dx, dz), dr.yaw) * Math.min(1, dt * 4); } return n; };
  if (dr.est === 'vem'){ const a = p.yaw + 1.9, x = p.x + Math.sin(a) * 6.5, z = p.z + Math.cos(a) * 6.5, ag = altura(x, z) < .3, y = ag ? 3 : Math.max(altura(x, z), piso(x, z, p.y + 1)); if (vai(x, y, z, 36) < 2 && !ag){ dr.est = 'chao'; dr.y = piso(dr.x, dr.z, dr.y + 1); S.sfx('thud'); } }
  else if (dr.est === 'ataca'){ const e = dr.alvo; if (!e || e.morto || dr.sopra <= 0 || (dr.lim -= dt) <= 0){ dr.est = 'vem'; } else { const n = vai(e.x + dr.lx, e.y + 12, e.z + dr.lz, 48); if (n < 10){ dr.sopra -= dt; dr.sop = true; dr.yaw += angDif(Math.atan2(e.x - dr.x, e.z - dr.z), dr.yaw) * Math.min(1, dt * 8); const b = bocaDe(dr.m), v = new T.Vector3(e.x - b.x, e.y + 1 - b.y, e.z - b.z).normalize(); soproEm(dt, v, .8); } } }
  else { chao = true; dr.y = piso(dr.x, dr.z, dr.y + 1); }
  dr.m.g.position.set(dr.x, dr.y + (chao ? 2.45 * D().esc : 2.5), dr.z); dr.m.g.rotation.set(0, dr.yaw, 0); animaDragao(dr.m, dt, tempo, {chao, bate: 6, fogo: dr.sop});
}

/* ---------- entrada ---------- */
const tecla = {}, tb = {}, joy = {id: null, x: 0, y: 0, ox: 0, oy: 0, forte: false}, pad = {x: 0, y: 0}; let mouseE = false, mouseD = false, dedo = null, arrasta = null;
function solta0(){ for (const k in tecla) tecla[k] = false; for (const k in tb) tb[k] = false; mouseE = mouseD = false; joy.x = joy.y = 0; joy.id = null; dedo = null; }
const preso = () => document.pointerLockElement === cv;
function prendeMouse(){ if (toque || !cv.requestPointerLock) return; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch(e){} }
function soltaMouse(){ if (preso()) document.exitPointerLock(); }
let eraPreso = false; document.addEventListener('pointerlockchange', () => { if (preso()) eraPreso = true; else if (eraPreso){ eraPreso = false; S.soltouMouse(() => { if (modo === 'jogo') pausa(); }); } });
addEventListener('keydown', e => {
  if (modo === 'fala'){ if (!e.repeat && ['KeyE', 'Space', 'Enter'].includes(e.code)){ e.preventDefault(); avancaFala(); } return; }
  if (modo !== 'jogo'){ if (modo === 'pausa' && !e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) volta(); return; }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; tecla[e.code] = true;
  const f = {Space: pula, KeyE: usa, KeyF: montar, KeyR: ordena, KeyX: pocao, KeyP: pausa, Escape: pausa, KeyG: cheia}; if (f[e.code]) f[e.code](); if (e.code === 'KeyC' && !p.voando) rolar();
});
addEventListener('keyup', e => { tecla[e.code] = false; }); addEventListener('blur', e => { solta0(); if (!e.isTrusted && modo === 'jogo') pausa(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && modo === 'jogo') salva(); });
function gira(dx, dy, k){ yaw -= dx * k; pit = lim(pit + dy * k, -.85, 1.05); }
cv.addEventListener('mousedown', e => { if (modo !== 'jogo' || toque) return; if (!preso()){ prendeMouse(); arrasta = true; } if (e.button === 0){ mouseE = true; ataca(); } if (e.button === 2) mouseD = true; });
addEventListener('mouseup', e => { if (e.button === 0) mouseE = false; if (e.button === 2) mouseD = false; arrasta = null; });
addEventListener('mousemove', e => { if (modo === 'jogo' && (preso() || arrasta)) gira(lim(e.movementX, -150, 150), lim(e.movementY, -150, 150), .0024); });
cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', e => { if (modo !== 'jogo') return; e.preventDefault(); zoom = lim(zoom + Math.sign(e.deltaY) * .1, .6, 1.8); }, {passive: false});
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || modo !== 'jogo') return; toque = true; st.classList.add('toque'); const r = cv.getBoundingClientRect(); try { cv.setPointerCapture(e.pointerId); } catch(x){} if (e.clientX - r.left < r.width * .42 && joy.id == null){ joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; } else if (!dedo) dedo = {id: e.pointerId, x: e.clientX, y: e.clientY}; });
cv.addEventListener('pointermove', e => { if (e.pointerId === joy.id){ const dx = (e.clientX - joy.ox) / 46, dy = (e.clientY - joy.oy) / 46, n = Math.max(1, Math.hypot(dx, dy)); joy.x = dx / n; joy.y = dy / n; joy.forte = n > 1.35; $('base').firstElementChild.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; } else if (dedo && e.pointerId === dedo.id){ gira(e.clientX - dedo.x, e.clientY - dedo.y, .0055); dedo.x = e.clientX; dedo.y = e.clientY; } });
const fimToque = e => { if (e.pointerId === joy.id){ joy.id = null; joy.x = joy.y = 0; joy.forte = false; $('base').firstElementChild.style.transform = ''; } if (dedo && dedo.id === e.pointerId) dedo = null; }; cv.addEventListener('pointerup', fimToque); cv.addEventListener('pointercancel', fimToque);
const BT = {t1: ataca, t2: rolar, ta: pula, t5: usa, t8: montar, t7: ordena, t9: pocao, t6: pausa};
$('toq').querySelectorAll('button').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); if (modo === 'fala') return avancaFala(); tb[b.id] = true; b.classList.add('on'); if (BT[b.id]) BT[b.id](); }); const s = () => { tb[b.id] = false; b.classList.remove('on'); }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, s); });
const lePad = fx.controle({pula: [0], rola: [1], atq: [2, 7], usa: [3], blo: [6], ordena: [4], turbo: [5], pausa: [9], montar: [12], pocao: [13]}, (a, on) => {
  pad[a] = on; if (a === 'pula') pad.sobe = on; if (a === 'rola') pad.desce = on; if (!on) return; if (modo === 'fala') return avancaFala(); if (modo !== 'jogo'){ const b = $('cx').querySelector('.primary'); if (b && (a === 'pula' || a === 'pausa')) b.click(); return; }
  if ((a === 'montar' || a === 'pocao') && Math.hypot(pad.x, pad.y) > .3) return; const f = {pula, rola: rolar, atq: ataca, usa, ordena, pausa, montar, pocao}[a]; if (f) f();
});
function eixos(dt){ let g = null; try { g = [...navigator.getGamepads()].find(q => q && q.connected); } catch(e){} const z = v => Math.abs(v || 0) < .18 ? 0 : v; pad.x = g ? z(g.axes[0]) : 0; pad.y = g ? z(g.axes[1]) : 0; if (g && modo === 'jogo') gira(z(g.axes[2]) * dt * 2.6, z(g.axes[3]) * dt * 1.8, 1); }
function cheia(){ S.telaCheia.alternar(); ajusta(); }
S.telaCheia.on(() => ajusta());

/* ---------- telas ---------- */
const ov = $('ov'), cx = $('cx');
function tela(h, largo){ cx.className = 'result' + (largo ? ' largo' : ''); cx.innerHTML = h; ov.hidden = false; soltaMouse(); solta0(); st.classList.remove('jogando'); }
function volta(){ ov.hidden = true; modo = 'jogo'; st.classList.add('jogando'); $('hud').hidden = false; prendeMouse(); cv.focus && cv.focus(); }
function menu(){
  modo = 'menu'; const j = J.mis || J.passo || J.gloria;
  tela(`<div class="eyebrow">Mundo aberto</div><h2>Sangue de Dragão</h2><p>O rei morreu. Dois herdeiros querem o trono. Escolha seu dragão, escolha seu lado e decida a guerra pelo céu.</p><div class="row"><button class="btn primary" id="go">${j ? 'Continuar' : 'Começar'}</button>${j ? '<button class="btn" id="novo">Novo jogo</button>' : ''}</div>`);
  $('go').onclick = comeca; if (j){ let c = 0; $('novo').onclick = () => { if (!c++){ $('novo').textContent = 'Apagar tudo? Clique de novo'; return; } S.store.set(K + 'jogo', null); location.reload(); }; }
}
function comeca(){ S.unlock(); iniciado = true; musica.tocar(); if (window.innerWidth < 900 || toque){ S.telaCheia.alternar(true); ajusta(); } volta(); prepara(); salva(); }
const bt = (id, n, s, e, off) => `<button class="btn" data-k="${id}" ${off ? 'disabled' : ''}><span>${n}<small>${s}</small></span><em>${e}</em></button>`;
function escolha(q){
  modo = 'tela'; const ds = ['brasa', 'noite', 'aurora'];
  tela(q === 'dragao' ? `<div class="eyebrow">O viveiro</div><h2>Escolha seu dragão</h2><p>Esta escolha vale para sempre.</p><div id="lista">${ds.map(k => bt(k, H.dragoes[k].nome, H.dragoes[k].desc, '')).join('')}</div>` : `<div class="eyebrow">A guerra começou</div><h2>Quem deve reinar?</h2><p>O outro lado vira seu inimigo até o fim.</p><div id="lista">${['negro', 'verde'].map(k => bt(k, `${H.lados[k].nome}: ${H.lados[k].lider}`, H.lados[k].desc, '')).join('')}</div>`);
  cx.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; volta(); if (q === 'dragao'){ J.dragoes = [k]; poeDragao(k); dr.est = 'chao'; dr.x = lugar('ilha').x + 12; dr.z = lugar('ilha').z + 24; dr.y = altura(dr.x, dr.z); aviso(D().nome, 'Seu dragão. Aperte F para chamar e montar'); } else { J.lado = k; aviso('Você está com os ' + H.lados[k].nome, 'Inimigos agora defendem os castelos do outro lado', false); } S.sfx('win'); avancaPasso(); });
}
const PRECO = {espada: n => 70 + n * 90, armadura: n => 80 + n * 100, sela: n => 100 + n * 120};
function loja(){
  modo = 'tela'; const it = [['espada', 'Espada melhor', '+8 de dano', 5], ['armadura', 'Armadura melhor', 'Menos dano recebido', 5], ['sela', 'Couraça do dragão', '+60 de vida para o dragão', 5]];
  tela(`<div class="eyebrow">Ferreiro · ${num(J.ouro)} de ouro</div><h2>O que vai ser?</h2><div id="lista">${bt('pocao', 'Poção', 'Cura você, ou o dragão em voo', '25', J.ouro < 25)}${it.map(([k, n, s, m]) => bt(k, `${n} (${J[k]}/${m})`, s, J[k] >= m ? 'máx.' : PRECO[k](J[k]), J[k] >= m || J.ouro < PRECO[k](J[k]))).join('')}</div><button class="btn primary" id="sai">Sair</button>`);
  $('sai').onclick = volta; cx.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === 'pocao'){ J.ouro -= 25; J.pocoes++; } else { J.ouro -= PRECO[k](J[k]); J[k]++; } S.sfx('coin'); salva(); loja(); });
}
function pausa(){
  if (modo !== 'jogo') return; modo = 'pausa'; salva();
  tela(`<div class="eyebrow">Pausa · nível ${J.nivel}</div><h2>O reino</h2><canvas id="mapa" width="660" height="660"></canvas><div class="legenda"><span><i style="background:#fff"></i>Você</span><span><i style="background:#ffd23f"></i>Missão</span><span><i style="background:${CORL.negro}"></i>Negros</span><span><i style="background:${CORL.verde}"></i>Verdes</span><span><i style="background:#5ad2e6"></i>Corrida</span><span><i style="background:#c9a7ff"></i>Ninho</span></div>
  ${J.dragoes.length > 1 ? `<p class="label">Trocar de dragão (a pé)</p><div class="chips">${J.dragoes.map(k => `<button class="btn ${k === J.dragao ? 'primary2' : ''}" data-d="${k}" ${p.voando ? 'disabled' : ''}>${H.dragoes[k].nome}</button>`).join('')}</div>` : ''}<div class="row"><button class="btn primary" id="vol">Voltar</button><button class="btn" id="tc">Tela cheia</button></div>`, true);
  const c = $('mapa'), g = c.getContext('2d'), k = 660 / W.LADO, X = v => (v + M) * k; g.drawImage(W.mapa, 0, 0, 660, 660); g.textAlign = 'center'; g.font = '700 15px system-ui'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.75)';
  const pt = (x, z, r, cor) => { g.beginPath(); g.arc(X(x), X(z), r, 0, TAU); g.fillStyle = cor; g.fill(); g.lineWidth = 2; g.stroke(); g.lineWidth = 4; };
  for (const l of LUGARES){ pt(l.x, l.z, 7, l.cast ? CORL[donoDe(l)] : l.ninho ? '#c9a7ff' : '#f4e6c0'); g.fillStyle = '#fff'; g.strokeText(l.nome, X(l.x), X(l.z) - 12); g.fillText(l.nome, X(l.x), X(l.z) - 12); } if (J.mis > 1) for (const q of largadas) pt(q.x, q.z, 5, '#5ad2e6');
  const q = posPasso(passo()); if (q) pt(q.x, q.z, 9, '#ffd23f'); g.save(); g.translate(X(p.x), X(p.z)); g.rotate(-yaw + PI); g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(-9, 10); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.restore();
  $('vol').onclick = volta; $('tc').onclick = () => { cheia(); volta(); }; cx.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { poeDragao(b.dataset.d); dr.est = 'vem'; dr.x = p.x - 40; dr.z = p.z - 40; dr.y = p.y + 50; volta(); salva(); });
}
function fimJogo(){ modo = 'tela'; tela(`<div class="eyebrow">A guerra acabou</div><h2>${txt('{lider}')} reina</h2><p>Glória: ${num(J.gloria)}. O mundo continua aberto: faltam ${ovos.length - J.ovos.length} ovos e ${selv.filter(q => !J.dragoes.includes(q.id)).length} dragões selvagens.</p><div class="row"><button class="btn primary" id="vol">Continuar explorando</button></div>`); $('vol').onclick = volta; S.sfx('win'); }
let avT = 0; function aviso(t, s, mal){ const a = $('aviso'); a.className = 'on' + (mal ? ' mal' : ''); a.children[0].textContent = t; a.children[1].textContent = s || ''; avT = 3.2; }
const musica = fx.musica({bpm: 84, vozes: [{notas: [147, 0, 0, 220, 0, 0, 175, 196, 147, 0, 0, 220, 0, 0, 262, 247, 131, 0, 0, 196, 0, 0, 165, 175, 147, 0, 0, 0, 0, 0, 0, 0], tipo: 'triangle', vol: .022, dura: 1.8}, {notas: [73, 0, 0, 0, 73, 0, 0, 0, 73, 0, 0, 0, 87, 0, 0, 0, 65, 0, 0, 0, 65, 0, 0, 0, 73, 0, 0, 0, 73, 0, 73, 0], tipo: 'sine', vol: .05, dura: 2.4}]});

/* ---------- câmera, céu e interface ---------- */
let treme = 0, LV = 1, AV = 1, lento = 0, lugarAt = ''; const alvoC = new T.Vector3(), posC = new T.Vector3(); let camPronta = false;
function camera(dt){
  const v = p.voando, d = (v ? 19 + D().esc * 4 + dr.vel * .06 : 6.2) * zoom, cp = Math.cos(pit), ty = v ? 5 : 1.75; alvoC.set(p.x, p.y + ty, p.z); posC.set(p.x - Math.sin(yaw) * cp * d, p.y + ty + Math.sin(pit) * d, p.z - Math.cos(yaw) * cp * d);
  if (!v) for (let k = .25; k <= 1; k += .125){ const x = mist(alvoC.x, posC.x, k), y = mist(alvoC.y, posC.y, k), z = mist(alvoC.z, posC.z, k); if (bate(x, y, z, .3)){ posC.lerpVectors(alvoC, posC, Math.max(.15, k - .125)); break; } }
  posC.y = Math.max(posC.y, Math.max(0, altura(posC.x, posC.z)) + .8); cam.position.copy(posC); treme *= Math.pow(.02, dt); if (treme > .01 && !fx.menosMovimento()){ cam.position.x += rnd(-treme, treme); cam.position.y += rnd(-treme, treme); }
  cam.lookAt(posC.x + Math.sin(yaw) * cp * 50, posC.y - Math.sin(pit) * 50, posC.z + Math.cos(yaw) * cp * 50); const fv = v ? 64 + lim(dr.vel - 30, 0, 45) * .3 : 64; if (Math.abs(cam.fov - fv) > .2){ cam.fov = mist(cam.fov, fv, Math.min(1, dt * 3)); cam.updateProjectionMatrix(); }
}
const dirSol = new T.Vector3();
function luz(){
  const dia = suave(5.5, 8, hora) * (1 - suave(17.5, 20, hora)), a = (hora - 5.5) / 13 * PI, tarde = suave(16.2, 18.2, hora) * (1 - suave(19, 20.2, hora)) + suave(5, 6.2, hora) * (1 - suave(6.8, 8.6, hora));
  V.luz({dir: dirSol.set(Math.cos(a), Math.sin(a), .42), dia, tarde, foco: p}); W.mats.janela.emissiveIntensity = (1 - suave(.15, .7, dia)) * 1.1;
  W.capim.visible = p.y - altura(p.x, p.z) < 45; if (W.capim.visible) W.capim.userData.passo(p.x, p.z);
}
const mc = $('mini'), gm = mc.getContext('2d');
function mini(){
  const R = 168, esc = p.voando ? .42 : .9, k = W.mapa.width / W.LADO; gm.clearRect(0, 0, 336, 336); gm.save(); gm.beginPath(); gm.arc(R, R, R, 0, TAU); gm.clip(); gm.fillStyle = '#1f5674'; gm.fillRect(0, 0, 336, 336); gm.translate(R, R); gm.rotate(yaw + PI); gm.scale(esc, esc); gm.translate(-p.x, -p.z); gm.imageSmoothingEnabled = true; gm.drawImage(W.mapa, -M, -M, W.LADO, W.LADO);
  const pt = (x, z, r, c) => { gm.beginPath(); gm.arc(x, z, r / esc, 0, TAU); gm.fillStyle = c; gm.fill(); gm.lineWidth = 2 / esc; gm.strokeStyle = 'rgba(0,0,0,.6)'; gm.stroke(); };
  for (const l of LUGARES) pt(l.x, l.z, 8, l.cast ? CORL[donoDe(l)] : l.ninho ? '#c9a7ff' : '#f4e6c0'); for (const n of npcs) if (npcVis(n)) pt(n.x, n.z, 4, '#8fe8ff'); for (const e of ent) pt(e.x, e.z, e.t.ar ? 9 : 5, e.t.manso ? '#fff' : '#ff4a3a'); if (dr.m && !p.voando) pt(dr.x, dr.z, 7, '#ff9a3a');
  const q = posPasso(passo()); if (q){ let x = q.x - p.x, z = q.z - p.z; const n = Math.hypot(x, z), mx = 150 / esc; if (n > mx){ x *= mx / n; z *= mx / n; } pt(p.x + x, p.z + z, 10, '#ffd23f'); } gm.restore();
  gm.beginPath(); gm.moveTo(R, R - 14); gm.lineTo(R + 10, R + 11); gm.lineTo(R - 10, R + 11); gm.closePath(); gm.fillStyle = '#fff'; gm.fill(); gm.strokeStyle = '#000'; gm.lineWidth = 2; gm.stroke();
}
const pj = new T.Vector3(); function proj2(x, y, z){ pj.set(x, y, z).project(cam); return pj.z > 1 ? null : {x: (pj.x * .5 + .5) * LV, y: (-pj.y * .5 + .5) * AV}; }
function desenhaMarcas(){
  const es = marcas.width / LV; g2.setTransform(es, 0, 0, es, 0, 0); g2.clearRect(0, 0, LV, AV); g2.textAlign = 'center'; g2.lineJoin = 'round';
  const tx = (s, x, y, c, f) => { g2.font = f || '700 13px system-ui'; g2.lineWidth = 3; g2.strokeStyle = 'rgba(0,0,0,.8)'; g2.strokeText(s, x, y); g2.fillStyle = c; g2.fillText(s, x, y); };
  for (const n of npcs) if (npcVis(n) && dist3(n, p) < 30){ const q = proj2(n.x, n.y + 2.4, n.z); if (q) tx(n.nome, q.x, q.y, n.loja ? '#ffd98a' : '#8fe8ff'); }
  let chefe = null; for (const e of ent){ if (e.t.chefe && dist(e, p) < 420) chefe = chefe && chefe.vida < e.vida ? chefe : e; const d = dist3(e, p); if (e.t.manso || d > 220) continue; const y = e.y + (e.t.ar ? 6 * e.esc : e.tipo === 'navio' ? 20 : e.tipo === 'besta' ? 4 : 2.5); if (e.ver <= 0 && e.prep <= 0 && !e.t.fixo) continue; const q = proj2(e.x, y, e.z); if (!q) continue; if (e.prep > 0) tx('!', q.x, q.y - 12, '#ff5a3a', '900 28px system-ui'); const w = 46; g2.fillStyle = 'rgba(0,0,0,.65)'; g2.fillRect(q.x - w / 2 - 1, q.y - 1, w + 2, 7); g2.fillStyle = '#ff5a4a'; g2.fillRect(q.x - w / 2, q.y, w * lim(e.vida / e.max, 0, 1), 5); }
  $('chefe').hidden = !chefe; if (chefe){ $('chefeN').textContent = chefe.nome || 'Inimigo'; $('chefeB').style.width = lim(chefe.vida / chefe.max, 0, 1) * 100 + '%'; }
  const a = posPasso(passo()); if (a){ const q = proj2(a.x, a.y, a.z), d = Math.round(distP(p, a.x, a.z)); if (q && d > 5){ const x = lim(q.x, 30, LV - 30), y = lim(q.y, 70, AV - 60); g2.save(); g2.translate(x, y); g2.rotate(PI / 4); g2.fillStyle = '#ffd23f'; g2.strokeStyle = 'rgba(0,0,0,.7)'; g2.lineWidth = 3; g2.strokeRect(-7, -7, 14, 14); g2.fillRect(-7, -7, 14, 14); g2.restore(); tx(d + ' m', x, y + 26, '#ffe9b0'); } else if (!q) tx(angDif(Math.atan2(a.x - p.x, a.z - p.z), yaw) > 0 ? '◀ missão' : 'missão ▶', angDif(Math.atan2(a.x - p.x, a.z - p.z), yaw) > 0 ? 60 : LV - 60, AV / 2, '#ffd23f'); }
  if (corrida && aneis[anelI]){ const b = aneis[anelI], q = proj2(b.x, b.y, b.z); if (q) tx('◎', q.x, q.y, '#5ad2e6', '700 24px system-ui'); }
  if (p.voando){ g2.strokeStyle = dr.seco ? 'rgba(255,90,70,.9)' : 'rgba(255,255,255,.85)'; g2.lineWidth = 2; g2.beginPath(); g2.arc(LV / 2, AV / 2, 12, 0, TAU); g2.moveTo(LV / 2 - 2, AV / 2); g2.arc(LV / 2, AV / 2, 2, 0, TAU); g2.stroke(); }
  if (doma){ const x = LV / 2, y = AV * .2, b = doma.bravo > 0; tx(b ? 'SOLTE!' : toque ? 'Segure Usar…' : 'Segure E…', x, y - 14, b ? '#ff5a3a' : '#8fe0a8', '800 24px system-ui'); g2.fillStyle = 'rgba(0,0,0,.65)'; g2.fillRect(x - 121, y - 1, 242, 14); g2.fillStyle = b ? '#ff5a3a' : '#8fe0a8'; g2.fillRect(x - 120, y, 240 * doma.v / 100, 12); }
}
let hudT = 0; function txtEl(id, v){ const e = $(id); if (e.textContent !== v) e.textContent = v; }
function hud(){
  const dv = dr.m ? dr.vida / dVidaMax() : 0; $('bVida').style.width = lim(p.vida / vidaMax(), 0, 1) * 100 + '%'; $('bFol').style.width = p.fol + '%'; $('bXp').style.width = J.xp / precisa(J.nivel) * 100 + '%'; $('lDra').hidden = $('lFogo').hidden = !dr.m; $('bDra').style.width = lim(dv, 0, 1) * 100 + '%'; $('bFogo').style.width = dr.fogo + '%';
  txtEl('ouro', num(J.ouro) + ' de ouro'); txtEl('itens', `Poções: ${J.pocoes} · nível ${J.nivel}`); txtEl('relogio', corrida ? 'Tempo: ' + Math.ceil(corrida.t) + ' s' : String(Math.floor(hora)).padStart(2, '0') + ':' + String(Math.floor(hora % 1 * 6) * 10).padStart(2, '0'));
  const s = passo(), t = $('tarefa'), l = s ? `<small>${mis().n}</small>${txt(s.o)}` : '<small>Mundo livre</small>Ache ovos, dome dragões e vença corridas';
  let ex = ''; if (s && s.t === 'luta' && passoE) ex = `Faltam ${passoE.filter(e => !e.morto).length}`; else if (s && s.t === 'castelo' && castV[resolve(s.l)]) { const v = castV[resolve(s.l)].filter(e => !e.morto), b = v.filter(e => e.tipo === 'besta').length; ex = `Balestras: ${b} · guardas: ${v.length - b}`; } else if (aneis.length) ex = `Anel ${Math.min(anelI + 1, aneis.length)} de ${aneis.length}`; else if (s && s.t === 'pega') ex = `${itens.filter(i => i.ok).length} de ${itens.length}`;
  const h = l + (ex ? `<em>${ex}</em>` : ''); if (t.dataset.h !== h){ t.dataset.h = h; t.innerHTML = h; } t.hidden = false;
  const a = modo === 'jogo' ? alvoUso() : null; let dica = a ? (a.f ? (toque ? 'Usar: ' : 'E: ') : '') + a.t : ''; if (!dica && !p.voando && dr.m && dr.est === 'chao' && dist3(dr, p) < 11) dica = (toque ? 'Dragão: ' : 'F: ') + 'montar em ' + D().nome; if (!dica && p.voando && altura(dr.x, dr.z) > .3 && dr.y - piso(dr.x, dr.z, dr.y) < 9) dica = (toque ? 'Dragão: ' : 'F: ') + 'pousar'; if (doma) dica = ''; $('dica').hidden = !dica; if (dica) txtEl('dica', dica);
  $('t1').textContent = p.voando ? 'Fogo' : 'Atacar'; $('t2').textContent = p.voando ? 'Turbo' : 'Rolar'; $('t3').textContent = p.voando ? 'Descer' : 'Escudo'; $('ta').textContent = p.voando ? 'Subir' : 'Pular'; $('t8').textContent = p.voando ? 'Pousar' : 'Dragão';
  const lg = LUGARES.find(q => dist(q, p) < q.r + 20); if (lg && lg.id !== lugarAt){ lugarAt = lg.id; if (avT <= 0) aviso(lg.nome, lg.sub); if (!J.visto.includes(lg.id)){ J.visto.push(lg.id); ganha(20, 0); } } else if (!lg) lugarAt = '';
}
function ajusta(){ const r = cv.parentNode.getBoundingClientRect(); LV = Math.max(1, r.width); AV = Math.max(1, r.height); V.tamanho(LV, AV); const d = Math.min(2, window.devicePixelRatio || 1); marcas.width = LV * d; marcas.height = AV * d; cam.aspect = LV / AV; cam.updateProjectionMatrix(); }
new ResizeObserver(ajusta).observe(cv.parentNode);

/* ---------- laço ---------- */
function passoJogo(dt){
  hora += dt / 40; if (hora >= 24){ hora -= 24; const n = LUGARES.filter(l => l.cast && J.cast[l.id] === J.lado && J.lado).length; if (n){ J.ouro += n * 25; S.toast(`Novo dia: seus castelos renderam ${n * 25} de ouro`); } }
  if (p.voando) passoVoo(dt); else passoPe(dt); passoLivre(dt); if (modo !== 'jogo') return; passoEnt(dt); passoProj(dt); passoCast(); passoMissao(dt); passoExtra(dt); lento += dt; if (lento > 20){ lento = 0; salva(); }
  if (!p.voando && p.vida < vidaMax() && !ent.some(e => !e.t.manso && dist(e, p) < 50)) p.vida = Math.min(vidaMax(), p.vida + 2 * dt);
}
let ant = performance.now();
function quadro(t){
  requestAnimationFrame(quadro); const dt = Math.min(.05, Math.max(.001, (t - ant) / 1000)); ant = t; tempo += dt; lePad(); eixos(dt);
  if (modo === 'jogo') passoJogo(dt); else if (modo === 'menu'){ yaw += dt * .06; passoLivre(dt); heroi.g.position.set(p.x, p.y, p.z); heroi.g.rotation.y = p.yaw; }
  for (const n of npcs){ n.bo.g.visible = npcVis(n) && dist(n, p) < 260; if (n.bo.g.visible){ if (dist(n, p) < 8) n.bo.g.rotation.y = Math.atan2(p.x - n.x, p.z - n.z); animaBoneco(n.bo, 0, dt, 0, false); } }
  W.anima(tempo, dt); passoPart(dt); camera(dt); luz(); const dor = $('dor'); if (dor.style.opacity > 0) dor.style.opacity = Math.max(0, dor.style.opacity - dt * 1.4); if (avT > 0 && (avT -= dt) <= 0) $('aviso').className = '';
  V.desenha(dt); if (modo !== 'menu' && (hudT += dt) > .08){ hudT = 0; hud(); mini(); } if (modo !== 'menu') desenhaMarcas();
}
for (const l of LUGARES) if (l.cast) W.pinta(l.id, donoDe(l));
ajusta(); placar(); menu(); requestAnimationFrame(quadro);
})();
