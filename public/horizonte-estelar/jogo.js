/* Horizonte Estelar — jogo: voo, dobra estelar, combate espacial, escaneamento e nomes de planetas,
   pouso e exploração a pé, estações, oficina, hangar, missões e interface. A galáxia vem de galaxia.js. */
(function(){
'use strict';
const S = Salao, fx = S.fx, T = window.THREE, $ = id => document.getElementById(id), K = 'horizonte-estelar:';
const cv = $('c'), marcas = $('marcas'), g2 = marcas.getContext('2d'), st = $('stage');
function caixaSimples(t, p){ $('cx').innerHTML = `<h2>${t}</h2><p>${p}</p>`; }
if (!T || typeof criaGalaxia !== 'function'){ caixaSimples('Não deu para carregar o 3D', 'Recarregue a página com internet ligada.'); return; }
let toque = window.matchMedia('(pointer: coarse)').matches, renderer;
try { renderer = new T.WebGLRenderer({canvas: cv, antialias: !toque, powerPreference: 'high-performance', logarithmicDepthBuffer: true}); }
catch(e){ caixaSimples('Seu navegador não abre jogos em 3D', 'Ative a aceleração de vídeo ou tente outro navegador.'); return; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, toque ? 1.2 : 1.5));
if (toque) st.classList.add('toque');

const G = criaGalaxia(T, toque), {SIS, PLANETAS, TECH, CHASSIS, NUCLEO, casa, lim} = G;
const PI = Math.PI, TAU = PI * 2, rnd = (a, b) => a + Math.random() * (b - a), ri = n => Math.floor(Math.random() * n), pega = a => a[ri(a.length)];
const angDif = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const mist = (a, b, k) => a + (b - a) * k;
const num = n => Math.floor(n).toLocaleString('pt-BR');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const TECHN = Object.fromEntries(TECH.map(t => [t.id, t]));

/* ---------- regras ---------- */
const RECURSOS = ['minerio', 'cristal', 'plasma'], RNOME = {minerio: 'Minério', cristal: 'Cristal', plasma: 'Plasma'}, PRECO = {minerio: 8, cristal: 15, plasma: 12};
const UP = {
  laser:  {nome: 'Lasers', desc: '+25% de dano', custo: n => ({cred: 180 * (n + 1) * (n + 1), minerio: 12 * (n + 1)})},
  escudo: {nome: 'Gerador de escudo', desc: '+30% de escudo', custo: n => ({cred: 200 * (n + 1) * (n + 1), cristal: 10 * (n + 1)})},
  casco:  {nome: 'Blindagem', desc: '+30% de casco', custo: n => ({cred: 200 * (n + 1) * (n + 1), minerio: 16 * (n + 1)})},
  motor:  {nome: 'Propulsores', desc: '+10% de velocidade e manobra', custo: n => ({cred: 160 * (n + 1) * (n + 1), plasma: 10 * (n + 1)})},
  carga:  {nome: 'Porão', desc: '+40 de carga', custo: n => ({cred: 150 * (n + 1) * (n + 1), minerio: 10 * (n + 1)})},
  tanque: {nome: 'Tanque de dobra', desc: '+40 de combustível', custo: n => ({cred: 150 * (n + 1) * (n + 1), plasma: 8 * (n + 1)})},
};
const UPMAX = 5;
const PALETA = {
  cor1: [['Alumínio', '#d8dce4'], ['Neve', '#f4f4f0'], ['Grafite', '#2a2e38'], ['Rubi', '#c8322e'], ['Laranja', '#e8862a'], ['Cobalto', '#3a6ad8'], ['Jade', '#2a8a5a'], ['Ametista', '#7a4ab0'], ['Ouro', '#e8c04a'], ['Aço', '#5a6a7a']],
  cor2: [['Cobalto', '#3a6ad8'], ['Rubi', '#c8322e'], ['Ouro', '#e8c04a'], ['Grafite', '#2a2e38'], ['Neve', '#f4f4f0'], ['Jade', '#2a8a5a'], ['Ciano', '#2ab8d8'], ['Rosa', '#e85a9a'], ['Laranja', '#e8862a'], ['Ametista', '#7a4ab0']],
  motor: [['Azul', '#5ad2ff'], ['Fogo', '#ff7a3a'], ['Verde', '#7affb0'], ['Magenta', '#ff5ad2'], ['Dourado', '#ffe27a'], ['Violeta', '#b08aff']],
};
PALETA.visor = [['Noite', '#1a2a3a'], ['Dourado', '#e8b84a'], ['Espelho', '#b8c8d8'], ['Ciano', '#2ab8d8'], ['Rubi', '#c8322e'], ['Esmeralda', '#2a8a5a'], ['Violeta', '#7a4ab0']];
const TRAJE0 = () => ({cor: '#3a6ad8', calca: '#d8dce4', capacete: '#e8ecf0', visor: '#1a2a3a', jato: '#5ad2ff', elmo: 'classico', mochila: 'padrao'});
const NAVE0 = () => ({chassi: 'agulha', asas: 'delta', cor1: '#d8dce4', cor2: '#3a6ad8', motor: '#5ad2ff', antena: false, nome: 'Andorinha'});
const INI = {
  pirata:    {hp: 45, dano: 5, vel: 108, cad: 1.1, giro: 1.7, cred: 45, nome: 'Pirata', cor: '#ff5a4a'},
  drone:     {hp: 80, dano: 7, vel: 128, cad: .95, giro: 2.1, cred: 80, nome: 'Drone dos Antigos', cor: '#7affb0'},
  sentinela: {hp: 3400, dano: 10, vel: 60, cad: .6, giro: .6, cred: 4000, nome: 'A Sentinela', cor: '#ff5ad2'},
};
const RISCO = {calor: ['termico', 'Calor extremo'], frio: ['crio', 'Frio extremo'], toxico: ['filtro', 'Ar tóxico']};
const nomeSis = s => s === casa ? 'Sol de Partida' : s.nome;
const nomeEst = s => s === casa ? 'Estação Âncora' : 'Estação ' + s.nome;
const precoSis = (s, r) => Math.max(2, Math.round(PRECO[r] * (.75 + G.semente(s.i * 17 + r.length)() * .6)));

/* ponto de partida ao lado da estação, do lado oposto à estrela */
function pertoEstacao(s){ const e = s.est_pos, dx = e.x - s.x, dz = e.z - s.z, L = Math.hypot(dx, dz) || 1; return {x: e.x + dx / L * 330 + 60, y: e.y + 30, z: e.z + dz / L * 330}; }
/* ---------- estado salvo ---------- */
const NOVO = () => {
  const {x, y, z} = pertoEstacao(casa);
  return {v: 1, x, y, z, yaw: Math.atan2(casa.x - x, casa.z - z), pit: 0, cred: 250, minerio: 0, cristal: 0, plasma: 0, comb: 100, casco: null,
    up: {laser: 0, escudo: 0, casco: 0, motor: 0, carga: 0, tanque: 0}, nave: NAVE0(), desc: {}, vis: [0], tech: [], ruinas: [], especies: [],
    abates: 0, extraidos: 0, atracou: false, mis: 0, fim: false, base: 0, destino: null, solo: null, pousos: 0};
};
let J = S.store.get(K + 'jogo', null); const temSalvo = !!(J && J.v === 1); J = Object.assign(NOVO(), temSalvo ? J : {});
J.up = Object.assign(NOVO().up, J.up); J.nave = Object.assign(NAVE0(), J.nave);
J.traje = Object.assign(TRAJE0(), J.traje || {cor: J.nave.cor2}); // saves antigos: o traje herdava a cor de detalhes da nave
const tem = id => J.tech.includes(id);
const nomeP = p => J.desc[p.id] ? J.desc[p.id].n : null;
const descobertos = () => Object.keys(J.desc).length;
const cargaUsada = () => J.minerio + J.cristal + J.plasma;
let ST = null;
function stats(){
  const C = CHASSIS[J.nave.chassi] || CHASSIS.agulha, u = J.up;
  return ST = {C, hpMax: Math.round(100 * C.casco * (1 + u.casco * .3) * (tem('liga') ? 1.5 : 1)), shMax: Math.round(60 * (1 + u.escudo * .3) * (tem('defletor') ? 1.6 : 1)),
    regen: tem('defletor') ? .34 : .2, dano: 9 * (1 + u.laser * .25) * (tem('ion') ? 1.6 : 1), cad: C.canos > 2 ? .12 : .16,
    vel: 90 * C.vel * (1 + u.motor * .1), giro: 1.45 * C.man * (1 + u.motor * .05), dobra: tem('dobra') ? 5200 : 3400, gasto: tem('dobra') ? 1.6 : 3.2,
    combMax: 100 + u.tanque * 40, carga: 60 + u.carga * 40 + C.carga, alcance: tem('scanner') ? 1600 : 520, extr: tem('coletor') ? 2 : 1};
}
stats();
function salva(){
  if (!iniciado) return;
  if (!emSolo){ J.x = nave.pos.x; J.y = nave.pos.y; J.z = nave.pos.z; J.yaw = nave.yaw; J.pit = nave.pit; }
  J.casco = Math.max(1, nave.casco); S.store.set(K + 'jogo', J); placar();
}
function placar(){
  const n = descobertos(), r = S.store.get(K + 'recorde', 0); if (n > r) S.store.set(K + 'recorde', n);
  $('sPla').textContent = n + '/' + PLANETAS.length; $('sSis').textContent = J.vis.length + '/' + SIS.length; $('sTec').textContent = J.tech.length + '/' + TECH.length;
  $('sEsp').textContent = J.especies.length; $('sAba').textContent = J.abates;
}
function ganha(v){ J.cred += Math.round(v); }
const pode = c => (c.cred || 0) <= J.cred && RECURSOS.every(r => (c[r] || 0) <= J[r]);
function paga(c){ J.cred -= c.cred || 0; for (const r of RECURSOS) J[r] -= c[r] || 0; }
const custoTxt = c => [c.cred ? num(c.cred) + ' cr' : '', ...RECURSOS.filter(r => c[r]).map(r => `${c[r]} ${RNOME[r].toLowerCase()}`)].filter(Boolean).join(' · ');
function guarda(rec, q){ const livre = ST.carga - cargaUsada(), n = Math.max(0, Math.min(q, livre)); J[rec] += n; return n; }

/* ---------- partículas ---------- */
function criaPart(cn, n, aditivo){
  const im = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({transparent: true, opacity: .9, depthWrite: false, blending: aditivo ? T.AdditiveBlending : T.NormalBlending}), n);
  im.frustumCulled = false; cn.add(im);
  const ps = Array.from({length: n}, () => ({t: -2})), mz = new T.Matrix4(), cz = new T.Color(); let ip = 0;
  for (let i = 0; i < n; i++){ im.setMatrixAt(i, mz.makeScale(0, 0, 0)); im.setColorAt(i, cz.set('#fff')); }
  return {
    im,
    solta(x, y, z, vx, vy, vz, vida, r, c, g){ const q = ps[ip = (ip + 1) % n]; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.t = q.d = vida; q.r = r; q.c = c; q.g = g || 0; },
    passo(dt){
      for (let i = 0; i < n; i++){
        const q = ps[i]; if (q.t <= -1) continue; q.t -= dt;
        if (q.t <= 0){ q.t = -2; im.setMatrixAt(i, mz.makeScale(0, 0, 0)); continue; }
        q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        const k = q.t / q.d, r = q.r * (.4 + k * .8); mz.makeScale(r, r, r); mz.setPosition(q.x, q.y, q.z); im.setMatrixAt(i, mz); im.setColorAt(i, cz.set(q.c).multiplyScalar(.5 + k * .5));
      }
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    },
    limpa(){ for (let i = 0; i < n; i++){ ps[i].t = -2; im.setMatrixAt(i, mz.makeScale(0, 0, 0)); } im.instanceMatrix.needsUpdate = true; },
  };
}
function explosao(P, x, y, z, n, r = 1, cores = ['#ffd24a', '#ff7a3a', '#ff4a2a', '#8a8a8a']){
  if (P.im.parent){ clarao(P.im.parent, V(x, y, z), 16 * r, '#ffc870', .5); clarao(P.im.parent, V(x, y, z), 30 * r, '#ff6a2a', .8); }
  for (let i = 0; i < n; i++){ const a = rnd(0, TAU), b = rnd(-1, 1), v = rnd(6, 30) * r, c = Math.sqrt(1 - b * b); P.solta(x, y, z, Math.cos(a) * c * v, b * v, Math.sin(a) * c * v, rnd(.5, 1.4), rnd(.6, 1.8) * r, cores[i % cores.length]); } }

/* ---------- espaço: cena, céu e estrelas ---------- */
const cena = new T.Scene(); cena.background = new T.Color('#02030a');
const cam = new T.PerspectiveCamera(62, 1, .5, 260000); cena.add(cam);
const amb = new T.AmbientLight('#7080a8', .4), luzEst = new T.PointLight('#ffffff', 1.6, 0), luzCam = new T.DirectionalLight('#c8d8ff', .55); cena.add(amb, luzEst, luzCam, luzCam.target);
const ceuG = new T.Group(); cena.add(ceuG);
{
  const n = toque ? 2600 : 5200, pos = new Float32Array(n * 3), cor = new Float32Array(n * 3), r = G.semente(42), c = new T.Color();
  for (let i = 0; i < n; i++){
    const x = r() * 2 - 1, y = (r() * 2 - 1) * (r() < .65 ? .16 : 1), z = r() * 2 - 1, l = Math.hypot(x, y, z) || 1;
    pos[i * 3] = x / l * 180000; pos[i * 3 + 1] = y / l * 180000; pos[i * 3 + 2] = z / l * 180000;
    c.setHSL(r() < .5 ? .6 : .1, r() * .5, .55 + r() * .45); cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(cor, 3));
  // fundo pintado: Via Láctea, poeira escura e nebulosas
  const fundo = new T.Mesh(new T.SphereGeometry(200000, 48, 24), new T.MeshBasicMaterial({map: G.ceuTex(), side: T.BackSide, depthWrite: false}));
  fundo.renderOrder = -2; ceuG.add(fundo);
  const pts = new T.Points(g, new T.PointsMaterial({size: toque ? 2.6 : 2.1, sizeAttenuation: false, map: G.pontoTex, vertexColors: true, transparent: true, depthWrite: false}));
  pts.renderOrder = -1; ceuG.add(pts);
  // poucas estrelas grandes e brilhantes
  const nb = 160, pb = new Float32Array(nb * 3), cb = new Float32Array(nb * 3);
  for (let i = 0; i < nb; i++){
    const x = r() * 2 - 1, y = (r() * 2 - 1) * (r() < .5 ? .25 : 1), z = r() * 2 - 1, l = Math.hypot(x, y, z) || 1;
    pb[i * 3] = x / l * 178000; pb[i * 3 + 1] = y / l * 178000; pb[i * 3 + 2] = z / l * 178000;
    c.setHSL([.58, .62, .1, .05, .0][i % 5], .6, .82); cb[i * 3] = c.r; cb[i * 3 + 1] = c.g; cb[i * 3 + 2] = c.b;
  }
  const gb = new T.BufferGeometry(); gb.setAttribute('position', new T.BufferAttribute(pb, 3)); gb.setAttribute('color', new T.BufferAttribute(cb, 3));
  const big = new T.Points(gb, new T.PointsMaterial({size: toque ? 6 : 5.5, sizeAttenuation: false, map: G.pontoTex, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending}));
  big.renderOrder = -1; ceuG.add(big);
}
/* poeira espacial perto da câmera: dá noção de velocidade */
const poeira = (() => {
  const n = toque ? 260 : 520, L = 700, pos = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = (Math.random() - .5) * L;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
  const m = new T.Points(g, new T.PointsMaterial({color: '#b8c8e8', size: 1.6, map: G.pontoTex, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending}));
  m.frustumCulled = false; cena.add(m);
  return {m, passo(c){
    const a = pos, h = L / 2;
    for (let i = 0; i < a.length; i += 3){
      for (let k = 0; k < 3; k++){ const cc = k === 0 ? c.x : k === 1 ? c.y : c.z; let v = a[i + k]; if (v - cc > h) v -= L; else if (cc - v > h) v += L; a[i + k] = v; }
    }
    g.attributes.position.needsUpdate = true;
  }};
})();
/* clarões de explosão e impacto (sprites que crescem e somem) */
const claroes = [];
function clarao(cn, p, tam, cor, vida = .45){
  const sp = new T.Sprite(new T.SpriteMaterial({map: G.brilhoFixo(cor), transparent: true, depthWrite: false, blending: T.AdditiveBlending}));
  sp.position.copy(p); sp.scale.setScalar(tam * .3); cn.add(sp); claroes.push({sp, cn, t: vida, d: vida, tam});
}
function passoClaroes(dt){
  for (let i = claroes.length - 1; i >= 0; i--){
    const c = claroes[i]; c.t -= dt; const k = 1 - c.t / c.d;
    if (c.t <= 0){ c.cn.remove(c.sp); c.sp.material.dispose(); claroes.splice(i, 1); continue; }
    c.sp.scale.setScalar(c.tam * (.3 + Math.sqrt(k) * .9)); c.sp.material.opacity = 1 - k * k;
  }
}
function limpaClaroes(){ for (const c of claroes){ c.cn.remove(c.sp); c.sp.material.dispose(); } claroes.length = 0; }
const estrelasPts = (() => {
  const pos = new Float32Array(SIS.length * 3), cor = new Float32Array(SIS.length * 3), c = new T.Color();
  SIS.forEach((s, i) => { pos[i * 3] = s.x; pos[i * 3 + 1] = s.y; pos[i * 3 + 2] = s.z; c.set(s.est.cor); cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b; });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(cor, 3));
  const p = new T.Points(g, new T.PointsMaterial({size: toque ? 9 : 8, sizeAttenuation: false, map: G.pontoTex, vertexColors: true, transparent: true, depthWrite: false})); p.frustumCulled = false; cena.add(p); return p;
})();
const P = criaPart(cena, toque ? 300 : 600, true);

