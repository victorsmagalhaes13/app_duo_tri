/* Rolê de Skate — catálogo: visual do personagem, skates, peças, manobras e evolução.
   Opções são [id, nome, preço, nível mínimo]; preço 0 = liberado desde o começo. */
(function(){
'use strict';
const D = window.RS = {};

D.PELES = ['#ffe0c7', '#f5c9a4', '#e6ac80', '#c98a5c', '#a56a42', '#7d4c2e', '#58341f', '#3a2216'];
D.CORES = ['#ffffff', '#c9ced6', '#6b7482', '#20242c', '#ff4d5e', '#ff8a3d', '#ffd23f', '#9be15d', '#1fb489', '#39c9e6', '#3f7bff', '#7a5bff', '#e45bff', '#ff7ab8', '#8a5a34', '#2c3f6b'];
D.CABELOS_COR = ['#17130f', '#3b2416', '#6d4226', '#a8713a', '#e2b866', '#c8452f', '#f1f1f1', '#ff5fa8', '#3fc1ff', '#59e08a', '#8a5bff', '#ffd23f'];
D.OLHOS = ['#3a2413', '#6d4a24', '#3f7a4c', '#3a78c2', '#6b7482', '#8a5bd0'];

/* aba → grupos; cada grupo mexe em uma chave de `vis` */
D.VISUAL = {
  corpo: [
    {k: 'porte', nome: 'Porte', op: [['magro', 'Magro'], ['medio', 'Médio'], ['forte', 'Forte'], ['curvas', 'Curvas']]},
    {k: 'alt', nome: 'Altura', op: [[.92, 'Baixa'], [1, 'Média'], [1.07, 'Alta']]},
    {k: 'pele', nome: 'Pele', cor: 'PELES'},
    {k: 'goofy', nome: 'Base', op: [[false, 'Regular (pé esquerdo)'], [true, 'Goofy (pé direito)']]}],
  rosto: [
    {k: 'olhos', nome: 'Olhos', cor: 'OLHOS'},
    {k: 'cilios', nome: 'Cílios', op: [[false, 'Curtos'], [true, 'Longos']]},
    {k: 'expr', nome: 'Expressão', op: [['sorriso', 'Sorriso'], ['serio', 'Sério'], ['lingua', 'Língua pra fora']]},
    {k: 'barba', nome: 'Barba', op: [['', 'Sem'], ['bigode', 'Bigode'], ['cavanha', 'Cavanhaque'], ['cheia', 'Cheia']]},
    {k: 'marca', nome: 'Detalhe', op: [['', 'Nenhum'], ['sardas', 'Sardas'], ['curativo', 'Curativo'], ['tinta', 'Tinta no rosto', 250]]},
    {k: 'cabelo', nome: 'Cabelo', op: [['curto', 'Curto'], ['raspado', 'Raspado'], ['careca', 'Careca'], ['black', 'Black power'], ['longo', 'Longo'], ['rabo', 'Rabo de cavalo'], ['coque', 'Coque'],
      ['dreads', 'Dreads', 200], ['trancas', 'Tranças', 200], ['moicano', 'Moicano', 300]]},
    {k: 'corCabelo', nome: 'Cor do cabelo', cor: 'CABELOS_COR'}],
  roupa: [
    {k: 'cima', nome: 'Parte de cima', op: [['camiseta', 'Camiseta'], ['regata', 'Regata'], ['moletom', 'Moletom', 250], ['xadrez', 'Xadrez aberta', 350], ['jaqueta', 'Jaqueta bomber', 700, 4]]},
    {k: 'corCima', nome: 'Cor', cor: 'CORES'},
    {k: 'estampa', nome: 'Estampa', op: [['', 'Lisa'], ['listras', 'Listras'], ['raio', 'Raio'], ['dez', 'Camisa 10'], ['miolim', 'Miolim', 150], ['chama', 'Chamas', 300], ['caveira', 'Caveira', 400, 3], ['tiedye', 'Tie-dye', 500, 4]]},
    {k: 'corEstampa', nome: 'Cor da estampa', cor: 'CORES'},
    {k: 'baixo', nome: 'Calça', op: [['jeans', 'Jeans'], ['bermuda', 'Bermuda'], ['larga', 'Larga', 200], ['cargo', 'Cargo', 300]]},
    {k: 'corBaixo', nome: 'Cor da calça', cor: 'CORES'},
    {k: 'tenis', nome: 'Tênis', op: [['baixo', 'Cano baixo'], ['alto', 'Cano alto', 200], ['neon', 'Sola neon', 600, 5]]},
    {k: 'corTenis', nome: 'Cor do tênis', cor: 'CORES'}],
  acess: [
    {k: 'cabeca', nome: 'Cabeça', op: [['', 'Nada'], ['bone', 'Boné'], ['boneTras', 'Boné pra trás'], ['capacete', 'Capacete'], ['gorro', 'Gorro', 120], ['bucket', 'Bucket', 180], ['fone', 'Fone', 350, 3], ['coroa', 'Coroa', 5000, 12]]},
    {k: 'corCabeca', nome: 'Cor', cor: 'CORES'},
    {k: 'oculos', nome: 'Óculos', op: [['', 'Sem'], ['grau', 'De grau'], ['escuro', 'Escuro', 150], ['neon', 'Espelhado', 400, 4]]},
    {k: 'prot', nome: 'Proteção', op: [['', 'Sem'], ['joelho', 'Joelheiras'], ['kit', 'Joelheira e cotoveleira']]},
    {k: 'costas', nome: 'Extra', op: [['', 'Nada'], ['mochila', 'Mochila', 200], ['corrente', 'Corrente', 300], ['asas', 'Asas grafitadas', 4000, 10]]},
    {k: 'corExtra', nome: 'Cor do extra', cor: 'CORES'}]
};
D.VIS0 = {porte: 'medio', alt: 1, pele: 3, goofy: false, olhos: 0, cilios: false, expr: 'sorriso', barba: '', marca: '', cabelo: 'curto', corCabelo: 0,
  cima: 'camiseta', corCima: 6, estampa: 'raio', corEstampa: 3, baixo: 'jeans', corBaixo: 15, tenis: 'baixo', corTenis: 4, cabeca: 'boneTras', corCabeca: 4, oculos: '', prot: '', costas: '', corExtra: 10};

/* Atributos: v velocidade, p pulo, g giro, e equilíbrio (shape + peças + melhorias) */
D.SHAPES = [
  {id: 'primeiro', nome: 'Primeiro Rolê', preco: 0, nv: 1, st: {v: 1, p: 1, g: 1, e: 1}, txt: 'Ganhou de aniversário. Já caiu muito.'},
  {id: 'tag', nome: 'Tag da Quebrada', preco: 400, nv: 1, st: {v: 1, p: 2, g: 2, e: 1}, txt: 'Grafite da galera da praça.'},
  {id: 'onda', nome: 'Onda do Calçadão', preco: 900, nv: 2, st: {v: 2, p: 2, g: 1, e: 3}, txt: 'Largo e estável para trilhos longos.'},
  {id: 'onca', nome: 'Onça Pintada', preco: 1500, nv: 3, st: {v: 3, p: 3, g: 2, e: 1}, txt: 'Arrancada de felino.'},
  {id: 'azulejo', nome: 'Azulejo', preco: 2200, nv: 4, st: {v: 2, p: 2, g: 3, e: 4}, txt: 'Clássico, firme no manual.'},
  {id: 'neon', nome: 'Neon Noturno', preco: 3200, nv: 5, st: {v: 4, p: 3, g: 4, e: 1}, txt: 'Nasceu no Centrão às 3 da manhã.'},
  {id: 'boto', nome: 'Boto Rosa', preco: 4500, nv: 7, st: {v: 3, p: 5, g: 3, e: 3}, txt: 'Salta como se estivesse na água.'},
  {id: 'dragao', nome: 'Dragão de Fogo', preco: 6500, nv: 9, st: {v: 5, p: 4, g: 4, e: 3}, txt: 'Para quem desce a mega rampa.'},
  {id: 'galaxia', nome: 'Galáxia', preco: 9000, nv: 11, st: {v: 4, p: 6, g: 6, e: 3}, txt: 'Giro que não acaba mais.'},
  {id: 'pro', nome: 'Miolim Pro', preco: 14000, nv: 14, st: {v: 6, p: 6, g: 6, e: 6}, txt: 'Assinado pelos maiores. Agora é seu.'}
];
D.TRUCKS = [
  {id: 't0', nome: 'De fábrica', preco: 0, nv: 1, cor: '#b9c0ca', st: {}},
  {id: 't1', nome: 'Latão', preco: 350, nv: 2, cor: '#e0a94a', st: {e: 1}},
  {id: 't2', nome: 'Alumínio leve', preco: 1100, nv: 4, cor: '#e8f2ff', st: {e: 1, p: 1}},
  {id: 't3', nome: 'Titânio roxo', preco: 2800, nv: 7, cor: '#9a6bff', st: {e: 2, p: 1}},
  {id: 't4', nome: 'Ouro', preco: 6000, nv: 11, cor: '#ffcf3a', st: {e: 2, p: 2, g: 1}}
];
D.RODAS = [
  {id: 'r0', nome: 'Brancas 52', preco: 0, nv: 1, cor: '#f4f1ea', st: {}},
  {id: 'r1', nome: 'Rua 54', preco: 300, nv: 1, cor: '#ff5f6d', st: {v: 1}},
  {id: 'r2', nome: 'Cruiser 58', preco: 1000, nv: 4, cor: '#3fd0ff', st: {v: 2}},
  {id: 'r3', nome: 'Cerâmica', preco: 2600, nv: 7, cor: '#9be15d', st: {v: 2, g: 1}},
  {id: 'r4', nome: 'Luz de LED', preco: 5500, nv: 10, cor: '#ff5bf0', st: {v: 3, g: 1}, luz: true}
];
D.LIXAS = [
  {id: 'l0', nome: 'Preta', preco: 0, nv: 1, cor: '#23262d', st: {}},
  {id: 'l1', nome: 'Cinza', preco: 80, nv: 1, cor: '#7d8694', st: {}},
  {id: 'l2', nome: 'Vermelha', preco: 150, nv: 1, cor: '#c93545', st: {}},
  {id: 'l3', nome: 'Azul', preco: 150, nv: 1, cor: '#2f63c9', st: {}},
  {id: 'l4', nome: 'Grossa verde', preco: 700, nv: 3, cor: '#2fa36b', st: {g: 1}},
  {id: 'l5', nome: 'Pôr do sol', preco: 1800, nv: 6, cor: '#ff8a3d', st: {g: 1, p: 1}}
];
D.MEL_MAX = 5;
D.custoMel = (shape, n) => Math.round((150 + shape.preco * .12) * (n + 1) / 10) * 10;

D.ATRIB = [
  {id: 'v', nome: 'Velocidade', txt: 'Embalo maior na rua e nas rampas'},
  {id: 'p', nome: 'Pulo', txt: 'Ollie mais alto e mais tempo no ar'},
  {id: 'g', nome: 'Giro', txt: 'Gira mais rápido no ar'},
  {id: 'e', nome: 'Equilíbrio', txt: 'Trilho, manual e borda mais firmes'},
  {id: 's', nome: 'Especial', txt: 'A barra de especial enche mais rápido'}
];
D.ATRIB_MAX = 10;
/* XP para chegar ao nível n */
D.xpDe = n => Math.round(600 * Math.pow(n - 1, 1.75));
D.nivelDe = xp => { let n = 1; while (n < 30 && xp >= D.xpDe(n + 1)) n++; return n; };

/* ===== Manobras. Direção: '' parado, U cima, D baixo, L esquerda, R direita e diagonais ===== */
/* flip: rola = voltas no eixo do comprimento, gira = voltas no eixo vertical, emb = voltas de ponta */
D.FLIPS = {
  '': {n: 'Kickflip', p: 100, rola: 1, gira: 0, d: .42},
  L: {n: 'Varial Kickflip', p: 200, rola: 1, gira: .5, d: .48},
  R: {n: 'Heelflip', p: 100, rola: -1, gira: 0, d: .42},
  U: {n: 'Impossible', p: 200, rola: 0, gira: 0, emb: 1, d: .5},
  D: {n: 'Pop Shove-it', p: 100, rola: 0, gira: .5, d: .4},
  UL: {n: 'Hardflip', p: 300, rola: 1, gira: -.5, d: .52},
  UR: {n: 'Inward Heelflip', p: 350, rola: -1, gira: .5, d: .54},
  DL: {n: '360 Flip', p: 500, rola: 1, gira: 1, d: .62},
  DR: {n: '360 Shove-it', p: 350, rola: 0, gira: 1, d: .55}
};
/* grab: m mão ('f' da frente, 't' de trás), b ponto do shape [x, z], incl inclinação do shape, estica pernas */
D.GRABS = {
  '': {n: 'Indy', p: 300, m: 't', b: [-.12, .02], rolaB: .25},
  L: {n: 'Melon', p: 300, m: 'f', b: [.12, .05], rolaB: -.3},
  R: {n: 'Mute', p: 350, m: 'f', b: [-.12, .12], rolaB: .3},
  U: {n: 'Nosegrab', p: 300, m: 'f', b: [0, .42], pitch: -.35},
  D: {n: 'Tailgrab', p: 300, m: 't', b: [0, -.42], pitch: .4},
  UL: {n: 'Japan Air', p: 400, m: 'f', b: [-.12, .1], rolaB: .8, pitch: .3},
  UR: {n: 'Rocket Air', p: 400, m: 'ft', b: [0, .42], pitch: .7},
  DL: {n: 'Method', p: 450, m: 'f', b: [.12, 0], rolaB: -1},
  DR: {n: 'Stalefish', p: 400, m: 't', b: [.12, -.05], rolaB: -.5}
};
/* grind: yaw do skate, pitch, rola */
D.GRINDS = {
  '': {n: '50-50', p: 100, yaw: 0, pitch: 0},
  U: {n: 'Nosegrind', p: 150, yaw: 0, pitch: .24},
  D: {n: '5-0', p: 150, yaw: 0, pitch: -.24},
  L: {n: 'Boardslide', p: 200, yaw: 1.5, pitch: 0, baixo: 1},
  R: {n: 'Lipslide', p: 200, yaw: -1.5, pitch: 0, baixo: 1},
  UL: {n: 'Crooked', p: 250, yaw: .45, pitch: .22},
  UR: {n: 'Overcrook', p: 250, yaw: -.45, pitch: .22},
  DL: {n: 'Smith', p: 250, yaw: .4, pitch: -.2, rola: .18},
  DR: {n: 'Feeble', p: 250, yaw: -.4, pitch: -.2, rola: -.18}
};
D.LIPS = {
  '': {n: 'Axle Stall', p: 200},
  U: {n: 'Rock to Fakie', p: 250},
  D: {n: 'Blunt to Fakie', p: 350},
  L: {n: 'Invert', p: 500, inv: 1},
  R: {n: 'Eggplant', p: 500, inv: -1},
  UL: {n: 'Invert', p: 500, inv: 1}, UR: {n: 'Eggplant', p: 500, inv: -1}, DL: {n: 'Blunt to Fakie', p: 350}, DR: {n: 'Blunt to Fakie', p: 350}
};
/* Especiais: com a barra cheia, duas direções e o botão */
D.ESPECIAIS = [
  {id: 'saci', n: 'Mortal do Saci', tipo: 'flip', seq: 'LR', p: 2000, preco: 0, nv: 1, rola: 2, gira: 0, d: .95, mortal: 1, txt: 'Mortal pra trás com o skate girando duas vezes'},
  {id: 'samba', n: 'Samba no Trilho', tipo: 'grind', seq: 'LR', p: 1200, preco: 600, nv: 2, yaw: 0, pitch: -.2, danca: 1, txt: 'Desliza sambando em cima do shape'},
  {id: 'cristo', n: 'Cristo Redentor', tipo: 'grab', seq: 'LR', p: 2200, preco: 1200, nv: 4, m: 't', b: [-.1, 0], cristo: 1, txt: 'Braços abertos, skate na mão'},
  {id: 'furacao', n: 'Furacão 720', tipo: 'flip', seq: 'RL', p: 2800, preco: 2500, nv: 6, rola: 3, gira: 2, d: 1, txt: 'Três flips e dois shoves de uma vez'},
  {id: 'carcara', n: 'Voo do Carcará', tipo: 'grab', seq: 'RL', p: 3200, preco: 4000, nv: 8, m: 'ft', b: [0, .42], voo: 1, txt: 'Corpo esticado, voando atrás do skate'},
  {id: 'meteoro', n: 'Meteoro', tipo: 'grind', seq: 'RL', p: 2400, preco: 6000, nv: 10, yaw: 0, pitch: .3, fogo: 1, agacha: 1, txt: 'Nosegrind agachado soltando fogo'}
];
D.ponto = p => Math.round(p).toLocaleString('pt-BR');
D.grana = n => '$ ' + Math.floor(n).toLocaleString('pt-BR');

/* ===== Arte dos shapes (canvas 192×768, em pé) ===== */
D.arteShape = function(id, cv){
  const c = cv.getContext('2d'), W = cv.width = 192, H = cv.height = 768;
  const gr = (...cs) => { const g = c.createLinearGradient(0, 0, 0, H); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g; };
  const cheio = f => { c.fillStyle = f; c.fillRect(0, 0, W, H); };
  const texto = (t, x, y, tam, f, borda, rot) => { c.save(); c.translate(x, y); c.rotate(rot || 0); c.font = `900 ${tam}px "Bricolage Grotesque",Impact,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (borda){ c.strokeStyle = borda; c.lineWidth = tam * .2; c.strokeText(t, 0, 0); } c.fillStyle = f; c.fillText(t, 0, 0); c.restore(); };
  const bola = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  if (id === 'primeiro'){ cheio('#e3b274'); c.strokeStyle = '#c99558'; c.lineWidth = 3; for (let i = 0; i < 16; i++){ c.beginPath(); c.moveTo(i * 13, 0); c.bezierCurveTo(i * 13 + 22, 250, i * 13 - 22, 500, i * 13 + 6, H); c.stroke(); }
    c.fillStyle = '#ff4d5e'; c.fillRect(0, 300, W, 60); c.fillStyle = '#ffd23f'; c.fillRect(0, 360, W, 24); bola(96, 480, 50, '#39c9e6'); texto('★', 96, 484, 80, '#fff'); }
  else if (id === 'tag'){ cheio(gr('#241244', '#7a2bd0', '#ff5fa8')); for (let i = 0; i < 46; i++) bola(r() * W, r() * H, 3 + r() * 13, ['#ffd23f', '#39c9e6', '#9be15d', '#ff7ab8'][i % 4]);
    texto('RUA', 96, 250, 108, '#ffd23f', '#14081f', -1.3); texto('VIVA', 100, 520, 100, '#39f0e0', '#14081f', -1.75); }
  else if (id === 'onda'){ cheio('#f7f3e8'); c.fillStyle = '#16181d'; for (let y = -60; y < H; y += 96){ c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= W; x += 6) c.lineTo(x, y + Math.sin(x / W * 6.283 * 1) * 30); for (let x = W; x >= 0; x -= 6) c.lineTo(x, y + 46 + Math.sin(x / W * 6.283) * 30); c.fill(); }
    bola(96, 384, 66, '#ff8a3d'); bola(96, 384, 48, '#ffd23f'); }
  else if (id === 'onca'){ cheio(gr('#ffb52e', '#f7922b', '#e0701c')); for (let i = 0; i < 75; i++){ const x = r() * W, y = r() * H, a = 10 + r() * 12; bola(x, y, a, '#1d120a'); bola(x, y, a * .55, '#b9591a'); }
    bola(96, 384, 78, '#ffb52e'); bola(66, 366, 18, '#dfff6b'); bola(126, 366, 18, '#dfff6b'); c.fillStyle = '#111'; c.fillRect(63, 350, 6, 32); c.fillRect(123, 350, 6, 32); c.beginPath(); c.moveTo(82, 400); c.lineTo(110, 400); c.lineTo(96, 416); c.fill(); }
  else if (id === 'azulejo'){ cheio('#f4f8ff'); for (let y = 0; y < H; y += 96) for (let x = 0; x < W; x += 96){ c.save(); c.translate(x + 48, y + 48); c.strokeStyle = '#1c4fb5'; c.lineWidth = 5; c.strokeRect(-46, -46, 92, 92); for (let k = 0; k < 4; k++){ c.rotate(Math.PI / 2); c.fillStyle = '#2b6be0'; c.beginPath(); c.ellipse(0, -22, 11, 21, 0, 0, 7); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(33, 33, 9, 0, 7); c.fill(); } bola(0, 0, 8, '#1c4fb5'); c.restore(); } }
  else if (id === 'neon'){ cheio('#0c0a1e'); c.shadowBlur = 22; c.lineWidth = 7; [['#ff3df0', 0], ['#27f0ff', 1], ['#ffe53d', 2]].forEach(([k, n]) => { c.strokeStyle = c.shadowColor = k; for (let y = n * 60 + 30; y < H; y += 180){ c.beginPath(); c.moveTo(14, y); c.lineTo(96, y + 52); c.lineTo(178, y); c.stroke(); } }); c.shadowColor = '#ff3df0'; texto('3AM', 96, 384, 84, '#fff', '#ff3df0', -1.57); c.shadowBlur = 0; }
  else if (id === 'boto'){ cheio(gr('#0b5f7a', '#19a7b8', '#8be8d8')); for (let i = 0; i < 34; i++){ c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(r() * W, r() * H, 5 + r() * 16, 0, 7); c.stroke(); }
    c.save(); c.translate(96, 390); c.rotate(-.35); c.fillStyle = '#ff8fc3'; c.beginPath(); c.ellipse(0, 0, 50, 190, 0, 0, 7); c.fill(); c.fillStyle = '#ffd3e6'; c.beginPath(); c.ellipse(18, 10, 24, 150, 0, 0, 7); c.fill(); c.fillStyle = '#ff8fc3'; c.fillRect(-9, -260, 18, 90); c.beginPath(); c.moveTo(0, 170); c.lineTo(-62, 252); c.lineTo(62, 252); c.fill(); c.beginPath(); c.moveTo(-40, -30); c.lineTo(-98, 40); c.lineTo(-40, 40); c.fill(); bola(-16, -128, 9, '#222'); c.restore(); }
  else if (id === 'dragao'){ cheio(gr('#2a0505', '#b01818', '#ff7a1a', '#ffd23f')); for (let i = 0; i < 13; i++){ c.fillStyle = ['#ffd23f', '#ff8a1a', '#ff4d2e'][i % 3]; const x = r() * W; c.beginPath(); c.moveTo(x - 30, H); c.quadraticCurveTo(x - 36, H - 190, x + 8, H - 260 - r() * 180); c.quadraticCurveTo(x + 44, H - 140, x + 34, H); c.fill(); }
    c.strokeStyle = '#0f3d2c'; c.lineWidth = 46; c.lineCap = 'round'; c.beginPath(); c.moveTo(150, 640); c.bezierCurveTo(-60, 540, 260, 400, 60, 190); c.stroke(); c.strokeStyle = '#3ddc84'; c.lineWidth = 32; c.stroke(); bola(64, 170, 42, '#3ddc84'); bola(50, 156, 9, '#fff3a0'); bola(80, 156, 9, '#fff3a0'); bola(50, 156, 4, '#000'); bola(80, 156, 4, '#000'); }
  else if (id === 'galaxia'){ cheio(gr('#06021c', '#3a1580', '#c0358f', '#14103a')); for (let i = 0; i < 160; i++) bola(r() * W, r() * H, r() * 2.6, '#fff'); bola(96, 300, 62, '#ffb35a'); bola(82, 284, 50, '#ff7a6b'); c.strokeStyle = '#ffe9b0'; c.lineWidth = 11; c.beginPath(); c.ellipse(96, 302, 92, 22, -.35, 0, 7); c.stroke(); bola(138, 560, 28, '#5ad2e6'); bola(50, 640, 16, '#9be15d'); }
  else { cheio('#101319'); c.fillStyle = gr('#e9b75f', '#ff7f8e', '#5ad2e6'); c.beginPath(); c.moveTo(0, 130); c.lineTo(W, 20); c.lineTo(W, 640); c.lineTo(0, 750); c.fill(); bola(64, 310, 46, '#e9b75f'); c.globalAlpha = .9; c.fillStyle = '#ff7f8e'; c.beginPath(); c.moveTo(132, 250); c.lineTo(186, 350); c.lineTo(78, 350); c.fill(); c.fillStyle = '#5ad2e6'; c.fillRect(60, 345, 88, 88); c.globalAlpha = 1; texto('PRO', 96, 560, 94, '#fff', '#101319', -1.57); texto('miolim', 96, 180, 48, '#fff', '#101319'); }
  return cv;
};
})();
