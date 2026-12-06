/* Último Abrigo — jogo: sobrevivência, combate, zumbis, hordas, saque, base, defesas, sobreviventes e interface.
   O mundo e os modelos vêm de mundo.js. */
(function(){
'use strict';
const S = Salao, fx = S.fx, T = window.THREE, $ = id => document.getElementById(id), K = 'ultimo-abrigo:';
const cv = $('c'), marcas = $('marcas'), g2 = marcas.getContext('2d'), st = $('stage');
function caixaSimples(t, p){ $('cx').innerHTML = `<h2>${t}</h2><p>${p}</p>`; }
if (!T){ caixaSimples('Não deu para carregar o 3D', 'Recarregue a página com internet ligada.'); return; }
let toque = window.matchMedia('(pointer: coarse)').matches, renderer;
try { renderer = new T.WebGLRenderer({canvas: cv, antialias: !toque, powerPreference: 'high-performance'}); }
catch(e){ caixaSimples('Seu navegador não abre jogos em 3D', 'Ative a aceleração de vídeo ou tente outro navegador.'); return; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, toque ? 1.2 : 1.5));
if (toque) st.classList.add('toque');

const PI = Math.PI, TAU = PI * 2, rnd = (a, b) => a + Math.random() * (b - a), ri = n => Math.floor(Math.random() * n), pega = a => a[ri(a.length)];
const angDif = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rumo = (dx, dz) => Math.atan2(dx, dz);
const num = n => Math.floor(n).toLocaleString('pt-BR');
const W = criaMundo(T, toque), {BASE, SLOTS, lim, mist, suave} = W;
const cena = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, .15, 520);
cena.background = new T.Color('#8a96a0'); cena.fog = new T.Fog('#8a96a0', 55, 240); cena.add(W.grupo);
const hemi = new T.HemisphereLight('#dfe8f0', '#4a4a3a', .7), sol = new T.DirectionalLight('#fff4e0', .6); cena.add(hemi, sol, sol.target);
const lanterna = new T.SpotLight('#fff2d0', 0, 38, .5, .55, 1); cena.add(lanterna, lanterna.target);
const luzFogo = new T.PointLight('#ff9a4a', 0, 26, 1.4); luzFogo.position.set(W.FOGUEIRA.x, 1.3, W.FOGUEIRA.z); cena.add(luzFogo);
const clarao = new T.PointLight('#ffd27a', 0, 14, 2); cena.add(clarao);

/* ---------- regras ---------- */
const ITENS = {madeira: 'Madeira', sucata: 'Sucata', pecas: 'Peças', pano: 'Pano', comida: 'Comida', agua: 'Água', remedio: 'Remédio'};
const RES = Object.keys(ITENS);
const ARMAS = {
  taco: {nome: 'Taco', corpo: true, dano: 24, alc: 2.3, arco: 1.4, cd: .62, gasto: 9, desc: 'Pancada básica'},
  facao: {nome: 'Facão', corpo: true, dano: 36, alc: 2.4, arco: 1.2, cd: .45, gasto: 7, custo: {sucata: 5, madeira: 2}, banc: 1, desc: 'Rápido e afiado'},
  machado: {nome: 'Machado', corpo: true, dano: 62, alc: 2.6, arco: 1.3, cd: .85, gasto: 14, custo: {sucata: 8, madeira: 4}, banc: 2, desc: 'Golpe pesado; corta árvores bem mais rápido'},
  pistola: {nome: 'Pistola', dano: 30, alc: 45, cd: .28, pente: 12, rec: 1.3, disp: .022, ruido: 40, coice: .026, custo: {sucata: 10, pecas: 5}, banc: 2, desc: '12 balas, tiro a tiro'},
  espingarda: {nome: 'Espingarda', dano: 14, chumbo: 8, alc: 20, cd: .85, pente: 6, rec: 2.2, disp: .085, ruido: 55, coice: .07, custo: {sucata: 14, pecas: 8}, banc: 3, desc: '8 chumbos por tiro, devastadora de perto'},
  rifle: {nome: 'Fuzil', dano: 26, alc: 60, cd: .11, pente: 30, rec: 2.1, disp: .028, ruido: 62, coice: .014, auto: true, custo: {sucata: 20, pecas: 14}, banc: 3, desc: 'Automático, 30 balas'},
};
const CORPO = ['taco', 'facao', 'machado'], FOGO = ['pistola', 'espingarda', 'rifle'];
const CAP = [0, 16, 24, 34, 48], MAXMUN = [0, 60, 120, 200, 300], COLETE = [0, .25, .45], HPA = [0, 400, 800, 1300, 2000], VAGAS = [0, 2, 4, 6, 8];
const MOCH = [null, null, {pano: 8, sucata: 3}, {pano: 14, sucata: 8, pecas: 2}, {pano: 20, sucata: 12, pecas: 6}];
const COLC = [null, {pano: 10, sucata: 8}, {sucata: 20, pecas: 8, pano: 6}];
const FAC = {
  abrigo: {nome: 'Abrigo', max: 4, desc: n => `Aguenta ${HPA[n]} de dano · ${VAGAS[n]} vagas para sobreviventes`, custo: [null, null, {madeira: 30, sucata: 15}, {madeira: 50, sucata: 40, pecas: 10}, {madeira: 80, sucata: 70, pecas: 25}]},
  bancada: {nome: 'Bancada', max: 3, desc: n => ['', 'Munição, facão, mochila e muros de metal', 'Pistola, machado, colete e torretas', 'Espingarda, fuzil e colete reforçado'][n], custo: [null, {madeira: 10, sucata: 4}, {madeira: 20, sucata: 15, pecas: 4}, {madeira: 30, sucata: 30, pecas: 12}]},
  horta: {nome: 'Horta', max: 3, prod: [0, 3, 6, 10], desc: n => `+${[0, 3, 6, 10][n]} comida por dia`, custo: [null, {madeira: 12, agua: 3}, {madeira: 20, pano: 4, agua: 6}, {madeira: 30, sucata: 10, agua: 10}]},
  coletor: {nome: 'Coletor de água', max: 3, prod: [0, 3, 6, 10], desc: n => `+${[0, 3, 6, 10][n]} água por dia`, custo: [null, {madeira: 8, pano: 4}, {madeira: 15, sucata: 8, pano: 6}, {sucata: 20, pecas: 5, pano: 8}]},
  enfermaria: {nome: 'Enfermaria', max: 3, desc: n => `Cura ${[0, 1.5, 3, 5][n]} de vida por segundo na base` + (n >= 2 ? ` · +${n - 1} remédio por dia` : ' · libera o remédio caseiro'), custo: [null, {madeira: 15, pano: 6}, {madeira: 20, pano: 12, remedio: 2}, {sucata: 15, pano: 16, pecas: 6}]},
  radio: {nome: 'Rádio', max: 2, desc: n => n === 1 ? 'Mostra no mapa onde há sobreviventes pedindo ajuda' : 'Mostra no mapa os lugares ainda não revistados e de onde vem a horda', custo: [null, {sucata: 10, pecas: 6}, {sucata: 20, pecas: 14}]},
};
const PECAS = {
  muro_m: {nome: 'Muro de madeira', desc: 'Barato. Os zumbis quebram em pouco tempo', custo: {madeira: 4}, hp: 160, w: 4, d: .5, h: 2.4},
  muro_f: {nome: 'Muro de metal', desc: 'Aguenta quase três vezes mais', custo: {sucata: 5, madeira: 1}, hp: 440, banc: 1, w: 4, d: .5, h: 2.6},
  portao: {nome: 'Portão', desc: 'Você passa, os zumbis não', custo: {madeira: 6, sucata: 2}, hp: 260, w: 4, d: .5, h: 2.4},
  espinhos: {nome: 'Estacas', desc: 'Ferem e atrasam quem pisa', custo: {madeira: 3, sucata: 2}, hp: 120, w: 4, d: 1.2, h: .7, chao: true},
  torreta: {nome: 'Torreta', desc: 'Atira sozinha nos zumbis perto (gasta munição)', custo: {sucata: 10, pecas: 6}, hp: 220, banc: 2, w: 1.4, d: 1.4, h: 1.6},
};
const ORDEM_PECAS = Object.keys(PECAS);
const PAPEIS = {
  catador: {nome: 'Catador', desc: '+2 madeira e +2 sucata por dia', prod: {madeira: 2, sucata: 2}},
  cozinheiro: {nome: 'Cozinheiro', desc: '+3 comida por dia', prod: {comida: 3}},
  medico: {nome: 'Médico', desc: '+1 remédio por dia e cura mais rápido na base', prod: {remedio: 1}},
  atirador: {nome: 'Atirador', desc: 'Atira nos zumbis que chegam perto da base (gasta munição)', prod: {}},
  mecanico: {nome: 'Mecânico', desc: '+1 peça por dia e conserta abrigo e defesas', prod: {pecas: 1}},
};
const ZT = {
  comum: {nome: 'Zumbi', hp: 45, anda: 1.1, corre: 3.3, dano: 9, cd: 1.1, r: .42, alt: 1},
  corredor: {nome: 'Corredor', hp: 32, anda: 1.4, corre: 5.6, dano: 7, cd: .8, r: .38, alt: .96},
  brutamonte: {nome: 'Brutamonte', hp: 260, anda: .9, corre: 2.6, dano: 26, cd: 1.6, r: .7, alt: 1.32, larg: 1.5},
  inchado: {nome: 'Inchado', hp: 38, anda: .9, corre: 2.6, dano: 6, cd: 1.2, r: .5, alt: 1, barriga: 1, explode: true},
};
const VAR_Z = [
  {pele: '#7a9a6a', camisa: '#4a3a3a', calca: '#2a2a3a', cabelo: '#2a2018'}, {pele: '#8aa070', camisa: '#3a4a5a', calca: '#3a3428', cabelo: '#4a3a2a'},
  {pele: '#6a8a6a', camisa: '#5a5a4a', calca: '#4a4a4a', cabelo: '#6a6a6a'}, {pele: '#9aa080', camisa: '#6a3a2a', calca: '#2a2a3a', cabelo: '#1a1a1a'},
  {pele: '#7a9478', camisa: '#7a7a6a', calca: '#3a3428', cabelo: '#2a2018'}, {pele: '#8a9a6a', camisa: '#2a4a3a', calca: '#4a3a3a', cabelo: '#8a6a3a'},
  {pele: '#6e8a70', camisa: '#8a8a8a', calca: '#2a2a2a', cabelo: '#3a2a1e'}, {pele: '#88987a', camisa: '#5a2a3a', calca: '#3a3a4a', cabelo: '#5a4a3a'},
].map(v => Object.assign(v, {sapato: '#2a2420'}));
const ROUPAS = [['#c89a74', '#3a6a8a', '#3a3a44', '#2a2018'], ['#8a6048', '#8a3a3a', '#2a2a3a', '#1a1a1a'], ['#e0b890', '#6a8a4a', '#4a4030', '#8a5a2a'], ['#a87858', '#5a4a7a', '#2a2a2a', '#3a2a1e'], ['#d8a880', '#c8a040', '#3a3428', '#5a3a1a'], ['#6a4a38', '#3a5a4a', '#4a4a5a', '#1a1a1a'], ['#c89a74', '#a85a3a', '#2a3a4a', '#d8c090'], ['#b08060', '#4a4a4a', '#5a4a3a', '#2a2018'], ['#e0b890', '#2a6a6a', '#3a3a44', '#6a3a1a'], ['#8a6048', '#7a7a3a', '#2a2a2a', '#3a3a3a']];
const DUR_H = 20; // segundos reais por hora do jogo (um dia = 8 minutos)

/* ---------- estado salvo ---------- */
const NOVO = dif => ({v: 1, dif: dif || 1, x: BASE.x - 2, z: BASE.z - 9, h: PI, hora: 7.5, dia: 1, noites: 0, hp: 100, fome: 85, sede: 85, energia: 100,
  bag: {comida: 2, agua: 2, remedio: 1}, est: {madeira: 18, sucata: 6, pecas: 0, pano: 4, comida: 3, agua: 3, remedio: 0},
  mun: 0, armas: ['taco'], arma: 'taco', corpo: 'taco', pente: {}, mochila: 1, colete: 0,
  fac: {abrigo: 1, bancada: 0, horta: 0, coletor: 0, enfermaria: 0, radio: 0}, abrigoHp: HPA[1], pecas: [], rev: {}, revT: [], cortes: {}, sobs: [], vistos: [], zonas: [],
  mortos: 0, coletado: 0, horda: null, hordaDia: 0, hordasVencidas: 0, mis: 0});
let J = S.store.get(K + 'jogo', null); const temSalvo = !!(J && J.v === 1);
J = Object.assign(NOVO(), temSalvo ? J : {});
for (const k of RES){ J.bag[k] = J.bag[k] || 0; J.est[k] = J.est[k] || 0; }
J.fac = Object.assign(NOVO().fac, J.fac); if (!J.armas.includes(J.arma)) J.arma = 'taco';
for (const k in J.cortes){ const a = W.arvores[k]; if (a && J.dia - J.cortes[k] < 2){ a.ok = false; W.poeArvore(+k); } else delete J.cortes[k]; }

const bagUso = () => RES.reduce((s, k) => s + (J.bag[k] || 0), 0), cap = () => CAP[J.mochila], maxMun = () => MAXMUN[J.mochila];
const tem = k => (J.est[k] || 0) + (J.bag[k] || 0);
const pode = c => !!c && RES.every(k => (c[k] || 0) <= tem(k));
function paga(c){ for (const k of RES){ let n = c[k] || 0; const a = Math.min(n, J.est[k]); J.est[k] -= a; n -= a; J.bag[k] = Math.max(0, J.bag[k] - n); } }
const custoTxt = c => c ? RES.filter(k => c[k]).map(k => `${c[k]} ${ITENS[k].toLowerCase()}`).join(', ') || 'grátis' : '';
const relogio = () => String(Math.floor(hora)).padStart(2, '0') + ':' + String(Math.floor(hora % 1 * 6) * 10).padStart(2, '0');
function guarda(k, n){ if (naBase){ J.est[k] += n; return n; } const c = Math.max(0, Math.min(n, cap() - bagUso())); J.bag[k] += c; return c; }
function ganhaMun(q){ const c = Math.max(0, Math.min(q, maxMun() - Math.floor(J.mun))); J.mun += c; return c; }
function salva(){
  if (!iniciado || J.fim) return; J.x = eu.x; J.z = eu.z; J.h = eu.h; J.hora = hora;
  J.hordaVivos = J.horda ? zumbis.filter(z => z.estado === 'horda' && !z.morto).length : 0;
  S.store.set(K + 'jogo', J); placar();
}
function placar(){
  const r = S.store.get(K + 'recorde', 0); if (J.noites > r) S.store.set(K + 'recorde', J.noites);
  $('sDias').textContent = J.noites; $('sMortos').textContent = num(J.mortos); $('sSob').textContent = J.sobs.length + '/' + W.SOBREV.length; $('sCol').textContent = num(J.coletado); $('sRec').textContent = Math.max(r, J.noites);
}

/* ---------- estado da partida ---------- */
let modo = 'menu', iniciado = false, hora = J.hora, tempo = 0, camYaw = J.h, camPit = .18, treme = 0, avT = 0, escuro = 0, zonaAtual = null, lento = 0, meio = 0;
let exausto = false, correTog = false, miraSeg = false, mouseAtk = false, padUsado = false, marcaAcerto = 0, hordaT = 0, abrigoAv = 0, recuo = 0;
let naBase = Math.hypot(J.x - BASE.x, J.z - BASE.z) < BASE.r - 1;
// câmera: terceira pessoa (padrão) ou primeira pessoa (mesma mecânica do Linha de Fogo: arma na tela, recuo na mira, zoom ao mirar)
let primeira = S.store.get(K + 'visao', '3p') === '1p', coice = 0, vmChute = 0, vmSaca = 0;
const fp = () => primeira && iniciado;
const ZOOM_1P = 1.35;

