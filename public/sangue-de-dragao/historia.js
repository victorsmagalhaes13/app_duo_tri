/* Sangue de Dragão — história: dragões, personagens e missões.
   Passos: fala (npc), escolha, ir (l ou x,z), luta (ini: [[tipo, n, x?, z?]]), pega (pts), aneis (pts), castelo (l), doma.
   Lugares com @ dependem do lado escolhido: @sede, @rival, @c1, @c2. Textos aceitam {lider}, {rival}, {sede}, {csede}, {c1}, {c2}. */
window.HISTORIA = {
  dragoes: {
    brasa:  {nome: 'Brasa',     desc: 'Rápida. Ótima para desviar.',        cor: '#b3302a', ventre: '#e8a05a', asa: '#7a1f1f', vel: 1.18, fogo: .9,  vida: 260, esc: .9,  chama: '#ff9a3a'},
    noite:  {nome: 'Noturno',   desc: 'Fogo forte. Queima tudo depressa.',  cor: '#26242c', ventre: '#5a4a58', asa: '#3a1a24', vel: 1,    fogo: 1.3, vida: 300, esc: 1,   chama: '#ff5a2a'},
    aurora: {nome: 'Aurora',    desc: 'Resistente. Aguenta muita flecha.',  cor: '#d8a840', ventre: '#f4e0a8', asa: '#c87a4a', vel: .98,  fogo: 1,   vida: 400, esc: 1.05, chama: '#ffd23f'},
    geada:  {nome: 'Geada',     desc: 'Selvagem do norte, de fogo azul.',   cor: '#9fc4d8', ventre: '#e8f4fa', asa: '#5a8aa8', vel: 1.12, fogo: 1.25, vida: 380, esc: 1.05, chama: '#6fd0ff', nivel: 3},
    ladrao: {nome: 'Come-Ovelha', desc: 'Selvagem da serra, o mais veloz.', cor: '#7a6248', ventre: '#b89a70', asa: '#4a3a2c', vel: 1.4,  fogo: 1.1, vida: 340, esc: .95, chama: '#b8ff5a', nivel: 5},
    canibal:{nome: 'Devorador', desc: 'Selvagem das dunas, enorme e cruel.', cor: '#1a1418', ventre: '#3a2a2a', asa: '#14100f', vel: 1.06, fogo: 1.7, vida: 560, esc: 1.4, chama: '#5aff8a', nivel: 7},
  },
  lados: {
    negro: {nome: 'Negros', lider: 'Rainha Rhaelis', rival: 'Rei Aedric', npc: 'rainha', sede: 'rocha', rivalL: 'alta', c1: 'oeste', c2: 'sol', desc: 'A filha mais velha, herdeira escolhida pelo rei.'},
    verde: {nome: 'Verdes', lider: 'Rei Aedric', rival: 'Rainha Rhaelis', npc: 'rei', sede: 'alta', rivalL: 'rocha', c1: 'rio', c2: 'gelo', desc: 'O filho homem, coroado às pressas na capital.'},
  },
  npcs: [
    {id: 'ysolda', nome: 'Mestra Ysolda', l: 'ilha', d: [8, 8], b: {roupa: '#6a5a72', saia: true, cabelo: '#e8e8ee', capa: '#3a3242'}, falas: ['Dragão não é cavalo. Ele escolhe ficar.', 'Perdido? Siga a luz dourada.', 'Seu dragão está ferido? Queime uma ovelha: ele come e se cura.']},
    {id: 'bram', nome: 'Bram, ferreiro', l: 'ilha', d: [-10, 12], loja: true, b: {roupa: '#6a4a36', cabelo: '#3a2418', barba: '#3a2418', largo: 1.25}},
    {id: 'tobin', nome: 'Tobin, ferreiro', l: 'moinho', d: [12, 4], loja: true, b: {roupa: '#5a5a42', cabelo: '#a86a3a', barba: '#a86a3a', largo: 1.2}},
    {id: 'nela', nome: 'Nela, a moleira', l: 'moinho', d: [-4, 16], b: {roupa: '#c88a5a', saia: true, cabelo: '#7a4a2a'}, falas: ['Quando os dragões dançam, quem queima é o trigo.', 'Dizem que há 20 ovos de pedra escondidos pelo reino.', 'O Devorador das dunas come até outros dragões.']},
    {id: 'rainha', nome: 'Rainha Rhaelis', l: 'rocha', d: [0, 10], b: {roupa: '#1c1a20', saia: true, cabelo: '#f0ece0', coroa: true, capa: '#8a1f1f'}, falas: ['Meu pai escolheu. O reino jurou.', 'Cada castelo tomado rende ouro todo dia.']},
    {id: 'rei', nome: 'Rei Aedric', l: 'alta', d: [0, 10], b: {roupa: '#1f5a3a', metal: '#c8a04a', cabelo: '#f0ece0', coroa: true, capa: '#1f5a3a'}, falas: ['A coroa pesa, mas é minha.', 'Cada castelo tomado rende ouro todo dia.']},
  ],
  missoes: [
    {n: '1. Sangue antigo', xp: 60, ouro: 40, passos: [
      {t: 'fala', npc: 'ysolda', o: 'Fale com a Mestra Ysolda na praça', d: ['Você tem cabelos de prata. O sangue dos dragões corre em você.', 'Três dragões esperam um cavaleiro no viveiro. Mas primeiro precisamos da sela.', 'Três ladrões a levaram para a saída da vila. Clique para bater e segure Q para se defender.']},
      {t: 'luta', x: -800, z: 650, ini: [['soldado', 3]], perto: 60, fraco: true, o: 'Vença os ladrões da sela'},
      {t: 'fala', npc: 'ysolda', o: 'Leve a sela para Ysolda', d: ['Muito bem. Agora, escolha com calma.', 'Um dragão só aceita um cavaleiro por vez.']},
      {t: 'escolha', q: 'dragao', l: 'ilha', o: 'Escolha seu dragão'}]},
    {n: '2. Primeiro voo', xp: 90, ouro: 60, passos: [
      {t: 'aneis', pts: [[-800, 520, 40], [-740, 420, 60], [-800, 300, 75], [-920, 300, 80], [-1060, 400, 95], [-1060, 560, 70], [-960, 700, 50]], o: 'Aperte F para chamar e montar. Voe pelos anéis'},
      {t: 'luta', x: -850, z: 690, ini: [['palha', 5]], perto: 260, o: 'Segure o clique e queime os montes de palha'},
      {t: 'fala', npc: 'ysolda', o: 'Pouse (desça e aperte F) e fale com Ysolda', d: ['Você nasceu para isso!', 'Mas chegou um corvo com notícia ruim: o velho rei morreu.', 'A filha dele e o filho querem o mesmo trono. A guerra vem aí, e todo dragão conta.']}]},
    {n: '3. A coroa dividida', xp: 100, ouro: 80, passos: [
      {t: 'ir', l: 'moinho', r: 70, o: 'Voe até o Vau do Moinho, no continente'},
      {t: 'luta', x: 250, z: 345, ini: [['soldado', 3], ['arqueiro', 2]], perto: 130, o: 'Saqueadores! Defenda a vila'},
      {t: 'escolha', q: 'lado', l: 'moinho', o: 'Decida quem deve reinar'}]},
    {n: '4. O juramento', xp: 120, ouro: 100, passos: [
      {t: 'fala', npc: '@lider', o: 'Voe até {sede} e jure lealdade', d: ['Um cavaleiro de dragão veio me servir. O reino vai tremer.', '{rival} prepara uma frota para nos cercar.', 'Queime os navios antes que eles cheguem. Cuidado com as lanças que eles atiram!']}]},
    {n: '5. Fogo no mar', xp: 170, ouro: 140, passos: [
      {t: 'luta', mar: true, x: -1080, z: 120, ini: [['navio', 4]], perto: 340, o: 'Queime a frota inimiga no mar do oeste'},
      {t: 'fala', npc: '@lider', o: 'Conte a vitória em {sede}', d: ['O mar é nosso.', 'Agora vamos à terra: {c1} apoia o inimigo.', 'Destrua as quatro balestras nas torres pelo ar. Depois acabe com os soldados.']}]},
    {n: '6. O primeiro castelo', xp: 220, ouro: 200, passos: [
      {t: 'castelo', l: '@c1', o: 'Conquiste {c1}: balestras e soldados'}]},
    {n: '7. A Cidade Queimada', xp: 220, ouro: 180, passos: [
      {t: 'fala', npc: '@lider', o: 'Fale com {lider} em {sede}', d: ['Na Cidade Queimada há três chifres dos antigos domadores.', 'Com eles, até um dragão selvagem pode ouvir você. Vá a pé: os mortos guardam as ruínas.']},
      {t: 'pega', obj: 'chifre', pts: [[-200, 310], [-250, 350], [-205, 360]], o: 'Pegue os três chifres nas ruínas'},
      {t: 'luta', x: -220, z: 330, ini: [['morto', 4], ['chefe', 1]], perto: 90, nome: 'Cavaleiro Sem Rosto', o: 'Derrote o Cavaleiro Sem Rosto'}]},
    {n: '8. Duelo nas nuvens', xp: 260, ouro: 200, passos: [
      {t: 'luta', ar: true, x: -100, z: 120, ini: [['rider', 1]], perto: 300, nomes: ['Lança de Cobre'], o: 'Um dragão inimigo patrulha o centro. Vença o duelo'},
      {t: 'fala', npc: '@lider', o: 'Volte a {sede}', d: ['O reino todo viu o céu pegar fogo.', 'Tome {c2} e eles ficarão sem aliados.']}]},
    {n: '9. Sem aliados', xp: 300, ouro: 260, passos: [
      {t: 'castelo', l: '@c2', o: 'Conquiste {c2}'}]},
    {n: '10. O dragão sem dono', xp: 320, ouro: 200, passos: [
      {t: 'doma', l: 'ninhoA', o: 'Dome um dragão selvagem em um dos três ninhos'}]},
    {n: '11. A dança', xp: 380, ouro: 300, passos: [
      {t: 'fala', npc: '@lider', o: 'Conte a {lider} sobre o novo dragão', d: ['Dois cavaleiros inimigos voam sobre o grande mar do sul.', 'Se caírem, só restará {rival}. Leve seu melhor dragão.']},
      {t: 'luta', ar: true, x: -250, z: 1080, ini: [['rider', 2]], perto: 320, nomes: ['Asa de Sangue', 'Sombra Azul'], o: 'Vença os dois cavaleiros no mar do sul'}]},
    {n: '12. O trono', xp: 600, ouro: 600, passos: [
      {t: 'castelo', l: '@rival', o: 'Conquiste {rivalL}, a sede inimiga'},
      {t: 'luta', ar: true, l: '@rival', ini: [['reiDragao', 1]], perto: 400, nomes: ['Vhorgar, o Gigante'], o: '{rival} montou Vhorgar! Último duelo'},
      {t: 'fala', npc: '@lider', o: 'Volte a {sede}', d: ['Acabou. O trono é nosso, mas o preço foi alto.', 'Que cantem sobre você, {heroi}: quem tem sangue de dragão não se ajoelha diante do fogo.']}]},
  ],
  corridas: [
    {nome: 'Volta do Vulcão', tempo: 62, pts: [[-780, 470, 60], [-860, 320, 70], [-1010, 300, 90], [-1090, 420, 110], [-1060, 560, 90], [-960, 440, 130], [-850, 560, 60]]},
    {nome: 'Serra Branca', tempo: 80, pts: [[60, -640, 120], [-80, -780, 150], [-240, -880, 160], [-400, -820, 150], [-420, -640, 150], [-260, -560, 140], [-60, -560, 130]]},
    {nome: 'Dunas e mar', tempo: 80, pts: [[360, 640, 50], [520, 680, 60], [700, 600, 60], [860, 420, 60], [960, 240, 30], [840, 100, 60], [660, 160, 60]]},
  ],
};
