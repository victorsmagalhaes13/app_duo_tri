/* Vale dos Mimos — dados: tipos, golpes, espécies, comidas, cápsulas, roupas e guardiões. */
window.MIMOS_DADOS = (function(){
'use strict';

/* ---------- tipos ---------- */
const TIPOS = {
  planta:   {nome: 'Planta',   cor: '#5fd36a'},
  fogo:     {nome: 'Fogo',     cor: '#ff7a3a'},
  agua:     {nome: 'Água',     cor: '#3ab4ff'},
  eletrico: {nome: 'Elétrico', cor: '#ffd23f'},
  gelo:     {nome: 'Gelo',     cor: '#8fe8ff'},
  fada:     {nome: 'Fada',     cor: '#ff8fd0'},
  pedra:    {nome: 'Pedra',    cor: '#d0a070'},
  vento:    {nome: 'Vento',    cor: '#b9a8ff'},
  normal:   {nome: 'Normal',   cor: '#d8d2c8'},
};
/* atacante → defensor: forte (×2) e fraco (×0,5) */
const FORTE = {planta: ['agua', 'pedra'], fogo: ['planta', 'gelo'], agua: ['fogo', 'pedra'], eletrico: ['agua', 'vento'], gelo: ['planta', 'vento'], fada: ['pedra', 'vento'], pedra: ['fogo', 'gelo', 'eletrico'], vento: ['planta', 'fada']};
const FRACO = {planta: ['fogo', 'planta', 'vento'], fogo: ['agua', 'pedra', 'fogo'], agua: ['planta', 'agua'], eletrico: ['planta', 'pedra', 'eletrico'], gelo: ['fogo', 'agua', 'gelo'], fada: ['fada', 'fogo'], pedra: ['planta', 'agua'], vento: ['pedra', 'eletrico']};
function efetivo(golpe, tiposDef){
  let k = 1; for (const t of tiposDef){ if ((FORTE[golpe] || []).includes(t)) k *= 2; else if ((FRACO[golpe] || []).includes(t)) k *= .5; } return k;
}

/* ---------- golpes ---------- */
/* p = poder, a = precisão, e = efeito: cura (fração da vida), sono/para (chance), atk/def/vel (+1/-1 em si ou no alvo) */
const GOLPES = {
  trombada:   {n: 'Trombada',          t: 'normal', p: 35, a: 100},
  olharfofo:  {n: 'Olhar Fofo',        t: 'normal', p: 0,  a: 100, e: {alvo: 'atk', v: -1}, d: 'Derrete o ataque do outro'},
  cochilo:    {n: 'Cochilo',           t: 'normal', p: 0,  a: 100, e: {cura: .45}, d: 'Recupera quase metade da vida'},
  abraco:     {n: 'Abraço Apertado',   t: 'normal', p: 70, a: 95},
  folhinha:   {n: 'Folhinha',          t: 'planta', p: 40, a: 100},
  sementesono:{n: 'Semente do Sono',   t: 'planta', p: 0,  a: 80,  e: {sono: 1}, d: 'Faz o alvo dormir'},
  cipo:       {n: 'Chicote de Cipó',   t: 'planta', p: 60, a: 100},
  polen:      {n: 'Pólen Curativo',    t: 'planta', p: 0,  a: 100, e: {cura: .4}, d: 'Cura 40% da vida'},
  raiosolar:  {n: 'Raio Solar',        t: 'planta', p: 95, a: 90},
  brasinha:   {n: 'Brasinha',          t: 'fogo',   p: 40, a: 100},
  aquecer:    {n: 'Aquecer',           t: 'fogo',   p: 0,  a: 100, e: {eu: 'atk', v: 1}, d: 'Aumenta o próprio ataque'},
  labareda:   {n: 'Labareda',          t: 'fogo',   p: 65, a: 100},
  rodafogo:   {n: 'Roda de Fogo',      t: 'fogo',   p: 75, a: 95},
  chamaiaris: {n: 'Chama Arco-Íris',   t: 'fogo',   p: 95, a: 85},
  bolhas:     {n: 'Bolhas',            t: 'agua',   p: 40, a: 100},
  espuma:     {n: 'Banho de Espuma',   t: 'agua',   p: 0,  a: 100, e: {alvo: 'vel', v: -1}, d: 'Deixa o alvo mais lento'},
  jato:       {n: 'Jato d’Água',       t: 'agua',   p: 60, a: 100},
  chuvinha:   {n: 'Chuvinha Mansa',    t: 'agua',   p: 0,  a: 100, e: {cura: .4}, d: 'Cura 40% da vida'},
  maremoto:   {n: 'Maremoto',          t: 'agua',   p: 95, a: 85},
  choquinho:  {n: 'Choquinho',         t: 'eletrico', p: 40, a: 100, e: {para: .15}},
  carga:      {n: 'Carga Total',       t: 'eletrico', p: 0,  a: 100, e: {eu: 'atk', v: 1}, d: 'Aumenta o próprio ataque'},
  faisca:     {n: 'Faísca',            t: 'eletrico', p: 60, a: 100, e: {para: .2}},
  raiobola:   {n: 'Raio Bola',         t: 'eletrico', p: 75, a: 95},
  trovao:     {n: 'Trovão',            t: 'eletrico', p: 95, a: 80, e: {para: .3}},
  flocos:     {n: 'Flocos',            t: 'gelo',   p: 40, a: 100},
  escudogelo: {n: 'Escudo de Gelo',    t: 'gelo',   p: 0,  a: 100, e: {eu: 'def', v: 1}, d: 'Aumenta a própria defesa'},
  brisagelada:{n: 'Brisa Gelada',      t: 'gelo',   p: 55, a: 100, e: {alvo: 'vel', v: -1, chance: .5}},
  picogelo:   {n: 'Pico de Gelo',      t: 'gelo',   p: 75, a: 95},
  nevasca:    {n: 'Nevasca',           t: 'gelo',   p: 95, a: 80},
  brilho:     {n: 'Brilhinho',         t: 'fada',   p: 40, a: 100},
  beijinho:   {n: 'Beijinho',          t: 'fada',   p: 0,  a: 100, e: {cura: .45}, d: 'Cura 45% da vida'},
  encanto:    {n: 'Encanto',           t: 'fada',   p: 0,  a: 100, e: {alvo: 'atk', v: -1}, d: 'Diminui o ataque do alvo'},
  podefada:   {n: 'Pó de Fada',        t: 'fada',   p: 60, a: 100, e: {sono: .2}},
  arcoiris:   {n: 'Arco-Íris',         t: 'fada',   p: 95, a: 90},
  pedrinha:   {n: 'Pedrinha',          t: 'pedra',  p: 40, a: 100},
  casca:      {n: 'Casca Dura',        t: 'pedra',  p: 0,  a: 100, e: {eu: 'def', v: 1}, d: 'Aumenta a própria defesa'},
  avalanche:  {n: 'Avalanche',         t: 'pedra',  p: 65, a: 95},
  rolamento:  {n: 'Rolamento',         t: 'pedra',  p: 75, a: 95},
  terremoto:  {n: 'Terremoto',         t: 'pedra',  p: 95, a: 90},
  ventinho:   {n: 'Ventinho',          t: 'vento',  p: 40, a: 100},
  pluma:      {n: 'Pluma Leve',        t: 'vento',  p: 0,  a: 100, e: {eu: 'vel', v: 1}, d: 'Aumenta a própria velocidade'},
  rodamoinho: {n: 'Rodamoinho',        t: 'vento',  p: 60, a: 100},
  rasante:    {n: 'Voo Rasante',       t: 'vento',  p: 75, a: 95},
  furacao:    {n: 'Furacão',           t: 'vento',  p: 95, a: 85},
};
/* golpes que cada tipo aprende, por nível */
const APRENDE = {
  planta:   [[1, 'folhinha'], [6, 'sementesono'], [11, 'cipo'], [17, 'polen'], [26, 'raiosolar']],
  fogo:     [[1, 'brasinha'], [6, 'aquecer'], [11, 'labareda'], [18, 'rodafogo'], [27, 'chamaiaris']],
  agua:     [[1, 'bolhas'], [6, 'espuma'], [11, 'jato'], [17, 'chuvinha'], [26, 'maremoto']],
  eletrico: [[1, 'choquinho'], [6, 'carga'], [11, 'faisca'], [18, 'raiobola'], [27, 'trovao']],
  gelo:     [[1, 'flocos'], [6, 'escudogelo'], [11, 'brisagelada'], [18, 'picogelo'], [27, 'nevasca']],
  fada:     [[1, 'brilho'], [6, 'encanto'], [11, 'podefada'], [16, 'beijinho'], [26, 'arcoiris']],
  pedra:    [[1, 'pedrinha'], [6, 'casca'], [11, 'avalanche'], [18, 'rolamento'], [27, 'terremoto']],
  vento:    [[1, 'ventinho'], [6, 'pluma'], [11, 'rodamoinho'], [18, 'rasante'], [27, 'furacao']],
  normal:   [[1, 'trombada'], [3, 'olharfofo'], [9, 'cochilo'], [21, 'abraco']],
};
function golpesAte(esp, nivel){
  const l = []; const add = (nv, g) => { if (nv <= nivel && !l.some(x => x[1] === g)) l.push([nv, g]); };
  for (const [nv, g] of APRENDE.normal) add(nv, g);
  esp.t.forEach((t, i) => { for (const [nv, g] of APRENDE[t]) add(i ? nv + 3 : nv, g); });
  l.sort((a, b) => a[0] - b[0]);
  /* os 4 mais recentes, mas sempre com pelo menos um golpe que causa dano */
  let g = l.slice(-4).map(x => x[1]);
  if (!g.some(id => GOLPES[id].p)) g[0] = l.filter(x => GOLPES[x[1]].p).pop()[1];
  return g;
}

/* ---------- espécies ----------
   t: tipos · b: base [vida, ataque, defesa, velocidade] · cap: facilidade de captura (0..1)
   evo: [nível, id da próxima] · hab: onde vive · r: raridade (1 comum, 2 incomum, 3 raro, 4 lendário)
   m: modelo  corpo: bola|pera|quad|ave|flutua · c1 corpo, c2 barriga, c3 detalhes
      orelha: gato|coelho|urso|antena|folha|chifre|barbatana|asinha|nada · cauda: bola|raposa|chama|raio|folha|peixe|nuvem|nada
      top: flor|broto|chama|cristal|cogumelo|coroa|estrela|concha|nuvem|pena|neve|unicornio|nada · esc: tamanho */
const ESPECIES = [
  {id: 'brotim', n: 'Brotim', t: ['planta'], b: [45, 49, 49, 45], cap: .45, evo: [14, 'ramulim'], hab: ['prado'], r: 2, d: 'Dorme ao sol com o brotinho virado para cima.',
    m: {corpo: 'bola', c1: '#7fe07a', c2: '#e8ffd0', c3: '#3fa84a', orelha: 'folha', cauda: 'folha', top: 'broto', esc: .8}},
  {id: 'ramulim', n: 'Ramulim', t: ['planta'], b: [60, 62, 63, 60], cap: .3, evo: [30, 'floralia'], r: 3, d: 'Corre pelos campos espalhando sementes que viram flores.',
    m: {corpo: 'quad', c1: '#6ad46a', c2: '#f0ffd8', c3: '#ff8fc8', orelha: 'folha', cauda: 'folha', top: 'flor', esc: 1.05}},
  {id: 'floralia', n: 'Florália', t: ['planta', 'fada'], b: [80, 82, 83, 80], cap: .15, r: 3, d: 'Onde passa, nascem jardins inteiros de uma noite para a outra.',
    m: {corpo: 'quad', c1: '#5cc870', c2: '#fff4fa', c3: '#ff6fb8', orelha: 'coelho', cauda: 'raposa', top: 'flor', esc: 1.4, manchas: '#ffd0ea'}},
  {id: 'chaminho', n: 'Chaminho', t: ['fogo'], b: [39, 52, 43, 65], cap: .45, evo: [14, 'brasito'], hab: ['vulcao'], r: 2, d: 'A pontinha da cauda fica mais quente quando ele está feliz.',
    m: {corpo: 'quad', c1: '#ff9a4a', c2: '#fff0d8', c3: '#ff5a3a', orelha: 'gato', cauda: 'chama', top: 'nada', esc: .8}},
  {id: 'brasito', n: 'Brasito', t: ['fogo'], b: [58, 64, 58, 80], cap: .3, evo: [30, 'labaredo'], r: 3, d: 'Brinca de pega-pega com faíscas que ele mesmo solta.',
    m: {corpo: 'quad', c1: '#ff8a3a', c2: '#fff0d8', c3: '#ffd23f', orelha: 'gato', cauda: 'chama', top: 'chama', esc: 1.05}},
  {id: 'labaredo', n: 'Labaredo', t: ['fogo', 'vento'], b: [78, 84, 78, 100], cap: .15, r: 3, d: 'Sua juba de fogo brilha nas cores do pôr do sol.',
    m: {corpo: 'quad', c1: '#ff6a3a', c2: '#ffe8c8', c3: '#ffd23f', orelha: 'gato', cauda: 'chama', top: 'chama', esc: 1.45, asas: true}},
  {id: 'gotim', n: 'Gotim', t: ['agua'], b: [44, 48, 65, 43], cap: .45, evo: [14, 'marolim'], hab: ['praia'], r: 2, d: 'Faz bolhas de sabão com a boca quando fica contente.',
    m: {corpo: 'pera', c1: '#5ac8ff', c2: '#e8faff', c3: '#2a8ad8', orelha: 'barbatana', cauda: 'peixe', top: 'nada', esc: .8}},
  {id: 'marolim', n: 'Marolim', t: ['agua'], b: [59, 63, 80, 58], cap: .3, evo: [30, 'tsunamina'], r: 3, d: 'Surfa nas marolas da praia o dia inteiro.',
    m: {corpo: 'pera', c1: '#4ab8ff', c2: '#e8faff', c3: '#7affd8', orelha: 'barbatana', cauda: 'peixe', top: 'concha', esc: 1.05}},
  {id: 'tsunamina', n: 'Tsunamina', t: ['agua', 'fada'], b: [79, 83, 100, 78], cap: .15, r: 3, d: 'Canta com uma voz que acalma até as tempestades.',
    m: {corpo: 'pera', c1: '#3aa8f8', c2: '#f0fcff', c3: '#ff9ad8', orelha: 'barbatana', cauda: 'peixe', top: 'coroa', esc: 1.45, manchas: '#bff0ff'}},
  {id: 'zunzi', n: 'Zunzi', t: ['eletrico'], b: [35, 55, 40, 90], cap: .5, evo: [18, 'zunzao'], hab: ['prado', 'campo'], r: 1, d: 'Guarda eletricidade nas bochechas e solta quando espirra.',
    m: {corpo: 'bola', c1: '#ffe14a', c2: '#fff8d0', c3: '#ff9a3a', orelha: 'coelho', cauda: 'raio', top: 'nada', esc: .75}},
  {id: 'zunzao', n: 'Zunzão', t: ['eletrico'], b: [60, 90, 55, 110], cap: .25, r: 2, d: 'Corre tão rápido que deixa um rastro de faíscas.',
    m: {corpo: 'quad', c1: '#ffd23f', c2: '#fff8d0', c3: '#ff7a3a', orelha: 'coelho', cauda: 'raio', top: 'estrela', esc: 1.15}},
  {id: 'nevelim', n: 'Nevelim', t: ['gelo'], b: [50, 45, 60, 55], cap: .45, evo: [20, 'nevasco'], hab: ['neve'], r: 1, d: 'Faz bonecos de neve em miniatura para brincar.',
    m: {corpo: 'bola', c1: '#f4fbff', c2: '#ffffff', c3: '#8fd8ff', orelha: 'coelho', cauda: 'bola', top: 'neve', esc: .8}},
  {id: 'nevasco', n: 'Nevasco', t: ['gelo'], b: [75, 75, 85, 70], cap: .22, r: 2, d: 'Dizem que quando ele boceja, neva no vale.',
    m: {corpo: 'quad', c1: '#eaf6ff', c2: '#ffffff', c3: '#6ac8ff', orelha: 'urso', cauda: 'raposa', top: 'cristal', esc: 1.3}},
  {id: 'mimelo', n: 'Mimelo', t: ['fada'], b: [55, 45, 50, 50], cap: .4, evo: [20, 'encantelo'], hab: ['bosque', 'prado'], r: 2, d: 'Flutua atrás de quem está triste até a pessoa sorrir.',
    m: {corpo: 'flutua', c1: '#ffb8e0', c2: '#fff0fa', c3: '#c88aff', orelha: 'gato', cauda: 'nuvem', top: 'estrela', esc: .8}},
  {id: 'encantelo', n: 'Encantelo', t: ['fada'], b: [80, 70, 75, 75], cap: .2, r: 3, d: 'Usa uma coroa de luz que ninguém consegue tirar.',
    m: {corpo: 'flutua', c1: '#ff9ad8', c2: '#fff0fa', c3: '#ffd23f', orelha: 'gato', cauda: 'nuvem', top: 'coroa', esc: 1.2, asas: true}},
  {id: 'seixim', n: 'Seixim', t: ['pedra'], b: [55, 60, 80, 25], cap: .5, evo: [20, 'rochedao'], hab: ['campo', 'neve', 'vulcao'], r: 1, d: 'Rola morro abaixo de propósito, só pela diversão.',
    m: {corpo: 'bola', c1: '#d8b48a', c2: '#f4e4cc', c3: '#9a7a5a', orelha: 'urso', cauda: 'nada', top: 'cristal', esc: .8, manchas: '#b8946a'}},
  {id: 'rochedao', n: 'Rochedão', t: ['pedra'], b: [85, 90, 115, 35], cap: .2, r: 2, d: 'Tira sonecas tão longas que crescem flores nas costas.',
    m: {corpo: 'pera', c1: '#c8a47a', c2: '#f4e4cc', c3: '#7fe07a', orelha: 'urso', cauda: 'nada', top: 'flor', esc: 1.4, manchas: '#a8845a'}},
  {id: 'plumim', n: 'Plumim', t: ['vento'], b: [40, 45, 40, 60], cap: .55, evo: [16, 'plumaria'], hab: ['prado', 'campo', 'praia'], r: 1, d: 'Tão leve que às vezes o vento o carrega sem querer.',
    m: {corpo: 'ave', c1: '#c8b8ff', c2: '#fff', c3: '#ffb84a', orelha: 'asinha', cauda: 'nada', top: 'pena', esc: .7}},
  {id: 'plumaria', n: 'Plumária', t: ['vento'], b: [63, 65, 60, 85], cap: .25, evo: [32, 'brisario'], r: 2, d: 'Desenha círculos no céu para chamar os amigos.',
    m: {corpo: 'ave', c1: '#a898ff', c2: '#fff', c3: '#ff9a4a', orelha: 'asinha', cauda: 'nada', top: 'pena', esc: 1}},
  {id: 'brisario', n: 'Brisário', t: ['vento', 'fada'], b: [83, 80, 75, 101], cap: .12, r: 3, d: 'Bate as asas e o céu fica cor-de-rosa.',
    m: {corpo: 'ave', c1: '#8a7aff', c2: '#fff', c3: '#ff8fd0', orelha: 'asinha', cauda: 'nada', top: 'coroa', esc: 1.35, manchas: '#d0c8ff'}},
  {id: 'cogumim', n: 'Cogumim', t: ['planta', 'fada'], b: [60, 55, 65, 35], cap: .5, hab: ['bosque'], r: 1, d: 'O chapéu dele solta brilhinhos quando alguém faz carinho.',
    m: {corpo: 'pera', c1: '#fff0dc', c2: '#ffffff', c3: '#ff5a7a', orelha: 'nada', cauda: 'nada', top: 'cogumelo', esc: .85}},
  {id: 'melzinho', n: 'Melzinho', t: ['planta', 'vento'], b: [50, 55, 45, 80], cap: .45, hab: ['prado', 'bosque'], r: 2, d: 'Leva pólen de flor em flor e sempre tem mel no rosto.',
    m: {corpo: 'flutua', c1: '#ffd23f', c2: '#fff4c0', c3: '#5a3a2a', orelha: 'antena', cauda: 'nada', top: 'nada', esc: .65, listras: '#5a3a2a', asas: true}},
  {id: 'conchito', n: 'Conchito', t: ['agua', 'pedra'], b: [50, 55, 85, 30], cap: .45, evo: [24, 'perolario'], hab: ['praia'], r: 2, d: 'Guarda pequenos tesouros dentro da conchinha.',
    m: {corpo: 'bola', c1: '#ffb0a0', c2: '#fff0e8', c3: '#5ac8ff', orelha: 'antena', cauda: 'nada', top: 'concha', esc: .75}},
  {id: 'perolario', n: 'Perolário', t: ['agua', 'pedra'], b: [75, 80, 115, 40], cap: .2, r: 3, d: 'Dentro da concha brilha uma pérola do tamanho da lua.',
    m: {corpo: 'pera', c1: '#ff9a8a', c2: '#fff0e8', c3: '#ffffff', orelha: 'antena', cauda: 'nada', top: 'concha', esc: 1.25, manchas: '#ffd0c8'}},
  {id: 'magmimo', n: 'Magmimo', t: ['fogo', 'pedra'], b: [65, 80, 70, 45], cap: .35, hab: ['vulcao'], r: 2, d: 'Toma banho de lava morna e sai cheiroso de churrasco.',
    m: {corpo: 'bola', c1: '#6a4a4a', c2: '#ffb84a', c3: '#ff5a2a', orelha: 'chifre', cauda: 'chama', top: 'chama', esc: .9, manchas: '#ff7a3a'}},
  {id: 'cristalim', n: 'Cristalim', t: ['gelo', 'fada'], b: [50, 50, 60, 60], cap: .3, evo: [26, 'diamantina'], hab: ['neve'], r: 3, d: 'Reflete a luz do sol em mil arco-íris pequeninos.',
    m: {corpo: 'flutua', c1: '#bff4ff', c2: '#ffffff', c3: '#c88aff', orelha: 'gato', cauda: 'nuvem', top: 'cristal', esc: .75}},
  {id: 'diamantina', n: 'Diamantina', t: ['gelo', 'fada'], b: [75, 80, 85, 90], cap: .12, r: 3, d: 'Seu corpo de cristal canta quando o vento passa.',
    m: {corpo: 'flutua', c1: '#a8ecff', c2: '#ffffff', c3: '#ff8fd0', orelha: 'gato', cauda: 'nuvem', top: 'unicornio', esc: 1.2, asas: true}},
  {id: 'nuvelo', n: 'Nuvelo', t: ['vento', 'agua'], b: [55, 50, 55, 70], cap: .4, hab: ['campo', 'praia', 'neve'], r: 2, d: 'Chora chuvinha quando assiste a filmes tristes.',
    m: {corpo: 'flutua', c1: '#f4f8ff', c2: '#ffffff', c3: '#8ac8ff', orelha: 'nada', cauda: 'nada', top: 'nuvem', esc: .85}},
  {id: 'petalina', n: 'Petalina', t: ['planta'], b: [55, 60, 50, 75], cap: .45, hab: ['prado', 'bosque'], r: 1, d: 'Gatinha que usa uma flor diferente a cada estação.',
    m: {corpo: 'quad', c1: '#ffd0ea', c2: '#ffffff', c3: '#ff6fb8', orelha: 'gato', cauda: 'raposa', top: 'flor', esc: .8}},
  {id: 'cascudo', n: 'Cascudo', t: ['agua', 'planta'], b: [60, 50, 75, 30], cap: .45, evo: [22, 'cascudao'], hab: ['praia', 'bosque'], r: 1, d: 'Cultiva musgo no casco para ficar mais bonito.',
    m: {corpo: 'quad', c1: '#7affd8', c2: '#f0fff8', c3: '#4ab070', orelha: 'nada', cauda: 'bola', top: 'broto', esc: .75, casco: '#4ab070'}},
  {id: 'cascudao', n: 'Cascudão', t: ['agua', 'planta'], b: [90, 75, 105, 40], cap: .2, r: 2, d: 'Tem uma árvore inteirinha crescendo no casco.',
    m: {corpo: 'quad', c1: '#5ae8c0', c2: '#f0fff8', c3: '#3a9a5a', orelha: 'nada', cauda: 'bola', top: 'flor', esc: 1.3, casco: '#3a9a5a'}},
  {id: 'lumim', n: 'Lumim', t: ['eletrico', 'fada'], b: [45, 55, 45, 85], cap: .35, hab: ['bosque'], r: 3, d: 'Acende a barriguinha para guiar quem está perdido.',
    m: {corpo: 'flutua', c1: '#d8ff7a', c2: '#ffffd0', c3: '#7a5aff', orelha: 'antena', cauda: 'bola', top: 'estrela', esc: .65, asas: true}},
  {id: 'pinguim', n: 'Picolé', t: ['gelo', 'agua'], b: [55, 60, 60, 55], cap: .45, hab: ['neve', 'praia'], r: 1, d: 'Escorrega de barriga em qualquer superfície lisa.',
    m: {corpo: 'pera', c1: '#3a5a8a', c2: '#ffffff', c3: '#ffb84a', orelha: 'nada', cauda: 'nada', top: 'neve', esc: .8}},
  {id: 'ventinho', n: 'Ventoca', t: ['vento'], b: [50, 60, 45, 90], cap: .4, hab: ['campo', 'neve'], r: 2, d: 'Raposinha que corre junto com o vento das montanhas.',
    m: {corpo: 'quad', c1: '#e8e0ff', c2: '#ffffff', c3: '#9a8aff', orelha: 'gato', cauda: 'raposa', top: 'nada', esc: .85}},
  {id: 'estrelim', n: 'Estrelim', t: ['fada', 'eletrico'], b: [60, 70, 60, 95], cap: .12, hab: ['campo', 'neve'], r: 3, d: 'Caiu do céu numa noite de estrelas cadentes.',
    m: {corpo: 'flutua', c1: '#fff09a', c2: '#ffffff', c3: '#ff8fd0', orelha: 'nada', cauda: 'nuvem', top: 'estrela', esc: .8, asas: true}},
  {id: 'prismadon', n: 'Prismadon', t: ['fada', 'vento'], b: [106, 100, 100, 100], cap: .06, r: 4, d: 'O dragão do arco-íris. Só aparece para quem cuida bem de todos os mimos.',
    m: {corpo: 'quad', c1: '#ffffff', c2: '#fff4fa', c3: '#ff8fd0', orelha: 'chifre', cauda: 'raposa', top: 'unicornio', esc: 2.1, asas: true, arco: true}},
];
const ESP = {}; ESPECIES.forEach((e, i) => { e.num = i + 1; ESP[e.id] = e; });
/* quem vem antes na linha de evolução */
for (const e of ESPECIES) if (e.evo) ESP[e.evo[1]].antes = e.id;
const INICIAIS = ['brotim', 'chaminho', 'gotim'];

/* ---------- biomas (onde nasce cada espécie, nível base) ---------- */
const BIOMAS = {
  prado:  {nome: 'Prado Arco-Íris', nv: [2, 7]},
  bosque: {nome: 'Bosque dos Cogumelos', nv: [5, 14]},
  praia:  {nome: 'Praia Coral', nv: [6, 15]},
  campo:  {nome: 'Colinas dos Ventos', nv: [10, 20]},
  vulcao: {nome: 'Vale Vulcânico', nv: [14, 26]},
  neve:   {nome: 'Montes Nevados', nv: [18, 32]},
};

/* ---------- comidas e itens ---------- */
/* f = saciedade, af = carinho, xp, cura (fração) */
const COMIDAS = {
  amora:   {n: 'Amora-Estrela', f: 25, af: 3, xp: 6,  cura: .2, preco: 8,  cor: '#a85aff', d: 'Frutinha doce que dá em arbusto'},
  maca:    {n: 'Maçã do Prado', f: 45, af: 5, xp: 12, cura: .3, preco: 15, cor: '#ff4a5a', d: 'Crocante e suculenta'},
  bolo:    {n: 'Bolo de Nuvem', f: 80, af: 12, xp: 30, cura: .5, preco: 45, cor: '#ffd0ea', d: 'O favorito de todo mimo'},
  doce:    {n: 'Doce Arco-Íris', f: 30, af: 20, xp: 90, cura: .2, preco: 120, cor: '#7affd8', d: 'Raro: muito carinho e muita experiência'},
};
const ITENS = {
  pocao:   {n: 'Poção de Morango', cura: .5, preco: 30, d: 'Recupera metade da vida em batalha'},
  superp:  {n: 'Superpoção de Mel', cura: 1, preco: 90, d: 'Recupera toda a vida'},
  acorda:  {n: 'Chá Desperta', acorda: true, preco: 25, d: 'Acorda e tira a paralisia'},
};

/* ---------- cápsulas: melhoram com o nível do treinador ---------- */
/* bonus = multiplica a chance de captura · fuga = risco de o mimo escapar de vez depois de uma tentativa errada */
const CAPSULAS = [
  {n: 'Cápsula Bolha',     bonus: 1,   fuga: .32, nivel: 1,  custo: 0,    cor: '#ff6fb8', cor2: '#ffffff'},
  {n: 'Cápsula Doce',      bonus: 1.3, fuga: .24, nivel: 3,  custo: 250,  cor: '#ff9a4a', cor2: '#fff4c0'},
  {n: 'Cápsula Estrela',   bonus: 1.65,fuga: .17, nivel: 6,  custo: 650,  cor: '#ffd23f', cor2: '#5a3aa8'},
  {n: 'Cápsula Aurora',    bonus: 2.1, fuga: .11, nivel: 10, custo: 1400, cor: '#5ad2e6', cor2: '#c88aff'},
  {n: 'Cápsula Arco-Íris', bonus: 2.7, fuga: .06, nivel: 15, custo: 3000, cor: '#ff5a7a', cor2: '#7affd8', arco: true},
  {n: 'Cápsula Prisma',    bonus: 3.6, fuga: .02, nivel: 21, custo: 6500, cor: '#ffffff', cor2: '#c88aff', arco: true},
];

/* ---------- treinador ---------- */
const XP_TREINADOR = nv => Math.round(60 * Math.pow(nv, 1.55));

/* ---------- visual do treinador ---------- */
const PELE = ['#ffe0c8', '#f4c8a0', '#e0a878', '#c08458', '#8a5a3a', '#5a3a28'];
const CABELO_COR = ['#2a1a14', '#5a3a22', '#a8642a', '#e8c070', '#ff8fd0', '#7a5aff', '#5ad2e6', '#ff5a3a', '#f4f4f4', '#5fd36a'];
const CABELOS = [['curto', 'Curtinho'], ['rabo', 'Rabo de cavalo'], ['marias', 'Maria-chiquinha'], ['coque', 'Coque'], ['crespo', 'Black power'], ['longo', 'Longo'], ['moicano', 'Moicano'], ['careca', 'Raspado']];
const OLHOS = ['#3a2418', '#2a6ad8', '#3aa84a', '#8a5a2a', '#c85aff', '#ff5a8a'];
/* roupas: [id, nome, preço, nível do treinador] */
const ROUPAS = {
  chapeu: {nome: 'Cabeça', op: [['nada', 'Nada', 0, 1], ['bone', 'Boné', 0, 1], ['palha', 'Chapéu de palha', 60, 1], ['gorro', 'Gorro de pompom', 90, 2], ['laco', 'Laço gigante', 80, 1], ['orelhas', 'Tiara de orelhinhas', 140, 3], ['coroa', 'Coroinha', 400, 8], ['bruxa', 'Chapéu de estrelas', 600, 12]]},
  blusa:  {nome: 'Blusa', op: [['camiseta', 'Camiseta', 0, 1], ['regata', 'Regata', 0, 1], ['moletom', 'Moletom', 120, 2], ['jaqueta', 'Jaqueta', 220, 4], ['vestido', 'Vestido', 150, 2], ['macacao', 'Jardineira', 180, 3], ['capa', 'Capa de herói', 700, 14]]},
  calca:  {nome: 'Pernas', op: [['bermuda', 'Bermuda', 0, 1], ['calca', 'Calça', 0, 1], ['saia', 'Saia', 60, 1], ['meia', 'Meia listrada', 110, 3]]},
  sapato: {nome: 'Pés', op: [['tenis', 'Tênis', 0, 1], ['bota', 'Botinha', 90, 2], ['sandalia', 'Sandália', 50, 1], ['patins', 'Patins', 500, 10]]},
  mochila:{nome: 'Costas', op: [['mochila', 'Mochila', 0, 1], ['nada', 'Nada', 0, 1], ['asinhas', 'Asinhas de fada', 350, 6], ['casco', 'Mochila casco', 260, 5], ['balao', 'Balão', 120, 2]]},
};
const CORES_ROUPA = ['#ff5a7a', '#ff9a4a', '#ffd23f', '#5fd36a', '#3ab4ff', '#7a5aff', '#ff8fd0', '#ffffff', '#2a2a3a', '#7affd8', '#a8642a', '#e83a4a'];

/* ---------- guardiões (desafios dos biomas) ---------- */
const GUARDIOES = [
  {id: 'flora', n: 'Guardiã Flora', bio: 'bosque', ins: 'Insígnia Folha', cor: '#5fd36a', time: [['cogumim', 11], ['petalina', 12], ['ramulim', 14]], fala: 'O bosque só se abre para quem cuida com carinho. Vamos ver o seu time!', visual: {pele: '#c08458', cabelo: 'longo', cCabelo: '#5fd36a', blusa: 'vestido', cBlusa: '#ff8fd0', chapeu: 'palha'}},
  {id: 'marina', n: 'Guardião Marino', bio: 'praia', ins: 'Insígnia Onda', cor: '#3ab4ff', time: [['conchito', 16], ['nuvelo', 17], ['marolim', 19]], fala: 'Ondas grandes pedem coragem. Tá pronto para surfar comigo?', visual: {pele: '#8a5a3a', cabelo: 'crespo', cCabelo: '#2a1a14', blusa: 'regata', cBlusa: '#3ab4ff', chapeu: 'bone'}},
  {id: 'brasa', n: 'Guardiã Brasa', bio: 'vulcao', ins: 'Insígnia Chama', cor: '#ff7a3a', time: [['magmimo', 22], ['seixim', 22], ['brasito', 24]], fala: 'Aqui no vulcão é quentinho, mas a batalha vai ser fervendo!', visual: {pele: '#f4c8a0', cabelo: 'moicano', cCabelo: '#ff5a3a', blusa: 'jaqueta', cBlusa: '#2a2a3a', chapeu: 'nada'}},
  {id: 'gelo', n: 'Guardião Nevado', bio: 'neve', ins: 'Insígnia Cristal', cor: '#8fe8ff', time: [['pinguim', 27], ['cristalim', 28], ['nevasco', 29], ['zunzao', 28]], fala: 'No topo do mundo, até o vento obedece. Mostre o que aprendeu!', visual: {pele: '#ffe0c8', cabelo: 'curto', cCabelo: '#f4f4f4', blusa: 'moletom', cBlusa: '#7a5aff', chapeu: 'gorro'}},
];
/* treinadores que andam pelo vale */
const TREINADORES = [
  {n: 'Lia Pipoca', bio: 'prado', time: [['zunzi', 5], ['plumim', 5]]},
  {n: 'Teo Bolinha', bio: 'prado', time: [['petalina', 6], ['seixim', 7]]},
  {n: 'Nina Sereia', bio: 'praia', time: [['pinguim', 12], ['cascudo', 13]]},
  {n: 'Davi Folhagem', bio: 'bosque', time: [['melzinho', 10], ['mimelo', 11]]},
  {n: 'Rafa Ventania', bio: 'campo', time: [['ventinho', 16], ['plumaria', 17]]},
  {n: 'Cris Carvão', bio: 'vulcao', time: [['magmimo', 20], ['chaminho', 21], ['seixim', 20]]},
  {n: 'Bia Floquinho', bio: 'neve', time: [['nevelim', 24], ['nuvelo', 25], ['cristalim', 25]]},
];

return {TIPOS, efetivo, GOLPES, APRENDE, golpesAte, ESPECIES, ESP, INICIAIS, BIOMAS, COMIDAS, ITENS, CAPSULAS, XP_TREINADOR, PELE, CABELO_COR, CABELOS, OLHOS, ROUPAS, CORES_ROUPA, GUARDIOES, TREINADORES};
})();
