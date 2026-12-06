/* Ilha do Náufrago — jogo: sobrevivência, coleta, fabricação, construção, combate, bichos, nativos, missões e interface.
   O mundo e os modelos vêm de mundo.js; as cinemáticas, de cinema.js. */
(function(){
'use strict';
const S = Salao, fx = S.fx, T = window.THREE, $ = id => document.getElementById(id), K = 'ilha-do-naufrago:';
const cv = $('c'), marcas = $('marcas'), g2 = marcas.getContext('2d'), st = $('stage');
function caixaSimples(t, p){ $('cx').innerHTML = `<h2>${t}</h2><p>${p}</p>`; }
if (!T){ caixaSimples('Não deu para carregar o 3D', 'Recarregue a página com internet ligada.'); return; }
let toque = window.matchMedia('(pointer: coarse)').matches, renderer;
try { renderer = new T.WebGLRenderer({canvas: cv, antialias: !toque, powerPreference: 'high-performance'}); }
catch(e){ caixaSimples('Seu navegador não abre jogos em 3D', 'Ative a aceleração de vídeo ou tente outro navegador.'); return; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, toque ? 1.2 : 1.5));
if (toque) st.classList.add('toque');

const PI = Math.PI, TAU = PI * 2, rnd = (a, b) => a + Math.random() * (b - a), ri = n => Math.floor(Math.random() * n), pega = a => a[ri(a.length)];
const angDif = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rumo = (dx, dz) => Math.atan2(dx, dz);
const num = n => Math.floor(n).toLocaleString('pt-BR');
const W = criaIlha(T, toque), {lim, mist, suave} = W;
const cine = criaCinema($('cine'));
const cena = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, .15, 1000);
cena.background = new T.Color('#8ac8e8'); cena.fog = new T.Fog('#8ac8e8', 90, 420); cena.add(W.grupo);
const hemi = new T.HemisphereLight('#e8f4ff', '#6a6a4a', .8), luzSol = new T.DirectionalLight('#fff4e0', .75); cena.add(hemi, luzSol, luzSol.target);
const LUZES = [0, 1, 2].map(() => { const l = new T.PointLight('#ff9a4a', 0, 24, 1.6); cena.add(l); return l; });
const luzTocha = new T.PointLight('#ffb060', 0, 22, 1.5); cena.add(luzTocha);
const astro = (r, cor) => { const m = new T.Mesh(new T.SphereGeometry(r, 16, 10), new T.MeshBasicMaterial({color: cor, fog: false})); cena.add(m); return m; };
const solM = astro(18, '#fff2c0'), luaM = astro(11, '#e8eef8');
const estrelas = (() => {
  const p = []; for (let i = 0; i < 700; i++){ const a = rnd(0, TAU), e = rnd(.06, 1.45), r = 800; p.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  const m = new T.Points(g, new T.PointsMaterial({color: '#ffffff', size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false})); cena.add(m); return m;
})();

/* ---------- regras ---------- */
const ITENS = {madeira: 'Madeira', fibra: 'Fibra', pedra: 'Pedra', couro: 'Couro', metal: 'Metal', fruta: 'Frutinhas', coco: 'Coco', carne: 'Carne crua', peixe: 'Peixe cru', assado: 'Assado', enlatado: 'Enlatado', agua: 'Água', ervas: 'Ervas', bandagem: 'Bandagem', kit: 'Kit médico', flecha: 'Flechas'};
const COMIDA = {assado: {fome: 34, hp: 5}, enlatado: {fome: 28, sede: 4}, fruta: {fome: 9, sede: 3}, coco: {fome: 6, sede: 18}, peixe: {fome: 10, cru: 6}, carne: {fome: 12, cru: 9}};
const BEBIDA = {agua: 38, coco: 18};
const CURA = {kit: {hp: 60, veneno: true}, bandagem: {hp: 35}, ervas: {hp: 12, veneno: true}};
const ESPECIAIS = {radio: 'Rádio quebrado', bateria: 'Bateria', antena: 'Antena', radioOk: 'Rádio consertado'};
const ARMAS = {
  punhos: {nome: 'Punhos', dano: 7, alc: 1.7, arco: 1.4, cd: .5, gasto: 5, corte: 1, mina: .5, desc: 'Melhor que nada'},
  clava: {nome: 'Clava', dano: 17, alc: 2.3, arco: 1.4, cd: .7, gasto: 9, corte: 1, mina: 1, desc: 'Pancada de madeira'},
  machado: {nome: 'Machado de pedra', dano: 22, alc: 2.3, arco: 1.3, cd: .75, gasto: 10, corte: 3, mina: 2, desc: 'Corta árvores e quebra pedras bem mais rápido'},
  lanca: {nome: 'Lança', dano: 30, alc: 3.1, arco: .8, cd: .8, gasto: 9, corte: .6, mina: .5, desc: 'Alcance longo. Também serve para pescar'},
  faca: {nome: 'Faca', dano: 20, alc: 1.9, arco: 1.2, cd: .4, gasto: 6, corte: 1.5, mina: .5, esfola: true, desc: 'Rápida. Tira mais couro dos bichos'},
  facao: {nome: 'Facão', dano: 34, alc: 2.4, arco: 1.3, cd: .55, gasto: 8, corte: 2.5, mina: .8, esfola: true, desc: 'A melhor lâmina da ilha'},
  arco: {nome: 'Arco', tiro: true, dano: 36, cd: .75, gasto: 4, desc: 'Atira flechas. Segure o botão direito para mirar'},
};
const ORDEM_ARMAS = Object.keys(ARMAS);
const CORTE = {arvore: 6, arvore2: 9, palmeira: 5, pedra: 8};
const REG = {arvore: 3, arvore2: 3, palmeira: 3, pedra: 3, arbusto: 1, capim: 1, ervas: 2, pedrinha: 1, tronco: 2};
const ANI = {
  caranguejo: {nome: 'Caranguejo', hp: 12, vel: 1.6, corre: 4.6, dano: 3, cd: 1.3, r: .4, alc: 1, ve: 5, foge: true, carne: 1, couro: 0, cy: .2, wind: .3},
  javali: {nome: 'Javali', hp: 70, vel: 1.5, corre: 7, dano: 11, cd: 1.1, r: .6, alc: 1.5, ve: 13, carne: 3, couro: 2, cy: .65, wind: .35},
  onca: {nome: 'Onça', hp: 110, vel: 1.8, corre: 8.4, dano: 17, cd: 1, r: .6, alc: 1.8, ve: 26, carne: 2, couro: 3, cy: .75, wind: .3},
  cobra: {nome: 'Cobra', hp: 22, vel: .7, corre: 2.6, dano: 6, veneno: 20, cd: 1.4, r: .35, alc: 1.3, ve: 6, carne: 1, couro: 1, cy: .15, wind: .25},
  tubarao: {nome: 'Tubarão', hp: 160, vel: 3, corre: 6.4, dano: 22, cd: 1.5, r: 1, alc: 2.4, ve: 60, carne: 4, couro: 2, cy: -.9, wind: .35, pesado: true},
};
const NAT = {
  guerreiro: {nome: 'Guerreiro', hp: 70, vel: 1.4, corre: 5.6, dano: 12, cd: 1.1, alc: 2.4, r: .42, ve: 24, wind: .4},
  cacador: {nome: 'Caçador', hp: 55, vel: 1.4, corre: 5.2, dano: 8, cd: 2.6, alc: 2, r: .42, ve: 30, wind: .5, arremessa: true, alcT: 26},
  chefe: {nome: 'Chefe Mascarado', hp: 380, vel: 1.3, corre: 4.7, dano: 24, cd: 1.4, alc: 2.9, r: .55, ve: 30, wind: .55, esc: 1.25, pesado: true},
};
const CONS = {
  fogueira: {nome: 'Fogueira', desc: 'Assa carne e peixe, ilumina a noite e espanta os bichos', custo: {madeira: 5, pedra: 4}, hp: 200, r: 1.1},
  cabana: {nome: 'Cabana de palha', desc: 'Dormir até o amanhecer. Se você cair, acorda aqui', custo: {madeira: 20, fibra: 14}, hp: 600, w: 4.4, d: 4.4},
  coletor: {nome: 'Coletor de chuva', desc: 'Junta 1 água a cada 2 horas (até 6)', custo: {madeira: 6, fibra: 6}, hp: 160, r: .9},
  bancada: {nome: 'Bancada', desc: 'Libera arco, flechas, armadura, bolsa e o conserto do rádio', custo: {madeira: 14, pedra: 8}, hp: 260, w: 2.4, d: 1.2},
  muro: {nome: 'Paliçada', desc: 'Muro de estacas que segura nativos e bichos', custo: {madeira: 6}, hp: 420, w: 4, d: .6},
  estacas: {nome: 'Estacas', desc: 'Ferem e atrasam quem passa por cima', custo: {madeira: 4, pedra: 1}, hp: 200, w: 3, d: 1.1, chao: true},
  sinal: {nome: 'Fogueira de sinal', desc: 'Só no topo do vulcão. Acesa à noite, chama o resgate', custo: {madeira: 25, fibra: 12}, hp: 700, r: 2.2},
};
const ORDEM_CONS = Object.keys(CONS);
const CAPS = [60, 100];
const DUR_H = 20; // segundos reais por hora do jogo (um dia = 8 minutos)
const VAR_NAT = [
  {pele: '#8a5a3a', tinta: '#e8e0d0', saia: '#b89a4a', mascara: '#6a4a2a', cabelo: '#1a1210'}, {pele: '#7a4a2e', tinta: '#d83a2a', saia: '#a8884a', mascara: '#8a5a2e', cabelo: '#1a1210'},
  {pele: '#9a6a44', tinta: '#f0c040', saia: '#c8a85a', mascara: '#5a3a1e', cabelo: '#2a1a10'}, {pele: '#6a4026', tinta: '#e8e0d0', saia: '#b89a4a', mascara: '#e8e0d0', cabelo: '#1a1210'},
].map(v => Object.assign(v, {nativo: true}));
const SAQUE = {
  mala: () => pega([{agua: 2, fruta: 2}, {bandagem: 2, fibra: 4}, {enlatado: 2}, {agua: 1, enlatado: 1, bandagem: 1}, {fibra: 6, couro: 1}, {agua: 3}]),
  caixa: () => pega([{enlatado: 3, agua: 2}, {metal: 3, fibra: 4}, {agua: 4}, {enlatado: 2, bandagem: 2}, {metal: 2, enlatado: 1, agua: 1}]),
  porao: () => ({enlatado: 4, agua: 4, metal: 4, bandagem: 2}),
  bagageiro: () => ({kit: 1, agua: 2, arma: 'faca'}),
  cabine: () => ({kit: 1, metal: 2, it: 'radio'}),
  farol: () => ({bandagem: 2, enlatado: 2, it: 'bateria'}),
  casafarol: () => ({agua: 3, fibra: 8, arma: 'facao'}),
  bau: () => ({couro: 4, flecha: 10, it: 'antena'}),
};

/* ---------- estado salvo ---------- */
const NOVO = dif => ({v: 1, dif: dif || 1, x: W.PRAIA.x, z: W.PRAIA.z, h: PI, hora: 7, dia: 1, hp: 100, fome: 72, sede: 60, energia: 100, veneno: 0,
  inv: {}, armas: ['punhos'], arma: 'punhos', tocha: false, tochaOn: false, armadura: 0, bolsa: 0,
  constr: [], cid: 0, cabana: null, colhidos: {}, bagas: {}, abertos: {}, it: {}, aldeia: {vivos: 7, chefe: true}, sacos: [],
  mis: 0, zonas: [], mortosA: 0, mortosN: 0, bebeuLagoa: false, chamado: false, resgatado: false, raidDia: 0});
let J = S.store.get(K + 'jogo', null); const temSalvo = !!(J && J.v === 1);
J = Object.assign(NOVO(), temSalvo ? J : {});
J.aldeia = Object.assign(NOVO().aldeia, J.aldeia); J.it = J.it || {}; if (!J.armas.includes(J.arma)) J.arma = 'punhos';
for (const id in J.colhidos){ const n = W.nos[id]; if (n && J.dia - J.colhidos[id] < REG[n.tipo]) W.poeNo(n, false); else delete J.colhidos[id]; }
for (const id in J.bagas){ const n = W.nos[id]; if (n && J.dia - J.bagas[id] < 1 && n.ok) W.poeBagas(n, false); else delete J.bagas[id]; }

const qtd = k => J.inv[k] || 0;
const usoMoch = () => Object.keys(J.inv).reduce((s, k) => s + (k === 'flecha' ? 0 : J.inv[k] || 0), 0);
const cap = () => CAPS[J.bolsa], livreMoch = () => cap() - usoMoch();
const pode = c => Object.keys(c).every(k => qtd(k) >= c[k]);
function paga(c){ for (const k in c) J.inv[k] = qtd(k) - c[k]; }
const custoTxt = c => Object.keys(c).map(k => `${c[k]} ${ITENS[k].toLowerCase()}`).join(', ');
function ganha(k, n, quieto){
  const c = Math.max(0, Math.min(n, k === 'flecha' ? 999 : livreMoch()));
  if (c){ J.inv[k] = qtd(k) + c; if (!quieto) pop(`+${c} ${ITENS[k]}`); }
  if (c < n && !quieto) S.toast('Mochila cheia', 1300);
  return c;
}
const relogio = () => String(Math.floor(hora)).padStart(2, '0') + ':' + String(Math.floor(hora % 1 * 6) * 10).padStart(2, '0');
function salva(){
  if (!iniciado || J.fim) return; J.x = eu.x; J.z = eu.z; J.h = eu.h; J.hora = hora;
  S.store.set(K + 'jogo', J); placar();
}
function placar(){
  const r = S.store.get(K + 'recorde', 0); if (J.dia > r) S.store.set(K + 'recorde', J.dia);
  $('sDias').textContent = J.dia; $('sAni').textContent = num(J.mortosA); $('sNat').textContent = num(J.mortosN); $('sRec').textContent = Math.max(r, J.dia); $('sRes').textContent = S.store.get(K + 'vitorias', 0);
}

/* ---------- estado da partida ---------- */
let modo = 'menu', iniciado = false, hora = J.hora, tempo = 0, camYaw = J.h, camPit = .2, treme = 0, avT = 0, escuro = 0, zonaAtual = null, lento = 0, meio = 0;
let exausto = false, correTog = false, miraSeg = false, mouseAtk = false, padUsado = false, marcaAcerto = 0, ataque = null, tamborT = 0, avisoAfogo = 0;

/* ---------- partículas ---------- */
const NP = toque ? 260 : 520, part = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({transparent: true, opacity: .9, depthWrite: false}), NP);
part.frustumCulled = false; cena.add(part);
const ps = Array.from({length: NP}, () => ({t: -2})), mz = new T.Matrix4(), cz = new T.Color(); let ip = 0;
for (let i = 0; i < NP; i++){ part.setMatrixAt(i, mz.makeScale(0, 0, 0)); part.setColorAt(i, cz.set('#fff')); }
function solta(x, y, z, vx, vy, vz, vida, r, c, g){ const q = ps[ip = (ip + 1) % NP]; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.t = q.d = vida; q.r = r; q.c = c; q.g = g || 0; }
function passoPart(dt){
  for (let i = 0; i < NP; i++){
    const q = ps[i]; if (q.t <= -1) continue; q.t -= dt;
    if (q.t <= 0){ q.t = -2; part.setMatrixAt(i, mz.makeScale(0, 0, 0)); continue; }
    q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    const k = q.t / q.d, r = q.r * (q.g > 0 ? 1 : q.g < 0 ? 1.8 - k : 1.6 - k * .8); mz.makeScale(r, r, r); mz.setPosition(q.x, q.y, q.z); part.setMatrixAt(i, mz); part.setColorAt(i, cz.set(q.c).multiplyScalar(.55 + k * .45));
  }
  part.instanceMatrix.needsUpdate = true; if (part.instanceColor) part.instanceColor.needsUpdate = true;
}
function sangue(x, y, z, n){ for (let i = 0; i < n; i++) solta(x, y, z, rnd(-2.5, 2.5), rnd(.5, 4), rnd(-2.5, 2.5), rnd(.4, .8), rnd(.05, .12), i % 3 ? '#8a1010' : '#4a0808', 14); }
function lascas(x, y, z, c){ for (let i = 0; i < 7; i++) solta(x + rnd(-.3, .3), y, z + rnd(-.3, .3), rnd(-3, 3), rnd(1, 5), rnd(-3, 3), rnd(.4, .8), rnd(.06, .14), c || '#8a6236', 16); }
function respingo(x, z, n){ for (let i = 0; i < n; i++) solta(x, .1, z, rnd(-2, 2), rnd(2, 5), rnd(-2, 2), rnd(.4, .8), rnd(.06, .14), i % 2 ? '#e8f4f8' : '#9ad0e0', 12); }
function poeira(x, y, z){ for (let i = 0; i < 8; i++) solta(x + rnd(-1, 1), y, z + rnd(-1, 1), rnd(-1, 1), rnd(.5, 1.5), rnd(-1, 1), rnd(.6, 1.1), rnd(.25, .5), '#a89a80'); }
function brasa(x, y, z){ solta(x + rnd(-.3, .3), y, z + rnd(-.3, .3), rnd(-.2, .2), rnd(1, 2.2), rnd(-.2, .2), rnd(.4, .9), rnd(.05, .1), Math.random() < .5 ? '#ffb24a' : '#ff7a2a'); }
function fumaca(x, y, z, k){ solta(x + rnd(-.5, .5) * k, y, z + rnd(-.5, .5) * k, rnd(-.4, .4), rnd(2, 3.5), rnd(-.4, .4), rnd(2.5, 4), rnd(.5, .9) * k, Math.random() < .5 ? '#8a8a8a' : '#6a6a6a', -.4); }

