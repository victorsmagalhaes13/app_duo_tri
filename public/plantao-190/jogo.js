/* Plantão 190 — jogo: patrulha, chamados pelo rádio, flagrantes, perseguições, prisões, presídio, fugas e carreira.
   A cidade vem de mundo.js, os modelos de modelos.js e a parte visual (materiais, céu, luz) de visual.js. */
(function(){
'use strict';
const S = Salao, fx = S.fx, T = window.THREE, $ = id => document.getElementById(id), K = 'plantao-190:';
const cv = $('c'), marcas = $('marcas'), g2 = marcas.getContext('2d'), st = $('stage');
function caixaSimples(t, p){ $('cx').innerHTML = `<h2>${t}</h2><p>${p}</p>`; }
if (!T){ caixaSimples('Não deu para carregar o 3D', 'Recarregue a página com internet ligada.'); return; }
let toque = window.matchMedia('(pointer: coarse)').matches, renderer;
try { renderer = new T.WebGLRenderer({canvas: cv, antialias: true, powerPreference: 'high-performance'}); }
catch(e){ caixaSimples('Seu navegador não abre jogos em 3D', 'Ative a aceleração de vídeo ou tente outro navegador.'); return; }
if (toque) st.classList.add('toque');

const PI = Math.PI, TAU = PI * 2, rnd = (a, b) => a + Math.random() * (b - a), ri = n => Math.floor(Math.random() * n), pega = a => a[ri(a.length)];
const angDif = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rumo = (dx, dz) => Math.atan2(dx, dz);
const num = n => Math.floor(n).toLocaleString('pt-BR'), reais = n => (n < 0 ? '−R$ ' : 'R$ ') + num(Math.abs(n));
const V3 = criaVisual(T, toque), W = criaCidade(V3), {lim, mist, DP, HOSP, CAD} = W;
const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const cena = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, .25, 1500);
cena.add(W.grupo); const luzes = V3.luzes(renderer, cena);
const farol = new T.SpotLight('#ffe9c4', 0, 75, .52, .7, 1); cena.add(farol, farol.target);
const clarao = new T.PointLight('#ffd27a', 0, 14, 2); cena.add(clarao);
const luzSir = new T.PointLight('#ff3030', 0, 22, 2); cena.add(luzSir);

/* ---------- regras ---------- */
const PAT = [['Recruta', 0], ['Soldado', 150], ['Cabo', 450], ['3º Sargento', 900], ['2º Sargento', 1500], ['1º Sargento', 2300], ['Subtenente', 3300], ['Aspirante', 4500], ['2º Tenente', 6000], ['1º Tenente', 7800], ['Capitão', 10000], ['Major', 13000], ['Tenente-coronel', 17000], ['Coronel', 22000]];
const LIB = {taser: 1, moto: 2, espingarda: 3, banco: 4, suv: 6, fuzil: 8, camburao: 10};
const LIB_TXT = {1: 'Taser', 2: 'Moto', 3: 'Calibre 12', 4: 'Chamados de assalto a banco', 6: 'SUV tático', 8: 'Fuzil 5.56', 10: 'Camburão'};
const ARMAS = {
  cassetete: {nome: 'Cassetete', corpo: true, alc: 2.4, arco: 1.5, cd: .55, dano: 6, desc: 'Não letal: cansa e derruba quem resiste'},
  taser: {nome: 'Taser', taser: true, alc: 15, cd: 2.4, desc: 'Não letal: paralisa o suspeito na hora (recarrega sozinho)'},
  pistola: {nome: 'Pistola .40', dano: 34, alc: 70, cd: .26, pente: 15, max: 120, rec: 1.3, disp: .018, desc: '15 balas, tiro a tiro'},
  espingarda: {nome: 'Calibre 12', dano: 15, chumbo: 8, alc: 26, cd: .8, pente: 6, max: 48, rec: 2.2, disp: .075, desc: '8 chumbos por tiro, para curta distância'},
  fuzil: {nome: 'Fuzil 5.56', dano: 30, alc: 110, cd: .1, pente: 30, max: 240, rec: 2, disp: .02, auto: true, desc: 'Automático e preciso de longe'},
};
const ORDEM = ['cassetete', 'taser', 'pistola', 'espingarda', 'fuzil'];
const VEIC = {
  viatura: {nome: 'Viatura', vmax: 31, acc: 12, lug: 2, hp: 100, giro: 2.2, desc: 'Equilibrada · leva 2 presos'},
  moto: {nome: 'Moto', vmax: 38, acc: 15, lug: 0, hp: 60, giro: 2.8, desc: 'A mais rápida · não leva presos'},
  suv: {nome: 'SUV tático', vmax: 32, acc: 11, lug: 3, hp: 180, giro: 2, desc: 'Blindada · leva 3 presos'},
  camburao: {nome: 'Camburão', vmax: 26, acc: 8, lug: 6, hp: 220, giro: 1.7, desc: 'Lento e pesado · leva 6 presos'},
  civ: {vmax: 28, acc: 10, lug: 0, hp: 80, giro: 2.1},
};
const ORDEM_V = ['viatura', 'moto', 'suv', 'camburao'];
const spec = v => VEIC[v.t] || VEIC.civ;
const CRIMES = {
  furto: {nome: 'Furto', txt: 'Batedor de carteira agindo', xp: 40, din: 80, pena: 24, n: [1, 1], armas: ['nada'], fuga: 'pe', cor: .35, p: 5, perig: 0},
  vandalismo: {nome: 'Vandalismo', txt: 'Pichação e depredação', xp: 30, din: 60, pena: 12, n: [1, 2], armas: ['spray'], fuga: 'pe', cor: .5, p: 3, perig: 0},
  assalto: {nome: 'Assalto a pedestre', txt: 'Vítima sendo assaltada', xp: 70, din: 150, pena: 48, n: [1, 1], armas: ['faca', 'faca', 'pistola'], fuga: 'pe', cor: .25, p: 5, perig: 1},
  roubo_carro: {nome: 'Roubo de veículo', txt: 'Carro sendo levado', xp: 90, din: 200, pena: 48, n: [1, 1], armas: ['nada', 'pistola'], fuga: 'carro', cor: .25, p: 3, perig: 1},
  trafico: {nome: 'Tráfico de drogas', txt: 'Ponto de venda de drogas', xp: 110, din: 250, pena: 72, n: [2, 3], armas: ['nada', 'pistola', 'pistola'], fuga: 'pe', cor: .2, p: 3, perig: 2},
  loja: {nome: 'Assalto a comércio', txt: 'Assalto em andamento', xp: 140, din: 320, pena: 72, n: [1, 2], armas: ['pistola'], fuga: 'carro', cor: .15, p: 2, perig: 2},
  banco: {nome: 'Assalto a banco', txt: 'Quadrilha armada no banco', xp: 320, din: 900, pena: 120, n: [3, 3], armas: ['fuzil', 'pistola', 'fuzil'], fuga: 'carro', cor: .05, p: 1.2, perig: 3, pat: 4},
  foragido: {nome: 'Foragido', txt: 'Foragido do presídio', xp: 120, din: 300, pena: 96, n: [1, 1], armas: ['nada'], fuga: 'pe', cor: .15, p: 0, perig: 1},
};
const FLAGR = ['furto', 'assalto', 'vandalismo', 'trafico', 'roubo_carro'];
const CELAS = [0, 6, 10, 16, 24, 34], CUSTO_CELA = [0, 0, 1500, 3500, 7000, 12000];
const SEG = [0, 1, .7, .45, .25], CUSTO_SEG = [0, 0, 2000, 5000, 10000], NOME_SEG = ['', 'Básica', 'Reforçada', 'Alta', 'Máxima'];
const CUSTO_REF = [0, 1200, 4000], GUARDA = 400, SAL_GUARDA = 60, MAX_GUARDAS = 12, CAMERAS = 3000;
const COLETE = [0, .2, .35, .5], CUSTO_COL = [0, 800, 2500, 6000], NOME_COL = ['Sem colete', 'Colete nível II', 'Colete nível III', 'Colete pesado'];
const DUR_H = 15; // segundos reais por hora do jogo (um dia = 6 minutos)
const PRIM = ['Carlos', 'Diego', 'Wesley', 'Anderson', 'Marcos', 'Rafael', 'Bruno', 'Jefferson', 'Leandro', 'Thiago', 'Fábio', 'Renato', 'Igor', 'Paulo', 'Márcio', 'Rodrigo', 'Alex', 'Juliano', 'Edson', 'Cléber', 'Vagner', 'Robson'];
const APEL = ['Magrão', 'Baixinho', 'Careca', 'Juninho', 'Pezão', 'Dentinho', 'Bigode', 'Lalau', 'Tatu', 'Sapo', 'Gringo', 'Cenoura', 'Mosquito', 'Faísca', 'Paçoca', 'Formiga', 'Coruja', 'Rato', 'Fumaça', 'Pipoca', 'Tampinha', 'Ligeiro', 'Sombra', 'Cabeção'];
const nomeBandido = () => `${pega(PRIM)} “${pega(APEL)}”`;
const ROUPA = [['#c08a66', '#36607c', '#34363e', '#2a2018'], ['#7c5440', '#a23c32', '#28324a', '#141212'], ['#d8a884', '#64784a', '#4a4236', '#6a4424'], ['#9a6a4c', '#c8ae58', '#26282c', '#2e2018'], ['#cc9a76', '#dcdcd6', '#34507a', '#4a3018'], ['#5a3c2c', '#4a8c86', '#42444e', '#121010'], ['#c08a66', '#c47088', '#2a3848', '#b89a62'], ['#a47252', '#6c5490', '#54483a', '#241a14'], ['#d8a884', '#2c5c5e', '#a8987a', '#5a3216'], ['#7c5440', '#c8823c', '#28292c', '#2c2a2a']];
const ROUPA_B = [['#c89a74', '#2a2a2e', '#3a4a6a', '#1a1a1a', '#2a2a2e'], ['#8a6048', '#5a2a2a', '#2a2a2a', '#1a1a1a', '#3a3a3a'], ['#a87858', '#3a3a4a', '#4a4a3a', '#2a2018', '#1a1a1a'], ['#6a4a38', '#2a4a2a', '#2a2a3a', '#1a1a1a', '#5a2a2a'], ['#e0b890', '#4a4a4a', '#1a1a2a', '#8a5a2a', '#2a3a5a']];

/* ---------- estado salvo ---------- */
const presoNovo = (crime, perig) => ({id: 'p' + Math.random().toString(36).slice(2, 8), nome: nomeBandido(), crime, perig, pena: Math.round(CRIMES[crime].pena * rnd(.6, 1.1))});
const NOVO = () => ({v: 1, x: DP.spawn.x, z: DP.spawn.z, h: PI, hora: 8, dia: 1, xp: 0, din: 600, hp: 100, colete: 0,
  mun: {pistola: 60, espingarda: 24, fuzil: 120}, pente: {pistola: 15, espingarda: 6, fuzil: 30}, arma: 'pistola',
  veic: {t: 'viatura', x: DP.gar.x, z: DP.gar.z, h: DP.gar.h, hp: 100, pres: []}, escolta: [],
  cad: {celas: 1, guardas: 2, seg: 1, cameras: 0, refeit: 0, tensao: 22, revista: -99},
  presos: [presoNovo('furto', 0), presoNovo('assalto', 1), presoNovo('trafico', 2)], forag: [],
  st: {presos: 0, entregues: 0, mortos: 0, chamados: 0, fugas: 0, recap: 0, multas: 0, cumpridas: 0}, pat: 0});
let J = S.store.get(K + 'jogo', null); const temSalvo = !!(J && J.v === 1);
J = Object.assign(NOVO(), temSalvo ? J : {});
for (const k of ['cad', 'st', 'mun', 'pente']) J[k] = Object.assign(NOVO()[k], J[k]);
const patente = () => { let p = 0; for (let i = 0; i < PAT.length; i++) if (J.xp >= PAT[i][1]) p = i; return p; };
const temArma = id => !LIB[id] || patente() >= LIB[id];
const temVeic = t => !LIB[t] || patente() >= LIB[t];
if (!temArma(J.arma)) J.arma = 'pistola';
const horas = () => J.dia * 24 + hora;
const salario = () => 300 + patente() * 120;
const custoDia = () => J.cad.guardas * SAL_GUARDA + J.presos.length * 6 + J.cad.refeit * 60 + (J.cad.cameras ? 40 : 0);

/* ---------- estado da partida ---------- */
let modo = 'menu', iniciado = false, hora = J.hora, tempo = 0, camYaw = J.h, camPit = .12, treme = 0, avT = 0, lento = 0, meio = 0, idB = 0;
S.progresso(K + 'jogo', {jogando: () => iniciado, pausar: () => pausa(), salvar: () => salva()}); // carreira que chega da nuvem com a página aberta
let dentro = null, meu = null, mouseAtk = false, miraSeg = false, padUsado = false, correTog = false, marcaAcerto = 0, recuo = 0, alarme = 0, ultDano = -9;
let LV = 1, AV = 1, camD = 4.6, ultGiro = -9, selOc = null;
const veics = [], peds = [], bands = [], vitimas = [], ocs = [], escolta = [], patio = [], guardasM = [];
const mirDir = new T.Vector3(0, 0, 1);

/* ---------- partículas e rastros de bala ---------- */
const NP = toque ? 260 : 520, part = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({transparent: true, opacity: .95, depthWrite: false}), NP);
const NF = toque ? 50 : 110, texFum = V3.halo(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.6)'); q.addColorStop(.5, 'rgba(255,255,255,.26)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
const fums = Array.from({length: NF}, () => { const q = new T.Sprite(new T.SpriteMaterial({map: texFum, transparent: true, depthWrite: false, opacity: 0})); q.visible = false; q.t = 0; cena.add(q); return q; }); let iF = 0;
part.frustumCulled = false; cena.add(part);
const ps = Array.from({length: NP}, () => ({t: -2})), mz = new T.Matrix4(), cz = new T.Color(); let ip = 0;
for (let i = 0; i < NP; i++){ part.setMatrixAt(i, mz.makeScale(0, 0, 0)); part.setColorAt(i, cz.set('#fff')); }
function solta(x, y, z, vx, vy, vz, vida, r, c, g){ const q = ps[ip = (ip + 1) % NP]; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.t = q.d = vida; q.r = r; q.c = c; q.g = g || 0; q.br = 0; return q; }
function passoPart(dt){
  for (let i = 0; i < NP; i++){
    const q = ps[i]; if (q.t <= -1) continue; q.t -= dt;
    if (q.t <= 0){ q.t = -2; part.setMatrixAt(i, mz.makeScale(0, 0, 0)); continue; }
    q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .03 && q.g){ q.y = .03; q.vx *= .5; q.vz *= .5; q.vy = 0; }
    const k = q.t / q.d, r = q.r * (q.g ? 1 : 1.6 - k * .8); mz.makeScale(r, r, r); mz.setPosition(q.x, q.y, q.z); part.setMatrixAt(i, mz); part.setColorAt(i, cz.set(q.c).convertSRGBToLinear().multiplyScalar(q.br || .6 + k * .4));
  }
  for (const q of fums){ if (q.t <= 0) continue; q.t -= dt; if (q.t <= 0){ q.visible = false; continue; } const k = 1 - q.t / q.d; q.position.x += q.vx * dt; q.position.y += q.vy * dt; q.position.z += q.vz * dt; q.scale.setScalar(q.r * (1 + k * 2.6)); q.material.opacity = q.op * Math.min(1, k * 6) * (1 - k); }
  part.instanceMatrix.needsUpdate = true; if (part.instanceColor) part.instanceColor.needsUpdate = true;
}
function sangue(x, y, z, n){ for (let i = 0; i < n; i++) solta(x, y, z, rnd(-2.5, 2.5), rnd(.5, 4), rnd(-2.5, 2.5), rnd(.4, .8), rnd(.02, .05), i % 3 ? '#8a1010' : '#5a0808', 14); }
function faisca(x, y, z, n){ for (let i = 0; i < (n || 5); i++) solta(x, y, z, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), rnd(.15, .3), rnd(.014, .032), '#ffb84a', 12).br = 5; }
function sopro(x, y, z, vx, vy, vz, vida, r, c, op){ const q = fums[iF = (iF + 1) % NF]; q.visible = true; q.position.set(x, y, z); q.vx = vx; q.vy = vy; q.vz = vz; q.t = q.d = vida; q.r = r; q.op = op; q.material.color.set(c).convertSRGBToLinear().multiplyScalar(c === '#ff8a3a' ? 5 : .25 + luzes.dia() * .75); q.material.rotation = rnd(0, 6); q.scale.setScalar(.01); }
function fumaca(x, y, z, c){ sopro(x + rnd(-.3, .3), y, z + rnd(-.3, .3), rnd(-.3, .3), rnd(1, 2), rnd(-.3, .3), c === '#ff8a3a' ? rnd(.4, .7) : rnd(1.4, 2.4), rnd(.6, 1), c || '#5a5a5a', .8); }
function brilho(x, y, z, c){ solta(x + rnd(-.3, .3), y, z + rnd(-.3, .3), 0, rnd(.8, 1.6), 0, rnd(.5, .9), rnd(.025, .05), c || '#ffe27a').br = 3; }
const tracos = [], matTraco = new T.LineBasicMaterial({color: '#ffe7a0', transparent: true, opacity: .85}), matTaser = new T.LineBasicMaterial({color: '#7ad0ff'});
function traco(a, b, mat, dur){
  let t = tracos.find(q => q.t <= 0);
  if (!t){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(6), 3)); t = {l: new T.Line(g, matTraco), t: 0}; t.l.frustumCulled = false; cena.add(t.l); tracos.push(t); }
  const p = t.l.geometry.attributes.position; p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true; t.l.material = mat || matTraco; t.l.visible = true; t.t = dur || .05;
}

/* ---------- avisos ---------- */
function aviso(t, s, mal){ const a = $('aviso'); a.querySelector('b').textContent = t; a.querySelector('span').textContent = s || ''; a.className = 'on' + (mal ? ' mal' : ''); avT = 3.6; }
const feedEl = $('feed');
function feed(t, cor){
  const d = document.createElement('div'); d.textContent = t; if (cor) d.style.color = cor; feedEl.prepend(d);
  while (feedEl.children.length > 3) feedEl.lastChild.remove();
  setTimeout(() => d.classList.add('sai'), 4600); setTimeout(() => d.remove(), 5300);
}
function promovido(p){
  const lib = LIB_TXT[p]; aviso('Promovido a ' + PAT[p][0] + '!', (lib ? 'Liberado: ' + lib + '. ' : '') + 'Salário agora ' + reais(salario()) + ' por dia'); S.sfx('oneup'); fx.vibrar([30, 40, 30]);
}
function ganhaXP(n){
  J.xp = Math.max(0, Math.round(J.xp + n)); const p = patente();
  if (p > J.pat){ J.pat = p; promovido(p); }
  else if (p < J.pat){ J.pat = p; aviso('Rebaixado', 'Agora você é ' + PAT[p][0], true); S.sfx('lose'); if (!temArma(J.arma)) trocaArma('pistola'); }
  const r = S.store.get(K + 'recorde', 0); if (J.xp > r) S.store.set(K + 'recorde', J.xp);
}