/* traços da dobra estelar presos à câmera */
const dobraFx = (() => {
  const n = 220, pos = new Float32Array(n * 6), dados = [];
  for (let i = 0; i < n; i++){ const a = rnd(0, TAU), r = rnd(22, 90); dados.push({x: Math.cos(a) * r, y: Math.sin(a) * r * .7, z: -rnd(60, 900)}); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
  const m = new T.LineSegments(g, new T.LineBasicMaterial({color: '#bfe8ff', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending}));
  m.frustumCulled = false; cam.add(m);
  return {m, passo(dt, k, v){
    m.material.opacity = k * .55; m.visible = k > .01; if (!m.visible) return;
    const L = 8 + v * .012;
    for (let i = 0; i < n; i++){ const d = dados[i]; d.z += v * dt * .12; if (d.z > -60) d.z -= 840; pos[i * 6] = d.x; pos[i * 6 + 1] = d.y; pos[i * 6 + 2] = d.z; pos[i * 6 + 3] = d.x; pos[i * 6 + 4] = d.y; pos[i * 6 + 5] = d.z - L; }
    g.attributes.position.needsUpdate = true;
  }};
})();

/* ---------- sistema carregado (estrela, planetas, estação) ---------- */
const sisObj = {s: null, g: null, pl: [], est: null, estrela: null, portal: null, disco: null};
const texFeita = new Set();
function descarregaSis(){
  if (!sisObj.g) return;
  cena.remove(sisObj.g);
  for (const o of sisObj.pl){ sisObj.g.remove(o.m); G.liberaPlaneta(o.m); }
  sisObj.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material){ if (o.material.map && !o.material.map.fixa) o.material.map.dispose(); if (!G.MATS_FIXOS.includes(o.material)) o.material.dispose(); } });
  sisObj.g = null; sisObj.pl = []; sisObj.est = null; sisObj.portal = null; sisObj.disco = null; sisObj.estrela = null; sisObj.raios = null;
}
function carregaSis(s){
  if (sisObj.s === s) return;
  descarregaSis(); sisObj.s = s;
  if (!s){ luzEst.intensity = 0; return; }
  const g = new T.Group(); sisObj.g = g; cena.add(g);
  const e = s.est, est = new T.Mesh(new T.SphereGeometry(e.r, 40, 24), new T.MeshBasicMaterial({map: G.estrelaTex(e.cor, s.i * 31 + 7)})); est.position.set(s.x, s.y, s.z); g.add(est); sisObj.estrela = est;
  const sprite = (tex, tam, op) => { const sp = new T.Sprite(new T.SpriteMaterial({map: tex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op})); sp.scale.setScalar(tam); sp.position.copy(est.position); g.add(sp); return sp; };
  sprite(G.brilhoTex(e.cor), e.r * 5, 1); sprite(G.brilhoTex(e.cor), e.r * 16, .35);
  sisObj.raios = sprite(G.raiosTex(e.cor), e.r * 14, .8);
  luzEst.position.copy(est.position); luzEst.color.set(e.cor).lerp(new T.Color('#ffffff'), .35); luzEst.intensity = 1.7;
  for (const p of s.planetas){ texFeita.add(p.id); const m = G.planetaModelo(p, est.position); g.add(m); sisObj.pl.push({p, m}); }
  if (s.estacao){ const m = G.estacaoModelo(); m.position.set(s.est_pos.x, s.est_pos.y, s.est_pos.z); g.add(m); sisObj.est = m; }
  if (s.nucleo){
    const c = document.createElement('canvas'); c.width = 256; c.height = 4; const cg = c.getContext('2d'), gr = cg.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.25, 'rgba(200,170,255,.7)'); gr.addColorStop(.6, 'rgba(120,80,220,.35)'); gr.addColorStop(1, 'rgba(60,30,120,0)'); cg.fillStyle = gr; cg.fillRect(0, 0, 256, 4);
    const rg = new T.RingGeometry(e.r * 1.3, e.r * 5, 96, 1), uv = rg.attributes.uv, pp = rg.attributes.position, v = new T.Vector3();
    for (let i = 0; i < uv.count; i++){ v.fromBufferAttribute(pp, i); uv.setXY(i, (v.length() - e.r * 1.3) / (e.r * 3.7), .5); }
    const d = new T.Mesh(rg, new T.MeshBasicMaterial({map: new T.CanvasTexture(c), transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending}));
    d.position.copy(est.position); d.rotation.x = PI / 2 - .25; g.add(d); sisObj.disco = d;
    const pt = new T.Group(), mt = new T.MeshBasicMaterial({color: J.fim ? '#7affd8' : '#6a4a9a'});
    pt.add(new T.Mesh(new T.TorusGeometry(150, 12, 10, 48), mt));
    const veu = new T.Mesh(new T.CircleGeometry(140, 40), new T.MeshBasicMaterial({color: '#7affd8', transparent: true, opacity: J.fim ? .45 : .08, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending}));
    pt.add(veu); pt.position.set(s.x + 1100, s.y + 60, s.z); pt.lookAt(s.x, s.y + 60, s.z); g.add(pt); sisObj.portal = pt; pt.userData = {mt, veu};
  }
  atualizaSinais();
}
function atualizaSinais(){ for (const o of sisObj.pl){ const sn = o.m.userData.sinal; if (sn) sn.visible = tem('scanner') && !J.ruinas.includes(o.p.id); } }
let sisPerto = {s: null, d: 1e9};
function calcSisPerto(p){ let m = null, md = 1e18; for (const s of SIS){ const d = Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z) - s.raio; if (d < md){ md = d; m = s; } } return {s: m, d: md}; }
const distSis = (s, p) => Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z);

/* ---------- nave do jogador ---------- */
const nave = {pos: V(J.x, J.y, J.z), yaw: J.yaw, pit: J.pit, vel: 0, acel: 0, bank: 0, taxaY: 0, taxaP: 0, casco: 0, esc: 0, cdL: 0, cdM: 0, semDano: 9, dobra: 0, dobraT: 0, dobraDe: null, m: null, fwd: V(0, 0, 1), cano: 0, quente: 0};
const escudoM = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({color: '#5ad2ff', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending})); cena.add(escudoM);
function liberaArvore(o){ o.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material && !G.MATS_FIXOS.includes(q.material)) q.material.dispose(); }); }
const EN = G.ESC_NAVE, ES = 2.6; // escala da nave no espaço e pousada
const sombraG = new T.CircleGeometry(1, 20); sombraG.rotateX(-PI / 2);
function poeNave(){
  if (nave.m){ cena.remove(nave.m); liberaArvore(nave.m); }
  nave.m = G.naveModelo(J.nave, EN); nave.m.rotation.order = 'YXZ'; cena.add(nave.m); posNave();
}
/* brilho dos motores acompanha a propulsão; luzes de navegação piscam */
function animaNave(m, fl, t){
  const u = m.userData; u.brilhos.forEach((b, i) => b.scale.setScalar(b.userData.b * (.5 + Math.min(fl, 5) * .3) * (1 + Math.sin(t * 47 + i * 2) * .07)));
  const on = (t % 1.5) < .14; u.pisca.forEach(p => { p.material.opacity = on ? 1 : .3; });
}
function frente(yaw, pit, v){ return v.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)); }
function cimaNave(v){ return v.set(-Math.sin(nave.pit) * Math.sin(nave.yaw), Math.cos(nave.pit), -Math.sin(nave.pit) * Math.cos(nave.yaw)); }
function posNave(){ nave.m.position.copy(nave.pos); nave.m.rotation.set(-nave.pit, nave.yaw, nave.bank); }
poeNave(); nave.casco = J.casco != null ? Math.min(J.casco, ST.hpMax) : ST.hpMax; nave.esc = ST.shMax;

/* ---------- tiros e mísseis ---------- */
const tiroG = new T.BoxGeometry(.32, .32, 7), tiroMat = {}, bolaG = new T.SphereGeometry(.5, 8, 6), haloG = new T.BoxGeometry(1, 1, 8.6), haloBolaG = new T.SphereGeometry(1.1, 10, 8);
const matTiro = c => tiroMat[c] || (tiroMat[c] = new T.MeshBasicMaterial({color: new T.Color(c).lerp(new T.Color('#ffffff'), .45)}));
const matHalo = c => tiroMat[c + 'h'] || (tiroMat[c + 'h'] = new T.MeshBasicMaterial({color: c, transparent: true, opacity: .45, depthWrite: false, blending: T.AdditiveBlending}));
const tiros = [], misseis = [], tmp = V(), tmp2 = V(), tmp3 = V(), tmp4 = V();
function tiro(cn, p, d, v, dano, dono, cor, bola, esc = 1){
  const m = new T.Mesh(bola ? bolaG : tiroG, matTiro(cor)); m.position.copy(p); if (bola) m.scale.setScalar(bola); else { m.lookAt(p.x + d.x, p.y + d.y, p.z + d.z); m.scale.setScalar(esc); } cn.add(m);
  m.add(new T.Mesh(bola ? haloBolaG : haloG, matHalo(cor)));
  tiros.push({p: p.clone(), v: d.clone().multiplyScalar(v), dano, dono, m, t: bola ? 4 : 2.2, cn, cor, bola});
}
function segEsf(a, b, c, r){
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, L = abx * abx + aby * aby + abz * abz;
  const t = L ? lim(((c.x - a.x) * abx + (c.y - a.y) * aby + (c.z - a.z) * abz) / L, 0, 1) : 0;
  const dx = a.x + abx * t - c.x, dy = a.y + aby * t - c.y, dz = a.z + abz * t - c.z; return dx * dx + dy * dy + dz * dz < r * r;
}
function limpaTiros(){ for (const b of tiros) b.cn.remove(b.m); tiros.length = 0; for (const m of misseis) cena.remove(m.m); misseis.length = 0; }
function passoTiros(dt){
  for (let i = tiros.length - 1; i >= 0; i--){
    const b = tiros[i]; b.t -= dt; const p0 = tmp.copy(b.p); b.p.addScaledVector(b.v, dt); b.m.position.copy(b.p);
    let fim = b.t <= 0;
    if (!fim && !emSolo){
      if (b.dono === 'eu'){ for (const n of inis) if (segEsf(p0, b.p, n.pos, n.raio + 1.2)){ feriIni(n, b.dano); fim = true; faisca(P, b.p, b.cor); break; } }
      else if (segEsf(p0, b.p, nave.pos, nave.m.userData.raio)){ ferirEu(b.dano); fim = true; faisca(P, b.p, b.cor); }
      if (!fim) for (const o of sisObj.pl) if (b.p.distanceToSquared(o.m.position) < o.p.r * o.p.r){ fim = true; break; }
    } else if (!fim && emSolo) fim = tiroSolo(b, p0);
    if (fim){ b.cn.remove(b.m); tiros.splice(i, 1); }
  }
}
function faisca(PP, p, cor){ for (let i = 0; i < 6; i++) PP.solta(p.x, p.y, p.z, rnd(-8, 8), rnd(-8, 8), rnd(-8, 8), rnd(.2, .45), rnd(.25, .5), i % 2 ? cor : '#ffffff'); }
const misselG = new T.ConeGeometry(.35, 1.8, 6); misselG.rotateX(PI / 2);
function missil(){
  if (modo !== 'jogo' || emSolo || nave.dobra) return;
  if (!tem('misseis')){ S.toast('Sem mísseis: encontre a tecnologia em ruínas dos Antigos', 1800); S.sfx('error'); return; }
  if (nave.cdM > 0){ S.sfx('tick'); return; }
  const alvo = travaMissil(); if (!alvo){ S.toast('Nenhum alvo na mira', 1200); S.sfx('error'); return; }
  nave.cdM = 2.4; const m = new T.Mesh(misselG, matTiro('#ffe27a')); m.position.copy(nave.pos); m.scale.setScalar(EN * .8); cena.add(m);
  misseis.push({p: nave.pos.clone().addScaledVector(cimaNave(tmp), -1.5 * EN), d: nave.fwd.clone(), v: nave.vel + 120, alvo, t: 7, m}); S.sfx('launch', .7);
}
function travaMissil(){ let alvo = null, mel = .55; for (const n of inis){ const d = tmp.subVectors(n.pos, nave.pos), L = d.length(); if (L > 1800) continue; const a = d.normalize().angleTo(nave.fwd); if (a < mel){ mel = a; alvo = n; } } return alvo; }
function passoMisseis(dt){
  for (let i = misseis.length - 1; i >= 0; i--){
    const m = misseis[i]; m.t -= dt; m.v = Math.min(620, m.v + dt * 500);
    if (m.alvo && !m.alvo.morto){ tmp.subVectors(m.alvo.pos, m.p).normalize(); m.d.lerp(tmp, Math.min(1, dt * 3.2)).normalize(); }
    m.p.addScaledVector(m.d, m.v * dt); m.m.position.copy(m.p); m.m.lookAt(tmp2.copy(m.p).add(m.d));
    if (Math.random() < .8) P.solta(m.p.x, m.p.y, m.p.z, rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), .6, 1.1, '#ffb84a');
    let fim = m.t <= 0;
    if (m.alvo && !m.alvo.morto && m.p.distanceTo(m.alvo.pos) < m.alvo.raio + 3){ feriIni(m.alvo, 70 * (1 + J.up.laser * .15)); explosao(P, m.p.x, m.p.y, m.p.z, 16, 1.6); S.sfx('boom', .5); fim = true; }
    if (fim){ cena.remove(m.m); misseis.splice(i, 1); }
  }
}
function fogoNave(){
  if (nave.cdL > 0 || nave.dobra) return; nave.cdL = ST.cad;
  const f = nave.fwd, canos = nave.m.userData.canos; nave.m.updateMatrixWorld();
  let alvo = null, mel = .16;
  for (const n of inis){ const d = tmp.subVectors(n.pos, nave.pos), L = d.length(); if (L > 1200) continue; const a = d.normalize().angleTo(f); if (a < mel){ mel = a; alvo = n; } }
  const par = canos.length > 2 ? (nave.cano++ % 2) * 2 : 0, cor = tem('ion') ? '#7affd8' : '#5ad2ff', vb = 1300 + nave.vel;
  for (const c of canos.slice(par, par + 2)){
    const boca = nave.m.localToWorld(tmp3.set(c[0], c[1], c[2] + 1.2)).clone();
    if (alvo){ const t = alvo.pos.distanceTo(boca) / vb; tmp2.copy(alvo.pos).addScaledVector(alvo.dir, alvo.vel * t).sub(boca).normalize(); }
    else tmp2.copy(nave.pos).addScaledVector(f, 500).sub(boca).normalize();
    tiro(cena, boca, tmp2, vb, ST.dano, 'eu', cor, 0, 2.2);
  }
  clarao(cena, nave.m.localToWorld(tmp3.set(0, 0, 2)), 5 * EN, cor, .12);
  S.sfx('shot', .25);
}

/* ---------- inimigos ---------- */
const inis = []; let chefe = null, droneT = 0;
function criaIni(tipo, pos, perigo){
  const D = INI[tipo], k = 1 + perigo * .45, m = G.inimigoModelo(tipo); cena.add(m);
  const n = {tipo, D, pos: pos.clone(), dir: V().subVectors(nave.pos, pos).normalize(), vel: D.vel, hp: D.hp * k, max: D.hp * k, dano: D.dano * (1 + perigo * .3), cd: rnd(1.2, 2.6), m, raio: m.userData.raio, ver: 0, lado: Math.random() < .5 ? 1 : -1, t: rnd(0, 6), perigo, nome: D.nome};
  if (tipo === 'sentinela'){ n.hp = n.max = D.hp; n.dano = D.dano; }
  inis.push(n); return n;
}
function tiraIni(n){ const i = inis.indexOf(n); if (i >= 0) inis.splice(i, 1); cena.remove(n.m); liberaArvore(n.m); n.morto = true; if (n === chefe) chefe = null; }
function limpaInis(){ for (const n of inis.slice()) tiraIni(n); }
function feriIni(n, d){
  if (n.morto) return; n.hp -= d; n.ver = 4; S.sfx('hit');
  if (n.hp > 0) return;
  explosao(P, n.pos.x, n.pos.y, n.pos.z, n.tipo === 'sentinela' ? 90 : 40, n.tipo === 'sentinela' ? 6 : 2.6); S.sfx('boom', 1); treme = Math.max(treme, nave.pos.distanceTo(n.pos) < 400 ? .7 : .25);
  const cred = Math.round(n.D.cred * (1 + n.perigo * .4)); ganha(cred);
  const rec = pega(RECURSOS), q = guarda(rec, 3 + ri(5));
  J.abates++; S.toast(`${n.nome} destruído · +${cred} cr` + (q ? ` · +${q} ${RNOME[rec].toLowerCase()}` : ''), 1600);
  if (n.tipo === 'sentinela') vitoria();
  tiraIni(n);
}
const UPV = V(0, 1, 0);
function passoInis(dt){
  for (const n of inis.slice()){
    n.t += dt; n.ver -= dt;
    const para = tmp.subVectors(nave.pos, n.pos), d = para.length(); para.divideScalar(d || 1);
    if (n.tipo === 'sentinela'){
      const pt = sisObj.portal ? sisObj.portal.position : n.pos, a = n.t * .12;
      tmp2.set(pt.x + Math.cos(a) * 420 - n.pos.x, pt.y + Math.sin(n.t * .3) * 80 - n.pos.y, pt.z + Math.sin(a) * 420 - n.pos.z);
      n.pos.addScaledVector(tmp2, Math.min(1, dt * .5)); n.dir.copy(para);
      n.m.rotation.y += dt * .4; n.m.rotation.x += dt * .15; n.m.position.copy(n.pos);
      n.cd -= dt; if (n.cd <= 0 && d < 1600){ n.cd = n.D.cad * rnd(.8, 1.3); for (let k = -1; k <= 1; k++){ tmp2.copy(para).applyAxisAngle(UPV, k * .08); tmp3.copy(n.pos).addScaledVector(para, n.raio + 4); tiro(cena, tmp3, tmp2, 420, n.dano, n, n.D.cor, 3.6); } S.sfx('zap', .5); }
      droneT -= dt; if (droneT <= 0){ droneT = 16; if (inis.filter(q => q.tipo === 'drone').length < 4) for (let k = 0; k < 2; k++) criaIni('drone', tmp2.copy(n.pos).add(V(rnd(-110, 110), rnd(-110, 110), rnd(-110, 110))), 3); }
      continue;
    }
    if (d > 360) tmp2.copy(para);
    else tmp2.crossVectors(para, UPV).normalize().multiplyScalar(n.lado).addScaledVector(para, d < 150 ? -.7 : .25).normalize();
    for (const q of inis) if (q !== n && q.tipo !== 'sentinela'){ const dq = n.pos.distanceTo(q.pos); if (dq < n.raio * 3) tmp2.addScaledVector(tmp3.subVectors(n.pos, q.pos).normalize(), 1.2).normalize(); }
    for (const o of sisObj.pl){ const c = o.m.position, dd = n.pos.distanceTo(c); if (dd < o.p.r + 60) tmp2.addScaledVector(tmp3.subVectors(n.pos, c).normalize(), 2).normalize(); }
    n.dir.lerp(tmp2, Math.min(1, dt * n.D.giro)).normalize();
    n.vel = mist(n.vel, d > 600 ? n.D.vel * 1.6 : n.D.vel, dt);
    n.pos.addScaledVector(n.dir, n.vel * dt);
    if ((n.t % 5) < dt && Math.random() < .4) n.lado *= -1;
    n.m.position.copy(n.pos); n.m.lookAt(tmp3.copy(n.pos).add(n.dir));
    n.cd -= dt;
    if (n.cd <= 0 && d < 760 && n.dir.angleTo(para) < .3 && modo === 'jogo'){
      n.cd = n.D.cad * rnd(.8, 1.5); const t = d / 700, er = .05;
      tmp2.copy(nave.pos).addScaledVector(nave.fwd, nave.vel * t * rnd(.6, 1)).sub(n.pos).normalize(); tmp2.x += rnd(-er, er); tmp2.y += rnd(-er, er); tmp2.z += rnd(-er, er); tmp2.normalize();
      tiro(cena, tmp3.copy(n.pos).addScaledVector(n.dir, n.raio + 1), tmp2, 700, n.dano, n, n.D.cor, 0, 2); if (d < 600) S.sfx('zap', .25);
    }
    if (Math.random() < dt * 20) P.solta(n.pos.x - n.dir.x * n.raio, n.pos.y - n.dir.y * n.raio, n.pos.z - n.dir.z * n.raio, 0, 0, 0, .4, 1.2, n.D.cor);
    if (d > 9000) tiraIni(n);
  }
}
function ferirEu(d, calor){
  if (modo !== 'jogo' || emSolo || d <= 0) return; nave.semDano = 0;
  const a = Math.min(nave.esc, d); nave.esc -= a; d -= a; escudoM.material.opacity = Math.max(escudoM.material.opacity, a > 0 ? .35 : 0);
  if (d > 0){ nave.casco -= d; if (!calor){ $('dor').style.opacity = .55; treme = Math.max(treme, .45); fx.vibrar(40); S.sfx('hurt'); } }
  else if (!calor) S.sfx('hit');
  if (nave.casco <= 0) explodeEu();
}
const emCombate = () => inis.some(n => n.pos.distanceTo(nave.pos) < 1400);
let ondaT = 30;
function povoa(dt){
  if (nave.dobra) return;
  const s = sisObj.s;
  if (s && s.nucleo){
    if (!J.fim && !chefe && J.tech.length >= 6 && distSis(s, nave.pos) < 3000){
      const pt = sisObj.portal.position; chefe = criaIni('sentinela', V(pt.x + 420, pt.y, pt.z), 3); droneT = 8;
      aviso('A Sentinela despertou', 'A guardiã do Núcleo não deixa ninguém passar pelo Portal', true); S.sfx('zap'); fx.vibrar([60, 40, 60]); musicaChefe(true);
    }
    return;
  }
  ondaT -= dt; if (ondaT > 0 || inis.length) return;
  ondaT = rnd(45, 85);
  const dentro = s && distSis(s, nave.pos) < s.raio + 800, est = s && s.estacao && nave.pos.distanceTo(tmp.set(s.est_pos.x, s.est_pos.y, s.est_pos.z)) < 1400;
  let chance = dentro ? (s.piratas ? .75 : 0) : J.mis >= 4 ? .3 : 0;
  if (est || J.mis < 4) chance = 0;
  if (Math.random() > chance) return;
  const perigo = dentro ? s.perigo : 1, tipo = perigo >= 3 ? 'drone' : 'pirata', q = Math.min(5, 1 + perigo + ri(2));
  const base = tmp4.copy(nave.pos).addScaledVector(nave.fwd, 900).add(V(rnd(-500, 500), rnd(-200, 200), rnd(-500, 500)));
  for (let i = 0; i < q; i++) criaIni(tipo, tmp2.copy(base).add(V(rnd(-150, 150), rnd(-70, 70), rnd(-150, 150))), perigo);
  aviso(tipo === 'drone' ? 'Drones dos Antigos!' : 'Piratas à vista!', `${q} ${q > 1 ? 'naves hostis se aproximam' : 'nave hostil se aproxima'}`, true); S.sfx('zap');
}
function explodeEu(){
  if (modo !== 'jogo') return; modo = 'tela'; nave.casco = 0;
  explosao(P, nave.pos.x, nave.pos.y, nave.pos.z, 70, 3.4); S.sfx('boom', 1); S.sfx('lose'); fx.vibrar([80, 50, 120]); nave.m.visible = false;
  const perdas = RECURSOS.map(r => { const q = Math.floor(J[r] * .4); J[r] -= q; return q ? `${q} ${RNOME[r].toLowerCase()}` : ''; }).filter(Boolean), taxa = Math.min(J.cred, Math.round(J.cred * .1));
  J.cred -= taxa;
  setTimeout(() => {
    const b = SIS[J.base] && SIS[J.base].estacao ? SIS[J.base] : casa;
    tela(`<div class="eyebrow">Fim da linha</div><h2>Nave destruída</h2><p>O seguro reconstruiu a ${esc(J.nave.nome)} na ${nomeEst(b)}.${perdas.length ? ' Parte da carga se perdeu: ' + perdas.join(', ') + '.' : ''}${taxa ? ` A franquia custou ${num(taxa)} cr.` : ''}</p><div class="row"><button class="btn primary" id="vol">Voltar ao espaço</button></div>`);
    $('vol').onclick = () => { renasce(b); volta(); };
  }, 1300);
}
function renasce(b){
  limpaInis(); limpaTiros(); musicaChefe(false);
  const q0 = pertoEstacao(b); nave.pos.set(q0.x, q0.y, q0.z); nave.yaw = Math.atan2(b.x - nave.pos.x, b.z - nave.pos.z); nave.pit = 0; nave.vel = 0; nave.acel = 0; nave.dobra = 0;
  stats(); nave.casco = ST.hpMax; nave.esc = ST.shMax; nave.m.visible = true; carregaSis(b); salva();
}

