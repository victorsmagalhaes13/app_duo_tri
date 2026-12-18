/* Era Jurássica — jogo: sobrevivência, coleta, fabricação, evolução por níveis, dinossauros (caça, captura, montaria e voo),
   bando, missões, personagem personalizável e interface. O mundo e os modelos vêm de mundo.js. */
(function(){
'use strict';
const S = Salao, fx = S.fx, T = window.THREE, $ = id => document.getElementById(id), K = 'era-jurassica:';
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
const W = criaMundo(T, toque), {lim, mist, suave} = W;
const cena = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, .2, 1000);

/* ---------- céu, luz e astros ---------- */
const ceuU = {topo: {value: new T.Color('#2f9bff')}, hor: {value: new T.Color('#bfeaff')}, chao: {value: new T.Color('#1a7a8a')}};
const ceu = new T.Mesh(new T.SphereGeometry(800, 32, 16), new T.ShaderMaterial({uniforms: ceuU, side: T.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 topo; uniform vec3 hor; uniform vec3 chao; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(hor, topo, pow(clamp(h * 1.6, 0.0, 1.0), 0.7)) : mix(hor, chao, clamp(-h * 5.0, 0.0, 1.0)); gl_FragColor = vec4(c, 1.0); }'}));
ceu.renderOrder = -10; cena.add(ceu);
cena.fog = new T.Fog('#bfeaff', 90, toque ? 300 : 390); cena.add(W.grupo);
const hemi = new T.HemisphereLight('#ffffff', '#4a7a3a', .8), sol = new T.DirectionalLight('#fff4e0', .8); cena.add(hemi, sol, sol.target);
const LUZES = [0, 1, 2].map(() => { const l = new T.PointLight('#ff9a4a', 0, 18, 2); cena.add(l); return l; });
const luzLava = new T.PointLight('#ff6a2a', 2.4, 140, 1.3); luzLava.position.set(W.LAVA.x, W.LAVA.y + 10, W.LAVA.z); cena.add(luzLava);
const astro = (r, cor) => { const m = new T.Mesh(new T.SphereGeometry(r, 16, 10), new T.MeshBasicMaterial({color: cor, fog: false})); cena.add(m); return m; };
const solM = astro(30, '#fff2b0'), luaM = astro(18, '#f4ecff');
const halo = new T.Mesh(new T.SphereGeometry(48, 16, 10), new T.MeshBasicMaterial({color: '#ffd080', fog: false, transparent: true, opacity: .25, depthWrite: false})); cena.add(halo);
const estrelas = (() => {
  const p = []; for (let i = 0; i < 900; i++){ const a = rnd(0, TAU), e = rnd(.05, 1.45), r = 700; p.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  const m = new T.Points(g, new T.PointsMaterial({color: '#ffffff', size: 1.9, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false})); cena.add(m); return m;
})();

/* ---------- regras ---------- */
const ITENS = {madeira: 'Madeira', pedra: 'Pedra', fibra: 'Fibra', silex: 'Sílex', couro: 'Couro', osso: 'Osso', fruta: 'Frutas', carne: 'Carne crua', assado: 'Carne assada', ervas: 'Ervas', bandagem: 'Bandagem', bolas: 'Boleadeiras', dardo: 'Dardos'};
const MUN = {bolas: 1, dardo: 1};
const COMIDA = {assado: {fome: 36, hp: 6}, fruta: {fome: 11, sede: 5}, carne: {fome: 13, cru: true}};
const CURA = {bandagem: 40, ervas: 12};
const FERR = {
  maos: {nome: 'Mãos', dano: 6, torpor: 3, tier: 1, cd: .5, alc: 1.6, corte: 1, mina: .5, gasto: 4, desc: 'Socos: melhor que nada'},
  machado: {nome: 'Machado de pedra', dano: 15, cd: .7, alc: 2.1, corte: 3, mina: 2.5, gasto: 8, desc: 'Corta árvores e quebra pedras três vezes mais rápido'},
  porrete: {nome: 'Porrete', dano: 7, torpor: 24, tier: 1, cd: .75, alc: 2.2, corte: 1, mina: 1, gasto: 8, desc: 'Desmaia dinossauros pequenos (Compsognato e Driossauro)'},
  lanca: {nome: 'Lança', dano: 27, cd: .8, alc: 2.9, corte: .6, mina: .5, gasto: 9, desc: 'Alcance longo e muito dano'},
  boleadeira: {nome: 'Boleadeira', tiro: true, mun: 'bolas', dano: 4, torpor: 60, tier: 2, cd: 1, vel: 34, grav: 9, gasto: 6, desc: 'Arremesso que enrola as pernas e desmaia dinossauros médios'},
  zarabatana: {nome: 'Zarabatana', tiro: true, mun: 'dardo', dano: 3, torpor: 100, tier: 3, cd: .9, vel: 62, grav: 3, gasto: 3, desc: 'Dardos de sonífero: desmaiam até os gigantes'},
  machadoSilex: {nome: 'Machado de sílex', dano: 30, cd: .65, alc: 2.3, corte: 5, mina: 5, gasto: 7, desc: 'A melhor lâmina do vale'},
};
const ORDEM_F = Object.keys(FERR);
const TIER_NOME = {1: 'o porrete', 2: 'a boleadeira', 3: 'a zarabatana'};
const SELAS = {leve: {nome: 'Sela leve', nivel: 3}, media: {nome: 'Sela de couro', nivel: 5}, guerra: {nome: 'Sela de guerra', nivel: 7}, plataforma: {nome: 'Plataforma', nivel: 9}, voo: {nome: 'Arreio de voo', nivel: 10}};
const ESP = {
  compsognato: {nome: 'Compsognato', dieta: 'carne', hp: 26, vel: 2.4, corre: 8.4, dano: 5, cd: .8, alc: .7, r: .32, ve: 18, tier: 1, nivel: 2, comida: 2, torpor: 36, xp: 10, loot: {carne: 1, osso: 1}, bando: [3, 5], comp: 'bando', esc: .45, cor: '#9ae04a'},
  driossauro: {nome: 'Driossauro', dieta: 'fruta', hp: 70, vel: 2.6, corre: 11, dano: 6, cd: 1, alc: .9, r: .6, ve: 22, tier: 1, nivel: 3, comida: 3, torpor: 70, xp: 22, loot: {carne: 2, couro: 1}, bando: [2, 4], comp: 'foge', esc: 1.25, monta: 'leve', vMonta: 13, pula: true, sela: [.45, .05], cor: '#3ac0f0'},
  dilofossauro: {nome: 'Dilofossauro', dieta: 'carne', hp: 140, vel: 2.1, corre: 8.8, dano: 12, cd: 1.2, alc: 1.2, r: .85, ve: 28, cospe: true, tier: 2, nivel: 4, comida: 4, torpor: 150, xp: 45, loot: {carne: 3, couro: 2, osso: 1}, bando: [1, 2], comp: 'territorio', esc: 1.5, monta: 'media', vMonta: 11.5, sela: [.45, .05], cor: '#ffc83a'},
  estegossauro: {nome: 'Estegossauro', dieta: 'fruta', hp: 340, vel: 1.5, corre: 5.8, dano: 22, cd: 1.6, alc: 2.4, r: 1.7, ve: 16, tier: 2, nivel: 5, comida: 6, torpor: 280, xp: 75, loot: {carne: 5, couro: 3, osso: 2}, bando: [1, 3], comp: 'defende', esc: 1.9, monta: 'media', vMonta: 9, corte: true, sela: [.66, .95], cor: '#f08a3a'},
  alossauro: {nome: 'Alossauro', dieta: 'carne', hp: 560, vel: 2.3, corre: 10.2, dano: 32, cd: 1.4, alc: 2.2, r: 1.5, ve: 42, tier: 3, nivel: 7, comida: 8, torpor: 440, xp: 150, loot: {carne: 8, couro: 4, osso: 3}, bando: [1, 1], comp: 'caca', esc: 2.4, monta: 'guerra', vMonta: 13, sela: [.45, .1], cor: '#d8402e'},
  braquiossauro: {nome: 'Braquiossauro', dieta: 'fruta', hp: 1700, vel: 1.7, corre: 4.8, dano: 52, cd: 2.2, alc: 3.4, r: 3.6, ve: 22, tier: 3, nivel: 9, comida: 12, torpor: 950, xp: 280, loot: {carne: 16, couro: 8, osso: 6}, bando: [1, 3], comp: 'defende', esc: 4.2, monta: 'plataforma', vMonta: 8.5, corte: true, nada: true, sela: [.72, .2], cor: '#7a7aec'},
  pteranodonte: {nome: 'Pteranodonte', dieta: 'carne', hp: 190, vel: 9, corre: 15, dano: 9, cd: 1.5, alc: 1.6, r: 1, ve: 32, voa: true, tier: 3, nivel: 10, comida: 6, torpor: 190, xp: 210, loot: {carne: 2, couro: 3}, bando: [1, 2], comp: 'voa', esc: 2.2, monta: 'voo', vMonta: 22, sela: [.27, -.02], cor: '#a05ae0'},
};
const ORDEM_ESP = Object.keys(ESP);
const NOMES = ['Pipoca', 'Trovão', 'Brasa', 'Jujuba', 'Faísca', 'Titã', 'Pitoco', 'Rubi', 'Cometa', 'Paçoca', 'Tufão', 'Mandioca', 'Granito', 'Bolota', 'Pimenta', 'Caju', 'Tempestade', 'Biscoito', 'Fumaça', 'Azeitona', 'Relâmpago', 'Coral'];
const REG = {conifera: 3, araucaria: 3, cica: 2, feto: 2, pedra: 3, silex: 3, junco: 1, ervas: 2, ossos: 4, cogumelo: 2};
const NMAX = 15, XP_NIV = n => Math.round(20 * Math.pow(n, 1.5));
const MAX_BANDO = 8, DUR_H = 15; // segundos reais por hora (um dia = 6 minutos)
const RECEITAS = [
  {id: 'machado', nome: 'Machado de pedra', nivel: 1, custo: {madeira: 3, pedra: 3, fibra: 3}, ferr: 'machado'},
  {id: 'porrete', nome: 'Porrete', nivel: 2, custo: {madeira: 6, fibra: 2}, ferr: 'porrete'},
  {id: 'lanca', nome: 'Lança', nivel: 2, custo: {madeira: 4, silex: 2, fibra: 3}, ferr: 'lanca'},
  {id: 'bandagem', nome: 'Bandagem', nivel: 2, desc: 'Cura 40 de vida', custo: {fibra: 4, ervas: 1}, faz(){ ganha('bandagem', 1); }},
  {id: 'cantil', nome: 'Cantil de couro', nivel: 3, desc: 'Leva 5 goles de água (F na água doce enche)', custo: {couro: 2, fibra: 3}, trava: () => J.cantil ? 'Você já tem' : '', faz(){ J.cantil = 1; J.goles = 5; }},
  {id: 'selaLeve', nome: 'Sela leve', nivel: 3, desc: 'Para montar no Driossauro', custo: {couro: 4, fibra: 6}, sela: 'leve'},
  {id: 'boleadeira', nome: 'Boleadeira', nivel: 4, custo: {pedra: 3, fibra: 5, couro: 1}, ferr: 'boleadeira', bonus: {bolas: 3}},
  {id: 'bolas', nome: 'Boleadeiras ×3', nivel: 4, desc: 'Munição da boleadeira', custo: {pedra: 3, fibra: 4}, precisa: 'boleadeira', faz(){ ganha('bolas', 3); }},
  {id: 'armadura', nome: 'Armadura de couro', nivel: 4, desc: 'Você leva 25% menos dano', custo: {couro: 8, fibra: 6}, trava: () => J.armadura >= 1 ? 'Você já tem' : '', faz(){ J.armadura = 1; }},
  {id: 'selaMedia', nome: 'Sela de couro', nivel: 5, desc: 'Para Dilofossauro e Estegossauro', custo: {couro: 8, fibra: 8, osso: 2}, sela: 'media'},
  {id: 'zarabatana', nome: 'Zarabatana', nivel: 6, custo: {madeira: 4, fibra: 4, osso: 2}, ferr: 'zarabatana', bonus: {dardo: 5}},
  {id: 'dardo', nome: 'Dardos ×5', nivel: 6, desc: 'Sonífero de ervas na ponta de sílex', custo: {silex: 1, ervas: 2, fibra: 2}, precisa: 'zarabatana', faz(){ ganha('dardo', 5); }},
  {id: 'machadoSilex', nome: 'Machado de sílex', nivel: 7, custo: {madeira: 4, silex: 5, couro: 2}, ferr: 'machadoSilex'},
  {id: 'selaGuerra', nome: 'Sela de guerra', nivel: 7, desc: 'Para o Alossauro', custo: {couro: 12, osso: 6, silex: 4}, sela: 'guerra'},
  {id: 'armadura2', nome: 'Armadura de ossos', nivel: 8, desc: 'Você leva 45% menos dano', custo: {osso: 12, couro: 6}, trava: () => J.armadura >= 2 ? 'Você já tem' : '', faz(){ J.armadura = 2; }},
  {id: 'plataforma', nome: 'Plataforma', nivel: 9, desc: 'Para montar no Braquiossauro', custo: {madeira: 30, couro: 14, fibra: 20}, sela: 'plataforma'},
  {id: 'arreio', nome: 'Arreio de voo', nivel: 10, desc: 'Para voar no Pteranodonte', custo: {couro: 16, osso: 8, fibra: 12}, sela: 'voo'},
];
const CONS = {
  fogueira: {nome: 'Fogueira', nivel: 1, desc: 'Assa carne, ilumina e cura quem descansa perto', custo: {madeira: 5, pedra: 4}},
  abrigo: {nome: 'Abrigo de folhas', nivel: 2, desc: 'Dormir até o amanhecer. Se você cair, acorda aqui', custo: {madeira: 18, fibra: 12}},
};
const ARMAD = [0, .25, .45];

/* ---------- personagem ---------- */
const OPC = {
  pele: ['#f6d3b3', '#e8b48a', '#c98d5f', '#a46a3f', '#7a4a2a', '#4e2e1a'],
  corCab: ['#1a1210', '#5a3a1e', '#c8742a', '#f0d060', '#f4f4f4', '#ff4a8a', '#3ac8ff', '#8a5aff'],
  corRoupa: ['#a8743a', '#6a3a22', '#e0563a', '#2aa86a', '#3a8ae0', '#f0b030', '#c84ad8', '#f4f0e0'],
  corPint: ['#ff3a3a', '#ffd23f', '#3ad8ff', '#ffffff', '#5aff7a', '#ff5ad8'],
  cabelo: [['curto', 'Curto'], ['longo', 'Longo'], ['moicano', 'Moicano'], ['coque', 'Coque'], ['trancas', 'Tranças'], ['careca', 'Raspado']],
  roupa: [['tanga', 'Tanga'], ['tunica', 'Túnica'], ['penas', 'Penas']],
  pintura: [['nenhuma', 'Nenhuma'], ['listras', 'Listras'], ['mascara', 'Máscara'], ['pontos', 'Pontos']],
  corpo: [['magro', 'Magro'], ['medio', 'Médio'], ['forte', 'Forte']],
};
const VIS0 = {nome: 'Kaiá', pele: '#c98d5f', cabelo: 'moicano', corCab: '#1a1210', roupa: 'penas', corRoupa: '#e0563a', pintura: 'listras', corPint: '#ffd23f', corpo: 'medio'};

/* ---------- estado salvo ---------- */
const NOVO = () => ({v: 1, vis: Object.assign({}, VIS0), dif: 'normal', x: W.PRAIA.x, z: W.PRAIA.z - 4, h: PI, hora: 7.5, dia: 1, hp: 100, fome: 82, sede: 78, energia: 100,
  xp: 0, nivel: 1, inv: {}, ferr: ['maos'], f: 'maos', armadura: 0, cantil: 0, goles: 0, selas: {}, constr: [], cid: 0, abrigo: null, colhidos: {}, bagas: {},
  domados: [], did: 0, dom: {}, domTot: 0, montou: {}, assou: 0, mis: 0, zonas: [], mortos: 0, ninho: false, venceu: false});
let J = S.store.get(K + 'jogo', null); const temSalvo = !!(J && J.v === 1);
J = Object.assign(NOVO(), temSalvo ? J : {}); J.vis = Object.assign({}, VIS0, J.vis);
if (!J.ferr.includes(J.f)) J.f = 'maos';
for (const id in J.colhidos){ const n = W.nos[id]; if (n && J.dia - J.colhidos[id] < (REG[n.tipo] || 2)) W.poeNo(n, false); else delete J.colhidos[id]; }
for (const id in J.bagas){ const n = W.nos[id]; if (n && J.dia - J.bagas[id] < 1 && n.ok) W.poeBagas(n, false); else delete J.bagas[id]; }

const qtd = k => J.inv[k] || 0, hpMax = () => 100 + (J.nivel - 1) * 8;
const CAP = 120, usoMoch = () => Object.keys(J.inv).reduce((s, k) => s + (MUN[k] ? 0 : J.inv[k] || 0), 0), livreMoch = () => CAP - usoMoch();
const pode = c => Object.keys(c).every(k => qtd(k) >= c[k]);
function paga(c){ for (const k in c) J.inv[k] = qtd(k) - c[k]; }
const custoTxt = c => Object.keys(c).map(k => `${c[k]} ${ITENS[k].toLowerCase()}`).join(', ');
function ganha(k, n, quieto){
  const c = Math.max(0, Math.min(n, MUN[k] ? 999 : livreMoch()));
  if (c){ J.inv[k] = qtd(k) + c; if (!quieto) pop(`+${c} ${ITENS[k]}`); }
  if (c < n && !quieto) S.toast('Mochila cheia', 1300);
  return c;
}
const relogio = () => String(Math.floor(hora)).padStart(2, '0') + ':' + String(Math.floor(hora % 1 * 6) * 10).padStart(2, '0');
function salva(){
  if (!iniciado || J.fim) return; J.x = eu.x; J.z = eu.z; J.h = eu.h; J.hora = hora;
  for (const d of dinos) if (d.domado && !d.morto){ d.dd.x = d.x; d.dd.z = d.z; d.dd.hp = Math.round(d.hp); }
  J.montado = eu.montado ? eu.montado.dd.id : null;
  S.store.set(K + 'jogo', J); placar();
}
function placar(){
  const r = S.store.get(K + 'recorde', 0); if (J.nivel > r) S.store.set(K + 'recorde', J.nivel);
  $('sNiv').textContent = J.nivel; $('sDia').textContent = J.dia; $('sDom').textContent = J.domados.length; $('sRec').textContent = Math.max(r, J.nivel); $('sLen').textContent = S.store.get(K + 'vitorias', 0);
}

/* ---------- estado da partida ---------- */
let modo = 'menu', iniciado = false, hora = J.hora, tempo = 0, camYaw = J.h, camPit = .25, treme = 0, avT = 0, escuro = 0, zonaAtual = null, lento = 0, meio = 0;
let exausto = false, correTog = false, mouseAtk = false, padUsado = false, avisoAfogo = 0, usoCache = null, usoCacheT = 0, usoT = 0, persoAng = 0, uidD = 0, avisoTier = 0;
S.progresso(K + 'jogo', {jogando: () => iniciado, pausar: () => pausa(), salvar: () => salva()}); // aventura que chega da nuvem com a página aberta

/* ---------- partículas ---------- */
const NP = toque ? 260 : 520, part = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({transparent: true, opacity: .9, depthWrite: false}), NP);
part.frustumCulled = false; cena.add(part);
const ps = Array.from({length: NP}, () => ({t: -2})), mz = new T.Matrix4(), cz = new T.Color(); let ip = 0;
for (let i = 0; i < NP; i++){ part.setMatrixAt(i, mz.makeScale(0, 0, 0)); part.setColorAt(i, cz.set('#fff')); }
function solta(x, y, z, vx, vy, vz, vida, r, c, g){ const q = ps[ip = (ip + 1) % NP]; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.t = q.d = vida; q.r = r; q.c = c; q.g = g || 0; }
function passoPart(dt){
  for (let i = 0; i < NP; i++){
    const q = ps[i]; if (q.t <= -1) continue; q.t -= dt;
    if (q.t <= 0){ q.t = -2; part.setMatrixAt(i, mz.makeScale(0, 0, 0)); continue; }
    q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    const k = q.t / q.d, r = q.r * (q.g > 0 ? 1 : q.g < 0 ? 1.8 - k : 1.6 - k * .8); mz.makeScale(r, r, r); mz.setPosition(q.x, q.y, q.z); part.setMatrixAt(i, mz); part.setColorAt(i, cz.set(q.c).multiplyScalar(.6 + k * .4));
  }
  part.instanceMatrix.needsUpdate = true; if (part.instanceColor) part.instanceColor.needsUpdate = true;
}
function sangue(x, y, z, n){ for (let i = 0; i < n; i++) solta(x, y, z, rnd(-2.5, 2.5), rnd(.5, 4), rnd(-2.5, 2.5), rnd(.4, .8), rnd(.06, .14), i % 3 ? '#c8102a' : '#6a0818', 14); }
function lascas(x, y, z, c){ for (let i = 0; i < 7; i++) solta(x + rnd(-.3, .3), y, z + rnd(-.3, .3), rnd(-3, 3), rnd(1, 5), rnd(-3, 3), rnd(.4, .8), rnd(.06, .14), c || '#8a6236', 16); }
function poeira(x, y, z, k){ k = k || 1; for (let i = 0; i < 8; i++) solta(x + rnd(-1, 1) * k, y, z + rnd(-1, 1) * k, rnd(-1, 1), rnd(.5, 1.5), rnd(-1, 1), rnd(.6, 1.1), rnd(.25, .5) * k, '#d8b88a'); }
function brasa(x, y, z){ solta(x + rnd(-.3, .3), y, z + rnd(-.3, .3), rnd(-.2, .2), rnd(1, 2.2), rnd(-.2, .2), rnd(.4, .9), rnd(.05, .1), Math.random() < .5 ? '#ffb24a' : '#ff5a2a'); }
function coracoes(x, y, z){ for (let i = 0; i < 6; i++) solta(x + rnd(-.6, .6), y, z + rnd(-.6, .6), rnd(-.5, .5), rnd(1.5, 3), rnd(-.5, .5), rnd(.8, 1.3), rnd(.1, .18), i % 2 ? '#ff5ad8' : '#ffd23f', -.3); }
function brilho(x, y, z, c){ for (let i = 0; i < 18; i++){ const a = rnd(0, TAU); solta(x, y, z, Math.cos(a) * rnd(2, 5), rnd(1, 6), Math.sin(a) * rnd(2, 5), rnd(.6, 1.2), rnd(.08, .16), c || pega(['#ffd23f', '#ff5ad8', '#5ad2ff', '#7aff8a']), 6); } }
function splash(x, z){ for (let i = 0; i < 6; i++) solta(x, .1, z, rnd(-2, 2), rnd(2, 4.5), rnd(-2, 2), rnd(.4, .7), rnd(.06, .12), i % 2 ? '#e8fcff' : '#8ae8f0', 12); }
const pops = []; function pop(t, cor){ pops.push({t, v: 1.6, cor}); if (pops.length > 6) pops.shift(); S.sfx('chip'); }

/* ---------- você ---------- */
const eu = {x: J.x, z: J.z, y: W.altura(J.x, J.z), vy: 0, h: J.h, v: 0, fase: 0, atq: 0, atqDur: 1, atqFeito: true, atqK: 1, cd: 0, foco: 0, morto: false, descanso: 0, passo: 0, nadando: false, noChao: true, r: .4, montado: null};
const P = W.pessoa(J.vis); cena.add(P.g);
let armaM = null;
function poeArma(){ if (armaM) P.mao.remove(armaM); armaM = W.arma(J.f); P.mao.add(armaM); }
poeArma();
function trocaF(id){ if (!J.ferr.includes(id) || J.f === id) return; eu.atq = 0; eu.atqFeito = true; J.f = id; eu.cd = .25; poeArma(); S.sfx('reload', .4); }
function proxF(d){ const l = ORDEM_F.filter(a => J.ferr.includes(a)); trocaF(l[(l.indexOf(J.f) + (d || 1) + l.length) % l.length]); }
function ganhaF(id){ if (J.ferr.includes(id)) return; J.ferr.push(id); aviso('Nova ferramenta: ' + FERR[id].nome, FERR[id].desc); S.sfx('power'); trocaF(id); }

/* ---------- evolução ---------- */
function ganhaXp(v, quieto){
  if (J.nivel >= NMAX){ J.xp = 0; return; }
  J.xp += v; if (!quieto) pops.push({t: `+${v} XP`, v: 1.6, cor: '#c8a0ff'});
  let subiu = false;
  while (J.nivel < NMAX && J.xp >= XP_NIV(J.nivel)){ J.xp -= XP_NIV(J.nivel); J.nivel++; subiu = true; }
  if (subiu){
    J.hp = hpMax(); const nov = desbloqueios(J.nivel);
    aviso(`Nível ${J.nivel}!`, nov || 'Mais vida e mais respeito no vale'); S.sfx('oneup'); fx.vibrar([40, 40, 80]);
    brilho(eu.x, eu.y + 1.5, eu.z); placar(); chkMis();
  }
}
function desbloqueios(n){
  const l = [...RECEITAS.filter(r => r.nivel === n).map(r => r.nome), ...Object.keys(CONS).filter(c => CONS[c].nivel === n).map(c => CONS[c].nome), ...ORDEM_ESP.filter(e => ESP[e].nivel === n).map(e => 'domar ' + ESP[e].nome)];
  return l.length ? 'Liberado: ' + l.join(', ') : '';
}

/* ---------- dinossauros ---------- */
const dinos = [];
const SELA_GEO = {};
function addSela(d){
  if (d.selaM) return;
  const E = d.E, c = E.monta, m = new W.Malha();
  if (c === 'plataforma'){ m.caixa(0, 0, 0, 1.3, .08, 1.5, '#a8743a').caixa(0, -.04, 0, 1.4, .05, 1.6, '#e0563a'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.cil(sx * .6, .25, sz * .7, .03, .03, .5, '#7a4a2a', 4); m.caixa(0, .48, .7, 1.25, .05, .05, '#7a4a2a').caixa(0, .48, -.7, 1.25, .05, .05, '#7a4a2a'); }
  else if (c === 'voo'){ m.caixa(0, 0, 0, .36, .1, .5, '#7a4a2a').caixa(0, -.03, 0, .44, .05, .58, '#ffd23f').caixa(0, .1, .22, .1, .14, .06, '#5a3a1e'); }
  else { const k = c === 'guerra' ? 1.2 : 1; m.caixa(0, 0, 0, .5 * k, .12, .55 * k, '#7a4a2a').caixa(0, -.04, 0, .62 * k, .05, .65 * k, c === 'guerra' ? '#c82a2a' : c === 'media' ? '#2aa86a' : '#ffd23f').caixa(0, .12, .24 * k, .3, .16, .07, '#5a3a1e').caixa(0, .1, -.26 * k, .4, .12, .06, '#5a3a1e'); if (c === 'guerra') m.cone(-.3, .05, 0, .05, .2, '#f6ecd6', 4, {rz: 1.2}).cone(.3, .05, 0, .05, .2, '#f6ecd6', 4, {rz: -1.2}); }
  const g = SELA_GEO[c] || (SELA_GEO[c] = m.geo());
  const s = new T.Mesh(g, W.mats.cor); s.position.set(0, E.sela[0] + .03, E.sela[1]); d.D.corpo.add(s); d.selaM = s;
}
function criaDino(esp, x, z, o = {}){
  const E = ESP[esp], k = o.k || rnd(.9, 1.12), esc = E.esc * k;
  const D = W.dino(esp, esc); cena.add(D.g);
  const d = {uid: ++uidD, esp, E, D, esc, k, x, z, y: W.altura(x, z), h: o.h != null ? o.h : rnd(0, TAU), v: 0, vy: 0,
    max: Math.round(E.hp * k * k), hp: 0, maxT: E.torpor * k * k, torpor: 0, dorme: false, raiva: 0, agressor: null, alvo: null,
    t: rnd(0, 3), fase: rnd(0, 9), cd: rnd(.5, 1.5), atq: 0, atqFeito: true, wx: x, wz: z, lento: 0, domar: 0, morto: false, mortoT: 0, deita: 0,
    r: E.r * k, voando: false, alt: rnd(20, 36), cx: x, cz: z, ang: rnd(0, TAU), cuspeT: rnd(2, 5), sobe: 0, combate: 0, ruge: 0, noChao: true, pasta: 0};
  d.hp = d.max;
  if (E.voa && !o.dd){ d.voando = true; d.y = W.altura(x, z) + d.alt; }
  if (o.dd){ d.domado = true; d.dd = o.dd; d.hp = Math.min(d.max, o.dd.hp || d.max); if (o.dd.sela) addSela(d); }
  dinos.push(d); return d;
}
function tiraDino(d){ cena.remove(d.D.g); const i = dinos.indexOf(d); if (i >= 0) dinos.splice(i, 1); }
const alvoJogador = () => eu.montado || eu;
const raioDe = a => a === eu ? .4 : a.r;
const centroY = d => d.y + (d.D.hip * d.esc) * (d.deita > .5 ? .35 : .85);
function rugido(d, k){
  const dd = Math.hypot(d.x - cam.position.x, d.z - cam.position.z), v = lim(1 - dd / 120, 0, 1) * (k || 1); if (v < .05) return;
  const f = 300 / Math.sqrt(d.esc); d.ruge = .9;
  for (let i = 0; i < 5; i++) S.nota(f * (1 - i * .1) + rnd(-10, 10), .2, 'sawtooth', .045 * v, i * .07);
  S.nota(f * .5, .6, 'square', .02 * v);
}
function fere(alvo, dano, de){ if (alvo === eu) danoEu(dano, de); else feriDino(alvo, dano, 0, 0, de); }
function feriDino(d, dano, torpor, tier, de){
  if (d.morto) return;
  if (d.domado && (de === eu || (de && de.domado))) return;
  d.hp -= dano; d.combate = 6;
  sangue(d.x, centroY(d), d.z, Math.round(4 + Math.min(10, dano / 4)));
  if (torpor && !d.domado){
    const ef = tier >= d.E.tier ? 1 : .12; d.torpor += torpor * ef;
    if (ef < 1 && de === eu && tempo > avisoTier){ avisoTier = tempo + 4; S.toast(`${d.E.nome} é grande demais: use ${TIER_NOME[d.E.tier]}`, 2200); }
  }
  if (!d.domado){
    const ag = de === eu ? alvoJogador() : de;
    d.raiva = Math.max(d.raiva, 22); d.agressor = ag;
    if (d.E.comp === 'bando' || d.E.comp === 'defende') for (const o of dinos) if (o !== d && o.esp === d.esp && !o.domado && !o.dorme && !o.morto && dist(o, d) < 26){ o.raiva = Math.max(o.raiva, 16); o.agressor = ag; }
    if (Math.random() < .35) rugido(d, .8);
  }
  if (d.hp <= 0) mataDino(d, de);
  else if (!d.dorme && !d.domado && d.torpor >= d.maxT) desmaia(d);
}
function desmaia(d){
  d.dorme = true; d.torpor = d.maxT; d.domar = 0; d.v = 0; d.alvo = null; d.raiva = 0;
  if (d.voando){ d.voando = false; d.vy = 0; }
  const E = d.E, perto = dist(d, eu) < 80;
  if (perto){
    S.sfx('drain', .5);
    const nome = E.dieta === 'carne' ? 'carne' : 'frutas';
    aviso(`${E.nome} desmaiou!`, J.nivel < E.nivel ? `Você precisa do nível ${E.nivel} para domá-lo` : toque ? `Chegue perto e segure Usar para dar ${nome}` : `Chegue perto e segure F para dar ${nome}`);
  }
}
function mataDino(d, de){
  d.morto = true; d.dorme = false; d.v = 0; d.alvo = null;
  if (d.domado){
    const i = J.domados.indexOf(d.dd); if (i >= 0) J.domados.splice(i, 1);
    if (eu.montado === d) desmonta(true);
    aviso(`${d.dd.nome} caiu em combate`, `Seu ${d.E.nome} não resistiu`, true); S.sfx('lose'); salva(); return;
  }
  if (de === eu || (de && de.domado) || de === eu.montado){
    const E = d.E;
    for (const k in E.loot){ const n = Math.max(1, Math.round(E.loot[k] * d.k)); ganha(k, n); }
    ganhaXp(E.xp); J.mortos++; chkMis();
  }
  S.sfx('boom', .25 * Math.min(1, d.esc / 2));
}
function tornaDomado(d){
  if (J.domados.length >= MAX_BANDO){ S.toast(`Seu bando está cheio (até ${MAX_BANDO}). Solte alguém no menu Bando`, 2500); return; }
  const E = d.E, livres = NOMES.filter(n => !J.domados.some(q => q.nome === n));
  const dd = {id: ++J.did, esp: d.esp, nome: pega(livres.length ? livres : NOMES), k: d.k, hp: d.max, x: d.x, z: d.z, sela: false, ordem: 'seguir', hx: d.x, hz: d.z};
  J.domados.push(dd); d.domado = true; d.dd = dd; d.dorme = false; d.torpor = 0; d.raiva = 0; d.hp = d.max; d.domar = 0;
  J.dom[d.esp] = (J.dom[d.esp] || 0) + 1; J.domTot++;
  aviso(`Você domou um ${E.nome}!`, `Agora ele se chama ${dd.nome}.` + (E.monta ? ` Com a ${SELAS[E.monta].nome.toLowerCase()} dá para montar (${toque ? 'botão Montar' : 'R'})` : ' Ele vai te seguir e lutar do seu lado'));
  S.sfx('win'); fx.vibrar([30, 40, 30, 40, 90]); coracoes(d.x, centroY(d) + 1, d.z); brilho(d.x, centroY(d), d.z);
  ganhaXp(E.xp * 2); chkMis(); salva();
}

/* ---------- combate do jogador ---------- */
const mirDir = new T.Vector3(), tmpA = new T.Vector3(), tmpB = new T.Vector3();
function ataca(){
  if (modo !== 'jogo' || eu.morto) return;
  if (eu.montado){ ataqueMontaria(); return; }
  const A = FERR[J.f];
  if (eu.cd > 0 || eu.atq > 0 || eu.nadando) return;
  if (A.tiro){
    if (qtd(A.mun) <= 0){ eu.cd = .5; S.sfx('error'); S.toast(`Sem ${ITENS[A.mun].toLowerCase()}: faça mais em Fabricar`, 1500); return; }
    J.inv[A.mun]--; eu.cd = A.cd; eu.foco = .9; J.energia = Math.max(0, J.energia - A.gasto); eu.descanso = .5; arremessa(A); return;
  }
  const cansado = J.energia < A.gasto; J.energia = Math.max(0, J.energia - A.gasto); eu.descanso = .7;
  eu.atqK = cansado ? .5 : 1; eu.atq = eu.atqDur = A.cd * (cansado ? 1.6 : 1); eu.cd = eu.atqDur; eu.atqFeito = false; eu.foco = .6; S.sfx('whoosh', .35);
}
function golpe(){
  const A = FERR[J.f]; let n = 0;
  for (const d of dinos){
    if (d.morto || d.domado) continue; const q = dist(d, eu) - d.r; if (q > A.alc) continue;
    if (eu.y < d.y - 1.5 || eu.y > d.y + d.D.hip * d.esc * 1.6 + 1) continue;
    if (Math.abs(angDif(rumo(d.x - eu.x, d.z - eu.z), eu.h)) > 1 && q > .5) continue;
    feriDino(d, A.dano * eu.atqK * rnd(.9, 1.1), (A.torpor || 0) * eu.atqK, A.tier || 0, eu); n++;
  }
  if (n){ S.sfx('capture'); treme = Math.max(treme, .1); fx.vibrar(25); return; }
  let alvo = null, bd = 9;
  W.pertoNos(eu.x, eu.z, A.alc + 3, q => {
    if (!q.ok || !W.TIPOS[q.tipo].corte) return; const dd = dist(q, eu) - (W.TIPOS[q.tipo].col || .5) * q.s; if (dd > A.alc) return;
    if (Math.abs(angDif(rumo(q.x - eu.x, q.z - eu.z), eu.h)) > 1.2 && dd > .4) return; if (dd < bd){ bd = dd; alvo = q; }
  });
  if (alvo) corta(alvo, W.TIPOS[alvo.tipo].pedra ? A.mina : A.corte);
}
function corta(n, forca){
  const t = W.TIPOS[n.tipo], pedra = t.pedra;
  if (!n.hp) n.hp = t.corte;
  if (n.tipo === 'silex' && forca < 2){ S.sfx('clack', .4); S.toast('Sílex é duro demais: use um machado', 1500); return; }
  n.hp -= forca; lascas(n.x, n.y + (pedra ? .7 : 1.3), n.z, pedra ? (n.tipo === 'silex' ? '#6a8aff' : '#d86a4a') : '#8a6236'); S.sfx(pedra ? 'clack' : 'break', .6); treme = Math.max(treme, .05);
  const res = n.tipo === 'silex' ? 'silex' : pedra ? 'pedra' : 'madeira';
  if (n.tipo === 'cogumelo'){ ganha('fruta', 1); }
  else if (forca >= 1 || Math.random() < .5) ganha(res, forca >= 2.5 ? 2 : 1);
  if ((n.tipo === 'cica' || n.tipo === 'feto') && Math.random() < .5) ganha('fibra', 1);
  if (J.f === 'maos' && !pedra && !J.dicaSoco){ J.dicaSoco = 1; S.toast('Socar árvore funciona, mas um machado de pedra corta muito mais rápido', 2600); }
  if (n.hp <= 0){
    n.hp = 0; W.poeNo(n, false); J.colhidos[n.id] = J.dia; poeira(n.x, n.y + .5, n.z); S.sfx('boom', .2);
    const extra = {conifera: 3, araucaria: 5, cica: 2, feto: 1, pedra: 3, silex: 2, cogumelo: 0}[n.tipo] || 0;
    if (extra) ganha(res, extra); if (n.tipo === 'cica' || n.tipo === 'feto') ganha('fibra', 2);
    ganhaXp(2, true);
  }
  chkMis();
}
/* mira: o dinossauro mais perto do centro da tela */
function alvoNaMira(maxD, ang){
  cam.getWorldDirection(mirDir); let best = null, bs = ang || .14;
  for (const d of dinos){
    if (d.morto || d.domado) continue;
    tmpA.set(d.x, centroY(d), d.z).sub(cam.position); const l = tmpA.length(); if (l > (maxD || 70)) continue;
    const a = Math.acos(lim(tmpA.dot(mirDir) / l, -1, 1)) - Math.atan(d.r / l) * .8;
    if (a < bs){ bs = a; best = d; }
  }
  return best;
}
const projs = [];
const GEO_P = {bolas: new W.Malha().bola(0, 0, 0, .12, '#e05a3a', {det: 0}).bola(.3, 0, 0, .1, '#ffd23f', {det: 0}).bola(-.15, 0, .26, .1, '#5ad2ff', {det: 0}).geo(), dardo: new W.Malha().cil(0, 0, 0, .02, .02, .5, '#6aa83a', 4, {rx: PI / 2}).cone(0, 0, .3, .03, .1, '#5ab8ff', 4, {rx: PI / 2}).cone(0, 0, -.25, .05, .1, '#ff2d8a', 4, {rx: -PI / 2}).geo(), cuspe: new W.Malha().bola(0, 0, 0, .22, '#9aff3a', {det: 0}).geo()};
function lanca(tipo, x, y, z, vx, vy, vz, o){
  const m = new T.Mesh(GEO_P[tipo], W.mats.cor); m.position.set(x, y, z); cena.add(m);
  projs.push(Object.assign({tipo, x, y, z, vx, vy, vz, m, t: 4}, o));
}
function arremessa(A){
  const o = tmpB.set(eu.x + Math.sin(eu.h) * .4, eu.y + 1.55, eu.z + Math.cos(eu.h) * .4);
  const alvo = alvoNaMira(80, .16);
  let dx, dy, dz;
  if (alvo){
    const ty = centroY(alvo), t0 = Math.hypot(alvo.x - o.x, alvo.z - o.z) / A.vel;
    const tx = alvo.x + Math.sin(alvo.h) * alvo.v * t0, tz = alvo.z + Math.cos(alvo.h) * alvo.v * t0;
    const ex = tx - o.x, ez = tz - o.z, dh = Math.hypot(ex, ez) || 1, t = dh / A.vel;
    dx = ex / dh * A.vel; dz = ez / dh * A.vel; dy = (ty - o.y) / t + .5 * A.grav * t;
  } else { cam.getWorldDirection(mirDir); dx = mirDir.x * A.vel; dy = (mirDir.y + .08) * A.vel; dz = mirDir.z * A.vel; }
  eu.h = rumo(dx, dz);
  lanca(A.mun, o.x, o.y, o.z, dx, dy, dz, {dono: eu, A}); S.sfx(A.mun === 'dardo' ? 'zap' : 'whoosh', .5);
}
function passoProjs(dt){
  for (let i = projs.length - 1; i >= 0; i--){
    const p = projs[i]; p.t -= dt;
    const g = p.tipo === 'dardo' ? 3 : 9;
    p.vy -= g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    p.m.position.set(p.x, p.y, p.z); p.m.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz); if (p.tipo === 'bolas') p.m.rotation.z += dt * 20;
    let fim = p.t <= 0 || p.y < W.altura(p.x, p.z) || (p.y < 0 && p.y > -2);
    if (!fim){
      if (p.dono === eu){
        for (const d of dinos){
          if (d.morto || d.domado) continue;
          if (Math.hypot(p.x - d.x, p.z - d.z) < d.r + .5 && p.y > d.y - .3 && p.y < d.y + d.D.hip * d.esc * 1.7 + .5){
            const A = p.A; feriDino(d, A.dano, A.torpor, A.tier, eu); if (p.tipo === 'bolas') d.lento = 4;
            S.sfx('hit'); fim = true; break;
          }
        }
      } else {
        const alvos = [alvoJogador(), ...dinos.filter(d => d.domado && !d.morto && d !== eu.montado)];
        for (const a of alvos){
          const top = a === eu ? eu.y + 1.8 : a.y + a.D.hip * a.esc * 1.6;
          if (Math.hypot(p.x - a.x, p.z - a.z) < raioDe(a) + .5 && p.y > a.y - .3 && p.y < top){ fere(a, p.dano, p.dono); if (a === eu) S.toast('Veneno! Lave-se na água ou cure-se', 1400); J.veneno = a === eu ? 6 : J.veneno; fim = true; break; }
        }
      }
    }
    if (fim){ if (p.tipo === 'cuspe') for (let k = 0; k < 6; k++) solta(p.x, p.y, p.z, rnd(-2, 2), rnd(1, 3), rnd(-2, 2), .5, .1, '#9aff3a', 10); cena.remove(p.m); projs.splice(i, 1); }
  }
}
function danoEu(v, de){
  if (eu.morto || modo !== 'jogo') return;
  if (eu.montado){ feriDino(eu.montado, v, 0, 0, de); return; }
  v *= 1 - ARMAD[J.armadura]; J.hp -= v; treme = Math.max(treme, .15 + v / 80); fx.vibrar(40);
  $('dor').style.opacity = String(Math.min(1, .3 + v / 25)); S.sfx('hurt');
  if (J.hp <= 0) morre();
}

/* ---------- montaria ---------- */
function montar(){
  if (modo !== 'jogo' || eu.morto) return;
  if (eu.montado){ desmonta(); return; }
  let best = null, bd = 9;
  for (const d of dinos) if (d.domado && !d.morto){ const q = dist(d, eu) - d.r; if (q < 3 && q < bd){ bd = q; best = d; } }
  if (!best){ S.toast('Chegue perto de um dinossauro do seu bando para montar', 1600); return; }
  const E = best.E;
  if (!E.monta){ S.toast(`${E.nome} é pequeno demais para montar`, 1500); return; }
  if (!best.dd.sela){
    if ((J.selas[E.monta] || 0) <= 0){ S.toast(`Precisa de: ${SELAS[E.monta].nome} (nível ${SELAS[E.monta].nivel}) em Fabricar`, 2200); return; }
    J.selas[E.monta]--; best.dd.sela = true; addSela(best); S.sfx('reload');
  }
  eu.montado = best; best.v = 0; best.alvo = null; J.montou[best.esp] = true; eu.atq = 0;
  S.sfx('jump'); if (Math.random() < .6) rugido(best, .7);
  if (E.voa && !J.dicaVoo){ J.dicaVoo = 1; aviso('Pronto para voar!', toque ? 'Pular decola e sobe, Descer desce. Pouse perto do chão para descer' : 'Espaço decola e sobe, X desce. Pouse perto do chão para descer'); }
  poeArma(); chkMis();
}
function desmonta(forca){
  const d = eu.montado; if (!d) return;
  if (!forca && d.voando && d.y - W.altura(d.x, d.z) > 3){ S.toast(`Pouse primeiro (${toque ? 'Descer' : 'X'})`, 1400); return; }
  eu.montado = null; d.v = 0; d.voando = false;
  const a = d.h + PI / 2; eu.x = d.x + Math.sin(a) * (d.r + .9); eu.z = d.z + Math.cos(a) * (d.r + .9); W.empurra(eu, .4);
  eu.y = Math.max(W.altura(eu.x, eu.z), 0); eu.vy = 0; eu.h = d.h;
  P.corpo.rotation.set(0, 0, 0); P.pE.rotation.set(0, 0, 0); P.pD.rotation.set(0, 0, 0); S.sfx('step');
}
function ataqueMontaria(){
  const d = eu.montado; if (d.cd > 0 || d.atq > 0) return;
  d.atq = .6; d.atqFeito = false; d.cd = d.E.cd * .8; S.sfx('whoosh', .4);
}
function golpeMontaria(d){
  const E = d.E; let n = 0;
  for (const w of dinos){
    if (w === d || w.morto || w.domado) continue; const q = dist(w, d) - w.r - d.r * .6; if (q > E.alc * d.k + .5) continue;
    if (Math.abs(angDif(rumo(w.x - d.x, w.z - d.z), d.h)) > 1.1 && q > .5) continue;
    if (Math.abs(w.y - d.y) > 6 + d.esc) continue;
    feriDino(w, E.dano * d.k * rnd(.9, 1.15), 0, 0, eu); n++;
  }
  if (n){ S.sfx('capture'); treme = Math.max(treme, .15); fx.vibrar(30); rugido(d, .5); return; }
  if (E.corte){
    W.pertoNos(d.x, d.z, d.r + 5, q => {
      if (!q.ok || !W.TIPOS[q.tipo].corte) return; const dd = dist(q, d) - d.r - (W.TIPOS[q.tipo].col || .5) * q.s; if (dd > E.alc + 1) return;
      if (Math.abs(angDif(rumo(q.x - d.x, q.z - d.z), d.h)) > 1.2) return; corta(q, 4); n++;
    });
  }
}

/* ---------- construções ---------- */
const constrRT = [];
function criaConstrRT(c){
  const g = c.t === 'fogueira' ? W.fogueira() : W.abrigo();
  g.position.set(c.x, W.altura(c.x, c.z), c.z); g.rotation.y = c.r || 0; cena.add(g);
  constrRT.push({c, g, f: g.userData && g.userData.f});
}
function constroi(t){
  const C = CONS[t]; if (J.nivel < C.nivel){ S.toast(`${C.nome}: nível ${C.nivel}`, 1400); return; }
  if (!pode(C.custo)){ S.toast('Faltam materiais: ' + custoTxt(C.custo), 1800); return; }
  const dd = t === 'abrigo' ? 4.2 : 2.6, x = eu.x + Math.sin(eu.h) * dd, z = eu.z + Math.cos(eu.h) * dd, h = W.altura(x, z);
  if (h < .3 || W.inclEm(x, z) > .45 || eu.montado){ S.toast('Escolha um chão firme e plano (e desça da montaria)', 1600); return; }
  if (!W.livre(x, z, t === 'abrigo' ? 2.4 : 1) || constrRT.some(q => Math.hypot(q.c.x - x, q.c.z - z) < (t === 'abrigo' ? 5 : 2.5))){ S.toast('Tem coisa no caminho', 1400); return; }
  paga(C.custo); const c = {id: ++J.cid, t, x, z, r: eu.h};
  J.constr.push(c); criaConstrRT(c); if (t === 'abrigo') J.abrigo = c.id;
  poeira(x, h + .3, z, 1.5); S.sfx('stomp'); aviso(C.nome, C.desc); ganhaXp(6); chkMis(); salva();
}
const pertoDe = (t, r) => constrRT.find(q => q.c.t === t && Math.hypot(q.c.x - eu.x, q.c.z - eu.z) < r);
const fogoPerto = (x, z, r) => constrRT.some(q => q.c.t === 'fogueira' && Math.hypot(q.c.x - x, q.c.z - z) < r);

/* ---------- usar (F) ---------- */
const aguaDoceEm = (x, z) => W.altura(x, z) < -.15 && !W.ehMar(x, z);
function pertoAgua(){ for (const k of [0, 1.2, 2.2]){ const x = eu.x + Math.sin(eu.h) * k, z = eu.z + Math.cos(eu.h) * k; if (aguaDoceEm(x, z)) return true; } return eu.nadando && !W.ehMar(eu.x, eu.z); }
function achaUso(){
  if (eu.morto) return null;
  if (eu.montado){
    if (Math.hypot(eu.x - W.NINHO.x, eu.z - W.NINHO.z) < 16 && !J.ninho) return {t: 'Ninho dos Céus', f: false};
    return null;
  }
  // dinossauro dormindo: domar
  let dorm = null, bd = 9;
  for (const d of dinos) if (d.dorme && !d.morto){ const q = dist(d, eu) - d.r; if (q < 2.6 && q < bd){ bd = q; dorm = d; } }
  if (dorm){
    const E = dorm.E, comida = E.dieta === 'carne' ? (qtd('carne') ? 'carne' : qtd('assado') ? 'assado' : null) : (qtd('fruta') ? 'fruta' : null);
    if (J.nivel < E.nivel) return {t: `${E.nome}: precisa do nível ${E.nivel} para domar`, f: false};
    if (J.domados.length >= MAX_BANDO) return {t: `Bando cheio (${MAX_BANDO}): solte alguém no menu Bando`, f: false};
    if (!comida) return {t: `${E.nome} come ${E.dieta === 'carne' ? 'carne' : 'frutas'}: você não tem nenhuma`, f: false};
    return {t: `alimentar ${E.nome} (${E.comida} ${E.dieta === 'carne' ? 'carnes' : 'frutas'})`, f: true, segura: true, dur: 1.3, d: dorm, faz(){
      paga({[comida]: 1}); dorm.domar += 1 / E.comida; dorm.torpor = Math.min(dorm.maxT, dorm.torpor + dorm.maxT * .08);
      coracoes(dorm.x, centroY(dorm) + .5, dorm.z); S.sfx('coin');
      if (dorm.domar >= .999) tornaDomado(dorm);
    }};
  }
  // bando
  let dom = null; bd = 9;
  for (const d of dinos) if (d.domado && !d.morto){ const q = dist(d, eu) - d.r; if (q < 2.4 && q < bd){ bd = q; dom = d; } }
  if (dom){
    const E = dom.E, comida = E.dieta === 'carne' ? (qtd('assado') ? 'assado' : qtd('carne') ? 'carne' : null) : (qtd('fruta') ? 'fruta' : null);
    const mt = E.monta ? ` · ${toque ? 'Montar' : 'R'}: montar` : '';
    if (dom.hp < dom.max * .9 && comida) return {t: `alimentar ${dom.dd.nome} (cura)${mt}`, f: true, faz(){ paga({[comida]: 1}); dom.hp = Math.min(dom.max, dom.hp + dom.max * .3); coracoes(dom.x, centroY(dom) + .5, dom.z); S.sfx('coin'); }};
    return {t: `${dom.dd.nome}: ${dom.dd.ordem === 'seguir' ? 'mandar ficar' : 'mandar seguir'}${mt}`, f: true, faz(){ ordem(dom, dom.dd.ordem === 'seguir' ? 'ficar' : 'seguir'); }};
  }
  const fog = pertoDe('fogueira', 2.6);
  if (fog && qtd('carne') > 0) return {t: `assar carne (${qtd('carne')})`, f: true, segura: true, dur: 1.1, faz(){ if (!qtd('carne')) return; J.inv.carne--; ganha('assado', 1); J.assou++; S.sfx('chip'); for (let i = 0; i < 6; i++) brasa(fog.c.x, W.altura(fog.c.x, fog.c.z) + .6, fog.c.z); ganhaXp(1, true); chkMis(); }};
  const ab = pertoDe('abrigo', 3.4);
  if (ab){ const noite = hora >= 18.5 || hora < 5; if (noite) return {t: 'dormir até o amanhecer', f: true, faz: dormir}; return {t: 'Abrigo: você acorda aqui se cair · à noite dá para dormir', f: false}; }
  if (Math.hypot(eu.x - W.NINHO.x, eu.z - W.NINHO.z) < 6 && !J.ninho) return {t: 'Ninho dos Céus', f: true, faz: chegaNinho};
  // recursos pequenos
  let no = null; bd = 9;
  W.pertoNos(eu.x, eu.z, 3.2, n => {
    if (!n.ok) return; const ok = (n.tipo === 'arbusto' && n.fruta) || n.tipo === 'junco' || n.tipo === 'ervas' || n.tipo === 'ossos'; if (!ok) return;
    const q = dist(n, eu) - (n.tipo === 'ossos' ? 1.2 : .4); if (q < 2 && q < bd){ bd = q; no = n; }
  });
  if (no){
    const nome = {arbusto: 'pegar frutas', junco: 'pegar fibra', ervas: 'pegar ervas', ossos: 'pegar ossos'}[no.tipo];
    return {t: nome, f: true, faz(){ colhe(no); }};
  }
  if (pertoAgua() && J.cantil && J.goles < 5) return {t: 'encher o cantil', f: true, faz(){ J.goles = 5; splash(eu.x + Math.sin(eu.h), eu.z + Math.cos(eu.h)); S.sfx('whoosh', .3); }};
  if (pertoAgua()) return {t: `${toque ? 'Beber' : 'E'}: beber água`, f: false};
  return null;
}
function colhe(n){
  if (n.tipo === 'arbusto'){ if (!ganha('fruta', 3)) return; W.poeBagas(n, false); J.bagas[n.id] = J.dia; }
  else { const r = {junco: ['fibra', 3], ervas: ['ervas', 2], ossos: ['osso', 3]}[n.tipo]; if (!ganha(r[0], r[1])) return; W.poeNo(n, false); J.colhidos[n.id] = J.dia; }
  lascas(n.x, n.y + .6, n.z, n.tipo === 'arbusto' ? '#ff2d8a' : n.tipo === 'ossos' ? '#f6ecd6' : '#7ad04a'); ganhaXp(1, true); chkMis();
}
function usa(){ if (modo !== 'jogo') return; const u = usoCache; if (u && u.f && !u.segura) u.faz(); usoCache = achaUso(); }
function passoUso(dt){
  usoCacheT -= dt; if (usoCacheT <= 0){ usoCacheT = .12; usoCache = achaUso(); }
  const segura = modo === 'jogo' && (tecla.KeyF || tb.tU || pad.usa), u = usoCache;
  if (u && u.segura && segura){ usoT += dt; if (usoT >= u.dur){ usoT = 0; u.faz(); usoCache = achaUso(); } } else usoT = 0;
}
function ordem(d, o){ d.dd.ordem = o; d.dd.hx = d.x; d.dd.hz = d.z; S.sfx('tick'); S.toast(`${d.dd.nome}: ${o === 'seguir' ? 'te seguindo' : 'esperando aqui'}`, 1100); }
function ordemTodos(){
  if (modo !== 'jogo') return; const l = dinos.filter(d => d.domado && !d.morto && d !== eu.montado); if (!l.length){ S.toast('Você ainda não domou nenhum dinossauro', 1300); return; }
  const o = l.some(d => d.dd.ordem === 'seguir') ? 'ficar' : 'seguir'; for (const d of l){ d.dd.ordem = o; d.dd.hx = d.x; d.dd.hz = d.z; }
  S.sfx('tick'); S.toast(o === 'seguir' ? 'Bando: todos te seguindo' : 'Bando: todos esperando', 1200);
}

/* ---------- comer, beber, curar ---------- */
function come(){
  if (modo !== 'jogo' || eu.morto) return;
  const k = ['assado', 'fruta', 'carne'].find(q => qtd(q) > 0); if (!k){ S.toast('Sem comida: frutas nos arbustos, carne caçando', 1500); return; }
  consome(k);
}
function consome(k){
  if (COMIDA[k]){
    const c = COMIDA[k]; J.inv[k]--; J.fome = Math.min(100, J.fome + c.fome); if (c.sede) J.sede = Math.min(100, J.sede + c.sede); if (c.hp) J.hp = Math.min(hpMax(), J.hp + c.hp);
    S.sfx('chip'); if (c.cru && Math.random() < .35){ J.hp -= 6; S.toast('Carne crua fez mal: asse na fogueira', 1600); S.sfx('hurt'); }
  } else if (CURA[k]){ J.inv[k]--; J.hp = Math.min(hpMax(), J.hp + CURA[k]); J.veneno = 0; S.sfx('power'); }
}
function bebe(){
  if (modo !== 'jogo' || eu.morto) return;
  if (pertoAgua()){ J.sede = Math.min(100, J.sede + 32); J.veneno = 0; splash(eu.x + Math.sin(eu.h), eu.z + Math.cos(eu.h)); S.sfx('whoosh', .3); return; }
  if (J.cantil && J.goles > 0){ J.goles--; J.sede = Math.min(100, J.sede + 26); S.sfx('whoosh', .25); return; }
  S.toast(J.cantil ? 'Cantil vazio: encha num rio ou lago (F)' : 'Chegue na água doce: rio, lago ou pântano (o mar é salgado)', 1800);
}
function cura(){
  if (modo !== 'jogo' || eu.morto) return;
  const k = ['bandagem', 'ervas'].find(q => qtd(q) > 0); if (!k){ S.toast('Sem curativo: ervas roxas no pântano e na floresta', 1500); return; }
  if (J.hp >= hpMax() && !J.veneno){ S.toast('Você já está inteiro', 900); return; }
  consome(k);
}

/* ---------- dormir, morrer e vencer ---------- */
function fade(){ const f = $('sono'); f.style.transition = 'none'; f.style.opacity = '1'; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = 'opacity 1.6s'; f.style.opacity = '0'; })); }
function dormir(){
  fade(); S.sfx('drain', .5);
  if (hora >= 18.5) novoDia(); hora = 6.2; J.hp = Math.min(hpMax(), J.hp + 45); J.fome = Math.max(10, J.fome - 15); J.sede = Math.max(10, J.sede - 18); J.energia = 100;
  for (const d of [...dinos]) if (!d.domado && !d.dorme && dist(d, eu) < 60) tiraDino(d);
  aviso(`Dia ${J.dia}`, 'Você dormiu protegido até o amanhecer'); salva();
}
function novoDia(){
  J.dia++; placar();
  for (const id in J.colhidos){ const n = W.nos[id]; if (n && J.dia - J.colhidos[id] >= (REG[n.tipo] || 2)){ if (Math.hypot(n.x - eu.x, n.z - eu.z) > 6){ n.hp = 0; W.poeNo(n, true); delete J.colhidos[id]; } } }
  for (const id in J.bagas){ const n = W.nos[id]; if (n && J.dia - J.bagas[id] >= 1){ W.poeBagas(n, true); delete J.bagas[id]; } }
}
function morre(){
  if (eu.morto) return; if (eu.montado) desmonta(true); eu.morto = true; J.hp = 0; S.sfx('lose'); fx.vibrar([80, 60, 160]);
  setTimeout(() => {
    if (modo !== 'jogo') return;
    modo = 'morto';
    tela(`<div class="eyebrow">Dia ${J.dia} · ${relogio()}</div><h2>Você desmaiou</h2><p>A natureza jurássica não perdoa. Você acorda ${J.abrigo ? 'no seu abrigo' : 'na Praia das Conchas'}, mas metade dos materiais da mochila ficou para trás. Ferramentas, selas e o bando continuam com você.</p><div class="row"><button class="btn primary" id="acordar">Acordar</button></div>`);
    $('acordar').onclick = acorda;
  }, 1600);
}
function acorda(){
  for (const k in J.inv) if (!MUN[k]) J.inv[k] = Math.floor(qtd(k) / 2);
  const ab = constrRT.find(q => q.c.id === J.abrigo), p = ab ? ab.c : {x: W.PRAIA.x, z: W.PRAIA.z};
  eu.x = p.x + (ab ? Math.sin(ab.c.r) * 3 : 0); eu.z = p.z + (ab ? Math.cos(ab.c.r) * 3 : 0); W.empurra(eu, .4); eu.y = W.altura(eu.x, eu.z); eu.vy = 0;
  J.hp = Math.round(hpMax() * .6); J.fome = Math.max(J.fome, 45); J.sede = Math.max(J.sede, 45); J.veneno = 0; J.energia = 100; eu.morto = false;
  for (const d of [...dinos]) if (!d.domado && dist(d, eu) < 50) tiraDino(d);
  for (const d of dinos) if (d.domado && d.dd.ordem === 'seguir'){ d.x = eu.x + rnd(-6, 6); d.z = eu.z + rnd(-6, 6); W.empurra(d, d.r); d.y = W.altura(d.x, d.z); }
  P.g.rotation.z = 0; P.corpo.position.y = .95; fade(); volta(); salva();
}
function chegaNinho(){
  if (J.ninho) return; J.ninho = true; brilho(W.NINHO.x, W.NINHO.y + 1, W.NINHO.z); chkMis();
}
function vitoria(){
  const pri = !J.venceu; J.venceu = true;
  if (pri) S.store.set(K + 'vitorias', S.store.get(K + 'vitorias', 0) + 1);
  salva(); S.sfx('win'); fx.vibrar([60, 60, 60, 60, 200]);
  for (let i = 0; i < 4; i++) setTimeout(() => brilho(eu.x, eu.y + 2, eu.z), i * 250);
  modo = 'fim';
  tela(`<div class="eyebrow">Ninho dos Céus · dia ${J.dia}</div><h2>Lenda Jurássica</h2><p>${esc(J.vis.nome)} chegou voando ao topo do Monte Brasa. Do Compsognato ao Pteranodonte, o vale inteiro agora conhece o seu nome. A aventura continua: complete o bando, explore cada canto e chegue ao nível ${NMAX}.</p>
    <div class="estoque"><span>Nível <b>${J.nivel}</b></span><span>Dias <b>${J.dia}</b></span><span>Domados <b>${J.domTot}</b></span><span>Caçados <b>${J.mortos}</b></span></div>
    <div class="row"><button class="btn primary" id="seguir">Continuar explorando</button></div>`);
  $('seguir').onclick = () => S.anuncios ? S.anuncios.intervalo('era-jurassica').then(volta, volta) : volta();
}

