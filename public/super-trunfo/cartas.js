/* Super Trunfo — baralho (32 cartas, 8 por povo) e retratos em SVG */
(function(){
  'use strict';

  const ATTRS = [
    { id: 'forca', name: 'Força' },
    { id: 'agilidade', name: 'Agilidade' },
    { id: 'magia', name: 'Magia' },
    { id: 'defesa', name: 'Defesa' },
    { id: 'coragem', name: 'Coragem' },
  ];

  const RACES = {
    H: { name: 'Homens', one: 'Homem', c1: '#2f6fb0', c2: '#16324f', skins: ['#e8b98f', '#a8703f', '#c98d5c', '#7a4a2c'] },
    A: { name: 'Anões', one: 'Anão', c1: '#b9772a', c2: '#4a2a12', skins: ['#e6b08a', '#d79a70', '#b97a4f'] },
    E: { name: 'Elfos', one: 'Elfo', c1: '#2f9468', c2: '#12402f', skins: ['#f3dcc4', '#d9b592', '#b98a63'] },
    O: { name: 'Orcs', one: 'Orc', c1: '#a83a33', c2: '#431513', skins: ['#7f9f4a', '#6a8a52', '#94a35c', '#5d7a5f'] },
  };

  // nome, [força, agilidade, magia, defesa, coragem], chapéu, arma, cor do cabelo, f = rosto sem barba e cabelo longo
  const DATA = {
    H: [
      ['Rei Aldren', [78, 64, 45, 82, 95], 'crown', 'sword', '#6b4423'],
      ['Capitã Isaura', [70, 76, 25, 74, 90], 'helm', 'spear', '#8a3b1f', 1],
      ['Cavaleiro Bento', [80, 52, 12, 88, 79], 'helm', 'sword', '#3a2a1c'],
      ['Maga Celina', [28, 58, 89, 40, 72], 'mage', 'staff', '#d9c27a', 1],
      ['Arqueiro Tomé', [55, 83, 18, 46, 70], 'hood', 'bow', '#4b3220'],
      ['Ladina Mirela', [42, 91, 30, 34, 66], 'hood', 'dagger', '#1c1614', 1],
      ['Ferreiro Osvald', [84, 35, 10, 72, 63], 'none', 'hammer', '#9a9a9a'],
      ['Monge Anselmo', [50, 68, 66, 60, 81], 'none', 'staff', '#5a4632'],
    ],
    A: [
      ['Rei Durgan', [86, 38, 40, 94, 92], 'crown', 'axe', '#c9582a'],
      ['Guardiã Hilda', [75, 40, 28, 97, 83], 'helm', 'hammer', '#d9a441', 1],
      ['Berserker Torvin', [92, 55, 8, 61, 94], 'horn', 'axe', '#a8321e'],
      ['Runista Balgor', [48, 32, 85, 76, 68], 'hood', 'staff', '#e8e4da'],
      ['Mineiro Grum', [79, 44, 14, 78, 60], 'helm', 'hammer', '#3a2a22'],
      ['Besteira Dagna', [58, 69, 16, 67, 73], 'hood', 'bow', '#7a3b1a', 1],
      ['Forjador Kazrik', [88, 30, 52, 85, 65], 'none', 'hammer', '#26201c'],
      ['Cervejeiro Bolin', [66, 48, 22, 80, 77], 'none', 'axe', '#e0a94a'],
    ],
    E: [
      ['Rainha Laeriel', [52, 87, 96, 62, 84], 'crown', 'staff', '#efe6c0', 1],
      ['Lâmina Faelar', [67, 95, 48, 54, 80], 'circlet', 'sword', '#cfd6dc'],
      ['Arqueira Nimwen', [49, 93, 44, 43, 75], 'hood', 'bow', '#a8562a', 1],
      ['Druida Thalion', [45, 60, 92, 68, 64], 'circlet', 'staff', '#5d6b3a'],
      ['Vidente Elunis', [22, 63, 98, 37, 58], 'mage', 'staff', '#b9a4e0', 1],
      ['Sentinela Cael', [63, 81, 35, 77, 82], 'helm', 'spear', '#2a2420'],
      ['Sombra Ysera', [47, 97, 59, 31, 61], 'hood', 'dagger', '#1d1b2e', 1],
      ['Bardo Lirien', [33, 78, 74, 41, 56], 'circlet', 'dagger', '#e3b84f'],
    ],
    O: [
      ['Senhor Gorthak', [97, 53, 36, 84, 93], 'crown', 'axe', '#17120f'],
      ['Xamã Urzka', [57, 45, 90, 58, 71], 'horn', 'staff', '#e3ddd0', 1],
      ['Destruidor Mog', [99, 26, 5, 79, 76], 'horn', 'hammer', '#17120f'],
      ['Batedora Razha', [64, 85, 20, 45, 78], 'hood', 'dagger', '#3d1a14', 1],
      ['Lanceiro Drub', [76, 66, 11, 65, 85], 'helm', 'spear', '#2b1d14'],
      ['Muralha Brak', [83, 24, 9, 99, 74], 'helm', 'hammer', '#17120f'],
      ['Caçadora Shura', [69, 80, 24, 50, 86], 'none', 'bow', '#7a2a1a', 1],
      ['Fúria Krall', [94, 61, 7, 48, 98], 'horn', 'axe', '#a82a1a'],
    ],
  };

  const CARDS = [];
  for (const r of Object.keys(DATA)) DATA[r].forEach(([name, v, hat, arm, hair, fem], i) => {
    CARDS.push({ id: r + (i + 1), race: r, n: i + 1, leader: i === 0, name, v, hat, arm, hair, fem: !!fem, skin: RACES[r].skins[i % RACES[r].skins.length] });
  });

  const SCENE = {
    H: '<path d="M0 110V78h14v-14h6v6h6v-6h6v14h16v32zM112 110V74h10V60h6v6h6v-6h6v6h6v-6h6v50z" fill="#0c1d30" opacity=".6"/>',
    A: '<path d="M0 110 30 46l16 26 14-18 34 56zM90 110l32-60 38 60z" fill="#22120a" opacity=".6"/><path d="M30 46l-7 15 7-3 6 4zM122 50l-8 15 8-3 7 3z" fill="#fff" opacity=".4"/>',
    E: '<g fill="#072419" opacity=".6"><path d="M4 110 22 34l18 76zM28 110l14-56 14 56zM108 110l14-66 14 66zM126 110l16-80 18 80z"/></g><g fill="#d8ffb0" opacity=".7"><circle cx="18" cy="26" r="1.6"/><circle cx="52" cy="18" r="1.2"/><circle cx="138" cy="20" r="1.6"/><circle cx="112" cy="32" r="1.2"/></g>',
    O: '<path d="M0 110 36 44h16l34 66zM96 110l30-46 34 46z" fill="#1c0605" opacity=".7"/><path d="M36 44h16l4 10-6 18-5-12-5 20-6-22z" fill="#ff8a2b" opacity=".85"/><circle cx="44" cy="26" r="9" fill="#2a1210" opacity=".6"/><circle cx="54" cy="17" r="7" fill="#2a1210" opacity=".5"/>',
  };

  const ARM = {
    sword: '<path d="M-2.5 6V-48L0-54 2.5-48V6z" fill="#dfe6ec"/><path d="M-10 6h20v4h-20z" fill="#d9a93f"/><path d="M-2 10h4v14h-4z" fill="#5a3a20"/>',
    axe: '<path d="M-2-48h4v78h-4z" fill="#6b4426"/><path d="M2-46q16-4 18 12-2 14-18 8z" fill="#cfd6dc"/><path d="M-2-40q-9-2-11 6 2 7 11 4z" fill="#aeb7bf"/>',
    hammer: '<path d="M-2-40h4v70h-4z" fill="#6b4426"/><rect x="-15" y="-52" width="30" height="18" rx="3" fill="#aeb7bf"/><path d="M-9-52h4v18h-4zM5-52h4v18h-4z" fill="#d9a93f"/>',
    spear: '<path d="M-1.6-44h3.2v76h-3.2z" fill="#7a5230"/><path d="M0-64 6-46 0-40-6-46z" fill="#dfe6ec"/>',
    bow: '<path d="M-6-50Q22-12-6 28" fill="none" stroke="#8a5a2c" stroke-width="4"/><path d="M-6-50V28" stroke="#f2ead8" stroke-width="1"/><path d="M-16-11h30" stroke="#d9c9a8" stroke-width="2"/><path d="M20-11l-8-4v8z" fill="#dfe6ec"/>',
    staff: '<path d="M-2-40h4v72h-4z" fill="#6b4a2c"/><circle cy="-46" r="13" fill="#9be8ff" opacity=".3"/><circle cy="-46" r="7.5" fill="#9be8ff"/><circle cx="-2" cy="-49" r="2.4" fill="#fff"/>',
    dagger: '<path d="M-3 0V-22L0-30 3-22V0z" fill="#dfe6ec"/><path d="M-8 0h16v3h-16z" fill="#d9a93f"/><path d="M-2 3h4v12h-4z" fill="#3a2418"/>',
  };

  function hatSVG(c, top){
    const y = t => top + t, col = RACES[c.race].c2;
    switch (c.hat){
      case 'crown': return `<path d="M60 ${y(13)}V${y(-7)}l9 8 11-13 11 13 9-8v20z" fill="#f2c14e" stroke="#9a6a14"/><circle cx="80" cy="${y(6)}" r="3" fill="#e0403a"/><circle cx="68" cy="${y(8)}" r="2" fill="#4ab0ff"/><circle cx="92" cy="${y(8)}" r="2" fill="#4ab0ff"/>`;
      case 'helm': return `<path d="M56 ${y(21)}Q56 ${y(-7)} 80 ${y(-7)}T104 ${y(21)}l-7-5H63z" fill="#aab4bd"/><path d="M77 ${y(-7)}h6v34l-3 5-3-5z" fill="#d7dee4"/>`;
      case 'horn': return `<path d="M58 ${y(14)}Q60 ${y(-5)} 80 ${y(-5)}T102 ${y(14)}z" fill="#6c5a4c"/><path d="M60 ${y(9)}Q42 ${y(6)} 42 ${y(-15)}q7 12 22 13zM100 ${y(9)}q18-3 18-24-7 12-22 13z" fill="#efe3c8"/>`;
      case 'hood': return `<path d="M50 88Q48 ${y(-10)} 80 ${y(-11)}T110 88l-11-4Q104 ${y(11)} 80 ${y(10)}T61 84z" fill="${col}" stroke="#000" stroke-opacity=".3"/>`;
      case 'mage': return `<path d="M48 ${y(13)}q32-10 64 0l-12-6-15-26-9 3-16 23z" fill="${col}" stroke="#f2c14e" stroke-width="1.5"/>`;
      case 'circlet': return `<path d="M58 ${y(15)}q22-9 44 0" fill="none" stroke="#f2c14e" stroke-width="3"/><path d="M80 ${y(5)}l4 6-4 6-4-6z" fill="#7dffd0"/>`;
    }
    return '';
  }

  /** Retrato da carta (viewBox 0 0 160 110). */
  function portrait(c){
    const R = RACES[c.race], orc = c.race === 'O', dwarf = c.race === 'A', elf = c.race === 'E';
    const top = dwarf ? 36 : orc ? 30 : 28, w = orc ? 24 : dwarf ? 23 : 20, cy = top + 25, g = 'g' + c.id;
    let s = `<svg viewBox="0 0 160 110" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="${g}" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="${R.c1}"/><stop offset="1" stop-color="${R.c2}"/></radialGradient></defs><rect width="160" height="110" fill="url(#${g})"/>${SCENE[c.race]}`;
    s += `<g transform="translate(${c.fem ? 126 : 130} 80) rotate(8)">${ARM[c.arm]}</g>`;
    if (c.fem || elf) s += `<path d="M${80 - w - 5} 98Q${80 - w - 8} ${top - 5} 80 ${top - 5}T${80 + w + 5} 98z" fill="${c.hair}"/>`;
    const sh = orc ? 46 : dwarf ? 42 : 36;
    s += `<path d="M${80 - sh} 110Q${80 - sh} 84 ${80 - 14} 82h28Q${80 + sh} 84 ${80 + sh} 110z" fill="${R.c2}" stroke="${R.c1}" stroke-width="2"/><path d="M72 70h16v16l-8 8-8-8z" fill="${c.skin}"/><path d="M72 76q8 6 16 0v4q-8 6-16 0z" fill="#000" opacity=".18"/>`;
    if (elf) s += `<path d="M${81 - w} ${cy - 4}L${80 - w - 19} ${cy - 17}Q${80 - w - 9} ${cy + 7} ${81 - w} ${cy + 8}zM${79 + w} ${cy - 4}L${80 + w + 19} ${cy - 17}Q${80 + w + 9} ${cy + 7} ${79 + w} ${cy + 8}z" fill="${c.skin}"/>`;
    else if (orc) s += `<path d="M${82 - w} ${cy - 4}l-14-6 5 14 9 2zM${78 + w} ${cy - 4}l14-6-5 14-9 2z" fill="${c.skin}"/>`;
    else s += `<circle cx="${80 - w}" cy="${cy + 2}" r="4.5" fill="${c.skin}"/><circle cx="${80 + w}" cy="${cy + 2}" r="4.5" fill="${c.skin}"/>`;
    s += `<path d="M${80 - w} ${cy - 4}Q${80 - w} ${top} 80 ${top}T${80 + w} ${cy - 4}Q${80 + w} ${cy + 16} ${orc ? 94 : 88} ${cy + 24}Q80 ${cy + 30} ${orc ? 66 : 72} ${cy + 24}Q${80 - w} ${cy + 16} ${80 - w} ${cy - 4}z" fill="${c.skin}"/>`;
    const bald = c.hat === 'none' && orc && !c.fem;
    if (!bald) s += `<path d="M${80 - w - 1} ${cy}Q${78 - w} ${top - 5} 80 ${top - 5}T${80 + w + 1} ${cy}Q${78 + w} ${top + 12} 86 ${top + 11}T${80 - w + 4} ${top + 15}z" fill="${c.hair}"/>`;
    if (dwarf && !c.fem) s += `<path d="M57 ${cy + 2}q4 12 12 11 11-5 22 0 8 1 12-11 4 30-14 42l-9 8-9-8Q53 ${cy + 32} 57 ${cy + 2}z" fill="${c.hair}"/><path d="M74 ${cy + 28}l-3 15M86 ${cy + 28}l3 15M80 ${cy + 28}v18" stroke="#000" stroke-opacity=".25" stroke-width="1.5"/>`;
    else if (c.race === 'H' && !c.fem) s += `<path d="M61 ${cy + 4}q5 9 12 8 7-3 14 0 7 1 12-8 1 20-19 24-20-4-19-24z" fill="${c.hair}" opacity=".9"/>`;
    const eye = orc ? '#ffd23f' : elf ? '#2fae7a' : '#2b2420';
    for (const x of [71.5, 88.5]){
      s += `<ellipse cx="${x}" cy="${cy}" rx="4.2" ry="${orc ? 2.4 : 3}" fill="${orc ? '#2a1a10' : '#fff'}"/><circle cx="${x}" cy="${cy}" r="2" fill="${eye}"/>`;
    }
    const d = c.fem ? 1 : 2.6;
    s += `<path d="M65 ${cy - 5 - d / 2}l12 ${d}M95 ${cy - 5 - d / 2}l-12 ${d}" stroke="${orc ? '#26331a' : c.hair}" stroke-width="${c.fem ? 1.8 : 3}" stroke-linecap="round"/>`;
    s += `<path d="M80 ${cy + 2}l${orc ? -5 : -3} 7h${orc ? 10 : 6}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.6" stroke-linejoin="round"/>`;
    s += orc
      ? `<path d="M69 ${cy + 16}q11-4 22 0" stroke="#2a1a10" stroke-width="2.4" fill="none"/><path d="M69 ${cy + 17}l2-10 4 9zM91 ${cy + 17}l-2-10-4 9z" fill="#fff5dc"/><path d="M63 ${cy + 7}l6 4M97 ${cy + 7}l-6 4" stroke="#c9302a" stroke-width="2.5"/>`
      : `<path d="M75 ${cy + 15}q5 ${c.fem ? 4 : 2} 10 0" stroke="${c.fem ? '#a8423a' : '#5a2a20'}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    return s + hatSVG(c, top - 3) + '</svg>';
  }

  window.Trunfo = { ATTRS, RACES, CARDS, portrait };
})();
