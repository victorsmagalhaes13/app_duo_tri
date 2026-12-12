/* Duelo Arcano — cartas, baralhos e arte (SVG gerado). */
window.Duelo = (function(){
  'use strict';

  const EL = {
    fogo:   { nome: 'Fogo',   c1: '#ff6b3d', c2: '#3a120a' },
    agua:   { nome: 'Água',   c1: '#3da9ff', c2: '#0b2346' },
    terra:  { nome: 'Terra',  c1: '#c99a5a', c2: '#2e2010' },
    vento:  { nome: 'Vento',  c1: '#6fdc8c', c2: '#0f3324' },
    luz:    { nome: 'Luz',    c1: '#ffd94a', c2: '#3d300a' },
    sombra: { nome: 'Sombra', c1: '#b08cff', c2: '#1d1236' },
  };
  const COR_MAG = '#38d6c9', COR_CIL = '#ff5c8a';

  /* Efeitos de monstro */
  const EF = {
    dano300: 'Ao ser invocado: causa 300 de dano ao rival.',
    cura500: 'Ao ser invocado: você ganha 500 PV.',
    cura1000: 'Ao ser invocado: você ganha 1000 PV.',
    compra1: 'Ao ser invocado: compre 1 carta.',
    quebraSup: 'Ao ser invocado: destrói 1 carta virada na zona de suporte do rival.',
    descarte: 'Ao ser invocado: o rival descarta 1 carta aleatória da mão.',
    destroiMaior: 'Ao ser invocado: destrói o monstro de maior ATK do rival.',
    flipDestroi: 'Ao ser revelado: destrói o monstro de maior ATK do rival.',
    flipDevolve: 'Ao ser revelado: devolve à mão do rival o monstro dele de maior ATK.',
    voltaMao: 'Quando destruído: volta para a sua mão.',
    perfura: 'Perfurante: ao atacar um monstro em defesa, causa a diferença como dano.',
    direto: 'Pode atacar o rival diretamente, mesmo com monstros no campo.',
    dupla: 'Pode atacar duas vezes por turno.',
    aura: 'Seus outros monstros com a face para cima ganham 300 de ATK.',
    muralha: 'Não é destruído em batalha por monstros de nível 4 ou menor.',
    vampiro: 'Quando causa dano de batalha ao rival, você ganha o mesmo valor em PV.',
  };
  const AO_INVOCAR = new Set(['dano300', 'cura500', 'cura1000', 'compra1', 'quebraSup', 'descarte', 'destroiMaior']);
  const AO_REVELAR = new Set(['flipDestroi', 'flipDevolve']);

  // [id, nome, elemento, nível, ATK, DEF, forma, cor do corpo, efeito]
  const MONSTROS = [
    ['f7', 'Diabrete Faísca', 'fogo', 1, 400, 200, 'espirito', '#ff8a3d', 'compra1'],
    ['f1', 'Salamandra Brasa', 'fogo', 2, 900, 500, 'serpente', '#e8502a', 'dano300'],
    ['f2', 'Lobo de Lava', 'fogo', 3, 1300, 800, 'fera', '#4a2a22', ''],
    ['f3', 'Fênix Juvenil', 'fogo', 4, 1500, 1000, 'ave', '#ff7a2a', 'voltaMao'],
    ['f4', 'Ogro Fornalha', 'fogo', 4, 1800, 600, 'golem', '#8a3a2a', ''],
    ['f5', 'Draco Rubro', 'fogo', 5, 2200, 1500, 'dragao', '#c8322a', 'perfura'],
    ['f6', 'Titã Vulcânico', 'fogo', 7, 2700, 2000, 'golem', '#3a2622', 'quebraSup'],
    ['t1', 'Tatu Rochoso', 'terra', 2, 700, 1500, 'fera', '#8a7a62', ''],
    ['t2', 'Golem de Barro', 'terra', 4, 1100, 2000, 'golem', '#9a6a3a', ''],
    ['t3', 'Javali de Pedra', 'terra', 4, 1700, 1100, 'fera', '#6a5a4a', ''],
    ['t4', 'Rinoceronte Couraçado', 'terra', 5, 2100, 1900, 'fera', '#7a7a80', ''],
    ['t5', 'Colosso de Granito', 'terra', 7, 2400, 3000, 'golem', '#8a8a92', 'muralha'],
    ['a1', 'Caranguejo-Escudo', 'agua', 3, 600, 1800, 'crustaceo', '#e0603a', ''],
    ['a2', 'Sereia Cantora', 'agua', 3, 1200, 1000, 'fada', '#2a9ab0', 'cura500'],
    ['a3', 'Tubarão Lâmina', 'agua', 4, 1700, 900, 'peixe', '#5a7a9a', ''],
    ['a4', 'Polvo Abissal', 'agua', 4, 1200, 1500, 'polvo', '#8a3a8a', 'flipDevolve'],
    ['a5', 'Serpente das Marés', 'agua', 6, 2300, 1700, 'serpente', '#2a7ac0', 'compra1'],
    ['a6', 'Leviatã Ancestral', 'agua', 8, 3000, 2500, 'dragao', '#1a5a9a', 'perfura'],
    ['v1', 'Pardal Veloz', 'vento', 2, 800, 400, 'ave', '#9a7a5a', 'direto'],
    ['v3', 'Harpia Uivante', 'vento', 3, 1300, 900, 'ave', '#5aa07a', 'quebraSup'],
    ['v2', 'Gavião Tempestade', 'vento', 4, 1200, 800, 'ave', '#4a6a8a', 'dupla'],
    ['v4', 'Grifo Dourado', 'vento', 5, 2100, 1400, 'fera', '#d0a040', ''],
    ['v5', 'Roc dos Céus', 'vento', 7, 2500, 2000, 'ave', '#3a8a6a', 'dupla'],
    ['l1', 'Fada Lúmen', 'luz', 2, 400, 800, 'fada', '#fff3b0', 'cura500'],
    ['l6', 'Monge da Aurora', 'luz', 3, 1300, 1100, 'humanoide', '#e0a040', ''],
    ['l2', 'Sentinela Alva', 'luz', 4, 1400, 1700, 'humanoide', '#e8e8f0', ''],
    ['l3', 'Unicórnio Prisma', 'luz', 4, 1500, 1200, 'fera', '#f4f0ff', 'aura'],
    ['l4', 'Paladino Solar', 'luz', 6, 2400, 1800, 'humanoide', '#f0c040', ''],
    ['l5', 'Serafim Radiante', 'luz', 8, 2900, 2400, 'fada', '#fff8d8', 'cura1000'],
    ['s1', 'Morcego Vampiro', 'sombra', 2, 800, 600, 'ave', '#3a2a4a', 'vampiro'],
    ['s6', 'Gárgula Noturna', 'sombra', 3, 1200, 1400, 'golem', '#4a4a5a', ''],
    ['s2', 'Espectro da Névoa', 'sombra', 3, 1000, 1300, 'espirito', '#9a8ab0', 'flipDestroi'],
    ['s3', 'Cavaleiro Sombrio', 'sombra', 4, 1800, 1000, 'humanoide', '#2a2238', ''],
    ['s4', 'Lich Rúnico', 'sombra', 5, 2000, 1500, 'espirito', '#4a3a6a', 'descarte'],
    ['s5', 'Dragão do Eclipse', 'sombra', 8, 3000, 2200, 'dragao', '#2a1a3a', 'destroiMaior'],
  ];

  // [id, nome, ícone, efeito, texto]
  const FEITICOS = [
    ['m1', 'Bola de Fogo', 'chama', 'dano800', 'Causa 800 de dano ao rival.'],
    ['m2', 'Poção Vital', 'pocao', 'cura1500', 'Você ganha 1500 PV.'],
    ['m3', 'Visão Arcana', 'olho', 'compra2', 'Compre 2 cartas.'],
    ['m4', 'Raio Arcano', 'raio', 'destroi1', 'Destrói 1 monstro do rival à sua escolha.'],
    ['m5', 'Terremoto', 'tremor', 'destroiTodos', 'Destrói todos os monstros do campo, dos dois lados.'],
    ['m6', 'Vendaval', 'vento', 'limpaSup', 'Destrói todas as cartas na zona de suporte do rival.'],
    ['m7', 'Ressurgir', 'renasce', 'ressurgir', 'Invoque em ataque 1 monstro do seu cemitério.'],
    ['m8', 'Fúria Ancestral', 'estrela', 'furia', '1 monstro seu com a face para cima ganha 700 de ATK.'],
  ];
  const CILADAS = [
    ['c1', 'Espelho Partido', 'espelho', 'espelho', 'Quando um monstro do rival declara ataque: destrói esse monstro.'],
    ['c2', 'Muralha de Vento', 'muro', 'muralhaVento', 'Quando um monstro do rival declara ataque: anula o ataque e encerra a fase de batalha.'],
    ['c3', 'Fosso Oculto', 'fosso', 'fosso', 'Quando o rival invoca um monstro com 1500 de ATK ou mais: destrói esse monstro.'],
    ['c4', 'Anulação', 'anula', 'anula', 'Quando o rival ativa um feitiço: anula o efeito e destrói a carta.'],
    ['c5', 'Espinheiro', 'espinho', 'espinho', 'Quando um monstro do rival declara ataque: causa 1000 de dano ao rival (o ataque continua).'],
  ];

  const CARTAS = {};
  for (const [id, nome, el, nv, atk, def, forma, cor, ef] of MONSTROS)
    CARTAS[id] = { id, tipo: 'mon', nome, el, nv, atk, def, forma, cor, ef, texto: ef ? EF[ef] : '' };
  for (const [id, nome, icone, ef, texto] of FEITICOS) CARTAS[id] = { id, tipo: 'mag', nome, icone, ef, texto };
  for (const [id, nome, icone, ef, texto] of CILADAS) CARTAS[id] = { id, tipo: 'cil', nome, icone, ef, texto };

  const DECKS = {
    vulcao: { nome: 'Fúria Vulcânica', curto: 'Vulcânico', el: ['fogo', 'terra'], rival: 'Brasa, a Forjadora',
      lista: [['f7', 2], ['f1', 2], ['f2', 2], ['f3', 2], ['f4', 2], ['t1', 1], ['t2', 1], ['t3', 2], ['f5', 1], ['t4', 1], ['f6', 1], ['t5', 1],
        ['m1', 2], ['m4', 1], ['m2', 1], ['m3', 1], ['m8', 1], ['m7', 1], ['c1', 1], ['c3', 2], ['c5', 2]] },
    mares: { nome: 'Maré Tempestuosa', curto: 'Marés', el: ['agua', 'vento'], rival: 'Nerea das Marés',
      lista: [['a1', 2], ['a2', 2], ['a3', 2], ['a4', 2], ['v1', 2], ['v2', 2], ['v3', 2], ['a5', 1], ['v4', 1], ['a6', 1], ['v5', 1],
        ['m3', 2], ['m6', 1], ['m4', 1], ['m2', 1], ['m7', 1], ['m5', 1], ['c2', 2], ['c4', 2], ['c1', 1]] },
    eclipse: { nome: 'Eclipse', curto: 'Eclipse', el: ['luz', 'sombra'], rival: 'Vesper do Eclipse',
      lista: [['l1', 2], ['l6', 1], ['l2', 2], ['l3', 2], ['s1', 2], ['s6', 1], ['s2', 2], ['s3', 2], ['l4', 1], ['s4', 1], ['l5', 1], ['s5', 1],
        ['m4', 1], ['m5', 1], ['m7', 1], ['m2', 1], ['m3', 1], ['m8', 1], ['m6', 1], ['c1', 1], ['c2', 1], ['c3', 1], ['c4', 1], ['c5', 1]] },
  };

  /* ---------- Arte ---------- */
  const FORMAS = {
    dragao: (b, a, e) => `<path d="M44 40L24 8l22 19 7-21 8 25z" fill="${a}" opacity=".85"/><path d="M18 62q4-20 26-22l16-14q8-6 16-2l-3 6-8 1-8 16q6 12-6 16z" fill="${b}"/><path d="M20 60q-12-2-14-14 6 8 16 6z" fill="${b}"/><path d="M65 23l4-8 2 7z" fill="${a}"/><circle cx="71" cy="27" r="1.9" fill="${e}"/><path d="M30 52q8-4 16 0" stroke="${a}" stroke-width="1.6" fill="none" opacity=".7"/>`,
    fera: (b, a, e) => `<path d="M62 27l1-9 5 7zM70 26l3-8 3 9z" fill="${b}"/><path d="M23 40q-10-6-13-16 7 8 15 10z" fill="${b}"/><ellipse cx="44" cy="44" rx="22" ry="11" fill="${b}"/>${[27, 36, 50, 59].map(x => `<rect x="${x}" y="48" width="6" height="15" rx="2" fill="${b}"/>`).join('')}<circle cx="67" cy="34" r="10" fill="${b}"/><path d="M74 36l9 1-8 4z" fill="${a}"/><circle cx="70" cy="31" r="1.9" fill="${e}"/><path d="M30 38q14-8 28 0" stroke="${a}" stroke-width="2" fill="none" opacity=".7"/>`,
    ave: (b, a, e) => `<path d="M50 40L12 16q8 20 24 28zM50 40l38-24q-8 20-24 28z" fill="${a}"/><path d="M50 54l-7 12h14z" fill="${b}"/><ellipse cx="50" cy="44" rx="11" ry="13" fill="${b}"/><circle cx="50" cy="28" r="8" fill="${b}"/><path d="M47 31l3 7 3-7z" fill="#ffcf5c"/><circle cx="46.5" cy="27" r="1.6" fill="${e}"/><circle cx="53.5" cy="27" r="1.6" fill="${e}"/>`,
    peixe: (b, a, e) => `<path d="M27 38L9 25v26z" fill="${a}"/><path d="M42 29l10-15 6 16z" fill="${a}"/><ellipse cx="50" cy="38" rx="26" ry="12" fill="${b}"/><path d="M61 43l2 3 2-3 2 3 2-3 2 3" stroke="#fff" fill="none" stroke-width="1.1"/><circle cx="66" cy="34" r="2" fill="${e}"/><path d="M35 33q4 5 0 10M41 32q4 6 0 12" stroke="${a}" fill="none" stroke-width="1.5"/>`,
    golem: (b, a, e) => `<rect x="25" y="26" width="11" height="25" rx="4" fill="${b}"/><rect x="64" y="26" width="11" height="25" rx="4" fill="${b}"/><rect x="40" y="50" width="8" height="15" rx="2" fill="${b}"/><rect x="52" y="50" width="8" height="15" rx="2" fill="${b}"/><rect x="35" y="23" width="30" height="30" rx="5" fill="${b}"/><rect x="42" y="9" width="16" height="15" rx="4" fill="${b}"/><rect x="45" y="14" width="3" height="3" fill="${e}"/><rect x="52" y="14" width="3" height="3" fill="${e}"/><path d="M41 31l9 6 9-6M43 44h14" stroke="${a}" stroke-width="2" fill="none"/>`,
    espirito: (b, a, e) => `<path d="M31 40q-10 2-15-6M69 40q10 2 15-6" stroke="${b}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M30 64q-2-46 20-48 22 2 20 48l-6-6-7 6-7-6-7 6-7-6z" fill="${b}" opacity=".93"/><ellipse cx="43" cy="32" rx="3.5" ry="4.5" fill="${e}"/><ellipse cx="57" cy="32" rx="3.5" ry="4.5" fill="${e}"/><path d="M44 44q6 4 12 0" stroke="${a}" stroke-width="2" fill="none"/>`,
    humanoide: (b, a, e) => `<path d="M64 52L80 13" stroke="#e8edf5" stroke-width="3" stroke-linecap="round"/><path d="M59 46l9 3" stroke="${a}" stroke-width="3"/><path d="M42 28h16l4 26H38z" fill="${b}"/><rect x="41" y="54" width="6" height="12" fill="${b}"/><rect x="53" y="54" width="6" height="12" fill="${b}"/><circle cx="36" cy="44" r="9" fill="${a}"/><circle cx="36" cy="44" r="4" fill="${b}"/><circle cx="50" cy="20" r="8" fill="${b}"/><path d="M44 20h12" stroke="${e}" stroke-width="2.5"/><path d="M42 16l8-10 8 10z" fill="${a}"/>`,
    serpente: (b, a, e) => `<path d="M14 62q14-26 30-12t28-14q4-8-4-14" stroke="${b}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M14 62q14-26 30-12t28-14" stroke="${a}" stroke-width="2" fill="none" stroke-dasharray="3 5"/><ellipse cx="64" cy="20" rx="10" ry="7" fill="${b}"/><circle cx="67" cy="18" r="1.9" fill="${e}"/><path d="M73 22l7 1-4 2 4 2-7-1" stroke="#ff5c8a" stroke-width="1.2" fill="none"/>`,
    fada: (b, a, e) => `<ellipse cx="38" cy="30" rx="12" ry="16" fill="${a}" opacity=".55" transform="rotate(-25 38 30)"/><ellipse cx="62" cy="30" rx="12" ry="16" fill="${a}" opacity=".55" transform="rotate(25 62 30)"/><ellipse cx="40" cy="47" rx="7" ry="10" fill="${a}" opacity=".4" transform="rotate(30 40 47)"/><ellipse cx="60" cy="47" rx="7" ry="10" fill="${a}" opacity=".4" transform="rotate(-30 60 47)"/><path d="M50 33l-8 28h16z" fill="${b}"/><circle cx="50" cy="27" r="7" fill="#f7dcc4"/><path d="M43 26q7-11 14 0" fill="${b}"/><circle cx="47.5" cy="28.5" r="1.2" fill="${e}"/><circle cx="52.5" cy="28.5" r="1.2" fill="${e}"/><path d="M78 12l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#fff"/>`,
    crustaceo: (b, a, e) => `<path d="M34 50l-10 10M38 54l-6 10M66 50l10 10M62 54l6 10" stroke="${b}" stroke-width="3"/><path d="M34 42q-10-4-12-14M66 42q10-4 12-14" stroke="${b}" stroke-width="4" fill="none"/><path d="M14 26a8 8 0 1 1 14 4l-6-2z" fill="${a}"/><path d="M86 26a8 8 0 1 0-14 4l6-2z" fill="${a}"/><ellipse cx="50" cy="46" rx="20" ry="12" fill="${b}"/><path d="M44 37v-9M56 37v-9" stroke="${b}" stroke-width="2"/><circle cx="44" cy="27" r="2.4" fill="${e}"/><circle cx="56" cy="27" r="2.4" fill="${e}"/><path d="M36 46q14 8 28 0" stroke="${a}" stroke-width="2" fill="none"/>`,
    polvo: (b, a, e) => `${[30, 40, 50, 60, 70].map(x => `<path d="M${x} 36q${((x - 50) / 3).toFixed(1)} 13 ${(x - 50) / 2} 26" stroke="${b}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}<ellipse cx="50" cy="27" rx="18" ry="16" fill="${b}"/><ellipse cx="43" cy="29" rx="3.5" ry="4" fill="${e}"/><ellipse cx="57" cy="29" rx="3.5" ry="4" fill="${e}"/><circle cx="44" cy="17" r="2" fill="${a}"/><circle cx="54" cy="15" r="1.5" fill="${a}"/>`,
  };
  const MOTIVO = {
    fogo: c => `<path d="M12 60q4-10 8 0M80 58q4-12 9 0M60 66q3-7 6 0" fill="${c}" opacity=".5"/>`,
    agua: c => `<path d="M0 60q8-5 16 0t16 0 16 0 16 0 16 0 16 0 16 0" stroke="${c}" stroke-width="2" fill="none" opacity=".5"/>`,
    terra: c => `<path d="M0 64l14-6 12 4 16-8 18 6 14-4 26 8v8H0z" fill="${c}" opacity=".35"/>`,
    vento: c => `<path d="M6 16q20-8 30 2M64 60q18-6 30 2M70 12q12-4 22 2" stroke="${c}" stroke-width="2" fill="none" opacity=".55"/>`,
    luz: c => `<g stroke="${c}" stroke-width="2" opacity=".35"><path d="M50 36L50 0M50 36L10 4M50 36L90 4M50 36L0 30M50 36L100 30"/></g>`,
    sombra: c => `<circle cx="84" cy="14" r="8" fill="${c}" opacity=".6"/><circle cx="88" cy="11" r="7" fill="#0b0814"/>`,
  };
  const ICONES = {
    chama: c => `<path d="M50 10q15 18 10 31 7-4 7-12 11 15 0 29-11 9-23 0-12-13 0-29 2 8 6 10-4-17 6-29z" fill="#ffb347"/><path d="M50 38q6 8 4 14-4 6-8 0-3-6 4-14z" fill="#fff3b0"/>`,
    pocao: c => `<path d="M44 12h12v15l12 22q4 11-8 11H40q-12 0-8-11l12-22z" fill="none" stroke="#e8f6ff" stroke-width="3"/><path d="M36 46h28l4 6q2 6-6 6H38q-8 0-6-6z" fill="#ff5c8a"/><rect x="42" y="8" width="16" height="5" rx="2" fill="#c99a5a"/>`,
    olho: c => `<path d="M12 36q38-32 76 0-38 32-76 0z" fill="#e8f6ff"/><circle cx="50" cy="36" r="11" fill="${c}"/><circle cx="50" cy="36" r="5" fill="#0b1a24"/><circle cx="46" cy="32" r="2" fill="#fff"/>`,
    raio: c => `<path d="M58 6L30 40h17l-7 27 32-38H54z" fill="#fff3b0" stroke="#ffd94a" stroke-width="2"/>`,
    tremor: c => `<path d="M0 46l20-4 14 6 18-6 16 4 32-4v28H0z" fill="#6a4a2a"/><path d="M50 42l-6 8 8 4-6 8 4 8" stroke="#ffcf5c" stroke-width="3" fill="none"/><path d="M28 30l6-8 6 6zM66 26l7-6 4 8z" fill="#a08060"/>`,
    vento: c => `<path d="M14 26h46q12 0 10-10-3-8-11-3M14 38h62q12 0 10 10-3 8-11 3M20 50h30" stroke="#e8f6ff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    renasce: c => `<path d="M24 62h52" stroke="#a08060" stroke-width="5"/><path d="M38 62V42q0-12 12-12t12 12v20" fill="#5a5a6a"/><path d="M50 56V12M38 24l12-12 12 12" stroke="#fff3b0" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    estrela: c => `<path d="M50 8l8 18 20 2-15 13 5 20-18-11-18 11 5-20-15-13 20-2z" fill="#ffd94a" stroke="#fff3b0" stroke-width="2"/>`,
    espelho: c => `<rect x="34" y="10" width="32" height="52" rx="16" fill="#cfe8ff" stroke="#e8f6ff" stroke-width="3"/><path d="M42 18l10 14-6 6 10 16M52 32l8-4" stroke="#3a1a2a" stroke-width="2" fill="none"/>`,
    muro: c => `<g fill="#c9d6e0" stroke="#3a1a2a" stroke-width="1.5">${[0, 1, 2, 3].map(r => [0, 1, 2].map(k => `<rect x="${18 + k * 22 + (r % 2 ? 11 : 0)}" y="${16 + r * 11}" width="${r % 2 && k === 2 ? 11 : 22}" height="11"/>`).join('')).join('')}</g><path d="M10 12q20-8 30 0M60 10q16-6 30 2" stroke="#e8f6ff" stroke-width="3" fill="none"/>`,
    fosso: c => `<ellipse cx="50" cy="46" rx="36" ry="14" fill="#0b0814"/><path d="M28 50l4-14 4 14zM42 54l4-18 4 18zM56 54l4-18 4 18zM68 50l4-14 4 14z" fill="#c9d6e0"/>`,
    anula: c => `<circle cx="50" cy="36" r="24" fill="none" stroke="#ff5c8a" stroke-width="7"/><path d="M33 19l34 34" stroke="#ff5c8a" stroke-width="7"/>`,
    espinho: c => `<path d="M8 56q22-20 42-6t42-10" stroke="#5a8a3a" stroke-width="5" fill="none"/>${[[18, 48], [32, 42], [46, 48], [60, 50], [74, 44], [86, 40]].map(([x, y], i) => `<path d="M${x - 4} ${y}l4 ${i % 2 ? 10 : -10} 4 ${i % 2 ? -10 : 10}z" fill="#c9e0a0"/>`).join('')}`,
  };

  const cache = {};
  function arte(d){
    if (cache[d.id]) return cache[d.id];
    let fundo, corpo;
    if (d.tipo === 'mon'){
      const E = EL[d.el];
      fundo = `<rect width="100" height="72" fill="${E.c2}"/><circle cx="50" cy="38" r="34" fill="${E.c1}" opacity=".25"/>${MOTIVO[d.el](E.c1)}<path d="M0 64h100v8H0z" fill="#000" opacity=".25"/>`;
      corpo = FORMAS[d.forma](d.cor, E.c1, d.el === 'sombra' ? '#ff4a6a' : d.el === 'luz' ? '#2a4a8a' : '#fff3b0');
    } else {
      const c = d.tipo === 'mag' ? COR_MAG : COR_CIL;
      fundo = `<rect width="100" height="72" fill="${d.tipo === 'mag' ? '#0c2e33' : '#330c1e'}"/><circle cx="50" cy="36" r="32" fill="${c}" opacity=".22"/>`;
      corpo = ICONES[d.icone](c);
    }
    return (cache[d.id] = `<svg viewBox="0 0 100 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${fundo}${corpo}</svg>`);
  }
  const cor = d => d.tipo === 'mon' ? EL[d.el].c1 : d.tipo === 'mag' ? COR_MAG : COR_CIL;

  return { EL, EF, CARTAS, DECKS, AO_INVOCAR, AO_REVELAR, arte, cor };
})();