/* ---------- veículos ---------- */
function novoVeic(t, x, z, h, o = {}){
  const modelo = t === 'civ' ? (o.modelo || pega(['carro', 'carro', 'hatch', 'hatch', 'pickup', 'van'])) : t;
  const m = W.veiculo(modelo, o.cor); m.g.position.set(x, 0, z); m.g.rotation.y = h; cena.add(m.g);
  const v = {t, modelo, x, z, h, v: 0, m, L: m.L, W: m.W, hp: o.hp != null ? o.hp : spec({t}).hp, ia: o.ia || null, pres: [], ocup: [], sir: false, quebrado: false, batido: 0, espera: 0, preso: 0, re: 0, de: null, para: null, prox: null, vAlvo: rnd(9.5, 13), lixo: false};
  veics.push(v); if (v.hp <= 0) quebra(v, true); return v;
}
function tiraVeic(v){ cena.remove(v.m.g); const i = veics.indexOf(v); if (i >= 0) veics.splice(i, 1); }
const ehPol = v => !!VEIC[v.t] && v.t !== 'civ';
function quebra(v, quieto){
  if (v.quebrado) return; v.quebrado = true; v.hp = 0; v.sir = false;
  v.m.queima();
  if (!quieto){ S.sfx('boom', .7); treme = Math.max(treme, dist(v, pos()) < 20 ? .3 : 0); for (let i = 0; i < 14; i++) fumaca(v.x, 1.2, v.z, i % 2 ? '#3a3a3a' : '#ff8a3a'); }
  if (v === meu) feed('Sua viatura foi destruída. Pegue outra na delegacia ou peça reserva no menu', '#ffb0a0');
  for (const b of v.pres.slice()) desembarca(b, v);
  if (v.ia === 'fuga') saiCarro(v);
}
function danoVeic(v, d){ if (v.quebrado || d <= 0) return; v.hp -= d; if (v.hp <= 0) quebra(v); }
function circs(v){ const fx2 = Math.sin(v.h), fz = Math.cos(v.h), a = v.L * .27, r = v.W * .5 + .05; return [[v.x + fx2 * a, v.z + fz * a, r], [v.x - fx2 * a, v.z - fz * a, r]]; }
const filtroCarro = s => s.tipo !== 'poste';
const tmpC = {x: 0, z: 0};
/* física simples de carro: acel −1..1, ster −1..1 (positivo = direita), freio de mão */
function dirige(c, acel, ster, freio, dt){
  const E = spec(c), vmax = E.vmax * (c.hp < 30 ? .65 : 1);
  if (c.quebrado){ acel = 0; freio = true; }
  if (acel > 0){ if (c.v < 0) c.v += 26 * acel * dt; else c.v += E.acc * acel * Math.max(0, 1 - c.v / vmax) * 1.7 * dt; }
  else if (acel < 0){ if (c.v > .5) c.v -= 24 * -acel * dt; else c.v = Math.max(-10, c.v - 8 * -acel * dt); }
  else c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 2.5 * dt);
  if (freio) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 15 * dt);
  const av = Math.abs(c.v), k = lim(av / 5, 0, 1) * (1 - .45 * lim(av / E.vmax, 0, 1)) * (freio ? 1.45 : 1);
  c.giroV = mist(c.giroV || 0, ster, Math.min(1, dt * 8));
  c.h -= c.giroV * E.giro * k * Math.sign(c.v) * dt;
  c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt;
  // colisão com a cidade (dois círculos: frente e traseira)
  const fx2 = Math.sin(c.h), fz = Math.cos(c.h), a = c.L * .27, r = c.W * .5 + .08; let imp = 0;
  for (const s of [1, -1]){
    tmpC.x = c.x + fx2 * a * s; tmpC.z = c.z + fz * a * s; const ox = tmpC.x, oz = tmpC.z;
    if (W.empurra(tmpC, r, filtroCarro)){
      c.x += tmpC.x - ox; c.z += tmpC.z - oz;
      const vx = fx2 * c.v, vz = fz * c.v, vn = vx * tmpC.nx + vz * tmpC.nz;
      if (vn < 0){ imp = Math.max(imp, -vn); const nx = vx - tmpC.nx * vn * 1.2, nz = vz - tmpC.nz * vn * 1.2; c.v = nx * fx2 + nz * fz; }
    }
  }
  if (Math.abs(c.x) > W.LIM || Math.abs(c.z) > W.LIM){ c.x = lim(c.x, -W.LIM, W.LIM); c.z = lim(c.z, -W.LIM, W.LIM); c.v *= .5; }
  if (imp > 7){ danoVeic(c, (imp - 7) * 2.2); faisca(c.x + fx2 * c.L / 2, .8, c.z + fz * c.L / 2, 6); if (c === dentro){ S.sfx('break', lim(imp / 20, .3, 1)); treme = Math.max(treme, lim(imp / 60, .05, .3)); fx.vibrar(30); } }
  return imp;
}
function dirigeEu(c, dt){
  let a = 0, s = 0;
  if (tecla.KeyW || tecla.ArrowUp) a += 1; if (tecla.KeyS || tecla.ArrowDown) a -= 1; if (tecla.KeyD || tecla.ArrowRight) s += 1; if (tecla.KeyA || tecla.ArrowLeft) s -= 1;
  a += -joy.y + pad.gas - pad.re - (pad.gas || pad.re ? 0 : pad.y); s += joy.x + pad.x;
  dirige(c, lim(a, -1, 1), lim(s, -1, 1), !!(tecla.Space || tb.tC || pad.freio), dt);
}
/* trânsito: carros civis seguem as faixas de cruzamento em cruzamento */
function iaCiv(v, dt){
  if (v.batido > 0){ v.batido -= dt; v.v *= Math.pow(.04, dt); v.x += Math.sin(v.h) * v.v * dt; v.z += Math.cos(v.h) * v.v * dt; return; }
  const dx = (v.para.x - v.de.x) / W.BL, dz = (v.para.z - v.de.z) / W.BL, tx = v.para.x - dz * 3.5, tz = v.para.z + dx * 3.5;
  if (Math.hypot(tx - v.x, tz - v.z) < 5){
    const op = W.vizinhos(v.para).filter(n => !(n.i === v.de.i && n.j === v.de.j)); v.de = v.para; v.para = pega(op.length ? op : W.vizinhos(v.para));
  }
  let alvo = v.vAlvo; if (!livreFrente(v)){ alvo = 0; v.espera += dt; } else if (v.v > 2) v.espera = 0;
  const pol = dentro && dentro.sir ? dentro : null;
  if (pol && dist(pol, v) < 35){ const rx = pol.x - v.x, rz = pol.z - v.z; if (rx * Math.sin(v.h) + rz * Math.cos(v.h) < 0) alvo = Math.min(alvo, 3); }
  v.v += lim(alvo - v.v, -14 * dt, 5 * dt);
  const ang = angDif(rumo(tx - v.x, tz - v.z), v.h), max = 1.7 * Math.min(1, v.v / 4) * dt; v.h += lim(ang, -max, max);
  v.x += Math.sin(v.h) * v.v * dt; v.z += Math.cos(v.h) * v.v * dt;
}
function livreFrente(v){
  const fx2 = Math.sin(v.h), fz = Math.cos(v.h), alc = 7 + v.v * .7;
  const testa = (x, z) => { const dx = x - v.x, dz = z - v.z, f = dx * fx2 + dz * fz; if (f < 1 || f > alc) return false; return Math.abs(dx * fz - dz * fx2) < 2.4; };
  if (!dentro && testa(eu.x, eu.z)) return false;
  for (const o of veics){ if (o === v || Math.abs(o.x - v.x) > 30 || Math.abs(o.z - v.z) > 30) continue; if (o.ia === 'civ' && v.espera > 4) continue; if (testa(o.x, o.z)) return false; }
  for (const b of bands) if (b.est !== 'carro' && b.est !== 'viatura' && Math.abs(b.x - v.x) < 14 && Math.abs(b.z - v.z) < 14 && testa(b.x, b.z)) return false;
  return true;
}
/* carro em fuga: escolhe cruzamentos longe de você e corre */
function iaFuga(c, dt){
  if (c.espera > 0){ c.espera -= dt; const falta = c.ocup.length && c.oc && c.oc.bands.some(b => b.est === 'pro_carro' && dist(b, c) < 18); if (falta && c.espera > -2){ dirige(c, 0, 0, true, dt); return; } }
  if (!c.para){ c.de = null; c.para = W.noPerto(c.x, c.z); c.prox = null; }
  const tx = c.para.x, tz = c.para.z, d = Math.hypot(tx - c.x, tz - c.z);
  if (d < 26 && !c.prox){
    let mel = null, ms = -1e9; const p = pos();
    for (const n of W.vizinhos(c.para)){ if (c.de && n.i === c.de.i && n.j === c.de.j) continue; const sc = Math.hypot(n.x - p.x, n.z - p.z) + rnd(0, 70); if (sc > ms){ ms = sc; mel = n; } }
    c.prox = mel || c.de;
  }
  if (d < 7 && c.prox){ c.de = c.para; c.para = c.prox; c.prox = null; }
  let curva = 0; if (c.prox && c.de){ const a1 = rumo(c.para.x - c.de.x, c.para.z - c.de.z), a2 = rumo(c.prox.x - c.para.x, c.prox.z - c.para.z); curva = Math.abs(angDif(a1, a2)); }
  const ang = angDif(rumo(tx - c.x, tz - c.z), c.h);
  let vd = (c.oc && c.oc.tipo === 'banco' ? 25 : 22) * (1 - Math.min(.7, Math.abs(ang) * .8)); if (curva > .5 && d < 30) vd = Math.min(vd, 11);
  if (c.re > 0){ c.re -= dt; dirige(c, -1, lim(ang * 2, -1, 1), false, dt); return; }
  dirige(c, c.v < vd ? 1 : -.35, lim(-ang * 2.4, -1, 1), false, dt);
  if (Math.abs(c.v) < 1.5){ c.preso += dt; if (c.preso > 1.6){ c.preso = 0; c.re = 1.1; c.travado = (c.travado || 0) + 1; if (c.travado > 4) saiCarro(c); } } else { c.preso = 0; if (Math.abs(c.v) > 8) c.travado = 0; }
}
function passoVeics(dt){
  for (const v of veics.slice()){
    if (v === dentro && modo === 'jogo') dirigeEu(v, dt);
    else if (v.ia === 'civ') iaCiv(v, dt);
    else if (v.ia === 'fuga') iaFuga(v, dt);
    else if (Math.abs(v.v) > .05) dirige(v, 0, 0, true, dt);
    const ac = dt > 0 ? (v.v - (v.vAnt || 0)) / dt : 0, freia = v.v > 1 && ac < -4.5 || (v === dentro && v.v < .5 && Math.abs(v.v) < 1), sobe = W.naRua(v.x, v.z) ? .02 : .13; v.vAnt = v.v; v.acS = mist(v.acS || 0, lim(ac, -16, 12), Math.min(1, dt * 6)); v.alt = mist(v.alt == null ? sobe : v.alt, sobe, Math.min(1, dt * 14));
    const dh = angDif(v.h, v.hAnt == null ? v.h : v.hAnt); v.hAnt = v.h; if (v.ia === 'civ') v.giroV = mist(v.giroV || 0, dt > 0 ? lim(-dh / dt * .9, -1, 1) : 0, Math.min(1, dt * 6));
    v.m.g.position.set(v.x, v.alt, v.z); v.m.g.rotation.y = v.h;
    v.m.corpo.rotation.z = lim((v.giroV || 0) * Math.abs(v.v) * .004, -.06, .06) * (v.modelo === 'moto' ? -6 : 1); v.m.corpo.rotation.x = v.modelo === 'moto' ? 0 : -v.acS * .0024;
    v.freioT = freia ? .15 : (v.freioT || 0) - dt; v.m.anda(v.v, v.giroV || 0, dt, noiteAgora && !v.quebrado && (v === dentro || v.ia) && Math.abs(v.x - cam.position.x) + Math.abs(v.z - cam.position.z) < 170, v.freioT > 0 && !v.quebrado);
    if (v === dentro && Math.abs(v.v) > 9 && (tecla.Space || tb.tC || pad.freio) && Math.random() < dt * 40) for (const q of [-1, 1]) sopro(v.x - Math.sin(v.h) * v.L * .3 + Math.cos(v.h) * q * .8, .25, v.z - Math.cos(v.h) * v.L * .3 - Math.sin(v.h) * q * .8, rnd(-.5, .5), rnd(.3, .8), rnd(-.5, .5), rnd(.6, 1), .5, '#c8c8c8', .4);
    if (v.hp < 35 && Math.random() < dt * (v.quebrado ? 8 : 4)) fumaca(v.x + Math.sin(v.h) * v.L * .35, 1.2, v.z + Math.cos(v.h) * v.L * .35, v.quebrado && Math.random() < .3 ? '#ff8a3a' : '#4a4a4a');
    if (v.m.sir){ const on = v.sir && Math.floor(tempo * 7) % 2 === 0, on2 = v.sir && !on; if (on) v.m.sir[0].material.color.setRGB(9, .35, .25); else v.m.sir[0].material.color.setRGB(.16, .015, .015); if (on2) v.m.sir[1].material.color.setRGB(.4, 1.1, 11); else v.m.sir[1].material.color.setRGB(.012, .03, .16); }
    if (v.ia === 'civ' && dist(v, pos()) > 270) tiraVeic(v);
    else if (v.lixo && !v.ocup.length && !v.pres.length && dist(v, pos()) > 200) tiraVeic(v);
  }
}
function colide(a, b){
  if (Math.abs(a.x - b.x) > 7 || Math.abs(a.z - b.z) > 7) return;
  let pen = 0, nx = 0, nz = 0;
  for (const p of circs(a)) for (const q of circs(b)){ const dx = p[0] - q[0], dz = p[1] - q[1], d = Math.hypot(dx, dz), m = p[2] + q[2]; if (d < m && d > 1e-4 && m - d > pen){ pen = m - d; nx = dx / d; nz = dz / d; } }
  if (!pen) return;
  const pa = b.quebrado || (b.ia == null && Math.abs(b.v) < .5 && b !== dentro) ? .8 : .5;
  a.x += nx * pen * pa; a.z += nz * pen * pa; b.x -= nx * pen * (1 - pa); b.z -= nz * pen * (1 - pa);
  const rel = (Math.sin(a.h) * a.v - Math.sin(b.h) * b.v) * nx + (Math.cos(a.h) * a.v - Math.cos(b.h) * b.v) * nz;
  if (rel >= 0) return;
  const imp = -rel; a.v *= .55; b.v *= .55; if (a.ia === 'civ') a.batido = 2.5; if (b.ia === 'civ') b.batido = 2.5;
  if (imp > 5){
    danoVeic(a, (imp - 5) * (b.t === 'suv' || b.t === 'camburao' ? 3 : 2)); danoVeic(b, (imp - 5) * (a.t === 'suv' || a.t === 'camburao' ? 3 : 2));
    faisca((a.x + b.x) / 2, .9, (a.z + b.z) / 2, 8);
    if (a === dentro || b === dentro){ S.sfx('break', lim(imp / 20, .3, 1)); treme = Math.max(treme, lim(imp / 50, .08, .35)); fx.vibrar(40); }
  } else if (a === dentro || b === dentro) S.sfx('thud', .4);
}
function passoColisoes(){
  for (let i = 0; i < veics.length; i++){ const a = veics[i]; for (let j = i + 1; j < veics.length; j++){ const b = veics[j]; if (a.ia === 'civ' && b.ia === 'civ') continue; colide(a, b); } }
}
/* atropelamentos e gente empurrada pelos carros */
function passoAtropelo(){
  for (const v of veics){
    const av = Math.abs(v.v); if (av < 3.5) continue;
    for (const [x, z, r] of circs(v)){
      for (const p of peds){ if (p.est === 'caido' || Math.abs(p.x - x) > 2.5 || Math.abs(p.z - z) > 2.5) continue; if (Math.hypot(p.x - x, p.z - z) < r + .35) derrubaPed(p, v); }
      for (const b of bands){ if (!peNoChao(b) || b.est === 'morto' || Math.abs(b.x - x) > 2.5 || Math.abs(b.z - z) > 2.5) continue; if (Math.hypot(b.x - x, b.z - z) < r + .35) atropelaBand(b, v); }
      if (!dentro && !eu.morto && Math.hypot(eu.x - x, eu.z - z) < r + .38 && v.ia){ feri(av * 1.6); const d = Math.hypot(eu.x - x, eu.z - z) || 1; eu.x += (eu.x - x) / d * 1.5; eu.z += (eu.z - z) / d * 1.5; v.v *= .6; S.sfx('thud'); }
    }
  }
}
function derrubaPed(p, v){
  p.est = 'caido'; p.t = 5; S.sfx('thud', .6);
  if (v === dentro && Math.abs(v.v) > 13){ ganhaXP(-60); J.din -= 300; J.st.multas++; aviso('Atropelamento!', 'Você atropelou um pedestre: −60 pontos e multa de R$ 300', true); S.sfx('error'); }
}
function atropelaBand(b, v){
  b.atord = Math.max(b.atord, 3); b.resist -= 70; alerta(b); S.sfx('thud'); sangue(b.x, 1, b.z, 6);
  if (v === dentro && Math.abs(v.v) > 16) feriBand(b, Math.abs(v.v) * 2.4, false); else if (v === dentro) feed('Suspeito derrubado pela viatura');
}
function empurraCarros(o, r){
  for (const v of veics){ if (Math.abs(v.x - o.x) > 4 || Math.abs(v.z - o.z) > 4) continue; for (const [x, z, rr] of circs(v)){ const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz), m = r + rr; if (d < m && d > 1e-4){ o.x += dx / d * (m - d); o.z += dz / d * (m - d); } } }
}

