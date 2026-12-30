/* Maré Pirata — jogo: navegação, canhões, saque, tripulação, portos, tesouros, missões e interface.
   O mundo e os modelos vêm de mundo.js. */
(function(){
'use strict';
const S = Salao, fx = S.fx, T = window.THREE, $ = id => document.getElementById(id), K = 'mare-pirata:';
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
const W = criaMundo(T, toque), {altura, onda, NAVIOS, ILHAS, ilha, M, lim, mist, suave} = W;
const cena = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .5, 3200);
cena.background = new T.Color('#9fd0ea'); cena.fog = new T.Fog('#9fd0ea', 380, toque ? 1050 : 1350); cena.add(W.grupo);
const hemi = new T.HemisphereLight('#eaf6ff', '#36586a', .78), sol = new T.DirectionalLight('#fff0d0', .8); cena.add(hemi, sol, sol.target);

/* ---------- regras ---------- */
const ORDEM = ['bote', 'chalupa', 'brigue', 'galeao'], RES = ['madeira', 'pano', 'ferro'];
const CONSTRUIR = {
  chalupa: {ouro: 100, madeira: 40, pano: 10, ferro: 6},
  brigue: {ouro: 900, madeira: 120, pano: 40, ferro: 30},
  galeao: {ouro: 2800, madeira: 260, pano: 90, ferro: 80},
};
const MELHORIA = {
  casco: {nome: 'Casco reforçado', desc: '+25% de casco', custo: n => ({ouro: 150 * (n + 1) * (n + 1), madeira: 20 * (n + 1), ferro: 8 * (n + 1)})},
  velas: {nome: 'Velas de lona fina', desc: '+8% de velocidade', custo: n => ({ouro: 130 * (n + 1) * (n + 1), pano: 15 * (n + 1)})},
  canhoes: {nome: 'Canhões pesados', desc: '+20% de dano', custo: n => ({ouro: 180 * (n + 1) * (n + 1), ferro: 15 * (n + 1)})},
};
const FUNCOES = {
  marujo: {nome: 'Marujo', desc: 'Bom de corda e de sabre: vale mais na abordagem'},
  artilheiro: {nome: 'Artilheiro', desc: 'Recarrega os canhões mais rápido'},
  carpinteiro: {nome: 'Carpinteiro', desc: 'Conserta o casco em alto-mar'},
  navegador: {nome: 'Navegador', desc: 'Deixa o navio mais rápido'},
  cozinheiro: {nome: 'Cozinheiro', desc: 'A moral cai mais devagar'},
};
const NOMES = ['Zé Gancho', 'Maria Tempestade', 'Bento Perna-de-Pau', 'Rosa Maré', 'Tonho Sardinha', 'Lia Bússola', 'Chico Âncora', 'Dora Faísca', 'Juca Barbante', 'Nina Coral', 'Quim Pólvora', 'Bia Ventania', 'Tião Remo', 'Cida Rum', 'Leco Garoupa', 'Iara Farol', 'Duda Cutelo', 'Neco Tainha', 'Vera Corsária', 'Joca Mastro', 'Lúcia Sal', 'Beto Baleia', 'Fifa Gaivota', 'Ruy Canhão', 'Tereza Brisa', 'Paco Polvo', 'Mara Recife', 'Dito Corda', 'Gina Lua', 'Caio Pirão', 'Olga Arpão', 'Nando Vela', 'Zuza Siri', 'Rita Remendo', 'Gil Maresia', 'Sula Âmbar'];
const NOMES_NAV = {mercante: ['Boa Esperança', 'Santa Rita', 'Estrela do Sul', 'Flor do Mar', 'Fortuna', 'Rainha das Ondas', 'Sol Nascente', 'Bons Ventos'], pirata: ['Dente de Tubarão', 'Olho Vermelho', 'Barba Cinza', 'Mão de Ferro', 'Caolho', 'Viúva Alegre'], marinha: ['Fragata Real', 'Vigilante', 'Imperatriz', 'Guardiã', 'Leão do Mar']};
const BOATOS = ['Garrafas boiando às vezes trazem mapas de tesouro.', 'Mercantes baixam a bandeira quando o casco racha pela metade.', 'Na Baía do Sol a guarda não recebe quem tem duas estrelas ou mais.', 'Contra o vento nem o melhor galeão anda. Vá de lado.', 'Um bom carpinteiro remenda o casco no meio do mar.', 'Dizem que um navio fantasma guarda a Ilha da Caveira.', 'Piratas rivais atacam qualquer vela que passe perto.', 'Coqueiros dão madeira. É só desembarcar e cortar.', 'Os mapas da Coroa Afogada foram rasgados em quatro.', 'Tripulação de moral baixa trabalha devagar e um dia desembarca sem avisar.',
  'Relíquias antigas estão escondidas em ilhas distantes. Elas brilham quando você chega perto.', 'Naufrágios ainda guardam baús. Pare em cima e mergulhe.', 'Na Oficina do porto dá para pintar o navio e costurar uma bandeira nova.',
  'O Galeão Dourado afundou longe a sudeste, com um tridente a bordo.', 'Golfinhos acompanham quem navega com bons ventos.', 'Perto do Rochedo do Tubarão, ninguém cai na água de propósito.', 'Às vezes um baú inteiro sai boiando de um naufrágio.'];
const PRECO = {madeira: 4, pano: 7, ferro: 10}, PORTO_MULT = {velho: {madeira: .9, pano: 1.15, ferro: 1.2}, rubi: {madeira: 1.1, pano: .8, ferro: 1}, sol: {madeira: 1.2, pano: 1, ferro: .75}, esmeralda: {madeira: .7, pano: 1.1, ferro: 1.15}, coral: {madeira: 1.15, pano: .75, ferro: .8}};
/* personalização do navio */
const PALETA = {
  casco: [['Carvalho', '#5a3a22'], ['Ébano', '#2a2220'], ['Mogno', '#6a2a1e'], ['Musgo', '#2e4a32'], ['Azul-noite', '#22304a'], ['Chumbo', '#4a4a4e'], ['Vinho', '#4a1a2a'], ['Marfim', '#b8a47a']],
  faixa: [['Ouro', '#c8a04a'], ['Rubro', '#b8322a'], ['Osso', '#efe6d2'], ['Anil', '#3a7ac8'], ['Jade', '#3a9a5a'], ['Breu', '#18181c'], ['Púrpura', '#7a4ab0'], ['Turquesa', '#2ab0b0']],
  vela: [['Linho', '#efe6d2'], ['Neve', '#ffffff'], ['Breu', '#2a2a2e'], ['Sangue', '#a8322a'], ['Areia', '#d8c08a'], ['Mar', '#3a5a8a'], ['Musgo', '#4a7a4a'], ['Púrpura', '#5a3a7a']],
  bFundo: [['Preto', '#141418'], ['Vermelho', '#8a1a1a'], ['Azul', '#1f3f8a'], ['Verde', '#1f5a32'], ['Roxo', '#4a1f6a'], ['Branco', '#f2ece0'], ['Dourado', '#b8902a']],
  bCor: [['Osso', '#f2ece0'], ['Ouro', '#ffd23f'], ['Sangue', '#e83a2a'], ['Breu', '#141418'], ['Turquesa', '#5fe0d0']],
  bListra: [['Sem listras', ''], ['Ouro', '#ffd23f'], ['Sangue', '#e83a2a'], ['Osso', '#f2ece0']],
  eCor: [['Breu', '#141418'], ['Sangue', '#c8322e'], ['Ouro', '#e8b83a'], ['Osso', '#f2ece0'], ['Anil', '#2a5ab0']],
};
const DESENHOS = [['caveira', 'Caveira'], ['espadas', 'Sabres'], ['ampulheta', 'Ampulheta'], ['coracao', 'Coração'], ['ancora', 'Âncora'], ['lua', 'Lua'], ['estrela', 'Estrela'], ['polvo', 'Polvo']];
const ITENS = {
  carranca: {nome: 'Carranca na proa', op: [['nenhuma', 'Nenhuma', 0], ['sereia', 'Sereia', 250], ['aguia', 'Águia', 300], ['dragao', 'Dragão', 450]]},
  canhao: {nome: 'Acabamento dos canhões', op: [['ferro', 'Ferro', 0], ['bronze', 'Bronze', 200], ['prata', 'Prata', 350], ['ouro', 'Ouro maciço', 700]]},
  lanterna: {nome: 'Lanternas', op: [['nao', 'Sem lanternas', 0], ['sim', 'Lanternas de popa', 120]]},
};
const COR_CANHAO = {ferro: '#1a1a1e', bronze: '#a8743a', prata: '#c8ccd4', ouro: '#e8c04a'};
const VIS0 = () => ({band: 'caveira', bFundo: '#141418', bCor: '#f2ece0', bListra: '', casco: '#5a3a22', faixa: '#c8a04a', vela: '#efe6d2', emblema: 'nenhum', eCor: '#141418', carranca: 'nenhuma', canhao: 'ferro', lanterna: 'nao'});
const tom = (h, k) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(h.substr(i, 2), 16) * k)).toString(16).padStart(2, '0')).join('');
const GR = 30, V0 = 95;

/* ---------- estado salvo ---------- */
const velho = ilha('velho');
function largada(il){ const d = il.doc, a = il.doca; return {x: d.x + Math.cos(a) * 26, z: d.z + Math.sin(a) * 26, h: rumo(Math.cos(a), Math.sin(a))}; }
const NOVO = () => { const p = largada(velho); return {v: 1, x: p.x, z: p.z, h: p.h, hora: 8, dia: 0, navio: 'bote', hp: NAVIOS.bote.hp, ouro: 120, madeira: 6, pano: 0, ferro: 0, trip: [], moral: 80, procurado: 0, up: {casco: 0, velas: 0, canhoes: 0}, ilhas: ['velho'], mapas: [], cavados: [], pecas: 0, mis: 0, saques: 0, saqMerc: 0, tesouros: 0, fortuna: 0, lamento: false, fim: false, porto: 'velho', cortes: [], vis: VIS0(), loja: [], reliq: [], naufDia: {}, naufVistos: []}; };
let J = S.store.get(K + 'jogo', null); const temSalvo = !!(J && J.v === 1); J = Object.assign(NOVO(), temSalvo ? J : {});
J.up = Object.assign({casco: 0, velas: 0, canhoes: 0}, J.up); J.vis = Object.assign(VIS0(), J.vis);
for (const q of W.RELIQ) if (J.reliq.includes(q.id)) q.m.visible = false;
for (const i of J.cortes) if (W.arvores[i]){ W.arvores[i].ok = false; W.poeArvore(i); }

const conta = f => J.trip.reduce((s, t) => s + (t.f === f ? t.nv : 0), 0);
let ST = null;
function stats(){
  const N = NAVIOS[J.navio], n = J.trip.length, falta = N.min ? lim(n / N.min, 0, 1) : 1, mor = J.moral < 25 ? .8 : J.moral > 70 ? 1.08 : 1;
  return ST = {
    N, hpMax: Math.round(N.hp * (1 + J.up.casco * .25)),
    vel: N.vel * (1 + J.up.velas * .08 + Math.min(.3, conta('navegador') * .04)) * (.45 + .55 * falta) * (J.moral < 25 ? .9 : 1),
    recarga: Math.max(1.3, 3.4 * (1 - Math.min(.5, conta('artilheiro') * .07)) / mor),
    dano: 10 * (1 + J.up.canhoes * .2) * (1 + Math.min(.3, conta('artilheiro') * .03)),
    porLado: N.canhoes ? Math.max(1, Math.round(N.canhoes / 2 * Math.min(1, (n + 1) / (N.min + 1)))) : 0,
    conserto: conta('carpinteiro') * .9,
  };
}
function salva(){ if (!iniciado) return; J.x = eu.x; J.z = eu.z; J.h = eu.h; J.hp = Math.max(1, eu.hp); J.hora = hora; S.store.set(K + 'jogo', J); placar(); }
function placar(){
  const r = S.store.get(K + 'recorde', 0); if (J.fortuna > r) S.store.set(K + 'recorde', Math.floor(J.fortuna));
  $('sRel').textContent = J.reliq.length + '/' + W.RELIQ.length; $('sIlhas').textContent = J.ilhas.length + '/' + ILHAS.length; $('sSaq').textContent = J.saques; $('sTes').textContent = J.tesouros; $('sRec').textContent = num(Math.max(r, J.fortuna));
}
function ganha(v){ if (!v) return; J.ouro += v; J.fortuna += v; }
const pode = c => (c.ouro || 0) <= J.ouro && RES.every(r => (c[r] || 0) <= J[r]);
function paga(c){ J.ouro -= c.ouro || 0; for (const r of RES) J[r] -= c[r] || 0; }
const custoTxt = c => RES.filter(r => c[r]).map(r => `${c[r]} ${r}`).join(', ');

/* ---------- partículas ---------- */
const NP = toque ? 260 : 520, part = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({transparent: true, opacity: .85, depthWrite: false}), NP);
part.frustumCulled = false; cena.add(part);
const ps = Array.from({length: NP}, () => ({t: -2})), mz = new T.Matrix4(), cz = new T.Color(); let ip = 0;
for (let i = 0; i < NP; i++){ part.setMatrixAt(i, mz.makeScale(0, 0, 0)); part.setColorAt(i, cz.set('#fff')); }
function solta(x, y, z, vx, vy, vz, vida, r, c, g){ const q = ps[ip = (ip + 1) % NP]; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.t = q.d = vida; q.r = r; q.c = c; q.g = g || 0; }
function passoPart(dt){
  for (let i = 0; i < NP; i++){
    const q = ps[i]; if (q.t <= -1) continue; q.t -= dt;
    if (q.t <= 0){ q.t = -2; part.setMatrixAt(i, mz.makeScale(0, 0, 0)); continue; }
    q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    const k = q.t / q.d, r = q.r * (q.g ? 1 : 1.6 - k * .8); mz.makeScale(r, r, r); mz.setPosition(q.x, q.y, q.z); part.setMatrixAt(i, mz); part.setColorAt(i, cz.set(q.c).multiplyScalar(.6 + k * .4));
  }
  part.instanceMatrix.needsUpdate = true; if (part.instanceColor) part.instanceColor.needsUpdate = true;
}
const perto = (x, z, d) => Math.hypot(x - cam.position.x, z - cam.position.z) < d;
function fumaca(x, y, z, dx, dz){ if (!perto(x, z, 500)) return; for (let i = 0; i < 6; i++) solta(x + dx * 1.5, y, z + dz * 1.5, dx * rnd(3, 9) + rnd(-1, 1), rnd(.5, 2), dz * rnd(3, 9) + rnd(-1, 1), rnd(.8, 1.6), rnd(.6, 1.1), i < 2 ? '#ffb24a' : '#d8d8d8'); }
function respingo(x, z){ if (!perto(x, z, 450)) return; for (let i = 0; i < 9; i++) solta(x, .2, z, rnd(-2, 2), rnd(6, 13), rnd(-2, 2), rnd(.6, 1), rnd(.25, .5), '#f2fbff', 26); }
function lascas(x, y, z){ for (let i = 0; i < 9; i++) solta(x, y, z, rnd(-6, 6), rnd(2, 9), rnd(-6, 6), rnd(.5, 1), rnd(.15, .35), i < 3 ? '#ffb24a' : '#8a6236', 22); }
function explosao(x, y, z, n){ for (let i = 0; i < n; i++) solta(x, y, z, rnd(-9, 9), rnd(2, 14), rnd(-9, 9), rnd(.7, 1.6), rnd(.6, 1.6), i % 3 ? '#ff8a3a' : '#5a5a5a', 6); }
function brilho(x, y, z){ solta(x + rnd(-.6, .6), y + .3, z + rnd(-.6, .6), 0, rnd(1.5, 3), 0, rnd(.6, 1.1), rnd(.1, .2), '#ffe27a'); }
const vida = criaVida(T, W, cena, {solta, respingo});

