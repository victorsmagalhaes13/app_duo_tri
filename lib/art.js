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
  ludo: () => `<svg viewBox="0 0 320 200"><rect width="320" height="200" fill="#f5efe1"/>
    <rect x="0" y="0" width="130" height="80" fill="#d64545"/><rect x="190" y="0" width="130" height="80" fill="#2f9e5b"/>
    <rect x="0" y="120" width="130" height="80" fill="#2f6fd6"/><rect x="190" y="120" width="130" height="80" fill="#e9b52f"/>
    <polygon points="130,80 160,100 130,120" fill="#d64545"/><polygon points="190,80 160,100 130,80" fill="#2f9e5b"/>
    <polygon points="190,80 160,100 190,120" fill="#e9b52f"/><polygon points="130,120 160,100 190,120" fill="#2f6fd6"/>
    ${[[30,22],[70,22],[30,52],[70,52]].map(([x,y])=>`<circle cx="${x+10}" cy="${y+6}" r="11" fill="#fff" opacity=".85"/><circle cx="${x+10}" cy="${y+4}" r="8" fill="#a82f2f"/>`).join('')}
    <g transform="translate(232 130) rotate(14)"><rect width="56" height="56" rx="12" fill="#fff" stroke="#00000033"/><circle cx="16" cy="16" r="5"/><circle cx="40" cy="16" r="5"/><circle cx="16" cy="40" r="5"/><circle cx="40" cy="40" r="5"/><circle cx="28" cy="28" r="5"/></g></svg>`,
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
  linhadefogo: () => `<svg viewBox="0 0 320 200"><defs><linearGradient id="lfSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121a30"/><stop offset=".62" stop-color="#2f3560"/><stop offset="1" stop-color="#e2735a"/></linearGradient></defs>
    <rect width="320" height="200" fill="url(#lfSky)"/>
    <polygon points="0,200 0,128 320,128 320,200" fill="#1a2033"/>
    <polygon points="0,30 92,74 92,140 0,176" fill="#2a3150"/><polygon points="92,74 106,80 106,136 92,140" fill="#1f2540"/>
    <polygon points="320,20 236,70 236,142 320,180" fill="#252b48"/>
    <rect x="236" y="96" width="5" height="3" fill="#38e1ff"/><rect x="60" y="88" width="5" height="3" fill="#ff5fd2"/>
    <rect x="118" y="96" width="46" height="36" fill="#c0392b"/><rect x="118" y="96" width="46" height="5" fill="#e0574a"/>
    <path d="M125 101v31M133 101v31M141 101v31M149 101v31M157 101v31" stroke="#8e2a20" stroke-width="2"/>
    <circle cx="214" cy="112" r="20" fill="#a98bff" opacity=".45"/><circle cx="228" cy="102" r="15" fill="#a98bff" opacity=".4"/><circle cx="202" cy="100" r="12" fill="#c7b6ff" opacity=".35"/>
    <g transform="translate(180 96)"><circle cy="-15" r="4.5" fill="#d9b08c"/><rect x="-4" y="-17" width="8" height="2.5" fill="#ff3b3b"/><rect x="-5" y="-11" width="10" height="16" rx="3" fill="#ff7a3d"/><rect x="-4" y="5" width="3" height="10" fill="#262a34"/><rect x="1" y="5" width="3" height="10" fill="#262a34"/></g>
    <g stroke="#7dffb0" stroke-width="2.5" stroke-linecap="round"><path d="M180 69v7M180 86v7M168 81h7M185 81h7"/></g>
    <g transform="translate(258 206) rotate(-16)"><rect x="-30" y="-60" width="34" height="80" rx="6" fill="#2b2f3a"/><rect x="-24" y="-100" width="22" height="46" rx="3" fill="#3c414e"/><rect x="-18" y="-124" width="10" height="28" fill="#1f2229"/><rect x="-25" y="-92" width="24" height="5" fill="#ff6b5a"/></g></svg>`,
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
      <g transform="translate(70 42)"><rect x="-48" y="-17" width="96" height="34" rx="9" fill="#ffd23f"/><text y="7" text-anchor="middle" ${DISP} font-size="20" fill="#1c3f94">2026</text></g></svg>`;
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
  }
};

export default ART;