/* textos que sobem quando você pega algo */
const pops = []; function pop(t){ pops.push({t, v: 1.6}); if (pops.length > 6) pops.shift(); S.sfx('chip'); }

/* ---------- você ---------- */
const eu = {x: J.x, z: J.z, y: W.altura(J.x, J.z), h: J.h, v: 0, vx: 0, vz: 0, fase: 0, atq: 0, atqDur: 1, atqFeito: true, atqK: 1, cd: 0, foco: 0, morto: false, descanso: 0, passo: 0, nadando: false, raso: false, mira: false, pose: 0};
const P = W.pessoa({pele: '#d8a47a', camisa: '#e8e0d0', calca: '#4a6a8a', cabelo: '#3a2a1e', sapato: '#5a4a3a', barba: '#6a4a32'}); cena.add(P.g);
let armaM = null; const tochaG = new T.Group(); { const t = W.arma('tocha'); tochaG.add(t); const f = W.chamas(.2); f.position.y = -.55; f.rotation.x = PI; tochaG.add(f); tochaG.userData.f = f; }
function poeArma(){ if (armaM) P.mao.remove(armaM); armaM = W.arma(J.arma); P.mao.add(armaM); }
function poeTocha(){ if (J.tocha && J.tochaOn){ if (!tochaG.parent) P.maoE.add(tochaG); } else if (tochaG.parent) P.maoE.remove(tochaG); }
poeArma(); poeTocha();
const filtroBicho = s => !(s.tipo === 'constr' && s.ref && CONS[s.ref.d.t].chao);
function trocaArma(id){ if (!J.armas.includes(id) || J.arma === id) return; eu.atq = 0; eu.atqFeito = true; J.arma = id; eu.cd = .25; poeArma(); S.sfx('reload', .4); }
function proxArma(d){ const l = ORDEM_ARMAS.filter(a => J.armas.includes(a)); trocaArma(l[(l.indexOf(J.arma) + (d || 1) + l.length) % l.length]); }
function ganhaArma(id){
  if (J.armas.includes(id)) return; J.armas.push(id);
  aviso('Nova arma: ' + ARMAS[id].nome, ARMAS[id].desc); S.sfx('power'); trocaArma(id); chkMis();
}

/* ---------- combate ---------- */
const pivo = new T.Vector3(), mirDir = new T.Vector3(), tmpA = new T.Vector3(), tmpB = new T.Vector3();
let camD = 4.5, camSobe = 0, ultGiro = -9;
// visão: 3ª pessoa (padrão) ou 1ª pessoa (V, botão "Visão" no celular, ou na pausa)
let primeira = S.store.get(K + 'visao', '3p') === '1p';
function alternaVisao(){
  primeira = !primeira; S.store.set(K + 'visao', primeira ? '1p' : '3p');
  camPit = primeira ? 0 : .2; camD = primeira ? .2 : 4.5; camSobe = 0; S.sfx('tick');
  S.toast(primeira ? 'Primeira pessoa' : 'Terceira pessoa', 900); botaoVisao();
}
const emPrimeira = () => primeira && !eu.morto && modo !== 'menu' && modo !== 'cinema';
function botaoVisao(){ const b = $('tV'); if (b) b.textContent = primeira ? '3ª' : '1ª'; const p = $('visao'); if (p) p.textContent = primeira ? 'Visão: 1ª pessoa' : 'Visão: 3ª pessoa'; }
function ataca(){
  if (modo !== 'jogo' || eu.morto) return;
  if (cons.ativo){ poePeca(); return; }
  const A = ARMAS[J.arma];
  if (eu.cd > 0 || eu.atq > 0) return;
  if (A.tiro){
    if (qtd('flecha') <= 0){ eu.cd = .5; S.sfx('tick'); S.toast('Sem flechas: faça mais na Bancada', 1500); return; }
    J.inv.flecha--; eu.cd = A.cd; eu.foco = .8; J.energia = Math.max(0, J.energia - A.gasto); eu.descanso = .5; atiraFlecha(A); return;
  }
  const cansado = J.energia < A.gasto; J.energia = Math.max(0, J.energia - A.gasto); eu.descanso = .7;
  eu.atqK = cansado ? .5 : 1; eu.atq = eu.atqDur = A.cd * (cansado ? 1.6 : 1); eu.cd = eu.atqDur; eu.atqFeito = false; eu.foco = .6; S.sfx('whoosh', .35);
}
function golpe(){
  const A = ARMAS[J.arma]; let n = 0;
  for (const b of bichos){
    if (b.morto) continue; const d = dist(b, eu); if (d > A.alc + b.T.r || Math.abs(b.y - eu.y) > 2.6) continue;
    if (Math.abs(angDif(rumo(b.x - eu.x, b.z - eu.z), eu.h)) > A.arco / 2 && d > .9) continue;
    feriBicho(b, A.dano * eu.atqK * rnd(.9, 1.1), (b.x - eu.x) / (d || 1), (b.z - eu.z) / (d || 1), 1.1 * eu.atqK); n++;
  }
  if (n){ S.sfx('capture'); treme = Math.max(treme, .1); fx.vibrar(25); return; }
  let alvo = null, bd = 9;
  W.pertoNos(eu.x, eu.z, A.alc + 3, q => {
    if (!q.ok || !CORTE[q.tipo]) return; const d = dist(q, eu) - (W.TIPOS[q.tipo].col || .5) * q.s; if (d > A.alc) return;
    if (Math.abs(angDif(rumo(q.x - eu.x, q.z - eu.z), eu.h)) > 1.2 && d > .4) return; if (d < bd){ bd = d; alvo = q; }
  });
  if (alvo) corta(alvo);
}
function corta(n){
  const A = ARMAS[J.arma], pedra = n.tipo === 'pedra', forca = pedra ? A.mina : A.corte;
  if (!n.hp) n.hp = CORTE[n.tipo];
  n.hp -= forca; lascas(n.x, n.y + (pedra ? .7 : 1.3), n.z, pedra ? '#9a948a' : '#8a6236'); S.sfx(pedra ? 'clack' : 'break', .6); treme = Math.max(treme, .05);
  if (pedra){ if (forca >= 1 || Math.random() < .5) ganha('pedra', forca >= 2 ? 2 : 1); }
  else { ganha('madeira', forca >= 2 ? 2 : 1); if (n.tipo === 'palmeira' && Math.random() < .35) ganha('coco', 1); }
  if (J.arma === 'punhos' && !pedra && !J.dicaSoco){ J.dicaSoco = 1; S.toast('Socar árvore funciona, mas um machado de pedra corta três vezes mais rápido', 2600); }
  if (n.hp <= 0){
    n.hp = 0; W.poeNo(n, false); J.colhidos[n.id] = J.dia; poeira(n.x, n.y + .5, n.z); S.sfx('boom', .25);
    if (pedra) ganha('pedra', 2); else { ganha('madeira', n.tipo === 'arvore2' ? 5 : 3); if (n.tipo === 'palmeira') ganha('coco', 2); }
  }
  chkMis();
}
/* flechas e lanças voando */
const projs = [];
function esfera(o, d, cx, cy, cz, r){ const lx = cx - o.x, ly = cy - o.y, lz = cz - o.z, tca = lx * d.x + ly * d.y + lz * d.z; if (tca < 0) return -1; const d2 = lx * lx + ly * ly + lz * lz - tca * tca; return d2 > r * r ? -1 : tca - Math.sqrt(r * r - d2); }
function alvoDaMira(){
  // ponto que a mira cobre: o primeiro bicho na linha da cruz, ou o chão; a flecha sai da mão em direção a ele
  const o = cam.position; let tc = 160;
  for (let t = camD + 1; t < 160; t += 1.5){ tmpA.copy(o).addScaledVector(mirDir, t); if (tmpA.y < W.altura(tmpA.x, tmpA.z)){ tc = t; break; } }
  let b0 = null;
  for (const b of bichos){
    if (b.morto || Math.abs(b.x - eu.x) > 90 || Math.abs(b.z - eu.z) > 90) continue;
    const e = b.T.esc || 1, t = esfera(o, mirDir, b.x, b.y + centroY(b), b.z, b.nat ? .75 * e : b.T.r + .4);
    if (t > camD + .5 && t < tc){ tc = t; b0 = b; }
  }
  return b0 ? tmpA.set(b0.x, b0.y + centroY(b0), b0.z) : tmpA.copy(o).addScaledVector(mirDir, tc);
}
function atiraFlecha(A){
  tmpB.set(eu.x + Math.sin(camYaw) * .5 - Math.cos(camYaw) * .25, eu.y + 1.45, eu.z + Math.cos(camYaw) * .5 + Math.sin(camYaw) * .25);
  let alvo = alvoDaMira(), mel = .2, b0 = null;
  if (toque || padUsado){ for (const b of bichos){ if (b.morto) continue; tmpA.set(b.x, b.y + centroY(b), b.z).sub(cam.position); const d = tmpA.length(); if (d > 70) continue; const a = tmpA.normalize().angleTo(mirDir); if (a < mel){ mel = a; b0 = b; } } }
  if (b0) alvo = tmpA.set(b0.x, b0.y + centroY(b0), b0.z);
  const v = 58, G = 5.4, dx = alvo.x - tmpB.x, dz = alvo.z - tmpB.z, dh = Math.hypot(dx, dz), t = dh / v;
  const vy = (alvo.y - tmpB.y + .5 * G * t * t) / Math.max(.05, t), k = eu.mira ? 1 : 1.04;
  const m = W.flecha(); cena.add(m);
  projs.push({x: tmpB.x, y: tmpB.y, z: tmpB.z, vx: dx / (dh || 1) * v * k, vy, vz: dz / (dh || 1) * v * k, g: G, eu: true, dano: A.dano, m, vida: 5, preso: 0});
  S.sfx('sling', .8); eu.h = camYaw;
}
function lancaDe(b){
  const v = 22, G = 9.8, ox = b.x, oy = b.y + 1.6 * (b.T.esc || 1), oz = b.z;
  const d = Math.hypot(eu.x - ox, eu.z - oz), t = d / v, tx = eu.x + eu.vx * t * .8, tz = eu.z + eu.vz * t * .8, dx = tx - ox, dz = tz - oz, dh = Math.hypot(dx, dz), tt = dh / v;
  const vy = (eu.y + 1.1 - oy + .5 * G * tt * tt) / Math.max(.05, tt), m = W.lancaVoo(); cena.add(m);
  projs.push({x: ox, y: oy, z: oz, vx: dx / (dh || 1) * v + rnd(-.8, .8), vy, vz: dz / (dh || 1) * v + rnd(-.8, .8), g: G, eu: false, dano: 14, m, vida: 4, preso: 0});
  S.sfx('whoosh', .5);
}
const centroY = b => b.nat ? 1.1 * (b.T.esc || 1) : b.T.cy;
function passoProjs(dt){
  for (let i = projs.length - 1; i >= 0; i--){
    const p = projs[i];
    if (p.preso > 0){ p.preso -= dt; if (p.preso <= 0){ cena.remove(p.m); projs.splice(i, 1); } continue; }
    p.vida -= dt; let fim = false;
    const n = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vy, p.vz) * dt / .35)), h = dt / n;
    for (let s = 0; s < n && !fim; s++){
      p.vy -= p.g * h; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h;
      if (p.eu){
        for (const b of bichos){
          if (b.morto) continue; const e = b.T.esc || 1, cy = b.y + centroY(b), r = b.nat ? .5 * e : b.T.r + .25;
          if (Math.abs(p.x - b.x) > r + 1 || Math.abs(p.z - b.z) > r + 1) continue;
          const cab = b.nat && p.y > b.y + 1.45 * e && p.y < b.y + 1.95 * e && Math.hypot(p.x - b.x, p.z - b.z) < .3 * e;
          if (cab || Math.hypot(p.x - b.x, p.y - cy, p.z - b.z) < r + (b.nat ? .35 : 0)){
            const sp = Math.hypot(p.vx, p.vz) || 1; feriBicho(b, p.dano * (cab ? 1.8 : 1) * rnd(.9, 1.1), p.vx / sp, p.vz / sp, .4); if (cab) S.sfx('head');
            fim = true; break;
          }
        }
      } else if (!eu.morto && Math.hypot(p.x - eu.x, p.z - eu.z) < .55 && p.y > eu.y && p.y < eu.y + 1.9){ feriEu(p.dano, null); fim = true; }
      if (fim) break;
      const hc = W.altura(p.x, p.z);
      if (p.y < 0 && hc < 0){ respingo(p.x, p.z, 4); fim = true; break; }
      if (p.y < hc){ p.y = hc + .05; p.preso = 6; break; }
      const sd = W.solidoEm(p.x, p.z); if (sd && p.y < hc + sd.h){ p.preso = 6; if (!p.eu && sd.tipo === 'constr') feriConstr(sd.ref, 6); break; }
    }
    if (fim || p.vida <= 0){ cena.remove(p.m); projs.splice(i, 1); continue; }
    p.m.position.set(p.x, p.y, p.z); if (!p.preso){ tmpA.set(p.x + p.vx, p.y + p.vy, p.z + p.vz); p.m.lookAt(tmpA); }
  }
}
function feriEu(v, b){
  if (eu.morto || modo !== 'jogo') return;
  v *= J.dif * (J.armadura ? .7 : 1); J.hp -= v; treme = Math.max(treme, .18); fx.vibrar(40); S.sfx('hurt');
  $('dor').style.opacity = Math.min(1, .35 + v / 25).toFixed(2);
  if (b && b.T.veneno){ J.veneno = Math.max(J.veneno, b.T.veneno); aviso('Picada de cobra!', 'Veneno: use ervas ou o kit médico (H)', true); }
  if (J.hp <= 0) morre();
}