/* ---------- navios ---------- */
const eu = {x: J.x, z: J.z, h: J.h, v: 0, leme: 0, vela: 0, velaAlvo: 0, y: 0, arf: 0, rol: 0, tipo: J.navio, hp: J.hp, cdE: 0, cdD: 0, m: null, fac: 'pirata', maxV: 10};
let tripG = null;
function poeNavio(){
  const pos = eu.m ? {p: eu.m.position.clone(), r: eu.m.rotation.clone()} : null;
  if (eu.m){ cena.remove(eu.m); eu.m.traverse(o => { if (o.geometry && o.geometry.type === 'BufferGeometry') o.geometry.dispose(); }); }
  eu.tipo = J.navio; eu.m = W.navioModelo(J.navio, estiloEu(), bandEu()); cena.add(eu.m); tripG = null; tripVis();
  if (pos){ eu.m.position.copy(pos.p); eu.m.rotation.copy(pos.r); }
}
function estiloEu(v = J.vis){ return {casco: v.casco, alto: tom(v.casco, 1.35), fundo: tom(v.casco, .52), faixa: v.faixa, vela: v.vela, conves: '#a8865a', emblema: v.emblema, emblemaCor: v.eCor, carranca: v.carranca, lanterna: v.lanterna === 'sim', canhao: COR_CANHAO[v.canhao]}; }
function bandEu(v = J.vis){ return {desenho: v.band, fundo: v.bFundo, cor: v.bCor, listra: v.bListra}; }
function tripVis(){
  const ud = eu.m.userData; if (tripG) ud.c.remove(tripG); tripG = new T.Group(); ud.c.add(tripG);
  const N = NAVIOS[eu.tipo], n = Math.min(J.trip.length + 1, 10);
  for (let i = 0; i < n; i++){
    const m = new W.Malha().caixa(0, .45, 0, .45, .6, .3, i ? pega(['#8a2a24', '#2a4a6a', '#e8dcc0', '#5a6a3a']) : '#1e1a1a').caixa(0, .95, 0, .3, .3, .3, '#d8a47c').caixa(0, 1.14, 0, .34, .1, .34, i ? '#c8322e' : '#1e1a1a').mesh();
    const z = i === 0 ? -N.L * .28 : rnd(-N.L * .3, N.L * .3), u = (z + N.L / 2) / N.L, w = W.larg(u) * N.B / 2 * .7;
    m.position.set(i === 0 ? 0 : rnd(-w, w), ud.deck, z); m.rotation.y = rnd(-1, 1); tripG.add(m);
  }
}
poeNavio(); stats(); eu.hp = Math.min(eu.hp, ST.hpMax);

const navs = [];
function alvoVaga(n){
  if (n.fac === 'mercante' && Math.random() < .6){ const p = pega(ILHAS.filter(l => l.porto)); return {x: p.doc.x, z: p.doc.z}; }
  for (let t = 0; t < 30; t++){ const a = rnd(0, TAU), d = rnd(200, 700), x = lim(eu.x + Math.sin(a) * d, -M + 80, M - 80), z = lim(eu.z + Math.cos(a) * d, -M + 80, M - 80); if (altura(x, z) < -15) return {x, z}; }
  return {x: n.x + rnd(-300, 300), z: n.z + rnd(-300, 300)};
}
function criaNav(fac, tipo, x, z, o = {}){
  const N = NAVIOS[tipo];
  const n = {fac, tipo, x, z, h: o.h != null ? o.h : rnd(0, TAU), v: 0, leme: 0, vela: .8, velaAlvo: .8, y: 0, arf: 0, rol: 0, cdE: rnd(1, 3), cdD: rnd(1, 3), hostil: !!o.hostil, rendido: false, foge: false, afunda: 0, ver: 0,
    max: Math.round(N.hp * {mercante: .75, pirata: .9, marinha: 1.05, fantasma: 2}[fac]), trip: Math.max(2, Math.round(N.trip * {mercante: .5, pirata: .85, marinha: 1, fantasma: 1.6}[fac])),
    maxV: N.vel * {mercante: .76, pirata: .9, marinha: .92, fantasma: 1}[fac], nome: o.nome || pega(NOMES_NAV[fac])};
  n.hp = n.max; n.wp = alvoVaga(n);
  const est = fac === 'pirata' ? 'rival' : fac; n.m = W.navioModelo(tipo, est, est); cena.add(n.m); navs.push(n); return n;
}
function tiraNav(n){ const i = navs.indexOf(n); if (i >= 0) navs.splice(i, 1); cena.remove(n.m); n.m.traverse(o => { if (o.geometry && o.geometry.type === 'BufferGeometry') o.geometry.dispose(); }); n.morto = true; }

function fatorVento(h){ const a = Math.abs(angDif(h, vento.a)); return a < PI / 2 ? .8 + .2 * Math.sin(a) : .22 + .78 * Math.pow(Math.sin(a), .8); }
function moveNavio(n, dt){
  const N = NAVIOS[n.tipo];
  n.vela = mist(n.vela, n.velaAlvo, Math.min(1, dt * 1.3));
  const fv = n.tipo === 'bote' ? .72 + .28 * fatorVento(n.h) : fatorVento(n.h), alvoV = n.maxV * n.vela * fv * (n.vela > .02 ? 1 : 0);
  n.v += (alvoV - n.v) * Math.min(1, dt * (alvoV > n.v ? .32 : .55));
  n.h += n.leme * N.giro * (.35 + .65 * Math.min(1, Math.abs(n.v) / 5)) * dt;
  const sh = Math.sin(n.h), ch = Math.cos(n.h), nx = n.x + sh * n.v * dt, nz = n.z + ch * n.v * dt, prof = -N.D * .85;
  if (altura(nx + sh * N.L * .45, nz + ch * N.L * .45) > prof || altura(nx, nz) > prof || altura(nx - sh * N.L * .4, nz - ch * N.L * .4) > prof){
    const gx = altura(n.x + 3, n.z) - altura(n.x - 3, n.z), gz = altura(n.x, n.z + 3) - altura(n.x, n.z - 3), gn = Math.hypot(gx, gz) || 1;
    if (n === eu && Math.abs(n.v) > 4){ ferir(eu, (Math.abs(n.v) - 4) * 2.2, null); S.sfx('break'); S.toast('Encalhou! Cuidado com as pedras', 1400); }
    n.x -= gx / gn * 1.2; n.z -= gz / gn * 1.2; n.v *= -.25;
  } else { n.x = nx; n.z = nz; }
  if (Math.abs(n.x) > M - 15 || Math.abs(n.z) > M - 15){ n.x = lim(n.x, -M + 15, M - 15); n.z = lim(n.z, -M + 15, M - 15); n.v *= .6; if (n === eu && avT <= 0) aviso('Fim do mapa', 'Além daqui o mar engole navios', true); }
}
function boia(n){
  const N = NAVIOS[n.tipo], ch = Math.cos(n.h), sh = Math.sin(n.h), hl = N.L * .4, hb = N.B * .45;
  const yP = onda(n.x + sh * hl, n.z + ch * hl, tempo), yT = onda(n.x - sh * hl, n.z - ch * hl, tempo), yE = onda(n.x + ch * hb, n.z - sh * hb, tempo), yD = onda(n.x - ch * hb, n.z + sh * hb, tempo);
  const af = n.afunda || 0;
  n.y = (yP + yT + yE + yD) / 4 * .85 - af * af * .35;
  n.arf = -Math.atan2(yP - yT, N.L * .8) * .8 + af * .07;
  n.rol = Math.atan2(yE - yD, N.B * .9) * .6 - n.leme * Math.min(1, Math.abs(n.v) / 10) * .06 + af * .09;
  n.m.position.set(n.x, n.y, n.z); n.m.rotation.set(n.arf, n.h, n.rol);
  const ud = n.m.userData; for (const v of ud.velas){ v.scale.y = .1 + .9 * n.vela; v.scale.z = .5 + .5 * n.vela; }
  if (ud.band) ud.band.rotation.y = PI / 2 + Math.sin(tempo * 7 + n.x) * .18;
}
/* espuma atrás do navio e borrifo na proa */
function esteira(n, dt){
  if (n.v < 2.5) return; const N = NAVIOS[n.tipo], sh = Math.sin(n.h), ch = Math.cos(n.h), k = N.L / 13 + .4;
  if (Math.random() < dt * (5 + n.v)) for (const s of [1, -1]){
    const x = n.x - sh * N.L * .42 + ch * s * N.B * .3, z = n.z - ch * N.L * .42 - sh * s * N.B * .3;
    solta(x, onda(x, z, tempo) + .15, z, ch * s * 1.4 - sh, .05, -sh * s * 1.4 - ch, rnd(1.6, 2.6), rnd(.45, .8) * k, '#eef8ff');
  }
  if (n.v > 8 && Math.random() < dt * n.v * .8){ const s = Math.random() < .5 ? 1 : -1, x = n.x + sh * N.L * .46 + ch * s * N.B * .2, z = n.z + ch * N.L * .46 - sh * s * N.B * .2; solta(x, n.y + .3, z, ch * s * rnd(2, 4) + sh * n.v * .5, rnd(3, 6), -sh * s * rnd(2, 4) + ch * n.v * .5, rnd(.5, .8), rnd(.2, .35) * k, '#ffffff', 20); }
}
function efeitosMundo(dt){
  for (const il of ILHAS){
    if (il.cratera && perto(il.x, il.z, 1000) && Math.random() < dt * 10){ const c = il.cratera, brasa = Math.random() < .25; solta(c.x + rnd(-6, 6), c.y + 2, c.z + rnd(-6, 6), rnd(-1.5, 1.5) + Math.sin(vento.a) * 2, rnd(5, 9), rnd(-1.5, 1.5) + Math.cos(vento.a) * 2, brasa ? rnd(1, 2) : rnd(3, 5), brasa ? rnd(.3, .6) : rnd(2.5, 4.5), brasa ? '#ff8a2a' : '#6a6460', brasa ? -2 : 0); }
    if (il.cristais && perto(il.x, il.z, 300) && Math.random() < dt * 8){ const a = rnd(0, TAU), d = rnd(0, il.r * .7), x = il.x + Math.cos(a) * d, z = il.z + Math.sin(a) * d; solta(x, altura(x, z) + rnd(1, 5), z, 0, rnd(.5, 1.5), 0, rnd(.8, 1.4), rnd(.1, .22), pega(['#8fe8ff', '#c08aff', '#7affd8'])); }
  }
  for (const n of W.NAUFRAGIOS) if (J.naufDia[n.id] !== J.dia && perto(n.x, n.z, 260) && Math.random() < dt * 4) solta(n.x + rnd(-6, 6), .1, n.z + rnd(-6, 6), 0, rnd(1, 2.5), 0, rnd(.6, 1.1), rnd(.2, .4), '#e8f8ff');
}
function colide(a, b){
  const r = (NAVIOS[a.tipo].L + NAVIOS[b.tipo].L) * .3, d = dist(a, b); if (d >= r || d < .01) return;
  const k = (r - d) / d * .5, dx = (a.x - b.x) * k, dz = (a.z - b.z) * k; a.x += dx; a.z += dz; b.x -= dx; b.z -= dz; a.v *= .96; b.v *= .96;
}