/* ---------- partículas e rastros de bala ---------- */
const NP = toque ? 240 : 480, part = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({transparent: true, opacity: .9, depthWrite: false}), NP);
part.frustumCulled = false; cena.add(part);
const ps = Array.from({length: NP}, () => ({t: -2})), mz = new T.Matrix4(), cz = new T.Color(); let ip = 0;
for (let i = 0; i < NP; i++){ part.setMatrixAt(i, mz.makeScale(0, 0, 0)); part.setColorAt(i, cz.set('#fff')); }
function solta(x, y, z, vx, vy, vz, vida, r, c, g){ const q = ps[ip = (ip + 1) % NP]; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.t = q.d = vida; q.r = r; q.c = c; q.g = g || 0; }
function passoPart(dt){
  for (let i = 0; i < NP; i++){
    const q = ps[i]; if (q.t <= -1) continue; q.t -= dt;
    if (q.t <= 0){ q.t = -2; part.setMatrixAt(i, mz.makeScale(0, 0, 0)); continue; }
    q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .03 && q.g){ q.y = .03; q.vx *= .5; q.vz *= .5; q.vy = 0; }
    const k = q.t / q.d, r = q.r * (q.g ? 1 : 1.6 - k * .8); mz.makeScale(r, r, r); mz.setPosition(q.x, q.y, q.z); part.setMatrixAt(i, mz); part.setColorAt(i, cz.set(q.c).multiplyScalar(.6 + k * .4));
  }
  part.instanceMatrix.needsUpdate = true; if (part.instanceColor) part.instanceColor.needsUpdate = true;
}
function sangue(x, y, z, n){ for (let i = 0; i < n; i++) solta(x, y, z, rnd(-2.5, 2.5), rnd(.5, 4), rnd(-2.5, 2.5), rnd(.4, .8), rnd(.05, .12), i % 3 ? '#6a0e0e' : '#3a0808', 14); }
function faisca(x, y, z){ for (let i = 0; i < 5; i++) solta(x, y, z, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), rnd(.15, .3), rnd(.03, .06), '#ffd27a', 12); }
function poeira(x, y, z){ for (let i = 0; i < 8; i++) solta(x + rnd(-1, 1), y, z + rnd(-1, 1), rnd(-1, 1), rnd(.5, 1.5), rnd(-1, 1), rnd(.6, 1.1), rnd(.25, .5), '#8a8070'); }
function lascas(x, y, z, c){ for (let i = 0; i < 7; i++) solta(x, y, z, rnd(-3, 3), rnd(1, 5), rnd(-3, 3), rnd(.4, .8), rnd(.06, .14), c || '#8a6236', 16); }
function explosao(x, y, z, n){ for (let i = 0; i < n; i++) solta(x, y, z, rnd(-7, 7), rnd(1, 9), rnd(-7, 7), rnd(.5, 1.2), rnd(.3, .9), i % 3 ? '#9aa04a' : '#5a5a3a', 5); }
function brilho(x, y, z, c){ solta(x + rnd(-.3, .3), y, z + rnd(-.3, .3), 0, rnd(.8, 1.6), 0, rnd(.5, .9), rnd(.05, .1), c || '#ffe27a'); }
const tracos = [], matTraco = new T.LineBasicMaterial({color: '#ffe7a0', transparent: true, opacity: .85});
function traco(a, b){
  let t = tracos.find(q => q.t <= 0);
  if (!t){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(6), 3)); t = {l: new T.Line(g, matTraco), t: 0}; t.l.frustumCulled = false; cena.add(t.l); tracos.push(t); }
  const p = t.l.geometry.attributes.position; p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true; t.l.visible = true; t.t = .05;
}

/* ---------- você ---------- */
const eu = {x: J.x, z: J.z, h: J.h, v: 0, fase: 0, atq: 0, atqDur: 1, atqFeito: true, atqK: 1, cd: 0, rec: 0, mira: false, foco: 0, morto: false, descanso: 0, empT: 0, passo: 0};
const P = W.pessoa({pele: '#c89a74', camisa: '#4a5a3a', calca: '#3a3a44', cabelo: '#3a2a1e', sapato: '#2a2018', mochila: '#6a4a2a'}); cena.add(P.g);
let armaM = null;
/* arma em primeira pessoa: cena própria desenhada por cima do mundo */
const vmCena = new T.Scene(), vmCam = new T.PerspectiveCamera(55, 1, .01, 10);
const vmHemi = new T.HemisphereLight('#dfe6ff', '#303040', .75), vmSol = new T.DirectionalLight('#ffffff', .45); vmSol.position.set(-1, 2, 1); vmCena.add(vmHemi, vmSol);
const vm = new T.Group(); vm.rotation.order = 'YXZ'; vm.scale.setScalar(.62); vm.position.set(.22, -.24, -.5); vmCena.add(vm);
const vmBase = new T.Matrix4().makeBasis(new T.Vector3(-1, 0, 0), new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0)); // arma do boneco (aponta para -Y) → aponta para a frente da câmera
const vmPele = new T.MeshLambertMaterial({color: '#c89a74'}), vmManga = new T.MeshLambertMaterial({color: '#4a5a3a'});
const vmClarao = new T.Mesh(new T.SphereGeometry(.07, 8, 6), new T.MeshBasicMaterial({color: '#ffd08a', transparent: true, opacity: .9, depthWrite: false}));
function montaVM(){
  while (vm.children.length) vm.remove(vm.children[0]);
  const a = W.arma(J.arma); a.quaternion.setFromRotationMatrix(vmBase); vm.add(a);
  const bx = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); vm.add(o); };
  bx(.13, .13, .15, vmPele, 0, -.07, .03); bx(.15, .15, .55, vmManga, .03, -.13, .36);
  if (!ARMAS[J.arma].corpo && J.arma !== 'pistola') bx(.12, .12, .14, vmPele, 0, -.02, -.4);
  a.geometry.computeBoundingBox(); const bb = a.geometry.boundingBox;
  vmClarao.position.set(0, (bb.min.z + bb.max.z) / 2 + .03, bb.min.y - .05); vmClarao.visible = false; vm.add(vmClarao);
}
function poeArma(){ if (armaM) P.mao.remove(armaM); armaM = W.arma(J.arma); P.mao.add(armaM); montaVM(); vmSaca = 1; }
poeArma();
const filtroEu = s => !(s.tipo === 'peca' && s.ref.d.t === 'portao');
const filtroTiro = s => s.tipo !== 'peca' && s.tipo !== 'cerca' && s.tipo !== 'saco' && s.tipo !== 'poste';
const filtroCam = s => s.tipo !== 'peca' && s.tipo !== 'cerca' && s.tipo !== 'poste' && s.tipo !== 'arvore' && s.tipo !== 'saco' && s.h > 1.3;

function trocaArma(id){
  if (!J.armas.includes(id) || J.arma === id) return;
  eu.atq = 0; eu.atqFeito = true; J.arma = id; if (ARMAS[id].corpo) J.corpo = id; eu.rec = 0; eu.cd = .25; poeArma(); S.sfx('reload', .4);
}
function slotArma(i){
  if (i === 0){ const tenho = CORPO.filter(a => J.armas.includes(a)); if (ARMAS[J.arma].corpo && tenho.length > 1) trocaArma(tenho[(tenho.indexOf(J.arma) + 1) % tenho.length]); else trocaArma(J.corpo); return; }
  const id = FOGO[i - 1]; if (J.armas.includes(id)) trocaArma(id); else S.toast(`Você ainda não tem ${ARMAS[id].nome.toLowerCase()}`, 1200);
}
function proxArma(d){ const tenho = [...CORPO, ...FOGO].filter(a => J.armas.includes(a)); trocaArma(tenho[(tenho.indexOf(J.arma) + (d || 1) + tenho.length) % tenho.length]); }
function ganhaArma(id){
  if (J.armas.includes(id)) return; J.armas.push(id);
  if (!ARMAS[id].corpo) J.pente[id] = Math.ceil(ARMAS[id].pente / 2); else if (CORPO.indexOf(id) > CORPO.indexOf(J.corpo)) J.corpo = id;
  const tecla = ARMAS[id].corpo ? 1 : FOGO.indexOf(id) + 2;
  aviso('Nova arma: ' + ARMAS[id].nome, (toque ? 'Toque em Arma para trocar' : `Tecla ${tecla} para usar`) + ' · ' + ARMAS[id].desc); S.sfx('power');
  trocaArma(id); chkMis();
}

/* ---------- combate ---------- */
const pivo = new T.Vector3(), mirDir = new T.Vector3(), tmpA = new T.Vector3(), tmpB = new T.Vector3(), rd = new T.Vector3(), dirBase = new T.Vector3(), boca = new T.Vector3(), impacto = new T.Vector3();
let camD = 0, camOmbro = .5, ultGiro = -9;
function ataca(){
  if (modo !== 'jogo' || eu.morto) return;
  if (cons.ativo){ poePeca(); return; }
  const A = ARMAS[J.arma];
  if (eu.cd > 0 || eu.rec > 0 || eu.atq > 0) return;
  if (A.corpo){
    const cansado = J.energia < A.gasto; J.energia = Math.max(0, J.energia - A.gasto); eu.descanso = .7;
    eu.atqK = cansado ? .5 : 1; eu.atq = eu.atqDur = A.cd * (cansado ? 1.6 : 1); eu.cd = eu.atqDur; eu.atqFeito = false; eu.foco = .6; S.sfx('whoosh', .35);
    return;
  }
  const p = J.pente[J.arma] || 0;
  if (p <= 0){ if (J.mun >= 1) recarrega(); else { eu.cd = .3; S.sfx('tick'); S.toast('Sem munição: revire delegacias e quartéis ou fabrique na Bancada', 1600); } return; }
  J.pente[J.arma] = p - 1; eu.cd = A.cd; eu.foco = .9; atira(A);
}
function esfera(o, d, cx, cy, cz, r){ const lx = cx - o.x, ly = cy - o.y, lz = cz - o.z, tca = lx * d.x + ly * d.y + lz * d.z; if (tca < 0) return -1; const d2 = lx * lx + ly * ly + lz * lz - tca * tca; if (d2 > r * r) return -1; return tca - Math.sqrt(r * r - d2); }
function atira(A){
  const o = cam.position, n = A.chumbo || 1, disp = A.disp * (eu.mira ? .35 : 1) * (eu.v > 5 ? 1.6 : 1);
  const base = dirBase.copy(mirDir);
  if (toque || padUsado){ // ajuda na mira no toque e no controle
    let mel = .24, alvo = null;
    for (const z of zumbis){ if (z.morto) continue; tmpA.set(z.x, 1.1 * z.sc, z.z).sub(o); const d = tmpA.length(); if (d > A.alc + camD) continue; const a = tmpA.normalize().angleTo(mirDir); if (a < mel){ mel = a; alvo = z; } }
    if (alvo) base.set(alvo.x, 1.15 * alvo.sc, alvo.z).sub(o).normalize();
  }
  if (fp()){ boca.copy(o).addScaledVector(base, .7); tmpB.set(1, 0, 0).applyQuaternion(cam.quaternion); boca.addScaledVector(tmpB, eu.mira ? 0 : .16); boca.y -= .15; }
  else { P.mao.getWorldPosition(boca); boca.addScaledVector(base, .55); }
  for (let i = 0; i < n; i++){
    rd.copy(base); rd.x += rnd(-disp, disp); rd.y += rnd(-disp, disp) * .7; rd.z += rnd(-disp, disp); rd.normalize();
    const d0 = camD, max = A.alc;
    let tg = d0 + W.raio(o.x + rd.x * d0, o.y + rd.y * d0, o.z + rd.z * d0, rd.x, rd.y, rd.z, max, filtroTiro), alvo = null, cab = false;
    if (rd.y < -1e-3){ const tc = -o.y / rd.y; if (tc < tg) tg = tc; }
    for (const z of zumbis){
      if (z.morto || Math.abs(z.x - eu.x) > max + 2 || Math.abs(z.z - eu.z) > max + 2) continue;
      const s = z.sc, w = z.T.larg || 1;
      let t = esfera(o, rd, z.x, 1.72 * s, z.z, .24 * s * w);
      if (t > d0 - .4 && t < tg){ tg = t; alvo = z; cab = true; }
      t = esfera(o, rd, z.x, 1.12 * s, z.z, .45 * s * w); if (t > d0 - .4 && t < tg){ tg = t; alvo = z; cab = false; }
      t = esfera(o, rd, z.x, .5 * s, z.z, .32 * s * w); if (t > d0 - .4 && t < tg){ tg = t; alvo = z; cab = false; }
    }
    impacto.set(o.x + rd.x * tg, o.y + rd.y * tg, o.z + rd.z * tg);
    if (alvo) feriZumbi(alvo, A.dano * (cab ? 2.2 : 1) * rnd(.9, 1.1), rd, cab, A.chumbo ? .12 : .2);
    else if (tg < d0 + max - .1) faisca(impacto.x, impacto.y, impacto.z);
    if (i < 3) traco(boca, impacto);
  }
  S.sfx('shot', A.chumbo ? 1 : A.auto ? .6 : .75); clarao.position.copy(boca); clarao.intensity = 2.6; recuo = A.chumbo ? .5 : .22;
  if (fp()){ coice += A.coice * (eu.mira ? .6 : 1); vmChute = 1; }
  treme = Math.max(treme, A.chumbo ? .16 : .06); fx.vibrar(A.chumbo ? 40 : 15); barulho(eu.x, eu.z, A.ruido);
}
function recarrega(){
  const A = ARMAS[J.arma]; if (A.corpo || eu.rec > 0 || modo !== 'jogo') return;
  if ((J.pente[J.arma] || 0) >= A.pente) return; if (J.mun < 1){ S.toast('Sem munição de reserva', 1200); return; }
  eu.rec = A.rec; S.sfx('reload');
}
function fimRecarga(){ const A = ARMAS[J.arma]; if (A.corpo) return; const p = J.pente[J.arma] || 0, n = Math.min(A.pente - p, Math.floor(J.mun)); J.pente[J.arma] = p + n; J.mun -= n; }
function golpe(){
  const A = ARMAS[J.arma]; let n = 0;
  for (const z of zumbis){
    if (z.morto) continue; const d = dist(z, eu); if (d > A.alc + z.T.r) continue;
    if (Math.abs(angDif(rumo(z.x - eu.x, z.z - eu.z), eu.h)) > A.arco / 2 && d > .9) continue;
    feriZumbi(z, A.dano * eu.atqK * rnd(.9, 1.1), {x: (z.x - eu.x) / (d || 1), y: 0, z: (z.z - eu.z) / (d || 1)}, false, 1.1 * eu.atqK); n++;
  }
  if (n){ S.sfx('capture'); treme = Math.max(treme, .12); fx.vibrar(25); }
}
function empurrao(){
  if (modo !== 'jogo' || eu.morto || eu.empT > 0 || cons.ativo) return;
  if (J.energia < 18){ S.toast('Sem fôlego', 900); return; }
  J.energia -= 18; eu.descanso = .7; eu.empT = 1; eu.foco = .5; S.sfx('whoosh', .6);
  for (const z of zumbis){ if (z.morto) continue; const d = dist(z, eu); if (d > 2.4 + z.T.r || Math.abs(angDif(rumo(z.x - eu.x, z.z - eu.z), camYaw)) > 1.1) continue; const k = z.T.larg ? .4 : 1; z.x += (z.x - eu.x) / (d || 1) * 2.2 * k; z.z += (z.z - eu.z) / (d || 1) * 2.2 * k; z.atord = Math.max(z.atord, 1.1 * k); }
}
function feriZumbi(z, d, dir, cab, emp){
  if (z.morto) return;
  z.hp -= d; z.ver = 3; z.atord = Math.max(z.atord, cab ? .3 : .12);
  if (dir && emp){ const k = z.T.larg ? .3 : 1; z.x += dir.x * emp * k; z.z += dir.z * emp * k; }
  sangue(z.x, (cab ? 1.72 : 1.1) * z.sc, z.z, cab ? 10 : 5);
  if (z.estado !== 'horda') z.estado = 'caca';
  marcaAcerto = cab ? .22 : .14;
  if (z.hp <= 0) mataZumbi(z, cab); else if (Math.random() < .3) S.sfx(cab ? 'head' : 'hit');
}
function feriEu(v){
  if (eu.morto || modo !== 'jogo') return;
  v *= (1 - COLETE[J.colete]); J.hp -= v; buscaT = 0;
  $('dor').style.opacity = Math.min(1, +$('dor').style.opacity + v / 25); S.sfx('hurt'); fx.vibrar(40); treme = Math.max(treme, .15);
  if (J.hp <= 0) morre();
}