/* ---------- trânsito e pedestres ---------- */
const NCIV = toque ? 14 : 22, NPED = toque ? 22 : 34;
function novoCiv(longe){
  const p = pos(), n0 = W.noPerto(p.x, p.z);
  for (let k = 0; k < 8; k++){
    const n = W.no(lim(n0.i + ri(7) - 3, 0, 8), lim(n0.j + ri(7) - 3, 0, 8)), m = pega(W.vizinhos(n)), t = rnd(.2, .8);
    const dx = (m.x - n.x) / W.BL, dz = (m.z - n.z) / W.BL, x = mist(n.x, m.x, t) - dz * 3.5, z = mist(n.z, m.z, t) + dx * 3.5;
    const d = Math.hypot(x - p.x, z - p.z); if (d < (longe ? 90 : 25) || d > 240) continue;
    if (veics.some(o => Math.abs(o.x - x) < 9 && Math.abs(o.z - z) < 9)) continue;
    const v = novoVeic('civ', x, z, rumo(dx, dz), {ia: 'civ'}); v.de = n; v.para = m; v.v = v.vAlvo; return v;
  }
  return null;
}
function novoPed(longe){
  const p = pos(), [bi0, bj0] = W.blocoDe(p.x, p.z);
  for (let k = 0; k < 8; k++){
    const bi = lim(bi0 + ri(5) - 2, 0, 7), bj = lim(bj0 + ri(5) - 2, 0, 7), tipo = W.ESP[bi + ',' + bj];
    if (tipo === 'cadeia') continue;
    const s = rnd(0, 8 * W.PR), q = W.calcada(bi, bj, s), d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < (longe ? 45 : 12) || d > 170) continue;
    const r = pega(ROUPA), P = W.pessoa({pele: r[0], camisa: r[1], calca: r[2], cabelo: r[3], fem: Math.random() < .48 ? 1 : 0, sapato: '#2a2420', chapeu: Math.random() < .2 ? 'bone' : null, chapeuCor: pega(['#c83a3a', '#2a2a2a', '#3a6ac8', '#e8e8e8'])});
    cena.add(P.g);
    const o = {bi, bj, s, dir: Math.random() < .5 ? 1 : -1, v: rnd(1.1, 1.6), x: q.x, z: q.z, h: q.h, vel: 0, fase: rnd(0, 6), est: 'anda', t: 0, P};
    peds.push(o); return o;
  }
  return null;
}
function tiraPed(p){ cena.remove(p.P.g); const i = peds.indexOf(p); if (i >= 0) peds.splice(i, 1); }
let povoaT = 0;
function povoa(dt, tudo){
  povoaT -= dt; if (povoaT > 0 && !tudo) return; povoaT = .4;
  let n = 0; for (const v of veics) if (v.ia === 'civ') n++;
  for (let k = 0; k < (tudo ? NCIV : 2) && n < NCIV; k++) if (novoCiv(!tudo)) n++;
  for (let k = 0; k < (tudo ? NPED : 2) && peds.length < NPED; k++) novoPed(!tudo);
}
function passoPeds(dt){
  const p0 = pos();
  for (const p of peds.slice()){
    if (dist(p, p0) > 185){ tiraPed(p); continue; }
    if (p.est === 'caido'){ p.t -= dt; if (p.t <= 0 && !p.morto) p.est = 'anda'; p.vel = 0; anima(p.P, p, dt, p.morto ? 'morto' : 'caido'); continue; }
    if (p.est === 'foge'){ p.t -= dt; if (p.t <= 0) p.est = 'anda'; }
    const vel = p.est === 'foge' ? 4.8 : p.v; p.s += p.dir * vel * dt;
    const q = W.calcada(p.bi, p.bj, p.s); p.x = q.x; p.z = q.z; p.h = p.dir > 0 ? q.h : q.h + PI; p.vel = vel;
    if (!dentro && Math.abs(p.x - eu.x) < .7 && Math.abs(p.z - eu.z) < .7) p.dir = -p.dir;
    anima(p.P, p, dt, p.est === 'foge' ? 'medo' : 'anda');
  }
}
function barulho(x, z, r){
  for (const p of peds) if (p.est !== 'caido' && Math.abs(p.x - x) < r && Math.abs(p.z - z) < r){ if (p.est !== 'foge'){ p.dir = Math.random() < .5 ? 1 : -1; } p.est = 'foge'; p.t = rnd(6, 10); }
  for (const b of bands) if (!b.alerta && peNoChao(b) && Math.hypot(b.x - x, b.z - z) < r * .8) alerta(b);
}

/* ---------- você ---------- */
const eu = {x: J.x, z: J.z, h: J.h, v: 0, fase: 0, atq: 0, atqDur: 1, atqFeito: true, cd: 0, rec: 0, mira: false, foco: 0, morto: false, pose: 0};
const FARDA = {pele: '#c08a66', camisa: '#4c6078', calca: '#232c3a', cabelo: '#241a14', sapato: '#101012', chapeu: 'quepe', chapeuCor: '#1a2844', cinto: '#141416', farda: 1, costas: 'POLÍCIA'};
let P = null, armaM = null;
function montaEu(){ if (P) cena.remove(P.g); P = W.pessoa(Object.assign({}, FARDA, J.colete ? {colete: '#2a2e34'} : {})); cena.add(P.g); armaM = null; poeArma(); }
function poeArma(){ if (armaM) P.mao.remove(armaM); armaM = W.arma(J.arma); if (armaM) P.mao.add(armaM); }
const pos = () => dentro || eu;
const filtroEu = s => true;
function trocaArma(id){
  if (!temArma(id) || J.arma === id) return;
  eu.atq = 0; eu.atqFeito = true; J.arma = id; eu.rec = 0; eu.cd = .25; poeArma(); S.sfx('reload', .4);
}
function slotArma(i){ const id = ORDEM[i]; if (!id) return; if (!temArma(id)){ S.toast(`${ARMAS[id].nome}: liberado ao chegar a ${PAT[LIB[id]][0]}`, 1600); return; } trocaArma(id); }
function proxArma(d){ const tenho = ORDEM.filter(temArma); trocaArma(tenho[(tenho.indexOf(J.arma) + (d || 1) + tenho.length) % tenho.length]); }
function feri(d){
  if (eu.morto || modo !== 'jogo') return;
  d *= 1 - COLETE[J.colete]; J.hp -= d; ultDano = tempo;
  $('dor').style.opacity = Math.min(1, +$('dor').style.opacity + d / 25); S.sfx('hurt', .6); fx.vibrar(25);
  if (J.hp <= 0) morre();
}

/* ---------- combate ---------- */
const tmpA = new T.Vector3(), tmpB = new T.Vector3(), rd = new T.Vector3(), dirBase = new T.Vector3(), boca = new T.Vector3(), impacto = new T.Vector3();
function ataca(){
  if (modo !== 'jogo' || eu.morto || dentro) return;
  const A = ARMAS[J.arma];
  if (eu.cd > 0 || eu.rec > 0 || eu.atq > 0) return;
  if (A.corpo){ eu.atq = eu.atqDur = A.cd; eu.cd = A.cd; eu.atqFeito = false; eu.foco = .6; S.sfx('whoosh', .35); return; }
  if (A.taser){ eu.cd = A.cd; eu.foco = .8; disparo(A, true); return; }
  const p = J.pente[J.arma] || 0;
  if (p <= 0){ if (J.mun[J.arma] >= 1) recarrega(); else { eu.cd = .3; S.sfx('tick'); S.toast('Sem munição: reabasteça no arsenal da delegacia', 1600); } return; }
  J.pente[J.arma] = p - 1; eu.cd = A.cd; eu.foco = .9; disparo(A, false);
}
function esfera(o, d, cx, cy, cz2, r){ const lx = cx - o.x, ly = cy - o.y, lz = cz2 - o.z, tca = lx * d.x + ly * d.y + lz * d.z; if (tca < 0) return -1; const d2 = lx * lx + ly * ly + lz * lz - tca * tca; if (d2 > r * r) return -1; return tca - Math.sqrt(r * r - d2); }
const filtroTiro = s => s.tipo !== 'poste' && s.tipo !== 'lago' && s.tipo !== 'bomba';
const peNoChao = b => b.est !== 'carro' && b.est !== 'viatura' && b.est !== 'entregue';
function disparo(A, taser){
  const o = cam.position, n = A.chumbo || 1, disp = (A.disp || .008) * (eu.mira ? .35 : 1) * (eu.v > 5 ? 1.6 : 1);
  const base = dirBase.copy(mirDir);
  if (toque || padUsado){ // ajuda na mira no toque e no controle
    let mel = .22, alvo = null;
    for (const b of bands){ if (!peNoChao(b) || b.est === 'morto' || b.est === 'algemado' || b.est === 'rendido') continue; tmpA.set(b.x, 1.1, b.z).sub(o); const d = tmpA.length(); if (d > A.alc + camD) continue; const a = tmpA.normalize().angleTo(mirDir); if (a < mel){ mel = a; alvo = b; } }
    if (alvo) base.set(alvo.x, 1.15, alvo.z).sub(o).normalize();
  }
  P.mao.getWorldPosition(boca); boca.addScaledVector(base, .5);
  for (let i = 0; i < n; i++){
    rd.copy(base); rd.x += rnd(-disp, disp); rd.y += rnd(-disp, disp) * .7; rd.z += rnd(-disp, disp); rd.normalize();
    const d0 = camD * .8, max = A.alc + camD;
    let tg = d0 + W.raio(o.x + rd.x * d0, o.y + rd.y * d0, o.z + rd.z * d0, rd.x, rd.y, rd.z, max, filtroTiro), alvo = null, tipo = '', cab = false;
    if (rd.y < -1e-3){ const tc = -o.y / rd.y; if (tc < tg) tg = tc; }
    const testaPessoa = (q, t0) => {
      let t = esfera(o, rd, q.x, 1.6, q.z, .23); if (t > d0 - .5 && t < tg){ tg = t; alvo = q; tipo = t0; cab = true; }
      t = esfera(o, rd, q.x, 1.05, q.z, .42); if (t > d0 - .5 && t < tg){ tg = t; alvo = q; tipo = t0; cab = false; }
      t = esfera(o, rd, q.x, .45, q.z, .3); if (t > d0 - .5 && t < tg){ tg = t; alvo = q; tipo = t0; cab = false; }
    };
    for (const b of bands){ if (!peNoChao(b) || b.est === 'morto' || Math.abs(b.x - eu.x) > max + 4 || Math.abs(b.z - eu.z) > max + 4) continue; if (b.atord > 0 || b.est === 'rendido'){ const t = esfera(o, rd, b.x, .5, b.z, .6); if (t > d0 - .5 && t < tg){ tg = t; alvo = b; tipo = 'b'; } continue; } testaPessoa(b, 'b'); }
    for (const p of peds){ if (p.est === 'caido' || Math.abs(p.x - eu.x) > max + 4 || Math.abs(p.z - eu.z) > max + 4) continue; testaPessoa(p, 'p'); }
    for (const p of vitimas){ if (Math.abs(p.x - eu.x) > max + 4 || Math.abs(p.z - eu.z) > max + 4) continue; testaPessoa(p, 'p'); }
    if (!taser) for (const v of veics){ if (Math.abs(v.x - eu.x) > max + 6 || Math.abs(v.z - eu.z) > max + 6) continue; for (const [x, z, r] of circs(v)){ const t = esfera(o, rd, x, .9, z, r * 1.1); if (t > d0 - .5 && t < tg){ tg = t; alvo = v; tipo = 'v'; } } }
    impacto.set(o.x + rd.x * tg, o.y + rd.y * tg, o.z + rd.z * tg);
    if (taser){
      const lt = A.alc + camD; if (tg > lt){ impacto.set(o.x + rd.x * lt, o.y + rd.y * lt, o.z + rd.z * lt); alvo = null; }
      traco(boca, impacto, matTaser, .35); tmpB.copy(boca); tmpB.y += .06; traco(tmpB, impacto, matTaser, .35);
      if (alvo && tipo === 'b'){ alvo.atord = 4.5; alvo.resist = 0; alerta(alvo); S.sfx('zap', .8); marcaAcerto = .25; for (let k = 0; k < 6; k++) brilho(alvo.x, 1.2, alvo.z, '#7ad0ff'); feed('Taser! ' + alvo.nome + ' paralisado', '#9fd8ff'); }
      else if (alvo && tipo === 'p'){ alvo.est = 'caido'; alvo.t = 5; S.sfx('zap'); ganhaXP(-30); aviso('Taser num inocente', '−30 pontos', true); }
      else S.sfx('zap', .4);
      continue;
    }
    if (alvo && tipo === 'b') feriBand(alvo, A.dano * (cab ? 2 : 1) * rnd(.9, 1.1), true, cab);
    else if (alvo && tipo === 'p') feriPed(alvo);
    else if (alvo && tipo === 'v'){ danoVeic(alvo, A.dano * .25); faisca(impacto.x, impacto.y, impacto.z, 3); if (alvo.ia === 'fuga' && alvo.ocup.length && Math.random() < .12) feriBand(alvo.ocup[0], A.dano, true); if (alvo.ia === 'civ'){ alvo.batido = 1.5; } }
    else if (tg < d0 + max - .1) faisca(impacto.x, impacto.y, impacto.z);
    if (i < 3) traco(boca, impacto);
  }
  if (taser) return;
  S.sfx('shot', A.chumbo ? 1 : A.auto ? .6 : .75); clarao.position.copy(boca); clarao.intensity = 7; sopro(boca.x, boca.y, boca.z, rd.x * 2, .5, rd.z * 2, .5, .18, '#b8b8b8', .5); solta(boca.x, boca.y, boca.z, 0, 0, 0, .045, .07, '#ffd890').br = 14; recuo = A.chumbo ? .5 : .22;
  treme = Math.max(treme, A.chumbo ? .14 : .05); fx.vibrar(A.chumbo ? 40 : 15); barulho(eu.x, eu.z, 45);
}
function feriBand(b, dano, letal, cab){
  if (b.est === 'morto') return;
  b.hp -= dano; sangue(b.x, cab ? 1.6 : 1.1, b.z, cab ? 10 : 6); marcaAcerto = .25; S.sfx(cab ? 'head' : 'hit');
  if (!b.alerta) alerta(b);
  if (b.hp <= 0){ mataBand(b); return; }
  if (b.hp < 50 && ['foge', 'combate', 'pro_carro', 'crime', 'escondido', 'fugindo'].includes(b.est) && Math.random() < .55) rende(b);
}
function feriPed(p){
  if (p.morto) return; p.morto = true; p.est = 'caido'; sangue(p.x, 1.1, p.z, 10);
  ganhaXP(-150); J.din -= 800; J.st.multas++; aviso('Civil atingido!', 'A Corregedoria vai investigar: −150 pontos e multa de R$ 800', true); S.sfx('lose');
  const i = vitimas.indexOf(p); if (i >= 0){ cena.remove(p.P.g); vitimas.splice(i, 1); }
}
function golpe(){
  const A = ARMAS[J.arma]; let n = 0;
  for (const b of bands){
    if (!peNoChao(b) || b.est === 'morto' || b.est === 'algemado') continue; const d = dist(b, eu); if (d > A.alc) continue;
    if (Math.abs(angDif(rumo(b.x - eu.x, b.z - eu.z), eu.h)) > A.arco / 2 && d > .9) continue;
    b.resist -= 45; b.hp -= A.dano; b.atord = Math.max(b.atord, 1.1); alerta(b); n++; sangue(b.x, 1.3, b.z, 2);
    if (b.hp <= 0) mataBand(b);
  }
  for (const p of peds){ if (p.est === 'caido') continue; const d = dist(p, eu); if (d > A.alc || Math.abs(angDif(rumo(p.x - eu.x, p.z - eu.z), eu.h)) > A.arco / 2) continue; p.est = 'caido'; p.t = 4; n++; ganhaXP(-30); aviso('Agressão a civil', '−30 pontos', true); }
  if (n){ S.sfx('capture'); treme = Math.max(treme, .1); fx.vibrar(25); }
}
function recarrega(){
  const A = ARMAS[J.arma]; if (!A.pente || eu.rec > 0 || modo !== 'jogo' || dentro) return;
  if ((J.pente[J.arma] || 0) >= A.pente) return; if (J.mun[J.arma] < 1){ S.toast('Sem munição de reserva', 1200); return; }
  eu.rec = A.rec; S.sfx('reload');
}
function fimRecarga(){ const A = ARMAS[J.arma]; if (!A.pente) return; const p = J.pente[J.arma] || 0, n = Math.min(A.pente - p, Math.floor(J.mun[J.arma])); J.pente[J.arma] = p + n; J.mun[J.arma] -= n; }