/* ---------- dobra, rumo e destino ---------- */
let autoRumo = false;
function alvoRumo(){ if (J.destino != null && SIS[J.destino]) { const s = SIS[J.destino]; return {x: s.x, y: s.y, z: s.z}; } return alvoMissao(); }
function rumo(){
  if (modo !== 'jogo' || emSolo) return; const a = alvoRumo();
  if (!a){ S.toast('Sem destino. Abra o mapa (P) e escolha um sistema', 1800); S.sfx('error'); return; }
  autoRumo = true; S.sfx('flip'); S.toast('Piloto automático: apontando para o destino', 1200);
}
function dobra(){
  if (modo !== 'jogo' || emSolo) return;
  if (nave.dobra){ saiDobra(); return; }
  if (J.comb < 1){ S.toast('Sem combustível de dobra. Colete gás de um gigante gasoso ou refine plasma', 2400); S.sfx('error'); return; }
  for (const o of sisObj.pl) if (nave.pos.distanceTo(o.m.position) < o.p.r + 320){ S.toast('Perto demais de um planeta para a dobra', 1600); S.sfx('error'); return; }
  if (emCombate()){ S.toast('Inimigos por perto bloqueiam a dobra', 1600); S.sfx('error'); return; }
  nave.dobra = 1; nave.dobraT = 1.3; nave.dobraDe = sisPerto.d < 900 ? sisPerto.s : null; S.sfx('zap'); S.toast('Carregando a dobra…', 1100);
}
function saiDobra(motivo){
  if (!nave.dobra) return; const ia = nave.dobra === 2; nave.dobra = 0; nave.vel = Math.min(nave.vel, ST.vel * 1.5);
  if (ia){ S.sfx('whoosh', 1); treme = Math.max(treme, .35); }
  if (motivo) aviso(motivo.t || motivo, motivo.s || '');
}

/* ---------- uso (F): escanear, pousar, atracar, coletar gás ---------- */
function alvoUsoEspaco(){
  if (nave.dobra) return null;
  const s = sisObj.s;
  if (s && s.estacao && nave.pos.distanceTo(tmp.set(s.est_pos.x, s.est_pos.y, s.est_pos.z)) < 330) return {t: 'atracar na ' + nomeEst(s), f: () => atraca(s)};
  if (s && s.nucleo && J.fim && sisObj.portal && nave.pos.distanceTo(sisObj.portal.position) < 260) return {t: 'atravessar o Portal (volta ao Sol de Partida)', f: portal};
  let melhor = null, md = 1e9;
  for (const o of sisObj.pl){ const d = nave.pos.distanceTo(o.m.position) - o.p.r; if (d < md){ md = d; melhor = o.p; } }
  if (!melhor) return null;
  const p = melhor, nm = nomeP(p);
  if (!nm && md < ST.alcance) return {t: 'escanear o planeta', segura: 2, rot: 'Escaneando…', f: () => escaneou(p)};
  if (!nm) return null;
  if (p.pousa && md < p.r * .7 + 110) return {t: 'pousar em ' + nm, f: () => pousa(p)};
  if (!p.pousa && md < p.r * .5 + 110) return J.comb >= ST.combMax - .5 ? {t: 'tanque de dobra cheio'} : {t: 'coletar gás de ' + nm, segura: 1.4, rot: 'Coletando gás…', f: coletaGas};
  return null;
}
function coletaGas(){ const q = Math.min(18, ST.combMax - J.comb); J.comb += q; S.toast(`+${Math.round(q)} de combustível`, 900); S.sfx('coin'); }
function escaneou(p){ S.sfx('win'); ganha(30); nomear(p, false); }
function portal(){
  aviso('Do outro lado do Portal', 'O Sol de Partida', false); S.sfx('launch');
  nave.pos.set(casa.x, casa.y + 400, casa.z + casa.raio + 600); nave.yaw = PI; nave.pit = -.1; nave.vel = 60; carregaSis(null);
}