/* ---------- missões ---------- */
const temEsp = (...l) => l.some(e => J.dom[e]);
const MIS = [
  {n: 'Náufrago do tempo', o: () => `Junte material: madeira ${Math.min(5, qtd('madeira'))}/5 · pedra ${Math.min(5, qtd('pedra'))}/5 · fibra ${Math.min(4, qtd('fibra'))}/4`, ok: () => qtd('madeira') >= 5 && qtd('pedra') >= 5 && qtd('fibra') >= 4},
  {n: 'Primeira ferramenta', o: () => `Abra Fabricar (${toque ? 'botão Fazer' : 'C'}) e faça o machado de pedra`, ok: () => J.ferr.includes('machado')},
  {n: 'Fogo!', o: 'Construa uma fogueira (Fabricar › Construir)', ok: () => J.constr.some(c => c.t === 'fogueira')},
  {n: 'Jantar jurássico', o: 'Cace um Compsognato e asse a carne na fogueira', ok: () => J.assou > 0, alvo: () => maisPerto(['compsognato'])},
  {n: 'Abrigo', o: 'Chegue ao nível 2 e construa um abrigo: é onde você acorda se cair', ok: () => !!J.abrigo},
  {n: 'O porrete', o: 'Fabrique o porrete (nível 2)', ok: () => J.ferr.includes('porrete')},
  {n: 'Primeiro amigo', o: 'Desmaie um Compsognato com o porrete e alimente-o com carne', ok: () => J.domTot > 0, alvo: () => maisPerto(['compsognato', 'driossauro'])},
  {n: 'A cavalgada', o: 'No nível 3, dome um Driossauro, faça a sela leve e monte nele', ok: () => !!J.montou.driossauro, alvo: () => maisPerto(['driossauro'], true)},
  {n: 'Mais forte', o: 'Com a boleadeira (nível 4), dome um Dilofossauro ou um Estegossauro', ok: () => temEsp('dilofossauro', 'estegossauro'), alvo: () => maisPerto(['dilofossauro', 'estegossauro'])},
  {n: 'Rei da floresta', o: 'Com a zarabatana (nível 6), dome um Alossauro (nível 7)', ok: () => temEsp('alossauro'), alvo: () => maisPerto(['alossauro'])},
  {n: 'Pescoço até as nuvens', o: 'Dome um Braquiossauro (nível 9)', ok: () => temEsp('braquiossauro'), alvo: () => maisPerto(['braquiossauro'])},
  {n: 'Asas', o: () => temEsp('pteranodonte') ? 'Monte no Pteranodonte e voe até o Ninho dos Céus, no topo do vulcão' : 'Dome um Pteranodonte (nível 10) nos Cânions Rubros ou no vulcão', ok: () => J.ninho, alvo: () => temEsp('pteranodonte') ? W.NINHO : maisPerto(['pteranodonte'])},
];
function maisPerto(esps, domadoTambem){
  let b = null, bd = 260;
  for (const d of dinos){ if (d.morto || !esps.includes(d.esp) || (d.domado && !domadoTambem)) continue; const q = dist(d, eu); if (q < bd){ bd = q; b = d; } }
  return b;
}
function chkMis(){
  let n = 0;
  while (J.mis < MIS.length && MIS[J.mis].ok() && n++ < 20){
    const m = MIS[J.mis]; J.mis++;
    if (J.mis === MIS.length){ ganhaXp(150); vitoria(); return; }
    aviso('Missão cumprida: ' + m.n, 'Próxima: ' + MIS[J.mis].n); S.sfx('score'); ganhaXp(12 + J.mis * 6);
  }
}

