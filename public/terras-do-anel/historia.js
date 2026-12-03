/* Terras do Anel — história: personagens, missões e pedidos.
   Passos: fala (npc), ir (x, z, r), mata (ini: [[tipo, n]]), ondas, pega/usa (pts), caca (tipos, n), corrida (pts, tempo), anel. */
window.HISTORIA = (function(){
'use strict';
const VAL = {x: -400, z: 300}, MIN = {x: -120, z: -330}, TOR = {x: -330, z: -60}, CAV = {x: 10, z: 10}, BOS = {x: 60, z: 330}, CID = {x: 290, z: -190}, ARA = {x: 330, z: 130}, POR = {x: 250, z: 300}, ENC = {x: -190, z: 170};
/* a ponta da trilha dentro da cratera (mesma conta de mundo.js) */
const aF = -2.4 + Math.PI * 2 * 1.15, FIM = {x: 420 + Math.cos(aF) * 28 * .34, z: 410 + Math.sin(aF) * 28 * .34}, BORDA = {x: 420 + Math.cos(aF) * 28, z: 410 + Math.sin(aF) * 28};

const npcs = [
  {id: 'eldrin', nome: 'Eldrin, o mago', l: 'vale', d: [6, 10], b: {roupa: '#8a8d94', saia: true, barba: '#e8e8e8', cabelo: '#e8e8e8', chapeu: '#6a6d75', arma: 'cajado', capa: '#74777f', esc: 1.05}, falas: ['Até o menor dos pés pode mudar o rumo do mundo.', 'Use o Anel só quando não houver outra saída.', 'Um farol aceso é um caminho aberto.']},
  {id: 'rosa', nome: 'Dona Rosa', l: 'vale', d: [-12, 6], b: {roupa: '#c86a7a', saia: true, cabelo: '#a06a3a', esc: .78}, falas: ['Já tomou o segundo café da manhã?', 'Minhas tortas são as melhores do Vale.']},
  {id: 'lia', nome: 'Lia das Ervas', l: 'vale', d: [-18, -12], loja: 'ervas', b: {roupa: '#4a8a5a', saia: true, cabelo: '#4a2f1e', esc: .78}},
  {id: 'nando', nome: 'Nando, ferreiro', l: 'vale', d: [18, -10], loja: 'ferreiro', b: {roupa: '#6a4a36', cabelo: '#3a2418', esc: .8, largo: 1.2, arma: 'machado'}},
  {id: 'arven', nome: 'Arven', l: 'encruz', d: [12, -12], comp: 'arven', b: {roupa: '#3a4a3a', calca: '#2e2820', cabelo: '#2e2018', barba: '#3a2a1e', capa: '#2e3a2e', arma: 'espada', esc: 1.02}, falas: ['Nem todo mundo que anda sem rumo está perdido.']},
  {id: 'bento', nome: 'Bento, da estalagem', l: 'encruz', d: [-2, -15], loja: 'estalagem', b: {roupa: '#a06a4a', cabelo: '#6a3a1e', largo: 1.3}},
  {id: 'duna', nome: 'Duna, ferreira', l: 'encruz', d: [-18, -4], loja: 'ferreiro', b: {roupa: '#5a4a42', cabelo: '#b85a2a', largo: 1.1, arma: 'machado'}},
  {id: 'iluria', nome: 'Rainha Ilúria', l: 'bosque', d: [0, 2], b: {roupa: '#f4f0e6', saia: true, cabelo: '#f2dc8a', coroa: true, orelha: true, capa: '#e8e4da', esc: 1.05}, falas: ['A luz das estrelas ainda alcança quem anda no escuro.'], fimF: 'A sombra se foi. As folhas nunca brilharam tanto.'},
  {id: 'faelin', nome: 'Faelin, a arqueira', l: 'bosque', d: [12, 8], comp: 'faelin', b: {roupa: '#5a7a4a', cabelo: '#e8d48a', orelha: true, capa: '#4a6a3f', arco: 2}, falas: ['Mire na cabeça: a flecha machuca quase o dobro.']},
  {id: 'nimue', nome: 'Nimuel das Ervas', l: 'bosque', d: [-14, 6], loja: 'ervas', b: {roupa: '#a9b8a0', saia: true, cabelo: '#d8c88a', orelha: true}},
  {id: 'brunda', nome: 'Brunda, a anã', l: 'mina', d: [8, 12], comp: 'brunda', b: {roupa: '#7a3a2a', metal: '#a8a49a', cabelo: '#c86a2a', elmo: '#8a8d94', arma: 'machado', largo: 1.35, esc: .82}, falas: ['Meu machado está com saudade de briga!']},
  {id: 'haldor', nome: 'Rei Haldor', l: 'cav', d: [0, -10], b: {roupa: '#2f6a3f', metal: '#c8a04a', cabelo: '#d8c08a', barba: '#d8c08a', coroa: true, capa: '#2f6a3f', arma: 'espada', largo: 1.1}, falas: ['Cavalos velozes e corações firmes: é disso que vive meu povo.']},
  {id: 'eira', nome: 'Eira, domadora', l: 'cav', d: [18, 4], b: {roupa: '#8a6a3a', cabelo: '#e8c86a', calca: '#5a3a24'}, falas: ['Assobie com F e seu cavalo vem correndo.']},
  {id: 'torvi', nome: 'Torvi, ferreiro', l: 'cav', d: [-14, 10], loja: 'ferreiro', b: {roupa: '#6a4a30', cabelo: '#c8a04a', barba: '#c8a04a', largo: 1.2, arma: 'machado'}},
  {id: 'hosp', nome: 'Alda, da pousada', l: 'cav', d: [-18, -6], loja: 'estalagem', b: {roupa: '#b88a5a', saia: true, cabelo: '#e0c07a'}},
  {id: 'marel', nome: 'Regente Marel', l: 'cidade', d: [-14, 0], b: {roupa: '#1f2a3f', metal: '#d8dce4', cabelo: '#4a4a52', capa: '#1f2a3f', arma: 'espada', saia: true}, falas: ['A Cidade Branca não vai cair enquanto houver quem a defenda.']},
  {id: 'capita', nome: 'Capitã Noemi', l: 'cidade', d: [-72, 12], b: {roupa: '#2a3a52', metal: '#d8dce4', elmo: '#c8ccd4', arma: 'lanca', escudo: '#e8e6de'}, falas: ['Portões abertos de dia, fechados de noite.']},
  {id: 'orin', nome: 'Orin, armeiro', l: 'cidade', d: [-66, -14], loja: 'ferreiro', b: {roupa: '#5a5a62', cabelo: '#2e2018', largo: 1.15, arma: 'machado'}},
  {id: 'selma', nome: 'Selma das Ervas', l: 'cidade', d: [-64, 18], loja: 'ervas', b: {roupa: '#7a8ab0', saia: true, cabelo: '#8a5a3a'}},
  {id: 'miudo', nome: 'Miúdo', l: 'portao', d: [-18, 2], b: {pele: '#b8b49a', roupa: '#8a8468', calca: '#6a6450', olho: '#8fe8ff', esc: .7}, falas: ['Miúdo conhece caminhos, conhece sim…', 'A luz do Olho queima! Fique longe da luz!'], fimF: 'Acabou… Miúdo está livre, livre!'},
];

const comps = {
  arven: {nome: 'Arven (espada)', d: 11, b: npcs.find(n => n.id === 'arven').b},
  faelin: {nome: 'Faelin (arco)', d: 10, longe: true, b: npcs.find(n => n.id === 'faelin').b},
  brunda: {nome: 'Brunda (machado)', d: 14, b: npcs.find(n => n.id === 'brunda').b},
};

const missoes = [
  {n: '1. O presente do tio', xp: 60, moedas: 20, premio: 'o Anel (tecla V)', da(J){ J.anel = true; }, passos: [
    {t: 'fala', npc: 'eldrin', o: 'Fale com Eldrin, perto da grande árvore', d: ['Aí está você! Seu tio foi embora e deixou uma coisa para trás.', 'Está guardada no pedestal, no jardim do leste. Pegue, mas não coloque no dedo ainda.']},
    {t: 'usa', obj: 'anel', pts: [[-385, 335]], acao: 'Pegar o Anel', som: 'power', o: 'Pegue o Anel no jardim'},
    {t: 'fala', npc: 'eldrin', o: 'Mostre o Anel a Eldrin', d: ['É como eu temia. Este é o Anel do Senhor das Cinzas.', 'Quem o usa fica invisível. Mas a cada segundo a sombra cresce, e os Espectros sentem você.', 'Vá para o leste, até a Encruzilhada. Procure Arven na estalagem. Assobie com F para chamar seu pônei!']}]},
  {n: '2. Olhos na estrada', xp: 90, moedas: 30, passos: [
    {t: 'mata', x: -300, z: 240, ini: [['lobo', 3]], perto: 45, aviso: 'Lobos!', o: 'Siga a estrada para o leste e espante os lobos'},
    {t: 'mata', x: -240, z: 205, ini: [['espectro', 1]], perto: 34, aviso: 'Um Espectro!', o: 'Enfrente o Espectro na estrada'},
    {t: 'ir', x: ENC.x, z: ENC.z, r: 34, o: 'Chegue à Encruzilhada'}]},
  {n: '3. O guardião da estalagem', xp: 110, moedas: 35, premio: 'Arven vai com você', da(J, k){ k.novoComp('arven'); }, passos: [
    {t: 'fala', npc: 'arven', o: 'Fale com Arven na Encruzilhada', d: ['Fale baixo. Eu sei o que você carrega.', 'Os orcs seguiram você até aqui. Prepare-se: quando aparecer o "!" acima deles, bloqueie com Q ou role com C.']},
    {t: 'ondas', x: ENC.x, z: ENC.z + 4, ondas: [[['orc', 2]], [['orc', 2], ['arq', 1]], [['orc', 2], ['bruto', 1]]], aviso: 'Orcs na vila!', o: 'Defenda a Encruzilhada'},
    {t: 'fala', npc: 'arven', o: 'Fale com Arven', d: ['Você luta bem. Vou com você.', 'A rainha dos elfos saberá o que fazer. O Bosque Dourado fica a leste, depois da ponte.']}]},
  {n: '4. O Bosque Dourado', xp: 130, moedas: 40, premio: 'Faelin vai com você e +10 flechas', da(J, k){ J.flechas = Math.min(40, J.flechas + 10); k.novoComp('faelin'); }, passos: [
    {t: 'fala', npc: 'iluria', o: 'Cruze a ponte e fale com a Rainha Ilúria', d: ['Bem-vindo ao Bosque Dourado.', 'O Anel fere quem o leva. Traga cinco flores-da-lua e farei um escudo de luz para você.']},
    {t: 'pega', obj: 'flor', pts: [[20, 290], [105, 300], [100, 375], [30, 385], [60, 270]], o: 'Colha flores-da-lua no bosque'},
    {t: 'fala', npc: 'iluria', o: 'Leve as flores à rainha', d: ['O Anel só pode ser destruído onde nasceu: na Montanha de Fogo.', 'Mas o Portão Sombrio está bem guardado. Você vai precisar dos anões, dos cavaleiros e da Cidade Branca.', 'Comece pelas Minas Fundas, no norte gelado. Faelin vai com você.']}]},
  {n: '5. As Minas Fundas', xp: 170, moedas: 60, premio: 'Brunda vai com você', da(J, k){ k.novoComp('brunda'); }, passos: [
    {t: 'fala', npc: 'brunda', o: 'Suba a serra do norte e fale com Brunda', d: ['Parado aí! Ah, é gente amiga.', 'Os orcs tomaram minha casa. Me ajude a limpar o pátio!']},
    {t: 'mata', x: MIN.x, z: MIN.z - 8, ini: [['orc', 4], ['arq', 2]], o: 'Derrote os orcs no pátio das minas'},
    {t: 'mata', x: MIN.x, z: MIN.z - 20, ini: [['troll', 1]], aviso: 'Um troll!', o: 'Derrote o troll da caverna'},
    {t: 'fala', npc: 'brunda', o: 'Fale com Brunda', d: ['Ha! Bela briga!', 'Mas… o chão está quente. Você ouviu isso? Algo acordou lá embaixo.']}]},
  {n: '6. Fogo no escuro', xp: 240, moedas: 90, passos: [
    {t: 'mata', x: MIN.x, z: MIN.z - 18, ini: [['demonio', 1]], aviso: 'O Demônio de Fogo acordou!', o: 'Derrote o Demônio de Fogo (saia dos círculos vermelhos)'},
    {t: 'fala', npc: 'brunda', o: 'Fale com Brunda', d: ['Minha família vai cantar sobre isso por mil anos!', 'Um mago traidor chamado Saurion mandou os orcs. A torre dele fica a sudoeste.']}]},
  {n: '7. A Torre Partida', xp: 240, moedas: 90, passos: [
    {t: 'usa', obj: 'maquina', pts: [[-352, -42], [-308, -80], [-356, -82]], acao: 'Quebrar a máquina', o: 'Quebre as máquinas de guerra da torre'},
    {t: 'ondas', x: TOR.x + 14, z: TOR.z + 14, ondas: [[['orc', 3], ['arq', 1]], [['bruto', 2], ['arq', 1]]], aviso: 'A guarda chegou!', o: 'Vença a guarda da torre'},
    {t: 'mata', x: TOR.x + 16, z: TOR.z + 16, ini: [['mago', 1]], aviso: 'Saurion desceu da torre', o: 'Derrote Saurion, o mago traidor'}]},
  {n: '8. Os senhores dos cavalos', xp: 220, moedas: 80, premio: 'os cavaleiros são seus aliados', passos: [
    {t: 'fala', npc: 'haldor', o: 'Fale com o Rei Haldor no Campo dos Cavaleiros', d: ['Você venceu Saurion? Então merece meu respeito.', 'Mas quem cavalga conosco precisa provar que sabe montar. Faça a volta do campo a tempo!']},
    {t: 'corrida', pts: [[-44, 46], [-100, 110], [-60, -20], [-20, -90], [70, -10]], tempo: 75, o: 'A cavalo, passe pelos pontos'},
    {t: 'mata', x: 60, z: -70, ini: [['lobo', 4], ['bruto', 1], ['orc', 2]], aviso: 'Emboscada!', o: 'Acabe com os saqueadores da estrada'},
    {t: 'fala', npc: 'haldor', o: 'Volte ao Rei Haldor', d: ['Meus cavaleiros estão com você.', 'Agora avise Pedralta, a Cidade Branca, a nordeste. A guerra vai bater lá primeiro.']}]},
  {n: '9. O cerco da Cidade Branca', xp: 320, moedas: 130, passos: [
    {t: 'fala', npc: 'marel', o: 'Suba a Cidade Branca e fale com o Regente Marel', d: ['Você chegou na hora errada. Ou na certa.', 'Um exército está na porta oeste. Desça e segure o portão!']},
    {t: 'ondas', x: CID.x - 104, z: CID.z, ondas: [[['orc', 4], ['arq', 1]], [['orc', 3], ['lobo', 3]], [['bruto', 2], ['arq', 2]], [['troll', 1], ['orc', 3]]], aviso: 'O cerco começou!', o: 'Defenda o portão oeste'},
    {t: 'fala', npc: 'marel', o: 'Fale com o Regente Marel', d: ['A cidade está de pé graças a você.', 'O caminho até o Portão Sombrio passa pela Toca das Teias, ao sul. Ninguém que entrou lá voltou.']}]},
  {n: '10. A Rainha das Teias', xp: 320, moedas: 110, passos: [
    {t: 'mata', x: ARA.x, z: ARA.z, ini: [['aranha', 4]], perto: 34, o: 'Entre na Toca das Teias e derrote as aranhas'},
    {t: 'mata', x: ARA.x, z: ARA.z, ini: [['rainha', 1]], perto: 34, aviso: 'A Rainha das Teias!', o: 'Derrote a Rainha das Teias'}]},
  {n: '11. O Portão Sombrio', xp: 320, moedas: 100, passos: [
    {t: 'fala', npc: 'miudo', o: 'Fale com Miúdo, no Portão Sombrio', d: ['Você tem… ele. O precioso Anel. Miúdo sente!', 'Miúdo ajuda, sim. Vença os guardas e suba pela trilha que dá a volta na montanha.', 'Cuidado com a luz do Olho: ela anda pelo chão. E nunca, nunca use o Anel lá dentro!']},
    {t: 'mata', x: 290, z: 310, ini: [['orc', 3], ['arq', 2], ['bruto', 1]], o: 'Vença os guardas do Portão'},
    {t: 'ir', x: 316, z: 314, r: 22, o: 'Entre na Terra de Cinzas'}]},
  {n: '12. A Montanha de Fogo', xp: 800, moedas: 0, passos: [
    {t: 'mata', x: BORDA.x, z: BORDA.z, alt: 60, ini: [['rei', 1]], perto: 26, aviso: 'O Rei dos Espectros!', o: 'Suba a trilha e derrote o Rei dos Espectros no topo'},
    {t: 'anel', x: FIM.x, z: FIM.z, o: 'Vá até a ponta da trilha e jogue o Anel no fogo'}]},
];

const lados = [
  {id: 'macas', npc: 'rosa', n: 'Torta de maçã', xp: 50, moedas: 30, pede: ['Que tal ajudar numa torta? Preciso de seis maçãs do pomar, em volta da vila.'], passos: [
    {t: 'pega', obj: 'maca', pts: [[-445, 330], [-430, 355], [-375, 355], [-350, 300], [-360, 262], [-440, 255]], o: 'Pegue maçãs'}, {t: 'fala', npc: 'rosa', o: 'Leve as maçãs à Dona Rosa', d: ['Perfeitas! Fique com estas moedas, e volte para o chá.']}]},
  {id: 'lobos', npc: 'duna', n: 'Uivos na noite', xp: 70, moedas: 50, pede: ['Os lobos estão assustando os viajantes. Espante seis e eu pago bem.'], passos: [
    {t: 'caca', tipos: ['lobo'], n: 6, o: 'Derrote lobos'}, {t: 'fala', npc: 'duna', o: 'Volte até Duna', d: ['Agora dá para dormir. Aqui está o seu pagamento.']}]},
  {id: 'volta', npc: 'eira', n: 'O galope de Eira', xp: 90, moedas: 70, pede: ['Aposto que você não dá a volta no campo antes de mim! Vá a cavalo até o primeiro ponto.'], passos: [
    {t: 'corrida', pts: [[60, 50], [-20, 90], [-90, 60], [-100, -10], [-40, -70], [40, -60]], tempo: 70, o: 'A cavalo, passe pelos pontos'}, {t: 'fala', npc: 'eira', o: 'Volte até Eira', d: ['Uau! Você ganhou a aposta.']}]},
  {id: 'teias', npc: 'faelin', n: 'Limpeza do bosque', xp: 90, moedas: 60, pede: ['Aranhas chegaram perto do bosque. Derrote cinco antes que façam ninho.'], passos: [
    {t: 'mata', x: 150, z: 375, ini: [['aranha', 5]], o: 'Derrote as aranhas a leste do bosque'}, {t: 'fala', npc: 'iluria', o: 'Conte à Rainha Ilúria', d: ['O bosque agradece.']}]},
  {id: 'orcs', npc: 'capita', n: 'Estradas seguras', xp: 140, moedas: 110, pede: ['Precisamos de estradas livres. Derrote quinze orcs, onde quer que estejam.'], passos: [
    {t: 'caca', tipos: ['orc', 'arq', 'bruto'], n: 15, o: 'Derrote orcs'}, {t: 'fala', npc: 'capita', o: 'Volte até a Capitã Noemi', d: ['Trabalho de herói. A cidade paga o que deve.']}]},
  {id: 'cartas', npc: 'bento', n: 'Cartas perdidas', xp: 70, moedas: 45, pede: ['O carteiro deixou cair quatro pacotes na estrada do Vale. Pode pegar para mim?'], passos: [
    {t: 'pega', obj: 'carta', pts: [[-215, 186], [-250, 212], [-285, 232], [-330, 258]], o: 'Pegue os pacotes na estrada'}, {t: 'fala', npc: 'bento', o: 'Leve os pacotes a Bento', d: ['Salvou o correio! Fica por conta da casa.']}]},
];

return {npcs, comps, missoes, lados,
  abertura: ['Há muito tempo, o Senhor das Cinzas fez um Anel para mandar em todos os povos.', 'O Anel se perdeu. Até agora.', 'No Vale Verde, uma manhã tranquila acaba de começar. Fale com Eldrin, o mago: siga a luz amarela.'],
  fim: 'O fogo engoliu o Anel e a torre do Olho apagou para sempre. Das tocas do Vale à Cidade Branca, os povos cantam o seu nome.'};
})();