/* ---------- solo: exploração a pé ---------- */
let emSolo = false, solo = null;
const camS = new T.PerspectiveCamera(66, 1, .3, 1200);
function entraSolo(p){
  limpaInis(); limpaTiros(); limpaClaroes(); autoRumo = false; nave.dobra = 0; musicaChefe(false);
  const tp = p.T, r = G.semente(p.semente * 31 + 5), H = G.soloAltura(p), c = new T.Scene();
  const ceu = new T.Color(tp.ceu[0]); c.background = ceu; c.fog = new T.Fog(ceu, 70, toque ? 280 : 330);
  const hemi = new T.HemisphereLight(tp.ceu[0], tp.ceu[1], .85), sol = new T.DirectionalLight(new T.Color(SIS[p.s].est.cor).lerp(new T.Color('#ffffff'), .6), .85); sol.position.set(120, 180, 60); c.add(hemi, sol);
  const ceuS = new T.Group(); c.add(ceuS);
  { // abóbada: horizonte na cor da neblina, zênite mais fundo, brilho em volta do sol
    const dg = new T.SphereGeometry(900, 32, 16), pp = dg.attributes.position, cor = new Float32Array(pp.count * 3), hz = new T.Color(tp.ceu[0]), zn = new T.Color(tp.ceu[0]).lerp(new T.Color(tp.ceu[1]), .75), sc = new T.Color(SIS[p.s].est.cor), k = new T.Color(), sd = V(480, 360, 240).normalize(), v = V();
    for (let i = 0; i < pp.count; i++){ v.fromBufferAttribute(pp, i).normalize(); k.copy(hz).lerp(zn, Math.pow(lim(v.y, 0, 1), .6)); k.lerp(sc, Math.pow(Math.max(0, v.dot(sd)), 6) * .55); cor[i * 3] = k.r; cor[i * 3 + 1] = k.g; cor[i * 3 + 2] = k.b; }
    dg.setAttribute('color', new T.BufferAttribute(cor, 3));
    const domo = new T.Mesh(dg, new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide, fog: false, depthWrite: false})); domo.renderOrder = -2; ceuS.add(domo);
  }
  const sisP = SIS[p.s], sb = new T.Sprite(new T.SpriteMaterial({map: G.brilhoTex(sisP.est.cor), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false})); sb.scale.setScalar(300); sb.position.set(480, 360, 240); ceuS.add(sb);
  const vizinho = sisP.planetas.find(q => q !== p && !q.pousa) || sisP.planetas.find(q => q !== p);
  if (vizinho){ const mt = new T.MeshBasicMaterial({map: G.planetaTex(vizinho), fog: false}); mt.userData.cache = true; const lua = new T.Mesh(new T.SphereGeometry(80, 24, 16), mt); lua.position.set(-560, 300, -420); lua.rotation.z = .4; ceuS.add(lua); }
  // terreno
  const seg = toque ? 110 : 160, L = 1100, geo = new T.PlaneGeometry(L, L, seg, seg); geo.rotateX(-PI / 2);
  const pos = geo.attributes.position, cores = new Float32Array(pos.count * 3), cs = G.soloCores(p).slice(tp.agua ? 2 : 0), nivAgua = tp.agua ? -4 : tp.lava ? -6 : -1e9;
  const cc = new T.Color(), areia = new T.Color(tp.agua ? tp.cores[2] : tp.cores[0]);
  for (let i = 0; i < pos.count; i++){
    const x = pos.getX(i), z = pos.getZ(i), y = H(x, z); pos.setY(i, y);
    const k = lim((y + 22) / 55 + (G.fbm(x * .05, 7, z * .05, p.semente, 2) - .5) * .25, 0, .999) * (cs.length - 1), j = Math.floor(k);
    cc.copy(cs[j]).lerp(cs[Math.min(cs.length - 1, j + 1)], k - j);
    if (tp.agua && y < nivAgua + 1.5) cc.copy(areia);
    cores[i * 3] = cc.r; cores[i * 3 + 1] = cc.g; cores[i * 3 + 2] = cc.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(cores, 3)); geo.computeVertexNormals();
  c.add(new T.Mesh(geo, new T.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: .95, metalness: 0})));
  if (tp.agua) { const a = new T.Mesh(new T.PlaneGeometry(L * 1.2, L * 1.2), new T.MeshStandardMaterial({color: tp.cores[1], transparent: true, opacity: .82, roughness: .2, metalness: .1})); a.rotation.x = -PI / 2; a.position.y = nivAgua; c.add(a); }
  if (tp.lava) { const a = new T.Mesh(new T.PlaneGeometry(L * 1.2, L * 1.2), new T.MeshBasicMaterial({color: '#ff5a1a'})); a.rotation.x = -PI / 2; a.position.y = nivAgua; c.add(a); }
  const chao = (x, z) => Math.max(H(x, z), nivAgua);
  const livre = (x, z, folga = 0) => H(x, z) > nivAgua + .6 + folga;
  function ponto(dmin, dmax, folga){ for (let t = 0; t < 60; t++){ const a = r() * TAU, d = dmin + r() * (dmax - dmin), x = Math.cos(a) * d, z = Math.sin(a) * d; if (livre(x, z, folga)) return {x, z}; } return {x: rnd(-20, 20), z: rnd(-20, 20)}; }
  // nave pousada
  const nv = G.naveModelo(J.nave, ES); nv.position.set(0, H(0, 0) + 1.45 * ES, 0); nv.rotation.y = .6; c.add(nv);
  const matPerna = new T.MeshStandardMaterial({color: '#5a5e68', roughness: .6, metalness: .4});
  for (const [x, z] of [[-1.6, 1.5], [1.6, 1.5], [0, -2.2]]){ const perna = new T.Mesh(new T.CylinderGeometry(.12, .2, 1.1, 8), matPerna); perna.position.set(x, -.85, z); nv.add(perna); const sapata = new T.Mesh(new T.CylinderGeometry(.42, .48, .12, 10), matPerna); sapata.position.set(x, -1.4, z); nv.add(sapata); }
  // sombras redondas (baratas) sob a nave, o astronauta e as criaturas
  const sombra = (cn, r0, op = .32) => { const s = new T.Mesh(sombraG, new T.MeshBasicMaterial({color: '#000', transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2})); s.scale.setScalar(r0); cn.add(s); return s; };
  { const s = sombra(c, 4.4 * ES, .24); s.position.set(0, H(0, 0) + .08, 0); }
  // jogador
  const am = G.astronauta(J.traje); c.add(am);
  const pe = {x: 11, z: 15, y: chao(11, 15), vy: 0, yaw: .6, hp: 100, sup: 100, jato: 100, noChao: true, cd: 0, t: 0, m: am, dano: 0, sombra: sombra(c, .7)};
  // flora e pedras
  const plantas = [];
  const nPl = Math.round((toque ? 110 : 190) * (p.tipo === 'gelado' ? .5 : p.tipo === 'selvagem' ? 1.4 : 1)), dm = new T.Object3D();
  for (let k = 0; k < 3; k++){
    const gp = G.plantaGeo(p, k), im = new T.InstancedMesh(gp, G.matFosco, Math.ceil(nPl / 3)); let n = 0;
    for (let i = 0; i < Math.ceil(nPl / 3); i++){ const q = ponto(22, 420, .5); dm.position.set(q.x, H(q.x, q.z) - .2, q.z); dm.rotation.set(0, r() * TAU, 0); dm.scale.setScalar(.7 + r() * 1.1); dm.updateMatrix(); im.setMatrixAt(n++, dm.matrix); plantas.push({x: q.x, z: q.z, r: 1}); }
    im.count = n; c.add(im);
  }
  { const pg = new T.DodecahedronGeometry(1, 0), im = new T.InstancedMesh(pg, new T.MeshStandardMaterial({color: tp.cores[1], roughness: 1, flatShading: true}), 60);
    for (let i = 0; i < 60; i++){ const q = ponto(20, 430); dm.position.set(q.x, H(q.x, q.z), q.z); dm.rotation.set(r() * 3, r() * 3, r() * 3); dm.scale.set(.6 + r() * 2.4, .4 + r() * 1.4, .6 + r() * 2.4); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); } c.add(im); }
  // depósitos
  const deps = [];
  for (let i = 0; i < 14; i++){
    const q = ponto(30, 380), rec = i < 4 ? 'minerio' : r() < .65 ? tp.recurso : pega(RECURSOS), m = G.depositoModelo(rec);
    m.position.set(q.x, H(q.x, q.z), q.z); m.rotation.y = r() * TAU; m.scale.setScalar(1.2); c.add(m); deps.push({x: q.x, z: q.z, y: m.position.y, rec, q: 3, m});
  }
  // ruína com tecnologia
  let ruina = null;
  if (p.tech){
    const q = ponto(170, 250, 1), y = H(q.x, q.z), m = G.ruinaModelo(r); m.position.set(q.x, y - .4, q.z); c.add(m);
    const art = G.artefato(); art.position.set(q.x, y + 3.6, q.z); art.visible = !J.ruinas.includes(p.id); c.add(art);
    ruina = {x: q.x, z: q.z, y, art, ok: J.ruinas.includes(p.id)};
  }
  // criaturas
  const especies = [], cri = [], nEsp = p.fauna > .7 ? 3 : p.fauna > .25 ? 2 : p.fauna > 0 ? 1 : 0;
  for (let k = 0; k < nEsp; k++){
    const rr = G.semente(p.semente * 13 + k), hostil = rr() < p.hostil, id = p.id + 'e' + k;
    const nome = G.ESP_A[Math.floor(rr() * G.ESP_A.length)] + ' ' + G.ESP_B[Math.floor(rr() * G.ESP_B.length)];
    especies.push({id, nome, hostil, rr, molde: G.criaturaModelo(rr, p, hostil), vel: 4 + rr() * 5, hp: 30 + rr() * 40, dano: 6 + SIS[p.s].perigo * 3});
  }
  const nCri = Math.round(p.fauna * 18);
  for (let i = 0; i < nCri && especies.length; i++){
    // espécies mansas andam em bandos perto de um ponto comum
    const e = especies[i % especies.length], lar = e.lar || (e.lar = ponto(60, 360));
    let q = null;
    if (!e.hostil) for (let t = 0; t < 20 && !q; t++){ const x = lar.x + rnd(-30, 30), z = lar.z + rnd(-30, 30); if (livre(x, z) && Math.hypot(x, z) > 30 && Math.hypot(x, z) < 400) q = {x, z}; }
    if (!q) q = ponto(45, 400);
    const m = e.molde.clone(); c.add(m);
    const partes = {pernas: [], cab: null, cauda: null, asas: [], corpo: null};
    for (const o of m.children){ if (o.name === 'perna') partes.pernas.push(o); else if (o.name === 'cabeca') partes.cab = o; else if (o.name === 'cauda') partes.cauda = o; else if (o.name === 'asa') partes.asas.push(o); else if (o.name === 'corpo') partes.corpo = o; }
    cri.push({e, x: q.x, z: q.z, hx: q.x, hz: q.z, wx: q.x, wz: q.z, yaw: rnd(0, TAU), hp: e.hp, cd: 0, foge: 0, aggro: 0, m, morto: 0, ud: e.molde.userData, partes, t: rnd(0, 9), ot: rnd(0, 60), mov: 0, movS: 0, fase: rnd(0, TAU), pasta: 0, olhar: 0, ataque: 0, sombra: sombra(c, e.molde.userData.raio * .75, .28)});
  }
  // aves planando no céu
  const aves = [];
  if (p.fauna > .45){
    const ra = G.semente(p.semente * 17 + 3), molde = G.aveModelo(ra, p), nA = toque ? 6 : 10;
    for (let i = 0; i < nA; i++){
      const m = molde.clone(); m.scale.setScalar(.8 + Math.random() * .6); c.add(m);
      aves.push({m, cx: rnd(-200, 200), cz: rnd(-200, 200), r: rnd(25, 70), h: rnd(28, 60), a: rnd(0, TAU), v: rnd(.25, .45) * (Math.random() < .5 ? 1 : -1), t: rnd(0, 9), asas: m.children.filter(o => o.name === 'asa')});
    }
  }
  // guardiões robôs
  const robos = [];
  if (p.sentinelas || (ruina && !ruina.ok)){
    const nR = (ruina && !ruina.ok ? 2 : 0) + Math.min(3, SIS[p.s].perigo + (p.sentinelas ? 1 : 0));
    for (let i = 0; i < nR; i++){
      const q = ruina && i < 3 ? {x: ruina.x + rnd(-25, 25), z: ruina.z + rnd(-25, 25)} : ponto(90, 380), m = G.roboModelo(); c.add(m);
      robos.push({x: q.x, z: q.z, hx: q.x, hz: q.z, y: H(q.x, q.z) + 4, hp: 60 + SIS[p.s].perigo * 25, max: 60 + SIS[p.s].perigo * 25, cd: rnd(1, 2), t: rnd(0, 9), m, morto: 0, guarda: !!(ruina && i < 3), ver: 0, sombra: sombra(c, 1.5, .26)});
    }
  }
  // clima
  const clima = {calor: ['#ffb08a', .6, 1], frio: ['#ffffff', 1, -1], toxico: ['#c8ff8a', .5, .2]}[tp.risco] || (p.tipo === 'cristalino' ? ['#e0c8ff', .5, .3] : p.tipo === 'desertico' ? ['#e8c08a', .4, -.2] : null);
  let chuva = null;
  if (clima){
    const n = toque ? 260 : 520, pp = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pp[i] = rnd(-60, 60);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pp, 3));
    chuva = new T.Points(g, new T.PointsMaterial({color: clima[0], size: clima[1], map: G.pontoTex, transparent: true, depthWrite: false, opacity: .8})); chuva.frustumCulled = false; c.add(chuva); chuva.userData.v = clima[2];
  }
  const PS = criaPart(c, toque ? 180 : 320, false);
  solo = {p, c, H, chao, nivAgua, pe, nv, deps, ruina, cri, robos, especies, plantas, chuva, PS, ceuS, aves, camYaw: pe.yaw + PI, camPit: .3, volta: nave.pos.clone().sub(tmp.set(p.x, p.y, p.z)).normalize(), aviT: 0};
  emSolo = true; st.classList.add('solo'); J.solo = p.id; J.pousos++;
  const rs = tp.risco && !tem(RISCO[tp.risco][0]) ? ' · ' + RISCO[tp.risco][1] + '! Fique perto da nave' : '';
  aviso(nomeP(p), `${tp.nome}${p.tech && !J.ruinas.includes(p.id) && (tem('scanner') || p.tech !== 'dados') ? ' · sinal dos Antigos detectado' : ''}${rs}`, !!rs);
}
function saiSolo(){
  if (!solo) return; const p = solo.p, c = solo.c;
  const fixos = new Set([...G.MATS_FIXOS, ...Object.values(tiroMat)]);
  limpaClaroes();
  c.traverse(o => { if (o.geometry && ![tiroG, bolaG, haloG, haloBolaG, sombraG].includes(o.geometry)) o.geometry.dispose(); const mt = o.material; if (mt && !fixos.has(mt)){ if (mt.map && mt.map !== G.pontoTex && !mt.userData.cache && !mt.map.fixa) mt.map.dispose(); mt.dispose(); } });
  for (const e of solo.especies) liberaArvore(e.molde);
  limpaTiros();
  nave.pos.set(p.x, p.y, p.z).addScaledVector(solo.volta, p.r + 140); nave.yaw = Math.atan2(solo.volta.x, solo.volta.z); nave.pit = .15; nave.vel = 30; nave.acel = .3;
  solo = null; emSolo = false; J.solo = null; st.classList.remove('solo'); atualizaSinais();
  aviso('Em órbita', nomeP(p)); salva();
}
function transicao(f){
  modo = 'trans'; const v = $('veu'); v.classList.add('on');
  setTimeout(() => { f(); setTimeout(() => { v.classList.remove('on'); if (modo === 'trans') modo = 'jogo'; }, 120); }, 480);
}
function pousa(p){ S.sfx('launch', .6); transicao(() => entraSolo(p)); }
function decola(){ S.sfx('launch', .8); transicao(saiSolo); }
function ferirPe(d){
  if (!solo || modo !== 'jogo' || d <= 0) return; solo.pe.hp -= d; $('dor').style.opacity = .55; fx.vibrar(35); S.sfx('hurt'); treme = Math.max(treme, .25);
  if (solo.pe.hp <= 0) desmaia();
}
function desmaia(){
  modo = 'tela'; S.sfx('lose'); const perdas = RECURSOS.map(r => { const q = Math.floor(J[r] * .3); J[r] -= q; return q ? `${q} ${RNOME[r].toLowerCase()}` : ''; }).filter(Boolean);
  tela(`<div class="eyebrow">${esc(nomeP(solo.p))}</div><h2>Você desmaiou</h2><p>O piloto automático da ${esc(J.nave.nome)} buscou você e fez os curativos.${perdas.length ? ' Parte da carga ficou para trás: ' + perdas.join(', ') + '.' : ''}</p><div class="row"><button class="btn primary" id="vol">Acordar na nave</button></div>`);
  $('vol').onclick = () => { const pe = solo.pe; pe.x = 11; pe.z = 15; pe.y = solo.chao(11, 15); pe.hp = 70; pe.sup = 100; pe.vy = 0; for (const c of solo.cri) c.aggro = 0; volta(); };
}
function tiroSolo(b, p0){
  const so = solo;
  if (b.dono === 'eu'){
    for (const c of so.cri) if (!c.morto && segEsf(p0, b.p, tmp2.set(c.x, c.m.position.y, c.z), c.ud.raio + .9)){ feriCri(c, b.dano); faisca(so.PS, b.p, '#ffd24a'); return true; }
    for (const rb of so.robos) if (!rb.morto && segEsf(p0, b.p, tmp2.set(rb.x, rb.y, rb.z), 1.9)){ feriRobo(rb, b.dano); faisca(so.PS, b.p, '#ffd24a'); return true; }
  } else if (segEsf(p0, b.p, tmp2.set(so.pe.x, so.pe.y + 1.1, so.pe.z), 1)){ ferirPe(b.dano); faisca(so.PS, b.p, b.cor); return true; }
  if (b.p.y < so.chao(b.p.x, b.p.z)){ faisca(so.PS, b.p, '#bbbbbb'); return true; }
  return false;
}
function feriCri(c, d){
  c.hp -= d; S.sfx('hit');
  if (c.e.hostil) c.aggro = 12; else c.foge = 6;
  if (c.hp <= 0){ c.morto = 1; S.sfx('thud'); }
}
function feriRobo(rb, d){
  rb.hp -= d; rb.ver = 3; rb.alerta = 8; S.sfx('hit');
  if (rb.hp <= 0){ rb.morto = 1; explosao(solo.PS, rb.x, rb.y, rb.z, 26, .35); S.sfx('boom', .6); ganha(40 + SIS[solo.p.s].perigo * 20); const q = guarda('cristal', 2 + ri(3)); S.toast('Guardião desativado · +' + (40 + SIS[solo.p.s].perigo * 20) + ' cr' + (q ? ` · +${q} cristal` : ''), 1500); rb.m.visible = false; rb.sombra.visible = false; J.abates++; }
}
const ruinaGuardada = () => solo.ruina && solo.robos.some(rb => rb.guarda && !rb.morto);
function alvoUsoSolo(){
  const so = solo, pe = so.pe;
  if (Math.hypot(pe.x, pe.z) < 14) return {t: 'embarcar e decolar', f: decola};
  if (so.ruina && !so.ruina.ok && Math.hypot(pe.x - so.ruina.x, pe.z - so.ruina.z) < 5) return ruinaGuardada() ? {t: 'desative os guardiões da ruína primeiro'} : {t: 'pegar o artefato dos Antigos', f: pegaArtefato};
  for (const d of so.deps) if (d.q > 0 && Math.hypot(pe.x - d.x, pe.z - d.z) < 4.2) return cargaUsada() >= ST.carga ? {t: 'porão cheio: venda a carga numa estação'} : {t: 'extrair ' + RNOME[d.rec].toLowerCase(), segura: 1.2, rot: 'Extraindo…', f: () => extrai(d)};
  for (const c of so.cri) if (!c.morto && Math.hypot(pe.x - c.x, pe.z - c.z) < 9 + c.ud.raio){ const ja = J.especies.includes(c.e.id); return ja ? {t: c.e.nome + ' (já catalogada)'} : {t: 'catalogar a espécie', segura: 1.6, rot: 'Catalogando…', f: () => cataloga(c)}; }
  return null;
}
function extrai(d){
  const q = guarda(d.rec, 4 * ST.extr); d.q--; if (d.q <= 0) d.m.visible = false; J.extraidos += q;
  S.sfx('coin'); S.toast(`+${q} ${RNOME[d.rec].toLowerCase()}` + (q < 4 * ST.extr ? ' (porão cheio)' : ''), 1000); for (let i = 0; i < 10; i++) solo.PS.solta(d.x, d.y + 1.5, d.z, rnd(-3, 3), rnd(2, 6), rnd(-3, 3), rnd(.4, .8), rnd(.15, .3), d.rec === 'cristal' ? '#8fe8ff' : d.rec === 'plasma' ? '#ff7ae0' : '#c8a070', 9);
}
function cataloga(c){
  J.especies.push(c.e.id); ganha(60); aviso('Nova espécie: ' + c.e.nome, `Catalogada em ${nomeP(solo.p)} · +60 cr`); S.sfx('score'); salva();
}
function pegaArtefato(){
  const so = solo, p = so.p; so.ruina.ok = true; so.ruina.art.visible = false; J.ruinas.push(p.id);
  for (let i = 0; i < 30; i++) so.PS.solta(so.ruina.x, so.ruina.y + 3.6, so.ruina.z, rnd(-5, 5), rnd(1, 8), rnd(-5, 5), rnd(.6, 1.4), rnd(.15, .35), '#7affd8');
  if (p.tech === 'dados' || tem(p.tech)){ ganha(350); aviso('Arquivo dos Antigos', 'Dados antigos decifrados · +350 cr'); S.sfx('win'); salva(); return; }
  J.tech.push(p.tech); stats(); const t = TECHN[p.tech];
  if (p.tech === 'defletor') nave.esc = ST.shMax;
  aviso('Tecnologia: ' + t.nome, t.desc); S.sfx('oneup'); fx.vibrar([40, 40, 90]); salva();
}
/* criatura viva: passo por fase (pernas alternadas), saltos, flutuação, cabeça que olha e pasta, cauda e asas */
function animaCriatura(c, so, dt, dx, dz, d){
  const u = c.ud, P0 = c.partes, ch = so.H(c.x, c.z), tam = u.tam || 1, tt = so.pe.t + c.ot;
  c.movS = mist(c.movS, c.mov ? 1 : 0, Math.min(1, dt * 6));
  c.fase += dt * c.mov * u.passo / Math.max(.6, tam);
  let y = ch + u.alt, bob = 0;
  if (u.plano === 3) y += Math.sin(tt * 1.4) * .35 * tam;
  else if (u.plano === 4) bob = Math.max(0, Math.sin(c.fase)) * .9 * tam * c.movS;
  else bob = Math.abs(Math.sin(c.fase)) * .08 * tam * c.movS * (u.plano === 2 ? 2 : 1);
  c.m.position.set(c.x, y + bob, c.z); c.m.rotation.y = c.yaw;
  for (const l of P0.pernas){
    const f = l.userData.f * TAU;
    if (u.plano === 3){ l.rotation.x = Math.sin(tt * 2.1 + f) * .25 - c.movS * .4; l.rotation.z = Math.cos(tt * 1.7 + f) * .18; }
    else if (u.plano === 4) l.rotation.x = -Math.sin(c.fase) * .55 * c.movS;
    else l.rotation.x = Math.sin(c.fase + f) * (u.plano === 2 ? .7 : .55) * c.movS;
  }
  if (P0.corpo) P0.corpo.scale.y = 1 + Math.sin(tt * 2.4) * .025;
  if (P0.cab){
    c.pasta -= dt; if (c.pasta < -6 && !c.mov && !c.e.hostil && Math.random() < dt * .4) c.pasta = rnd(2, 4.5);
    const perto = d < 16 + u.raio, olha = perto ? lim(angDif(Math.atan2(dx, dz), c.yaw), -.75, .75) : Math.sin(tt * .5) * .25;
    let ax = Math.sin(tt * 1.3) * .06 + Math.sin(c.fase * 2) * .06 * c.movS;
    if (c.pasta > 0 && !c.mov) ax = .75;
    if (c.ataque > 0){ c.ataque -= dt; ax = Math.sin((1 - c.ataque / .4) * PI) * .85; }
    P0.cab.rotation.y = mist(P0.cab.rotation.y, c.pasta > 0 ? 0 : olha, Math.min(1, dt * 4));
    P0.cab.rotation.x = mist(P0.cab.rotation.x, ax, Math.min(1, dt * (c.ataque > 0 ? 14 : 5)));
  }
  if (P0.cauda){ P0.cauda.rotation.y = Math.sin(tt * (2 + c.movS * 3)) * (.25 + c.movS * .15); P0.cauda.rotation.x = Math.sin(tt * 1.1) * .08 - c.movS * .08; }
  for (const w of P0.asas) w.rotation.z = w.userData.s * Math.sin(tt * 3.2) * .45;
  c.sombra.position.set(c.x, ch + .06, c.z); c.sombra.material.opacity = u.plano === 3 ? .16 : .28 - bob / tam * .12;
}
function passoSolo(dt){
  const so = solo, pe = so.pe, H = so.H, tp = so.p.T; pe.t += dt;
  // movimento
  let mx = 0, mz = 0;
  if (tecla.KeyW || tecla.ArrowUp) mz += 1; if (tecla.KeyS || tecla.ArrowDown) mz -= 1; if (tecla.KeyA || tecla.ArrowLeft) mx -= 1; if (tecla.KeyD || tecla.ArrowRight) mx += 1;
  mx += joy.x + pad.x; mz -= joy.y + pad.y;
  const L = Math.hypot(mx, mz); if (L > 1){ mx /= L; mz /= L; }
  const cy = so.camYaw, fx0 = Math.sin(cy), fz0 = Math.cos(cy), rx = -Math.cos(cy), rz = Math.sin(cy);
  const corre = tecla.ShiftLeft || tecla.ShiftRight || pad.acel, naAgua = H(pe.x, pe.z) < so.nivAgua - .3;
  const vel = (corre ? 11 : 6.5) * (naAgua ? .5 : 1);
  let vx = (fx0 * mz + rx * mx) * vel, vz = (fz0 * mz + rz * mx) * vel;
  if (Math.hypot(vx, vz) > .3){ pe.yaw = mist(pe.yaw, pe.yaw + angDif(Math.atan2(vx, vz), pe.yaw), Math.min(1, dt * 10)); }
  if (fogoSeg()) pe.yaw = mist(pe.yaw, pe.yaw + angDif(cy, pe.yaw), Math.min(1, dt * 14));
  let nx = pe.x + vx * dt, nz = pe.z + vz * dt;
  if (Math.hypot(nx, nz) > 380){ const k = 380 / Math.hypot(nx, nz); nx *= k; nz *= k; if (so.aviT <= 0){ so.aviT = 3; S.toast('Limite da zona de pouso', 1200); } }
  for (const c of so.cri) if (!c.morto){ const d = Math.hypot(nx - c.x, nz - c.z), rr = c.ud.raio * .8 + .5; if (d < rr){ nx = c.x + (nx - c.x) / d * rr; nz = c.z + (nz - c.z) / d * rr; } }
  if (Math.hypot(nx, nz) < 6.4){ const d = Math.hypot(nx, nz) || 1; nx = nx / d * 6.4; nz = nz / d * 6.4; }
  // degrau íngreme
  const hn = H(nx, nz); if (hn - pe.y > 1.6 && pe.noChao){ nx = pe.x; nz = pe.z; }
  pe.x = nx; pe.z = nz; so.aviT -= dt;
  // pulo e mochila
  const pula = tecla.Space || tb.tPulo || pad.pulo;
  if (pula && pe.noChao && !pe.puloPreso){ pe.vy = 9; pe.noChao = false; pe.puloPreso = true; S.sfx('jump', .5); }
  if (!pula) pe.puloPreso = false;
  const jatoOn = tem('jetpack') && pula && !pe.noChao && pe.jato > 0 && pe.vy < 9;
  if (jatoOn){ pe.vy = Math.min(9, pe.vy + 34 * dt); pe.jato -= 38 * dt; if (Math.random() < .7) so.PS.solta(pe.x, pe.y + .5, pe.z, rnd(-1, 1), -6, rnd(-1, 1), .4, .3, '#5ad2ff'); }
  else if (pe.noChao) pe.jato = Math.min(100, pe.jato + 30 * dt);
  pe.m.userData.jato.visible = jatoOn;
  pe.vy -= 22 * dt; pe.y += pe.vy * dt;
  const ch = so.chao(pe.x, pe.z);
  if (pe.y <= ch){ if (pe.vy < -17) ferirPe((-pe.vy - 17) * 3); pe.y = ch; pe.vy = 0; pe.noChao = true; } else if (pe.y > ch + .3) pe.noChao = false;
  // corpo
  const anda = Math.hypot(vx, vz), m = pe.m; m.position.set(pe.x, pe.y, pe.z); m.rotation.y = pe.yaw;
  pe.sombra.position.set(pe.x, ch + .06, pe.z); pe.sombra.material.opacity = lim(.34 - (pe.y - ch) * .03, .08, .34); animaNave(so.nv, 0, pe.t);
  const bal = pe.noChao ? Math.sin(pe.t * (corre ? 13 : 9)) * Math.min(1, anda / 6) * .7 : .3;
  m.userData.L[0].rotation.x = bal; m.userData.L[1].rotation.x = -bal; m.userData.B[0].rotation.x = -bal * .8; m.userData.B[1].rotation.x = fogoSeg() ? -PI / 2 + so.camPit * .8 : bal * .8;
  if (pe.noChao && anda > 1){ pe.passo = (pe.passo || 0) - dt * anda; if (pe.passo <= 0){ pe.passo = 3.2; S.sfx('step', .35); } }
  // ambiente
  const risco = tp.risco && !tem(RISCO[tp.risco][0]), pertoNave = Math.hypot(pe.x, pe.z) < 16;
  if (pertoNave){ pe.sup = Math.min(100, pe.sup + 30 * dt); pe.hp = Math.min(100, pe.hp + 4 * dt); }
  else if (risco) pe.sup = Math.max(0, pe.sup - 2.4 * dt);
  if (pe.sup <= 0 && modo === 'jogo'){ pe.hp -= 7 * dt; if (Math.random() < dt) S.sfx('hurt', .5); $('dor').style.opacity = Math.max(+$('dor').style.opacity, .3); if (pe.hp <= 0) desmaia(); }
  if (tp.lava && pe.y < so.nivAgua + .4 && modo === 'jogo'){ pe.hp -= 30 * dt; $('dor').style.opacity = .5; if (pe.hp <= 0) desmaia(); }
  // tiro
  pe.cd -= dt;
  if (fogoSeg() && pe.cd <= 0){
    pe.cd = tem('rifle') ? .17 : .3;
    camS.getWorldDirection(tmp); const alvo = tmp2.copy(camS.position).addScaledVector(tmp, 140);
    for (const c of so.cri) if (!c.morto){ const cp = tmp3.set(c.x, c.m.position.y, c.z), d = cp.distanceTo(camS.position); if (d < 140 && segEsf(camS.position, alvo, cp, c.ud.raio + 1)){ alvo.copy(camS.position).addScaledVector(tmp, d); } }
    m.updateMatrixWorld(); const boca = m.localToWorld(tmp3.set(.46, 1.3, .9)).clone(), dir = tmp4.copy(alvo).sub(boca).normalize();
    tiro(so.c, boca, dir, 170, tem('rifle') ? 24 : 13, 'eu', tem('rifle') ? '#ff7ae0' : '#ffd24a'); S.sfx('shot', .2);
  }
  // criaturas
  for (const c of so.cri){
    if (c.morto){
      if (c.morto < 2){ c.morto += dt; const k = Math.min(1, c.morto * 3); c.m.rotation.z = k * PI / 2; c.m.position.y = mist(c.m.position.y, so.H(c.x, c.z) + c.ud.lado, Math.min(1, dt * 6)); c.sombra.material.opacity = .28 * (1 - k * .5); }
      continue;
    }
    c.t += dt; c.cd -= dt; c.foge -= dt; c.aggro -= dt;
    const dx = pe.x - c.x, dz = pe.z - c.z, d = Math.hypot(dx, dz);
    let tx = c.wx, tz = c.wz, v = c.e.vel * .5;
    if (c.e.hostil && (d < 34 || c.aggro > 0) && modo === 'jogo'){ tx = pe.x; tz = pe.z; v = c.e.vel * 1.5; c.aggro = Math.max(c.aggro, 2); }
    else if (c.foge > 0){ tx = c.x - dx; tz = c.z - dz; v = c.e.vel * 1.7; }
    else if (Math.hypot(c.wx - c.x, c.wz - c.z) < 2 || c.t > 9){ c.t = 0; c.wx = c.hx + rnd(-40, 40); c.wz = c.hz + rnd(-40, 40); v = 0; }
    const ddx = tx - c.x, ddz = tz - c.z, dd = Math.hypot(ddx, ddz);
    if (dd > (c.e.hostil && tx === pe.x ? c.ud.raio + 1.4 : .5) && v > 0){
      const ax = c.x + ddx / dd * v * dt, az = c.z + ddz / dd * v * dt;
      if (so.H(ax, az) > so.nivAgua + .3 && Math.hypot(ax, az) < 420){ c.x = ax; c.z = az; c.mov = v; } else { c.wx = c.hx; c.wz = c.hz; c.mov = 0; }
      c.yaw = mist(c.yaw, c.yaw + angDif(Math.atan2(ddx, ddz), c.yaw), Math.min(1, dt * 6));
    } else c.mov = 0;
    animaCriatura(c, so, dt, dx, dz, d);
    if (c.e.hostil && d < c.ud.raio + 2 && c.cd <= 0 && modo === 'jogo'){ c.cd = 1.2; c.ataque = .4; ferirPe(c.e.dano); }
  }
  for (const a of so.aves){
    a.t += dt; a.a += a.v * dt; const x = a.cx + Math.cos(a.a) * a.r, z = a.cz + Math.sin(a.a) * a.r, y = so.chao(x, z) * .3 + a.h + Math.sin(a.t * .7) * 3;
    a.m.position.set(x, y, z); a.m.rotation.y = Math.atan2(-Math.sin(a.a) * a.v, Math.cos(a.a) * a.v); a.m.rotation.z = -Math.sign(a.v) * .35;
    const bate = (a.t % 5) < 2.2 ? Math.sin(a.t * 9) * .7 : .08; a.asas.forEach(w => { w.rotation.z = w.userData.s * bate; });
  }
  // robôs
  for (const rb of so.robos){
    if (rb.morto) continue; rb.t += dt; rb.cd -= dt; rb.alerta = (rb.alerta || 0) - dt; rb.ver -= dt;
    const dx = pe.x - rb.x, dz = pe.z - rb.z, d = Math.hypot(dx, dz), vendo = d < 70 || rb.alerta > 0;
    if (vendo){ if (d > 26){ rb.x += dx / d * 6 * dt; rb.z += dz / d * 6 * dt; } }
    else { rb.x = mist(rb.x, rb.hx + Math.cos(rb.t * .4) * 12, dt); rb.z = mist(rb.z, rb.hz + Math.sin(rb.t * .4) * 12, dt); }
    rb.y = mist(rb.y, so.chao(rb.x, rb.z) + 4 + Math.sin(rb.t * 2) * .5, Math.min(1, dt * 3));
    rb.m.position.set(rb.x, rb.y, rb.z); rb.m.rotation.y = vendo ? Math.atan2(dx, dz) : rb.t; rb.sombra.position.set(rb.x, so.chao(rb.x, rb.z) + .06, rb.z);
    if (vendo && rb.cd <= 0 && d < 80 && modo === 'jogo'){
      rb.cd = 1.7 - SIS[so.p.s].perigo * .15; const o = tmp3.set(rb.x, rb.y, rb.z), dir = tmp4.set(pe.x + vx * .4, pe.y + 1.1, pe.z + vz * .4).sub(o).normalize();
      tiro(so.c, o, dir, 46, 7 + SIS[so.p.s].perigo * 3, rb, '#ff3a8a', 1.1); S.sfx('zap', .3);
    }
  }
  if (so.ruina && !so.ruina.ok){ const a = so.ruina.art; a.userData.o.rotation.y += dt * 2; a.userData.an.rotation.z += dt; a.position.y = so.ruina.y + 3.6 + Math.sin(pe.t * 2) * .3; if (Math.random() < dt * 8) so.PS.solta(a.position.x + rnd(-1, 1), a.position.y, a.position.z + rnd(-1, 1), 0, rnd(1, 3), 0, rnd(.5, 1), .15, '#7affd8'); }
  if (so.chuva){ const pp = so.chuva.geometry.attributes.position, a = pp.array, v = so.chuva.userData.v; for (let i = 0; i < a.length; i += 3){ a[i + 1] -= v * dt * 6; if (a[i + 1] < -20) a[i + 1] += 60; if (a[i + 1] > 40) a[i + 1] -= 60; a[i] += Math.sin(pe.t + i) * dt * .6; } pp.needsUpdate = true; so.chuva.position.set(pe.x, pe.y, pe.z); }
  so.PS.passo(dt);
}
function cameraSolo(dt){
  const so = solo, pe = so.pe, d = 6.5 * zoom, cp = Math.cos(so.camPit), cy = so.camYaw;
  const rx = -Math.cos(cy) * .9, rz = Math.sin(cy) * .9;
  camS.position.set(pe.x - Math.sin(cy) * cp * d + rx, pe.y + 1.7 + Math.sin(so.camPit) * d, pe.z - Math.cos(cy) * cp * d + rz);
  const c = so.chao(camS.position.x, camS.position.z) + .6; if (camS.position.y < c) camS.position.y = c;
  treme *= Math.pow(.03, dt); if (treme > .01 && !fx.menosMovimento()){ camS.position.x += rnd(-treme, treme) * .4; camS.position.y += rnd(-treme, treme) * .4; }
  camS.lookAt(pe.x + rx, pe.y + 1.7, pe.z + rz);
  so.ceuS.position.set(pe.x, 0, pe.z);
}