/* ---------- canhões ---------- */
const balas = [], poolBala = [], fila = [];
function bala(x, y, z, vx, vy, vz, dono, dano){ const m = poolBala.pop() || new T.Mesh(W.geos.bala, W.matBala); m.position.set(x, y, z); cena.add(m); balas.push({x, y, z, vx, vy, vz, dono, dano, m, t: 6}); }
const mira = d => .5 * Math.asin(lim(d * GR / (V0 * V0), 0, .999));
function dispara(n, lado, alvo){
  const cs = n.m.userData.canhoes.filter(c => c.s === lado); if (!cs.length) return;
  const q = n === eu ? ST.porLado : cs.length, dano = n === eu ? ST.dano : 9 * {mercante: .7, pirata: 1, marinha: 1.15, fantasma: 1.5}[n.fac];
  const erro = n === eu ? .018 : n.fac === 'fantasma' ? .035 : .045;
  let base = n.h + lado * PI / 2, d = 85;
  if (alvo){
    let ax = alvo.x, az = alvo.z; const t = dist(n, alvo) / 88; ax += Math.sin(alvo.h) * alvo.v * t; az += Math.cos(alvo.h) * alvo.v * t;
    base += lim(angDif(rumo(ax - n.x, az - n.z), base), -.5, .5); d = lim(Math.hypot(ax - n.x, az - n.z), 20, 175);
  }
  cs.slice(0, Math.max(1, Math.min(q, cs.length))).forEach((c, i) => fila.push({t: i * .09 + rnd(0, .04), n, c, base, d, dano, erro}));
}
function passoFila(dt){
  for (let i = fila.length - 1; i >= 0; i--){
    const f = fila[i]; f.t -= dt; if (f.t > 0) continue; fila.splice(i, 1);
    const n = f.n; if (n.afunda || n.morto) continue;
    const ch = Math.cos(n.h), sh = Math.sin(n.h), c = f.c, wx = n.x + c.x * ch + c.z * sh, wz = n.z - c.x * sh + c.z * ch, wy = n.y + c.y;
    const dd = f.d * (1 + rnd(-f.erro, f.erro) * 2), el = mira(dd) + rnd(-f.erro, f.erro) * .3, ang = f.base + rnd(-f.erro, f.erro), vh = V0 * Math.cos(el);
    bala(wx, wy, wz, Math.sin(ang) * vh + sh * n.v * .5, V0 * Math.sin(el), Math.cos(ang) * vh + ch * n.v * .5, n, f.dano);
    fumaca(wx, wy, wz, Math.sin(ang), Math.cos(ang));
    const de = dist(n, cam.position); if (de < 420) S.sfx('boom', n === eu ? .5 : .4 * (1 - de / 420));
  }
}
function acerta(n, b){
  const N = NAVIOS[n.tipo], dx = b.x - n.x, dz = b.z - n.z; if (dx * dx + dz * dz > N.L * N.L) return false;
  const c = Math.cos(n.h), s = Math.sin(n.h), lx = dx * c - dz * s, lz = dx * s + dz * c;
  if (Math.abs(lz) > N.L / 2 + .3) return false; const u = lim((lz + N.L / 2) / N.L, 0, 1), y = b.y - n.y;
  return Math.abs(lx) < W.larg(u) * N.B / 2 + .4 && y > -N.D && y < N.alt + N.L * .55;
}
function passoBalas(dt){
  for (let i = balas.length - 1; i >= 0; i--){
    const b = balas[i]; b.vy -= GR * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.t -= dt; b.m.position.set(b.x, b.y, b.z);
    let fim = b.t <= 0, alvo = null;
    if (!fim){ if (b.dono !== eu && !pe.ativo && acerta(eu, b)) alvo = eu; else for (const n of navs) if (n !== b.dono && !n.afunda && acerta(n, b)){ alvo = n; break; } }
    if (alvo){ fim = true; ferir(alvo, b.dano * rnd(.8, 1.2), b.dono); lascas(b.x, b.y, b.z); }
    else if (!fim && b.y < onda(b.x, b.z, tempo) - .2){ fim = true; if (altura(b.x, b.z) > b.y - 1) lascas(b.x, b.y, b.z); else respingo(b.x, b.z); }
    if (fim){ cena.remove(b.m); poolBala.push(b.m); balas.splice(i, 1); }
  }
}
function fogo(lado){
  if (modo !== 'jogo' || pe.ativo) return;
  if (!NAVIOS[eu.tipo].canhoes){ S.toast('O bote não tem canhões. Construa uma chalupa no estaleiro'); return; }
  const k = lado > 0 ? 'cdE' : 'cdD'; if (eu[k] > 0){ S.sfx('tick'); return; }
  let alvo = null, mel = 1e9;
  for (const n of navs){ if (n.afunda) continue; const d = dist(n, eu); if (d > 190) continue; const df = Math.abs(angDif(rumo(n.x - eu.x, n.z - eu.z), eu.h + lado * PI / 2)); if (df < .6 && d < mel){ mel = d; alvo = n; } }
  dispara(eu, lado, alvo); eu[k] = ST.recarga; treme = Math.max(treme, .25); fx.vibrar(30);
}
function ferir(n, d, de){
  if (n === eu){
    if (pe.ativo || modo !== 'jogo') return; eu.hp -= d; if (de){ S.sfx('hurt'); treme = Math.max(treme, .5); $('dor').style.opacity = .6; fx.vibrar(50); }
    if (eu.hp <= 0) naufragio(); return;
  }
  n.hp -= d; n.ver = 6; S.sfx('break', .5);
  if (de === eu){
    procT = 0;
    if (!n.hostil && !n.rendido){ n.hostil = true; if (n.fac === 'mercante' || n.fac === 'marinha'){ J.procurado = Math.min(5, J.procurado + 1); S.toast(n.fac === 'marinha' ? 'Você atacou a marinha: +1 estrela' : 'Ataque a mercante: a marinha foi avisada'); } }
    if (n.fac === 'mercante') n.foge = true;
  }
  if (n.fac === 'mercante' && !n.rendido && n.hp > 0 && n.hp < n.max * .5){ n.rendido = true; n.hostil = false; n.foge = false; aviso(n.nome + ' se rendeu', 'Encoste e aperte ' + (toque ? 'Usar' : 'F') + ' para abordar'); S.sfx('score'); }
  if (n.hp <= 0) afunda(n, de === eu, true);
}
function saqueDe(n, k){
  const o = NAVIOS[n.tipo].ordem, f = n.fac, L = {ouro: 0, madeira: 0, pano: 0, ferro: 0, mapa: false};
  if (f === 'mercante') Object.assign(L, {ouro: (90 + ri(120)) * o, madeira: (10 + ri(14)) * o, pano: (6 + ri(8)) * o, ferro: (2 + ri(6)) * o, mapa: Math.random() < .3});
  else if (f === 'pirata') Object.assign(L, {ouro: (120 + ri(150)) * o, madeira: (6 + ri(8)) * o, pano: (3 + ri(5)) * o, ferro: (4 + ri(6)) * o, mapa: Math.random() < .45});
  else if (f === 'marinha') Object.assign(L, {ouro: (140 + ri(140)) * o, madeira: 8 * o, pano: 4 * o, ferro: (10 + ri(10)) * o, mapa: Math.random() < .2});
  else Object.assign(L, {ouro: 3000, madeira: 60, pano: 40, ferro: 60});
  for (const r of ['ouro', ...RES]) L[r] = Math.round(L[r] * k);
  return L;
}
function afunda(n, meu, barris){
  if (n.afunda) return; n.afunda = .001; n.hostil = false; n.rendido = false; n.ladoAf = Math.random() < .5 ? 1 : -1;
  explosao(n.x, n.y + 3, n.z, 30); if (dist(n, eu) < 400){ S.sfx('boom', 1); treme = Math.max(treme, .6); }
  if (!meu) return;
  J.saques++; if (n.fac === 'mercante') J.saqMerc++; if (n.fac === 'marinha') J.procurado = Math.min(5, J.procurado + 1); J.moral = Math.min(100, J.moral + 10);
  if (barris){
    const L = saqueDe(n, n.fac === 'fantasma' ? 1 : .5), q = 3 + ri(3);
    for (let i = 0; i < q; i++){ const c = {}; for (const r of ['ouro', ...RES]) c[r] = Math.round(L[r] / q); criaItem('barril', n.x + rnd(-10, 10), n.z + rnd(-10, 10), c, 90); }
    if (L.mapa) criaItem('garrafa', n.x + rnd(-8, 8), n.z + rnd(-8, 8), {mapa: true}, 90);
  }
  if (n.fac === 'fantasma'){ J.lamento = true; aviso('O Lamento afundou!', 'A Coroa Afogada está livre na Ilha da Caveira'); S.sfx('win'); atualizaX(); }
  else aviso(n.nome + ' afundou', barris ? 'Pegue os barris que ficaram boiando' : '');
  salva();
}

/* ---------- IA dos outros navios ---------- */
let spawnT = 0;
function povoa(dt){
  spawnT -= dt; if (spawnT > 0) return; spawnT = 2;
  for (const n of navs.slice()) if (!n.afunda && dist(n, eu) > (n.fac === 'fantasma' ? 1700 : 1450)) tiraNav(n);
  const cav = ilha('caveira');
  if (J.mis >= 8 && !J.lamento && !navs.some(n => n.fac === 'fantasma') && dist(eu, cav) < 600){
    const a = rumo(eu.x - cav.x, eu.z - cav.z); criaNav('fantasma', 'galeao', cav.x + Math.sin(a) * (cav.r + 150), cav.z + Math.cos(a) * (cav.r + 150), {hostil: true, nome: 'O Lamento', h: a + PI / 2});
    aviso('O Lamento', 'O navio fantasma acordou', true); S.sfx('zap');
  }
  const alvo = J.navio === 'bote' ? 3 : 5 + Math.min(4, J.procurado);
  if (navs.filter(n => !n.afunda).length >= alvo) return;
  let x = 0, z = 0, ok = false;
  for (let t = 0; t < 25 && !ok; t++){ const a = rnd(0, TAU), d = rnd(600, 950); x = eu.x + Math.sin(a) * d; z = eu.z + Math.cos(a) * d; ok = Math.abs(x) < M - 80 && Math.abs(z) < M - 80 && altura(x, z) < -15 && !ILHAS.some(l => Math.hypot(l.x - x, l.z - z) < l.r + 80); }
  if (!ok) return;
  const ord = NAVIOS[J.navio].ordem, r = Math.random();
  let fac = 'mercante'; if (J.mis >= 3){ const pm = .2 + J.procurado * .08; if (r < pm) fac = 'marinha'; else if (r < pm + .25) fac = 'pirata'; }
  let tier = fac === 'marinha' ? (J.procurado >= 3 || ord >= 3 ? 3 : 2) : lim(Math.max(1, ord) + ri(3) - 1, 1, 3);
  if (fac === 'pirata' && ord <= 1) tier = 1;
  criaNav(fac, ORDEM[tier], x, z);
}
function passoNavs(dt){
  const alvoOk = !pe.ativo;
  for (const n of navs.slice()){
    if (n.afunda){ n.afunda += dt; n.v *= .97; n.vela = Math.max(0, n.vela - dt * .3); boia(n); if (Math.random() < dt * 14 && perto(n.x, n.z, 500)) solta(n.x + rnd(-3, 3), n.y + 2, n.z + rnd(-3, 3), rnd(-1, 1), rnd(2, 4), rnd(-1, 1), 1.5, rnd(.8, 1.6), '#4a4a4a'); if (n.afunda > 7) tiraNav(n); continue; }
    n.ver -= dt; n.cdE -= dt; n.cdD -= dt;
    const d = dist(n, eu), N = NAVIOS[n.tipo];
    if (n.fac === 'pirata' && d < 230 && J.mis >= 3) n.hostil = true;
    if (n.fac === 'marinha' && J.procurado > 0 && d < 240 + J.procurado * 50) n.hostil = true;
    if (n.fac === 'fantasma') n.hostil = d < 700;
    if (n.hostil && d > 800 && n.fac !== 'fantasma'){ n.hostil = false; n.foge = false; }
    let alvoH = null;
    if (n.rendido) n.velaAlvo = 0;
    else if (n.foge && d < 650){ alvoH = rumo(n.x - eu.x, n.z - eu.z); n.velaAlvo = 1; }
    else if (n.hostil && alvoOk){
      const b = rumo(eu.x - n.x, eu.z - n.z);
      if (d > 140) alvoH = b;
      else { const s = Math.abs(angDif(b + PI / 2, n.h)) < Math.abs(angDif(b - PI / 2, n.h)) ? 1 : -1; alvoH = b + s * PI / 2 + (d < 55 ? s * .45 : d > 100 ? -s * .35 : 0); }
      n.velaAlvo = d < 140 ? .65 : 1;
    } else {
      if (!n.wp || Math.hypot(n.wp.x - n.x, n.wp.z - n.z) < 70) n.wp = alvoVaga(n);
      alvoH = rumo(n.wp.x - n.x, n.wp.z - n.z); n.velaAlvo = .8;
    }
    if (alvoH != null){
      const la = N.L * .5 + 40, fr = a => altura(n.x + Math.sin(a) * la, n.z + Math.cos(a) * la);
      if (fr(n.h) > -6 || fr(alvoH) > -6) alvoH = n.h + (fr(n.h + .7) < fr(n.h - .7) ? .9 : -.9);
      n.leme = lim(angDif(alvoH, n.h) * 1.6, -1, 1);
    } else n.leme *= .9;
    moveNavio(n, dt); boia(n); if (d < 260) esteira(n, dt * .6);
    if ((n.hostil || n.foge) && alvoOk && !n.rendido && d < 175 && N.canhoes){
      const c = Math.cos(n.h), s = Math.sin(n.h), dx = eu.x - n.x, dz = eu.z - n.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lz) < Math.abs(lx) * .6){ const lado = lx > 0 ? 1 : -1, k = lado > 0 ? 'cdE' : 'cdD'; if (n[k] <= 0){ dispara(n, lado, eu); n[k] = rnd(3.8, 5.8) * (n.fac === 'fantasma' ? .6 : n.fac === 'mercante' ? 1.5 : 1); } }
    }
    if (n.fac === 'fantasma' && Math.random() < dt * 10 && perto(n.x, n.z, 400)) solta(n.x + rnd(-4, 4), n.y + rnd(4, 16), n.z + rnd(-10, 10), 0, rnd(.5, 2), 0, 1.4, rnd(.3, .7), '#6fffb0');
  }
  if (!pe.ativo) for (const n of navs) if (!n.afunda) colide(eu, n);
  for (let i = 0; i < navs.length; i++) for (let j = i + 1; j < navs.length; j++) if (!navs[i].afunda && !navs[j].afunda) colide(navs[i], navs[j]);
}

/* ---------- itens boiando ---------- */
const itens = []; let itemT = 0;
function criaItem(tipo, x, z, c, t){ const m = new T.Mesh(W.geos[tipo], W.mats.cor); cena.add(m); const it = {tipo, x, z, c, m, t: t || 0, f: rnd(0, TAU)}; itens.push(it); return it; }
function tiraItem(it){ const i = itens.indexOf(it); if (i >= 0) itens.splice(i, 1); cena.remove(it.m); }
function mapaLivre(){ return ILHAS.filter(l => !l.porto && !l.caveira && !J.cavados.includes(l.id) && !J.mapas.includes(l.id)); }
function mapaNovo(){ const l = mapaLivre(); if (!l.length){ ganha(60); return ''; } const il = pega(l); J.mapas.push(il.id); atualizaX(); return il.nome; }
function passoItens(dt){
  itemT -= dt;
  if (itemT <= 0){
    itemT = 1.5;
    for (const it of itens.slice()) if (dist(it, eu) > (it.t ? 1200 : 850)) tiraItem(it);
    if (itens.filter(i => !i.t).length < (J.navio === 'bote' ? 12 : 7)){
      for (let k = 0; k < 15; k++){
        const a = rnd(0, TAU), d = rnd(J.navio === 'bote' ? 60 : 150, 520), x = eu.x + Math.sin(a) * d, z = eu.z + Math.cos(a) * d;
        if (altura(x, z) > -6 || Math.abs(x) > M - 40 || Math.abs(z) > M - 40) continue;
        const r = Math.random();
        if (r < .045) criaItem('bau', x, z, {ouro: 70 + ri(150), pano: ri(6), ferro: ri(5), mapa: Math.random() < .2, bau: true});
        else if (r < .13) criaItem('garrafa', x, z, {mapa: true});
        else if (r < .62) criaItem('caixa', x, z, {madeira: 4 + ri(6), pano: Math.random() < .35 ? 2 + ri(3) : 0, ferro: Math.random() < .25 ? 1 + ri(3) : 0});
        else criaItem('barril', x, z, {ouro: 8 + ri(20), pano: Math.random() < .3 ? 2 + ri(4) : 0, ferro: Math.random() < .3 ? 1 + ri(2) : 0});
        break;
      }
    }
  }
  const alc = NAVIOS[eu.tipo].L * .55 + 3;
  for (const it of itens.slice()){
    if (it.t){ it.t -= dt; if (it.t <= 0){ tiraItem(it); continue; } }
    const di = dist(it, eu); if (!pe.ativo && di < alc + 14 && di > .1){ it.x += (eu.x - it.x) / di * 7 * dt; it.z += (eu.z - it.z) / di * 7 * dt; }
    it.f += dt; it.m.position.set(it.x, onda(it.x, it.z, tempo) - .25, it.z); it.m.rotation.set(Math.sin(it.f * 1.3) * .2, it.f * .3, Math.cos(it.f) * .2);
    if ((it.tipo === 'garrafa' || it.tipo === 'bau') && Math.random() < dt * (it.tipo === 'bau' ? 8 : 3) && perto(it.x, it.z, 200)) brilho(it.x, it.m.position.y + .3, it.z);
    if (!pe.ativo && modo === 'jogo' && dist(it, eu) < alc) pegaItem(it);
  }
}
function pegaItem(it){
  tiraItem(it); const c = it.c, p = [];
  if (c.ouro){ ganha(c.ouro); p.push(`${c.ouro} de ouro`); }
  for (const r of RES) if (c[r]){ J[r] += c[r]; p.push(`${c[r]} ${r}`); }
  if (c.mapa){ const n = mapaNovo(); if (n){ aviso(c.bau ? 'Baú boiando!' : 'Mensagem na garrafa', (c.bau ? p.join(', ') + ' e um' : 'Um') + ' mapa do tesouro: ' + n); S.sfx('power'); return; } p.push('60 de ouro'); }
  if (c.bau){ aviso('Baú boiando!', p.join(', ')); S.sfx('win'); fx.vibrar([30, 30, 60]); for (let i = 0; i < 16; i++) brilho(eu.x, eu.y + 2, eu.z); return; }
  S.toast('+ ' + p.join(', '), 1600); S.sfx('coin');
}