/* ---------- bandidos ---------- */
function poeArmaBand(b){ if (b.armaM){ b.P.mao.remove(b.armaM); b.armaM = null; } if (b.arma !== 'nada'){ b.armaM = W.arma(b.arma); if (b.armaM) b.P.mao.add(b.armaM); } }
function novoBand(o){
  const r = pega(ROUPA_B), fg = !!o.forag;
  const P2 = W.pessoa({pele: r[0], camisa: fg ? '#e8782a' : r[1], calca: fg ? '#e8782a' : r[2], cabelo: r[3], sapato: '#1a1a1a', chapeu: fg ? null : pega(['capuz', 'bone', 'touca', null]), chapeuCor: r[4], mascara: o.crime === 'banco' ? '#1a1a1a' : null});
  cena.add(P2.g);
  const b = {id: 'b' + (++idB), nome: o.nome || nomeBandido(), crime: o.crime, arma: o.arma || 'nada', x: o.x, z: o.z, h: o.h != null ? o.h : rnd(0, TAU), v: 0, fase: rnd(0, 6),
    est: o.est || 'crime', hp: 100, resist: 100, P: P2, oc: o.oc || null, alerta: false, atord: 0, cd: rnd(.6, 1.4), cansa: 0, atirou: false, forag: o.forag || null,
    perig: o.perig != null ? o.perig : CRIMES[o.crime].perig, mult: 1, lado: 1, ladoT: 0, pT: rnd(0, .3), no: null, de: null, carro: null, carroFuga: null, rendT: 0, longeT: 0, combT: 0, rajada: 0};
  poeArmaBand(b); bands.push(b); return b;
}
function removeBand(b){
  cena.remove(b.P.g); let i = bands.indexOf(b); if (i >= 0) bands.splice(i, 1);
  i = escolta.indexOf(b); if (i >= 0) escolta.splice(i, 1);
  if (b.carro){ i = b.carro.pres.indexOf(b); if (i >= 0) b.carro.pres.splice(i, 1); i = b.carro.ocup.indexOf(b); if (i >= 0) b.carro.ocup.splice(i, 1); }
}
const armado = b => b.arma === 'pistola' || b.arma === 'fuzil';
function alerta(b){
  if (b.alerta || !peNoChao(b) || ['rendido', 'algemado', 'morto'].includes(b.est)) return;
  b.alerta = true; const oc = b.oc;
  if (oc){ if (oc.estado === 'aberta') oc.estado = 'andamento'; if (!oc.visivel) veFlagrante(oc); for (const q of oc.bands) if (q !== b && !q.alerta && peNoChao(q)) setTimeout(() => alerta(q), rnd(100, 700)); for (const v of vitimas) if (v.oc === oc) v.solta = true; }
  if (armado(b) && Math.random() < (b.crime === 'banco' ? .95 : b.forag ? .6 : .5)){ b.est = 'combate'; b.combT = 0; }
  else if (b.carroFuga && !b.carroFuga.quebrado && dist(b, b.carroFuga) < 30) b.est = 'pro_carro';
  else { b.est = 'foge'; b.no = null; }
  if (b.est === 'foge' && Math.random() < .5) feed(`${b.nome} saiu correndo!`, '#ffb0a0');
}
function rende(b){
  if (b.est === 'morto') return;
  if (b.carro){ const c = b.carro; const i = c.ocup.indexOf(b); if (i >= 0) c.ocup.splice(i, 1); b.carro = null; }
  b.est = 'rendido'; b.rendT = 0; b.alerta = true; if (b.arma !== 'nada'){ b.arma = 'nada'; poeArmaBand(b); }
  feed(`${b.nome} se rendeu`, '#ffe08a'); S.sfx('score');
}
function mataBand(b){
  if (b.est === 'morto') return;
  const legit = b.atirou || armado(b) || b.est === 'combate';
  if (b.carro) { const i = b.carro.ocup.indexOf(b); if (i >= 0) b.carro.ocup.splice(i, 1); b.carro = null; }
  b.est = 'morto'; b.mortoT = 0; b.atord = 0; J.st.mortos++; if (b.armaM){ b.P.mao.remove(b.armaM); b.armaM = null; }
  if (legit){ const base = b.forag ? 120 + b.perig * 40 : CRIMES[b.crime].xp, xp = Math.round(base * .25); ganhaXP(xp); feed(`${b.nome} neutralizado · +${xp}`, '#ffd0a0'); }
  else { ganhaXP(-120); J.din -= 500; J.st.multas++; aviso('Uso excessivo da força', 'Suspeito desarmado morto: −120 pontos e multa de R$ 500', true); S.sfx('lose'); }
  if (b.forag){ J.forag = J.forag.filter(f => f.id !== b.forag.id); b.forag = null; }
  checaOc(b.oc);
}
function vozDePrisao(b){
  if (b.recusa > tempo) return;
  const C = CRIMES[b.forag ? 'foragido' : b.crime], A = ARMAS[J.arma];
  let ch = C.cor + (A.pente || A.taser ? (eu.mira ? .28 : .14) : 0) + (1 - b.resist / 100) * .5 + (b.hp < 60 ? .3 : 0) + (b.cansa > 18 ? .18 : 0) - (b.arma === 'fuzil' ? .12 : 0) + (b.est === 'crime' && !b.alerta ? .1 : 0);
  S.sfx('flash', .5); feed('“Polícia! Parado, mãos na cabeça!”', '#dfe8ff');
  if (Math.random() < ch) rende(b);
  else { b.recusa = tempo + 2.5; if (!b.alerta) alerta(b); else if (b.est === 'foge' || b.est === 'fugindo') b.cansa = Math.max(0, b.cansa - 3); feed(`${b.nome} não obedeceu`, '#ffb0a0'); }
}
function algema(b){
  b.est = 'algemado'; b.atord = 0; b.alerta = true; if (b.arma !== 'nada'){ b.arma = 'nada'; poeArmaBand(b); }
  if (!escolta.includes(b)) escolta.push(b);
  const C = CRIMES[b.forag ? 'foragido' : b.crime], base = b.forag ? 120 + b.perig * 40 : C.xp; b.mult = b.oc && b.oc.flagr ? 1.3 : 1;
  const xp = Math.round(base * .3 * b.mult); ganhaXP(xp); J.st.presos++;
  S.sfx('reload'); S.sfx('score'); fx.vibrar(20);
  aviso('Algemado!', `${b.nome} · +${xp} pontos${b.oc && b.oc.flagr ? ' (flagrante)' : ''}. Leve ao presídio`);
  checaOc(b.oc);
}
function cantoFuga(b){
  const [bi, bj] = W.blocoDe(b.x, b.z), dx = b.x - W.BC(bi), dz = b.z - W.BC(bj), p = pos();
  const op = Math.abs(dx) > Math.abs(dz) ? [W.no(bi + (dx > 0 ? 1 : 0), bj), W.no(bi + (dx > 0 ? 1 : 0), bj + 1)] : [W.no(bi, bj + (dz > 0 ? 1 : 0)), W.no(bi + 1, bj + (dz > 0 ? 1 : 0))];
  return Math.hypot(op[0].x - p.x, op[0].z - p.z) > Math.hypot(op[1].x - p.x, op[1].z - p.z) ? op[0] : op[1];
}
const filtroPe = s => s.tipo !== 'poste';
function andaPara(b, tx, tz, vel, dt){
  const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz); if (d < .05){ b.v = 0; return d; }
  const k = Math.min(vel * dt, d); b.x += dx / d * k; b.z += dz / d * k; b.v = vel;
  W.empurra(b, .36, filtroPe); empurraCarros(b, .36);
  b.h += angDif(rumo(dx, dz), b.h) * Math.min(1, dt * 10); return d;
}
function fugaPe(b, dt, vel){
  const p = pos();
  if (!b.no){ b.no = cantoFuga(b); b.de = null; }
  if (dist(b, b.no) < 2.2){
    let mel = null, ms = -1e9;
    for (const n of W.vizinhos(b.no)){ const sc = Math.hypot(n.x - p.x, n.z - p.z) + rnd(0, 50) - (b.de && n.i === b.de.i && n.j === b.de.j ? 60 : 0) - (n.i === 0 || n.i === 8 || n.j === 0 || n.j === 8 ? 20 : 0); if (sc > ms){ ms = sc; mel = n; } }
    b.de = b.no; b.no = mel;
  }
  andaPara(b, b.no.x, b.no.z, vel, dt);
}
function rotaEsc(b, dt){
  const f = b.forag, e = f.esc;
  if (b.x > 253 && b.x < 307 && b.z > -307 && b.z < -253){ const a = b.x > CAD.gate.x + 1.5 ? CAD.gate : CAD.saida; andaPara(b, a.x, a.z, 5.4, dt); return; }
  const fim = W.noPerto(e.x, e.z);
  if (!b.no) b.no = W.noPerto(b.x, b.z);
  if (dist(b, b.no) < 1.8){
    if (b.no.fim){ b.est = 'escondido'; b.no = null; b.alerta = false; f.x = b.x; f.z = b.z; return; }
    if (b.no.i === fim.i && b.no.j === fim.j) b.no = {x: e.x, z: e.z, fim: true};
    else { let mel = null, md = 1e9; for (const n of W.vizinhos(b.no)){ const d = Math.hypot(n.x - fim.x, n.z - fim.z) + rnd(0, 30); if (d < md){ md = d; mel = n; } } b.no = mel; }
  }
  andaPara(b, b.no.x, b.no.z, 5, dt);
}
function percebe(b){
  const p = pos(), d = dist(b, p), r = dentro ? (dentro.sir ? 50 : 26) : (eu.v > 5 ? 17 : 13);
  return d < r && (d < 5 || W.visivel(b.x, 1.6, b.z, p.x, 1.6, p.z));
}
function tiroBand(b, d){
  b.atirou = true; const p = pos(); S.sfx('shot', b.arma === 'fuzil' ? .55 : .45);
  b.P.mao.getWorldPosition(tmpA); const err = d * .04;
  tmpB.set(p.x + rnd(-err, err), 1.3 + rnd(-.4, .4), p.z + rnd(-err, err)); traco(tmpA, tmpB); clarao.position.copy(tmpA); clarao.intensity = 1.8;
  const acerto = lim(.62 - d * .012 - (eu.v > 5 && !dentro ? .2 : 0) - (dentro ? .12 : 0), .08, .62);
  if (Math.random() < acerto){ if (dentro){ danoVeic(dentro, b.arma === 'fuzil' ? 7 : 5); if (Math.random() < (dentro.t === 'suv' ? .1 : .35)) feri(5); } else feri(b.arma === 'fuzil' ? 13 : 10); }
  barulho(b.x, b.z, 40);
}
function combate(b, dt){
  const p = pos(), d = dist(b, p) || 1, ax = (p.x - b.x) / d, az = (p.z - b.z) / d;
  b.combT += dt; b.ladoT -= dt; if (b.ladoT <= 0){ b.ladoT = rnd(1.2, 2.6); b.lado = Math.random() < .5 ? -1 : 1; }
  let mx = -az * b.lado * .7, mz2 = ax * b.lado * .7; if (d > 22){ mx += ax; mz2 += az; } else if (d < 9){ mx -= ax; mz2 -= az; }
  const n = Math.hypot(mx, mz2) || 1; andaPara(b, b.x + mx / n, b.z + mz2 / n, 3.6, dt); b.h = rumo(ax, az);
  b.cd -= dt;
  if (b.cd <= 0 && d < 48){
    if (W.visivel(b.x, 1.5, b.z, p.x, 1.4, p.z)){ tiroBand(b, d); if (b.arma === 'fuzil'){ if (b.rajada > 0){ b.rajada--; b.cd = .13; } else { b.rajada = 2; b.cd = rnd(1.1, 1.7); } } else b.cd = rnd(.8, 1.5); }
    else b.cd = .4;
  }
  if (d > 65){ b.est = 'foge'; b.no = null; }
  else if (b.carroFuga && !b.carroFuga.quebrado && (b.combT > (b.crime === 'banco' ? 9 : 6) || d < 6)){ b.est = 'pro_carro'; }
}
function embarcaBand(b, c){
  b.est = 'carro'; b.carro = c; c.ocup.push(b); b.P.g.visible = false;
  if (c.ia !== 'fuga'){ c.ia = 'fuga'; c.espera = 1.2; c.oc = b.oc; c.para = null; c.preso = 0; c.travado = 0; c.lixo = true; }
}
function saiCarro(c){
  c.ia = null; c.lixo = true;
  for (const b of c.ocup.slice()){
    b.carro = null; const s = c.ocup.indexOf(b) % 2 ? 1 : -1; b.x = c.x + Math.cos(c.h) * (c.W / 2 + .8) * s; b.z = c.z - Math.sin(c.h) * (c.W / 2 + .8) * s; W.empurra(b, .4, filtroPe);
    b.est = armado(b) && Math.random() < .6 ? 'combate' : 'foge'; b.no = null; b.combT = 0; b.carroFuga = null; b.P.g.visible = true;
  }
  c.ocup = [];
}
function passoBands(dt){
  const p = pos();
  for (const b of bands.slice()){
    if (b.est === 'entregue'){ removeBand(b); continue; }
    if (b.est === 'carro' || b.est === 'viatura'){ b.P.g.visible = false; if (b.carro){ b.x = b.carro.x; b.z = b.carro.z; } continue; }
    b.P.g.visible = true;
    if (b.est === 'morto'){ b.mortoT += dt; b.v = 0; anima(b.P, b, dt, 'morto'); if (b.mortoT > 50 && dist(b, p) > 70) removeBand(b); continue; }
    if (b.atord > 0){
      b.atord -= dt; b.v = 0; anima(b.P, b, dt, 'caido');
      if (b.atord <= 0){ b.atord = 0; if (b.resist <= 0 && b.est !== 'algemado') rende(b); else if (b.est === 'crime' || b.est === 'escondido'){ b.est = 'foge'; b.no = null; } }
      continue;
    }
    if (b.est !== 'rendido' && b.est !== 'algemado' && b.resist < 100) b.resist = Math.min(100, b.resist + 3 * dt);
    let pose = 'anda';
    switch (b.est){
      case 'crime': case 'escondido':
        b.v = 0; pose = b.est === 'escondido' ? 'anda' : b.arma === 'spray' ? 'spray' : armado(b) || b.arma === 'faca' ? 'aponta' : 'anda';
        b.pT -= dt; if (b.pT <= 0){ b.pT = .3; if (percebe(b)) alerta(b); }
        if (b.vit) b.h += angDif(rumo(b.vit.x - b.x, b.vit.z - b.z), b.h) * Math.min(1, dt * 5);
        break;
      case 'foge': {
        b.cansa += dt; const vel = b.cansa < 22 ? 6.1 : 4.7; fugaPe(b, dt, vel);
        if (b.arma === 'faca' && !dentro && dist(b, eu) < 1.6){ b.cd -= dt; if (b.cd <= 0){ b.cd = 1.2; if (Math.random() < .4){ feri(12); S.sfx('whoosh'); } } }
        if (b.forag && dist(b, p) > 90){ b.est = 'fugindo'; b.no = null; b.alerta = false; b.forag.esc = esconderijo(); }
        break; }
      case 'fugindo': rotaEsc(b, dt); b.pT -= dt; if (b.pT <= 0){ b.pT = .4; if (percebe(b)) { b.alerta = false; alerta(b); } } break;
      case 'pro_carro': { const c = b.carroFuga; if (!c || c.quebrado || (c.ia === 'fuga' && !c.ocup.length)){ b.est = 'foge'; b.no = null; break; } if (andaPara(b, c.x, c.z, 6, dt) < 2.8) embarcaBand(b, c); break; }
      case 'combate': combate(b, dt); pose = 'mira'; break;
      case 'rendido':
        b.v = 0; pose = 'rendido'; if (dist(b, p) > 45){ b.rendT += dt; if (b.rendT > 18){ b.est = 'foge'; b.resist = 40; b.no = null; feed(`${b.nome} se levantou e fugiu!`, '#ffb0a0'); } } else b.rendT = 0;
        break;
      case 'algemado': {
        pose = 'algemado'; const idx = escolta.indexOf(b);
        if (dentro){ b.v = 0; if (dist(b, dentro) < 10 && dentro.pres.length < spec(dentro).lug && !dentro.quebrado) embarcaUm(b, dentro); }
        else { const fx2 = Math.sin(eu.h), fz = Math.cos(eu.h), tx = eu.x - fx2 * (1.4 + idx * 1.1), tz = eu.z - fz * (1.4 + idx * 1.1), d = Math.hypot(tx - b.x, tz - b.z); if (d > .35) andaPara(b, tx, tz, Math.min(7.8, d * 2.4), dt); else b.v = 0; }
        if (dist(b, p) > 160){ b.longeT += dt; if (b.longeT > 45){ const i = escolta.indexOf(b); if (i >= 0) escolta.splice(i, 1); b.est = 'foge'; b.resist = 50; b.no = null; b.alerta = true; ganhaXP(-20); feed(`${b.nome} escapou da escolta!`, '#ffb0a0'); } } else b.longeT = 0;
        break; }
    }
    if (b.est !== 'foge' && b.cansa > 0) b.cansa = Math.max(0, b.cansa - dt * .5);
    anima(b.P, b, dt, pose);
  }
}
function embarcaUm(b, v){ if (v.pres.includes(b)) return; b.est = 'viatura'; b.carro = v; v.pres.push(b); b.P.g.visible = false; const i = escolta.indexOf(b); if (i >= 0) escolta.splice(i, 1); S.sfx('thud', .5); }
function embarca(v, avisa){
  if (!spec(v).lug){ if (avisa) S.toast('A moto não leva presos: pegue uma viatura na delegacia ou peça reserva no menu', 2200); return; }
  let n = 0; for (const b of escolta.slice()) if (dist(b, v) < 12 && v.pres.length < spec(v).lug){ embarcaUm(b, v); n++; }
  if (avisa){ if (n) feed(`${n} preso${n > 1 ? 's' : ''} na viatura`, '#9fd8ff'); else S.toast('A viatura está cheia', 1400); }
}
function desembarca(b, v){
  const i = v.pres.indexOf(b); if (i >= 0) v.pres.splice(i, 1);
  b.carro = null; b.est = 'algemado'; b.x = v.x + Math.cos(v.h) * (v.W / 2 + 1); b.z = v.z - Math.sin(v.h) * (v.W / 2 + 1); W.empurra(b, .4, filtroPe); b.P.g.visible = true;
  if (!escolta.includes(b)) escolta.push(b);
}

/* ---------- ocorrências: chamados pelo rádio, flagrantes e foragidos ---------- */
const capturado = b => ['algemado', 'viatura', 'entregue', 'morto'].includes(b.est);
let idOc = 0, despT = 6, flagT = 25, foragT = 40;
function pontoCrime(tipo, longe){
  const p = pos();
  const fixos = W.LOCAIS.filter(l => l.tipos.includes(tipo) && Math.hypot(l.x - p.x, l.z - p.z) > longe && !ocs.some(o => Math.hypot(o.x - l.x, o.z - l.z) < 25));
  if (fixos.length && (tipo === 'banco' || tipo === 'loja' || Math.random() < .35)){ const l = pega(fixos); return {x: l.x + rnd(-1.5, 1.5), z: l.z + rnd(-1.5, 1.5), nome: l.nome}; }
  if (tipo === 'banco' || tipo === 'loja') return null;
  for (let k = 0; k < 14; k++){
    const b = pega(W.BLOCOS); if (b.tipo === 'cadeia' || b.tipo === 'delegacia') continue;
    const q = W.calcada(b.bi, b.bj, rnd(0, 8 * W.PR)), d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < longe || d > 520 || ocs.some(o => Math.hypot(o.x - q.x, o.z - q.z) < 25)) continue;
    return q;
  }
  return null;
}
function sorteiaCrime(){
  const pt = patente(), op = Object.keys(CRIMES).filter(k => CRIMES[k].p && (!CRIMES[k].pat || pt >= CRIMES[k].pat));
  let s = op.reduce((a, k) => a + CRIMES[k].p * (k === 'banco' ? .4 + pt * .05 : 1), 0) * Math.random();
  for (const k of op){ s -= CRIMES[k].p * (k === 'banco' ? .4 + pt * .05 : 1); if (s <= 0) return k; }
  return 'furto';
}
function novaOc(tipo, x, z, o = {}){
  const C = CRIMES[tipo];
  const oc = {id: ++idOc, tipo, x, z, end: (o.local ? o.local + ' · ' : '') + W.endereco(x, z), t: o.t || 160, flagr: !!o.flagr, visivel: !o.flagr, bands: [], estado: 'aberta', spawn: false, nome: o.nome || C.nome, txt: o.txt || C.txt, perdeT: 0, carro: null};
  ocs.push(oc);
  if (oc.visivel){ if (!selOc || !selOc.visivel) selOc = oc; if (!o.mudo){ S.sfx('zap', .25); feed('Rádio: ' + oc.nome + ' — ' + oc.end, '#ffe08a'); } }
  return oc;
}
function chamado(){
  const tipo = sorteiaCrime(), q = pontoCrime(tipo, 90); if (!q) return;
  novaOc(tipo, q.x, q.z, {local: q.nome});
}
function flagrante(){
  const p = pos(), fwd = camYaw;
  for (let k = 0; k < 20; k++){
    const b = pega(W.BLOCOS); if (b.tipo === 'cadeia' || b.tipo === 'delegacia') continue;
    const q = W.calcada(b.bi, b.bj, rnd(0, 8 * W.PR)), d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < 40 || d > 95 || Math.abs(angDif(rumo(q.x - p.x, q.z - p.z), fwd)) > 1.1 || ocs.some(o => Math.hypot(o.x - q.x, o.z - q.z) < 30)) continue;
    const tipo = pega(FLAGR), oc = novaOc(tipo, q.x, q.z, {flagr: true, t: 70}); spawnOc(oc); return;
  }
}
function veFlagrante(oc){
  if (oc.visivel) return; oc.visivel = true; oc.estado = oc.estado === 'aberta' ? 'aberta' : oc.estado; oc.t = 160; selOc = oc;
  aviso('Flagrante!', `${oc.txt} · prisão em flagrante vale 30% a mais`); S.sfx('flash'); fx.vibrar(30);
}
function spawnOc(oc){
  oc.spawn = true; const C = CRIMES[oc.tipo]; if (oc.tipo === 'foragido') return;
  const n = C.n[0] + ri(C.n[1] - C.n[0] + 1);
  let carro = null;
  if (C.fuga === 'carro'){
    const q = W.pontoRua(oc.x, oc.z);
    carro = novoVeic('civ', q.x, q.z, q.h, {modelo: oc.tipo === 'banco' ? 'van' : pega(['carro', 'hatch', 'pickup']), cor: oc.tipo === 'banco' ? '#2a2a2e' : null});
    carro.ia = null; carro.oc = oc; oc.carro = carro;
  }
  for (let k = 0; k < n; k++){
    const a = k / n * TAU + rnd(0, 1), r = n > 1 ? 2.2 : 0, q = {x: oc.x + Math.cos(a) * r, z: oc.z + Math.sin(a) * r}; W.empurra(q, .4, filtroPe);
    const b = novoBand({x: q.x, z: q.z, crime: oc.tipo, arma: pega(C.armas), oc}); b.carroFuga = carro; oc.bands.push(b);
  }
  if (oc.tipo === 'roubo_carro' && carro){ const b = oc.bands[0]; b.x = carro.x + Math.cos(carro.h) * 1.7; b.z = carro.z - Math.sin(carro.h) * 1.7; b.h = rumo(carro.x - b.x, carro.z - b.z); }
  if (oc.tipo === 'assalto' || oc.tipo === 'furto'){
    const b = oc.bands[0], a = rnd(0, TAU), vx = b.x + Math.sin(a) * 1.5, vz = b.z + Math.cos(a) * 1.5, r = pega(ROUPA);
    const P2 = W.pessoa({pele: r[0], camisa: r[1], calca: r[2], cabelo: r[3], sapato: '#2a2420'}); cena.add(P2.g);
    const vit = {x: vx, z: vz, h: rumo(b.x - vx, b.z - vz), v: 0, fase: 0, P: P2, oc, solta: false, t: 0}; vitimas.push(vit); b.vit = vit;
  }
}
function fimOc(oc, ok){
  if (oc.fim) return; oc.fim = true; const i = ocs.indexOf(oc); if (i >= 0) ocs.splice(i, 1);
  if (selOc === oc) selOc = ocs.find(o => o.visivel) || null;
  if (ok){ J.st.chamados++; feed('Ocorrência encerrada: ' + oc.nome, '#7affc0'); }
  for (const v of vitimas.slice()) if (v.oc === oc) v.solta = true;
  if (oc.carro) oc.carro.lixo = true;
}
function checaOc(oc){ if (oc && !oc.fim && oc.bands.length && oc.bands.every(capturado)) fimOc(oc, true); }
function passoOcs(dt){
  const p = pos();
  for (const oc of ocs.slice()){
    if (oc.estado === 'aberta'){
      oc.t -= dt;
      if (!oc.spawn && Math.hypot(oc.x - p.x, oc.z - p.z) < 170) spawnOc(oc);
      if (oc.t <= 0){
        if (Math.hypot(oc.x - p.x, oc.z - p.z) < 60 && oc.visivel){ oc.t = 30; continue; }
        if (oc.tipo !== 'foragido') for (const b of oc.bands) if (!capturado(b)) removeBand(b);
        if (oc.visivel) feed('Sem viatura no local: ' + oc.nome + ' encerrada', '#b8c0cc');
        fimOc(oc, false); continue;
      }
    } else {
      const livres = oc.bands.filter(b => !capturado(b));
      if (livres.length && livres.every(b => dist(b, p) > 280)){ oc.perdeT += dt; if (oc.perdeT > 25){
        for (const b of livres){ if (b.forag){ b.est = 'fugindo'; b.alerta = false; b.no = null; b.forag.esc = esconderijo(); if (b.carro) { b.carro = null; } } else removeBand(b); }
        ganhaXP(-15); feed('O suspeito escapou: ' + oc.nome, '#ffb0a0');
        oc.bands = oc.bands.filter(capturado); if (oc.bands.length) fimOc(oc, true); else fimOc(oc, false); continue;
      } } else oc.perdeT = 0;
    }
    checaOc(oc); if (oc.fim) continue;
    if (!oc.visivel && oc.spawn){ for (const b of oc.bands){ if (peNoChao(b) && dist(b, p) < 38 && W.visivel(p.x, 1.6, p.z, b.x, 1.4, b.z)){ veFlagrante(oc); break; } } }
  }
  for (const v of vitimas.slice()){
    if (v.solta){ v.t += dt; v.v = 4.5; const b = v.oc.bands[0], ax = b ? v.x - b.x : 1, az = b ? v.z - b.z : 0, d = Math.hypot(ax, az) || 1; v.x += ax / d * 4.5 * dt; v.z += az / d * 4.5 * dt; v.h = rumo(ax, az); W.empurra(v, .35, filtroPe); anima(v.P, v, dt, 'medo'); if (v.t > 8 || dist(v, p) > 150){ cena.remove(v.P.g); vitimas.splice(vitimas.indexOf(v), 1); } }
    else { v.v = 0; anima(v.P, v, dt, 'maos'); }
  }
}
function passoDespacho(dt){
  const noite = hora < 6 || hora > 20;
  despT -= dt * (noite ? 1.35 : 1); if (despT <= 0){ despT = rnd(22, 40); if (ocs.filter(o => o.visivel && !o.flagr && o.tipo !== 'foragido').length < 3 + (patente() >= 6 ? 1 : 0)) chamado(); }
  flagT -= dt; if (flagT <= 0){ flagT = rnd(35, 65); if (ocs.filter(o => o.flagr).length < 2) flagrante(); }
  foragT -= dt; if (foragT <= 0){ foragT = rnd(45, 75); avistaForagido(); }
}
function avistaForagido(){
  const p = pos();
  const livres = bands.filter(b => b.forag && (b.est === 'escondido' || b.est === 'fugindo') && dist(b, p) > 60 && !ocs.some(o => o.tipo === 'foragido' && o.bands.includes(b)));
  if (!livres.length) return; const b = pega(livres), e = J.cad.cameras ? 4 : 22;
  const oc = novaOc('foragido', b.x + rnd(-e, e), b.z + rnd(-e, e), {nome: 'Foragido avistado: ' + b.nome, t: 220}); oc.bands = [b]; oc.spawn = true; b.oc = oc;
}