/* ---------- bichos e nativos ---------- */
const bichos = [];
let aldeiaAtiva = false;
function criaBicho(tipo, x, z, o = {}){
  const nat = !!NAT[tipo], Tt = nat ? NAT[tipo] : ANI[tipo];
  let m;
  if (nat){ m = W.pessoa(Object.assign({}, tipo === 'chefe' ? {nativo: true, pele: '#6a4026', tinta: '#d83a2a', saia: '#d8b85a', mascara: '#e8e0d0', cabelo: '#1a1210', cocar: true} : pega(VAR_NAT), {esc: Tt.esc || rnd(.95, 1.05)})); m.mao.add(W.arma(tipo === 'chefe' ? 'clava' : 'lanca')); if (tipo === 'chefe') m.mao.children[0].scale.setScalar(1.5); }
  else m = W.animal(tipo);
  const hp = Tt.hp * (nat ? (.8 + J.dif * .2) : 1);
  const b = {tipo, nat, T: Tt, m, x, z, y: W.altura(x, z), h: rnd(0, TAU), hp, max: hp, estado: 'vaga', ax: x, az: z, t: rnd(.5, 3), cd: rnd(0, 1), atq: 0, atord: 0, ferido: 0, fase: rnd(0, 9), morto: 0, v: 0,
    raid: !!o.raid, aldeia: !!o.aldeia, casa: o.casa || {x, z}, saq: false};
  if (tipo === 'tubarao') b.y = -1.4;
  cena.add(m.g); bichos.push(b); return b;
}
function tiraBicho(b){ const i = bichos.indexOf(b); if (i >= 0) bichos.splice(i, 1); cena.remove(b.m.g); }
function alerta(x, z, r){ for (const b of bichos) if (b.nat && !b.morto && Math.hypot(b.x - x, b.z - z) < r){ b.estado = 'caca'; b.ferido = Math.max(b.ferido, 4); } }
function feriBicho(b, dano, dx, dz, emp){
  if (b.morto) return;
  b.hp -= dano; b.ferido = 10; marcaAcerto = .2; S.sfx('hit');
  if (!b.T.pesado){ b.x += dx * emp * .6; b.z += dz * emp * .6; W.empurra(b, b.T.r, filtroBicho); b.atord = .3; }
  sangue(b.x, b.y + Math.max(.3, centroY(b)), b.z, 6);
  if (b.nat){ b.estado = 'caca'; alerta(b.x, b.z, 30); }
  else if (b.T.foge || (b.hp < b.max * .3 && b.tipo !== 'onca' && b.tipo !== 'tubarao')){ b.estado = 'foge'; b.t = 4; }
  else b.estado = 'caca';
  if (b.hp <= 0) mataBicho(b);
}
function mataBicho(b){
  b.morto = .001; b.atq = 0; S.sfx(b.nat ? 'hurt' : 'thud', 1, b.nat ? .7 : 1);
  if (b.nat){
    J.mortosN++;
    if (b.aldeia){ if (b.tipo === 'chefe'){ J.aldeia.chefe = false; aviso('O Chefe Mascarado caiu!', 'O baú da aldeia está destrancado'); S.sfx('power'); } else J.aldeia.vivos = Math.max(0, J.aldeia.vivos - 1); }
    if (Math.random() < .5) ganha('fibra', 2, true); if (J.armas.includes('arco') && Math.random() < .6) ganha('flecha', 2, true);
  } else J.mortosA++;
  placar(); chkMis();
}
function carneia(b){
  const A = ANI[b.tipo]; if (livreMoch() <= 0){ S.toast('Mochila cheia', 1200); return; }
  ganha('carne', A.carne); if (A.couro) ganha('couro', A.couro + (ARMAS[J.arma].esfola ? 1 : 0)); b.saq = true; b.morto = Math.max(b.morto, 1); sangue(b.x, b.y + .3, b.z, 8); S.sfx('capture', .6);
}
function fogoPerto(x, z, r){
  let best = null, bd = r;
  for (const rt of constrRT){ if (rt.d.t !== 'fogueira' && !(rt.d.t === 'sinal' && J.chamado)) continue; const d = Math.hypot(rt.d.x - x, rt.d.z - z); if (d < bd){ bd = d; best = rt.d; } }
  return best;
}
function anda(b, ax, az, vel, dt){
  const dx = ax - b.x, dz = az - b.z, n = Math.hypot(dx, dz); if (n < .3){ b.v = 0; return null; }
  b.h += angDif(rumo(dx, dz), b.h) * Math.min(1, dt * (b.tipo === 'tubarao' ? 2.5 : 7));
  const px = b.x, pz = b.z; b.x += Math.sin(b.h) * vel * dt; b.z += Math.cos(b.h) * vel * dt;
  const bate = b.tipo === 'tubarao' ? null : W.empurra(b, b.T.r, filtroBicho);
  const hh = W.altura(b.x, b.z);
  if (b.tipo === 'tubarao' ? hh > -2.4 : (hh < -.8 || W.naLagoa(b.x, b.z))){ b.x = px; b.z = pz; b.t = 0; }
  b.v = vel; return bate;
}
function vagueia(b, dt, raio){
  if (b.t <= 0){
    b.t = rnd(3, 8); const c = raio ? b.casa : b;
    for (let k = 0; k < 6; k++){ const a = rnd(0, TAU), r = rnd(4, raio || 14), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, h = W.altura(x, z); if (b.tipo === 'tubarao' ? h < -4 : h > .4){ b.ax = x; b.az = z; break; } }
  }
  if (Math.hypot(b.ax - b.x, b.az - b.z) > 1) anda(b, b.ax, b.az, b.T.vel, dt); else b.v = 0;
}
function comecaAtaque(b, alvoC){ b.atq = b.T.wind; b.cd = b.T.cd; b.alvoC = alvoC || null; b.v = 0; }
function persegue(b, d, dt){
  const Tt = b.T;
  if (b.tipo === 'tubarao' && !eu.nadando){ b.estado = 'vaga'; return; }
  if (Tt.arremessa){
    if (b.cd <= 0 && d < Tt.alcT && d > 5){ b.lanca = true; comecaAtaque(b); return; }
    if (d < 8) anda(b, b.x + (b.x - eu.x), b.z + (b.z - eu.z), Tt.vel * 2, dt);
    else if (d > 18) anda(b, eu.x, eu.z, Tt.corre, dt);
    else { b.h += angDif(rumo(eu.x - b.x, eu.z - b.z), b.h) * Math.min(1, dt * 6); b.v = 0; }
    if (d < Tt.alc + .6 && b.cd <= 0){ b.lanca = false; comecaAtaque(b); }
    return;
  }
  if (d < Tt.alc + .3 && b.cd <= 0){ b.h = rumo(eu.x - b.x, eu.z - b.z); comecaAtaque(b); return; }
  const vel = b.tipo === 'onca' && d > 12 && b.ferido <= 0 ? Tt.vel * 1.7 : b.tipo === 'cobra' && d > 4 ? Tt.vel : Tt.corre;
  if (d > Tt.alc * .7) { const bate = anda(b, eu.x, eu.z, vel, dt); if (bate && bate.tipo === 'constr' && b.nat && b.cd <= 0) comecaAtaque(b, bate.ref); }
  else { b.h += angDif(rumo(eu.x - b.x, eu.z - b.z), b.h) * Math.min(1, dt * 8); b.v = 0; }
}
function passoBicho(b, dt){
  const Tt = b.T, d = eu.morto || modo !== 'jogo' ? 999 : Math.hypot(b.x - eu.x, b.z - eu.z);
  b.cd -= dt; b.t -= dt; b.ferido -= dt; b.atord -= dt;
  if (b.atq > 0){
    b.atq -= dt; if (b.atord > 0){ b.atq = 0; return; }
    if (b.alvoC){ b.h += angDif(rumo(b.alvoC.d.x - b.x, b.alvoC.d.z - b.z), b.h) * Math.min(1, dt * 8); }
    else b.h += angDif(rumo(eu.x - b.x, eu.z - b.z), b.h) * Math.min(1, dt * 6);
    if (b.atq <= 0){
      if (b.alvoC){ if (constrRT.includes(b.alvoC)) feriConstr(b.alvoC, Tt.dano * .7); b.alvoC = null; }
      else if (b.lanca){ lancaDe(b); b.lanca = false; }
      else if (d < Tt.alc + .8 && Math.abs(b.y - eu.y) < 2.4) feriEu(Tt.dano, b);
    }
    return;
  }
  // estacas no chão ferem quem passa
  for (const rt of constrRT) if (rt.d.t === 'estacas' && b.tipo !== 'tubarao' && Math.abs(b.x - rt.d.x) < 1.8 && Math.abs(b.z - rt.d.z) < 1.8){ b.hp -= 14 * dt; if (Math.random() < dt * 3) sangue(b.x, b.y + .5, b.z, 2); if (b.hp <= 0){ mataBicho(b); return; } }
  const noite = escuro > .5;
  let ve = Tt.ve * (b.nat ? (noite ? (J.tocha && J.tochaOn ? 1.2 : .6) : 1) : (b.tipo === 'onca' && noite ? 1.4 : 1));
  if (!b.nat){
    const fogo = b.tipo !== 'tubarao' && b.tipo !== 'caranguejo' ? fogoPerto(b.x, b.z, 9) : null;
    if (fogo && b.estado !== 'foge'){ b.estado = 'foge'; b.t = 3; b.fogeDe = fogo; }
    if (b.estado === 'foge'){
      const de = b.fogeDe || eu; anda(b, b.x + (b.x - de.x) * 3, b.z + (b.z - de.z) * 3, Tt.corre, dt);
      if (b.t <= 0 && (d > 18 || b.tipo === 'caranguejo')){ b.estado = 'vaga'; b.fogeDe = null; }
      return;
    }
    if (b.estado === 'caca'){ if ((d > ve * 2.2 && b.ferido <= 0) || eu.morto){ b.estado = 'vaga'; return; } persegue(b, d, dt); return; }
    vagueia(b, dt, b.tipo === 'tubarao' ? 40 : 0);
    if (b.tipo === 'caranguejo'){ if (d < Tt.ve){ b.estado = 'foge'; b.t = 2; } }
    else if (b.tipo === 'tubarao'){ if (eu.nadando && d < ve) b.estado = 'caca'; }
    else if (d < ve && !eu.morto) b.estado = 'caca';
    return;
  }
  // nativos
  const naAldeia = Math.hypot(eu.x - W.ALDEIA.x, eu.z - W.ALDEIA.z) < 52;
  if (b.raid){
    if (d < 24 || b.ferido > 0){ persegue(b, d, dt); return; }
    let alvo = null, bd = 1e9;
    for (const rt of constrRT){ if (CONS[rt.d.t].chao || (ataque && ataque.final && rt.d.t !== 'sinal')) continue; const dd = Math.hypot(rt.d.x - b.x, rt.d.z - b.z); if (dd < bd){ bd = dd; alvo = rt; } }
    if (alvo){ const rr = CONS[alvo.d.t].r || Math.max(CONS[alvo.d.t].w, CONS[alvo.d.t].d) / 2; if (bd - rr < Tt.alc && b.cd <= 0) comecaAtaque(b, alvo); else { const bate = anda(b, alvo.d.x, alvo.d.z, Tt.corre * .8, dt); if (bate && bate.tipo === 'constr' && b.cd <= 0) comecaAtaque(b, bate.ref); } }
    else if (ataque) anda(b, ataque.alvo.x, ataque.alvo.z, Tt.corre * .8, dt);
    else persegue(b, d, dt);
    return;
  }
  if (b.estado === 'caca'){
    if ((d > 75 && b.ferido <= 0) || eu.morto){ b.estado = 'volta'; return; }
    persegue(b, d, dt); return;
  }
  if (b.estado === 'volta'){ anda(b, b.casa.x, b.casa.z, Tt.corre * .7, dt); if (Math.hypot(b.x - b.casa.x, b.z - b.casa.z) < 20) b.estado = 'vaga'; return; }
  vagueia(b, dt, 34);
  if (d < (naAldeia ? 46 : ve) && !eu.morto){ b.estado = 'caca'; alerta(b.x, b.z, 40); if (!J.dicaAldeia){ J.dicaAldeia = 1; aviso('Mascarados!', 'Eles defendem a aldeia. Fuja ou lute', true); } }
}
function animaBicho(b, dt){
  const m = b.m, Tt = b.T;
  if (b.tipo === 'tubarao'){ const alvo = b.estado === 'caca' ? -.75 : -1.5; b.y = mist(b.y, alvo, Math.min(1, dt * 2)); }
  else b.y = W.altura(b.x, b.z);
  m.g.position.set(b.x, b.y, b.z); m.g.rotation.y = b.h;
  b.fase += dt * (2 + b.v * 2.2); const s = Math.sin(b.fase), a = Math.min(1, b.v / 3) * .7;
  if (b.nat){
    m.pE.rotation.x = s * a; m.pD.rotation.x = -s * a; m.corpo.position.y = .9 + Math.abs(Math.cos(b.fase)) * .05 * a; m.bE.rotation.x = -s * a * .7;
    if (b.atq > 0){ const k = 1 - b.atq / Tt.wind; m.bD.rotation.x = b.lanca ? mist(-.4, -2.9, k) : k < .7 ? mist(-.3, -2.7, k / .7) : mist(-2.7, -.6, (k - .7) / .3); }
    else m.bD.rotation.x = b.estado === 'caca' ? -1.2 + s * .1 : s * a * .7 - .2;
    m.cab.rotation.y = 0;
    return;
  }
  if (b.tipo === 'cobra'){
    const ss = m.seg; ss[0].position.set(0, .12 + (b.atq > 0 ? .25 : 0), .2 + (b.atq > 0 ? .25 : 0));
    for (let i = 1; i < ss.length; i++) ss[i].position.set(Math.sin(b.fase * 1.5 - i * .8) * .16 * Math.min(1, i / 3), .08, -i * .17);
    return;
  }
  if (b.tipo === 'tubarao'){ if (m.cauda) m.cauda.rotation.y = Math.sin(b.fase * 1.5) * .5; return; }
  m.pernas.forEach((p, i) => { p.rotation.x = (i % 2 ? s : -s) * a * (b.tipo === 'caranguejo' ? 0 : 1); if (b.tipo === 'caranguejo') p.rotation.y = s * .4 * (i < 3 ? 1 : -1); });
  if (m.cab) m.cab.rotation.x = b.atq > 0 ? -.4 * Math.sin((1 - b.atq / Tt.wind) * PI) : Math.sin(b.fase * .5) * .05;
  if (m.cauda) m.cauda.rotation.z = Math.sin(b.fase * 1.3) * .3;
  m.corpo.position.y = Math.abs(Math.cos(b.fase)) * .04 * a;
  if (b.atq > 0) m.corpo.position.z = Math.sin((1 - b.atq / Tt.wind) * PI) * .35; else m.corpo.position.z = 0;
}
function animaMorto(b, dt){
  const m = b.m; b.y = b.tipo === 'tubarao' ? Math.min(-.3, b.y + dt) : W.altura(b.x, b.z);
  m.g.position.set(b.x, b.y - Math.max(0, b.morto - (b.nat ? 12 : 46)) * .4, b.z); m.g.rotation.z = mist(m.g.rotation.z, b.tipo === 'tubarao' ? PI : PI / 2, Math.min(1, dt * 5));
  if (b.nat){ m.corpo.position.y = mist(m.corpo.position.y, .2, Math.min(1, dt * 5)); }
}
function passoBichos(dt){
  for (let i = bichos.length - 1; i >= 0; i--){
    const b = bichos[i];
    if (b.morto){ b.morto += dt; animaMorto(b, dt); if (b.morto > (b.saq ? 3 : b.nat ? 15 : 50)) tiraBicho(b); continue; }
    passoBicho(b, dt); if (!b.morto) animaBicho(b, dt);
  }
}
const MAXA = toque ? 14 : 22; let spT = 0;
function povoa(dt, forca){
  spT -= dt; if (spT > 0 && !forca) return; spT = .7;
  for (const b of [...bichos]) if (!b.raid && !b.aldeia && !b.morto && dist(b, eu) > (b.tipo === 'tubarao' ? 110 : 190)) tiraBicho(b);
  const soltos = bichos.filter(b => !b.nat && !b.morto), tub = soltos.filter(b => b.tipo === 'tubarao').length;
  if (eu.nadando && W.altura(eu.x, eu.z) < -3 && tub < 2 && !W.naLagoa(eu.x, eu.z)){
    for (let k = 0; k < 8; k++){ const a = rnd(0, TAU), r = rnd(35, 55), x = eu.x + Math.sin(a) * r, z = eu.z + Math.cos(a) * r; if (W.altura(x, z) < -5){ const b = criaBicho('tubarao', x, z); b.estado = 'caca'; if (!J.dicaTub){ J.dicaTub = 1; aviso('Barbatana na água!', 'Tubarão! Nade rápido para o raso ou lute com a lança', true); } break; } }
  }
  if (soltos.length - tub < MAXA){
    const a = rnd(0, TAU), r = rnd(55, 125), x = eu.x + Math.sin(a) * r, z = eu.z + Math.cos(a) * r, h = W.altura(x, z), q = Math.random(), noite = escuro > .5;
    let tipo = null;
    if (Math.hypot(x - W.ALDEIA.x, z - W.ALDEIA.z) < 75 || fogoPerto(x, z, 18) || W.naLagoa(x, z)) tipo = null;
    else if (h > .2 && h < 2.2) tipo = q < .65 ? 'caranguejo' : null;
    else if (h >= 2.2 && h < 55){
      const sv = W.selvaK(x, z);
      if (sv > .55) tipo = q < (noite ? .3 : .13) ? 'onca' : q < .45 ? 'cobra' : q < .75 ? 'javali' : null;
      else tipo = q < .45 ? 'javali' : q < .52 && noite ? 'onca' : null;
    }
    if (tipo) criaBicho(tipo, x, z);
  }
  const da = dist(eu, W.ALDEIA);
  if (da < 210 && !aldeiaAtiva){
    aldeiaAtiva = true; const n = J.aldeia.vivos;
    for (let i = 0; i < n; i++){ const a = rnd(0, TAU), r = rnd(6, 32); criaBicho(i % 3 === 1 ? 'cacador' : 'guerreiro', W.ALDEIA.x + Math.sin(a) * r, W.ALDEIA.z + Math.cos(a) * r, {aldeia: true, casa: W.ALDEIA}); }
    if (J.aldeia.chefe){ const c = W.CABANAS_ALD[0]; criaBicho('chefe', mist(c.x, W.ALDEIA.x, .3), mist(c.z, W.ALDEIA.z, .3), {aldeia: true, casa: W.ALDEIA}); }
  } else if (da > 260 && aldeiaAtiva){ aldeiaAtiva = false; for (const b of [...bichos]) if (b.aldeia && !b.morto) tiraBicho(b); }
}
/* ataques dos mascarados ao acampamento (e a noite final no vulcão) */
function centroAcampamento(){
  const c = J.constr.find(q => q.id === J.cabana) || J.constr.find(q => q.t !== 'sinal'); return c ? {x: c.x, z: c.z} : null;
}
function iniciaAtaque(final, onda){
  const alvo = final ? {x: W.PICO.x, z: W.PICO.z} : centroAcampamento(); if (!alvo) return;
  const n = final ? Math.min(10, 3 + onda + Math.floor(J.dia / 3)) : Math.min(8, 2 + Math.floor(J.dia / 2));
  const base = rumo(W.ALDEIA.x - alvo.x, W.ALDEIA.z - alvo.z);
  let c = 0;
  for (let t = 0; t < 80 && c < n; t++){
    const a = base + rnd(-.9, .9) + (final ? rnd(-2, 2) : 0), r = rnd(65, 90), x = alvo.x + Math.sin(a) * r, z = alvo.z + Math.cos(a) * r, h = W.altura(x, z);
    if (h < 1 || W.naLagoa(x, z) || !W.livre(x - .5, z - .5, x + .5, z + .5)) continue;
    const b = criaBicho(c % 3 === 2 ? 'cacador' : 'guerreiro', x, z, {raid: true}); b.estado = 'raid'; c++;
  }
  ataque = {alvo, final}; tamborT = 0;
  if (final) aviso(onda ? 'Mais mascarados!' : 'Os mascarados viram o fogo!', 'Defenda a fogueira de sinal até o amanhecer', true);
  else aviso('Tambores na mata!', 'Os mascarados estão vindo para o seu acampamento', true);
  S.sfx('lose');
}
function fimAtaque(){ if (!ataque) return; ataque = null; for (const b of [...bichos]) if (b.raid && !b.morto) tiraBicho(b); }

