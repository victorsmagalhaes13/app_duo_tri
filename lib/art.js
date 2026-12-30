/* Artes SVG dos cards (viewBox 0 0 320 200). Cada entrada devolve uma string SVG. */
/* eslint-disable */
const SYM = 'font-family="Segoe UI Symbol,Noto Sans Symbols 2,DejaVu Sans,sans-serif"';
const DISP = 'font-family="Bricolage Grotesque,sans-serif" font-weight="800"';

function miniCard(x, y, rank, suit, red, rot){
  const col = red ? '#c0392b' : '#1d1a17';
  return `<g transform="translate(${x} ${y}) rotate(${rot||0})">
    <rect x="-26" y="-36" width="52" height="72" rx="6" fill="#fbf6ea" stroke="#0000002a"/>
    <text x="-20" y="-20" ${DISP} font-size="14" fill="${col}">${rank}</text>
    <text x="0" y="12" text-anchor="middle" font-size="26" fill="${col}" ${SYM}>${suit}&#xFE0E;</text></g>`;
}
function miniBack(x, y, rot){
  return `<g transform="translate(${x} ${y}) rotate(${rot||0})"><rect x="-26" y="-36" width="52" height="72" rx="6" fill="#6a1a25"/>
    <rect x="-22" y="-32" width="44" height="64" rx="4" fill="none" stroke="#f2d28b" stroke-opacity=".55"/>
    <circle r="8" fill="#f2d28b" fill-opacity=".3"/></g>`;
}