/* ---------- em terra ---------- */
const pe = {ativo: false, x: 0, z: 0, y: 0, yaw: 0, il: null, b: W.boneco()}; pe.b.g.visible = false; cena.add(pe.b.g);
const arvIl = {}; W.arvores.forEach((a, i) => (arvIl[a.il] = arvIl[a.il] || []).push(i));
function pontoPraia(){
  let melhor = null;
  for (const il of ILHAS){
    const d = dist(il, eu); if (d > il.r * 1.35 + 70 || il.porto) continue;
    const dx = (il.x - eu.x) / d, dz = (il.z - eu.z) / d;
    for (let k = 0; k < 90; k += 1.5){ const x = eu.x + dx * k, z = eu.z + dz * k; if (altura(x, z) > .5){ if (!melhor || k < melhor.k) melhor = {x, z, k, il}; break; } }
  }
  return melhor && melhor.k < 55 + NAVIOS[eu.tipo].L * .4 ? melhor : null;
}
function desembarca(p){
  pe.ativo = true; pe.x = p.x; pe.z = p.z; pe.y = altura(p.x, p.z); pe.yaw = rumo(p.x - eu.x, p.z - eu.z); pe.il = p.il; eu.velaAlvo = 0; eu.v = 0; eu.leme = 0;
  pe.b.g.visible = true; camYaw = pe.yaw; ociosa = 0; S.sfx('step'); salva();
  if (!J.dicaTerra){ J.dicaTerra = true; aviso('Em terra', (toque ? 'Usar' : 'Segure F') + ' corta coqueiros e cava tesouros'); }
}
function embarca(){ pe.ativo = false; pe.b.g.visible = false; camYaw = rumo(eu.x - pe.x, eu.z - pe.z); S.sfx('step'); }
function passoPe(dt){
  let ix = 0, iz = 0;
  if (tecla.KeyW || tecla.ArrowUp) iz += 1; if (tecla.KeyS || tecla.ArrowDown) iz -= 1; if (tecla.KeyA || tecla.ArrowLeft) ix -= 1; if (tecla.KeyD || tecla.ArrowRight) ix += 1;
  ix += joy.x + pad.x; iz -= joy.y + pad.y;
  const n = Math.hypot(ix, iz), corre = tecla.ShiftLeft || tecla.ShiftRight || joy.forte || n > 1.4;
  let vel = 0;
  if (n > .15){
    ix /= Math.max(1, n); iz /= Math.max(1, n);
    const mx = Math.sin(camYaw) * iz - Math.cos(camYaw) * ix, mz = Math.cos(camYaw) * iz + Math.sin(camYaw) * ix;
    vel = (corre ? 10 : 6) * Math.min(1, n); pe.yaw += angDif(rumo(mx, mz), pe.yaw) * Math.min(1, dt * 12);
    const sx = mx * vel * dt, sz = mz * vel * dt, ok = (x, z) => altura(x, z) > -1.1;
    if (ok(pe.x + sx, pe.z)) pe.x += sx; if (ok(pe.x, pe.z + sz)) pe.z += sz;
    for (const i of arvIl[pe.il.id] || []){ const a = W.arvores[i]; if (!a.ok) continue; const dx = pe.x - a.x, dz = pe.z - a.z, d = Math.hypot(dx, dz); if (d < .9 && d > .01){ pe.x = a.x + dx / d * .9; pe.z = a.z + dz / d * .9; } }
    passoSom -= dt * vel; if (passoSom <= 0){ passoSom = 2.6; S.sfx('step', .4); }
  }
  const il = W.ilhaEm(pe.x, pe.z, 40); if (il) pe.il = il;
  pe.y = mist(pe.y, Math.max(altura(pe.x, pe.z), onda(pe.x, pe.z, tempo) - 1.1), Math.min(1, dt * 14));
  const b = pe.b; b.f += dt * (3 + vel * 1.3); const a = Math.min(.9, vel * .12), s = Math.sin(b.f) * a;
  b.pe.rotation.x = s; b.pd.rotation.x = -s; b.be.rotation.x = cavaT > 0 ? -1.4 + Math.sin(tempo * 14) * .5 : -s * .8; b.bd.rotation.x = cavaT > 0 ? -1.4 + Math.sin(tempo * 14) * .5 : s * .8; b.c.position.y = Math.abs(Math.cos(b.f)) * a * .08;
  b.g.position.set(pe.x, pe.y, pe.z); b.g.rotation.y = pe.yaw;
  const tes = pe.il.tes; if (tes && !J.cavados.includes(pe.il.id) && Math.hypot(pe.x - tes.x, pe.z - tes.z) < 45 && Math.random() < dt * (J.mapas.includes(pe.il.id) ? 6 : 3)) brilho(tes.x, tes.y, tes.z);
}
function passoReliq(dt){
  const q0 = pe.ativo ? pe : eu;
  for (const q of W.RELIQ){
    if (!q.il || J.reliq.includes(q.id)) continue; const d = Math.hypot(q.x - q0.x, q.z - q0.z); if (d > 260) continue;
    q.item.rotation.y = tempo * 1.4; q.item.position.y = .95 + Math.sin(tempo * 2 + q.x) * .12;
    if (Math.random() < dt * (d < 60 ? 10 : 3)) solta(q.x + rnd(-.5, .5), q.y + 1.2, q.z + rnd(-.5, .5), 0, rnd(1.5, 4), 0, rnd(.7, 1.3), rnd(.12, .24), q.cor);
  }
}
let passoSom = 0;

/* marcas de X para os mapas que você tem */
const xis = {};
function atualizaX(){
  for (const id in xis){ cena.remove(xis[id]); delete xis[id]; }
  const ids = J.mapas.slice(); if (J.pecas >= 4 && J.lamento && !J.cavados.includes('caveira')) ids.push('caveira');
  for (const id of ids){ const il = ilha(id); if (!il.tes || J.cavados.includes(id)) continue; const m = new T.Mesh(W.geos.xis, W.mats.cor); m.position.set(il.tes.x, il.tes.y + .05, il.tes.z); cena.add(m); xis[id] = m; }
}
atualizaX();
let baus = [];
function cava(il){
  if (il.caveira && !J.lamento){ aviso('A terra não cede', 'O Lamento ainda guarda este tesouro', true); S.sfx('error'); return; }
  if (il.caveira && J.pecas < 4){ aviso('Nada aqui', 'Sem o mapa completo, ninguém acha a Coroa', true); return; }
  J.cavados.push(il.id); J.mapas = J.mapas.filter(x => x !== il.id); J.tesouros++;
  const m = new T.Mesh(W.geos.bau, W.mats.cor); m.position.set(il.tes.x, il.tes.y - 1.2, il.tes.z); m.rotation.y = pe.yaw + PI; cena.add(m); baus.push({m, t: 0, y: il.tes.y});
  for (let i = 0; i < 24; i++) brilho(il.tes.x, il.tes.y + 1, il.tes.z);
  if (il.caveira){ ganha(6000); J.fim = true; S.sfx('win'); atualizaX(); salva(); setTimeout(fimJogo, 1400); return; }
  const v = Math.round((160 + il.r * 2.5 + ri(200)) * (il.peca ? 1.5 : 1)); ganha(v); let s = `+${num(v)} de ouro`;
  if (il.peca && il.peca <= 4){ J.pecas++; s += ` e o pedaço ${J.pecas} de 4 do mapa da Coroa`; }
  aviso('Tesouro!', s); S.sfx('win'); fx.vibrar([40, 40, 80]); atualizaX(); salva();
}
function corta(i){
  const a = W.arvores[i]; a.ok = false; W.poeArvore(i); J.cortes.push(i);
  const q = 3 + ri(3); J.madeira += q; let s = `+${q} de madeira`; if (Math.random() < .1){ ganha(15); s += ' e 15 de ouro escondidos no tronco'; }
  S.toast(s, 1500); S.sfx('break'); lascas(a.x, a.y + 1.5, a.z);
}
function pegaReliq(q, x, y, z){
  if (J.reliq.includes(q.id)) return;
  J.reliq.push(q.id); q.m.visible = false; ganha(q.valor);
  for (let i = 0; i < 30; i++) brilho(x, y + 1, z);
  const tudo = J.reliq.length === W.RELIQ.length; if (tudo) ganha(3000);
  aviso('Relíquia: ' + q.nome, `+${num(q.valor)} de ouro · ${J.reliq.length}/${W.RELIQ.length} relíquias` + (tudo ? ' · coleção completa: +3.000!' : ''));
  S.sfx('win'); fx.vibrar([40, 40, 100]); treme = Math.max(treme, .3); salva();
}
function mergulha(n){
  const prim = !(n.id in J.naufDia); J.naufDia[n.id] = J.dia;
  const o = prim ? 1 : .3, ouro = Math.round((300 + ri(400)) * o), c = {madeira: 6 + ri(10), pano: 3 + ri(6), ferro: 4 + ri(8)};
  ganha(ouro); for (const r of RES) J[r] += c[r];
  const lin = [`${num(ouro)} de ouro`, ...RES.map(r => `${c[r]} ${r}`)];
  if (Math.random() < (prim ? .5 : .1)){ const m = mapaNovo(); if (m) lin.push('mapa: ' + m); }
  for (let i = 0; i < 14; i++) solta(n.x + rnd(-4, 4), .3, n.z + rnd(-4, 4), rnd(-1, 1), rnd(4, 9), rnd(-1, 1), rnd(.8, 1.4), rnd(.2, .45), '#e8f8ff', 10);
  const q = W.RELIQ.find(r => r.nauf === n.id && !J.reliq.includes(r.id));
  if (q){ pegaReliq(q, eu.x, eu.y, eu.z); S.toast('Também: ' + lin.join(', '), 3000); return; }
  aviso(prim ? 'Tesouro do ' + n.nome : n.nome + ' revirado', lin.join(', ')); S.sfx(prim ? 'win' : 'coin'); salva();
}