/* ---------- presídio ---------- */
function esconderijo(){
  for (let k = 0; k < 30; k++){ const b = pega(W.BLOCOS); if (b.bi >= 6 && b.bj <= 1 || b.tipo === 'delegacia' || b.tipo === 'cadeia') continue; const q = W.calcada(b.bi, b.bj, rnd(0, 8 * W.PR)); return {x: q.x, z: q.z}; }
  return {x: -200, z: 200};
}
function criaForagido(f, fugindo){
  const b = novoBand({x: f.x, z: f.z, crime: f.crime, arma: f.arma || 'nada', nome: f.nome, forag: f, perig: f.perig, est: fugindo ? 'fugindo' : 'escondido'});
  b.alerta = false; return b;
}
function fuga(motim){
  const n = J.presos.length; if (!n) return;
  let k = Math.min(n, 1 + (J.cad.tensao > 70 ? ri(3) : ri(2)) + (motim ? 1 : 0), 4);
  const lista = J.presos.slice().sort((a, b) => b.perig - a.perig + rnd(-1.5, 1.5)).slice(0, k);
  for (const p of lista){
    J.presos.splice(J.presos.indexOf(p), 1);
    const f = {id: p.id, nome: p.nome, crime: p.crime, perig: p.perig, pena: p.pena, arma: p.perig >= 2 && Math.random() < .5 ? 'pistola' : 'nada', x: rnd(268, 282), z: rnd(-282, -262), esc: esconderijo()};
    J.forag.push(f); const b = criaForagido(f, true);
    const oc = novaOc('foragido', CAD.saida.x, CAD.saida.z, {nome: 'Fuga: ' + p.nome, t: 240, local: 'Presídio Estadual', mudo: true}); oc.bands = [b]; oc.spawn = true; b.oc = oc;
  }
  J.cad.tensao = Math.max(0, J.cad.tensao - 25); J.st.fugas += k; alarme = 8;
  aviso(motim ? 'REBELIÃO NO PRESÍDIO!' : 'FUGA NO PRESÍDIO!', `${k} preso${k > 1 ? 's fugiram' : ' fugiu'}. Recapture antes que se escondam na cidade`, true);
  S.sfx('lose'); fx.vibrar([60, 60, 60]); sincPatio(); salva();
}
function passoHora(){
  const c = J.cad;
  for (const p of J.presos.slice()){ p.pena -= 1; if (p.pena <= 0){ J.presos.splice(J.presos.indexOf(p), 1); J.st.cumpridas++; ganhaXP(5); feed(`${p.nome} cumpriu a pena e foi solto`, '#b8c0cc'); } }
  const cap = CELAS[c.celas], n = J.presos.length, perig = J.presos.filter(p => p.perig >= 2).length;
  let alvo = 12 + Math.max(0, n - cap) * 14 + perig * 3 + n * 1.2 - c.guardas * 5 - c.refeit * 10 - (c.cameras ? 6 : 0) + (hora < 5 || hora > 22 ? 6 : 0);
  alvo = lim(alvo, 0, 100); c.tensao = lim(c.tensao + (alvo - c.tensao) * .2 + rnd(-2, 2.5), 0, 100);
  if (n && c.tensao > 30){
    const p = (c.tensao - 30) / 70 * .32 * SEG[c.seg] * Math.max(.35, 1 - c.guardas * .05);
    if (Math.random() < p) fuga(c.tensao > 88);
  }
  if (c.tensao > 75 && !J.avisoT){ J.avisoT = 1; feed('Presídio: clima de rebelião! Faça uma revista ou reforce a segurança', '#ffb0a0'); } else if (c.tensao < 60) J.avisoT = 0;
  if (Math.floor(hora) === 7) pagamento();
  sincPatio();
}
function pagamento(){
  const s = salario(), cu = custoDia(); J.din += s - cu;
  let txt = `Salário ${reais(s)} · custo do presídio ${reais(cu)}`;
  if (J.forag.length){ ganhaXP(-30 * J.forag.length); txt += ` · ${J.forag.length} foragido${J.forag.length > 1 ? 's' : ''} à solta: −${30 * J.forag.length} pontos`; }
  if (J.din < 0 && J.cad.guardas > 1){ J.cad.guardas--; J.cad.tensao = Math.min(100, J.cad.tensao + 15); txt += ' · sem verba, um guarda pediu as contas'; }
  J.din = Math.max(J.din, -2000);
  aviso('Dia ' + J.dia + ' · pagamento', txt); S.sfx('coin'); sincGuardas();
}
function revista(){
  J.cad.revista = horas(); J.cad.tensao = Math.max(0, J.cad.tensao - 30); ganhaXP(10);
  aviso('Revista feita', 'Celulares, facas e drogas apreendidos: tensão −30 · +10 pontos'); S.sfx('score');
}
function sincPatio(){
  const alvo = Math.min(14, J.presos.length);
  while (patio.length > alvo){ const q = patio.pop(); cena.remove(q.P.g); }
  while (patio.length < alvo){
    const r = pega(ROUPA), P2 = W.pessoa({pele: r[0], camisa: '#e8782a', calca: '#e8782a', cabelo: r[3], sapato: '#e8e8e8'}); cena.add(P2.g);
    const a = CAD.patio, q = {x: rnd(a.x0, a.x1), z: rnd(a.z0, a.z1), h: rnd(0, TAU), v: 0, fase: rnd(0, 6), tx: 0, tz: 0, t: 0, P: P2}; q.tx = q.x; q.tz = q.z; patio.push(q);
  }
}
function sincGuardas(){
  const alvo = Math.min(CAD.guardas.length, J.cad.guardas);
  while (guardasM.length > alvo){ const g = guardasM.pop(); cena.remove(g.P.g); }
  while (guardasM.length < alvo){
    const s = CAD.guardas[guardasM.length], P2 = W.pessoa({pele: pega(['#c89a74', '#8a6048', '#e0b890']), camisa: '#3a3e44', calca: '#2a2a2e', cabelo: '#1a1a1a', sapato: '#111', chapeu: 'bone', chapeuCor: '#1a1a1a', colete: '#1e2024', farda: 1});
    const a = W.arma('fuzil'); P2.mao.add(a); cena.add(P2.g);
    guardasM.push({x: s.x, z: s.z, h: s.h, v: 0, fase: 0, P: P2});
  }
}
function passoPatio(dt){
  const p = pos(), perto = Math.hypot(p.x - CAD.x, p.z - CAD.z) < 200;
  for (const q of patio){ q.P.g.visible = perto; if (!perto) continue; q.t -= dt; if (q.t <= 0){ q.t = rnd(2, 6); const a = CAD.patio; if (Math.random() < .6){ q.tx = rnd(a.x0, a.x1); q.tz = rnd(a.z0, a.z1); } } const d = Math.hypot(q.tx - q.x, q.tz - q.z); if (d > .3){ q.x += (q.tx - q.x) / d * 1.1 * dt; q.z += (q.tz - q.z) / d * 1.1 * dt; q.h = rumo(q.tx - q.x, q.tz - q.z); q.v = 1.1; } else q.v = 0; anima(q.P, q, dt, J.cad.tensao > 75 ? 'medo' : 'anda'); }
  for (const g of guardasM){ g.P.g.visible = perto; if (perto) anima(g.P, g, dt, 'guarda'); }
}
function listaEntrega(){
  const l = dentro ? [] : escolta.filter(b => dist(b, eu) < 14);
  for (const v of new Set([dentro, meu])) if (v && dist(v, CAD.gate) < 30) for (const b of v.pres) if (!l.includes(b)) l.push(b);
  return l;
}
function entrega(lista){
  let xp = 0, din = 0;
  for (const b of lista){
    const f = !!b.forag, C = CRIMES[f ? 'foragido' : b.crime], base = f ? 120 + b.perig * 40 : C.xp;
    xp += Math.round(base * .7 * b.mult); din += Math.round((f ? 300 + b.perig * 60 : C.din) * b.mult);
    J.presos.push({id: 'p' + Math.random().toString(36).slice(2, 8), nome: b.nome, crime: f ? b.forag.crime : b.crime, perig: b.perig, pena: f ? b.forag.pena + 48 : Math.round(C.pena * rnd(.8, 1.2))});
    if (f){ J.forag = J.forag.filter(q => q.id !== b.forag.id); J.st.recap++; }
    J.st.entregues++; b.est = 'entregue'; removeBand(b);
  }
  ganhaXP(xp); J.din += din;
  aviso(`${lista.length} preso${lista.length > 1 ? 's' : ''} no presídio`, `+${xp} pontos · +${reais(din)} de gratificação`); S.sfx('coin'); fx.vibrar([20, 30, 20]);
  if (J.presos.length > CELAS[J.cad.celas]) setTimeout(() => feed('Presídio superlotado: a tensão vai subir. Amplie as celas na administração', '#ffb0a0'), 1500);
  sincPatio(); salva();
}

/* ---------- uso (tecla F) ---------- */
let usoCache = null, buscaT = 0, buscaId = null;
function maisPerto(lista, ok, r){ let mel = null, md = r; for (const q of lista){ if (!ok(q)) continue; const d = dist(q, eu); if (d < md){ md = d; mel = q; } } return mel; }
function veicPerto(){ let mel = null, md = 1e9; for (const v of veics){ if (!ehPol(v)) continue; const d = dist(v, eu) - v.L / 2; if (d < 2.4 && d < md){ md = d; mel = v; } } return mel; }
function alvoUso(){
  if (modo !== 'jogo' || eu.morto) return null;
  const p = pos(), ent = listaEntrega();
  if (ent.length && dist(p, CAD.gate) < (dentro ? 30 : 22)) return {id: 'ent', t: `entregar ${ent.length} preso${ent.length > 1 ? 's' : ''} no presídio`, f: () => entrega(ent)};
  if (dentro) return null;
  let b = maisPerto(bands, q => peNoChao(q) && (q.est === 'rendido' || (q.atord > 0 && q.est !== 'morto' && q.est !== 'algemado')), 2.5);
  if (b) return {id: 'alg' + b.id, t: 'algemar ' + b.nome, segura: .9, rot: 'Algemando…', f: () => algema(b)};
  b = maisPerto(bands, q => peNoChao(q) && ['crime', 'foge', 'combate', 'escondido', 'pro_carro', 'fugindo'].includes(q.est) && !q.atord, 11);
  if (b && W.visivel(eu.x, 1.6, eu.z, b.x, 1.5, b.z)) return {id: 'voz' + b.id, t: 'voz de prisão: ' + b.nome, f: () => vozDePrisao(b)};
  if (escolta.length && meu && !meu.quebrado && dist(eu, meu) < 6) return {id: 'emb', t: spec(meu).lug ? 'colocar os presos na viatura' : 'a moto não leva presos', f: () => embarca(meu, true)};
  if (dist(eu, DP.porta) < 3.5) return {id: 'dp', t: 'entrar na delegacia', f: () => menuDP()};
  if (dist(eu, CAD.esc) < 3.5) return {id: 'cad', t: 'administrar o presídio', f: menuCad};
  if (dist(eu, CAD.rev) < 5){ const falta = J.cad.revista + 6 - horas(); return falta > 0 ? {id: 'rv0', t: `revista nas celas (de novo em ${Math.ceil(falta)} h)`} : {id: 'rev', t: 'revista nas celas', segura: 2.4, rot: 'Revistando as celas…', f: revista}; }
  const v = veicPerto(); if (v) return {id: 'car', t: v.quebrado ? 'viatura destruída' : 'entrar: ' + spec(v).nome.toLowerCase(), carro: true};
  return null;
}
const segurando = () => !!(tecla.KeyF || tb.tU || pad.usa);
function usa(){ if (modo !== 'jogo') return; const a = alvoUso(); if (a && a.f && !a.segura) a.f(); }
function passoUso(dt){
  usoCache = alvoUso(); const a = usoCache;
  if (a && a.segura && segurando()){
    if (buscaId !== a.id){ buscaId = a.id; buscaT = 0; }
    buscaT += dt; if (Math.random() < dt * 5) S.sfx('tick', .4);
    if (buscaT >= a.segura){ buscaT = 0; buscaId = null; a.f(); }
  } else { buscaT = 0; buscaId = null; }
  $('busca').hidden = !(buscaT > 0 && a); if (buscaT > 0 && a){ txtEl('buscaN', a.rot); $('buscaB').style.width = buscaT / a.segura * 100 + '%'; }
}
function carroTecla(){
  if (modo !== 'jogo' || eu.morto) return;
  if (dentro){
    if (Math.abs(dentro.v) > 4){ S.toast('Pare a viatura para descer', 1000); return; }
    const v = dentro, s = -1; eu.x = v.x + Math.cos(v.h) * (v.W / 2 + .9) * -s; eu.z = v.z - Math.sin(v.h) * (v.W / 2 + .9) * -s; W.empurra(eu, .4);
    eu.h = v.h; dentro = null; camPit = .12; S.sfx('thud', .5); return;
  }
  const v = veicPerto(); if (!v){ S.toast('Chegue perto de uma viatura', 1000); return; }
  if (v.quebrado){ S.toast('Essa viatura foi destruída', 1200); return; }
  if (meu && meu !== v && meu.pres.length){ S.toast('Seus presos estão na outra viatura', 1400); return; }
  dentro = v; meu = v; v.ia = null; camYaw = v.h; S.sfx('thud', .5); embarca(v, false);
}
function sirene(){ if (!dentro){ S.toast('A sirene liga dentro da viatura', 1000); return; } dentro.sir = !dentro.sir; S.sfx('tick'); if (dentro.sir) barulho(dentro.x, dentro.z, 30); }
function proxOc(){ const l = ocs.filter(o => o.visivel); if (!l.length){ S.toast('Nenhum chamado no rádio', 1000); return; } selOc = l[(l.indexOf(selOc) + 1) % l.length]; S.sfx('tick'); }
function pedeReserva(){
  if (meu && meu.pres.length && !meu.quebrado){ S.toast('Sua viatura ainda tem presos dentro', 1500); return; }
  if (J.din < 150){ S.toast('Faltam R$ 150 para a viatura reserva', 1400); return; }
  J.din -= 150; const q = W.pontoRua(eu.x, eu.z);
  if (meu){ if (meu === dentro) dentro = null; tiraVeic(meu); }
  meu = novoVeic('viatura', q.x, q.z, q.h); volta(); feed('Viatura reserva entregue na rua ao lado', '#9fd8ff');
}

