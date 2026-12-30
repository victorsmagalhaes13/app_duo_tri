/* Miolim City — jardins de atividades: yoga, leitura, estudo, desafios e descanso, espalhados pelos vãos verdes entre as ruas.
   São livres: não rendem nem custam miocoins, e nada do que a pessoa faz aqui é guardado.
   Aqui ficam onde cada jardim está e o conteúdo; o desenho 3D está em jardins3d.ts e as telas em components/CidadeJardins.tsx. */

import type { Postura } from './avatar';
import { TREINOS, type TreinoId } from './lugares';

export type JardimId = 'yoga' | 'leitura' | 'estudo' | 'desafios' | 'relaxar';
/** Atividades dos jardins e aparelhos da academia (lugares.ts). */
export type AtividadeId = JardimId | TreinoId;
/** acao = o que o botão diz quando há um lugar livre ao alcance. */
export type Atividade = { id: AtividadeId; nome: string; acao: string; cor: string };
/** Na ordem em que se repetem em volta da cidade. */
export const ATIVIDADES: (Atividade & { id: JardimId })[] = [
  { id: 'yoga', nome: 'Jardim do Yoga', acao: 'Praticar yoga', cor: '#b99cff' },
  { id: 'leitura', nome: 'Jardim da Leitura', acao: 'Sentar para ler', cor: '#ffd27a' },
  { id: 'desafios', nome: 'Jardim dos Desafios', acao: 'Fazer um desafio', cor: '#ff7f8e' },
  { id: 'relaxar', nome: 'Jardim do Descanso', acao: 'Deitar e relaxar', cor: '#5ad2e6' },
  { id: 'estudo', nome: 'Jardim do Estudo', acao: 'Sentar para estudar', cor: '#6fdc8c' },
];
export const atividade = (id: AtividadeId): Atividade => [...ATIVIDADES, ...TREINOS].find(a => a.id === id)!;

/* ---------- Onde ficam ---------- */

/** `ry` = para onde a entrada olha (a rua mais próxima); (px, pz) = onde quem chega aparece. */
export type Jardim = { tipo: JardimId; x: number; z: number; ry: number; px: number; pz: number };
export const JARDINS = 10, JARDIM_R = 4.8;

/** Escolhe os vãos livres. `folga(x, z)` = distância até a coisa mais próxima (rua, estande, caminho, sala, vila ou borda).
    Metade fica perto da praça e metade mais longe; sem vão para um deles, ele não existe. */
export function espalharJardins(raio: number, folga: (x: number, z: number) => number, rua: (x: number, z: number) => [number, number]): Jardim[] {
  const livres: [number, number][] = [], l: Jardim[] = [];
  for (let x = -Math.ceil(raio / 3) * 3; x <= raio; x += 3) for (let z = -Math.ceil(raio / 3) * 3; z <= raio; z += 3) if (Math.hypot(x, z) < raio && folga(x, z) >= JARDIM_R + 0.5) livres.push([x, z]);
  for (let k = 0; k < JARDINS; k++) {
    const a = ((k + 0.5) / JARDINS) * Math.PI * 2, d = raio * (k % 2 ? 0.8 : 0.5), ax = Math.sin(a) * d, az = Math.cos(a) * d;
    let m: [number, number] | null = null, menor = Infinity;
    for (const p of livres) { const q = Math.hypot(p[0] - ax, p[1] - az); if (q < menor && l.every(j => Math.hypot(j.x - p[0], j.z - p[1]) > 22)) { menor = q; m = p; } }
    if (!m) continue;
    const [rx, rz] = rua(m[0], m[1]), ry = Math.atan2(rx - m[0], rz - m[1]);
    l.push({ tipo: ATIVIDADES[k % ATIVIDADES.length].id, x: m[0], z: m[1], ry, px: m[0] + Math.sin(ry) * (JARDIM_R - 0.3), pz: m[1] + Math.cos(ry) * (JARDIM_R - 0.3) });
  }
  return l;
}

/* ---------- Yoga ---------- */