/* ---------- entrada ---------- */
const tecla = {}, tb = {}, joy = {id: null, x: 0, y: 0, ox: 0, oy: 0}, pad = {x: 0, y: 0, rx: 0, ry: 0}, vir = {x: 0, y: 0}; let dedo = null, arrasta = false, mouseFogo = false;
function solta0(){ for (const k in tecla) tecla[k] = false; for (const k in tb) tb[k] = false; joy.x = joy.y = 0; joy.id = null; dedo = null; mouseFogo = false; vir.x = vir.y = 0; $('base').firstElementChild.style.transform = ''; }
const preso = () => document.pointerLockElement === cv;
function prendeMouse(){ if (toque || !cv.requestPointerLock || modo !== 'jogo') return; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch(e){} }
function soltaMouse0(){ if (preso()){ eraPreso = false; document.exitPointerLock(); } }
let eraPreso = false; document.addEventListener('pointerlockchange', () => { if (preso()) eraPreso = true; else if (eraPreso){ eraPreso = false; S.soltouMouse(() => { if (modo === 'jogo') pausa(); }); } });
const fogoSeg = () => !!(tecla.KeyJ || mouseFogo || tb.tFogo || pad.fogo || (!emSolo && tecla.Space));
addEventListener('keydown', e => {
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (modo !== 'jogo'){ if (modo === 'pausa' && !e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) volta(); return; }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; tecla[e.code] = true;
  const f = {KeyF: usa, KeyE: usa, KeyP: pausa, Escape: pausa, KeyG: cheia, KeyQ: missil, KeyR: dobra, KeyT: rumo}[e.code]; if (f) f();
});
addEventListener('keyup', e => { tecla[e.code] = false; });
addEventListener('blur', e => { solta0(); if (!e.isTrusted && modo === 'jogo') pausa(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && modo === 'jogo') salva(); });
function olha(dx, dy, k){
  if (emSolo){ solo.camYaw -= dx * k; solo.camPit = lim(solo.camPit + dy * k, -.45, 1.15); return; }
  vir.x = lim(vir.x + dx * k * 2.6, -1, 1); vir.y = lim(vir.y + dy * k * 2.6, -1, 1); const n = Math.hypot(vir.x, vir.y); if (n > 1){ vir.x /= n; vir.y /= n; }
}
cv.addEventListener('mousedown', e => {
  if (modo !== 'jogo' || toque) return;
  if (!preso()){ prendeMouse(); arrasta = true; return; }
  if (e.button === 0) mouseFogo = true; else if (e.button === 2) missil();
});
addEventListener('mouseup', e => { arrasta = false; if (e.button === 0) mouseFogo = false; });
addEventListener('mousemove', e => { if (modo === 'jogo' && (preso() || arrasta)) olha(lim(e.movementX, -150, 150), lim(e.movementY, -150, 150), .0024); });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (modo !== 'jogo') return; e.preventDefault(); zoom = lim(zoom + Math.sign(e.deltaY) * .1, .6, 2); }, {passive: false});
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || modo !== 'jogo') return; toque = true; st.classList.add('toque');
  const r = cv.getBoundingClientRect(); try { cv.setPointerCapture(e.pointerId); } catch(x){}
  if (e.clientX - r.left < r.width * .42 && joy.id == null){ joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; } else if (!dedo) dedo = {id: e.pointerId, x: e.clientX, y: e.clientY};
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId === joy.id){ const dx = (e.clientX - joy.ox) / 46, dy = (e.clientY - joy.oy) / 46, n = Math.max(1, Math.hypot(dx, dy)); joy.x = dx / n; joy.y = dy / n; $('base').firstElementChild.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; }
  else if (dedo && e.pointerId === dedo.id){ olha(e.clientX - dedo.x, e.clientY - dedo.y, emSolo ? .0055 : .004); dedo.x = e.clientX; dedo.y = e.clientY; }
});
const fimToque = e => { if (e.pointerId === joy.id){ joy.id = null; joy.x = joy.y = 0; $('base').firstElementChild.style.transform = ''; } if (dedo && dedo.id === e.pointerId) dedo = null; };
cv.addEventListener('pointerup', fimToque); cv.addEventListener('pointercancel', fimToque);
const BT = {tUsa: usa, tMis: missil, tDobra: dobra, tRumo: rumo, tMapa: pausa, tP: pausa};
$('toq').querySelectorAll('button').forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); tb[b.id] = true; b.classList.add('on'); if (BT[b.id]) BT[b.id](); });
  const s = () => { tb[b.id] = false; b.classList.remove('on'); }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, s);
});
const lePad = fx.controle({usa: [0], pulo: [1], dobra: [2], rumo: [3], freia: [4], acel: [5], missil: [6], fogo: [7], pausa: [9, 8]}, (a, on) => {
  pad[a] = on; if (!on) return;
  if (modo !== 'jogo'){ const b = $('cx').querySelector('.primary'); if (b && (a === 'usa' || a === 'pausa')) b.click(); return; }
  const f = {usa, dobra, missil, pausa, rumo: () => emSolo ? null : rumo()}[a]; if (f) f();
});
function eixos(dt){
  let g = null; try { g = [...navigator.getGamepads()].find(q => q && q.connected); } catch(e){}
  const z = v => Math.abs(v || 0) < .18 ? 0 : v; pad.x = g ? z(g.axes[0]) : 0; pad.y = g ? z(g.axes[1]) : 0;
  if (g && modo === 'jogo' && emSolo && (z(g.axes[2]) || z(g.axes[3]))) olha(z(g.axes[2]) * dt * 600, z(g.axes[3]) * dt * 400, .0045);
}
function cheia(){ S.telaCheia.alternar(); ajusta(); }
S.telaCheia.on(() => ajusta());
const segurando = () => !!(tecla.KeyF || tecla.KeyE || tb.tUsa || pad.usa);

let usoCache = null, segT = 0;
function alvoUso(){ return emSolo ? alvoUsoSolo() : alvoUsoEspaco(); }
function usa(){ if (modo !== 'jogo') return; const a = alvoUso(); if (a && a.f && !a.segura) a.f(); }
function passoUso(dt){
  usoCache = alvoUso(); const a = usoCache;
  if (a && a.segura && segurando()){ segT += dt; if (Math.random() < dt * 6) S.sfx('tick', .5); if (segT >= a.segura){ segT = 0; a.f(); } }
  else segT = 0;
  $('cava').hidden = !(segT > 0 && a); if (segT > 0 && a){ $('cava').firstChild.textContent = a.rot || 'Segurando…'; $('cavaB').style.width = segT / a.segura * 100 + '%'; }
}

/* ---------- missões ---------- */
const pPerto = f => { let m = null, md = 1e18; const q = emSolo ? solo.p : nave.pos; for (const p of PLANETAS) if (f(p)){ const d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); if (d < md){ md = d; m = p; } } return m; };
const sPerto = f => { let m = null, md = 1e18; const q = emSolo ? solo.p : nave.pos; for (const s of SIS) if (f(s)){ const d = distSis(s, q); if (d < md){ md = d; m = s; } } return m; };
const MIS = [
  {n: 'Primeiro contato', o: () => `Chegue perto de um planeta, segure ${kU()} para escanear e dê um nome a ele.`, ok: () => descobertos() >= 1, alvo: () => pPerto(p => p.s === 0 && !nomeP(p))},
  {n: 'Pés no chão', o: () => `Pouse num planeta descoberto (${kU()} bem perto dele) e extraia 10 recursos num depósito brilhante.`, ok: () => J.extraidos >= 10, ex: () => `Extraídos ${Math.min(10, J.extraidos)}/10`, alvo: () => emSolo ? null : pPerto(p => p.s === 0 && p.pousa && nomeP(p)) || pPerto(p => p.s === 0 && p.pousa)},
  {n: 'Estação Âncora', o: () => 'Volte ao espaço e atraque na Estação Âncora: venda a carga e conheça a oficina e o hangar.', ok: () => J.atracou, alvo: () => ({x: casa.est_pos.x, y: casa.est_pos.y, z: casa.est_pos.z, nome: 'Estação Âncora'})},
  {n: 'Sinal dos Antigos', o: () => `Há ruínas em ${nomeP(casa.planetas[1]) || casa.planetas[1].nomePadrao}. Escaneie, pouse, enfrente os guardiões e pegue o artefato.`, ok: () => J.tech.length >= 1, alvo: () => casa.planetas[1]},
  {n: 'Salto no escuro', o: () => `Marque um destino no mapa (${kM()}), aponte a nave (${kT()}) e ative a dobra estelar (${kR()}). Visite outro sistema.`, ok: () => J.vis.length >= 2, alvo: () => sPerto(s => !J.vis.includes(s.i) && !s.nucleo)},
  {n: 'Caçador de piratas', o: () => 'Piratas rondam os sistemas vizinhos. Destrua 5 naves hostis.', ok: () => J.abates >= 5, ex: () => `Abatidos ${Math.min(5, J.abates)}/5`, alvo: () => sisObj.s && sisObj.s.piratas ? null : sPerto(s => s.piratas && !s.nucleo)},
  {n: 'Cartógrafo', o: () => 'Explore a galáxia: descubra e batize 12 planetas.', ok: () => descobertos() >= 12, ex: () => `Planetas ${Math.min(12, descobertos())}/12`, alvo: () => null},
  {n: 'Herança dos Antigos', o: () => 'Reúna 6 tecnologias em ruínas pela galáxia. O Scanner profundo mostra os sinais do espaço.', ok: () => J.tech.length >= 6, ex: () => `Tecnologias ${Math.min(6, J.tech.length)}/6`, alvo: () => { const p = pPerto(q => q.tech && q.tech !== 'dados' && !tem(q.tech) && J.vis.includes(q.s) && (tem('scanner') || nomeP(q))); return p; }},
  {n: 'O Núcleo', o: () => 'O campo de força cedeu. Viaje ao Núcleo da galáxia e derrote a Sentinela.', ok: () => J.fim, alvo: () => sisObj.s === NUCLEO && sisObj.portal ? sisObj.portal.position : NUCLEO},
];
const kU = () => toque ? 'Usar' : nomeTecla('use', 'F'), kM = () => toque ? 'Mapa' : nomeTecla('pause', 'P'), kT = () => toque ? 'Rumo' : nomeTecla('rumo', 'T'), kR = () => toque ? 'Dobra' : nomeTecla('dobra', 'R');
function nomeTecla(a, p){ try { const c = S.teclas.de(a); return c && c[0] ? S.teclas.nome(c[0]) : p; } catch(e){ return p; } }
function passoMissao(){
  const m = MIS[J.mis]; if (!m || !m.ok()) return;
  J.mis++; const r = 150 * J.mis; ganha(r); aviso('Missão cumprida: ' + m.n, `+${r} cr`); S.sfx('oneup'); salva();
  if (J.mis === 8) setTimeout(() => aviso('O campo de força do Núcleo caiu', 'Seis tecnologias abrem o caminho até o centro da galáxia'), 3600);
}
function alvoMissao(){ const m = MIS[J.mis]; const a = m && m.alvo ? m.alvo() : null; return a; }