/* ---------- zumbis ---------- */
const zumbis = [], MAXZ = toque ? 24 : 36;
function criaZumbi(tipo, x, z, horda){
  const Z = ZT[tipo], v = pega(VAR_Z), cfg = Object.assign({}, v, {zumbi: true, larg: Z.larg || 1, barriga: Z.barriga || 0, olho: tipo === 'corredor' ? '#ff5a3a' : '#ffe04a', alt: Z.alt * .92});
  if (tipo === 'inchado') cfg.pele = '#a8a26a'; if (tipo === 'brutamonte'){ cfg.camisa = '#3a3a3a'; cfg.calca = '#2a2a2a'; }
  const m = W.pessoa(cfg); m.g.rotation.order = 'YXZ'; cena.add(m.g);
  const hp = Z.hp * (1 + (J.dia - 1) * .035);
  const o = {tipo, T: Z, sc: cfg.alt, x, z, h: rnd(0, TAU), hp, max: hp, estado: horda ? 'horda' : 'vaga', v: 0, fase: rnd(0, TAU), cd: 0, atord: 0, atq: 0, wp: null, wpT: 0, m, morto: 0, ver: 0, gem: rnd(2, 9), som: null};
  zumbis.push(o); return o;
}
function tiraZumbi(z){ const i = zumbis.indexOf(z); if (i >= 0) zumbis.splice(i, 1); cena.remove(z.m.g); }
function tipoZ(horda){
  const n = J.dia, r = Math.random(), noite = escuro > .5, zona = W.zonaEm(eu.x, eu.z);
  const pB = (n >= 3 || (zona && zona.id === 'quartel') ? .035 + Math.min(.08, n * .006) + (horda ? .03 : 0) + (zona && zona.id === 'quartel' && !horda ? .06 : 0) : 0);
  const pI = n >= 2 || horda ? .1 : 0, pC = (noite || horda ? .26 : .12) + Math.min(.12, n * .01);
  return r < pB ? 'brutamonte' : r < pB + pI ? 'inchado' : r < pB + pI + pC ? 'corredor' : 'comum';
}
let povoaT = 0;
function povoa(dt, forca){
  if (!forca){ povoaT -= dt; if (povoaT > 0) return; povoaT = .5; }
  const zona = W.zonaEm(eu.x, eu.z), dens = zona ? zona.dens : .5, noite = escuro > .5;
  const quer = Math.round(Math.min(MAXZ, (5 + dens * 11) * (noite ? 1.5 : 1) * (.8 + J.dif * .2)));
  if (zumbis.filter(z => !z.morto && z.estado !== 'horda').length >= quer) return;
  for (let t = 0; t < 6; t++){
    const a = rnd(0, TAU), r = noite ? rnd(32, 62) : rnd(44, 80), x = eu.x + Math.sin(a) * r, z = eu.z + Math.cos(a) * r;
    if (Math.abs(x) > W.M - 6 || Math.abs(z) > W.M - 6 || Math.hypot(x - BASE.x, z - BASE.z) < BASE.r + 22) continue;
    if (!forca && Math.abs(angDif(a, camYaw)) < .7 && r < 60 && Math.random() < .7) continue;
    if (!W.livre(x - .7, z - .7, x + .7, z + .7)) continue;
    criaZumbi(tipoZ(false), x, z, false); return;
  }
}
function barulho(x, z, r){
  for (const o of zumbis){ if (o.morto || o.estado === 'horda' || o.estado === 'caca') continue; const d = Math.hypot(o.x - x, o.z - z); if (d < r){ o.estado = d < r * .45 ? 'caca' : 'ouve'; o.som = {x: x + rnd(-3, 3), z: z + rnd(-3, 3)}; } }
}
function geme(z, forte){ const d = dist(z, eu); if (d > 26) return; const v = (1 - d / 26) * (forte ? 1.4 : 1), f = z.T.larg ? 55 : z.tipo === 'corredor' ? 120 : 82; S.nota(f + rnd(-8, 8), .7, 'sawtooth', .011 * v); S.nota(f * 1.5 + rnd(-6, 6), .5, 'sawtooth', .006 * v, .12); }
function animaZumbi(z, dt){
  const p = z.m, a = Math.min(1, z.v / 3) * .6 + .08, s = Math.sin(z.fase); if (z.atq > 0) z.atq -= dt;
  const at = z.atq > 0 ? .7 : 0;
  p.pE.rotation.x = s * a; p.pD.rotation.x = -s * a;
  p.bE.rotation.x = -1.3 + Math.sin(z.fase * .5) * .15 - at; p.bD.rotation.x = -1.4 + Math.cos(z.fase * .5) * .15 - at;
  p.corpo.rotation.x = .14 + (z.tipo === 'corredor' ? .22 : 0) + (z.atq > 0 ? .2 : 0); p.corpo.rotation.z = Math.sin(z.fase * .5) * .08; p.cab.rotation.z = Math.sin(z.fase * .3) * .25;
  p.corpo.position.y = .9 + Math.abs(Math.cos(z.fase)) * .04;
}
function pecaPerto(z, r){ let best = null, bd = r; for (const rt of pecasRT){ if (!rt.s) continue; const s = rt.s, dx = z.x - lim(z.x, s.x0, s.x1), dz = z.z - lim(z.z, s.z0, s.z1), d = Math.hypot(dx, dz); if (d < bd){ bd = d; best = rt; } } return best; }
function passoZumbis(dt){
  const noite = escuro > .5, visao = noite ? 15 : 24, vivo = !eu.morto, esp = pecasRT.filter(rt => rt.d.t === 'espinhos');
  for (let i = zumbis.length - 1; i >= 0; i--){
    const z = zumbis[i], Z = z.T, m = z.m;
    if (z.morto){
      z.morto += dt; m.g.rotation.x = -Math.min(PI / 2, z.morto * 5); m.corpo.rotation.x = 0;
      if (z.morto > 4) m.g.position.y = -(z.morto - 4) * .3; if (z.morto > 7) tiraZumbi(z); continue;
    }
    const dx = eu.x - z.x, dz = eu.z - z.z, d = Math.hypot(dx, dz);
    if (z.estado !== 'horda' && d > 130){ tiraZumbi(z); continue; }
    if (vivo && (z.estado === 'vaga' || z.estado === 'ouve') && d < visao * (eu.v > 5 ? 1.3 : 1)){ z.estado = 'caca'; if (Math.random() < .5) geme(z, true); }
    if (z.estado === 'caca' && (d > visao * 2.6 || !vivo)) z.estado = 'vaga';
    let tx = z.x, tz = z.z, vel = 0, euAlvo = false;
    if (z.estado === 'horda'){ if (vivo && d < 14){ tx = eu.x; tz = eu.z; euAlvo = true; } else { tx = BASE.x; tz = BASE.z; } vel = Z.corre * .8; }
    else if (z.estado === 'caca'){ tx = eu.x; tz = eu.z; vel = Z.corre; euAlvo = true; }
    else if (z.estado === 'ouve'){ tx = z.som.x; tz = z.som.z; vel = Z.corre * .6; if (Math.hypot(tx - z.x, tz - z.z) < 3) z.estado = 'vaga'; }
    else { z.wpT -= dt; if (!z.wp || z.wpT <= 0){ z.wp = {x: z.x + rnd(-14, 14), z: z.z + rnd(-14, 14)}; z.wpT = rnd(4, 10); } tx = z.wp.x; tz = z.wp.z; vel = Math.hypot(tx - z.x, tz - z.z) > 1.5 ? Z.anda : 0; }
    if (noite) vel *= 1.12;
    if (z.atord > 0){ z.atord -= dt; vel *= .1; }
    for (const rt of esp){
      const P0 = PECAS.espinhos, im = rt.d.r % 2 === 1, hw = (im ? P0.d : P0.w) / 2 + Z.r, hd = (im ? P0.w : P0.d) / 2 + Z.r;
      if (Math.abs(z.x - rt.d.x) < hw && Math.abs(z.z - rt.d.z) < hd){ vel *= .45; z.hp -= 18 * dt; rt.d.hp -= 4 * dt; if (Math.random() < dt * 5) sangue(z.x, .4, z.z, 2); if (rt.d.hp <= 0) removePeca(rt); }
    }
    if (z.hp <= 0){ mataZumbi(z); continue; }
    const alcance = Z.r + .8;
    z.h += angDif(rumo(tx - z.x, tz - z.z), z.h) * Math.min(1, dt * 5);
    if (!(euAlvo && d < alcance)){ z.x += Math.sin(z.h) * vel * dt; z.z += Math.cos(z.h) * vel * dt; z.v = vel; } else z.v = 0;
    const s = W.empurra(z, Z.r, null);
    if (Math.abs(z.x) > W.M || Math.abs(z.z) > W.M){ z.x = lim(z.x, -W.M, W.M); z.z = lim(z.z, -W.M, W.M); }
    z.cd -= dt;
    if (Z.explode && euAlvo && d < 1.9){ mataZumbi(z); continue; }
    if (s && z.cd <= 0 && (z.estado === 'horda' || z.estado === 'caca') && (s.tipo === 'peca' || (s.tipo === 'abrigo' && z.estado === 'horda'))){
      z.cd = Z.cd; z.atq = .35;
      if (s.tipo === 'peca') feriPeca(s.ref, Z.dano * 1.3); else feriAbrigo(Z.dano);
      if (d < 40) S.sfx('thud', .5 * (1 - d / 40));
    } else if (euAlvo && d > .01 && d < alcance + .2 && z.cd <= 0 && vivo){
      z.cd = Z.cd;
      if (W.raio(z.x, 1, z.z, dx / d, 0, dz / d, d, q => q.tipo === 'peca') < d - .2){ const rt = pecaPerto(z, Z.r + .9); if (rt){ z.atq = .35; feriPeca(rt, Z.dano * 1.3); } }
      else { z.atq = .35; feriEu(Z.dano * J.dif); }
    }
    z.fase += dt * (1.5 + z.v * 1.6); animaZumbi(z, dt);
    m.g.position.set(z.x, 0, z.z); m.g.rotation.y = z.h;
    if (z.ver > 0) z.ver -= dt;
    z.gem -= dt; if (z.gem <= 0){ z.gem = rnd(4, 11); geme(z); }
  }
  for (let i = 0; i < zumbis.length; i++){
    const a = zumbis[i]; if (a.morto) continue;
    for (let j = i + 1; j < zumbis.length; j++){
      const b = zumbis[j]; if (b.morto) continue; const dx = a.x - b.x, dz = a.z - b.z, r = a.T.r + b.T.r;
      if (Math.abs(dx) > r || Math.abs(dz) > r) continue; const d = Math.hypot(dx, dz);
      if (d < r && d > 1e-3){ const k = (r - d) / d * .5; a.x += dx * k; a.z += dz * k; b.x -= dx * k; b.z -= dz * k; }
    }
    if (!eu.morto){ const dx = eu.x - a.x, dz = eu.z - a.z, d = Math.hypot(dx, dz), r = .38 + a.T.r; if (d < r && d > 1e-3){ const k = (r - d) / d * .5; eu.x += dx * k; eu.z += dz * k; a.x -= dx * k; a.z -= dz * k; } }
  }
}
function mataZumbi(z, cab){
  if (z.morto) return; z.morto = .001; z.v = 0; J.mortos++;
  for (const o of z.m.cab.children) o.visible = false;
  sangue(z.x, 1, z.z, cab ? 16 : 10);
  if (z.T.explode) explode(z.x, z.z);
  else if (Math.random() < (z.T.larg ? .6 : .13)) soltaSaco(z.x, z.z, !!z.T.larg);
  if (Math.random() < .5) S.sfx('stomp', .5);
}
function explode(x, z){
  explosao(x, 1, z, 30); S.sfx('boom', .7); treme = Math.max(treme, .45); fx.vibrar([40, 30, 60]);
  const d = Math.hypot(eu.x - x, eu.z - z); if (d < 4.6) feriEu(34 * (1 - d / 5));
  for (const o of zumbis){ if (o.morto) continue; const e = Math.hypot(o.x - x, o.z - z); if (e < 4.6 && e > .01) feriZumbi(o, 75 * (1 - e / 5), {x: (o.x - x) / e, y: 0, z: (o.z - z) / e}, false, 1.5); }
  for (const rt of pecasRT.slice()) if (Math.hypot(rt.d.x - x, rt.d.z - z) < 4.6) feriPeca(rt, 90);
  if (Math.hypot(BASE.x - x, BASE.z - z) < 9) feriAbrigo(40);
  barulho(x, z, 40);
}

/* ---------- horda da noite ---------- */
function iniciaHorda(){
  const n = Math.round((4 + J.noites * 3 + Math.pow(J.noites, 1.35)) * J.dif);
  J.hordaDia = J.dia; J.horda = {resta: n, total: n, a: J.hordaA != null ? J.hordaA : rnd(0, TAU)}; J.hordaA = null; hordaT = 2;
  aviso('A horda chegou!', `${n} zumbis vindo para o abrigo. Defenda-o até o amanhecer`, true); S.sfx('lose'); fx.vibrar([80, 60, 80]);
}
function passoHorda(dt){
  if (!J.horda) return;
  hordaT -= dt;
  const vivos = zumbis.filter(z => z.estado === 'horda' && !z.morto).length;
  if (J.horda.resta > 0 && hordaT <= 0 && vivos < (toque ? 20 : 30)){
    hordaT = rnd(.4, 1.1); J.horda.resta--;
    for (let t = 0; t < 8; t++){
      const a = J.horda.a + rnd(-.7, .7) + (Math.random() < .25 ? PI : 0), r = rnd(80, 96), x = lim(BASE.x + Math.sin(a) * r, -W.M + 5, W.M - 5), z = lim(BASE.z + Math.cos(a) * r, -W.M + 5, W.M - 5);
      if (!W.livre(x - .7, z - .7, x + .7, z + .7)) continue; criaZumbi(tipoZ(true), x, z, true); break;
    }
  }
  if (J.horda.resta <= 0 && vivos === 0){
    const t = J.horda.total; J.horda = null; J.hordasVencidas++;
    const mun = ganhaMun(8 + Math.round(t * .8)); J.est.sucata += 3 + Math.round(t / 4);
    aviso('Horda vencida!', `Você juntou o que sobrou: +${mun} munição e +${3 + Math.round(t / 4)} sucata`); S.sfx('win'); salva();
  }
}
function feriAbrigo(v){
  if (J.fim) return; J.abrigoHp -= v;
  if (abrigoAv <= 0 && dist(eu, BASE) > 25){ abrigoAv = 12; aviso('O abrigo está sendo atacado!', `Vida do abrigo: ${Math.max(0, Math.ceil(J.abrigoHp))}`, true); }
  if (J.abrigoHp <= 0) caiAbrigo();
}
function feriPeca(rt, v){
  if (!pecasRT.includes(rt)) return; rt.d.hp -= v; lascas(rt.d.x + rnd(-1, 1), rnd(.5, 2), rt.d.z + rnd(-1, 1), rt.d.t === 'muro_f' || rt.d.t === 'torreta' ? '#8a8e94' : '#8a6236');
  if (rt.d.hp <= 0){ poeira(rt.d.x, .6, rt.d.z); if (dist(rt.d, eu) < 60) S.sfx('break'); removePeca(rt); if (dist(eu, BASE) > 30) S.toast(PECAS[rt.d.t].nome + ' destruído na base!', 1600); }
}