/* ---------- construções ---------- */
const constrRT = [];
function criaConstrRT(d){
  const C = CONS[d.t], o = W.constr(d.t), y = W.altura(d.x, d.z);
  o.g.position.set(d.x, y - .05, d.z); o.g.rotation.y = d.r * PI / 2; cena.add(o.g);
  const rt = {d, g: o.g, fogo: o.fogo, agua: o.agua, s: null};
  if (!C.chao) rt.s = C.r ? W.circulo(d.x, d.z, C.r, 2.5, 'constr', rt) : W.caixaRot(d.x, d.z, C.w, C.d, d.r, 2.6, 'constr', rt);
  if (rt.agua) rt.agua.visible = (d.agua || 0) > 0;
  if (d.t === 'sinal' && rt.fogo) rt.fogo.visible = J.chamado;
  constrRT.push(rt); return rt;
}
function removeConstr(rt){
  const i = constrRT.indexOf(rt); if (i < 0) return; constrRT.splice(i, 1); cena.remove(rt.g); if (rt.s) W.tira(rt.s);
  const j = J.constr.indexOf(rt.d); if (j >= 0) J.constr.splice(j, 1);
  if (J.cabana === rt.d.id){ const c = J.constr.find(q => q.t === 'cabana'); J.cabana = c ? c.id : null; }
}
function feriConstr(rt, v){
  if (!constrRT.includes(rt)) return;
  rt.d.hp -= v; if (dist(rt.d, eu) < 45) S.sfx('break', .4); lascas(rt.d.x, 1, rt.d.z);
  if (rt.d.hp <= 0){
    const C = CONS[rt.d.t]; poeira(rt.d.x, .5, rt.d.z); removeConstr(rt);
    if (rt.d.t === 'sinal'){ J.chamado = false; ondas = null; chkMis(); aviso('A fogueira de sinal caiu!', 'Reconstrua no topo e chame de novo pelo rádio', true); fimAtaque(); }
    else S.toast(`Os mascarados destruíram: ${C.nome.toLowerCase()}`, 2200);
    salva();
  }
}
const cons = {ativo: false, t: 'fogueira', r: 0, x: 0, z: 0, ok: false, motivo: '', fant: null};
const matFant = new T.MeshBasicMaterial({color: '#7affa0', transparent: true, opacity: .45, depthWrite: false});
function entraCons(t){
  if (modo !== 'jogo' || eu.morto) return; if (eu.nadando){ S.toast('Não dá para construir nadando', 1300); return; }
  cons.ativo = true; if (t) cons.t = t; montaFant(); S.sfx('tick');
}
function saiCons(){ cons.ativo = false; if (cons.fant){ cena.remove(cons.fant); cons.fant = null; } }
function montaFant(){ if (cons.fant) cena.remove(cons.fant); const o = W.constr(cons.t); o.g.traverse(q => { if (q.isMesh) q.material = matFant; }); cons.fant = o.g; cena.add(o.g); }
function proxPeca(d){ cons.t = ORDEM_CONS[(ORDEM_CONS.indexOf(cons.t) + (d || 1) + ORDEM_CONS.length) % ORDEM_CONS.length]; montaFant(); S.sfx('tick'); }
function giraPeca(){ cons.r = (cons.r + 1) % 4; S.sfx('tick'); }
function passoCons(){
  if (!cons.ativo) return;
  const C = CONS[cons.t], ext = C.r || Math.max(C.w, C.d) / 2, k = ext + 1.8;
  cons.x = eu.x + Math.sin(camYaw) * k; cons.z = eu.z + Math.cos(camYaw) * k;
  if (cons.t === 'sinal' && dist(cons, W.PICO) < 9){ cons.x = W.PICO.x; cons.z = W.PICO.z; }
  const y = W.altura(cons.x, cons.z), imp = cons.r % 2, hw = C.r || (imp ? C.d : C.w) / 2, hd = C.r || (imp ? C.w : C.d) / 2;
  const cantos = [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]].map(([a, b]) => W.altura(cons.x + a, cons.z + b));
  let m = '';
  if (y < .4 || cantos.some(h => h < .1) || W.naLagoa(cons.x, cons.z)) m = 'Na água não dá';
  else if (Math.max(...cantos) - Math.min(...cantos) > 1.4) m = 'Chão muito inclinado';
  else if (cons.t === 'sinal' && dist(cons, W.PICO) > 12) m = 'Só no topo do vulcão (siga o marco de pedras)';
  else if (cons.t === 'sinal' && J.constr.some(q => q.t === 'sinal')) m = 'Já existe uma fogueira de sinal';
  else if (dist(cons, W.ALDEIA) < 62) m = 'Perto demais da aldeia';
  else if (!W.livre(cons.x - hw, cons.z - hd, cons.x + hw, cons.z + hd, .1)) m = 'Tem algo no caminho';
  else if (Math.hypot(eu.x - cons.x, eu.z - cons.z) < ext + .2) m = 'Saia de cima';
  else if (!pode(C.custo)) m = 'Falta: ' + custoTxt(Object.fromEntries(Object.entries(C.custo).filter(([q, v]) => qtd(q) < v).map(([q, v]) => [q, v - qtd(q)])));
  cons.ok = !m; cons.motivo = m;
  cons.fant.position.set(cons.x, y, cons.z); cons.fant.rotation.y = cons.r * PI / 2; matFant.color.set(cons.ok ? '#7affa0' : '#ff7a6a');
}
function poePeca(){
  if (!cons.ok){ S.sfx('error'); S.toast(cons.motivo, 1300); return; }
  const C = CONS[cons.t]; paga(C.custo);
  const d = {id: ++J.cid, t: cons.t, x: +cons.x.toFixed(2), z: +cons.z.toFixed(2), r: cons.r, hp: C.hp};
  J.constr.push(d); criaConstrRT(d); S.sfx('thud'); poeira(d.x, .3, d.z);
  if (d.t === 'cabana'){ J.cabana = d.id; aviso('Cabana pronta', toque ? 'À noite, toque em Usar nela para dormir' : 'À noite, aperte F nela para dormir. Se você cair, acorda aqui'); }
  if (d.t === 'sinal') aviso('Fogueira de sinal pronta', J.it.radioOk ? 'Depois das 18h, acenda e chame pelo rádio' : 'Falta o rádio consertado para chamar o resgate');
  if (C.chao || d.t === 'muro'){ /* continua pondo */ } else saiCons();
  chkMis(); salva();
}
function desmonta(){
  let best = null, bd = 3.5; for (const rt of constrRT){ const d = dist(rt.d, eu); if (d < bd){ bd = d; best = rt; } }
  if (!best){ S.toast('Chegue perto de uma construção para desmontar', 1300); return; }
  const C = CONS[best.d.t];
  if (best.d.t === 'sinal' && J.chamado){ S.toast('Não dá para desmontar o sinal aceso', 1400); return; }
  for (const k in C.custo) ganha(k, Math.floor(C.custo[k] / 2), true);
  removeConstr(best); S.sfx('break'); S.toast(`${C.nome} desmontada: metade do material voltou`, 1500); salva();
}
const pertoDe = t => constrRT.find(rt => rt.d.t === t && dist(rt.d, eu) < 6);

/* ---------- coleta, saque e consumo ---------- */
function colhe(n){
  if (livreMoch() <= 0){ S.toast('Mochila cheia', 1200); return; }
  const esc = () => { W.poeNo(n, false); J.colhidos[n.id] = J.dia; };
  if (n.tipo === 'arbusto'){ if (n.fruta){ ganha('fruta', 2); ganha('fibra', 1); W.poeBagas(n, false); J.bagas[n.id] = J.dia; } else { ganha('fibra', 2); esc(); } }
  else if (n.tipo === 'capim'){ ganha('fibra', 3); esc(); }
  else if (n.tipo === 'ervas'){ ganha('ervas', Math.random() < .4 ? 2 : 1); esc(); }
  else if (n.tipo === 'pedrinha'){ ganha('pedra', 2); esc(); }
  else if (n.tipo === 'tronco'){ ganha('madeira', 3); esc(); }
  lascas(n.x, n.y + .4, n.z, n.tipo === 'pedrinha' ? '#9a948a' : '#5a8a3a'); chkMis();
}
const sacosRT = [];
function criaSacoRT(s){ const m = W.saco(); m.position.set(s.x, Math.max(W.altura(s.x, s.z), -.2), s.z); cena.add(m); sacosRT.push({s, m}); }
function soltaSaco(x, z, inv){ const s = {x: +x.toFixed(2), z: +z.toFixed(2), inv}; J.sacos.push(s); criaSacoRT(s); }
function pegaSaco(q){
  let sobra = false;
  for (const k in q.s.inv){ const c = ganha(k, q.s.inv[k], true); q.s.inv[k] -= c; if (q.s.inv[k] > 0) sobra = true; else delete q.s.inv[k]; }
  S.sfx('coin'); if (sobra){ S.toast('Mochila cheia: parte ficou no saco', 1500); return; }
  cena.remove(q.m); sacosRT.splice(sacosRT.indexOf(q), 1); J.sacos.splice(J.sacos.indexOf(q.s), 1); chkMis(); salva();
}
const pontoId = id => W.PONTOS.find(p => p.id === id);
function abre(p){
  if (J.abertos[p.id]) return;
  J.abertos[p.id] = 1; const l = SAQUE[p.tipo](), sobra = {}; let tinha = false, txt = [];
  for (const k in l){
    if (k === 'arma'){ ganhaArma(l.arma); continue; }
    if (k === 'it'){ J.it[l.it] = true; txt.push(ESPECIAIS[l.it]); continue; }
    const c = ganha(k, l[k]); if (c < l[k]){ sobra[k] = l[k] - c; tinha = true; }
  }
  if (tinha) soltaSaco(p.x + .8, p.z + .8, sobra);
  if (l.it){ aviso('Achou: ' + ESPECIAIS[l.it], {radio: 'Está quebrado. Falta bateria e antena', bateria: 'Ainda carregada! Falta a antena', antena: 'Agora dá para consertar o rádio na Bancada'}[l.it]); S.sfx('power'); }
  else S.sfx('coin');
  chkMis(); salva();
}
function consome(k){
  if (!qtd(k)) return false; J.inv[k]--;
  const c = COMIDA[k], b = BEBIDA[k], h = CURA[k];
  if (c){ J.fome = Math.min(100, J.fome + c.fome); if (c.sede) J.sede = Math.min(100, J.sede + c.sede); if (c.hp) J.hp = Math.min(100, J.hp + c.hp); if (c.cru && Math.random() < .5){ J.hp -= c.cru; S.toast('Comida crua fez mal. Asse na fogueira!', 1800); } }
  if (b && !c) J.sede = Math.min(100, J.sede + b);
  if (h){ J.hp = Math.min(100, J.hp + h.hp); if (h.veneno) J.veneno = 0; }
  S.sfx(h ? 'power' : 'pocket', .6); return true;
}
function come(){
  if (modo !== 'jogo' || eu.morto) return;
  if (J.fome > 96){ S.toast('Você não está com fome', 1100); return; }
  const k = ['assado', 'enlatado', 'fruta', 'coco', 'peixe', 'carne'].find(q => qtd(q) > 0);
  if (!k){ S.toast('Sem comida: colha frutinhas, corte palmeiras atrás de coco ou cace', 1800); return; }
  consome(k); pop(`Comeu: ${ITENS[k].toLowerCase()}`);
}
function bebe(){
  if (modo !== 'jogo' || eu.morto) return;
  if (W.naLagoa(eu.x, eu.z) || dist(eu, W.LAGOA) < W.LAGOA.r + 4){ bebeLagoa(); return; }
  if (J.sede > 96){ S.toast('Você não está com sede', 1100); return; }
  const k = ['agua', 'coco'].find(q => qtd(q) > 0);
  if (!k){ S.toast(eu.nadando || eu.raso ? 'Água do mar só dá mais sede. Procure a lagoa ou cocos' : 'Sem água: beba na Lagoa Azul, quebre cocos ou faça um coletor', 2000); return; }
  if (k === 'coco'){ J.inv.coco--; J.sede = Math.min(100, J.sede + BEBIDA.coco); J.fome = Math.min(100, J.fome + COMIDA.coco.fome); S.sfx('pocket'); }
  else consome(k);
  pop(`Bebeu: ${ITENS[k].toLowerCase()}`);
}
function cura(){
  if (modo !== 'jogo' || eu.morto) return;
  if (J.hp > 97 && !J.veneno){ S.toast('Você está bem', 1000); return; }
  const k = (J.veneno && !qtd('kit') && qtd('ervas') ? ['ervas'] : ['kit', 'bandagem', 'ervas']).find(q => qtd(q) > 0);
  if (!k){ S.toast('Sem remédio: colha ervas na selva ou faça bandagens', 1600); return; }
  consome(k); pop(`Usou: ${ITENS[k].toLowerCase()}`);
}
function bebeLagoa(){
  J.sede = 100; const c = ganha('agua', Math.max(0, 3 - qtd('agua')), true); S.sfx('pocket'); respingo(eu.x, eu.z, 5);
  pop(c ? `Bebeu e encheu ${c} água` : 'Bebeu água doce');
  if (!J.bebeuLagoa){ J.bebeuLagoa = true; chkMis(); }
}
function cozinha(){
  const n = qtd('carne') + qtd('peixe'); if (!n) return;
  J.inv.assado = qtd('assado') + n; J.inv.carne = 0; J.inv.peixe = 0; S.sfx('flip'); for (let i = 0; i < 8; i++) brasa(eu.x + Math.sin(eu.h) * 1.5, .6, eu.z + Math.cos(eu.h) * 1.5); pop(`+${n} Assado`);
}
function pesca(){
  if (Math.random() < .7){ ganha('peixe', 1); respingo(eu.x + Math.sin(eu.h) * 2, eu.z + Math.cos(eu.h) * 2, 8); }
  else { S.toast('O peixe escapou', 1000); respingo(eu.x + Math.sin(eu.h) * 2, eu.z + Math.cos(eu.h) * 2, 4); }
}
function dorme(){
  if (J.chamado){ S.toast('Não durma agora: o resgate depende do fogo aceso', 1800); return; }
  if (!(hora >= 18.5 || hora < 4.5)){ S.toast('Só dá para dormir à noite (depois das 18h30)', 1600); return; }
  if (bichos.some(b => !b.morto && (b.estado === 'caca' || b.raid) && dist(b, eu) < 35)){ S.toast('Não dá para dormir com inimigos por perto', 1600); return; }
  if (J.fome < 15 || J.sede < 15){ S.toast('Você está com fome e sede demais para dormir', 1600); return; }
  const raidNoite = J.dia >= 3 && J.dia % 2 === 1 && J.raidDia !== J.dia;
  fadeSono();
  if (raidNoite && hora >= 18 && hora < 22){
    hora = 22; J.fome = Math.max(5, J.fome - 6); J.sede = Math.max(5, J.sede - 8);
    setTimeout(() => { J.raidDia = J.dia; iniciaAtaque(false); aviso('Você acordou com tambores!', 'Os mascarados atacam o acampamento', true); }, 900);
    return;
  }
  J.fome = Math.max(5, J.fome - 20); J.sede = Math.max(5, J.sede - 25); J.hp = Math.min(100, J.hp + 35); J.veneno = 0;
  hora = 6; setTimeout(amanhece, 600);
}
function fadeSono(){ const f = $('sono'); f.style.transition = 'none'; f.style.opacity = '1'; requestAnimationFrame(() => { f.style.transition = 'opacity 1.6s'; f.style.opacity = '0'; }); S.sfx('drain', .6); }
function chama(){
  if (!J.it.radioOk){ S.toast('Falta o rádio consertado', 1400); return; }
  if (!(hora >= 18 || hora < 4)){ S.toast('O fogo só é visto do mar à noite. Volte depois das 18h', 1800); return; }
  J.chamado = true; const rt = constrRT.find(q => q.d.t === 'sinal'); if (rt && rt.fogo) rt.fogo.visible = true;
  aviso('Mayday! Mayday!', 'O rádio respondeu: o resgate chega ao amanhecer. Mantenha o fogo aceso!'); S.sfx('oneup');
  ondas = {n: 0, t: 25}; chkMis(); salva();
}
let ondas = null;

/* ---------- amanhecer ---------- */
function amanhece(){
  if (J.chamado && constrRT.some(q => q.d.t === 'sinal')){ resgate(); return; }
  J.dia++; fimAtaque(); ondas = null;
  for (const id in J.colhidos){ const n = W.nos[id]; if (!n) continue; if (J.dia - J.colhidos[id] >= REG[n.tipo]){ if (Math.hypot(n.x - eu.x, n.z - eu.z) > 4){ n.hp = 0; W.poeNo(n, true); delete J.colhidos[id]; } } }
  for (const id in J.bagas){ const n = W.nos[id]; if (!n) continue; if (J.dia - J.bagas[id] >= 1){ if (n.ok) W.poeBagas(n, true); delete J.bagas[id]; } }
  J.aldeia.vivos = Math.min(7, J.aldeia.vivos + 2);
  aviso('Dia ' + J.dia, J.dia >= 3 && J.dia % 2 === 1 ? 'Esta noite os tambores podem voltar. Prepare o acampamento' : 'Você sobreviveu a mais uma noite'); S.sfx('score');
  placar(); salva();
}
function resgate(){
  J.resgatado = true; J.chamado = false; chkMis();
  S.store.set(K + 'vitorias', S.store.get(K + 'vitorias', 0) + 1);
  const mel = S.store.get(K + 'melhor', 0); if (!mel || J.dia < mel) S.store.set(K + 'melhor', J.dia);
  salva(); fimAtaque();
  modo = 'cinema'; soltaMouse(); solta0(); st.classList.remove('jogando'); $('hud').hidden = true; ov.hidden = true; musica.parar();
  cine.tocar(cine.final(J.dia), telaVitoria);
}
function telaVitoria(){
  modo = 'fim'; $('pular').hidden = true; musica.tocar();
  tela(`<div class="eyebrow">Resgatado no dia ${J.dia}</div><h2>Você voltou para casa</h2><p>O fogo no alto do vulcão foi visto e o helicóptero te tirou da ilha.${J.mortosA + J.mortosN ? ` Pelo caminho ficaram ${J.mortosA} ${J.mortosA === 1 ? 'bicho' : 'bichos'} e ${J.mortosN} ${J.mortosN === 1 ? 'mascarado' : 'mascarados'}.` : ''}</p>
    <p>Melhor resgate: dia ${S.store.get(K + 'melhor', J.dia)} · resgates: ${S.store.get(K + 'vitorias', 1)}</p>
    <div class="row"><button class="btn primary" id="cont">Continuar na ilha</button><button class="btn" id="novo">Novo jogo</button></div>`);
  $('cont').onclick = () => { hora = 7; volta(); };
  $('novo').onclick = () => { J.fim = true; S.store.set(K + 'jogo', null); location.reload(); };
}