/* ---------- animação das pessoas ---------- */
function anima(p, o, dt, pose){
  const vv = o.vel != null ? o.vel : (o.v || 0), a = Math.min(1, vv / 4.3) * .75; o.fase = (o.fase || 0) + dt * (2 + vv * 1.7); const s = Math.sin(o.fase);
  const chao = W.naRua(o.x, o.z) ? .02 : .13; p.g.position.set(o.x, chao, o.z); p.g.rotation.set(0, o.h, 0); p.cab.rotation.set(0, 0, 0); p.corpo.position.y = .9; p.corpo.rotation.set(0, 0, 0);
  p.bE.rotation.set(0, 0, 0); p.bD.rotation.set(0, 0, 0); p.pE.rotation.set(0, 0, 0); p.pD.rotation.set(0, 0, 0);
  if (pose === 'caido' || pose === 'morto'){ p.g.rotation.x = -PI / 2; p.g.position.y = .2; p.bE.rotation.z = .5; p.bD.rotation.z = -.5; p.pE.rotation.z = .16; p.dobra(.5, .9, .7, .15); if (pose === 'caido'){ p.corpo.rotation.y = Math.sin(tempo * 30) * .05; } return; }
  if (pose === 'rendido'){ p.corpo.position.y = .53; p.pE.rotation.x = p.pD.rotation.x = .1; p.bE.rotation.x = p.bD.rotation.x = -PI + .55; p.bE.rotation.z = -.35; p.bD.rotation.z = .35; p.cab.rotation.x = .3; p.dobra(1.9, 1.9, 1.5, 1.5); return; }
  const cc = Math.cos(o.fase), jo = [a * (.12 + 1.35 * Math.max(0, -cc)), a * (.12 + 1.35 * Math.max(0, cc))]; let cE = .16 + a * .75, cD = cE;
  p.pE.rotation.x = s * a - a * .12; p.pD.rotation.x = -s * a - a * .12; p.corpo.position.y = .9 - a * .03 + Math.abs(cc) * .045 * a; p.corpo.rotation.x = vv > 3 ? .13 : .02; p.corpo.rotation.y = s * a * .12; if (vv < .3) p.cab.rotation.y = Math.sin(tempo * .5 + o.fase * .1 + o.x) * .35;
  if (pose === 'algemado'){ p.bE.rotation.x = p.bD.rotation.x = .5; p.bE.rotation.z = -.32; p.bD.rotation.z = .32; cE = cD = .25; p.cab.rotation.x = .25; }
  else if (pose === 'maos'){ p.bE.rotation.x = p.bD.rotation.x = -PI + .5; p.bE.rotation.z = .25; p.bD.rotation.z = -.25; cE = cD = .5; }
  else if (pose === 'medo'){ p.bE.rotation.x = -s * a * 1.1; p.bD.rotation.x = s * a * 1.1; p.bE.rotation.z = .3; p.bD.rotation.z = -.3; }
  else if (pose === 'mira'){ p.bD.rotation.x = -PI / 2; p.bE.rotation.x = -PI / 2 + .16; p.bE.rotation.z = -.5; cD = 0; cE = .1; }
  else if (pose === 'aponta'){ p.bD.rotation.x = -PI / 2 + Math.sin(tempo * 3) * .08; p.bE.rotation.x = -s * a * .8; cD = 0; }
  else if (pose === 'spray'){ p.bD.rotation.x = -PI / 2 - .3 + Math.sin(tempo * 6) * .3; cD = .1; }
  else if (pose === 'guarda'){ p.bD.rotation.x = -.35; p.bE.rotation.x = -.75; p.bE.rotation.z = -.42; cD = .75; cE = .7; }
  else { p.bE.rotation.x = -s * a * .8; p.bD.rotation.x = s * a * .8; }
  p.dobra(cE, cD, jo[0], jo[1]);
}
function animaEu(dt){
  if (!P) return;
  P.g.visible = !dentro || dentro.t === 'moto';
  if (dentro){ if (dentro.t !== 'moto') return; // sentado na moto
    const v = dentro, p = P; v.m.corpo.getWorldPosition(p.g.position); p.g.rotation.set(0, v.h, v.m.corpo.rotation.z); p.corpo.position.y = .9; p.corpo.position.z = -.24; p.corpo.rotation.set(.28, 0, 0); p.cab.rotation.set(-.2, 0, 0); for (const [b, l] of [[p.bE, 1], [p.bD, -1]]) b.rotation.set(-1.12, 0, l * .16); for (const [b, l] of [[p.pE, 1], [p.pD, -1]]) b.rotation.set(-1.5, 0, l * .28); p.dobra(.35, .35, 1.45, 1.45); if (armaM) armaM.visible = false; return; }
  if (armaM) armaM.visible = true; P.corpo.position.z = 0; P.pE.rotation.set(0, 0, 0); P.pD.rotation.set(0, 0, 0); P.cab.rotation.set(0, 0, 0);
  const A = ARMAS[J.arma], p = P, a = Math.min(1, eu.v / 4.4) * .75; eu.fase += dt * (2 + eu.v * 1.7);
  const s = Math.sin(eu.fase); recuo *= Math.pow(.001, dt);
  p.g.rotation.set(0, eu.h, 0); const chao = W.naRua(eu.x, eu.z) ? .02 : .13; eu.alt = mist(eu.alt == null ? chao : eu.alt, chao, Math.min(1, dt * 14)); p.g.position.set(eu.x, eu.alt, eu.z); p.corpo.rotation.set(eu.v > 5 ? .14 : .02, 0, 0); p.bE.rotation.set(0, 0, 0); p.bD.rotation.set(0, 0, 0);
  if (eu.morto){ p.g.rotation.x = -PI / 2; p.g.position.y = .2; p.dobra(.6, .9, .5, .1); return; }
  const cc = Math.cos(eu.fase), jE = a * (.12 + 1.35 * Math.max(0, -cc)), jD = a * (.12 + 1.35 * Math.max(0, cc)); let cE = .16 + a * .8, cD = cE;
  p.pE.rotation.x = s * a - a * .12; p.pD.rotation.x = -s * a - a * .12; p.corpo.position.y = .9 - a * .03 + Math.abs(cc) * .045 * a + Math.sin(tempo * 1.8) * .003;
  if (A.corpo){
    p.bE.rotation.x = -s * a * .8;
    if (eu.atq > 0){ const k = 1 - eu.atq / eu.atqDur; p.bD.rotation.x = k < .35 ? mist(-.3, -2.9, k / .35) : mist(-2.9, -.5, Math.min(1, (k - .35) / .3)); cD = k < .35 ? 1.2 * k / .35 : mist(1.2, .1, Math.min(1, (k - .35) / .3)); p.corpo.rotation.y = k < .35 ? .35 * k / .35 : mist(.35, -.45, Math.min(1, (k - .35) / .3)); }
    else p.bD.rotation.x = s * a * .8 - .15;
  } else {
    const alvo = eu.mira || eu.foco > 0 ? 1 : 0; eu.pose = mist(eu.pose, alvo, Math.min(1, dt * (alvo ? 18 : 5)));
    const ax0 = -PI / 2 - Math.asin(lim(mirDir.y, -1, 1)) * .9, solto = -.4 + s * a * .25, ax = mist(solto, ax0, eu.pose) - recuo + (eu.rec > 0 ? .8 : 0);
    p.bD.rotation.x = ax - p.corpo.rotation.x; cD = mist(.45, 0, eu.pose) + (eu.rec > 0 ? .9 : 0);
    if ((J.arma === 'pistola' || J.arma === 'taser') && !eu.mira) p.bE.rotation.x = -s * a * .8; else { const longa = J.arma === 'fuzil' || J.arma === 'espingarda'; p.bE.rotation.x = ax + (longa ? .02 : .08) - p.corpo.rotation.x; p.bE.rotation.z = -.58 * Math.max(eu.pose, .5); cE = mist(.6, longa ? .05 : .12, eu.pose); p.bD.rotation.z = longa ? .1 : .06; if (longa){ p.corpo.rotation.y = -.12 * eu.pose; } }
  }
  p.dobra(cE, cD, jE, jD);
}

/* ---------- entrada ---------- */
const tecla = {}, tb = {}, joy = {id: null, x: 0, y: 0, ox: 0, oy: 0, forte: false}, pad = {x: 0, y: 0, gas: 0, re: 0}; let dedo = null, arrasta = null;
function solta0(){ for (const k in tecla) tecla[k] = false; for (const k in tb) tb[k] = false; joy.x = joy.y = 0; joy.id = null; dedo = null; pad.usa = pad.ataca = pad.mira = pad.freio = false; pad.gas = pad.re = 0; mouseAtk = miraSeg = false; $('base').firstElementChild.style.transform = ''; }
const preso = () => document.pointerLockElement === cv;
function prendeMouse(){ if (toque || !cv.requestPointerLock) return; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch(e){} }
function soltaMouse(){ if (preso()) document.exitPointerLock(); }
let eraPreso = false; document.addEventListener('pointerlockchange', () => { if (preso()) eraPreso = true; else if (eraPreso){ eraPreso = false; S.soltouMouse(() => { if (modo === 'jogo') pausa(); }); } });
addEventListener('keydown', e => {
  if (modo !== 'jogo'){ if (['pausa', 'dp', 'cad'].includes(modo) && !e.repeat && ['KeyP', 'Escape'].includes(e.code)) volta(); return; }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; tecla[e.code] = true;
  const f = {KeyF: usa, KeyE: carroTecla, KeyR: recarrega, KeyH: sirene, KeyT: proxOc, KeyP: pausa, Escape: pausa, KeyG: cheia,
    Digit1: () => slotArma(0), Digit2: () => slotArma(1), Digit3: () => slotArma(2), Digit4: () => slotArma(3), Digit5: () => slotArma(4)};
  if (f[e.code]) f[e.code]();
});
addEventListener('keyup', e => { tecla[e.code] = false; }); addEventListener('blur', e => { solta0(); if (!e.isTrusted && modo === 'jogo') pausa(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && modo === 'jogo') salva(); });
function gira(dx, dy, k){ ultGiro = tempo; if (eu.mira) k *= .6; camYaw -= dx * k; camPit = lim(camPit + dy * k, -.3, 1.1); }
cv.addEventListener('mousedown', e => {
  if (modo !== 'jogo' || toque) return; if (!preso()){ prendeMouse(); arrasta = true; return; }
  if (e.button === 0){ mouseAtk = true; ataca(); } else if (e.button === 2) miraSeg = true;
});
addEventListener('mouseup', e => { arrasta = null; if (e.button === 0) mouseAtk = false; if (e.button === 2) miraSeg = false; });
addEventListener('mousemove', e => { if (modo === 'jogo' && (preso() || arrasta)) gira(lim(e.movementX, -150, 150), lim(e.movementY, -150, 150), .0024); });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (modo !== 'jogo' || dentro) return; e.preventDefault(); const d = Math.sign(e.deltaY); if (d) proxArma(d); }, {passive: false});
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || modo !== 'jogo') return; toque = true; st.classList.add('toque');
  const r = cv.getBoundingClientRect(); try { cv.setPointerCapture(e.pointerId); } catch(x){}
  if (e.clientX - r.left < r.width * .42 && joy.id == null){ joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; } else if (!dedo) dedo = {id: e.pointerId, x: e.clientX, y: e.clientY};
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId === joy.id){ const dx = (e.clientX - joy.ox) / 46, dy = (e.clientY - joy.oy) / 46, n = Math.max(1, Math.hypot(dx, dy)); joy.x = dx / n; joy.y = dy / n; joy.forte = Math.hypot(dx, dy) > 1.5; $('base').firstElementChild.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; }
  else if (dedo && e.pointerId === dedo.id){ gira(e.clientX - dedo.x, e.clientY - dedo.y, .0055); dedo.x = e.clientX; dedo.y = e.clientY; }
});
const fimToque = e => { if (e.pointerId === joy.id){ joy.id = null; joy.x = joy.y = 0; joy.forte = false; $('base').firstElementChild.style.transform = ''; } if (dedo && dedo.id === e.pointerId) dedo = null; };
cv.addEventListener('pointerup', fimToque); cv.addEventListener('pointercancel', fimToque);
const BT = {tA: ataca, tU: usa, tE: carroTecla, tR: recarrega, tW: () => proxArma(1), tC: () => { if (!dentro){ correTog = !correTog; S.sfx('tick'); } }, tS: sirene, tT: proxOc, tM: pausa, tP: pausa};
$('toq').querySelectorAll('button').forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); tb[b.id] = true; b.classList.add('on'); if (BT[b.id]) BT[b.id](); });
  const s = () => { tb[b.id] = false; b.classList.remove('on'); }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, s);
});
const lePad = fx.controle({usa: [0], carro: [1], recarrega: [2], arma: [3], chamado: [4], sirene: [5], mapa: [8], pausa: [9], corre: [10], freio: [11]}, (a, on) => {
  pad[a] = on; padUsado = true; if (!on) return;
  if (modo !== 'jogo'){ const b = $('cx').querySelector('.primary'); if (b && (a === 'usa' || a === 'pausa')) b.click(); return; }
  ({usa, carro: carroTecla, recarrega: () => dentro ? null : recarrega(), arma: () => proxArma(1), chamado: proxOc, sirene, mapa: pausa, pausa, corre: () => {}, freio: () => {}})[a]();
});
let gatilho = false;
function eixos(dt){
  let g = null; try { g = [...navigator.getGamepads()].find(q => q && q.connected); } catch(e){}
  const z = v => Math.abs(v || 0) < .18 ? 0 : v; pad.x = g ? z(g.axes[0]) : 0; pad.y = g ? z(g.axes[1]) : 0;
  const lt = g && g.buttons[6] ? g.buttons[6].value || (g.buttons[6].pressed ? 1 : 0) : 0, rt = g && g.buttons[7] ? g.buttons[7].value || (g.buttons[7].pressed ? 1 : 0) : 0;
  pad.gas = dentro ? rt : 0; pad.re = dentro ? lt : 0; pad.mira = !dentro && lt > .4; pad.ataca = !dentro && rt > .4;
  if (pad.ataca && !gatilho && modo === 'jogo'){ padUsado = true; ataca(); } gatilho = pad.ataca;
  if (g && modo === 'jogo' && (z(g.axes[2]) || z(g.axes[3]))){ padUsado = true; gira(z(g.axes[2]) * dt * 620, z(g.axes[3]) * dt * 420, .0045); }
  if (lt || rt) padUsado = true;
}
function cheia(){ S.telaCheia.alternar(); ajusta(); }
S.telaCheia.on(() => ajusta());