/* ---------- base: instalações, defesas e construção ---------- */
const facM = {}, facS = {};
function montaFac(id){
  const sl = SLOTS[id], n = J.fac[id];
  if (facM[id]) cena.remove(facM[id]);
  const m = W.facil(id, n); m.position.set(BASE.x + sl.x, 0, BASE.z + sl.z); m.rotation.y = sl.r * PI / 2; cena.add(m); facM[id] = m;
  if (id !== 'abrigo' && n && !sl.livre && !facS[id]) facS[id] = W.caixaRot(BASE.x + sl.x, BASE.z + sl.z, sl.w, sl.d, sl.r, 2.4, 'abrigo');
}
for (const id in SLOTS) montaFac(id);
const pecasRT = [];
function criaPecaRT(d){
  const P0 = PECAS[d.t], o = W.peca(d.t); o.g.position.set(d.x, 0, d.z); o.g.rotation.y = d.r * PI / 2; cena.add(o.g);
  const rt = {d, g: o.g, cab: o.cab, cd: rnd(0, .5)}; if (!P0.chao) rt.s = W.caixaRot(d.x, d.z, P0.w, P0.d, d.r, P0.h, 'peca', rt); pecasRT.push(rt); return rt;
}
function removePeca(rt){ const i = pecasRT.indexOf(rt); if (i < 0) return; pecasRT.splice(i, 1); cena.remove(rt.g); if (rt.s) W.tira(rt.s); const j = J.pecas.indexOf(rt.d); if (j >= 0) J.pecas.splice(j, 1); }
J.pecas.forEach(criaPecaRT);
function passoPecas(dt){
  for (const rt of pecasRT){
    if (rt.d.t !== 'torreta') continue;
    rt.cd -= dt; let alvo = null, md = 24;
    for (const z of zumbis){ if (z.morto) continue; const d = Math.hypot(z.x - rt.d.x, z.z - rt.d.z); if (d < md){ md = d; alvo = z; } }
    if (!alvo) continue;
    const a = rumo(alvo.x - rt.d.x, alvo.z - rt.d.z) - rt.g.rotation.y; rt.cab.rotation.y += angDif(a, rt.cab.rotation.y) * Math.min(1, dt * 10);
    if (rt.cd > 0 || Math.abs(angDif(a, rt.cab.rotation.y)) > .3) continue;
    if (J.mun < .5){ rt.cd = 1.5; rt.semMun = 2; continue; }
    J.mun -= .5; rt.cd = .42; rt.semMun = 0;
    tmpA.set(rt.d.x + Math.sin(a + rt.g.rotation.y) * 1, 1.25, rt.d.z + Math.cos(a + rt.g.rotation.y) * 1); tmpB.set(alvo.x, 1.1 * alvo.sc, alvo.z); traco(tmpA, tmpB);
    feriZumbi(alvo, 15, {x: (alvo.x - rt.d.x) / md, y: 0, z: (alvo.z - rt.d.z) / md}, false, .15);
    const de = dist(rt.d, eu); if (de < 70) S.sfx('shot', .35 * (1 - de / 70));
  }
}
const cons = {ativo: false, t: 'muro_m', r: 0, x: 0, z: 0, ok: false, motivo: '', fant: null};
const matFant = new T.MeshBasicMaterial({color: '#7affa0', transparent: true, opacity: .45, depthWrite: false});
function entraCons(t){
  if (modo !== 'jogo' && modo !== 'base') return;
  if (!naBase){ S.toast('Só dá para construir dentro das estacas amarelas do abrigo', 1800); return; }
  if (t) cons.t = t; cons.ativo = true; montaFant(); S.sfx('tick');
}
function saiCons(){ cons.ativo = false; if (cons.fant){ cena.remove(cons.fant); cons.fant = null; } }
function montaFant(){ if (cons.fant) cena.remove(cons.fant); const o = W.peca(cons.t); o.g.traverse(q => { if (q.isMesh) q.material = matFant; }); cons.fant = o.g; cena.add(o.g); }
function proxPeca(d){ cons.t = ORDEM_PECAS[(ORDEM_PECAS.indexOf(cons.t) + (d || 1) + ORDEM_PECAS.length) % ORDEM_PECAS.length]; montaFant(); S.sfx('tick'); }
function giraPeca(){ cons.r = (cons.r + 1) % 2; S.sfx('tick'); }
const sobrepoe = (ax, az, aw, ad, bx, bz, bw, bd) => { const ox = Math.min(ax + aw, bx + bw) - Math.max(ax - aw, bx - bw), oz = Math.min(az + ad, bz + bd) - Math.max(az - ad, bz - bd); return ox > 0 && oz > 0 ? ox * oz : 0; };
function passoCons(){
  if (!cons.ativo) return;
  if (!naBase){ saiCons(); S.toast('Saiu da área de construção', 1400); return; }
  const P0 = PECAS[cons.t], f = cons.t === 'torreta' ? 2.6 : 3.4, g = cons.t === 'torreta' ? 1 : 2;
  const x = eu.x + Math.sin(camYaw) * f, z = eu.z + Math.cos(camYaw) * f;
  cons.x = BASE.x + Math.round((x - BASE.x) / g) * g; cons.z = BASE.z + Math.round((z - BASE.z) / g) * g;
  const im = cons.r % 2 === 1, hw = (im ? P0.d : P0.w) / 2, hd = (im ? P0.w : P0.d) / 2;
  let mot = '', ocup = false;
  W.consulta(cons.x - hw, cons.z - hd, cons.x + hw, cons.z + hd, s => { if (ocup) return; const a = sobrepoe(cons.x, cons.z, hw, hd, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, (s.x1 - s.x0) / 2, (s.z1 - s.z0) / 2); if (a > (s.tipo === 'peca' ? .1 : .01)) ocup = true; });
  if (Math.hypot(cons.x - BASE.x, cons.z - BASE.z) > BASE.r - 1) mot = 'Fora da área do abrigo';
  else if (ocup) mot = 'Espaço ocupado';
  else if (J.pecas.some(q => { const Q = PECAS[q.t], qi = q.r % 2 === 1; return sobrepoe(cons.x, cons.z, hw, hd, q.x, q.z, (qi ? Q.d : Q.w) / 2, (qi ? Q.w : Q.d) / 2) > .1; })) mot = 'Já tem uma defesa aqui';
  else if (Object.keys(SLOTS).some(id => { const sl = SLOTS[id], si = sl.r % 2 === 1; return sobrepoe(cons.x, cons.z, hw, hd, BASE.x + sl.x, BASE.z + sl.z, (si ? sl.d : sl.w) / 2 + .6, (si ? sl.w : sl.d) / 2 + .6) > 0; })) mot = 'Lugar reservado para uma instalação';
  else if (!P0.chao && Math.abs(eu.x - cons.x) < hw + .45 && Math.abs(eu.z - cons.z) < hd + .45) mot = 'Você está no caminho';
  else if (P0.banc && J.fac.bancada < P0.banc) mot = `Precisa da Bancada nível ${P0.banc}`;
  else if (!pode(P0.custo)) mot = 'Falta material: ' + custoTxt(P0.custo);
  cons.ok = !mot; cons.motivo = mot;
  cons.fant.position.set(cons.x, .02, cons.z); cons.fant.rotation.y = cons.r * PI / 2; matFant.color.set(mot ? '#ff6a5a' : '#7affa0');
}
function poePeca(){
  if (!cons.ativo) return;
  if (!cons.ok){ S.sfx('error'); S.toast(cons.motivo, 1400); return; }
  const P0 = PECAS[cons.t]; paga(P0.custo);
  const d = {t: cons.t, x: cons.x, z: cons.z, r: cons.r, hp: P0.hp}; J.pecas.push(d); criaPecaRT(d);
  S.sfx('thud'); poeira(cons.x, .4, cons.z); salva(); chkMis();
}
function desmonta(){
  if (!cons.ativo) return;
  let best = null, bd = 3.2; for (const rt of pecasRT){ const d = Math.hypot(rt.d.x - cons.x, rt.d.z - cons.z); if (d < bd){ bd = d; best = rt; } }
  if (!best){ S.toast('Mire numa defesa para desmontar', 1400); return; }
  const P0 = PECAS[best.d.t], k = Math.max(0, best.d.hp) / P0.hp * .5; for (const r of RES) if (P0.custo[r]) J.est[r] += Math.floor(P0.custo[r] * k);
  poeira(best.d.x, .5, best.d.z); removePeca(best); S.sfx('break'); salva();
}
const reqFac = (id, n) => id === 'abrigo' ? (J.fac.bancada < n - 1 ? `Precisa da Bancada nível ${n - 1}` : '') : n >= 2 && J.fac.abrigo < n ? `Precisa do Abrigo nível ${n}` : '';
function melhora(id){
  const n = J.fac[id] + 1, c = FAC[id].custo[n]; if (!c || reqFac(id, n) || !pode(c)) return;
  paga(c); J.fac[id] = n; if (id === 'abrigo') J.abrigoHp += HPA[n] - HPA[n - 1];
  montaFac(id); poeira(BASE.x + SLOTS[id].x, .6, BASE.z + SLOTS[id].z); S.sfx('power'); S.toast(`${FAC[id].nome} ${n > 1 ? 'melhorado para o nível ' + n : 'construído'}`, 1800); salva(); chkMis();
}
function custoConserto(){
  const c = {madeira: 0, sucata: 0}; let n = 0;
  const fa = HPA[J.fac.abrigo] - J.abrigoHp; if (fa > 1){ c.madeira += Math.ceil(fa / 25); c.sucata += Math.ceil(fa / 50); n++; }
  for (const q of J.pecas){ const P0 = PECAS[q.t], k = 1 - q.hp / P0.hp; if (k > .02){ n++; for (const r of ['madeira', 'sucata']) if (P0.custo[r]) c[r] += Math.ceil(P0.custo[r] * k); } }
  return n ? {c, n} : null;
}

/* ---------- sobreviventes ---------- */
const npcs = [];
function criaNpc(s, i, naBase){
  const r = ROUPAS[i % ROUPAS.length], m = W.pessoa({pele: r[0], camisa: r[1], calca: r[2], cabelo: r[3], sapato: '#2a2018', mochila: naBase ? '' : '#5a4a3a'});
  if (s.papel === 'atirador'){ m.mao.add(W.arma('rifle')); } else if (s.papel === 'mecanico' || s.papel === 'catador') m.mao.add(W.arma('machado'));
  cena.add(m.g);
  const n = {s, m, x: s.x, z: s.z, h: rnd(0, TAU), base: naBase, wp: null, wpT: 0, cd: rnd(0, 1), fase: rnd(0, 6), v: 0, mira: 0};
  if (naBase) posBase(n);
  npcs.push(n); return n;
}
function posBase(n){ for (let t = 0; t < 20; t++){ const a = rnd(0, TAU), r = rnd(7, 15), x = BASE.x + Math.sin(a) * r, z = BASE.z + Math.cos(a) * r; if (W.livre(x - .5, z - .5, x + .5, z + .5)){ n.x = x; n.z = z; return; } } n.x = BASE.x + 3; n.z = BASE.z - 8; }
W.SOBREV.forEach((s, i) => { const salvo = J.sobs.find(q => q.id === s.id); criaNpc(salvo ? Object.assign({}, s, salvo) : s, i, !!salvo); });
const conta = p => J.sobs.filter(s => s.papel === p).length;
function resgata(n){
  if (J.sobs.length >= VAGAS[J.fac.abrigo]){ aviso('Sem lugar no abrigo', `Melhore o Abrigo para caber mais gente (hoje são ${VAGAS[J.fac.abrigo]} vagas)`, true); S.sfx('error'); return; }
  J.sobs.push({id: n.s.id, nome: n.s.nome, papel: n.s.papel}); n.base = true; posBase(n);
  aviso(`${n.s.nome} vai para o abrigo`, PAPEIS[n.s.papel].nome + ': ' + PAPEIS[n.s.papel].desc); S.sfx('oneup'); salva(); chkMis();
}
function passoNpcs(dt){
  for (const n of npcs){
    const p = n.m;
    if (!n.base){
      n.fase += dt * 5; const d = dist(n, eu);
      if (d < 70 && !J.vistos.includes(n.s.id)){ J.vistos.push(n.s.id); }
      if (d < 30) n.h += angDif(rumo(eu.x - n.x, eu.z - n.z), n.h) * Math.min(1, dt * 3);
      p.bE.rotation.x = -2.7 + Math.sin(n.fase) * .35; p.bE.rotation.z = .25 + Math.sin(n.fase) * .2; p.bD.rotation.x = d < 30 ? -.2 : -2.5 + Math.cos(n.fase) * .3;
      p.pE.rotation.x = p.pD.rotation.x = 0;
    } else {
      n.cd -= dt; n.mira -= dt; let alvo = null;
      if (n.s.papel === 'atirador'){
        let md = 30; for (const z of zumbis){ if (z.morto || dist(z, BASE) > 42) continue; const d = dist(z, n); if (d < md){ md = d; alvo = z; } }
        if (alvo){
          n.h += angDif(rumo(alvo.x - n.x, alvo.z - n.z), n.h) * Math.min(1, dt * 8); n.mira = .6; n.v = 0;
          if (n.cd <= 0){ if (J.mun >= 1){ J.mun -= 1; n.cd = 1.3; p.mao.getWorldPosition(tmpA); tmpB.set(alvo.x, 1.1 * alvo.sc, alvo.z); traco(tmpA, tmpB); feriZumbi(alvo, 24, {x: (alvo.x - n.x) / md, y: 0, z: (alvo.z - n.z) / md}, false, .2); const de = dist(n, eu); if (de < 80) S.sfx('shot', .4 * (1 - de / 80)); } else n.cd = 2; }
        }
      }
      if (!alvo){
        n.wpT -= dt;
        if (!n.wp || n.wpT <= 0){ const a = rnd(0, TAU), r = rnd(6, 16); n.wp = {x: BASE.x + Math.sin(a) * r, z: BASE.z + Math.cos(a) * r}; n.wpT = rnd(5, 12); }
        const dx = n.wp.x - n.x, dz = n.wp.z - n.z, d = Math.hypot(dx, dz);
        if (d > .8){ n.h += angDif(rumo(dx, dz), n.h) * Math.min(1, dt * 4); n.x += Math.sin(n.h) * 1.3 * dt; n.z += Math.cos(n.h) * 1.3 * dt; n.v = 1.3; } else n.v = 0;
        W.empurra(n, .35, filtroEu);
      }
      n.fase += dt * (2 + n.v * 1.7); const a = Math.min(1, n.v / 4) * .7, s = Math.sin(n.fase);
      p.pE.rotation.x = s * a; p.pD.rotation.x = -s * a; p.bE.rotation.z = 0;
      p.bE.rotation.x = n.mira > 0 ? -1.5 : -s * a * .8; p.bD.rotation.x = n.mira > 0 ? -1.55 : s * a * .8;
    }
    p.g.position.set(n.x, 0, n.z); p.g.rotation.y = n.h;
  }
}

/* ---------- saque ---------- */
function revisto(p){ const d = J.rev[p.id]; if (d == null) return 0; const r = d + ({carro: 3, sucata: 2, caixa: 3}[p.tipo] || 4) - J.dia; return r > 0 ? r : 0; }
function revista(p){
  const repete = J.rev[p.id] != null; J.rev[p.id] = J.dia; if (!J.revT.includes(p.tipo)) J.revT.push(p.tipo);
  const ach = [], perdeu = [];
  for (const [it, a, b, ch] of p.tab){
    if (Math.random() > ch * (repete ? .7 : 1)) continue;
    let q = a + ri(b - a + 1); if (repete) q = Math.max(1, Math.round(q * .6));
    if (it.startsWith('arma:')){
      const id = it.slice(5);
      if (!J.armas.includes(id)){ ganhaArma(id); ach.push(ARMAS[id].nome.toLowerCase()); }
      else { const g = ARMAS[id].corpo ? guarda('sucata', 2) : ganhaMun(10); if (g) ach.push(g + (ARMAS[id].corpo ? ' sucata' : ' munição')); }
      continue;
    }
    if (it === 'municao'){ const g = ganhaMun(q); if (g) ach.push(g + ' munição'); if (g < q) perdeu.push('munição'); continue; }
    const g = guarda(it, q); J.coletado += g; if (g) ach.push(g + ' ' + ITENS[it].toLowerCase()); if (g < q) perdeu.push(ITENS[it].toLowerCase());
  }
  barulho(p.x, p.z, 14);
  if (ach.length){ S.sfx('coin'); S.toast((repete ? 'Sobrou: ' : 'Achou: ') + ach.join(', '), 2600); } else { S.sfx('error'); S.toast('Nada que preste aqui', 1600); }
  if (perdeu.length) setTimeout(() => S.toast('Mochila cheia! Ficou para trás: ' + perdeu.join(', '), 2400), 1300);
  salva(); chkMis();
}
function corta(k){
  const a = W.arvores[k]; if (!a.ok) return; a.ok = false; W.poeArvore(k); J.cortes[k] = J.dia;
  const g = guarda('madeira', 2 + ri(2) + (J.armas.includes('machado') ? 2 : 0)); J.coletado += g;
  lascas(a.x, 1.2, a.z); S.sfx('break'); barulho(a.x, a.z, 12); S.toast(g ? `+${g} madeira` : 'Mochila cheia', 1300); salva();
}
const sacos = [];
function soltaSaco(x, z, rico){
  const it = {}, n = rico ? 3 : 1;
  for (let i = 0; i < n; i++){ const k = pega(['comida', 'agua', 'municao', 'municao', 'pano', 'sucata', 'remedio']); it[k] = (it[k] || 0) + (k === 'municao' ? 4 + ri(8) : 1 + ri(2)); }
  const m = W.saco(); m.position.set(x, 0, z); cena.add(m); sacos.push({x, z, it, m, t: 120});
}
function passoSacos(dt){
  for (let i = sacos.length - 1; i >= 0; i--){
    const s = sacos[i]; s.t -= dt; s.m.rotation.y += dt; if (Math.random() < dt * 3) brilho(s.x, .7, s.z);
    let fim = s.t <= 0;
    if (!fim && !eu.morto && dist(s, eu) < 1.5){
      const ach = []; let sobrou = false;
      for (const k in s.it){ const g = k === 'municao' ? ganhaMun(s.it[k]) : guarda(k, s.it[k]); if (g){ ach.push(g + ' ' + (k === 'municao' ? 'munição' : ITENS[k].toLowerCase())); if (k !== 'municao') J.coletado += g; } s.it[k] -= g; if (s.it[k] > 0) sobrou = true; else delete s.it[k]; }
      if (ach.length){ S.sfx('coin'); S.toast('Pegou: ' + ach.join(', '), 1600); }
      fim = !sobrou; if (sobrou && !ach.length) s.t = Math.min(s.t, 60);
    }
    if (fim){ cena.remove(s.m); sacos.splice(i, 1); }
  }
}

/* ---------- comida, água e remédio ---------- */
function consome(k){ if (J.bag[k] > 0){ J.bag[k]--; return true; } if (naBase && J.est[k] > 0){ J.est[k]--; return true; } return false; }
function come(){
  if (modo !== 'jogo' || eu.morto) return;
  const ordem = J.fome <= J.sede ? ['comida', 'agua'] : ['agua', 'comida'];
  for (const k of ordem){
    if ((k === 'comida' ? J.fome : J.sede) > 92) continue;
    if (consome(k)){ if (k === 'comida') J.fome = Math.min(100, J.fome + 35); else J.sede = Math.min(100, J.sede + 40); S.sfx('score'); S.toast(k === 'comida' ? 'Comeu uma lata de comida' : 'Bebeu uma garrafa de água', 1200); return; }
  }
  S.sfx('error'); S.toast(J.fome > 92 && J.sede > 92 ? 'Você está de barriga cheia' : 'Nada para comer ou beber na mochila', 1400);
}
function cura(){
  if (modo !== 'jogo' || eu.morto) return;
  if (J.hp >= 99){ S.toast('Você não está ferido', 1000); return; }
  if (consome('remedio')){ J.hp = Math.min(100, J.hp + 45); S.sfx('power'); S.toast('+45 de vida', 1200); } else { S.sfx('error'); S.toast('Sem remédio na mochila', 1200); }
}
function chegaBase(){
  let tot = 0;
  for (const k of RES) if (J.bag[k] > 0){ J.est[k] += J.bag[k]; tot += J.bag[k]; J.bag[k] = 0; }
  for (const [k, n] of [['comida', 2], ['agua', 2], ['remedio', 1]]){ const t = Math.min(n, J.est[k]); J.est[k] -= t; J.bag[k] = t; }
  if (tot){ S.toast(`Guardou ${tot} ite${tot > 1 ? 'ns' : 'm'} no depósito e pegou um kit para a rua`, 2200); S.sfx('coin'); }
  salva();
}