/** Aula: cada posição dura `s` segundos. O avatar faz junto e quem está perto vê. */
export const AULA: { postura: Postura; nome: string; dica: string; s: number }[] = [
  { postura: 'lotus', nome: 'Postura fácil', dica: 'Sente com as pernas cruzadas, alongue as costas e respire pelo nariz.', s: 30 },
  { postura: 'montanha', nome: 'Montanha', dica: 'De pé, pés firmes no chão. Leve os braços para o alto e cresça.', s: 25 },
  { postura: 'flexao', nome: 'Flexão para a frente', dica: 'Dobre pelo quadril e solte a cabeça. Pode dobrar os joelhos.', s: 25 },
  { postura: 'cachorro', nome: 'Cachorro olhando para baixo', dica: 'Mãos no chão, quadril para o alto, o corpo faz um V invertido.', s: 30 },
  { postura: 'guerreiro', nome: 'Guerreiro 2', dica: 'Pernas afastadas, braços abertos na altura dos ombros.', s: 25 },
  { postura: 'triangulo', nome: 'Triângulo', dica: 'Incline o tronco para o lado: uma mão desce, a outra aponta para o céu.', s: 25 },
  { postura: 'aviao', nome: 'Guerreiro 3', dica: 'Equilibre em uma perna, com o tronco e a outra perna na horizontal.', s: 20 },
  { postura: 'savasana', nome: 'Postura do descanso', dica: 'Deite de costas, solte os braços e deixe a respiração voltar ao normal.', s: 45 },
];

/* ---------- Relaxar ---------- */

/** Respiração guiada: o que fazer e por quantos segundos. */
export const RESPIRA: { nome: string; s: number; cheio: boolean }[] = [
  { nome: 'Inspire', s: 4, cheio: true }, { nome: 'Segure', s: 2, cheio: true }, { nome: 'Solte o ar', s: 6, cheio: false },
];

/* ---------- Leitura ---------- */

/** Fábulas antigas, de domínio público, recontadas para a cidade. */
export const LEITURAS: { id: string; titulo: string; origem: string; paginas: string[] }[] = [
  { id: 'cegonha', titulo: 'A raposa e a cegonha', origem: 'Fábula de Esopo, recontada', paginas: [
    'A raposa convidou a cegonha para jantar e serviu uma sopa cheirosa em dois pratos rasos. Lambeu o seu num instante. A cegonha, com aquele bico comprido, só conseguia bater na louça.\n\n"Não gostou da sopa?", perguntou a raposa, segurando o riso.\n\n"Estou sem fome", disse a cegonha. "Mas faço questão de retribuir. Venha à minha casa amanhã."',
    'No dia seguinte, o cheiro do ensopado chegava até a estrada. A raposa entrou com a barriga roncando e encontrou a mesa posta: dois jarros altos, de gargalo estreito.\n\nA cegonha enfiou o bico no seu e comeu com toda a calma. A raposa rodeou o outro, lambeu a borda, tentou a pata, tentou o focinho. Nada.',
    '"Não gostou do ensopado?", perguntou a cegonha.\n\nA raposa abriu a boca para reclamar, lembrou dos pratos rasos e fechou de novo.\n\nVoltou para casa com fome e pensando. Na semana seguinte, convidou a cegonha outra vez. Na mesa havia um prato raso e um jarro alto.',
  ] },
  { id: 'vento', titulo: 'O vento e o sol', origem: 'Fábula de Esopo, recontada', paginas: [
    'O vento e o sol discutiam sobre quem era mais forte. Lá embaixo, na estrada, vinha um viajante de casaco.\n\n"Quem tirar o casaco dele ganha", propôs o vento. O sol concordou e se escondeu atrás de uma nuvem para assistir.',
    'O vento soprou. O viajante segurou o chapéu. O vento soprou mais, dobrou as árvores, levantou a poeira da estrada. O homem fechou todos os botões e cruzou os braços por cima.\n\nQuanto mais o vento soprava, mais ele se agarrava ao casaco. Por fim, o vento cansou.',
    'O sol saiu de trás da nuvem, sem pressa. Esquentou a estrada, as pedras, as costas do viajante. Ele abriu um botão. Depois outro. Alguns passos adiante, tirou o casaco, pendurou no braço e foi se sentar na sombra.\n\n"Como você fez isso?", perguntou o vento.\n\n"Eu não fiz", disse o sol. "Foi ele que quis."',
  ] },
  { id: 'leite', titulo: 'A moça e o pote de leite', origem: 'Fábula de La Fontaine, recontada', paginas: [
    'Pierrete ia para a feira com um pote de leite na cabeça e fazia contas pelo caminho.\n\n"Vendo o leite e compro cem ovos. Dos ovos nascem os pintinhos. Alguns a raposa leva, mas sobram o bastante para trocar por um porco."',
    '"O porco engorda quase sozinho. Quando estiver grande, vendo e compro uma vaca. E a vaca vai ter um bezerro, que vai pular no meio do rebanho, assim!"\n\nE Pierrete pulou.',
    'O pote se espatifou na estrada. Adeus, bezerro, vaca, porco e pintinhos.\n\nEla olhou para a poça branca, que um gato já vinha conferir, e suspirou. Depois riu, porque o pulo tinha sido muito bom.\n\n"Amanhã tem mais leite", disse. "E eu levo as duas mãos no pote."',
  ] },
  { id: 'corvo', titulo: 'O corvo e o jarro', origem: 'Fábula de Esopo, recontada', paginas: [
    'Era o verão mais seco de que os bichos se lembravam. Um corvo, quase sem forças para voar, viu um jarro no quintal de uma casa vazia.\n\nHavia água lá dentro, mas só no fundo. Ele enfiou a cabeça até onde o gargalo deixou. O bico não alcançava.',
    'Tentou empurrar o jarro para derramar a água, mas era pesado demais. Sentou ao lado dele e ficou olhando para o chão, que era de pedrinhas.\n\nPegou uma e deixou cair no jarro. A água fez um barulhinho. Pegou outra.',
    'Na décima pedrinha, nada parecia ter mudado. Na trigésima, ele achou que via a água mais perto. Continuou.\n\nO sol já estava baixo quando a água chegou à borda. O corvo bebeu, descansou e bebeu de novo. Antes de ir embora, deixou uma pedrinha ao lado do jarro, para o próximo entender a ideia.',
  ] },
];