/* ---------- missões ---------- */
const nCons = t => J.constr.filter(c => c.t === t).length;
function maisPertoNo(...tipos){ let b = null, bd = 1e9; W.pertoNos(eu.x, eu.z, 90, n => { if (!n.ok || !tipos.includes(n.tipo)) return; const d = dist(n, eu); if (d < bd){ bd = d; b = n; } }); return b; }
const MIS = [
  {n: 'Náufrago', o: () => `Pegue madeira trazida pelo mar e pedrinhas na areia (${Math.min(3, qtd('madeira'))}/3 madeira, ${Math.min(3, qtd('pedra'))}/3 pedra)`, ok: () => qtd('madeira') >= 3 && qtd('pedra') >= 3, alvo: () => maisPertoNo(qtd('madeira') < 3 ? 'tronco' : 'pedrinha')},
  {n: 'Fibra', o: () => `Arranque capim ou folhas de arbusto (${Math.min(3, qtd('fibra'))}/3 fibra)`, ok: () => qtd('fibra') >= 3, alvo: () => maisPertoNo('capim', 'arbusto')},
  {n: 'Primeira ferramenta', o: () => `Abra Fabricar (${toque ? 'botão Fabricar' : 'C'}) e faça um Machado de pedra`, ok: () => J.armas.includes('machado')},
  {n: 'Fogo', o: () => `Corte árvores (${toque ? 'Bater' : 'clique'}) e construa uma Fogueira (${toque ? 'botão Obra' : 'B'}): 5 madeira e 4 pedra`, ok: () => nCons('fogueira') > 0, alvo: () => qtd('madeira') < 5 ? maisPertoNo('arvore', 'palmeira') : null},
  {n: 'Um teto', o: 'Construa uma Cabana de palha (20 madeira, 14 fibra) perto da fogueira', ok: () => nCons('cabana') > 0},
  {n: 'Água doce', o: 'Procure a Lagoa Azul, no meio da selva a oeste, e beba', ok: () => J.bebeuLagoa, alvo: () => W.LAGOA},
  {n: 'O avião', o: 'Vá aos destroços do avião, na praia a leste, e reviste o porão de carga', ok: () => J.abertos.porao, alvo: () => pontoId('porao')},
  {n: 'A cabine', o: 'Nade até o nariz do avião no recife e pegue o rádio. Cuidado com os tubarões', ok: () => J.it.radio, alvo: () => pontoId('cabine')},
  {n: 'Arme-se', o: 'Faça uma Lança, ou construa a Bancada e faça um Arco com flechas', ok: () => J.armas.includes('lanca') || J.armas.includes('arco')},
  {n: 'Energia', o: 'O rádio precisa de bateria. Procure no Farol Abandonado, no norte', ok: () => J.it.bateria, alvo: () => pontoId('farol')},
  {n: 'A antena', o: () => J.aldeia.chefe ? 'O Chefe Mascarado guarda a antena no baú da aldeia, a nordeste. Derrote-o' : 'O chefe caiu: abra o baú da aldeia', ok: () => J.it.antena, alvo: () => J.aldeia.chefe ? W.ALDEIA : pontoId('bau')},
  {n: 'Conserto', o: 'Na Bancada, conserte o rádio (com bateria, antena e 3 metal)', ok: () => J.it.radioOk, alvo: () => { const c = constrRT.find(q => q.d.t === 'bancada'); return c ? c.d : null; }},
  {n: 'Sinal', o: 'Suba o vulcão e construa a Fogueira de sinal no marco de pedras do topo (25 madeira, 12 fibra)', ok: () => nCons('sinal') > 0, alvo: () => W.PICO},
  {n: 'Chamado', o: 'Depois das 18h, acenda o sinal e chame pelo rádio', ok: () => J.chamado || J.resgatado, alvo: () => W.PICO},
  {n: 'Resgate', o: 'Defenda a fogueira de sinal até o amanhecer (6h)', ok: () => J.resgatado, alvo: () => W.PICO},
];
const MIS_SINAL = MIS.findIndex(m => m.n === 'Sinal');
function chkMis(){
  let mudou = false;
  while (J.mis < MIS.length && MIS[J.mis].ok()){ J.mis++; mudou = true; }
  while (J.mis > MIS_SINAL && !MIS[J.mis - 1].ok()) J.mis--; // se a fogueira de sinal caiu, volta a pedir
  if (mudou && iniciado && J.mis < MIS.length){ const m = MIS[J.mis]; setTimeout(() => { if (avT <= 0) aviso(m.n, typeof m.o === 'function' ? m.o() : m.o); }, 1500); S.sfx('score'); }
}
function alvoAtual(){ const m = MIS[J.mis]; return m && m.alvo ? m.alvo() : null; }

/* ---------- uso (F / botão Usar) ---------- */
let usoCache = null, buscaT = 0, buscaId = null;
function alvoUso(){
  let best = null, bd = 9;
  const fx0 = Math.sin(eu.h), fz0 = Math.cos(eu.h);
  const cand = (x, z, max, o) => { const dx = x - eu.x, dz = z - eu.z, d = Math.hypot(dx, dz); if (d > max) return; const s = d - (dx * fx0 + dz * fz0) / (d || 1) * .5; if (s < bd){ bd = s; best = o; } };
  for (const q of sacosRT) cand(q.s.x, q.s.z, 2.4, {t: 'Pegar o saco', f: () => pegaSaco(q), id: 's'});
  for (const p of W.PONTOS){
    if (J.abertos[p.id] || Math.abs(p.x - eu.x) > 5 || Math.abs(p.z - eu.z) > 5) continue;
    if (p.id === 'bau' && J.aldeia.chefe) cand(p.x, p.z, 2.6, {t: 'Baú trancado: o Chefe Mascarado tem a chave'});
    else cand(p.x, p.z, p.tipo === 'cabine' ? 3.8 : 2.6, {t: 'Revistar: ' + p.nome, segura: 1.3, f: () => abre(p), id: p.id});
  }
  W.pertoNos(eu.x, eu.z, 3, n => {
    if (!n.ok) return; const tp = n.tipo;
    if (tp === 'arbusto') cand(n.x, n.z, 2.2, {t: n.fruta ? 'Colher frutinhas' : 'Arrancar folhas (fibra)', f: () => colhe(n), id: 'n'});
    else if (tp === 'capim') cand(n.x, n.z, 2, {t: 'Arrancar capim (fibra)', f: () => colhe(n), id: 'n'});
    else if (tp === 'ervas') cand(n.x, n.z, 2, {t: 'Colher ervas medicinais', f: () => colhe(n), id: 'n'});
    else if (tp === 'pedrinha') cand(n.x, n.z, 2, {t: 'Pegar pedras', f: () => colhe(n), id: 'n'});
    else if (tp === 'tronco') cand(n.x, n.z, 2.6, {t: 'Pegar madeira do mar', f: () => colhe(n), id: 'n'});
  });
  for (const b of bichos) if (b.morto && !b.nat && !b.saq) cand(b.x, b.z, 2.6, {t: 'Carnear: ' + b.T.nome.toLowerCase(), f: () => carneia(b), id: 'b'});
  for (const rt of constrRT){
    const d = rt.d, C = CONS[d.t], ext = (C.r || Math.max(C.w, C.d) / 2) + 1.6;
    if (d.t === 'fogueira') cand(d.x, d.z, ext, qtd('carne') + qtd('peixe') ? {t: 'Assar carne e peixe', f: cozinha} : {t: 'Fogueira: traga carne ou peixe para assar'});
    else if (d.t === 'cabana') cand(d.x, d.z, ext, {t: hora >= 18.5 || hora < 4.5 ? 'Dormir até o amanhecer' : 'Cabana (dormir só à noite)', f: dorme});
    else if (d.t === 'coletor') cand(d.x, d.z, ext, d.agua ? {t: `Pegar ${d.agua} água`, f: () => { const c = ganha('agua', d.agua); d.agua -= c; if (rt.agua) rt.agua.visible = d.agua > 0; }} : {t: 'Coletor vazio'});
    else if (d.t === 'bancada') cand(d.x, d.z, ext, {t: 'Bancada: fabricar', f: () => menuFab('fabricar')});
    else if (d.t === 'sinal') cand(d.x, d.z, ext + .5, J.chamado ? {t: 'Sinal aceso: aguente até as 6h'} : J.it.radioOk ? {t: 'Acender o sinal e chamar pelo rádio', f: chama} : {t: 'Fogueira de sinal: falta o rádio consertado'});
  }
  if (!best && (W.naLagoa(eu.x, eu.z) || dist(eu, W.LAGOA) < W.LAGOA.r + 4)) best = {t: 'Beber e encher água', f: bebeLagoa};
  if (!best){
    const fx1 = eu.x + fx0 * 2, fz1 = eu.z + fz0 * 2, h = W.altura(fx1, fz1);
    if (h < -.5 && !W.naLagoa(fx1, fz1)) best = J.armas.includes('lanca') ? {t: 'Segure para pescar', segura: 2.2, f: pesca, id: 'pesca'} : {t: 'Com uma lança dá para pescar aqui'};
  }
  return best;
}
const segurando = () => !!(tecla.KeyF || tb.tU || pad.usa);
function usa(){ if (modo !== 'jogo' || eu.morto) return; if (cons.ativo){ desmonta(); return; } const a = alvoUso(); if (a && a.f && !a.segura) a.f(); }
function passoUso(dt){
  usoCache = eu.morto || cons.ativo ? null : alvoUso();
  const a = usoCache;
  if (a && a.segura && segurando()){
    if (buscaId !== a.id){ buscaId = a.id; buscaT = 0; }
    buscaT += dt; $('busca').hidden = false; $('buscaN').textContent = a.id === 'pesca' ? 'Pescando…' : 'Revistando…'; $('buscaB').style.width = Math.min(100, buscaT / a.segura * 100) + '%';
    if (buscaT >= a.segura){ buscaT = 0; buscaId = null; a.f(); }
  } else { buscaT = 0; buscaId = null; $('busca').hidden = true; }
}

/* ---------- morrer e acordar ---------- */
function morre(){
  if (eu.morto) return; eu.morto = true; J.hp = 0; S.sfx('lose'); fx.vibrar([80, 60, 120]); saiCons();
  const inv = {}; let tem = false; for (const k in J.inv) if (J.inv[k] > 0 && k !== 'flecha'){ inv[k] = J.inv[k]; tem = true; }
  if (tem) soltaSaco(eu.x, eu.z, inv); J.inv = {flecha: qtd('flecha')};
  salva();
  setTimeout(() => {
    modo = 'morto';
    const cab = J.constr.find(q => q.id === J.cabana);
    tela(`<div class="eyebrow">Dia ${J.dia} · ${relogio()}</div><h2>Você desmaiou</h2><p>${tem ? 'Sua mochila ficou num saco onde você caiu (marcado no mapa). ' : ''}Você acorda ${cab ? 'na sua cabana' : 'na praia onde o mar te deixou'}, fraco, mas vivo.</p><div class="row"><button class="btn primary" id="acorda">Acordar</button></div>`);
    $('acorda').onclick = acorda;
  }, 1500);
}
function acorda(){
  const cab = J.constr.find(q => q.id === J.cabana), p = cab || W.PRAIA;
  eu.x = p.x + (cab ? 3.2 : 0); eu.z = p.z + (cab ? 3.2 : 0); W.empurra(eu, .4); eu.y = W.altura(eu.x, eu.z);
  J.hp = 60; J.fome = Math.max(J.fome, 40); J.sede = Math.max(J.sede, 40); J.veneno = 0; J.energia = 100; eu.morto = false;
  for (const b of [...bichos]) if (!b.morto && dist(b, eu) < 40 && !b.aldeia) tiraBicho(b);
  P.g.rotation.z = 0; P.corpo.position.y = .9; volta(); salva();
}

/* ---------- entrada ---------- */
const tecla = {}, tb = {}, joy = {id: null, x: 0, y: 0, ox: 0, oy: 0, forte: false}, pad = {x: 0, y: 0}; let dedo = null, arrasta = null;
function solta0(){ for (const k in tecla) tecla[k] = false; for (const k in tb) tb[k] = false; joy.x = joy.y = 0; joy.id = null; dedo = null; pad.usa = pad.ataca = pad.mira = false; mouseAtk = miraSeg = false; $('base').firstElementChild.style.transform = ''; }
const preso = () => document.pointerLockElement === cv;
function prendeMouse(){ if (toque || !cv.requestPointerLock) return; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch(e){} }
function soltaMouse(){ if (preso()) document.exitPointerLock(); }
let eraPreso = false; document.addEventListener('pointerlockchange', () => { if (preso()) eraPreso = true; else if (eraPreso){ eraPreso = false; if (modo === 'jogo') pausa(); } });
function alternaCons(){ if (cons.ativo) saiCons(); else entraCons(); }
function tocha(){ if (!J.tocha){ S.toast('Faça uma tocha em Fabricar (2 madeira, 3 fibra)', 1500); return; } J.tochaOn = !J.tochaOn; poeTocha(); S.sfx('tick'); }
addEventListener('keydown', e => {
  if (modo === 'cinema'){ if (['Escape', 'Enter', 'Space'].includes(e.code)){ e.preventDefault(); cine.pular(); } return; }
  if (modo !== 'jogo'){ if ((modo === 'pausa' || modo === 'fab') && !e.repeat && ['KeyP', 'KeyM', 'Escape', 'KeyC', 'Tab'].includes(e.code)){ e.preventDefault(); volta(); } return; }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; tecla[e.code] = true;
  if (cons.ativo){
    const f = {KeyR: giraPeca, KeyX: desmonta, KeyF: desmonta, KeyB: saiCons, Escape: saiCons, Tab: () => proxPeca(1), KeyP: pausa, KeyM: pausa, KeyG: cheia, KeyV: alternaVisao, KeyC: () => menuFab('construir')};
    if (/^Digit[1-7]$/.test(e.code)){ cons.t = ORDEM_CONS[+e.code.slice(5) - 1]; montaFant(); S.sfx('tick'); }
    if (f[e.code]) f[e.code](); return;
  }
  const f = {KeyF: usa, KeyP: pausa, KeyM: pausa, Escape: pausa, KeyG: cheia, KeyV: alternaVisao, KeyQ: come, KeyE: bebe, KeyH: cura, KeyB: () => entraCons(), KeyC: () => menuFab(), Tab: () => menuFab(), KeyL: tocha};
  if (/^Digit[1-7]$/.test(e.code)){ const id = ORDEM_ARMAS[+e.code.slice(5) - 1]; if (J.armas.includes(id)) trocaArma(id); else S.toast(`Você ainda não tem: ${ARMAS[id].nome.toLowerCase()}`, 1200); }
  if (f[e.code]) f[e.code]();
});
addEventListener('keyup', e => { tecla[e.code] = false; }); addEventListener('blur', () => { solta0(); if (modo === 'jogo') pausa(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && modo === 'jogo') pausa(); });
function gira(dx, dy, k){ ultGiro = tempo; if (eu.mira) k *= .6; camYaw -= dx * k; camPit = primeira ? lim(camPit + dy * k, -1.35, 1.35) : lim(camPit + dy * k, -.45, 1.1); }
cv.addEventListener('mousedown', e => {
  if (modo !== 'jogo' || toque) return; if (!preso()){ prendeMouse(); arrasta = true; return; }
  if (e.button === 0){ mouseAtk = true; ataca(); } else if (e.button === 2) miraSeg = true;
});
addEventListener('mouseup', e => { arrasta = null; if (e.button === 0) mouseAtk = false; if (e.button === 2) miraSeg = false; });
addEventListener('mousemove', e => { if (modo === 'jogo' && (preso() || arrasta)) gira(lim(e.movementX, -150, 150), lim(e.movementY, -150, 150), .0024); });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (modo !== 'jogo') return; e.preventDefault(); const d = Math.sign(e.deltaY); if (!d) return; if (cons.ativo) proxPeca(d); else proxArma(d); }, {passive: false});
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || modo !== 'jogo') return; toque = true; st.classList.add('toque');
  const r = cv.getBoundingClientRect(); try { cv.setPointerCapture(e.pointerId); } catch(x){}
  if (e.clientX - r.left < r.width * .42 && joy.id == null){ joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; } else if (!dedo) dedo = {id: e.pointerId, x: e.clientX, y: e.clientY};
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId === joy.id){ const dx = (e.clientX - joy.ox) / 46, dy = (e.clientY - joy.oy) / 46, n = Math.max(1, Math.hypot(dx, dy)); joy.x = dx / n; joy.y = dy / n; joy.forte = Math.hypot(dx, dy) > 1.5; $('base').firstElementChild.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; }
  else if (dedo && e.pointerId === dedo.id){ gira(e.clientX - dedo.x, e.clientY - dedo.y, .0055); dedo.x = e.clientX; dedo.y = e.clientY; }
});
const fimToque = e => { if (e.pointerId === joy.id){ joy.id = null; joy.x = joy.y = 0; joy.forte = false; $('base').firstElementChild.style.transform = ''; } if (dedo && dedo.id === e.pointerId) dedo = null; };
cv.addEventListener('pointerup', fimToque); cv.addEventListener('pointercancel', fimToque);
const BT = {
  tA: ataca, tU: usa, tC: () => { correTog = !correTog; S.sfx('tick'); }, tW: () => cons.ativo ? proxPeca(1) : proxArma(1), tR: () => cons.ativo ? giraPeca() : (miraSeg = !miraSeg),
  tQ: come, tE: bebe, tH: cura, tB: alternaCons, tK: () => menuFab(), tT: tocha, tM: pausa, tP: pausa, tV: alternaVisao,
};
botaoVisao();
$('toq').querySelectorAll('button').forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); tb[b.id] = true; b.classList.add('on'); if (BT[b.id]) BT[b.id](); });
  const s = () => { tb[b.id] = false; b.classList.remove('on'); }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, s);
});
const lePad = fx.controle({usa: [0], bebe: [1], come: [2], arma: [3], constroi: [4], cura: [5], mira: [6], ataca: [7], mapa: [8], pausa: [9], corre: [10], fabrica: [11]}, (a, on) => {
  pad[a] = on; padUsado = true; if (!on) return;
  if (modo === 'cinema'){ if (a === 'usa' || a === 'pausa') cine.pular(); return; }
  if (modo !== 'jogo'){ const b = $('cx').querySelector('.primary'); if (b && (a === 'usa' || a === 'pausa')) b.click(); return; }
  ({usa, bebe, come, arma: () => cons.ativo ? proxPeca(1) : proxArma(1), constroi: alternaCons, cura: () => cons.ativo ? giraPeca() : cura(), mira: () => {}, ataca, mapa: pausa, pausa, corre: () => {}, fabrica: () => menuFab()})[a]();
});
function eixos(dt){
  let g = null; try { g = [...navigator.getGamepads()].find(q => q && q.connected); } catch(e){}
  const z = v => Math.abs(v || 0) < .18 ? 0 : v; pad.x = g ? z(g.axes[0]) : 0; pad.y = g ? z(g.axes[1]) : 0;
  if (g && modo === 'jogo' && (z(g.axes[2]) || z(g.axes[3]))){ padUsado = true; gira(z(g.axes[2]) * dt * 620, z(g.axes[3]) * dt * 420, .0045); }
}
function cheia(){ S.telaCheia.alternar(); ajusta(); }
S.telaCheia.on(() => ajusta());