/* ---------- telas ---------- */
const ov = $('ov'), cx = $('cx');
let modo = 'menu', iniciado = false, tempo = 0, zoom = 1, treme = 0, avT = 0;
S.progresso(K + 'jogo', {jogando: () => iniciado, pausar: () => pausa(), salvar: () => salva()}); // viagem que chega da nuvem com a página aberta
function tela(h, largo){ cx.className = 'result' + (largo ? ' largo' : ''); cx.innerHTML = h; ov.hidden = false; soltaMouse0(); solta0(); st.classList.remove('jogando'); }
function volta(){ ov.hidden = true; modo = 'jogo'; st.classList.add('jogando'); $('hud').hidden = false; prendeMouse(); }
function menu(){
  modo = 'menu'; const j = temSalvo && (descobertos() || J.mis);
  tela(`<div class="eyebrow">Mundo aberto no espaço</div><h2>Horizonte Estelar</h2><p>Uma nave pequena, um tanque de dobra e uma galáxia inteira sem nome. Escaneie e batize planetas, pouse para explorar, encontre tecnologias dos Antigos, enfrente piratas e chegue ao Núcleo.</p><div class="row"><button class="btn primary" id="go">${j ? 'Continuar viagem' : 'Decolar'}</button>${j ? '<button class="btn" id="novo">Nova viagem</button>' : ''}</div>`);
  $('go').onclick = comeca; if (j){ let c = 0; $('novo').onclick = () => { if (!c++){ $('novo').textContent = 'Apagar tudo? Clique de novo'; return; } S.store.set(K + 'jogo', null); location.reload(); }; }
}
function comeca(){
  S.unlock(); iniciado = true; musica.tocar(); if (window.innerWidth < 900 || toque){ S.telaCheia.alternar(true); ajusta(); }
  J.solo = null; volta(); salva();
  if (!J.mis && !descobertos()) aviso('Sol de Partida', toque ? 'Segure Acelerar e use o direcional para pilotar' : 'W acelera, o mouse pilota · clique para atirar');
}
function pausa(){
  if (modo !== 'jogo') return; modo = 'pausa'; salva(); stats(); abaPausa('mapa');
}
let selSis = null;
function abaPausa(aba){
  modo = 'pausa'; const m = MIS[J.mis], abas = [['mapa', 'Mapa galáctico'], ['cat', 'Catálogo'], ['nave', 'Nave e tecnologias']];
  let corpo = '';
  if (aba === 'mapa'){
    const s = selSis != null ? SIS[selSis] : null, vis = s && J.vis.includes(s.i);
    corpo = `<canvas id="mapa" width="700" height="700"></canvas><div class="legenda"><span><i style="background:#fff"></i>Você</span><span><i style="background:#5ad2ff"></i>Destino</span><span><i style="background:#ffd23f"></i>Missão</span><span><i style="background:#7affd8"></i>Estação</span><span><i style="background:#ff5a4a"></i>Perigo</span></div>
      <p class="info" id="selInfo">${s ? `<b>${vis ? esc(nomeSis(s)) : 'Sistema desconhecido'}</b> · ${Math.round(distSis(s, emSolo ? solo.p : nave.pos) / 1000 * 10) / 10} mil km${vis ? ` · ${s.est ? s.est.nome : ''} · ${s.planetas.length} planetas · perigo ${'●'.repeat(s.perigo + 1)}${s.estacao ? ' · estação' : ''}` : ''}` : 'Toque num sistema para traçar a rota.'}</p>
      <div class="row" style="margin-top:0">${s ? `<button class="btn" id="rota">${J.destino === s.i ? 'Rota traçada ✓' : 'Traçar rota'}</button>` : ''}${J.destino != null ? '<button class="btn" id="limpa">Limpar rota</button>' : ''}</div>`;
  } else if (aba === 'cat'){
    const lista = SIS.filter(s => s.planetas.some(p => nomeP(p)));
    corpo = `<p class="info">${descobertos()} de ${PLANETAS.length} planetas · ${J.especies.length} espécies catalogadas · ${J.vis.length} de ${SIS.length} sistemas</p><div class="cat">` + (lista.length ? lista.map(s => `<h3>${esc(nomeSis(s))}</h3>` + s.planetas.filter(p => nomeP(p)).map(p => {
      const tags = [p.T.nome, p.pousa ? '' : 'sem pouso', p.T.risco ? RISCO[p.T.risco][1].toLowerCase() : '', J.ruinas.includes(p.id) ? 'ruína explorada' : p.tech && (tem('scanner')) ? 'sinal dos Antigos' : ''].filter(Boolean).join(' · ');
      return `<div class="pl"><canvas data-mini="${p.id}" width="48" height="48"></canvas><div><b>${esc(nomeP(p))}</b><small>${esc(tags)}</small></div><button class="btn" data-ren="${p.id}">Renomear</button></div>`;
    }).join('')).join('') : '<p>Nenhum planeta ainda. Chegue perto de um e segure ' + kU() + ' para escanear.</p>') + '</div>';
  } else {
    const C = ST.C;
    corpo = `<div class="estoque"><span>Créditos <b>${num(J.cred)}</b></span>${RECURSOS.map(r => `<span>${RNOME[r]} <b>${J[r]}</b></span>`).join('')}<span>Porão <b>${cargaUsada()}/${ST.carga}</b></span></div>
      <p class="info"><b>${esc(J.nave.nome)}</b> · chassi ${C.nome} · casco ${Math.ceil(nave.casco)}/${ST.hpMax} · escudo ${ST.shMax} · lasers ${ST.dano.toFixed(0)} · velocidade ${ST.vel.toFixed(0)} · dobra ${Math.floor(J.comb)}/${ST.combMax}</p>
      <div class="techs">${TECH.map(t => tem(t.id) ? `<div class="tc on"><b>${t.nome}</b><small>${t.desc}</small></div>` : `<div class="tc"><b>???</b><small>Tecnologia nível ${t.nivel + 1}</small></div>`).join('')}</div>
      ${J.plasma >= 1 && J.comb < ST.combMax ? `<div class="row"><button class="btn" id="refina">Refinar plasma em combustível (1 → 6)</button></div>` : ''}`;
  }
  tela(`<div class="eyebrow">Pausa · ${emSolo ? esc(nomeP(solo.p)) : sisObj.s && distSis(sisObj.s, nave.pos) < sisObj.s.raio + 900 ? esc(nomeSis(sisObj.s)) : 'espaço profundo'}</div>
    <div class="abas">${abas.map(([k, n]) => `<button class="btn${k === aba ? ' on' : ''}" data-aba="${k}">${n}</button>`).join('')}</div>${corpo}
    ${m ? `<p class="info"><b>Missão: ${m.n}.</b> ${m.o()}</p>` : '<p class="info">Todas as missões cumpridas. A galáxia é sua para explorar.</p>'}
    <div class="row"><button class="btn primary" id="vol">Voltar</button><button class="btn" id="tc">Tela cheia</button></div>`, true);
  cx.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { S.sfx('flip'); abaPausa(b.dataset.aba); });
  $('vol').onclick = volta; $('tc').onclick = () => { cheia(); volta(); };
  if (aba === 'mapa'){
    const c = $('mapa'); desenhaMapa(c);
    c.onclick = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * c.width, y = (e.clientY - r.top) / r.height * c.height; let m2 = null, md = 26; for (const s of SIS){ const q = mapaXY(c, s), d = Math.hypot(q[0] - x, q[1] - y); if (d < md){ md = d; m2 = s; } } selSis = m2 ? m2.i : null; S.sfx('tick'); abaPausa('mapa'); };
    if ($('rota')) $('rota').onclick = () => { J.destino = selSis; S.sfx('score'); abaPausa('mapa'); };
    if ($('limpa')) $('limpa').onclick = () => { J.destino = null; S.sfx('flip'); abaPausa('mapa'); };
  }
  if (aba === 'cat'){
    cx.querySelectorAll('[data-mini]').forEach(c => { const p = G.planeta(c.dataset.mini); c.getContext('2d').drawImage(G.miniatura(p, 48), 0, 0); });
    cx.querySelectorAll('[data-ren]').forEach(b => b.onclick = () => nomear(G.planeta(b.dataset.ren), true));
  }
  if (aba === 'nave' && $('refina')) $('refina').onclick = () => { const q = Math.min(J.plasma, Math.ceil((ST.combMax - J.comb) / 6)); J.plasma -= q; J.comb = Math.min(ST.combMax, J.comb + q * 6); S.sfx('coin'); abaPausa('nave'); };
}
function nomear(p, renomear){
  modo = 'tela'; const atual = nomeP(p), s = SIS[p.s];
  const notas = [p.T.nome, `${Math.round(p.r * 160)} km de raio`, p.pousa ? 'pouso possível' : 'sem superfície: colete gás', p.T.risco ? RISCO[p.T.risco][1].toLowerCase() : '', p.fauna > .6 ? 'muita vida' : p.fauna > .2 ? 'sinais de vida' : p.pousa ? 'quase sem vida' : '', p.tech && tem('scanner') && !J.ruinas.includes(p.id) ? 'sinal dos Antigos' : ''].filter(Boolean);
  tela(`<div class="eyebrow">${renomear ? 'Renomear planeta' : 'Planeta descoberto · +30 cr'}</div><canvas id="nmMini" width="120" height="120" class="mini-pl"></canvas>
    <h2>${renomear ? esc(atual) : 'Dê um nome a ele'}</h2><p class="info">${esc(nomeSis(s))} · ${notas.join(' · ')}</p>
    <div class="nomeia"><input id="nm" maxlength="24" autocomplete="off" spellcheck="false" value="${esc(atual || G.sugereNome())}" aria-label="Nome do planeta"><button class="btn" id="sorteia" title="Sugerir outro nome">🎲</button></div>
    <div class="row"><button class="btn primary" id="ok">${renomear ? 'Salvar nome' : 'Batizar'}</button>${renomear ? '<button class="btn" id="cancela">Cancelar</button>' : ''}</div>`);
  $('nmMini').getContext('2d').drawImage(G.miniatura(p, 120), 0, 0);
  const inp = $('nm'); if (!toque) setTimeout(() => { inp.focus(); inp.select(); }, 60);
  $('sorteia').onclick = () => { inp.value = G.sugereNome(); S.sfx('dice'); };
  const ok = () => {
    const n = inp.value.replace(/\s+/g, ' ').trim().slice(0, 24) || G.sugereNome();
    J.desc[p.id] = {n, d: Date.now()};
    if (renomear){ S.sfx('score'); salva(); abaPausa('cat'); return; }
    aviso(n, `${p.T.nome} · registrado no catálogo`); S.sfx('score'); salva(); volta();
  };
  $('ok').onclick = ok; inp.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); ok(); } });
  if (renomear) $('cancela').onclick = () => abaPausa('cat');
}
function vitoria(){
  J.fim = true; musicaChefe(false); salva();
  if (sisObj.portal){ sisObj.portal.userData.mt.color.set('#7affd8'); sisObj.portal.userData.veu.material.opacity = .45; }
  setTimeout(() => {
    if (modo !== 'jogo') return; modo = 'tela';
    tela(`<div class="eyebrow">O Núcleo</div><h2>A Sentinela caiu</h2><p>O Portal dos Antigos se abriu. ${descobertos()} planetas batizados, ${J.especies.length} espécies catalogadas e ${J.tech.length} tecnologias recuperadas. O Portal leva de volta ao Sol de Partida, e ainda há muita galáxia sem nome.</p><div class="row"><button class="btn primary" id="vol">Continuar explorando</button></div>`);
    $('vol').onclick = volta; S.sfx('win'); fx.vibrar([60, 60, 120]);
  }, 1800);
}

/* ---------- estação: comércio, serviços, oficina, hangar ---------- */
let prev = null;
function atraca(s){
  J.base = s.i; J.atracou = true; nave.vel = 0; nave.acel = 0; autoRumo = false; S.sfx('coin'); modo = 'porto'; salva(); estacao(s, 'comercio');
}
function estacao(s, aba){
  stats(); const abas = [['comercio', 'Comércio'], ['servicos', 'Serviços'], ['oficina', 'Oficina'], ['hangar', 'Hangar'], ['traje', 'Traje']];
  let corpo = '';
  const est = `<div class="estoque"><span>Créditos <b>${num(J.cred)}</b></span>${RECURSOS.map(r => `<span>${RNOME[r]} <b>${J[r]}</b></span>`).join('')}<span>Porão <b>${cargaUsada()}/${ST.carga}</b></span></div>`;
  if (aba === 'comercio'){
    corpo = est + '<div class="lista">' + RECURSOS.map(r => { const p = precoSis(s, r), cp = Math.ceil(p * 1.6); return `<div class="linha"><div><b>${RNOME[r]}</b><small>Vende a ${p} cr · compra a ${cp} cr</small></div><div class="bts"><button class="btn" data-a="vende" data-v="${r}" ${J[r] ? '' : 'disabled'}>Vender tudo</button><button class="btn" data-a="compra" data-v="${r}" ${J.cred >= cp * 10 && cargaUsada() + 10 <= ST.carga ? '' : 'disabled'}>Comprar 10</button></div></div>`; }).join('') + '</div>';
  } else if (aba === 'servicos'){
    const falta = Math.ceil(ST.hpMax - nave.casco), cr = Math.ceil(falta * 1.5), fc = Math.ceil(ST.combMax - J.comb), cc = fc * 2;
    corpo = est + `<div class="lista">
      <div class="linha"><div><b>Reparar casco</b><small>${falta > 0 ? `${falta} pontos de dano` : 'Casco intacto'}</small></div><div class="bts"><button class="btn" data-a="repara" ${falta > 0 && J.cred >= cr ? '' : 'disabled'}>${falta > 0 ? cr + ' cr' : 'OK'}</button></div></div>
      <div class="linha"><div><b>Abastecer a dobra</b><small>Combustível ${Math.floor(J.comb)}/${ST.combMax}</small></div><div class="bts"><button class="btn" data-a="abastece" ${fc > 0 && J.cred >= cc ? '' : 'disabled'}>${fc > 0 ? cc + ' cr' : 'Cheio'}</button></div></div>
      <div class="linha"><div><b>Refinar plasma</b><small>1 plasma vira 6 de combustível</small></div><div class="bts"><button class="btn" data-a="refina" ${J.plasma && fc > 0 ? '' : 'disabled'}>Refinar</button></div></div>
      <div class="linha"><div><b>Vender dados do catálogo</b><small>Planetas e espécies ainda não vendidos</small></div><div class="bts"><button class="btn" data-a="dados" ${valorDados() ? '' : 'disabled'}>${valorDados() ? valorDados() + ' cr' : 'Nada novo'}</button></div></div></div>`;
  } else if (aba === 'oficina'){
    corpo = est + '<div class="lista">' + Object.entries(UP).map(([k, u]) => { const n = J.up[k], c = u.custo(n), max = n >= UPMAX; return `<div class="linha"><div><b>${u.nome} <span class="nv">${'■'.repeat(n)}${'□'.repeat(UPMAX - n)}</span></b><small>${u.desc}${max ? '' : ' · ' + custoTxt(c)}</small></div><div class="bts"><button class="btn" data-a="up" data-v="${k}" ${!max && pode(c) ? '' : 'disabled'}>${max ? 'Máximo' : 'Instalar'}</button></div></div>`; }).join('') + '</div>';
  } else if (aba === 'traje'){
    const t = J.traje, op = (k, lista) => lista.map(([n, c]) => `<button class="cor${t[k] === c ? ' on' : ''}" style="background:${c}" data-a="tcor" data-k="${k}" data-v="${c}" title="${n}" aria-label="${n}"></button>`).join('');
    const chips = (a, mapa) => Object.entries(mapa).map(([k, n]) => `<button class="btn chip${t[a] === k ? ' on' : ''}" data-a="tmod" data-k="${a}" data-v="${k}">${n}</button>`).join('');
    corpo = `<canvas id="previa" width="440" height="240"></canvas>
      <p class="sub-op">Capacete</p><div class="opcoes">${chips('elmo', G.TRAJE_ELMOS)}</div>
      <p class="sub-op">Mochila</p><div class="opcoes">${chips('mochila', G.TRAJE_MOCHILAS)}</div>
      <p class="sub-op">Traje</p><div class="opcoes">${op('cor', PALETA.cor2)}</div>
      <p class="sub-op">Calças e botas</p><div class="opcoes">${op('calca', PALETA.cor1)}</div>
      <p class="sub-op">Capacete e luvas</p><div class="opcoes">${op('capacete', PALETA.cor1)}</div>
      <p class="sub-op">Visor</p><div class="opcoes">${op('visor', PALETA.visor)}</div>
      <p class="sub-op">Jato e luzes</p><div class="opcoes">${op('jato', PALETA.motor)}</div>`;
  } else {
    const v = J.nave, op =(k, lista) => lista.map(([n, c]) => `<button class="cor${v[k] === c ? ' on' : ''}" style="background:${c}" data-a="cor" data-k="${k}" data-v="${c}" title="${n}" aria-label="${n}"></button>`).join('');
    corpo = `<canvas id="previa" width="440" height="240"></canvas>
      <div class="nomeia"><input id="nnave" maxlength="20" value="${esc(v.nome)}" aria-label="Nome da nave"><button class="btn" id="salvaNome">Salvar nome</button></div>
      <p class="sub-op">Chassi</p><div class="opcoes">${Object.entries(CHASSIS).map(([k, c]) => { const ok = !c.tech || tem(c.tech); return `<button class="btn chip${v.chassi === k ? ' on' : ''}" data-a="chassi" data-v="${k}" ${ok ? '' : 'disabled'}>${c.nome}<em>${ok ? c.desc : 'requer ' + TECHN[c.tech].nome}</em></button>`; }).join('')}</div>
      <p class="sub-op">Asas</p><div class="opcoes">${Object.entries(G.ASAS).map(([k, n]) => `<button class="btn chip${v.asas === k ? ' on' : ''}" data-a="asas" data-v="${k}">${n}</button>`).join('')}<button class="btn chip${v.antena ? ' on' : ''}" data-a="antena">Antena</button></div>
      <p class="sub-op">Casco</p><div class="opcoes">${op('cor1', PALETA.cor1)}</div>
      <p class="sub-op">Detalhes</p><div class="opcoes">${op('cor2', PALETA.cor2)}</div>
      <p class="sub-op">Propulsores</p><div class="opcoes">${op('motor', PALETA.motor)}</div>`;
  }
  tela(`<div class="eyebrow">Atracado</div><h2>${nomeEst(s)}</h2><div class="abas">${abas.map(([k, n]) => `<button class="btn${k === aba ? ' on' : ''}" data-aba="${k}">${n}</button>`).join('')}</div>${corpo}
    <div class="row"><button class="btn primary" id="sai">Desatracar</button></div>`, true);
  cx.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { S.sfx('flip'); estacao(s, b.dataset.aba); });
  $('sai').onclick = () => { const e = s.est_pos; nave.yaw = Math.atan2(nave.pos.x - e.x, nave.pos.z - e.z); nave.pit = 0; volta(); };
  cx.querySelectorAll('[data-a]').forEach(b => b.onclick = () => acaoEst(s, aba, b.dataset.a, b.dataset.v, b.dataset.k));
  if (aba === 'hangar'){
    $('salvaNome').onclick = () => { J.nave.nome = $('nnave').value.replace(/\s+/g, ' ').trim().slice(0, 20) || 'Andorinha'; S.sfx('score'); salva(); S.toast('Nave rebatizada: ' + J.nave.nome); };
    $('nnave').addEventListener('keydown', e => { if (e.key === 'Enter') $('salvaNome').click(); });
    previa($('previa'), 'nave');
  }
  if (aba === 'traje') previa($('previa'), 'traje');
}
function valorDados(){ const n = descobertos() - (J.vendP || 0), e = J.especies.length - (J.vendE || 0); return Math.max(0, n) * 40 + Math.max(0, e) * 25; }
function acaoEst(s, aba, a, v, k){
  if (a === 'vende'){ const q = J[v], val = q * precoSis(s, v); J[v] = 0; ganha(val); S.sfx('coin'); S.toast(`${q} ${RNOME[v].toLowerCase()} vendidos por ${num(val)} cr`); }
  else if (a === 'compra'){ const cp = Math.ceil(precoSis(s, v) * 1.6) * 10; if (J.cred < cp) return; J.cred -= cp; guarda(v, 10); S.sfx('coin'); }
  else if (a === 'repara'){ const falta = Math.ceil(ST.hpMax - nave.casco); J.cred -= Math.ceil(falta * 1.5); nave.casco = ST.hpMax; S.sfx('thud'); }
  else if (a === 'abastece'){ const fc = Math.ceil(ST.combMax - J.comb); J.cred -= fc * 2; J.comb = ST.combMax; S.sfx('power'); }
  else if (a === 'refina'){ const q = Math.min(J.plasma, Math.ceil((ST.combMax - J.comb) / 6)); J.plasma -= q; J.comb = Math.min(ST.combMax, J.comb + q * 6); S.sfx('coin'); }
  else if (a === 'dados'){ const val = valorDados(); J.vendP = descobertos(); J.vendE = J.especies.length; ganha(val); S.sfx('coin'); S.toast(`Dados vendidos por ${num(val)} cr`); }
  else if (a === 'up'){ const c = UP[v].custo(J.up[v]); if (!pode(c)) return; const antes = ST.hpMax; paga(c); J.up[v]++; stats(); if (v === 'casco') nave.casco += ST.hpMax - antes; if (v === 'escudo') nave.esc = ST.shMax; S.sfx('power'); S.toast(UP[v].nome + ' melhorado'); }
  else if (a === 'chassi'){ const c = CHASSIS[v]; if (c.tech && !tem(c.tech)) return; const fr = nave.casco / ST.hpMax; J.nave.chassi = v; stats(); nave.casco = Math.round(ST.hpMax * fr); poeNave(); S.sfx('win'); }
  else if (a === 'asas'){ J.nave.asas = v; poeNave(); S.sfx('flip'); }
  else if (a === 'antena'){ J.nave.antena = !J.nave.antena; poeNave(); S.sfx('flip'); }
  else if (a === 'cor'){ J.nave[k] = v; poeNave(); S.sfx('flip'); }
  else if (a === 'tcor' || a === 'tmod'){ if (!(k in J.traje)) return; J.traje[k] = v; S.sfx('flip'); }
  salva(); estacao(s, aba);
}
function previa(c, tipo){
  if (!prev){
    try { const r = new T.WebGLRenderer({antialias: true, alpha: true}); const sc = new T.Scene(), cm = new T.PerspectiveCamera(34, 440 / 240, .1, 200);
      sc.add(new T.HemisphereLight('#dfe8ff', '#202430', .8)); const d = new T.DirectionalLight('#ffffff', .9); d.position.set(5, 8, 6); sc.add(d);
      prev = {r, sc, cm, m: null, cfg: ''}; } catch(e){ prev = false; }
  }
  if (!prev) return;
  const traje = tipo === 'traje', cfg = tipo + JSON.stringify(traje ? J.traje : J.nave);
  if (prev.cfg !== cfg){
    const giro = prev.m && prev.cfg.startsWith(tipo) ? prev.m.rotation.y : (traje ? .5 : 0);
    if (prev.m){ prev.sc.remove(prev.m); liberaArvore(prev.m); }
    prev.m = traje ? G.astronauta(J.traje) : G.naveModelo(J.nave); prev.m.rotation.y = giro;
    if (traje) prev.m.userData.jato.visible = true;
    prev.sc.add(prev.m); prev.cfg = cfg;
  }
  if (traje){ prev.cm.position.set(0, 1.6, 4.8); prev.cm.lookAt(0, 1.2, 0); }
  else { prev.cm.position.set(10.5, 5.5, 12); prev.cm.lookAt(0, -.3, 0); }
  prev.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); prev.r.setSize(440, 240, false);
  const g = c.getContext('2d');
  (function gira(){
    if (!c.isConnected) return; prev.m.rotation.y += .012;
    if (traje){ prev.m.position.y = Math.sin(performance.now() / 700) * .06; prev.m.userData.jato.scale.y = 1 + Math.sin(performance.now() / 60) * .15; }
    else { prev.m.rotation.z = Math.sin(performance.now() / 900) * .08; prev.m.userData.motores.forEach(f => f.scale.z = 1.6 + Math.sin(performance.now() / 60) * .3); }
    prev.r.render(prev.sc, prev.cm); g.clearRect(0, 0, 440, 240); g.drawImage(prev.r.domElement, 0, 0, 440, 240); requestAnimationFrame(gira);
  })();
}