/* ---------- amanhecer ---------- */
function amanhece(){
  J.dia++; J.noites++;
  if (J.horda){ for (const z of zumbis) if (z.estado === 'horda') z.estado = 'vaga'; J.horda = null; }
  const g = {}, add = (k, n) => { if (n > 0){ J.est[k] += n; g[k] = (g[k] || 0) + n; } };
  add('comida', FAC.horta.prod[J.fac.horta]); add('agua', FAC.coletor.prod[J.fac.coletor]); add('remedio', Math.max(0, J.fac.enfermaria - 1));
  let famintos = 0;
  for (const s of J.sobs){ if (J.est.comida >= 1 && J.est.agua >= 1){ J.est.comida--; J.est.agua--; const pr = PAPEIS[s.papel].prod; for (const k in pr) add(k, pr[k]); } else famintos++; }
  for (const k in J.cortes) if (J.dia - J.cortes[k] >= 2){ const a = W.arvores[k]; if (a){ a.ok = true; W.poeArvore(+k); } delete J.cortes[k]; }
  const txt = RES.filter(k => g[k]).map(k => `+${g[k]} ${ITENS[k].toLowerCase()}`).join(', ');
  aviso(`Dia ${J.dia}`, `Você sobreviveu à noite ${J.noites}.` + (txt ? ' Produção: ' + txt : '') + (famintos ? ` · ${famintos} sem comida ou água não trabalhou` : '') + (J.sobs.length ? ` · o grupo consumiu ${J.sobs.length - famintos} comida e água` : ''));
  S.sfx('oneup'); salva(); chkMis();
}

/* ---------- missões ---------- */
const slotPos = id => ({x: BASE.x + SLOTS[id].x, z: BASE.z + SLOTS[id].z});
function maisPerto(l){ let b = null, bd = 1e9; for (const p of l){ const d = dist(p, eu); if (d < bd){ bd = d; b = p; } } return b; }
const MIS = [
  {n: 'Primeiro saque', o: 'Revistar uma casa: segure Usar na porta', ok: () => J.coletado >= 3, alvo: () => maisPerto(W.pontos.filter(p => p.tipo === 'casa' && !revisto(p))), premio: {madeira: 6}},
  {n: 'Mãos à obra', o: 'Construir a Bancada nas estacas ao lado do abrigo', ok: () => J.fac.bancada >= 1, alvo: () => slotPos('bancada'), premio: {sucata: 4}},
  {n: 'Muralha', o: 'Erguer 4 muros ou portões em volta do abrigo', ok: () => J.pecas.filter(p => p.t === 'muro_m' || p.t === 'muro_f' || p.t === 'portao').length >= 4, alvo: () => BASE, premio: {madeira: 8}},
  {n: 'A primeira noite', o: 'Sobreviver até o amanhecer (a horda chega às 21h)', ok: () => J.noites >= 1, alvo: () => (J.horda || hora > 19) ? BASE : null, premio: {comida: 3, agua: 3}},
  {n: 'Comida e água', o: 'Construir a Horta e o Coletor de água', ok: () => J.fac.horta >= 1 && J.fac.coletor >= 1, alvo: () => slotPos(J.fac.horta ? 'coletor' : 'horta'), premio: {pano: 4}},
  {n: 'Não estamos sós', o: 'Resgatar um sobrevivente (há gente pedindo ajuda pela região)', ok: () => J.sobs.length >= 1, alvo: () => maisPerto(npcs.filter(n => !n.base)), premio: {comida: 4}},
  {n: 'Remédios', o: 'Revistar a Farmácia da Vila Serena', ok: () => J.revT.includes('farmacia'), alvo: () => maisPerto(W.pontos.filter(p => p.tipo === 'farmacia')), premio: {remedio: 1}},
  {n: 'Armado', o: 'Conseguir uma pistola (Delegacia ou Bancada nível 2)', ok: () => J.armas.includes('pistola'), alvo: () => maisPerto(W.pontos.filter(p => p.tipo === 'delegacia' && !revisto(p))), mun: 24},
  {n: 'Abrigo forte', o: 'Melhorar o Abrigo para o nível 2', ok: () => J.fac.abrigo >= 2, alvo: () => BASE, premio: {sucata: 6}},
  {n: 'Sentinela', o: 'Construir uma torreta (Bancada nível 2)', ok: () => J.pecas.some(p => p.t === 'torreta'), alvo: () => BASE, mun: 30},
  {n: 'Comunidade', o: 'Ter 4 sobreviventes no abrigo', ok: () => J.sobs.length >= 4, alvo: () => maisPerto(npcs.filter(n => !n.base)), premio: {pecas: 4}},
  {n: 'Zona militar', o: 'Revistar uma caixa da Base Militar', ok: () => J.revT.includes('caixa'), alvo: () => maisPerto(W.pontos.filter(p => p.tipo === 'caixa' && !revisto(p))), mun: 40},
  {n: 'Fortaleza', o: 'Melhorar o Abrigo até o nível 4', ok: () => J.fac.abrigo >= 4, alvo: () => BASE, premio: {pecas: 6, sucata: 10}},
  {n: 'Dez noites', o: 'Sobreviver a 10 noites', ok: () => J.noites >= 10, alvo: () => null, premio: {pecas: 8, remedio: 3}},
];
function chkMis(){
  let m = MIS[J.mis];
  while (m && m.ok()){
    const pr = []; for (const k in m.premio || {}){ J.est[k] += m.premio[k]; pr.push(`+${m.premio[k]} ${ITENS[k].toLowerCase()}`); }
    if (m.mun){ const g = ganhaMun(m.mun); if (g) pr.push(`+${g} munição`); }
    aviso('Objetivo cumprido: ' + m.n, pr.length ? 'Recompensa no depósito: ' + pr.join(', ') : ''); S.sfx('oneup');
    J.mis++; m = MIS[J.mis];
    if (!m) setTimeout(() => aviso('Sobreviva o quanto puder', 'Cada noite fica mais difícil. Seu recorde é o número de noites'), 3600);
  }
}
function alvoAtual(){
  if (J.horda && dist(eu, BASE) > 26) return {x: BASE.x, z: BASE.z, t: 'abrigo'};
  if (escuro > .6 && !naBase && hora > 19) return {x: BASE.x, z: BASE.z, t: 'abrigo'};
  const m = MIS[J.mis]; const a = m && m.alvo ? m.alvo() : null; return a ? {x: a.x, z: a.z, t: 'objetivo'} : null;
}

/* ---------- uso (F / botão Usar) ---------- */
let usoCache = null, buscaT = 0, buscaId = null;
function alvoUso(){
  if (cons.ativo || eu.morto) return null;
  for (const n of npcs) if (!n.base && dist(n, eu) < 3.2) return {t: `resgatar ${n.s.nome} (${PAPEIS[n.s.papel].nome.toLowerCase()})`, f: () => resgata(n)};
  if (naBase){
    if (Math.hypot(eu.x - BASE.x, eu.z - (BASE.z - 5.4)) < 3.2) return {t: 'entrar no abrigo', f: () => menuBase('base')};
    for (const id in SLOTS){ if (id === 'abrigo') continue; const sl = SLOTS[id], c = slotPos(id); if (dist(c, eu) < Math.max(sl.w, sl.d) / 2 + 1.4) return {t: J.fac[id] ? FAC[id].nome + ' (nível ' + J.fac[id] + ')' : 'construir: ' + FAC[id].nome, f: () => menuBase(id === 'bancada' && J.fac.bancada ? 'bancada' : 'base')}; }
  }
  let melhor = null, md = 1e9;
  for (const p of W.pontos){ if (Math.abs(p.x - eu.x) > 4 || Math.abs(p.z - eu.z) > 4) continue; const d = dist(p, eu); if (d < p.raio && d < md){ md = d; melhor = p; } }
  if (melhor){ const r = revisto(melhor); return r ? {t: `${melhor.nome}: já revirado, volte em ${r} dia${r > 1 ? 's' : ''}`} : {id: melhor.id, t: 'revistar: ' + melhor.nome, segura: melhor.seg, rot: 'Revistando…', f: () => revista(melhor)}; }
  let arv = -1, ad = 2.2;
  W.consulta(eu.x - 2.6, eu.z - 2.6, eu.x + 2.6, eu.z + 2.6, s => { if (s.tipo !== 'arvore') return; const a = W.arvores[s.ref]; if (!a.ok) return; const d = Math.hypot(a.x - eu.x, a.z - eu.z) - .45 * a.s; if (d < ad){ ad = d; arv = s.ref; } });
  if (arv >= 0){ const mach = J.armas.includes('machado'); return {id: 'a' + arv, t: 'cortar a árvore' + (mach ? '' : ' (com machado rende mais)'), segura: mach ? 1 : 2, rot: 'Cortando…', f: () => corta(arv)}; }
  return null;
}
const segurando = () => !!(tecla.KeyF || tb.tU || pad.usa);
function usa(){ if (modo !== 'jogo') return; if (cons.ativo){ desmonta(); return; } const a = alvoUso(); if (a && a.f && !a.segura) a.f(); }
function passoUso(dt){
  usoCache = alvoUso(); const a = usoCache;
  if (a && a.segura && segurando()){
    if (buscaId !== a.id){ buscaId = a.id; buscaT = 0; if (a.rot === 'Revistando…') barulho(eu.x, eu.z, 8); }
    buscaT += dt; if (Math.random() < dt * 5) S.sfx(a.rot === 'Cortando…' ? 'thud' : 'card', .4);
    if (buscaT >= a.segura){ buscaT = 0; buscaId = null; a.f(); }
  } else { buscaT = 0; buscaId = null; }
  $('busca').hidden = !(buscaT > 0 && a); if (buscaT > 0 && a){ $('buscaN').textContent = a.rot; $('buscaB').style.width = buscaT / a.segura * 100 + '%'; }
}

/* ---------- entrada ---------- */
const tecla = {}, tb = {}, joy = {id: null, x: 0, y: 0, ox: 0, oy: 0, forte: false}, pad = {x: 0, y: 0}; let dedo = null, arrasta = null;
function solta0(){ for (const k in tecla) tecla[k] = false; for (const k in tb) tb[k] = false; joy.x = joy.y = 0; joy.id = null; dedo = null; pad.usa = pad.ataca = pad.mira = false; mouseAtk = miraSeg = false; $('base').firstElementChild.style.transform = ''; }
const preso = () => document.pointerLockElement === cv;
function prendeMouse(){ if (toque || !cv.requestPointerLock) return; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch(e){} }
function soltaMouse(){ if (preso()) document.exitPointerLock(); }
let eraPreso = false; document.addEventListener('pointerlockchange', () => { if (preso()) eraPreso = true; else if (eraPreso){ eraPreso = false; if (modo === 'jogo') pausa(); } });
function abreBase(){ if (naBase) menuBase(); else S.toast('O menu do abrigo abre dentro das estacas amarelas', 1500); }
function alternaCons(){ if (cons.ativo) saiCons(); else entraCons(); }
addEventListener('keydown', e => {
  if (modo !== 'jogo'){ if ((modo === 'pausa' || modo === 'base') && !e.repeat && ['KeyP', 'KeyM', 'Escape', 'KeyC'].includes(e.code)) volta(); return; }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; tecla[e.code] = true;
  if (cons.ativo){
    const f = {KeyR: giraPeca, KeyX: desmonta, KeyF: desmonta, KeyB: saiCons, Escape: saiCons, Tab: () => proxPeca(1), KeyP: pausa, KeyM: pausa, KeyG: cheia, KeyC: abreBase};
    if (/^Digit[1-5]$/.test(e.code)){ cons.t = ORDEM_PECAS[+e.code.slice(5) - 1]; montaFant(); S.sfx('tick'); }
    if (f[e.code]) f[e.code](); return;
  }
  const f = {KeyF: usa, KeyP: pausa, KeyM: pausa, Escape: pausa, KeyG: cheia, KeyR: recarrega, KeyQ: come, KeyH: cura, KeyB: () => entraCons(), KeyC: abreBase, Space: empurrao, KeyL: () => { J.lanternaOff = !J.lanternaOff; S.sfx('tick'); }, KeyV: () => alternaVisao(),
    Digit1: () => slotArma(0), Digit2: () => slotArma(1), Digit3: () => slotArma(2), Digit4: () => slotArma(3)};
  if (f[e.code]) f[e.code]();
});
addEventListener('keyup', e => { tecla[e.code] = false; }); addEventListener('blur', () => { solta0(); if (modo === 'jogo') pausa(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && modo === 'jogo') pausa(); });
function gira(dx, dy, k){
  ultGiro = tempo; if (fp() && eu.mira) k /= ZOOM_1P;
  camYaw -= dx * k; camPit = fp() ? lim(camPit + dy * k, -1.45, 1.45) : lim(camPit + dy * k, -.35, 1.05);
}
function alternaVisao(v){
  primeira = v == null ? !primeira : !!v; S.store.set(K + 'visao', primeira ? '1p' : '3p');
  camPit = primeira ? 0 : .18; coice = 0; camD = 0; S.sfx('tick');
}
cv.addEventListener('mousedown', e => {
  if (modo !== 'jogo' || toque) return; if (!preso()){ prendeMouse(); arrasta = true; return; }
  if (e.button === 0){ mouseAtk = true; ataca(); } else if (e.button === 2) miraSeg = true;
});
addEventListener('mouseup', e => { arrasta = null; if (e.button === 0) mouseAtk = false; if (e.button === 2) miraSeg = false; });
addEventListener('mousemove', e => { if (modo === 'jogo' && (preso() || arrasta)) gira(lim(e.movementX, -150, 150), lim(e.movementY, -150, 150), .0024); });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (modo !== 'jogo') return; e.preventDefault(); const d = Math.sign(e.deltaY); if (!d) return; if (cons.ativo) proxPeca(d); else proxArma(d); }, {passive: false});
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
const BT = {
  tA: ataca, tU: usa, tC: () => { correTog = !correTog; S.sfx('tick'); }, tR: () => cons.ativo ? giraPeca() : recarrega(), tW: () => cons.ativo ? proxPeca(1) : proxArma(1),
  tQ: come, tH: cura, tB: alternaCons, tM: pausa, tP: pausa, tE: empurrao, tK: abreBase,
};
$('toq').querySelectorAll('button').forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); tb[b.id] = true; b.classList.add('on'); if (BT[b.id]) BT[b.id](); });
  const s = () => { tb[b.id] = false; b.classList.remove('on'); }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, s);
});
const lePad = fx.controle({usa: [0], comer: [1], recarrega: [2], arma: [3], constroi: [4], cura: [5], mira: [6], ataca: [7], mapa: [8], pausa: [9], corre: [10], empurra: [11]}, (a, on) => {
  pad[a] = on; padUsado = true; if (!on) return;
  if (modo !== 'jogo'){ const b = $('cx').querySelector('.primary'); if (b && (a === 'usa' || a === 'pausa')) b.click(); return; }
  ({usa, comer: come, recarrega: () => cons.ativo ? giraPeca() : recarrega(), arma: () => cons.ativo ? proxPeca(1) : proxArma(1), constroi: alternaCons, cura, mira: () => {}, ataca, mapa: pausa, pausa, corre: () => {}, empurra: empurrao})[a]();
});
function eixos(dt){
  let g = null; try { g = [...navigator.getGamepads()].find(q => q && q.connected); } catch(e){}
  const z = v => Math.abs(v || 0) < .18 ? 0 : v; pad.x = g ? z(g.axes[0]) : 0; pad.y = g ? z(g.axes[1]) : 0;
  if (g && modo === 'jogo' && (z(g.axes[2]) || z(g.axes[3]))){ padUsado = true; gira(z(g.axes[2]) * dt * 620, z(g.axes[3]) * dt * 420, .0045); }
}
function cheia(){ S.telaCheia.alternar(); ajusta(); }
S.telaCheia.on(() => ajusta());