/* ---------- telas ---------- */
const ov = $('ov'), cx = $('cx');
function tela(h, largo){ cx.className = 'result' + (largo ? ' largo' : ''); cx.innerHTML = h; ov.hidden = false; soltaMouse(); solta0(); st.classList.remove('jogando'); }
function volta(){ if (J.fim) return; ov.hidden = true; modo = 'jogo'; st.classList.add('jogando'); $('hud').hidden = false; prendeMouse(); }
let difEscolha = 1;
function menu(){
  modo = 'menu'; const j = temSalvo;
  tela(`<div class="eyebrow">Mundo aberto · sobrevivência</div><h2>Ilha do Náufrago</h2><p>O Voo 714 caiu no mar durante uma tempestade e a corrente te jogou numa ilha enorme e deserta, ou quase: há onças, cobras, javalis, tubarões e uma tribo de mascarados que não gosta de visitas. Colete, fabrique, construa um abrigo e acenda um sinal que alguém veja.</p>
    ${j ? `<p>Dia ${J.dia} · ${J.constr.length} construç${J.constr.length === 1 ? 'ão' : 'ões'} · ${J.mortosA + J.mortosN} inimigos vencidos${J.resgatado ? ' · já resgatado' : ''}</p>` : `<p class="label">Dificuldade</p><div class="seg" id="dif"><button data-d=".7" aria-pressed="false">Fácil</button><button data-d="1" aria-pressed="true">Normal</button><button data-d="1.35" aria-pressed="false">Difícil</button></div><br>`}
    <div class="row"><button class="btn primary" id="go">${j ? 'Continuar' : 'Começar'}</button>${j ? '<button class="btn" id="intro">Ver a abertura</button><button class="btn" id="novo">Novo jogo</button>' : ''}</div>`);
  $('go').onclick = () => j ? comeca() : abertura(comeca);
  if (j){
    $('intro').onclick = () => abertura(menu);
    let c = 0; $('novo').onclick = () => { if (!c++){ $('novo').textContent = 'Apagar tudo? Clique de novo'; return; } S.store.set(K + 'jogo', null); location.reload(); };
  } else cx.querySelectorAll('#dif button').forEach(b => b.onclick = () => { difEscolha = +b.dataset.d; cx.querySelectorAll('#dif button').forEach(q => q.setAttribute('aria-pressed', String(q === b))); });
}
function abertura(depois){
  S.unlock(); if ((window.innerWidth < 900 || toque) && !S.telaCheia.ativa()){ S.telaCheia.alternar(true); ajusta(); }
  modo = 'cinema'; ov.hidden = true; $('hud').hidden = true; $('pular').hidden = false; musica.parar();
  cine.tocar(cine.abertura(), () => { $('pular').hidden = true; depois(); });
}
$('pular').onclick = () => cine.pular();
function comeca(){
  if (!temSalvo) J.dif = difEscolha;
  S.unlock(); iniciado = true; musica.tocar(); if ((window.innerWidth < 900 || toque) && !S.telaCheia.ativa()){ S.telaCheia.alternar(true); ajusta(); } volta();
  for (let i = 0; i < 10; i++) povoa(0, true);
  if (!temSalvo) setTimeout(() => aviso('Praia do Naufrágio', toque ? 'Siga o losango amarelo e toque em Usar para pegar as coisas' : 'Siga o losango amarelo. Aperte F para pegar as coisas'), 600);
  if (J.chamado) ondas = {n: 1, t: 20};
  salva(); chkMis();
}
function pausa(){
  if (modo !== 'jogo') return; modo = 'pausa'; salva();
  const m = MIS[J.mis];
  tela(`<div class="eyebrow">Pausa · dia ${J.dia} · ${relogio()}</div><h2>Mapa da ilha</h2><canvas id="mapa" width="640" height="640"></canvas>
    <div class="legenda"><span><i style="background:#fff"></i>Você</span><span><i style="background:#5ad2e6"></i>Cabana</span><span><i style="background:#ffd23f"></i>Objetivo</span><span><i style="background:#e8c070"></i>Para revistar</span><span><i style="background:#ff6a5a"></i>Aldeia</span><span><i style="background:#c8a0ff"></i>Saco</span></div>
    <p style="font-size:.9rem;color:var(--muted)">Vida ${Math.ceil(J.hp)} · fome ${Math.round(J.fome)} · sede ${Math.round(J.sede)} · bichos ${J.mortosA} · mascarados ${J.mortosN}${m ? `<br>Objetivo: ${typeof m.o === 'function' ? m.o() : m.o}` : ''}</p>
    <div class="row"><button class="btn primary" id="vol">Voltar</button><button class="btn" id="fab">Fabricar</button><button class="btn" id="visao"></button><button class="btn" id="tc">Tela cheia</button><button class="btn" id="novo">Recomeçar</button></div>`, true);
  desenhaMapa($('mapa')); botaoVisao(); $('visao').onclick = alternaVisao;
  $('vol').onclick = volta; $('tc').onclick = () => { cheia(); volta(); }; $('fab').onclick = () => { modo = 'jogo'; menuFab(); };
  let c = 0; $('novo').onclick = () => { if (!c++){ $('novo').textContent = 'Apagar o progresso? Clique de novo'; return; } J.fim = true; S.store.set(K + 'jogo', null); location.reload(); };
}
const item = (acao, nome, desc, custo, off) => `<button class="btn"${acao ? ` data-acao="${acao}"` : ''}${off ? ' disabled' : ''}><span>${nome}<small>${desc}</small></span><em>${custo}</em></button>`;
function estoqueHTML(){
  const l = Object.keys(ITENS).filter(k => qtd(k) > 0).map(k => `<span>${ITENS[k]} <b>${qtd(k)}</b></span>`);
  return `<div class="estoque"><span>Mochila <b>${usoMoch()}</b>/${cap()}</span>${l.join('') || '<span>vazia</span>'}</div>`;
}
const RECEITAS = [
  {id: 'machado', nome: ARMAS.machado.nome, desc: ARMAS.machado.desc, custo: {madeira: 3, pedra: 3, fibra: 3}, trava: () => J.armas.includes('machado') ? 'Você já tem' : '', faz: () => ganhaArma('machado')},
  {id: 'clava', nome: 'Clava', desc: ARMAS.clava.desc, custo: {madeira: 5, fibra: 2}, trava: () => J.armas.includes('clava') ? 'Você já tem' : '', faz: () => ganhaArma('clava')},
  {id: 'lanca', nome: 'Lança', desc: ARMAS.lanca.desc, custo: {madeira: 4, pedra: 2, fibra: 3}, trava: () => J.armas.includes('lanca') ? 'Você já tem' : '', faz: () => ganhaArma('lanca')},
  {id: 'tocha', nome: 'Tocha', desc: 'Luz na mão à noite (L liga e desliga)', custo: {madeira: 2, fibra: 3}, trava: () => J.tocha ? 'Você já tem' : '', faz(){ J.tocha = true; J.tochaOn = true; poeTocha(); }},
  {id: 'bandagem', nome: 'Bandagem', desc: 'Cura 35 de vida', custo: {fibra: 4, ervas: 1}, faz(){ ganha('bandagem', 1); }},
  {id: 'arco', nome: 'Arco', desc: ARMAS.arco.desc, banc: true, custo: {madeira: 6, fibra: 8}, trava: () => J.armas.includes('arco') ? 'Você já tem' : '', faz(){ ganhaArma('arco'); if (!qtd('flecha')) ganha('flecha', 6); }},
  {id: 'flecha', nome: 'Flechas ×6', desc: 'Munição do arco', banc: true, custo: {madeira: 2, pedra: 1, fibra: 2}, faz(){ ganha('flecha', 6); }},
  {id: 'armadura', nome: 'Armadura de couro', desc: 'Reduz em 30% o dano que você leva', banc: true, custo: {couro: 6, fibra: 6}, trava: () => J.armadura ? 'Você já tem' : '', faz(){ J.armadura = 1; aviso('Armadura de couro', 'Você leva 30% menos dano'); }},
  {id: 'bolsa', nome: 'Bolsa de couro', desc: `Carrega ${CAPS[1]} itens em vez de ${CAPS[0]}`, banc: true, custo: {couro: 4, fibra: 8}, trava: () => J.bolsa ? 'Você já tem' : '', faz(){ J.bolsa = 1; }},
  {id: 'radio', nome: 'Consertar o rádio', desc: 'Rádio do avião + bateria + antena', banc: true, custo: {metal: 3}, trava: () => J.it.radioOk ? 'Já está consertado' : ['radio', 'bateria', 'antena'].filter(k => !J.it[k]).map(k => 'Falta: ' + ESPECIAIS[k].toLowerCase()).join(' · '), faz(){ J.it.radioOk = true; aviso('Rádio consertado!', 'Leve-o à fogueira de sinal no topo do vulcão'); S.sfx('power'); }},
];
let abaFab = 'fabricar';
function efeitoTxt(k){ const c = COMIDA[k], b = BEBIDA[k], h = CURA[k]; return [c && `+${c.fome} fome`, (c && c.sede) && `+${c.sede} sede`, (!c && b) && `+${b} sede`, h && `+${h.hp} vida`, (h && h.veneno) && 'cura veneno', (c && c.cru) && 'crua: pode fazer mal'].filter(Boolean).join(' · '); }
function menuFab(aba){
  if (modo !== 'jogo' && modo !== 'fab') return;
  if (aba) abaFab = aba; modo = 'fab'; if (cons.ativo) saiCons();
  const banc = !!pertoDe('bancada');
  const A = [['fabricar', 'Fabricar'], ['construir', 'Construir'], ['mochila', 'Mochila']];
  let h = `<div class="eyebrow">Dia ${J.dia} · ${relogio()}${banc ? ' · perto da Bancada' : ''}</div><h2>${{fabricar: 'Fabricar', construir: 'Construir', mochila: 'Mochila'}[abaFab]}</h2><div class="abas">${A.map(([id, n]) => `<button class="btn${id === abaFab ? ' on' : ''}" data-aba="${id}">${n}</button>`).join('')}</div>${estoqueHTML()}<div class="lista">`;
  if (abaFab === 'fabricar') for (const r of RECEITAS){ const tv = r.trava ? r.trava() : '', semB = r.banc && !banc; h += item('f:' + r.id, r.nome, semB ? 'Precisa estar perto de uma Bancada' : tv || r.desc, custoTxt(r.custo), !!(tv || semB || !pode(r.custo))); }
  else if (abaFab === 'construir') for (const t of ORDEM_CONS){ const C = CONS[t]; h += item('c:' + t, C.nome, C.desc, custoTxt(C.custo), !pode(C.custo)); }
  else {
    for (const a of ORDEM_ARMAS) if (J.armas.includes(a)) h += item('a:' + a, ARMAS[a].nome + (J.arma === a ? ' · na mão' : ''), ARMAS[a].desc + (ARMAS[a].tiro ? ` · ${qtd('flecha')} flechas` : ''), `tecla ${ORDEM_ARMAS.indexOf(a) + 1}`, J.arma === a);
    for (const k of [...Object.keys(COMIDA), 'agua', ...Object.keys(CURA)]) if (qtd(k)) h += item('u:' + k, `${ITENS[k]} ×${qtd(k)}`, efeitoTxt(k), 'usar');
    const it = Object.keys(ESPECIAIS).filter(k => J.it[k]); if (it.length) h += `<p>Itens importantes: ${it.map(k => ESPECIAIS[k]).join(', ')}</p>`;
    if (J.tocha) h += `<p>Tocha: ${J.tochaOn ? 'acesa' : 'apagada'} (${toque ? 'botão Tocha' : 'L'})${J.armadura ? ' · armadura de couro' : ''}</p>`;
  }
  h += `</div><div class="row"><button class="btn primary" id="vol">Voltar</button></div>`;
  tela(h, true);
  $('vol').onclick = volta;
  cx.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => menuFab(b.dataset.aba));
  cx.querySelectorAll('[data-acao]').forEach(b => b.onclick = () => acaoFab(b.dataset.acao));
}
function acaoFab(a){
  const [t, id] = a.split(':');
  if (t === 'f'){ const r = RECEITAS.find(q => q.id === id); if (!r || !pode(r.custo) || (r.trava && r.trava())) return; paga(r.custo); r.faz(); S.sfx('coin'); chkMis(); salva(); menuFab(); }
  else if (t === 'c'){ volta(); entraCons(id); }
  else if (t === 'a'){ trocaArma(id); menuFab(); }
  else if (t === 'u'){ consome(id); menuFab(); }
}
function aviso(t, s, mal){ const a = $('aviso'); a.className = 'on' + (mal ? ' mal' : ''); a.children[0].textContent = t; a.children[1].textContent = s || ''; avT = 4.2; }
const musica = fx.musica({bpm: 84, vozes: [
  {notas: [110, 0, 0, 0, 0, 0, 147, 0, 0, 0, 131, 0, 0, 0, 0, 0, 98, 0, 0, 0, 0, 0, 131, 0, 0, 0, 110, 0, 0, 0, 0, 0], tipo: 'sine', vol: .04, dura: 4},
  {notas: [523, 0, 0, 587, 0, 0, 659, 0, 0, 0, 784, 0, 659, 0, 0, 0, 587, 0, 0, 523, 0, 0, 440, 0, 0, 0, 0, 0, 0, 0, 0, 0], tipo: 'triangle', vol: .008, dura: 1.6}]});

/* ---------- mapa ---------- */
const MI = 320, mapaImg = document.createElement('canvas'); mapaImg.width = mapaImg.height = MI;
(() => {
  const g = mapaImg.getContext('2d'), img = g.createImageData(MI, MI), d = img.data, c = new T.Color(), mar1 = new T.Color('#1c5a7a'), mar2 = new T.Color('#3aa8c0'), areia = new T.Color('#e4d29a'), grama = new T.Color('#6a9a3e'), mata = new T.Color('#2e5a22'), rocha = new T.Color('#8a8074'), lava = new T.Color('#4a3a34'), lago = new T.Color('#4ac0d0');
  for (let j = 0; j < MI; j++) for (let i = 0; i < MI; i++){
    const x = -W.M + (i + .5) / MI * W.LADO, z = -W.M + (j + .5) / MI * W.LADO, h = W.altura(x, z);
    if (W.naLagoa(x, z)) c.copy(lago);
    else if (h < 0) c.copy(mar1).lerp(mar2, lim(1 + h / 6, 0, 1));
    else if (h < 2.1) c.copy(areia);
    else { c.copy(grama).lerp(mata, W.selvaK(x, z)); if (h > 30) c.lerp(rocha, lim((h - 30) / 20, 0, 1)); if (h > 60) c.lerp(lava, lim((h - 60) / 12, 0, 1)); c.multiplyScalar(.9 + (h % 8 < .6 ? -.08 : 0)); }
    const k = (j * MI + i) * 4; d[k] = c.r * 255; d[k + 1] = c.g * 255; d[k + 2] = c.b * 255; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const k = MI / W.LADO, X = v => (v + W.M) * k;
  g.fillStyle = '#8a6a3a'; for (const q of W.CABANAS_ALD){ g.beginPath(); g.arc(X(q.x), X(q.z), 1.8, 0, TAU); g.fill(); }
  g.strokeStyle = '#6a4a2e'; g.lineWidth = 1; g.beginPath(); g.arc(X(W.ALDEIA.x), X(W.ALDEIA.z), 45 * k, 0, TAU); g.stroke();
  g.fillStyle = '#f0f0f0'; g.fillRect(X(W.FAROL.x) - 1.5, X(W.FAROL.z) - 1.5, 3, 3); g.fillRect(X(W.DESTROCOS.x) - 3, X(W.DESTROCOS.z) - 1, 6, 2); g.fillRect(X(W.CABINE.x) - 1.5, X(W.CABINE.z) - 1, 3, 2);
})();
function desenhaMapa(c){
  const g = c.getContext('2d'), S2 = c.width, k = S2 / W.LADO, X = v => (v + W.M) * k;
  g.imageSmoothingEnabled = true; g.drawImage(mapaImg, 0, 0, S2, S2);
  g.textAlign = 'center'; g.lineJoin = 'round';
  const txt = (s, x, y, cor, f) => { g.font = f || '700 13px system-ui'; const m = g.measureText(s).width / 2 + 3; x = lim(x, m, S2 - m); y = lim(y, 14, S2 - 4); g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(s, x, y); g.fillStyle = cor; g.fillText(s, x, y); };
  const pt = (x, z, r, cor) => { g.beginPath(); g.arc(X(x), X(z), r, 0, TAU); g.fillStyle = cor; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.7)'; g.stroke(); };
  for (const p of W.PONTOS) if (!J.abertos[p.id] && p.id !== 'bau') pt(p.x, p.z, 3, '#e8c070');
  for (const z of W.ZONAS) if (J.zonas.includes(z.id)) txt(z.nome, X(z.x), X(z.z) - 12, '#f4ecd8', '800 13px system-ui');
  pt(W.ALDEIA.x, W.ALDEIA.z, 6, '#ff6a5a');
  for (const rt of constrRT) pt(rt.d.x, rt.d.z, rt.d.t === 'cabana' ? 6 : 3, rt.d.t === 'cabana' ? '#5ad2e6' : rt.d.t === 'sinal' ? '#ff9a4a' : '#a8d8e0');
  for (const q of sacosRT) pt(q.s.x, q.s.z, 5, '#c8a0ff');
  const a = alvoAtual(); if (a){ g.save(); g.translate(X(a.x), X(a.z)); g.rotate(PI / 4); g.fillStyle = '#ffd23f'; g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 2; g.fillRect(-6, -6, 12, 12); g.strokeRect(-6, -6, 12, 12); g.restore(); }
  g.save(); g.translate(X(eu.x), X(eu.z)); g.rotate(PI - eu.h); g.beginPath(); g.moveTo(0, 11); g.lineTo(7, -7); g.lineTo(-7, -7); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); g.restore();
}