/* ---------- Estudo ---------- */

/** Cartões de pergunta e resposta, por assunto. Assunto novo = entrada aqui. */
export const CARTOES: { id: string; nome: string; itens: [string, string][] }[] = [
  { id: 'ciencias', nome: 'Ciências', itens: [
    ['Que gás as plantas absorvem do ar para fazer fotossíntese?', 'O gás carbônico (CO₂).'],
    ['Qual é o maior órgão do corpo humano?', 'A pele.'],
    ['Por que vemos o relâmpago antes de ouvir o trovão?', 'Porque a luz viaja muito mais rápido do que o som.'],
    ['Qual planeta do Sistema Solar fica mais perto do Sol?', 'Mercúrio.'],
    ['Quais células do sangue levam o oxigênio?', 'Os glóbulos vermelhos, também chamados de hemácias.'],
    ['Como se chama a passagem da água do estado líquido para o gasoso?', 'Vaporização. Quando é lenta, como na roupa secando no varal, é a evaporação.'],
    ['O que causa as estações do ano?', 'A inclinação do eixo da Terra, enquanto ela gira em volta do Sol.'],
    ['Quantos ossos tem, em geral, um adulto?', '206.'],
  ] },
  { id: 'geografia', nome: 'Geografia', itens: [
    ['Qual é o maior oceano da Terra?', 'O Pacífico.'],
    ['Quantos estados tem o Brasil?', '26 estados, mais o Distrito Federal.'],
    ['Que linha imaginária divide a Terra em hemisférios Norte e Sul?', 'A linha do Equador.'],
    ['Qual é a capital da Austrália?', 'Camberra.'],
    ['Qual bioma só existe no Brasil?', 'A Caatinga.'],
    ['Quais países da América do Sul não fazem fronteira com o Brasil?', 'Chile e Equador.'],
    ['Qual é a montanha mais alta do mundo acima do nível do mar?', 'O Everest, no Himalaia, com cerca de 8.849 metros.'],
    ['Em que continente fica o Egito?', 'Na África. Uma parte dele, a península do Sinai, fica na Ásia.'],
  ] },
  { id: 'portugues', nome: 'Português', itens: [
    ['"Mas" ou "mais": eu queria ir, ___ estava chovendo.', '"Mas", porque indica oposição. "Mais" indica quantidade.'],
    ['Qual é o plural de "cidadão"?', 'Cidadãos.'],
    ['Que figura de linguagem há em "chorei rios de lágrimas"?', 'Hipérbole, o exagero proposital.'],
    ['"Há" ou "a": moro aqui ___ dez anos.', '"Há", porque é tempo que já passou.'],
    ['O que é um sinônimo?', 'Uma palavra de sentido igual ou parecido, como "contente" e "alegre".'],
    ['Por que "saúde" tem acento?', 'Porque o "u" forma hiato com o "a" e fica sozinho na sílaba: sa-ú-de.'],
    ['Quem escreveu "Dom Casmurro"?', 'Machado de Assis.'],
    ['"Onde" ou "aonde": ___ você vai?', '"Aonde", porque quem vai, vai a algum lugar.'],
  ] },
  { id: 'matematica', nome: 'Matemática', itens: [
    ['Quanto é 15% de 200?', '30.'],
    ['Quanto somam os ângulos internos de um triângulo?', '180 graus.'],
    ['Qual é o único número primo par?', 'O 2.'],
    ['Quanto é 7 × 8?', '56.'],
    ['Como se calcula a área de um triângulo?', 'Base vezes altura, dividido por 2.'],
    ['Quanto é 3/4 em porcentagem?', '75%.'],
    ['Qual é a raiz quadrada de 144?', '12.'],
    ['Quanto é 2 elevado a 5?', '32.'],
  ] },
];
/** Tempos do relógio de foco, em minutos. */
export const FOCOS = [5, 15, 25];