/* ---------- porto e abordagem ---------- */
let portoAt = null, tav = null;
function candidatos(){
  const usados = new Set(J.trip.map(t => t.n)), lista = [], fs = Object.keys(FUNCOES), n = 3 + ri(2);
  for (let i = 0; i < n; i++){
    let nome = null; for (let t = 0; t < 40; t++){ const q = pega(NOMES); if (!usados.has(q)){ nome = q; break; } } if (!nome) break; usados.add(nome);
    const nv = Math.random() < .15 ? 3 : Math.random() < .4 ? 2 : 1, f = i === 0 ? 'marujo' : pega(fs);
    lista.push({n: nome, f, nv, preco: Math.round((J.mis <= 2 ? 25 : 40) + (nv - 1) * 45 + ri(15))});
  }
  return lista;
}
function atraca(il){
  if (il.id === 'sol' && J.procurado >= 2){ aviso('A guarda não deixa atracar', 'Baía do Sol não recebe procurados. Espere as estrelas sumirem', true); S.sfx('error'); return; }
  eu.v = 0; eu.velaAlvo = 0; eu.vela = 0; J.porto = il.id; const p = largada(il); eu.x = il.doc.x; eu.z = il.doc.z; eu.h = p.h;
  portoAt = il; if (!tav || tav.id !== il.id || tav.dia !== J.dia) tav = {id: il.id, dia: J.dia, lista: candidatos(), boato: pega(BOATOS)};
  S.sfx('coin'); salva(); porto('estaleiro');
}
const precoRum = () => 10 + J.trip.length * 8;
const precos = il => { const m = PORTO_MULT[il.id], o = {}; for (const r of RES) o[r] = Math.max(1, Math.round(PRECO[r] * m[r])); return o; };
const bt = (id, n, s, e, off) => `<button class="btn" data-k="${id}" ${off ? 'disabled' : ''}><span>${n}<small>${s}</small></span><em>${e}</em></button>`;
const estrelas = n => '★'.repeat(n);
function estoque(){ return `<div class="estoque"><span>Ouro <b>${num(J.ouro)}</b></span>${RES.map(r => `<span>${r[0].toUpperCase() + r.slice(1)} <b>${J[r]}</b></span>`).join('')}</div>`; }
function porto(aba){
  modo = 'porto'; stats(); const il = portoAt, N = NAVIOS[J.navio];
  const ABAS = [['estaleiro', 'Estaleiro'], ['oficina', 'Oficina'], ['taverna', 'Taverna'], ['mercado', 'Mercado']];
  let h = `<div class="eyebrow">${il.nome}</div><h2>${ABAS.find(a => a[0] === aba)[1]}</h2>${estoque()}<div class="abas">${ABAS.map(([k, n]) => `<button class="btn ${k === aba ? 'on' : ''}" data-aba="${k}">${n}</button>`).join('')}</div>`;
  if (aba === 'oficina') h += oficinaHtml();
  else if (aba === 'estaleiro'){
    const falta = Math.max(0, ST.hpMax - Math.ceil(eu.hp)), co = Math.ceil(falta * .5), cm = Math.ceil(falta / 15);
    h += `<p class="label">${N.nome} · casco ${Math.ceil(eu.hp)}/${ST.hpMax} · ${N.canhoes} canhões</p><div class="lista">`;
    h += bt('conserta', 'Consertar o casco', falta ? `${cm} de madeira` : 'Está inteiro', falta ? co + ' ouro' : '', !falta || J.ouro < co || J.madeira < cm);
    for (const t of ORDEM) if (NAVIOS[t].ordem > N.ordem){ const c = CONSTRUIR[t], q = NAVIOS[t]; h += bt('nv:' + t, 'Construir ' + q.nome, `${q.canhoes} canhões · até ${q.trip} tripulantes · ${custoTxt(c)}`, num(c.ouro) + ' ouro', !pode(c)); }
    if (J.navio !== 'bote') for (const k in MELHORIA){ const n = J.up[k], c = MELHORIA[k].custo(n); h += bt('up:' + k, `${MELHORIA[k].nome} (${n}/3)`, MELHORIA[k].desc + (n < 3 ? ' · ' + custoTxt(c) : ''), n >= 3 ? 'máx.' : num(c.ouro) + ' ouro', n >= 3 || !pode(c)); }
    else h += '<p style="color:var(--muted);font-size:.86rem;margin:4px 0 0">Melhorias só para navios de verdade. Comece pela chalupa.</p>';
    h += '</div>';
  } else if (aba === 'taverna'){
    h += `<p class="label">Tripulação ${J.trip.length}/${N.trip}${N.min ? ` · o ${N.nome.toLowerCase()} precisa de ${N.min} para render bem` : ''} · moral ${Math.round(J.moral)}%</p><div class="lista">`;
    tav.lista.forEach((c, i) => { h += bt('rec:' + i, `${c.n} · ${FUNCOES[c.f].nome} ${estrelas(c.nv)}`, FUNCOES[c.f].desc, c.preco + ' ouro', J.trip.length >= N.trip || J.ouro < c.preco); });
    if (!tav.lista.length) h += '<p style="color:var(--muted)">Ninguém mais quer embarcar hoje.</p>';
    h += bt('rum', 'Rodada de rum para todos', `Moral ${Math.round(J.moral)}% → 100%`, precoRum() + ' ouro', !J.trip.length || J.ouro < precoRum() || J.moral > 97);
    h += bt('mapa', 'Comprar um mapa do tesouro', mapaLivre().length ? 'Um velho jura que é verdadeiro' : 'Não há mais mapas à venda', '180 ouro', !mapaLivre().length || J.ouro < 180);
    h += '</div>';
    if (J.trip.length) h += `<p class="label">A bordo</p><div class="lista">${J.trip.map((t, i) => bt('dis:' + i, `${t.n} · ${FUNCOES[t.f].nome} ${estrelas(t.nv)}`, 'Dispensar', '✕', false)).join('')}</div>`;
    h += `<p style="color:var(--muted);font-size:.86rem">Boato: ${tav.boato}</p>`;
  } else {
    const P = precos(il); h += `<p class="label">Preços de ${il.nome} (lote de 10)</p><div class="lista">`;
    for (const r of RES){ h += bt('compra:' + r, `Comprar 10 de ${r}`, `Você tem ${J[r]}`, P[r] * 10 + ' ouro', J.ouro < P[r] * 10); h += bt('vende:' + r, `Vender 10 de ${r}`, 'Metade do preço', '+' + Math.floor(P[r] / 2) * 10, J[r] < 10); }
    h += '</div>';
  }
  h += '<div class="row"><button class="btn primary" id="zarpa">Zarpar</button></div>';
  const rol = ov.scrollTop; tela(h, true); if (manterRol) ov.scrollTop = rol; manterRol = false;
  $('zarpa').onclick = () => { volta(); eu.velaAlvo = .5; };
  cx.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => porto(b.dataset.aba));
  if (aba === 'oficina'){ previa($('previa')); cx.querySelectorAll('[data-v]').forEach(b => b.onclick = () => oficinaEscolhe(b.dataset.v)); }
  cx.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const [k, v] = b.dataset.k.split(':');
    if (k === 'dis' && !b.dataset.ok){ b.dataset.ok = 1; b.querySelector('small').textContent = 'Clique de novo para dispensar'; return; }
    if (k === 'conserta'){ const falta = ST.hpMax - Math.ceil(eu.hp); J.ouro -= Math.ceil(falta * .5); J.madeira -= Math.ceil(falta / 15); eu.hp = ST.hpMax; S.sfx('thud'); }
    else if (k === 'nv'){ paga(CONSTRUIR[v]); J.navio = v; poeNavio(); stats(); eu.hp = ST.hpMax; boia(eu); S.sfx('win'); aviso('Novo navio: ' + NAVIOS[v].nome, `${NAVIOS[v].canhoes} canhões e espaço para ${NAVIOS[v].trip} tripulantes`); }
    else if (k === 'up'){ const antes = ST.hpMax; paga(MELHORIA[v].custo(J.up[v])); J.up[v]++; stats(); if (v === 'casco') eu.hp += ST.hpMax - antes; S.sfx('power'); }
    else if (k === 'rec'){ const c = tav.lista[+v]; J.ouro -= c.preco; J.trip.push({n: c.n, f: c.f, nv: c.nv}); tav.lista.splice(+v, 1); tripVis(); S.sfx('coin'); S.toast(c.n + ' subiu a bordo'); }
    else if (k === 'rum'){ J.ouro -= precoRum(); J.moral = 100; S.sfx('score'); S.toast('Saúde! A tripulação está feliz'); }
    else if (k === 'mapa'){ J.ouro -= 180; const n = mapaNovo(); S.sfx('power'); if (n) S.toast('Mapa do tesouro: ' + n); }
    else if (k === 'dis'){ const t = J.trip.splice(+v, 1)[0]; tripVis(); S.toast(t.n + ' desembarcou'); }
    else if (k === 'compra'){ J.ouro -= precos(il)[v] * 10; J[v] += 10; S.sfx('coin'); }
    else if (k === 'vende'){ J[v] -= 10; ganha(Math.floor(precos(il)[v] / 2) * 10); S.sfx('coin'); }
    stats(); salva(); manterRol = true; porto(aba);
  });
}
let manterRol = false;
const minibandeira = b => { const c = document.createElement('canvas'); c.width = 48; c.height = 30; W.pintaBandeira(c.getContext('2d'), 48, 30, b); return c.toDataURL(); };
function oficinaHtml(){
  const v = J.vis, b0 = bandEu();
  const cores = (k, t) => `<p class="label">${t}</p><div class="opcoes">${PALETA[k].map(([n, c]) => `<button class="cor ${v[k] === c ? 'on' : ''}${c ? '' : ' nada'}" data-v="${k}:${c}" title="${n}" aria-label="${n}" style="${c ? 'background:' + c : ''}"></button>`).join('')}</div>`;
  let h = `<canvas id="previa" width="440" height="240"></canvas><p class="label">Bandeira</p><div class="opcoes">`;
  h += DESENHOS.map(([k, n]) => `<button class="btn chip ${v.band === k ? 'on' : ''}" data-v="band:${k}"><img src="${minibandeira(Object.assign({}, b0, {desenho: k}))}" alt="">${n}</button>`).join('') + '</div>';
  h += cores('bFundo', 'Fundo da bandeira') + cores('bCor', 'Cor do símbolo') + cores('bListra', 'Listras') + cores('casco', 'Casco') + cores('faixa', 'Faixa e detalhes') + cores('vela', 'Velas');
  h += `<p class="label">Emblema nas velas</p><div class="opcoes"><button class="btn chip ${v.emblema === 'nenhum' ? 'on' : ''}" data-v="emblema:nenhum">Nenhum</button>${DESENHOS.map(([k, n]) => `<button class="btn chip ${v.emblema === k ? 'on' : ''}" data-v="emblema:${k}">${n}</button>`).join('')}</div>`;
  if (v.emblema !== 'nenhum') h += cores('eCor', 'Cor do emblema');
  for (const k in ITENS){
    h += `<p class="label">${ITENS[k].nome}</p><div class="opcoes">` + ITENS[k].op.map(([id, n, p]) => {
      const tem = !p || J.loja.includes(k + ':' + id), on = v[k] === id;
      return `<button class="btn chip ${on ? 'on' : ''}" data-v="${k}:${id}" ${!tem && J.ouro < p ? 'disabled' : ''}>${n}${tem ? '' : ` <em>${num(p)} ouro</em>`}</button>`;
    }).join('') + '</div>';
  }
  return h + '<p style="color:var(--muted);font-size:.84rem;margin:0 0 10px">Cores, bandeiras e emblemas são de graça. Itens comprados ficam seus para sempre.</p>';
}
function oficinaEscolhe(s){
  const i = s.indexOf(':'), k = s.slice(0, i), val = s.slice(i + 1);
  if (ITENS[k]){
    const op = ITENS[k].op.find(o => o[0] === val), chave = k + ':' + val;
    if (op[2] && !J.loja.includes(chave)){ if (J.ouro < op[2]) return; J.ouro -= op[2]; J.loja.push(chave); S.sfx('win'); S.toast(op[1] + ' comprado!'); } else S.sfx('flip');
  } else S.sfx('flip');
  J.vis[k] = val; poeNavio(); salva(); manterRol = true; porto('oficina');
}
function previa(c){
  if (!c) return; const g = c.getContext('2d'), w = c.width, h = c.height, v = J.vis, N = NAVIOS[J.navio];
  g.clearRect(0, 0, w, h);
  const ceu = g.createLinearGradient(0, 0, 0, h); ceu.addColorStop(0, '#9fd0ea'); ceu.addColorStop(.72, '#d8ecf4'); ceu.addColorStop(.72, '#2a86ae'); ceu.addColorStop(1, '#1d6080');
  g.fillStyle = ceu; g.fillRect(0, 0, w, h);
  const ox = w * .1, L = w * .76, yd = h * .66, yk = h * .84, X = u => ox + u * L, t = performance.now() / 1000;
  g.save(); g.translate(0, Math.sin(t * 1.6) * 2);
  // casco
  const casco = () => { g.beginPath(); g.moveTo(X(0), yd - 26); g.quadraticCurveTo(X(.45), yd + 4, X(.98), yd - 20); g.lineTo(X(1), yd - 16); g.quadraticCurveTo(X(.95), yk, X(.78), yk); g.lineTo(X(.12), yk); g.quadraticCurveTo(X(.02), yk - 4, X(.02), yd - 6); g.closePath(); };
  casco(); g.fillStyle = v.casco; g.fill(); g.save(); casco(); g.clip(); g.fillStyle = tom(v.casco, .52); g.fillRect(0, yd + 14, w, h); g.fillStyle = tom(v.casco, 1.35); g.fillRect(0, 0, w, yd - 12); g.restore();
  g.strokeStyle = v.faixa; g.lineWidth = 5; g.beginPath(); g.moveTo(X(.02), yd - 14); g.quadraticCurveTo(X(.45), yd + 14, X(.97), yd - 8); g.stroke();
  if (N.canhoes){ const n = Math.min(6, N.canhoes / 2); for (let i = 0; i < n; i++){ const u = .26 + i * (.46 / Math.max(1, n - 1)), x = X(u), y = yd - 4 + Math.pow((u - .45) / .55, 2) * -10 + 9; g.fillStyle = '#141418'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.fillStyle = COR_CANHAO[v.canhao]; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } }
  if (J.navio !== 'bote'){ g.fillStyle = tom(v.casco, 1.35); g.fillRect(X(0), yd - 46, L * .2, 22); g.fillStyle = v.faixa; g.fillRect(X(0), yd - 48, L * .2, 4); g.fillStyle = '#ffd98a'; for (let i = 0; i < 3; i++) g.fillRect(X(.03) + i * 16, yd - 40, 8, 8);
    g.strokeStyle = '#4a3020'; g.lineWidth = 4; g.beginPath(); g.moveTo(X(.96), yd - 20); g.lineTo(X(1.1), yd - 44); g.stroke(); }
  // carranca
  const cc = {sereia: '#d8a84a', aguia: '#c8902a', dragao: '#3a8a4a'}[v.carranca];
  if (cc){ g.fillStyle = cc; g.beginPath(); g.moveTo(X(.96), yd - 10); g.lineTo(X(1) + 12, yd - 30); g.lineTo(X(1) + 2, yd - 4); g.closePath(); g.fill(); g.beginPath(); g.arc(X(1) + 13, yd - 33, 6, 0, TAU); g.fill();
    if (v.carranca === 'dragao'){ g.fillStyle = '#ff4a2a'; g.fillRect(X(1) + 14, yd - 36, 3, 3); } if (v.carranca === 'aguia'){ g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(X(1) + 18, yd - 35); g.lineTo(X(1) + 26, yd - 32); g.lineTo(X(1) + 18, yd - 30); g.fill(); } }
  // lanternas
  if (v.lanterna === 'sim'){ const lx = J.navio === 'bote' ? X(.85) : X(.02), ly = J.navio === 'bote' ? yd - 30 : yd - 64; g.strokeStyle = '#2a1e16'; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, ly + 18); g.lineTo(lx, ly); g.stroke(); g.save(); g.shadowColor = '#ffd27a'; g.shadowBlur = 16; g.fillStyle = '#ffd27a'; g.fillRect(lx - 5, ly - 8, 10, 12); g.restore(); }
  // mastro, vela e bandeira
  const mx = X(.52), top = h * .1; g.strokeStyle = '#4a3020'; g.lineWidth = 5; g.beginPath(); g.moveTo(mx, yd - 6); g.lineTo(mx, top); g.stroke();
  const sw = L * .36, st = h * .16, sb = yd - 30, l = mx - sw / 2, r = mx + sw / 2, inf = 8 + Math.sin(t * 2) * 3;
  g.beginPath(); g.moveTo(l, st); g.lineTo(r, st); g.quadraticCurveTo(r + inf, (st + sb) / 2, r, sb); g.lineTo(l, sb); g.quadraticCurveTo(l + inf, (st + sb) / 2, l, st); g.fillStyle = v.vela; g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.stroke();
  g.strokeStyle = '#4a3020'; g.lineWidth = 4; g.beginPath(); g.moveTo(l - 6, st); g.lineTo(r + 6, st); g.stroke();
  if (v.emblema !== 'nenhum'){ g.save(); g.translate(mx + inf * .5, (st + sb) / 2); const s = Math.min(sw, sb - st) / 100 * .78; g.scale(s, s); W.simbolo(g, v.emblema, v.eCor, v.vela); g.restore(); }
  g.save(); g.translate(mx + 2, top - 4); g.transform(1, Math.sin(t * 3) * .06, 0, 1, 0, 0); W.pintaBandeira(g, 60, 38, bandEu()); g.restore();
  g.restore();
  if (c.isConnected && modo === 'porto') requestAnimationFrame(() => previa(c));
}
const abordavel = n => !n.afunda && n.fac !== 'fantasma' && (n.rendido || n.hp < n.max * .3) && dist(n, eu) < (NAVIOS[n.tipo].L + NAVIOS[eu.tipo].L) * .5 + 12;
function forcaMinha(){ const m = J.moral < 25 ? .75 : J.moral > 70 ? 1.1 : 1; return (3 + J.trip.reduce((s, t) => s + (t.f === 'marujo' ? 1.5 : 1) * (1 + (t.nv - 1) * .5), 0)) * m; }
function aborda(n){
  modo = 'tela'; eu.v = 0; n.v = 0; n.velaAlvo = 0; S.sfx('whoosh');
  if (n.rendido) return saqueTela(n, 'Eles baixaram a bandeira sem luta.');
  const fa = forcaMinha(), fb = n.trip * (.45 + .55 * lim(n.hp / n.max, 0, 1)) * (n.fac === 'marinha' ? 1.2 : 1);
  const pv = Math.pow(fa, 1.6) / (Math.pow(fa, 1.6) + Math.pow(fb, 1.6)), vence = Math.random() < pv;
  tela(`<div class="eyebrow">Abordagem</div><h2>${n.nome}</h2><p>Ganchos lançados! Sua tripulação pula no convés inimigo.</p><div class="duelo"><div>Vocês · ${Math.round(fa)}<i><b id="dA" style="width:100%;background:#8fd0ff"></b></i></div><b>×</b><div>Eles · ${Math.round(fb)}<i><b id="dB" style="width:100%;background:#ff6b5a"></b></i></div></div><p>Chance de vitória: ${Math.round(pv * 100)}%</p>`);
  const fimA = vence ? rnd(.25, .8) : 0, fimB = vence ? 0 : rnd(.2, .7); let k = 0;
  const tic = () => { k++; $('dA').style.width = mist(1, fimA, k / 6) * 100 + '%'; $('dB').style.width = mist(1, fimB, k / 6) * 100 + '%'; S.sfx(k % 2 ? 'clack' : 'hit'); if (k < 6) setTimeout(tic, 380); else setTimeout(() => {
    const mortos = []; const pm = vence ? .5 * fb / (fa + fb) : .35;
    J.trip = J.trip.filter(t => { if (Math.random() < pm){ mortos.push(t.n); return false; } return true; }); tripVis();
    const perda = mortos.length ? ` Perdeu ${mortos.join(', ')}.` : '';
    if (vence) saqueTela(n, 'O convés é seu!' + perda);
    else { eu.hp -= ST.hpMax * .2; J.moral = Math.max(0, J.moral - 20); n.hostil = true; n.velaAlvo = 1; if (n.fac === 'mercante') n.foge = true;
      tela(`<div class="eyebrow">Abordagem</div><h2>Rechaçados!</h2><p>A tripulação do ${n.nome} expulsou vocês a golpes de sabre.${perda} Afunde-o com os canhões ou contrate mais gente.</p><div class="row"><button class="btn primary" id="vol">Voltar ao leme</button></div>`); $('vol').onclick = volta; S.sfx('lose'); if (eu.hp <= 0) eu.hp = 1; salva(); }
  }, 450); };
  setTimeout(tic, 420);
}
function saqueTela(n, msg){
  const L = saqueDe(n, 1); ganha(L.ouro); for (const r of RES) J[r] += L[r];
  const mapa = L.mapa ? mapaNovo() : '';
  J.saques++; if (n.fac === 'mercante') J.saqMerc++; if (n.fac === 'marinha') J.procurado = Math.min(5, J.procurado + 1); J.moral = Math.min(100, J.moral + 15);
  const livre = NAVIOS[J.navio].trip - J.trip.length, k = Math.min(livre, n.fac === 'mercante' ? ri(2) : 1 + ri(2));
  const lin = [`${num(L.ouro)} de ouro`, ...RES.filter(r => L[r]).map(r => `${L[r]} de ${r}`)]; if (mapa) lin.push('um mapa do tesouro: ' + mapa);
  tela(`<div class="eyebrow">Saque</div><h2>${n.nome}</h2><p>${msg}</p><p>Você levou ${lin.join(', ')}.</p><div class="row">${k > 0 ? `<button class="btn" id="pres">Recrutar ${k} prisioneiro${k > 1 ? 's' : ''}</button>` : ''}<button class="btn primary" id="seg">Afundar e seguir</button></div>`);
  S.sfx('win'); salva();
  if (k > 0) $('pres').onclick = () => { for (let i = 0; i < k; i++){ const c = candidatos()[0]; if (c) J.trip.push({n: c.n, f: pega(['marujo', 'marujo', 'artilheiro', 'carpinteiro']), nv: 1}); } tripVis(); $('pres').disabled = true; $('pres').textContent = 'Recrutados'; S.sfx('coin'); };
  $('seg').onclick = () => { afunda(n, false, false); volta(); };
}
function naufragio(){
  if (modo !== 'jogo') return; modo = 'tela'; S.sfx('lose'); explosao(eu.x, eu.y + 2, eu.z, 40);
  const ps = ILHAS.filter(l => l.porto && J.ilhas.includes(l.id) && !(l.id === 'sol')), q = ps.sort((a, b) => dist(a, eu) - dist(b, eu))[0] || velho, per = Math.floor(J.ouro * .25);
  J.ouro -= per; for (const r of RES) J[r] = Math.floor(J[r] / 2); J.procurado = 0; J.moral = 50;
  for (const n of navs.slice()) tiraNav(n); for (const b of balas.splice(0)) cena.remove(b.m); fila.length = 0;
  const p = largada(q); eu.x = p.x; eu.z = p.z; eu.h = p.h; eu.v = 0; eu.velaAlvo = 0; eu.vela = 0; eu.hp = ST.hpMax * .6; J.porto = q.id; salva();
  tela(`<div class="eyebrow">Naufrágio</div><h2>O mar levou o seu navio</h2><p>Os carpinteiros de ${q.nome} remendaram o que sobrou. Você perdeu ${num(per)} de ouro e metade da carga.</p><div class="row"><button class="btn primary" id="vol">Voltar ao mar</button></div>`);
  $('vol').onclick = volta;
}