/* ---------- câmera, céu e interface ---------- */
let LV = 1, AV = 1;
function camera(dt){
  if (modo === 'menu' || modo === 'cinema') camYaw += dt * .08;
  const fov = eu.mira ? 44 : 62; if (Math.abs(cam.fov - fov) > .05){ cam.fov += (fov - cam.fov) * Math.min(1, dt * 10); cam.updateProjectionMatrix(); }
  const fp = emPrimeira();
  P.cab.visible = !fp;
  if (!fp && modo === 'jogo' && (toque || padUsado) && eu.v > 1 && !eu.mira && eu.foco <= 0 && !cons.ativo && tempo - ultGiro > 1.2){ const d = angDif(eu.h, camYaw); if (Math.abs(d) < 2.4) camYaw += d * Math.min(1, dt * .9); }
  const fx0 = Math.sin(camYaw), fz = Math.cos(camYaw), rx = -fz, rz = fx0, ombro = eu.mira ? .7 : .45;
  if (fp){
    // primeira pessoa: câmera nos olhos, olhando para onde o mouse/dedo aponta
    const nivel = W.naLagoa(eu.x, eu.z) ? W.LAGOA.y : 0, balanco = eu.nadando ? 0 : Math.abs(Math.cos(eu.fase)) * .04 * Math.min(1, eu.v / 4.6);
    const olho = eu.nadando ? Math.max(eu.y + 1.45, nivel + .5) : eu.y + 1.72 + balanco;
    cam.position.set(eu.x + fx0 * .22, olho, eu.z + fz * .22);
    const cp = Math.cos(camPit), sp = Math.sin(camPit);
    tmpA.set(cam.position.x + fx0 * cp * 6, cam.position.y - sp * 6, cam.position.z + fz * cp * 6); cam.lookAt(tmpA); mirDir.copy(tmpA).sub(cam.position).normalize();
    camD = .2; camSobe = 0;
    treme *= Math.pow(.02, dt);
    if (treme > .01 && !fx.menosMovimento()){ cam.position.x += rnd(-treme, treme) * .5; cam.position.y += rnd(-treme, treme) * .5; }
    return;
  }
  pivo.set(eu.x + rx * ombro, eu.morto ? eu.y + .6 : eu.nadando ? Math.max(eu.y + 1.5, (W.naLagoa(eu.x, eu.z) ? W.LAGOA.y : 0) + .7) : eu.y + 1.6, eu.z + rz * ombro);
  const cp = Math.cos(camPit), sp = Math.sin(camPit), dx = -fx0 * cp, dy = sp, dz = -fz * cp;
  const alvoD = eu.mira ? 2.4 : modo === 'menu' ? 9 : 4.8;
  // morro atrás: primeiro a câmera sobe (até 2,5 m); se ainda bater, encurta
  let d = alvoD, sobe = 0;
  for (let t = .8; t <= alvoD; t += .4){
    const x = pivo.x + dx * t, y = pivo.y + dy * t, z = pivo.z + dz * t, falta = W.altura(x, z) + .5 - y;
    if (falta > sobe){ if (falta <= 2.5) sobe = falta; else { d = Math.max(.8, t - .4); break; } }
  }
  camD = mist(camD, d, Math.min(1, dt * (d < camD ? 14 : 4))); camSobe = mist(camSobe, sobe, Math.min(1, dt * 8));
  cam.position.set(pivo.x + dx * camD, pivo.y + dy * camD + camSobe, pivo.z + dz * camD);
  const ch = W.altura(cam.position.x, cam.position.z) + .3; if (cam.position.y < ch) cam.position.y = ch;
  const agua = (W.naLagoa(cam.position.x, cam.position.z) ? W.LAGOA.y : 0) + (eu.nadando ? .9 : .25); if (cam.position.y < agua) cam.position.y = agua;
  tmpA.set(pivo.x + fx0 * 6, pivo.y, pivo.z + fz * 6); cam.lookAt(tmpA); mirDir.copy(tmpA).sub(cam.position).normalize();
  treme *= Math.pow(.02, dt);
  if (treme > .01 && !fx.menosMovimento()){ cam.position.x += rnd(-treme, treme); cam.position.y += rnd(-treme, treme); }
}
const ceu = [[0, '#0a1020'], [4.5, '#141c34'], [5.6, '#e89a7a'], [7, '#8ac8e8'], [17.5, '#8ac8e8'], [18.6, '#f0a070'], [19.6, '#3a2a4a'], [20.5, '#0e1428'], [24, '#0a1020']].map(([h, c]) => [h, new T.Color(c)]);
const solDia = new T.Color('#fff4e0'), solNoite = new T.Color('#8aa0d8'), marDia = new T.Color('#1f86a8'), marNoite = new T.Color('#0a2838'), hemiDia = new T.Color('#e8f4ff'), hemiNoite = new T.Color('#7a90c8');
const fogos = []; // chamas para animar
const fogoAldeia = W.chamas(1.1); fogoAldeia.position.set(W.FOGO_ALDEIA.x, W.FOGO_ALDEIA.y + .1, W.FOGO_ALDEIA.z); cena.add(fogoAldeia);
function luz(dt){
  let i = 0; while (i < ceu.length - 2 && hora > ceu[i + 1][0]) i++; const k = lim((hora - ceu[i][0]) / (ceu[i + 1][0] - ceu[i][0]), 0, 1);
  cena.background.copy(ceu[i][1]).lerp(ceu[i + 1][1], k); cena.fog.color.copy(cena.background);
  escuro = 1 - suave(5, 6.6, hora) * (1 - suave(18.3, 20, hora));
  cena.fog.near = mist(90, 30, escuro); cena.fog.far = mist(420, 170, escuro);
  hemi.intensity = .28 + (1 - escuro) * .4; hemi.color.copy(hemiNoite).lerp(hemiDia, 1 - escuro);
  luzSol.intensity = .1 + (1 - escuro) * .52; luzSol.color.copy(solNoite).lerp(solDia, 1 - escuro);
  const a = (hora - 6) / 12 * PI, sx = Math.cos(a), sy = Math.sin(a);
  luzSol.position.set(eu.x + (sy > 0 ? sx : -sx) * 80, 90, eu.z + 40); luzSol.target.position.set(eu.x, 0, eu.z);
  solM.position.set(cam.position.x + sx * 700, cam.position.y + sy * 700, cam.position.z + 220); solM.visible = sy > -.1;
  luaM.position.set(cam.position.x - sx * 700, cam.position.y - sy * 700, cam.position.z - 220); luaM.visible = sy < .1;
  estrelas.position.copy(cam.position); estrelas.material.opacity = escuro * .9;
  W.mar.material.color.copy(marNoite).lerp(marDia, 1 - escuro);
  W.espuma.material.opacity = .22 + Math.sin(tempo * .9) * .12; const e = 1 + Math.sin(tempo * .9) * .0035; W.espuma.scale.set(e, 1, e);
  W.mar.position.y = Math.sin(tempo * .5) * .06;
  // luzes: as fogueiras mais perto de você
  fogos.length = 0; fogos.push({x: W.FOGO_ALDEIA.x, y: W.FOGO_ALDEIA.y, z: W.FOGO_ALDEIA.z, g: fogoAldeia, k: 1.2});
  for (const rt of constrRT) if (rt.fogo && rt.fogo.visible) fogos.push({x: rt.d.x, y: W.altura(rt.d.x, rt.d.z), z: rt.d.z, g: rt.fogo, k: rt.d.t === 'sinal' ? 2.6 : 1});
  fogos.sort((p, q) => Math.hypot(p.x - eu.x, p.z - eu.z) - Math.hypot(q.x - eu.x, q.z - eu.z));
  LUZES.forEach((l, j) => { const f = fogos[j]; if (!f || Math.hypot(f.x - eu.x, f.z - eu.z) > 140){ l.intensity = 0; return; } l.position.set(f.x, f.y + 1.4 * f.k, f.z); l.distance = 20 * Math.min(1.8, f.k); l.intensity = (.25 + escuro * 1.05) * (.88 + Math.sin(tempo * 13 + j) * .07 + Math.sin(tempo * 7.3 + j) * .06) * Math.min(1.6, f.k); });
  for (const f of fogos){
    if (Math.hypot(f.x - eu.x, f.z - eu.z) > 160) continue;
    f.g.children.forEach((c, j) => { const s = c.userData.s * (.85 + Math.sin(tempo * (11 + j * 3) + j) * .15); c.scale.set(s, s * (1 + Math.sin(tempo * 9 + j) * .2), s); c.rotation.y += dt * 2; });
    if (Math.random() < dt * 10 * f.k) brasa(f.x, f.y + .6 * f.k, f.z);
    if (f.k > 2 && Math.random() < dt * 14) fumaca(f.x, f.y + 4, f.z, 2.4);
  }
  const tl = J.tocha && J.tochaOn && !eu.morto;
  luzTocha.intensity = tl ? (.2 + escuro * .9) * (1 + Math.sin(tempo * 15) * .08) : 0;
  if (tl){ tochaG.userData.f.getWorldPosition(tmpB); luzTocha.position.copy(tmpB); tochaG.userData.f.children.forEach((c, j) => { const s = c.userData.s * (.8 + Math.sin(tempo * (13 + j * 4)) * .2); c.scale.set(s, s, s); }); }
}
const mc = $('mini'), gm = mc.getContext('2d');
function mini(){
  const R = 100, esc = R / 85; gm.clearRect(0, 0, 200, 200); gm.save(); gm.beginPath(); gm.arc(R, R, R, 0, TAU); gm.clip(); gm.fillStyle = '#1c5a7a'; gm.fillRect(0, 0, 200, 200);
  gm.translate(R, R); gm.rotate(camYaw + PI); gm.scale(esc, esc); gm.translate(-eu.x, -eu.z);
  gm.drawImage(mapaImg, -W.M, -W.M, W.LADO, W.LADO);
  const pt = (x, z, r, c) => { gm.beginPath(); gm.arc(x, z, r / esc, 0, TAU); gm.fillStyle = c; gm.fill(); gm.lineWidth = 1.5 / esc; gm.strokeStyle = 'rgba(0,0,0,.6)'; gm.stroke(); };
  for (const p of W.PONTOS){ if (J.abertos[p.id] || Math.abs(p.x - eu.x) > 90 || Math.abs(p.z - eu.z) > 90) continue; pt(p.x, p.z, 2.6, '#e8c070'); }
  for (const q of sacosRT) pt(q.s.x, q.s.z, 3.5, '#c8a0ff');
  for (const rt of constrRT) if (Math.abs(rt.d.x - eu.x) < 90 && Math.abs(rt.d.z - eu.z) < 90) pt(rt.d.x, rt.d.z, rt.d.t === 'cabana' ? 4.5 : 2.4, rt.d.t === 'cabana' ? '#5ad2e6' : '#a8d8e0');
  for (const b of bichos) if (!b.morto && (b.estado === 'caca' || b.raid || b.nat) && Math.abs(b.x - eu.x) < 90 && Math.abs(b.z - eu.z) < 90) pt(b.x, b.z, b.tipo === 'chefe' ? 4.5 : 2.8, b.nat ? '#ff4a3a' : '#ff9a5a');
  const a = alvoAtual(); if (a){ let x = a.x - eu.x, z = a.z - eu.z; const n = Math.hypot(x, z), mx = (R - 10) / esc; if (n > mx){ x *= mx / n; z *= mx / n; } pt(eu.x + x, eu.z + z, 6, '#ffd23f'); }
  gm.restore();
  const rel = eu.h - camYaw; gm.save(); gm.translate(R, R); gm.rotate(-rel); gm.beginPath(); gm.moveTo(0, -9); gm.lineTo(6, 7); gm.lineTo(-6, 7); gm.closePath(); gm.fillStyle = '#fff'; gm.fill(); gm.strokeStyle = '#000'; gm.lineWidth = 2; gm.stroke(); gm.restore();
}
const pj = new T.Vector3(); function proj2(x, y, z){ pj.set(x, y, z).project(cam); return pj.z > 1 ? null : {x: (pj.x * .5 + .5) * LV, y: (-pj.y * .5 + .5) * AV}; }
function desenhaMarcas(dt){
  const es = marcas.width / LV; g2.setTransform(es, 0, 0, es, 0, 0); g2.clearRect(0, 0, LV, AV); if (modo !== 'jogo' || eu.morto) return; g2.textAlign = 'center'; g2.lineJoin = 'round';
  const tx = (s, x, y, c, f) => { g2.font = f || '700 13px system-ui'; g2.lineWidth = 3; g2.strokeStyle = 'rgba(0,0,0,.8)'; g2.strokeText(s, x, y); g2.fillStyle = c; g2.fillText(s, x, y); };
  const losango = (x, y, r, c) => { g2.save(); g2.translate(x, y); g2.rotate(PI / 4); g2.fillStyle = c; g2.strokeStyle = 'rgba(0,0,0,.7)'; g2.lineWidth = 2; g2.fillRect(-r, -r, r * 2, r * 2); g2.strokeRect(-r, -r, r * 2, r * 2); g2.restore(); };
  for (const p of W.PONTOS){
    if (J.abertos[p.id]) continue; const d = dist(p, eu); if (d > 30) continue;
    const q = proj2(p.x, p.y + 1.8, p.z); if (!q) continue; g2.globalAlpha = lim(1.4 - d / 30, .3, 1); losango(q.x, q.y, 5, '#e8c070');
    if (d < 10) tx(p.nome, q.x, q.y - 12, '#f4e6c0', '700 11px system-ui'); g2.globalAlpha = 1;
  }
  for (const b of bichos){
    if (b.morto || dist(b, eu) > 40 || (b.hp >= b.max && b.estado !== 'caca' && !b.raid)) continue;
    const e = b.T.esc || 1, q = proj2(b.x, b.y + (b.nat ? 2.25 * e : b.tipo === 'tubarao' ? 1.2 : centroY(b) + .9), b.z); if (!q) continue;
    const w = b.T.pesado ? 60 : 36; g2.fillStyle = 'rgba(0,0,0,.65)'; g2.fillRect(q.x - w / 2 - 1, q.y - 1, w + 2, 6); g2.fillStyle = b.nat ? '#e8584a' : '#e8a24a'; g2.fillRect(q.x - w / 2, q.y, w * lim(b.hp / b.max, 0, 1), 4);
    if (dist(b, eu) < 22) tx(b.T.nome, q.x, q.y - 6, b.nat ? '#ffb0a0' : '#ffd8a0', '700 11px system-ui');
  }
  for (const b of bichos) if (b.morto && !b.nat && !b.saq && dist(b, eu) < 20){ const q = proj2(b.x, b.y + 1, b.z); if (q) tx('▼', q.x, q.y, '#ffe27a', '800 14px system-ui'); }
  for (const q0 of sacosRT){ if (dist(q0.s, eu) > 40) continue; const q = proj2(q0.s.x, 1.2, q0.s.z); if (q) tx('▼ saco', q.x, q.y, '#c8a0ff', '800 13px system-ui'); }
  const a = alvoAtual();
  if (a){
    const d = Math.round(dist(eu, a)), q = proj2(a.x, (a.y != null ? a.y : W.altura(a.x, a.z)) + 3.5, a.z), cor = '#ffd23f';
    if (q && d > 5){ const x = lim(q.x, 30, LV - 30), y = lim(q.y, 70, AV - 60); losango(x, y, 7, cor); tx(d + ' m', x, y + 24, cor); }
    else if (!q){ const e = angDif(rumo(a.x - eu.x, a.z - eu.z), camYaw) > 0; tx(e ? '◀ objetivo' : 'objetivo ▶', LV / 2 + (e ? -1 : 1) * Math.min(LV * .3, 260), AV * .36, cor, '800 14px system-ui'); }
  }
  // o que você pegou
  let py = AV * .62;
  for (let i = pops.length - 1; i >= 0; i--){ const p = pops[i]; p.v -= dt; if (p.v <= 0){ pops.splice(i, 1); continue; } g2.globalAlpha = Math.min(1, p.v * 2); tx(p.t, LV / 2 + 120, py - (1.6 - p.v) * 18, '#e8ffd8', '800 13px system-ui'); py -= 18; }
  g2.globalAlpha = 1;
  if (cons.ativo){ const q = proj2(cons.x, W.altura(cons.x, cons.z) + 3.2, cons.z); if (q) tx(cons.ok ? CONS[cons.t].nome : cons.motivo, q.x, q.y, cons.ok ? '#c8ffd8' : '#ffb0a0', '800 13px system-ui'); return; }
  const A = ARMAS[J.arma], cxm = LV / 2, cym = AV / 2;
  g2.strokeStyle = marcaAcerto > 0 ? '#ff6a5a' : 'rgba(255,255,255,.9)'; g2.lineWidth = 2;
  if (!A.tiro){ g2.beginPath(); g2.arc(cxm, cym, 3, 0, TAU); g2.stroke(); }
  else { const gap = eu.mira ? 4 : 9; g2.beginPath(); g2.moveTo(cxm - gap - 7, cym); g2.lineTo(cxm - gap, cym); g2.moveTo(cxm + gap, cym); g2.lineTo(cxm + gap + 7, cym); g2.moveTo(cxm, cym - gap - 7); g2.lineTo(cxm, cym - gap); g2.moveTo(cxm, cym + gap); g2.lineTo(cxm, cym + gap + 7); g2.stroke(); }
}
function txtEl(id, v){ const e = $(id); if (e.textContent !== v) e.textContent = v; }
const larg = (id, v) => { const e = $(id), w = lim(v, 0, 100).toFixed(1) + '%'; if (e.style.width !== w) e.style.width = w; };
function hud(){
  larg('bVida', J.hp); larg('bFome', J.fome); larg('bSede', J.sede); larg('bEnergia', J.energia);
  txtEl('relogio', `Dia ${J.dia} · ${relogio()}`);
  const vivosR = bichos.filter(b => b.raid && !b.morto).length;
  txtEl('ameaca', ataque ? (ataque.final ? `Defenda o sinal: ${vivosR} mascarados` : `Ataque: ${vivosR} mascarados`) : J.chamado ? 'Resgate às 6h' : '');
  const est = [J.veneno > 0 && 'Envenenado', eu.nadando && J.energia < 30 && 'Afogando!', J.fome <= 0 && 'Faminto', J.sede <= 0 && 'Desidratado'].filter(Boolean).join(' · ');
  txtEl('estado', est);
  txtEl('mochila', `Mochila ${usoMoch()}/${cap()}`);
  const A = ARMAS[J.arma]; txtEl('armaN', A.nome);
  txtEl('mun', A.tiro ? `${qtd('flecha')} flechas` : J.energia < A.gasto ? 'sem fôlego' : '');
  const m = MIS[J.mis], t = $('tarefa'), l = m ? `<small>${m.n}</small>${typeof m.o === 'function' ? m.o() : m.o}` : '<small>Livre</small>Explore a ilha. O mar sempre traz alguma coisa.';
  if (t.dataset.h !== l){ t.dataset.h = l; t.innerHTML = l; }
  const u = modo === 'jogo' ? usoCache : null, dica = u ? (u.f ? (toque ? 'Usar: ' : u.segura ? 'Segure F: ' : 'F: ') : '') + u.t : '';
  $('dica').hidden = !dica || buscaT > 0; if (dica) txtEl('dica', dica);
  $('cons').hidden = !cons.ativo;
  if (cons.ativo){ const C = CONS[cons.t]; txtEl('consN', `${C.nome} · ${custoTxt(C.custo)}`); txtEl('consM', cons.ok ? (toque ? 'Bater põe · Mira gira · Arma troca · Usar desmonta' : 'Clique põe · R gira · Tab troca · F desmonta · B sai') : cons.motivo); $('consM').classList.toggle('mal', !cons.ok); }
  if (toque){
    txtEl('tA', cons.ativo ? 'Pôr' : A.tiro ? 'Atirar' : 'Bater'); txtEl('tR', cons.ativo ? 'Girar' : 'Mira'); txtEl('tW', cons.ativo ? 'Peça' : 'Arma'); txtEl('tU', cons.ativo ? 'Tirar' : 'Usar'); txtEl('tB', cons.ativo ? 'Sair' : 'Obra');
    $('tC').classList.toggle('on', correTog); $('tR').classList.toggle('on', !cons.ativo && miraSeg); $('tR').hidden = !cons.ativo && !A.tiro; $('tT').hidden = !J.tocha; $('tT').classList.toggle('on', !!J.tochaOn);
  }
}
function ajusta(){ const r = cv.parentNode.getBoundingClientRect(); LV = Math.max(1, r.width); AV = Math.max(1, r.height); renderer.setSize(LV, AV, false); const d = Math.min(2, window.devicePixelRatio || 1); marcas.width = LV * d; marcas.height = AV * d; cam.aspect = LV / AV; cam.updateProjectionMatrix(); }
new ResizeObserver(ajusta).observe(cv.parentNode);