/* ---------- telas ---------- */
const ov = $('ov'), cx = $('cx');
function abre(h, largo){ cx.className = 'result' + (largo ? ' largo' : ''); cx.innerHTML = h; ov.hidden = false; soltaMouse(); solta0(); st.classList.remove('jogando'); }
function volta(){ ov.hidden = true; modo = 'jogo'; st.classList.add('jogando'); $('hud').hidden = false; prendeMouse(); }
const item = (acao, nome, desc, custo, off) => `<button class="btn"${acao ? ` data-acao="${acao}"` : ''}${off ? ' disabled' : ''}><span>${nome}<small>${desc}</small></span><em>${custo}</em></button>`;
function liga(map){ cx.querySelectorAll('[data-acao]').forEach(b => b.onclick = () => { const f = map[b.dataset.acao]; if (f) f(); }); }
function menu(){
  modo = 'menu'; const j = temSalvo;
  abre(`<div class="eyebrow">Mundo aberto · polícia</div><h2>Plantão 190</h2><p>Você acabou de entrar para a Polícia Militar de São Bento. Atenda os chamados do rádio, flagre crimes nas ruas, persiga bandidos de viatura ou a pé, dê voz de prisão, algeme e leve ao presídio. Cuide da cadeia para ninguém fugir e suba de Recruta a Coronel.</p>
    ${j ? `<p><b>${PAT[patente()][0]}</b> · ${num(J.xp)} pontos · ${J.st.entregues} presos entregues · ${J.presos.length} no presídio${J.forag.length ? ` · <b>${J.forag.length} foragido${J.forag.length > 1 ? 's' : ''}</b>` : ''}</p>` : ''}
    <div class="row"><button class="btn primary" id="go">${j ? 'Continuar o plantão' : 'Começar o plantão'}</button>${j ? '<button class="btn" id="novo">Nova carreira</button>' : ''}</div>`);
  $('go').onclick = comeca;
  if (j){ let c = 0; $('novo').onclick = () => { if (!c++){ $('novo').textContent = 'Apagar a carreira? Clique de novo'; return; } S.store.set(K + 'jogo', null); location.reload(); }; }
}
function comeca(){
  S.unlock(); iniciado = true; if (window.innerWidth < 900 || toque){ S.telaCheia.alternar(true); ajusta(); }
  camYaw = dentro ? dentro.h : eu.h; volta(); despT = 5;
  if (!temSalvo) setTimeout(() => aviso('Bom plantão, Recruta!', toque ? 'Toque em Carro para entrar na viatura e siga o losango amarelo do chamado' : 'Entre na viatura com E e siga o losango amarelo do chamado'), 500);
  salva();
}
function pausa(){
  if (modo !== 'jogo') return; modo = 'pausa'; salva();
  abre(`<div class="eyebrow">Pausa · dia ${J.dia} · ${relogio()}</div><h2>Mapa de São Bento</h2><canvas id="mapa" width="660" height="660"></canvas>
    <div class="legenda"><span><i style="background:#fff"></i>Você</span><span><i style="background:#ffd23f"></i>Chamado</span><span><i style="background:#ff5a4a"></i>Suspeito</span><span><i style="background:#ff9a3a"></i>Foragido</span><span><i style="background:#5ab4ff"></i>Sua viatura</span><span><i style="background:#9a9aa8"></i>Delegacia, hospital e presídio</span></div>
    <p style="font-size:.9rem;color:var(--muted)">${PAT[patente()][0]} · ${num(J.xp)} pontos · ${reais(J.din)} · presídio ${J.presos.length}/${CELAS[J.cad.celas]} (tensão ${Math.round(J.cad.tensao)}%) · foragidos ${J.forag.length}${J.cad.cameras ? '' : '<br>Sem câmeras no presídio, os foragidos só aparecem quando alguém denuncia.'}</p>
    <div class="row"><button class="btn primary" id="vol">Voltar</button><button class="btn" id="res">Viatura reserva (R$ 150)</button><button class="btn" id="gr">Gráficos: ${NOME_G[grafico]}</button><button class="btn" id="tc">Tela cheia</button><button class="btn" id="novo">Recomeçar</button></div>`, true);
  desenhaMapa($('mapa'));
  $('vol').onclick = volta; $('tc').onclick = () => { cheia(); volta(); }; $('res').onclick = pedeReserva; $('gr').onclick = () => { trocaGraficos(); $('gr').textContent = 'Gráficos: ' + NOME_G[grafico]; S.sfx('tick'); };
  let c = 0; $('novo').onclick = () => { if (!c++){ $('novo').textContent = 'Apagar a carreira? Clique de novo'; return; } J.fim = true; S.store.set(K + 'jogo', null); location.reload(); };
}
let abaDP = 'arsenal';
function menuDP(aba){
  modo = 'dp'; abaDP = aba || abaDP; const pt = patente(); let corpo = '';
  if (abaDP === 'arsenal'){
    corpo = `<div class="lista">${item('reab', 'Reabastecer e curar', 'Enche a munição das armas liberadas e recupera toda a vida', 'grátis')}</div><div class="lista">${ORDEM.map(id => { const A = ARMAS[id], ok = temArma(id); return `<p><b style="color:var(--ink)">${A.nome}</b> · tecla ${ORDEM.indexOf(id) + 1} — ${A.desc}${A.pente ? ` · ${J.pente[id]}/${A.pente} + ${Math.floor(J.mun[id])}` : ''}${ok ? '' : ` · <b>libera em ${PAT[LIB[id]][0]}</b>`}</p>`; }).join('')}</div>`;
  } else if (abaDP === 'garagem'){
    corpo = `<p>Sua viatura atual fica na garagem e a nova sai no pátio da delegacia.</p><div class="lista">${ORDEM_V.map(t => { const V = VEIC[t], ok = temVeic(t); return item(ok ? 'v_' + t : '', V.nome, V.desc + ` · ${Math.round(V.vmax * 3.6)} km/h`, ok ? (meu && meu.t === t && !meu.quebrado ? 'em uso' : 'pegar') : 'libera em ' + PAT[LIB[t]][0], !ok); }).join('')}</div>`;
  } else if (abaDP === 'equipamento'){
    const n = J.colete + 1;
    corpo = `<div class="estoque"><span>Caixa <b>${reais(J.din)}</b></span><span>Proteção <b>${NOME_COL[J.colete]}</b></span></div><div class="lista">${n < 4 ? item('col', NOME_COL[n], `Reduz o dano que você leva em ${COLETE[n] * 100}%`, reais(CUSTO_COL[n]), J.din < CUSTO_COL[n]) : '<p>Você já tem o colete mais pesado.</p>'}</div>`;
  } else {
    corpo = `<div class="estoque"><span>Presos <b>${J.st.presos}</b></span><span>Entregues <b>${J.st.entregues}</b></span><span>Recapturas <b>${J.st.recap}</b></span><span>Chamados <b>${J.st.chamados}</b></span><span>Fugas <b>${J.st.fugas}</b></span><span>Mortos <b>${J.st.mortos}</b></span><span>Multas <b>${J.st.multas}</b></span></div>
      <div class="lista pat">${PAT.map(([n, x], i) => `<p class="${i === pt ? 'agora' : i < pt ? 'feito' : ''}"><b>${n}</b> · ${num(x)} pontos · salário ${reais(300 + i * 120)}${LIB_TXT[i] ? ' · libera ' + LIB_TXT[i] : ''}</p>`).join('')}</div>`;
  }
  const abas = [['arsenal', 'Arsenal'], ['garagem', 'Garagem'], ['equipamento', 'Equipamento'], ['carreira', 'Carreira']];
  abre(`<div class="eyebrow">Delegacia · ${PAT[pt][0]} · ${num(J.xp)} pontos</div><h2>Delegacia de Polícia</h2><div class="abas">${abas.map(([k, n]) => `<button class="btn${k === abaDP ? ' on' : ''}" data-aba="${k}">${n}</button>`).join('')}</div>${corpo}<div class="row"><button class="btn primary" id="vol">Voltar à rua</button></div>`, true);
  cx.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => menuDP(b.dataset.aba));
  $('vol').onclick = volta;
  const acoes = {
    reab(){ for (const id of ORDEM){ const A = ARMAS[id]; if (A.pente){ J.mun[id] = A.max; J.pente[id] = A.pente; } } J.hp = 100; S.sfx('reload'); S.toast('Munição cheia e vida recuperada', 1400); menuDP(); },
    col(){ const n = J.colete + 1; if (n > 3 || J.din < CUSTO_COL[n]) return; J.din -= CUSTO_COL[n]; J.colete = n; montaEu(); S.sfx('power'); menuDP(); },
  };
  for (const t of ORDEM_V) acoes['v_' + t] = () => {
    if (meu && meu.pres.length && !meu.quebrado){ S.toast('Entregue os presos da viatura atual primeiro', 1600); return; }
    if (meu && meu.t === t && !meu.quebrado){ volta(); return; }
    if (meu) tiraVeic(meu); meu = novoVeic(t, DP.gar.x, DP.gar.z, DP.gar.h); S.sfx('power'); feed(VEIC[t].nome + ' pronta no pátio', '#9fd8ff'); volta();
  };
  liga(acoes);
}
function dicaTensao(){ const t = J.cad.tensao; return t > 75 ? 'Risco alto de fuga ou rebelião! Faça uma revista nas celas, contrate guardas ou amplie as celas.' : t > 45 ? 'Clima tenso nas celas. Fique de olho.' : 'Tudo calmo no presídio.'; }
function menuCad(){
  modo = 'cad'; const c = J.cad, cap = CELAS[c.celas];
  const ord = J.presos.slice().sort((a, b) => a.pena - b.pena);
  abre(`<div class="eyebrow">Presídio Estadual · dia ${J.dia}</div><h2>Administração</h2>
    <div class="estoque"><span>Presos <b>${J.presos.length}/${cap}</b></span><span>Tensão <b>${Math.round(c.tensao)}%</b></span><span>Guardas <b>${c.guardas}</b></span><span>Segurança <b>${NOME_SEG[c.seg]}</b></span><span>Foragidos <b>${J.forag.length}</b></span><span>Caixa <b>${reais(J.din)}</b></span><span>Custo por dia <b>${reais(custoDia())}</b></span></div>
    <p class="${c.tensao > 75 ? 'mal' : ''}">${dicaTensao()}</p>
    <div class="lista">
      ${item(c.celas < 5 ? 'cela' : '', c.celas < 5 ? 'Ampliar as celas' : 'Celas no máximo', c.celas < 5 ? `Vagas: ${cap} → ${CELAS[c.celas + 1]}. Superlotação faz a tensão disparar` : `${cap} vagas`, c.celas < 5 ? reais(CUSTO_CELA[c.celas + 1]) : '—', c.celas >= 5 || J.din < CUSTO_CELA[c.celas + 1])}
      ${item(c.guardas < MAX_GUARDAS ? 'guarda' : '', 'Contratar guarda', `Hoje ${c.guardas}. Cada guarda acalma as celas e dificulta fugas · ${reais(SAL_GUARDA)} por dia`, reais(GUARDA), c.guardas >= MAX_GUARDAS || J.din < GUARDA)}
      ${item(c.guardas > 1 ? 'demite' : '', 'Dispensar guarda', 'Economiza o salário, mas a tensão sobe', '—', c.guardas <= 1)}
      ${item(c.seg < 4 ? 'seg' : '', c.seg < 4 ? 'Reforçar muros e trancas' : 'Segurança máxima', c.seg < 4 ? `${NOME_SEG[c.seg]} → ${NOME_SEG[c.seg + 1]}: fugas bem mais difíceis` : 'Muros e trancas no máximo', c.seg < 4 ? reais(CUSTO_SEG[c.seg + 1]) : '—', c.seg >= 4 || J.din < CUSTO_SEG[c.seg + 1])}
      ${item(c.cameras ? '' : 'cam', 'Câmeras de vigilância', c.cameras ? 'Instaladas: foragidos aparecem no mapa' : 'Mostram no mapa onde estão os foragidos e acalmam as celas', c.cameras ? '✓' : reais(CAMERAS), c.cameras || J.din < CAMERAS)}
      ${item(c.refeit < 2 ? 'ref' : '', c.refeit ? (c.refeit < 2 ? 'Melhorar o refeitório' : 'Refeitório completo') : 'Construir refeitório', 'Comida decente baixa muito a tensão', c.refeit < 2 ? reais(CUSTO_REF[c.refeit + 1]) : '✓', c.refeit >= 2 || J.din < CUSTO_REF[c.refeit + 1])}
    </div>
    <p class="label">Presos (${J.presos.length})</p><div class="presos">${ord.map(p => `<span><b>${p.nome}</b> ${CRIMES[p.crime] ? CRIMES[p.crime].nome.toLowerCase() : ''} · ${p.pena} h${p.perig >= 2 ? ' · perigoso' : ''}</span>`).join('') || '<span>Nenhum preso</span>'}</div>
    <div class="row"><button class="btn primary" id="vol">Voltar</button></div>`, true);
  $('vol').onclick = volta;
  const paga = v => { if (J.din < v) return false; J.din -= v; S.sfx('coin'); return true; };
  liga({
    cela(){ if (c.celas < 5 && paga(CUSTO_CELA[c.celas + 1])){ c.celas++; menuCad(); } },
    guarda(){ if (c.guardas < MAX_GUARDAS && paga(GUARDA)){ c.guardas++; c.tensao = Math.max(0, c.tensao - 4); sincGuardas(); menuCad(); } },
    demite(){ if (c.guardas > 1){ c.guardas--; c.tensao = Math.min(100, c.tensao + 6); sincGuardas(); S.sfx('tick'); menuCad(); } },
    seg(){ if (c.seg < 4 && paga(CUSTO_SEG[c.seg + 1])){ c.seg++; menuCad(); } },
    cam(){ if (!c.cameras && paga(CAMERAS)){ c.cameras = 1; c.tensao = Math.max(0, c.tensao - 6); menuCad(); } },
    ref(){ if (c.refeit < 2 && paga(CUSTO_REF[c.refeit + 1])){ c.refeit++; c.tensao = Math.max(0, c.tensao - 10); menuCad(); } },
  });
}
function morre(){
  if (eu.morto) return; eu.morto = true; modo = 'morto'; S.sfx('lose'); fx.vibrar([80, 60, 120]);
  const perde = Math.max(0, Math.round(J.din * .1));
  setTimeout(() => {
    abre(`<div class="eyebrow">Policial ferido</div><h2>Você foi baleado</h2><p>O resgate levou você ao Hospital de São Bento. A conta do hospital foi de ${reais(perde)}${escolta.length ? ' e os presos que você escoltava aproveitaram para fugir' : ''}.</p><div class="row"><button class="btn primary" id="go">Voltar ao plantão</button></div>`);
    $('go').onclick = () => {
      J.din -= perde; J.hp = 100; eu.morto = false; eu.x = HOSP.x; eu.z = HOSP.z; eu.h = HOSP.h; camYaw = eu.h; dentro = null;
      for (const b of escolta.slice()){ b.est = 'foge'; b.resist = 40; b.no = null; b.alerta = true; } escolta.length = 0;
      $('dor').style.opacity = 0; volta(); salva();
    };
  }, 1200);
}

/* ---------- salvar ---------- */
function dadosBand(b){ return {nome: b.nome, crime: b.crime, perig: b.perig, mult: b.mult, forag: b.forag ? b.forag.id : null}; }
function salva(){
  if (!iniciado || J.fim) return;
  J.x = eu.x; J.z = eu.z; J.h = eu.h; J.hora = hora;
  J.veic = meu ? {t: meu.t, x: meu.x, z: meu.z, h: meu.h, hp: meu.hp, pres: meu.pres.map(dadosBand)} : null;
  J.escolta = escolta.map(dadosBand);
  for (const b of bands) if (b.forag){ b.forag.x = b.x; b.forag.z = b.z; }
  S.store.set(K + 'jogo', J); placar();
}
function placar(){
  const r = S.store.get(K + 'recorde', 0); if (J.xp > r) S.store.set(K + 'recorde', J.xp);
  txtEl('sPat', PAT[patente()][0]); txtEl('sXp', num(J.xp)); txtEl('sPresos', String(J.st.entregues)); txtEl('sRecap', String(J.st.recap)); txtEl('sRec', num(Math.max(r, J.xp)));
}
function carrega(){
  // sua viatura, presos dentro dela e na escolta, e os foragidos
  const emMaos = new Set();
  const refaz = d => { const f = d.forag ? J.forag.find(q => q.id === d.forag) : null; if (f) emMaos.add(f.id); const b = novoBand({x: eu.x, z: eu.z, crime: d.crime, nome: d.nome, perig: d.perig, forag: f, est: 'algemado'}); b.mult = d.mult || 1; b.alerta = true; return b; };
  if (J.veic){ meu = novoVeic(J.veic.t, J.veic.x, J.veic.z, J.veic.h, {hp: J.veic.hp}); for (const d of J.veic.pres || []){ const b = refaz(d); embarcaUm(b, meu); } }
  for (const d of J.escolta || []){ const b = refaz(d); escolta.push(b); }
  for (const f of J.forag){ if (emMaos.has(f.id)) continue; if (!f.esc) f.esc = esconderijo(); criaForagido(f, Math.hypot(f.x - f.esc.x, f.z - f.esc.z) > 3); }
  sincPatio(); sincGuardas();
}

/* ---------- mapa ---------- */
const MAPA = document.createElement('canvas'); MAPA.width = MAPA.height = 720;
{
  const g = MAPA.getContext('2d'), o = 360;
  g.fillStyle = '#34482c'; g.fillRect(0, 0, 720, 720); g.fillStyle = '#1e4a62'; g.fillRect(336 + o, 0, 720, 720);
  const COR = {centro: '#6a6c72', jardins: '#4a6a3a', vila: '#7a6450', industrial: '#5e5a56', porto: '#4e5660', oeste: '#5e6a4c', delegacia: '#3a5a9a', hospital: '#9a5a5a', banco: '#5a7a6a', praca: '#4e7a3a', shopping: '#7a5a7a', mercado: '#8a6a3a', posto: '#3a7a5a', cadeia: '#7a7a80', parque: '#3e6e32'};
  for (const b of W.BLOCOS){ g.fillStyle = '#8a8a84'; g.fillRect(b.cx - 33 + o, b.cz - 33 + o, 66, 66); g.fillStyle = COR[b.tipo]; g.fillRect(b.cx - 29 + o, b.cz - 29 + o, 58, 58); }
  g.fillStyle = '#26282c'; for (let i = 0; i < 9; i++){ const c = W.RX(i) + o; g.fillRect(c - 7, -327 + o, 14, 654); g.fillRect(-327 + o, c - 7, 654, 14); }
  g.font = '800 15px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  g.fillText('DP', DP.x + o, DP.z + o); g.fillText('H', -120 + o, 120 + o); g.fillText('PRESÍDIO', CAD.x + o, CAD.z + o); g.font = '700 11px system-ui, sans-serif'; g.fillText('BANCO', -40 + o, -40 + o); g.fillText('SHOPPING', 120 + o, 120 + o); g.fillText('MERCADO', -200 + o, -40 + o); g.fillText('POSTO', 120 + o, -200 + o); g.fillText('PRAÇA', 40 + o, -40 + o); g.fillText('PARQUE', -200 + o, 200 + o);
}
function rotaGPS(g, de, para, k){
  const a = W.noPerto(de.x, de.z), b = W.noPerto(para.x, para.z), o = 360;
  g.strokeStyle = '#ffd23f'; g.lineWidth = 4 * k; g.globalAlpha = .75; g.beginPath(); g.moveTo(de.x + o, de.z + o); g.lineTo(a.x + o, a.z + o); g.lineTo(b.x + o, a.z + o); g.lineTo(b.x + o, b.z + o); g.lineTo(para.x + o, para.z + o); g.stroke(); g.globalAlpha = 1;
}
function destino(){ const presos = escolta.length || (meu && meu.pres.length); if (presos) return {x: CAD.gate.x, z: CAD.gate.z, cadeia: true}; return selOc; }
function pontos(g, k, todos){
  const o = 360, ponto = (x, z, r, c, borda) => { g.fillStyle = c; g.beginPath(); g.arc(x + o, z + o, r * k, 0, TAU); g.fill(); if (borda){ g.strokeStyle = '#000'; g.lineWidth = 1.5 * k; g.stroke(); } };
  for (const oc of ocs) if (oc.visivel) ponto(oc.x, oc.z, oc === selOc ? 7 : 5, '#ffd23f', true);
  for (const b of bands){
    if (!peNoChao(b) && b.est !== 'carro') continue;
    if (b.forag && !b.alerta && (J.cad.cameras || todos === 'cam')) ponto(b.x, b.z, 4.5, '#ff9a3a', true);
    else if (b.alerta && !capturado(b) && b.est !== 'rendido') ponto(b.x, b.z, 4, b.forag ? '#ff9a3a' : '#ff5a4a', true);
    else if (b.est === 'rendido') ponto(b.x, b.z, 3.5, '#ffe08a', true);
  }
  if (meu && meu !== dentro){ g.fillStyle = '#5ab4ff'; g.fillRect(meu.x + o - 4 * k, meu.z + o - 4 * k, 8 * k, 8 * k); }
  const p = pos(); g.save(); g.translate(p.x + o, p.z + o); g.rotate(-Math.atan2(Math.sin(p.h), Math.cos(p.h)) + PI); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1.5 * k; g.beginPath(); g.moveTo(0, -9 * k); g.lineTo(6 * k, 7 * k); g.lineTo(0, 3 * k); g.lineTo(-6 * k, 7 * k); g.closePath(); g.fill(); g.stroke(); g.restore();
}
function mini(){
  const c = $('mini'), g = c.getContext('2d'), R0 = 100, sc = .78, p = pos();
  g.clearRect(0, 0, 200, 200); g.save(); g.beginPath(); g.arc(R0, R0, R0, 0, TAU); g.clip();
  g.fillStyle = '#1e2a1a'; g.fillRect(0, 0, 200, 200);
  const fwd = Math.atan2(Math.cos(camYaw), Math.sin(camYaw)), rot = -PI / 2 - fwd;
  g.translate(R0, R0); g.rotate(rot); g.scale(sc, sc); g.translate(-(p.x + 360), -(p.z + 360));
  g.drawImage(MAPA, 0, 0); const d = destino(); if (d) rotaGPS(g, p, d, 1 / sc); pontos(g, 1 / sc);
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.arc(R0, R0, R0 - 1.5, 0, TAU); g.stroke();
}
function desenhaMapa(c){
  const g = c.getContext('2d'), k = c.width / 720; g.save(); g.scale(k, k); g.drawImage(MAPA, 0, 0); const d = destino(); if (d) rotaGPS(g, pos(), d, 1.2); pontos(g, 1.4); g.restore();
}