/* ---------- telas ---------- */
const ov = $('ov'), cx = $('cx');
function tela(h, largo){ cx.className = 'result' + (largo ? ' largo' : ''); cx.innerHTML = h; ov.hidden = false; soltaMouse(); solta0(); st.classList.remove('jogando'); }
function volta(){ if (J.fim) return; ov.hidden = true; modo = 'jogo'; st.classList.add('jogando'); $('hud').hidden = false; prendeMouse(); }
let difEscolha = 1;
function menu(){
  modo = 'menu'; const j = temSalvo;
  tela(`<div class="eyebrow">Mundo aberto · sobrevivência</div><h2>Último Abrigo</h2><p>Os mortos tomaram a região. Revire casas, carros e quartéis atrás de comida, água, remédio e sucata, transforme o velho sítio num forte, resgate quem ainda está vivo e aguente a horda que chega toda noite às 21h.</p>
    ${j ? `<p>Dia ${J.dia} · ${J.noites} noite${J.noites === 1 ? '' : 's'} sobrevivida${J.noites === 1 ? '' : 's'} · ${J.sobs.length} sobrevivente${J.sobs.length === 1 ? '' : 's'} no abrigo</p>` : `<p class="label">Dificuldade</p><div class="seg" id="dif"><button data-d=".7" aria-pressed="false">Fácil</button><button data-d="1" aria-pressed="true">Normal</button><button data-d="1.35" aria-pressed="false">Difícil</button></div><br>`}
    <p class="label">Câmera</p><div class="seg" id="vis"><button data-v="0" aria-pressed="${!primeira}">Terceira pessoa</button><button data-v="1" aria-pressed="${primeira}">Primeira pessoa</button></div><br>
    <div class="row"><button class="btn primary" id="go">${j ? 'Continuar' : 'Começar'}</button>${j ? '<button class="btn" id="novo">Novo jogo</button>' : ''}</div>`);
  $('go').onclick = comeca;
  cx.querySelectorAll('#vis button').forEach(b => b.onclick = () => { alternaVisao(b.dataset.v === '1'); cx.querySelectorAll('#vis button').forEach(q => q.setAttribute('aria-pressed', String(q === b))); });
  if (j){ let c = 0; $('novo').onclick = () => { if (!c++){ $('novo').textContent = 'Apagar tudo? Clique de novo'; return; } S.store.set(K + 'jogo', null); location.reload(); }; }
  else cx.querySelectorAll('#dif button').forEach(b => b.onclick = () => { difEscolha = +b.dataset.d; cx.querySelectorAll('#dif button').forEach(q => q.setAttribute('aria-pressed', String(q === b))); });
}
function comeca(){
  if (!temSalvo) J.dif = difEscolha;
  S.unlock(); iniciado = true; musica.tocar(); if (window.innerWidth < 900 || toque){ S.telaCheia.alternar(true); ajusta(); } volta();
  for (let i = 0; i < 8; i++) povoa(0, true);
  if (!temSalvo) setTimeout(() => aviso('Sítio Esperança', toque ? 'Siga o losango amarelo. Segure Usar nas portas para revistar' : 'Siga o losango amarelo. Segure F nas portas para revistar'), 600);
  if (J.horda){ J.horda.resta += J.hordaVivos || 0; J.hordaVivos = 0; hordaT = 1; }
  salva(); chkMis();
}
function pausa(){
  if (modo !== 'jogo') return; modo = 'pausa'; salva();
  const m = MIS[J.mis];
  tela(`<div class="eyebrow">Pausa · dia ${J.dia} · ${relogio()}</div><h2>Mapa da região</h2><canvas id="mapa" width="660" height="660"></canvas>
    <div class="legenda"><span><i style="background:#fff"></i>Você</span><span><i style="background:#5ad2e6"></i>Abrigo</span><span><i style="background:#ffd23f"></i>Objetivo</span><span><i style="background:#7affc0"></i>Sobrevivente</span>${J.fac.radio >= 2 ? '<span><i style="background:#e8c070"></i>Não revistado</span>' : ''}<span><i style="background:#7a7a7a"></i>Já revistado</span></div>
    <p style="font-size:.9rem;color:var(--muted)">Vida ${Math.ceil(J.hp)} · fome ${Math.round(J.fome)} · sede ${Math.round(J.sede)} · abrigo ${Math.ceil(J.abrigoHp)}/${HPA[J.fac.abrigo]} · noites sobrevividas ${J.noites} · zumbis abatidos ${num(J.mortos)} · sobreviventes ${J.sobs.length}/${W.SOBREV.length}${m ? `<br>Objetivo: ${m.o}` : ''}${J.fac.radio ? '' : '<br>Construa o Rádio para ver no mapa onde há gente pedindo ajuda.'}</p>
    <div class="row"><button class="btn primary" id="vol">Voltar</button>${naBase ? '<button class="btn" id="ab">Abrigo</button>' : ''}<button class="btn" id="vis">${primeira ? 'Terceira pessoa' : 'Primeira pessoa'}</button><button class="btn" id="tc">Tela cheia</button><button class="btn" id="novo">Recomeçar</button></div>`, true);
  desenhaMapa($('mapa'));
  $('vol').onclick = volta; $('vis').onclick = () => { alternaVisao(); volta(); }; $('tc').onclick = () => { cheia(); volta(); }; if ($('ab')) $('ab').onclick = () => { modo = 'jogo'; menuBase('base'); };
  let c = 0; $('novo').onclick = () => { if (!c++){ $('novo').textContent = 'Apagar o progresso? Clique de novo'; return; } J.fim = true; S.store.set(K + 'jogo', null); location.reload(); };
}
function estoqueHTML(){ return `<div class="estoque">${RES.map(k => `<span>${ITENS[k]} <b>${J.est[k]}</b>${J.bag[k] ? ` +${J.bag[k]}` : ''}</span>`).join('')}<span>Munição <b>${Math.floor(J.mun)}</b>/${maxMun()}</span></div>`; }
const item = (acao, nome, desc, custo, off) => `<button class="btn"${acao ? ` data-acao="${acao}"` : ''}${off ? ' disabled' : ''}><span>${nome}<small>${desc}</small></span><em>${custo}</em></button>`;
const RECEITAS = [
  {id: 'mun', nome: 'Munição ×15', desc: () => 'Para todas as armas de fogo, torretas e atiradores', custo: () => ({sucata: 4}), banc: () => 1, trava: () => Math.floor(J.mun) >= maxMun() ? 'Munição no limite da mochila' : '', faz(){ J.mun = Math.min(maxMun(), J.mun + 15); }},
  {id: 'remedio', nome: 'Remédio caseiro', desc: () => '+1 remédio no depósito', custo: () => ({pano: 2, agua: 1}), banc: () => 1, trava: () => J.fac.enfermaria ? '' : 'Precisa da Enfermaria', faz(){ J.est.remedio++; }},
  ...['facao', 'machado', 'pistola', 'espingarda', 'rifle'].map(id => ({id, nome: ARMAS[id].nome, desc: () => ARMAS[id].desc, custo: () => ARMAS[id].custo, banc: () => ARMAS[id].banc, trava: () => J.armas.includes(id) ? 'Você já tem' : '', faz(){ ganhaArma(id); }})),
  {id: 'mochila', nome: 'Mochila maior', desc: () => J.mochila < 4 ? `Carrega ${CAP[J.mochila + 1]} itens e ${MAXMUN[J.mochila + 1]} balas (hoje ${cap()} e ${maxMun()})` : 'Já é a maior', custo: () => MOCH[Math.min(4, J.mochila + 1)], banc: () => Math.min(3, J.mochila), trava: () => J.mochila >= 4 ? 'Já é a maior' : '', faz(){ J.mochila++; }},
  {id: 'colete', nome: J.colete ? 'Colete reforçado' : 'Colete', desc: () => J.colete < 2 ? `Reduz o dano que você leva em ${COLETE[J.colete + 1] * 100}%` : 'Você já tem o melhor colete', custo: () => COLC[Math.min(2, J.colete + 1)], banc: () => Math.min(3, J.colete + 2), trava: () => J.colete >= 2 ? 'Já tem o melhor' : '', faz(){ J.colete++; }},
];
let abaBase = 'base';
function menuBase(aba){
  if (modo !== 'jogo' && modo !== 'base') return;
  if (aba) abaBase = aba; modo = 'base';
  const A = [['base', 'Construções'], ['bancada', 'Bancada'], ['defesas', 'Defesas'], ['deposito', 'Depósito'], ['pessoas', 'Pessoas']];
  let h = `<div class="eyebrow">Dia ${J.dia} · ${relogio()}${J.horda ? ' · HORDA ATACANDO' : ''}</div><h2>Sítio Esperança</h2><div class="abas">${A.map(([id, n]) => `<button class="btn${id === abaBase ? ' on' : ''}" data-aba="${id}">${n}</button>`).join('')}</div>${estoqueHTML()}<div class="lista">`;
  if (abaBase === 'base'){
    const cc = custoConserto();
    h += item(cc ? 'conserta' : null, 'Consertar tudo', `Abrigo ${Math.ceil(J.abrigoHp)}/${HPA[J.fac.abrigo]}` + (cc ? ` · ${cc.n} estrutura${cc.n > 1 ? 's' : ''} danificada${cc.n > 1 ? 's' : ''}` : ' · tudo inteiro'), cc ? custoTxt(cc.c) : '✓', !cc || !pode(cc.c));
    for (const id in FAC){
      const F = FAC[id], n = J.fac[id];
      if (n >= F.max){ h += item(null, `${F.nome} · nível ${n}`, F.desc(n), 'máximo', true); continue; }
      const c = F.custo[n + 1], req = reqFac(id, n + 1);
      h += item('up:' + id, `${n ? 'Melhorar' : 'Construir'} ${F.nome}${n ? ` → nível ${n + 1}` : ''}`, req || F.desc(n + 1), custoTxt(c), !!req || !pode(c));
    }
  } else if (abaBase === 'bancada'){
    if (!J.fac.bancada) h += '<p>Construa a Bancada (aba Construções) para fabricar armas, munição e equipamento.</p>';
    else for (const r of RECEITAS){ const b = r.banc(), tr = r.trava() || (J.fac.bancada < b ? `Precisa da Bancada nível ${b}` : ''), c = r.custo(); h += item('rec:' + r.id, r.id === 'colete' ? (J.colete ? 'Colete reforçado' : 'Colete') : r.nome, tr || r.desc(), custoTxt(c), !!tr || !pode(c)); }
  } else if (abaBase === 'defesas'){
    for (const id of ORDEM_PECAS){ const P0 = PECAS[id], req = P0.banc && J.fac.bancada < P0.banc ? `Precisa da Bancada nível ${P0.banc}` : ''; h += item('peca:' + id, P0.nome, req || `${P0.desc} · aguenta ${P0.hp}`, custoTxt(P0.custo), !!req); }
    h += `<p style="margin:6px 0 0">Escolha e posicione dentro das estacas amarelas. ${toque ? 'Atacar põe, Arma troca a peça, Recarregar gira, Usar desmonta.' : 'Clique põe, R gira, Tab ou roda do mouse troca, F ou X desmonta, B sai.'} Desmontar devolve metade do material.</p>`;
  } else if (abaBase === 'deposito'){
    h += item(J.est.comida ? 'comer' : null, 'Comer', `Fome ${Math.round(J.fome)}/100 · +35`, '1 comida', !J.est.comida || J.fome > 92);
    h += item(J.est.agua ? 'beber' : null, 'Beber', `Sede ${Math.round(J.sede)}/100 · +40`, '1 água', !J.est.agua || J.sede > 92);
    h += item(J.est.remedio ? 'curar' : null, 'Tomar remédio', `Vida ${Math.ceil(J.hp)}/100 · +45`, '1 remédio', !J.est.remedio || J.hp >= 99);
    h += item('kit', 'Pegar kit para a rua', `Mochila ${bagUso()}/${cap()} · leva comida, água e remédio`, 'até 3 de cada', bagUso() >= cap());
    h += `<p style="margin:6px 0 0">Ao entrar na base tudo o que você carrega vai para o depósito e você sai com um kit (2 comidas, 2 águas e 1 remédio, se houver).</p>`;
  } else if (abaBase === 'pessoas'){
    h += `<p style="margin:0 0 6px">${J.sobs.length}/${VAGAS[J.fac.abrigo]} vagas ocupadas. Cada pessoa come 1 comida e bebe 1 água por dia; sem isso, não trabalha.</p>`;
    for (const s of J.sobs) h += item(null, s.nome, PAPEIS[s.papel].nome + ': ' + PAPEIS[s.papel].desc, '', true);
    const faltam = W.SOBREV.length - J.sobs.length; if (faltam) h += `<p style="margin:6px 0 0">Ainda há ${faltam} pessoa${faltam > 1 ? 's' : ''} pedindo ajuda pela região.${J.fac.radio ? ' O Rádio marca no mapa.' : ' Construa o Rádio para achar todo mundo no mapa.'}</p>`;
  }
  h += '</div><div class="row"><button class="btn primary" id="vol">Voltar ao jogo</button></div>';
  tela(h, true);
  cx.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => menuBase(b.dataset.aba));
  cx.querySelectorAll('[data-acao]').forEach(b => b.onclick = () => acaoBase(b.dataset.acao));
  $('vol').onclick = volta;
}
function acaoBase(a){
  const [t, id] = a.split(':');
  if (t === 'conserta'){ const cc = custoConserto(); if (cc && pode(cc.c)){ paga(cc.c); J.abrigoHp = HPA[J.fac.abrigo]; for (const q of J.pecas) q.hp = PECAS[q.t].hp; S.sfx('power'); S.toast('Tudo consertado', 1400); } }
  else if (t === 'up') melhora(id);
  else if (t === 'rec'){ const r = RECEITAS.find(q => q.id === id), c = r.custo(); if (!r.trava() && J.fac.bancada >= r.banc() && pode(c)){ paga(c); r.faz(); S.sfx('power'); if (!['facao', 'machado', 'pistola', 'espingarda', 'rifle'].includes(id)) S.toast(r.nome + ' pronto', 1400); } }
  else if (t === 'peca'){ volta(); entraCons(id); return; }
  else if (t === 'comer' && J.est.comida > 0){ J.est.comida--; J.fome = Math.min(100, J.fome + 35); S.sfx('score'); }
  else if (t === 'beber' && J.est.agua > 0){ J.est.agua--; J.sede = Math.min(100, J.sede + 40); S.sfx('score'); }
  else if (t === 'curar' && J.est.remedio > 0){ J.est.remedio--; J.hp = Math.min(100, J.hp + 45); S.sfx('power'); }
  else if (t === 'kit'){ for (const k of ['comida', 'agua', 'remedio']){ const n = Math.max(0, Math.min(3 - J.bag[k], J.est[k], cap() - bagUso())); J.est[k] -= n; J.bag[k] += n; } S.sfx('coin'); }
  salva(); if (modo === 'base') menuBase();
}
function morre(){
  if (eu.morto) return; eu.morto = true; modo = 'tela'; S.sfx('lose'); fx.vibrar([80, 60, 160]); saiCons();
  const perdeu = RES.filter(k => J.bag[k]).map(k => `${J.bag[k]} ${ITENS[k].toLowerCase()}`); for (const k of RES) J.bag[k] = 0;
  const pm = Math.floor(J.mun / 2); J.mun -= pm;
  P.g.rotation.order = 'YXZ'; P.g.rotation.x = -PI / 2;
  setTimeout(() => {
    tela(`<div class="eyebrow">Dia ${J.dia} · ${relogio()}</div><h2>Você caiu</h2><p>Alguém do abrigo te arrastou de volta a tempo. ${perdeu.length ? 'A mochila ficou para trás: ' + perdeu.join(', ') + '.' : 'A mochila estava vazia.'}${pm ? ` Perdeu ${pm} de munição.` : ''}</p><div class="row"><button class="btn primary" id="acorda">Acordar no abrigo</button></div>`);
    $('acorda').onclick = acorda;
  }, 900);
}
function acorda(){
  eu.morto = false; J.hp = 60; J.fome = Math.max(J.fome, 50); J.sede = Math.max(J.sede, 50); J.energia = 100; eu.x = BASE.x + 2; eu.z = BASE.z - 7; P.g.rotation.x = 0;
  for (const z of zumbis.slice()) if (!z.morto && (z.estado !== 'horda' ? dist(z, eu) < 45 : dist(z, eu) < 10)) tiraZumbi(z);
  naBase = true; volta(); salva();
}
function caiAbrigo(){
  if (J.fim) return; J.fim = true; modo = 'tela'; placar(); S.store.set(K + 'jogo', null); saiCons();
  S.sfx('lose'); fx.vibrar([100, 60, 200]);
  tela(`<div class="eyebrow">Fim da linha</div><h2>O abrigo caiu</h2><p>A horda derrubou o Sítio Esperança no dia ${J.dia}. Você sobreviveu a ${J.noites} noite${J.noites === 1 ? '' : 's'}, abateu ${num(J.mortos)} zumbis, juntou ${num(J.coletado)} recursos e resgatou ${J.sobs.length} pessoa${J.sobs.length === 1 ? '' : 's'}.</p><p>Recorde: ${Math.max(J.noites, S.store.get(K + 'recorde', 0))} noites.</p><div class="row"><button class="btn primary" id="denovo">Começar de novo</button></div>`);
  $('denovo').onclick = () => location.reload();
}
function aviso(t, s, mal){ const a = $('aviso'); a.className = 'on' + (mal ? ' mal' : ''); a.children[0].textContent = t; a.children[1].textContent = s || ''; avT = 4; }
const musica = fx.musica({bpm: 66, vozes: [
  {notas: [110, 0, 0, 0, 0, 0, 0, 0, 104, 0, 0, 0, 0, 0, 0, 0, 98, 0, 0, 0, 0, 0, 0, 0, 82, 0, 0, 0, 87, 0, 0, 0], tipo: 'sine', vol: .045, dura: 7},
  {notas: [0, 0, 440, 0, 0, 0, 523, 0, 0, 0, 494, 0, 0, 0, 0, 0, 0, 0, 392, 0, 0, 0, 415, 0, 0, 0, 330, 0, 0, 0, 0, 0], tipo: 'triangle', vol: .009, dura: 3}]});