/* ---------- laço ---------- */
function passoEu(dt){
  if (eu.morto) return;
  const A = ARMAS[J.arma];
  let f = 0, s = 0;
  if (tecla.KeyW || tecla.ArrowUp) f += 1; if (tecla.KeyS || tecla.ArrowDown) f -= 1; if (tecla.KeyD || tecla.ArrowRight) s += 1; if (tecla.KeyA || tecla.ArrowLeft) s -= 1;
  f -= joy.y + pad.y; s += joy.x + pad.x;
  const n = Math.hypot(f, s); if (n > 1){ f /= n; s /= n; }
  const sx = Math.sin(camYaw), cz0 = Math.cos(camYaw), mx = sx * f - cz0 * s, mz = cz0 * f + sx * s, mov = Math.min(1, n);
  const hAqui = W.altura(eu.x, eu.z), lago = W.naLagoa(eu.x, eu.z), nivel = lago ? W.LAGOA.y : 0, prof = nivel - hAqui;
  eu.nadando = prof > 1.25; eu.raso = prof > .2 && !eu.nadando;
  eu.mira = !!(miraSeg || pad.mira) && !cons.ativo && !!A.tiro && !eu.nadando;
  const quer = (tecla.ShiftLeft || tecla.ShiftRight || correTog || pad.corre || joy.forte) && mov > .3 && !eu.mira;
  const corre = quer && !exausto;
  let vel = eu.nadando ? (corre ? 3.8 : 2.6) : (corre ? 7.4 : 4.6);
  vel *= (eu.raso ? .75 : 1) * (eu.mira ? .55 : 1) * (J.fome <= 0 || J.sede <= 0 ? .8 : 1) * (eu.atq > 0 ? .6 : 1) * (J.veneno > 0 ? .85 : 1);
  if (!eu.nadando && mov > .1){ const dh = W.altura(eu.x + mx * .8, eu.z + mz * .8) - hAqui; if (dh > .35) vel *= lim(1 - (dh - .35) * .9, .4, 1); }
  const px = eu.x, pz = eu.z;
  eu.x += mx * vel * dt; eu.z += mz * vel * dt; eu.v = vel * mov;
  W.empurra(eu, .38);
  eu.vx = (eu.x - px) / Math.max(dt, 1e-3); eu.vz = (eu.z - pz) / Math.max(dt, 1e-3);
  const rr = Math.hypot(eu.x, eu.z), mxR = W.RAIO + 150;
  if (rr > mxR){ eu.x *= mxR / rr; eu.z *= mxR / rr; if (avT <= 0) aviso('Mar aberto', 'Longe demais da ilha: a corrente te puxa de volta', true); }
  const hN = W.altura(eu.x, eu.z), nivN = W.naLagoa(eu.x, eu.z) ? W.LAGOA.y : 0;
  eu.y = mist(eu.y, nivN - hN > 1.25 ? nivN - 1.2 : hN, Math.min(1, dt * 12));
  eu.foco -= dt;
  const combate = eu.foco > 0 || eu.mira || cons.ativo || primeira;
  const alvoH = combate ? camYaw : (mov > .1 ? rumo(mx, mz) : eu.h);
  eu.h += angDif(alvoH, eu.h) * Math.min(1, dt * (combate ? 20 : mov > .1 ? 10 : 6));
  // fôlego: correr e nadar gastam; no fundo, sem fôlego, você se afoga
  if (eu.nadando){
    J.energia -= (mov > .1 ? (corre ? 9 : 3.2) : 1.4) * dt; eu.descanso = .8;
    if (J.energia <= 0){ J.energia = 0; J.hp -= 9 * dt; if (avisoAfogo <= 0){ avisoAfogo = 6; aviso('Sem fôlego!', 'Você está se afogando: volte para o raso', true); } if (J.hp <= 0){ morre(); return; } }
  } else if (corre){ J.energia -= 14 * dt; eu.descanso = .8; if (J.energia <= 0){ J.energia = 0; exausto = true; } }
  else { eu.descanso -= dt; if (eu.descanso <= 0) J.energia = Math.min(100, J.energia + 18 * dt); if (J.energia > 30) exausto = false; }
  avisoAfogo -= dt;
  const k = corre ? 1.5 : 1;
  J.fome = Math.max(0, J.fome - .085 * k * dt); J.sede = Math.max(0, J.sede - .125 * k * dt);
  if (J.veneno > 0){ J.veneno = Math.max(0, J.veneno - dt); J.hp -= 1.3 * dt; }
  if (J.fome <= 0 || J.sede <= 0){ J.hp -= ((J.fome <= 0 ? .5 : 0) + (J.sede <= 0 ? .7 : 0)) * dt; }
  else if (J.fome > 50 && J.sede > 50 && !J.veneno) J.hp = Math.min(100, J.hp + .3 * dt);
  if (fogoPerto(eu.x, eu.z, 5) && !J.veneno) J.hp = Math.min(100, J.hp + .6 * dt);
  if (J.hp <= 0){ morre(); return; }
  eu.cd -= dt; if (marcaAcerto > 0) marcaAcerto -= dt;
  if (eu.atq > 0){ eu.atq -= dt; if (!eu.atqFeito && eu.atq < eu.atqDur * .55){ eu.atqFeito = true; golpe(); } }
  if (!cons.ativo && (mouseAtk || tb.tA || pad.ataca) && !A.tiro) ataca();
  const ant = Math.sin(eu.passo); eu.passo += dt * (2 + eu.v * 1.7);
  if (eu.v > 1 && ant < 0 && Math.sin(eu.passo) >= 0){ if (eu.nadando || eu.raso){ S.sfx('whoosh', .12, 1.6); if (eu.raso) respingo(eu.x, eu.z, 2); } else S.sfx('step', corre ? .5 : .3); }
}
function animaEu(dt){
  const A = ARMAS[J.arma], p = P, a = Math.min(1, eu.v / 4.6) * .75; eu.fase += dt * (2 + eu.v * 1.7);
  const s = Math.sin(eu.fase);
  if (eu.morto){ p.g.position.set(eu.x, eu.y, eu.z); p.g.rotation.z = mist(p.g.rotation.z, PI / 2, Math.min(1, dt * 4)); p.corpo.position.y = mist(p.corpo.position.y, .25, Math.min(1, dt * 4)); return; }
  p.g.rotation.z = 0;
  if (eu.nadando){
    p.corpo.rotation.x = mist(p.corpo.rotation.x, eu.v > .5 ? 1.15 : .3, Math.min(1, dt * 5)); p.corpo.position.y = .9;
    p.bE.rotation.x = -PI / 2 + Math.sin(eu.fase * .8) * 1.4; p.bD.rotation.x = -PI / 2 - Math.sin(eu.fase * .8) * 1.4; p.pE.rotation.x = s * .5; p.pD.rotation.x = -s * .5; p.bE.rotation.z = p.bD.rotation.z = 0;
    if (armaM) armaM.visible = false; tochaG.visible = false;
    p.g.position.set(eu.x, eu.y, eu.z); p.g.rotation.y = eu.h; return;
  }
  if (armaM) armaM.visible = true; tochaG.visible = true;
  p.corpo.rotation.x = mist(p.corpo.rotation.x, 0, Math.min(1, dt * 8));
  p.pE.rotation.x = s * a; p.pD.rotation.x = -s * a; p.corpo.position.y = .9 + Math.abs(Math.cos(eu.fase)) * .05 * a; p.bE.rotation.z = 0; p.bD.rotation.z = 0;
  const comTocha = J.tocha && J.tochaOn;
  p.bE.rotation.x = comTocha ? -2.1 + s * a * .1 : -s * a * .8;
  if (A.tiro){
    const alvoPose = eu.mira || eu.foco > 0 ? 1 : 0; eu.pose = mist(eu.pose, alvoPose, Math.min(1, dt * (alvoPose ? 16 : 5)));
    const ax = mist(-.3 + s * a * .3, -PI / 2 - Math.asin(lim(mirDir.y, -1, 1)) * .9, eu.pose);
    p.bD.rotation.x = ax; p.bD.rotation.z = eu.pose * .2; if (!comTocha){ p.bE.rotation.x = mist(p.bE.rotation.x, ax + .1, eu.pose); p.bE.rotation.z = -.5 * eu.pose; }
    p.corpo.rotation.y = 0;
  } else if (eu.atq > 0){
    const k = 1 - eu.atq / eu.atqDur;
    if (J.arma === 'lanca'){ p.bD.rotation.x = k < .4 ? mist(-1.2, -1.4, k / .4) : mist(-1.6, -1.2, (k - .4) / .6); p.corpo.rotation.y = k < .4 ? .3 : mist(.3, -.3, Math.min(1, (k - .4) / .3)); }
    else { p.bD.rotation.x = k < .35 ? mist(-.3, -2.9, k / .35) : mist(-2.9, -.5, Math.min(1, (k - .35) / .3)); p.corpo.rotation.y = k < .35 ? .35 * k / .35 : mist(.35, -.45, Math.min(1, (k - .35) / .3)); }
  } else { p.bD.rotation.x = J.arma === 'lanca' ? -.5 + s * a * .3 : s * a * .8 - .15; p.corpo.rotation.y *= .8; }
  p.g.position.set(eu.x, eu.y, eu.z); p.g.rotation.y = eu.h;
}
function passoMundo(dt){
  const h0 = hora; hora += dt / DUR_H; if (hora >= 24) hora -= 24;
  const cruzou = x => h0 <= hora ? h0 < x && hora >= x : x > h0 || x <= hora;
  if (cruzou(18.5) && !J.chamado) aviso('Anoitecendo', J.constr.some(q => q.t === 'fogueira') ? 'Fique perto do fogo: os bichos têm medo dele' : 'À noite as onças caçam. Uma fogueira ajuda muito', true);
  if (cruzou(22) && !J.chamado && J.dia >= 3 && J.dia % 2 === 1 && J.raidDia !== J.dia && centroAcampamento()){ J.raidDia = J.dia; iniciaAtaque(false); }
  if (cruzou(5) && ataque && !ataque.final){ fimAtaque(); aviso('Os tambores pararam', 'Os mascarados voltaram para a aldeia'); }
  if (cruzou(6)) amanhece();
  for (const hh of [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22]) if (cruzou(hh + .01)) for (const rt of constrRT) if (rt.d.t === 'coletor'){ rt.d.agua = Math.min(6, (rt.d.agua || 0) + 1); if (rt.agua) rt.agua.visible = true; }
  if (ondas && J.chamado){ ondas.t -= dt; if (ondas.t <= 0){ iniciaAtaque(true, ondas.n); ondas.n++; ondas.t = 75; } }
  if (ataque){ tamborT -= dt; if (tamborT <= 0){ tamborT = .5; const d = bichos.filter(b => b.raid && !b.morto).reduce((m, b) => Math.min(m, dist(b, eu)), 999); if (d < 150){ const v = lim(1 - d / 150, .15, 1); S.nota(72, .18, 'sine', .14 * v); S.nota(96, .1, 'triangle', .05 * v, .25); } } }
  meio -= dt;
  if (meio <= 0){
    meio = .5; const z = W.zonaEm(eu.x, eu.z);
    if (z !== zonaAtual){ zonaAtual = z; if (z && !J.zonas.includes(z.id)){ J.zonas.push(z.id); aviso(z.nome, z.sub); S.sfx('score'); } }
    chkMis();
  }
  lento += dt; if (lento > 15){ lento = 0; salva(); }
}
let somT = 0;
function ambiente(dt){
  somT -= dt; if (somT > 0) return; somT = rnd(1.5, 3.5);
  const h = W.altura(eu.x, eu.z); let costa = h < 3;
  if (costa) S.sfx('whoosh', .18 * (1 - escuro * .3), .45);
  if (escuro < .5 && h > 2 && Math.random() < .5){ const f = rnd(2200, 3200); for (let i = 0; i < 3; i++) S.nota(f + i * rnd(-200, 300), .07, 'sine', .012, i * .09); }
  else if (escuro > .5 && Math.random() < .6){ for (let i = 0; i < 4; i++) S.nota(4200, .03, 'square', .003, i * .06); }
}
let ant = performance.now();
function quadro(agora){
  requestAnimationFrame(quadro);
  const dt = Math.min(.05, Math.max(0, (agora - ant) / 1000)); ant = agora; tempo += dt;
  if (modo === 'cinema'){ return; }
  lePad(); eixos(dt);
  if (modo === 'jogo'){ passoEu(dt); passoMundo(dt); povoa(dt); passoUso(dt); passoCons(); ambiente(dt); }
  if (modo === 'jogo' || modo === 'menu') passoBichos(dt);
  passoProjs(dt);
  animaEu(dt);
  avT -= dt; if (avT <= 0) $('aviso').className = '';
  const dor = $('dor'); if (+dor.style.opacity > 0) dor.style.opacity = Math.max(0, +dor.style.opacity - dt * 1.2);
  $('fraco').style.opacity = modo === 'jogo' && J.hp < 30 ? (.35 + Math.sin(tempo * 4) * .15).toFixed(2) : '0';
  camera(dt); luz(dt); passoPart(dt);
  for (const q of W.pedacos) q.im.visible = Math.hypot(q.x - cam.position.x, q.z - cam.position.z) < 470;
  renderer.render(cena, cam);
  if (modo === 'jogo'){ hud(); mini(); }
  desenhaMarcas(dt);
}

/* ---------- começo ---------- */
for (const d of J.constr) criaConstrRT(d);
for (const s of J.sacos) criaSacoRT(s);
placar(); ajusta(); camPit = .25; menu(); requestAnimationFrame(quadro);})();