/* ---------- interface ---------- */
function txtEl(id, t){ const e = $(id); if (e && e.textContent !== t) e.textContent = t; }
const relogio = () => String(Math.floor(hora)).padStart(2, '0') + ':' + String(Math.floor(hora % 1 * 6) * 10).padStart(2, '0');
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
let listaT = 0, ultLista = '';
function hud(dt){
  const pt = patente(), prox = PAT[pt + 1], p = pos();
  txtEl('patN', PAT[pt][0]); txtEl('patX', prox ? `${num(J.xp)} / ${num(prox[1])} pontos` : `${num(J.xp)} pontos · topo da carreira`);
  $('patB').style.width = (prox ? (J.xp - PAT[pt][1]) / (prox[1] - PAT[pt][1]) * 100 : 100) + '%';
  $('bVida').style.width = Math.max(0, J.hp) + '%';
  txtEl('relogio', `Dia ${J.dia} · ${relogio()}`); txtEl('din', reais(J.din));
  const cap = CELAS[J.cad.celas]; txtEl('cadTxt', `Presídio ${J.presos.length}/${cap} · tensão ${Math.round(J.cad.tensao)}%`); $('cadTxt').classList.toggle('mal', J.cad.tensao > 70 || J.presos.length > cap);
  txtEl('forTxt', J.forag.length ? `${J.forag.length} foragido${J.forag.length > 1 ? 's' : ''}` : '');
  if (dentro){
    const V = spec(dentro); txtEl('pA', `${Math.round(Math.abs(dentro.v) * 3.6)} km/h`); txtEl('pB', `${V.nome} ${Math.max(0, Math.ceil(dentro.hp / V.hp * 100))}%${V.lug ? ` · presos ${dentro.pres.length}/${V.lug}` : ''}${dentro.sir ? ' · sirene' : ''}`);
  } else {
    const A = ARMAS[J.arma]; txtEl('pA', A.nome); txtEl('pB', A.pente ? (eu.rec > 0 ? 'recarregando…' : `${J.pente[J.arma]} / ${Math.floor(J.mun[J.arma])}`) : A.taser ? (eu.cd > 0 ? 'carregando…' : 'pronto') : 'não letal');
  }
  const a = usoCache; let dica = '';
  if (a) dica = a.carro ? `${toque ? 'Carro' : 'E'} — ${a.t}` : a.f ? `${toque ? 'Agir' : 'F'}${a.segura ? ' (segure)' : ''} — ${a.t}` : a.t;
  else if (dentro && !dentro.sir && ocs.some(o => o.estado === 'andamento')) dica = `${toque ? 'Sirene' : 'H'} — ligar a sirene`;
  $('dica').hidden = !dica || buscaT > 0; if (dica) txtEl('dica', dica);
  listaT -= dt; if (listaT <= 0){
    listaT = .3; const vis = ocs.filter(o => o.visivel).sort((x, y) => (y === selOc) - (x === selOc));
    let h = vis.slice(0, 3).map(o => `<div class="ch${o === selOc ? ' sel' : ''}${o.tipo === 'foragido' ? ' fg' : ''}${o.flagr ? ' fl' : ''}"><b>${o.nome}</b><span>${o.end}</span><em>${Math.round(dist(o, p))} m · ${o.estado === 'aberta' ? mmss(o.t) : 'em andamento'}</em></div>`).join('');
    if (vis.length > 3) h += `<div class="ch mais">+${vis.length - 3} chamado${vis.length > 4 ? 's' : ''} (${toque ? 'Rádio' : 'T'} troca)</div>`;
    const np = escolta.length + (meu ? meu.pres.length : 0); if (np) h += `<div class="ch pr"><b>${np} preso${np > 1 ? 's' : ''} sob custódia</b><span>Leve ao Presídio Estadual (${Math.round(dist(p, CAD.gate))} m)</span></div>`;
    if (!h) h = `<div class="ch mais">Rádio em silêncio · patrulhe a cidade</div>`;
    if (h !== ultLista){ ultLista = h; $('chamados').innerHTML = h; }
  }
  if (toque){ $('tA').hidden = !!dentro; $('tR').hidden = !!dentro; $('tW').hidden = !!dentro; txtEl('tC', dentro ? 'Freio' : 'Correr'); $('tC').classList.toggle('on', !dentro && correTog); txtEl('tE', dentro ? 'Descer' : 'Carro'); txtEl('tA', ARMAS[J.arma].corpo ? 'Bater' : ARMAS[J.arma].taser ? 'Taser' : 'Atirar'); }
}
const pv = new T.Vector3();
function proj(x, y, z){ pv.set(x, y, z).project(cam); return {x: (pv.x + 1) / 2 * LV, y: (1 - pv.y) / 2 * AV, atras: pv.z > 1}; }
function marcador(x, y, z, cor, txt, forma){
  const q = proj(x, y, z), m = 30, fora = q.atras || q.x < m || q.x > LV - m || q.y < m || q.y > AV - m;
  g2.fillStyle = cor; g2.strokeStyle = 'rgba(0,0,0,.7)'; g2.lineWidth = 2;
  if (fora){
    if (forma !== 'losango') return;
    let dx = q.x - LV / 2, dy = q.y - AV / 2; if (q.atras){ dx = -dx; dy = -dy; }
    const k = Math.min((LV / 2 - m) / Math.max(1e-3, Math.abs(dx)), (AV / 2 - m) / Math.max(1e-3, Math.abs(dy))), px = LV / 2 + dx * k, py = AV / 2 + dy * k, a = Math.atan2(dy, dx);
    g2.save(); g2.translate(px, py); g2.rotate(a); g2.beginPath(); g2.moveTo(14, 0); g2.lineTo(-8, -10); g2.lineTo(-8, 10); g2.closePath(); g2.fill(); g2.stroke(); g2.restore();
    return;
  }
  if (forma === 'losango'){ g2.beginPath(); g2.moveTo(q.x, q.y - 13); g2.lineTo(q.x + 10, q.y); g2.lineTo(q.x, q.y + 13); g2.lineTo(q.x - 10, q.y); g2.closePath(); g2.fill(); g2.stroke(); }
  else { g2.beginPath(); g2.moveTo(q.x - 8, q.y - 10); g2.lineTo(q.x + 8, q.y - 10); g2.lineTo(q.x, q.y + 2); g2.closePath(); g2.fill(); g2.stroke(); }
  if (txt){ g2.font = '700 12px system-ui, sans-serif'; g2.textAlign = 'center'; g2.lineWidth = 3; g2.strokeText(txt, q.x, q.y - 18); g2.fillStyle = '#fff'; g2.fillText(txt, q.x, q.y - 18); }
}
function desenhaMarcas(){
  const d = Math.min(2, window.devicePixelRatio || 1); g2.setTransform(d, 0, 0, d, 0, 0); g2.clearRect(0, 0, LV, AV);
  if (!iniciado || modo === 'menu') return;
  const p = pos();
  for (const b of bands){
    if (!peNoChao(b) || b.est === 'morto') continue; const dd = dist(b, p); if (dd > 130) continue;
    const doSel = b.oc && b.oc.visivel && dd < 70;
    if (b.est === 'rendido') marcador(b.x, 2.1, b.z, '#ffe08a', dd < 25 ? 'rendido' : '');
    else if (b.est === 'algemado') { if (dd > 6) marcador(b.x, 2.1, b.z, '#7ac0ff', ''); }
    else if (b.alerta || doSel) marcador(b.x, 2.3, b.z, b.forag ? '#ff9a3a' : armado(b) && b.est === 'combate' ? '#ff3a3a' : '#ff6a5a', dd < 35 ? (b.forag ? 'foragido' : armado(b) ? 'armado' : '') : '');
  }
  for (const v of veics) if (v.ia === 'fuga' && dist(v, p) < 200) marcador(v.x, (v.m.teto || 1.5) + 2, v.z, '#ff3a3a', 'fuga');
  const alvo = destino();
  if (alvo){ const dd = Math.hypot(alvo.x - p.x, alvo.z - p.z); if (dd > 14) marcador(alvo.x, 6, alvo.z, alvo.cadeia ? '#5ab4ff' : '#ffd23f', (alvo.cadeia ? 'Presídio · ' : '') + Math.round(dd) + ' m', 'losango'); }
  if (!dentro && !eu.morto && !ARMAS[J.arma].corpo){
    const cx0 = LV / 2, cy = AV / 2, r = eu.mira ? 4 : 7; g2.strokeStyle = marcaAcerto > 0 ? '#ff4a3a' : 'rgba(255,255,255,.9)'; g2.lineWidth = 2;
    g2.beginPath(); g2.moveTo(cx0 - r - 6, cy); g2.lineTo(cx0 - r, cy); g2.moveTo(cx0 + r, cy); g2.lineTo(cx0 + r + 6, cy); g2.moveTo(cx0, cy - r - 6); g2.lineTo(cx0, cy - r); g2.moveTo(cx0, cy + r); g2.lineTo(cx0, cy + r + 6); g2.stroke();
  }
}
function ajusta(){ const r = cv.parentNode.getBoundingClientRect(); LV = Math.max(1, r.width); AV = Math.max(1, r.height); luzes.tamanho(LV, AV); const d = Math.min(2, window.devicePixelRatio || 1); marcas.width = LV * d; marcas.height = AV * d; cam.aspect = LV / AV; cam.updateProjectionMatrix(); }
new ResizeObserver(ajusta).observe(cv.parentNode);

/* ---------- câmera, luz e laço ---------- */
const alvoCam = new T.Vector3(), posCam = new T.Vector3();
const filtroCam = s => s.h > 2.5 && s.tipo !== 'poste' && s.tipo !== 'arvore' && s.tipo !== 'carro';
let menuAng = 0;
function camera(dt){
  if (modo === 'menu' && !iniciado){
    menuAng += dt * .05; cam.position.set(DP.x + Math.sin(menuAng) * 70, 34, DP.z - 30 + Math.cos(menuAng) * 70); cam.lookAt(DP.x, 4, DP.z - 20); return;
  }
  let dd, alt;
  if (dentro){
    const v = dentro; if (tempo - ultGiro > 1.3 && Math.abs(v.v) > 1) camYaw += angDif(v.v < -1 ? v.h : v.h, camYaw) * Math.min(1, dt * 2.6);
    dd = {moto: 5.2, camburao: 9.4, suv: 7.8}[v.t] || 7; alt = .17 + camPit * .4;
    alvoCam.set(v.x + Math.sin(v.h) * 1.5, 1.6, v.z + Math.cos(v.h) * 1.5);
  } else {
    dd = eu.mira ? 1.9 : 3.7; alt = camPit;
    const rx = -Math.cos(camYaw), rz = Math.sin(camYaw), om = eu.mira ? .75 : .55; alvoCam.set(eu.x + rx * om, 1.6, eu.z + rz * om);
  }
  const ca = Math.cos(alt), sa = Math.sin(alt), dx = -Math.sin(camYaw) * ca, dy = sa, dz = -Math.cos(camYaw) * ca;
  const livre = W.raio(alvoCam.x, alvoCam.y, alvoCam.z, dx, dy, dz, dd, filtroCam);
  camD = mist(camD, Math.max(1, livre - .3), Math.min(1, dt * (livre < camD ? 20 : 4)));
  posCam.set(alvoCam.x + dx * camD, Math.max(.4, alvoCam.y + dy * camD), alvoCam.z + dz * camD);
  cam.position.copy(posCam); cam.lookAt(alvoCam);
  if (treme > 0 && !fx.menosMovimento()){ cam.position.x += rnd(-1, 1) * treme; cam.position.y += rnd(-1, 1) * treme; treme = Math.max(0, treme - dt * 1.4); }
  cam.getWorldDirection(mirDir);
  const zoom = dentro ? 62 + Math.min(10, Math.abs(dentro.v) * .35) : eu.mira ? 48 : 62; if (Math.abs(cam.fov - zoom) > .1){ cam.fov = mist(cam.fov, zoom, Math.min(1, dt * 8)); cam.updateProjectionMatrix(); }
}
let noiteAgora = false;
function luz(){
  const p = iniciado ? pos() : DP, noite = luzes.luz(hora, cam, p.x, p.z, tempo); noiteAgora = noite > .5;
  if (dentro && noiteAgora){ const v = dentro, fx2 = Math.sin(v.h), fz = Math.cos(v.h); farol.intensity = 3.4; farol.position.set(v.x + fx2 * (v.L / 2 + .1), .85, v.z + fz * (v.L / 2 + .1)); farol.target.position.set(v.x + fx2 * 25, .1, v.z + fz * 25); } else farol.intensity = 0;
  const sv = dentro && dentro.sir ? dentro : null;
  if (sv){ const on = Math.floor(tempo * 7) % 2 === 0, l = on ? 1 : -1; luzSir.color.setRGB(on ? 1 : .08, on ? .06 : .16, on ? .05 : 1); luzSir.intensity = noiteAgora ? 1.15 : .6; luzSir.position.set(sv.x + Math.cos(sv.h) * l * 1.6, 3.2, sv.z - Math.sin(sv.h) * l * 1.6); } else luzSir.intensity = 0;
}
/* gráficos: automático começa alto no computador e médio no toque, e desce um nível se o aparelho não acompanhar */
const NOME_G = {auto: 'Automático', alta: 'Alto', media: 'Médio', leve: 'Leve'}, chG = K + 'graficos-' + (toque ? 'toque' : 'pc'), medG = {n: 0, t: 0, pula: 90};
let grafico = S.store.get(chG, 'auto'); if (!NOME_G[grafico]) grafico = 'auto';
const nivelBase = () => grafico === 'auto' ? (toque ? 'media' : 'alta') : grafico;
function trocaGraficos(){ const l = Object.keys(NOME_G); grafico = l[(l.indexOf(grafico) + 1) % l.length]; S.store.set(chG, grafico); luzes.poeNivel(nivelBase()); medG.n = medG.t = 0; medG.pula = 60; }
function medeQuadro(ms){
  if (grafico !== 'auto' || modo !== 'jogo' || document.hidden || ms > 400) return; if (medG.pula > 0){ medG.pula--; return; }
  medG.n++; medG.t += ms; if (medG.n < 90) return; const m = medG.t / medG.n; medG.n = medG.t = 0;
  if (m > 30 && luzes.nivel() !== 'leve'){ luzes.poeNivel(luzes.nivel() === 'alta' ? 'media' : 'leve'); medG.pula = 60; }
}
let sirT = 0, sirF = false;
function passoSirene(dt){
  if (alarme > 0){ alarme -= dt; sirT -= dt; if (sirT <= 0){ sirT = .4; sirF = !sirF; S.nota(sirF ? 880 : 620, .38, 'square', .02); } return; }
  if (dentro && dentro.sir){ sirT -= dt; if (sirT <= 0){ sirT = .5; sirF = !sirF; S.nota(sirF ? 960 : 720, .46, 'triangle', .03); } }
}
function passoEu(dt){
  if (eu.morto) return;
  if (dentro){ eu.x = dentro.x; eu.z = dentro.z; eu.h = dentro.h; eu.v = 0; return; }
  const A = ARMAS[J.arma];
  let f = 0, s = 0;
  if (tecla.KeyW || tecla.ArrowUp) f += 1; if (tecla.KeyS || tecla.ArrowDown) f -= 1; if (tecla.KeyD || tecla.ArrowRight) s += 1; if (tecla.KeyA || tecla.ArrowLeft) s -= 1;
  f -= joy.y + pad.y; s += joy.x + pad.x;
  const n = Math.hypot(f, s); if (n > 1){ f /= n; s /= n; }
  const sx = Math.sin(camYaw), cz0 = Math.cos(camYaw), mx = sx * f - cz0 * s, mz2 = cz0 * f + sx * s, mov = Math.min(1, n);
  eu.mira = !!(miraSeg || pad.mira) && !A.corpo;
  const corre = (tecla.ShiftLeft || tecla.ShiftRight || correTog || pad.corre || joy.forte) && mov > .3 && !eu.mira;
  const vel = (corre ? 7.4 : 4.4) * (eu.mira ? .55 : 1) * (eu.rec > 0 ? .8 : 1) * (eu.atq > 0 ? .7 : 1);
  eu.x += mx * vel * dt; eu.z += mz2 * vel * dt; eu.v = vel * mov;
  W.empurra(eu, .38, filtroEu); empurraCarros(eu, .38); eu.x = lim(eu.x, -W.LIM, W.LIM); eu.z = lim(eu.z, -W.LIM, W.LIM);
  eu.foco -= dt;
  const comb = eu.foco > 0 || eu.mira, alvoH = comb ? camYaw : (mov > .1 ? rumo(mx, mz2) : eu.h);
  eu.h += angDif(alvoH, eu.h) * Math.min(1, dt * (comb ? 20 : mov > .1 ? 10 : 6));
  if (corre && eu.v > 6) for (const b of bands){
    if (!peNoChao(b) || b.atord > 0 || !['foge', 'crime', 'escondido', 'pro_carro', 'fugindo', 'combate'].includes(b.est) || dist(b, eu) > 1.3) continue;
    b.atord = 2.4; b.resist -= 60; alerta(b); S.sfx('stomp'); treme = Math.max(treme, .15); fx.vibrar(30); feed('Você derrubou ' + b.nome + '! Algeme rápido', '#9fd8ff');
  }
  if (tempo - ultDano > 8 && J.hp < 100) J.hp = Math.min(100, J.hp + .8 * dt);
  eu.cd -= dt; if (marcaAcerto > 0) marcaAcerto -= dt;
  if (eu.rec > 0){ eu.rec -= dt; if (eu.rec <= 0) fimRecarga(); }
  if (eu.atq > 0){ eu.atq -= dt; if (!eu.atqFeito && eu.atq < eu.atqDur * .55){ eu.atqFeito = true; golpe(); } }
  if ((mouseAtk || tb.tA || pad.ataca) && (A.auto || tb.tA)) ataca();
  const ant = Math.sin(eu.passo || 0); eu.passo = (eu.passo || 0) + dt * (2 + eu.v * 1.7); if (eu.v > 1 && ant < 0 && Math.sin(eu.passo) >= 0) S.sfx('step', corre ? .5 : .3);
}
function passoMundo(dt){
  const h0 = hora; hora += dt / DUR_H;
  if (hora >= 24){ hora -= 24; J.dia++; }
  if (Math.floor(hora) !== Math.floor(h0)) passoHora();
  lento += dt; if (lento > 15){ lento = 0; salva(); }
}
let ant = performance.now();
function quadro(agora){
  requestAnimationFrame(quadro);
  medeQuadro(agora - ant); const dt = Math.min(.05, Math.max(0, (agora - ant) / 1000)); ant = agora; tempo += dt;
  lePad(); eixos(dt);
  if (modo === 'jogo'){ passoEu(dt); passoVeics(dt); passoColisoes(); passoAtropelo(); passoBands(dt); passoMundo(dt); passoDespacho(dt); passoOcs(dt); passoUso(dt); passoSirene(dt); povoa(dt); }
  else if (!iniciado) passoVeics(dt);
  if (modo === 'jogo' || !iniciado) passoPeds(dt);
  passoPatio(dt); animaEu(dt);
  avT -= dt; if (avT <= 0) $('aviso').className = '';
  const dor = $('dor'); if (+dor.style.opacity > 0) dor.style.opacity = Math.max(0, +dor.style.opacity - dt * 1.2);
  $('fraco').style.opacity = modo === 'jogo' && J.hp < 30 ? (.35 + Math.sin(tempo * 4) * .15).toFixed(2) : '0';
  for (const t of tracos) if (t.t > 0){ t.t -= dt; if (t.t <= 0) t.l.visible = false; }
  if (clarao.intensity > 0) clarao.intensity = Math.max(0, clarao.intensity - dt * 100);
  passoPart(dt); camera(dt); luz();
  for (const f of W.FONTES) if (Math.abs(f.x - cam.position.x) < 60 && Math.abs(f.z - cam.position.z) < 60) for (let i = 0; i < 2; i++){ const a = rnd(0, TAU), q = rnd(.5, 1.5); solta(f.x, 4, f.z, Math.cos(a) * q, rnd(2, 3.4), Math.sin(a) * q, .95, rnd(.012, .03), '#cfe6f2', 9).br = .3 + luzes.dia(); }
  luzes.desenha(cam);
  desenhaMarcas();
  if (iniciado){ mini(); hud(dt); }
}
luzes.poeNivel(nivelBase()); montaEu(); carrega(); povoa(0, true); ajusta(); luz(); placar(); menu(); requestAnimationFrame(quadro);
if (typeof window.__testePlantao === 'function') window.__testePlantao({J: () => J, eu, veics, bands, peds, ocs, escolta, W, chamado, flagrante, fuga, spawnOc, novaOc, entrega, algema, rende, alerta, carroTecla, usa, alvoUso, menuDP, menuCad, pausa, volta, comeca, passoHora, modo: () => modo, dentro: () => dentro, meu: () => meu, hora: v => v == null ? hora : (hora = v), ataca, morre, cam, camYaw: v => v == null ? camYaw : (camYaw = v), camPit: v => v == null ? camPit : (camPit = v), tecla, danoVeic, trocaArma, ganhaXP, luzes, renderer, cena, novoVeic, montaEu, peds, V3, anima, grafico: v => { grafico = v; luzes.poeNivel(nivelBase()); }, veicEntra: v => { dentro = meu = v; v.ia = null; }});
})();