/* ---------- mapa galáctico ---------- */
const mapaK = c => c.width / (G.RG * 2.25);
const mapaXY = (c, q) => [c.width / 2 + q.x * mapaK(c), c.height / 2 + q.z * mapaK(c)];
function desenhaMapa(c){
  const g = c.getContext('2d'), W = c.width, k = mapaK(c);
  const fundo = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); fundo.addColorStop(0, '#2a1f4a'); fundo.addColorStop(.35, '#141530'); fundo.addColorStop(1, '#05060e');
  g.fillStyle = fundo; g.fillRect(0, 0, W, W);
  const r = G.semente(5); g.fillStyle = 'rgba(200,190,255,.045)';
  for (let i = 0; i < 700; i++){ const b = i % 3, t = r() * 4.2, d = t / 4.2 * W * .46, a = t * 1.25 + b * TAU / 3 + (r() - .5) * .5; g.beginPath(); g.arc(W / 2 + Math.cos(a) * d, W / 2 + Math.sin(a) * d, r() * 7 + 1, 0, TAU); g.fill(); }
  g.textAlign = 'center'; g.lineJoin = 'round';
  const txt = (s, x, y, cor, f) => { g.font = f || '700 19px system-ui'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(s, x, y); g.fillStyle = cor; g.fillText(s, x, y); };
  const eu = emSolo ? solo.p : nave.pos, ex = W / 2 + eu.x * k, ey = W / 2 + eu.z * k;
  if (J.destino != null){ const [dx, dy] = mapaXY(c, SIS[J.destino]); g.setLineDash([6, 6]); g.strokeStyle = '#5ad2ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(ex, ey); g.lineTo(dx, dy); g.stroke(); g.setLineDash([]); }
  for (const s of SIS){
    const [x, y] = mapaXY(c, s), v = J.vis.includes(s.i), sel = selSis === s.i;
    g.globalAlpha = v ? 1 : .55; g.fillStyle = s.est.cor; g.beginPath(); g.arc(x, y, s.nucleo ? 10 : v ? 7 : 5, 0, TAU); g.fill(); g.globalAlpha = 1;
    if (v && s.perigo >= 2){ g.strokeStyle = s.perigo >= 3 ? '#ff5a4a' : 'rgba(255,90,74,.6)'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.stroke(); }
    if (v && s.estacao){ g.strokeStyle = '#7affd8'; g.lineWidth = 2.5; g.strokeRect(x - 10, y - 10, 20, 20); }
    if (sel){ g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 17, 0, TAU); g.stroke(); }
    if (J.destino === s.i){ g.strokeStyle = '#5ad2ff'; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, 21, 0, TAU); g.stroke(); }
    if (v || s.nucleo || sel) txt(s.nucleo ? 'Núcleo' : v ? nomeSis(s) : '?', x, y - 16, v ? '#e8ecf5' : '#9aa0b8');
    if (v){ const n = s.planetas.filter(p => nomeP(p)).length; if (n) txt(n + '/' + s.planetas.length, x, y + 28, '#9aa8c8', '700 15px system-ui'); }
  }
  const a = alvoMissao(); if (a){ const [x, y] = [W / 2 + a.x * k, W / 2 + a.z * k]; g.strokeStyle = '#ffd23f'; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, 26, 0, TAU); g.stroke(); }
  g.save(); g.translate(ex, ey); g.rotate(-(emSolo ? 0 : nave.yaw)); g.beginPath(); g.moveTo(0, 14); g.lineTo(10, -10); g.lineTo(-10, -10); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke(); g.restore();
}

/* ---------- música ---------- */
const musica = fx.musica({bpm: 76, vozes: [
  {notas: [220, 0, 330, 0, 440, 0, 330, 0, 175, 0, 262, 0, 349, 0, 262, 0, 131, 0, 196, 0, 262, 0, 330, 0, 196, 0, 294, 0, 392, 0, 294, 0], tipo: 'sine', vol: .028, dura: 2.4},
  {notas: [880, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 784, 0, 0, 0, 659, 0, 0, 0, 0, 0, 0, 0, 0, 0, 587, 0, 0, 0, 0, 0], tipo: 'triangle', vol: .012, dura: 6},
  {notas: [110, 0, 0, 0, 0, 0, 0, 0, 87, 0, 0, 0, 0, 0, 0, 0, 65, 0, 0, 0, 0, 0, 0, 0, 98, 0, 0, 0, 0, 0, 0, 0], tipo: 'sine', vol: .05, dura: 8}]});
const musicaB = fx.musica({bpm: 150, vozes: [
  {notas: [147, 0, 147, 175, 0, 147, 196, 0, 147, 0, 147, 175, 0, 220, 196, 0], tipo: 'sawtooth', vol: .02, dura: .8},
  {notas: [587, 0, 0, 698, 0, 0, 659, 0, 587, 0, 0, 523, 0, 0, 587, 0], tipo: 'square', vol: .012, dura: 1}]});
let chefeMus = false;
function musicaChefe(on){ if (on === chefeMus) return; chefeMus = on; if (on){ musica.parar(); musicaB.tocar(); } else { musicaB.parar(); if (iniciado) musica.tocar(); } }

/* ---------- câmera, HUD, radar e marcas ---------- */
const camOff = V(0, 6 * G.ESC_NAVE * .62, -18 * G.ESC_NAVE * .62);
let LV = 1, AV = 1;
function cameraEspaco(dt){
  if (modo === 'menu' || !iniciado){
    const a = tempo * .08; cam.position.set(nave.pos.x + Math.sin(a) * 50, nave.pos.y + 14, nave.pos.z + Math.cos(a) * 50); cam.up.set(0, 1, 0); cam.lookAt(nave.pos); ceuG.position.copy(cam.position);
    luzCam.position.copy(cam.position); luzCam.target.position.copy(nave.pos); poeira.passo(cam.position); return;
  }
  const up = cimaNave(tmp), CK = EN * .62, D = (J.nave.chassi === 'martelo' ? 21 : 18) * CK * zoom, H = 5.5 * CK * zoom;
  tmp2.copy(nave.fwd).multiplyScalar(-D).addScaledVector(up, H);
  camOff.lerp(tmp2, 1 - Math.pow(.004, dt));
  cam.position.copy(nave.pos).add(camOff); cam.up.copy(up);
  treme *= Math.pow(.03, dt); if (treme > .01 && !fx.menosMovimento()){ cam.position.x += rnd(-treme, treme) * CK; cam.position.y += rnd(-treme, treme) * CK; }
  cam.lookAt(tmp3.copy(nave.pos).addScaledVector(nave.fwd, 40 * CK).addScaledVector(up, 2 * CK));
  poeira.passo(cam.position);
  const k = nave.dobra === 2 ? 1 : 0, f = 62 + lim(nave.vel / ST.vel - 1, 0, 1.4) * 8 + k * 18;
  if (Math.abs(cam.fov - f) > .1){ cam.fov = mist(cam.fov, f, Math.min(1, dt * 3)); cam.updateProjectionMatrix(); }
  ceuG.position.copy(cam.position); luzCam.position.copy(cam.position).addScaledVector(up, 12); luzCam.target.position.copy(nave.pos);
}
const pj = new T.Vector3(); function proj2(c, x, y, z){ pj.set(x, y, z).project(c); return pj.z > 1 ? null : {x: (pj.x * .5 + .5) * LV, y: (-pj.y * .5 + .5) * AV}; }
const fmtD = d => d >= 1000 ? (d / 1000).toFixed(d >= 10000 ? 0 : 1).replace('.', ',') + ' mil km' : Math.round(d) + ' km';
function desenhaMarcas(){
  const esc2 = marcas.width / LV; g2.setTransform(esc2, 0, 0, esc2, 0, 0); g2.clearRect(0, 0, LV, AV); if (modo !== 'jogo') return; g2.textAlign = 'center'; g2.lineJoin = 'round';
  const tx = (s, x, y, c, f) => { g2.font = f || '700 13px system-ui'; g2.lineWidth = 3; g2.strokeStyle = 'rgba(0,0,0,.8)'; g2.strokeText(s, x, y); g2.fillStyle = c; g2.fillText(s, x, y); };
  const losango = (x, y, c, r = 7) => { g2.save(); g2.translate(x, y); g2.rotate(PI / 4); g2.fillStyle = c; g2.strokeStyle = 'rgba(0,0,0,.7)'; g2.lineWidth = 3; g2.strokeRect(-r, -r, r * 2, r * 2); g2.fillRect(-r, -r, r * 2, r * 2); g2.restore(); };
  const borda = (q, rotulo, c, a) => { if (q){ const x = lim(q.x, toque ? 140 : 80, LV - (toque ? 230 : 80)), y = lim(q.y, toque ? 110 : 60, AV - (toque ? 150 : 60)); losango(x, y, c); tx(rotulo, x, y + 24, c); return; } const ang = angDif(Math.atan2(a.x - ref.x, a.z - ref.z), refYaw) > 0; tx(ang ? '◀ ' + rotulo : rotulo + ' ▶', ang ? 80 : LV - 80, AV / 2, c); };
  const ref = emSolo ? {x: solo.pe.x, y: solo.pe.y, z: solo.pe.z} : nave.pos, refYaw = emSolo ? solo.camYaw : nave.yaw, c = emSolo ? camS : cam;
  if (emSolo){
    const so = solo;
    for (const cr of so.cri){ if (cr.morto) continue; const d = Math.hypot(cr.x - ref.x, cr.z - ref.z); if (d > 30) continue; const q = proj2(c, cr.x, cr.m.position.y + cr.ud.alt + 1.2, cr.z); if (q) tx(J.especies.includes(cr.e.id) ? cr.e.nome : 'Espécie desconhecida', q.x, q.y, cr.e.hostil ? '#ff9a8a' : '#d8f0ff', '700 12px system-ui'); }
    for (const rb of so.robos){ if (rb.morto) continue; const d = Math.hypot(rb.x - ref.x, rb.z - ref.z); if (d > 90 && rb.ver <= 0) continue; const q = proj2(c, rb.x, rb.y + 2.4, rb.z); if (!q) continue; const w = 44; g2.fillStyle = 'rgba(0,0,0,.65)'; g2.fillRect(q.x - w / 2 - 1, q.y - 1, w + 2, 7); g2.fillStyle = '#ff5a8a'; g2.fillRect(q.x - w / 2, q.y, w * lim(rb.hp / rb.max, 0, 1), 5); }
    for (const d of so.deps){ if (d.q <= 0) continue; const dd = Math.hypot(d.x - ref.x, d.z - ref.z); if (dd > 60) continue; const q = proj2(c, d.x, d.y + 4, d.z); if (q) tx(RNOME[d.rec] + ' · ' + Math.round(dd) + ' m', q.x, q.y, d.rec === 'cristal' ? '#8fe8ff' : d.rec === 'plasma' ? '#ff9ae8' : '#e8c890', '600 11px system-ui'); }
    if (so.ruina && !so.ruina.ok){ const d = Math.hypot(so.ruina.x - ref.x, so.ruina.z - ref.z); if (tem('scanner') || d < 220){ const q = proj2(c, so.ruina.x, so.ruina.y + 9, so.ruina.z); borda(q, 'Ruína · ' + Math.round(d) + ' m', '#7affd8', so.ruina); } }
    const dn = Math.hypot(ref.x, ref.z); if (dn > 22){ const q = proj2(c, 0, so.H(0, 0) + 13, 0); borda(q, 'Nave · ' + Math.round(dn) + ' m', '#ffffff', {x: 0, z: 0}); }
    return;
  }
  const s = sisObj.s;
  if (s){
    for (const o of sisObj.pl){ const p = o.p, d = nave.pos.distanceTo(o.m.position) - p.r; const q = proj2(c, p.x, p.y + p.r * 1.15, p.z); if (!q) continue; const nm = nomeP(p); tx(nm || 'Planeta desconhecido', q.x, q.y - 14, nm ? '#e8ecf5' : '#a8b0c8'); tx(fmtD(Math.max(0, d)), q.x, q.y + 2, '#9aa8c8', '600 11px system-ui'); }
    if (s.estacao){ const e = s.est_pos, d = nave.pos.distanceTo(tmp.set(e.x, e.y, e.z)); const q = proj2(c, e.x, e.y + 150, e.z); if (q){ tx(nomeEst(s), q.x, q.y - 14, '#7affd8'); tx(fmtD(d), q.x, q.y + 2, '#9adcc8', '600 11px system-ui'); } }
    if (s.nucleo && sisObj.portal){ const pt = sisObj.portal.position, q = proj2(c, pt.x, pt.y + 180, pt.z); if (q) tx(J.fim ? 'Portal dos Antigos (aberto)' : 'Portal dos Antigos', q.x, q.y, '#c8a8ff'); }
  }
  if (!s || distSis(s, nave.pos) > s.raio + 1500) for (const q0 of SIS){ const d = distSis(q0, nave.pos); if (d > 16000 || q0 === s) continue; const q = proj2(c, q0.x, q0.y, q0.z); if (!q) continue; const v = J.vis.includes(q0.i); tx(v || q0.nucleo ? nomeSis(q0) : 'Sistema desconhecido', q.x, q.y - 12, v ? '#e8ecf5' : '#8a90a8', '600 11px system-ui'); tx(fmtD(d), q.x, q.y + 18, '#7a88a8', '600 10px system-ui'); }
  for (const n of inis){
    const q = proj2(c, n.pos.x, n.pos.y, n.pos.z); if (!q) continue; const d = nave.pos.distanceTo(n.pos), r = lim(n.raio * 900 / Math.max(d, 1), 9, 60), boss = n.tipo === 'sentinela';
    g2.strokeStyle = boss ? '#ff5ad2' : '#ff5a4a'; g2.lineWidth = 2; const L = r * .5;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]){ g2.beginPath(); g2.moveTo(q.x + sx * r, q.y + sy * (r - L)); g2.lineTo(q.x + sx * r, q.y + sy * r); g2.lineTo(q.x + sx * (r - L), q.y + sy * r); g2.stroke(); }
    if (!boss){ const w = 40; g2.fillStyle = 'rgba(0,0,0,.65)'; g2.fillRect(q.x - w / 2 - 1, q.y - r - 12, w + 2, 6); g2.fillStyle = '#ff5a4a'; g2.fillRect(q.x - w / 2, q.y - r - 11, w * lim(n.hp / n.max, 0, 1), 4); }
    if (d < 1400) tx(Math.round(d) + ' km', q.x, q.y + r + 14, '#ffb0a0', '600 10px system-ui');
  }
  if (tem('misseis') && nave.cdM <= 0){ const t = travaMissil(); if (t){ const q = proj2(c, t.pos.x, t.pos.y, t.pos.z); if (q){ g2.strokeStyle = '#ffe27a'; g2.lineWidth = 2; g2.beginPath(); g2.arc(q.x, q.y, 22, 0, TAU); g2.stroke(); tx('TRAVADO', q.x, q.y - 28, '#ffe27a', '800 10px system-ui'); } } }
  if (J.destino != null){ const ds = SIS[J.destino]; if (ds !== s || distSis(ds, nave.pos) > ds.raio + 1500){ const q = proj2(c, ds.x, ds.y, ds.z); borda(q, (J.vis.includes(ds.i) || ds.nucleo ? nomeSis(ds) : 'Destino') + ' · ' + fmtD(distSis(ds, nave.pos)), '#5ad2ff', ds); } }
  const a = alvoMissao(); if (a){ const ay = a.y || 0, d = Math.hypot(a.x - nave.pos.x, ay - nave.pos.y, a.z - nave.pos.z); if (d > 60){ const q = proj2(c, a.x, ay, a.z); borda(q, 'missão · ' + fmtD(d), '#ffd23f', a); } }
  // mira do mouse
  if (!toque && (Math.abs(vir.x) > .02 || Math.abs(vir.y) > .02)){ g2.strokeStyle = 'rgba(255,255,255,.55)'; g2.lineWidth = 2; g2.beginPath(); g2.arc(LV / 2 + vir.x * 90, AV / 2 + vir.y * 90, 6, 0, TAU); g2.stroke(); }
}
const rc = $('radar'), gr = rc.getContext('2d');
function radar(){
  const R = 120, alc = emSolo ? 160 : 3200, k = (R - 8) / alc; gr.clearRect(0, 0, 240, 240); gr.save(); gr.beginPath(); gr.arc(R, R, R - 2, 0, TAU); gr.clip();
  gr.fillStyle = 'rgba(6,10,22,.72)'; gr.fillRect(0, 0, 240, 240); gr.strokeStyle = 'rgba(122,200,255,.18)'; gr.lineWidth = 1.5;
  for (const f of [.33, .66]){ gr.beginPath(); gr.arc(R, R, R * f, 0, TAU); gr.stroke(); } gr.beginPath(); gr.moveTo(R, 0); gr.lineTo(R, 240); gr.moveTo(0, R); gr.lineTo(240, R); gr.stroke();
  const ref = emSolo ? solo.pe : nave.pos, yaw = emSolo ? solo.camYaw : nave.yaw, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const pt = (x, z, r, c, borda, quad) => { let dx = x - ref.x, dz = z - ref.z; let lx = dx * cs - dz * sn, lz = dx * sn + dz * cs; let px = -lx * k, py = -lz * k; const n = Math.hypot(px, py); if (n > R - 8){ if (!borda) return; px *= (R - 8) / n; py *= (R - 8) / n; } gr.fillStyle = c; if (quad) gr.fillRect(R + px - r, R + py - r, r * 2, r * 2); else { gr.beginPath(); gr.arc(R + px, R + py, r, 0, TAU); gr.fill(); } };
  if (emSolo){
    const so = solo; pt(0, 0, 6, '#ffffff', true, true);
    for (const d of so.deps) if (d.q > 0) pt(d.x, d.z, 3.5, d.rec === 'cristal' ? '#8fe8ff' : d.rec === 'plasma' ? '#ff9ae8' : '#e8c890');
    for (const c of so.cri) if (!c.morto) pt(c.x, c.z, 4, c.e.hostil ? '#ff6a5a' : '#9adc8a');
    for (const rb of so.robos) if (!rb.morto) pt(rb.x, rb.z, 4.5, '#ff5ad2');
    if (so.ruina && !so.ruina.ok && (tem('scanner') || Math.hypot(so.ruina.x - ref.x, so.ruina.z - ref.z) < 220)) pt(so.ruina.x, so.ruina.z, 6, '#7affd8', true);
  } else {
    const s = sisObj.s;
    if (s){ pt(s.x, s.z, 8, s.est.cor, true); for (const o of sisObj.pl) pt(o.p.x, o.p.z, lim(o.p.r * k * 1.2, 3.5, 12), nomeP(o.p) ? '#c8d4f0' : '#7a84a0', true); if (s.estacao) pt(s.est_pos.x, s.est_pos.z, 5, '#7affd8', true, true); }
    for (const n of inis) pt(n.pos.x, n.pos.z, n.tipo === 'sentinela' ? 8 : 4, '#ff5a4a', true);
    if (J.destino != null){ const d = SIS[J.destino]; pt(d.x, d.z, 5, '#5ad2ff', true); }
    const a = alvoMissao(); if (a) pt(a.x, a.z, 5, '#ffd23f', true);
  }
  gr.restore();
  gr.fillStyle = '#fff'; gr.beginPath(); gr.moveTo(R, R - 9); gr.lineTo(R + 6, R + 6); gr.lineTo(R - 6, R + 6); gr.closePath(); gr.fill();
  gr.strokeStyle = 'rgba(122,200,255,.45)'; gr.lineWidth = 3; gr.beginPath(); gr.arc(R, R, R - 2, 0, TAU); gr.stroke();
}
function txtEl(id, v){ const e = $(id); if (e.textContent !== v) e.textContent = v; }
function barra(id, k){ $(id).style.width = lim(k, 0, 1) * 100 + '%'; }
function hud(){
  txtEl('cred', num(J.cred) + ' cr'); txtEl('carga', `Porão ${cargaUsada()}/${ST.carga}`); txtEl('comb', `Dobra ${Math.floor(J.comb)}/${ST.combMax}`);
  if (emSolo){
    const pe = solo.pe, p = solo.p; txtEl('local', nomeP(p)); txtEl('nB1', 'Vida'); txtEl('nB2', 'Suporte de vida');
    barra('b1', pe.hp / 100); barra('b2', pe.sup / 100); $('b1').style.background = '#e8584a'; $('b2').style.background = pe.sup < 30 ? '#ffb03a' : '#7affd8';
    txtEl('painel', `A pé · ${p.T.nome}` + (tem('jetpack') ? ` · Jato ${Math.round(pe.jato)}%` : ''));
  } else {
    const s = sisObj.s; txtEl('local', s && distSis(s, nave.pos) < s.raio + 900 ? nomeSis(s) : 'Espaço profundo'); txtEl('nB1', 'Casco ' + Math.ceil(Math.max(0, nave.casco)) + '/' + ST.hpMax); txtEl('nB2', 'Escudo');
    barra('b1', nave.casco / ST.hpMax); barra('b2', nave.esc / ST.shMax); $('b1').style.background = '#e8a24a'; $('b2').style.background = '#5ad2ff';
    txtEl('painel', nave.dobra === 2 ? `DOBRA · ${num(nave.vel)} km/s` : nave.dobra === 1 ? 'Carregando a dobra…' : `${Math.round(nave.vel)} km/s · propulsão ${Math.round(nave.acel * 100)}%` + (tem('misseis') ? ` · míssil ${nave.cdM > 0 ? '…' : 'pronto'}` : ''));
  }
  const m = MIS[J.mis], t = $('tarefa'); const l = m ? `<small>${m.n}</small>${m.o()}` + (m.ex ? `<em>${m.ex()}</em>` : '') : '<small>Galáxia livre</small>Batize todos os planetas e catalogue cada espécie';
  if (t.dataset.h !== l){ t.dataset.h = l; t.innerHTML = l; } t.hidden = false;
  const a = modo === 'jogo' ? usoCache : null, dica = a ? (a.f ? (toque ? 'Usar: ' : a.segura ? `Segure ${kU()}: ` : kU() + ': ') : '') + a.t : '';
  $('dica').hidden = !dica || segT > 0; if (dica) txtEl('dica', dica);
  $('chefe').hidden = !chefe; if (chefe){ txtEl('chefeN', chefe.nome); barra('chefeB', chefe.hp / chefe.max); }
  $('tMis').hidden = emSolo || !tem('misseis');
}
function ajusta(){
  const r = cv.parentNode.getBoundingClientRect(); LV = Math.max(1, r.width); AV = Math.max(1, r.height); renderer.setSize(LV, AV, false);
  const d = Math.min(2, window.devicePixelRatio || 1); marcas.width = LV * d; marcas.height = AV * d;
  cam.aspect = camS.aspect = LV / AV; cam.updateProjectionMatrix(); camS.updateProjectionMatrix();
}
new ResizeObserver(ajusta).observe(cv.parentNode);
function aviso(t, s, mal){ const a = $('aviso'); a.className = 'on' + (mal ? ' mal' : ''); a.children[0].textContent = t; a.children[1].textContent = s || ''; avT = 3.6; }