const ART = {
  batalhanaval: () => {
    let grid = '';
    for (let k = 0; k <= 12; k++) grid += `<path d="M${k*28-8} 0V200" stroke="#fff" stroke-opacity=".12"/>`;
    for (let k = 0; k <= 8; k++) grid += `<path d="M0 ${k*28-8}H320" stroke="#fff" stroke-opacity=".12"/>`;
    const wave = (y, o) => `<path d="M0 ${y} Q20 ${y-8} 40 ${y} T80 ${y} T120 ${y} T160 ${y} T200 ${y} T240 ${y} T280 ${y} T320 ${y}" fill="none" stroke="#fff" stroke-opacity="${o}" stroke-width="3"/>`;
    const ship = (x, y, w, cor, cor2) => `<g transform="translate(${x} ${y})"><path d="M0 0H${w-22}Q${w} 4 ${w+2} 13Q${w} 22 ${w-22} 26H0Q-3 13 0 0Z" fill="${cor}" stroke="#1a1450" stroke-opacity=".5" stroke-width="2"/>
      <path d="M8 6H${w-30}Q${w-12} 9 ${w-10} 13Q${w-12} 17 ${w-30} 20H8Z" fill="${cor2}" opacity=".55"/>
      <rect x="${w*.42}" y="3" width="${w*.2}" height="20" rx="4" fill="#fff" stroke="#1a1450" stroke-width="2"/><rect x="${w*.45}" y="9" width="${w*.14}" height="4" rx="2" fill="#4cc9f0"/>
      <circle cx="${w*.2}" cy="13" r="6" fill="#f4f1ff" stroke="#1a1450" stroke-width="2"/><circle cx="${w*.8}" cy="13" r="6" fill="#f4f1ff" stroke="#1a1450" stroke-width="2"/></g>`;
    const boom = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r*1.5}" fill="#ff2d55" opacity=".35"/><path d="M0 ${-r*1.5}L${r*.4} ${-r*.5}L${r*1.4} ${-r*.8}L${r*.7} 0L${r*1.5} ${r*.7}L${r*.3} ${r*.5}L0 ${r*1.4}L${-r*.4} ${r*.5}L${-r*1.4} ${r*.8}L${-r*.7} 0L${-r*1.5} ${-r*.7}L${-r*.3} ${-r*.5}Z" fill="#ff7a1a"/><circle r="${r*.6}" fill="#ffd23f"/><circle r="${r*.25}" fill="#fffbe0"/></g>`;
    const splash = (x, y) => `<g transform="translate(${x} ${y})"><circle r="7" fill="#fff"/><circle r="13" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.5"/><circle r="20" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"/></g>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="bnMar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#25d6c8"/><stop offset=".5" stop-color="#0b72cf"/><stop offset="1" stop-color="#3a2bb0"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#bnMar)"/><circle cx="60" cy="30" r="90" fill="#fff" opacity=".1"/>${grid}${wave(70,.25)}${wave(150,.2)}
      ${ship(26, 44, 130, '#ff4f79', '#ffa3bb')}${ship(176, 112, 96, '#ffd23f', '#fff2b0')}${ship(40, 140, 72, '#2ec4b6', '#a6f2e9')}
      ${boom(108, 56, 14)}${boom(230, 124, 11)}${splash(214, 52)}${splash(150, 170)}${splash(286, 74)}
      <g transform="translate(262 40)" stroke="#fff" stroke-width="3" fill="none"><circle r="16"/><path d="M0 -26V-8M0 8V26M-26 0H-8M8 0H26"/></g></svg>`;
  },
  dama: () => {
    let sq = '';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) sq += `<rect x="${c*36-8}" y="${r*36-14}" width="36" height="36" fill="${(r+c)%2 ? '#7b4a2a' : '#e2c290'}"/>`;
    const disc = (x, y, w, crown) => `<g transform="translate(${x} ${y})"><ellipse cy="5" rx="20" ry="8" fill="${w ? '#a48a5f' : '#040303'}"/><ellipse rx="20" ry="8" fill="${w ? '#f3e8cf' : '#2f2824'}"/><ellipse rx="12" ry="4.5" fill="none" stroke="${w ? '#c9a25a' : '#ffffff22'}" stroke-width="1.5"/>${crown ? '<path d="M-8 -2l4 -6 4 5 4 -5 4 6z" fill="#d6ab52"/>' : ''}</g>`;
    return `<svg viewBox="0 0 320 200"><g transform="translate(0 0) skewX(-8)">${sq}</g>
      ${disc(120,120,false)}${disc(120,110,false)}${disc(196,96,true)}${disc(196,86,true,true)}${disc(250,150,false)}</svg>`;
  },
  xadrez: () => {
    let sq = '';
    for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) sq += `<rect x="${c*34}" y="${r*34}" width="34" height="34" fill="${(r+c)%2 ? '#6d8a55' : '#e8e3c8'}"/>`;
    return `<svg viewBox="0 0 320 200">${sq}
      <text x="110" y="150" text-anchor="middle" font-size="110" fill="#111" stroke="#000" ${SYM} style="filter:drop-shadow(0 6px 6px rgba(0,0,0,.45))">♞&#xFE0E;</text>
      <text x="205" y="160" text-anchor="middle" font-size="130" fill="#fbf6ea" stroke="#3a3128" stroke-width="2" ${SYM} style="filter:drop-shadow(0 6px 6px rgba(0,0,0,.45))">♚&#xFE0E;</text></svg>`;
  },
  domino: () => {
    const P = [[], [[0,0]], [[-8,-8],[8,8]], [[-8,-8],[0,0],[8,8]], [[-8,-8],[8,-8],[-8,8],[8,8]], [[-8,-8],[8,-8],[0,0],[-8,8],[8,8]], [[-8,-9],[8,-9],[-8,0],[8,0],[-8,9],[8,9]]];
    const half = (n, cy) => P[n].map(([x, y]) => `<circle cx="${x}" cy="${cy + y}" r="3.4" fill="#1d1a17"/>`).join('');
    const tile = (x, y, rot, a, b) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-17" y="-31" width="36" height="68" rx="6" fill="#0005"/>
      <rect x="-18" y="-34" width="36" height="68" rx="6" fill="#fbf6ea" stroke="#0003"/><path d="M-12 0H12" stroke="#8a7a5c" stroke-width="2"/>${half(a, -17)}${half(b, 17)}</g>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#1d4d3b"/><circle cx="160" cy="90" r="130" fill="#2a6a51" opacity=".55"/>
      ${tile(42, 76, -90, 2, 5)}${tile(94, 76, 0, 5, 5)}${tile(146, 76, -90, 5, 6)}${tile(198, 76, 0, 6, 6)}${tile(250, 76, -90, 6, 3)}
      ${tile(112, 172, -12, 3, 4)}${tile(160, 166, 0, 1, 3)}${tile(208, 172, 12, 3, 0)}</svg>`;
  },
  ludo: () => `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#f5efe1"/>
    <rect x="0" y="0" width="130" height="80" fill="#d64545"/><rect x="190" y="0" width="130" height="80" fill="#2f9e5b"/>
    <rect x="0" y="120" width="130" height="80" fill="#2f6fd6"/><rect x="190" y="120" width="130" height="80" fill="#e9b52f"/>
    <polygon points="130,80 160,100 130,120" fill="#d64545"/><polygon points="190,80 160,100 130,80" fill="#2f9e5b"/>
    <polygon points="190,80 160,100 190,120" fill="#e9b52f"/><polygon points="130,120 160,100 190,120" fill="#2f6fd6"/>
    ${[[30,22],[70,22],[30,52],[70,52]].map(([x,y])=>`<circle cx="${x+10}" cy="${y+6}" r="11" fill="#fff" opacity=".85"/><circle cx="${x+10}" cy="${y+4}" r="8" fill="#a82f2f"/>`).join('')}
    <g transform="translate(232 130) rotate(14)"><rect width="56" height="56" rx="12" fill="#fff" stroke="#00000033"/><circle cx="16" cy="16" r="5"/><circle cx="40" cy="16" r="5"/><circle cx="16" cy="40" r="5"/><circle cx="40" cy="40" r="5"/><circle cx="28" cy="28" r="5"/></g></svg>`,
  conquista: () => {
    const cols = ['#e63946', '#3a86ff', '#ffbe0b', '#38b000', '#9d4edd'];
    const pts = [[62, 58], [168, 46], [262, 74], [104, 148], [222, 152]];
    const r = 12.5, w = r * Math.sqrt(3);
    let s = '';
    for (let row = 0; row < 12; row++) for (let c = 0; c < 15; c++){
      const x = c * w + (row % 2 ? w / 2 : 0) + 4, y = row * r * 1.5 + 8;
      let bi = 0, bd = 1e9, bd2 = 1e9;
      pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd){ bd2 = bd; bd = d; bi = i; } else if (d < bd2) bd2 = d; });
      if (bd > 64 || (bd2 - bd < 9 && (c + row) % 2)) continue;
      let pth = '';
      for (let k = 0; k < 6; k++){ const a = Math.PI / 180 * (60 * k - 30); pth += (k ? 'L' : 'M') + (x + r * Math.cos(a)).toFixed(1) + ' ' + (y + r * Math.sin(a)).toFixed(1); }
      s += `<path d="${pth}Z" fill="${cols[bi]}" stroke="#0b0d11" stroke-opacity=".35" stroke-width="1"/>`;
    }
    const badge = (x, y, n, c) => `<g transform="translate(${x} ${y})"><circle r="13" fill="#0e1117" stroke="${c}" stroke-width="3.5"/><text y="5" text-anchor="middle" ${DISP} font-size="14" fill="#fff">${n}</text></g>`;
    return `<svg viewBox="0 0 320 200"><defs><radialGradient id="cqMar" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="#0f5c96"/><stop offset="1" stop-color="#05213d"/></radialGradient></defs>
      <rect width="320" height="200" fill="url(#cqMar)"/>${s}
      <path d="M78 66 Q120 30 152 46" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="8 5"/>
      <path d="M146 38l10 8-12 3z" fill="#fff"/>
      ${pts.map((p, i) => badge(p[0], p[1], [8, 3, 5, 4, 9][i], cols[i])).join('')}</svg>`;
  },
  magnata: () => {
    const cols = ['#9b5d3a','#56bde3','#d6589f','#ef8a2c','#d63c3c','#3b5bd1','#9b5d3a'];
    let cells = '';
    cols.forEach((c, i) => { cells += `<rect x="${-6 + i*48}" y="138" width="48" height="62" fill="#f8f2e3" stroke="#2e3b33" stroke-width="2"/><rect x="${-6 + i*48}" y="138" width="48" height="14" fill="${c}" stroke="#2e3b33" stroke-width="2"/>`; });
    const house = (x, y, c, s) => `<g transform="translate(${x} ${y}) scale(${s||1})"><path d="M0 12 L12 0 L24 12 V28 H0Z" fill="${c}" stroke="#0006" stroke-width="1.5"/><rect x="9" y="17" width="6" height="11" fill="#0005"/></g>`;
    const note = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-38" y="-20" width="76" height="40" rx="4" fill="#8fd19e" stroke="#2f7a45" stroke-width="2"/><rect x="-32" y="-14" width="64" height="28" rx="3" fill="none" stroke="#2f7a45" stroke-opacity=".5"/><circle r="9" fill="#d7f0dc" stroke="#2f7a45"/><text y="4" text-anchor="middle" ${DISP} font-size="11" fill="#2f7a45">$</text></g>`;
    const die = (x, y, r, pips) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-18" y="-18" width="36" height="36" rx="8" fill="#fbf6ea" stroke="#0003"/>${pips.map(([a,b]) => `<circle cx="${a}" cy="${b}" r="3.6" fill="#1d1a17"/>`).join('')}</g>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#1d3a4a"/>
      <circle cx="250" cy="40" r="90" fill="#f2d28b" opacity=".08"/>
      ${note(70,62,-14)}${note(92,52,-4)}${note(112,46,8)}
      ${cells}
      ${house(52,116,'#2fa35f')}${house(78,116,'#2fa35f')}${house(146,110,'#d63c3c',1.3)}
      <g transform="translate(232 112)"><ellipse cy="26" rx="16" ry="5" fill="#0005"/><path d="M-11 24 Q-12 10 -5 4 A9 9 0 1 1 5 4 Q12 10 11 24Z" fill="#e5534b" stroke="#7a2420" stroke-width="2"/><circle cx="-3" cy="-6" r="3" fill="#fff" opacity=".6"/></g>
      ${die(258,52,14,[[-8,-8],[0,0],[8,8]])}${die(296,80,-10,[[-8,-8],[8,-8],[-8,8],[8,8]])}</svg>`;
  },
  detetive: () => {
    let grid = '';
    for (let x = 0; x <= 320; x += 40) grid += `<path d="M${x} 0V200" stroke="#ffffff0d"/>`;
    for (let y = 0; y <= 200; y += 40) grid += `<path d="M0 ${y}H320" stroke="#ffffff0d"/>`;
    const step = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})" fill="#f0c67440"><ellipse rx="5" ry="8"/><ellipse cy="12" rx="4" ry="4"/></g>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#1f1b2e"/>${grid}
      ${step(250,182,60)}${step(276,168,50)}${step(292,140,30)}
      <g transform="translate(46 44) rotate(-7)">
        <path d="M0 8 H48 L58 0 H138 V124 H0Z" fill="#b8915a"/><rect y="14" width="138" height="110" rx="4" fill="#e0be82"/>
        <text x="14" y="44" ${DISP} font-size="15" fill="#6b3a1f">CASO Nº 18</text>
        <rect x="14" y="54" width="92" height="4" rx="2" fill="#6b3a1f55"/><rect x="14" y="64" width="72" height="4" rx="2" fill="#6b3a1f55"/>
        <g transform="translate(14 76)"><rect width="34" height="40" rx="3" fill="#f6efdf"/><circle cx="17" cy="15" r="7" fill="#3a2a20"/><path d="M5 38a12 10 0 0 1 24 0z" fill="#3a2a20"/></g>
        <g transform="translate(96 98) rotate(-14)"><rect x="-34" y="-11" width="68" height="22" rx="3" fill="none" stroke="#c0392b" stroke-width="2.5"/><text y="5" text-anchor="middle" ${DISP} font-size="11" fill="#c0392b">SIGILO</text></g>
      </g>
      <g transform="translate(222 92) rotate(-32)">
        <rect x="-7" y="40" width="14" height="58" rx="6" fill="#4a2a1a"/>
        <circle r="42" fill="#bfe3ff22" stroke="#d6ab52" stroke-width="9"/>
        <g fill="none" stroke="#f0c674" stroke-opacity=".55" stroke-width="2">${[6,11,16,21].map(r => `<ellipse rx="${r * .8}" ry="${r}"/>`).join('')}</g>
        <path d="M-22 -20 a30 30 0 0 1 18 -12" stroke="#fff" stroke-opacity=".6" stroke-width="4" fill="none" stroke-linecap="round"/>
      </g>
      <text x="288" y="52" text-anchor="middle" ${DISP} font-size="44" fill="#f0c674">?</text></svg>`;
  },
  paciencia: () => `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#1f5d45"/>
    ${miniBack(70,110,-14)}${miniBack(100,104,-7)}${miniCard(130,100,'K','♠',false,0)}${miniCard(160,104,'Q','♥',true,7)}${miniCard(190,110,'J','♣',false,14)}
    ${miniCard(250,68,'A','♦',true,0)}</svg>`,
  vinteeum: () => {
    const chip = (x, y, c) => `<g transform="translate(${x} ${y})"><ellipse cy="5" rx="24" ry="9" fill="#00000055"/><ellipse rx="24" ry="9" fill="${c}"/><ellipse rx="16" ry="6" fill="none" stroke="#fff" stroke-dasharray="4 4" stroke-width="2"/></g>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#145c3c"/><path d="M-20 40 Q160 150 340 40" stroke="#f2d28b" stroke-opacity=".35" fill="none" stroke-width="2"/>
      ${miniCard(130,108,'A','♠',false,-8)}${miniCard(172,104,'K','♥',true,8)}
      ${chip(250,160,'#c0392b')}${chip(250,150,'#1e5fb4')}${chip(250,140,'#111')}${chip(60,160,'#e9b52f')}${chip(60,150,'#c0392b')}
      <text x="160" y="36" text-anchor="middle" ${DISP} font-size="26" fill="#f2d28b">21</text></svg>`;
  },
  mexemexe: () => `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#3b2a52"/>
    ${miniCard(90,70,'7','♥',true,0)}${miniCard(120,70,'8','♥',true,0)}${miniCard(150,70,'9','♥',true,0)}
    ${miniCard(170,140,'Q','♠',false,0)}${miniCard(200,140,'Q','♦',true,0)}${miniCard(230,140,'Q','♣',false,0)}
    <path d="M220 60 q30 -10 40 20" stroke="#f2d28b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M256 72 l5 9 -10 -1" stroke="#f2d28b" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  buraco: () => {
    const fan = ['4','5','6','2','8','9','10'].map((r, i) => {
      const card = miniCard(160 + (i - 3) * 27, 128 + Math.abs(i - 3) * 5, r, '♥', true, (i - 3) * 8);
      return r === '2' ? card.replace('stroke="#0000002a"', 'stroke="#f2d28b" stroke-width="3"') : card;
    }).join('');
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#4a1d2c"/>
      <ellipse cx="160" cy="130" rx="150" ry="72" fill="#1d5a3f"/><ellipse cx="160" cy="130" rx="150" ry="72" fill="none" stroke="#f2d28b" stroke-opacity=".3" stroke-width="2" stroke-dasharray="8 10"/>
      ${miniBack(44,96,-14)}${miniBack(52,90,-6)}${fan}
      <g transform="translate(240 40) rotate(6)"><rect x="-60" y="-18" width="120" height="36" rx="18" fill="#8fe0a8"/>
      <text y="7" text-anchor="middle" ${DISP} font-size="19" fill="#06260f">Canastra!</text></g></svg>`;
  },
  ultimacarta: () => {
    const card = (x, y, rot, col, txt, fs) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-28" y="-40" width="56" height="80" rx="8" fill="#fbf6ea" stroke="#0000002a"/>
      <rect x="-24" y="-36" width="48" height="72" rx="6" fill="${col}"/><text x="-19" y="-22" ${DISP} font-size="11" fill="#fffaf0">${txt}</text>
      <text y="${fs * .36}" text-anchor="middle" ${DISP} font-size="${fs}" fill="#fffaf0">${txt}</text></g>`;
    const wild = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-28" y="-40" width="56" height="80" rx="8" fill="#fbf6ea" stroke="#0000002a"/>
      <rect x="-24" y="-36" width="48" height="72" rx="6" fill="#1f1b19"/><circle r="19" fill="#fbf6ea"/>
      <path d="M0 0V-17A17 17 0 0 1 17 0Z" fill="#d9483b"/><path d="M0 0H17A17 17 0 0 1 0 17Z" fill="#e3a21f"/><path d="M0 0V17A17 17 0 0 1 -17 0Z" fill="#2e9d62"/><path d="M0 0H-17A17 17 0 0 1 0 -17Z" fill="#2f6fd0"/>
      <rect x="-13" y="-8" width="26" height="16" rx="8" fill="#1f1b19"/><text y="5" text-anchor="middle" ${DISP} font-size="13" fill="#fffaf0">+4</text></g>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#173f3a"/>
      <ellipse cx="160" cy="112" rx="150" ry="76" fill="none" stroke="#f2d28b" stroke-opacity=".25" stroke-width="2" stroke-dasharray="8 12"/>
      ${card(92,122,-18,'#d9483b','7',40)}${card(134,112,-6,'#e3a21f','+2',28)}${card(176,108,6,'#2e9d62','3',40)}${wild(220,116,18)}
      <g transform="translate(262 40) rotate(8)"><rect x="-44" y="-17" width="88" height="34" rx="17" fill="#f2d28b"/><path d="M-18 14 L-28 30 L-4 16z" fill="#f2d28b"/>
      <text y="6" text-anchor="middle" ${DISP} font-size="17" fill="#1b130a">Última!</text></g></svg>`;
  },
  truco: () => `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#173a5c"/>
    <ellipse cx="160" cy="124" rx="150" ry="70" fill="#1f4c78"/><ellipse cx="160" cy="124" rx="150" ry="70" fill="none" stroke="#f2d28b" stroke-opacity=".3" stroke-width="2" stroke-dasharray="8 10"/>
    ${miniBack(56,150,-18)}${miniCard(112,122,'4','♣',false,-14)}${miniCard(156,114,'7','♥',true,-2)}${miniCard(200,120,'3','♠',false,12)}
    <g transform="translate(250 48) rotate(-6)"><rect x="-54" y="-21" width="108" height="42" rx="21" fill="#e2574a"/><path d="M-22 16 L-36 38 L-4 18z" fill="#e2574a"/>
    <text y="8" text-anchor="middle" ${DISP} font-size="22" fill="#fff">TRUCO!</text></g></svg>`,
  poker: () => {
    const chip = (x, y, c) => `<g transform="translate(${x} ${y})"><ellipse cy="4" rx="20" ry="7.5" fill="#00000055"/><ellipse rx="20" ry="7.5" fill="${c}"/><ellipse rx="13" ry="4.8" fill="none" stroke="#fff" stroke-dasharray="4 4" stroke-width="2"/></g>`;
    const stack = (x, c, n) => Array.from({length: n}, (_, i) => chip(x, 172 - i * 7, c)).join('');
    const board = [['A','♠'],['K','♠'],['Q','♠'],['J','♠'],['10','♠']].map(([r, s], i) => miniCard(76 + i * 42, 104, r, s, false, 0)).join('');
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#1b2440"/>
      <rect x="-20" y="40" width="360" height="190" rx="95" fill="#145c3c"/><rect x="-20" y="40" width="360" height="190" rx="95" fill="none" stroke="#3b2315" stroke-width="10"/>
      <rect x="-14" y="46" width="348" height="178" rx="89" fill="none" stroke="#f2d28b" stroke-opacity=".35" stroke-width="2"/>
      ${board}${stack(34, '#c0392b', 4)}${stack(286, '#111', 3)}${stack(258, '#1e5fb4', 2)}
      <g transform="translate(160 32) rotate(-4)"><rect x="-52" y="-17" width="104" height="34" rx="17" fill="#ffcf5c"/>
      <text y="7" text-anchor="middle" ${DISP} font-size="19" fill="#1b2440">ALL-IN</text></g></svg>`;
  },
  sinuca: () => {
    const ball = (x, y, c, stripe) => `<g transform="translate(${x} ${y})"><circle r="11" fill="${stripe ? '#fbf6ea' : c}"/>${stripe ? `<rect x="-11" y="-5" width="22" height="10" fill="${c}"/>` : ''}<circle r="11" fill="none" stroke="#0003"/><circle cx="-4" cy="-4" r="3" fill="#fff" opacity=".7"/></g>`;
    const cols = ['#f5c542','#1e5fb4','#c0392b','#6b2fa3','#e67e22','#1f8a4c','#7a1f1f','#111'];
    let b = '', i = 0;
    for (let row = 0; row < 4; row++) for (let k = 0; k <= row; k++){ b += ball(200 + row*19, 100 + (k - row/2)*22, cols[i % 8], i > 4 && i % 2); i++; }
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#5a3620"/><rect x="14" y="14" width="292" height="172" rx="6" fill="#127a55"/>
      ${[[18,18],[160,14],[302,18],[18,182],[160,186],[302,182]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="11" fill="#08130f"/>`).join('')}
      ${b}${ball(80,100,'#fbf6ea')}<line x1="-10" y1="128" x2="64" y2="106" stroke="#d9b98a" stroke-width="6" stroke-linecap="round"/></svg>`;
  },
  pinball: () => `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#120a24"/>
    <defs><radialGradient id="pg"><stop offset="0" stop-color="#ff5fd2"/><stop offset="1" stop-color="#ff5fd200"/></radialGradient></defs>
    <circle cx="110" cy="70" r="40" fill="url(#pg)" opacity=".6"/>
    ${[[110,70,'#ff5fd2'],[170,50,'#38e1ff'],[210,95,'#ffd84a']].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="20" fill="none" stroke="${c}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="10" fill="${c}"/>`).join('')}
    <path d="M90 170 L140 186" stroke="#38e1ff" stroke-width="10" stroke-linecap="round"/><path d="M230 170 L180 186" stroke="#38e1ff" stroke-width="10" stroke-linecap="round"/>
    <circle cx="160" cy="140" r="9" fill="#e8eef8"/><circle cx="157" cy="137" r="3" fill="#fff"/>
    <path d="M40 200 L40 40 Q40 10 70 10 L250 10 Q280 10 280 40 L280 200" fill="none" stroke="#6b5bd6" stroke-width="3"/></svg>`,
  serpentes: () => {
    let dots = '';
    for (let y = 10; y < 200; y += 22) for (let x = (y / 22 & 1) ? 11 : 0; x < 320; x += 22) dots += `<rect x="${x-1}" y="${y-1}" width="2" height="2" fill="#9db4a8" opacity=".14"/>`;
    const food = [[60,40,'#e8866a',4],[100,70,'#7fd1a0',3],[150,30,'#c9a7ff',5],[200,170,'#5fd3e6',4],[280,140,'#f5c542',6],[40,110,'#ff8ac0',3],[290,80,'#7fd1a0',3],[170,90,'#f2d28b',4]]
      .map(([x,y,c,r]) => `<circle cx="${x}" cy="${y}" r="${r*2.2}" fill="${c}" opacity=".22"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
    const body = (d, w, a, b) => `<path d="${d}" fill="none" stroke="${a}" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${b}" stroke-width="${w*.8}" stroke-linecap="round" stroke-dasharray="${w*.5} ${w*.6}"/>`;
    const eyes = (x, y, dx, dy, s) => [-1, 1].map(k => { const ex = x + dx*s*.35 - dy*s*.5*k, ey = y + dy*s*.35 + dx*s*.5*k;
      return `<circle cx="${ex}" cy="${ey}" r="${s*.34}" fill="#fbf6ea"/><circle cx="${ex+dx*s*.14}" cy="${ey+dy*s*.14}" r="${s*.19}" fill="#111"/>`; }).join('');
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#0e1d17"/>${dots}${food}
      ${body('M340 185 C 290 195, 270 150, 225 168 S 150 200, 125 172', 14, '#1f6f86', '#5fd3e6')}${eyes(125,172,-.62,-.78,7)}
      ${body('M-20 150 C 50 70, 110 200, 180 115 S 270 70, 245 42', 24, '#7a5a22', '#d6ab52')}${eyes(245,42,-.83,-.55,12)}</svg>`;
  },
  parkour: () => {
    let city = '';
    for (let i = 0; i < 9; i++){ const w = 30 + (i * 37 % 20), h = 50 + (i * 53 % 70); city += `<rect x="${i * 38 - 6}" y="${160 - h}" width="${w}" height="${h + 40}" fill="#24182f"/>`; }
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="pkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1033"/><stop offset=".55" stop-color="#4a2550"/><stop offset=".9" stop-color="#c4604f"/><stop offset="1" stop-color="#f2a15e"/></linearGradient></defs>
    <rect width="320" height="200" fill="url(#pkSky)"/><circle cx="235" cy="128" r="30" fill="#ffd18a"/>${city}
    <rect x="0" y="160" width="320" height="40" fill="#2b2237"/><rect x="0" y="160" width="320" height="5" fill="#4a3d5c"/>
    <rect x="232" y="70" width="88" height="90" fill="#6b3b3b"/><rect x="229" y="67" width="91" height="7" fill="#9a6a5a"/>
    <rect x="150" y="128" width="34" height="32" fill="#b0773d" stroke="#7a4f24" stroke-width="3"/><path d="M152 130l30 28M182 130l-30 28" stroke="#7a4f24" stroke-width="3"/>
    <g stroke="#f1e8d4" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M162 92 L150 104 M162 92 L176 98 L170 112"/><path d="M162 92 L170 72"/><path d="M170 72 L182 66 L188 56 M170 72 L156 76 L150 86"/></g>
    <circle cx="174" cy="58" r="8" fill="#f1e8d4"/><path d="M168 70 Q155 64 140 70" stroke="#d6ab52" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="120" cy="104" r="5" fill="#d6ab52"/><circle cx="104" cy="114" r="5" fill="#d6ab52"/><circle cx="210" cy="104" r="5" fill="#d6ab52"/></svg>`;
  },
  pulodogato: () => {
    const star = (cx, cy, R, r) => 'M' + Array.from({length: 10}, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r : R; return `${(cx + d * Math.cos(a)).toFixed(1)} ${(cy + d * Math.sin(a)).toFixed(1)}`; }).join('L') + 'Z';
    const crate = x => `<g transform="translate(${x} 62)"><rect width="30" height="30" fill="#8a4b12"/><rect x="3" y="3" width="24" height="24" fill="#f0a83a"/><rect x="3" y="3" width="24" height="3" fill="#ffc766"/><path d="${star(15, 15.5, 8.5, 3.8)}" fill="#fff4cf"/></g>`;
    const brick = x => `<g transform="translate(${x} 62)"><rect width="30" height="30" fill="#c55a32"/><path d="M0 9.5H30M0 19.5H30M15 0V9.5M7 9.5V19.5M23 9.5V19.5M15 19.5V30" stroke="#7b2f15" stroke-width="2"/></g>`;
    const coin = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="7" fill="#e6a400"/><ellipse cx="${x}" cy="${y}" rx="3.4" ry="5.4" fill="#ffd23f"/>`;
    let grass = '';
    for (let x = 0; x < 320; x += 8) grass += `<path d="M${x + 1} 160 L${x + 4} 155 L${x + 7} 160Z" fill="#62c23e"/>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="pgSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5db8ec"/><stop offset="1" stop-color="#d6f2ff"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#pgSky)"/><circle cx="270" cy="38" r="30" fill="#fff6c8" opacity=".35"/><circle cx="270" cy="38" r="18" fill="#fff6c8"/>
      <g fill="#ffffffd8"><ellipse cx="60" cy="34" rx="26" ry="11"/><ellipse cx="44" cy="38" rx="15" ry="8"/><ellipse cx="76" cy="30" rx="16" ry="10"/></g>
      <path d="M0 140 Q50 104 100 128 T200 120 T320 112 V200 H0Z" fill="#a3d98f"/><path d="M0 154 Q70 132 150 150 T320 142 V200 H0Z" fill="#74c063"/>
      ${brick(96)}${crate(126)}${brick(156)}${crate(186)}
      ${coin(141, 44)}${coin(201, 40)}${coin(232, 54)}
      <rect y="160" width="320" height="40" fill="#9a5b32"/><rect y="160" width="320" height="8" fill="#62c23e"/><rect y="168" width="320" height="3" fill="#3f962a"/>${grass}
      <rect x="40" y="178" width="5" height="4" fill="#7d4524"/><rect x="190" y="186" width="5" height="4" fill="#7d4524"/><rect x="280" y="176" width="4" height="4" fill="#7d4524"/>
      <g transform="translate(262 160)"><path d="M-8 -5 L-10 0 M0 -5 L1 0 M8 -5 L10 0" stroke="#1d2433" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M-15 -6 A14 12 0 0 1 13 -6Z" fill="#2f64a8"/><rect x="-15" y="-7" width="28" height="3" fill="#1b3f70"/><ellipse cx="-6" cy="-12" rx="4" ry="2.5" fill="#7fb2ec"/>
        <circle cx="-15" cy="-7" r="5.5" fill="#1d2433"/><circle cx="-17" cy="-8.5" r="1.8" fill="#fff"/></g>
      <path d="M262 136 l3 -8 M270 138 l7 -5 M254 138 l-5 -6" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>
      <g transform="translate(150 132) scale(2.3)">
        <path d="M-9 -9 Q-17 -12 -15 -19" stroke="#f39a3b" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <rect x="-12.3" y="-8.5" width="3.6" height="7" rx="1.6" fill="#c96f1e"/><rect x="4.7" y="-8.5" width="3.6" height="7" rx="1.6" fill="#c96f1e"/>
        <ellipse cx="-1" cy="-10" rx="10" ry="6.5" fill="#f39a3b"/><ellipse cx="1" cy="-7.5" rx="6" ry="3" fill="#ffe0b3"/>
        <rect x="-9.3" y="-8.5" width="3.6" height="7" rx="1.6" fill="#f39a3b"/><rect x="7.7" y="-8.5" width="3.6" height="7" rx="1.6" fill="#f39a3b"/>
        <path d="M-6 -16 l1 3 M-2 -16.5 l1 3 M-10 -14 l1.5 2.5" stroke="#c96f1e" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M2 -13 L-9 -16 L-8 -10.5Z" fill="#3d7bff"/><rect x="1" y="-14" width="8" height="3.4" rx="1.5" fill="#3d7bff"/>
        <circle cx="6" cy="-18" r="7.5" fill="#f39a3b"/><path d="M0.5 -21 L2 -29 L6 -24.5Z M7 -25 L11.5 -28.5 L12.5 -21Z" fill="#f39a3b"/>
        <path d="M2 -22.5 L2.6 -27 L5 -24.5Z M8.5 -24.6 L11 -26.6 L11.4 -22.5Z" fill="#ff9fb4"/>
        <ellipse cx="10.5" cy="-15.5" rx="3.4" ry="2.6" fill="#ffe0b3"/><path d="M12.8 -17.2 h1.8 l-.9 1.1Z" fill="#ff7a9a"/>
        <ellipse cx="9.2" cy="-19.5" rx="1.5" ry="2.1" fill="#1d1a17"/><circle cx="9.6" cy="-20.2" r=".6" fill="#fff"/><ellipse cx="4.6" cy="-19.5" rx="1.1" ry="1.8" fill="#1d1a17"/>
        <path d="M12 -15.5 L18 -17 M12 -14.8 L18 -14" stroke="#fff" stroke-width=".6" opacity=".8"/></g>
      <path d="M108 150 q-14 4 -24 -2 M112 142 q-16 0 -26 -8" stroke="#ffffffa0" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;
  },
  kartmaluco: () => {
    const road = 'M-30 182 C 60 160, 80 80, 165 72 S 290 96, 350 30';
    const kart = (x, y, rot, col) => `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse cx="4" cy="6" rx="30" ry="18" fill="#00000040"/>
      <rect x="-24" y="-21" width="14" height="9" rx="2" fill="#17161a"/><rect x="-24" y="12" width="14" height="9" rx="2" fill="#17161a"/>
      <rect x="12" y="-19" width="12" height="7" rx="2" fill="#17161a"/><rect x="12" y="12" width="12" height="7" rx="2" fill="#17161a"/>
      <path d="M-26 -13 L10 -14 Q28 -10 29 0 Q28 10 10 14 L-26 13 Q-30 0 -26 -13z" fill="${col}" stroke="#0006" stroke-width="2"/>
      <rect x="-16" y="-9" width="18" height="18" rx="5" fill="#2a2630"/></g>`;
    const tree = (x, y, r) => `<circle cx="${x+5}" cy="${y+6}" r="${r}" fill="#00000030"/><circle cx="${x}" cy="${y}" r="${r}" fill="#2f6b2a"/><circle cx="${x-r*.25}" cy="${y-r*.25}" r="${r*.65}" fill="#3f8a35"/>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#4a8534"/>
      ${tree(30,40,22)}${tree(70,18,15)}${tree(292,170,24)}${tree(250,190,16)}
      <circle cx="268" cy="118" r="14" fill="#e2c35a"/><path d="M268 118 m-8 0 a8 8 0 1 0 16 0 a5 5 0 1 0 -10 0" fill="none" stroke="#b8912f" stroke-width="2"/>
      <path d="${road}" stroke="#f7f3ea" stroke-width="84" fill="none"/><path d="${road}" stroke="#e04a3a" stroke-width="84" fill="none" stroke-dasharray="18 18"/>
      <path d="${road}" stroke="#56595f" stroke-width="72" fill="none"/><path d="${road}" stroke="#ffffff30" stroke-width="2" fill="none" stroke-dasharray="12 14"/>
      <g transform="translate(66 152) rotate(20)">${[0,1,2].map(i => `<ellipse cx="0" cy="-8" rx="5" ry="9" fill="#f7d43b" stroke="#b8901c" stroke-width="1.4" transform="rotate(${i*120+20})"/>`).join('')}<circle r="4" fill="#6b4a1c"/></g>
      ${kart(118,124,-48,'#f39c12')}${kart(214,72,-8,'#e5483a')}
      <g transform="translate(116 98)"><ellipse cx="-3" cy="-21" rx="3" ry="6" fill="#4f9d3a" transform="rotate(-28 -3 -21)"/><ellipse cx="3" cy="-21" rx="3" ry="6" fill="#4f9d3a" transform="rotate(28 3 -21)"/>
        <ellipse rx="18" ry="21" fill="#c8914f"/><path d="M-9 -9 l5 5 m0 -5 l-5 5 M4 -9 l5 5 m0 -5 l-5 5" stroke="#1d1a17" stroke-width="2" stroke-linecap="round"/>
        <path d="M0 3 Q-6 0 -13 6 Q-7 4 0 7.5 Q7 4 13 6 Q6 0 0 3z" fill="#3b2414"/><ellipse cy="13" rx="2.6" ry="3.4" fill="#7a2a20"/>
        <circle cx="10" cy="-2" r="7" fill="#fff4dc"/><circle cx="15" cy="4" r="4" fill="#fff4dc"/><circle cx="6" cy="-8" r="3.5" fill="#fff4dc"/></g>
      <g transform="translate(212 44)"><circle cx="-7" cy="-17" r="5" fill="#e23b2e"/><circle cy="-21" r="6" fill="#e23b2e"/><circle cx="7" cy="-17" r="5" fill="#e23b2e"/>
        <circle r="20" fill="#fbf7ef"/><path d="M-10 -3 a3.4 3.4 0 0 1 6.8 0 M3.2 -3 a3.4 3.4 0 0 1 6.8 0" stroke="#1d1a17" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <path d="M-5 1 L5 1 L0 5z M-4 6 L4 6 L0 10z" fill="#f5b52e"/><ellipse cx="1.5" cy="13.5" rx="3" ry="4.5" fill="#d9272e"/></g>
      <g transform="translate(52 64)"><rect x="-36" y="-14" width="72" height="28" rx="12" fill="#fffdf6"/><path d="M8 13 L20 26 L18 12z" fill="#fffdf6"/>
        <text y="5" text-anchor="middle" ${DISP} font-size="14" fill="#1d1a17">Tô frito!</text></g>
      <g transform="translate(278 40) rotate(-10)"><circle r="17" fill="#e0a35a" stroke="#b8742f" stroke-width="3"/><circle r="8" fill="#fffaf0"/><circle cy="-1" r="3.6" fill="#d62839"/></g>
      <path d="M262 46 l-22 8 M264 54 l-18 12" stroke="#ffffffa0" stroke-width="2.5" stroke-linecap="round"/></svg>`;
  },
  cidadesemlei: () => {
    const pr = [[8, 62, 40, 90, '#4a2a6a'], [52, 34, 36, 118, '#3a2058'], [92, 70, 34, 82, '#5a3278'], [196, 52, 38, 100, '#3a2058'], [238, 26, 34, 126, '#4a2a6a'], [276, 66, 40, 86, '#5a3278']];
    let jan = '';
    for (const [x, y, w, h] of pr) for (let b = y + 8; b < y + h - 8; b += 13) for (let a = x + 6; a < x + w - 7; a += 10) if ((a * 7 + b * 3) % 5 < 2) jan += `<rect x="${a}" y="${b}" width="5" height="7" fill="#ffd98a" opacity=".8"/>`;
    const est = [0, 1, 2, 3, 4].map(i => `<path transform="translate(${226 + i * 19} 20) scale(.8)" d="M0-9l2.6 6 6.4.6-4.9 4.2 1.5 6.3L0 4.8-5.6 8.1l1.5-6.3L-9-2.4l6.4-.6z" fill="${i < 3 ? '#ffd23f' : '#ffffff44'}"/>`).join('');
    const roda = x => `<circle cx="${x}" cy="164" r="13" fill="#15131c"/><circle cx="${x}" cy="164" r="6" fill="#c9c9d6"/>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="cslCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1248"/><stop offset=".55" stop-color="#c2417c"/><stop offset="1" stop-color="#ffb05c"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#cslCeu)"/><circle cx="160" cy="112" r="46" fill="#ffe08a"/>
      ${pr.map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`).join('')}${jan}
      <rect y="150" width="320" height="50" fill="#2b2734"/><path d="M10 186h44M84 186h44M158 186h44M232 186h44" stroke="#f2c94c" stroke-width="4"/>
      <path d="M92 164v-18l30-7 20-19h52l26 20 22 6v18z" fill="#e8433f"/><path d="M128 139l17-15h20v15zM170 124h21l18 15h-39z" fill="#22303e"/><path d="M236 148l8 2v6h-10z" fill="#fff3c0"/><path d="M92 150h7v6h-7z" fill="#ffd0c0"/>${roda(122)}${roda(212)}
      <g transform="translate(14 0)"><path d="M0 164v-16l12-4 12-14h30l12 14 10 4v16z" fill="#f2f2f2"/><path d="M0 152h76v7H0z" fill="#22325c"/><path d="M15 144l11-11h12v11zM42 133h11l9 11H42z" fill="#22303e"/><rect x="29" y="124" width="9" height="6" fill="#ff3b4a"/><rect x="40" y="124" width="9" height="6" fill="#3b7bff"/><circle cx="18" cy="164" r="10" fill="#15131c"/><circle cx="58" cy="164" r="10" fill="#15131c"/></g>
      ${est}</svg>`;
  },
  bobsled: () => {
    const pine = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-30L12-4H-12z" fill="#2c5a40"/><path d="M0-30L5-19H-5z" fill="#f4f8ff"/><path d="M0-18L15 6H-15z" fill="#2c5a40"/><rect x="-2" y="6" width="4" height="6" fill="#5a4030"/></g>`;
    const flag = (x, y, c1, c2, c3) => `<g transform="translate(${x} ${y})"><path d="M0 0v-26" stroke="#b8c2cc" stroke-width="1.6"/><rect x="0" y="-26" width="16" height="11" fill="${c1}"/><rect x="0" y="-22.3" width="16" height="3.7" fill="${c2}"/>${c3 ? `<rect x="0" y="-18.6" width="16" height="3.6" fill="${c3}"/>` : ''}</g>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="bsCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f97d8"/><stop offset="1" stop-color="#d6ebf8"/></linearGradient>
      <linearGradient id="bsGelo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#bcd6ea"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#bsCeu)"/>
      <path d="M-10 120L50 46 90 92 140 30 196 96 240 52 330 124z" fill="#8297b0"/><path d="M50 46l-14 18 14-4 10 8zM140 30l-16 22 16-6 12 10zM240 52l-14 16 14-3 12 9z" fill="#fff"/>
      <path d="M0 118Q160 92 320 120V200H0z" fill="#eef5fb"/>
      ${pine(22, 128, .9)}${pine(46, 120, .7)}${pine(292, 124, .85)}${pine(270, 116, .6)}
      <path d="M-20 200C40 150 90 128 170 122S300 118 340 96V136C300 150 250 158 190 168S70 190 40 210z" fill="#c9dcec"/>
      <path d="M-20 200C40 150 90 128 170 122S300 118 340 96" fill="none" stroke="#1d4f8f" stroke-width="7"/>
      <path d="M-20 200C40 150 90 128 170 122S300 118 340 96" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="14 18" opacity=".9"/>
      <path d="M40 210C70 190 130 178 190 168S300 150 340 136" fill="none" stroke="#dfe6ee" stroke-width="6"/>
      <path d="M10 196C60 168 120 156 190 146S290 134 336 116" fill="none" stroke="url(#bsGelo)" stroke-width="22" opacity=".55"/>
      <path d="M30 192C80 166 130 158 196 150S294 136 336 122" fill="none" stroke="#2f7dff" stroke-width="1.6" opacity=".6"/>
      ${flag(118, 124, '#009c3b', '#ffdf00')}${flag(214, 118, '#000', '#dd0000', '#ffce00')}${flag(300, 106, '#d52b1e', '#fff')}
      <g transform="translate(162 150) rotate(-12)"><ellipse cx="2" cy="14" rx="46" ry="6" fill="#0b2a4a" opacity=".22"/>
        <path d="M-44 8H26Q44 8 46-6Q44-20 26-22H-36Q-46-22-46-8z" fill="#009c3b"/><path d="M-44-4H40" stroke="#ffdf00" stroke-width="4"/>
        <rect x="18" y="-18" width="16" height="10" rx="1.5" fill="#ffdf00"/><rect x="18" y="-14.6" width="16" height="3.2" fill="#002776"/>
        <circle cx="12" cy="-28" r="8" fill="#002776"/><path d="M14-30a8 8 0 0 1 6 4h-8z" fill="#111"/><circle cx="-6" cy="-25" r="7.5" fill="#002776"/><circle cx="-23" cy="-24" r="7.5" fill="#002776"/>
        <path d="M-40 12H34M-40 12q-6 0-8-4M34 12q6 0 8-4" stroke="#8a96a4" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>
      <path d="M96 146l-34 8M100 156l-40 10M104 136l-26 4" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/></svg>`;
  },
  curling: () => {
    const pedra = (x, y, cor, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="6" rx="22" ry="7" fill="#0b2a4a" opacity=".25"/><ellipse cx="0" cy="2" rx="20" ry="8" fill="#5b636e"/><rect x="-20" y="-6" width="40" height="8" fill="#7d8590"/><ellipse cx="0" cy="-6" rx="20" ry="8" fill="#9aa3ae"/><ellipse cx="0" cy="-7" rx="12" ry="4.6" fill="${cor}"/><path d="M-3-8v-6h14" stroke="${cor}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="cuGelo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe2f0"/><stop offset="1" stop-color="#f4f9fd"/></linearGradient></defs>
      <rect width="320" height="200" fill="#14304e"/><rect y="0" width="320" height="52" fill="#1b2a44"/>
      ${Array.from({ length: 40 }, (_, i) => `<circle cx="${4 + i * 8}" cy="${22 + (i % 3) * 9}" r="3.4" fill="${['#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#ecf0f1'][i % 5]}" opacity=".8"/>`).join('')}
      <rect y="46" width="320" height="8" fill="#1d4f8f"/><path d="M0 54H320V200H0z" fill="url(#cuGelo)"/>
      <ellipse cx="200" cy="96" rx="96" ry="30" fill="#2f6fd0"/><ellipse cx="200" cy="96" rx="64" ry="20" fill="#fff"/><ellipse cx="200" cy="96" rx="32" ry="10" fill="#d8323c"/><ellipse cx="200" cy="96" rx="8" ry="2.6" fill="#fff"/>
      <path d="M0 140H320" stroke="#c8283a" stroke-width="5"/><path d="M200 54V200" stroke="#1d2a44" stroke-width="1.2" opacity=".5"/><path d="M0 96H320" stroke="#1d2a44" stroke-width="1.2" opacity=".5"/>
      ${pedra(176, 92, '#f2c230', .9)}${pedra(226, 98, '#d8323c', .9)}${pedra(132, 168, '#d8323c', 1.3)}
      <path d="M128 182C150 150 175 118 196 98" stroke="#fff" stroke-width="2.4" stroke-dasharray="6 7" fill="none" opacity=".9"/>
      <g transform="translate(250 150) rotate(-28)"><rect x="-3" y="-70" width="6" height="70" rx="3" fill="#222831"/><rect x="-18" y="0" width="36" height="9" rx="3" fill="#d8323c"/></g>
      <path d="M232 168q20-10 44 0M228 178q24-10 52 0" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".8"/></svg>`;
  },
  hoquei: () => {
    const jog = (x, y, cor, s, f) => `<g transform="translate(${x} ${y}) scale(${f ? -s : s} ${s})"><ellipse cx="0" cy="40" rx="20" ry="4" fill="#0b2a4a" opacity=".25"/><path d="M-6 38l4-22h8l4 22" stroke="#1d2128" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="-12" y="-6" width="24" height="24" rx="6" fill="${cor}"/><rect x="-12" y="6" width="24" height="5" fill="#fff"/><circle cx="2" cy="-14" r="9" fill="${cor}"/><rect x="-6" y="-17" width="14" height="6" rx="2" fill="#111"/><path d="M10 0l16 26h14" stroke="#2a2f38" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#102a46"/><rect width="320" height="60" fill="#18243a"/>
      ${Array.from({ length: 44 }, (_, i) => `<circle cx="${4 + i * 7.4}" cy="${18 + (i % 4) * 9}" r="3.2" fill="${['#e74c3c', '#f1c40f', '#3498db', '#ecf0f1', '#2ecc71'][i % 5]}" opacity=".75"/>`).join('')}
      <path d="M0 64H320V200H0z" fill="#eef5fb"/><rect y="56" width="320" height="12" fill="#fff"/><rect y="66" width="320" height="3" fill="#f2c230"/>
      <path d="M160 70V200" stroke="#c8283a" stroke-width="5"/><path d="M84 70V200M236 70V200" stroke="#1f55b8" stroke-width="4"/>
      <ellipse cx="160" cy="138" rx="46" ry="20" fill="none" stroke="#1f55b8" stroke-width="2.4"/>
      <g transform="translate(286 112)"><path d="M-10 26V0h26v26" fill="none" stroke="#d8323c" stroke-width="3"/><path d="M-8 2l22 22M0 2l14 14M14 2L-8 24" stroke="#fff" stroke-width="1" opacity=".8"/><path d="M-22 26a20 9 0 0 1 20-9" fill="#7fb2ea" opacity=".6"/></g>
      ${jog(120, 108, '#d8323c', 1.15, false)}${jog(210, 116, '#2f6fd0', 1.1, true)}
      <ellipse cx="168" cy="149" rx="6" ry="2.6" fill="#111"/><path d="M174 149h40M178 143h26" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg>`;
  },
  esqui: () => {
    const pine = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-30L12-4H-12z" fill="#2c5a40"/><path d="M0-30L5-19H-5z" fill="#f4f8ff"/><path d="M0-18L15 6H-15z" fill="#2c5a40"/><rect x="-2" y="6" width="4" height="6" fill="#5a4030"/></g>`;
    const porta = (x, y, cor, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0v-34M26 0v-34" stroke="${cor}" stroke-width="2.4"/><rect x="0" y="-34" width="26" height="14" fill="${cor}"/></g>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="esCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f86d0"/><stop offset="1" stop-color="#d6ebf8"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#esCeu)"/>
      <path d="M-10 110L60 30 110 80 170 18 230 84 280 40 330 100V130H-10z" fill="#8297b0"/><path d="M60 30l-14 18 14-4 10 8zM170 18l-16 22 16-6 12 10zM280 40l-14 16 14-3 12 9z" fill="#fff"/>
      <path d="M-10 200V112Q160 84 330 108V200z" fill="#f4f9fd"/>
      ${pine(20, 130, .9)}${pine(44, 124, .7)}${pine(298, 128, .9)}${pine(274, 120, .65)}
      <path d="M90 200C110 160 150 130 160 108M240 200C220 160 186 130 170 108" stroke="#ff6a2a" stroke-width="2" stroke-dasharray="3 3" fill="none" opacity=".8"/>
      ${porta(140, 134, '#d8323c', .8)}${porta(176, 158, '#2f6fd0', 1)}
      <path d="M108 196C130 176 150 168 176 172" stroke="#cfe0ef" stroke-width="10" fill="none" stroke-linecap="round"/>
      <g transform="translate(126 150) rotate(-18)">
        <path d="M-30 30L34 30" stroke="#d8323c" stroke-width="4" stroke-linecap="round"/><path d="M-28 36L36 36" stroke="#d8323c" stroke-width="4" stroke-linecap="round"/>
        <path d="M-4 30l6-16 12 2 2 14" fill="#1b1f27"/><path d="M-2 16l8-22 16 6-6 20z" fill="#ffd23f"/><path d="M0 2l14 5" stroke="#009c3b" stroke-width="4"/>
        <circle cx="16" cy="-12" r="8" fill="#2f6fd0"/><rect x="16" y="-15" width="9" height="5" rx="2" fill="#111"/>
        <path d="M4-2l-22 12M18 4l20-4" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/><path d="M-18 10l-10 22M38 0l6 30" stroke="#2a2f38" stroke-width="1.8"/></g>
      <path d="M96 176q-14 4-28 2M100 186q-18 6-36 4" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/></svg>`;
  },
  patinacao: () => {
    const pat = (x, y, cor, sec, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="34" rx="30" ry="5" fill="#0b2a4a" opacity=".2"/>
      <path d="M-4 6L-26 30h-12M4 6l14 26h14" stroke="${cor}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M-44 34h18M14 36h22" stroke="#c9d1d9" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M-18-14L14-2 6 10-20-2z" fill="${cor}"/><path d="M-14-10L10 0" stroke="${sec}" stroke-width="4"/><circle cx="20" cy="-10" r="8" fill="${cor}"/><rect x="21" y="-13" width="9" height="5" rx="2" fill="#111"/>
      <path d="M-16-10l-18 10" stroke="${cor}" stroke-width="6" stroke-linecap="round"/></g>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#123a5e"/><rect width="320" height="56" fill="#18243a"/>
      ${Array.from({ length: 44 }, (_, i) => `<circle cx="${4 + i * 7.4}" cy="${16 + (i % 4) * 9}" r="3.2" fill="${['#ff7a1a', '#f1c40f', '#3498db', '#ecf0f1', '#e74c3c'][i % 5]}" opacity=".75"/>`).join('')}
      <rect y="52" width="320" height="8" fill="#1d4f8f"/><path d="M0 60H320V200H0z" fill="#e6eef6"/>
      <path d="M-20 200C40 120 120 92 340 90" stroke="#f7fbff" stroke-width="64" fill="none"/>
      <path d="M-20 168C30 118 110 92 340 88M-30 226C40 146 130 124 340 124" stroke="#2f6fd0" stroke-width="2.4" fill="none"/>
      <path d="M-24 198C36 132 120 108 340 106" stroke="#d8323c" stroke-width="2" fill="none"/>
      ${Array.from({ length: 8 }, (_, i) => `<circle cx="${20 + i * 26}" cy="${168 - i * 9 - (i > 3 ? (i - 3) * 2 : 0)}" r="2.6" fill="#15181e"/>`).join('')}
      ${pat(212, 86, '#ff7a1a', '#21468b', .95)}${pat(118, 122, '#d8323c', '#fff', 1.1)}
      <path d="M60 132h-30M66 142h-40M240 96h-26" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/></svg>`;
  },
  snowboard: () => `<svg viewBox="0 0 320 200"><defs><linearGradient id="sbCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1f5c"/><stop offset="1" stop-color="#7a5fd0"/></linearGradient><linearGradient id="sbPipe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c7d6ee"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#sbCeu)"/>
      ${Array.from({ length: 30 }, (_, i) => `<circle cx="${(i * 53) % 320}" cy="${(i * 37) % 90}" r="${i % 3 ? 1 : 1.6}" fill="#fff" opacity=".7"/>`).join('')}
      <path d="M-10 130L50 70 100 110 160 50 220 108 280 66 330 120V140H-10z" fill="#4a3f8a"/><path d="M50 70l-12 15 12-3 9 7zM160 50l-14 19 14-5 10 9zM280 66l-12 14 12-3 10 8z" fill="#e8e4ff"/>
      <path d="M30 128Q44 168 160 168T290 128z" fill="#d3ddf2"/><path d="M60 150Q160 176 260 150" stroke="#bccbe6" stroke-width="2" fill="none"/>
      <path d="M0 200V128h30Q40 190 160 190T290 128h30V200z" fill="url(#sbPipe)"/>
      <path d="M0 128h30M290 128h30" stroke="#2f6fd0" stroke-width="4"/>
      <path d="M40 160C80 70 120 40 160 36" stroke="#fff" stroke-width="2" stroke-dasharray="4 6" fill="none" opacity=".7"/>
      <g transform="translate(170 62) rotate(-35)">
        <rect x="-34" y="22" width="68" height="9" rx="4.5" fill="#ff5fd2"/><rect x="-6" y="22" width="12" height="9" fill="#fff"/>
        <path d="M-14 22l4-14h20l4 14" stroke="#1b1f27" stroke-width="7" fill="none" stroke-linejoin="round"/>
        <path d="M-12 8l4-22h18l2 22z" fill="#ffd23f"/><path d="M-10-4h20" stroke="#009c3b" stroke-width="4"/>
        <circle cx="2" cy="-22" r="9" fill="#2f6fd0"/><rect x="2" y="-25" width="10" height="5" rx="2" fill="#111"/>
        <path d="M10-8l18 26M-10-10l-16 8" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/></g>
      <path d="M200 92a36 36 0 1 1-12-44" stroke="#ffd23f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M186 40l4 9-10 2" stroke="#ffd23f" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  loopturbo: () => {
    const coins = [[44, 150], [66, 150], [88, 150], [250, 120], [268, 112], [286, 108]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#ffd21f" stroke="#b97c00" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="3.4" fill="none" stroke="#fff6b0" stroke-width="1"/>`).join('');
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="ltSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b0f5e"/><stop offset=".55" stop-color="#7a2a9e"/><stop offset="1" stop-color="#ff7ab8"/></linearGradient>
      <linearGradient id="ltCar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7fcf"/><stop offset="1" stop-color="#d81f8f"/></linearGradient>
      <linearGradient id="ltFire" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#7ff0ff"/><stop offset="1" stop-color="#2f6bff" stop-opacity="0"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#ltSky)"/>
      <circle cx="262" cy="46" r="26" fill="#ffd21f" opacity=".9"/><circle cx="262" cy="46" r="40" fill="#ffd21f" opacity=".18"/>
      <path d="M0 150 Q40 110 80 128 T170 120 T260 132 T320 118 V200 H0Z" fill="#3a1d7a"/>
      <path d="M0 172 Q60 150 120 166 T240 160 T320 166 V200 H0Z" fill="#26125a"/>
      <rect x="58" y="172" width="8" height="28" fill="#2f6bff"/><rect x="232" y="150" width="8" height="50" fill="#2f6bff"/><rect x="186" y="170" width="8" height="30" fill="#2f6bff"/>
      <circle cx="160" cy="104" r="52" fill="none" stroke="#b85400" stroke-width="14"/><circle cx="160" cy="104" r="52" fill="none" stroke="#ff8a1f" stroke-width="10"/><circle cx="160" cy="104" r="46" fill="none" stroke="#ffc46b" stroke-width="2"/>
      <path d="M-4 168 H160" stroke="#b85400" stroke-width="14"/><path d="M-4 168 H160" stroke="#ff8a1f" stroke-width="10"/><path d="M-4 162 H160" stroke="#ffc46b" stroke-width="2"/>
      <path d="M160 168 Q200 168 228 146 L262 120" stroke="#b85400" stroke-width="14" fill="none"/><path d="M160 168 Q200 168 228 146 L262 120" stroke="#ff8a1f" stroke-width="10" fill="none"/>
      ${coins}
      <g transform="translate(160 58) rotate(180)">
        <path d="M-26 0 h52 v-8 l-8 -4 -8 -9 h-22 l-8 9 -6 2z" fill="#16c6e8" stroke="#0a3d55" stroke-width="1.5"/>
        <circle cx="-15" cy="1" r="5.5" fill="#17181d"/><circle cx="16" cy="1" r="5.5" fill="#17181d"/><circle cx="-15" cy="1" r="2.4" fill="#ffd21f"/><circle cx="16" cy="1" r="2.4" fill="#ffd21f"/>
      </g>
      <path d="M46 150 q-30 -6 -44 0 q14 6 44 0z" fill="url(#ltFire)"/>
      <g transform="translate(104 152)">
        <path d="M-48 14 q0 -14 6 -16 l18 -3 l12 -13 h28 l14 12 l20 4 q8 3 8 16z" fill="url(#ltCar)" stroke="#5a0a3a" stroke-width="2"/>
        <path d="M-20 -6 l9 -10 h22 l10 10z" fill="#bfe9ff" stroke="#5a0a3a" stroke-width="1.5"/>
        <path d="M-44 4 h86" stroke="#ffffff" stroke-width="3"/>
        <path d="M-50 -8 h16 v4 h-16z" fill="#ffd21f" stroke="#5a0a3a" stroke-width="1.2"/><rect x="-44" y="-4" width="3" height="8" fill="#2a2b33"/>
        <circle cx="-28" cy="15" r="9" fill="#17181d"/><circle cx="30" cy="15" r="9" fill="#17181d"/><circle cx="-28" cy="15" r="4.6" fill="#d9dde3"/><circle cx="30" cy="15" r="4.6" fill="#d9dde3"/>
        <circle cx="2" cy="5" r="6.5" fill="#fff"/><text x="2" y="8" text-anchor="middle" ${DISP} font-size="8" fill="#d81f8f">7</text>
      </g>
      <text x="16" y="34" ${DISP} font-size="26" fill="#fff" stroke="#1d1450" stroke-width="5" paint-order="stroke">LOOP</text>
      <text x="16" y="60" ${DISP} font-size="26" fill="#ffd21f" stroke="#1d1450" stroke-width="5" paint-order="stroke">TURBO</text></svg>`;
  },
  rachanoturno: () => {
    const win = (x, y, w, h, seed) => {
      let s = seed, out = '';
      for (let yy = y + 6; yy < y + h - 6; yy += 9) for (let xx = x + 4; xx < x + w - 6; xx += 8){
        s = (s * 16807) % 2147483647;
        if (s % 10 < 4) out += `<rect x="${xx}" y="${yy}" width="4" height="4" fill="${['#ffd98a', '#9fe0ff', '#ffe9b8'][s % 3]}" opacity=".75"/>`;
      }
      return out;
    };
    const bld = [[0, 30, 46, 80, '#231a3e'], [44, 52, 38, 58, '#1a1430'], [80, 20, 40, 90, '#2a1f48'], [204, 26, 42, 84, '#2a1f48'], [244, 48, 34, 62, '#1a1430'], [276, 12, 44, 98, '#231a3e']];
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="rnSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07061a"/><stop offset=".6" stop-color="#1e1240"/><stop offset="1" stop-color="#5a2266"/></linearGradient>
      <radialGradient id="rnRed"><stop offset="0" stop-color="#ff5a6a"/><stop offset=".4" stop-color="#ff1e3c" stop-opacity=".45"/><stop offset="1" stop-color="#ff0020" stop-opacity="0"/></radialGradient>
      <radialGradient id="rnBlue"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#7fe8ff" stop-opacity=".9"/><stop offset="1" stop-color="#3c50ff" stop-opacity="0"/></radialGradient></defs>
      <rect width="320" height="200" fill="url(#rnSky)"/>
      <circle cx="250" cy="22" r="9" fill="#f4ecdc"/><circle cx="254" cy="20" r="7.5" fill="#1e1240"/>
      ${bld.map(([x, y, w, h, c], i) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>${win(x, y, w, h, 7 + i * 13)}`).join('')}
      <rect x="0" y="110" width="320" height="90" fill="#2a1a44"/>
      <polygon points="122,110 198,110 330,200 -10,200" fill="#34323e"/>
      <polygon points="122,110 128,110 4,200 -10,200" fill="#d23a5a"/><polygon points="198,110 192,110 316,200 330,200" fill="#d23a5a"/>
      <path d="M152 112 L148 122 M146 130 L140 146 M136 158 L128 180" stroke="#e8e4d8" stroke-width="2"/><path d="M168 112 L172 122 M174 130 L180 146 M184 158 L192 180" stroke="#e8e4d8" stroke-width="2"/>
      <g transform="translate(70 56)"><rect x="-2" y="26" width="3" height="40" fill="#3a3a44"/><rect x="-26" y="0" width="52" height="26" rx="4" fill="#120f1c" stroke="#3fd0ff" stroke-width="2"/><text y="17" text-anchor="middle" ${DISP} font-size="12" fill="#3fd0ff">TURBO</text></g>
      <g transform="translate(244 66)"><rect x="-2" y="22" width="3" height="36" fill="#3a3a44"/><rect x="-22" y="0" width="44" height="22" rx="4" fill="#120f1c" stroke="#ff3d7f" stroke-width="2"/><text y="15" text-anchor="middle" ${DISP} font-size="10" fill="#ff3d7f">24H</text></g>
      <g transform="translate(176 118)"><rect x="-11" y="-6" width="22" height="9" rx="2" fill="#9bff4a"/><path d="M-7 -6 L-5 -11 H5 L7 -6Z" fill="#6aba2c"/><circle cx="-8" cy="-2" r="4" fill="url(#rnRed)"/><circle cx="8" cy="-2" r="4" fill="url(#rnRed)"/></g>
      <g transform="translate(130 128)"><rect x="-14" y="-8" width="28" height="11" rx="2" fill="#b07bff"/><path d="M-9 -8 L-6 -14 H6 L9 -8Z" fill="#7d52c4"/><circle cx="-10" cy="-3" r="5" fill="url(#rnRed)"/><circle cx="10" cy="-3" r="5" fill="url(#rnRed)"/></g>
      <g transform="translate(184 172)">
        <ellipse cx="0" cy="22" rx="62" ry="6" fill="#00000080"/>
        <rect x="-50" y="8" width="20" height="16" rx="3" fill="#0b0b0e"/><rect x="30" y="8" width="20" height="16" rx="3" fill="#0b0b0e"/>
        <path d="M-40 -14 L-26 -38 H26 L40 -14Z" fill="#c52d63"/><path d="M-34 -15 L-23 -34 H23 L34 -15Z" fill="#1a2236"/><path d="M-12 -15 L-4 -34 H3 L-5 -15Z" fill="#ffffff20"/>
        <rect x="-58" y="-16" width="116" height="34" rx="8" fill="#ff3d7f"/><rect x="-56" y="-45" width="112" height="6" fill="#7a1a3c"/><rect x="-40" y="-40" width="5" height="9" fill="#7a1a3c"/><rect x="35" y="-40" width="5" height="9" fill="#7a1a3c"/>
        <rect x="-54" y="-8" width="30" height="6" rx="2" fill="#ffe1e6"/><rect x="24" y="-8" width="30" height="6" rx="2" fill="#ffe1e6"/>
        <circle cx="-39" cy="-5" r="20" fill="url(#rnRed)"/><circle cx="39" cy="-5" r="20" fill="url(#rnRed)"/>
        <rect x="-11" y="0" width="22" height="7" fill="#e8e8e0"/><rect x="-56" y="9" width="112" height="7" rx="3" fill="#15161b"/>
        <circle cx="-14" cy="12" r="16" fill="url(#rnBlue)"/><circle cx="14" cy="12" r="16" fill="url(#rnBlue)"/></g>
      <path d="M40 150 L10 170 M44 176 L8 196 M290 150 L316 166 M284 180 L314 198" stroke="#7fe8ff" stroke-width="1.6" opacity=".6"/></svg>`;
  },
  terrasdoanel: () => `<svg viewBox="0 0 320 200"><defs><linearGradient id="taCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1030"/><stop offset=".55" stop-color="#a8423a"/><stop offset="1" stop-color="#ffb45c"/></linearGradient>
    <linearGradient id="taOuro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#b87a1a"/></linearGradient><radialGradient id="taBr"><stop offset="0" stop-color="#ffcf5a" stop-opacity=".7"/><stop offset="1" stop-color="#ff7a2e" stop-opacity="0"/></radialGradient></defs>
    <rect width="320" height="200" fill="url(#taCeu)"/><path d="M0 130 40 84l26 30 34-50 40 60 60-40 30 40 40-56 50 62v80H0z" fill="#4a2440"/>
    <circle cx="246" cy="52" r="52" fill="url(#taBr)"/><path d="M176 170 228 62l12 7 10-8 12 9 52 100z" fill="#2a1420"/><path d="M228 62l12 7 10-8 12 9-5 8-8-4-8 8-7-9-9 3z" fill="#ff7a2e"/><path d="M243 76l-6 22 8 16-5 24" fill="none" stroke="#ff9a3a" stroke-width="4" stroke-linecap="round"/>
    <path d="M30 170V92l6-16 6 16v12h10V84l8-22 8 22v20h10V92l6-16 6 16v78z" fill="#efe6da"/><path d="M36 76l-7 16h14zM60 62l-9 22h18zM84 76l-7 16h14z" fill="#5f7688"/>
    <path d="M0 164q60-26 130-6t190-10v52H0z" fill="#2f5a2a"/><path d="M0 182q90-20 170-4t150-8v30H0z" fill="#244a22"/><path d="M196 200q-30-18-8-26t40-14" fill="none" stroke="#d8c08a" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="150" cy="112" rx="46" ry="46" fill="none" stroke="#00000066" stroke-width="18" transform="translate(4 5)"/><circle cx="150" cy="112" r="46" fill="none" stroke="url(#taOuro)" stroke-width="17"/><path d="M116 86a43 43 0 0 1 30-18" fill="none" stroke="#fffbe0" stroke-width="4" stroke-linecap="round"/>
    <path d="M112 128l5 5 4-6 5 7 5-5 5 7 6-5 5 6 6-6 6 4 5-7 6 3 4-8 6 1" fill="none" stroke="#ff6a1a" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  marepirata: () => `<svg viewBox="0 0 320 200"><defs><linearGradient id="mpCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f3a52"/><stop offset=".55" stop-color="#e88a4a"/><stop offset="1" stop-color="#ffd08a"/></linearGradient><linearGradient id="mpMar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d7396"/><stop offset="1" stop-color="#0b2a3e"/></linearGradient></defs>
    <rect width="320" height="200" fill="url(#mpCeu)"/><circle cx="214" cy="118" r="30" fill="#ffe2a0" opacity=".9"/>
    <path d="M232 128q22-16 52-12 22 3 36 12z" fill="#2e5a3a"/><path d="M262 118q2-22 10-38" stroke="#5a3a22" stroke-width="4" fill="none"/><path d="M272 80q-18-6-28 6M272 80q-6-14-20-14M272 80q14-10 28-4M272 80q16 2 22 16M272 80q4 12-2 24" stroke="#2f7a3a" stroke-width="5" fill="none" stroke-linecap="round"/>
    <rect y="126" width="320" height="74" fill="url(#mpMar)"/><path d="M0 134q20-5 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" stroke="#8fd8ff" stroke-width="2" fill="none" opacity=".5"/><path d="M0 168q20-6 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" stroke="#8fd8ff" stroke-width="2" fill="none" opacity=".35"/>
    <path d="M86 32v104M130 22v114M58 58v78" stroke="#3a2414" stroke-width="3.5"/>
    <path d="M90 40q26 18 0 50zM90 94q24 14 0 34z" fill="#f2e8d2"/><path d="M134 30q32 20 0 58zM134 92q28 14 0 36z" fill="#efe4cc"/><path d="M61 64q18 12 0 34z" fill="#e8dcc0"/>
    <path d="M130 22h22l-5 6 5 6h-22z" fill="#141418"/><circle cx="140" cy="27" r="2.6" fill="#f2ece0"/>
    <path d="M30 130h170l-8 10q-4 18-26 22H62q-22-4-28-22z" fill="#5a3a22"/><path d="M30 130h170l-3 5H33z" fill="#a8743e"/><path d="M40 144h150" stroke="#c8a04a" stroke-width="3"/>
    <path d="M30 130l-10-26 14 2 8 24z" fill="#5a3a22"/><path d="M200 130l26-16" stroke="#3a2414" stroke-width="3"/>
    <circle cx="70" cy="150" r="3.2" fill="#141414"/><circle cx="96" cy="150" r="3.2" fill="#141414"/><circle cx="122" cy="150" r="3.2" fill="#141414"/><circle cx="148" cy="150" r="3.2" fill="#141414"/>
    <path d="M14 172q18-6 34 0" stroke="#d8f2ff" stroke-width="3" fill="none" opacity=".6"/>
    <g transform="translate(248 160)"><rect x="-22" y="-4" width="44" height="26" rx="3" fill="#6a4422"/><path d="M-22 -4q22-18 44 0z" fill="#7a5230"/><rect x="-22" y="-6" width="44" height="5" fill="#ffd23f"/><rect x="-4" y="-2" width="8" height="10" fill="#ffd23f"/><circle cx="-12" cy="-12" r="4" fill="#ffe27a"/><circle cx="2" cy="-15" r="4" fill="#ffd23f"/><circle cx="14" cy="-11" r="4" fill="#ffe27a"/></g>
  </svg>`,
  plantao190: () => `<svg viewBox="0 0 320 200"><defs><linearGradient id="p190Ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070d1e"/><stop offset=".7" stop-color="#16244a"/><stop offset="1" stop-color="#2a3a64"/></linearGradient><radialGradient id="p190V" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff3a3a" stop-opacity=".55"/><stop offset="1" stop-color="#ff3a3a" stop-opacity="0"/></radialGradient><radialGradient id="p190A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3a8aff" stop-opacity=".55"/><stop offset="1" stop-color="#3a8aff" stop-opacity="0"/></radialGradient></defs>
    <rect width="320" height="200" fill="url(#p190Ceu)"/><circle cx="58" cy="38" r="14" fill="#e8ecf4" opacity=".85"/>
    <path d="M0 150V92h22V70h20v80zM44 150V58h26v92zM196 150V64h24V48h16v102zM240 150V80h30v70zM272 150V60h22v-12h14v102z" fill="#1c2848"/>
    <path d="M26 78h4v4h-4zM34 86h4v4h-4zM50 66h4v4h-4zM60 78h4v4h-4zM50 98h4v4h-4zM202 72h4v4h-4zM212 86h4v4h-4zM246 90h4v4h-4zM258 104h4v4h-4zM280 70h4v4h-4zM294 92h4v4h-4zM228 56h4v4h-4z" fill="#ffd98a" opacity=".8"/>
    <g transform="translate(84 74)"><rect x="0" y="16" width="70" height="60" fill="#6a6a70"/><rect x="0" y="12" width="70" height="6" fill="#4a4a50"/><rect x="-6" y="0" width="14" height="76" fill="#7a7a80"/><rect x="-9" y="-4" width="20" height="8" fill="#4a4a50"/><rect x="62" y="0" width="14" height="76" fill="#7a7a80"/><rect x="59" y="-4" width="20" height="8" fill="#4a4a50"/>${[12, 20, 28, 36, 44, 52].map(x => `<rect x="${x}" y="30" width="2.5" height="26" fill="#2a2a30"/>`).join('')}<rect x="10" y="19" width="50" height="7" fill="#ffd23f"/><text x="35" y="24.6" font-family="system-ui,sans-serif" font-size="5.5" font-weight="800" text-anchor="middle" fill="#2a2a30">PRESÍDIO</text></g>
    <path d="M0 150h320v50H0z" fill="#22252c"/><path d="M0 172h40M60 172h40M120 172h40M180 172h40M240 172h40M300 172h20" stroke="#e8c040" stroke-width="3"/>
    <ellipse cx="190" cy="142" rx="60" ry="30" fill="url(#p190V)"/><ellipse cx="236" cy="142" rx="60" ry="30" fill="url(#p190A)"/>
    <g transform="translate(160 136)"><path d="M6 22 14 6h70l14 16h10v18H0V22z" fill="#f2f4f8"/><path d="M22 9h24v12H18zM52 9h24l10 12H52z" fill="#23324a"/><rect x="0" y="28" width="108" height="5" fill="#1a3a8a"/><rect x="34" y="0" width="16" height="6" rx="1.5" fill="#ff3a3a"/><rect x="50" y="0" width="16" height="6" rx="1.5" fill="#3a8aff"/><circle cx="24" cy="40" r="9" fill="#141418"/><circle cx="24" cy="40" r="4" fill="#9a9aa0"/><circle cx="86" cy="40" r="9" fill="#141418"/><circle cx="86" cy="40" r="4" fill="#9a9aa0"/><rect x="100" y="24" width="8" height="5" fill="#fff4c8"/></g>
    <g transform="translate(70 120)"><rect x="-6" y="0" width="12" height="11" rx="2" fill="#c89a74"/><rect x="-7" y="-3" width="14" height="4" fill="#1a2a4a"/><rect x="-9" y="11" width="18" height="20" fill="#5a6e86"/><rect x="-8" y="31" width="7" height="19" fill="#26303e"/><rect x="1" y="31" width="7" height="19" fill="#26303e"/><rect x="9" y="13" width="14" height="5" fill="#5a6e86"/><rect x="22" y="12" width="7" height="4" fill="#2e2e32"/><rect x="-2" y="15" width="5" height="4" fill="#ffd23f"/></g>
    <g transform="translate(118 128)"><rect x="-5" y="0" width="10" height="10" rx="2" fill="#a87858"/><rect x="-8" y="10" width="16" height="17" fill="#e8782a"/><rect x="-7" y="27" width="6" height="16" fill="#e8782a"/><rect x="1" y="27" width="6" height="16" fill="#e8782a"/><rect x="-14" y="-8" width="5" height="18" fill="#e8782a" transform="rotate(-10)"/><rect x="9" y="-8" width="5" height="18" fill="#e8782a" transform="rotate(10)"/></g>
  </svg>`,
  ultimoabrigo: () => `<svg viewBox="0 0 320 200"><defs><linearGradient id="uaCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140e1c"/><stop offset=".58" stop-color="#5a2228"/><stop offset="1" stop-color="#d0643a"/></linearGradient><radialGradient id="uaFogo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf6a" stop-opacity=".75"/><stop offset="1" stop-color="#ff7a2a" stop-opacity="0"/></radialGradient></defs>
    <rect width="320" height="200" fill="url(#uaCeu)"/><circle cx="258" cy="46" r="19" fill="#f2e2b8" opacity=".9"/><circle cx="252" cy="42" r="4" fill="#d8c69a" opacity=".6"/>
    <path d="M150 140v-34h18v-12h14v46zM184 140v-58h22v18l8-6v46zM216 140v-30l14-10 14 10v30zM248 140v-62h12v-8h10v70zM276 140v-40h18v-14h12v54z" fill="#2a161e"/><path d="M188 90h4v5h-4zM196 100h4v5h-4zM252 86h4v5h-4zM282 108h4v5h-4z" fill="#ffb24a" opacity=".55"/>
    <path d="M0 150q80-12 160-5t160 3v52H0z" fill="#2a261c"/><path d="M0 172q90-10 170-3t150-4v35H0z" fill="#1e1b14"/>
    <circle cx="128" cy="150" r="34" fill="url(#uaFogo)"/>
    <path d="M30 150v-40h76v40z" fill="#6a5034"/><path d="M22 112 68 80l46 32-4 4-42-29-42 29z" fill="#4a3a2a"/><path d="M58 128h16v22H58z" fill="#241a12"/><path d="M36 118h14v10H36zM86 118h14v10H86z" fill="#ffcf6a" opacity=".85"/><path d="M34 121l18 4M84 125l18-4" stroke="#7a5a3a" stroke-width="3"/>
    <path d="M90 82h8v14h-8z" fill="#5a4a3a"/><path d="M14 150l4-16 4 16zM24 150l4-18 4 18zM106 150l4-18 4 18zM116 150l4-16 4 16z" fill="#9a7a4a"/><path d="M10 142h120" stroke="#5a4630" stroke-width="3"/>
    <path d="M120 152l6-12 4 6 4-9 4 15z" fill="#ff9a3a"/><path d="M124 152l4-7 3 4 2-5 3 8z" fill="#ffe08a"/>
    <g transform="translate(150 150)"><path d="M-7 0l3-26h8l3 26h-4l-3-16-3 16z" fill="#2a2a32"/><path d="M-8-26h16l-2-20h-12z" fill="#4a5a3a"/><circle cy="-51" r="6" fill="#c89a74"/><path d="M-6-55h12v-3h-12z" fill="#3a2a1e"/><path d="M-12-30h6v-12h-4zM6-42l18-24 3 2-17 24z" fill="#4a5a3a"/><path d="M22-64l14-18 4 3-14 18z" fill="#a87a4a"/><path d="M-16-44h8v16h-8z" fill="#6a4a2a"/></g>
    <g fill="#1a2018"><path d="M206 150l3-24-5-2 3-22 10-2 5 22-4 2 2 26h-5l-2-18-3 18z"/><circle cx="211" cy="96" r="6"/><path d="M200 108l-14 6 2 4 14-4zM218 108l-14 6 2 4 14-4z"/>
      <path d="M250 150l2-22-4-2 3-20 9-2 4 20-3 2 1 24h-5l-1-16-2 16z"/><circle cx="254" cy="96" r="5.5"/><path d="M245 106l-13 7 2 4 13-5z"/>
      <path d="M284 150l4-30-7-3 4-30 15-3 6 30-5 3 2 33h-7l-2-22-4 22z"/><circle cx="292" cy="76" r="8"/><path d="M280 92l-18 6 2 5 18-4z"/></g>
    <circle cx="208.5" cy="95" r="1.4" fill="#ffe04a"/><circle cx="213" cy="95" r="1.4" fill="#ffe04a"/><circle cx="252" cy="95" r="1.3" fill="#ff5a3a"/><circle cx="256" cy="95" r="1.3" fill="#ff5a3a"/><circle cx="289" cy="75" r="1.8" fill="#ffe04a"/><circle cx="295" cy="75" r="1.8" fill="#ffe04a"/>
  </svg>`,
  ilhadonaufrago: () => `<svg viewBox="0 0 320 200"><defs><linearGradient id="inCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3a6a"/><stop offset=".55" stop-color="#e88a6a"/><stop offset="1" stop-color="#ffd8a0"/></linearGradient><linearGradient id="inMar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a8ab0"/><stop offset="1" stop-color="#0e3a58"/></linearGradient><radialGradient id="inFogo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf6a" stop-opacity=".8"/><stop offset="1" stop-color="#ff7a2a" stop-opacity="0"/></radialGradient></defs>
    <rect width="320" height="200" fill="url(#inCeu)"/><circle cx="236" cy="96" r="22" fill="#fff0c0" opacity=".9"/>
    <g fill="#b8b0b8" opacity=".55"><circle cx="150" cy="40" r="9"/><circle cx="162" cy="30" r="12"/><circle cx="176" cy="22" r="14"/></g>
    <path d="M86 120l40-56 8 6 8-4 12 6 40 48z" fill="#3a3040"/><path d="M126 64l8 6 8-4 4 6-10 4-8-4-6 2z" fill="#ff8a3a"/>
    <path d="M0 120q60-10 110-4l60 4q60-6 150 0v80H0z" fill="url(#inMar)"/>
    <path d="M10 124q24-4 50 0M200 132q30-4 60 0M120 150q30-5 60 0" stroke="#bfe8f8" stroke-width="2" fill="none" opacity=".6"/>
    <path d="M222 126l26-22 6 4-22 20z" fill="#e8ecf0"/><path d="M240 108l4-14 7 2-3 12z" fill="#e8ecf0"/><path d="M242 98l3-6 4 1-2 6z" fill="#e86a2a"/><path d="M218 128q20-6 42-2" stroke="#e8f4f8" stroke-width="2" fill="none"/>
    <path d="M276 146l8-14 4 14z" fill="#4a5a64"/><path d="M270 147q14-4 26 0" stroke="#e8f4f8" stroke-width="1.6" fill="none"/>
    <path d="M0 166q70-26 150-14t90 48H0z" fill="#e8d29a"/><path d="M0 166q70-26 150-14" stroke="#fff" stroke-width="3" fill="none" opacity=".75"/>
    <path d="M40 164q-2-30 12-56" stroke="#6a4a2e" stroke-width="5" fill="none" stroke-linecap="round"/>
    <g stroke="#2e7a32" stroke-width="5" fill="none" stroke-linecap="round"><path d="M52 108q-18-6-32 6"/><path d="M52 108q16-10 34 2"/><path d="M52 108q-6-16-22-18"/><path d="M52 108q8-16 26-14"/><path d="M52 108q2 12-4 24"/></g>
    <circle cx="50" cy="114" r="3.4" fill="#6a4a22"/><circle cx="56" cy="113" r="3.4" fill="#7a5a2a"/>
    <path d="M104 176l14-10 4 4-12 10z" fill="#6a4a2e"/><path d="M98 172h46l-20-30z" fill="#c9a85a"/><path d="M121 142l-14 30h4l10-22 10 22h4z" fill="#a8884a"/>
    <circle cx="160" cy="176" r="22" fill="url(#inFogo)"/><path d="M152 182l8-14 8 14z" fill="#ff8a3a"/><path d="M156 182l4-8 4 8z" fill="#ffe08a"/><path d="M148 184h24" stroke="#5a3e26" stroke-width="3"/>
    <g transform="translate(188 182)"><path d="M-5 0l2-20h6l2 20h-3l-2-12-2 12z" fill="#4a6a8a"/><path d="M-6-20h12l-1-16h-10z" fill="#e8e0d0"/><circle cy="-41" r="5" fill="#d8a47a"/><path d="M-5-45h10v-2h-10z" fill="#3a2a1e"/><path d="M5-34l14-14 3 2-14 14z" fill="#d8a47a"/><path d="M18-49l8-16 3 1-8 16z" fill="#9a7a50"/><path d="M25-66l3-6 2 6z" fill="#9a968e"/></g>
  </svg>`,
  sanguededragao: () => `<svg viewBox="0 0 320 200"><defs><linearGradient id="sdCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0a14"/><stop offset=".6" stop-color="#8a2a24"/><stop offset="1" stop-color="#ffa24a"/></linearGradient><linearGradient id="sdFogo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#ff9a3a"/><stop offset="1" stop-color="#e03a1a" stop-opacity="0"/></linearGradient></defs>
    <rect width="320" height="200" fill="url(#sdCeu)"/><circle cx="92" cy="88" r="46" fill="#ffd08a" opacity=".85"/>
    <path d="M0 158 50 122l40 24 50-40 46 42 50-30 84 46v78H0z" fill="#4a1a20"/>
    <path d="M226 200v-58l-6-6v-12h8v7h7v-7h8v7h7v-7h8v12l-6 6v14h16v-30l-5-5v-11h7v6h6v-6h7v6h6v-6h7v11l-5 5v74z" fill="#1c0c12"/><path d="M0 186q80-22 160-8t160-4v26H0z" fill="#150a0e"/>
    <path d="M196 92q40 16 78 60l-24 4q-30-34-58-54z" fill="url(#sdFogo)"/>
    <path d="M128 92Q96 30 34 22q22 14 24 32-14-4-26 4 24 6 30 24-12 0-20 10 34 0 62 22z" fill="#5a1418"/><path d="M128 88Q130 34 172 8q-6 18 2 28 8-6 18-4-16 12-16 30 8-2 16 4-24 6-40 30z" fill="#7a1f1f"/>
    <path d="M14 152q44 4 72-22 22-22 50-26 22-18 46-22l20-6 12 8-6 4 2 8-14 2q-26 4-40 22-16 20-46 20-44 22-96 12z" fill="#1c1014"/><path d="M186 78l-14-12 22 8z" fill="#e0d4b8"/><circle cx="196" cy="84" r="2.4" fill="#ffd23f"/><path d="M112 118l-4 22 10-4 2-18zM88 126l-8 20 10-2 8-18z" fill="#1c1014"/></svg>`,
  furiadaslaminas: () => `<svg viewBox="0 0 320 200"><defs><linearGradient id="flBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d1040"/><stop offset=".6" stop-color="#3a0f5e"/><stop offset="1" stop-color="#5e0f4a"/></linearGradient>
    <linearGradient id="flArc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00e5ff" stop-opacity="0"/><stop offset=".7" stop-color="#00e5ff" stop-opacity=".85"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs>
    <rect width="320" height="200" fill="url(#flBg)"/>
    <g stroke="#ff2bd6" stroke-opacity=".18" stroke-width="2">${[40, 100, 160, 220, 280].map(x => `<path d="M${x} 0V200"/>`).join('')}${[50, 110, 170].map(y => `<path d="M0 ${y}H320"/>`).join('')}</g>
    <path d="M0 100H320" stroke="#00e5ff" stroke-width="5" stroke-dasharray="30 24" opacity=".5"/>
    <g fill="#ff1f3d"><ellipse cx="226" cy="124" rx="30" ry="18"/><circle cx="262" cy="104" r="6"/><circle cx="270" cy="140" r="5"/><circle cx="196" cy="146" r="4"/><circle cx="250" cy="152" r="3"/><circle cx="214" cy="92" r="3"/></g>
    <g transform="translate(214 100) rotate(-20)"><g transform="translate(-6 -10)"><path d="M-17 0A17 22 0 0 1 17 0Z" fill="#a30d55"/><path d="M-14 0A14 19 0 0 1 14 0Z" fill="#ff2e88"/><path d="M-9 0A9 9 0 0 1 9 0Z" fill="#ffcfa8"/><path d="M-20 0H20" stroke="#ff2d4a" stroke-width="5"/></g>
    <g transform="translate(8 12)"><path d="M-17 0A17 22 0 0 0 17 0Z" fill="#a30d55"/><path d="M-14 0A14 19 0 0 0 14 0Z" fill="#ff2e88"/><path d="M-9 0A9 9 0 0 0 9 0Z" fill="#1a1030"/><path d="M-20 0H20" stroke="#ff2d4a" stroke-width="5"/></g></g>
    <path d="M70 168A95 95 0 0 1 200 56" stroke="url(#flArc)" stroke-width="16" fill="none" stroke-linecap="round"/>
    <g transform="translate(104 118)"><ellipse cx="4" cy="8" rx="24" ry="18" fill="#000" opacity=".3"/><ellipse rx="17" ry="24" fill="#b9bcd0"/><ellipse rx="14" ry="21" fill="#f7f7fb"/><path d="M-8 -14L5 15" stroke="#ff1f3d" stroke-width="5" stroke-linecap="round"/><circle cx="2" r="11" fill="#ffcf9e"/><path d="M1 -11A11 11 0 0 0 1 11Z" fill="#121212"/>
      <g transform="rotate(-48)"><rect x="12" y="-3" width="15" height="6" rx="2" fill="#1b1020"/><ellipse cx="28" rx="2.4" ry="6" fill="#ffd60a"/><path d="M30 -2.6Q56 -5 82 -1.2L80 1.4Q56 -.4 30 2.6Z" fill="#e9f1ff"/></g></g>
    <g transform="translate(280 36)"><circle r="22" fill="#1d1040" stroke="#ff2bd6" stroke-width="4"/><text y="7" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="18" fill="#ff2bd6">18+</text></g></svg>`,
  linhadefogo: () => `<svg viewBox="0 0 320 200"><defs><linearGradient id="lfSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16123a"/><stop offset=".45" stop-color="#6a2560"/><stop offset=".72" stop-color="#f0603f"/><stop offset="1" stop-color="#ffc061"/></linearGradient>
    <radialGradient id="lfSol"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".35" stop-color="#ffb04a" stop-opacity=".7"/><stop offset="1" stop-color="#ff6b3a" stop-opacity="0"/></radialGradient>
    <linearGradient id="lfCobra" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c4201c"/><stop offset=".5" stop-color="#ff5a1f"/><stop offset="1" stop-color="#ff8a24"/></linearGradient>
    <linearGradient id="lfCap" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b93f17"/><stop offset=".6" stop-color="#f2702f"/><stop offset="1" stop-color="#ffa45c"/></linearGradient>
    <linearGradient id="lfVis" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b2a3c"/><stop offset=".55" stop-color="#1c86a8"/><stop offset="1" stop-color="#a5f6ff"/></linearGradient>
    <linearGradient id="lfAco" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#667089"/><stop offset=".35" stop-color="#343b4d"/><stop offset="1" stop-color="#171b27"/></linearGradient></defs>
    <rect width="320" height="200" fill="url(#lfSky)"/><circle cx="236" cy="118" r="92" fill="url(#lfSol)"/>
    <g fill="#4a1c4e"><path d="M0 128h320v40H0z"/><path d="M178 128V72h5v56zM204 128V72h5v56zM166 70h84v5h-84zM190 70l4-14 40 14zM228 75h2v20h-2zM223 95h12v7h-12z"/><path d="M284 128V84h4v44zM304 128V84h4v44zM272 82h48v4h-48zM292 82l4-12 24 12z"/></g>
    <g><path d="M214 118h50v34h-50z" fill="#2a7f96"/><path d="M214 118h50v4h-50z" fill="#5cc3d2"/><path d="M221 124v26M229 124v26M237 124v26M245 124v26M253 124v26" stroke="#1b5c70" stroke-width="2.4"/><path d="M264 98h56v54h-56z" fill="#a92f3c"/><path d="M264 98h56v4h-56z" fill="#f0685a"/><path d="M272 104v46M281 104v46M290 104v46M299 104v46M308 104v46" stroke="#7a1f30" stroke-width="2.4"/></g>
    <path d="M0 150h320v50H0z" fill="#25142f"/><path d="M150 150h170l0 7H140z" fill="#ff9a4a" opacity=".35"/><path d="M196 164h90M224 176h96M180 188h70" stroke="#ff9a4a" stroke-width="2" opacity=".28"/>
    <g fill="none" stroke-linecap="round"><path d="M-12 172C-14 70 48 6 122 20S196 74 246 46" stroke="#ff6a1f" stroke-width="36" opacity=".16"/><path d="M-12 172C-14 70 48 6 122 20S196 74 246 46" stroke="url(#lfCobra)" stroke-width="25"/></g>
    <path d="M4 92L-8 70 16 72 14 48 32 54 36 28 52 38 64 10 76 24 96 0 102 16 128 -2 128 16 154 8 150 26 176 24 168 40 194 40 188 52 214 46 206 58 120 30 60 40 20 90z" fill="#ff7a1f"/>
    <path d="M-8 166C-8 76 52 14 120 27S196 80 244 50" fill="none" stroke="#ffc23a" stroke-width="9" stroke-linecap="round"/><path d="M-4 166C-4 80 54 20 119 31S194 84 242 53" fill="none" stroke="#fff0a6" stroke-width="3" stroke-linecap="round" stroke-dasharray="9 6"/>
    <g transform="translate(250 44) rotate(6)"><path d="M-16 -13L-30 -34 -6 -22 -4 -40 10 -20 26 -30 20 -12z" fill="#ff7a1f"/><path d="M-10 -20L-12 -28 0 -18 4 -28 10 -16z" fill="#ffd34d"/><path d="M-18 -10Q-6 -22 16 -16L42 -6Q48 0 40 3L12 5 34 13Q30 21 14 20 -8 20 -18 10z" fill="#ff5a1f"/><path d="M12 5L40 3 34 13z" fill="#5a0d1c"/><path d="M36 3l-3 7-3-6zM26 4l-2 5-3-5zM31 12l-2-5-3 3z" fill="#fff6d8"/><path d="M-16 6Q0 12 14 16 26 18 32 14 26 21 14 20-8 20-18 10z" fill="#ffc23a"/><path d="M4 -9L20 -6Q14 2 6 -2z" fill="#fff6b0"/><path d="M12 -7l2 5" stroke="#5a0d1c" stroke-width="2.4"/><path d="M1 -12L21 -7" stroke="#a51a17" stroke-width="3" stroke-linecap="round"/><circle cx="37" cy="-3" r="1.4" fill="#a51a17"/></g>
    <g transform="translate(299 146)"><path d="M-9 26L-6 4H6L10 26H4L0 12-4 26z" fill="#1c1226"/><path d="M-10 -14Q0 -20 10 -14L9 6H-8z" fill="#2c1a38"/><circle cy="-23" r="7.5" fill="#1c1226"/><path d="M-7 -25h9v4h-9z" fill="#ff3350"/><path d="M4 -9L-20 -7v4L4 -1z" fill="#0f0a18"/></g>
    <path d="M20 200Q18 146 50 132L82 122H122Q150 130 154 152L160 200z" fill="#2a2438"/><path d="M20 200Q18 146 50 132L62 128Q38 150 40 200z" fill="#ff7a2e" opacity=".55"/>
    <path d="M88 104h28v24q-14 10-28 0z" fill="#a96a48"/><path d="M88 112q14 12 28 4v6q-14 12-28 4z" fill="#6e3f2e"/>
    <path d="M64 130L84 124Q102 142 122 124L138 132 142 200H60z" fill="url(#lfCap)"/><path d="M84 124Q102 142 122 124L126 126Q102 152 80 126z" fill="#7c260f"/><path d="M62 172h79M61 188h80" stroke="#7c260f" stroke-width="4"/><path d="M70 176h16v24H70zM92 176h16v24H92zM114 176h16v24h-16z" fill="#b93f17"/><path d="M70 176h16v5H70zM92 176h16v5H92zM114 176h16v5h-16z" fill="#ffa45c"/>
    <g><path d="M78 92Q76 72 84 62H128Q134 76 131 92L126 106Q118 117 106 114L88 106z" fill="#d9a27c"/><path d="M78 92L88 106 106 114Q112 116 118 113 104 104 98 90L96 70 80 70z" fill="#a96a48"/><path d="M116 103q6 1 10 -1" stroke="#6e3f2e" stroke-width="2.6" stroke-linecap="round"/><path d="M126 86l8 8q-3 4-8 2z" fill="#e8b792"/>
      <path d="M68 82Q62 36 102 34 138 34 138 68L136 74 98 74 92 92 74 94z" fill="url(#lfCap)"/><path d="M74 60Q80 40 102 39 118 39 126 46 104 42 92 50 80 58 78 74z" fill="#ffc48a" opacity=".75"/><path d="M96 68L139 64Q143 68 139 74L98 78z" fill="#7c260f"/>
      <path d="M104 35l12 0 4 30-12 1z" fill="#ffd34d"/><path transform="translate(101 41) scale(.95)" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" fill="#7c260f"/>
      <path d="M70 76L98 74V86L72 90z" fill="#241a2c"/><path d="M96 74L138 71Q143 78 138 89L122 92 116 88 110 93 98 91z" fill="#17131f"/><path d="M101 78L135 75Q138 80 134 86L122 88 116 84 109 89 102 87z" fill="url(#lfVis)"/><path d="M106 79l10-1-7 8h-5z" fill="#fff" opacity=".7"/>
      <rect x="74" y="78" width="18" height="24" rx="7" fill="#241a2c"/><rect x="78" y="83" width="10" height="13" rx="4" fill="#47e6ff"/><path d="M84 101Q92 113 108 109" fill="none" stroke="#241a2c" stroke-width="3" stroke-linecap="round"/><circle cx="109" cy="109" r="3.2" fill="#241a2c"/></g>
    <g><path d="M74 130l30-2 2 24-32 6z" fill="#171b27"/><path d="M100 124h64l6 8v18h-70z" fill="url(#lfAco)"/><path d="M164 128h38v17h-34z" fill="#e2602a"/><path d="M164 128h38v4h-38z" fill="#ffa45c"/><path d="M172 136h5v5h-5zM181 136h5v5h-5zM190 136h5v5h-5z" fill="#5c1c10"/><path d="M202 132h26v7h-26z" fill="#343b4d"/><path d="M202 132h26v2h-26z" fill="#8b95ad"/><path d="M222 129h16v13h-16z" fill="#171b27"/><path d="M226 129v13M231 129v13" stroke="#59637b" stroke-width="1.6"/>
      <path d="M140 150h18l8 32-17 4z" fill="#171b27"/><path d="M146 156l9 0 6 23" fill="none" stroke="#47506a" stroke-width="2.4"/><path d="M110 150h14l-5 26h-14z" fill="#171b27"/><path d="M116 119h44v6h-44z" fill="#171b27"/><path d="M124 107h30l6 3v9h-36z" fill="#262c3b"/><path d="M124 107h30l6 3h-36z" fill="#667089"/><path d="M160 109v10" stroke="#ff5a3d" stroke-width="3"/><path d="M104 130h36" stroke="#8b95ad" stroke-width="2"/><rect x="128" y="136" width="18" height="6" rx="2" fill="#ff6b5a"/></g>
    <path d="M24 200Q20 150 46 142 66 140 74 160L108 154 116 172 66 196z" fill="#3a3049"/><path d="M26 168Q22 134 52 131 74 134 76 158L52 166z" fill="url(#lfCap)"/><path d="M32 154Q36 138 54 137" fill="none" stroke="#ffc48a" stroke-width="3" stroke-linecap="round"/><path d="M100 152Q112 144 124 150L126 164Q118 176 106 172z" fill="#17131f"/><path d="M111 151l15 1M112 157l15 1M112 163l13 1" stroke="#47405c" stroke-width="2.4" stroke-linecap="round"/><path d="M80 163l9-2 5 12-9 5z" fill="#47e6ff"/>
    <path d="M138 196L172 156 190 160 164 200z" fill="#3a3049"/><path d="M168 146Q180 140 194 144L196 156Q186 166 172 162z" fill="#17131f"/><path d="M176 145v11M183 144v12M190 144v11" stroke="#47405c" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="246" cy="135" r="34" fill="url(#lfSol)"/><path d="M236 135L246 124 243 108 257 122 272 112 264 127 283 135 264 142 273 158 257 148 243 162 246 146z" fill="#ff8a24"/><path d="M238 135L250 127 251 117 259 128 274 135 259 142 252 152 250 143z" fill="#ffe06a"/><path d="M240 135L254 131 266 135 254 139z" fill="#fff"/>
    <g fill="#ffd34d"><path d="M150 100l7-3 1 3-7 3zM138 90l6-5 2 2-6 5z"/><circle cx="24" cy="116" r="2"/><circle cx="46" cy="96" r="1.6"/><circle cx="170" cy="88" r="1.8"/><circle cx="206" cy="100" r="1.5"/><circle cx="292" cy="82" r="2"/><circle cx="188" cy="16" r="1.6"/><circle cx="222" cy="172" r="2"/><circle cx="14" cy="22" r="1.6"/></g></svg>`,
  samuraioni: () => `<svg viewBox="0 0 320 200"><defs><linearGradient id="soSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0e22"/><stop offset=".6" stop-color="#5e1d2c"/><stop offset="1" stop-color="#d4683f"/></linearGradient></defs>
    <rect width="320" height="200" fill="url(#soSky)"/><circle cx="160" cy="82" r="52" fill="#f6d6a0" opacity=".95"/>
    <path d="M0 150 L40 120 L80 138 L130 108 L180 132 L230 112 L280 134 L320 118 L320 200 L0 200z" fill="#2c1521"/>
    <rect x="0" y="164" width="320" height="36" fill="#1c1210"/><rect x="0" y="164" width="320" height="2" fill="#ffffff22"/>
    <g fill="#120709"><path d="M78 164 L70 136 L84 136 L92 164z M96 164 L92 136 L104 136 L110 164z"/><path d="M72 138 L74 104 L104 104 L106 138z"/>
      <path d="M62 102 L89 82 L118 102 Q89 98 62 102z"/><circle cx="90" cy="98" r="7"/>
      <path d="M100 112 L118 104" stroke="#120709" stroke-width="6" stroke-linecap="round"/></g>
    <path d="M116 106 Q150 70 170 54" stroke="#e8eef6" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M70 104 Q56 100 46 108" stroke="#d43a2f" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <g fill="#120709"><path d="M206 164 L200 128 L220 128 L224 164z M232 164 L232 128 L250 128 L256 164z"/><path d="M196 132 L192 84 Q226 72 260 84 L254 132z"/>
      <circle cx="222" cy="72" r="16"/><path d="M212 62 Q202 46 210 34 Q212 50 220 58z M230 60 Q240 46 250 42 Q242 54 236 64z" fill="#efe6cf"/>
      <path d="M196 92 L170 76" stroke="#120709" stroke-width="12" stroke-linecap="round"/></g>
    <path d="M176 82 L132 40" stroke="#2c2d36" stroke-width="14" stroke-linecap="round"/><circle cx="150" cy="58" r="2.4" fill="#b9b9c4"/><circle cx="142" cy="50" r="2.4" fill="#b9b9c4"/>
    <ellipse cx="216" cy="72" rx="3" ry="2" fill="#ffd23f"/><ellipse cx="228" cy="71" rx="3" ry="2" fill="#ffd23f"/>
    <g fill="#f4a6b8" opacity=".8"><ellipse cx="40" cy="40" rx="4" ry="2"/><ellipse cx="270" cy="30" rx="4" ry="2"/><ellipse cx="290" cy="90" rx="3" ry="2"/><ellipse cx="30" cy="90" rx="3" ry="2"/></g></svg>`,
  reidajaula: () => {
    const lut = (x, face, skin, shorts, glove, hair, pose) => `<g transform="translate(${x} 150) scale(${face} 1)" stroke="#14081f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-2 0 L-12 22 L-18 42 M4 0 L14 20 L10 42" fill="none" stroke-width="12"/><path d="M-2 0 L-12 22 L-18 42 M4 0 L14 20 L10 42" fill="none" stroke="${skin}" stroke-width="8"/>
      <path d="M-11 -4 H13 V8 H-11Z" fill="${shorts}"/>
      <path d="M-9 -4 L-4 -46 L16 -44 L12 -4Z" fill="${skin}"/>
      <circle cx="10" cy="-58" r="11" fill="${skin}"/>${hair}
      ${pose === 'soco' ? `<path d="M12 -42 L34 -44 L56 -46" fill="none" stroke-width="10"/><path d="M12 -42 L34 -44 L56 -46" fill="none" stroke="${skin}" stroke-width="6.5"/><circle cx="60" cy="-46" r="8" fill="${glove}"/>
      <path d="M2 -42 L10 -26 L20 -40" fill="none" stroke-width="10"/><path d="M2 -42 L10 -26 L20 -40" fill="none" stroke="${skin}" stroke-width="6.5"/><circle cx="22" cy="-44" r="7.5" fill="${glove}"/>`
      : `<path d="M10 -42 L4 -24 L16 -36" fill="none" stroke-width="10"/><path d="M10 -42 L4 -24 L16 -36" fill="none" stroke="${skin}" stroke-width="6.5"/><circle cx="12" cy="-54" r="7.5" fill="${glove}" transform="translate(10 12)"/>
      <path d="M2 -42 L-6 -30 L-12 -48" fill="none" stroke-width="10"/><path d="M2 -42 L-6 -30 L-12 -48" fill="none" stroke="${skin}" stroke-width="6.5"/><circle cx="-12" cy="-54" r="7.5" fill="${glove}"/>`}</g>`;
    let crowd = '';
    for (let i = 0; i < 26; i++) crowd += `<circle cx="${i * 13 + 4}" cy="${70 + (i % 3) * 3}" r="4.5" fill="${i % 7 === 3 ? '#ff2e63' : i % 9 === 5 ? '#21d4fd' : '#2e1556'}"/><circle cx="${i * 13 + 10}" cy="${84 + (i % 2) * 3}" r="5" fill="#251046"/>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="rjBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05010f"/><stop offset=".55" stop-color="#2a0b50"/><stop offset="1" stop-color="#12052a"/></linearGradient>
      <linearGradient id="rjMat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9b0d0"/><stop offset="1" stop-color="#f6f3fc"/></linearGradient>
      <linearGradient id="rjOuro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset="1" stop-color="#ff9a1f"/></linearGradient>
      <pattern id="rjMesh" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 0 L7 7 M7 0 L0 7" stroke="#d2d7eb" stroke-width=".6" opacity=".55"/></pattern></defs>
      <rect width="320" height="200" fill="url(#rjBg)"/>${crowd}
      <path d="M60 0 L20 150 H120Z" fill="#ff2e63" opacity=".22"/><path d="M260 0 L200 150 H300Z" fill="#21d4fd" opacity=".2"/>
      <rect x="0" y="98" width="320" height="56" fill="#08021480"/><rect x="0" y="98" width="320" height="56" fill="url(#rjMesh)"/>
      <path d="M0 98 H320" stroke="#0c0614" stroke-width="5"/><path d="M0 96 H320" stroke="#ff2e63" stroke-width="1.5"/>
      <g fill="#0c0614"><rect x="20" y="94" width="7" height="60"/><rect x="110" y="94" width="7" height="60"/><rect x="200" y="94" width="7" height="60"/><rect x="290" y="94" width="7" height="60"/></g>
      <rect x="20" y="104" width="7" height="16" fill="#ff2e63"/><rect x="290" y="104" width="7" height="16" fill="#21d4fd"/>
      <path d="M0 154 H320 V200 H0Z" fill="url(#rjMat)"/><ellipse cx="160" cy="178" rx="96" ry="14" fill="none" stroke="#d6164f" stroke-width="3" opacity=".4"/>
      <ellipse cx="112" cy="194" rx="34" ry="5" fill="#0a001966"/><ellipse cx="214" cy="194" rx="34" ry="5" fill="#0a001966"/>
      ${lut(104, 1, '#e8b48a', '#ff2e63', '#e8182f', '<path d="M0 -62 A11 11 0 0 1 20 -64 L18 -58 Q8 -64 1 -56Z" fill="#1b120c" stroke="none"/>', 'soco')}
      ${lut(222, -1, '#7d4a2b', '#21d4fd', '#1f4fff', '<path d="M2 -66 L6 -76 L10 -68 L14 -77 L17 -66Z" fill="#ff3d7f" stroke="none"/>', 'guarda')}
      <g transform="translate(166 104)"><path d="M-6 0 L0 -6 L6 0 L0 6Z" fill="#fff"/><path d="M-14 -2 L-26 -8 M14 2 L24 -6 M-10 8 L-20 16 M8 -10 L12 -20" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/></g>
      <g transform="translate(160 32)"><rect x="-74" y="-17" width="148" height="34" rx="9" fill="#0a0320" stroke="#ff2e63" stroke-width="2"/><path d="M-8 -11 L-5 -17 L0 -12 L5 -17 L8 -11Z" fill="#ffd23f"/>
      <text y="9" text-anchor="middle" ${DISP} font-size="17" fill="url(#rjOuro)">REI DA JAULA</text></g></svg>`;
  },
  guerreiros: () => {
    const fighter = (x, y, face, skin, gi, hair, big) => `<g transform="translate(${x} ${y}) scale(${face * (big || 1)} ${big || 1})">
      <path d="M-2 8 L-8 24 M2 8 L8 22" stroke="${gi}" stroke-width="6" stroke-linecap="round"/>
      <path d="M-7 -12 Q0 -15 8 -12 L6 9 H-5Z" fill="${gi}"/>
      <path d="M4 -9 L18 -6 M2 -7 L17 -2" stroke="${skin}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="1" cy="-20" r="7" fill="${skin}"/>${hair}</g>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="gkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1640"/><stop offset=".6" stop-color="#b8474a"/><stop offset="1" stop-color="#f6b066"/></linearGradient>
      <radialGradient id="gkBall"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#fff6d8"/><stop offset=".65" stop-color="#ffb52e" stop-opacity=".55"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient></defs>
      <rect width="320" height="200" fill="url(#gkSky)"/><circle cx="58" cy="60" r="26" fill="#ffd38a" opacity=".9"/>
      <path d="M-10 172 L4 120 L10 96 H64 L70 128 L96 172Z M110 172 L128 132 L132 112 H196 L204 140 L220 172Z M232 172 L246 110 L252 88 H304 L310 120 L330 172Z" fill="#53241b"/>
      <path d="M10 96 H64 V101 H10Z M132 112 H196 V117 H132Z M252 88 H304 V93 H252Z" fill="#a3553a"/>
      <rect y="170" width="320" height="30" fill="#8a4a28"/><ellipse cx="160" cy="180" rx="34" ry="6" fill="#00000040"/>
      <rect x="52" y="86" width="112" height="22" rx="11" fill="#5fd8ff" opacity=".45"/><rect x="52" y="91" width="112" height="12" rx="6" fill="#5fd8ff"/><rect x="52" y="94.5" width="112" height="5" rx="2.5" fill="#fff"/>
      <rect x="156" y="84" width="112" height="26" rx="13" fill="#ff9a3c" opacity=".45"/><rect x="156" y="90" width="112" height="14" rx="7" fill="#ff7a3a"/><rect x="156" y="94.5" width="112" height="5" rx="2.5" fill="#fff"/>
      <circle cx="160" cy="97" r="52" fill="url(#gkBall)"/><circle cx="160" cy="97" r="14" fill="#fff"/>
      <g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"><path d="M160 60 l4 -12 M196 74 l10 -6 M198 122 l10 6 M124 122 l-10 6 M122 72 l-10 -6 M160 134 l-3 12"/></g>
      ${fighter(36, 100, 1, '#eab48a', '#c43b2e', '<path d="M7 -24 Q2 -30 -5 -27 Q-9 -24 -7 -17 L-4 -16 Q-3 -21 1 -23Z" fill="#3a2418"/><circle cx="-4" cy="-29" r="3" fill="#3a2418"/><path d="M-7 -23 H8" stroke="#20243f" stroke-width="2"/>')}
      ${fighter(286, 100, -1, '#b67b52', '#5b4430', '<path d="M8 -18 Q7 -12 1 -11 Q-4 -12 -4 -16 L-1 -16 Q2 -14 5 -17Z" fill="#2a1a12"/>', 1.15)}</svg>`;
  },
  brasileirao: () => {
    let s = '';
    for (let i = 0; i < 8; i++) s += `<rect x="${i*40}" y="0" width="40" height="200" fill="${i%2 ? '#2a8540' : '#2f8f45'}"/>`;
    const pl = (x, y, a, b, rot, stripes) => `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse cx="3" cy="4" rx="12" ry="10" fill="#0000003a"/>
      <ellipse rx="9" ry="13" fill="${a}"/>${stripes ? `<rect x="-9" y="-8" width="18" height="5" fill="${b}"/><rect x="-9" y="3" width="18" height="5" fill="${b}"/>` : ''}
      <ellipse rx="9" ry="13" fill="none" stroke="${b}" stroke-width="1.4"/><circle r="5.5" fill="#2b1a10"/><circle cx="2" r="3.4" fill="#c68642"/></g>`;
    return `<svg viewBox="0 0 320 200">${s}
      <g fill="none" stroke="#ffffffc0" stroke-width="2.5"><rect x="-4" y="14" width="328" height="172"/><line x1="160" y1="14" x2="160" y2="186"/><circle cx="160" cy="100" r="36"/>
      <rect x="252" y="52" width="72" height="96"/><rect x="292" y="76" width="32" height="48"/></g>
      <rect x="306" y="84" width="14" height="32" fill="#ffffff22"/><path d="M320 84 H306 V116 H320" stroke="#fff" stroke-width="3.5" fill="none"/>
      ${pl(110,128,'#c8102e','#141414',-70,true)}${pl(214,92,'#00693e','#ffffff',110,false)}${pl(268,128,'#ff9f1c','#141414',180,false)}
      <path d="M150 116 L196 104 M154 128 L200 112" stroke="#ffffff99" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="232" cy="104" r="7" fill="#fbfbf6" stroke="#222"/><circle cx="232" cy="104" r="2.6" fill="#1b1b1b"/>
      <g transform="translate(70 42)"><rect x="-54" y="-17" width="108" height="34" rx="9" fill="#ffd23f"/><text y="6" text-anchor="middle" ${DISP} font-size="16" fill="#1c3f94">FUTEBOL</text></g></svg>`;
  },
  futebolamericano: () => {
    let s = '';
    for (let i = 0; i < 10; i++) s += `<rect x="${i*32}" y="0" width="32" height="200" fill="${i%2 ? '#2a7d3e' : '#2f8a45'}"/>`;
    let lines = '';
    for (let x = 32; x <= 288; x += 32) lines += `<line x1="${x}" y1="14" x2="${x}" y2="186" stroke="#ffffffb0" stroke-width="${x === 160 ? 3 : 2}"/>`;
    const pl = (x, y, a, b, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse cx="3" cy="4" rx="13" ry="12" fill="#0000003a"/>
      <rect x="-9" y="-15" width="18" height="30" rx="7" fill="${a}"/><rect x="-11" y="-15" width="22" height="8" rx="4" fill="${a}" stroke="${b}" stroke-width="1.6"/>
      <circle r="6.4" fill="${b}"/><rect x="4" y="-3" width="3.4" height="6" rx="1" fill="#d9dde3"/></g>`;
    return `<svg viewBox="0 0 320 200">${s}<rect x="0" y="0" width="32" height="200" fill="#1c2a5e"/><rect x="288" y="0" width="32" height="200" fill="#c8102e"/>
      ${lines}<rect x="0" y="12" width="320" height="3" fill="#fff"/><rect x="0" y="185" width="320" height="3" fill="#fff"/>
      <line x1="210" y1="14" x2="210" y2="186" stroke="#3b82f6" stroke-width="3"/><line x1="242" y1="14" x2="242" y2="186" stroke="#ffd23f" stroke-width="3"/>
      <g stroke="#f2c200" stroke-width="4" stroke-linecap="round" fill="none"><path d="M300 100 h14 M300 72 V128 M300 72 v-40 M300 128 v40"/></g>
      ${pl(196,82,'#1c2a5e','#f2b705',90)}${pl(196,118,'#1c2a5e','#f2b705',90)}${pl(226,100,'#c8102e','#ffffff',-90)}${pl(150,128,'#1c2a5e','#f2b705',70)}
      <g transform="translate(118 78) rotate(-24)"><ellipse rx="15" ry="8.6" fill="#8a4520" stroke="#3b1c0b" stroke-width="1.6"/><path d="M-8 0 H8" stroke="#fff" stroke-width="1.6"/><path d="M-4 -2.4v4.8M0 -2.4v4.8M4 -2.4v4.8" stroke="#fff" stroke-width="1.2"/></g>
      <path d="M134 88 Q150 100 178 92" stroke="#ffffff99" stroke-width="2.5" fill="none" stroke-dasharray="5 5"/>
      <g transform="translate(78 168)"><rect x="-64" y="-17" width="128" height="34" rx="9" fill="#f2c200"/><text y="6" text-anchor="middle" ${DISP} font-size="16" fill="#1c2a5e">TOUCHDOWN</text></g></svg>`;
  },
  rodadosaber: () => {
    const cols = ['#3d9bff','#ff8a2b','#37c47a','#e8505b','#e9a823','#a66bff','#f2d28b'];
    const r = 74, n = cols.length;
    const pt = a => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
    const wedges = cols.map((c, i) => { const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
      return `<path d="M0 0L${pt(a0)}A${r} ${r} 0 0 1 ${pt(a1)}Z" fill="${c}" stroke="#151431" stroke-width="2"/>`; }).join('');
    let lights = '';
    for (let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2; lights += `<circle cx="${(81 * Math.cos(a)).toFixed(1)}" cy="${(81 * Math.sin(a)).toFixed(1)}" r="2.2" fill="#fff6d8" opacity="${i % 2 ? .4 : 1}"/>`; }
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#1c1a3a"/>
      <circle cx="250" cy="40" r="90" fill="#8fb8ff" opacity=".08"/>
      <g transform="translate(112 106) rotate(-14)"><circle r="88" fill="#3b2315" stroke="#d6ab52" stroke-width="3"/>${lights}${wedges}
        <circle r="18" fill="#151431" stroke="#d6ab52" stroke-width="3"/></g>
      <text x="112" y="114" text-anchor="middle" ${DISP} font-size="22" fill="#f2d28b">?</text>
      <path d="M102 10 L122 10 L112 30Z" fill="#f2d28b" stroke="#6b4a12" stroke-width="2" stroke-linejoin="round"/>
      <g transform="translate(252 74) rotate(6)"><rect x="-50" y="-30" width="100" height="60" rx="16" fill="#fffaf0"/><path d="M-20 26 L-34 46 L-4 28z" fill="#fffaf0"/>
        <text y="12" text-anchor="middle" ${DISP} font-size="36" fill="#1c1a3a">?!</text></g>
      <g transform="translate(250 156)">
        <rect x="-50" y="-16" width="100" height="14" rx="7" fill="#ffffff22"/><rect x="-50" y="2" width="100" height="14" rx="7" fill="#5fd38a"/>
        <path d="M30 9 l4 4 8 -8" stroke="#06210f" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
  },
  forca: () => {
    const slots = ['F', '', 'R', '', 'A'].map((l, i) => `<g transform="translate(${178 + i * 26} 150)"><rect x="-10" y="4" width="20" height="3" rx="1.5" fill="#f6e7b0" opacity=".7"/>${l ? `<text y="0" text-anchor="middle" ${DISP} font-size="24" fill="#f6e7b0">${l}</text>` : ''}</g>`).join('');
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#22303a"/>
      <circle cx="90" cy="70" r="110" fill="#f6e7b0" opacity=".05"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M30 184H140M60 184V22H132M60 58L96 22" stroke="#9aa9b6" stroke-width="7"/>
        <path d="M132 22V46" stroke="#e9b75f" stroke-width="3"/>
        <g stroke="#f6e7b0" stroke-width="5"><circle cx="132" cy="62" r="16"/><path d="M132 78V128M132 92L112 112M132 92L152 112M132 128L116 160"/></g>
      </g>
      ${slots}
      <g transform="translate(250 64)"><rect x="-56" y="-26" width="112" height="44" rx="12" fill="#00000033"/>
        <text x="-38" y="6" ${DISP} font-size="20" fill="#ff8a7a" text-decoration="line-through" letter-spacing="6">XQZ</text></g></svg>`;
  },
  palavracruzada: () => {
    const Z = 24, x0 = 52, y0 = 16;
    const cell = (c, r, l, hi) => `<g transform="translate(${x0 + c * Z} ${y0 + r * Z})"><rect width="${Z - 3}" height="${Z - 3}" rx="4" fill="${hi ? '#7ee0c3' : '#e9f5f1'}"/>${l ? `<text x="${(Z - 3) / 2}" y="16" text-anchor="middle" ${DISP} font-size="13" fill="#173238">${l}</text>` : ''}</g>`;
    let g = '';
    [...'CRUZADA'].forEach((l, i) => { g += cell(i, 1, l, i === 4); });
    [...'PALAVRA'].forEach((l, i) => { if (i !== 1) g += cell(4, i, i < 4 ? l : '', false); });
    [...'LUA'].forEach((l, i) => { if (i !== 2) g += cell(2 + i, 3, i === 0 ? l : '', false); });
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#173238"/>
      <circle cx="120" cy="100" r="120" fill="#7ee0c3" opacity=".06"/>
      <g>${g}</g>
      <g transform="translate(262 122) rotate(38)">
        <rect x="-8" y="-62" width="16" height="96" rx="3" fill="#f2c14e"/><rect x="-8" y="-62" width="16" height="14" rx="3" fill="#ff8a7a"/>
        <rect x="-8" y="-50" width="16" height="5" fill="#c9cfd6"/><path d="M-8 34 L0 54 L8 34Z" fill="#f3d9b1"/><path d="M-3 46 L0 54 L3 46Z" fill="#2b2b2b"/></g>
      <g transform="translate(232 40)"><rect x="-26" y="-16" width="72" height="32" rx="10" fill="#00000033"/>
        <text x="-14" y="6" font-family="JetBrains Mono,monospace" font-size="13" fill="#7ee0c3">5H · ?</text></g></svg>`;
  },
  quemsoueu: () => {
    const clue = (y, w, n, on) => `<g transform="translate(186 ${y})"><rect width="${w}" height="24" rx="8" fill="${on ? '#ffd16622' : '#00000033'}" stroke="${on ? '#ffd166' : '#ffffff22'}" stroke-dasharray="${on ? '' : '4 3'}"/>
      <circle cx="13" cy="12" r="8" fill="${on ? '#ffd166' : '#ffffff22'}"/><text x="13" y="16" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="10" font-weight="600" fill="#3a1f33">${n}</text>
      ${on ? `<rect x="28" y="9" width="${w - 42}" height="6" rx="3" fill="#ffd166" opacity=".55"/>` : ''}</g>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#3a1f33"/>
      <circle cx="96" cy="110" r="110" fill="#ffd166" opacity=".06"/>
      <path d="M40 200c0-38 24-62 56-62s56 24 56 62" fill="#6e4a63"/><circle cx="96" cy="104" r="32" fill="#6e4a63"/>
      <g transform="translate(96 52) rotate(-6)"><rect x="-38" y="-30" width="76" height="52" rx="9" fill="#ffd166"/>
        <text y="12" text-anchor="middle" ${DISP} font-size="44" fill="#3a1f33">?</text></g>
      ${clue(36, 110, 1, true)}${clue(68, 96, 2, true)}${clue(100, 104, 3, true)}${clue(132, 90, 4, false)}${clue(164, 100, 5, false)}</svg>`;
  },
  cucamaluca: () => {
    const op = (x, y, c, w) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="26" rx="9" fill="${c}"/><rect y="20" width="${w}" height="6" rx="3" fill="#000" opacity=".18"/>
      <rect x="12" y="10" width="${w - 30}" height="6" rx="3" fill="#2a1648" opacity=".5"/></g>`;
    const chip = (x, y, w, c, r) => `<rect x="${x}" y="${y}" width="${w}" height="20" rx="6" fill="${c}" transform="rotate(${r} ${x + w / 2} ${y + 10})"/>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#2a1648"/>
      <circle cx="70" cy="40" r="90" fill="#ff6bcb" opacity=".14"/><circle cx="280" cy="30" r="80" fill="#5ad2e6" opacity=".12"/><circle cx="190" cy="210" r="100" fill="#ffd166" opacity=".1"/>
      <rect x="0" y="0" width="320" height="4" fill="#ff6bcb"/><rect x="80" y="0" width="80" height="4" fill="#ffd166"/><rect x="160" y="0" width="80" height="4" fill="#5fd38a"/><rect x="240" y="0" width="80" height="4" fill="#5ad2e6"/>
      <g transform="translate(36 30)"><rect width="150" height="88" rx="18" fill="#ffffff10" stroke="#ff6bcb" stroke-width="3"/>
        <circle cx="38" cy="44" r="20" fill="#ffd166"/><circle cx="31" cy="39" r="3" fill="#2a1648"/><circle cx="45" cy="39" r="3" fill="#2a1648"/><path d="M28 50q10 9 20 0" stroke="#2a1648" stroke-width="3" fill="none" stroke-linecap="round"/>
        <g transform="translate(76 26)"><rect width="36" height="28" rx="4" fill="#5ad2e6"/><path d="M14 8l10 6-10 6z" fill="#2a1648"/></g>
        <g transform="translate(120 30)"><circle cx="6" cy="20" r="6" fill="#5fd38a"/><rect x="10" y="0" width="3" height="20" fill="#5fd38a"/><path d="M13 0q8 2 9 10" stroke="#5fd38a" stroke-width="3" fill="none"/></g></g>
      ${op(36, 132, '#ff6bcb', 72)}${op(114, 132, '#5ad2e6', 72)}${op(36, 164, '#ffd166', 72)}${op(114, 164, '#5fd38a', 72)}
      ${chip(212, 44, 60, '#ffd166', -8)}${chip(226, 74, 74, '#ff6bcb', 5)}${chip(208, 104, 52, '#5ad2e6', -4)}${chip(236, 134, 64, '#9be15d', 7)}
      <text x="262" y="186" text-anchor="middle" ${DISP} font-size="30" fill="#ffd166">?!</text></svg>`;
  },
  memoria: () => {
    const back = `<rect x="-24" y="-32" width="48" height="64" rx="8" fill="#3a2b66" stroke="#b99cff" stroke-width="2"/>
      <rect x="-18" y="-26" width="36" height="52" rx="5" fill="none" stroke="#b99cff" stroke-opacity=".45" stroke-width="1.5"/><circle r="6" fill="#e9b75f"/>`;
    const face = (sym, hit) => `<rect x="-24" y="-32" width="48" height="64" rx="8" fill="#f4f0ff" ${hit ? 'stroke="#8fe0a8" stroke-width="3"' : ''}/>${sym}`;
    const heart = '<path d="M0 12C-16 1-14-12-6-12c3 0 5 2 6 4 1-2 3-4 6-4 8 0 10 13-6 24z" fill="#ff7f8e"/>';
    const star = '<path d="M0-14l4 8.5 9.4 1.3-6.8 6.6 1.6 9.3L0 7.3l-8.4 4.4 1.6-9.3-6.8-6.6 9.4-1.3z" fill="#e9b75f"/>';
    const moon = '<path d="M5-13a13 13 0 1 0 8 22A11 11 0 0 1 5-13z" fill="#5ad2e6"/>';
    const cards = [
      [62, 56, -8, back], [122, 50, 4, face(heart, true)], [182, 54, -3, back], [242, 48, 7, face(moon)],
      [70, 140, 5, face(heart, true)], [130, 146, -6, back], [190, 140, 3, face(star)], [250, 144, -5, back],
    ];
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#241a3f"/>
      <circle cx="160" cy="100" r="130" fill="#b99cff" opacity=".07"/>
      ${cards.map(([x, y, r, inner]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-24" y="-29" width="48" height="64" rx="8" fill="#000" opacity=".3"/>${inner}</g>`).join('')}
      <path d="M126 92 Q110 100 92 108" stroke="#8fe0a8" stroke-width="2.5" stroke-dasharray="4 4" fill="none" stroke-linecap="round"/></svg>`;
  },
  sudoku: () => {
    const cores = ['#ff5d73', '#ff9f43', '#ffd23f', '#7bd96a', '#2ed3b7', '#4cc9f0', '#5b7cfa', '#a66cff', '#ff6ad5'];
    const g = '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
    const x0 = 76, y0 = 16, s = 18.6, lado = s * 9;
    let caixas = '', casas = '';
    for (let b = 0; b < 9; b++){
      const bx = x0 + (b % 3) * s * 3, by = y0 + ((b / 3) | 0) * s * 3;
      caixas += `<rect x="${bx + 1.2}" y="${by + 1.2}" width="${s * 3 - 2.4}" height="${s * 3 - 2.4}" rx="6" fill="${cores[b]}" opacity=".2"/>`;
    }
    for (let i = 0; i < 81; i++){
      const d = +g[i], r = (i / 9) | 0, c = i % 9, cx = x0 + c * s + s / 2, cy = y0 + r * s + s / 2;
      if (!d){ casas += `<rect x="${cx - 7.4}" y="${cy - 7.4}" width="14.8" height="14.8" rx="3.5" fill="#0b0d11" opacity=".45"/>`; continue; }
      casas += `<circle cx="${cx}" cy="${cy}" r="7.6" fill="${cores[d - 1]}"/><text x="${cx}" y="${cy + 3.6}" text-anchor="middle" ${DISP} font-size="10.5" fill="#1c1838">${d}</text>`;
    }
    const sel = [x0 + 2 * s, y0 + 4 * s];
    const solto = (x, y, d, r, t) => `<text x="${x}" y="${y}" text-anchor="middle" ${DISP} font-size="${t}" fill="${cores[d - 1]}" transform="rotate(${r} ${x} ${y})">${d}</text>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#1c1838"/>
      <circle cx="40" cy="30" r="90" fill="#ff6ad5" opacity=".14"/><circle cx="300" cy="40" r="80" fill="#4cc9f0" opacity=".13"/><circle cx="160" cy="220" r="100" fill="#ffd23f" opacity=".1"/>
      ${solto(36, 70, 7, -14, 42)}${solto(44, 150, 3, 10, 34)}${solto(284, 76, 1, 12, 40)}${solto(278, 160, 9, -8, 36)}
      <rect x="${x0 - 5}" y="${y0 - 5}" width="${lado + 10}" height="${lado + 10}" rx="12" fill="#0e0c20" stroke="#ffffff22"/>
      ${caixas}${casas}
      <rect x="${sel[0] + 1}" y="${sel[1] + 1}" width="${s - 2}" height="${s - 2}" rx="4" fill="#e9b75f" opacity=".35" stroke="#f5d18f" stroke-width="2"/></svg>`;
  },
  pecaporpeca: () => {
    // Peça de quebra-cabeça com encaixe para fora em cima/direita (s = lado)
    const s = 40, k = s * .28;
    const pd = `M0 0H${s * .36}c-4 ${-k} ${s * .28 + 4} ${-k} ${s * .28} 0H${s}V${s * .36}c${k} -4 ${k} ${s * .28 + 4} 0 ${s * .28}V${s}H0z`;
    const cena = `<rect width="180" height="120" fill="url(#pppCeu)"/>
      <circle cx="98" cy="78" r="30" fill="url(#pppSol)"/>
      <path d="M0 80h180v40H0z" fill="url(#pppMar)"/>
      ${[86, 92, 99, 106, 113].map((y, i) => `<rect x="${78 - i * 2}" y="${y}" width="${40 + i * 4}" height="2" fill="#ffd98a" opacity="${.8 - i * .12}"/>`).join('')}
      <path d="M0 80l22-16 18 10 16-12 20 18z" fill="#3a1150"/><path d="M180 80l-26-20-18 12-12-6-20 14z" fill="#4a1660"/>
      <path d="M150 120q8-30-4-58" stroke="#160428" stroke-width="5" fill="none"/>
      ${[-70, -30, 10, 50, 100, 140].map(a => `<path d="M146 62q22-12 34 8q-18-6-34-4z" fill="#160428" transform="rotate(${a} 146 62)"/>`).join('')}
      ${[[30, 30], [52, 22], [120, 34]].map(([x, y]) => `<path d="M${x - 5} ${y - 2}q3-2 5 1q2-3 5-1" stroke="#2a0a3a" stroke-width="1.4" fill="none"/>`).join('')}`;
    const grade = [];
    for (let c = 1; c < 4; c++){ const x = c * 45; grade.push(`M${x} 0V${24}c-7 0-7 12 0 12V60c7 0 7 12 0 12V120`); }
    for (let r = 1; r < 3; r++){ const y = r * 40; grade.push(`M0 ${y}H${18}c0 7 12 7 12 0H${63}c0-7 12-7 12 0H${108}c0 7 12 7 12 0H${153}c0-7 12-7 12 0H180`); }
    return `<svg viewBox="0 0 320 200"><defs>
      <linearGradient id="pppCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b0f5c"/><stop offset=".45" stop-color="#c2386b"/><stop offset=".8" stop-color="#ff8a45"/><stop offset="1" stop-color="#ffd166"/></linearGradient>
      <radialGradient id="pppSol"><stop offset="0" stop-color="#fff6c2"/><stop offset=".7" stop-color="#ffc04d"/><stop offset="1" stop-color="#ff6f61"/></radialGradient>
      <linearGradient id="pppMar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a45"/><stop offset=".5" stop-color="#8a2a7a"/><stop offset="1" stop-color="#2a0f4a"/></linearGradient>
      <clipPath id="pppCorte"><path d="M0 0H180V120H0z M135 40v40h45v-40z" clip-rule="evenodd"/></clipPath>      </defs>
      <rect width="320" height="200" fill="#241446"/>
      <circle cx="70" cy="40" r="90" fill="#ff6fb5" opacity=".14"/><circle cx="280" cy="170" r="100" fill="#5ad2e6" opacity=".12"/>
      ${[[262, 34, '#ffd166', 18], [292, 64, '#7ee0c3', -12], [246, 176, '#ff6fb5', 30], [20, 176, '#5ad2e6', -20]].map(([x, y, c, a]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(.55) translate(-20 -20)"><path d="${pd}" fill="${c}"/></g>`).join('')}
      <g transform="translate(36 40)">
        <rect x="-6" y="-6" width="192" height="132" rx="9" fill="#120a26" stroke="#ff8fd8" stroke-width="2.5"/>
        <g clip-path="url(#pppCorte)">${cena}<path d="${grade.join('')}" stroke="#000" stroke-opacity=".35" stroke-width="1.4" fill="none"/></g>
        <rect x="135" y="40" width="45" height="40" fill="#140b2a" stroke="#ff8fd8" stroke-opacity=".5" stroke-dasharray="3 3"/>
      </g>
      <g transform="translate(236 92) rotate(14)">
        <path d="M-20 -18h40v40h-40z" fill="#000" opacity=".35" transform="translate(4 7)"/>
        <g transform="translate(-22.5 -20)"><svg x="0" y="0" width="45" height="40" viewBox="135 40 45 40" overflow="hidden">${cena}</svg>
        <rect width="45" height="40" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/></g>
      </g>
      <path d="M214 126q-20 16-46 4" stroke="#ffd166" stroke-width="2.5" stroke-dasharray="4 5" fill="none" stroke-linecap="round"/>
      <path d="M170 124l-4 8 9 0z" fill="#ffd166"/></svg>`;
  },
  docinhos: () => {
    const C = [['#ff4d6a', '#ffc1cb', '#a8102f'], ['#ff9a2e', '#ffe0b0', '#b75200'], ['#ffd83a', '#fff6c2', '#b98a00'],
      ['#45d27a', '#c6f7d6', '#167a3b'], ['#3fa5ff', '#c4e5ff', '#11549f'], ['#b06cff', '#e6d2ff', '#5e22b0']];
    const shape = [
      'M0 15C-23 0-13-19 0-8 13-19 23 0 0 15z',
      'M-14 0a14 14 0 1 0 28 0a14 14 0 1 0-28 0z',
      'M0-16l4.8 9.6 10.6 1.5-7.7 7.5 1.8 10.5L0 8.1l-9.5 5 1.8-10.5-7.7-7.5 10.6-1.5z',
      'M-13-7a6 6 0 0 1 6-6h14a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6h-14a6 6 0 0 1-6-6z',
      'M0-16C5-9 12-4 12 4a12 12 0 0 1-24 0c0-8 7-13 12-20z',
      'M0-15L13-7.5V7.5L0 15L-13 7.5V-7.5z',
    ];
    const grid = [[0, 1, 2, 3, 4, 5, 0, 1], [2, 4, 4, 4, 1, 3, 5, 2], [5, 0, 3, 2, 0, 1, 4, 3], [1, 3, 5, 0, 2, 4, 2, 0], [4, 2, 1, 5, 3, 0, 1, 5]];
    let g = '';
    grid.forEach((row, r) => row.forEach((t, c) => {
      const x = 27 + c * 38, y = 24 + r * 38, [b, h, d] = C[t];
      const hit = r === 1 && c >= 1 && c <= 3;
      g += `<rect x="${x - 17}" y="${y - 17}" width="34" height="34" rx="7" fill="#fff" opacity="${hit ? .16 : (r + c) % 2 ? .04 : .08}"/>`;
      g += `<g transform="translate(${x} ${y + 2})"><path d="${shape[t]}" fill="#000" opacity=".3"/></g>`;
      g += `<g transform="translate(${x} ${y})"><path d="${shape[t]}" fill="${b}" stroke="${d}" stroke-width="1.5"/>`;
      if (r === 3 && c === 5) g += `<path d="M-14-6h28M-14 0h28M-14 6h28" stroke="#fff" stroke-width="3" opacity=".85"/>`;
      g += `<ellipse cx="-4" cy="-6" rx="4.5" ry="2.2" fill="${h}" opacity=".8" transform="rotate(-30 -4 -6)"/></g>`;
    }));
    const conf = [[0, 0, '#ff4d6a'], [6, -4, '#ffd83a'], [-6, 5, '#3fa5ff'], [5, 7, '#45d27a'], [-5, -7, '#b06cff']]
      .map(([x, y, f], i) => `<rect x="${x - 3}" y="${y - 1.2}" width="6" height="2.4" rx="1.2" fill="${f}" transform="rotate(${i * 47} ${x} ${y})"/>`).join('');
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#3a1530"/>
      <circle cx="160" cy="100" r="150" fill="#ff9fb0" opacity=".07"/>${g}
      <g transform="translate(255 176)"><circle r="17" fill="#000" opacity=".3" cy="2"/><circle r="17" fill="#5a3019" stroke="#2e160a" stroke-width="1.5"/>${conf}</g>
      <path d="M30 62 Q96 54 160 62" stroke="#f5d18f" stroke-width="2.5" fill="none" stroke-dasharray="4 5" stroke-linecap="round" opacity=".8"/></svg>`;
  },
  esquadrao: () => {
    let st = '';
    for (let i = 0; i < 46; i++) st += `<circle cx="${(i * 73) % 320}" cy="${(i * 41 + i * i) % 200}" r="${i % 5 ? .8 : 1.4}" fill="#fff" opacity="${.35 + (i % 4) * .15}"/>`;
    const foe = (x, y, s, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
      <path d="M-12 -4 L-50 -16 L-56 6 L-12 8Z M12 -4 L50 -16 L56 6 L12 8Z" fill="#4b5160" stroke="#9aa3b5" stroke-width="2" stroke-linejoin="round"/>
      <circle r="15" fill="#2f343f" stroke="#8c95a8" stroke-width="2"/><circle r="8" fill="#0c0e13"/><circle r="3" fill="#ff4040"/></g>`;
    return `<svg viewBox="0 0 320 200"><defs><radialGradient id="eeSt" cx=".35" cy=".35"><stop offset="0" stop-color="#c3c8d2"/><stop offset=".7" stop-color="#6b717d"/><stop offset="1" stop-color="#2c3039"/></radialGradient>
      <radialGradient id="eeEn"><stop offset="0" stop-color="#e6fbff"/><stop offset=".4" stop-color="#6cd4ff" stop-opacity=".6"/><stop offset="1" stop-color="#6cd4ff" stop-opacity="0"/></radialGradient></defs>
      <rect width="320" height="200" fill="#060a1c"/><circle cx="70" cy="150" r="120" fill="#7a3caa" opacity=".12"/>${st}
      <circle cx="248" cy="56" r="44" fill="url(#eeSt)"/><path d="M204 58 Q248 66 292 58" stroke="#20232b" stroke-width="2" fill="none"/>
      <circle cx="232" cy="40" r="11" fill="#3a3e48" stroke="#b8bec8" stroke-opacity=".6"/>
      ${foe(140, 62, .55, -10)}${foe(200, 112, .32, 14)}
      <path d="M150 74 L118 120" stroke="#5dff7a" stroke-width="3" stroke-linecap="round" opacity=".9"/>
      <path d="M86 150 L128 72 M234 150 L150 76" stroke="#ff4a3a" stroke-width="3.5" stroke-linecap="round" opacity=".85"/>
      <g transform="translate(160 158) scale(1.1)">
        <circle cx="-9" cy="9" r="20" fill="url(#eeEn)"/><circle cx="9" cy="9" r="20" fill="url(#eeEn)"/>
        <path d="M-12 0 L-70 8 L-72 14 L-12 12Z M12 0 L70 8 L72 14 L12 12Z" fill="#d7dbe2" stroke="#7d8592"/>
        <path d="M-46 5 L-60 7 L-61 11.5 L-46 10.6Z M46 5 L60 7 L61 11.5 L46 10.6Z" fill="#e8743b"/>
        <rect x="-77" y="-8" width="5" height="24" fill="#8b93a1"/><rect x="72" y="-8" width="5" height="24" fill="#8b93a1"/>
        <path d="M-3 -8 L0 -34 L3 -8Z" fill="#c9ced6"/><ellipse cy="3" rx="17" ry="13" fill="#e3e6eb" stroke="#7d8592"/>
        <ellipse cy="-5" rx="9" ry="6" fill="#26364a"/><circle cx="-9" cy="9" r="4.5" fill="#bff0ff"/><circle cx="9" cy="9" r="4.5" fill="#bff0ff"/></g></svg>`;
  },
  meubichinho: () => {
    const bar = (y, w, c, lbl) => `<g transform="translate(222 ${y})"><text x="0" y="-4" font-family="Manrope,sans-serif" font-weight="700" font-size="9" fill="#cdd5e1">${lbl}</text>
      <rect y="0" width="76" height="8" rx="4" fill="#00000055"/><rect y="0" width="${w}" height="8" rx="4" fill="${c}"/></g>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#25304a"/>
      <rect y="132" width="320" height="68" fill="#3a2d22"/><rect y="132" width="320" height="4" fill="#00000040"/>
      <g transform="translate(26 22)"><rect width="66" height="50" rx="8" fill="#7cc6ff" stroke="#5b4a3a" stroke-width="5"/><circle cx="48" cy="16" r="9" fill="#ffd166"/>
        <path d="M33 0V50M0 25H66" stroke="#5b4a3a" stroke-width="4"/></g>
      <ellipse cx="120" cy="178" rx="78" ry="12" fill="#e9b75f" opacity=".18"/>
      <ellipse cx="120" cy="180" rx="50" ry="6" fill="#000" opacity=".3"/>
      <path d="M86 110 L80 70 L108 92Z M154 110 L160 70 L132 92Z" fill="#e08a1e"/>
      <path d="M90 104 L86 82 L102 95Z M150 104 L154 82 L138 95Z" fill="#ff7f8e" opacity=".55"/>
      <ellipse cx="96" cy="177" rx="14" ry="6" fill="#e08a1e"/><ellipse cx="144" cy="177" rx="14" ry="6" fill="#e08a1e"/>
      <ellipse cx="120" cy="134" rx="56" ry="46" fill="#ffb347"/><ellipse cx="120" cy="152" rx="30" ry="20" fill="#fff" opacity=".18"/>
      <path d="M93 128 q8 -11 16 0 M131 128 q8 -11 16 0" stroke="#1d1a24" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <ellipse cx="90" cy="142" rx="8" ry="4.5" fill="#ff7f8e" opacity=".7"/><ellipse cx="150" cy="142" rx="8" ry="4.5" fill="#ff7f8e" opacity=".7"/>
      <path d="M109 145 q11 15 22 0Z" fill="#5a1f2b"/>
      <path d="M176 70 c0 -8 -12 -10 -12 -1 c0 7 12 13 12 13 s12 -6 12 -13 c0 -9 -12 -7 -12 1Z" fill="#ff8fb8"/>
      <path d="M196 48 c0 -5 -8 -6 -8 -1 c0 4 8 8 8 8 s8 -4 8 -8 c0 -5 -8 -4 -8 1Z" fill="#ff8fb8" opacity=".7"/>
      <rect x="212" y="40" width="96" height="90" rx="12" fill="#00000033"/>
      ${bar(62, 62, '#8fe0a8', 'Fome')}${bar(88, 70, '#8fe0a8', 'Alegria')}${bar(114, 34, '#e9b75f', 'Energia')}
      <path d="M258 178q-3-6 4-7q-1-6 6-7q1-4 6-3q-3 3 0 4q6 1 4 6q6 1 4 7Z" fill="#7a5232"/></svg>`;
  },
  estudioglamour: () => {
    const st = (x, y, r, f) => `<path d="M${x} ${y-r}L${x+r*.28} ${y-r*.28}L${x+r} ${y}L${x+r*.28} ${y+r*.28}L${x} ${y+r}L${x-r*.28} ${y+r*.28}L${x-r} ${y}L${x-r*.28} ${y-r*.28}Z" fill="${f}"/>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="egc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ccf"/><stop offset="1" stop-color="#b996ff"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#egc)"/>
      <circle cx="40" cy="40" r="26" fill="#fff" opacity=".18"/><circle cx="290" cy="170" r="40" fill="#fff" opacity=".14"/>
      <ellipse cx="120" cy="104" rx="88" ry="96" fill="#fff" opacity=".28"/><ellipse cx="120" cy="104" rx="80" ry="88" fill="#ffe0ef" stroke="#fff" stroke-width="5"/>
      <path d="M74 112 Q68 52 120 40 Q172 52 166 112 L172 196 L68 196Z" fill="#8a4fd8"/>
      <path d="M112 136 L128 136 L130 170 L110 170Z" fill="#f1c09c"/>
      <path d="M70 200 Q72 168 120 162 Q168 168 170 200Z" fill="#ff4f9a"/>
      <path d="M84 102 C84 66 102 56 120 56 C138 56 156 66 156 102 C156 132 140 150 120 150 C100 150 84 132 84 102Z" fill="#f1c09c"/>
      <path d="M80 110 C76 58 100 44 120 44 C142 44 166 58 162 110 C158 90 150 80 140 76 C124 90 100 96 82 102Z" fill="#a066ec"/>
      <ellipse cx="104" cy="96" rx="12" ry="7" fill="#c09aff" opacity=".8"/><ellipse cx="136" cy="96" rx="12" ry="7" fill="#c09aff" opacity=".8"/>
      <ellipse cx="104" cy="104" rx="8" ry="10" fill="#fff"/><ellipse cx="136" cy="104" rx="8" ry="10" fill="#fff"/>
      <circle cx="104" cy="106" r="6" fill="#3f86d8"/><circle cx="136" cy="106" r="6" fill="#3f86d8"/><circle cx="104" cy="106" r="3" fill="#1a1020"/><circle cx="136" cy="106" r="3" fill="#1a1020"/>
      <circle cx="106" cy="103" r="2" fill="#fff"/><circle cx="138" cy="103" r="2" fill="#fff"/>
      <ellipse cx="96" cy="122" rx="8" ry="5" fill="#ff8fae" opacity=".7"/><ellipse cx="144" cy="122" rx="8" ry="5" fill="#ff8fae" opacity=".7"/>
      <path d="M110 128 Q120 140 130 128 Q120 132 110 128Z" fill="#ff3d8b"/>
      <path d="M100 52 L106 34 L114 46 L120 28 L126 46 L134 34 L140 52 Q120 46 100 52Z" fill="#f2c94c"/><circle cx="120" cy="42" r="3.5" fill="#ff4f9a"/>
      <g transform="translate(218 52) rotate(-20)"><rect x="-9" y="10" width="18" height="34" rx="3" fill="#2c2232"/><rect x="-7" y="-4" width="14" height="16" rx="2" fill="#f0c860"/><path d="M-6 -4 L-6 -20 L6 -12 L6 -4Z" fill="#ff3d8b"/></g>
      <g transform="translate(268 92)"><path d="M0 -26 Q0 -34 7 -32" stroke="#fff" stroke-width="3" fill="none"/><path d="M0 -26 L-34 -6 L34 -6Z" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
        <path d="M-10 -6 L10 -6 L8 6 L22 52 L-22 52 L-8 6Z" fill="#ff7eb9"/><circle cx="-8" cy="26" r="3" fill="#fff" opacity=".7"/><circle cx="6" cy="38" r="3" fill="#fff" opacity=".7"/><circle cx="2" cy="16" r="3" fill="#fff" opacity=".7"/></g>
      <g transform="translate(246 160)"><circle r="16" fill="#fff"/><circle r="11" fill="#ffd166"/><circle cx="-5" cy="-3" r="4" fill="#ff8fae"/><circle cx="4" cy="2" r="4" fill="#c09aff"/></g>
      ${st(196, 30, 9, '#fff')}${st(300, 40, 6, '#fff')}${st(36, 170, 8, '#fff')}${st(196, 176, 5, '#fff')}${st(28, 96, 5, '#fff')}</svg>`;
  },
  jantardasamigas: () => {
    const h = (x, y, s, f) => `<path d="M${x} ${y + s * .9}C${x - s * 1.6} ${y - s * .1} ${x - s * .9} ${y - s * 1.3} ${x} ${y - s * .45}C${x + s * .9} ${y - s * 1.3} ${x + s * 1.6} ${y - s * .1} ${x} ${y + s * .9}Z" fill="${f}"/>`;
    const lamp = Array.from({ length: 13 }, (_, i) => { const x = 12 + i * 25, y = 14 + Math.sin(((x % 100) / 100) * Math.PI) * 10; return `<circle cx="${x}" cy="${y + 4}" r="7" fill="#fff6c8" opacity=".35"/><ellipse cx="${x}" cy="${y + 4}" rx="3" ry="4" fill="${['#ffe17a', '#ff86c2', '#a6d8ff', '#94ebcb', '#c6a4ff'][i % 5]}"/>`; }).join('');
    const amiga = (x, pele, cab, roupa) => `<g transform="translate(${x} 0)"><path d="M-30 150 Q0 132 30 150 L30 170 L-30 170Z" fill="${roupa}"/><rect x="-6" y="118" width="12" height="20" rx="5" fill="${pele}"/>
      <path d="M-30 96 Q-34 50 0 46 Q34 50 30 96 L34 140 L-34 140Z" fill="${cab}"/><ellipse cx="0" cy="96" rx="25" ry="27" fill="${pele}"/>
      <path d="M-27 96 C-30 62 -12 56 0 56 C16 56 30 64 27 96 C24 80 18 72 10 68 C0 78 -14 84 -26 88Z" fill="${cab}"/>
      <path d="M-15 98 q5 -6 10 0 M5 98 q5 -6 10 0" stroke="#2a1620" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <ellipse cx="-17" cy="108" rx="5" ry="3" fill="#ff8fae" opacity=".7"/><ellipse cx="17" cy="108" rx="5" ry="3" fill="#ff8fae" opacity=".7"/><path d="M-7 112 Q0 120 7 112Z" fill="#c2185b"/></g>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="jaC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd3ec"/><stop offset="1" stop-color="#d9b8ff"/></linearGradient>
      <linearGradient id="jaT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffafc"/><stop offset="1" stop-color="#ffc6e2"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#jaC)"/>${Array.from({ length: 12 }, (_, i) => `<rect x="${i * 28}" width="13" height="200" fill="#fff" opacity=".15"/>`).join('')}
      <path d="M0 10 Q50 32 100 12 Q150 32 200 12 Q250 32 300 12 Q320 20 330 14" stroke="#8a4a7a" stroke-width="1.2" fill="none"/>${lamp}
      ${amiga(62, '#f1c09c', '#5a3825', '#ff4f9a')}${amiga(258, '#a96f48', '#2b1d1f', '#8a55d8')}
      <g transform="translate(160 0)"><path d="M-36 156 Q0 136 36 156 L36 180 L-36 180Z" fill="#c6a4ff"/><circle cx="-34" cy="70" r="12" fill="#e8c27a"/><circle cx="34" cy="70" r="12" fill="#e8c27a"/>
        <path d="M-30 98 Q-34 46 0 42 Q34 46 30 98Z" fill="#e8c27a"/><rect x="-7" y="120" width="14" height="22" rx="5" fill="#f9d3b8"/><ellipse cx="0" cy="96" rx="28" ry="30" fill="#f9d3b8"/>
        <path d="M-30 96 C-32 60 -14 52 0 52 C14 52 32 60 30 96 C26 74 14 66 0 66 C-14 66 -26 74 -30 96Z" fill="#e8c27a"/>
        <path d="M-16 34 L-12 18 L-5 28 L0 12 L5 28 L12 18 L16 34 Q0 29 -16 34Z" fill="#f2c94c" stroke="#d9a62e" stroke-width="1.2"/>
        <ellipse cx="-11" cy="98" rx="6.5" ry="8" fill="#fff"/><ellipse cx="11" cy="98" rx="6.5" ry="8" fill="#fff"/><circle cx="-11" cy="100" r="5" fill="#3f86d8"/><circle cx="11" cy="100" r="5" fill="#3f86d8"/>
        <circle cx="-9" cy="97" r="1.8" fill="#fff"/><circle cx="13" cy="97" r="1.8" fill="#fff"/><ellipse cx="-20" cy="112" rx="6" ry="3.5" fill="#ff8fae" opacity=".7"/><ellipse cx="20" cy="112" rx="6" ry="3.5" fill="#ff8fae" opacity=".7"/>
        <path d="M-7 115 Q0 123 7 115Z" fill="#ff3d8b"/></g>
      <rect y="150" width="320" height="50" fill="url(#jaT)"/><rect y="148" width="320" height="5" fill="#fff"/>
      ${Array.from({ length: 16 }, (_, i) => `<circle cx="${i * 20 + 10}" cy="200" r="8" fill="#ffb8da" opacity=".8"/>`).join('')}
      <ellipse cx="62" cy="168" rx="30" ry="7" fill="#fff" stroke="#f3c6dc" stroke-width="1.5"/>
      <g transform="translate(62 162)"><path d="M-14 -2 L14 -2 L10 10 L-10 10Z" fill="#ff9ccf"/><path d="M-16 -2 Q-18 -14 -6 -16 Q-4 -26 6 -22 Q16 -20 14 -12 Q20 -6 16 0Z" fill="#ff8fbf"/><circle cx="2" cy="-26" r="4" fill="#e8304a"/></g>
      <ellipse cx="258" cy="170" rx="32" ry="7" fill="#fff" stroke="#f3c6dc" stroke-width="1.5"/>
      <g transform="translate(258 164)"><ellipse cx="0" cy="2" rx="22" ry="6" fill="#c98c4a"/><ellipse cx="0" cy="-3" rx="22" ry="6" fill="#e8b06a"/><ellipse cx="0" cy="-8" rx="22" ry="6" fill="#f0c070"/><path d="M-16 -9 Q0 -16 16 -9 L14 -4 Q8 2 4 -5 Q-2 1 -6 -5 Q-10 1 -14 -4Z" fill="#f0b33c"/></g>
      <g transform="translate(160 186) scale(.85)"><path d="M-12 -30 L12 -30 L8 10 L-8 10Z" fill="#ffa6c9"/><circle cx="-6" cy="-32" r="6" fill="#fff"/><circle cx="4" cy="-35" r="7" fill="#fff"/><circle cx="0" cy="-42" r="3.5" fill="#e8304a"/><path d="M4 -34 L14 -52" stroke="#ff4f9a" stroke-width="3" stroke-linecap="round"/><path d="M-14 -30 L14 -30 L9 12 L-9 12Z" fill="#fff" opacity=".25" stroke="#e6f4ff" stroke-width="1.5"/></g>
      <g><rect x="110" y="130" width="7" height="24" rx="2" fill="#fff6e8"/><path d="M113.5 120 q5 7 0 11 q-5 -4 0 -11Z" fill="#ffcf6a"/><rect x="203" y="130" width="7" height="24" rx="2" fill="#fff6e8"/><path d="M206.5 120 q5 7 0 11 q-5 -4 0 -11Z" fill="#ffcf6a"/></g>
      ${h(24, 60, 7, '#ff86c2')}${h(298, 70, 6, '#fff')}${h(110, 40, 4, '#fff')}${h(220, 44, 5, '#ff86c2')}</svg>`;
  },
  fatiatropical: () => {
    let leaf = '';
    for (let i = 1; i < 12; i++){
      const x = i * 12, y = -i * 1.6 + i * i * .22, l = 26 * Math.sin(Math.PI * i / 12) + 6;
      leaf += `<path d="M${x} ${y} q${l*.4} ${-l*.5} ${l*.5} ${-l*.95} M${x} ${y} q${l*.4} ${l*.5} ${l*.5} ${l*.95}"/>`;
    }
    const drops = [[70,70,5],[58,96,3.5],[196,84,4],[210,64,2.5],[92,176,3],[180,170,4.5],[214,150,3]].map(([x,y,r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ff3b50"/>`).join('');
    const seeds = (y) => [-30,-14,2,18,32].map((x, i) => `<ellipse cx="${x}" cy="${y + (i % 2 ? 3 : -3)}" rx="2.6" ry="1.6" fill="#1b1b1b"/>`).join('');
    return `<svg viewBox="0 0 320 200"><defs>
      <linearGradient id="ftBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#174640"/><stop offset="1" stop-color="#08201c"/></linearGradient>
      <radialGradient id="ftOr" cx=".35" cy=".35"><stop offset="0" stop-color="#ffc76a"/><stop offset="1" stop-color="#e2680a"/></radialGradient>
      <radialGradient id="ftWm" cx=".35" cy=".35"><stop offset="0" stop-color="#55b85a"/><stop offset="1" stop-color="#1d5a20"/></radialGradient>
      <radialGradient id="ftSt" cx=".4" cy=".4"><stop offset="0" stop-color="#fff6b0"/><stop offset="1" stop-color="#eea300"/></radialGradient></defs>
      <rect width="320" height="200" fill="url(#ftBg)"/>
      <ellipse cx="160" cy="100" rx="150" ry="90" fill="#ffd68c" opacity=".06"/>
      <g transform="translate(-8 26) rotate(12)" stroke="#03160f" stroke-opacity=".7" stroke-linecap="round" stroke-width="3.5" fill="none"><path d="M0 0 Q70 -22 140 14"/>${leaf}</g>
      <circle cx="96" cy="150" r="22" fill="#ff3b50" opacity=".22"/><circle cx="120" cy="164" r="12" fill="#ff3b50" opacity=".18"/>
      <g transform="translate(112 92) rotate(-26)"><path d="M-56 0A56 56 0 0 1 56 0Z" fill="url(#ftWm)"/>
        <path d="M-56 0A56 17 0 0 0 56 0Z" fill="#d8f0c0"/><path d="M-48 0A48 13 0 0 0 48 0Z" fill="#ff4d5e"/>${seeds(4)}</g>
      <g transform="translate(140 138) rotate(-26)"><path d="M-56 0A56 56 0 0 0 56 0Z" fill="url(#ftWm)"/>
        <ellipse rx="56" ry="17" fill="#d8f0c0"/><ellipse rx="48" ry="13" fill="#ff4d5e"/>${seeds(0)}</g>
      <g transform="translate(258 62)"><circle r="30" fill="url(#ftOr)"/><ellipse cx="6" cy="-30" rx="9" ry="3.5" fill="#3f8a2a" transform="rotate(-20 6 -30)"/>
        <ellipse cx="-10" cy="-12" rx="8" ry="4" fill="#fff" opacity=".3" transform="rotate(-35 -10 -12)"/></g>
      <g transform="translate(262 148) rotate(14)"><path d="M0 -26 L7.6 -10.5 L24.7 -8 L12.3 4 L15.3 21 L0 13 L-15.3 21 L-12.3 4 L-24.7 -8 L-7.6 -10.5Z" fill="url(#ftSt)" stroke="#f5b800" stroke-width="4" stroke-linejoin="round"/></g>
      ${drops}
      <path d="M22 186 Q160 120 304 18 Q172 136 22 186Z" fill="#f5d18f" opacity=".35"/>
      <path d="M30 182 Q165 124 300 22 Q170 132 30 182Z" fill="#fff4d6"/></svg>`;
  },
  olhodeaguia: () => {
    let win = '', tij = '';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++){
      const lit = (r * 7 + c * 3) % 5 !== 0;
      win += `<rect x="${22 + c * 48}" y="${40 + r * 42}" width="32" height="25" fill="${lit ? ['#ffd27a', '#8fd8d2', '#ffb067'][(r + c) % 3] : '#1c2743'}" stroke="#f3e2c0" stroke-width="2"/>`;
    }
    for (let y = 0; y < 18; y++) for (let x = 0; x < 9; x++) if ((x * 5 + y * 3) % 4) tij += `<rect x="${112 + x * 20 + (y % 2) * 10}" y="${24 + y * 9}" width="18" height="7" fill="#fff" opacity="${.04 + ((x + y) % 3) * .05}"/>`;
    const cap = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${-s} ${s})"><path d="M-5 -16H-1V0H-5ZM1 -16H5V0H1Z" fill="#474c55"/><rect x="-6.5" y="-31" width="13" height="17" rx="4" fill="#4a5462"/><rect x="-5.5" y="-29.5" width="11" height="12" rx="2.5" fill="#8e1c2a"/><path d="M-4 -22h3v4h-3zM1 -22h3v4h-3z" fill="#5d0f1a"/>
      <circle cx="0" cy="-36" r="4.8" fill="#14171c"/><rect x="-1.9" y="-37.4" width="6" height="2" rx="1" fill="#d9a47c"/><ellipse cx="-.6" cy="-40.4" rx="5.8" ry="2.1" fill="#e01e37" transform="rotate(-9 0 -40)"/><path d="M0 -28L9 -26.6" stroke="#4a5462" stroke-width="3.2" stroke-linecap="round"/><rect x="1" y="-29.6" width="23" height="2.6" fill="#0b0c0f"/><rect x="6" y="-28" width="3" height="5" fill="#0b0c0f"/></g>`;
    const hos = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke-linecap="round"><path d="M-5 -16H-1V0H-5ZM1 -16H5V0H1Z" fill="#e2dccd"/><rect x="-6" y="-31" width="12" height="16" rx="4" fill="#1d62d8"/>
      <path d="M-5 -29L-9 -41M5 -29L9 -41" stroke="#1d62d8" stroke-width="3.2"/><circle cx="-9" cy="-42" r="1.9" fill="#d9a47c"/><circle cx="9" cy="-42" r="1.9" fill="#d9a47c"/><circle cx="0" cy="-36" r="4.7" fill="#d9a47c"/><path d="M-4.9 -36.2A4.9 4.9 0 0 1 4.9 -36.2Z" fill="#b4481e"/></g>`;
    return `<svg viewBox="0 0 320 200"><defs>
      <linearGradient id="oaSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#33298a"/><stop offset=".6" stop-color="#e8705c"/><stop offset="1" stop-color="#ffb27a"/></linearGradient>
      <linearGradient id="oaWin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd76a"/><stop offset="1" stop-color="#d99a2b"/></linearGradient>
      <linearGradient id="oaTij" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0532c"/><stop offset="1" stop-color="#a02c1c"/></linearGradient>
      <radialGradient id="oaVig" cx=".5" cy=".5" r=".5"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></radialGradient>
      <clipPath id="oaClip"><circle cx="196" cy="104" r="74"/></clipPath></defs>
      <rect width="320" height="200" fill="url(#oaSky)"/><circle cx="30" cy="20" r="13" fill="#ffe2a0"/>
      <rect x="8" y="28" width="304" height="172" fill="#8e2c1c"/><rect x="4" y="23" width="312" height="6" fill="#f3e2c0"/>${win}
      <rect width="320" height="200" fill="#05060c" opacity=".58"/>
      <g clip-path="url(#oaClip)">
        <rect x="110" y="20" width="180" height="170" fill="url(#oaTij)"/>${tij}
        <rect x="126" y="50" width="144" height="96" fill="url(#oaWin)"/><rect x="184" y="62" width="34" height="24" fill="#fff"/><rect x="187" y="65" width="28" height="18" fill="#ff8a4c"/><rect x="187" y="75" width="28" height="8" fill="#17375e"/>
        <rect x="126" y="50" width="13" height="96" fill="#12a5ab"/><rect x="257" y="50" width="13" height="96" fill="#12a5ab"/><rect x="186" y="118" width="40" height="28" rx="4" fill="#d1495b"/>
        ${cap(236, 148, 2)}${hos(164, 148, 2)}
        <path d="M150 146L186 50H200L164 146Z" fill="#fff" opacity=".13"/><path d="M126 50H270V146H126Z" fill="none" stroke="#f3e2c0" stroke-width="5"/><rect x="118" y="146" width="160" height="8" fill="#fff4dc"/>
        <circle cx="196" cy="104" r="74" fill="url(#oaVig)"/>
        <path d="M122 104H270M196 30V178" stroke="#06080a" stroke-width="1.2"/><path d="M122 104H156M236 104H270M196 142V178" stroke="#06080a" stroke-width="5"/>
        ${[-28, -20, -12, 12, 20, 28].map(d => `<circle cx="${196 + d}" cy="104" r="1.6" fill="#06080a"/><circle cx="196" cy="${104 + d}" r="1.6" fill="#06080a"/>`).join('')}
        <circle cx="196" cy="104" r="2.2" fill="#ff2d2d"/>
      </g>
      <circle cx="196" cy="104" r="77" fill="none" stroke="#07090c" stroke-width="7"/><circle cx="196" cy="104" r="82" fill="none" stroke="#e9b75f" stroke-opacity=".75" stroke-width="1.8"/></svg>`;
  },
  chapaquente: () => {
    let tiles = '';
    for (let y = 0; y < 120; y += 22) tiles += `<path d="M0 ${y}H320" stroke="#fff" stroke-opacity=".05"/>` +
      Array.from({length: 9}, (_, i) => `<path d="M${i * 40 + (y / 22 % 2) * 20} ${y}v22" stroke="#fff" stroke-opacity=".05"/>`).join('');
    const seeds = [[-26,-30],[-10,-38],[8,-37],[24,-28],[-2,-26],[-18,-20],[16,-18]].map(([x,y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="1.7" fill="#fff1cc"/>`).join('');
    const fries = [-11,-6,-1,4,9,13,-14].map((x, i) => `<rect x="${x}" y="${-44 + (i % 3) * 4}" width="5" height="28" fill="#f5c842"/>`).join('');
    return `<svg viewBox="0 0 320 200"><defs>
      <linearGradient id="cqWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2f27"/><stop offset="1" stop-color="#2c1c18"/></linearGradient>
      <linearGradient id="cqCnt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d4b27"/><stop offset="1" stop-color="#4a2a16"/></linearGradient>
      <linearGradient id="cqTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7c46f"/><stop offset="1" stop-color="#c2772b"/></linearGradient>
      <linearGradient id="cqBot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1b862"/><stop offset="1" stop-color="#b56d27"/></linearGradient>
      <radialGradient id="cqGlow" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#ffbe6e" stop-opacity=".35"/><stop offset="1" stop-color="#ffbe6e" stop-opacity="0"/></radialGradient></defs>
      <rect width="320" height="200" fill="url(#cqWall)"/>${tiles}
      <rect width="320" height="200" fill="url(#cqGlow)"/>
      <rect y="150" width="320" height="50" fill="url(#cqCnt)"/><rect y="144" width="320" height="9" fill="#d69a5a"/><rect y="144" width="320" height="2" fill="#fff" fill-opacity=".25"/>
      <ellipse cx="160" cy="146" rx="84" ry="9" fill="#eef0f2"/>
      <g transform="translate(160 140)">
        <path d="M-62 0h124a8 8 0 0 1-8 10h-108a8 8 0 0 1-8-10z" fill="url(#cqBot)" transform="translate(0 -10)"/>
        <rect x="-60" y="-24" width="120" height="15" rx="7.5" fill="#5a2f19"/>
        <path d="M-66 -24h132v6h-24l-5 9-5-9h-62l-5 7-5-7h-26z" fill="#f7c531"/>
        <path d="M-64 -30q8 -5 16 0t16 0 16 0 16 0 16 0 16 0 16 0 16 0v6h-128z" fill="#62b83c"/>
        <rect x="-60" y="-38" width="58" height="9" rx="4.5" fill="#df3a2c"/><rect x="2" y="-38" width="58" height="9" rx="4.5" fill="#df3a2c"/>
        <path d="M-64 -38C-64 -96 64 -96 64 -38Z" fill="url(#cqTop)"/>
        <g transform="translate(0 -38)">${seeds}</g>
        <ellipse cx="-22" cy="-74" rx="16" ry="5" fill="#fff" opacity=".22" transform="rotate(-10 -22 -74)"/>
      </g>
      <g transform="translate(262 146)">${fries}
        <path d="M-19 -26h38l-5 26h-28z" fill="#d93a2b"/><path d="M-6 -12a6 6 0 0 1 12 0z" fill="#f7c531"/></g>
      <g transform="translate(58 146)"><path d="M3 -46l9 -18" stroke="#e74c3c" stroke-width="4" stroke-linecap="round"/>
        <path d="M-17 -44h34l-5 44h-24z" fill="#f4f2ee"/><path d="M-15.5 -28h31l-1.4 12h-28.2z" fill="#d93a2b"/><rect x="-19" y="-48" width="38" height="6" rx="3" fill="#dcd8d2"/></g>
      <g fill="#f5d18f"><circle cx="40" cy="40" r="11"/><circle cx="280" cy="52" r="9"/></g>
      <g ${DISP} text-anchor="middle" fill="#7a4a14"><text x="40" y="45" font-size="13">$</text><text x="280" y="56.5" font-size="11">$</text></g>
      <g fill="#e6e6eb" opacity=".22"><circle cx="130" cy="30" r="8"/><circle cx="142" cy="18" r="10"/><circle cx="180" cy="24" r="7"/></g></svg>`;
  },
  fazendaaurora: () => {
    const pe = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0q-11-1-11-12 10 0 11 12zM0 0q11-1 11-12-10 0-11 12z" fill="#6fc043"/><circle cy="-8" r="6" fill="#e2402f"/></g>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#8fd0ee"/><circle cx="60" cy="44" r="22" fill="#ffe27a"/><path d="M0 112q70-44 150-14t170-18v120H0z" fill="#7db84e"/><path d="M0 130q110-20 320 0v70H0z" fill="#6aa340"/>
      <path d="M190 78l46-38 46 38v60h-92z" fill="#c8402f"/><path d="M182 82l54-46 54 46" fill="none" stroke="#fff3dc" stroke-width="7"/><path d="M216 138V98h40v40z" fill="#fff3dc"/><path d="M216 98l40 40M256 98l-40 40" stroke="#c8402f" stroke-width="5"/><circle cx="236" cy="72" r="9" fill="#fff3dc"/>
      <path d="M0 154h190l26 46H0z" fill="#8a5c36"/><path d="M0 168h198M0 184h207" stroke="#6f4826" stroke-width="5"/>${[24, 64, 104, 144].map(x => pe(x, 166) + pe(x + 20, 186)).join('')}
      <g transform="translate(236 142) scale(1.35)"><path d="M8 24q-3-8-5-9 9-2 13 4 3-9 10-9 6 0 6 7-1 16-12 16-10 0-12-9z" fill="#fbf4e6"/><path d="M24 10q-2-4 1-5 1 2 2 0 2-1 2 2 3 0 2 4z" fill="#df3a2c"/><path d="M32 15l6 2-6 2z" fill="#f0a02c"/><circle cx="28" cy="14" r="1.4" fill="#222"/><path d="M18 33v5M23 33v5" stroke="#f0a02c" stroke-width="2"/></g>
      <g fill="#fff" opacity=".85"><circle cx="120" cy="40" r="11"/><circle cx="136" cy="34" r="14"/><circle cx="152" cy="41" r="10"/></g></svg>`;
  },
  bolinhadepapel: () => `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#8fa5b5"/><path d="M0 138h320v62H0z" fill="#4d5a68"/><path d="M0 132h320v7H0z" fill="#5f7383"/>
      <rect x="24" y="20" width="112" height="82" fill="#e8eef2"/><rect x="30" y="26" width="100" height="70" fill="#a9d4ee"/><path d="M30 96V66h18v12h16V50h20v28h14V60h18v20h14v16z" fill="#6c8fa8"/><path d="M78 26h4v70h-4z" fill="#e8eef2"/>
      <path d="M24 122h74v8H24z" fill="#e0cba8"/><path d="M30 130h62v46H30z" fill="#c9b08a"/><rect x="38" y="88" width="46" height="28" rx="3" fill="#1e2831"/><rect x="42" y="92" width="38" height="20" fill="#5fb8d8"/><path d="M58 116h6v6h-6z" fill="#1e2831"/>
      <ellipse cx="232" cy="184" rx="48" ry="9" fill="#000" opacity=".28"/><ellipse cx="232" cy="112" rx="44" ry="12" fill="#232a31"/>
      <path d="M188 112a44 12 0 0 0 88 0l-9 66a35 9 0 0 1-70 0z" fill="#7b8995"/><path d="M191 134a41 11 0 0 0 82 0M194 156a38 10 0 0 0 76 0M207 121l7 60M232 124v62M257 121l-7 60" fill="none" stroke="#56626e" stroke-width="2"/><ellipse cx="232" cy="112" rx="44" ry="12" fill="none" stroke="#b3bec7" stroke-width="4"/>
      <path d="M122 168Q150 24 210 58" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="1 11" stroke-linecap="round" opacity=".8"/>
      <g transform="translate(228 68)"><path d="M-9-21l16-3 13 11 1 17-13 15-18 1-13-13 1-17z" fill="#f3efe3"/><path d="M-9-21l8 14 21-6M-1-7l-21-3M-1-7l9 26M-1-7l22 11M-1-7l-9 27" fill="none" stroke="#b8b19f" stroke-width="2"/><path d="M-1-7l22 11-13 15z" fill="#cfc8b7"/><path d="M-9-21l16-3 13 11-21 6z" fill="#fffdf6"/></g></svg>`,
  supertrunfo: () => {
    const card = (x, y, rot, c1, c2, body) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-32" y="-52" width="64" height="104" rx="8" fill="#f6efdf" stroke="${c1}" stroke-width="4"/><rect x="-28" y="-48" width="56" height="54" rx="4" fill="${c2}"/>${body}${[40, 28, 46].map((w, i) => `<rect x="-24" y="${15 + i * 11}" width="48" height="6" rx="3" fill="#000" fill-opacity=".1"/><rect x="-24" y="${15 + i * 11}" width="${w}" height="6" rx="3" fill="${c1}"/>`).join('')}</g>`;
    const eyes = c => `<circle cx="-5" cy="-21" r="2" fill="${c}"/><circle cx="5" cy="-21" r="2" fill="${c}"/>`;
    const homem = `<path d="M-20 6q0-14 20-14t20 14z" fill="#8fb8e0"/><ellipse cy="-20" rx="13" ry="16" fill="#e8b98f"/><path d="M-13-14q13 8 26 0-1 18-13 18t-13-18z" fill="#6b4423"/>${eyes('#2b2420')}<path d="M-14-29v-13l7 6 7-9 7 9 7-6v13z" fill="#f2c14e"/>`;
    const anao = `<ellipse cy="-20" rx="15" ry="14" fill="#e6b08a"/><path d="M-16-18q16 10 32 0 2 20-16 24-18-4-16-24z" fill="#c9582a"/>${eyes('#2b2420')}<path d="M-16-25q0-16 16-16t16 16z" fill="#aab4bd"/><path d="M-15-27q-11-2-11-14 4 6 13 6zM15-27q11-2 11-14-4 6-13 6z" fill="#efe3c8"/>`;
    const elfo = `<path d="M-16 6q-6-46 16-46t16 46z" fill="#efe6c0"/><path d="M-11-22l-15-11q4 17 15 18zM11-22l15-11q-4 17-15 18z" fill="#f3dcc4"/><ellipse cy="-19" rx="12" ry="16" fill="#f3dcc4"/>${eyes('#1c8a5c')}<path d="M-12-28q12-6 24 0" fill="none" stroke="#f2c14e" stroke-width="3"/><path d="M-4-10q4 3 8 0" fill="none" stroke="#a8423a" stroke-width="2"/>`;
    const orc = `<path d="M-13-22l-13-5 5 13 8 2zM13-22l13-5-5 13-8 2z" fill="#7f9f4a"/><path d="M-15-24q0-14 15-14t15 14q0 22-8 26h-14q-8-4-8-26z" fill="#7f9f4a"/>${eyes('#ffd23f')}<path d="M-10-27l8 3M10-27l-8 3" stroke="#26331a" stroke-width="3"/><path d="M-9-6q9-4 18 0" stroke="#2a1a10" stroke-width="2" fill="none"/><path d="M-9-5l2-9 4 8zM9-5l-2-9-4 8z" fill="#fff5dc"/>`;
    return `<svg viewBox="0 0 320 200"><defs><radialGradient id="stG" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#5a3f8a"/><stop offset="1" stop-color="#171026"/></radialGradient></defs>
      <rect width="320" height="200" fill="url(#stG)"/>
      <g stroke="#f2c14e" stroke-opacity=".14" stroke-width="10"><path d="M160 110L20-20M160 110L110-20M160 110L210-20M160 110L300-20"/></g>
      ${card(62, 116, -15, '#2f6fb0', '#16324f', homem)}${card(128, 100, -5, '#b9772a', '#4a2a12', anao)}${card(194, 100, 5, '#2f9468', '#12402f', elfo)}${card(258, 116, 15, '#a83a33', '#431513', orc)}
      <path d="M160 152l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill="#f2c14e" stroke="#fff0b8"/></svg>`;
  },
  dueloarcano: () => {
    const carta = (x, y, rot, cor, fundo, corpo, atk, def) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-38" y="-54" width="76" height="108" rx="8" fill="${cor}"/><rect x="-34" y="-50" width="68" height="100" rx="6" fill="#0d0f16" fill-opacity=".55"/><rect x="-31" y="-40" width="62" height="50" rx="4" fill="${fundo}"/>${corpo}<rect x="-31" y="-49" width="44" height="6" rx="3" fill="#fff" fill-opacity=".8"/><rect x="-31" y="36" width="62" height="11" rx="3" fill="#000" fill-opacity=".55"/><text x="-26" y="44.5" font-family="monospace" font-size="9" font-weight="700" fill="#ffe7a8">${atk}</text><text x="26" y="44.5" text-anchor="end" font-family="monospace" font-size="9" fill="#fff" fill-opacity=".8">${def}</text><path d="M-28 22h20M-28 28h40" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/></g>`;
    const dragao = `<path d="M-6-14L-22-38l18 14 6-16 6 19z" fill="#ff6b3d" opacity=".9"/><path d="M-24 8q3-16 20-17l13-11q6-5 13-2l-3 5-6 1-6 12q5 9-5 12z" fill="#c8322a"/><circle cx="18" cy="-17" r="1.8" fill="#fff3b0"/>`;
    const espirito = `<path d="M-16 8q-2-36 16-38 18 2 16 38l-5-5-5 5-6-5-6 5-5-5z" fill="#9a8ab0"/><ellipse cx="-6" cy="-14" rx="3" ry="4" fill="#ff4a6a"/><ellipse cx="6" cy="-14" rx="3" ry="4" fill="#ff4a6a"/>`;
    return `<svg viewBox="0 0 320 200"><defs><radialGradient id="daG" cx=".5" cy=".55" r=".75"><stop offset="0" stop-color="#3a2470"/><stop offset="1" stop-color="#0d0820"/></radialGradient></defs>
      <rect width="320" height="200" fill="url(#daG)"/>
      <ellipse cx="160" cy="176" rx="150" ry="20" fill="#b08cff" fill-opacity=".12"/>
      <circle cx="160" cy="100" r="78" fill="none" stroke="#b08cff" stroke-opacity=".25" stroke-width="2" stroke-dasharray="4 6"/>
      <path d="M160 32l8 20 22 3-16 15 4 22-18-11-18 11 4-22-16-15 22-3z" fill="#b08cff" fill-opacity=".18"/>
      ${carta(92, 104, -12, '#ff6b3d', '#3a120a', dragao, 2200, 1500)}${carta(228, 104, 12, '#b08cff', '#1d1236', espirito, 1000, 1300)}
      <path d="M150 92l12-12-4 12 10-2-14 16 4-12z" fill="#ffd94a" stroke="#fff3b0" stroke-width="1.5"/>
      <g fill="#fff"><circle cx="40" cy="30" r="1.4"/><circle cx="282" cy="40" r="1.2"/><circle cx="300" cy="150" r="1"/><circle cx="24" cy="150" r="1.2"/><circle cx="150" cy="24" r="1"/></g></svg>`;
  },
  horizonteestelar: () => {
    const estrelas = [[22, 18, 1.4], [58, 44, 1], [96, 14, 1.2], [140, 30, .9], [178, 12, 1.3], [262, 20, 1], [300, 52, 1.4], [288, 120, 1], [30, 96, 1.1], [70, 150, .9], [12, 176, 1.3], [118, 184, 1], [232, 186, 1.2], [306, 168, .9], [200, 60, .8], [44, 128, .8]]
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".85"/>`).join('');
    return `<svg viewBox="0 0 320 200"><defs><radialGradient id="heNeb" cx=".72" cy=".35" r=".7"><stop offset="0" stop-color="#5a3aa8"/><stop offset=".45" stop-color="#22184a"/><stop offset="1" stop-color="#070814"/></radialGradient>
      <radialGradient id="hePl" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffd8a8"/><stop offset=".55" stop-color="#d87a4a"/><stop offset="1" stop-color="#5a2a3a"/></radialGradient>
      <radialGradient id="heLua" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#bff0ff"/><stop offset=".6" stop-color="#2a8ab0"/><stop offset="1" stop-color="#0e2a48"/></radialGradient>
      <radialGradient id="heFogo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#5ad2ff"/><stop offset="1" stop-color="#5ad2ff" stop-opacity="0"/></radialGradient></defs>
      <rect width="320" height="200" fill="url(#heNeb)"/>${estrelas}
      <ellipse cx="236" cy="78" rx="78" ry="17" fill="none" stroke="#f4d8b0" stroke-opacity=".35" stroke-width="7" transform="rotate(-14 236 78)"/>
      <circle cx="236" cy="78" r="44" fill="url(#hePl)"/><path d="M196 66q40 8 80-4M194 84q42 10 84-2" stroke="#fff" stroke-opacity=".16" stroke-width="5" fill="none"/>
      <path d="M160 92a78 17 -14 0 0 152-36" fill="none" stroke="#f4d8b0" stroke-opacity=".75" stroke-width="6"/>
      <circle cx="64" cy="58" r="20" fill="url(#heLua)"/><path d="M50 54q8-6 16 0t14-2" stroke="#7affb0" stroke-opacity=".55" stroke-width="4" fill="none"/>
      <path d="M64 58m-34 0a34 10 0 1 0 68 0" fill="none" stroke="#7affd8" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="4 4"/>
      <g transform="translate(150 146) rotate(-24)">
        <ellipse cx="-58" cy="0" rx="34" ry="9" fill="url(#heFogo)"/>
        <path d="M-6-4l-34-26h12l40 26zM-6 4l-34 26h12l40-26z" fill="#3a6ad8"/>
        <path d="M-34-6h58q20 0 34 6-14 6-34 6h-58q-6-6 0-12z" fill="#e2e6ee"/><path d="M-34 2h58q20 0 34-2-14 6-34 6h-58z" fill="#aab0bc"/>
        <ellipse cx="22" cy="-3" rx="12" ry="4.5" fill="#8fe8ff"/><path d="M-30-6v12" stroke="#2a2e38" stroke-width="4"/>
      </g>
      <g transform="translate(64 26)"><path d="M0 0v-14" stroke="#e8ecf5" stroke-width="2"/><path d="M0-14h22l-4 5 4 5H0z" fill="#ffd23f"/></g></svg>`;
  },
  atletismo: () => {
    const crowd = Array.from({ length: 34 }, (_, i) => {
      const x = 6 + i * 9.4, y = 62 + (i % 3) * 9, cols = ['#ffdf00', '#009c3b', '#ffffff', '#e84855', '#3185fc', '#f9dc5c'];
      return `<circle cx="${x}" cy="${y - 6}" r="2.6" fill="#d9a07a"/><rect x="${x - 3.4}" y="${y - 3}" width="6.8" height="6" rx="2" fill="${cols[i % cols.length]}"/>`;
    }).join('');
    const runner = (x, y, s, shirt, shorts, skin, hair) => `<g transform="translate(${x} ${y}) scale(${s})" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M-2 -28 L-12 -14 L-22 -16" stroke="${skin}" stroke-width="5"/><path d="M-2 -28 L6 -14 L2 0" stroke="${skin}" stroke-width="5"/>
      <path d="M2 0 h7" stroke="#ff4d6d" stroke-width="4"/><path d="M-22 -16 l-2 6" stroke="#ff4d6d" stroke-width="4"/>
      <path d="M-2 -28 L6 -50" stroke="${shirt}" stroke-width="11"/><path d="M-2 -28 L-6 -21 M-2 -28 L3 -21" stroke="${shorts}" stroke-width="7"/>
      <path d="M5 -47 L-6 -38 L-12 -44" stroke="${skin}" stroke-width="4"/><path d="M6 -47 L16 -40 L22 -48" stroke="${skin}" stroke-width="4"/>
      <circle cx="9" cy="-58" r="6.5" fill="${skin}" stroke="none"/><path d="M3 -59 a6.5 6.5 0 0 1 12 -3 z" fill="${hair}" stroke="none"/></g>`;
    const hurdle = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 v-22 M10 6 v-22" stroke="#e6e9ee" stroke-width="2"/><path d="M0 -22 L10 -16" stroke="#fff" stroke-width="5"/><path d="M2 -21 L4 -19.8 M6 -18.6 L8 -17.4" stroke="#141414" stroke-width="5"/></g>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="atCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f97d8"/><stop offset="1" stop-color="#bcdcf3"/></linearGradient>
      <linearGradient id="atPista" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5412e"/><stop offset="1" stop-color="#c9593d"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#atCeu)"/>
      <rect y="40" width="320" height="56" fill="#2e3441"/><path d="M0 49h320M0 58h320M0 67h320M0 76h320M0 85h320" stroke="#262b36" stroke-width="2"/>${crowd}
      <rect y="90" width="320" height="14" fill="#14203a"/><text x="60" y="101" font-family="Bricolage Grotesque,sans-serif" font-weight="800" font-size="10" fill="#fff" text-anchor="middle">MIOLIM</text>
      <rect x="120" y="90" width="80" height="14" fill="#f2c200"/><text x="160" y="101" font-family="Bricolage Grotesque,sans-serif" font-weight="800" font-size="10" fill="#14203a" text-anchor="middle">ATLETISMO</text>
      <rect x="200" y="90" width="120" height="14" fill="#d23a3a"/><text x="260" y="101" font-family="Bricolage Grotesque,sans-serif" font-weight="800" font-size="10" fill="#fff" text-anchor="middle">VAI, BRASIL!</text>
      <rect y="104" width="320" height="8" fill="#3d8b3d"/>
      <rect y="112" width="320" height="88" fill="url(#atPista)"/>
      <path d="M0 112h320M0 134h320M0 156h320M0 178h320M0 199h320" stroke="#fff" stroke-width="1.6" opacity=".85"/>
      <path d="M268 112 L250 200" stroke="#fff" stroke-width="5"/>
      ${[0, 1, 2, 3].map(i => `<rect x="${262 - i * 4.5 + (i % 2) * 0}" y="${104 + (i % 2) * 4}" width="4" height="4" fill="${i % 2 ? '#111' : '#fff'}"/>`).join('')}
      ${hurdle(190, 132, .8)}${hurdle(186, 154, .9)}
      ${runner(120, 132, .8, '#d80621', '#1d1d1d', '#eec1a0', '#6b4226')}
      ${runner(150, 154, .9, '#009b3a', '#111111', '#6b3f26', '#1b1512')}
      ${runner(208, 180, 1.05, '#ffdf00', '#002776', '#c68a5e', '#1b1512')}
      <g transform="translate(222 98)"><rect x="-10" y="-14" width="20" height="13" fill="#009c3b"/><path d="M-8 -7.5 L0 -12.5 L8 -7.5 L0 -2.5z" fill="#ffdf00"/><circle cy="-7.5" r="2.6" fill="#002776"/></g>
      <path d="M215 102 l7 6 7 -6z" fill="#e9b75f"/></svg>`;
  },
  fortaleza: () => {
    const stars = Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 53) % 320}" cy="${8 + (i * 29) % 70}" r="${i % 3 ? .8 : 1.3}" fill="#fff" opacity=".7"/>`).join('');
    const merl = (x, y, w) => Array.from({ length: Math.floor(w / 11) }, (_, i) => `<rect x="${x + i * 11}" y="${y - 7}" width="7" height="7" fill="#7c828c"/>`).join('');
    const foe = (x, s, c) => `<g transform="translate(${x} 168) scale(${s})"><rect x="-4" y="-13" width="3" height="13" fill="#2c2520"/><rect x="1" y="-13" width="3" height="13" fill="#2c2520"/><rect x="-5" y="-27" width="10" height="15" rx="3" fill="${c}"/><circle cy="-31" r="4.6" fill="#d9a77c"/><path d="M-5 -32a5 5 0 0 1 10 0z" fill="#8e959e"/><rect x="-12" y="-27" width="8" height="2.5" fill="#d7dde4"/></g>`;
    const arrow = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-14 0h14" stroke="#f3e2b8" stroke-width="1.6"/><path d="M3 0l-5-2.6v5.2z" fill="#cfd5dc"/><rect x="-16" y="-1.8" width="4" height="3.6" fill="#e0483e"/></g>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="foCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101a3a"/><stop offset="1" stop-color="#3f4f86"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#foCeu)"/>${stars}
      <circle cx="252" cy="40" r="16" fill="#eef2ff"/><circle cx="259" cy="36" r="14" fill="#16224a"/>
      <path d="M0 150 L40 112 L78 136 L120 96 L170 132 L214 100 L262 128 L320 104 V200 H0z" fill="#2b3557"/>
      <path d="M0 160 Q80 138 160 152 T320 146 V200 H0z" fill="#26392f"/>
      <rect y="166" width="320" height="34" fill="#2f5a2a"/><rect x="118" y="166" width="202" height="10" fill="#6d5338"/>
      <rect x="98" y="164" width="22" height="14" fill="#2d6f9a"/>
      <rect x="6" y="96" width="28" height="72" fill="#6c717a"/><path d="M2 96h36L20 62z" fill="#a83232"/>
      <rect x="32" y="74" width="40" height="94" fill="#7c828c"/>${merl(32, 74, 42)}
      <rect x="70" y="112" width="26" height="56" fill="#8d929b"/>${merl(70, 112, 28)}
      <path d="M76 168v-16a7 7 0 0 1 14 0v16z" fill="#2a1d14"/>
      <rect x="44" y="96" width="6" height="10" rx="3" fill="#1a1512"/><rect x="56" y="96" width="6" height="10" rx="3" fill="#1a1512"/>
      <path d="M38 74V44" stroke="#4a3a28" stroke-width="2"/><path d="M39 45h20l-4 6 4 6H39z" fill="#e0483e"/><path d="M47 47l1.6 3.4 3.6.4-2.7 2.4.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.4 3.6-.4z" fill="#f7efdc"/>
      <circle cx="83" cy="99" r="9" fill="#9fe8ff" opacity=".35"/><path d="M78 110l5-16 5 16z" fill="#bfefff"/>
      ${arrow(140, 70, 18)}${arrow(176, 62, 28)}${arrow(206, 92, 40)}
      ${foe(196, 1.1, '#8b3a3a')}${foe(226, 1, '#55607a')}${foe(250, 1.05, '#8b3a3a')}${foe(296, .95, '#3d6b3a')}
      <g transform="translate(272 172)"><rect x="-22" y="-14" width="44" height="6" fill="#5a3e24"/><rect x="-26" y="-24" width="56" height="8" fill="#6e4b2a"/><path d="M-26 -28l-8 8 8 8z" fill="#4a4f57"/><path d="M-22 -24L2 -38 26 -24z" fill="#7d5530"/><circle cx="-12" cy="-5" r="5" fill="#2c2c2c"/><circle cx="12" cy="-5" r="5" fill="#2c2c2c"/></g>
      <g transform="translate(170 108)" fill="#3b2547"><path d="M0 0q-10-10-16-2l6 3zM0 0q10-10 16-2l-6 3z"/><ellipse rx="4.5" ry="5.5"/></g>
      <text x="300" y="30" text-anchor="end" font-family="Bricolage Grotesque,sans-serif" font-weight="800" font-size="13" fill="#f0b44c">ATAQUE 12</text></svg>`;
  },
  oficinaturbo: () => {
    const st = (x, y, r, f) => `<path d="M${x} ${y-r}L${x+r*.28} ${y-r*.28}L${x+r} ${y}L${x+r*.28} ${y+r*.28}L${x} ${y+r}L${x-r*.28} ${y+r*.28}L${x-r} ${y}L${x-r*.28} ${y-r*.28}Z" fill="${f}"/>`;
    const roda = (x) => `<circle cx="${x}" cy="150" r="20" fill="#24212c"/><circle cx="${x}" cy="150" r="12" fill="#ffd56e" stroke="#c48a00" stroke-width="2"/><path d="M${x} 138L${x+3} 147L${x+12} 150L${x+3} 153L${x} 162L${x-3} 153L${x-12} 150L${x-3} 147Z" fill="#c48a00"/><circle cx="${x}" cy="150" r="3" fill="#fff"/>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="otaP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1b66"/><stop offset=".7" stop-color="#6a2a9a"/><stop offset="1" stop-color="#ff4fb0"/></linearGradient>
      <linearGradient id="otaC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe8ff"/><stop offset=".5" stop-color="#19d3c5"/><stop offset="1" stop-color="#0d8f86"/></linearGradient>
      <filter id="otaN" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="5"/></filter></defs>
      <rect width="320" height="200" fill="url(#otaP)"/>
      <rect x="92" y="14" width="136" height="30" rx="9" fill="#1a0f33" stroke="#ff4fd8" stroke-width="2.5"/><rect x="92" y="14" width="136" height="30" rx="9" fill="none" stroke="#ff4fd8" stroke-width="5" opacity=".5" filter="url(#otaN)"/>
      <path d="M108 29h16M134 29h52M196 29h16" stroke="#ffe6fa" stroke-width="6" stroke-linecap="round"/>
      <path d="M70 18l-6 12h6l-5 11 11-15h-6l5-8z" fill="#ffd23a"/><path d="M250 18l-6 12h6l-5 11 11-15h-6l5-8z" fill="#33e0ff"/>
      <rect x="14" y="62" width="14" height="114" rx="3" fill="#ffc21a"/><rect x="292" y="62" width="14" height="114" rx="3" fill="#ffc21a"/>
      <rect y="170" width="320" height="30" fill="#24204a"/><rect x="34" y="168" width="252" height="6" rx="2" fill="#ffc21a"/>
      <ellipse cx="160" cy="166" rx="118" ry="10" fill="#33e0ff" opacity=".8" filter="url(#otaN)"/>
      <path d="M42 152Q34 152 34 144L36 132Q38 122 56 120L108 114Q138 86 172 85Q206 85 228 106L270 116Q288 120 288 134L287 146Q286 154 276 154Z" fill="url(#otaC)" stroke="#0a5f59" stroke-width="2"/>
      <path d="M122 113Q146 93 172 92Q198 92 214 108Z" fill="#2a2f45"/><path d="M60 136L282 128" stroke="#ff4fb0" stroke-width="6"/><path d="M60 143L282 135" stroke="#ffd23a" stroke-width="3"/>
      <rect x="40" y="104" width="4" height="16" fill="#26232e"/><rect x="62" y="104" width="4" height="16" fill="#26232e"/><rect x="28" y="98" width="52" height="8" rx="3" fill="#26232e" stroke="#ff4fb0" stroke-width="1.5"/>
      <ellipse cx="280" cy="128" rx="6" ry="4" fill="#fffbe0"/>
      ${roda(84)}${roda(236)}
      <g transform="rotate(-30 262 60)"><path d="M262 40a12 12 0 0 0-11 16L228 79a5 5 0 0 0 7 7l23-23a12 12 0 0 0 16-11l-8 3-5-5 3-8z" fill="#e6ebf2" stroke="#7b869e" stroke-width="2"/></g>
      <circle cx="44" cy="74" r="7" fill="#fff" opacity=".7"/><circle cx="56" cy="64" r="4" fill="#fff" opacity=".6"/>
      ${st(300, 96, 7, '#fff')}${st(30, 50, 6, '#fff')}${st(196, 64, 5, '#ffd56e')}${st(118, 66, 4, '#fff')}</svg>`;
  },
  doutorasorriso: () => {
    const st = (x, y, r, f) => `<path d="M${x} ${y-r}L${x+r*.28} ${y-r*.28}L${x+r} ${y}L${x+r*.28} ${y+r*.28}L${x} ${y+r}L${x-r*.28} ${y+r*.28}L${x-r} ${y}L${x-r*.28} ${y-r*.28}Z" fill="${f}"/>`;
    const dente = 'M-5 -4C-5 -8 -2 -8.5 0 -7C2 -8.5 5 -8 5 -4C5 -1 4 1 3.5 4C3 7.5 1.5 8 1 4.5C.7 3 -.7 3 -1 4.5C-1.5 8 -3 7.5 -3.5 4C-4 1 -5 -1 -5 -4Z';
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="dsoC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fe8da"/><stop offset="1" stop-color="#ffa8d4"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#dsoC)"/>
      <circle cx="40" cy="36" r="26" fill="#fff" opacity=".2"/><circle cx="292" cy="172" r="40" fill="#fff" opacity=".16"/>
      <ellipse cx="104" cy="110" rx="80" ry="88" fill="#fff" opacity=".28"/>
      <path d="M58 200 Q60 158 104 152 Q148 158 150 200Z" fill="#fbfdff"/><path d="M92 156 L104 180 L116 156Z" fill="#94ebcb"/>
      <path d="M98 130 L110 130 L112 158 L96 158Z" fill="#e2a77e"/>
      <path d="M68 96 C68 62 84 52 104 52 C124 52 140 62 140 96 C140 126 124 142 104 142 C84 142 68 126 68 96Z" fill="#e2a77e"/>
      <path d="M62 104 Q58 40 104 34 Q150 40 146 104 Q138 80 104 78 Q70 80 62 104Z" fill="#ff9ccf"/><path d="M62 104 Q70 80 104 78 Q138 80 146 104" stroke="#e86aa8" stroke-width="4" fill="none"/>
      <g fill="#fff" opacity=".75"><path transform="translate(86 56) scale(.8)" d="${dente}"/><path transform="translate(106 46) scale(.8)" d="${dente}"/><path transform="translate(126 58) scale(.8)" d="${dente}"/></g>
      <ellipse cx="90" cy="100" rx="7" ry="8" fill="#fff"/><ellipse cx="118" cy="100" rx="7" ry="8" fill="#fff"/><circle cx="90" cy="102" r="5" fill="#6b4226"/><circle cx="118" cy="102" r="5" fill="#6b4226"/><circle cx="91.5" cy="100" r="1.8" fill="#fff"/><circle cx="119.5" cy="100" r="1.8" fill="#fff"/>
      <path d="M94 118 Q104 128 114 118" stroke="#ff3d8b" stroke-width="3.4" fill="none" stroke-linecap="round"/>
      <ellipse cx="80" cy="114" rx="7" ry="4" fill="#ff8fae" opacity=".6"/><ellipse cx="128" cy="114" rx="7" ry="4" fill="#ff8fae" opacity=".6"/>
      <g transform="translate(222 98)"><path transform="scale(7.2)" d="${dente}" fill="#fffaf0" stroke="#5fd0c0" stroke-width=".35"/>
        <circle cx="-13" cy="-18" r="4.6" fill="#1a1020"/><circle cx="13" cy="-18" r="4.6" fill="#1a1020"/><circle cx="-11.5" cy="-20" r="1.6" fill="#fff"/><circle cx="14.5" cy="-20" r="1.6" fill="#fff"/>
        <path d="M-12 -6 Q0 6 12 -6" stroke="#ff6fb0" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <ellipse cx="-24" cy="-8" rx="6" ry="3.4" fill="#ffb3d1"/><ellipse cx="24" cy="-8" rx="6" ry="3.4" fill="#ffb3d1"/></g>
      <g transform="rotate(-35 268 150)"><rect x="236" y="146" width="62" height="9" rx="4.5" fill="#ff4f9a"/><rect x="222" y="143" width="20" height="12" rx="3" fill="#fff"/><path d="M225 143v-8M230 143v-9M235 143v-9M240 143v-8" stroke="#6fc4ff" stroke-width="3" stroke-linecap="round"/></g>
      ${st(176, 40, 9, '#fff')}${st(286, 52, 7, '#fff')}${st(262, 28, 4, '#fff')}${st(178, 150, 5, '#fff')}</svg>`;
  },
  doutoracoracao: () => {
    const st = (x, y, r, f) => `<path d="M${x} ${y-r}L${x+r*.28} ${y-r*.28}L${x+r} ${y}L${x+r*.28} ${y+r*.28}L${x} ${y+r}L${x-r*.28} ${y+r*.28}L${x-r} ${y}L${x-r*.28} ${y-r*.28}Z" fill="${f}"/>`;
    const hr = (x, y, s, f, e = '') => `<path d="M${x} ${y+s*.9}C${x-s*1.6} ${y-s*.1} ${x-s*.9} ${y-s*1.3} ${x} ${y-s*.45}C${x+s*.9} ${y-s*1.3} ${x+s*1.6} ${y-s*.1} ${x} ${y+s*.9}Z" fill="${f}" ${e}/>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="dcoC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffa8d4"/><stop offset="1" stop-color="#c9a8ff"/></linearGradient>
      <pattern id="dcoP" width="16" height="16" patternUnits="userSpaceOnUse">${hr(8, 8, 3.2, '#fff', 'opacity=".7"')}</pattern></defs>
      <rect width="320" height="200" fill="url(#dcoC)"/>
      <circle cx="40" cy="36" r="26" fill="#fff" opacity=".2"/><circle cx="292" cy="172" r="40" fill="#fff" opacity=".16"/>
      <ellipse cx="104" cy="112" rx="80" ry="88" fill="#fff" opacity=".26"/>
      <path d="M58 200 Q60 158 104 152 Q148 158 150 200Z" fill="#fbfdff"/><path d="M92 156 L104 180 L116 156Z" fill="#ff9ccf"/>
      <path d="M86 156 Q80 178 96 188 Q104 192 112 188 Q128 178 122 156" stroke="#9a78d8" stroke-width="3.4" fill="none"/><circle cx="104" cy="191" r="6" fill="#e6edf5" stroke="#aab4c2" stroke-width="2"/><circle cx="104" cy="191" r="2.8" fill="#ff7eb9"/>
      <path d="M98 130 L110 130 L112 158 L96 158Z" fill="#f1c09c"/>
      <path d="M68 96 C68 62 84 52 104 52 C124 52 140 62 140 96 C140 126 124 142 104 142 C84 142 68 126 68 96Z" fill="#f1c09c"/>
      <path d="M62 104 Q58 40 104 34 Q150 40 146 104 Q138 80 104 78 Q70 80 62 104Z" fill="#ff4f9a"/><path d="M62 104 Q58 40 104 34 Q150 40 146 104 Q138 80 104 78 Q70 80 62 104Z" fill="url(#dcoP)"/>
      <path d="M62 104 Q70 80 104 78 Q138 80 146 104" stroke="#d63a82" stroke-width="4" fill="none"/>
      <ellipse cx="90" cy="100" rx="7" ry="8" fill="#fff"/><ellipse cx="118" cy="100" rx="7" ry="8" fill="#fff"/><circle cx="90" cy="102" r="5" fill="#6b4226"/><circle cx="118" cy="102" r="5" fill="#6b4226"/><circle cx="91.5" cy="100" r="1.8" fill="#fff"/><circle cx="119.5" cy="100" r="1.8" fill="#fff"/>
      <path d="M94 118 Q104 128 114 118" stroke="#ff3d8b" stroke-width="3.4" fill="none" stroke-linecap="round"/>
      <ellipse cx="80" cy="114" rx="7" ry="4" fill="#ff8fae" opacity=".6"/><ellipse cx="128" cy="114" rx="7" ry="4" fill="#ff8fae" opacity=".6"/>
      ${hr(228, 96, 40, '#ff4f8a', 'stroke="#fff" stroke-width="4"')}
      <path d="M180 92 H204 L212 76 L222 112 L232 84 L238 92 H276" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <g transform="rotate(-28 236 146)"><rect x="204" y="136" width="64" height="20" rx="10" fill="#ffd0e6" stroke="#fff" stroke-width="2"/><rect x="226" y="139" width="20" height="14" rx="3" fill="#fff"/>${hr(236, 146, 3.6, '#ff4f9a')}</g>
      ${st(176, 40, 9, '#fff')}${st(292, 44, 7, '#fff')}${st(270, 24, 4, '#fff')}${st(180, 160, 5, '#fff')}</svg>`;
  },
  casadossonhos: () => {
    const st = (x, y, r, f) => `<path d="M${x} ${y-r}L${x+r*.28} ${y-r*.28}L${x+r} ${y}L${x+r*.28} ${y+r*.28}L${x} ${y+r}L${x-r*.28} ${y+r*.28}L${x-r} ${y}L${x-r*.28} ${y-r*.28}Z" fill="${f}"/>`;
    const hr = (x, y, s, f) => `<path d="M${x} ${y+s*.9}C${x-s*1.6} ${y-s*.1} ${x-s*.9} ${y-s*1.3} ${x} ${y-s*.45}C${x+s*.9} ${y-s*1.3} ${x+s*1.6} ${y-s*.1} ${x} ${y+s*.9}Z" fill="${f}"/>`;
    let flags = '';
    for (let i = 0; i < 9; i++) { const x = 40 + i * 30, y = 26 + 14 * (1 - Math.pow((x - 160) / 130, 2)); flags += `<path d="M${x-9} ${y}L${x+9} ${y}L${x} ${y+18}Z" fill="${['#ff5fa8', '#fff', '#c9a8ff', '#ffe07a'][i % 4]}"/>`; }
    return `<svg viewBox="0 0 320 200"><defs><pattern id="cdsP" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="3" fill="#ffc2dd"/><circle cx="17" cy="17" r="3" fill="#fff" opacity=".7"/></pattern>
      <pattern id="cdsF" width="40" height="16" patternUnits="userSpaceOnUse"><rect width="40" height="16" fill="#e8bf8f"/><rect y="8" width="40" height="8" fill="#ddb07d"/><path d="M0 0H40M0 8H40M16 0V8M34 8V16" stroke="#c99566" stroke-width="1.2"/></pattern>
      <linearGradient id="cdsC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8dcff"/><stop offset="1" stop-color="#ffdcee"/></linearGradient></defs>
      <rect width="320" height="134" fill="#ffd9ec"/><rect width="320" height="134" fill="url(#cdsP)"/>
      <rect y="130" width="320" height="70" fill="url(#cdsF)"/><rect y="126" width="320" height="7" fill="#fff"/>
      <path d="M40 26Q160 54 280 26" stroke="#7a6a8a" stroke-width="1.4" fill="none"/>${flags}
      <rect x="216" y="44" width="76" height="64" fill="#fff"/><rect x="221" y="49" width="66" height="54" fill="url(#cdsC)"/><path d="M254 49V103M221 76H287" stroke="#fff" stroke-width="4"/>
      <path d="M206 40H234Q228 80 220 92Q230 110 226 132H206ZM302 40H274Q280 80 288 92Q278 110 282 132H302Z" fill="#c9a8ff"/><rect x="202" y="36" width="104" height="5" rx="2.5" fill="#ffd36e"/>
      <ellipse cx="150" cy="176" rx="96" ry="18" fill="#ff9ccf"/><ellipse cx="150" cy="176" rx="80" ry="12" fill="none" stroke="#ffd0e6" stroke-width="3" stroke-dasharray="7 5"/>
      <rect x="56" y="88" width="148" height="56" rx="24" fill="#b98cf0"/><rect x="64" y="96" width="64" height="40" rx="15" fill="#c9a8ff"/><rect x="132" y="96" width="64" height="40" rx="15" fill="#c9a8ff"/>
      <rect x="58" y="128" width="144" height="30" rx="10" fill="#c9a8ff"/><rect x="46" y="112" width="24" height="46" rx="11" fill="#b98cf0"/><rect x="190" y="112" width="24" height="46" rx="11" fill="#b98cf0"/>
      <rect x="64" y="158" width="8" height="10" fill="#9a6a45"/><rect x="188" y="158" width="8" height="10" fill="#9a6a45"/>
      ${hr(98, 118, 10, '#ffd0e6')}<circle cx="164" cy="118" r="11" fill="#fff"/><circle cx="164" cy="118" r="5" fill="#ff9ccf"/>
      <path d="M262 172L258 140H290L286 172Z" fill="#fff"/><g fill="#6cc58a"><path d="M274 140C258 132 254 110 268 100C276 116 278 128 274 140Z"/><path d="M274 140C290 130 296 110 284 98C274 114 272 128 274 140Z"/><path d="M274 140C270 120 272 100 276 88C284 104 282 124 274 140Z" fill="#3f9c64"/></g>
      <g transform="translate(28 172)"><path d="M14 -6Q28 -6 26 -20" stroke="#ffb38a" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cy="-14" rx="15" ry="14" fill="#ffb38a"/><path d="M-14 -36L-12 -50L-3 -42ZM14 -36L12 -50L3 -42Z" fill="#ffb38a"/><circle cy="-34" r="14" fill="#ffb38a"/><circle cx="-5" cy="-34" r="2.4" fill="#3b2c4f"/><circle cx="5" cy="-34" r="2.4" fill="#3b2c4f"/><path d="M-9 -22Q0 -18 9 -22" stroke="#ff5fa8" stroke-width="3" fill="none"/></g>
      <g transform="translate(16 88)"><circle r="17" fill="#ffd36e"/><circle r="13" fill="#ffe39a" stroke="#f0b440" stroke-width="1.6"/>${hr(0, 1, 6, '#ff5fa8')}</g>
      ${hr(150, 20, 6, '#ff5fa8')}${st(30, 30, 8, '#fff')}${st(300, 20, 6, '#fff')}${st(190, 72, 4, '#fff')}${st(120, 60, 5, '#fff')}</svg>`;
  },
  valedosmimos: () => {
    /* mimo fofo: corpo redondo, olhos grandes, bochechas */
    const mimo = (x, y, r, c, barriga, orelha) => `<g transform="translate(${x} ${y})">
      ${orelha === 'gato' ? `<path d="M${-r * .75} ${-r * .45}L${-r * .55} ${-r * 1.25}L${-r * .1} ${-r * .8}ZM${r * .75} ${-r * .45}L${r * .55} ${-r * 1.25}L${r * .1} ${-r * .8}Z" fill="${c}" stroke="#3a2450" stroke-width="2.4" stroke-linejoin="round"/>` : ''}
      ${orelha === 'coelho' ? `<ellipse cx="${-r * .38}" cy="${-r * 1.2}" rx="${r * .2}" ry="${r * .6}" fill="${c}" stroke="#3a2450" stroke-width="2.4" transform="rotate(-12 ${-r * .38} ${-r * 1.2})"/><ellipse cx="${r * .38}" cy="${-r * 1.2}" rx="${r * .2}" ry="${r * .6}" fill="${c}" stroke="#3a2450" stroke-width="2.4" transform="rotate(12 ${r * .38} ${-r * 1.2})"/>` : ''}
      ${orelha === 'broto' ? `<path d="M0 ${-r * .95}V${-r * 1.35}" stroke="#3fa84a" stroke-width="3"/><ellipse cx="${-r * .22}" cy="${-r * 1.38}" rx="${r * .26}" ry="${r * .11}" fill="#5fd36a" transform="rotate(-25 ${-r * .22} ${-r * 1.38})"/><ellipse cx="${r * .22}" cy="${-r * 1.38}" rx="${r * .26}" ry="${r * .11}" fill="#5fd36a" transform="rotate(25 ${r * .22} ${-r * 1.38})"/>` : ''}
      <ellipse rx="${r}" ry="${r * .92}" fill="${c}" stroke="#3a2450" stroke-width="2.6"/>
      <ellipse cy="${r * .38}" rx="${r * .6}" ry="${r * .42}" fill="${barriga}"/>
      <ellipse cx="${-r * .36}" cy="${-r * .08}" rx="${r * .17}" ry="${r * .23}" fill="#2a1a3a"/><ellipse cx="${r * .36}" cy="${-r * .08}" rx="${r * .17}" ry="${r * .23}" fill="#2a1a3a"/>
      <circle cx="${-r * .41}" cy="${-r * .17}" r="${r * .07}" fill="#fff"/><circle cx="${r * .31}" cy="${-r * .17}" r="${r * .07}" fill="#fff"/>
      <ellipse cx="${-r * .62}" cy="${r * .17}" rx="${r * .14}" ry="${r * .08}" fill="#ff6fb8" opacity=".7"/><ellipse cx="${r * .62}" cy="${r * .17}" rx="${r * .14}" ry="${r * .08}" fill="#ff6fb8" opacity=".7"/>
      <path d="M${-r * .12} ${r * .14}Q0 ${r * .26} ${r * .12} ${r * .14}" stroke="#2a1a3a" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
    const flor = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M0 0V10" stroke="#3fa84a" stroke-width="2"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="${Math.cos(a * Math.PI / 180) * 4}" cy="${Math.sin(a * Math.PI / 180) * 4}" r="3.4" fill="${c}"/>`).join('')}<circle r="2.4" fill="#fff6a0"/></g>`;
    const arco = ['#ff5a6a', '#ff9a4a', '#ffe14a', '#6ae07a', '#4ab8ff', '#a86aff'].map((c, i) => `<path d="M${-10 + i * 9} 150A${170 - i * 9} ${150 - i * 9} 0 0 1 ${330 - i * 9} 150" stroke="${c}" stroke-width="9" fill="none" opacity=".55"/>`).join('');
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="vdmCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ac0ff"/><stop offset=".6" stop-color="#bfe4ff"/><stop offset="1" stop-color="#ffd6ee"/></linearGradient>
      <linearGradient id="vdmGrama" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ae87a"/><stop offset="1" stop-color="#4ac870"/></linearGradient>
      <radialGradient id="vdmCap" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#ff6fb8"/><stop offset="1" stop-color="#d04a98"/></radialGradient></defs>
      <rect width="320" height="200" fill="url(#vdmCeu)"/>${arco}
      <circle cx="270" cy="38" r="18" fill="#fff6c8"/><g fill="#fff"><ellipse cx="62" cy="36" rx="26" ry="10"/><ellipse cx="80" cy="30" rx="16" ry="10"/><ellipse cx="200" cy="24" rx="20" ry="7"/></g>
      <path d="M0 120Q60 92 120 116T240 104T320 112V200H0Z" fill="#b8a8f0"/><path d="M212 108L240 64L268 108Z" fill="#fff"/><path d="M226 86L240 64L254 86L246 82L240 88L234 82Z" fill="#fff"/><path d="M212 108L240 64L246 74L234 108Z" fill="#d8ccff"/>
      <path d="M0 140Q80 118 160 136T320 130V200H0Z" fill="url(#vdmGrama)"/>
      <g><circle cx="34" cy="112" r="15" fill="#ff9ad8"/><circle cx="46" cy="118" r="10" fill="#ffb8e6"/><rect x="32" y="122" width="5" height="22" rx="2" fill="#a8744a"/></g>
      <g><circle cx="296" cy="116" r="14" fill="#7affd8"/><circle cx="284" cy="122" r="9" fill="#a8ffe4"/><rect x="294" y="126" width="5" height="20" rx="2" fill="#a8744a"/></g>
      ${flor(18, 168, '#ff5a8a')}${flor(70, 182, '#ffe14a')}${flor(124, 172, '#c86aff')}${flor(214, 184, '#ff9a4a')}${flor(258, 170, '#5ad2e6')}${flor(302, 186, '#ff8fd0')}
      ${mimo(98, 146, 30, '#ffe14a', '#fff8d0', 'coelho')}
      ${mimo(224, 150, 26, '#7fe07a', '#e8ffd0', 'broto')}
      ${mimo(162, 116, 36, '#ffb8e0', '#fff0fa', 'gato')}
      <g transform="translate(272 70) rotate(-20)"><circle r="14" fill="url(#vdmCap)" stroke="#3a2450" stroke-width="2.4"/><path d="M-14 0A14 14 0 0 0 14 0Z" fill="#fff" stroke="#3a2450" stroke-width="2.4"/><rect x="-14" y="-1.6" width="28" height="3.2" fill="#3a2450"/><circle r="4" fill="#fff" stroke="#3a2450" stroke-width="2"/></g>
      <path d="M248 88q-10 10 -24 14" stroke="#fff" stroke-width="2.4" stroke-dasharray="3 5" fill="none" stroke-linecap="round"/>
      <g fill="#fff">${[[130, 60, 3], [196, 70, 2.4], [60, 80, 2], [150, 30, 2.4]].map(([x, y, r]) => `<path d="M${x} ${y - r * 2}L${x + r * .5} ${y - r * .5}L${x + r * 2} ${y}L${x + r * .5} ${y + r * .5}L${x} ${y + r * 2}L${x - r * .5} ${y + r * .5}L${x - r * 2} ${y}L${x - r * .5} ${y - r * .5}Z"/>`).join('')}</g></svg>`;
  },
  erajurassica: () => {
    /* pôr do sol jurássico: vulcão, braquiossauro, pteranodontes e um driossauro montado */
    const samambaia = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${[-60, -30, 0, 30, 60].map(a => `<path d="M0 0Q${Math.sin(a * Math.PI / 180) * 14} ${-18} ${Math.sin(a * Math.PI / 180) * 30} ${-24 + Math.abs(a) / 5}" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}</g>`;
    const ptera = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0L-22 -6L-10 2L0 4L10 2L22 -6Z" fill="#a05ae0"/><path d="M0 0L4 -3L12 -1" stroke="#ffd23f" stroke-width="2" fill="none"/><path d="M0 -1L-5 -5" stroke="#ff7a2a" stroke-width="2"/></g>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="ejCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1a7a"/><stop offset=".45" stop-color="#ff4a9a"/><stop offset=".8" stop-color="#ff8a3a"/><stop offset="1" stop-color="#ffd23f"/></linearGradient>
      <linearGradient id="ejChao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ad83a"/><stop offset="1" stop-color="#1f9a55"/></linearGradient>
      <radialGradient id="ejSol" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c0"/><stop offset=".6" stop-color="#ffd23f"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient></defs>
      <rect width="320" height="200" fill="url(#ejCeu)"/><circle cx="96" cy="108" r="46" fill="url(#ejSol)"/>
      <path d="M150 124L206 46h22l50 78Z" fill="#5a3448"/><path d="M206 46h22l-6 10-5-6-5 7z" fill="#ff5a1f"/><path d="M212 46q-6-16 4-26q-2 12 8 16q6-12 2-24q14 12 6 34z" fill="#6a5070" opacity=".75"/>
      <path d="M208 58l-8 30 6-4 2 18 5-28zM226 58l6 22-6-2z" fill="#ff7a2a" opacity=".85"/>
      <path d="M0 132Q50 112 110 126T214 118T320 126V200H0Z" fill="#e0663a"/><path d="M0 146Q80 126 170 142T320 138V200H0Z" fill="url(#ejChao)"/>
      <path d="M30 150v-30M24 122l6-4 6 4M18 132l12-6 12 6M14 142l16-8 16 8" stroke="#1f7a52" stroke-width="5" fill="none" stroke-linejoin="round"/>
      <g transform="translate(250 150)"><path d="M-40 0q4-26 36-28q18-1 26 10l12-52q3-8 10-6q6 2 4 10l-10 52q6 12 2 26z" fill="#7a7aec"/><path d="M-40 0q30 6 80 0" fill="#e8e6ff"/><circle cx="48" cy="-76" r="7" fill="#7a7aec"/><circle cx="51" cy="-78" r="1.6" fill="#1a1a1a"/><rect x="-30" y="-2" width="8" height="22" rx="3" fill="#6a6ad8"/><rect x="-12" y="-2" width="8" height="22" rx="3" fill="#5a5ac8"/><rect x="18" y="-2" width="8" height="22" rx="3" fill="#6a6ad8"/><path d="M-40 -4q-26 4-40 14q20 -2 40 -4z" fill="#7a7aec"/>
        <g fill="#b8f0ff"><circle cx="-14" cy="-20" r="4"/><circle cx="2" cy="-24" r="3.5"/><circle cx="-26" cy="-14" r="3"/></g></g>
      ${ptera(150, 40, 1.2)}${ptera(178, 66, .8)}${ptera(120, 70, .6)}
      <g transform="translate(118 162)"><path d="M-30 -6q10-16 34-14l10-14q4-6 10-2l-2 8q8 0 12 4l-12 2l-6 10q2 10-8 14q-20 2-38-8z" fill="#3ac0f0"/><path d="M-30 -6q-18 4-26 0q14-4 26-6z" fill="#3ac0f0"/><path d="M-22 -10l6-6M-12 -14l4-6M-2 -16l2-6" stroke="#1a4aa8" stroke-width="4" stroke-linecap="round"/><path d="M-10 6l-4 16h6l2-14M6 6l2 16h6l-2-16" fill="#2a90c8"/><circle cx="22" cy="-28" r="1.8" fill="#1a1a1a"/>
        <path d="M-10 -18q-2-10 4-16l10 2-2 14z" fill="#e0563a"/><circle cx="-2" cy="-38" r="6" fill="#c98d5f"/><path d="M-6 -44l4-6 4 6z" fill="#1a1210"/><path d="M-8 -38h4M0 -38h4" stroke="#ffd23f" stroke-width="1.6"/><path d="M-4 -24l-10 4M4 -26l10 -4" stroke="#c98d5f" stroke-width="3.5" stroke-linecap="round"/><path d="M14 -32l8-12" stroke="#8a5a2e" stroke-width="2.4"/><circle cx="22" cy="-45" r="3" fill="#e05a3a"/></g>
      ${samambaia(286, 196, 1.1, '#a8e83a')}${samambaia(10, 198, 1, '#7ad03a')}${samambaia(196, 200, .8, '#5ad84a')}
      <g>${[[60, 186, '#ff2d8a'], [74, 192, '#ffd23f'], [168, 188, '#5ad2ff'], [222, 194, '#ff8ad8']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`).join('')}</g></svg>`;
  },
  resgatedenatal: () => {
    const est = [[20, 20], [62, 12], [110, 30], [150, 10], [196, 24], [300, 16], [278, 52], [24, 70], [132, 62]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.2 : 1.8}" fill="#fff" opacity="${i % 2 ? .7 : 1}"/>`).join('');
    const neve = [[40, 50], [90, 80], [170, 46], [230, 90], [290, 70], [16, 120], [120, 110], [250, 130], [200, 150], [70, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fff" opacity=".85"/>`).join('');
    const pin = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="-8" width="6" height="10" fill="#5a3a22"/><path d="M0 -60L22 -8H-22Z M0 -44L18 -22H-18Z" fill="#15573c"/><path d="M0 -60L11 -34Q0 -38 -11 -34Z M0 -44L9 -33Q0 -36 -9 -33Z" fill="#f4fbff" opacity=".9"/><circle cx="-8" cy="-14" r="2.4" fill="#ff3b4e"/><circle cx="9" cy="-18" r="2.4" fill="#ffd23f"/><circle cx="2" cy="-30" r="2.2" fill="#4dabff"/><path d="M0 -68l2 4.5 5 .6-3.6 3.4 1 5-4.4-2.4-4.4 2.4 1-5-3.6-3.4 5-.6z" fill="#ffd23f"/></g>`;
    const pres = (x, y, s, a, b, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-10" y="-6" width="20" height="16" fill="${a}"/><rect x="-12" y="-11" width="24" height="6" fill="${a}"/><rect x="2" y="-6" width="8" height="16" fill="#000" opacity=".18"/><rect x="-2.2" y="-11" width="4.4" height="21" fill="${b}"/><rect x="-10" y="0" width="20" height="3.5" fill="${b}"/><ellipse cx="-5" cy="-14" rx="5" ry="3" fill="${b}" transform="rotate(-28 -5 -14)"/><ellipse cx="5" cy="-14" rx="5" ry="3" fill="${b}" transform="rotate(28 5 -14)"/></g>`;
    const rena = (x, y, nariz) => `<g transform="translate(${x} ${y})"><path d="M-11 4l-4 12M-6 4l3 12M8 4l-3 12M12 4l5 11" stroke="#6b4423" stroke-width="3.2" stroke-linecap="round"/><ellipse rx="17" ry="8.5" fill="#9a6334"/><ellipse cx="1" cy="3" rx="12" ry="4.5" fill="#d9a878"/><path d="M11 -3L18 -12" stroke="#9a6334" stroke-width="7"/><ellipse cx="22" cy="-14" rx="7.5" ry="5" fill="#9a6334"/><circle cx="23" cy="-16" r="1.4" fill="#1a1010"/><path d="M19 -18l-4 -12m1.5 5l-5.5 -3M21 -18l2 -11m-.6 4l4.6 -3" stroke="#6b4423" stroke-width="2" fill="none"/><circle cx="31" cy="-12.5" r="${nariz ? 3.2 : 2.2}" fill="${nariz ? '#ff2a3a' : '#2a1610'}"/>${nariz ? '<circle cx="31" cy="-12.5" r="7" fill="#ff3b4e" opacity=".35"/>' : ''}<path d="M8 -5a5 5 0 0 1 4 6" stroke="#e63946" stroke-width="3" fill="none"/></g>`;
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="rnCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06122e"/><stop offset=".55" stop-color="#143272"/><stop offset="1" stop-color="#3b77b5"/></linearGradient>
      <linearGradient id="rnAur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#50ffaa" stop-opacity="0"/><stop offset=".4" stop-color="#50ffaa" stop-opacity=".35"/><stop offset="1" stop-color="#50ffaa" stop-opacity="0"/></linearGradient>
      <linearGradient id="rnAur2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6ec8" stop-opacity="0"/><stop offset=".4" stop-color="#ff6ec8" stop-opacity=".28"/><stop offset="1" stop-color="#ff6ec8" stop-opacity="0"/></linearGradient>
      <linearGradient id="rnTreno" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a64"/><stop offset=".5" stop-color="#e63946"/><stop offset="1" stop-color="#9a1424"/></linearGradient>
      <radialGradient id="rnLua" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6d8"/><stop offset=".45" stop-color="#fff6d8" stop-opacity=".35"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient></defs>
      <rect width="320" height="200" fill="url(#rnCeu)"/>${est}
      <path d="M0 40Q60 10 120 36T240 30T320 34V96Q260 80 200 92T80 86T0 94Z" fill="url(#rnAur)"/><path d="M0 64Q80 40 160 62T320 56V110Q240 96 160 108T0 112Z" fill="url(#rnAur2)"/>
      <circle cx="262" cy="42" r="40" fill="url(#rnLua)"/><circle cx="262" cy="42" r="17" fill="#fff6d8"/>
      <path d="M0 150L40 104L66 130L104 92L142 132L176 100L214 136L252 98L292 128L320 112V200H0Z" fill="#2a4f88"/><path d="M40 104L50 116L44 114L36 118Z M104 92L116 106L108 104L98 108Z M176 100L186 112L178 110L170 114Z M252 98L264 112L256 110L246 114Z" fill="#e2f1ff"/>
      ${pin(26, 178, .9)}${pin(296, 182, 1)}${pin(250, 186, .7)}
      <path d="M0 172Q80 160 160 170T320 166V200H0Z" fill="#f4fbff"/><path d="M0 186Q100 176 200 186T320 182V200H0Z" fill="#cfe6ff"/>
      <g transform="translate(286 128) scale(.95)"><circle cy="16" r="16" fill="#f4fbff"/><circle cy="-6" r="11" fill="#f4fbff"/><path d="M-2 -6L-16 -3L-2 -2Z" fill="#ff8a1f"/><circle cx="-5" cy="-10" r="2" fill="#ff2a2a"/><circle cx="4" cy="-10" r="2" fill="#ff2a2a"/><path d="M-9 -15l6 3M8 -15l-6 3" stroke="#1a1418" stroke-width="2"/><rect x="-9" y="-19" width="18" height="3" fill="#1a1418"/><rect x="-6" y="-30" width="12" height="11" fill="#1a1418"/><rect x="-10" y="1" width="20" height="4" fill="#c0392b"/><path d="M-12 10L-26 0M12 10L24 2" stroke="#6b4423" stroke-width="2.4"/></g>
      <g fill="#ffd23f">${[[30, 128, 4], [44, 134, 3], [56, 128, 2.4], [68, 132, 2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" opacity=".8"/>`).join('')}</g>
      <g transform="translate(130 112) rotate(-8)">
        <path d="M38 2L66 -2M66 -2L108 -6" stroke="#ffd23f" stroke-width="1.8"/>
        ${rena(112, -6, true)}${rena(70, -2, false)}
        <ellipse cx="-30" cy="-16" rx="16" ry="15" fill="#b5172a"/>${pres(-36, -30, .55, '#2a9d5c', '#fff', -18)}${pres(-24, -30, .5, '#ffd23f', '#e63946', 16)}
        <ellipse cx="-11" cy="-16" rx="9" ry="12" fill="#2a9d5c"/><rect x="-19" y="-27" width="16" height="3" fill="#e63946"/><circle cx="-10" cy="-34" r="8" fill="#ffd3b0"/><circle cx="-6" cy="-36" r="1.3" fill="#1a1010"/><circle cx="-5" cy="-32" r="2" fill="#ff7882" opacity=".6"/><path d="M-17 -35l-7 -6 8 10z" fill="#ffc49a"/>
        <path d="M-19 -38Q-12 -50 -24 -58L-28 -55Q-20 -48 -1 -38Z" fill="#2a9d5c"/><rect x="-20" y="-41" width="20" height="5" rx="2.5" fill="#f4fbff"/><circle cx="-26" cy="-57" r="4" fill="#f4fbff"/>
        <path d="M-2 -18L14 -16" stroke="#2a9d5c" stroke-width="6" stroke-linecap="round"/>
        <path d="M-44 -22Q-54 -24 -51 -14L-46 12Q-44 22 -32 22H22Q40 22 44 8Q48 -6 40 -10Q33 -12 33 -5L28 0H-34L-38 -18Z" fill="url(#rnTreno)" stroke="#ffd23f" stroke-width="2.4"/>
        <path d="M-14 11a6 6 0 1 1 6 6" stroke="#ffd23f" stroke-width="1.8" fill="none"/><path d="M16 6l1.6 3.2 3.5 .5-2.5 2.4 .6 3.5-3.2-1.7-3.2 1.7 .6-3.5-2.5-2.4 3.5-.5z" fill="#ffd23f"/>
        <path d="M-30 22V31M16 22V31M-52 31H38Q56 31 56 20Q56 12 48 14" stroke="#ffd23f" stroke-width="3" fill="none" stroke-linecap="round"/>
      </g>
      <g transform="translate(66 70) rotate(-6)"><path d="M0 8V-4a4 4 0 0 1 8 0" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M0 8V-4a4 4 0 0 1 8 0" stroke="#e63946" stroke-width="4.5" fill="none" stroke-dasharray="2.5 3"/></g>
      ${pres(190, 60, 1.1, '#e63946', '#ffd23f', -14)}${pres(142, 30, .85, '#9b5de5', '#7cf2c8', 12)}${pres(92, 44, .9, '#3a86ff', '#ffd23f', 8)}${pres(214, 150, .8, '#2a9d5c', '#fff', -10)}
      ${neve}
      <path d="M0 4Q40 18 80 4T160 4T240 4T320 4" stroke="#1f6b3e" stroke-width="1.6" fill="none"/><g>${[16, 48, 80, 112, 144, 176, 208, 240, 272, 304].map((x, i) => `<ellipse cx="${x}" cy="${9 + (i % 2) * 2}" rx="2.6" ry="3.6" fill="${['#ff3b4e', '#3dff8a', '#ffd23f', '#4dabff', '#ff7ee0'][i % 5]}"/>`).join('')}</g></svg>`;
  },
  antesdameianoite: () => {
    const fogo = (cx, cy, r, cor, n) => Array.from({ length: n }, (_, i) => {
      const a = i / n * Math.PI * 2;
      return `<line x1="${(cx + Math.cos(a) * r * .35).toFixed(1)}" y1="${(cy + Math.sin(a) * r * .35).toFixed(1)}" x2="${(cx + Math.cos(a) * r).toFixed(1)}" y2="${(cy + Math.sin(a) * r).toFixed(1)}" stroke="${cor}" stroke-width="2" stroke-linecap="round"/><circle cx="${(cx + Math.cos(a) * r).toFixed(1)}" cy="${(cy + Math.sin(a) * r).toFixed(1)}" r="1.8" fill="#fff"/>`;
    }).join('');
    const neve = [[30, 40], [70, 90], [120, 30], [52, 150], [98, 128], [140, 70], [20, 110]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#dce9f2" opacity=".7"/>`).join('');
    return `<svg viewBox="0 0 320 200"><defs><radialGradient id="amnB" cx=".38" cy=".45" r=".75"><stop offset="0" stop-color="#8fa3b2"/><stop offset=".5" stop-color="#3f5160"/><stop offset="1" stop-color="#070c11"/></radialGradient><linearGradient id="amnC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0c26"/><stop offset="1" stop-color="#3a2456"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#amnB)"/>
      <rect x="178" y="20" width="132" height="126" fill="url(#amnC)"/>
      <g opacity=".95">${fogo(222, 58, 26, '#ff4d6d', 14)}${fogo(278, 44, 20, '#ffd166', 12)}${fogo(262, 98, 17, '#4cc9f0', 11)}</g>
      <circle cx="222" cy="58" r="30" fill="#ff4d6d" opacity=".12"/><circle cx="278" cy="44" r="24" fill="#ffd166" opacity=".12"/>
      <path d="M178 146V122h14v-18h12v26h10v-38h16v54h10v-30h14v30h12v-22h12v-20h12v60z" fill="#05070c"/>
      <rect x="172" y="14" width="144" height="138" fill="none" stroke="#04070a" stroke-width="9"/><rect x="241" y="14" width="6" height="138" fill="#04070a"/>
      ${neve}
      <circle cx="98" cy="54" r="27" fill="#04070a"/><circle cx="98" cy="54" r="22" fill="#b9c6cf"/>
      <path d="M98 54V36M98 54l-1-16" stroke="#04070a" stroke-width="3.5" stroke-linecap="round"/><circle cx="98" cy="54" r="2.6" fill="#04070a"/>
      <path d="M0 0H320V12H0z M0 168H320V200H0z" fill="#04070a"/>
      <g fill="#04070a"><circle cx="112" cy="104" r="9"/><path d="M103 114h18l2 30 4 14h-28l3-14z"/><path d="M107 150l-6 18h7l5-14zM117 150l4 18h7l-4-18z" /><path d="M104 115l-20 8 2 4 19-6z"/><path d="M120 116l14 16-3 3-14-14z"/><path d="M104 113q-14 2-22 12l3 3q8-8 19-10z"/></g>
      <circle cx="115.5" cy="103" r="1.3" fill="#e8f2f8"/><circle cx="119" cy="103" r="1.1" fill="#e8f2f8"/>
      <rect x="18" y="74" width="34" height="94" fill="#04070a"/><rect x="23" y="80" width="24" height="88" fill="#202b34"/><circle cx="42" cy="124" r="1.8" fill="#9fb3c2"/>
      <text x="20" y="194" font-family="JetBrains Mono,monospace" font-weight="600" font-size="15" fill="#dce9f2">23:59</text></svg>`;
  },
  roledeskate: () => `<svg viewBox="0 0 320 200"><defs><linearGradient id="rsCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2bb8"/><stop offset=".55" stop-color="#ff5fa8"/><stop offset="1" stop-color="#ffc46b"/></linearGradient><linearGradient id="rsRampa" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#39d6e6"/><stop offset="1" stop-color="#7a5bff"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#rsCeu)"/><circle cx="92" cy="92" r="40" fill="#ffe27a"/>
      ${[[0, 84, 34, '#5a2f9a'], [32, 104, 26, '#7a3aa8'], [56, 74, 30, '#4a2790'], [84, 112, 36, '#6b34a0'], [118, 92, 28, '#5a2f9a'], [144, 118, 34, '#7a3aa8']].map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${170 - y}" fill="${c}"/>${Array.from({ length: 8 }, (_, i) => `<rect x="${x + 5 + (i % 2) * 11}" y="${y + 7 + (i >> 1) * 13}" width="6" height="7" fill="${(i + x) % 3 ? '#ffd98a' : '#39255f'}"/>`).join('')}`).join('')}
      <rect y="138" width="180" height="32" fill="#1c1238"/><text x="14" y="164" ${DISP} font-size="27" fill="#ffd23f" stroke="#ff2e7e" stroke-width="5" paint-order="stroke" transform="rotate(-2 80 160)">MIOLIM</text><path d="M128 146l6 12-6 8M142 144l10 10-4 12" stroke="#39f0e0" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M0 170H320V200H0z" fill="#3b2a66"/><path d="M0 176H320" stroke="#ffd23f" stroke-width="2" stroke-dasharray="18 12"/>
      <path d="M150 178Q250 178 262 84H320V200H150z" fill="url(#rsRampa)"/><path d="M196 172Q244 160 256 104" stroke="#fff" stroke-width="5" fill="none" opacity=".55" stroke-linecap="round"/><path d="M262 84H320" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/><path d="M276 120l14-10 14 12-8 18h-16z" fill="#ffd23f"/><path d="M280 160q14-14 30 0" stroke="#ff5fa8" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M150 150Q196 128 206 74" stroke="#fff" stroke-width="2.5" stroke-dasharray="3 7" fill="none" stroke-linecap="round" opacity=".9"/>
      <g transform="translate(204 82) rotate(-24) scale(.94)"><path d="M-42 30q8 1 11 8h54q4-7 12-8" fill="none" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/><circle cx="-22" cy="46" r="5.5" fill="#fff"/><circle cx="16" cy="46" r="5.5" fill="#fff"/>
        <path d="M-4 -6L-24 10L-20 32M2 -6L22 8L15 32" stroke="#26407e" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M-27 33h14M9 33h14" stroke="#ff4d5e" stroke-width="8" stroke-linecap="round"/>
        <path d="M-2 -4L6 -34" stroke="#ffd23f" stroke-width="21" stroke-linecap="round"/><path d="M1 -28L-30 -42M10 -30L32 -8L24 26" stroke="#a56a42" stroke-width="7.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 -10l5-9-7 1 5-10" stroke="#20242c" stroke-width="3" fill="none"/>
        <circle cx="12" cy="-52" r="12.5" fill="#a56a42"/><path d="M-1 -53a13 13 0 0 1 26-3z" fill="#ff4d5e"/><path d="M1 -55l-12 3" stroke="#c93545" stroke-width="5" stroke-linecap="round"/><circle cx="18" cy="-49" r="1.8" fill="#111"/></g>
      <g fill="#fff"><path d="M256 34l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"/><path d="M150 44l1.8 4.200 4.200 1.800-4.200 1.800-1.800 4.200-1.800-4.200-4.200-1.800 4.200-1.800z"/></g></svg>`,
  olhaochinelo: () => {
    const bolas = Array.from({ length: 40 }, (_, i) => `<circle cx="${(i % 10) * 34 + (Math.floor(i / 10) % 2) * 17 + 8}" cy="${Math.floor(i / 10) * 34 + 14}" r="4" fill="#ffd47a"/>`).join('');
    const estrela = (x, y, r, c) => `<polygon points="${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; return (x + Math.cos(a) * q).toFixed(1) + ',' + (y + Math.sin(a) * q).toFixed(1); }).join(' ')}" fill="${c}"/>`;
    return `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#ffe7a8"/>${bolas}
      <path d="M0 0h320v6H0z" fill="#ff9f6b"/><rect x="214" y="22" width="78" height="62" rx="6" fill="#fff"/><rect x="220" y="28" width="66" height="50" rx="3" fill="#7fd3ff"/><circle cx="236" cy="42" r="8" fill="#ffe14d"/><path d="M220 70q33-14 66 0v8h-66z" fill="#7ed957"/><path d="M252 28v50M220 52h66" stroke="#fff" stroke-width="4"/>
      <path d="M250 98q8-12 16-2t16 0q6-10 14 4M254 120l8-10 7 10 7-10 7 10" stroke="#ff3d6e" stroke-width="3.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M262 108q10-14 24-2" stroke="#3fa9ff" stroke-width="3.500" fill="none" stroke-linecap="round"/>
      <path d="M0 132h320v68H0z" fill="#eaa769"/><path d="M0 132h320" stroke="#f08a4b" stroke-width="7"/><path d="M0 150h320M0 172h320" stroke="#d0884a" stroke-width="2"/>
      <ellipse cx="190" cy="176" rx="96" ry="18" fill="#ff6f91"/><ellipse cx="190" cy="176" rx="70" ry="13" fill="#ffc75f"/><ellipse cx="190" cy="176" rx="44" ry="8" fill="#4fc3ff"/>
      <ellipse cx="218" cy="173" rx="18" ry="4" fill="rgba(0,0,0,.18)"/>
      <g transform="translate(218 171) scale(-.8 .8)"><path d="M-8-36l-14 30M8-36l16 28" stroke="#f3c29b" stroke-width="7" stroke-linecap="round"/><ellipse cx="-24" cy="-4" rx="8" ry="4.500" fill="#3fb6ff"/><ellipse cx="25" cy="-6" rx="8" ry="4.500" fill="#3fb6ff"/>
        <rect x="-15" y="-48" width="30" height="16" rx="6" fill="#2f5fd0"/><rect x="-16" y="-78" width="32" height="34" rx="11" fill="#ffcf3f"/><path d="M-16-66h32M-16-56h32" stroke="#fff" stroke-width="3.500" opacity=".6"/>
        <path d="M-10-70L-30-92M10-70l-4 28" stroke="#f3c29b" stroke-width="6.500" stroke-linecap="round"/>
        <circle cx="0" cy="-96" r="22" fill="#f3c29b"/><path d="M-22-99a22 22 0 0 1 44 0z" fill="#5a3a22"/><path d="M-20-112l4-12 6 9 5-11 6 10 5-9 3 12z" fill="#5a3a22"/>
        <path d="M-8-96l7 3M14-96l-7 3" stroke="#2a1a1a" stroke-width="2.500" stroke-linecap="round"/><ellipse cx="3" cy="-83" rx="8" ry="6" fill="#5a1a2a"/><path d="M-4-92v14M10-92v14" stroke="#6fd0ff" stroke-width="3" stroke-linecap="round"/></g>
      ${estrela(200, 70, 8, '#ffe066')}${estrela(240, 66, 6, '#ffffff')}${estrela(222, 54, 6, '#ffe066')}
      <path d="M126 92q30-40 34-34" stroke="#fff" stroke-width="3" stroke-dasharray="2 8" fill="none" stroke-linecap="round"/>
      <g transform="translate(166 72) rotate(-22) scale(.9)"><ellipse cx="-9" cy="0" rx="20" ry="9.500" fill="#d79a5b" stroke="#8a5428" stroke-width="2.500"/><ellipse cx="13" cy="0" rx="17" ry="11.500" fill="#d79a5b" stroke="#8a5428" stroke-width="2.500"/><ellipse cx="-9" cy="0" rx="18" ry="8" fill="#d79a5b"/><path d="M-26-2q22-6 44 0M-24 4q22-3 46 2" stroke="#b7783e" stroke-width="1.500" fill="none"/><path d="M10-12q-6 12 0 24" stroke="#ff3d6e" stroke-width="7" fill="none" stroke-linecap="round"/></g>
      <path d="M144 58l-14-5M140 76l-16 2M146 90l-12 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <path d="M-6 200q4-74 70-80 62 4 70 80z" fill="#ff5d8f"/><path d="M28 200l6-50q30-8 60 0l6 50z" fill="#ffe066"/>
      <path d="M100 158l12-38 6-22" stroke="#f2bf94" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="118" cy="96" r="8" fill="#f7cba3"/>
      <circle cx="54" cy="96" r="30" fill="#6b3a1e"/><circle cx="38" cy="74" r="20" fill="#6b3a1e"/><circle cx="66" cy="108" r="28" fill="#f7cba3"/><path d="M38 102a30 30 0 0 1 48-20l-26 12z" fill="#6b3a1e"/>
      <rect x="36" y="70" width="14" height="11" rx="4" fill="#ff6fc8" transform="rotate(-20 43 75)"/><rect x="52" y="64" width="14" height="11" rx="4" fill="#3fb6ff"/><rect x="68" y="68" width="14" height="11" rx="4" fill="#5fd67a" transform="rotate(22 75 73)"/>
      <ellipse cx="72" cy="104" rx="4.500" ry="5.500" fill="#fff"/><ellipse cx="86" cy="104" rx="4.500" ry="5.500" fill="#fff"/><circle cx="74" cy="104" r="2.800" fill="#3a2010"/><circle cx="88" cy="104" r="2.800" fill="#3a2010"/>
      <path d="M66 94l11 4M93 94l-10 4" stroke="#4a2410" stroke-width="3" stroke-linecap="round"/><ellipse cx="82" cy="122" rx="7" ry="6" fill="#7a1a2a"/>
      <rect x="10" y="10" width="120" height="30" rx="15" fill="#fff" stroke="#ff3d6e" stroke-width="3"/><text x="70" y="31" text-anchor="middle" ${DISP} font-size="15" fill="#ff3d6e">VOLTA AQUI!</text><path d="M40 39l-10 14 22-14z" fill="#fff"/></svg>`;
  },
  blocoabloco: () => {
    // bloco em perspectiva isométrica: x/z em casas, y em blocos, com pinos em losango
    const U = 15, pt = (x, y, z) => [(160 + (x - z) * U * .87).toFixed(1), (150 + (x + z) * U * .5 - y * U).toFixed(1)].join(' ');
    const bl = (x, y, z, w, d, h, c, pinos) => { const [t, e, r] = c, q = (a, f) => `<path d="M${a.join('L')}z" fill="${f}"/>`;
      let s = q([pt(x, y, z + d), pt(x + w, y, z + d), pt(x + w, y + h, z + d), pt(x, y + h, z + d)], e) + q([pt(x + w, y, z), pt(x + w, y, z + d), pt(x + w, y + h, z + d), pt(x + w, y + h, z)], r) + q([pt(x, y + h, z), pt(x + w, y + h, z), pt(x + w, y + h, z + d), pt(x, y + h, z + d)], t);
      if (pinos) for (let i = 0; i < w; i++) for (let k = 0; k < d; k++){ const a = x + i + .5, b = z + k + .5, Y = y + h; s += q([pt(a - .34, Y, b), pt(a, Y, b + .34), pt(a + .34, Y, b), pt(a + .34, Y + .22, b), pt(a, Y + .22, b - .34), pt(a - .34, Y + .22, b)], e) + q([pt(a - .34, Y + .22, b), pt(a, Y + .22, b + .34), pt(a + .34, Y + .22, b), pt(a, Y + .22, b - .34)], '#ffffff66'); }
      return s; };
    const verm = ['#ff5a73', '#f0324f', '#c01c3a'], ama = ['#ffe066', '#ffcf1f', '#e0a800'], azul = ['#6cc4ff', '#2ba4ff', '#1479cc'], verde = ['#8fe07a', '#5cc46a', '#3b9c50'], roxo = ['#b18cff', '#8b57f5', '#6636cc'], lar = ['#ffb066', '#ff8420', '#d0600a'], br = ['#ffffff', '#eef2fb', '#cfd8ec'];
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="babCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f8cff"/><stop offset="1" stop-color="#bdeaff"/></linearGradient></defs><rect width="320" height="200" fill="url(#babCeu)"/>
      <g fill="#fff" opacity=".9"><ellipse cx="52" cy="40" rx="28" ry="10"/><ellipse cx="62" cy="32" rx="16" ry="11"/><ellipse cx="268" cy="54" rx="30" ry="10"/><ellipse cx="256" cy="45" rx="16" ry="11"/></g>
      <ellipse cx="50" cy="176" rx="150" ry="52" fill="#7ed063"/><ellipse cx="280" cy="180" rx="150" ry="58" fill="#5fbf63"/>
      ${bl(-5, -.6, -5, 10, 10, .6, br)}${bl(-4.6, 0, -4.6, 9.2, 9.2, .25, verde)}
      ${bl(-3, .25, -3, 5, 5, 1.2, ama, 1)}${bl(-3, 1.450, -3, 5, 5, 1.2, lar, 1)}${bl(-3, 2.650, -3, 5, 5, 1.2, ama, 1)}
      ${bl(-3.4, 3.850, -3.4, 5.8, 5.8, .5, br)}${bl(-3, 4.350, -3, 5, 5, 1, verm, 1)}${bl(-2, 5.350, -2, 3, 3, 1, verm, 1)}${bl(-1, 6.350, -1, 1, 1, 1.1, roxo, 1)}
      <path d="M${pt(-1.4, .25, 2.02)}L${pt(.2, .25, 2.02)}L${pt(.2, 2.900, 2.02)}L${pt(-1.4, 2.900, 2.02)}z" fill="#8c5230"/><path d="M${pt(2.02, 1.500, 1)}L${pt(2.02, 1.500, -1)}L${pt(2.02, 3.200, -1)}L${pt(2.02, 3.200, 1)}z" fill="#d6f3ff" stroke="#fff" stroke-width="3"/>
      ${bl(2.6, .25, 2.2, 2, 2, 1.1, azul, 1)}${bl(2.6, 1.350, 2.2, 1, 2, 1.1, roxo, 1)}${bl(-4, .25, 3, 1, 1, 1.1, verm, 1)}
      <g transform="translate(262 92) rotate(14)"><g transform="translate(-160 -150)">${bl(-1, 0, -1, 2, 2, 1.2, lar, 1)}</g></g><g transform="translate(60 100) rotate(-16)"><g transform="translate(-160 -150)">${bl(-1.5, 0, -.5, 3, 1, 1.2, azul, 1)}</g></g></svg>`;
  },
  todomundovendo: () => {
    const pessoa = (x, y, k, pele, cab, c1, c2, extra) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-6 -2V14M6 -2V14" stroke="${c2}" stroke-width="8" stroke-linecap="round"/><path d="M-9 17h5M5 17h5" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M-11 -20L-24 -40M11 -20L24 -40" stroke="${pele}" stroke-width="6.500" stroke-linecap="round"/><rect x="-13" y="-27" width="26" height="28" rx="9" fill="${c1}"/><circle cy="-43" r="18" fill="${pele}"/>${cab}<ellipse cx="-6" cy="-41" rx="3" ry="4" fill="#2a1a2e"/><ellipse cx="6" cy="-41" rx="3" ry="4" fill="#2a1a2e"/><path d="M-5 -33q5 5 10 0" stroke="#7c2033" stroke-width="2.200" fill="none" stroke-linecap="round"/>${extra || ''}</g>`;
    const cores = ['#ff4d6d', '#ffd23f', '#54d66a', '#38a3ff', '#ff8a3d', '#a06bff'];
    return `<svg viewBox="0 0 320 200"><defs><linearGradient id="tmvCeu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a78"/><stop offset=".6" stop-color="#7a45e0"/><stop offset="1" stop-color="#ff8fc4"/></linearGradient></defs><rect width="320" height="200" fill="url(#tmvCeu)"/>
      <path d="M40 0L120 150H20zM280 0L200 150H300z" fill="#fff" opacity=".12"/>
      <path d="M0 74q160 34 320 0v60H0z" fill="#ff4d8d"/><path d="M0 98q160 34 320 0v40H0z" fill="#ffb52e"/>${Array.from({ length: 34 }, (_, i) => { const x = (i % 17) * 20 + (i > 16 ? 10 : 0), y = 70 + (i > 16 ? 25 : 0) + 17 * Math.sin(x / 320 * Math.PI); return `<circle cx="${x}" cy="${y.toFixed(1)}" r="5" fill="${['#f6c8a0', '#74441f', '#c4854f'][i % 3]}"/><ellipse cx="${x}" cy="${(y + 10).toFixed(1)}" rx="7" ry="6" fill="${cores[i % 6]}"/>`; }).join('')}
      <path d="M0 132h320v68H0z" fill="#23c4e8"/><path d="M14 150q8-6 16 0M284 146q8-6 16 0M270 186q8-6 16 0M26 188q8-6 16 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="160" cy="170" rx="122" ry="29" fill="#5a2fa0"/><ellipse cx="160" cy="161" rx="122" ry="29" fill="#fff1d6"/><ellipse cx="160" cy="161" rx="84" ry="19" fill="#38d0ff"/>
      <g stroke-linecap="round"><path d="M160 146L268 168" stroke="#fff" stroke-width="11"/><path d="M160 146L268 168" stroke="#ff3048" stroke-width="11" stroke-dasharray="14 18" stroke-linecap="butt"/></g><path d="M150 112h20l5 42h-30z" fill="#7a3fe0"/><circle cx="160" cy="108" r="13" fill="#ffd23f"/>
      ${pessoa(78, 146, .82, '#74441f', '<circle cy="-52" r="19" fill="#231815"/><circle cy="-40" r="15" fill="#74441f"/>', '#ff8a3d', '#fff')}
      ${pessoa(226, 122, .8, '#f6c8a0', '<path d="M-18 -45a18 18 0 0 1 36 0q-18-10-36 0zM-19 -46q-4 14 1 22l5-4v-14zM19 -46q4 14-1 22l-5-4v-14z" fill="#ff5fae"/>', '#2c2a4a', '#1fc8b4')}
      ${pessoa(118, 170, 1.12, '#e0a877', '<path d="M-18 -46a18 18 0 0 1 36 0q-10-9-20-6-9 1-16 6z" fill="#54331f"/>', '#ff4d6d', '#38a3ff', '<path d="M0 -21l2.200 4.500 5 .7-3.600 3.500.9 5-4.500-2.400-4.500 2.400.9-5-3.600-3.500 5-.7z" fill="#fff6d8"/>')}
      <g transform="translate(244 38) rotate(-8)"><path d="M-34-16h24M10-16h24" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M-22-16v10M22-16v10" stroke="#4b3a86" stroke-width="4"/><rect x="-26" y="-10" width="52" height="34" rx="8" fill="#ffd23f"/><rect x="-40" y="-2" width="20" height="20" rx="4" fill="#33235e"/><rect x="-43" y="2" width="8" height="12" rx="2" fill="#8fe6ff"/><circle cx="14" cy="0" r="4" fill="#ff3048"/></g>
      <g transform="rotate(-4 92 34)"><rect x="14" y="12" width="150" height="46" rx="14" fill="#ffd23f"/><text x="89" y="32" text-anchor="middle" ${DISP} font-size="17" fill="#3a1c86">TODO MUNDO</text><text x="89" y="51" text-anchor="middle" ${DISP} font-size="19" fill="#ff2e7e">VENDO</text></g></svg>`;
  }
};

export default ART;