/* ---------- entrada ---------- */
const tecla = {}, tb = {}, joy = {id: null, x: 0, y: 0, ox: 0, oy: 0, forte: false}, pad = {x: 0, y: 0}; let dedo = null, arrasta = null;
function solta0(){ for (const k in tecla) tecla[k] = false; for (const k in tb) tb[k] = false; joy.x = joy.y = 0; joy.id = null; dedo = null; pad.usa = pad.ataca = pad.pula = pad.desce = false; mouseAtk = false; $('base').firstElementChild.style.transform = ''; }
const preso = () => document.pointerLockElement === cv;
function prendeMouse(){ if (toque || !cv.requestPointerLock) return; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch(e){} }
function soltaMouse(){ if (preso()) document.exitPointerLock(); }
let eraPreso = false; document.addEventListener('pointerlockchange', () => { if (preso()) eraPreso = true; else if (eraPreso){ eraPreso = false; if (modo === 'jogo') pausa(); } });
function pula(){
  if (modo !== 'jogo' || eu.morto) return;
  const d = eu.montado;
  if (d){
    if (d.E.voa){ if (!d.voando){ d.voando = true; d.vy = 8; S.sfx('whoosh', .6); } return; }
    if (d.E.pula && d.noChao){ d.vy = 8; d.noChao = false; S.sfx('jump'); }
    return;
  }
  if (eu.noChao && !eu.nadando){ eu.vy = 6.6; eu.noChao = false; S.sfx('jump'); J.energia = Math.max(0, J.energia - 4); }
}
addEventListener('keydown', e => {
  if (modo !== 'jogo'){ if ((modo === 'pausa' || modo === 'fab') && !e.repeat && ['KeyP', 'KeyM', 'Escape', 'KeyC', 'Tab'].includes(e.code)){ e.preventDefault(); volta(); } return; }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; tecla[e.code] = true;
  const f = {KeyF: usa, KeyP: pausa, KeyM: pausa, Escape: pausa, KeyG: cheia, KeyQ: come, KeyE: bebe, KeyH: cura, KeyR: montar, Space: pula, KeyC: () => menuFab(), Tab: () => menuFab(), KeyB: () => menuFab('construir'), KeyT: ordemTodos};
  if (/^Digit[1-7]$/.test(e.code)){ const id = ORDEM_F[+e.code.slice(5) - 1]; if (J.ferr.includes(id)) trocaF(id); else S.toast(`Você ainda não tem: ${FERR[id].nome.toLowerCase()}`, 1200); }
  if (f[e.code]) f[e.code]();
});
addEventListener('keyup', e => { tecla[e.code] = false; }); addEventListener('blur', () => { solta0(); if (modo === 'jogo') pausa(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && modo === 'jogo') pausa(); });
function gira(dx, dy, k){ camYaw -= dx * k; camPit = lim(camPit + dy * k, -.5, 1.2); }
cv.addEventListener('mousedown', e => {
  if (modo !== 'jogo' || toque) return; if (!preso()){ prendeMouse(); arrasta = true; return; }
  if (e.button === 0){ mouseAtk = true; ataca(); }
});
addEventListener('mouseup', e => { arrasta = null; if (e.button === 0) mouseAtk = false; });
addEventListener('mousemove', e => { if (modo === 'jogo' && (preso() || arrasta)) gira(lim(e.movementX, -150, 150), lim(e.movementY, -150, 150), .0024); });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (modo !== 'jogo') return; e.preventDefault(); const d = Math.sign(e.deltaY); if (d) proxF(d); }, {passive: false});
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
const BT = {tA: ataca, tU: usa, tJ: pula, tX: () => {}, tR: montar, tC: () => { correTog = !correTog; S.sfx('tick'); }, tW: () => proxF(1), tQ: come, tE: bebe, tH: cura, tK: () => menuFab(), tM: pausa, tP: pausa, tO: ordemTodos};
$('toq').querySelectorAll('button').forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); tb[b.id] = true; b.classList.add('on'); if (BT[b.id]) BT[b.id](); });
  const s = () => { tb[b.id] = false; b.classList.remove('on'); }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, s);
});
const lePad = fx.controle({pula: [0], montar: [1], usa: [2], ferr: [3], come: [4], ataca: [5, 7], bebe: [6], mapa: [8], pausa: [9], corre: [10], fabrica: [11], desce: [13], cura: [14], bando: [15]}, (a, on) => {
  pad[a] = on; padUsado = true; if (!on) return;
  if (modo !== 'jogo'){ const b = $('cx').querySelector('.primary'); if (b && (a === 'usa' || a === 'pausa' || a === 'pula')) b.click(); return; }
  ({pula, montar, usa, ferr: () => proxF(1), come, ataca, bebe, mapa: pausa, pausa, corre: () => { correTog = !correTog; }, fabrica: () => menuFab(), desce: () => {}, cura, bando: ordemTodos})[a]();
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
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
function tela(h, largo, lado){ cx.className = 'result' + (largo ? ' largo' : ''); ov.classList.toggle('lado', !!lado); cx.innerHTML = h; ov.hidden = false; soltaMouse(); solta0(); st.classList.remove('jogando'); }
function volta(){ if (J.fim) return; ov.hidden = true; ov.classList.remove('lado'); modo = 'jogo'; st.classList.add('jogando'); $('hud').hidden = false; cam.clearViewOffset(); prendeMouse(); }
let difEscolha = 'normal';
function menu(){
  modo = 'menu'; const j = temSalvo; $('hud').hidden = true;
  tela(`<div class="eyebrow">Mundo aberto · sobrevivência</div><h2>Era Jurássica</h2><p>Uma tempestade estranha te jogou num vale perdido no tempo, cheio de dinossauros. Colete, fabrique e sobreviva. Cada nível novo libera ferramentas melhores: do porrete à zarabatana de sonífero, até domar gigantes e voar.</p>
    ${j ? `<p>${esc(J.vis.nome)} · nível ${J.nivel} · dia ${J.dia} · ${J.domados.length} no bando${J.venceu ? ' · Lenda Jurássica' : ''}</p>` : `<p class="label">Modo</p><div class="seg" id="dif"><button data-d="tranquilo" aria-pressed="false">Tranquilo</button><button data-d="normal" aria-pressed="true">Aventura</button></div><p class="nota" id="difTxt">Os predadores caçam você e a fome aperta.</p>`}
    <div class="row"><button class="btn primary" id="go">${j ? 'Continuar' : 'Criar personagem'}</button>${j ? '<button class="btn" id="pers">Personagem</button><button class="btn" id="novo">Novo jogo</button>' : ''}</div>`);
  if (j){
    $('go').onclick = comeca; $('pers').onclick = () => personagem(menu);
    let c = 0; $('novo').onclick = () => { if (!c++){ $('novo').textContent = 'Apagar tudo? Clique de novo'; return; } J.fim = true; S.store.set(K + 'jogo', null); location.reload(); };
  } else {
    $('go').onclick = () => personagem(comeca, true);
    cx.querySelectorAll('#dif button').forEach(b => b.onclick = () => { difEscolha = b.dataset.d; cx.querySelectorAll('#dif button').forEach(q => q.setAttribute('aria-pressed', String(q === b))); $('difTxt').textContent = difEscolha === 'tranquilo' ? 'Os dinossauros só atacam se você atacar primeiro, e a fome vai mais devagar.' : 'Os predadores caçam você e a fome aperta.'; });
  }
}
function personagem(depois, novo){
  modo = 'perso'; $('hud').hidden = true; S.unlock(); persoAng = 0;
  const v = J.vis, cores = k => `<div class="cores" data-k="${k}">${OPC[k].map(c => `<button style="background:${c}" data-v="${c}" aria-label="cor" aria-pressed="${v[k] === c}"></button>`).join('')}</div>`;
  const seg = k => `<div class="seg mini" data-k="${k}">${OPC[k].map(([id, n]) => `<button data-v="${id}" aria-pressed="${v[k] === id}">${n}</button>`).join('')}</div>`;
  tela(`<div class="eyebrow">${novo ? 'Nova aventura' : 'Personagem'}</div><h2>Quem é você?</h2>
    <div class="perso">
      <label class="campo">Nome<input id="pNome" maxlength="14" value="${esc(v.nome)}" autocomplete="off"></label>
      <p class="label">Pele</p>${cores('pele')}
      <p class="label">Corpo</p>${seg('corpo')}
      <p class="label">Cabelo</p>${seg('cabelo')}${cores('corCab')}
      <p class="label">Roupa</p>${seg('roupa')}${cores('corRoupa')}
      <p class="label">Pintura de guerra</p>${seg('pintura')}${cores('corPint')}
    </div>
    <div class="row"><button class="btn primary" id="pOk">${novo ? 'Começar a aventura' : 'Pronto'}</button><button class="btn" id="pRnd">Sortear</button></div>`, false, true);
  const aplica = () => { P.veste(J.vis); };
  cx.querySelectorAll('[data-k]').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => { J.vis[g.dataset.k] = b.dataset.v; g.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', String(q === b))); aplica(); S.sfx('tick'); }));
  $('pNome').oninput = e => { J.vis.nome = e.target.value.trim() || 'Kaiá'; };
  $('pRnd').onclick = () => { for (const k of ['pele', 'corCab', 'corRoupa', 'corPint']) J.vis[k] = pega(OPC[k]); for (const k of ['cabelo', 'roupa', 'pintura', 'corpo']) J.vis[k] = pega(OPC[k])[0]; personagem(depois, novo); aplica(); S.sfx('dice'); };
  $('pOk').onclick = () => { cam.clearViewOffset(); if (iniciado) salva(); else if (temSalvo) S.store.set(K + 'jogo', Object.assign(S.store.get(K + 'jogo', {}), {vis: J.vis})); depois(); };
}
function comeca(){
  if (!temSalvo && !iniciado) J.dif = difEscolha;
  S.unlock(); iniciado = true; musica.tocar(); if ((window.innerWidth < 900 || toque) && !S.telaCheia.ativa()){ S.telaCheia.alternar(true); ajusta(); }
  camYaw = eu.h; volta();
  for (let i = 0; i < 12; i++) povoa(0, true);
  if (!temSalvo) setTimeout(() => aviso('Praia das Conchas', toque ? 'Toque em Bater perto das árvores e pedras, e em Usar para pegar frutas e fibra' : 'Clique para bater em árvores e pedras. F pega frutas e fibra'), 700);
  salva(); chkMis();
}
function pausa(){
  if (modo !== 'jogo') return; modo = 'pausa'; salva();
  const m = MIS[J.mis];
  tela(`<div class="eyebrow">Pausa · dia ${J.dia} · ${relogio()}</div><h2>Mapa do vale</h2><canvas id="mapa" width="640" height="640"></canvas>
    <div class="legenda"><span><i style="background:#fff"></i>Você</span><span><i style="background:#5ad2ff"></i>Bando</span><span><i style="background:#ff9a4a"></i>Fogueira/abrigo</span><span><i style="background:#ffd23f"></i>Objetivo</span></div>
    <p class="nota">${esc(J.vis.nome)} · nível ${J.nivel} · vida ${Math.ceil(J.hp)}/${hpMax()} · ${J.domados.length} no bando · ${J.mortos} caçados${m ? `<br>Missão: ${typeof m.o === 'function' ? m.o() : m.o}` : ''}</p>
    <div class="row"><button class="btn primary" id="vol">Voltar</button><button class="btn" id="fab">Fabricar</button><button class="btn" id="pers">Personagem</button><button class="btn" id="tc">Tela cheia</button><button class="btn" id="novo">Recomeçar</button></div>`, true);
  desenhaMapa($('mapa'));
  $('vol').onclick = volta; $('tc').onclick = () => { cheia(); volta(); }; $('fab').onclick = () => { modo = 'jogo'; menuFab(); };
  $('pers').onclick = () => personagem(() => { modo = 'jogo'; pausa(); });
  let c = 0; $('novo').onclick = () => { if (!c++){ $('novo').textContent = 'Apagar o progresso? Clique de novo'; return; } J.fim = true; S.store.set(K + 'jogo', null); location.reload(); };
}
const item = (acao, nome, desc, custo, off) => `<button class="btn"${acao ? ` data-acao="${acao}"` : ''}${off ? ' disabled' : ''}><span>${nome}<small>${desc}</small></span><em>${custo}</em></button>`;
function estoqueHTML(){
  const l = Object.keys(ITENS).filter(k => qtd(k) > 0).map(k => `<span>${ITENS[k]} <b>${qtd(k)}</b></span>`);
  return `<div class="estoque"><span>Mochila <b>${usoMoch()}</b>/${CAP}</span>${l.join('') || '<span>vazia</span>'}</div>`;
}
let abaFab = 'fabricar';
function menuFab(aba){
  if (modo !== 'jogo' && modo !== 'fab') return;
  if (aba) abaFab = aba; modo = 'fab';
  const A = [['fabricar', 'Fabricar'], ['construir', 'Construir'], ['mochila', 'Mochila'], ['bando', 'Bando']];
  const xpTxt = J.nivel >= NMAX ? 'nível máximo' : `${J.xp}/${XP_NIV(J.nivel)} XP`;
  let h = `<div class="eyebrow">Nível ${J.nivel} · ${xpTxt}</div><h2>${{fabricar: 'Fabricar', construir: 'Construir', mochila: 'Mochila', bando: 'Bando'}[abaFab]}</h2><div class="abas">${A.map(([id, n]) => `<button class="btn${id === abaFab ? ' on' : ''}" data-aba="${id}">${n}</button>`).join('')}</div>${abaFab !== 'bando' ? estoqueHTML() : ''}<div class="lista">`;
  if (abaFab === 'fabricar'){
    for (const r of RECEITAS){
      const trava = J.nivel < r.nivel ? `Nível ${r.nivel}` : r.ferr && J.ferr.includes(r.ferr) ? 'Você já tem' : r.precisa && !J.ferr.includes(r.precisa) ? `Precisa de: ${FERR[r.precisa].nome.toLowerCase()}` : r.trava ? r.trava() : '';
      const desc = r.desc || (r.ferr ? FERR[r.ferr].desc : '') + (r.sela && J.selas[r.sela] ? ` · você tem ${J.selas[r.sela]}` : '');
      h += item('f:' + r.id, (J.nivel < r.nivel ? '🔒 ' : '') + r.nome, trava || desc, custoTxt(r.custo), !!trava || !pode(r.custo));
    }
  } else if (abaFab === 'construir'){
    for (const t in CONS){ const C = CONS[t], tr = J.nivel < C.nivel ? `Nível ${C.nivel}` : ''; h += item('c:' + t, (tr ? '🔒 ' : '') + C.nome, tr || C.desc + ' · é posto à sua frente', custoTxt(C.custo), !!tr || !pode(C.custo)); }
  } else if (abaFab === 'mochila'){
    for (const a of ORDEM_F) if (J.ferr.includes(a)){ const F = FERR[a]; h += item('a:' + a, F.nome + (J.f === a ? ' · na mão' : ''), F.desc + (F.mun ? ` · ${qtd(F.mun)} ${ITENS[F.mun].toLowerCase()}` : ''), `tecla ${ORDEM_F.indexOf(a) + 1}`, J.f === a); }
    for (const k of [...Object.keys(COMIDA), ...Object.keys(CURA)]) if (qtd(k)){ const c = COMIDA[k]; h += item('u:' + k, `${ITENS[k]} ×${qtd(k)}`, c ? `+${c.fome} fome${c.sede ? ` · +${c.sede} sede` : ''}${c.hp ? ` · +${c.hp} vida` : ''}${c.cru ? ' · crua: pode fazer mal' : ''}` : `+${CURA[k]} vida · cura veneno`, 'usar'); }
    const sel = Object.keys(SELAS).filter(s => J.selas[s]).map(s => `${SELAS[s].nome} ×${J.selas[s]}`);
    h += `<p>${J.cantil ? `Cantil: ${J.goles}/5 goles · ` : ''}${J.armadura ? `${J.armadura === 2 ? 'Armadura de ossos' : 'Armadura de couro'} · ` : ''}${sel.length ? 'Selas: ' + sel.join(', ') : 'Sem selas guardadas'}</p>`;
    h += `<p>Domar: ${ORDEM_ESP.map(e => `${ESP[e].nome} nível ${ESP[e].nivel} (${TIER_NOME[ESP[e].tier]})`).join(' · ')}</p>`;
  } else {
    if (!J.domados.length) h += `<p>Ninguém no bando ainda. Desmaie um dinossauro com a ferramenta certa e segure ${toque ? 'Usar' : 'F'} perto dele com a comida que ele gosta.</p>`;
    for (const dd of J.domados){
      const d = dinos.find(q => q.dd === dd), E = ESP[dd.esp], hp = d ? Math.ceil(d.hp) : dd.hp, mx = d ? d.max : Math.round(E.hp * dd.k * dd.k);
      h += `<div class="bicho"><i style="background:${E.cor}"></i><span><b>${esc(dd.nome)}</b> · ${E.nome}<small>Vida ${hp}/${mx}${E.monta ? ` · ${dd.sela ? 'com ' + SELAS[E.monta].nome.toLowerCase() : 'sem sela (' + SELAS[E.monta].nome.toLowerCase() + ')'}` : ' · companheiro'}${d && eu.montado === d ? ' · montado' : ''}</small></span>
        <button class="btn" data-acao="o:${dd.id}">${dd.ordem === 'seguir' ? 'Seguindo' : 'Esperando'}</button><button class="btn" data-acao="s:${dd.id}">Soltar</button></div>`;
    }
    h += `<p>${J.domados.length}/${MAX_BANDO} no bando · ${toque ? 'botão Bando' : 'T'} manda todos seguirem ou esperarem</p>`;
  }
  h += `</div><div class="row"><button class="btn primary" id="vol">Voltar</button></div>`;
  tela(h, true);
  $('vol').onclick = volta;
  cx.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => menuFab(b.dataset.aba));
  cx.querySelectorAll('[data-acao]').forEach(b => b.onclick = () => acaoFab(b.dataset.acao, b));
}
function acaoFab(a, b){
  const [t, id] = a.split(':');
  if (t === 'f'){
    const r = RECEITAS.find(q => q.id === id); if (!r || !pode(r.custo) || J.nivel < r.nivel) return;
    if (r.ferr && J.ferr.includes(r.ferr)) return; if (r.trava && r.trava()) return; if (r.precisa && !J.ferr.includes(r.precisa)) return;
    paga(r.custo);
    if (r.ferr){ ganhaF(r.ferr); if (r.bonus) for (const k in r.bonus) ganha(k, r.bonus[k], true); }
    else if (r.sela){ J.selas[r.sela] = (J.selas[r.sela] || 0) + 1; S.toast(`${r.nome} pronta: chegue perto de um dinossauro e aperte ${toque ? 'Montar' : 'R'}`, 2200); }
    else r.faz();
    S.sfx('coin'); ganhaXp(4 + r.nivel * 2, true); chkMis(); salva(); if (modo === 'fab') menuFab();
  }
  else if (t === 'c'){ volta(); constroi(id); }
  else if (t === 'a'){ trocaF(id); menuFab(); }
  else if (t === 'u'){ consome(id); menuFab(); }
  else if (t === 'o'){ const d = dinos.find(q => q.dd && q.dd.id === +id); if (d) ordem(d, d.dd.ordem === 'seguir' ? 'ficar' : 'seguir'); else { const dd = J.domados.find(q => q.id === +id); if (dd) dd.ordem = dd.ordem === 'seguir' ? 'ficar' : 'seguir'; } menuFab(); }
  else if (t === 's'){
    if (b.dataset.ok !== '1'){ b.dataset.ok = '1'; b.textContent = 'Certeza?'; return; }
    const dd = J.domados.find(q => q.id === +id); if (!dd) return; const d = dinos.find(q => q.dd === dd);
    J.domados.splice(J.domados.indexOf(dd), 1);
    if (d){ if (eu.montado === d) desmonta(true); d.domado = false; d.dd = null; d.raiva = 0; if (d.selaM){ d.D.corpo.remove(d.selaM); d.selaM = null; } if (d.E.voa){ d.voando = true; d.cx = d.x; d.cz = d.z; } }
    S.toast(`${dd.nome} voltou para a natureza`, 1500); salva(); menuFab();
  }
}
function aviso(t, s, mal){ const a = $('aviso'); a.className = 'on' + (mal ? ' mal' : ''); a.children[0].textContent = t; a.children[1].textContent = s || ''; avT = 4.4; }
const musica = fx.musica({bpm: 96, vozes: [
  {notas: [98, 0, 0, 0, 0, 0, 147, 0, 131, 0, 0, 0, 110, 0, 0, 0, 98, 0, 0, 0, 0, 0, 147, 0, 165, 0, 0, 0, 131, 0, 0, 0], tipo: 'sine', vol: .045, dura: 3},
  {notas: [587, 0, 659, 0, 784, 0, 0, 0, 880, 0, 784, 0, 659, 0, 0, 0, 587, 0, 523, 0, 587, 0, 0, 0, 440, 0, 0, 0, 0, 0, 0, 0], tipo: 'triangle', vol: .009, dura: 1.4},
  {notas: [0, 0, 0, 0, 196, 0, 0, 0, 0, 0, 0, 0, 196, 0, 196, 0], tipo: 'square', vol: .006, dura: .4}]});

/* ---------- mapa ---------- */
const MI = 300, mapaImg = document.createElement('canvas'); mapaImg.width = mapaImg.height = MI;
(() => {
  const g = mapaImg.getContext('2d'), img = g.createImageData(MI, MI), d = img.data, c = new T.Color(), C = s => new T.Color(s);
  const mar1 = C('#0a5a8a'), mar2 = C('#22c8d8'), areia = C('#ffd27a'), grama = C('#86dc3c'), mata = C('#1a8a50'), pant = C('#4a8a5a'), rocha = C('#e0663a'), vulc = C('#5a3448'), lava = C('#ff5a1f');
  for (let j = 0; j < MI; j++) for (let i = 0; i < MI; i++){
    const x = -W.M + (i + .5) / MI * W.LADO, z = -W.M + (j + .5) / MI * W.LADO, h = W.altura(x, z), b = W.bioma(x, z);
    if (W.naLava(x, z)) c.copy(lava);
    else if (h < 0) c.copy(mar1).lerp(mar2, lim(1 + h / 5, 0, 1));
    else if (h < 2.2 && !b.pantano) c.copy(areia);
    else { c.copy(grama).lerp(mata, b.floresta).lerp(pant, b.pantano).lerp(rocha, b.mesas * .9).lerp(vulc, b.vulcao * .85); c.multiplyScalar(.9 + (h % 6 < .5 ? -.08 : 0)); }
    const k = (j * MI + i) * 4; d[k] = c.r * 255; d[k + 1] = c.g * 255; d[k + 2] = c.b * 255; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
})();
function desenhaMapa(c){
  const g = c.getContext('2d'), S2 = c.width, k = S2 / W.LADO, X = v => (v + W.M) * k;
  g.imageSmoothingEnabled = true; g.drawImage(mapaImg, 0, 0, S2, S2);
  g.textAlign = 'center'; g.lineJoin = 'round';
  const txt = (s, x, y, cor) => { g.font = '800 13px system-ui'; const m = g.measureText(s).width / 2 + 3; x = lim(x, m, S2 - m); y = lim(y, 14, S2 - 4); g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(s, x, y); g.fillStyle = cor; g.fillText(s, x, y); };
  const pt = (x, z, r, cor) => { g.beginPath(); g.arc(X(x), X(z), r, 0, TAU); g.fillStyle = cor; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.7)'; g.stroke(); };
  for (const zn of W.ZONAS) if (J.zonas.includes(zn.id)) txt(zn.nome, X(zn.x), X(zn.z) - 10, '#fff6e0');
  for (const rt of constrRT) pt(rt.c.x, rt.c.z, rt.c.t === 'abrigo' ? 5 : 3, '#ff9a4a');
  for (const d of dinos) if (d.domado && !d.morto) pt(d.x, d.z, 4, '#5ad2ff');
  const a = alvoMis(); if (a){ g.save(); g.translate(X(a.x), X(a.z)); g.rotate(PI / 4); g.fillStyle = '#ffd23f'; g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 2; g.fillRect(-6, -6, 12, 12); g.strokeRect(-6, -6, 12, 12); g.restore(); }
  g.save(); g.translate(X(eu.x), X(eu.z)); g.rotate(PI - eu.h); g.beginPath(); g.moveTo(0, 11); g.lineTo(7, -7); g.lineTo(-7, -7); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); g.restore();
}
function alvoMis(){ const m = MIS[J.mis]; if (!m || !m.alvo) return null; const a = m.alvo(); return a || null; }
const mini = $('mini'), gm = mini.getContext('2d');
function desenhaMini(){
  const S2 = mini.width, R0 = S2 / 2, k = MI / W.LADO;
  gm.save(); gm.clearRect(0, 0, S2, S2); gm.beginPath(); gm.arc(R0, R0, R0, 0, TAU); gm.clip();
  const px = (eu.x + W.M) * k, pz = (eu.z + W.M) * k, vis = 120 * k; // 120 m de raio
  gm.drawImage(mapaImg, px - vis, pz - vis, vis * 2, vis * 2, 0, 0, S2, S2);
  const P2 = (x, z) => [R0 + (x - eu.x) / 120 * R0, R0 + (z - eu.z) / 120 * R0];
  for (const d of dinos){
    if (d.morto) continue; const [a, b] = P2(d.x, d.z); if (Math.hypot(a - R0, b - R0) > R0) continue;
    gm.beginPath(); gm.arc(a, b, d.domado ? 4 : Math.min(5, 2 + d.esc), 0, TAU); gm.fillStyle = d.domado ? '#5ad2ff' : d.dorme ? '#c8a0ff' : d.E.dieta === 'carne' ? '#ff5a4a' : '#9aff6a'; gm.fill();
  }
  for (const rt of constrRT){ const [a, b] = P2(rt.c.x, rt.c.z); gm.fillStyle = '#ff9a4a'; gm.fillRect(a - 3, b - 3, 6, 6); }
  const al = alvoMis(); if (al){ let [a, b] = P2(al.x, al.z); const dd = Math.hypot(a - R0, b - R0); if (dd > R0 - 8){ a = R0 + (a - R0) / dd * (R0 - 8); b = R0 + (b - R0) / dd * (R0 - 8); } gm.save(); gm.translate(a, b); gm.rotate(PI / 4); gm.fillStyle = '#ffd23f'; gm.fillRect(-5, -5, 10, 10); gm.restore(); }
  gm.translate(R0, R0); gm.rotate(PI - eu.h); gm.beginPath(); gm.moveTo(0, 9); gm.lineTo(6, -6); gm.lineTo(-6, -6); gm.closePath(); gm.fillStyle = '#fff'; gm.fill(); gm.lineWidth = 2; gm.strokeStyle = '#000'; gm.stroke();
  gm.restore();
}

/* ---------- povoar o vale ---------- */
const PESOS = {
  compsognato: (b, n) => b.floresta * 1 + b.praia * .7 + b.planicie * .3,
  driossauro: (b, n) => b.planicie * 1.1 + b.lago * .9 + b.praia * .2,
  dilofossauro: (b, n) => b.pantano * 1.3 + b.floresta * .25,
  estegossauro: (b, n) => b.floresta * .55 + b.planicie * .55 + b.lago * .3,
  alossauro: (b, n) => (b.floresta * .35 + b.planicie * .22 + b.mesas * .25) * (n ? 1.8 : 1),
  braquiossauro: (b, n) => b.planicie * .45 + b.lago * .9,
  pteranodonte: (b, n) => b.mesas * 1.1 + b.vulcao * 1.1 + b.praia * .15,
};
const LIMITE = {alossauro: 2, braquiossauro: 4, pteranodonte: 5, estegossauro: 5};
let povoaT = 0;
function povoa(dt, inicial){
  povoaT -= dt; if (!inicial && povoaT > 0) return; povoaT = .6;
  // longe demais: some
  for (const d of [...dinos]) if (!d.domado && dist(d, eu) > 270 && !(d.dorme && d.domar > 0)) tiraDino(d);
  const sel = dinos.filter(d => !d.domado && !d.morto), alvoN = toque ? 15 : 24;
  if (sel.length >= alvoN) return;
  const a = rnd(0, TAU), r = inicial ? rnd(40, 170) : rnd(110, 190), x = eu.x + Math.sin(a) * r, z = eu.z + Math.cos(a) * r;
  if (!inicial){ cam.getWorldDirection(mirDir); if ((Math.sin(a) * mirDir.x + Math.cos(a) * mirDir.z) > .6 && r < 150) return; }
  const h = W.altura(x, z); if (h < .6 || W.ehMar(x, z) || W.naLava(x, z) || Math.abs(x) > W.M - 20 || Math.abs(z) > W.M - 20) return;
  const b = W.bioma(x, z), noite = escuro > .5, inicio = J.dia <= 2 && Math.hypot(x - W.PRAIA.x, z - W.PRAIA.z) < 150;
  let tot = 0; const op = [];
  for (const e of ORDEM_ESP){
    let p = PESOS[e](b, noite); if (inicio && (e === 'alossauro' || e === 'dilofossauro')) p = 0;
    if (LIMITE[e] && sel.filter(d => d.esp === e).length >= LIMITE[e]) p = 0;
    if (p > 0){ tot += p; op.push([e, p]); }
  }
  if (!tot) return; let q = Math.random() * tot, esp = op[0][0]; for (const [e, p] of op){ q -= p; if (q <= 0){ esp = e; break; } }
  const E = ESP[esp], n = E.bando[0] + ri(E.bando[1] - E.bando[0] + 1);
  for (let i = 0; i < n; i++){
    const xx = x + rnd(-6, 6) * Math.sqrt(E.esc), zz = z + rnd(-6, 6) * Math.sqrt(E.esc); if (W.altura(xx, zz) < .4) continue;
    const d = criaDino(esp, xx, zz); W.empurra(d, d.r * .7);
  }
}
function carregaBando(){
  for (const dd of J.domados){
    let x = dd.x, z = dd.z;
    if (dd.ordem === 'seguir' || !isFinite(x)){ x = eu.x + rnd(-5, 5); z = eu.z + rnd(-5, 5); }
    const d = criaDino(dd.esp, x, z, {dd, k: dd.k || 1}); W.empurra(d, d.r * .7); d.y = Math.max(0, W.altura(d.x, d.z));
    if (J.montado === dd.id && d.E.monta && dd.sela){ eu.montado = d; }
  }
}

/* ---------- IA ---------- */
function move(d, tx, tz, vel, dt, voa){
  const dx = tx - d.x, dz = tz - d.z, dd = Math.hypot(dx, dz);
  const giro = 3.2 / Math.sqrt(d.esc) * (voa ? .7 : 1);
  if (dd > .3) d.h += angDif(rumo(dx, dz), d.h) * Math.min(1, dt * giro);
  const alvoV = dd < .8 && !voa ? 0 : vel * (d.lento > 0 ? .35 : 1);
  d.v = mist(d.v, alvoV, Math.min(1, dt * (alvoV > d.v ? 2.2 : 4)));
  andar(d, dt, voa);
}
function andar(d, dt, voa){
  const nx = d.x + Math.sin(d.h) * d.v * dt, nz = d.z + Math.cos(d.h) * d.v * dt;
  if (!voa){
    const h1 = W.altura(nx, nz), h0 = W.altura(d.x, d.z);
    const prof = d.E.nada ? -6 : -.7;
    if (h1 < prof || W.ehMar(nx, nz) || W.naLava(nx, nz) || h1 - h0 > .6 * Math.max(1, d.esc * .6) * Math.max(.4, d.v * dt * 6)){ d.v *= .3; d.t = 0; d.h += dt * 2; return; }
  } else if (Math.hypot(nx, nz) > W.RAIO + 80){ d.h += dt * 2; }
  d.x = nx; d.z = nz;
  if (!voa && d.esc < 3) W.empurra(d, d.r * .7, d.esc > 1.6 ? 2.5 : 0);
}
function passoChao(d, dt){
  const ch = Math.max(W.altura(d.x, d.z), d.E.nada ? W.altura(d.x, d.z) : -.6);
  if (!d.noChao || d.vy > 0){ d.vy -= 22 * dt; d.y += d.vy * dt; if (d.y <= ch){ d.y = ch; d.vy = 0; d.noChao = true; } }
  else d.y = mist(d.y, ch, Math.min(1, dt * 12));
}
function voaPara(d, tx, ty, tz, vel, dt){
  move(d, tx, tz, vel, dt, true);
  const chao = Math.max(0, W.altura(d.x, d.z)) + 2.5, alvo = Math.max(chao, ty);
  d.vy = lim((alvo - d.y) * 1.6, -14, 10); d.y += d.vy * dt; if (d.y < chao - 1.5) d.y = chao - 1.5;
}
function ataqueDe(d, alvo, dt){
  const q = dist(d, alvo) - raioDe(alvo) - d.r * .6;
  const alcance = d.E.alc * d.k + .4;
  if (q < alcance && d.cd <= 0 && d.atq <= 0 && Math.abs(angDif(rumo(alvo.x - d.x, alvo.z - d.z), d.h)) < .9){
    d.atq = .6; d.atqFeito = false; d.cd = d.E.cd; d.alvoAtq = alvo;
  }
  return q;
}
function passoAtq(d, dt){
  if (d.atq <= 0) return; d.atq -= dt;
  if (!d.atqFeito && d.atq < .32){
    d.atqFeito = true;
    if (eu.montado === d){ golpeMontaria(d); return; }
    const a = d.alvoAtq; if (!a || a.morto) return;
    const q = dist(d, a) - raioDe(a) - d.r * .6;
    if (q < d.E.alc * d.k + 1.2) fere(a, d.E.dano * d.k * rnd(.85, 1.15) * (J.dif === 'tranquilo' && (a === eu || a === eu.montado) ? .6 : 1), d);
    S.sfx('capture', Math.min(1, .3 + d.esc * .2));
  }
}
function aiSelvagem(d, dt){
  const E = d.E;
  d.cd -= dt; d.raiva -= dt; d.lento -= dt; d.combate -= dt; d.cuspeT -= dt; d.sobe -= dt;
  if (d.dorme){
    d.torpor -= d.maxT * .011 * dt; d.v = 0;
    if (d.y > Math.max(W.altura(d.x, d.z), -.6) + .1) d.noChao = false;
    passoChao(d, dt);
    if (d.torpor <= 0){
      d.torpor = 0; d.dorme = false; d.domar = 0; d.raiva = 15; d.agressor = alvoJogador();
      if (E.voa){ d.voando = true; d.cx = d.x; d.cz = d.z; }
      rugido(d, 1); if (dist(d, eu) < 40) S.toast(`${E.nome} acordou!`, 1300);
    }
    return;
  }
  d.torpor = Math.max(0, d.torpor - d.maxT * .035 * dt);
  const ej = alvoJogador(), dj = eu.morto ? 999 : dist(d, ej), tranq = J.dif === 'tranquilo', noite = escuro > .5;
  const grande = eu.montado && eu.montado.esc > 1.8;
  let alvo = null, foge = null;
  const ag = d.agressor && !d.agressor.morto && (d.agressor !== eu || !eu.morto) ? d.agressor : null;
  if (d.raiva > 0 && ag) alvo = ag;
  else switch (E.comp){
    case 'foge': if (dj < E.ve * .55) foge = ej; break;
    case 'bando': if (grande && dj < E.ve * .6) foge = ej; else if (!tranq && dj < E.ve && (J.nivel >= 2 || J.hp < 50)) alvo = ej; break;
    case 'territorio': if (!tranq && dj < E.ve * .55) alvo = ej; break;
    case 'caca': if (!tranq && dj < E.ve * (noite ? 1.35 : 1) && !(J.dia <= 1 && dist(d, W.PRAIA) < 120)) alvo = ej; break;
    case 'voa': if (!tranq && dj < E.ve * .5 && Math.random() < dt * .05){ d.raiva = 7; d.agressor = ej; alvo = ej; } break;
  }
  if (E.comp === 'foge' && d.raiva > 0 && ag){ foge = ag; alvo = null; }
  if (E.comp !== 'voa' && d.hp < d.max * .22 && E.comp !== 'caca'){ foge = alvo || foge; alvo = null; }
  if (alvo && dist(d, alvo) > E.ve * 2.3){ alvo = null; d.raiva = 0; }
  if (alvo === eu && eu.morto) alvo = null;
  // companheiros que chegam perto também viram alvo para quem está caçando
  if (alvo === ej){ for (const o of dinos) if (o.domado && !o.morto && o !== eu.montado && dist(o, d) < dist(ej, d) - 3){ alvo = o; break; } }
  d.alvo = alvo;
  if (d.voando){
    if (alvo && d.sobe <= 0){
      const ty = alvo === eu ? eu.y + 1.4 : centroY(alvo);
      voaPara(d, alvo.x, ty, alvo.z, E.corre, dt);
      if (Math.hypot(d.x - alvo.x, d.z - alvo.z, (d.y - ty) * .7) < E.alc + raioDe(alvo) + 1.2 && d.cd <= 0){ d.atq = .6; d.atqFeito = false; d.cd = E.cd; d.alvoAtq = alvo; d.sobe = 2.5; }
    } else {
      d.ang += dt * E.vel / 38; const tx = d.cx + Math.cos(d.ang) * 38, tz = d.cz + Math.sin(d.ang) * 38;
      voaPara(d, tx, Math.max(0, W.altura(d.x, d.z)) + d.alt, tz, E.vel * (d.sobe > 0 ? 1.4 : 1), dt);
      if (Math.random() < dt * .02){ d.cx = d.x + rnd(-60, 60); d.cz = d.z + rnd(-60, 60); }
    }
    if (d.atq > 0) passoAtq(d, dt);
    return;
  }
  if (foge){
    const a = rumo(d.x - foge.x, d.z - foge.z); move(d, d.x + Math.sin(a) * 10, d.z + Math.cos(a) * 10, E.corre, dt);
  } else if (alvo){
    const q = ataqueDe(d, alvo, dt);
    if (E.cospe && q > 5 && q < 16 && d.cuspeT <= 0){
      d.cuspeT = rnd(3, 5); d.ruge = .6; if (d.D.babado) d.D.babado.visible = true;
      const ox = d.x + Math.sin(d.h) * d.r, oy = centroY(d) + .6, oz = d.z + Math.cos(d.h) * d.r, ty = alvo === eu ? eu.y + 1.2 : centroY(alvo);
      const dx = alvo.x - ox, dz = alvo.z - oz, dh = Math.hypot(dx, dz), v = 20, t = dh / v;
      lanca('cuspe', ox, oy, oz, dx / dh * v, (ty - oy) / t + 4.5 * t, dz / dh * v, {dono: d, dano: E.dano * .7});
      S.sfx('zap', .4);
    }
    if (q > 0) move(d, alvo.x, alvo.z, E.corre, dt); else { d.v *= .8; d.h += angDif(rumo(alvo.x - d.x, alvo.z - d.z), d.h) * Math.min(1, dt * 4); andar(d, dt); }
  } else {
    d.t -= dt;
    if (d.t <= 0){
      d.t = rnd(4, 11);
      if (Math.random() < .35){ d.wx = d.x; d.wz = d.z; d.pasta = 1; }
      else { const a = rnd(0, TAU), r = rnd(8, 26); d.wx = d.x + Math.sin(a) * r; d.wz = d.z + Math.cos(a) * r; d.pasta = 0; }
      if (Math.random() < .08) rugido(d, .5);
    }
    move(d, d.wx, d.wz, E.vel, dt);
  }
  if (d.D.babado) d.D.babado.visible = !!alvo;
  passoAtq(d, dt);
  passoChao(d, dt);
}
function aiDomado(d, dt, idx, n){
  const E = d.E, dd = d.dd;
  d.cd -= dt; d.combate -= dt; d.lento -= dt;
  if (d.combate <= 0) d.hp = Math.min(d.max, d.hp + d.max * .008 * dt);
  let ini = null, bd = 32;
  for (const w of dinos){
    if (w.domado || w.morto || w.dorme) continue;
    const ameaca = w.alvo && (w.alvo === eu || w.alvo === eu.montado || w.alvo.domado);
    const provocado = w.raiva > 0 && w.agressor && (w.agressor === eu || w.agressor === eu.montado || w.agressor.domado) && w.E.comp !== 'foge';
    if (!ameaca && !provocado) continue; if (w.voando && w.y - W.altura(w.x, w.z) > 6) continue;
    const q = dist(w, d); if (q < bd && dist(w, eu) < 40){ bd = q; ini = w; }
  }
  if (dd.ordem === 'ficar' && ini && dist(ini, d) > 16) ini = null;
  d.alvo = ini;
  if (E.voa){
    d.voando = dd.ordem === 'seguir' || !!ini;
    if (d.voando){
      const a = eu.h + PI + .8 + idx * .4, tx = ini ? ini.x : eu.x + Math.sin(a) * 6, tz = ini ? ini.z : eu.z + Math.cos(a) * 6;
      const ty = ini ? centroY(ini) : Math.max(0, W.altura(eu.x, eu.z)) + 7 + Math.sin(tempo + idx) * 1.5;
      const far = Math.hypot(tx - d.x, tz - d.z);
      voaPara(d, tx, ty, tz, ini ? E.corre : lim(far * .8, 2, E.corre), dt);
      if (ini && Math.hypot(d.x - ini.x, d.z - ini.z) < E.alc + ini.r + 1.5 && d.cd <= 0){ d.atq = .6; d.atqFeito = false; d.cd = E.cd; d.alvoAtq = ini; }
      if (far > 120){ d.x = eu.x - Math.sin(eu.h) * 10; d.z = eu.z - Math.cos(eu.h) * 10; d.y = eu.y + 10; }
      passoAtq(d, dt); return;
    }
  }
  if (ini){
    const q = ataqueDe(d, ini, dt);
    if (q > 0) move(d, ini.x, ini.z, E.corre, dt); else { d.v *= .8; d.h += angDif(rumo(ini.x - d.x, ini.z - d.z), d.h) * Math.min(1, dt * 4); andar(d, dt); }
  } else if (dd.ordem === 'seguir'){
    const lado = (idx - (n - 1) / 2) * .55, a = eu.h + PI + lado, dd0 = 3.5 + d.r * 1.6 + Math.abs(lado) * 2;
    const tx = eu.x + Math.sin(a) * dd0, tz = eu.z + Math.cos(a) * dd0, far = Math.hypot(tx - d.x, tz - d.z);
    if (far > 110){ const h = W.altura(tx, tz); if (h > .3){ d.x = tx; d.z = tz; d.y = h; } }
    if (far > 1.5) move(d, tx, tz, far > 14 ? E.corre : far > 5 ? E.vel * 2 : E.vel, dt); else { d.v *= .85; andar(d, dt); }
  } else {
    d.t -= dt; if (d.t <= 0){ d.t = rnd(5, 12); const a = rnd(0, TAU), r = rnd(0, 6); d.wx = dd.hx + Math.sin(a) * r; d.wz = dd.hz + Math.cos(a) * r; }
    move(d, d.wx, d.wz, E.vel * .7, dt);
  }
  passoAtq(d, dt);
  passoChao(d, dt);
}
function passoMontado(d, dt){
  const E = d.E;
  d.cd -= dt; d.combate -= dt; if (d.combate <= 0) d.hp = Math.min(d.max, d.hp + d.max * .006 * dt);
  let f = 0, s = 0;
  if (tecla.KeyW || tecla.ArrowUp) f += 1; if (tecla.KeyS || tecla.ArrowDown) f -= 1; if (tecla.KeyD || tecla.ArrowRight) s += 1; if (tecla.KeyA || tecla.ArrowLeft) s -= 1;
  f -= joy.y + pad.y; s += joy.x + pad.x;
  const n = Math.hypot(f, s); if (n > 1){ f /= n; s /= n; }
  const sx = Math.sin(camYaw), cz0 = Math.cos(camYaw), mx = sx * f - cz0 * s, mz = cz0 * f + sx * s, mov = Math.min(1, n);
  const quer = (tecla.ShiftLeft || tecla.ShiftRight || correTog || pad.corre || joy.forte) && mov > .3;
  const corre = quer && !exausto;
  if (corre){ J.energia -= 9 * dt; eu.descanso = .8; if (J.energia <= 0){ J.energia = 0; exausto = true; } }
  else { eu.descanso -= dt; if (eu.descanso <= 0) J.energia = Math.min(100, J.energia + 20 * dt); if (J.energia > 30) exausto = false; }
  const vel = E.vMonta * (corre ? 1.4 : 1) * (d.lento > 0 ? .5 : 1);
  if (mov > .1) d.h += angDif(rumo(mx, mz), d.h) * Math.min(1, dt * (d.voando ? 2.2 : 5) / Math.sqrt(Math.max(1, d.esc * .6)));
  if (d.voando){
    const alvoV = mov > .1 ? vel * mov : 3; d.v = mist(d.v, alvoV, Math.min(1, dt * 1.5));
    const sobe = tecla.Space || tb.tJ || pad.pula, desce = tecla.KeyX || tb.tX || pad.desce;
    const vy = sobe ? 9 : desce ? -11 : -.6;
    d.vy = mist(d.vy, vy, Math.min(1, dt * 3));
    andar(d, dt, true); d.y += d.vy * dt;
    const chao = Math.max(0, W.altura(d.x, d.z));
    if (d.y > 170) d.y = 170;
    if (d.y < chao + .2){ d.y = chao + .2; if (desce || d.vy < -3){ d.voando = false; d.vy = 0; d.noChao = true; S.sfx('stomp'); } }
    if (Math.hypot(d.x - W.NINHO.x, d.z - W.NINHO.z) < 16 && d.y - W.NINHO.y < 30 && !J.ninho) chegaNinho();
  } else {
    const alvoV = mov > .1 ? vel * mov : 0; d.v = mist(d.v, alvoV, Math.min(1, dt * (alvoV > d.v ? 2.5 : 5)));
    const h0 = W.altura(d.x, d.z), nx = d.x + Math.sin(d.h) * d.v * dt, nz = d.z + Math.cos(d.h) * d.v * dt, h1 = W.altura(nx, nz);
    const funda = E.nada ? -6 : -1.1;
    if (h1 < funda || W.ehMar(nx, nz) && h1 < -1 || W.naLava(nx, nz) || (h1 - h0 > .7 * Math.max(1, d.esc * .6) * Math.max(.4, d.v * dt * 6) && d.noChao)){ d.v *= .2; if (W.naLava(nx, nz)) S.toast('Lava! Nem pensar', 900); }
    else { d.x = nx; d.z = nz; if (d.esc < 3) W.empurra(d, d.r * .7, d.esc > 1.6 ? 2.5 : 0); }
    passoChao(d, dt);
  }
  if ((mouseAtk || tb.tA || pad.ataca)) ataqueMontaria();
  passoAtq(d, dt);
  const rr = Math.hypot(d.x, d.z), mxR = W.RAIO + 120; if (rr > mxR){ d.x *= mxR / rr; d.z *= mxR / rr; if (avT <= 0) aviso('Mar aberto', 'Além daqui só há tempestade', true); }
  eu.x = d.x; eu.z = d.z; eu.h = d.h; eu.v = d.v;
}

/* ---------- animação ---------- */
function animaDino(d, dt){
  const D = d.D, E = d.E;
  const a = Math.min(1, d.v / (E.vel * 1.5 + .01));
  d.fase += dt * (1.5 + d.v * 1.7 / Math.sqrt(d.esc));
  D.g.position.set(d.x, d.y, d.z); D.g.rotation.y = d.h;
  d.deita = mist(d.deita, d.dorme || d.morto ? 1 : 0, Math.min(1, dt * 3));
  D.raiz.rotation.z = d.deita * 1.4; D.raiz.position.y = d.deita * .3 * d.esc;
  if (d.morto){ d.mortoT += dt; if (d.mortoT > 10) D.g.position.y -= (d.mortoT - 10) * .4 * d.esc; }
  const tq = tempo + d.fase * .2;
  D.cauda.forEach((c, i) => { c.rotation.y = Math.sin(tq * 1.7 - i * .7) * (.07 + a * .07) * (1 - d.deita); c.rotation.x = d.voando ? 0 : (D.tipo === 'bip' ? -.04 : .06); });
  const atk = d.atq > 0 ? Math.sin((1 - d.atq / .6) * PI) : 0;
  d.ruge -= dt; const ruge = d.ruge > 0 ? Math.sin(Math.min(1, d.ruge / .9) * PI) : 0;
  if (D.tipo === 'voa'){
    if (d.voando && !d.dorme && !d.morto){
      const bate = d.vy > 1 || d.v < 6 ? 8 : 4.5, w = Math.sin(tempo * bate + d.fase);
      for (const q of D.asas){ q.a.rotation.z = q.s * w * .5; q.a2.rotation.z = q.s * Math.sin(tempo * bate + d.fase - .8) * .35; q.a.rotation.x = 0; }
      for (const p of D.pernas) p.c.rotation.x = 1.3;
      D.corpo.rotation.x = lim(-d.vy * .04, -.4, .4); D.raiz.rotation.z = angDif(d.h, d.hAnt || d.h) / Math.max(dt, .001) * -.12;
    } else {
      for (const q of D.asas){ q.a.rotation.z = mist(q.a.rotation.z, q.s * 1.2, Math.min(1, dt * 5)); q.a2.rotation.z = mist(q.a2.rotation.z, -q.s * 2.6, Math.min(1, dt * 5)); }
      for (const p of D.pernas) p.c.rotation.x = Math.sin(d.fase * 2 + p.f) * .5 * a;
      D.corpo.rotation.x = -.35;
    }
    D.pesc.rotation.x = -atk * .5; D.mand.rotation.x = (atk + ruge) * .5;
    d.hAnt = d.h; return;
  }
  const amp = D.tipo === 'bip' ? .7 : .36;
  for (const p of D.pernas){ const s = Math.sin(d.fase + p.f); p.c.rotation.x = s * amp * a * (1 - d.deita); p.j.rotation.x = Math.max(0, Math.sin(d.fase + p.f + 1.2)) * (D.tipo === 'bip' ? .9 : .4) * a * (1 - d.deita); }
  if (!d.noChao && E.pula){ for (const p of D.pernas){ p.c.rotation.x = -.6; p.j.rotation.x = 1.1; } }
  D.corpo.position.y = D.hip + Math.abs(Math.cos(d.fase)) * .05 * a;
  const pasta = d.pasta && d.v < .3 && !d.alvo && E.dieta === 'fruta' ? 1 : 0;
  d.pastaK = mist(d.pastaK || 0, pasta, Math.min(1, dt * 2));
  if (E.esc > 3){ D.pesc.rotation.x = .55 + d.pastaK * .5 + atk * .4; D.cab.rotation.x = -.2 + Math.sin(tempo * .6 + d.fase) * .08; }
  else { D.pesc.rotation.x = d.pastaK * .6 + atk * .4 - ruge * .3; D.cab.rotation.x = (D.tipo === 'quad' ? .35 : 0) + d.pastaK * .3 - ruge * .25 + Math.sin(tempo * 1.3 + d.fase) * .05; }
  D.mand.rotation.x = Math.max(atk, ruge) * .55 + (d.dorme ? .15 : 0);
  if (E.comp === 'defende' && atk && E.esc < 3){ D.cauda.forEach((c, i) => c.rotation.y += Math.sin(atk * PI) * .35); }
}
function animaEu(dt){
  const p = P, a = Math.min(1, eu.v / 4.6) * .75; eu.fase += dt * (2 + eu.v * 1.7);
  const s = Math.sin(eu.fase);
  if (eu.montado){
    const d = eu.montado, E = d.E; d.D.g.updateMatrixWorld(true);
    tmpA.set(0, E.sela[0] + .1, E.sela[1]); d.D.corpo.localToWorld(tmpA);
    p.g.position.set(tmpA.x, tmpA.y - .82, tmpA.z); p.g.rotation.y = d.h; eu.y = p.g.position.y;
    p.pE.rotation.set(-1.3, 0, -.5); p.pD.rotation.set(-1.3, 0, .5); p.corpo.rotation.x = d.v > 4 ? .25 : .05;
    p.bE.rotation.x = -.9; p.bD.rotation.x = d.atq > 0 ? -2.2 : -.9; p.bE.rotation.z = .2; p.bD.rotation.z = -.2;
    if (armaM) armaM.visible = false; return;
  }
  if (armaM) armaM.visible = !eu.nadando;
  if (eu.morto){ p.g.position.set(eu.x, eu.y, eu.z); p.g.rotation.z = mist(p.g.rotation.z, PI / 2, Math.min(1, dt * 4)); p.corpo.position.y = mist(p.corpo.position.y, .3, Math.min(1, dt * 4)); return; }
  p.g.rotation.z = 0; p.corpo.position.y = .95;
  if (eu.nadando){
    p.corpo.rotation.x = mist(p.corpo.rotation.x, eu.v > .5 ? 1.15 : .3, Math.min(1, dt * 5));
    p.bE.rotation.x = -PI / 2 + Math.sin(eu.fase * .8) * 1.4; p.bD.rotation.x = -PI / 2 - Math.sin(eu.fase * .8) * 1.4; p.pE.rotation.set(s * .5, 0, 0); p.pD.rotation.set(-s * .5, 0, 0); p.bE.rotation.z = p.bD.rotation.z = 0;
    p.g.position.set(eu.x, eu.y, eu.z); p.g.rotation.y = eu.h; return;
  }
  p.corpo.rotation.x = mist(p.corpo.rotation.x, 0, Math.min(1, dt * 8));
  p.pE.rotation.set(eu.noChao ? s * a : -.5, 0, 0); p.pD.rotation.set(eu.noChao ? -s * a : .3, 0, 0); p.corpo.position.y = .95 + Math.abs(Math.cos(eu.fase)) * .05 * a; p.bE.rotation.z = 0; p.bD.rotation.z = 0;
  p.bE.rotation.x = -s * a * .8;
  const A = FERR[J.f];
  if (A.tiro){
    eu.pose = mist(eu.pose || 0, eu.foco > 0 ? 1 : 0, Math.min(1, dt * 10));
    p.bD.rotation.x = mist(-.2 + s * a * .3, -PI / 2 - camPit * .5, eu.pose); if (J.f === 'zarabatana'){ p.bE.rotation.x = mist(p.bE.rotation.x, -PI / 2 - camPit * .5, eu.pose); p.bE.rotation.z = -.4 * eu.pose; }
    p.corpo.rotation.y = 0;
  } else if (eu.atq > 0){
    const k = 1 - eu.atq / eu.atqDur;
    if (J.f === 'lanca'){ p.bD.rotation.x = k < .4 ? mist(-1.2, -1.4, k / .4) : mist(-1.6, -1.2, (k - .4) / .6); p.corpo.rotation.y = k < .4 ? .3 : mist(.3, -.3, Math.min(1, (k - .4) / .3)); }
    else { p.bD.rotation.x = k < .35 ? mist(-.3, -2.9, k / .35) : mist(-2.9, -.5, Math.min(1, (k - .35) / .3)); p.corpo.rotation.y = k < .35 ? .35 * k / .35 : mist(.35, -.45, Math.min(1, (k - .35) / .3)); }
  } else { p.bD.rotation.x = J.f === 'lanca' ? -.5 + s * a * .3 : s * a * .8 - .15; p.corpo.rotation.y *= .8; }
  p.g.position.set(eu.x, eu.y, eu.z); p.g.rotation.y = eu.h;
}

/* ---------- você andando ---------- */
function passoEu(dt){
  if (eu.morto) return;
  const tranq = J.dif === 'tranquilo' ? .6 : 1;
  const k0 = (tecla.ShiftLeft || tecla.ShiftRight || correTog) ? 1.4 : 1;
  J.fome = Math.max(0, J.fome - .07 * k0 * tranq * dt); J.sede = Math.max(0, J.sede - .1 * k0 * tranq * dt);
  if (J.veneno > 0){ J.veneno = Math.max(0, J.veneno - dt); J.hp -= 1.5 * dt; }
  if (J.fome <= 0 || J.sede <= 0) J.hp -= ((J.fome <= 0 ? .5 : 0) + (J.sede <= 0 ? .7 : 0)) * dt;
  else if (J.fome > 45 && J.sede > 45 && !J.veneno) J.hp = Math.min(hpMax(), J.hp + .35 * dt);
  if (fogoPerto(eu.x, eu.z, 5) && !J.veneno) J.hp = Math.min(hpMax(), J.hp + .8 * dt);
  if (J.hp <= 0){ morre(); return; }
  if (eu.montado){ passoMontado(eu.montado, dt); return; }
  const A = FERR[J.f];
  let f = 0, s = 0;
  if (tecla.KeyW || tecla.ArrowUp) f += 1; if (tecla.KeyS || tecla.ArrowDown) f -= 1; if (tecla.KeyD || tecla.ArrowRight) s += 1; if (tecla.KeyA || tecla.ArrowLeft) s -= 1;
  f -= joy.y + pad.y; s += joy.x + pad.x;
  const n = Math.hypot(f, s); if (n > 1){ f /= n; s /= n; }
  const sx = Math.sin(camYaw), cz0 = Math.cos(camYaw), mx = sx * f - cz0 * s, mz = cz0 * f + sx * s, mov = Math.min(1, n);
  const hAqui = W.altura(eu.x, eu.z), prof = -hAqui;
  eu.nadando = prof > 1.3 && eu.y < .2;
  const quer = (tecla.ShiftLeft || tecla.ShiftRight || correTog || pad.corre || joy.forte) && mov > .3;
  const corre = quer && !exausto;
  let vel = eu.nadando ? (corre ? 3.8 : 2.6) : (corre ? 7.6 : 4.6);
  vel *= (prof > .3 && !eu.nadando ? .75 : 1) * (J.fome <= 0 || J.sede <= 0 ? .8 : 1) * (eu.atq > 0 ? .6 : 1) * (J.veneno > 0 ? .85 : 1);
  if (W.naLava(eu.x, eu.z)){ J.hp -= 30 * dt; if (avT <= 0) aviso('Lava!', 'Saia daí agora!', true); $('dor').style.opacity = '.8'; }
  let px = eu.x, pz = eu.z;
  eu.x += mx * vel * dt; eu.z += mz * vel * dt;
  if (!eu.nadando && eu.noChao && mov > .1){ const dh = W.altura(eu.x, eu.z) - hAqui, passo = vel * dt; if (dh > passo * 1.6 + .02){ eu.x = px; eu.z = pz; } }
  eu.v = Math.hypot(eu.x - px, eu.z - pz) / Math.max(dt, 1e-3);
  W.empurra(eu, .38, eu.y - W.altura(eu.x, eu.z) > 1.2 ? 1.2 : 0);
  const rr = Math.hypot(eu.x, eu.z), mxR = W.RAIO + 110;
  if (rr > mxR){ eu.x *= mxR / rr; eu.z *= mxR / rr; if (avT <= 0) aviso('Mar aberto', 'Longe demais do vale: a corrente te puxa de volta', true); }
  const hN = W.altura(eu.x, eu.z);
  if (eu.nadando){ eu.y = mist(eu.y, -1.2, Math.min(1, dt * 6)); eu.vy = 0; eu.noChao = true; }
  else {
    eu.vy -= 20 * dt; eu.y += eu.vy * dt;
    const ch = Math.max(hN, hN < -1.3 ? -1.2 : hN);
    if (eu.y <= ch){ if (!eu.noChao && eu.vy < -14) danoEu((-eu.vy - 14) * 4); eu.y = ch; eu.vy = 0; eu.noChao = true; }
    else if (eu.noChao && eu.y - ch < .5 && eu.vy <= 0){ eu.y = ch; eu.vy = 0; }
    else eu.noChao = false;
  }
  eu.foco -= dt;
  const mira = eu.foco > 0 || (A.tiro && (preso() || toque));
  const alvoH = mira ? camYaw : (mov > .1 ? rumo(mx, mz) : eu.h);
  eu.h += angDif(alvoH, eu.h) * Math.min(1, dt * (mira ? 16 : mov > .1 ? 10 : 6));
  if (eu.nadando){
    J.energia -= (mov > .1 ? (corre ? 9 : 3) : 1.2) * dt; eu.descanso = .8;
    if (J.energia <= 0){ J.energia = 0; J.hp -= 9 * dt; if (avisoAfogo <= 0){ avisoAfogo = 6; aviso('Sem fôlego!', 'Você está se afogando: volte para a margem', true); } }
  } else if (corre){ J.energia -= 13 * dt; eu.descanso = .8; if (J.energia <= 0){ J.energia = 0; exausto = true; } }
  else { eu.descanso -= dt; if (eu.descanso <= 0) J.energia = Math.min(100, J.energia + 20 * dt); if (J.energia > 30) exausto = false; }
  avisoAfogo -= dt;
  eu.cd -= dt;
  if (eu.atq > 0){ eu.atq -= dt; if (!eu.atqFeito && eu.atq < eu.atqDur * .55){ eu.atqFeito = true; golpe(); } }
  if ((mouseAtk || tb.tA || pad.ataca) && !A.tiro) ataca();
  const ant = Math.sin(eu.passo); eu.passo += dt * (2 + eu.v * 1.7);
  if (eu.v > 1 && ant < 0 && Math.sin(eu.passo) >= 0){ if (eu.nadando || prof > .2){ S.sfx('whoosh', .12, 1.6); splash(eu.x, eu.z); } else if (eu.noChao) S.sfx('step', corre ? .5 : .3); }
}
function passoDinos(dt){
  let idx = 0; const seg = dinos.filter(d => d.domado && !d.morto && d !== eu.montado), n = seg.length;
  for (const d of [...dinos]){
    if (d.morto){ if (d.mortoT > 18){ tiraDino(d); continue; } animaDino(d, dt); continue; }
    if (d === eu.montado){ animaDino(d, dt); continue; }
    if (d.domado) aiDomado(d, dt, seg.indexOf(d), n); else aiSelvagem(d, dt);
    if (!d.voando && !d.dorme && d.y < -1.4 && !d.E.nada){ d.y = -1.4; }
    animaDino(d, dt); idx++;
  }
}

/* ---------- mundo: tempo, luz e câmera ---------- */
function passoMundo(dt){
  const h0 = hora; hora += dt / DUR_H;
  if (hora >= 24){ hora -= 24; novoDia(); aviso(`Dia ${J.dia}`, 'Mais um dia no vale'); }
  const cruzou = x => h0 <= hora ? h0 < x && hora >= x : x > h0 || x <= hora;
  if (cruzou(18.5)) aviso('Anoitecendo', J.constr.some(q => q.t === 'fogueira') ? 'Os Alossauros caçam mais à noite. Fique perto do fogo ou durma no abrigo' : 'Os Alossauros caçam mais à noite. Uma fogueira ajuda', true);
  meio -= dt;
  if (meio <= 0){
    meio = .5; const z = W.zonaEm(eu.x, eu.z);
    if (z !== zonaAtual){ zonaAtual = z; if (z && !J.zonas.includes(z.id)){ J.zonas.push(z.id); aviso(z.nome, z.sub); S.sfx('score'); ganhaXp(10); } }
    chkMis();
  }
  lento += dt; if (lento > 15){ lento = 0; salva(); }
}
const C = s => new T.Color(s);
const COR = {topoD: C('#2f9bff'), horD: C('#c4ecff'), topoN: C('#0d0830'), horN: C('#3a1a6a'), topoP: C('#5a4ad0'), horP: C('#ff6a4a'), horP2: C('#ff4a9a'), solD: C('#fff4e0'), solP: C('#ffa060'), lua: C('#a8a0ff'), hemiD: C('#ffffff'), hemiN: C('#7a6aff'), agua: C('#22d0d8'), aguaN: C('#3a2a8a'), aguaP: C('#ff8a6a')};
const tc1 = new T.Color(), tc2 = new T.Color();
function luz(dt){
  const ang = (hora - 6) / 12 * PI, el = Math.sin(ang);
  const dia = suave(-.1, .3, el), por = lim(1 - Math.abs(el) / .3, 0, 1);
  escuro = 1 - dia;
  tc1.copy(COR.topoN).lerp(COR.topoD, dia).lerp(COR.topoP, por * .5); ceuU.topo.value.copy(tc1);
  tc2.copy(COR.horN).lerp(COR.horD, dia).lerp(hora < 12 ? COR.horP2 : COR.horP, por * .85); ceuU.hor.value.copy(tc2);
  ceuU.chao.value.copy(tc2).multiplyScalar(.6);
  cena.fog.color.copy(tc2);
  hemi.intensity = .34 + .36 * dia; hemi.color.copy(COR.hemiN).lerp(COR.hemiD, dia);
  const sd = tmpA.set(Math.cos(ang), Math.max(.12, el), .35).normalize();
  if (el > -.05){ sol.color.copy(COR.solD).lerp(COR.solP, por); sol.intensity = .15 + .58 * dia; }
  else { sol.color.copy(COR.lua); sol.intensity = .28; sd.set(-Math.cos(ang), Math.max(.3, -el), -.3).normalize(); }
  sol.position.set(eu.x + sd.x * 100, eu.y + sd.y * 100, eu.z + sd.z * 100); sol.target.position.set(eu.x, eu.y, eu.z);
  const cp = cam.position;
  solM.position.set(cp.x + Math.cos(ang) * 650, cp.y + Math.sin(ang) * 650, cp.z + .35 * 650 * .3); solM.visible = el > -.15;
  halo.position.copy(solM.position); halo.visible = solM.visible; halo.material.opacity = .18 + por * .25;
  luaM.position.set(cp.x - Math.cos(ang) * 650, cp.y - Math.sin(ang) * 650, cp.z - 120); luaM.visible = el < .15;
  ceu.position.copy(cp); estrelas.position.copy(cp); estrelas.material.opacity = lim((escuro - .4) * 1.6, 0, .95);
  W.agua.material.color.copy(COR.agua).lerp(COR.aguaN, escuro * .7).lerp(COR.aguaP, por * .25);
  W.agua.position.y = Math.sin(tempo * .6) * .04;
  W.lava.material.color.setHSL(.04 + Math.sin(tempo * 1.5) * .015, 1, .55); luzLava.intensity = 2.2 + Math.sin(tempo * 3) * .4 + escuro * 1.5;
  W.nuvens.children.forEach((n, i) => { n.position.x += dt * (1.5 + i % 3); if (n.position.x > 700) n.position.x = -700; });
  W.nuvens.children[0].material.emissive.copy(tc2).multiplyScalar(.35);
  // fogueiras acesas mais perto
  const fogs = constrRT.filter(q => q.c.t === 'fogueira').sort((a, b) => Math.hypot(a.c.x - eu.x, a.c.z - eu.z) - Math.hypot(b.c.x - eu.x, b.c.z - eu.z));
  LUZES.forEach((l, i) => { const q = fogs[i]; if (q){ l.position.set(q.c.x, W.altura(q.c.x, q.c.z) + 1.4, q.c.z); l.intensity = (.25 + escuro * 1.1) * (1 + Math.sin(tempo * 12 + i) * .08); } else l.intensity = 0; });
  for (const q of fogs){ if (q.f){ const k = 1 + Math.sin(tempo * 14 + q.c.id) * .12; q.f.scale.set(k, 1 + Math.sin(tempo * 9 + q.c.id) * .18, k); } if (Math.random() < dt * 6 && Math.hypot(q.c.x - eu.x, q.c.z - eu.z) < 60) brasa(q.c.x, W.altura(q.c.x, q.c.z) + .8, q.c.z); }
  // fumaça do vulcão e vagalumes
  if (Math.random() < dt * 5) solta(W.LAVA.x + rnd(-6, 6), W.LAVA.y + 2, W.LAVA.z + rnd(-6, 6), rnd(-.5, .5), rnd(3, 6), rnd(-.5, .5), rnd(4, 7), rnd(1.4, 2.6), Math.random() < .3 ? '#ff7a3a' : '#5a4a5a', -.3);
  if (escuro > .5 && Math.random() < dt * 8){ const a = rnd(0, TAU), r = rnd(4, 26); solta(eu.x + Math.sin(a) * r, Math.max(0, W.altura(eu.x + Math.sin(a) * r, eu.z + Math.cos(a) * r)) + rnd(.6, 2.4), eu.z + Math.cos(a) * r, rnd(-.4, .4), rnd(-.2, .3), rnd(-.4, .4), rnd(1.5, 3), .07, Math.random() < .5 ? '#c8ff5a' : '#5affd8', 0); }
}
const pivo = new T.Vector3(); let camD = 4.6;
function camera(dt){
  if (modo === 'perso' || modo === 'menu'){
    persoAng += dt * (modo === 'perso' ? .35 : .12);
    const r = modo === 'perso' ? (LV > AV ? 3.3 : 4.8) : 7, hy = modo === 'perso' ? 1.35 : 3.2, a = eu.h + persoAng;
    cam.position.set(eu.x + Math.sin(a) * r, eu.y + hy, eu.z + Math.cos(a) * r);
    cam.lookAt(eu.x, eu.y + (modo === 'perso' ? 1.05 : 1.6), eu.z);
    if (modo === 'perso'){ if (LV > AV) cam.setViewOffset(LV, AV, -LV * .2, 0, LV, AV); else cam.setViewOffset(LV, AV, 0, AV * .2, LV, AV); }
    else cam.clearViewOffset();
    return;
  }
  const d = eu.montado, alvoD = d ? 4.5 + d.esc * 2.6 + (d.voando ? 4 : 0) : 4.6;
  camD = mist(camD, alvoD, Math.min(1, dt * 3));
  const altP = d ? eu.y + 1.6 : eu.y + 1.55;
  pivo.set(eu.x, altP, eu.z);
  const cp = Math.cos(camPit), x = pivo.x - Math.sin(camYaw) * cp * camD, z = pivo.z - Math.cos(camYaw) * cp * camD;
  let y = pivo.y + Math.sin(camPit) * camD;
  const ch = Math.max(W.altura(x, z), -.3) + .6; if (y < ch) y = ch;
  cam.position.set(x, y, z);
  if (treme > 0){ treme = Math.max(0, treme - dt); if (!fx.menosMovimento()) cam.position.add(tmpB.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(treme * .6)); }
  cam.lookAt(pivo.x, pivo.y + .25, pivo.z);
}

/* ---------- HUD ---------- */
let LV = 1, AV = 1;
const txtCache = {}; function txtEl(id, t){ if (txtCache[id] !== t){ txtCache[id] = t; $(id).textContent = t; } }
function barra(id, v){ $(id).style.width = lim(v, 0, 100).toFixed(1) + '%'; }
function hud(){
  barra('bVida', J.hp / hpMax() * 100); barra('bFome', J.fome); barra('bSede', J.sede); barra('bEnergia', J.energia);
  txtEl('nivN', J.nivel); const xpP = (J.nivel >= NMAX ? 100 : lim(J.xp / XP_NIV(J.nivel) * 100, 0, 100)).toFixed(0) + '%'; if (txtCache.xp !== xpP){ txtCache.xp = xpP; $('niv').style.setProperty('--xp', xpP); }
  txtEl('relogio', `Dia ${J.dia} · ${relogio()}`);
  txtEl('zona', zonaAtual ? zonaAtual.nome : '');
  txtEl('estado', J.veneno > 0 ? 'Envenenado' : J.fome < 15 ? 'Com muita fome' : J.sede < 15 ? 'Com muita sede' : exausto ? 'Exausto' : '');
  const A = FERR[J.f]; txtEl('ferrN', eu.montado ? `${eu.montado.dd.nome} · ${eu.montado.E.nome}` : A.nome);
  txtEl('mun', eu.montado ? (eu.montado.voando ? `${Math.round(eu.montado.y - Math.max(0, W.altura(eu.x, eu.z)))} m de altura` : '') : A.mun ? `${qtd(A.mun)} ${ITENS[A.mun].toLowerCase()}` : J.cantil ? `cantil ${J.goles}/5` : '');
  const m = MIS[J.mis], t = $('tarefa'), l = m ? `<small>${m.n}</small>${typeof m.o === 'function' ? m.o() : m.o}` : '<small>Livre</small>Explore o vale, complete o bando e chegue ao nível 15.';
  if (t.dataset.h !== l){ t.dataset.h = l; t.innerHTML = l; }
  const u = modo === 'jogo' ? usoCache : null, dica = u ? (u.f ? (toque ? 'Usar: ' : u.segura ? 'Segure F: ' : 'F: ') : '') + u.t : '';
  $('dica').hidden = !dica; if (dica) txtEl('dica', dica);
  const md = eu.montado; $('mont').hidden = !md;
  if (md){ txtEl('montN', `${md.dd.nome} · ${Math.ceil(md.hp)}/${md.max}`); barra('bMont', md.hp / md.max * 100); }
  const dom = u && u.d && u.segura; $('busca').hidden = !dom;
  if (dom){ const d = u.d; barra('buscaB', Math.min(1, d.domar + usoT / u.dur / d.E.comida) * 100); txtEl('buscaN', `Domando ${d.E.nome}… ${Math.round(d.domar * 100)}%`); }
  $('mira').hidden = !(A.tiro && !eu.montado);
  if (toque){
    txtEl('tA', md ? 'Atacar' : A.tiro ? 'Atirar' : 'Bater');
    $('tC').classList.toggle('on', correTog);
    const pertoDom = dinos.some(d => d.domado && !d.morto && d.E.monta && dist(d, eu) - d.r < 3);
    $('tR').hidden = !(md || pertoDom); txtEl('tR', md ? 'Sair' : 'Montar');
    $('tX').hidden = !(md && md.voando); txtEl('tJ', md && md.E.voa ? (md.voando ? 'Subir' : 'Voar') : 'Pular');
    $('tO').hidden = !J.domados.length;
  }
}
const proj = new T.Vector3();
function tela2D(x, y, z){ proj.set(x, y, z).project(cam); if (proj.z > 1 || proj.z < -1) return null; return [(proj.x + 1) / 2 * LV, (1 - proj.y) / 2 * AV]; }
function desenhaMarcas(dt){
  const d2 = Math.min(2, window.devicePixelRatio || 1); g2.setTransform(d2, 0, 0, d2, 0, 0); g2.clearRect(0, 0, LV, AV);
  if (modo !== 'jogo') return;
  g2.textAlign = 'center'; g2.lineJoin = 'round';
  const rotulo = (s, x, y, cor, f) => { g2.font = f || '800 12px system-ui'; g2.lineWidth = 3.5; g2.strokeStyle = 'rgba(0,0,0,.8)'; g2.strokeText(s, x, y); g2.fillStyle = cor; g2.fillText(s, x, y); };
  const barraC = (x, y, w, v, cor, fundo) => { g2.fillStyle = fundo || 'rgba(0,0,0,.6)'; g2.fillRect(x - w / 2 - 1, y - 1, w + 2, 7); g2.fillStyle = cor; g2.fillRect(x - w / 2, y, w * lim(v, 0, 1), 5); };
  const mirado = alvoNaMira(45, .22);
  for (const d of dinos){
    if (d.morto || d === eu.montado) continue; const dd = Math.hypot(d.x - cam.position.x, d.z - cam.position.z); if (dd > 70) continue;
    const top = d.y + d.D.hip * d.esc * (d.E.esc > 3 ? 2.6 : 1.9) * (d.deita > .5 ? .5 : 1) + .4;
    const p = tela2D(d.x, top, d.z); if (!p) continue;
    if (d.domado){ rotulo(d.dd.nome, p[0], p[1] - 8, '#7ae8ff'); if (d.hp < d.max) barraC(p[0], p[1] - 4, 44, d.hp / d.max, '#5aff7a'); continue; }
    if (d.dorme){
      rotulo('Zz ' + d.E.nome, p[0], p[1] - 14, '#e0c8ff'); barraC(p[0], p[1] - 10, 54, d.torpor / d.maxT, '#b07aff');
      if (d.domar > 0) barraC(p[0], p[1] - 2, 54, d.domar, '#ffd23f');
      continue;
    }
    if (d === mirado || (d.combate > 0 && dd < 40)){
      const pode = J.nivel >= d.E.nivel;
      rotulo(`${d.E.nome}`, p[0], p[1] - 18, d.alvo === eu || d.alvo === eu.montado ? '#ff8a7a' : '#fff6e0');
      g2.font = '700 10px system-ui'; rotulo(pode ? `domar: ${TIER_NOME[d.E.tier]}` : `domar: nível ${d.E.nivel}`, p[0], p[1] - 6, pode ? '#c8ffb0' : '#ffb0a0', '700 10px system-ui');
      barraC(p[0], p[1] - 2, 54, d.hp / d.max, '#ff5a4a'); if (d.torpor > 1) barraC(p[0], p[1] + 6, 54, d.torpor / d.maxT, '#b07aff');
    }
  }
  const al = alvoMis();
  if (al && !(al.domado)){
    const y = (al.y != null ? (al.D ? al.y + al.D.hip * al.esc * 2 + 1.5 : al.y + 4) : W.altura(al.x, al.z) + 4);
    const p = tela2D(al.x, y, al.z);
    if (p && p[0] > 0 && p[0] < LV && p[1] > 0 && p[1] < AV){ g2.save(); g2.translate(p[0], p[1] + Math.sin(tempo * 3) * 4); g2.rotate(PI / 4); g2.fillStyle = '#ffd23f'; g2.strokeStyle = 'rgba(0,0,0,.8)'; g2.lineWidth = 2; g2.fillRect(-7, -7, 14, 14); g2.strokeRect(-7, -7, 14, 14); g2.restore(); rotulo(`${Math.round(dist(al, eu))} m`, p[0], p[1] + 24, '#ffe9a0'); }
  }
  for (let i = 0; i < pops.length; i++){
    const q = pops[i]; q.v -= dt; if (q.v <= 0){ pops.splice(i--, 1); continue; }
    g2.globalAlpha = Math.min(1, q.v * 1.5); rotulo(q.t, LV / 2 + 70, AV * .56 - (1.6 - q.v) * 40 - i * 4, q.cor || '#fff6c0', '800 14px system-ui'); g2.globalAlpha = 1;
  }
}
function ajusta(){ const r = cv.parentNode.getBoundingClientRect(); LV = Math.max(1, r.width); AV = Math.max(1, r.height); renderer.setSize(LV, AV, false); const d = Math.min(2, window.devicePixelRatio || 1); marcas.width = LV * d; marcas.height = AV * d; cam.aspect = LV / AV; cam.updateProjectionMatrix(); }
new ResizeObserver(ajusta).observe(cv.parentNode);

/* ---------- som ambiente ---------- */
let somT = 0;
function ambiente(dt){
  somT -= dt; if (somT > 0) return; somT = rnd(1.5, 3.5);
  if (W.altura(eu.x, eu.z) < 2.5 && W.ehMar(eu.x * 1.05, eu.z * 1.05)) S.sfx('whoosh', .16, .45);
  if (escuro < .5 && Math.random() < .5){ const f = rnd(1800, 2800); for (let i = 0; i < 3; i++) S.nota(f + i * rnd(-200, 300), .08, 'sine', .01, i * .1); }
  else if (escuro > .5 && Math.random() < .6){ for (let i = 0; i < 4; i++) S.nota(4000, .03, 'square', .003, i * .06); }
  if (Math.random() < .12){ const d = pega(dinos.filter(q => !q.morto && !q.domado && dist(q, eu) < 90) || []); if (d) rugido(d, .35); }
}

/* ---------- laço ---------- */
let ant = performance.now();
const frustum = new T.Frustum(), matVP = new T.Matrix4();
function quadro(agora){
  requestAnimationFrame(quadro);
  const dt = Math.min(.05, Math.max(0, (agora - ant) / 1000)); ant = agora; tempo += dt;
  lePad(); eixos(dt);
  if (modo === 'jogo'){ passoEu(dt); passoMundo(dt); povoa(dt); passoUso(dt); ambiente(dt); }
  if (modo === 'jogo' || modo === 'menu') passoDinos(dt);
  else for (const d of dinos) animaDino(d, 0);
  passoProjs(modo === 'jogo' ? dt : 0);
  animaEu(dt);
  avT -= dt; if (avT <= 0) $('aviso').className = '';
  const dor = $('dor'); if (+dor.style.opacity > 0) dor.style.opacity = Math.max(0, +dor.style.opacity - dt * 1.2);
  $('fraco').style.opacity = modo === 'jogo' && J.hp < hpMax() * .3 ? (.35 + Math.sin(tempo * 4) * .15).toFixed(2) : '0';
  camera(dt); luz(dt); passoPart(dt);
  cam.updateMatrixWorld(); matVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(matVP);
  for (const q of W.pedacos) q.im.visible = Math.hypot(q.x - cam.position.x, q.z - cam.position.z) < (q.deco ? 240 : 430) && frustum.intersectsSphere(q.esf);
  renderer.render(cena, cam);
  if (modo === 'jogo'){ hud(); desenhaMini(); }
  desenhaMarcas(dt);
}

/* ---------- começo ---------- */
for (const c of J.constr) criaConstrRT(c);
carregaBando();
if (eu.montado){ eu.x = eu.montado.x; eu.z = eu.montado.z; }
for (let i = 0; i < 4; i++){ const a = rnd(0, TAU); criaDino('driossauro', W.PRAIA.x + Math.sin(a) * rnd(25, 45), W.PRAIA.z - 30 + Math.cos(a) * rnd(10, 25)); }
for (const d of [...dinos]) if (!d.domado && (W.altura(d.x, d.z) < .4 || W.ehMar(d.x, d.z))) tiraDino(d);
placar(); ajusta(); menu(); requestAnimationFrame(quadro);
window.__testeEra = {get J(){ return J; }, get modo(){ return modo; }, get hora(){ return hora; }, set hora(v){ hora = v; }, eu, dinos, W, cam, renderer, ESP, FERR, MIS, criaDino, feriDino, tornaDomado, montar, desmonta, ganha, ganhaXp, ganhaF, constroi, comeca, personagem, menuFab, pausa, volta, ataca, pula, usa, achaUso, tecla, get usoCache(){ return usoCache; }, set camYaw(v){ camYaw = v; }, get camYaw(){ return camYaw; }};
})();