/* ---------- laço ---------- */
let lento = 0, meio = 0, avisoCalor = 0;
function passoNave(dt){
  stats();
  let gx = 0, gy = 0;
  if (tecla.KeyA || tecla.ArrowLeft) gx -= 1; if (tecla.KeyD || tecla.ArrowRight) gx += 1;
  if (tecla.ArrowUp) gy += 1; if (tecla.ArrowDown) gy -= 1;
  gx += joy.x + pad.x + vir.x; gy += -joy.y - pad.y - vir.y;
  vir.x *= Math.pow(.25, dt); vir.y *= Math.pow(.25, dt);
  if (autoRumo){
    const a = alvoRumo(); if (!a || Math.abs(gx) + Math.abs(gy) > .5) autoRumo = false;
    else { const dx = a.x - nave.pos.x, dy = (a.y || 0) - nave.pos.y, dz = a.z - nave.pos.z, dy0 = Math.atan2(dx, dz), dp = Math.atan2(dy, Math.hypot(dx, dz)), ey = angDif(dy0, nave.yaw), ep = dp - nave.pit;
      gx = lim(-ey * 2.5, -1, 1); gy = lim(ep * 2.5, -1, 1); if (Math.abs(ey) < .01 && Math.abs(ep) < .01){ autoRumo = false; S.sfx('tick'); } }
  }
  gx = lim(gx, -1, 1); gy = lim(gy, -1, 1);
  const giro = ST.giro * (nave.dobra === 2 ? .3 : 1);
  nave.taxaY = mist(nave.taxaY, -gx * giro, Math.min(1, dt * 6)); nave.yaw += nave.taxaY * dt;
  nave.taxaP = mist(nave.taxaP, gy * giro * .8, Math.min(1, dt * 6)); nave.pit = lim(nave.pit + nave.taxaP * dt, -1.35, 1.35);
  nave.bank = mist(nave.bank, -nave.taxaY * .5, Math.min(1, dt * 4));
  frente(nave.yaw, nave.pit, nave.fwd);
  const acel = tecla.KeyW || tb.tAcel || pad.acel, freia = tecla.KeyS || tb.tFrear || pad.freia;
  if (acel) nave.acel = Math.min(1, nave.acel + dt * .9); if (freia) nave.acel = Math.max(0, nave.acel - dt * 1.3);
  const turbo = (tecla.ShiftLeft || tecla.ShiftRight || pad.pulo || tb.tPulo) && nave.acel > .05;
  let alvoV = nave.acel * ST.vel * (turbo ? 2.4 : 1);
  if (nave.dobra === 1){ nave.dobraT -= dt; alvoV = 0; if (Math.random() < dt * 30) P.solta(nave.pos.x + rnd(-3, 3), nave.pos.y + rnd(-3, 3), nave.pos.z + rnd(-3, 3), 0, 0, 0, .4, .4, J.nave.motor); if (nave.dobraT <= 0){ nave.dobra = 2; S.sfx('launch'); S.sfx('whoosh', 1); treme = .4; } }
  if (nave.dobra === 2){
    alvoV = ST.dobra; J.comb -= ST.gasto * dt;
    if (J.comb <= 0){ J.comb = 0; saiDobra({t: 'Combustível esgotado', s: 'Colete gás num gigante gasoso ou refine plasma (pausa → Nave)'}); }
    const sp = sisPerto.s, alvoS = J.destino != null ? SIS[J.destino] : null;
    if (sp && sisPerto.d < 900 && sp !== nave.dobraDe && (!alvoS || alvoS === sp)) saiDobra({t: J.vis.includes(sp.i) || sp.nucleo ? nomeSis(sp) : 'Sistema desconhecido', s: 'Fim da dobra estelar'});
    if (Math.hypot(nave.pos.x, nave.pos.z) > G.RG * 1.15) saiDobra({t: 'Borda da galáxia', s: 'Além daqui não há estrelas'});
  }
  nave.vel += (alvoV - nave.vel) * Math.min(1, dt * (nave.dobra === 2 ? .9 : alvoV > nave.vel ? 1.1 : 1.6));
  nave.pos.addScaledVector(nave.fwd, nave.vel * dt);
  if (Math.hypot(nave.pos.x, nave.pos.z) > G.RG * 1.25){ const k = G.RG * 1.25 / Math.hypot(nave.pos.x, nave.pos.z); nave.pos.x *= k; nave.pos.z *= k; }
  // colisões
  for (const o of sisObj.pl){ const c = o.m.position, d = nave.pos.distanceTo(c), r = o.p.r * (o.p.pousa ? 1.02 : .97) + nave.m.userData.raio * .5; if (d < r){ nave.pos.sub(c).setLength(r).add(c); if (nave.vel > 70){ ferirEu((nave.vel - 70) * .35); S.toast('Cuidado: rasante demais!', 1200); } nave.vel *= .3; nave.acel = Math.min(nave.acel, .3); saiDobra(); } }
  const s = sisObj.s;
  if (s){
    const ec = sisObj.estrela.position, d = nave.pos.distanceTo(ec), r = s.est.r;
    if (d < r * 2.4){ ferirEu(dt * 30 * (1 - (d - r) / (r * 1.4)), true); avisoCalor -= dt; if (avisoCalor <= 0){ avisoCalor = 2.5; S.toast('Calor da estrela! Afaste-se', 1400); S.sfx('hurt', .4); } }
    if (d < r + 8) nave.pos.sub(ec).setLength(r + 8).add(ec);
    if (s.estacao){ const e = tmp.set(s.est_pos.x, s.est_pos.y, s.est_pos.z), de = nave.pos.distanceTo(e), rr = 24 * G.ESC_ESTACAO + nave.m.userData.raio * .6; if (de < rr) nave.pos.sub(e).setLength(rr).add(e); }
  }
  if (J.tech.length < 6 && !J.fim){ const d = distSis(NUCLEO, nave.pos); if (d < 3400){ tmp.set(nave.pos.x - NUCLEO.x, nave.pos.y - NUCLEO.y, nave.pos.z - NUCLEO.z).setLength(3400); nave.pos.set(NUCLEO.x, NUCLEO.y, NUCLEO.z).add(tmp); nave.vel = 0; nave.acel = 0; saiDobra(); if (avT <= 0) aviso('Campo de força dos Antigos', `Reúna 6 tecnologias para atravessar (${J.tech.length}/6)`, true); } }
  posNave();
  const fl = nave.dobra === 2 ? 9 : lim(.4 + nave.vel / ST.vel * 1.8, .4, 5); nave.m.userData.motores.forEach(f => { f.scale.z = mist(f.scale.z, fl * (1 + Math.sin(tempo * 40) * .08), Math.min(1, dt * 8)); });
  animaNave(nave.m, fl, tempo);
  if (nave.vel > 20 && Math.random() < dt * 30) for (const f of nave.m.userData.motores){ f.updateMatrixWorld(); const w = f.getWorldPosition(tmp); P.solta(w.x, w.y, w.z, -nave.fwd.x * 6, -nave.fwd.y * 6, -nave.fwd.z * 6, .35, .45, J.nave.motor); }
  escudoM.position.copy(nave.pos); escudoM.scale.setScalar(nave.m.userData.raio * 1.2); escudoM.material.opacity = Math.max(0, escudoM.material.opacity - dt * 1.2);
  nave.semDano += dt; if (nave.semDano > 3.5) nave.esc = Math.min(ST.shMax, nave.esc + ST.shMax * ST.regen * dt);
  nave.cdL -= dt; nave.cdM -= dt;
  if (fogoSeg()) fogoNave();
}
let sisT = 0;
function passoMundo(dt){
  sisT -= dt;
  if (sisT <= 0 && !emSolo){
    sisT = .25; sisPerto = calcSisPerto(nave.pos);
    const s = sisPerto.s;
    if (sisPerto.d < 4000) carregaSis(s); else if (sisPerto.d > 6000) carregaSis(null);
    if (s && sisPerto.d < 400 && !J.vis.includes(s.i)){ J.vis.push(s.i); aviso(nomeSis(s), `Sistema novo · ${s.est.nome} · ${s.planetas.length} planetas · perigo ${'●'.repeat(s.perigo + 1)}${s.estacao ? ' · há uma estação' : ''}`); S.sfx('score'); if (s.piratas) ondaT = Math.min(ondaT, 14); salva(); }
    // texturas do próximo sistema, uma por vez
    if (sisPerto.d < 12000 && sisObj.s !== s && s) { const p = s.planetas.find(q => !texFeita.has(q.id)); if (p){ G.planetaTex(p); G.nuvensTex(p); texFeita.add(p.id); } }
  }
  meio -= dt; if (meio <= 0){ meio = .5; passoMissao(); }
  lento += dt; if (lento > 12){ lento = 0; salva(); }
}
let ant = performance.now();
function quadro(agora){
  requestAnimationFrame(quadro);
  const dt = Math.min(.05, Math.max(0, (agora - ant) / 1000)); ant = agora; tempo += dt;
  lePad(); eixos(dt);
  if (modo === 'jogo'){
    if (emSolo) passoSolo(dt); else { passoNave(dt); passoInis(dt); passoMisseis(dt); povoa(dt); }
    passoTiros(dt); passoUso(dt); passoMundo(dt);
  } else if (!emSolo && modo !== 'trans') posNave();
  if (!emSolo){
    for (const o of sisObj.pl){ const u = o.m.userData; u.corpo.rotation.y += o.p.giro * dt; if (u.nuvens) u.nuvens.rotation.y += o.p.giro * 1.35 * dt; if (u.sinal && u.sinal.visible) u.sinal.rotation.y += dt * 2; }
    if (sisObj.est){ sisObj.est.rotation.y += dt * .06; sisObj.est.userData.farol.material.opacity = (tempo % 2) < .25 ? 1 : .15; }
    if (sisObj.raios) sisObj.raios.material.rotation += dt * .015;
    if (sisObj.disco) sisObj.disco.rotation.z += dt * .05;
    if (sisObj.portal) sisObj.portal.userData.veu.material.opacity = (J.fim ? .4 : .06) + Math.sin(tempo * 2) * .04;
    P.passo(dt);
  }
  passoClaroes(dt);
  avT -= dt; if (avT <= 0) $('aviso').className = '';
  const dor = $('dor'); if (+dor.style.opacity > 0) dor.style.opacity = Math.max(0, +dor.style.opacity - dt * 1.5);
  if (emSolo){ cameraSolo(dt); renderer.render(solo.c, camS); }
  else { cameraEspaco(dt); dobraFx.passo(dt, nave.dobra === 2 ? lim(nave.vel / ST.dobra, 0, 1) : 0, nave.vel); renderer.render(cena, cam); }
  desenhaMarcas();
  if (iniciado){ radar(); hud(); }
}
sisPerto = calcSisPerto(nave.pos); if (sisPerto.d < 4000) carregaSis(sisPerto.s);
ajusta(); placar(); menu(); requestAnimationFrame(quadro);
if (typeof window.__testeHorizonte === 'function') window.__testeHorizonte({J: () => J, G, nave, inis, sisObj, criaIni, carregaSis, pousa, entraSolo, saiSolo, decola, solo: () => solo, alvoUso, atraca, estacao, nomear, pausa, abaPausa, dobra, modo: () => modo, stats: () => ST, volta, cam, camS});
})();