/* ---------- mapa ---------- */
const MI = 640, mapaImg = document.createElement('canvas'); mapaImg.width = mapaImg.height = MI;
(() => {
  const g = mapaImg.getContext('2d'), k = MI / W.LADO, X = v => (v + W.M) * k;
  g.fillStyle = '#4f6a3a'; g.fillRect(0, 0, MI, MI);
  g.fillStyle = '#3c5530'; g.beginPath(); g.arc(X(-320), X(-330), 175 * k, 0, TAU); g.fill();
  for (const a of W.AREAS){ g.fillStyle = a.cor; g.fillRect(X(a.x0), X(a.z0), (a.x1 - a.x0) * k, (a.z1 - a.z0) * k); }
  g.fillStyle = '#665e46'; g.beginPath(); g.arc(X(BASE.x), X(BASE.z), BASE.r * k, 0, TAU); g.fill();
  g.fillStyle = '#2c2e32'; for (const [x0, z0, x1, z1, w] of W.ESTRADAS) g.fillRect(X(Math.min(x0, x1) - w / 2), X(Math.min(z0, z1) - w / 2), (Math.abs(x1 - x0) + w) * k, (Math.abs(z1 - z0) + w) * k);
  g.fillStyle = 'rgba(32,52,28,.9)'; for (const a of W.arvores) if (Math.abs(a.x) < W.M && Math.abs(a.z) < W.M) g.fillRect(X(a.x) - 1, X(a.z) - 1, 2.2, 2.2);
  g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1; for (const p of W.predios){ g.fillStyle = p.cor; g.fillRect(X(p.x - p.hw), X(p.z - p.hd), p.hw * 2 * k, p.hd * 2 * k); g.strokeRect(X(p.x - p.hw), X(p.z - p.hd), p.hw * 2 * k, p.hd * 2 * k); }
  g.strokeStyle = '#9a9ea4'; g.lineWidth = 1.5; for (const c of W.CERCAS){ g.beginPath(); g.moveTo(X(c.x0), X(c.z0)); g.lineTo(X(c.x1), X(c.z1)); g.stroke(); }
})();
function desenhaMapa(c){
  const g = c.getContext('2d'), S2 = c.width, k = S2 / W.LADO, X = v => (v + W.M) * k;
  g.drawImage(mapaImg, 0, 0, S2, S2);
  g.textAlign = 'center'; g.lineJoin = 'round';
  const txt = (s, x, y, cor, f) => { g.font = f || '700 13px system-ui'; const m = g.measureText(s).width / 2 + 3; x = lim(x, m, S2 - m); y = lim(y, 14, S2 - 4); g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(s, x, y); g.fillStyle = cor; g.fillText(s, x, y); };
  const pt = (x, z, r, cor) => { g.beginPath(); g.arc(X(x), X(z), r, 0, TAU); g.fillStyle = cor; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.7)'; g.stroke(); };
  for (const p of W.pontos){ const r = revisto(p); if (r) pt(p.x, p.z, 2.5, '#7a7a7a'); else if (J.fac.radio >= 2) pt(p.x, p.z, 2.8, '#e8c070'); }
  for (const z of W.ZONAS) if (z.id !== 'base') txt(z.nome, X(z.x), X(z.z) - (z.id === 'vila' ? 150 : z.id === 'quartel' ? 70 : 40) * k, J.zonas.includes(z.id) ? '#f4ecd8' : 'rgba(244,236,216,.55)', '800 14px system-ui');
  pt(BASE.x, BASE.z, 7, '#5ad2e6'); txt('Abrigo', X(BASE.x), X(BASE.z) - 12, '#bff4ff');
  for (const n of npcs) if (!n.base && (J.fac.radio >= 1 || J.vistos.includes(n.s.id))){ pt(n.x, n.z, 6, '#7affc0'); txt(n.s.nome, X(n.x), X(n.z) - 10, '#c8ffe4', '700 11px system-ui'); }
  if (J.horda || (J.fac.radio >= 2 && hora >= 19 && hora < 21)){ const a = J.horda ? J.horda.a : (J.hordaA != null ? J.hordaA : null); if (a != null){ const x = BASE.x + Math.sin(a) * 80, z = BASE.z + Math.cos(a) * 80; txt('horda', X(x), X(z), '#ff8a7a', '800 13px system-ui'); } }
  const a = alvoAtual(); if (a){ g.save(); g.translate(X(a.x), X(a.z)); g.rotate(PI / 4); g.fillStyle = '#ffd23f'; g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 2; g.fillRect(-6, -6, 12, 12); g.strokeRect(-6, -6, 12, 12); g.restore(); }
  g.save(); g.translate(X(eu.x), X(eu.z)); g.rotate(PI - eu.h); g.beginPath(); g.moveTo(0, 11); g.lineTo(7, -7); g.lineTo(-7, -7); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); g.restore();
}

/* ---------- câmera, céu e interface ---------- */
let LV = 1, AV = 1;
function camera(dt){
  if (modo === 'menu') camYaw += dt * .1;
  coice *= Math.exp(-dt * 7);
  if (fp()){
    // primeira pessoa: olho do personagem, recuo levanta a mira e volta sozinho, zoom ao mirar
    const base = cam.aspect < 1 ? 92 : 74, alvo = 2 * Math.atan(Math.tan(base / 2 * PI / 180) / (eu.mira ? ZOOM_1P : 1)) * 180 / PI;
    if (Math.abs(cam.fov - alvo) > .05){ cam.fov += (alvo - cam.fov) * Math.min(1, dt * 14); cam.updateProjectionMatrix(); }
    const bob = eu.morto || fx.menosMovimento() ? 0 : Math.abs(Math.cos(eu.fase)) * .045 * Math.min(1, eu.v / 4.3);
    cam.position.set(eu.x, eu.morto ? .5 : 1.62 + bob, eu.z);
    cam.rotation.set(-camPit + coice, camYaw + PI, eu.morto ? .3 : 0, 'YXZ'); camD = 0;
    mirDir.set(0, 0, -1).applyQuaternion(cam.quaternion);
    treme *= Math.pow(.02, dt);
    if (treme > .01 && !fx.menosMovimento()){ cam.position.x += rnd(-treme, treme) * .6; cam.position.y += rnd(-treme, treme) * .6; }
    return;
  }
  const fov = eu.mira ? 46 : 62; if (Math.abs(cam.fov - fov) > .05){ cam.fov += (fov - cam.fov) * Math.min(1, dt * 10); cam.updateProjectionMatrix(); }
  // toque/controle: sem mexer na câmera por um tempo, ela volta devagar para trás do personagem ao andar
  if (modo === 'jogo' && !fp() && (toque || padUsado) && eu.v > 1 && !eu.mira && eu.foco <= 0 && !cons.ativo && tempo - ultGiro > 1.2){
    const d = angDif(eu.h, camYaw); if (Math.abs(d) < 2.4) camYaw += d * Math.min(1, dt * .9);
  }
  const fx0 = Math.sin(camYaw), fz = Math.cos(camYaw), rx = -fz, rz = fx0;
  camOmbro = mist(camOmbro, eu.mira ? .62 : .5, Math.min(1, dt * 8)); const ombro = camOmbro;
  pivo.set(eu.x + rx * ombro, eu.morto ? .6 : 1.55, eu.z + rz * ombro);
  const cp = Math.cos(camPit), sp = Math.sin(camPit), dx = -fx0 * cp, dy = sp, dz = -fz * cp;
  let d = eu.mira ? 2.5 : 4.5; const t = W.raio(pivo.x, pivo.y, pivo.z, dx, dy, dz, d, filtroCam); if (t < d) d = Math.max(.7, t - .25);
  camD = mist(camD || d, d, Math.min(1, dt * 12));
  cam.position.set(pivo.x + dx * camD, Math.max(.3, pivo.y + dy * camD), pivo.z + dz * camD);
  camD = cam.position.distanceTo(pivo);
  tmpA.set(pivo.x + fx0 * 6, pivo.y, pivo.z + fz * 6); cam.lookAt(tmpA); mirDir.copy(tmpA).sub(cam.position).normalize();
  treme *= Math.pow(.02, dt);
  if (treme > .01 && !fx.menosMovimento()){ cam.position.x += rnd(-treme, treme); cam.position.y += rnd(-treme, treme); }
}
const ceu = [[0, '#0c1220'], [4.5, '#111828'], [6, '#5a4a52'], [7.5, '#8a96a0'], [17.5, '#8a96a0'], [19, '#7a4a3a'], [20.5, '#111828'], [24, '#0c1220']].map(([h, c]) => [h, new T.Color(c)]);
const solDia = new T.Color('#fff4e0'), solNoite = new T.Color('#8aa0d8');
function luz(){
  let i = 0; while (i < ceu.length - 2 && hora > ceu[i + 1][0]) i++; const k = lim((hora - ceu[i][0]) / (ceu[i + 1][0] - ceu[i][0]), 0, 1);
  cena.background.copy(ceu[i][1]).lerp(ceu[i + 1][1], k); cena.fog.color.copy(cena.background);
  escuro = 1 - suave(5, 7, hora) * (1 - suave(18.5, 20.5, hora));
  cena.fog.near = mist(55, 20, escuro); cena.fog.far = mist(240, 100, escuro);
  hemi.intensity = .34 + (1 - escuro) * .4; sol.intensity = .2 + (1 - escuro) * .4; sol.color.copy(solNoite).lerp(solDia, 1 - escuro);
  const a = (hora - 6) / 12 * PI; sol.position.set(eu.x + Math.cos(a) * 80, 90, eu.z + 40); sol.target.position.set(eu.x, 0, eu.z);
  lanterna.intensity = escuro > .3 && !J.lanternaOff && !eu.morto ? 1.9 * escuro : 0;
  lanterna.position.set(eu.x + Math.sin(eu.h) * .3, 1.6, eu.z + Math.cos(eu.h) * .3);
  { const k = fp() ? 1 : eu.pose || 0, lx = mist(Math.sin(eu.h), mirDir.x, k), lz = mist(Math.cos(eu.h), mirDir.z, k), ly = mist(-.12, mirDir.y, k); // lanterna segue o corpo; ao mirar, a mira
    lanterna.target.position.set(eu.x + lx * 14, Math.max(0, 1.6 + ly * 14), eu.z + lz * 14); }
  luzFogo.intensity = (.3 + escuro * 1.7) * (.88 + Math.sin(tempo * 13) * .07 + Math.sin(tempo * 7.3) * .06);
  if (escuro > .2 && Math.random() < .3) solta(W.FOGUEIRA.x + rnd(-.3, .3), .5, W.FOGUEIRA.z + rnd(-.3, .3), rnd(-.2, .2), rnd(1, 2), rnd(-.2, .2), rnd(.4, .8), rnd(.08, .16), Math.random() < .5 ? '#ffb24a' : '#ff7a2a');
}
const mc = $('mini'), gm = mc.getContext('2d');
function mini(){
  const R = 100, esc = R / 75; gm.clearRect(0, 0, 200, 200); gm.save(); gm.beginPath(); gm.arc(R, R, R, 0, TAU); gm.clip(); gm.fillStyle = '#3a4a2c'; gm.fillRect(0, 0, 200, 200);
  gm.translate(R, R); gm.rotate(camYaw + PI); gm.scale(esc, esc); gm.translate(-eu.x, -eu.z);
  gm.drawImage(mapaImg, -W.M, -W.M, W.LADO, W.LADO);
  const pt = (x, z, r, c) => { gm.beginPath(); gm.arc(x, z, r / esc, 0, TAU); gm.fillStyle = c; gm.fill(); gm.lineWidth = 1.5 / esc; gm.strokeStyle = 'rgba(0,0,0,.6)'; gm.stroke(); };
  for (const p of W.pontos){ if (Math.abs(p.x - eu.x) > 80 || Math.abs(p.z - eu.z) > 80) continue; pt(p.x, p.z, 2.4, revisto(p) ? '#6a6a6a' : '#e8c070'); }
  for (const s of sacos) pt(s.x, s.z, 3, '#ffe27a');
  for (const z of zumbis) if (!z.morto && Math.abs(z.x - eu.x) < 80 && Math.abs(z.z - eu.z) < 80) pt(z.x, z.z, z.T.larg ? 4 : 2.8, z.estado === 'horda' ? '#ff3a2a' : '#d8584a');
  for (const n of npcs) if (!n.base) pt(n.x, n.z, 4, '#7affc0');
  for (const rt of pecasRT) if (rt.d.t === 'torreta') pt(rt.d.x, rt.d.z, 3, rt.semMun > 0 ? '#ff8a7a' : '#c8ccd0');
  { let x = BASE.x - eu.x, z = BASE.z - eu.z; const n = Math.hypot(x, z), mx = (R - 10) / esc; if (n > mx){ x *= mx / n; z *= mx / n; } pt(eu.x + x, eu.z + z, 6, '#5ad2e6'); }
  const a = alvoAtual(); if (a && a.t !== 'abrigo'){ let x = a.x - eu.x, z = a.z - eu.z; const n = Math.hypot(x, z), mx = (R - 10) / esc; if (n > mx){ x *= mx / n; z *= mx / n; } pt(eu.x + x, eu.z + z, 6, '#ffd23f'); }
  gm.restore();
  const rel = eu.h - camYaw; gm.save(); gm.translate(R, R); gm.rotate(-rel); gm.beginPath(); gm.moveTo(0, -9); gm.lineTo(6, 7); gm.lineTo(-6, 7); gm.closePath(); gm.fillStyle = '#fff'; gm.fill(); gm.strokeStyle = '#000'; gm.lineWidth = 2; gm.stroke(); gm.restore();
}
const pj = new T.Vector3(); function proj2(x, y, z){ pj.set(x, y, z).project(cam); return pj.z > 1 ? null : {x: (pj.x * .5 + .5) * LV, y: (-pj.y * .5 + .5) * AV}; }
function desenhaMarcas(){
  const es = marcas.width / LV; g2.setTransform(es, 0, 0, es, 0, 0); g2.clearRect(0, 0, LV, AV); if (modo !== 'jogo' || eu.morto) return; g2.textAlign = 'center'; g2.lineJoin = 'round';
  const tx = (s, x, y, c, f) => { g2.font = f || '700 13px system-ui'; g2.lineWidth = 3; g2.strokeStyle = 'rgba(0,0,0,.8)'; g2.strokeText(s, x, y); g2.fillStyle = c; g2.fillText(s, x, y); };
  const losango = (x, y, r, c) => { g2.save(); g2.translate(x, y); g2.rotate(PI / 4); g2.fillStyle = c; g2.strokeStyle = 'rgba(0,0,0,.7)'; g2.lineWidth = 2; g2.fillRect(-r, -r, r * 2, r * 2); g2.strokeRect(-r, -r, r * 2, r * 2); g2.restore(); };
  for (const p of W.pontos){
    const d = dist(p, eu); if (d > 26) continue; const r = revisto(p); if (r && d > 10) continue;
    const q = proj2(p.x, 2.3, p.z); if (!q) continue; g2.globalAlpha = lim(1.4 - d / 26, .25, 1); losango(q.x, q.y, r ? 3 : 5, r ? '#7a7a7a' : '#e8c070');
    if (d < 9 && !r) tx(p.nome, q.x, q.y - 12, '#f4e6c0', '700 11px system-ui'); g2.globalAlpha = 1;
  }
  for (const n of npcs){ if (n.base) continue; const d = dist(n, eu); if (d > 90) continue; const q = proj2(n.x, 2.4, n.z); if (!q) continue; tx('!', q.x, q.y, '#7affc0', '900 24px system-ui'); if (d < 30) tx(n.s.nome + ' · ' + Math.round(d) + ' m', q.x, q.y - 22, '#c8ffe4'); }
  for (const z of zumbis){ if (z.morto || z.ver <= 0 || dist(z, eu) > 40) continue; const q = proj2(z.x, 2.15 * z.sc, z.z); if (!q) continue; const w = z.T.larg ? 60 : 36; g2.fillStyle = 'rgba(0,0,0,.65)'; g2.fillRect(q.x - w / 2 - 1, q.y - 1, w + 2, 6); g2.fillStyle = '#e8584a'; g2.fillRect(q.x - w / 2, q.y, w * lim(z.hp / z.max, 0, 1), 4); if (z.T.larg && dist(z, eu) < 25) tx(z.T.nome, q.x, q.y - 6, '#ffb0a0', '700 11px system-ui'); }
  for (const rt of pecasRT) if (rt.semMun > 0 && dist(rt.d, eu) < 40){ const q = proj2(rt.d.x, 2.3, rt.d.z); if (q) tx('sem munição', q.x, q.y, '#ff8a7a', '700 11px system-ui'); }
  for (const s of sacos){ if (dist(s, eu) > 25) continue; const q = proj2(s.x, 1.1, s.z); if (q) tx('▼', q.x, q.y, '#ffe27a', '800 14px system-ui'); }
  const a = alvoAtual();
  if (a){
    const d = Math.round(dist(eu, a)), q = proj2(a.x, 4, a.z), cor = a.t === 'abrigo' ? '#5ad2e6' : '#ffd23f';
    if (q && d > 5){ const x = lim(q.x, 30, LV - 30), y = lim(q.y, 70, AV - 60); losango(x, y, 7, cor); tx((a.t === 'abrigo' ? 'abrigo · ' : '') + d + ' m', x, y + 24, cor); }
    else if (!q){ const e = angDif(rumo(a.x - eu.x, a.z - eu.z), camYaw) > 0; tx(e ? '◀ ' + a.t : a.t + ' ▶', e ? 64 : LV - 64, AV / 2, cor, '800 14px system-ui'); }
  }
  if (cons.ativo){ const q = proj2(cons.x, 3.2, cons.z); if (q) tx(cons.ok ? PECAS[cons.t].nome : cons.motivo, q.x, q.y, cons.ok ? '#c8ffd8' : '#ffb0a0', '800 13px system-ui'); return; }
  const A = ARMAS[J.arma], cxm = LV / 2, cym = AV / 2;
  g2.strokeStyle = marcaAcerto > 0 ? '#ff6a5a' : 'rgba(255,255,255,.9)'; g2.lineWidth = 2;
  if (A.corpo){ g2.beginPath(); g2.arc(cxm, cym, 3, 0, TAU); g2.stroke(); }
  else { const gap = 5 + A.disp * (eu.mira ? 60 : 170) + (eu.v > 5 ? 6 : 0); g2.beginPath(); g2.moveTo(cxm - gap - 7, cym); g2.lineTo(cxm - gap, cym); g2.moveTo(cxm + gap, cym); g2.lineTo(cxm + gap + 7, cym); g2.moveTo(cxm, cym - gap - 7); g2.lineTo(cxm, cym - gap); g2.moveTo(cxm, cym + gap); g2.lineTo(cxm, cym + gap + 7); g2.stroke(); }
  if (marcaAcerto > 0){ g2.beginPath(); g2.moveTo(cxm - 10, cym - 10); g2.lineTo(cxm - 5, cym - 5); g2.moveTo(cxm + 10, cym - 10); g2.lineTo(cxm + 5, cym - 5); g2.moveTo(cxm - 10, cym + 10); g2.lineTo(cxm - 5, cym + 5); g2.moveTo(cxm + 10, cym + 10); g2.lineTo(cxm + 5, cym + 5); g2.stroke(); }
}
function txtEl(id, v){ const e = $(id); if (e.textContent !== v) e.textContent = v; }
const larg = (id, v) => { const e = $(id), w = lim(v, 0, 100).toFixed(1) + '%'; if (e.style.width !== w) e.style.width = w; };
function hud(){
  larg('bVida', J.hp); larg('bFome', J.fome); larg('bSede', J.sede); larg('bEnergia', J.energia);
  txtEl('relogio', `Dia ${J.dia} · ${relogio()}`);
  const vivosH = zumbis.filter(z => z.estado === 'horda' && !z.morto).length;
  txtEl('horda', J.horda ? `HORDA: ${vivosH + J.horda.resta} zumbis` : hora >= 18 && hora < 21 ? `Horda em ${Math.ceil((21 - hora) * DUR_H)} s` : '');
  txtEl('abrigoTxt', `Abrigo ${Math.max(0, Math.ceil(J.abrigoHp))}/${HPA[J.fac.abrigo]}`); $('abrigoTxt').classList.toggle('mal', J.abrigoHp < HPA[J.fac.abrigo] * .35);
  txtEl('mochila', `Mochila ${bagUso()}/${cap()}` + (J.bag.comida || J.bag.agua || J.bag.remedio ? ` · ${J.bag.comida} comida · ${J.bag.agua} água · ${J.bag.remedio} remédio` : ''));
  const A = ARMAS[J.arma]; txtEl('armaN', A.nome);
  txtEl('mun', A.corpo ? (J.energia < A.gasto ? 'sem fôlego' : '') : eu.rec > 0 ? 'recarregando…' : `${J.pente[J.arma] || 0} | ${Math.floor(J.mun)}`);
  const m = MIS[J.mis], t = $('tarefa'), l = m ? `<small>${m.n}</small>${m.o}` : '<small>Sobreviva</small>Cada noite a horda vem maior. Fortaleça o abrigo.';
  if (t.dataset.h !== l){ t.dataset.h = l; t.innerHTML = l; }
  const u = modo === 'jogo' ? usoCache : null, dica = u ? (u.f ? (toque ? 'Usar: ' : u.segura ? 'Segure F: ' : 'F: ') : '') + u.t : '';
  $('dica').hidden = !dica || buscaT > 0; if (dica) txtEl('dica', dica);
  $('cons').hidden = !cons.ativo;
  if (cons.ativo){ const P0 = PECAS[cons.t]; txtEl('consN', `${P0.nome} · ${custoTxt(P0.custo)}`); txtEl('consM', cons.ok ? (toque ? 'Atacar põe · Recarregar gira · Arma troca · Usar desmonta' : 'Clique põe · R gira · Tab troca · F desmonta · B sai') : cons.motivo); $('consM').classList.toggle('mal', !cons.ok); }
  if (toque){
    txtEl('tA', cons.ativo ? 'Pôr' : A.corpo ? 'Bater' : 'Atirar'); txtEl('tR', cons.ativo ? 'Girar' : 'Recar.'); txtEl('tW', cons.ativo ? 'Peça' : 'Arma'); txtEl('tU', cons.ativo ? 'Tirar' : 'Usar'); txtEl('tB', cons.ativo ? 'Sair' : 'Obra');
    $('tC').classList.toggle('on', correTog); $('tK').hidden = !naBase;
  }
}
function ajusta(){ const r = cv.parentNode.getBoundingClientRect(); LV = Math.max(1, r.width); AV = Math.max(1, r.height); renderer.setSize(LV, AV, false); const d = Math.min(2, window.devicePixelRatio || 1); marcas.width = LV * d; marcas.height = AV * d; cam.aspect = vmCam.aspect = LV / AV; cam.updateProjectionMatrix(); vmCam.updateProjectionMatrix(); }
new ResizeObserver(ajusta).observe(cv.parentNode);