/* ---------- missões ---------- */
const portoPerto = () => ILHAS.filter(l => l.porto && !(l.id === 'sol' && J.procurado >= 2)).sort((a, b) => dist(a, eu) - dist(b, eu))[0];
const MIS = [
  {n: 'Do bote ao navio', o: 'Junte 40 de madeira: recolha caixas boiando e corte coqueiros na Ilhota do Coco', ok: () => J.madeira >= 40 || J.navio !== 'bote', alvo: () => { const c = ilha('coco'); return {x: c.x, z: c.z, y: 4}; }, ex: () => `Madeira: ${J.madeira}/40`},
  {n: 'O estaleiro', o: 'Construa a Chalupa no estaleiro de um porto. Pano e ferro também vêm de caixas e do mercado', ok: () => J.navio !== 'bote', alvo: () => { const p = portoPerto(); return {x: p.doc.x, z: p.doc.z, y: 3}; }, ex: () => `Pano ${J.pano}/10 · ferro ${J.ferro}/6 · ouro ${J.ouro}/100`},
  {n: 'Tripulação', o: 'Contrate 3 tripulantes na taverna de um porto', ok: () => J.trip.length >= 3, alvo: () => { const p = portoPerto(); return {x: p.doc.x, z: p.doc.z, y: 3}; }, ex: () => `${J.trip.length}/3 a bordo`},
  {n: 'Primeiro saque', o: 'Saqueie um navio mercante (bandeira verde e branca): afunde e pegue os barris, ou faça render e aborde', ok: () => J.saqMerc >= 1, alvo: () => { const m = navs.filter(n => n.fac === 'mercante' && !n.afunda).sort((a, b) => dist(a, eu) - dist(b, eu))[0]; return m ? {x: m.x, z: m.z, y: 14} : null; }},
  {n: 'Cartógrafo', o: 'Descubra 6 ilhas navegando perto delas', ok: () => J.ilhas.length >= 6, alvo: () => { const l = ILHAS.filter(l => !J.ilhas.includes(l.id) && !l.caveira).sort((a, b) => dist(a, eu) - dist(b, eu))[0]; return l ? {x: l.x, z: l.z, y: l.h} : null; }, ex: () => `${J.ilhas.length}/6 ilhas`},
  {n: 'O mapa do velho', o: 'Um velho marujo lhe deu um mapa. Desembarque na Ilha dos Papagaios e cave no X', ok: () => J.cavados.includes('papagaios'), inicio: () => { if (!J.cavados.includes('papagaios') && !J.mapas.includes('papagaios')){ J.mapas.push('papagaios'); atualizaX(); } }, alvo: () => ilha('papagaios').tes},
  {n: 'Mais canhões', o: 'Construa o Brigue no estaleiro', ok: () => NAVIOS[J.navio].ordem >= 2, alvo: () => { const p = portoPerto(); return {x: p.doc.x, z: p.doc.z, y: 3}; }, ex: () => `Madeira ${J.madeira}/120 · pano ${J.pano}/40 · ferro ${J.ferro}/30 · ouro ${num(J.ouro)}/900`},
  {n: 'A Coroa Afogada', o: 'Os 4 pedaços do mapa da Coroa estão marcados com X na Lua, nas Sereias, no Corvo e no Atol', ok: () => J.pecas >= 4, inicio: () => { for (const l of ILHAS) if (l.peca && l.peca <= 4 && !J.cavados.includes(l.id) && !J.mapas.includes(l.id)) J.mapas.push(l.id); atualizaX(); }, alvo: () => { const l = ILHAS.filter(l => l.peca && l.peca <= 4 && !J.cavados.includes(l.id)).sort((a, b) => dist(a, pe.ativo ? pe : eu) - dist(b, pe.ativo ? pe : eu))[0]; return l ? l.tes : null; }, ex: () => `${J.pecas}/4 pedaços`},
  {n: 'O Lamento', o: 'Navegue até a Ilha da Caveira e afunde o navio fantasma O Lamento', ok: () => J.lamento, alvo: () => { const f = navs.find(n => n.fac === 'fantasma' && !n.afunda), c = ilha('caveira'); return f ? {x: f.x, z: f.z, y: 20} : {x: c.x, z: c.z, y: c.h}; }},
  {n: 'A Coroa', o: 'Desembarque na Ilha da Caveira e desenterre a Coroa Afogada', ok: () => J.fim, inicio: atualizaX, alvo: () => ilha('caveira').tes},
];
function passoMissao(){
  const m = MIS[J.mis]; if (!m || !m.ok()) return;
  J.mis++; const r = 50 * J.mis; ganha(r); aviso('Missão cumprida: ' + m.n, `+${r} de ouro`); S.sfx('oneup');
  const p = MIS[J.mis]; if (p && p.inicio) p.inicio(); salva();
}

/* ---------- entrada ---------- */
const tecla = {}, tb = {}, joy = {id: null, x: 0, y: 0, ox: 0, oy: 0, forte: false}, pad = {x: 0, y: 0}; let dedo = null, arrasta = null;
function solta0(){ for (const k in tecla) tecla[k] = false; for (const k in tb) tb[k] = false; joy.x = joy.y = 0; joy.id = null; dedo = null; pad.usa = false; }
const preso = () => document.pointerLockElement === cv;
function prendeMouse(){ if (toque || !cv.requestPointerLock) return; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch(e){} }
function soltaMouse(){ if (preso()) document.exitPointerLock(); }
let eraPreso = false; document.addEventListener('pointerlockchange', () => { if (preso()) eraPreso = true; else if (eraPreso){ eraPreso = false; S.soltouMouse(() => { if (modo === 'jogo') pausa(); }); } });
function velas(d){ if (pe.ativo) return; const v = lim(Math.round(eu.velaAlvo * 2) + d, 0, 2) / 2; if (v !== eu.velaAlvo){ eu.velaAlvo = v; S.sfx('flip'); } }
addEventListener('keydown', e => {
  if (modo !== 'jogo'){ if (modo === 'pausa' && !e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) volta(); return; }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; tecla[e.code] = true;
  const f = {KeyF: usa, KeyP: pausa, Escape: pausa, KeyG: cheia, KeyQ: () => fogo(1), KeyE: () => fogo(-1)}; if (f[e.code]) f[e.code]();
  if (!pe.ativo){ if (e.code === 'KeyW' || e.code === 'ArrowUp') velas(1); if (e.code === 'KeyS' || e.code === 'ArrowDown') velas(-1); }
});
addEventListener('keyup', e => { tecla[e.code] = false; }); addEventListener('blur', e => { solta0(); if (!e.isTrusted && modo === 'jogo') pausa(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && modo === 'jogo') salva(); });
function gira(dx, dy, k){ camYaw -= dx * k; camPit = lim(camPit + dy * k, .04, 1.2); ociosa = 0; }
const ladoOlhar = () => angDif(camYaw, eu.h) > 0 ? 1 : -1;
cv.addEventListener('mousedown', e => { if (modo !== 'jogo' || toque) return; if (!preso()){ prendeMouse(); arrasta = true; return; } if (e.button === 0) pe.ativo ? usa() : fogo(ladoOlhar()); });
addEventListener('mouseup', () => { arrasta = null; });
addEventListener('mousemove', e => { if (modo === 'jogo' && (preso() || arrasta)) gira(lim(e.movementX, -150, 150), lim(e.movementY, -150, 150), .0024); });
cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', e => { if (modo !== 'jogo') return; e.preventDefault(); zoom = lim(zoom + Math.sign(e.deltaY) * .1, .55, 1.9); }, {passive: false});
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || modo !== 'jogo') return; toque = true; st.classList.add('toque'); const r = cv.getBoundingClientRect(); try { cv.setPointerCapture(e.pointerId); } catch(x){} if (e.clientX - r.left < r.width * .42 && joy.id == null){ joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; } else if (!dedo) dedo = {id: e.pointerId, x: e.clientX, y: e.clientY}; });
cv.addEventListener('pointermove', e => { if (e.pointerId === joy.id){ const dx = (e.clientX - joy.ox) / 46, dy = (e.clientY - joy.oy) / 46, n = Math.max(1, Math.hypot(dx, dy)); joy.x = dx / n; joy.y = dy / n; joy.forte = Math.hypot(dx, dy) > 1.35; $('base').firstElementChild.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; } else if (dedo && e.pointerId === dedo.id){ gira(e.clientX - dedo.x, e.clientY - dedo.y, .0055); dedo.x = e.clientX; dedo.y = e.clientY; } });
const fimToque = e => { if (e.pointerId === joy.id){ joy.id = null; joy.x = joy.y = 0; joy.forte = false; $('base').firstElementChild.style.transform = ''; } if (dedo && dedo.id === e.pointerId) dedo = null; }; cv.addEventListener('pointerup', fimToque); cv.addEventListener('pointercancel', fimToque);
const BT = {tE: () => fogo(1), tD: () => fogo(-1), tU: usa, tV: () => velas(eu.velaAlvo >= 1 ? -2 : 1), tM: pausa, tP: pausa};
$('toq').querySelectorAll('button').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); tb[b.id] = true; b.classList.add('on'); if (BT[b.id]) BT[b.id](); }); const s = () => { tb[b.id] = false; b.classList.remove('on'); }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, s); });
const lePad = fx.controle({usa: [0], vMenos: [1], vMais: [3], bomb: [4, 6], estib: [5, 7], pausa: [9], mapa: [8]}, (a, on) => {
  pad[a] = on; if (!on) return;
  if (modo !== 'jogo'){ const b = $('cx').querySelector('.primary'); if (b && (a === 'usa' || a === 'pausa')) b.click(); return; }
  ({usa, vMenos: () => velas(-1), vMais: () => velas(1), bomb: () => fogo(1), estib: () => fogo(-1), pausa, mapa: pausa})[a]();
});
function eixos(dt){ let g = null; try { g = [...navigator.getGamepads()].find(q => q && q.connected); } catch(e){} const z = v => Math.abs(v || 0) < .18 ? 0 : v; pad.x = g ? z(g.axes[0]) : 0; pad.y = g ? z(g.axes[1]) : 0; if (g && modo === 'jogo' && (z(g.axes[2]) || z(g.axes[3]))) gira(z(g.axes[2]) * dt * 600, z(g.axes[3]) * dt * 400, .0045); }
function cheia(){ S.telaCheia.alternar(); ajusta(); }
S.telaCheia.on(() => ajusta());
const segurando = () => !!(tecla.KeyF || tb.tU || pad.usa || (pe.ativo && tecla.Space));

/* uso: o que a tecla F faz agora */
let usoCache = null, usoT = 0, cavaT = 0;
function alvoUso(){
  if (pe.ativo){
    const il = pe.il, tes = il.tes;
    for (const q of W.RELIQ) if (q.il && !J.reliq.includes(q.id) && Math.hypot(pe.x - q.x, pe.z - q.z) < 3.2) return {t: 'pegar: ' + q.nome, f: () => pegaReliq(q, q.x, q.y, q.z)};
    if (tes && !J.cavados.includes(il.id) && Math.hypot(pe.x - tes.x, pe.z - tes.z) < 3.4) return {t: 'cavar', segura: 2.2, f: () => cava(il)};
    for (const i of arvIl[il.id] || []){ const a = W.arvores[i]; if (a.ok && Math.hypot(pe.x - a.x, pe.z - a.z) < 2.6) return {t: 'cortar o coqueiro', segura: 1.1, f: () => corta(i)}; }
    if (dist(pe, eu) < 50 + NAVIOS[eu.tipo].L * .5) return {t: 'embarcar', f: embarca};
    return null;
  }
  for (const n of navs) if (abordavel(n)) return {t: 'abordar o ' + n.nome, f: () => aborda(n)};
  for (const il of ILHAS) if (il.porto && Math.hypot(il.doc.x - eu.x, il.doc.z - eu.z) < 55){ return Math.abs(eu.v) < 8 ? {t: 'atracar em ' + il.nome, f: () => atraca(il)} : {t: 'recolha as velas para atracar'}; }
  for (const n of W.NAUFRAGIOS) if (Math.hypot(n.x - eu.x, n.z - eu.z) < 24 + NAVIOS[eu.tipo].L * .4){
    if (J.naufDia[n.id] === J.dia) return {t: n.nome + ': já revirado hoje, volte amanhã'};
    return Math.abs(eu.v) < 5 ? {t: 'mergulhar no ' + n.nome, segura: 2.6, rot: 'Mergulhando…', f: () => mergulha(n)} : {t: 'recolha as velas para mergulhar'};
  }
  const p = pontoPraia(); if (p) return Math.abs(eu.v) < 5 ? {t: 'desembarcar em ' + p.il.nome, f: () => desembarca(p)} : {t: 'recolha as velas para desembarcar'};
  return null;
}
function usa(){ if (modo !== 'jogo') return; const a = alvoUso(); if (a && a.f && !a.segura) a.f(); }
function passoUso(dt){
  usoCache = alvoUso(); const a = usoCache;
  if (a && a.segura && segurando()){ cavaT += dt; if (Math.random() < dt * 6) S.sfx('thud', .5); if (cavaT >= a.segura){ cavaT = 0; a.f(); } }
  else cavaT = 0;
  $('cava').hidden = !(cavaT > 0 && a); if (cavaT > 0 && a){ $('cava').firstChild.textContent = a.rot || (a.t === 'cavar' ? 'Cavando…' : 'Cortando…'); $('cavaB').style.width = cavaT / a.segura * 100 + '%'; }
}

