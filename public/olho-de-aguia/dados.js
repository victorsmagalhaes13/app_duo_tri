/* Olho de Águia — dados: armas, melhorias, equipamentos, patentes, campanha e solicitações. */
(function(){
'use strict';
const A = window.Aguia = {};

A.sorteio = function(seed){
  return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
};

/* ===== Armas =====
   zoom: aumento máximo · estab: balanço da mira (menor = mais firme) · pente: tiros · ferrolho/recarga: segundos
   vel: velocidade da bala (maior = chega antes e o vento empurra menos) */
A.ARMAS = [
  {id: 'quiriquiri', nome: 'Quiriquiri', tipo: 'Ferrolho leve', preco: 0, zoom: 5, estab: 1, pente: 5, ferrolho: .95, recarga: 2.1, vel: 1, cano: .62, coronha: 'madeira', desc: 'O fuzil de serviço. Simples e confiável para começar.'},
  {id: 'acaua', nome: 'Acauã', tipo: 'Semiautomático', preco: 3200, zoom: 6, estab: .95, pente: 10, ferrolho: .42, recarga: 2.3, vel: .98, cano: .56, coronha: 'tatica', desc: 'Atira sem engatilhar. Ótimo contra drones e grupos.'},
  {id: 'carcara', nome: 'Carcará', tipo: 'Precisão', preco: 8500, zoom: 8, estab: .74, pente: 6, ferrolho: .85, recarga: 2.1, vel: 1.22, cano: .72, coronha: 'chassi', desc: 'Cano pesado e bipé: firme para longas distâncias.'},
  {id: 'gaviao', nome: 'Gavião-Real', tipo: 'Precisão de elite', preco: 19000, zoom: 10, estab: .6, pente: 8, ferrolho: .7, recarga: 1.9, vel: 1.42, cano: .78, coronha: 'chassi', desc: 'Usado pelas equipes especiais. Bala rápida, pouco vento.'},
  {id: 'harpia', nome: 'Harpia', tipo: 'Longo alcance', preco: 42000, zoom: 14, estab: .42, pente: 7, ferrolho: .78, recarga: 2, vel: 1.85, cano: .92, coronha: 'pesada', desc: 'A rainha das alturas. Nada fica longe demais.'}
];
A.PECAS = [
  {id: 'luneta', nome: 'Luneta', efeito: '+12% de aumento'},
  {id: 'cano', nome: 'Cano', efeito: 'bala 8% mais rápida, menos vento'},
  {id: 'coronha', nome: 'Coronha', efeito: 'mira 9% mais firme'},
  {id: 'ferrolho', nome: 'Ferrolho', efeito: 'engatilha e recarrega 8% mais rápido'},
  {id: 'carregador', nome: 'Carregador', efeito: '+1 tiro no pente'}
];
A.NIVEL_PECA = 5;
A.PINTURAS = [
  {id: 'grafite', nome: 'Grafite', cor: '#2b2f36', preco: 0}, {id: 'areia', nome: 'Areia', cor: '#c49a5e', preco: 300},
  {id: 'mata', nome: 'Mata', cor: '#3f6b35', preco: 300}, {id: 'rubi', nome: 'Rubi', cor: '#c2182b', preco: 700},
  {id: 'cobalto', nome: 'Cobalto', cor: '#1550c8', preco: 700}, {id: 'ouro', nome: 'Ouro', cor: '#e0a52a', preco: 2500}
];
A.EQUIP = [
  {id: 'supressor', nome: 'Supressor', precos: [1800], efeito: 'O tiro não alerta todo mundo, só quem está por perto.'},
  {id: 'noturno', nome: 'Visor térmico', precos: [2800], efeito: 'Tecla N (ou botão Térmica): pessoas e drones brilham na mira.'},
  {id: 'calculadora', nome: 'Calculadora balística', precos: [4500], efeito: 'Um anel azul na mira mostra onde a bala cai com o vento.'},
  {id: 'folego', nome: 'Treino de fôlego', precos: [900, 2200, 5000], efeito: 'Segura a respiração 25% mais tempo por nível.'}
];
A.custoPeca = (arma, n) => Math.round((260 + arma.preco * .055) * Math.pow(n + 1, 1.35) / 10) * 10;
A.atributos = function(arma, p, equip){
  const c = 1 + .08 * (p.cano || 0), f = 1 - .08 * (p.ferrolho || 0);
  return {zoom: arma.zoom * (1 + .12 * (p.luneta || 0)), vel: arma.vel * c, vento: 1 / (arma.vel * c), estab: arma.estab * (1 - .09 * (p.coronha || 0)),
    ferrolho: arma.ferrolho * f, recarga: arma.recarga * f, pente: arma.pente + (p.carregador || 0), folego: 4.5 * (1 + .25 * ((equip && equip.folego) || 0))};
};

/* ===== Patentes ===== */
A.PATENTES = ['Recruta', 'Observador', 'Vigia', 'Atirador', 'Atirador de 1ª', 'Cabo', 'Cabo de elite', 'Sargento', '1º Sargento', 'Subtenente', 'Tenente', '1º Tenente',
  'Capitão', 'Capitão de elite', 'Major', 'Tenente-coronel', 'Coronel', 'Comandante', 'Lenda', 'Olho de Águia'];
A.xpDe = n => Math.round(900 * Math.pow(n, 1.55) / 50) * 50;  /* xp total para chegar ao nível n (0 = primeiro) */
A.nivelDe = xp => { let n = 0; while (n < A.PATENTES.length - 1 && xp >= A.xpDe(n + 1)) n++; return n; };

/* ===== Missões ===== */
A.TIPOS = {
  resgate:   {nome: 'Resgate', cor: '#ff7a59', mult: 1.1, alvo: 'Sequestradores', ajuda: 'Neutralize todos os sequestradores sem ferir os reféns.'},
  procurado: {nome: 'Procurado', cor: '#ffc145', mult: 1, alvo: 'Procurados', ajuda: 'Ache no meio das pessoas quem bate com a ficha. Um engano encerra a missão.'},
  protecao:  {nome: 'Proteção', cor: '#4cc9f0', mult: 1.25, alvo: 'Invasores', ajuda: 'Eles chegam em ondas. Não deixe ninguém alcançar a testemunha.'},
  drones:    {nome: 'Drones', cor: '#b388ff', mult: .95, alvo: 'Drones', ajuda: 'Derrube todos os drones antes que o tempo acabe.'},
  fuga:      {nome: 'Fuga', cor: '#5fe08a', mult: 1.05, alvo: 'Carro', ajuda: 'Pare o carro da ficha: um tiro no pneu ou dois na lataria. Não acerte os outros.'}
};
A.LUGARES = {cidade: 'Centro', orla: 'Orla', porto: 'Porto', neve: 'Serra nevada'};
A.HORAS = {manha: 'Manhã', dia: 'Meio-dia', tarde: 'Pôr do sol', noite: 'Noite', chuva: 'Chuva'};

/* parâmetros por dificuldade (1 a 10); r = sorteio */
function gera(tipo, d, r){
  const sinal = r() < .5 ? -1 : 1, meio = v => Math.round(v * 2) / 2;
  const m = {tipo, dif: d, dist: Math.round((270 + d * 50) / 10) * 10, wind: d < 2 ? 0 : sinal * meio(.4 + r() * d * .24), threat: 11.4 - d * .42,
    cool: [11.5 - d * .72, 18.5 - d * .95], speed: .55 + d * .06, shield: 0, roof: false, time: 120};
  if (tipo === 'resgate') Object.assign(m, {cap: Math.round(1.6 + d * .58), hos: Math.round(1 + d * .4), shield: d > 3 ? .1 + d * .035 : 0, roof: d > 2 && r() < .7, time: 122 - d});
  if (tipo === 'procurado') Object.assign(m, {cap: 1 + Math.floor(d / 4), civis: 7 + d, time: 105 - d * 4, hos: 0});
  if (tipo === 'protecao') Object.assign(m, {cap: Math.round(4 + d * .9), hos: d > 5 ? 2 : 1, onda: 7.5 - d * .42, time: 180, threat: 7.5 - d * .3, speed: .85 + d * .06});
  if (tipo === 'drones') Object.assign(m, {cap: Math.round(3.5 + d * .75), hos: 0, time: 100 - d * 2, speed: .6 + d * .07});
  if (tipo === 'fuga') Object.assign(m, {cap: 1, hos: 0, time: 80 - d * 3, speed: 4.5 + d * .55, trafego: 5 + Math.round(d * .5)});
  return m;
}
const C = (nome, tipo, lugar, hora, estilo, d, brief, mais) => ({nome, tipo, lugar, hora, estilo, d, brief, mais});
/* as dez primeiras mantêm nome e parâmetros de quando o jogo só tinha elas (os recordes continuam valendo) */
const CAMPANHA = [
  C('Primeiro turno', 'resgate', 'cidade', 'dia', 'concreto', 1, 'Dois sequestradores invadiram um escritório do outro lado da avenida. Sem vento e perto: bom para pegar o jeito.', {cap: 2, hos: 1, wind: 0, dist: 280, roof: false}),
  C('Hotel Aurora', 'resgate', 'orla', 'tarde', 'hotel', 2, 'Hóspedes rendidos em dois andares e um vigia andando pelo telhado.', {cap: 3, hos: 2, wind: 0, dist: 360, time: 120, threat: 10, cool: [9, 16], speed: .65, roof: true}),
  C('Vento sul', 'resgate', 'orla', 'dia', 'concreto', 3, 'Primeira missão com vento. Use os pontos da mira para compensar.', {cap: 3, hos: 2, wind: 1, dist: 420, time: 115, roof: false}),
  C('Escritório 14', 'resgate', 'cidade', 'tarde', 'vidro', 4, 'Quatro sequestradores espalhados por andares diferentes. Escolha bem a ordem.', {cap: 4, hos: 3, wind: -1.5, dist: 480, time: 110, shield: 0, roof: false}),
  C('Escudo humano', 'resgate', 'cidade', 'noite', 'tijolo', 4, 'Os sequestradores se escondem atrás dos reféns. Só o que aparece de lado é alvo: segure o fôlego.', {cap: 3, hos: 3, wind: .5, dist: 400, time: 110, shield: .7, roof: false}),
  C('Noite fechada', 'resgate', 'porto', 'noite', 'armazem', 5, 'Salas apagadas e cinco alvos. Fique de olho nos alertas.', {cap: 5, hos: 3, wind: -1, dist: 520, time: 110, shield: .25, roof: true}),
  C('Chuva no centro', 'resgate', 'cidade', 'chuva', 'concreto', 6, 'Chuva forte e vento: a luneta balança mais.', {cap: 5, hos: 4, wind: 2, dist: 560, time: 110, shield: .25, roof: false}),
  C('Alvos em movimento', 'resgate', 'orla', 'tarde', 'vidro', 7, 'Eles não param quietos e a bala demora. Adiante a mira.', {cap: 5, hos: 3, wind: -1.5, dist: 620, time: 105, speed: 1.3, shield: 0, roof: true}),
  C('Torre Central', 'resgate', 'cidade', 'noite', 'vidro', 8, 'Seis sequestradores na torre mais alta da cidade.', {cap: 6, hos: 4, wind: 2.5, dist: 680, time: 110, shield: .35, roof: true}),
  C('Último recurso', 'resgate', 'porto', 'chuva', 'armazem', 9, 'O sequestro que ninguém conseguiu resolver. Tudo o que você aprendeu, ao mesmo tempo.', {cap: 7, hos: 5, wind: -2.5, dist: 760, time: 115, shield: .4, roof: true}),
  C('O rosto na multidão', 'procurado', 'cidade', 'manha', 'tijolo', 2, 'Um foragido se mistura aos moradores. Compare cada pessoa com a ficha antes de atirar.', {wind: 0}),
  C('Testemunha-chave', 'protecao', 'orla', 'manha', 'hotel', 2, 'A testemunha está no quarto. Ninguém pode chegar até ela.'),
  C('Céu ocupado', 'drones', 'porto', 'dia', 'armazem', 3, 'Drones espiões mapeiam o porto. Derrube todos.'),
  C('Sinal vermelho', 'fuga', 'cidade', 'tarde', 'concreto', 3, 'O carro da quadrilha circula pela avenida. Um tiro no pneu resolve.'),
  C('Refúgio na serra', 'resgate', 'neve', 'manha', 'chale', 5, 'Uma pousada isolada pela neve e uma família em perigo.'),
  C('Dois procurados', 'procurado', 'orla', 'tarde', 'hotel', 5, 'A dupla está hospedada com nomes falsos. São dois rostos para achar.', {cap: 2}),
  C('Doca 9', 'protecao', 'porto', 'noite', 'armazem', 5, 'O informante espera a escolta na doca. A quadrilha chegou antes.'),
  C('Enxame', 'drones', 'neve', 'dia', 'chale', 6, 'Um enxame sobe a serra levando contrabando.'),
  C('Ladrão de joias', 'procurado', 'cidade', 'noite', 'vidro', 6, 'O ladrão está na festa e já trocou de roupa uma vez. A ficha é de agora há pouco.', {cap: 1}),
  C('Fuga na nevasca', 'fuga', 'neve', 'manha', 'chale', 6, 'Só há uma estrada para descer a serra. Ele vai passar por você.'),
  C('Cobertura', 'resgate', 'orla', 'noite', 'hotel', 7, 'A festa da cobertura virou cativeiro.', {roof: true}),
  C('Tempestade no porto', 'protecao', 'porto', 'chuva', 'armazem', 7, 'Duas testemunhas, ondas rápidas e um temporal.'),
  C('Trânsito pesado', 'fuga', 'orla', 'dia', 'concreto', 7, 'A avenida da praia está cheia. Um erro e a multa é sua.', {trafego: 10}),
  C('Rotor quebrado', 'drones', 'cidade', 'chuva', 'vidro', 8, 'Drones, chuva e vento cruzado entre os prédios.'),
  C('Três sombras', 'procurado', 'porto', 'tarde', 'armazem', 8, 'O trio que comanda o contrabando apareceu junto pela primeira vez.', {cap: 3}),
  C('Pousada tomada', 'resgate', 'neve', 'noite', 'chale', 8, 'Noite gelada, janelas acesas e muita gente rendida.'),
  C('Última audiência', 'protecao', 'cidade', 'manha', 'concreto', 9, 'O julgamento é hoje. A quadrilha vai tentar de tudo.'),
  C('Rei da estrada', 'fuga', 'cidade', 'noite', 'vidro', 9, 'O piloto mais rápido da quadrilha, no meio do trânsito da noite.'),
  C('Céu de aço', 'drones', 'orla', 'tarde', 'vidro', 10, 'O maior enxame já visto contra o pôr do sol.'),
  C('Olho de Águia', 'resgate', 'cidade', 'noite', 'vidro', 10, 'O chefão em pessoa, no topo da cidade. É para isso que você treinou.', {cap: 8, hos: 5, roof: true, shield: .45, dist: 800})
];
A.CAPITULOS = ['Plantão', 'Linha de tiro', 'Caçada', 'Serra e mar', 'Nome falso', 'Fim de jogo'];
A.MISSOES = CAMPANHA.map((c, i) => Object.assign(gera(c.tipo, c.d, A.sorteio(i * 7919 + 101)), {n: i + 1, seed: i * 7919 + 101, nome: c.nome, lugar: c.lugar, hora: c.hora, estilo: c.estilo,
  brief: c.brief, paga: Math.round((320 + i * 95 + c.d * 45) / 10) * 10}, c.mais || {}));

/* ===== Solicitações ===== */
const PEDIDOS = {
  resgate: [['Polícia Civil', 'Assalto virou sequestro', 'O grupo ficou encurralado no prédio e rendeu quem estava lá dentro.'], ['Banco Horizonte', 'Agência tomada', 'Funcionários presos no andar administrativo. Pagamos pela discrição.'],
    ['Rede Aurora', 'Hóspedes rendidos', 'Turistas estão no meio disso. Precisamos deles inteiros.'], ['Consulado de Valmora', 'Comitiva em perigo', 'Nossa delegação foi feita refém. Aja antes da imprensa.']],
  procurado: [['Interpol', 'Foragido localizado', 'Ele foi visto neste endereço. Confira a ficha antes de qualquer coisa.'], ['Museu Nacional', 'O falsário', 'O homem que trocou nossos quadros está no prédio. Não o confunda.'],
    ['Delegacia de Capturas', 'Mandado em aberto', 'Dez anos fugindo. Hoje ele apareceu.'], ['Seguradora Atlântica', 'Mestre dos disfarces', 'As roupas da ficha foram vistas há minutos.']],
  protecao: [['Ministério Público', 'Guarde a testemunha', 'Sem o depoimento dela, a quadrilha sai livre.'], ['Jornal da Manhã', 'A repórter sabe demais', 'Ela publica tudo amanhã. Garanta que haja amanhã.'],
    ['Vara Criminal', 'Juiz ameaçado', 'Recebemos o aviso de que vão tentar hoje.'], ['Instituto de Pesquisa', 'A cientista', 'Querem a fórmula. Nós queremos a cientista a salvo.']],
  drones: [['Aeroporto Regional', 'Espaço aéreo invadido', 'Nenhum avião pousa enquanto isso estiver no ar.'], ['Autoridade Portuária', 'Olhos no céu', 'Estão filmando nossas cargas. Derrube.'],
    ['Construtora Pilar', 'Espionagem industrial', 'Os drones voltaram. Desta vez, não devem voltar para casa.'], ['Defesa Civil', 'Drones sem dono', 'Voam baixo demais, perto de gente demais.']],
  fuga: [['Polícia Rodoviária', 'Carro em fuga', 'Pare o carro sem machucar ninguém na avenida.'], ['Joalheria Imperial', 'O carro do assalto', 'As joias estão no porta-malas. Mire nos pneus.'],
    ['Transportadora Leste', 'Carga roubada', 'Ele roda em círculos esperando o contato.'], ['Delegacia de Furtos', 'Motorista procurado', 'Conhecemos o carro. Falta alguém que acerte.']]
};
const ESTILOS = {cidade: ['concreto', 'vidro', 'tijolo'], orla: ['hotel', 'concreto', 'vidro'], porto: ['armazem', 'tijolo'], neve: ['chale']};
let seq = 0;
A.novoPedido = function(nivel, abertos){
  const seed = (Math.random() * 1e9) | 0, r = A.sorteio(seed), pick = a => a[Math.floor(r() * a.length)];
  const usados = abertos.map(p => p.tipo), livres = Object.keys(A.TIPOS).filter(t => !usados.includes(t));
  const tipo = pick(livres.length ? livres : Object.keys(A.TIPOS));
  /* cada leva mistura pedidos fáceis e difíceis: pagar mais é escolha do jogador */
  const teto = Math.min(10, 2 + nivel * .5), d = Math.max(1, Math.min(10, Math.round(teto * (.45 + r() * .65))));
  const lugar = pick(Object.keys(A.LUGARES)), hora = pick(lugar === 'neve' ? ['manha', 'dia', 'tarde', 'noite'] : Object.keys(A.HORAS));
  const [cliente, nome, brief] = pick(PEDIDOS[tipo]), urgente = r() < .22;
  const m = Object.assign(gera(tipo, d, r), {n: 0, seed, nome, cliente, brief, lugar, hora, estilo: pick(ESTILOS[lugar]), urgente});
  m.paga = Math.round((260 + 210 * Math.pow(d, 1.22)) * A.TIPOS[tipo].mult * (.9 + r() * .25) * (urgente ? 1.5 : 1) / 10) * 10;
  m.id = ++seq; m.prazo = m.resta = urgente ? 40 : 75 + r() * 60;
  return m;
};
})();