/* ---------- laço ---------- */
function passoEu(dt){
  if (eu.morto) return;
  const A = ARMAS[J.arma];
  let f = 0, s = 0;
  if (tecla.KeyW || tecla.ArrowUp) f += 1; if (tecla.KeyS || tecla.ArrowDown) f -= 1; if (tecla.KeyD || tecla.ArrowRight) s += 1; if (tecla.KeyA || tecla.ArrowLeft) s -= 1;
  f -= joy.y + pad.y; s += joy.x + pad.x;
  const n = Math.hypot(f, s); if (n > 1){ f /= n; s /= n; }
  const sx = Math.sin(camYaw), cz0 = Math.cos(camYaw), mx = sx * f - cz0 * s, mz = cz0 * f + sx * s, mov = Math.min(1, n);
  eu.mira = !!(miraSeg || pad.mira) && !cons.ativo && !A.corpo;
  const quer = (tecla.ShiftLeft || tecla.ShiftRight || correTog || pad.corre || joy.forte) && mov > .3 && !eu.mira;
  const corre = quer && !exausto;
  const vel = (corre ? 7.2 : 4.3) * (eu.mira ? .55 : 1) * (J.fome <= 0 || J.sede <= 0 ? .8 : 1) * (eu.atq > 0 ? .6 : 1) * (eu.rec > 0 ? .8 : 1);
  eu.x += mx * vel * dt; eu.z += mz * vel * dt; eu.v = vel * mov;
  W.empurra(eu, .38, filtroEu);
  if (Math.abs(eu.x) > W.M - 3 || Math.abs(eu.z) > W.M - 3){ eu.x = lim(eu.x, -W.M + 3, W.M - 3); eu.z = lim(eu.z, -W.M + 3, W.M - 3); if (avT <= 0) aviso('A cerca da região', 'Além daqui só há mortos', true); }
  eu.foco -= dt;
  // movimento livre: o corpo segue a direção do passo; só encara a mira ao mirar, atacar/atirar ou construir
  const combate = fp() || eu.foco > 0 || eu.mira || cons.ativo;
  const alvoH = combate ? camYaw : (mov > .1 ? rumo(mx, mz) : eu.h);
  eu.h += angDif(alvoH, eu.h) * Math.min(1, dt * (combate ? 20 : mov > .1 ? 10 : 6));
  if (corre){ J.energia -= 15 * dt; eu.descanso = .8; if (J.energia <= 0){ J.energia = 0; exausto = true; } }
  else { eu.descanso -= dt; if (eu.descanso <= 0) J.energia = Math.min(100, J.energia + 16 * dt); if (J.energia > 30) exausto = false; }
  const k = corre ? 1.5 : 1;
  J.fome = Math.max(0, J.fome - .12 * k * dt); J.sede = Math.max(0, J.sede - .17 * k * dt);
  if (J.fome <= 0 || J.sede <= 0){ J.hp -= ((J.fome <= 0 ? .6 : 0) + (J.sede <= 0 ? .8 : 0)) * dt; if (J.hp <= 0) morre(); }
  else if (J.fome > 50 && J.sede > 50) J.hp = Math.min(100, J.hp + .25 * dt);
  if (naBase){ const c = [0, 1.5, 3, 5][J.fac.enfermaria] + conta('medico') * .8; if (c) J.hp = Math.min(100, J.hp + c * dt); }
  eu.cd -= dt; eu.empT -= dt; if (marcaAcerto > 0) marcaAcerto -= dt;
  if (eu.rec > 0){ eu.rec -= dt; if (eu.rec <= 0) fimRecarga(); }
  if (eu.atq > 0){ eu.atq -= dt; if (!eu.atqFeito && eu.atq < eu.atqDur * .55){ eu.atqFeito = true; golpe(); } }
  if (!cons.ativo && (mouseAtk || tb.tA || pad.ataca) && (A.auto || A.corpo || tb.tA || pad.ataca)) ataca();
  const ant = Math.sin(eu.passo); eu.passo += dt * (2 + eu.v * 1.7); if (eu.v > 1 && ant < 0 && Math.sin(eu.passo) >= 0) S.sfx('step', corre ? .5 : .3);
}
function animaEu(dt){
  const A = ARMAS[J.arma], p = P, a = Math.min(1, eu.v / 4.3) * .75; eu.fase += dt * (2 + eu.v * 1.7);
  const s = Math.sin(eu.fase); recuo *= Math.pow(.001, dt); p.g.visible = !fp();
  if (eu.morto){ p.g.position.set(eu.x, 0, eu.z); return; }
  p.pE.rotation.x = s * a; p.pD.rotation.x = -s * a; p.corpo.position.y = .9 + Math.abs(Math.cos(eu.fase)) * .05 * a; p.bE.rotation.z = 0; p.bD.rotation.z = 0;
  if (eu.empT > .7){ p.bE.rotation.x = p.bD.rotation.x = -1.6; p.corpo.rotation.y = 0; }
  else if (A.corpo){
    p.bE.rotation.x = -s * a * .8;
    if (eu.atq > 0){ const k = 1 - eu.atq / eu.atqDur; p.bD.rotation.x = k < .35 ? mist(-.3, -2.9, k / .35) : mist(-2.9, -.5, Math.min(1, (k - .35) / .3)); p.corpo.rotation.y = k < .35 ? .35 * k / .35 : mist(.35, -.45, Math.min(1, (k - .35) / .3)); }
    else { p.bD.rotation.x = s * a * .8 - .15; p.corpo.rotation.y *= .8; }
  } else {
    // em combate aponta a arma para a mira; fora dele, arma baixa e braço solto
    const alvoPose = eu.mira || eu.foco > 0 ? 1 : 0; eu.pose = mist(eu.pose || 0, alvoPose, Math.min(1, dt * (alvoPose ? 18 : 5)));
    const ax0 = -PI / 2 - Math.asin(lim(mirDir.y, -1, 1)) * .9, solto = -.55 + s * a * .25;
    const ax = mist(solto, ax0, eu.pose) - recuo + (eu.rec > 0 ? .8 : 0);
    p.bD.rotation.x = ax; p.corpo.rotation.y = 0;
    if (J.arma === 'pistola' && !eu.mira) p.bE.rotation.x = -s * a * .8; else { p.bE.rotation.x = ax + .05; p.bE.rotation.z = -.45 * Math.max(eu.pose, .4); }
  }
  p.g.position.set(eu.x, 0, eu.z); p.g.rotation.y = eu.h;
}
function passoVM(dt){
  // arma na tela da primeira pessoa (balanço ao andar, coice, sacar, recarregar e mirar como no Linha de Fogo)
  const A = ARMAS[J.arma], ads = eu.mira, sp = Math.min(1.3, eu.v / 6.2), k = Math.min(1, dt * 14);
  const bob = fx.menosMovimento() ? 0 : Math.sin(eu.fase * .5) * .012 * sp;
  vmChute = Math.max(0, vmChute - dt * 9); vmSaca = Math.max(0, vmSaca - dt * 3.5);
  const tx = A.corpo ? .26 : ads ? 0 : .22, ty = A.corpo ? -.3 : ads ? -.15 : -.24;
  vm.position.x += (tx + bob - vm.position.x) * k;
  vm.position.y += (ty + Math.abs(bob) * .8 - vmSaca * .3 - vm.position.y) * k;
  vm.position.z = -.5 + vmChute * .07;
  if (A.corpo){
    let rx = .95, ry = -.2, rz = -.25;
    if (eu.empT > .7){ rx = .2; ry = 0; rz = 0; }
    else if (eu.atq > 0){
      const q = 1 - eu.atq / eu.atqDur;
      if (q < .35){ const t = q / .35; rx = mist(.95, 1.5, t); ry = mist(-.2, -.6, t); rz = mist(-.25, -.5, t); }
      else { const t = Math.min(1, (q - .35) / .3); rx = mist(1.5, -.5, t); ry = mist(-.6, .7, t); rz = mist(-.5, .5, t); }
    }
    vm.rotation.set(rx - vmSaca * .6, ry, rz);
  } else {
    const rl = eu.rec > 0 ? Math.sin((1 - eu.rec / A.rec) * PI) : 0;
    vm.rotation.set(vmChute * .12 - rl * .9, ads ? 0 : .05, rl * .3);
  }
  vmClarao.visible = !A.corpo && clarao.intensity > 1.2;
  vmHemi.intensity = .3 + (1 - escuro) * .5 + (lanterna.intensity > 0 ? .2 : 0); vmSol.intensity = .15 + (1 - escuro) * .3;
}
function passoMundo(dt){
  const h0 = hora; hora += dt / DUR_H; if (hora >= 24) hora -= 24;
  const cruzou = x => h0 <= hora ? h0 < x && hora >= x : x > h0 || x <= hora;
  if (cruzou(19.5) && !J.horda){ if (J.fac.radio >= 2) J.hordaA = rnd(0, TAU); aviso('Está escurecendo', J.fac.radio >= 2 ? 'O rádio captou a horda: ela vem do ' + pontoCardeal(J.hordaA) + ' às 21h' : 'A horda chega às 21h. Volte para o abrigo', true); }
  if (cruzou(21) && J.hordaDia !== J.dia && !J.horda) iniciaHorda();
  if (cruzou(6)) amanhece();
  abrigoAv -= dt;
  if (!J.horda && J.sobs.length){ const mec = conta('mecanico'); if (mec){ let v = mec * 1.5 * dt; if (J.abrigoHp < HPA[J.fac.abrigo]) J.abrigoHp = Math.min(HPA[J.fac.abrigo], J.abrigoHp + v); else for (const q of J.pecas){ const mx = PECAS[q.t].hp; if (q.hp < mx){ q.hp = Math.min(mx, q.hp + v); break; } } } }
  meio -= dt;
  if (meio <= 0){
    meio = .5; const z = W.zonaEm(eu.x, eu.z);
    if (z !== zonaAtual){ zonaAtual = z; if (z && !J.zonas.includes(z.id)){ J.zonas.push(z.id); if (z.id !== 'base'){ aviso(z.nome, z.sub); S.sfx('score'); } } }
    chkMis();
  }
  const nb = dist(eu, BASE) < BASE.r - 1; if (nb !== naBase){ naBase = nb; if (nb) chegaBase(); else if (cons.ativo) saiCons(); }
  lento += dt; if (lento > 15){ lento = 0; salva(); }
}
const pontoCardeal = a => ['sul', 'sudeste', 'leste', 'nordeste', 'norte', 'noroeste', 'oeste', 'sudoeste'][Math.round(((a % TAU) + TAU) % TAU / (TAU / 8)) % 8];
let ant = performance.now();
function quadro(agora){
  requestAnimationFrame(quadro);
  const dt = Math.min(.05, Math.max(0, (agora - ant) / 1000)); ant = agora; tempo += dt;
  lePad(); eixos(dt);
  if (modo === 'jogo'){ passoEu(dt); passoMundo(dt); passoZumbis(dt); passoHorda(dt); povoa(dt); passoPecas(dt); passoSacos(dt); passoUso(dt); passoCons(); }
  if (modo === 'jogo' || modo === 'menu') passoNpcs(dt);
  for (const rt of pecasRT) if (rt.semMun > 0) rt.semMun -= dt;
  animaEu(dt);
  avT -= dt; if (avT <= 0) $('aviso').className = '';
  const dor = $('dor'); if (+dor.style.opacity > 0) dor.style.opacity = Math.max(0, +dor.style.opacity - dt * 1.2);
  $('fraco').style.opacity = modo === 'jogo' && J.hp < 30 ? (.35 + Math.sin(tempo * 4) * .15).toFixed(2) : '0';
  for (const t of tracos) if (t.t > 0){ t.t -= dt; if (t.t <= 0) t.l.visible = false; }
  if (clarao.intensity > 0) clarao.intensity = Math.max(0, clarao.intensity - dt * 40);
  passoPart(dt); camera(dt); luz();
  renderer.render(cena, cam);
  if (fp() && !eu.morto && !cons.ativo){ passoVM(dt); renderer.autoClear = false; renderer.clearDepth(); renderer.render(vmCena, vmCam); renderer.autoClear = true; }
  desenhaMarcas();
  if (iniciado){ mini(); hud(); }
}
ajusta(); luz(); placar(); menu(); requestAnimationFrame(quadro);
if (typeof window.__testeAbrigo === 'function') window.__testeAbrigo({J: () => J, eu, renderer, zumbis, npcs, pecasRT, W, criaZumbi, iniciaHorda, amanhece, revista, alvoUso, menuBase, entraCons, poePeca, modo: () => modo, hora: v => v == null ? hora : (hora = v), ataca, morre, MIS});
})();