/* ---------- telas ---------- */
const ov = $('ov'), cx = $('cx');
let modo = 'menu', iniciado = false, hora = J.hora, tempo = 0, camYaw = J.h, camPit = .3, zoom = 1, ociosa = 0, procT = 0, treme = 0, avT = 0;
S.progresso(K + 'jogo', {jogando: () => iniciado, pausar: () => pausa(), salvar: () => salva()}); // viagem que chega da nuvem com a página aberta
const vento = {a: rnd(0, TAU), alvo: 0, t: 0};
function tela(h, largo){ cx.className = 'result' + (largo ? ' largo' : ''); cx.innerHTML = h; ov.hidden = false; soltaMouse(); solta0(); st.classList.remove('jogando'); }
function volta(){ ov.hidden = true; modo = 'jogo'; st.classList.add('jogando'); $('hud').hidden = false; prendeMouse(); }
function menu(){
  modo = 'menu'; const j = temSalvo && (J.mis || J.fortuna);
  tela(`<div class="eyebrow">Mundo aberto</div><h2>Maré Pirata</h2><p>Você tem um bote, um remo e um sonho. Junte madeira, construa um navio, contrate uma tripulação e saqueie os mares atrás da lendária Coroa Afogada.</p><div class="row"><button class="btn primary" id="go">${j ? 'Continuar' : 'Zarpar'}</button>${j ? '<button class="btn" id="novo">Novo jogo</button>' : ''}</div>`);
  $('go').onclick = comeca; if (j){ let c = 0; $('novo').onclick = () => { if (!c++){ $('novo').textContent = 'Apagar tudo? Clique de novo'; return; } S.store.set(K + 'jogo', null); location.reload(); }; }
}
function comeca(){
  S.unlock(); iniciado = true; musica.tocar(); if (window.innerWidth < 900 || toque){ S.telaCheia.alternar(true); ajusta(); } volta(); salva();
  if (!J.mis && !J.fortuna) aviso('Porto Velho', (toque ? 'Direcional para cima iça as velas' : 'W iça as velas, A e D viram o leme'));
  const m = MIS[J.mis]; if (m && m.inicio) m.inicio();
}
function pausa(){
  if (modo !== 'jogo') return; modo = 'pausa'; salva(); stats();
  const N = NAVIOS[J.navio], m = MIS[J.mis];
  tela(`<div class="eyebrow">Pausa · dia ${J.dia + 1}</div><h2>Carta náutica</h2><canvas id="mapa" width="660" height="660"></canvas><div class="legenda"><span><i style="background:#fff"></i>Você</span><span><i style="background:#ffd23f"></i>Missão</span><span><i style="background:#e8b0ff"></i>Porto</span><span><i style="background:#ff4a3a"></i>Tesouro (X)</span><span><i style="background:#c88aff"></i>Relíquia</span><span><i style="background:#5fe0d0"></i>Naufrágio</span><span><i style="background:#8fd0ff"></i>Vento</span></div>
    ${estoque()}<p style="font-size:.9rem;color:var(--muted)">${N.nome} · casco ${Math.ceil(eu.hp)}/${ST.hpMax} · tripulação ${J.trip.length}/${N.trip} · moral ${Math.round(J.moral)}% · pedaços da Coroa ${J.pecas}/4 · relíquias ${J.reliq.length}/${W.RELIQ.length} · ilhas ${J.ilhas.length}/${ILHAS.length}${m ? `<br>Missão: ${m.o}` : ''}</p>
    <div class="row"><button class="btn primary" id="vol">Voltar</button><button class="btn" id="tc">Tela cheia</button></div>`, true);
  desenhaMapa($('mapa'));
  $('vol').onclick = volta; $('tc').onclick = () => { cheia(); volta(); };
}
function fimJogo(){
  modo = 'tela'; tela(`<div class="eyebrow">Lenda dos sete mares</div><h2>A Coroa Afogada é sua</h2><p>Fortuna acumulada: ${num(J.fortuna)} de ouro. Seu nome agora assusta mercantes de porto a porto. O mar continua aberto: há ilhas, navios e mapas esperando.</p><div class="row"><button class="btn primary" id="vol">Continuar navegando</button></div>`);
  $('vol').onclick = volta; S.sfx('win'); fx.vibrar([60, 60, 120]);
}
function aviso(t, s, mal){ const a = $('aviso'); a.className = 'on' + (mal ? ' mal' : ''); a.children[0].textContent = t; a.children[1].textContent = s || ''; avT = 3.4; }
const musica = fx.musica({bpm: 150, vozes: [
  {notas: [440, 0, 440, 440, 0, 587, 523, 0, 440, 349, 0, 392, 440, 0, 0, 392, 349, 330, 294, 0, 0, 0, 0, 0, 349, 0, 349, 392, 0, 440, 466, 0, 440, 392, 0, 330, 349, 0, 330, 294, 0, 262, 294, 0, 0, 0, 0, 0], tipo: 'triangle', vol: .02, dura: 1.4},
  {notas: [147, 0, 0, 220, 0, 0, 175, 0, 0, 262, 0, 0, 131, 0, 0, 196, 0, 0, 147, 0, 0, 220, 0, 0, 175, 0, 0, 262, 0, 0, 117, 0, 0, 175, 0, 0, 131, 0, 0, 196, 0, 0, 147, 0, 0, 220, 0, 0], tipo: 'sine', vol: .045, dura: 2.2}]});

/* ---------- mapa ---------- */
const MI = 768, mapaImg = document.createElement('canvas'); mapaImg.width = mapaImg.height = MI;
(() => {
  const g = mapaImg.getContext('2d'), img = g.createImageData(MI, MI), k = W.LADO / MI;
  for (const il of ILHAS){
    const R = il.r * 1.35, x0 = Math.max(0, Math.floor((il.x - R + M) / k)), x1 = Math.min(MI - 1, Math.ceil((il.x + R + M) / k)), y0 = Math.max(0, Math.floor((il.z - R + M) / k)), y1 = Math.min(MI - 1, Math.ceil((il.z + R + M) / k));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++){
      const h = altura(px * k - M, py * k - M); let c = null;
      if (il.vulcao && h > 1.3 && Math.hypot(px * k - M - il.x, py * k - M - il.z) < il.r * .17) c = [232, 84, 30];
      else if (h > 9) c = il.rocha || il.caveira ? [110, 104, 96] : [70, 120, 56]; else if (h > 1.3) c = il.rocha ? [130, 124, 114] : il.caveira ? [90, 88, 70] : [100, 150, 72]; else if (h > 0) c = [230, 210, 154]; else if (h > -5) c = [63, 143, 176];
      if (c){ const i = (py * MI + px) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; }
    }
  }
  g.putImageData(img, 0, 0);
})();
function desenhaMapa(c){
  const g = c.getContext('2d'), S2 = c.width, k = S2 / W.LADO, X = v => (v + M) * k;
  g.fillStyle = '#1f5674'; g.fillRect(0, 0, S2, S2); g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1;
  for (let i = 1; i < 8; i++){ g.beginPath(); g.moveTo(i * S2 / 8, 0); g.lineTo(i * S2 / 8, S2); g.moveTo(0, i * S2 / 8); g.lineTo(S2, i * S2 / 8); g.stroke(); }
  g.save(); g.beginPath(); for (const il of ILHAS) if (J.ilhas.includes(il.id)){ g.moveTo(X(il.x) + il.r * 1.4 * k, X(il.z)); g.arc(X(il.x), X(il.z), il.r * 1.4 * k, 0, TAU); } g.clip(); g.drawImage(mapaImg, 0, 0, S2, S2); g.restore();
  g.textAlign = 'center'; g.font = '700 14px system-ui'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.75)';
  const txt = (s, x, y, c) => { const m = g.measureText(s).width / 2 + 3; x = lim(x, m, S2 - m); y = Math.max(y, 14); g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
  for (const il of ILHAS){ if (!J.ilhas.includes(il.id)) continue; txt(il.nome, X(il.x), X(il.z) - il.r * k - 6, il.porto ? '#e8b0ff' : '#f4e6c0'); if (il.porto){ g.fillStyle = '#e8b0ff'; g.beginPath(); g.arc(X(il.doc.x), X(il.doc.z), 5, 0, TAU); g.fill(); } }
  for (const id of Object.keys(xis)){ const t = ilha(id).tes; g.strokeStyle = '#ff4a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(X(t.x) - 7, X(t.z) - 7); g.lineTo(X(t.x) + 7, X(t.z) + 7); g.moveTo(X(t.x) + 7, X(t.z) - 7); g.lineTo(X(t.x) - 7, X(t.z) + 7); g.stroke(); if (!J.ilhas.includes(id)) txt('?', X(t.x), X(t.z) - 12, '#ffd98a'); }
  for (const q of W.RELIQ) if (q.il && !J.reliq.includes(q.id) && J.ilhas.includes(q.il)){ g.save(); g.translate(X(q.x), X(q.z)); g.rotate(PI / 4); g.fillStyle = '#c88aff'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 2; g.fillRect(-5, -5, 10, 10); g.strokeRect(-5, -5, 10, 10); g.restore(); }
  g.font = '600 11px system-ui'; g.strokeStyle = 'rgba(0,0,0,.75)';
  for (const n of W.NAUFRAGIOS) if (J.naufVistos.includes(n.id)){ const pronto = J.naufDia[n.id] !== J.dia; g.fillStyle = pronto ? '#5fe0d0' : 'rgba(95,224,208,.4)'; g.beginPath(); g.moveTo(X(n.x) - 8, X(n.z)); g.lineTo(X(n.x) + 8, X(n.z)); g.lineTo(X(n.x) + 4, X(n.z) + 5); g.lineTo(X(n.x) - 4, X(n.z) + 5); g.fill(); g.fillRect(X(n.x) - 1, X(n.z) - 9, 2, 9); g.lineWidth = 3; txt(n.nome, X(n.x), X(n.z) + 17, pronto ? '#bff8f0' : 'rgba(191,248,240,.5)'); }
  g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.75)';
  const a = alvoMissao(); if (a){ g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(X(a.x), X(a.z), 8, 0, TAU); g.fill(); }
  const q = pe.ativo ? pe : eu; g.save(); g.translate(X(q.x), X(q.z)); g.rotate(-(pe.ativo ? pe.yaw : eu.h)); g.beginPath(); g.moveTo(0, 12); g.lineTo(8, -8); g.lineTo(-8, -8); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.stroke(); g.restore();
  g.save(); g.translate(S2 - 44, 44); g.rotate(-vento.a); g.strokeStyle = '#8fd0ff'; g.fillStyle = '#8fd0ff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -22); g.lineTo(0, 16); g.stroke(); g.beginPath(); g.moveTo(0, 26); g.lineTo(9, 10); g.lineTo(-9, 10); g.fill(); g.restore();
  txt('vento', S2 - 44, 90, '#8fd0ff');
}
let missaoCache = null, missaoT = 0;
function alvoMissao(){ const m = MIS[J.mis]; return m && m.alvo ? m.alvo() : null; }