/* ---------- Desafios ---------- */

/** A primeira opção é a certa; a tela embaralha. */
export const CHARADAS: { p: string; o: [string, string, string]; r: string }[] = [
  { p: 'Quanto mais se tira, maior fica. O que é?', o: ['Um buraco', 'Uma dívida', 'Uma fila'], r: 'Quanto mais terra você tira, maior o buraco.' },
  { p: 'Um tijolo pesa 1 quilo mais meio tijolo. Quanto pesa o tijolo?', o: ['2 quilos', '1 quilo e meio', '3 quilos'], r: 'Se meio tijolo mais 1 quilo dá um tijolo, a outra metade pesa 1 quilo.' },
  { p: 'Você está numa corrida e passa quem está em segundo lugar. Em que lugar você fica?', o: ['Segundo', 'Primeiro', 'Terceiro'], r: 'Você toma o lugar de quem passou, e o primeiro continua na frente.' },
  { p: 'Qual é o próximo número: 2, 3, 5, 8, 13…?', o: ['21', '18', '19'], r: 'Cada número é a soma dos dois anteriores: 8 + 13 = 21.' },
  { p: 'Três gatos pegam três ratos em três minutos. Quantos gatos pegam cem ratos em cem minutos?', o: ['3 gatos', '100 gatos', '33 gatos'], r: 'Os três gatos juntos pegam um rato por minuto. Em cem minutos, são cem ratos.' },
  { p: 'Uma planta dobra de tamanho todo dia e cobre o lago em 30 dias. Em que dia ela cobria metade?', o: ['No 29º dia', 'No 15º dia', 'No 20º dia'], r: 'Se ela dobra a cada dia, na véspera cobria a metade.' },
  { p: 'O que tem dentes, mas não morde?', o: ['Um pente', 'Um peixe', 'Uma porta'], r: 'Os dentes do pente só pegam cabelo.' },
  { p: 'Um pai e um filho têm juntos 36 anos. O pai tem 30 a mais que o filho. Quantos anos tem o filho?', o: ['3 anos', '6 anos', '5 anos'], r: 'O filho tem 3 e o pai, 33: a diferença é 30 e a soma, 36.' },
  { p: 'Alguns meses têm 31 dias. Quantos têm 28?', o: ['Todos os 12', 'Só fevereiro', 'Nenhum'], r: 'Todo mês tem pelo menos 28 dias.' },
  { p: 'Você tem um fósforo e entra num quarto escuro com uma vela, um lampião e uma lareira. O que acende primeiro?', o: ['O fósforo', 'A vela', 'O lampião'], r: 'Sem acender o fósforo, nada mais acende.' },
];
