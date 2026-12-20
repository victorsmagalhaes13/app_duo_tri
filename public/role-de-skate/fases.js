/* Rolê de Skate — as quatro pistas e seus objetivos. Medidas em metros; y para cima, rot em graus (0 = +z, 90 = +x).
   Objetivo: {id, tipo, nome, fala, npc:[x, z], tempo, ...}. `livre` = vale a qualquer hora, sem relógio. */
(function(){
'use strict';
const D = window.RS, T = window.THREE; if (!T) return;

/* bowl aberto de um lado: (x, z) = pé da parede do fundo, rot = para onde ela sobe, m = meia largura, comp = profundidade */
function concha(w, x, z, rot, m, comp, R, a, o){
  const L = w.loc(x, z, rot), pe = (u, p) => { const v = L(u, 0, p); return [v.x, v.z]; };
  w.quarto(...pe(0, 0), rot, (m - a) * 2, R, o);
  for (const s of [1, -1]){ w.quarto(...pe(s * m, -(a + comp) / 2), rot + 90 * s, comp - a, R, o); w.canto(...pe(s * (m - a), -a), rot + 45 * s, a, R, Object.assign({}, o)); }
}
const bolhas = cores => (c, w, d) => { const r = D.sorteio(19); c.fillStyle = cores[0]; c.beginPath(); c.roundRect ? c.roundRect(0, 0, w, d, 1.2) : c.rect(0, 0, w, d); c.fill(); c.save(); c.clip(); for (let i = 1; i < 18; i++){ c.fillStyle = cores[i % cores.length]; c.beginPath(); c.ellipse(r() * w, r() * d, 1 + r() * w * .18, 1 + r() * d * .22, r() * 3, 0, 7); c.fill(); } c.restore(); c.strokeStyle = '#fff'; c.lineWidth = .12; };
const quadra = (a, b, l) => (c, w, d) => { c.fillStyle = a; c.fillRect(0, 0, w, d); c.fillStyle = b; c.beginPath(); c.arc(w / 2, d / 2, d * .34, 0, 7); c.fill(); c.fillRect(0, d * .25, w * .2, d * .5); c.fillRect(w * .8, d * .25, w * .2, d * .5); c.strokeStyle = l; c.lineWidth = .13; c.strokeRect(.2, .2, w - .4, d - .4); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, d); c.stroke(); c.beginPath(); c.arc(w / 2, d / 2, d * .2, 0, 7); c.stroke(); c.strokeRect(.2, d * .25, w * .2, d * .5); c.strokeRect(w * .8 - .2, d * .25, w * .2, d * .5); };
const faixas = (c, w, d) => { c.fillStyle = '#fff'; for (let x = 0; x < w; x += 1.1) c.fillRect(x, 0, .6, d); };
const raios = cores => (c, w, d) => { for (let i = 0; i < 24; i++){ c.fillStyle = cores[i % cores.length]; c.beginPath(); c.moveTo(w / 2, d / 2); c.arc(w / 2, d / 2, Math.min(w, d) / 2, i / 24 * 6.2832, (i + 1.02) / 24 * 6.2832); c.fill(); } };

D.FASES = [
/* ============================== 1 ============================== */
{ id: 'praca', nome: 'Praça da Quebrada', sub: 'Onde todo rolê começa', precisa: 0, semente: 4242, lado: [72, 56], nevoa: 62,
  ceu: ['#2f86e0', '#ffe2b8', '#9fd6f5'], hemi: ['#e6f3ff', '#b89a80', .66], sol: ['#ffe9c4', .72, [-.55, .75, -.45]], corSol: '#ffd9a0', inicio: [-22, -4, 90],
  monta(w){
    w.chao('liso', '#b9b4c0', 4);
    w.pintura(-21, 0, 17, 26, bolhas(['#ff7ab8', '#ffd23f', '#39c9e6', '#7a5bff', '#ff8a3d'])); w.pintura(13, 0, 13, 19, quadra('#1f9fb5', '#ff8a3d', '#fff')); w.pintura(-6, 12, 15, 15, raios(['#ffd23f', '#ff4d8e', '#5a3bd6']), 0, .85); w.pintura(-6, -12, 22, 5, bolhas(['#1fb489', '#9be15d', '#ffd23f', '#39c9e6']));
    w.quarto(-6, 23, 0, 26, 2.6, {deck: 2.4, arte: ['QUEBRADA', 0], cor: '#8b7fd6'}); w.quarto(-6, -23, 180, 26, 2.6, {deck: 2.4, arte: ['FLOW', 2], cor: '#e0637a', coping: '#39f0e0'});
    w.quarto(-31, 0, -90, 20, 2.3, {deck: 2.7, c1: '#ffd23f', c2: '#ff5fa8', cor: '#ff8a3d', coping: '#ffffff'});
    w.caixa(30, 0, 12, 24, 1.35, {cor: '#d9a27c', topo: '#efe3d2', quinas: 'd'}); w.escada(20.2, 0, 90, 7, 3.8, 1.35, {abas: [-3.8, 3.8], corrimaos: [0], cor: '#f2e8da', cor2: '#e3d3c0', corA: '#ff8a3d', nome: 'escadao', nomeR: 'corrimao', nomeA: 'hubba'});
    w.rampa(30, -17, 0, 8, 5, 1.35, {cor: '#d9a27c', topo: '#ffd98a'}); w.rampa(30, 17, 180, 8, 5, 1.35, {cor: '#d9a27c', topo: '#ffd98a'});
    w.banco(33.6, -5, 90, '#39c9e6', 3); w.banco(33.6, 5, 90, '#ff5fa8', 3); w.corrimao([28, 1.85, -9], [28, 1.85, -2], {cor: '#9be15d'});
    w.funbox(-6, 0, 90, 6, 6, 4, 1.1, {trilho: 1.7, corR: '#ff4d5e', cor: '#3f7bff', c1: '#39c9e6', c2: '#ffd23f'});
    w.caixa(-20, -9, 6.5, 2.6, .28, {cor: '#ff4d5e', topo: '#ffe9d0'}); w.caixa(-19, 10, 8, 2.4, .28, {cor: '#1fb489', topo: '#e8ffe0'});
    w.caixa(10, -12, 8, .9, .5, {cor: '#7a5bff', topo: '#d9ccff', nome: 'borda'}); w.caixa(10, 12, 8, 1.7, .6, {cor: '#ff8a3d', topo: '#4fae5c', nome: 'borda'}); w.arvore(8, 12, '#ffb52e', .95); w.arvore(12.2, 12, '#ff7ab8', 1);
    w.corrimao([-3, .5, -16.5], [8, .5, -16.5], {cor: '#ffd23f'}); w.corrimao([-12, .55, 15.5], [0, .55, 15.5], {cor: '#39f0e0'});
    w.rampa(18, 20.5, -90, 3.4, 2.6, .95, {cor: '#ff5fa8', topo: '#ffd23f'}); w.rampa(8.2, 20.5, 90, 3.4, 2.6, .95, {cor: '#ff5fa8', topo: '#ffd23f'}); w.mesa(13.1, 20.5, 90, '#9be15d');
    w.rampa(20, -21, -90, 3, 2.4, .8, {cor: '#3f7bff', topo: '#9fe8ff'});
    w.arvore(31, 24.5, '#b86be0', 1.15); w.arvore(24, 25.5, '#3fae5a', 1.1); w.arvore(33, -24, '#ffcf3a', 1.2); w.arvore(-33, 19, '#3fae5a', 1.2); w.arvore(-33, -19, '#ff7ab8', 1.1); w.poste(18, 25, 180); w.poste(18, -26, 0); w.poste(-27, 20, 180); w.poste(-27, -20, 0); w.banco(24, -24.5, 0, '#ffd23f'); w.banco(13, 25.6, 0, '#39c9e6', 3);
    w.varal([-33, 6, -20], [-6, 6.2, -27]); w.varal([18, 5, 25], [36, 6.5, 8]); w.varal([18, 5, -26], [36, 6.5, -8]); w.varal([-33, 6.4, 20], [-6, 6.4, 27.4]);
    w.muros('nslo', ['MIOLIM', 'ROLE', 'SK8 VIVE', 'ARTE', 'PRACA', 'VOA', 'RAIZ', 'CORRE']); w.predios('nslo', ['#ff9a76', '#ffd28a', '#8fd3c8', '#f48fb1', '#a7c5ff', '#e8d5b0', '#c5a3e8'], 6, 19, 8);
    w.carro(-30, -33, 90, '#ffd23f', {longe: 1}); w.carro(4, 33, 90, '#3f7bff', {longe: 1});
  },
  vaos: [{id: 'mesa', nome: 'Por cima da mesa', de: [14.5, 18, 19, 23], para: [5, 18, 11.9, 23], pts: 500, volta: 1}, {id: 'escadao', nome: 'Escadão da Praça', de: [23.4, -4.6, 31, 4.6], para: [12, -6, 20.8, 6], pts: 750}, {id: 'funbox', nome: 'Funbox inteira', de: [-14.2, -3.4, -8.6, 3.4], para: [-3.4, -3.4, 4, 3.4], pts: 500, volta: 1}],
  fita: [-19, 5.9, 25.3], grana: [[29, 2.2, 8], [-6, 2.9, 0], [10, 1.6, -12], [-33.3, 4.4, 0], [13, 2.5, 20.5], [33, 1, 21]],
  objetivos: [
    {id: 'pts', tipo: 'pontos', nome: 'Primeiros pontos', fala: 'E aí! Novo por aqui? Mostra serviço: faz uma boa pontuação antes do tempo acabar.', npc: [-24, 4], alvo: 4000, tempo: 120, paga: 250},
    {id: 'skate', tipo: 'letras', palavra: 'SKATE', nome: 'Junte S-K-A-T-E', fala: 'Espalhei cinco letras pela praça. Pega todas e a gente conversa.', npc: [-14, -16], tempo: 110, paga: 300, pos: [[-20, 1.3, -9], [-6, 3.0, 0], [10, 1.7, 12], [22, 2.4, 0], [-10, 4.4, 25.4]]},
    {id: 'coleta', tipo: 'coleta', obj: 'lata', nome: 'Latas de spray', fala: 'Um vento levou minhas latas! Sem elas o mural não sai. Traz as cinco pra mim?', npc: [3, 9], tempo: 100, paga: 300, pos: [[30, 2.2, -9], [-33, 1.2, 12], [8, 1.5, -12], [13.1, 2.2, 20.5], [4, 1.3, -20]]},
    {id: 'grind', tipo: 'grind', alvo: 30, nome: '30 metros de trilho', fala: 'Nessa praça tem borda pra todo lado. Quero ver 30 metros de grind no total.', npc: [16, -7], tempo: 90, paga: 350},
    {id: 'manobra', tipo: 'manobras', lista: ['Kickflip', 'Heelflip', 'Pop Shove-it', 'Indy'], nome: 'O básico bem feito', fala: 'Antes de voar alto, o básico: Kickflip, Heelflip, Pop Shove-it e Indy. Pode ser em qualquer ordem.', npc: [-2, -8], tempo: 120, paga: 350},
    {id: 'combo', tipo: 'combo', alvo: 2000, nome: 'Combo na quina', fala: 'Emenda uma na outra: manual liga tudo. Um combo só, bem pontuado.', npc: [22, 11], tempo: 90, paga: 450},
    {id: 'fita', tipo: 'fita', livre: 1, nome: 'Ache a fita secreta', paga: 400},
    {id: 'camp', tipo: 'camp', nome: 'Campeonato da Praça', fala: 'Hoje tem campeonato! Duas voltas de um minuto, vale a melhor. Topa encarar a galera?', npc: [26, 1.35, 9], alvo: 6500, tempo: 60, paga: 800, rivais: ['Bia Rolimã', 'Téo Quina', 'Dandara', 'Japa do Flip', 'Zeca Lixa']}]
},
/* ============================== 2 ============================== */
{ id: 'orla', nome: 'Orla do Sol', sub: 'Calçadão, coqueiro e fim de tarde', precisa: 4, semente: 909, lado: [96, 52], nevoa: 80,
  ceu: ['#4a3a9e', '#ffb36b', '#ff7a8a'], hemi: ['#ffe0d0', '#a0728a', .72], sol: ['#ffc98a', .66, [.35, .42, .8]], corSol: '#ffb060', nuvem: '#ffc2b0', inicio: [-12, -14, 90],
  monta(w){
    w.chao('liso', '#d0b6ae', 4); const l = w.lote('calcadao'), q = (z0, z1, m, cor, e, y) => { const V = T.Vector3, a = 48; w.lote(m).quad(new V(-a, y, z1), new V(a, y, z1), new V(a, y, z0), new V(-a, y, z0), w.cor(cor), [[0, 0], [a * 2 / e, 0], [a * 2 / e, (z1 - z0) / e], [0, (z1 - z0) / e]]); };
    q(10, 26, 'calcadao', '#ffffff', 8, .015); q(5, 10, 'asfalto', '#e2606a', 5, .012); w.pintura(0, 7.5, 60, 1, (c, W) => { c.fillStyle = '#fff'; for (let x = 0; x < W; x += 3) c.fillRect(x, .42, 1.6, .16); });
    // areia, mar e morros
    { const V = T.Vector3; w.lote('liso').quad(new V(-170, .02, 45), new V(170, .02, 45), new V(170, .02, 26.1), new V(-170, .02, 26.1), w.cor('#f7d9a0'), [[0, 0], [20, 0], [20, 2], [0, 2]]); }
    const mar = new T.Mesh(new T.PlaneGeometry(700, 300, 70, 30), new T.MeshStandardMaterial({color: '#2ba7b8', roughness: .22, metalness: .25, emissive: '#ff7a4a', emissiveIntensity: .13, flatShading: true})); mar.rotation.x = -Math.PI / 2; mar.position.set(0, .3, 194); w.bloco('pura', 0, 0, 44, 340, .5, .9, '#fff4ec'); w.cena.add(mar); const mp = mar.geometry.attributes.position, m0 = mp.array.slice();
    w.anim.push(t => { for (let i = 0; i < mp.count; i++) mp.array[i * 3 + 2] = Math.sin(m0[i * 3] * .11 + t * 1.1) * .12 + Math.sin(m0[i * 3 + 1] * .23 + t * .8) * .12; mp.needsUpdate = true; });
    const morro = (x, z, r, h, cor) => { const m = new T.Mesh(new T.SphereGeometry(1, 20, 12, 0, 6.284, 0, 1.6), new T.MeshBasicMaterial({color: cor, fog: false})); m.position.set(x, -2, z); m.scale.set(r, h, r); w.cena.add(m); };
    morro(-120, 250, 60, 34, '#7a4a86'); morro(-60, 262, 42, 22, '#8c548c'); morro(36, 240, 20, 62, '#8a4f86'); morro(66, 246, 34, 30, '#7a4a86'); morro(150, 260, 80, 40, '#9a5f90');
    for (let i = 0; i < 11; i++){ const x = -44 + i * 8.6, z = 30 + (i * 37 % 9), c = ['#ff4d5e', '#ffd23f', '#39c9e6', '#9be15d', '#ff7ab8'][i % 5]; w.tubo('pura', new T.Vector3(x, 0, z), new T.Vector3(x, 2.3, z), .04, '#eee'); w.solta('pura', new T.ConeGeometry(1.5, .6, 10), x, 2.35, z, c); w.bloco('pura', x + 1.4, .25, z, .7, .12, 1.9, ['#fff', '#ffe08a', '#9fe8ff'][i % 3], 20 * i); }
    w.caixa(0, 25.4, 96, .8, .62, {cor: '#f4ead8', topo: '#fff6e4', quinas: 'b', nome: 'mureta'});
    concha(w, -40, -7, -90, 6, 13, 2.4, 1.6, {deck: 2, c1: '#39d6e6', c2: '#2a62d8', cor: '#ffd23f', topo: '#fff0c4', coping: '#ff7ab8'});
    w.quarto(43, -8, 90, 20, 2.6, {deck: 2.4, arte: ['MAR', 1], cor: '#ff8a3d'}); w.quarto(-4, -21, 180, 22, 2.5, {deck: 2.5, arte: ['SOL', 2], cor: '#ff5fa8'});
    w.caixa(2, -6, 5, 5, 1.25, {cor: '#1fb489', topo: '#ffd23f'}); for (const r of [0, 90, 180, 270]){ const L = w.loc(2, -6, r), p = L(0, 0, -6); w.rampa(p.x, p.z, r, 5, 3.5, 1.25, {cor: '#1fb489', topo: r % 180 ? '#39d6e6' : '#ff7ab8'}); }
    w.corrimao([0, 1.75, -6], [4, 1.75, -6], {cor: '#fff'});
    w.caixa(20, -3, 10, 2.6, .3, {cor: '#ff4d5e', topo: '#fff2d8'}); w.caixa(20, -14, 9, 1, .55, {cor: '#7a5bff', topo: '#e3d8ff'}); w.corrimao([14, .55, 1.6], [26, .55, 1.6], {cor: '#ffd23f'});
    w.corrimao([-14, .5, 13], [-8, 1.15, 13], {cor: '#ff4d5e'}); w.corrimao([-8, 1.15, 13], [-2, 1.15, 13], {cor: '#ff4d5e'}); w.corrimao([-2, 1.15, 13], [4, .5, 13], {cor: '#ff4d5e'});
    w.rampa(14, 13, 90, 3.6, 2.8, 1.05, {cor: '#1fb489', topo: '#9be15d'}); w.rampa(27.6, 13, -90, 3.6, 2.8, 1.05, {cor: '#1fb489', topo: '#9be15d'}); w.carro(20.8, 13, 0, '#ffd23f');
    for (const x of [-38, -22, 10, 32]){ w.palmeira(x, 20.5, 6 + (x % 3)); } w.palmeira(45, 12, 7); w.palmeira(-45, 14, 6.5); w.palmeira(-20, -23, 6); w.palmeira(24, -23, 7);
    for (const x of [-30, 38]){ w.caixa(x, 17, 5, 3.4, 2.5, {cor: '#ff8a3d', topo: '#fff', quina: false}); w.bloco('pura', x, 2.5, 17, 6, .25, 4.4, '#39c9e6'); w.letreiro(x, 3.2, 14.9, 180, 4, .9, x < 0 ? 'COCO GELADO' : 'ACAI', '#fff06a'); w.bloco('pura', x, 1, 15.2, 4.6, .12, .6, '#fff'); for (let i = 0; i < 5; i++) w.solta('pura', new T.SphereGeometry(.16, 10, 8), x - 1.6 + i * .8, 1.28, 15.2, '#6fbf4a'); }
    w.banco(-6, 21, 0, '#39c9e6', 3); w.banco(2, 21, 0, '#ff5fa8', 3); w.banco(20, 21, 0, '#ffd23f', 3); w.mesa(33, 2, 0, '#ff7ab8'); for (const x of [-26, -4, 18, 40]) w.poste(x, 24, 180);
    w.rampa(33, -20, 0, 3, 2.6, 1, {cor: '#3f7bff', topo: '#9fe8ff'}); w.varal([-20, 6, -23], [4, 6.5, -25.5]); w.varal([24, 6.4, -23], [45, 6, -19]);
    w.muros('slo', ['VERAO', 'ONDA', 'MIOLIM', 'ORLA', 'LIVRE', 'MARE', 'SOL']); w.predios('s', ['#ffe0c0', '#ffb8a0', '#fff0dc', '#f5a8b8', '#c9b4f0'], 14, 34, 8); w.predios('lo', ['#ffe0c0', '#ffb8a0', '#f5a8b8'], 6, 14, 8);
  },
  vaos: [{id: 'fusca', nome: 'Voando sobre o táxi', de: [13.5, 10.5, 17.6, 15.5], para: [24, 10.5, 33, 15.5], pts: 900, volta: 1}, {id: 'piramide', nome: 'Pirâmide de lado a lado', de: [-5, -9.5, .2, -2.5], para: [3.8, -9.5, 10, -2.5], pts: 600, volta: 1}, {id: 'mureta', nome: 'Da rampa ao calçadão', de: [13, -6, 27, 3.5], para: [13, 8, 27, 26], pts: 800}],
  fita: [2, 4.9, -6], grana: [[-42.3, 4.4, -7], [20.8, 3.4, 13], [0, 1.7, 25.4], [45.5, 4.6, -8], [-30, 1, 23], [20, 1.6, -14], [38, 1, 22]],
  objetivos: [
    {id: 'pts', tipo: 'pontos', nome: 'Pôr do sol rendendo', fala: 'Antes do sol sumir eu quero ver ponto subindo nesse placar!', npc: [-16, 4], alvo: 12000, tempo: 120, paga: 450},
    {id: 'skate', tipo: 'letras', palavra: 'SKATE', nome: 'Junte S-K-A-T-E', fala: 'As letras estão da concha até a outra ponta. Vai embalado!', npc: [-24, -14], tempo: 110, paga: 450, pos: [[-42.2, 4.4, -7], [-5, 2.1, 13], [2, 3.2, -6], [20.8, 3.1, 13], [45.4, 4.7, -8]]},
    {id: 'coleta', tipo: 'coleta', obj: 'coco', nome: 'Cocos fugitivos', fala: 'Meus cocos rolaram pelo calçadão! Me ajuda que tem água de coco no final.', npc: [-25, 13], tempo: 95, paga: 450, pos: [[-36, 1.2, 22], [0, 1.6, 25.2], [33, 1.8, 2], [20, 1.6, -14], [-14, 1.2, -18]]},
    {id: 'combol', tipo: 'letras', palavra: 'COMBO', combo: 1, nome: 'C-O-M-B-O de uma vez só', fala: 'Letras em linha reta, mas tem que ser num combo só. Trilho e manual, entendeu?', npc: [12, 4], tempo: 100, paga: 600, pos: [[11, 1.2, 1.6], [15.5, 1.8, 1.6], [20, 1.8, 1.6], [24.5, 1.8, 1.6], [29.5, 1.2, 1.6]]},
    {id: 'alto', tipo: 'altura', alvo: 3.5, nome: 'Tocar o céu', fala: 'A parede do mar é a melhor rampa daqui. Passa 3 metros e meio acima da borda!', npc: [34, -3], tempo: 75, paga: 500},
    {id: 'combo', tipo: 'combo', alvo: 6000, nome: 'Combo de verão', fala: 'Um combo só, cheio de estilo. Sai da rampa no revert e segue no manual.', npc: [6, 9], tempo: 100, paga: 650},
    {id: 'fita', tipo: 'fita', livre: 1, nome: 'Ache a fita secreta', paga: 600},
    {id: 'camp', tipo: 'camp', nome: 'Copa Calçadão', fala: 'Final da Copa Calçadão! Duas voltas de um minuto, a melhor conta.', npc: [30, 8.5], alvo: 16000, tempo: 60, paga: 1500, rivais: ['Maré Alta', 'Kauã Onda', 'Nina Parafina', 'Coqueiro', 'Luz do Posto 9']}]
},
/* ============================== 3 ============================== */
{ id: 'centrao', nome: 'Centrão Neon', sub: 'A cidade é sua depois da meia-noite', precisa: 10, semente: 313, lado: [88, 64], nevoa: 70, noite: true,
  ceu: ['#0b0a2a', '#5a2a7a', '#26174f'], hemi: ['#a8a0ff', '#5a3a6a', .74], sol: ['#b8c4ff', .42, [-.4, .8, -.35]], corSol: '#3a3560', inicio: [-18, -4, 90],
  monta(w){
    w.chao('asfalto', '#5d5a78', 6); const V = T.Vector3; w.pintura(0, -13, 88, 1, (c, W) => { c.fillStyle = '#ffd23f'; for (let x = 0; x < W; x += 4) c.fillRect(x, .4, 2.2, .18); }); w.pintura(-12, -13, 5, 13, (c, W, d) => { c.save(); c.translate(W, 0); c.rotate(Math.PI / 2); faixas(c, d, W); c.restore(); }); w.pintura(14, -13, 5, 13, (c, W, d) => { c.save(); c.translate(W, 0); c.rotate(Math.PI / 2); faixas(c, d, W); c.restore(); });
    w.pintura(0, 0, 40, 9, bolhas(['#2a1a6a', '#e45bff', '#39c9e6', '#ff4d8e', '#5a3bd6']), 0, .8);
    // museu suspenso: terraço, escadão e a laje vermelha em cima
    w.caixa(0, 21.5, 34, 20, 1.7, {cor: '#8f8aa8', topo: '#b9b3cf', quinas: 'b', nome: 'terraco'});
    w.escada(0, 6.7, 0, 10, 4.8, 1.7, {abas: [-5.3, 5.3], corrimaos: [-2.2, 2.2], cor: '#c9c4de', cor2: '#aaa4c4', corA: '#ff3b5c', corR: '#39f0e0', nome: 'escadao', nomeR: 'corrimao', nomeA: 'hubba'});
    w.rampa(-23, 20, 90, 9, 6, 1.7, {cor: '#8f8aa8', topo: '#e45bff'}); w.rampa(23, 20, -90, 9, 6, 1.7, {cor: '#8f8aa8', topo: '#39c9e6'});
    for (const x of [-14, 14]) for (const z of [17, 28]){ w.caixa(x, z, 1.4, 1.2, 9, {y: 1.7, cor: '#e0263f', quina: false}); } w.caixa(0, 22.5, 31, 12.6, 4, {y: 7, cor: '#26324a', quina: false}); w.bloco('pura', 0, 10.9, 22.5, 32, .9, 14, '#e0263f'); w.bloco('pura', 0, 6.6, 22.5, 32, .5, 14, '#e0263f'); w.bloco('luz', 0, 8.1, 16.15, 29, 1.7, .05, '#ffd98a'); w.letreiro(0, 9.9, 16.05, 180, 11, 1.2, 'MUSEU DA RUA', '#ffffff'); w.chaoLuz(0, 21, 14, '#ffb86a', .3);
    w.caixa(-7, 22, 7, 1, .5, {y: 1.7, cor: '#20242c', topo: '#4a5266', nome: 'granito'}); w.caixa(7, 22, 7, 1, .5, {y: 1.7, cor: '#20242c', topo: '#4a5266', nome: 'granito'}); w.corrimao([-4, 2.25, 26], [4, 2.25, 26], {cor: '#ffd23f'});
    w.quarto(-39, -8, -90, 26, 2.6, {deck: 2.4, arte: ['NEON', 4], cor: '#3a2f78', coping: '#39f0e0'}); w.quarto(39, -8, 90, 26, 2.6, {deck: 2.4, arte: ['NOITE', 0], cor: '#3a2f78', coping: '#ff5bd0'});
    w.rampa(0, -25.4, 180, 34, 3.4, 2.1, {cor: '#4a3f86', mtopo: 'g:ASFALTO:1:2048:256'}); w.caixa(0, -30.4, 34, 3.2, 2.1, {cor: '#4a3f86', topo: '#7a6fc0', quinas: 'f'});
    w.caixa(-24, 2, 8, .9, .5, {cor: '#e45bff', topo: '#f5d0ff'}); w.caixa(24, 2, 8, .9, .5, {cor: '#39c9e6', topo: '#d0f6ff'}); w.caixa(0, 0, 8, 2.8, .32, {cor: '#ffd23f', topo: '#fff0b8'});
    w.carro(-3, -13, 90, '#ffd23f'); w.rampa(-10.8, -13, 90, 3.4, 2.8, 1.1, {cor: '#ff3b5c', topo: '#ffd23f'}); w.rampa(4.8, -13, -90, 3.4, 2.8, 1.1, {cor: '#ff3b5c', topo: '#ffd23f'}); w.carro(24, -21, 90, '#39c9e6'); w.carro(-25, -22, 90, '#ff4d5e');
    for (const x of [14, 17, 20]) { w.caixa(x + 4, -8, 2.8, .5, .85, {cor: '#ff8a3d', topo: '#fff', nome: 'barreira'}); } w.corrimao([-34, .55, -4], [-20, .55, -4], {cor: '#39f0e0'}); w.corrimao([12, .55, -4], [32, .55, -4], {cor: '#ff5bd0'});
    // entrada do metrô
    w.caixa(-32, 14, 4, 6, 1, {cor: '#2b3a6a', topo: '#39c9e6'}); w.letreiro(-32, 3.2, 14, 90, 3.4, 1, 'METRO', '#39f0e0'); w.tubo('pura', new V(-32, 1, 12.6), new V(-32, 2.8, 12.6), .06, '#ddd'); w.tubo('pura', new V(-32, 1, 15.4), new V(-32, 2.8, 15.4), .06, '#ddd');
    w.banco(32, 11, 90, '#ff5fa8', 3); w.banco(32, 16, 90, '#ffd23f', 3); w.arvore(36, 24, '#7a5bff', 1.1); w.arvore(-37, 25, '#e45bff', 1.1); w.arvore(-28, 27, '#39c9e6', 1); w.arvore(29, 28, '#ff5fa8', 1);
    for (const [x, z, r] of [[-28, 6, 180], [28, 6, 180], [-18, -20, 0], [18, -20, 0], [-8, 5, 180], [8, 5, 180]]) w.poste(x, z, r);
    w.muros('nslo', ['MADRUGA', 'NEON', 'MIOLIM', 'SAMPA', 'VIRADA', '3AM', 'LUZ']); w.predios('nslo', ['#4a3f86', '#5a3a78', '#2f4a80', '#7a3a6a', '#3a5a78'], 14, 40, 8);
    const let_ = [['BAR DO ZE', '#ff5bd0'], ['24 HORAS', '#39f0e0'], ['PASTEL', '#ffd23f'], ['KARAOKE', '#ff4d5e'], ['HOTEL', '#9be15d'], ['FLIPER', '#e45bff'], ['LANCHES', '#ff8a3d'], ['VINIL', '#39c9e6']];
    let_.forEach(([t, c], i) => { const k = i % 4, x = -33 + k * 22; i < 4 ? w.letreiro(x, 6.5 + (i % 2) * 1.6, -38.6, 0, 7, 1.8, t, c) : w.letreiro(i % 2 ? 50.6 : -50.6, 7 + (i % 3), i < 6 ? -12 : 10, i % 2 ? -90 : 90, 7, 1.8, t, c); });
    for (const [x, z, c] of [[-20, 0, '#e45bff'], [20, 0, '#39c9e6'], [0, -22, '#ff4d8e'], [-36, 8, '#39f0e0'], [36, 8, '#ff5bd0'], [0, 4, '#7a5bff']]) w.chaoLuz(x, z, 9, c, .3);
  },
  vaos: [{id: 'escadao', nome: 'Escadão do Museu', de: [-6, 11.3, 6, 20], para: [-8, -4, 8, 7], pts: 1200}, {id: 'taxi', nome: 'Táxi na madrugada', de: [-11.5, -15.5, -6.6, -10.5], para: [.6, -15.5, 11, -10.5], pts: 900, volta: 1}, {id: 'lateral', nome: 'Do terraço pra rua', de: [-17, 12, -10, 31], para: [-34, 8, -17.3, 31], pts: 700}],
  fita: [0, 6.2, -28.8], grana: [[0, 2.9, 26], [-41.3, 4.7, -8], [41.3, 4.7, -8], [-3, 3.5, -13], [-32, 2.3, 14], [34, 1, 28], [0, 3.2, -30.4]],
  objetivos: [
    {id: 'pts', tipo: 'pontos', nome: 'Placar da madrugada', fala: 'O recorde do bairro tá no letreiro faz meses. Bora derrubar?', npc: [-20, 8], alvo: 28000, tempo: 120, paga: 800},
    {id: 'skate', tipo: 'letras', palavra: 'SKATE', nome: 'Junte S-K-A-T-E', fala: 'Cinco letras no escuro. Segue o brilho.', npc: [-30, -15], tempo: 110, paga: 800, pos: [[-41.2, 4.6, -8], [-3, 3.3, -13], [0, 2.9, 9], [7, 3.4, 22], [41.2, 4.6, -8]]},
    {id: 'combol', tipo: 'letras', palavra: 'COMBO', combo: 1, nome: 'C-O-M-B-O de uma vez só', fala: 'Trilho rosa comprido, um combo só. Não encosta no chão sem manual!', npc: [10, 2], tempo: 100, paga: 900, pos: [[8, 1.2, -4], [14, 1.8, -4], [22, 1.8, -4], [30, 1.8, -4], [35, 1.2, -4]]},
    {id: 'vao', tipo: 'vao', vao: 'escadao', nome: 'Pule o escadão do museu', fala: 'Esse escadão já derrubou muita gente. Passa por cima dele inteiro e eu te respeito.', npc: [12, 1.7, 14], tempo: 90, paga: 900},
    {id: 'manobra', tipo: 'manobras', lista: ['360 Flip', 'Hardflip', 'Method', 'Crooked', 'Nosegrind'], nome: 'Aula de técnica', fala: 'Quero aula completa: 360 Flip, Hardflip, Method, Crooked e Nosegrind.', npc: [20, 8], tempo: 120, paga: 900},
    {id: 'combo', tipo: 'combo', alvo: 15000, nome: 'Combo elétrico', fala: 'Acende essa rua! Um combo que pague a conta de luz.', npc: [-8, -19], tempo: 110, paga: 1100},
    {id: 'fita', tipo: 'fita', livre: 1, nome: 'Ache a fita secreta', paga: 900},
    {id: 'camp', tipo: 'camp', nome: 'Torneio da Meia-Noite', fala: 'Meia-noite em ponto. Duas voltas, um minuto cada. Só entra quem tem coragem.', npc: [28, -14], alvo: 36000, tempo: 60, paga: 2600, rivais: ['Vagalume', 'Dona da Rua', 'Insônia', 'Neon Jorge', 'Meia-Lua']}]
},
/* ============================== 4 ============================== */
{ id: 'viaduto', nome: 'Viaduto 900', sub: 'Mega rampa, bowl e concreto sem fim', precisa: 17, semente: 900, lado: [96, 60], nevoa: 80,
  ceu: ['#5a6ee0', '#ffd0dc', '#b8c8ff'], hemi: ['#f4ecff', '#9a8aa8', .7], sol: ['#fff0d8', .68, [.6, .62, -.5]], corSol: '#ffc0d0', nuvem: '#ffe2ec', inicio: [-12, 2, 90],
  monta(w){
    w.chao('liso', '#b4b2c4', 4); w.pintura(14, 2, 24, 10, bolhas(['#7a5bff', '#ff4d8e', '#39c9e6', '#ffd23f', '#ff8a3d'])); w.pintura(-10, 14, 18, 14, raios(['#39c9e6', '#f4f8ff', '#7a5bff']), 0, .7); w.pintura(8, -18, 14, 9, quadra('#ff4d5e', '#ffd23f', '#fff')); w.pintura(27, 10, 18, 13, bolhas(['#1fb489', '#39f0e0', '#ffd23f', '#9be15d']), 0, .85);
    // viaduto por cima
    w.caixa(0, 1, 170, 11, 1.4, {y: 10.5, cor: '#9a98aa', quina: false}); w.bloco('pura', 0, 11.9, 6.4, 170, .9, .3, '#c9c6d8'); w.bloco('pura', 0, 11.9, -4.4, 170, .9, .3, '#c9c6d8');
    ['MIOLIM', '900', 'RESPIRA', 'VOA ALTO'].forEach((p, i) => { const x = [-34, -13, 9, 31][i]; w.caixa(x, 1, 1.5, 3, 10.5, {v: false, quina: false}); w.bloco('g:' + p + ':' + i + ':512:1024', x, 0, 1, 1.5, 10.5, 3, '#fff', 0, {inteira: true}); });
    // mega rampa
    w.caixa(-45.4, -20, 8, 5, 6.5, {rot: 90, cor: '#ff4d5e', topo: '#ffd23f', quina: false}); w.rampa(-30.9, -20, -90, 8, 12, 6.5, {cor: '#ff4d5e', mtopo: 'madeira', topo: '#ffcf9a'}); w.rampa(-23, -20, 90, 6, 3.6, 1.6, {cor: '#3f7bff', mtopo: 'madeira', topo: '#9fe8ff'}); w.rampa(-5.5, -20, -90, 6.4, 6, 1.7, {cor: '#3f7bff', mtopo: 'madeira', topo: '#9fe8ff'}); w.quarto(17, -20, 90, 12, 4.2, {deck: 2, arte: ['MEGA', 0], cor: '#7a5bff', coping: '#39f0e0'});
    w.zona = {x: -40, z: -13.4, r: 1.7, txt: 'subir na mega rampa', para: [-44.5, -20, 90, 8]}; w.pintura(-40, -13.4, 3.4, 3.4, (c) => { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(1.7, 1.7, 1.65, 0, 7); c.fill(); c.fillStyle = '#20242c'; c.beginPath(); c.moveTo(1.7, .5); c.lineTo(2.7, 1.8); c.lineTo(2, 1.8); c.lineTo(2, 2.8); c.lineTo(1.4, 2.8); c.lineTo(1.4, 1.8); c.lineTo(.7, 1.8); c.fill(); });
    // halfpipes com spine
    w.quarto(-42, 18, -90, 15, 2.6, {deck: 2, arte: ['SPINE', 3], cor: '#1fb489'}); w.quarto(-24.4, 18, 90, 15, 2.6, {deck: 0, c1: '#ffd23f', c2: '#ff5fa8', cor: '#ff8a3d'}); w.quarto(-19.2, 18, -90, 15, 2.6, {deck: 0, c1: '#ffd23f', c2: '#ff5fa8', cor: '#ff8a3d'}); w.quarto(0, 18, 90, 15, 2.6, {deck: 2, arte: ['900', 1], cor: '#1fb489'});
    concha(w, 38, 12, 90, 8, 15, 3, 2.2, {deck: 2, c1: '#ff7ab8', c2: '#7a3bd6', cor: '#39c9e6', topo: '#e8fbff', coping: '#ffd23f'});
    w.caixa(13, 3.2, 10, 2.6, .3, {cor: '#ff4d8e', topo: '#ffe0ec'}); w.corrimao([12, .55, -3], [26, .55, -3], {cor: '#ffd23f'}); w.caixa(-22, -7, 12, 1, .55, {cor: '#7a5bff', topo: '#d9ccff'}); w.corrimao([-28, .55, -10.6], [-14, .55, -10.6], {cor: '#39f0e0'}); w.funbox(34, -18, 0, 7, 4, 3.6, 1.2, {trilho: 0, cor: '#1fb489', c1: '#ffd23f', c2: '#fff', corR: '#ff4d5e'});
    w.quarto(34, -27.4, 180, 16, 2.2, {deck: .5, c1: '#39c9e6', c2: '#3f7bff', cor: '#3f7bff'}); w.caixa(9, 25, 9, 1.2, .6, {cor: '#ff8a3d', topo: '#4fae5c'}); w.arvore(7, 25, '#ffcf3a', 1); w.arvore(11.5, 25, '#ff7ab8', 1); w.mesa(-6, 5.6, 0, '#ffd23f'); w.banco(-44, 4, 90, '#39c9e6', 3); w.banco(4, -26, 0, '#ff5fa8', 3); w.banco(-18, -27.5, 0, '#9be15d', 3); w.arvore(-44, -4, '#3fae5a', 1.1); w.arvore(45, -26, '#b86be0', 1.1); w.arvore(45, 27, '#ffcf3a', 1.1);
    w.varal([-13, 9, 2], [-44, 7, -16]); w.varal([9, 9, 2], [31, 9, 2]); w.varal([-13, 9, 2], [9, 9, 2]);
    w.muros('nslo', ['900', 'CONCRETO', 'MIOLIM', 'GRAVIDADE', 'SEM MEDO', 'ALTO', 'FAMILIA']); w.predios('nslo', ['#f5b8d0', '#b8c8ff', '#ffe0c0', '#c8f0e0', '#d8c8f8'], 8, 24, 9);
  },
  vaos: [{id: 'mega', nome: 'Vão da Mega Rampa', de: [-24, -24, -18.9, -16], para: [-12, -24, 4, -16], pts: 2500}, {id: 'spine', nome: 'Spine de lado a lado', de: [-24.5, 10, -21.82, 26], para: [-21.76, 10, -18.6, 26], pts: 1000, volta: 1, spine: 1}, {id: 'sobe', nome: 'Descida da mega', de: [-48, -24, -42.5, -16], para: [-43, -24, -28, -16], pts: 600}],
  fita: [-21.8, 6.9, 18], grana: [[-15, 5.2, -20], [21, 7, -20], [41, 5.6, 12], [-22, 1.7, -7], [34, 2.8, -18], [-44.4, 4.6, 18], [-45.5, 7.6, -20]],
  objetivos: [
    {id: 'pts', tipo: 'pontos', nome: 'Lenda do viaduto', fala: 'Aqui só fica o nome de quem faz ponto de gente grande.', npc: [-6, -6], alvo: 55000, tempo: 120, paga: 1300},
    {id: 'skate', tipo: 'letras', palavra: 'SKATE', nome: 'Junte S-K-A-T-E', fala: 'Da mega ao bowl, as letras dão a volta no viaduto inteiro.', npc: [4, -8], tempo: 120, paga: 1300, pos: [[-15, 5, -20], [21, 6.6, -20], [34, 2.9, -18], [41, 5.4, 12], [-21.8, 5, 18]]},
    {id: 'mega', tipo: 'vao', vao: 'mega', nome: 'Voe na Mega Rampa', fala: 'Pisa na seta amarela, sobe na mega e voa por cima do vão. Não freia!', npc: [-36, -11], tempo: 90, paga: 1500},
    {id: 'coleta', tipo: 'coleta', obj: 'cone', nome: 'Cones da obra', fala: 'A obra acabou e esqueceram os cones. Recolhe cinco pra gente fechar a pista!', npc: [0, 6], tempo: 100, paga: 1300, pos: [[-22, 1.7, -7], [19, 1.7, -3], [8, 1.8, 25], [34, 2.6, -18], [-32, 1.2, 18]]},
    {id: 'alto', tipo: 'altura', alvo: 5, nome: 'Acima do viaduto', fala: 'Quero você 5 metros acima da borda. A parede da mega ajuda.', npc: [12, -12], tempo: 90, paga: 1500},
    {id: 'combo', tipo: 'combo', alvo: 35000, nome: 'Combo de concreto', fala: 'Um combo. Trinta e cinco mil. Sem cair.', npc: [22, 2], tempo: 120, paga: 2000},
    {id: 'fita', tipo: 'fita', livre: 1, nome: 'Ache a fita secreta', paga: 1500},
    {id: 'camp', tipo: 'camp', nome: 'Final Nacional', fala: 'É a final. Os melhores do país estão aqui. Duas voltas, um minuto cada. Boa sorte!', npc: [18, -9], alvo: 70000, tempo: 60, paga: 5000, rivais: ['Rainha do Bowl', 'Concreto Jr.', 'Mestre Pixel', 'Furacão Dora', 'Novecentos']}]
}];
D.TOTAL = D.FASES.reduce((s, f) => s + f.objetivos.length, 0);
})();