/* ---------- câmera, céu e interface ---------- */
let LV = 1, AV = 1; const posC = new T.Vector3();
function camera(dt){
  const N = NAVIOS[eu.tipo], q = pe.ativo ? pe : eu;
  if (modo === 'menu') camYaw += dt * .12;
  else if (!pe.ativo){ ociosa += dt; if (ociosa > 2.5) camYaw += angDif(eu.h, camYaw) * Math.min(1, dt * .8); }
  const d = (pe.ativo ? 8 : N.L * 1.5 + 14) * zoom, ty = pe.ativo ? pe.y + 1.8 : eu.y + N.alt + 3, cp = Math.cos(camPit);
  posC.set(q.x - Math.sin(camYaw) * cp * d, ty + Math.sin(camPit) * d, q.z - Math.cos(camYaw) * cp * d);
  const chao = Math.max(onda(posC.x, posC.z, tempo) + 1.2, altura(posC.x, posC.z) + 1.5); if (posC.y < chao) posC.y = chao;
  cam.position.copy(posC); treme *= Math.pow(.03, dt);
  if (treme > .01 && !fx.menosMovimento()){ cam.position.x += rnd(-treme, treme); cam.position.y += rnd(-treme, treme); }
  cam.lookAt(q.x, ty, q.z);
}
const ceu = [[0, '#0b1628'], [5, '#18284a'], [6.5, '#f0a888'], [8, '#9fd0ea'], [17, '#9fd0ea'], [18.6, '#f08a5a'], [20, '#18284a'], [24, '#0b1628']].map(([h, c]) => [h, new T.Color(c)]);
const aguaDia = new T.Color('#1d7396'), aguaNoite = new T.Color('#0c2a40');
function luz(){
  let i = 0; while (i < ceu.length - 2 && hora > ceu[i + 1][0]) i++; const k = lim((hora - ceu[i][0]) / (ceu[i + 1][0] - ceu[i][0]), 0, 1); cena.background.copy(ceu[i][1]).lerp(ceu[i + 1][1], k); cena.fog.color.copy(cena.background);
  const dia = suave(5.5, 8, hora) * (1 - suave(17.5, 20, hora)), a = (hora - 6) / 12 * PI; hemi.intensity = .3 + dia * .36; sol.intensity = .12 + dia * .56;
  W.aguaMat.color.copy(aguaNoite).lerp(aguaDia, dia); W.longe.material.color.copy(W.aguaMat.color).multiplyScalar(.92); W.nuvens.userData.mat.color.setScalar(.3 + dia * .7);
  const q = pe.ativo ? pe : eu; sol.position.set(q.x + Math.cos(a) * 120, Math.max(30, Math.sin(a) * 150) + 20, q.z + 60); sol.target.position.set(q.x, 0, q.z);
}
const mc = $('mini'), gm = mc.getContext('2d');
function mini(){
  const R = 160, esc = R / 520, q = pe.ativo ? pe : eu; gm.clearRect(0, 0, 320, 320); gm.save(); gm.beginPath(); gm.arc(R, R, R, 0, TAU); gm.clip(); gm.fillStyle = '#1f5674'; gm.fillRect(0, 0, 320, 320);
  gm.translate(R, R); gm.rotate(camYaw + PI); gm.scale(esc, esc); gm.translate(-q.x, -q.z);
  gm.save(); gm.beginPath(); for (const il of ILHAS) if (J.ilhas.includes(il.id) && dist(il, q) < 700){ gm.moveTo(il.x + il.r * 1.4, il.z); gm.arc(il.x, il.z, il.r * 1.4, 0, TAU); } gm.clip(); gm.drawImage(mapaImg, -M, -M, W.LADO, W.LADO); gm.restore();
  const pt = (x, z, r, c) => { gm.beginPath(); gm.arc(x, z, r / esc, 0, TAU); gm.fillStyle = c; gm.fill(); gm.lineWidth = 2 / esc; gm.strokeStyle = 'rgba(0,0,0,.6)'; gm.stroke(); };
  for (const it of itens) if (dist(it, q) < 560) pt(it.x, it.z, it.tipo === 'caixa' ? 3 : 4, it.tipo === 'garrafa' ? '#7affc0' : it.tipo === 'bau' ? '#ffd23f' : '#e8c070');
  for (const n of W.NAUFRAGIOS) if (J.naufVistos.includes(n.id) && dist(n, q) < 600) pt(n.x, n.z, 5, J.naufDia[n.id] !== J.dia ? '#5fe0d0' : '#3a6a66');
  for (const r of W.RELIQ) if (r.il && !J.reliq.includes(r.id) && J.ilhas.includes(r.il) && dist(r, q) < 600) pt(r.x, r.z, 4, '#c88aff');
  for (const il of ILHAS) if (il.porto && J.ilhas.includes(il.id)) pt(il.doc.x, il.doc.z, 6, '#e8b0ff');
  for (const id in xis){ const t = ilha(id).tes; gm.strokeStyle = '#ff4a3a'; gm.lineWidth = 3 / esc; const s = 6 / esc; gm.beginPath(); gm.moveTo(t.x - s, t.z - s); gm.lineTo(t.x + s, t.z + s); gm.moveTo(t.x + s, t.z - s); gm.lineTo(t.x - s, t.z + s); gm.stroke(); }
  for (const n of navs) if (!n.afunda) pt(n.x, n.z, 6, n.fac === 'fantasma' ? '#6fffb0' : n.rendido ? '#ffffff' : n.hostil || n.fac === 'pirata' ? '#ff4a3a' : n.fac === 'marinha' ? '#5a8aff' : '#f2ece0');
  if (pe.ativo) pt(eu.x, eu.z, 6, '#ffd98a');
  const a = alvoMissao(); if (a){ let x = a.x - q.x, z = a.z - q.z; const n = Math.hypot(x, z), mx = (R - 12) / esc; if (n > mx){ x *= mx / n; z *= mx / n; } pt(q.x + x, q.z + z, 8, '#ffd23f'); }
  gm.restore();
  const rel = (pe.ativo ? pe.yaw : eu.h) - camYaw; gm.save(); gm.translate(R, R); gm.rotate(-rel); gm.beginPath(); gm.moveTo(0, -13); gm.lineTo(9, 10); gm.lineTo(-9, 10); gm.closePath(); gm.fillStyle = '#fff'; gm.fill(); gm.strokeStyle = '#000'; gm.lineWidth = 2; gm.stroke(); gm.restore();
  const wr = vento.a - camYaw, wx = -Math.sin(wr), wz = -Math.cos(wr); gm.save(); gm.translate(R, 34); gm.strokeStyle = '#8fd0ff'; gm.fillStyle = '#8fd0ff'; gm.lineWidth = 4; gm.beginPath(); gm.moveTo(-wx * 16, -wz * 16); gm.lineTo(wx * 10, wz * 10); gm.stroke(); gm.beginPath(); gm.moveTo(wx * 20, wz * 20); gm.lineTo(wx * 8 - wz * 8, wz * 8 + wx * 8); gm.lineTo(wx * 8 + wz * 8, wz * 8 - wx * 8); gm.fill(); gm.restore();
}
const pj = new T.Vector3(); function proj2(x, y, z){ pj.set(x, y, z).project(cam); return pj.z > 1 ? null : {x: (pj.x * .5 + .5) * LV, y: (-pj.y * .5 + .5) * AV}; }
function desenhaMarcas(){
  const es = marcas.width / LV; g2.setTransform(es, 0, 0, es, 0, 0); g2.clearRect(0, 0, LV, AV); if (modo !== 'jogo') return; g2.textAlign = 'center'; g2.lineJoin = 'round';
  const tx = (s, x, y, c, f) => { g2.font = f || '700 13px system-ui'; g2.lineWidth = 3; g2.strokeStyle = 'rgba(0,0,0,.8)'; g2.strokeText(s, x, y); g2.fillStyle = c; g2.fillText(s, x, y); };
  let chefe = null; const q0 = pe.ativo ? pe : eu;
  for (const n of navs){
    if (n.afunda) continue; if (n.fac === 'fantasma') chefe = n; const d = dist(n, q0); if (d > 380) continue;
    const N = NAVIOS[n.tipo], q = proj2(n.x, n.y + N.L * .75 + 3, n.z); if (!q) continue;
    const cor = n.rendido ? '#ffffff' : n.hostil ? '#ff8a7a' : n.fac === 'marinha' ? '#9ab8ff' : n.fac === 'mercante' ? '#f2ece0' : '#ffb0a0';
    tx(n.nome + (n.rendido ? ' · rendido' : ''), q.x, q.y - 10, cor);
    if (n.ver > 0 || n.hostil || n.rendido || d < 160){ const w = 56; g2.fillStyle = 'rgba(0,0,0,.65)'; g2.fillRect(q.x - w / 2 - 1, q.y - 1, w + 2, 7); g2.fillStyle = n.hp < n.max * .3 ? '#ffd23f' : '#ff5a4a'; g2.fillRect(q.x - w / 2, q.y, w * lim(n.hp / n.max, 0, 1), 5); }
  }
  $('chefe').hidden = !chefe || dist(chefe, q0) > 600; if (chefe){ $('chefeN').textContent = chefe.nome; $('chefeB').style.width = lim(chefe.hp / chefe.max, 0, 1) * 100 + '%'; }
  const a = alvoMissao();
  if (a){ const q = proj2(a.x, (a.y || 0) + 4, a.z), d = Math.round(dist(q0, a)); if (q && d > 6){ const x = lim(q.x, 30, LV - 30), y = lim(q.y, 70, AV - 60); g2.save(); g2.translate(x, y); g2.rotate(PI / 4); g2.fillStyle = '#ffd23f'; g2.strokeStyle = 'rgba(0,0,0,.7)'; g2.lineWidth = 3; g2.strokeRect(-7, -7, 14, 14); g2.fillRect(-7, -7, 14, 14); g2.restore(); tx(d + ' m', x, y + 26, '#ffe9b0'); } else if (!q){ const e = angDif(rumo(a.x - q0.x, a.z - q0.z), camYaw) > 0; tx(e ? '◀ missão' : 'missão ▶', e ? 60 : LV - 60, AV / 2, '#ffd23f'); } }
  if (!pe.ativo && NAVIOS[eu.tipo].canhoes && !toque){ const l = ladoOlhar(), k = l > 0 ? eu.cdE : eu.cdD; tx(l > 0 ? '◀ canhões' : 'canhões ▶', LV / 2 + (l > 0 ? -90 : 90), AV / 2 + 40, k > 0 ? 'rgba(255,255,255,.4)' : '#ffd98a', '800 14px system-ui'); }
}
function txtEl(id, v){ const e = $(id); if (e.textContent !== v) e.textContent = v; }
function hud(){
  const N = NAVIOS[eu.tipo];
  $('bCasco').style.width = lim(eu.hp / ST.hpMax, 0, 1) * 100 + '%'; $('bMoral').style.width = (J.trip.length ? J.moral : 0) + '%';
  txtEl('nNavio', `${N.nome} · casco ${Math.ceil(Math.max(0, eu.hp))}/${ST.hpMax}`);
  txtEl('ouro', num(J.ouro) + ' de ouro'); txtEl('res', `Madeira ${J.madeira} · Pano ${J.pano} · Ferro ${J.ferro}`);
  txtEl('trip', `Tripulação ${J.trip.length}/${N.trip}` + (J.trip.length ? ` · moral ${Math.round(J.moral)}%` : '') + (N.min && J.trip.length < N.min ? ' · faltam braços' : ''));
  txtEl('procurado', J.procurado ? 'Procurado ' + '★'.repeat(J.procurado) : '');
  txtEl('relogio', 'Dia ' + (J.dia + 1) + ' · ' + String(Math.floor(hora)).padStart(2, '0') + ':' + String(Math.floor(hora % 1 * 6) * 10).padStart(2, '0'));
  txtEl('velas', pe.ativo ? 'Em terra' : `Velas ${['recolhidas', 'a meio pano', 'cheias'][Math.round(eu.velaAlvo * 2)]} · ${Math.max(0, eu.v * 1.2).toFixed(0)} nós`);
  $('cnE').style.width = (N.canhoes ? lim(1 - eu.cdE / ST.recarga, 0, 1) * 100 : 0) + '%'; $('cnD').style.width = (N.canhoes ? lim(1 - eu.cdD / ST.recarga, 0, 1) * 100 : 0) + '%';
  const m = MIS[J.mis], t = $('tarefa'); const l = m ? `<small>${m.n}</small>${m.o}` + (m.ex ? `<em>${m.ex()}</em>` : '') : '<small>Mundo livre</small>Saqueie, explore e encha o porão de ouro';
  if (t.dataset.h !== l){ t.dataset.h = l; t.innerHTML = l; } t.hidden = false;
  const a = modo === 'jogo' ? usoCache : null, dica = a ? (a.f ? (toque ? 'Usar: ' : a.segura ? 'Segure F: ' : 'F: ') : '') + a.t : '';
  $('dica').hidden = !dica || cavaT > 0; if (dica) txtEl('dica', dica);
  $('tE').hidden = $('tD').hidden = $('pCan').hidden = pe.ativo || !N.canhoes; $('tV').hidden = pe.ativo;
}
function ajusta(){ const r = cv.parentNode.getBoundingClientRect(); LV = Math.max(1, r.width); AV = Math.max(1, r.height); renderer.setSize(LV, AV, false); const d = Math.min(2, window.devicePixelRatio || 1); marcas.width = LV * d; marcas.height = AV * d; cam.aspect = LV / AV; cam.updateProjectionMatrix(); }
new ResizeObserver(ajusta).observe(cv.parentNode);

/* ---------- laço ---------- */
let lento = 0, meio = 0;
function passoEu(dt){
  stats(); eu.maxV = ST.vel;
  if (!pe.ativo){
    let l = 0; if (tecla.KeyA || tecla.ArrowLeft) l += 1; if (tecla.KeyD || tecla.ArrowRight) l -= 1; l -= joy.x + pad.x;
    eu.leme = mist(eu.leme, lim(l, -1, 1), Math.min(1, dt * 3));
    if (joy.id != null){ if (joy.y < -.6) eu.velaAlvo = 1; else if (joy.y > .6) eu.velaAlvo = 0; }
    if (pad.y < -.7) eu.velaAlvo = 1; else if (pad.y > .7) eu.velaAlvo = 0;
    moveNavio(eu, dt); esteira(eu, dt);
  } else { eu.velaAlvo = 0; eu.v *= .95; eu.leme *= .9; passoPe(dt); }
  boia(eu); eu.cdE -= dt; eu.cdD -= dt;
  const combate = navs.some(n => n.hostil && !n.afunda && dist(n, eu) < 300);
  if (ST.conserto) eu.hp = Math.min(ST.hpMax, eu.hp + ST.conserto * dt * (combate ? .35 : 1));
  if (J.trip.length && !pe.ativo){
    J.moral -= dt / 16 * (1 - Math.min(.6, conta('cozinheiro') * .15));
    if (J.moral <= 0){ const t = J.trip.splice(ri(J.trip.length), 1)[0]; J.moral = 35; tripVis(); aviso('Motim!', `${t.n} pegou um bote e foi embora. Pague rum na taverna`, true); S.sfx('lose'); }
  }
  if (!combate && J.procurado > 0){ procT += dt; if (procT > 70){ procT = 0; J.procurado--; S.toast(J.procurado ? 'A marinha perdeu um pouco do seu rastro' : 'Ninguém mais está atrás de você'); } }
  else if (combate) procT = Math.min(procT, 30);
}
function passoMundo(dt){
  hora += dt / 45; if (hora >= 24){ hora -= 24; J.dia++; J.cortes = []; W.arvores.forEach((a, i) => { if (!a.ok){ a.ok = true; W.poeArvore(i); } }); S.toast('Amanheceu. Os coqueiros cresceram de novo'); }
  vento.t -= dt; if (vento.t <= 0){ vento.t = rnd(70, 140); vento.alvo = vento.a + rnd(-1.2, 1.2); }
  vento.a += angDif(vento.alvo, vento.a) * Math.min(1, dt * .05);
  meio -= dt; if (meio <= 0){
    meio = .5; passoMissao();
    for (const il of ILHAS) if (!J.ilhas.includes(il.id) && dist(il, pe.ativo ? pe : eu) < il.r + 170){ J.ilhas.push(il.id); ganha(20); aviso(il.nome, 'Ilha descoberta · ' + il.sub + (W.RELIQ.some(q => q.il === il.id && !J.reliq.includes(q.id)) ? ' · há uma relíquia aqui!' : '')); S.sfx('score'); }
    for (const n of W.NAUFRAGIOS) if (!J.naufVistos.includes(n.id) && dist(n, eu) < 230){ J.naufVistos.push(n.id); aviso('Naufrágio: ' + n.nome, 'Pare em cima com as velas recolhidas e mergulhe'); S.sfx('score'); }
  }
  efeitosMundo(dt);
  for (const b of baus.slice()){ b.t += dt; b.m.position.y = Math.min(b.y, b.m.position.y + dt * 1.2); if (Math.random() < dt * 10) brilho(b.m.position.x, b.y + .8, b.m.position.z); if (b.t > 8){ cena.remove(b.m); baus.splice(baus.indexOf(b), 1); } }
  lento += dt; if (lento > 15){ lento = 0; salva(); }
}
let ant = performance.now();
function quadro(agora){
  requestAnimationFrame(quadro);
  const dt = Math.min(.05, Math.max(0, (agora - ant) / 1000)); ant = agora; tempo += dt;
  lePad(); eixos(dt);
  if (modo === 'jogo'){ passoEu(dt); passoMundo(dt); passoNavs(dt); povoa(dt); passoItens(dt); passoFila(dt); passoBalas(dt); passoUso(dt); }
  else { if (!ST) stats(); boia(eu); for (const n of navs) boia(n); for (const it of itens) it.m.position.y = onda(it.x, it.z, tempo) - .25; }
  if (modo === 'jogo' || modo === 'menu'){ passoReliq(dt); vida.passo(dt, tempo, pe.ativo ? {x: pe.x, z: pe.z, h: pe.yaw, v: 0} : eu, {noMar: !pe.ativo, L: NAVIOS[eu.tipo].L, ferido: eu.hp < ST.hpMax * .35, noite: 1 - suave(5.5, 7, hora) * (1 - suave(18.5, 20, hora))}); }
  avT -= dt; if (avT <= 0) $('aviso').className = '';
  const dor = $('dor'); if (+dor.style.opacity > 0) dor.style.opacity = Math.max(0, +dor.style.opacity - dt * 1.5);
  passoPart(dt); camera(dt); W.passoAgua(cam.position.x, cam.position.z, tempo); luz();
  for (const id in xis){ const m = xis[id]; m.rotation.y = Math.sin(tempo) * .1; }
  renderer.render(cena, cam); desenhaMarcas();
  if (iniciado){ mini(); hud(); }
}
ajusta(); luz(); placar(); menu(); requestAnimationFrame(quadro);
if (typeof window.__testeMare === 'function') window.__testeMare({J: () => J, eu, navs, itens, pe, criaNav, fogo, atraca, aborda, desembarca, pontoPraia, alvoUso, W, ilha, stats: () => ST, modo: () => modo});
})();
