/* Vale dos Mimos — jogo: exploração, mimos selvagens, batalhas, captura, comida, evolução, loja, ateliê, laboratório e interface.
   O mundo e os modelos vêm de mundo.js; os números, de dados.js. */
(function(){
'use strict';
const S = Salao, fx = S.fx, T = window.THREE, D = window.MIMOS_DADOS, $ = id => document.getElementById(id), K = 'vale-dos-mimos:';
const cv = $('c'), marcas = $('marcas'), g2 = marcas.getContext('2d'), st = $('stage');
function caixaSimples(t, p){ $('cx').innerHTML = `<h2>${t}</h2><p>${p}</p>`; }
if (!T){ caixaSimples('Não deu para carregar o 3D', 'Recarregue a página com internet ligada.'); return; }
let toque = window.matchMedia('(pointer: coarse)').matches, renderer;
try { renderer = new T.WebGLRenderer({canvas: cv, antialias: !toque, powerPreference: 'high-performance'}); }
catch(e){ caixaSimples('Seu navegador não abre jogos em 3D', 'Ative a aceleração de vídeo ou tente outro navegador.'); return; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, toque ? 1.25 : 1.6));
if (toque) st.classList.add('toque');

const PI = Math.PI, TAU = PI * 2, rnd = (a, b) => a + Math.random() * (b - a), ri = n => Math.floor(Math.random() * n), pega = a => a[ri(a.length)];
const angDif = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const num = n => Math.floor(n).toLocaleString('pt-BR');
const W = criaMundo(T, toque), {altura, chao, lim, mist, suave} = W;
const cena = new T.Scene(), cam = new T.PerspectiveCamera(55, 1, .3, 2600);
cena.fog = new T.Fog('#d8ecff', 150, toque ? 360 : 500); cena.add(W.grupo, W.ceuG);
const hemi = new T.HemisphereLight('#ffffff', '#b8a0ff', .78), sol = new T.DirectionalLight('#fff4e0', .72); cena.add(hemi, sol, sol.target);

/* ---------- retratos (renderizados uma vez e guardados) ---------- */
const retrato = (() => {
  let r = null, sc, cm, falhou = false; const cache = new Map(), bb = new T.Box3(), c3 = new T.Vector3(), s3 = new T.Vector3(), dv = new T.Vector3(.42, .26, 1).normalize();
  function init(){ const c = document.createElement('canvas'); r = new T.WebGLRenderer({canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true}); r.setPixelRatio(1); sc = new T.Scene(); sc.add(new T.HemisphereLight('#ffffff', '#c8b0ff', .85)); const d = new T.DirectionalLight('#fff4e0', .6); d.position.set(3, 5, 6); sc.add(d); cm = new T.PerspectiveCamera(26, 1, .05, 100); }
  return function(chave, criar, w = 128, h = 128){
    if (cache.has(chave)) return cache.get(chave); if (falhou) return '';
    try {
      if (!r) init(); r.setSize(w, h, false); cm.aspect = w / h; cm.updateProjectionMatrix();
      const o = criar(); sc.add(o); o.updateMatrixWorld(true); bb.setFromObject(o); bb.getCenter(c3); bb.getSize(s3);
      const tam = Math.max(s3.y, s3.x * h / w * .9, s3.z * .5), dist = tam / 2 / Math.tan(cm.fov * PI / 360) * 1.2;
      cm.position.copy(c3).addScaledVector(dv, dist); cm.lookAt(c3);
      r.render(sc, cm); const url = r.domElement.toDataURL('image/png'); sc.remove(o); cache.set(chave, url); return url;
    } catch(e){ falhou = true; return ''; }
  };
})();
function espVis(e, brilho){ const esp = D.ESP[e]; if (!brilho) return esp; const c = new T.Color(esp.m.c1); c.offsetHSL(.45, .05, 0); return Object.assign({}, esp, {m: Object.assign({}, esp.m, {c1: '#' + c.getHexString()})}); }
const foto = (e, brilho) => retrato('m:' + e + (brilho ? '*' : ''), () => W.criaMimo(espVis(e, brilho)));
const fotoAv = v => retrato('av:' + JSON.stringify(v), () => W.criaTreinador(v), 150, 210);
const img = (src, cls = '') => src ? `<img class="${cls}" src="${src}" alt="">` : `<span class="${cls} semfoto"></span>`;

/* ---------- regras dos mimos ---------- */
const xpTotal = n => Math.round(.8 * n * n * n);
function stat(m){
  const b = D.ESP[m.e].b, n = m.nv, f = m.fome < 25 ? .88 : 1;
  return {hp: Math.floor(b[0] * 2 * n / 100 + n + 10), atk: Math.floor((b[1] * 2 * n / 100 + 5) * f), def: Math.floor((b[2] * 2 * n / 100 + 5) * f), vel: Math.floor(b[3] * 2 * n / 100 + 5)};
}
const golpes = m => D.golpesAte(D.ESP[m.e], m.nv);
const nomeE = e => D.ESP[e].n;
const tiposHtml = e => D.ESP[e].t.map(t => `<span class="tp" style="--c:${D.TIPOS[t].cor}">${D.TIPOS[t].nome}</span>`).join('');
const capAtual = () => D.CAPSULAS[J.capNivel];

/* ---------- estado salvo ---------- */
const VIS0 = () => ({pele: D.PELE[1], olhos: D.OLHOS[0], cabelo: 'curto', cCabelo: D.CABELO_COR[1], chapeu: 'bone', cChapeu: '#ff5a7a', blusa: 'camiseta', cBlusa: '#3ab4ff', calca: 'bermuda', cCalca: '#2a2a3a', sapato: 'tenis', cSapato: '#ff5a7a', mochila: 'mochila', cMochila: '#ffd23f'});
const NOVO = () => ({v: 1, criado: false, nome: '', vis: VIS0(), compradas: [], x: 0, z: 14, h: PI, hora: 9, dia: 0, moedas: 150, nivel: 1, xp: 0, capNivel: 0, capsulas: 0,
  comida: {amora: 0, maca: 0, bolo: 0, doce: 0}, itens: {pocao: 0, superp: 0, acorda: 0}, time: [], caixa: [], vistos: [], capturados: [], insignias: [], vencidos: {}, colhidos: {}, biomas: ['vila'], premios: [], lendario: false, fim: false, uid: 1,
  stats: {capturas: 0, vitorias: 0, fugiram: 0, brilhantes: 0}});
let J = S.store.get(K + 'jogo', null); const temSalvo = !!(J && J.v === 1 && J.criado); J = Object.assign(NOVO(), temSalvo ? J : {});
J.vis = Object.assign(VIS0(), J.vis); J.comida = Object.assign(NOVO().comida, J.comida); J.itens = Object.assign(NOVO().itens, J.itens); J.stats = Object.assign(NOVO().stats, J.stats);
for (const m of J.time.concat(J.caixa)) m.status = null;

function novoMimo(e, nv, o = {}){ const m = {uid: J.uid++, e, nv, xp: xpTotal(nv), fome: o.fome == null ? 75 : o.fome, afeto: o.afeto == null ? 10 : o.afeto, brilho: !!o.brilho, status: null}; m.hp = stat(m).hp; return m; }
function nome(m, dono){ const n = D.ESP[m.e].n; if (!B || J.time.includes(m)) return n; return B.tipo === 'selvagem' ? n + ' selvagem' : n + ' de ' + (B.npc ? B.npc.n.split(' ').slice(-1)[0] : ''); }
const vivos = () => J.time.filter(m => m.hp > 0);
function placar(){
  const r = S.store.get(K + 'recorde', 0); if (J.capturados.length > r) S.store.set(K + 'recorde', J.capturados.length);
  $('sCap').textContent = J.capturados.length + '/' + D.ESPECIES.length; $('sNv').textContent = J.nivel; $('sIns').textContent = J.insignias.length + '/4'; $('sMo').textContent = num(J.moedas); $('sBri').textContent = J.stats.brilhantes;
}
function salva(){ if (!iniciado) return; J.x = P.x; J.z = P.z; J.h = P.h; J.hora = hora; S.store.set(K + 'jogo', J); placar(); }
function ganhaMoedas(v){ J.moedas += v; S.sfx('coin'); }
function ganhaXpT(v){
  if (!v) return; J.xp += v;
  while (J.xp >= D.XP_TREINADOR(J.nivel)){
    J.xp -= D.XP_TREINADOR(J.nivel); J.nivel++;
    const nova = D.CAPSULAS.find((c, i) => i > J.capNivel && c.nivel === J.nivel);
    aviso('Nível de treinador ' + J.nivel + '!', nova ? 'Nova cápsula no Laboratório: ' + nova.n : 'Novas roupas e itens liberados'); S.sfx('oneup'); fx.vibrar([40, 40, 80]);
  }
}
function marcaVisto(e){ if (!J.vistos.includes(e)) J.vistos.push(e); }
function marcaCapturado(e){ marcaVisto(e); if (!J.capturados.includes(e)){ J.capturados.push(e); return true; } return false; }

/* ---------- partículas e textos flutuantes ---------- */
const NP = toque ? 300 : 600, part = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({transparent: true, opacity: .9, depthWrite: false}), NP);
part.frustumCulled = false; cena.add(part);
const ps = Array.from({length: NP}, () => ({t: -2})), mz = new T.Matrix4(), cz = new T.Color(); let ip = 0;
for (let i = 0; i < NP; i++){ part.setMatrixAt(i, mz.makeScale(0, 0, 0)); part.setColorAt(i, cz.set('#fff')); }
function solta(x, y, z, vx, vy, vz, vida, r, c, g){ const q = ps[ip = (ip + 1) % NP]; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.t = q.d = vida; q.r = r; q.c = c; q.g = g || 0; }
function passoPart(dt){
  for (let i = 0; i < NP; i++){
    const q = ps[i]; if (q.t <= -1) continue; q.t -= dt;
    if (q.t <= 0){ q.t = -2; part.setMatrixAt(i, mz.makeScale(0, 0, 0)); continue; }
    q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    const k = q.t / q.d, r = q.r * Math.min(1, k * 3); mz.makeScale(r, r, r); mz.setPosition(q.x, q.y, q.z); part.setMatrixAt(i, mz); part.setColorAt(i, cz.set(q.c));
  }
  part.instanceMatrix.needsUpdate = true; if (part.instanceColor) part.instanceColor.needsUpdate = true;
}
const ARCO = ['#ff5a6a', '#ff9a4a', '#ffe14a', '#6ae07a', '#4ab8ff', '#a86aff', '#ff8fd0'];
function estouro(x, y, z, n, cores, f = 1){ for (let i = 0; i < n; i++) solta(x, y, z, rnd(-5, 5) * f, rnd(1, 7) * f, rnd(-5, 5) * f, rnd(.5, 1.1), rnd(.08, .2) * (f > 1 ? 1.5 : 1), pega(cores), 9); }
function brilhinhos(x, y, z, n, cor){ for (let i = 0; i < n; i++) solta(x + rnd(-.8, .8), y + rnd(0, 1.2), z + rnd(-.8, .8), 0, rnd(.6, 1.8), 0, rnd(.6, 1.2), rnd(.05, .12), cor || pega(ARCO)); }
const textos = [];
function flutua(x, y, z, t, cor, tam){ textos.push({x, y, z, t, cor: cor || '#fff', tam: tam || 18, vida: 1.4, d: 1.4}); }

/* ---------- tempo de jogo: esperas e transições (param com a pausa) ---------- */
const esperas = [], tweens = [];
const espera = (s, pulavel) => new Promise(r => esperas.push({t: s, r, pulavel}));
const tw = (s, fn) => new Promise(r => tweens.push({t: 0, d: s, fn, r}));
function passoTempo(dt){
  for (let i = esperas.length - 1; i >= 0; i--){ const e = esperas[i]; e.t -= dt; if (e.t <= 0){ esperas.splice(i, 1); e.r(); } }
  for (let i = tweens.length - 1; i >= 0; i--){ const e = tweens[i]; e.t += dt; const k = Math.min(1, e.t / e.d); e.fn(k); if (k >= 1){ tweens.splice(i, 1); e.r(); } }
}
function pula(){ for (const e of esperas) if (e.pulavel) e.t = Math.min(e.t, .04); }

/* ---------- jogador e companheiro ---------- */
const P = {x: J.x, z: J.z, y: chao(J.x, J.z), h: J.h, vy: 0, chao: true, m: null, anda: 0, corre: false, travado: false, lanca: 0};
function poeJogador(){ if (P.m) cena.remove(P.m); P.m = W.criaTreinador(J.vis); cena.add(P.m); }
const comp = {m: null, uid: 0, e: '', x: P.x, z: P.z + 2, h: 0, anda: 0};
function lider(){ return J.time.find(m => m.hp > 0) || J.time[0]; }
function poeCompanheiro(){
  const l = lider(); const ch = l ? l.uid + l.e + l.brilho : '';
  if (comp.chave === ch) return; comp.chave = ch;
  if (comp.m){ cena.remove(comp.m); comp.m = null; }
  if (l){ comp.m = W.criaMimo(espVis(l.e, l.brilho)); comp.m.position.set(comp.x, chao(comp.x, comp.z), comp.z); comp.m.visible = !B; cena.add(comp.m); comp.e = l.e; }
}

/* ---------- moradores, treinadores e guardiões ---------- */
const npcs = [];
const VIS_NPC = s => { const r = W.semente(s), p = a => a[Math.floor(r() * a.length)]; return {pele: p(D.PELE), olhos: p(D.OLHOS), cabelo: p(['curto', 'rabo', 'marias', 'coque', 'crespo', 'longo']), cCabelo: p(D.CABELO_COR), chapeu: p(['nada', 'bone', 'palha', 'gorro', 'laco']), cChapeu: p(D.CORES_ROUPA), blusa: p(['camiseta', 'regata', 'moletom', 'jaqueta', 'vestido', 'macacao']), cBlusa: p(D.CORES_ROUPA), calca: p(['bermuda', 'calca', 'saia', 'meia']), cCalca: p(D.CORES_ROUPA), sapato: p(['tenis', 'bota']), cSapato: p(D.CORES_ROUPA), mochila: p(['mochila', 'nada', 'balao']), cMochila: p(D.CORES_ROUPA)}; };
function poeNpc(o){ const v = Object.assign(VIS0(), o.vis); o.m = W.criaTreinador(v); o.y = chao(o.x, o.z); o.m.position.set(o.x, o.y, o.z); o.m.rotation.y = o.h || 0; cena.add(o.m); o.x0 = o.x; o.z0 = o.z; npcs.push(o); return o; }
const lab = W.PREDIOS.find(p => p.id === 'lab');
poeNpc({tipo: 'lumi', n: 'Profª Lumi', x: lab.porta.x + 3.2, z: lab.porta.z + .5, h: 0, vis: {pele: '#f4c8a0', cabelo: 'coque', cCabelo: '#c86aff', chapeu: 'nada', blusa: 'jaqueta', cBlusa: '#ffffff', calca: 'calca', cCalca: '#3ad0b0', sapato: 'bota', cSapato: '#7a5aff', mochila: 'nada', olhos: '#2a6ad8'}});
const DICAS = ['Mimos raros fogem quando você corre perto. Chegue andando devagar!', 'De noite alguns mimos dormem. Uma cápsula de surpresa funciona muito melhor!', 'Mimo com fome fica fraquinho. Abra o Time e dê comida para ele.', 'Para evoluir, o mimo precisa de nível e de muito carinho. Alimente sempre!', 'Quando você sobe de nível, a Profª Lumi melhora as suas cápsulas.', 'Fogo vence Planta, Água vence Fogo e Planta vence Água!', 'Pedra é dura contra Fogo, Gelo e Elétrico.', 'Os arbustos dão frutinhas de novo a cada amanhecer.', 'Lançar a cápsula com o mimo distraído aumenta a chance de pegar.', 'Dizem que um dragão de arco-íris mora no topo dos Montes Nevados…', 'Um mimo brilhante tem cores diferentes. É raríssimo!', 'Cápsula melhor também diminui o risco de o mimo fugir de vez.'];
poeNpc({tipo: 'morador', n: 'Seu Bento', x: 18, z: 18, h: 0, vis: VIS_NPC(11), anda: true});
poeNpc({tipo: 'morador', n: 'Dona Cida', x: -20, z: 8, h: 0, vis: VIS_NPC(23), anda: true});
poeNpc({tipo: 'morador', n: 'Lalá', x: 6, z: -22, h: 0, vis: VIS_NPC(37), anda: true});
const LUGAR_TREINADOR = [[70, -110], [-120, 115], [-30, 300], [-240, -10], [265, 140], [235, -130], [-175, -190]];
D.TREINADORES.forEach((t, i) => { const [x, z] = LUGAR_TREINADOR[i]; poeNpc({tipo: 'treinador', d: t, n: t.n, x, z, h: Math.atan2(-x, -z), vis: VIS_NPC(100 + i * 7), idx: i}); });
D.GUARDIOES.forEach(gd => { const a = W.ARENAS.find(q => q.id === gd.id); const dx = -a.x, dz = -a.z, n = Math.hypot(dx, dz); poeNpc({tipo: 'guardiao', d: gd, n: gd.n, x: a.x - dx / n * 6, z: a.z - dz / n * 6, h: Math.atan2(dx, dz), vis: Object.assign(VIS_NPC(500), gd.visual, {cCalca: '#2a2a3a', mochila: 'nada'})}); });
const vencido = o => o.tipo === 'guardiao' ? J.vencidos['g:' + o.d.id] === J.dia : J.vencidos['t:' + o.idx] === J.dia;

/* ---------- mimos selvagens ---------- */
const sel = [];
const LIM_SEL = toque ? 9 : 14;
const PESO_R = {1: 10, 2: 5, 3: 1.5};
let noite = 0;
function sorteiaEspecie(bio){
  const l = D.ESPECIES.filter(e => e.hab && e.hab.includes(bio)); let s = 0;
  const p = l.map(e => { let w = PESO_R[e.r] || 1; if (noite > .5 && (e.id === 'lumim' || e.id === 'estrelim' || e.id === 'mimelo')) w *= 3; s += w; return w; });
  let u = Math.random() * s; for (let i = 0; i < l.length; i++){ u -= p[i]; if (u <= 0) return l[i]; } return l[0];
}
function criaSel(esp, nv, x, z, o = {}){
  const w = {esp, nv, x, z, h: rnd(0, TAU), y: chao(x, z), est: 'vaga', t: rnd(1, 4), alvoX: x, alvoZ: z, alerta: 0, brilho: !!o.brilho, dorme: !!o.dorme, lend: !!o.lend, timido: esp.r >= 3 || (esp.r === 2 && Math.random() < .4)};
  w.m = W.criaMimo(espVis(esp.id, w.brilho)); w.m.position.set(x, w.y, z); cena.add(w.m); sel.push(w); return w;
}
function tiraSel(w){ const i = sel.indexOf(w); if (i >= 0) sel.splice(i, 1); cena.remove(w.m); w.morto = true; }
let povoaT = 0;
function povoa(dt){
  povoaT -= dt; if (povoaT > 0) return; povoaT = .6;
  for (const w of sel.slice()) if (!w.lend && Math.hypot(w.x - P.x, w.z - P.z) > 175 && (!B || B.sel !== w)) tiraSel(w);
  if (J.insignias.length >= 4 && !J.lendario && !sel.some(w => w.lend) && Math.hypot(P.x - W.PICO.x, P.z - W.PICO.z) < 160){
    const p = picoTopo(); criaSel(D.ESP.prismadon, 45, p.x, p.z, {lend: true}).timido = false;
  }
  if (sel.filter(w => !w.lend).length >= LIM_SEL) return;
  for (let t = 0; t < 6; t++){
    const a = rnd(0, TAU), d = rnd(45, 120), x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, h = altura(x, z), bio = W.bioma(x, z);
    if (h < 1.8 || bio === 'vila' || Math.abs(x) > W.M - 20 || Math.abs(z) > W.M - 20 || W.colide(x, z, 1.5)) continue;
    if (W.ARENAS.some(q => Math.hypot(q.x - x, q.z - z) < 24)) continue;
    const esp = sorteiaEspecie(bio), [a0, a1] = D.BIOMAS[bio].nv, nv = Math.max(2, Math.round(rnd(a0, a1)) + (esp.r >= 3 ? 2 : 0));
    criaSel(esp, nv, x, z, {brilho: Math.random() < 1 / 70, dorme: noite > .6 && Math.random() < .45});
    break;
  }
}
function picoTopo(){ let m = {x: W.PICO.x, z: W.PICO.z, h: -1}; for (let i = 0; i < 80; i++){ const x = W.PICO.x + rnd(-30, 30), z = W.PICO.z + rnd(-30, 30), h = altura(x, z); if (h > m.h) m = {x, z, h}; } return m; }
function passoSel(dt){
  const correndo = P.corre && P.anda > .5;
  for (const w of sel){
    if (B && B.sel === w) continue; if (w.preso) continue;
    const dx = P.x - w.x, dz = P.z - w.z, d = Math.hypot(dx, dz);
    const visivel = d < 140; w.m.visible = visivel; if (!visivel && d > 60) continue;
    w.alerta = Math.max(0, w.alerta - dt * .25);
    if (w.dorme){
      if (d < (correndo ? 7 : 2.5)){ w.dorme = false; w.alerta = 1; flutua(w.x, w.y + w.m.userData.alt + .6, w.z, '!', '#ffe14a', 26); S.sfx('bump'); }
      W.animaMimo(w.m, tempo, dt, {dorme: true}); if (Math.random() < dt * .8) flutua(w.x + .3, w.y + w.m.userData.alt + .3, w.z, 'z', '#c8d8ff', 14); continue;
    }
    if (w.est !== 'foge' && !w.lend){
      const raio = w.timido ? (correndo ? 16 : 6) : (correndo ? 8 : 3);
      if (d < raio && J.time.length){
        if (w.alerta < .5){ flutua(w.x, w.y + w.m.userData.alt + .6, w.z, '!', '#ffe14a', 26); S.sfx('bump', .5); }
        w.alerta = 1;
        if (w.timido){ w.est = 'foge'; w.t = rnd(4, 6); }
        else if (w.est !== 'olha'){ w.est = 'olha'; w.t = rnd(3, 6); }
      }
    }
    w.t -= dt; let vel = 0;
    if (w.est === 'vaga'){
      if (w.t <= 0){ w.t = rnd(2, 6); if (Math.random() < .55){ w.alvoX = w.x + rnd(-14, 14); w.alvoZ = w.z + rnd(-14, 14); } else { w.alvoX = w.x; w.alvoZ = w.z; } }
      const ax = w.alvoX - w.x, az = w.alvoZ - w.z, da = Math.hypot(ax, az); if (da > .5){ vel = 2.2; w.h += angDif(Math.atan2(ax, az), w.h) * Math.min(1, dt * 4); }
    } else if (w.est === 'olha'){
      w.h += angDif(Math.atan2(dx, dz), w.h) * Math.min(1, dt * 5); if (d > 5 && d < 14) vel = 1.6;
      if (w.t <= 0 || d > 30) w.est = 'vaga';
    } else if (w.est === 'foge'){
      w.h += angDif(Math.atan2(-dx, -dz), w.h) * Math.min(1, dt * 6); vel = 7.5;
      if (w.t <= 0){ w.est = 'vaga'; w.t = 2; }
    }
    if (vel){
      const nx = w.x + Math.sin(w.h) * vel * dt, nz = w.z + Math.cos(w.h) * vel * dt;
      if (altura(nx, nz) > 1.6 && !W.colide(nx, nz, .6) && Math.hypot(nx, nz) > 92 && Math.abs(nx) < W.M - 15 && Math.abs(nz) < W.M - 15){ w.x = nx; w.z = nz; } else { w.h += PI * .6; w.alvoX = w.x; w.alvoZ = w.z; }
    }
    w.y = mist(w.y, chao(w.x, w.z), Math.min(1, dt * 10)); w.m.position.set(w.x, w.y, w.z); w.m.rotation.y = w.h;
    W.animaMimo(w.m, tempo, dt, {anda: vel ? 1 : 0, feliz: w.est === 'olha'});
    if (w.brilho && Math.random() < dt * 3) brilhinhos(w.x, w.y + .3, w.z, 1, '#fff6a0');
    if (w.lend && Math.random() < dt * 14) solta(w.x + rnd(-2, 2), w.y + rnd(0, 4), w.z + rnd(-2, 2), 0, rnd(1, 3), 0, rnd(.8, 1.5), rnd(.1, .25), pega(ARCO));
  }
}

/* ---------- entrada ---------- */
const tecla = {}, tb = {}, joy = {id: null, x: 0, y: 0, ox: 0, oy: 0}, pad = {x: 0, y: 0}; let dedo = null, arrasta = null;
function solta0(){ for (const k in tecla) tecla[k] = false; for (const k in tb) tb[k] = false; joy.x = joy.y = 0; joy.id = null; dedo = null; $('base').firstElementChild.style.transform = ''; }
const preso = () => document.pointerLockElement === cv;
function prendeMouse(){ if (toque || !cv.requestPointerLock || modo !== 'jogo') return; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch(e){} }
function soltaMouse(){ if (preso()) document.exitPointerLock(); }
let eraPreso = false; document.addEventListener('pointerlockchange', () => { if (preso()) eraPreso = true; else if (eraPreso){ eraPreso = false; if (modo === 'jogo' && !P.travado) pausa(); } });
addEventListener('keydown', e => {
  if (modo === 'batalha'){
    if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP'){ if (!$('bSub').hidden && B && !B.forcado){ fechaSub(); return; } pausa(); return; }
    const n = {Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3}[e.code];
    if (n != null){ const b = $('bGolpes').children[n]; if (b && !b.disabled) b.click(); return; }
    if (e.code === 'KeyF' || e.code === 'Space' || e.code === 'Enter'){ pula(); return; }
    const m = {KeyQ: 'cap', KeyB: 'bag', KeyT: 'troca', KeyX: 'fuga'}[e.code]; if (m){ const b = $('bMais').querySelector(`[data-a="${m}"]`); if (b && !b.disabled && !$('bAcoes').hidden) b.click(); }
    return;
  }
  if (modo === 'tela' || modo === 'pausa'){
    if (e.repeat) return;
    if (e.code === 'Escape' || (modo === 'pausa' && (e.code === 'KeyP' || e.code === 'KeyM')) || (telaAtual === 'time' && e.code === 'KeyT') || (telaAtual === 'mochila' && e.code === 'KeyB')){ if (podeFechar) volta(); }
    return;
  }
  if (modo !== 'jogo') return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; tecla[e.code] = true;
  if (P.travado) return;
  const f = {KeyF: usa, KeyE: usa, KeyQ: lancaSurpresa, KeyT: () => telaTime(), Tab: () => telaTime(), KeyB: () => telaMochila(), KeyP: pausa, KeyM: pausa, Escape: pausa, KeyG: cheia, Space: pulo}; if (f[e.code]) f[e.code]();
});
addEventListener('keyup', e => { tecla[e.code] = false; });
addEventListener('blur', () => { solta0(); if (modo === 'jogo' && !P.travado) pausa(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && (modo === 'jogo' && !P.travado)) pausa(); });
function gira(dx, dy, k){ camYaw -= dx * k; camPit = lim(camPit + dy * k, -.15, 1.2); }
cv.addEventListener('mousedown', e => { if (modo !== 'jogo' || toque) return; if (!preso()){ prendeMouse(); arrasta = true; return; } if (e.button === 0 && !P.travado){ if (alvoCaptura()) lancaSurpresa(); else usa(); } });
addEventListener('mouseup', () => { arrasta = null; });
addEventListener('mousemove', e => { if ((modo === 'jogo' || modo === 'batalha') && (preso() || arrasta)) gira(lim(e.movementX, -150, 150), lim(e.movementY, -150, 150), .0026); });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (modo !== 'jogo' && modo !== 'batalha') return; e.preventDefault(); zoom = lim(zoom + Math.sign(e.deltaY) * .1, .6, 1.8); }, {passive: false});
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || (modo !== 'jogo' && modo !== 'batalha')) return; toque = true; st.classList.add('toque'); const r = cv.getBoundingClientRect(); try { cv.setPointerCapture(e.pointerId); } catch(x){} if (modo === 'jogo' && e.clientX - r.left < r.width * .45 && joy.id == null){ joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; } else if (!dedo) dedo = {id: e.pointerId, x: e.clientX, y: e.clientY}; });
cv.addEventListener('pointermove', e => { if (e.pointerId === joy.id){ const dx = (e.clientX - joy.ox) / 46, dy = (e.clientY - joy.oy) / 46, n = Math.max(1, Math.hypot(dx, dy)); joy.x = dx / n; joy.y = dy / n; joy.forte = Math.hypot(dx, dy) > 1.3; $('base').firstElementChild.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; } else if (dedo && e.pointerId === dedo.id){ gira(e.clientX - dedo.x, e.clientY - dedo.y, .006); dedo.x = e.clientX; dedo.y = e.clientY; } });
const fimToque = e => { if (e.pointerId === joy.id){ joy.id = null; joy.x = joy.y = 0; joy.forte = false; $('base').firstElementChild.style.transform = ''; } if (dedo && dedo.id === e.pointerId) dedo = null; }; cv.addEventListener('pointerup', fimToque); cv.addEventListener('pointercancel', fimToque);
const BT = {tU: () => usa(), tQ: () => lancaSurpresa(), tJ: () => pulo(), tT: () => telaTime(), tP: () => pausa()};
$('toq').querySelectorAll('button').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); if (modo !== 'jogo' || P.travado) return; tb[b.id] = true; b.classList.add('on'); if (BT[b.id]) BT[b.id](); }); const s = () => { tb[b.id] = false; b.classList.remove('on'); }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, s); });
const lePad = fx.controle({usa: [0], pulo: [1], cap: [2], time: [3], pausa: [9], mapa: [8]}, (a, on) => {
  pad[a] = on; if (!on) return;
  if (modo === 'batalha'){ if (a === 'usa') pula(); if (a === 'pausa') pausa(); return; }
  if (modo !== 'jogo'){ const b = $('cx').querySelector('.primary'); if (b && (a === 'usa' || a === 'pausa')) b.click(); return; }
  if (P.travado) return;
  ({usa, pulo, cap: lancaSurpresa, time: () => telaTime(), pausa, mapa: pausa})[a]();
});
function eixos(dt){ let g = null; try { g = [...navigator.getGamepads()].find(q => q && q.connected); } catch(e){} const z = v => Math.abs(v || 0) < .18 ? 0 : v; pad.x = g ? z(g.axes[0]) : 0; pad.y = g ? z(g.axes[1]) : 0; if (g && (z(g.axes[2]) || z(g.axes[3]))) gira(z(g.axes[2]) * dt * 600, z(g.axes[3]) * dt * 400, .0045); }
function cheia(){ S.telaCheia.alternar(); ajusta(); }
S.telaCheia.on(() => ajusta());
function pulo(){ if (modo === 'jogo' && P.chao && !P.travado){ P.vy = 7.5; P.chao = false; S.sfx('jump', .5); } }

/* ---------- o que a tecla F faz agora ---------- */
let usoCache = null;
function alvoUso(){
  if (P.travado) return null;
  for (const w of sel) if (!w.morto && Math.hypot(w.x - P.x, w.z - P.z) < 4.5 + w.m.userData.k){ return J.time.length ? {t: `Batalhar com ${w.esp.n} Nv ${w.nv}`, f: () => batalhaSelvagem(w)} : {t: 'Você ainda não tem um mimo! Vá ao Laboratório'}; }
  for (const o of npcs){
    const d = Math.hypot(o.x - P.x, o.z - P.z);
    if (o.tipo === 'lumi' && d < 3.5) return {t: 'Falar com a Profª Lumi', f: () => telaLab()};
    if (o.tipo === 'morador' && d < 3.2) return {t: 'Conversar com ' + o.n, f: () => { S.toast(o.n + ': “' + pega(DICAS) + '”', 4200); S.sfx('chip'); }};
    if ((o.tipo === 'treinador' || o.tipo === 'guardiao') && d < (o.tipo === 'guardiao' ? 6 : 4.5)){
      if (!J.time.length) return {t: 'Primeiro pegue um mimo no Laboratório'};
      if (vencido(o)) return {t: o.n + ': “Que batalha! Amanhã tem revanche.”'};
      if (!vivos().length) return {t: 'Seus mimos estão cansados. Descanse na Fonte da vila'};
      return {t: (o.tipo === 'guardiao' ? 'Desafiar ' : 'Batalhar com ') + o.n, f: () => batalhaTreinador(o)};
    }
  }
  for (const p of W.PREDIOS){ if (!['loja', 'atelie', 'lab'].includes(p.id)) continue; if (Math.hypot(p.porta.x - P.x, p.porta.z - P.z) < 4){ return {t: 'Entrar: ' + p.nome, f: () => ({loja: telaLoja, atelie: () => telaVisual(false), lab: telaLab})[p.id]()}; } }
  if (Math.hypot(P.x - W.FONTE.x, P.z - W.FONTE.z) < 8.5) return {t: 'Descansar na Fonte do Carinho', f: fonte};
  for (const a of W.ARBUSTOS){ if (Math.hypot(a.x - P.x, a.z - P.z) < 3.3){ if (J.colhidos[a.i] === J.dia) return {t: 'Já colhido. Volta a dar frutinha amanhã'}; return {t: 'Colher ' + (a.fruta === 'maca' ? 'maçãs' : 'amoras-estrela'), f: () => colhe(a)}; } }
  return null;
}
function usa(){ if (modo !== 'jogo') return; const a = alvoUso(); if (a && a.f) a.f(); }
function colhe(a){
  const n = a.fruta === 'maca' ? 1 + ri(2) : 2 + ri(3); J.comida[a.fruta] += n; J.colhidos[a.i] = J.dia; a.m.visible = false;
  S.sfx('coin'); flutua(a.x, a.y + 2.5, a.z, '+' + n + ' ' + D.COMIDAS[a.fruta].n, '#ffe9f4', 16); brilhinhos(a.x, a.y + .8, a.z, 10, D.COMIDAS[a.fruta].cor); ganhaXpT(2);
}
function fonte(){
  for (const m of J.time.concat(J.caixa)){ m.hp = stat(m).hp; m.status = null; }
  S.sfx('power'); aviso('Fonte do Carinho', 'Seus mimos estão cheios de energia!'); for (let i = 0; i < 30; i++) solta(rnd(-3, 3), W.VILA_Y + rnd(2, 5), rnd(-3, 3), rnd(-1, 1), rnd(1, 3), rnd(-1, 1), rnd(.8, 1.5), rnd(.12, .25), pega(['#ff5a8a', '#ff9ad8', '#ffffff']));
  if (J.time.some(m => m.fome < 40)) setTimeout(() => S.toast('A fonte cura, mas não mata a fome. Dê comida pelo Time (T)', 3200), 1200);
  salva();
}

/* ---------- captura de surpresa (sem batalha) ---------- */
function alvoCaptura(){
  if (!J.time.length) return null;
  let m = null, md = 22; const fx2 = Math.sin(camYaw), fz2 = Math.cos(camYaw);
  for (const w of sel){ if (w.morto || !w.m.visible || w.preso) continue; const dx = w.x - P.x, dz = w.z - P.z, d = Math.hypot(dx, dz); if (d > md) continue; if ((dx * fx2 + dz * fz2) / (d || 1) < .55 && d > 4) continue; md = d; m = w; }
  return m;
}
function chanceCaptura(esp, hp, max, status, surpresa){
  const hpk = 1 - .72 * hp / max, sk = status === 'sono' ? 1.8 : status === 'para' ? 1.4 : 1;
  return Math.min(.97, esp.cap * hpk * capAtual().bonus * sk * (surpresa || 1) * 1.15);
}
async function lancaSurpresa(){
  if (modo !== 'jogo' || P.travado) return;
  const w = alvoCaptura();
  if (!w){ if (J.time.length) S.toast('Mire num mimo selvagem por perto para lançar a cápsula', 1800); return; }
  if (J.capsulas <= 0){ S.toast('Sem cápsulas! Compre mais na Loja Docinho', 2400); S.sfx('error'); return; }
  if (w.lend){ S.toast('Prismadon é forte demais para uma cápsula de surpresa. Batalhe!', 2600); return; }
  J.capsulas--; P.travado = true; w.preso = true;
  P.h = Math.atan2(w.x - P.x, w.z - P.z);
  const sup = w.dorme ? 2.3 : w.alerta < .3 ? 1.6 : 1, esp = w.esp, max = stat({e: esp.id, nv: w.nv, fome: 80}).hp;
  const ch = chanceCaptura(esp, max, max, null, sup * .9);
  const ok = await sequenciaCaptura({x: P.x, y: P.y + 1.6, z: P.z}, w.m, w.x, w.y, w.z, ch, true);
  if (ok){
    tiraSel(w); await recebeCapturado(esp.id, w.nv, w.brilho, true);
  } else {
    w.preso = false; w.dorme = false; w.alerta = 1;
    if (Math.random() < chanceFuga(esp, false)){ S.toast(esp.n + ' fugiu! Cápsula melhor = menos fugas', 2600); J.stats.fugiram++; w.est = 'foge'; w.t = 8; S.sfx('lose'); somePoof(w); }
    else { P.travado = false; batalhaSelvagem(w, true); return; }
  }
  P.travado = false; salva();
}
function chanceFuga(esp, dorme){ return capAtual().fuga * ({1: .9, 2: 1, 3: 1.5, 4: 1.1}[esp.r] || 1) * (dorme ? .3 : 1); }
async function somePoof(w){ await espera(.5); if (w.morto) return; estouro(w.x, w.y + .6, w.z, 14, ['#ffffff', '#e0e8ff']); tiraSel(w); }
/* cápsula voando, sugando o mimo, balançando e abrindo (ou não) */
async function sequenciaCaptura(de, modelo, x, y, z, chance, fora){
  const c = W.criaCapsula(capAtual()); c.position.set(de.x, de.y, de.z); cena.add(c);
  P.lanca = .01; S.sfx('whoosh');
  const alvoY = y + modelo.userData.alt * .55;
  await tw(.6, k => { P.lanca = k; c.position.set(mist(de.x, x, k), mist(de.y, alvoY, k) + Math.sin(k * PI) * 3, mist(de.z, z, k)); c.rotation.x = k * 12; });
  P.lanca = 0; S.sfx('flash');
  estouro(x, alvoY, z, 18, ['#ffffff', capAtual().cor, capAtual().cor2]);
  const esc0 = modelo.scale.x; await tw(.35, k => { modelo.scale.setScalar(esc0 * (1 - k)); });
  modelo.visible = false;
  const chY = chao(x, z) + .28; await tw(.35, k => { c.position.y = mist(alvoY, chY, k * k); c.rotation.x = 0; });
  S.sfx('thud');
  const sucesso = Math.random() < chance, n = sucesso ? 3 : chance > .45 ? 1 + ri(2) : ri(2);
  for (let i = 0; i < n; i++){ await espera(.35); S.sfx('tick'); await tw(.45, k => { c.rotation.z = Math.sin(k * TAU) * .55; }); }
  await espera(.35);
  if (sucesso){
    S.sfx('win'); fx.vibrar([40, 60, 40]); estouro(x, chY + .3, z, 40, ARCO, 1.4);
    flutua(x, chY + 1.6, z, 'Capturado!', '#ffe14a', 26); await espera(1); await tw(.3, k => c.scale.setScalar(1 - k)); cena.remove(c); modelo.scale.setScalar(esc0); return true;
  }
  S.sfx('break'); estouro(x, chY + .3, z, 16, ['#ffffff', capAtual().cor]); cena.remove(c);
  modelo.visible = true; await tw(.3, k => modelo.scale.setScalar(esc0 * k));
  flutua(x, chY + 1.8, z, 'Escapou!', '#ff9a9a', 22);
  return false;
}
async function recebeCapturado(e, nv, brilho, surpresa){
  const m = novoMimo(e, nv, {brilho, fome: 60, afeto: 5}); const novo = marcaCapturado(e);
  J.stats.capturas++; if (brilho) J.stats.brilhantes++;
  const r = D.ESP[e].r; ganhaXpT(30 + r * 25 + (novo ? 50 : 0) + (brilho ? 100 : 0)); ganhaMoedas(10 + r * 5);
  let onde; if (J.time.length < 6){ J.time.push(m); onde = 'Foi para o seu time!'; } else { J.caixa.push(m); onde = 'Seu time está cheio: foi para a Caixa do Laboratório.'; }
  if (B) await msg(onde + (novo ? ' Novo registro no Mimodex!' : ''), 1.4); else aviso(D.ESP[e].n + ' capturado!', (novo ? 'Novo no Mimodex! ' : '') + onde);
  poeCompanheiro();
  if (e === 'prismadon') J.lendario = true;
  placar(); salva();
}

/* =========================================================
   BATALHA
   ========================================================= */
let B = null;
const mult = s => s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
function batalhaSelvagem(w, alertado){
  if (!vivos().length){ S.toast('Seus mimos estão cansados. Descanse na Fonte da vila', 2600); return; }
  if (!J.capsulas && !alertado) S.toast('Você está sem cápsulas: dá para batalhar, mas não capturar', 2400);
  const ini = novoMimo(w.esp.id, w.nv, {brilho: w.brilho}); J.uid--; ini.uid = -1;
  if (w.dorme){ ini.status = 'sono'; ini.sono = 2 + ri(2); }
  iniciaBatalha({tipo: 'selvagem', ini: [ini], sel: w});
}
function batalhaTreinador(o){
  const gd = o.tipo === 'guardiao', reva = gd && J.insignias.includes(o.d.id);
  const time = o.d.time.map(([e, nv]) => { const m = novoMimo(e, nv + (reva ? 5 : 0), {fome: 100}); J.uid--; m.uid = -2; return m; });
  iniciaBatalha({tipo: gd ? 'guardiao' : 'treinador', ini: time, npc: o});
}
function iniciaBatalha(o){
  if (B) return;
  modo = 'batalha'; soltaMouse(); solta0(); P.travado = false;
  const alvo = o.sel || o.npc, arena = o.tipo === 'guardiao' ? W.ARENAS.find(q => q.id === o.npc.d.id) : null;
  let dx, dz, pIni, pEu;
  if (arena){
    dx = o.npc.x - arena.x; dz = o.npc.z - arena.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    pIni = {x: arena.x + dx * 3.4, z: arena.z + dz * 3.4}; pEu = {x: arena.x - dx * 3.4, z: arena.z - dz * 3.4};
  } else {
    dx = alvo.x - P.x; dz = alvo.z - P.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    pIni = o.npc ? {x: alvo.x - dx * 2.8, z: alvo.z - dz * 2.8} : {x: alvo.x, z: alvo.z};
    pEu = {x: pIni.x - dx * 6.8, z: pIni.z - dz * 6.8};
  }
  P.x = pEu.x - dx * 2.4; P.z = pEu.z - dz * 2.4; P.y = chao(P.x, P.z); P.h = Math.atan2(dx, dz); P.vy = 0; P.anda = 0;
  if (o.npc){ o.npc.m.rotation.y = Math.atan2(-dx, -dz); o.npc.olhando = true; }
  B = {tipo: o.tipo, ini: o.ini, ii: 0, eu: J.time.indexOf(vivos()[0]), mE: {atk: 0, def: 0, vel: 0}, mI: {atk: 0, def: 0, vel: 0}, sel: o.sel || null, npc: o.npc || null,
    dir: {x: dx, z: dz}, pEu, pIni, ocupado: true, fim: false, part: new Set(), mdlEu: null, mdlIni: null, offEu: 0, offIni: 0, trEu: 0, trIni: 0, forcado: false};
  B.lado = {x: -dz, z: dx}; // câmera à direita do seu mimo: ele fica à esquerda da tela, o rival à direita
  if (comp.m) comp.m.visible = false;
  for (const w of sel) if (w !== B.sel && Math.hypot(w.x - pIni.x, w.z - pIni.z) < 14){ w.m.visible = false; w.escondido = true; }
  for (const m of B.ini) marcaVisto(m.e);
  if (B.sel){ B.mdlIni = B.sel.m; B.sel.x = pIni.x; B.sel.z = pIni.z; B.sel.preso = false; }
  $('hud').hidden = true; $('bat').hidden = false; $('bAcoes').hidden = true; $('bSub').hidden = true; st.classList.add('embatalha');
  musica.parar(); musicaB.tocar(); camBat = 0;
  (async () => {
    if (B.tipo === 'selvagem'){ caixaIni(); await msg(`Um ${nomeE(B.ini[0].e)} selvagem${B.ini[0].brilho ? ' e brilhante' : ''} apareceu!`, 1.3); if (B.ini[0].status === 'sono') await msg('Ele está dormindo… é a hora perfeita para uma cápsula!', 1.2); }
    else { $('bIni').hidden = true; await msg(B.npc.d.fala ? `${B.npc.n}: “${B.npc.d.fala}”` : `${B.npc.n} quer batalhar!`, B.npc.d.fala ? 2.4 : 1.3); await soltaIni(); }
    await soltaEu();
    B.ocupado = false; mostraAcoes();
  })();
}
function posMimo(lado){ const p = lado ? B.pEu : B.pIni; return {x: p.x, y: chao(p.x, p.z), z: p.z}; }
async function soltaIni(){
  const m = B.ini[B.ii]; if (B.mdlIni && !B.sel) cena.remove(B.mdlIni);
  if (!B.sel){ B.mdlIni = W.criaMimo(espVis(m.e, m.brilho)); cena.add(B.mdlIni); }
  marcaVisto(m.e); caixaIni(); B.mI = {atk: 0, def: 0, vel: 0};
  const p = posMimo(false); B.mdlIni.position.set(p.x, p.y, p.z); B.mdlIni.rotation.y = Math.atan2(-B.dir.x, -B.dir.z);
  if (!B.sel){ await surge(B.mdlIni, p); await msg(`${B.npc.n} chamou ${nomeE(m.e)}!`, .9); }
}
async function soltaEu(){
  const m = J.time[B.eu]; if (B.mdlEu) cena.remove(B.mdlEu);
  B.mdlEu = W.criaMimo(espVis(m.e, m.brilho)); cena.add(B.mdlEu); B.part.add(m.uid); B.mE = {atk: 0, def: 0, vel: 0};
  const p = posMimo(true); B.mdlEu.position.set(p.x, p.y, p.z); B.mdlEu.rotation.y = Math.atan2(B.dir.x, B.dir.z);
  caixaEu(); P.lanca = .01; await tw(.3, k => P.lanca = k); P.lanca = 0;
  await surge(B.mdlEu, p); await msg(`Vai, ${nomeE(m.e)}!`, .8);
}
async function surge(mdl, p){
  const k0 = 1; mdl.scale.setScalar(.01); S.sfx('flash'); estouro(p.x, p.y + .6, p.z, 20, ARCO);
  await tw(.4, k => mdl.scale.setScalar(Math.max(.01, k0 * (k < .7 ? k / .7 * 1.15 : 1.15 - (k - .7) / .3 * .15))));
}
async function recolhe(mdl){ if (!mdl) return; const s0 = mdl.scale.x; S.sfx('whoosh', .5); const p = mdl.position; for (let i = 0; i < 8; i++) solta(p.x, p.y + .6, p.z, rnd(-1, 1), rnd(0, 2), rnd(-1, 1), .5, .12, '#ff6a8a'); await tw(.3, k => mdl.scale.setScalar(Math.max(.01, s0 * (1 - k)))); cena.remove(mdl); }
const msg = (t, s = 1.15) => { $('bMsg').textContent = t; return espera(s, true); };

/* caixas de vida */
function caixaIni(){
  const m = B.ini[B.ii], s = stat(m); $('bIni').hidden = false;
  $('bIniN').textContent = nomeE(m.e) + (m.brilho ? ' ✦' : ''); $('bIniNv').textContent = 'Nv ' + m.nv; $('bIniT').innerHTML = tiposHtml(m.e) + (J.capturados.includes(m.e) ? '<span class="ja" title="Você já tem">●</span>' : '');
  barra('bIniHp', m.hp / s.hp); $('bIniSt').textContent = m.status === 'sono' ? 'Dormindo' : m.status === 'para' ? 'Paralisado' : '';
  if (B.tipo !== 'selvagem') $('bIniBolas').innerHTML = B.ini.map((q, i) => `<i class="${q.hp <= 0 ? 'fora' : i === B.ii ? 'on' : ''}"></i>`).join(''); else $('bIniBolas').innerHTML = '';
}
function caixaEu(){
  const m = J.time[B.eu], s = stat(m);
  $('bEuN').textContent = nomeE(m.e) + (m.brilho ? ' ✦' : ''); $('bEuNv').textContent = 'Nv ' + m.nv; $('bEuT').innerHTML = tiposHtml(m.e);
  barra('bEuHp', m.hp / s.hp); $('bEuHpT').textContent = Math.ceil(m.hp) + '/' + s.hp;
  $('bEuXp').style.width = lim((m.xp - xpTotal(m.nv)) / (xpTotal(m.nv + 1) - xpTotal(m.nv)), 0, 1) * 100 + '%';
  $('bEuSt').textContent = (m.status === 'sono' ? 'Dormindo · ' : m.status === 'para' ? 'Paralisado · ' : '') + (m.fome < 25 ? 'Com fome!' : '');
  $('bEuImg').src = foto(m.e, m.brilho) || '';
}
function barra(id, k){ const b = $(id); k = lim(k, 0, 1); b.style.width = k * 100 + '%'; b.style.background = k > .5 ? '#5fe07a' : k > .2 ? '#ffd23f' : '#ff5a5a'; }

function mostraAcoes(){
  if (!B || B.fim) return;
  const m = J.time[B.eu], ini = B.ini[B.ii];
  $('bMsg').textContent = `O que ${nomeE(m.e)} vai fazer?`;
  $('bGolpes').innerHTML = golpes(m).map((id, i) => {
    const g = D.GOLPES[id], ef = g.p ? D.efetivo(g.t, D.ESP[ini.e].t) : 1, c = D.TIPOS[g.t].cor;
    return `<button class="gb" data-g="${id}" style="--c:${c}"><b>${g.n}</b><small>${D.TIPOS[g.t].nome}${g.p ? ' · ' + g.p : ' · ' + (g.d || 'efeito')}</small>${ef > 1 ? '<em class="sup">Super!</em>' : ef < 1 ? '<em class="fra">Fraco</em>' : ''}<kbd>${i + 1}</kbd></button>`;
  }).join('');
  $('bGolpes').querySelectorAll('button').forEach(b => b.onclick = () => turno({t: 'golpe', g: b.dataset.g}));
  const cap = $('bMais').querySelector('[data-a="cap"]');
  cap.disabled = B.tipo !== 'selvagem' || J.capsulas <= 0; cap.innerHTML = `Cápsula <small>×${J.capsulas}</small>`;
  $('bMais').querySelector('[data-a="fuga"]').disabled = B.tipo !== 'selvagem';
  $('bMais').querySelector('[data-a="troca"]').disabled = vivos().length < 2;
  $('bAcoes').hidden = false; $('bSub').hidden = true;
}
$('bMais').querySelectorAll('button').forEach(b => b.onclick = () => {
  if (!B || B.ocupado) return; const a = b.dataset.a;
  if (a === 'cap') turno({t: 'cap'}); else if (a === 'fuga') turno({t: 'fuga'}); else if (a === 'bag') subMochila(); else if (a === 'troca') subTroca(false);
});
$('bMsg').addEventListener('click', pula);
function fechaSub(){ $('bSub').hidden = true; $('bAcoes').hidden = false; }
function subMochila(){
  const l = [];
  for (const [id, it] of Object.entries(D.ITENS)) if (J.itens[id]) l.push(`<button class="btn" data-i="${id}"><span><b>${it.n}</b><small>${it.d}</small></span><em>×${J.itens[id]}</em></button>`);
  for (const [id, c] of Object.entries(D.COMIDAS)) if (J.comida[id]) l.push(`<button class="btn" data-c="${id}"><span><b>${c.n}</b><small>Cura ${Math.round(c.cura * 100)}% e mata a fome</small></span><em>×${J.comida[id]}</em></button>`);
  $('bSub').innerHTML = `<div class="sublista">${l.join('') || '<p>Sua mochila está vazia. A Loja Docinho vende poções e comidas.</p>'}</div><button class="btn" id="bVolta">Voltar</button>`;
  $('bSub').hidden = false; $('bAcoes').hidden = true; $('bVolta').onclick = fechaSub;
  $('bSub').querySelectorAll('[data-i],[data-c]').forEach(b => b.onclick = () => turno(b.dataset.i ? {t: 'item', i: b.dataset.i} : {t: 'comida', c: b.dataset.c}));
}
function subTroca(forcado){
  return new Promise(res => {
    B.forcado = forcado;
    $('bSub').innerHTML = `<p class="subt">${forcado ? 'Escolha quem entra agora' : 'Trocar de mimo'}</p><div class="sublista">${J.time.map((m, i) => { const s = stat(m); return `<button class="btn" data-t="${i}" ${m.hp <= 0 || i === B.eu ? 'disabled' : ''}>${img(foto(m.e, m.brilho), 'mini')}<span><b>${nomeE(m.e)} · Nv ${m.nv}</b><small>${m.hp <= 0 ? 'Cansado' : Math.ceil(m.hp) + '/' + s.hp + ' de vida'}${m.fome < 25 ? ' · com fome' : ''}</small></span></button>`; }).join('')}</div>${forcado ? '' : '<button class="btn" id="bVolta">Voltar</button>'}`;
    $('bSub').hidden = false; $('bAcoes').hidden = true;
    if (!forcado) $('bVolta').onclick = fechaSub;
    $('bSub').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { if (forcado){ $('bSub').hidden = true; B.forcado = false; res(+b.dataset.t); } else turno({t: 'troca', i: +b.dataset.t}); });
  });
}

/* um turno completo */
async function turno(a){
  if (!B || B.ocupado) return; B.ocupado = true; $('bAcoes').hidden = true; $('bSub').hidden = true;
  const eu = J.time[B.eu], ini = B.ini[B.ii], gIni = iaEscolhe(ini, eu);
  if (a.t === 'golpe'){
    const ve = stat(eu).vel * mult(B.mE.vel) * (eu.status === 'para' ? .5 : 1), vi = stat(ini).vel * mult(B.mI.vel) * (ini.status === 'para' ? .5 : 1);
    const euPrimeiro = ve > vi || (ve === vi && Math.random() < .5);
    for (const lado of euPrimeiro ? [true, false] : [false, true]){
      if (!B || B.fim) return;
      const at = lado ? J.time[B.eu] : B.ini[B.ii]; if (at.hp <= 0) continue;
      if (lado && at !== eu) continue; if (!lado && at !== ini) continue;
      await executa(lado, lado ? a.g : gIni);
      if (await checaDesmaio()) break;
    }
  } else {
    const r = await acaoEspecial(a); if (!B || B.fim || r === 'fim') return;
    if (r !== 'sem-turno'){ await executa(false, gIni); await checaDesmaio(); }
  }
  if (!B || B.fim) return;
  B.ocupado = false; mostraAcoes();
}
async function acaoEspecial(a){
  const eu = J.time[B.eu];
  if (a.t === 'item' || a.t === 'comida'){
    const s = stat(eu);
    if (a.t === 'item'){
      const it = D.ITENS[a.i]; J.itens[a.i]--;
      if (it.acorda){ eu.status = null; await msg(`${nomeE(eu.e)} tomou ${it.n} e ficou bem acordado!`); }
      else { eu.hp = Math.min(s.hp, eu.hp + s.hp * it.cura); coracoes(B.mdlEu); S.sfx('chip'); caixaEu(); await msg(`${nomeE(eu.e)} recuperou vida com ${it.n}!`); }
    } else {
      const c = D.COMIDAS[a.c]; J.comida[a.c]--; eu.fome = Math.min(100, eu.fome + c.f); eu.afeto = Math.min(100, eu.afeto + Math.ceil(c.af / 2)); eu.hp = Math.min(s.hp, eu.hp + s.hp * c.cura);
      coracoes(B.mdlEu); S.sfx('chip'); caixaEu(); await msg(`${nomeE(eu.e)} comeu ${c.n} e adorou!`);
    }
    return;
  }
  if (a.t === 'troca'){
    await recolhe(B.mdlEu); B.mdlEu = null; await msg(`Volta, ${nomeE(eu.e)}!`, .6); B.eu = a.i; await soltaEu(); return;
  }
  if (a.t === 'fuga'){
    const ini = B.ini[B.ii], k = .55 + (stat(eu).vel - stat(ini).vel) / 120;
    if (Math.random() < lim(k, .35, .95)){ S.sfx('whoosh'); await msg('Você fugiu em segurança!', 1); await termina('fuga'); return 'fim'; }
    await msg('Não deu para fugir!', 1); return;
  }
  if (a.t === 'cap'){
    if (J.capsulas <= 0) return 'sem-turno';
    const ini = B.ini[B.ii], esp = D.ESP[ini.e]; J.capsulas--;
    const ch = chanceCaptura(esp, ini.hp, stat(ini).hp, ini.status, 1);
    await msg(`Você lançou a ${capAtual().n}!`, .5);
    const p = posMimo(false), ok = await sequenciaCaptura({x: P.x, y: P.y + 1.6, z: P.z}, B.mdlIni, p.x, p.y, p.z, ch, false);
    if (ok){ await msg(`Eba! ${esp.n} foi capturado!`, 1.2); if (B.sel){ tiraSel(B.sel); } B.mdlIni = null; await recebeCapturado(ini.e, ini.nv, ini.brilho, false); await termina('captura'); return 'fim'; }
    await msg(pega(['Ah, não! Escapou!', 'Quase! Ele saiu da cápsula!', 'Puxa, foi por pouco!']), 1);
    if (Math.random() < chanceFuga(esp, ini.status === 'sono')){
      J.stats.fugiram++; S.sfx('lose');
      const m = B.mdlIni; B.saltando = true; await tw(.5, k => { m.position.y = p.y + Math.sin(k * PI) * 2; }); B.saltando = false;
      estouro(m.position.x, m.position.y + .6, m.position.z, 16, ['#ffffff', '#e0e8ff']);
      await msg(`${esp.n} fugiu!`, 1.2); if (B.sel) tiraSel(B.sel); B.mdlIni = null; await termina('fugiu'); return 'fim';
    }
    return;
  }
}
function iaEscolhe(ini, eu){
  const l = golpes(ini), s = stat(ini), ws = l.map(id => {
    const g = D.GOLPES[id];
    if (g.e && g.e.cura) return ini.hp < s.hp * .4 ? 60 : 2;
    if (!g.p) return (g.e && g.e.sono && eu.status) ? 1 : 14;
    return g.p * D.efetivo(g.t, D.ESP[eu.e].t) * (D.ESP[ini.e].t.includes(g.t) ? 1.3 : 1) * (g.a / 100);
  });
  let u = Math.random() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++){ u -= ws[i]; if (u <= 0) return l[i]; } return l[0];
}
async function executa(lado, gid){
  const at = lado ? J.time[B.eu] : B.ini[B.ii], df = lado ? B.ini[B.ii] : J.time[B.eu];
  const mA = lado ? B.mE : B.mI, mD = lado ? B.mI : B.mE, mdlA = lado ? B.mdlEu : B.mdlIni, mdlD = lado ? B.mdlIni : B.mdlEu;
  const nA = lado ? nomeE(at.e) : nome(at), nD = lado ? nome(df) : nomeE(df.e);
  if (at.status === 'sono'){ at.sono = (at.sono || 1) - 1; if (at.sono <= 0){ at.status = null; lado ? caixaEu() : caixaIni(); await msg(`${nA} acordou!`, .9); } else { flutua(mdlA.position.x, mdlA.position.y + mdlA.userData.alt + .4, mdlA.position.z, 'zZz', '#c8d8ff', 20); await msg(`${nA} está dormindo…`, .9); return; } }
  if (at.status === 'para' && Math.random() < .25){ estouro(mdlA.position.x, mdlA.position.y + .6, mdlA.position.z, 10, ['#ffe14a', '#ffffff']); await msg(`${nA} está paralisado e não conseguiu se mexer!`, 1); return; }
  const g = D.GOLPES[gid], cor = D.TIPOS[g.t].cor;
  await msg(`${nA} usou ${g.n}!`, .55);
  if (Math.random() * 100 > g.a){ await investida(lado, .5); flutua(mdlD.position.x, mdlD.position.y + mdlD.userData.alt + .5, mdlD.position.z, 'Errou!', '#ffffff', 20); await msg('Errou!', .8); return; }
  if (g.p){
    await investida(lado, 1, g.t);
    const sa = stat(at), sd = stat(df), A = sa.atk * mult(mA.atk), Df = sd.def * mult(mD.def);
    const ef = D.efetivo(g.t, D.ESP[df.e].t), stab = D.ESP[at.e].t.includes(g.t) ? 1.3 : 1, crit = Math.random() < .0625 ? 1.5 : 1;
    const dano = Math.max(1, Math.floor((((2 * at.nv / 5 + 2) * g.p * A / Df) / 50 + 2) * stab * ef * crit * rnd(.85, 1)));
    df.hp = Math.max(0, df.hp - dano);
    const p = mdlD.position, y = p.y + mdlD.userData.alt * .6; estouro(p.x, y, p.z, ef > 1 ? 34 : 18, [cor, '#ffffff', cor], ef > 1 ? 1.4 : 1);
    flutua(p.x, y + 1, p.z, '-' + dano, ef > 1 ? '#ffe14a' : '#ffffff', ef > 1 ? 30 : 22); S.sfx(ef > 1 ? 'stomp' : 'hit'); if (!lado){ fx.vibrar(ef > 1 ? 60 : 25); treme = ef > 1 ? .35 : .15; }
    piscar(mdlD); lado ? caixaIni() : caixaEu();
    await espera(.45);
    if (crit > 1) await msg('Golpe crítico!', .8);
    if (ef > 1) await msg('É super eficaz!', .9); else if (ef < 1) await msg('Não foi muito eficaz…', .9);
  } else { await brilhoGolpe(mdlA, cor); }
  const e = g.e; if (!e) return;
  if (e.cura){ const s = stat(at); const v = Math.round(s.hp * e.cura); at.hp = Math.min(s.hp, at.hp + v); coracoes(mdlA); S.sfx('chip'); lado ? caixaEu() : caixaIni(); await msg(`${nA} recuperou vida!`, .9); }
  if ((e.sono || e.para) && df.hp > 0 && !df.status){
    if (e.sono && Math.random() < e.sono){ df.status = 'sono'; df.sono = 1 + ri(3); lado ? caixaIni() : caixaEu(); await msg(`${nD} caiu no sono!`, .9); }
    else if (e.para && Math.random() < e.para){ df.status = 'para'; lado ? caixaIni() : caixaEu(); await msg(`${nD} ficou paralisado!`, .9); }
    else if (!g.p) await msg('Não funcionou…', .8);
  }
  if (e.eu || e.alvo){
    if (e.chance && Math.random() > e.chance) return;
    const quem = e.eu ? mA : mD, nq = e.eu ? nA : nD, k = e.eu || e.alvo; if (e.alvo && df.hp <= 0) return;
    const nome2 = {atk: 'ataque', def: 'defesa', vel: 'velocidade'}[k];
    if (Math.abs(quem[k] + e.v) > 3){ await msg(`A ${nome2} de ${nq} não muda mais!`, .8); return; }
    quem[k] += e.v; await msg(`A ${nome2} de ${nq} ${e.v > 0 ? 'aumentou' : 'diminuiu'}!`, .9);
  }
}
async function investida(lado, k, tipo){
  const prop = lado ? 'offEu' : 'offIni'; S.sfx('whoosh', .35);
  await tw(.16 * k + .06, q => B[prop] = Math.sin(q * PI / 2) * 2.6 * k);
  if (tipo){ const m = lado ? B.mdlIni : B.mdlEu; if (m){ const p = m.position; for (let i = 0; i < 10; i++) solta(p.x, p.y + .6, p.z, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), .5, .15, D.TIPOS[tipo].cor, 6); } }
  await tw(.22, q => B[prop] = (1 - q) * 2.6 * k);
}
function piscar(m){ if (!m) return; let n = 0; const id = setInterval(() => { m.visible = !m.visible; if (++n >= 6){ clearInterval(id); m.visible = true; } }, 70); if (B){ const prop = m === B.mdlEu ? 'trEu' : 'trIni'; B[prop] = .4; } }
async function brilhoGolpe(m, cor){ if (!m) return; S.sfx('zap', .5); const p = m.position; for (let i = 0; i < 18; i++){ const a = i / 18 * TAU; solta(p.x + Math.cos(a) * .9, p.y + .2, p.z + Math.sin(a) * .9, 0, rnd(2, 4), 0, rnd(.5, .9), .12, cor); } await espera(.5); }
function coracoes(m){ if (!m) return; const p = m.position; for (let i = 0; i < 6; i++) setTimeout(() => flutua(p.x + rnd(-.6, .6), p.y + m.userData.alt + rnd(0, .5), p.z + rnd(-.6, .6), '♥', pega(['#ff5a8a', '#ff9ad8', '#ff7aa8']), 22), i * 90); }

async function checaDesmaio(){
  const ini = B.ini[B.ii], eu = J.time[B.eu];
  if (ini.hp <= 0){
    const m = B.mdlIni; S.sfx('drain'); await tw(.5, k => { m.rotation.z = k * PI / 2; m.scale.setScalar(Math.max(.01, m.userData.k ? 1 - k * .3 : 1)); });
    estouro(m.position.x, m.position.y + .5, m.position.z, 16, ['#ffffff', '#e8e0ff']);
    await msg(`${nome(ini)} desmaiou!`, 1);
    if (B.sel){ tiraSel(B.sel); B.mdlIni = null; } else { cena.remove(m); B.mdlIni = null; }
    await xpVitoria(ini);
    if (B.ii < B.ini.length - 1){ B.ii++; await soltaIni(); return true; }
    await termina('vitoria'); return true;
  }
  if (eu.hp <= 0){
    S.sfx('lose'); await tw(.5, k => { B.mdlEu.rotation.z = k * PI / 2; });
    await msg(`${nomeE(eu.e)} está cansado demais para continuar!`, 1.1); await recolhe(B.mdlEu); B.mdlEu = null;
    if (vivos().length){ $('bMsg').textContent = 'Quem vai entrar?'; B.eu = await subTroca(true); await soltaEu(); return true; }
    await termina('derrota'); return true;
  }
  return false;
}
async function xpVitoria(ini){
  const base = D.ESP[ini.e].b.reduce((a, b) => a + b, 0) / 4, tr = B.tipo !== 'selvagem' ? 1.5 : 1;
  for (const m of J.time){
    if (m.hp <= 0) continue; const ativo = m === J.time[B.eu]; if (!ativo && !B.part.has(m.uid) && J.time.indexOf(m) > 2) continue;
    let g = Math.round(base * ini.nv / 6 * tr * (ativo ? 1 : .4) * (m.fome < 25 ? .5 : 1)); if (!g) continue;
    const g0 = golpes(m); m.xp += g; if (ativo) await msg(`${nomeE(m.e)} ganhou ${g} de experiência!${m.fome < 25 ? ' (com fome, aprende menos)' : ''}`, .9);
    while (m.nv < 60 && m.xp >= xpTotal(m.nv + 1)){
      const hp0 = stat(m).hp; m.nv++; m.hp += stat(m).hp - hp0; S.sfx('oneup');
      if (ativo){ caixaEu(); brilhinhos(B.mdlEu.position.x, B.mdlEu.position.y, B.mdlEu.position.z, 14); }
      await msg(`${nomeE(m.e)} subiu para o nível ${m.nv}!`, 1);
      const nov = golpes(m).filter(x => !g0.includes(x)); for (const x of nov){ await msg(`${nomeE(m.e)} aprendeu ${D.GOLPES[x].n}!`, 1); g0.push(x); }
    }
    if (ativo) caixaEu();
  }
}
async function termina(res){
  if (!B) return; B.fim = true; $('bAcoes').hidden = true; $('bSub').hidden = true;
  const b = B;
  if (res === 'vitoria'){
    J.stats.vitorias++;
    if (b.tipo === 'selvagem'){ const nv = b.ini[0].nv; ganhaMoedas(6 + nv); ganhaXpT(8 + nv); for (const m of J.time) if (b.part.has(m.uid)) m.afeto = Math.min(100, m.afeto + 1); await msg(`Vitória! Você achou ${6 + nv} moedas.`, 1); }
    else {
      const nv = Math.max(...b.ini.map(m => m.nv)), gd = b.tipo === 'guardiao', pr = gd ? 300 + nv * 20 : 40 + nv * 8;
      ganhaMoedas(pr); ganhaXpT(gd ? 260 : 40 + nv * 3);
      if (gd){ J.vencidos['g:' + b.npc.d.id] = J.dia; } else J.vencidos['t:' + b.npc.idx] = J.dia;
      for (const m of J.time) if (b.part.has(m.uid)) m.afeto = Math.min(100, m.afeto + 3);
      await msg(`Você venceu ${b.npc.n}! Ganhou ${pr} moedas.`, 1.6);
      if (gd && !J.insignias.includes(b.npc.d.id)){
        J.insignias.push(b.npc.d.id); S.sfx('win'); fx.vibrar([60, 60, 140]);
        await msg(`${b.npc.n} te entregou a ${b.npc.d.ins}!`, 2);
        if (J.insignias.length === 4) await msg('Quatro insígnias! Um brilho de arco-íris apareceu no topo dos Montes Nevados…', 2.6);
      }
    }
  }
  if (res === 'derrota'){
    await msg('Todos os seus mimos estão cansados… Você correu de volta para a vila.', 2.2);
  }
  for (const m of J.time){ m.status = null; if (b.part.has(m.uid)) m.fome = Math.max(0, m.fome - 3); }
  if (b.mdlEu) await recolhe(b.mdlEu);
  if (b.mdlIni && !b.sel) cena.remove(b.mdlIni);
  if (b.npc) b.npc.olhando = false;
  if (b.sel && !b.sel.morto){ b.sel.est = res === 'fuga' ? 'foge' : 'olha'; b.sel.t = 5; b.sel.alerta = 1; if (res === 'fuga') b.sel.timido = true; }
  for (const w of sel) if (w.escondido){ w.escondido = false; w.m.visible = true; }
  B = null; $('bat').hidden = true; $('hud').hidden = false; st.classList.remove('embatalha'); musicaB.parar(); musica.tocar();
  if (res === 'derrota'){
    for (const m of J.time) m.hp = stat(m).hp; const perde = Math.floor(J.moedas * .1); J.moedas -= perde;
    P.x = 0; P.z = 12; P.y = chao(P.x, P.z); comp.x = P.x; comp.z = P.z + 2;
    aviso('De volta à vila', `A fonte curou seus mimos${perde ? ` · você deixou cair ${perde} moedas` : ''}`, true);
  }
  if (comp.m) comp.m.visible = true; poeCompanheiro();
  modo = 'jogo'; salva(); placar();
  await checaEvolucoes();
  if (J.lendario && !J.fim) fimJogo();
  if (modo === 'jogo') prendeMouse();
}

/* ---------- evolução ---------- */
const avisouAfeto = new Set();
function podeEvoluir(m){ const e = D.ESP[m.e]; return !!(e.evo && m.nv >= e.evo[0] && m.afeto >= (e.antes ? 65 : 40)); }
function precisaCarinho(m){ const e = D.ESP[m.e]; return !!(e.evo && m.nv >= e.evo[0] && !podeEvoluir(m)); }
async function checaEvolucoes(){
  for (const m of J.time){
    if (podeEvoluir(m)) await evolui(m);
    else if (precisaCarinho(m) && !avisouAfeto.has(m.uid)){ avisouAfeto.add(m.uid); S.toast(`${nomeE(m.e)} quer evoluir, mas precisa de mais carinho! Dê comida pelo Time (T)`, 4200); }
  }
}
function evolui(m){
  return new Promise(res => {
    const de = m.e, para = D.ESP[de].evo[1];
    modo = 'tela'; telaAtual = 'evo'; podeFechar = false;
    tela(`<div class="eyebrow">O quê?!</div><h2>${nomeE(de)} está evoluindo!</h2><div class="evo"><div class="ev a">${img(foto(de, m.brilho))}</div><div class="ev b">${img(foto(para, m.brilho))}</div></div><p id="evT">Que brilho lindo…</p><div class="row"><button class="btn primary" id="evOk" hidden>Que incrível!</button></div>`);
    S.sfx('power'); musica.parar();
    setTimeout(() => {
      const hp0 = stat(m).hp; m.e = para; m.hp += stat(m).hp - hp0; const novo = marcaCapturado(para);
      ganhaXpT(60 + (novo ? 40 : 0)); S.sfx('win'); fx.vibrar([50, 50, 120]);
      $('evT').textContent = `${nomeE(de)} evoluiu para ${nomeE(para)}!${novo ? ' Novo registro no Mimodex.' : ''}`; $('evOk').hidden = false; podeFechar = true;
      $('evOk').onclick = () => { musica.tocar(); poeCompanheiro(); placar(); salva(); volta(); res(); };
      const p = comp.m ? comp.m.position : P; for (let i = 0; i < 40; i++) solta(p.x + rnd(-1, 1), p.y + rnd(0, 2), p.z + rnd(-1, 1), rnd(-2, 2), rnd(1, 4), rnd(-2, 2), rnd(.8, 1.6), rnd(.1, .2), pega(ARCO));
    }, 3200);
  });
}

/* =========================================================
   TELAS
   ========================================================= */
const ov = $('ov'), cx = $('cx');
let modo = 'menu', iniciado = false, hora = J.hora, tempo = 0, camYaw = J.h, camPit = .24, zoom = 1, treme = 0, avT = 0, telaAtual = '', podeFechar = true, camBat = 0;
S.progresso(K + 'jogo', {jogando: () => iniciado, pausar: () => pausa(), salvar: () => salva()});
function tela(h, largo){ cx.className = 'result' + (largo ? ' largo' : ''); cx.innerHTML = h; ov.hidden = false; soltaMouse(); solta0(); st.classList.remove('jogando'); }
function abre(nomeTela){ if (modo === 'batalha') return false; modo = 'tela'; telaAtual = nomeTela; podeFechar = true; return true; }
function volta(){
  ov.hidden = true; telaAtual = '';
  if (B){ modo = 'batalha'; $('bat').hidden = false; return; }
  modo = 'jogo'; st.classList.add('jogando'); $('hud').hidden = false; poeCompanheiro(); prendeMouse();
}
function menu(){
  modo = 'menu';
  tela(`<div class="eyebrow">Mundo aberto</div><h2>Vale dos Mimos</h2><p>Explore um vale cheio de cores, encontre mimos fofinhos, capture, alimente, evolua e batalhe com eles. Melhore as suas cápsulas e vença os quatro guardiões!</p><div class="row"><button class="btn primary" id="go">${temSalvo ? 'Continuar' : 'Começar'}</button>${temSalvo ? '<button class="btn" id="novo">Novo jogo</button>' : ''}</div>`);
  $('go').onclick = () => { S.unlock(); if (temSalvo) comeca(); else telaVisual(true); };
  if (temSalvo){ let c = 0; $('novo').onclick = () => { if (!c++){ $('novo').textContent = 'Apagar tudo? Clique de novo'; return; } S.store.set(K + 'jogo', null); location.reload(); }; }
}
function comeca(){
  limpaVitrine(); S.unlock(); iniciado = true; musica.tocar(); if (window.innerWidth < 900 || toque){ S.telaCheia.alternar(true); ajusta(); }
  poeJogador(); poeCompanheiro(); volta(); salva();
  if (!J.time.length) aviso('Bem-vindo ao Vale!', 'Fale com a Profª Lumi na porta do Laboratório');
}
function pausa(){
  if (modo !== 'jogo' && modo !== 'batalha') return; const eraB = modo === 'batalha'; modo = 'pausa'; telaAtual = 'pausa'; podeFechar = true; salva();
  if (eraB) $('bat').hidden = true;
  const ob = objetivo();
  tela(`<div class="eyebrow">Pausa · dia ${J.dia + 1}</div><h2>Mapa do Vale</h2><canvas id="mapa" width="600" height="600"></canvas>
    <div class="legenda"><span><i style="background:#fff"></i>Você</span><span><i style="background:#ffd23f"></i>Objetivo</span><span><i style="background:#ff6fb8"></i>Vila</span><span><i style="background:#ff5a5a"></i>Treinador</span><span><i style="background:#7a5aff"></i>Guardião</span></div>
    <p class="obj"><b>Objetivo:</b> ${ob.t}</p>
    <div class="row">${eraB ? '' : '<button class="btn" id="pTime">Time</button><button class="btn" id="pBag">Mochila</button><button class="btn" id="pDex">Mimodex</button>'}<button class="btn" id="tc">Tela cheia</button><button class="btn primary" id="vol">Voltar</button></div>`, true);
  desenhaMapa($('mapa'));
  $('vol').onclick = volta; $('tc').onclick = () => { cheia(); volta(); };
  if (!eraB){ $('pTime').onclick = () => { modo = 'jogo'; telaTime(); }; $('pBag').onclick = () => { modo = 'jogo'; telaMochila(); }; $('pDex').onclick = () => { modo = 'jogo'; telaDex(); }; }
}
function fimJogo(){
  if (!abre('fim')) return; J.fim = true;
  tela(`<div class="eyebrow">Lenda do Vale</div><h2>Prismadon é seu amigo!</h2>${img(foto('prismadon'), 'grande')}<p>Você conquistou as quatro insígnias e fez amizade com o dragão do arco-íris. O vale continua cheio de mimos para encontrar: complete o Mimodex (${J.capturados.length}/${D.ESPECIES.length})!</p><div class="row"><button class="btn primary" id="vol">Continuar explorando</button></div>`);
  $('vol').onclick = volta; S.sfx('win'); fx.vibrar([60, 60, 140]);
}
function aviso(t, s, mal){ const a = $('aviso'); a.className = 'on' + (mal ? ' mal' : ''); a.children[0].textContent = t; a.children[1].textContent = s || ''; avT = 3.6; }

/* ---------- criação do personagem e ateliê ---------- */
const COR_DE = {chapeu: 'cChapeu', blusa: 'cBlusa', calca: 'cCalca', sapato: 'cSapato', mochila: 'cMochila'};
function telaVisual(criando){
  if (!criando && !abre('atelie')) return; if (criando){ modo = 'tela'; telaAtual = 'criar'; podeFechar = false; }
  const v = J.vis, abas = [['corpo', 'Rosto e cabelo'], ['chapeu', 'Cabeça'], ['blusa', 'Blusa'], ['calca', 'Pernas'], ['sapato', 'Pés'], ['mochila', 'Costas']];
  let aba = 'corpo';
  const tem = (cat, o) => o[2] === 0 || J.compradas.includes(cat + ':' + o[0]);
  const cores = (lista, k) => `<div class="cores">${lista.map(c => `<button class="cor${v[k] === c ? ' on' : ''}" data-k="${k}" data-v="${c}" style="background:${c}" aria-label="cor"></button>`).join('')}</div>`;
  function chips(cat, op){
    return `<div class="chips">${op.map(o => { const meu = tem(cat, o), trava = J.nivel < o[3]; return `<button class="btn chip${v[cat] === o[0] ? ' on' : ''}" data-cat="${cat}" data-id="${o[0]}" ${(criando && !meu) || trava ? 'disabled' : ''}>${o[1]}${meu ? '' : trava ? ` <em>Nv ${o[3]}</em>` : ` <em>${o[2]}</em>`}</button>`; }).join('')}</div>`;
  }
  function desenha(){
    const rolagem = ov.scrollTop;
    let corpo;
    if (aba === 'corpo') corpo = `<p class="lbl">Pele</p>${cores(D.PELE, 'pele')}<p class="lbl">Olhos</p>${cores(D.OLHOS, 'olhos')}<p class="lbl">Cabelo</p>${chips('cabelo', D.CABELOS.map(([id, n]) => [id, n, 0, 1]))}<p class="lbl">Cor do cabelo</p>${cores(D.CABELO_COR, 'cCabelo')}`;
    else { const R = D.ROUPAS[aba]; corpo = `<p class="lbl">${R.nome}</p>${chips(aba, R.op)}<p class="lbl">Cor</p>${cores(D.CORES_ROUPA, COR_DE[aba])}`; }
    tela(`<div class="eyebrow">${criando ? 'Novo treinador' : 'Ateliê Estrela · ' + num(J.moedas) + ' moedas'}</div><h2>${criando ? 'Crie seu personagem' : 'Troque o visual'}</h2>
      <div class="vis"><div class="avbox">${img(fotoAv(v), 'avatar')}</div><div class="opc">
      ${criando ? `<label class="lbl" for="nm">Seu nome</label><input id="nm" maxlength="14" value="${(J.nome || '').replace(/"/g, '')}" placeholder="Seu nome" autocomplete="off">` : ''}
      <div class="abas">${abas.map(([id, n]) => `<button class="btn${aba === id ? ' on' : ''}" data-aba="${id}">${n}</button>`).join('')}</div>${corpo}
      ${criando ? '<p class="nota">Mais roupas no Ateliê Estrela da vila, conforme você sobe de nível.</p>' : ''}</div></div>
      <div class="row"><button class="btn primary" id="ok">${criando ? 'Começar a aventura' : 'Pronto'}</button></div>`, true);
    ov.scrollTop = rolagem;
    cx.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { aba = b.dataset.aba; desenha(); });
    cx.querySelectorAll('.cor').forEach(b => b.onclick = () => { v[b.dataset.k] = b.dataset.v; S.sfx('tick'); desenha(); });
    cx.querySelectorAll('.chip').forEach(b => b.onclick = () => {
      const cat = b.dataset.cat, id = b.dataset.id;
      if (cat !== 'cabelo'){ const o = D.ROUPAS[cat].op.find(q => q[0] === id); if (!tem(cat, o)){ if (J.moedas < o[2]){ S.toast('Moedas insuficientes', 1600); S.sfx('error'); return; } J.moedas -= o[2]; J.compradas.push(cat + ':' + id); S.sfx('coin'); S.toast(o[1] + ' comprado!', 1500); } }
      v[cat] = id; S.sfx('tick'); desenha();
    });
    const nm = $('nm'); if (nm) nm.oninput = () => { J.nome = nm.value.replace(/[<>]/g, '').trim().slice(0, 14); };
    $('ok').onclick = () => {
      if (criando){ J.nome = J.nome || 'Treinador'; J.criado = true; J.capsulas = 0; ov.hidden = true; comeca(); return; }
      poeJogador(); salva(); volta();
    };
  }
  desenha();
}

/* ---------- laboratório: inicial, cápsulas, caixa e prêmios ---------- */
const PREMIOS = [[5, 250, 'doce'], [10, 500, 'doce'], [15, 900, 'bolo'], [20, 1400, 'doce'], [25, 2000, 'doce'], [30, 3000, 'doce']];
function telaLab(aba){
  if (!abre('lab')) return;
  if (!J.time.length && !J.caixa.length){
    tela(`<div class="eyebrow">Laboratório</div><h2>Olá, ${J.nome}!</h2><p>Eu sou a Profª Lumi. Todo treinador começa com um mimo parceiro. Escolha o seu, cuide bem dele e ele vai crescer com você!</p>
      <div class="iniciais">${D.INICIAIS.map(e => `<button class="ini" data-e="${e}">${img(foto(e), 'grande')}<b>${nomeE(e)}</b>${tiposHtml(e)}<small>${D.ESP[e].d}</small></button>`).join('')}</div>`, true);
    cx.querySelectorAll('.ini').forEach(b => b.onclick = () => {
      const e = b.dataset.e, m = novoMimo(e, 5, {fome: 90, afeto: 25}); J.time.push(m); marcaCapturado(e);
      J.capsulas += 10; J.comida.amora += 5; J.itens.pocao += 3; S.sfx('win');
      tela(`<div class="eyebrow">Seu parceiro</div><h2>${nomeE(e)} escolheu você!</h2>${img(foto(e), 'grande')}<p>Tome também <b>10 cápsulas</b>, <b>5 amoras</b> e <b>3 poções</b>. Mimos selvagens vivem fora da vila: chegue perto e aperte <b>F</b> para batalhar. Deixe-os fraquinhos e lance a cápsula. Mimo distraído ou dormindo é mais fácil!</p><div class="row"><button class="btn primary" id="vol">Partiu!</button></div>`);
      $('vol').onclick = () => { volta(); aviso('Capture seu primeiro mimo!', 'Eles vivem fora da cerca da vila'); }; poeCompanheiro(); salva(); placar();
    });
    return;
  }
  aba = aba || 'caps';
  const prox = D.CAPSULAS[J.capNivel + 1], c = capAtual();
  let corpo = '';
  if (aba === 'caps'){
    corpo = `<div class="capsulas">${D.CAPSULAS.map((q, i) => `<div class="capc${i === J.capNivel ? ' on' : ''}${i < J.capNivel ? ' feita' : ''}"><i style="background:linear-gradient(180deg,${q.cor} 50%,${q.cor2} 50%)"></i><b>${q.n}</b><small>Captura ×${q.bonus.toFixed(1)} · fuga ${Math.round(q.fuga * 100)}%</small><small>${i <= J.capNivel ? (i === J.capNivel ? 'Em uso' : 'Superada') : `Nv ${q.nivel} · ${num(q.custo)} moedas`}</small></div>`).join('')}</div>
      <p>Suas cápsulas: <b>${c.n}</b>. Quanto melhor a cápsula, maior a chance de captura e menor o risco de o mimo fugir de vez depois de escapar.</p>
      ${prox ? `<div class="row"><button class="btn primary" id="up" ${J.nivel < prox.nivel || J.moedas < prox.custo ? 'disabled' : ''}>Melhorar para ${prox.n} · ${num(prox.custo)}</button></div>${J.nivel < prox.nivel ? `<p class="nota">Precisa de nível de treinador ${prox.nivel} (você está no ${J.nivel}). Ganhe experiência capturando, batalhando e explorando.</p>` : ''}` : '<p class="nota">Você já tem a melhor cápsula do vale!</p>'}`;
  } else if (aba === 'caixa'){
    const card = (m, onde, i) => `<button class="mc" data-o="${onde}" data-i="${i}">${img(foto(m.e, m.brilho), 'mini')}<span><b>${nomeE(m.e)}${m.brilho ? ' ✦' : ''}</b><small>Nv ${m.nv}</small></span></button>`;
    corpo = `<p class="lbl">Time (${J.time.length}/6) · clique para guardar</p><div class="grade">${J.time.map((m, i) => card(m, 't', i)).join('')}</div>
      <p class="lbl">Caixa (${J.caixa.length}) · clique para levar no time</p><div class="grade">${J.caixa.map((m, i) => card(m, 'c', i)).join('') || '<p class="nota">Vazia. Quando o time está cheio, as capturas vêm para cá.</p>'}</div>`;
  } else {
    const n = J.capturados.length;
    corpo = `<p>Você registrou <b>${n}</b> de ${D.ESPECIES.length} espécies. A cada marca eu dou um presente!</p><div class="lista">${PREMIOS.map(([q, mo, it]) => { const ok = J.premios.includes(q); return `<button class="btn" data-p="${q}" ${ok || n < q ? 'disabled' : ''}><span><b>${q} espécies</b><small>${num(mo)} moedas + 1 ${D.COMIDAS[it].n}</small></span><em>${ok ? 'Recebido' : n >= q ? 'Pegar!' : n + '/' + q}</em></button>`; }).join('')}</div>`;
  }
  tela(`<div class="eyebrow">Laboratório da Profª Lumi · ${num(J.moedas)} moedas</div><h2>${{caps: 'Cápsulas', caixa: 'Caixa de mimos', premios: 'Presentes do Mimodex'}[aba]}</h2>
    <div class="abas"><button class="btn${aba === 'caps' ? ' on' : ''}" data-aba="caps">Cápsulas</button><button class="btn${aba === 'caixa' ? ' on' : ''}" data-aba="caixa">Caixa</button><button class="btn${aba === 'premios' ? ' on' : ''}" data-aba="premios">Presentes</button></div>
    ${corpo}<div class="row"><button class="btn" id="vol">Sair</button></div>`, true);
  $('vol').onclick = volta;
  cx.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { modo = 'jogo'; telaLab(b.dataset.aba); });
  const up = $('up'); if (up) up.onclick = () => { J.moedas -= prox.custo; J.capNivel++; S.sfx('power'); fx.vibrar([40, 40, 80]); aviso('Cápsulas melhoradas!', `Agora todas são ${D.CAPSULAS[J.capNivel].n}`); salva(); modo = 'jogo'; telaLab('caps'); };
  cx.querySelectorAll('.mc').forEach(b => b.onclick = () => {
    const i = +b.dataset.i;
    if (b.dataset.o === 't'){ if (J.time.length <= 1){ S.toast('O time precisa de pelo menos um mimo', 1800); return; } J.caixa.push(J.time.splice(i, 1)[0]); }
    else { if (J.time.length >= 6){ S.toast('Time cheio (6). Guarde alguém antes', 1800); return; } J.time.push(J.caixa.splice(i, 1)[0]); }
    S.sfx('tick'); salva(); modo = 'jogo'; telaLab('caixa');
  });
  cx.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const q = +b.dataset.p, p = PREMIOS.find(x => x[0] === q); J.premios.push(q); ganhaMoedas(p[1]); J.comida[p[2]]++; S.sfx('win'); salva(); modo = 'jogo'; telaLab('premios'); });
}

/* ---------- loja ---------- */
function telaLoja(){
  if (!abre('loja')) return;
  const prod = [
    {id: 'cap1', n: 'Cápsula', d: 'Uma cápsula (usa o modelo que você tem)', preco: 20, nv: 1, f: () => J.capsulas++},
    {id: 'cap10', n: '10 cápsulas', d: 'Pacote econômico', preco: 180, nv: 1, f: () => J.capsulas += 10},
    ...Object.entries(D.COMIDAS).map(([id, c]) => ({id, n: c.n, d: c.d + ` · +${c.f} de saciedade, +${c.af} de carinho`, preco: c.preco, nv: {amora: 1, maca: 1, bolo: 3, doce: 6}[id], f: () => J.comida[id]++, tem: () => J.comida[id]})),
    ...Object.entries(D.ITENS).map(([id, it]) => ({id, n: it.n, d: it.d, preco: it.preco, nv: id === 'superp' ? 5 : 1, f: () => J.itens[id]++, tem: () => J.itens[id]})),
  ];
  function desenha(){
    const rolagem = ov.scrollTop;
    tela(`<div class="eyebrow">Loja Docinho</div><h2>${num(J.moedas)} moedas</h2><p>Você tem ${J.capsulas} cápsulas (${capAtual().n}).</p>
      <div class="lista">${prod.map(p => { const trava = J.nivel < p.nv; return `<button class="btn" data-id="${p.id}" ${trava || J.moedas < p.preco ? 'disabled' : ''}><span><b>${p.n}${p.tem ? ` <small class="tem">tem ${p.tem()}</small>` : ''}</b><small>${trava ? 'Libera no nível ' + p.nv : p.d}</small></span><em>${p.preco}</em></button>`; }).join('')}</div>
      <div class="row"><button class="btn primary" id="vol">Sair</button></div>`, true);
    ov.scrollTop = rolagem;
    $('vol').onclick = () => { salva(); volta(); };
    cx.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { const p = prod.find(q => q.id === b.dataset.id); if (J.moedas < p.preco) return; J.moedas -= p.preco; p.f(); S.sfx('coin'); desenha(); });
  }
  desenha();
}

/* ---------- time: comida, carinho e evolução ---------- */
function telaTime(){
  if (modo !== 'jogo' || !abre('time')) return;
  if (!J.time.length){ modo = 'jogo'; telaAtual = ''; S.toast('Você ainda não tem mimos. Fale com a Profª Lumi no Laboratório', 2600); return; }
  let escolhido = 0;
  function desenha(){
    const rolagem = ov.scrollTop, m = J.time[escolhido], e = D.ESP[m.e], s = stat(m);
    const evo = e.evo ? `${podeEvoluir(m) ? '<b class="pronto">Pronto para evoluir!</b>' : `Evolui para <b>${m.nv >= e.evo[0] ? nomeE(e.evo[1]) : '???'}</b> no nível ${e.evo[0]} com carinho ${e.antes ? 65 : 40}+`}` : 'Esta é a forma final.';
    tela(`<div class="eyebrow">Seu time</div><h2>Cuidar dos mimos</h2>
      <div class="timeLista">${J.time.map((q, i) => `<button class="tm${i === escolhido ? ' on' : ''}" data-i="${i}">${img(foto(q.e, q.brilho), 'mini')}<span><b>${nomeE(q.e)}</b><small>Nv ${q.nv}</small><i class="hp"><b style="width:${q.hp / stat(q).hp * 100}%"></b></i></span>${q.fome < 25 ? '<em class="fome">!</em>' : ''}</button>`).join('')}</div>
      <div class="ficha">${img(foto(m.e, m.brilho), 'grande')}<div>
        <h3>${nomeE(m.e)}${m.brilho ? ' <span class="bri">✦ brilhante</span>' : ''} <small>Nv ${m.nv}</small></h3><div>${tiposHtml(m.e)}</div>
        <p class="barra">Vida <i><b style="width:${m.hp / s.hp * 100}%;background:#5fe07a"></b></i> ${Math.ceil(m.hp)}/${s.hp}</p>
        <p class="barra">Saciedade <i><b style="width:${m.fome}%;background:${m.fome < 25 ? '#ff5a5a' : m.fome < 50 ? '#ffd23f' : '#ffb84a'}"></b></i> ${m.fome < 25 ? 'com fome!' : m.fome < 50 ? 'beliscaria algo' : 'satisfeito'}</p>
        <p class="barra">Carinho <i><b style="width:${m.afeto}%;background:#ff7ab8"></b></i> ${'♥'.repeat(Math.round(m.afeto / 20)) || '—'}</p>
        <p class="barra">Experiência <i><b style="width:${lim((m.xp - xpTotal(m.nv)) / (xpTotal(m.nv + 1) - xpTotal(m.nv)), 0, 1) * 100}%;background:#5ad2e6"></b></i></p>
        <p class="nota">${evo}</p><p class="nota">Ataque ${s.atk} · Defesa ${s.def} · Velocidade ${s.vel}<br>Golpes: ${golpes(m).map(g => D.GOLPES[g].n).join(', ')}</p>
      </div></div>
      <p class="lbl">Dar comida</p><div class="comidas">${Object.entries(D.COMIDAS).map(([id, c]) => `<button class="btn" data-c="${id}" ${J.comida[id] ? '' : 'disabled'}><i style="background:${c.cor}"></i>${c.n} <em>×${J.comida[id]}</em></button>`).join('')}</div>
      <div class="row">${escolhido ? '<button class="btn" id="lid">Tornar líder</button>' : ''}${J.itens.pocao || J.itens.superp ? '<button class="btn" id="poc">Usar poção</button>' : ''}<button class="btn primary" id="vol">Fechar</button></div>`, true);
    ov.scrollTop = rolagem;
    cx.querySelectorAll('.tm').forEach(b => b.onclick = () => { escolhido = +b.dataset.i; desenha(); });
    cx.querySelectorAll('[data-c]').forEach(b => b.onclick = () => alimenta(m, b.dataset.c).then(desenha));
    const lid = $('lid'); if (lid) lid.onclick = () => { J.time.unshift(J.time.splice(escolhido, 1)[0]); escolhido = 0; S.sfx('tick'); poeCompanheiro(); desenha(); };
    const poc = $('poc'); if (poc) poc.onclick = () => { const id = J.itens.pocao ? 'pocao' : 'superp'; if (m.hp >= s.hp){ S.toast('A vida já está cheia', 1400); return; } J.itens[id]--; m.hp = Math.min(s.hp, m.hp + s.hp * D.ITENS[id].cura); S.sfx('chip'); desenha(); };
    $('vol').onclick = () => { salva(); volta(); checaEvolucoes(); };
  }
  desenha();
}
async function alimenta(m, id){
  const c = D.COMIDAS[id]; if (!J.comida[id]) return;
  if (m.fome >= 96 && id !== 'doce'){ S.toast(`${nomeE(m.e)} está cheinho! Guarde para depois`, 1800); S.sfx('error'); return; }
  J.comida[id]--; m.fome = Math.min(100, m.fome + c.f); m.afeto = Math.min(100, m.afeto + c.af); const s = stat(m); m.hp = Math.min(s.hp, m.hp + s.hp * c.cura);
  const g0 = golpes(m); m.xp += c.xp; let subiu = false;
  while (m.nv < 60 && m.xp >= xpTotal(m.nv + 1)){ const hp0 = stat(m).hp; m.nv++; m.hp += stat(m).hp - hp0; subiu = true; }
  S.sfx(subiu ? 'oneup' : 'chip'); ganhaXpT(2);
  S.toast(`${nomeE(m.e)} comeu ${c.n}! ♥${subiu ? ` Subiu para o nível ${m.nv}!` : ''}`, 1800);
  const nov = golpes(m).filter(x => !g0.includes(x)); if (nov.length) setTimeout(() => S.toast(`${nomeE(m.e)} aprendeu ${nov.map(x => D.GOLPES[x].n).join(' e ')}!`, 2200), 1900);
  if (m === lider() && comp.m){ coracoes(comp.m); comp.feliz = 2; }
  if (podeEvoluir(m)) setTimeout(() => S.toast(`${nomeE(m.e)} está brilhando… feche o Time para ver!`, 2600), 600);
  salva();
}
function telaMochila(){
  if (modo !== 'jogo' || !abre('mochila')) return;
  tela(`<div class="eyebrow">Mochila · ${num(J.moedas)} moedas</div><h2>Suas coisas</h2>
    <div class="lista"><div class="btn item"><span><b>${capAtual().n}</b><small>Captura ×${capAtual().bonus.toFixed(1)} · risco de fuga ${Math.round(capAtual().fuga * 100)}%</small></span><em>×${J.capsulas}</em></div>
    ${Object.entries(D.COMIDAS).map(([id, c]) => `<div class="btn item"><span><b>${c.n}</b><small>${c.d}</small></span><em>×${J.comida[id]}</em></div>`).join('')}
    ${Object.entries(D.ITENS).map(([id, c]) => `<div class="btn item"><span><b>${c.n}</b><small>${c.d}</small></span><em>×${J.itens[id]}</em></div>`).join('')}</div>
    <p class="nota">Insígnias: ${D.GUARDIOES.map(g => `<span class="ins${J.insignias.includes(g.id) ? ' on' : ''}" style="--c:${g.cor}">${g.ins}</span>`).join(' ')}</p>
    <div class="row"><button class="btn" id="dex">Mimodex</button><button class="btn primary" id="vol">Fechar</button></div>`, true);
  $('vol').onclick = volta; $('dex').onclick = () => { modo = 'jogo'; telaDex(); };
}
function telaDex(){
  if (!abre('dex')) return;
  tela(`<div class="eyebrow">Mimodex · ${J.capturados.length}/${D.ESPECIES.length} capturados · ${J.vistos.length} vistos</div><h2>Mimodex</h2>
    <div class="dex">${D.ESPECIES.map(e => { const c = J.capturados.includes(e.id), v = J.vistos.includes(e.id); return `<button class="dx${c ? ' cap' : v ? ' vis' : ''}" data-e="${e.id}" ${v ? '' : 'disabled'}>${v ? img(foto(e.id), 'mini') : '<span class="mini q">?</span>'}<small>#${String(e.num).padStart(2, '0')}</small><b>${v ? e.n : '???'}</b></button>`; }).join('')}</div>
    <div id="dexInfo" class="nota">Toque num mimo já visto para ver os detalhes.</div>
    <div class="row"><button class="btn primary" id="vol">Fechar</button></div>`, true);
  $('vol').onclick = volta;
  cx.querySelectorAll('.dx[data-e]').forEach(b => b.onclick = () => {
    const e = D.ESP[b.dataset.e], c = J.capturados.includes(e.id);
    const onde = e.hab ? e.hab.map(h => D.BIOMAS[h].nome).join(', ') : e.antes ? 'Evolui de ' + (J.vistos.includes(e.antes) ? nomeE(e.antes) : '???') : 'Desconhecido';
    $('dexInfo').innerHTML = `<b>${e.n}</b> ${tiposHtml(e.id)} ${['', 'Comum', 'Incomum', 'Raro', 'Lendário'][e.r]}<br>${c ? e.d : 'Capture para saber mais.'}<br><small>Onde: ${onde}${e.evo && c ? ' · evolui no nível ' + e.evo[0] : ''}</small>`;
  });
}

/* ---------- objetivo ---------- */
function objetivo(){
  if (!J.time.length) return {t: 'Fale com a Profª Lumi na porta do Laboratório', x: lab.porta.x, z: lab.porta.z};
  if (J.stats.capturas < 1) return {t: 'Capture seu primeiro mimo: fora da vila, aperte F para batalhar, enfraqueça e lance a cápsula (ou Q de surpresa)'};
  const ord = ['flora', 'marina', 'brasa', 'gelo'];
  for (const id of ord) if (!J.insignias.includes(id)){ const g = D.GUARDIOES.find(q => q.id === id), a = W.ARENAS.find(q => q.id === id), nv = Math.max(...g.time.map(t => t[1])); return {t: `Vença ${g.n} em ${D.BIOMAS[g.bio].nome} (time Nv ${nv - 2}+ recomendado)`, x: a.x, z: a.z}; }
  if (!J.lendario){ return {t: 'Um brilho de arco-íris no topo dos Montes Nevados… suba até lá!', x: W.PICO.x, z: W.PICO.z}; }
  return {t: `Complete o Mimodex: ${J.capturados.length}/${D.ESPECIES.length}`};
}

/* ---------- mapa ---------- */
const MI = 200, mapaImg = document.createElement('canvas'); mapaImg.width = mapaImg.height = MI;
(() => {
  const g = mapaImg.getContext('2d'), im = g.createImageData(MI, MI), k = W.M * 2 / MI, c = new T.Color();
  for (let py = 0; py < MI; py++) for (let px = 0; px < MI; px++){
    const x = px * k - W.M, z = py * k - W.M, h = altura(x, z), b = W.bioma(x, z);
    if (h < 0) c.set('#3ac8f0').lerp(new T.Color('#2a8ad8'), lim(-h / 8, 0, 1)); else if (h < 2) c.set('#ffe6a0'); else if (b === 'vila') c.set('#ffd8ee'); else { c.set(W.BIO[b].cor); if (b === 'neve') c.set('#dce8ff'); c.multiplyScalar(.85 + lim(h / 70, 0, .3)); }
    if (h > 1 && W.distCaminho(x, z) < 4 && Math.hypot(x, z) > 30) c.set('#fff0c8');
    const i = (py * MI + px) * 4; im.data[i] = c.r * 255; im.data[i + 1] = c.g * 255; im.data[i + 2] = c.b * 255; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
})();
function desenhaMapa(cvs){
  const g = cvs.getContext('2d'), S2 = cvs.width, k = S2 / (W.M * 2), X = v => (v + W.M) * k;
  g.drawImage(mapaImg, 0, 0, S2, S2);
  g.textAlign = 'center'; g.font = '800 15px system-ui'; g.lineWidth = 4; g.strokeStyle = 'rgba(40,20,60,.7)';
  const txt = (s, x, y, c) => { g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
  for (const [id, b] of Object.entries(W.BIO)) if (id !== 'prado' && J.biomas.includes(id)) txt(D.BIOMAS[id].nome, X(b.x), X(b.z) - 18, '#ffffff');
  txt('Vila', X(0), X(0) - 14, '#ffffff');
  const pt = (x, z, r, c) => { g.beginPath(); g.arc(X(x), X(z), r, 0, TAU); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(40,20,60,.8)'; g.stroke(); };
  pt(0, 0, 7, '#ff6fb8');
  for (const o of npcs) if (o.tipo === 'treinador' && !vencido(o)) pt(o.x, o.z, 5, '#ff5a5a');
  for (const o of npcs) if (o.tipo === 'guardiao'){ pt(o.x, o.z, 8, J.insignias.includes(o.d.id) ? '#c8b8ff' : '#7a5aff'); }
  if (J.insignias.length >= 4 && !J.lendario) pt(W.PICO.x, W.PICO.z, 7, '#ffffff');
  const ob = objetivo(); if (ob.x != null){ g.save(); g.translate(X(ob.x), X(ob.z)); g.rotate(PI / 4); g.fillStyle = '#ffd23f'; g.fillRect(-7, -7, 14, 14); g.strokeRect(-7, -7, 14, 14); g.restore(); }
  g.save(); g.translate(X(P.x), X(P.z)); g.rotate(-P.h); g.beginPath(); g.moveTo(0, 11); g.lineTo(8, -8); g.lineTo(-8, -8); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.stroke(); g.restore();
}

/* ---------- câmera, céu e interface ---------- */
let LV = 1, AV = 1; const posC = new T.Vector3(), olhoC = new T.Vector3(), camAlvo = new T.Vector3(), olhoAlvo = new T.Vector3();
function camera(dt){
  if (modo === 'batalha' && B){
    camBat = Math.min(1, camBat + dt * 1.2);
    const cxm = (B.pEu.x + B.pIni.x) / 2, czm = (B.pEu.z + B.pIni.z) / 2, cy = chao(cxm, czm);
    if (LV / AV < 1.05){ // tela em pé: por cima do ombro, o rival lá na frente
      camAlvo.set(B.pEu.x - B.dir.x * 6.5 * zoom + B.lado.x * 3.2, cy + 3.8 * zoom, B.pEu.z - B.dir.z * 6.5 * zoom + B.lado.z * 3.2);
      olhoAlvo.set(cxm + B.dir.x * 1.2, cy + .5, czm + B.dir.z * 1.2);
    } else {
      camAlvo.set(cxm + B.lado.x * 10.5 * zoom - B.dir.x * 2.2, cy + 4.4 * zoom, czm + B.lado.z * 10.5 * zoom - B.dir.z * 2.2);
      olhoAlvo.set(cxm + B.dir.x * .3 - B.lado.x * .5, cy - .4, czm + B.dir.z * .3 - B.lado.z * .5);
    }
    const ch = chao(camAlvo.x, camAlvo.z) + 1.5; if (camAlvo.y < ch) camAlvo.y = ch;
    const k = Math.min(1, dt * 3); posC.lerp(camAlvo, k); olhoC.lerp(olhoAlvo, k);
  } else {
    if (modo === 'menu') camYaw += dt * .1;
    const d = (modo === 'menu' ? 14 : 9) * zoom, ty = P.y + 1.7, cp = Math.cos(camPit), sy = Math.sin(camYaw), cyw = Math.cos(camYaw);
    camAlvo.set(P.x - sy * cp * d, ty + Math.sin(camPit) * d + .8, P.z - cyw * cp * d);
    const ch = Math.max(chao(camAlvo.x, camAlvo.z) + 1, .8); if (camAlvo.y < ch) camAlvo.y = ch;
    const k = Math.min(1, dt * 10); posC.lerp(camAlvo, k); olhoC.set(P.x + sy * 2.5, ty + .7, P.z + cyw * 2.5);
  }
  cam.position.copy(posC); treme *= Math.pow(.03, dt);
  if (treme > .01 && !fx.menosMovimento()){ cam.position.x += rnd(-treme, treme); cam.position.y += rnd(-treme, treme); }
  cam.lookAt(olhoC); W.ceuG.position.copy(cam.position);
  /* na batalha o painel de baixo cobre parte da tela: a imagem sobe para os mimos ficarem à vista */
  const sobe = modo === 'batalha' || (B && modo === 'pausa') ? Math.round(AV * (LV / AV < 1.05 ? .16 : AV < 560 ? .07 : .1)) : 0;
  if (sobe !== vistaSobe){ vistaSobe = sobe; if (sobe) cam.setViewOffset(LV, AV, 0, sobe, LV, AV); else cam.clearViewOffset(); }
}
let vistaSobe = 0;
const CEU = [
  [0, ['#1a1450', '#3a2a7a', '#6a4a9a']], [5, ['#2a2068', '#5a3a8a', '#ff8ab0']], [6.5, ['#6a8aff', '#ffb0d0', '#ffc890']], [8.5, ['#5ab4ff', '#a8d8ff', '#ffd0ea']],
  [17, ['#5ab4ff', '#a8d8ff', '#ffd0ea']], [18.5, ['#7a6aff', '#ff9ad0', '#ffb07a']], [20, ['#2a2068', '#5a3a8a', '#c87ab0']], [24, ['#1a1450', '#3a2a7a', '#6a4a9a']],
].map(([h, c]) => [h, c.map(x => new T.Color(x))]);
const tmpC = new T.Color();
function luz(){
  let i = 0; while (i < CEU.length - 2 && hora > CEU[i + 1][0]) i++; const k = lim((hora - CEU[i][0]) / (CEU[i + 1][0] - CEU[i][0]), 0, 1);
  const u = W.ceuU; u.cTopo.value.copy(CEU[i][1][0]).lerp(CEU[i + 1][1][0], k); u.cMeio.value.copy(CEU[i][1][1]).lerp(CEU[i + 1][1][1], k); u.cBaixo.value.copy(CEU[i][1][2]).lerp(CEU[i + 1][1][2], k);
  cena.fog.color.copy(u.cMeio.value).lerp(u.cBaixo.value, .4);
  const dia = suave(5.5, 8, hora) * (1 - suave(17.5, 20, hora)); noite = 1 - dia;
  hemi.intensity = .4 + dia * .2; sol.intensity = .18 + dia * .4; hemi.color.set(dia > .5 ? '#ffffff' : '#c8b8ff');
  W.estrelas.material.opacity = noite * .9; W.arco.visible = dia > .3; W.arco.children.forEach(m => m.material.opacity = .3 * dia);
  W.aguaMat.color.set('#1a5a9a').lerp(tmpC.set('#3cc8f0'), .35 + dia * .65); W.nuvens.userData.mat.emissive.set('#3a2a6a').lerp(tmpC.set('#b8b0d8'), dia);
  const a = (hora - 6) / 12 * PI, sx = Math.cos(a), sy = Math.sin(a);
  W.solM.position.set(-sx * 1500, Math.max(-200, sy * 900) + 80, -600); W.solM.lookAt(0, 0, 0); W.solM.material.color.set(dia > .2 ? '#fff6c8' : '#e8e8ff');
  if (sy < -.05){ W.solM.position.set(sx * 1500, -sy * 900 + 80, -600); W.solM.lookAt(0, 0, 0); }
  sol.position.set(P.x - sx * 80, Math.max(30, Math.abs(sy) * 120) + 20, P.z + 50); sol.target.position.set(P.x, 0, P.z);
}
const mc = $('mini'), gm = mc.getContext('2d');
function mini(){
  const R = 150, esc = R / 95; gm.clearRect(0, 0, 300, 300); gm.save(); gm.beginPath(); gm.arc(R, R, R, 0, TAU); gm.clip();
  gm.translate(R, R); gm.rotate(camYaw + PI); gm.scale(esc, esc); gm.translate(-P.x, -P.z);
  gm.drawImage(mapaImg, -W.M, -W.M, W.M * 2, W.M * 2);
  const pt = (x, z, r, c) => { gm.beginPath(); gm.arc(x, z, r / esc, 0, TAU); gm.fillStyle = c; gm.fill(); gm.lineWidth = 2 / esc; gm.strokeStyle = 'rgba(40,20,60,.75)'; gm.stroke(); };
  for (const w of sel) if (!w.morto && Math.hypot(w.x - P.x, w.z - P.z) < 110) pt(w.x, w.z, w.lend ? 9 : 5, w.lend ? '#ffffff' : D.TIPOS[w.esp.t[0]].cor);
  for (const o of npcs) if (Math.hypot(o.x - P.x, o.z - P.z) < 120) pt(o.x, o.z, o.tipo === 'guardiao' ? 8 : 5, o.tipo === 'guardiao' ? '#7a5aff' : o.tipo === 'treinador' ? (vencido(o) ? '#c8c0d8' : '#ff5a5a') : '#ffffff');
  for (const p of W.PREDIOS) if (['loja', 'atelie', 'lab'].includes(p.id)) pt(p.porta.x, p.porta.z, 5, {loja: '#ff6fb8', atelie: '#a88aff', lab: '#3ad0b0'}[p.id]);
  const ob = objetivo(); if (ob.x != null){ let x = ob.x - P.x, z = ob.z - P.z; const n = Math.hypot(x, z), mx = (R - 12) / esc; if (n > mx){ x *= mx / n; z *= mx / n; } pt(P.x + x, P.z + z, 8, '#ffd23f'); }
  gm.restore();
  gm.save(); gm.translate(R, R); gm.rotate(-(P.h - camYaw)); gm.beginPath(); gm.moveTo(0, -13); gm.lineTo(9, 10); gm.lineTo(-9, 10); gm.closePath(); gm.fillStyle = '#fff'; gm.fill(); gm.strokeStyle = '#2a1a3a'; gm.lineWidth = 2.5; gm.stroke(); gm.restore();
}
const pj = new T.Vector3(); function proj2(x, y, z){ pj.set(x, y, z).project(cam); return pj.z > 1 ? null : {x: (pj.x * .5 + .5) * LV, y: (-pj.y * .5 + .5) * AV}; }
function desenhaMarcas(dt){
  const es = marcas.width / LV; g2.setTransform(es, 0, 0, es, 0, 0); g2.clearRect(0, 0, LV, AV);
  g2.textAlign = 'center'; g2.lineJoin = 'round';
  const tx = (s, x, y, c, f) => { g2.font = f || '800 13px system-ui'; g2.lineWidth = 4; g2.strokeStyle = 'rgba(40,20,60,.85)'; g2.strokeText(s, x, y); g2.fillStyle = c; g2.fillText(s, x, y); };
  if (modo === 'jogo'){
    const alvo = alvoCaptura();
    for (const w of sel){
      if (w.morto || !w.m.visible) continue; const d = Math.hypot(w.x - P.x, w.z - P.z); if (d > 34) continue;
      const q = proj2(w.x, w.y + w.m.userData.alt + .55, w.z); if (!q) continue;
      const tem = J.capturados.includes(w.esp.id);
      tx(`${w.brilho ? '✦ ' : ''}${w.esp.n} Nv ${w.nv}${tem ? ' ●' : ''}`, q.x, q.y, w.lend ? '#fff6a0' : w.brilho ? '#fff6a0' : '#ffffff', '800 12px system-ui');
      if (w === alvo){ const q2 = proj2(w.x, w.y + w.m.userData.alt * .5, w.z); if (q2){ g2.strokeStyle = '#ffe14a'; g2.lineWidth = 3; g2.beginPath(); g2.arc(q2.x, q2.y, 22 + Math.sin(tempo * 6) * 3, 0, TAU); g2.stroke(); tx(toque ? 'Cápsula' : 'Q · cápsula', q2.x, q2.y + 40, '#ffe14a', '800 11px system-ui'); } }
    }
    for (const o of npcs){
      if (o.tipo !== 'treinador' && o.tipo !== 'guardiao' && o.tipo !== 'lumi') continue; const d = Math.hypot(o.x - P.x, o.z - P.z); if (d > (o.tipo === 'guardiao' ? 70 : 32)) continue;
      const q = proj2(o.x, o.y + 2.55, o.z); if (!q) continue;
      tx(o.n, q.x, q.y, o.tipo === 'guardiao' ? '#d8c8ff' : o.tipo === 'lumi' ? '#7affd8' : '#ffd0d0');
      if ((o.tipo === 'treinador' || o.tipo === 'guardiao') && !vencido(o) && J.time.length) tx('!', q.x, q.y - 18, '#ffe14a', '900 20px system-ui');
    }
    for (const p of W.PREDIOS){ if (!['loja', 'atelie', 'lab'].includes(p.id)) continue; const d = Math.hypot(p.x - P.x, p.z - P.z); if (d > 45) continue; const q = proj2(p.x, p.alt, p.z); if (q) tx(p.nome, q.x, q.y, '#ffffff', '800 14px system-ui'); }
    const ob = objetivo();
    if (ob.x != null){ const d = Math.round(Math.hypot(ob.x - P.x, ob.z - P.z)); if (d > 12){ const q = proj2(ob.x, altura(ob.x, ob.z) + 6, ob.z); if (q){ const x = lim(q.x, 30, LV - 30), y = lim(q.y, 80, AV - 70); g2.save(); g2.translate(x, y); g2.rotate(PI / 4); g2.fillStyle = '#ffd23f'; g2.strokeStyle = 'rgba(40,20,60,.8)'; g2.lineWidth = 3; g2.strokeRect(-7, -7, 14, 14); g2.fillRect(-7, -7, 14, 14); g2.restore(); tx(d + ' m', x, y + 26, '#fff4c0'); } } }
  }
  for (let i = textos.length - 1; i >= 0; i--){
    const t = textos[i]; t.vida -= dt; t.y += dt * 1.1; if (t.vida <= 0){ textos.splice(i, 1); continue; }
    const q = proj2(t.x, t.y, t.z); if (!q) continue; g2.globalAlpha = Math.min(1, t.vida / .4); tx(t.t, q.x, q.y, t.cor, `900 ${t.tam}px system-ui`); g2.globalAlpha = 1;
  }
}
function txtEl(id, v){ const e = $(id); if (e.textContent !== v) e.textContent = v; }
let hudT = 0, avUlt = null;
function hud(dt){
  txtEl('pNome', J.nome || 'Treinador'); txtEl('pNv', 'Nv ' + J.nivel); $('pXp').style.width = lim(J.xp / D.XP_TREINADOR(J.nivel), 0, 1) * 100 + '%';
  txtEl('pMo', num(J.moedas)); txtEl('pCap', J.capsulas + ''); const av = fotoAv(J.vis); if (av !== avUlt){ avUlt = av; $('pAv').src = av; }
  $('pCapI').style.background = `linear-gradient(180deg,${capAtual().cor} 50%,${capAtual().cor2} 50%)`;
  txtEl('relogio', 'Dia ' + (J.dia + 1) + ' · ' + String(Math.floor(hora)).padStart(2, '0') + ':' + String(Math.floor(hora % 1 * 6) * 10).padStart(2, '0'));
  hudT -= dt;
  if (hudT <= 0){
    hudT = .4;
    const tb2 = $('timeBar'), h = J.time.map(m => { const s = stat(m); return `<div class="slot${m.hp <= 0 ? ' fora' : ''}">${img(foto(m.e, m.brilho))}<i><b style="width:${m.hp / s.hp * 100}%;background:${m.hp / s.hp > .5 ? '#5fe07a' : m.hp / s.hp > .2 ? '#ffd23f' : '#ff5a5a'}"></b></i>${m.fome < 25 ? '<em>!</em>' : ''}<small>${m.nv}</small></div>`; }).join('');
    if (tb2.dataset.h !== h){ tb2.dataset.h = h; tb2.innerHTML = h; }
    const ob = objetivo(); txtEl('tarefaT', ob.t);
  }
  const a = modo === 'jogo' ? usoCache : null, dica = a ? (a.f ? (toque ? '' : 'F: ') : '') + a.t : '';
  $('dica').hidden = !dica; if (dica) txtEl('dica', dica);
}
function ajusta(){ const r = cv.parentNode.getBoundingClientRect(); LV = Math.max(1, r.width); AV = Math.max(1, r.height); renderer.setSize(LV, AV, false); const d = Math.min(2, window.devicePixelRatio || 1); marcas.width = LV * d; marcas.height = AV * d; cam.aspect = LV / AV; vistaSobe = -1; cam.clearViewOffset(); cam.updateProjectionMatrix(); }
new ResizeObserver(ajusta).observe(cv.parentNode);

const musica = fx.musica({bpm: 132, vozes: [
  {notas: [659, 0, 784, 0, 880, 784, 659, 0, 587, 0, 659, 587, 523, 0, 0, 0, 523, 0, 587, 0, 659, 0, 784, 880, 784, 0, 659, 0, 587, 0, 0, 0, 659, 0, 784, 0, 880, 0, 1047, 988, 880, 0, 784, 0, 659, 0, 0, 0, 587, 0, 659, 587, 523, 0, 587, 659, 523, 0, 0, 0, 0, 0, 0, 0], tipo: 'triangle', vol: .022, dura: 1.3},
  {notas: [131, 0, 196, 0, 165, 0, 196, 0, 175, 0, 220, 0, 196, 0, 247, 0], tipo: 'sine', vol: .045, dura: 1.6},
  {notas: [0, 0, 0, 0, 0, 0, 0, 0, 1319, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1568, 0, 0, 0, 0, 0, 0, 0], tipo: 'sine', vol: .012, dura: 2}]});
const musicaB = fx.musica({bpm: 170, vozes: [
  {notas: [440, 523, 659, 523, 440, 523, 659, 784, 698, 587, 698, 880, 659, 0, 659, 0, 587, 698, 880, 698, 587, 698, 880, 988, 1047, 988, 880, 784, 659, 0, 0, 0], tipo: 'square', vol: .016, dura: .8},
  {notas: [110, 0, 110, 0, 165, 0, 110, 0, 147, 0, 147, 0, 131, 0, 165, 0], tipo: 'triangle', vol: .05, dura: .9}]});

/* ---------- laço ---------- */
let lento = 0, fomeT = 0, passoT = 0;
function passoJogador(dt){
  let ix = 0, iz = 0;
  if (!P.travado){
    if (tecla.KeyW || tecla.ArrowUp) iz += 1; if (tecla.KeyS || tecla.ArrowDown) iz -= 1; if (tecla.KeyA || tecla.ArrowLeft) ix -= 1; if (tecla.KeyD || tecla.ArrowRight) ix += 1;
    ix += joy.x + pad.x; iz -= joy.y + pad.y;
  }
  const n = Math.hypot(ix, iz); if (n > 1){ ix /= n; iz /= n; }
  P.corre = !!(tecla.ShiftLeft || tecla.ShiftRight || joy.forte || Math.hypot(pad.x, pad.y) > .9);
  const vel = (P.corre ? 11 : 5.2) * (J.vis.sapato === 'patins' ? 1.15 : 1), mag = Math.min(1, Math.hypot(ix, iz));
  P.anda = mist(P.anda, mag, Math.min(1, dt * 10));
  if (mag > .05){
    const fx2 = Math.sin(camYaw), fz2 = Math.cos(camYaw), rx = -Math.cos(camYaw), rz = Math.sin(camYaw);
    const mx = fx2 * iz + rx * ix, mz2 = fz2 * iz + rz * ix;
    P.h += angDif(Math.atan2(mx, mz2), P.h) * Math.min(1, dt * 12);
    let nx = P.x + mx * vel * dt, nz = P.z + mz2 * vel * dt;
    const c = W.colide(nx, nz, .45); if (c){ const k = (c.c.r + .45 - c.d) / (c.d || 1); nx += c.dx * k; nz += c.dz * k; }
    if (chao(nx, nz) < -.35){ nx = P.x; nz = P.z; }
    nx = lim(nx, -W.M + 10, W.M - 10); nz = lim(nz, -W.M + 10, W.M - 10);
    P.x = nx; P.z = nz;
    passoT -= dt * vel; if (passoT <= 0 && P.chao){ passoT = 2.2; S.sfx('step', .25); }
  }
  const ch = Math.max(chao(P.x, P.z), -.2);
  P.vy -= 22 * dt; P.y += P.vy * dt; if (P.y <= ch){ P.y = ch; P.vy = 0; P.chao = true; }
  if (P.y > ch + .05) P.chao = false;
  P.m.position.set(P.x, P.y, P.z); P.m.rotation.y = P.h;
  W.animaTreinador(P.m, tempo, dt, {anda: P.anda, corre: P.corre, lanca: P.lanca});
  /* companheiro */
  if (comp.m && comp.m.visible){
    const ax = P.x - Math.sin(P.h) * 2.2 + Math.cos(P.h) * 1.1, az = P.z - Math.cos(P.h) * 2.2 - Math.sin(P.h) * 1.1, dx = ax - comp.x, dz = az - comp.z, d = Math.hypot(dx, dz);
    let an = 0; if (d > .4){ const v = Math.min(d * 3, P.corre ? 12 : 7); comp.x += dx / d * v * dt; comp.z += dz / d * v * dt; comp.h += angDif(Math.atan2(dx, dz), comp.h) * Math.min(1, dt * 8); an = 1; } else comp.h += angDif(Math.atan2(P.x - comp.x, P.z - comp.z), comp.h) * Math.min(1, dt * 3);
    if (d > 25){ comp.x = ax; comp.z = az; }
    comp.m.position.set(comp.x, chao(comp.x, comp.z), comp.z); comp.m.rotation.y = comp.h; comp.feliz = Math.max(0, (comp.feliz || 0) - dt);
    W.animaMimo(comp.m, tempo, dt, {anda: an, feliz: comp.feliz > 0});
    const l = lider(); if (l && l.fome < 25 && Math.random() < dt * .4) flutua(comp.x, chao(comp.x, comp.z) + comp.m.userData.alt + .3, comp.z, '…fome', '#ffd0a0', 13);
  }
}
function passoNpcs(dt){
  for (const o of npcs){
    const d = Math.hypot(o.x - P.x, o.z - P.z); o.m.visible = d < 160; if (!o.m.visible) continue;
    let an = 0;
    if (o.anda && !B){
      o.t = (o.t || 0) - dt; if (o.t <= 0){ o.t = rnd(3, 7); const a = rnd(0, TAU), r = rnd(12, 26); o.ax = Math.cos(a) * r; o.az = Math.sin(a) * r; }
      const dx = (o.ax || o.x) - o.x, dz = (o.az || o.z) - o.z, dd = Math.hypot(dx, dz);
      if (dd > .6 && d > 2.5){ const nx = o.x + dx / dd * 2.2 * dt, nz = o.z + dz / dd * 2.2 * dt; if (!W.colide(nx, nz, .4)){ o.x = nx; o.z = nz; an = 1; } else o.t = 0; o.h += angDif(Math.atan2(dx, dz), o.h || 0) * Math.min(1, dt * 6); }
    }
    if (!an && d < 7 && !o.olhando) o.h = (o.h || 0) + angDif(Math.atan2(P.x - o.x, P.z - o.z), o.h || 0) * Math.min(1, dt * 4);
    o.y = chao(o.x, o.z); o.m.position.set(o.x, o.y, o.z); if (!o.olhando) o.m.rotation.y = o.h || 0;
    W.animaTreinador(o.m, tempo + o.x, dt, {anda: an});
  }
}
function passoBatalha(dt){
  const b = B; if (!b) return;
  const fx2 = b.dir.x, fz2 = b.dir.z;
  if (b.mdlEu){ const p = posMimo(true); b.trEu = Math.max(0, b.trEu - dt * 1.5); b.mdlEu.position.set(p.x + fx2 * b.offEu + Math.sin(tempo * 60) * b.trEu * .3, p.y, p.z + fz2 * b.offEu); b.mdlEu.rotation.y = Math.atan2(fx2, fz2); W.animaMimo(b.mdlEu, tempo, dt, {dorme: J.time[b.eu] && J.time[b.eu].status === 'sono'}); }
  if (b.mdlIni){
    const p = posMimo(false); b.trIni = Math.max(0, b.trIni - dt * 1.5);
    b.mdlIni.position.set(p.x - fx2 * b.offIni + Math.sin(tempo * 60) * b.trIni * .3, b.saltando ? b.mdlIni.position.y : p.y, p.z - fz2 * b.offIni);
    b.mdlIni.rotation.y = Math.atan2(-fx2, -fz2) + (b.saltando ? tempo * 12 : 0);
    const ini = b.ini[b.ii]; W.animaMimo(b.mdlIni, tempo, dt, {dorme: ini && ini.status === 'sono'});
  }
  P.m.position.set(P.x, P.y, P.z); P.m.rotation.y = P.h; W.animaTreinador(P.m, tempo, dt, {lanca: P.lanca});
  if (b.npc){ const o = b.npc; o.m.position.set(o.x, o.y, o.z); W.animaTreinador(o.m, tempo, dt, {}); }
}
function passoMundo(dt){
  hora += dt / 30; if (hora >= 24){ hora -= 24; J.dia++; for (const a of W.ARBUSTOS) a.m.visible = true; S.toast('Um novo dia no vale! Os arbustos deram frutinhas de novo', 2600); }
  for (const a of W.ARBUSTOS) if (J.colhidos[a.i] === J.dia && a.m.visible) a.m.visible = false;
  const bio = W.bioma(P.x, P.z);
  if (!J.biomas.includes(bio)){ J.biomas.push(bio); aviso(D.BIOMAS[bio] ? D.BIOMAS[bio].nome : 'Vila', 'Lugar novo descoberto!'); ganhaXpT(40); S.sfx('score'); }
  fomeT += dt; if (fomeT > 18){ fomeT = 0; for (const m of J.time){ const antes = m.fome; m.fome = Math.max(0, m.fome - 1); if (m.fome < 25) m.afeto = Math.max(0, m.afeto - .3); if (antes >= 25 && m.fome < 25) S.toast(`${nomeE(m.e)} está com fome! Abra o Time (T) e dê comida`, 3200); } }
  lento += dt; if (lento > 15){ lento = 0; salva(); }
  /* brilhinhos no ar */
  if (Math.random() < dt * (noite > .5 ? 14 : 6)){ const x = P.x + rnd(-25, 25), z = P.z + rnd(-25, 25); solta(x, chao(x, z) + rnd(.5, 3), z, rnd(-.3, .3), rnd(.1, .5), rnd(-.3, .3), rnd(2, 4), rnd(.05, .1), noite > .5 ? pega(['#d8ff7a', '#fff6a0', '#7affd8']) : pega(ARCO)); }
  for (const h of W.helices) h.rotation.z += dt * 1.2;
  W.lava.material.color.setHSL(.06 + Math.sin(tempo * 2) * .015, 1, .58);
  if (J.insignias.length >= 4 && !J.lendario && Math.random() < dt * 20){ const p = W.PICO; solta(p.x + rnd(-3, 3), altura(p.x, p.z) + rnd(0, 60), p.z + rnd(-3, 3), 0, rnd(4, 8), 0, rnd(1, 2), rnd(.3, .6), pega(ARCO)); }
}
let ant = performance.now();
function quadro(agora){
  requestAnimationFrame(quadro);
  const dt = Math.min(.05, Math.max(0, (agora - ant) / 1000)); ant = agora; tempo += dt;
  lePad(); eixos(dt);
  if (modo === 'jogo' || modo === 'batalha') passoTempo(dt);
  if (modo === 'jogo'){ passoJogador(dt); passoSel(dt); povoa(dt); passoNpcs(dt); passoMundo(dt); usoCache = alvoUso(); }
  else if (modo === 'batalha'){ passoBatalha(dt); hora += dt / 60; }
  else if (modo === 'menu'){ if (P.m) W.animaTreinador(P.m, tempo, dt, {}); for (const w of sel) W.animaMimo(w.m, tempo, dt, {}); }
  avT -= dt; if (avT <= 0) $('aviso').className = '';
  passoPart(dt); camera(dt); luz();
  renderer.render(cena, cam); desenhaMarcas(dt);
  if (iniciado && modo === 'jogo'){ mini(); hud(dt); }
}
/* vitrine do menu: alguns mimos passeando na praça */
(() => { posC.set(0, 12, 26); olhoC.set(0, 3, 0); for (const e of ['brotim', 'zunzi', 'mimelo']) { const w = criaSel(D.ESP[e], 5, rnd(-14, 14), rnd(8, 20)); w.vitrine = true; } })();
function limpaVitrine(){ for (const w of sel.slice()) if (w.vitrine) tiraSel(w); }
poeJogador(); P.m.rotation.y = PI;
ajusta(); luz(); placar(); menu(); requestAnimationFrame(quadro);
if (typeof window.__testeMimos === 'function') window.__testeMimos({J: () => J, P, sel, npcs, W, D, B: () => B, modo: () => modo, criaSel, batalhaSelvagem, batalhaTreinador, turno, lancaSurpresa, alvoUso, telaTime, telaLab, telaLoja, telaVisual, alimenta, stat, novoMimo, evolui, fonte, pausa, volta, telaDex, checaEvolucoes, info: () => JSON.stringify(renderer.info.render) + ' objetos ' + cena.children.length + ' sel ' + sel.length, vai: (x, z, y) => { P.x = x; P.z = z; P.y = chao(x, z); comp.x = x; comp.z = z + 2; if (y != null) camYaw = y; }, hora: v => { if (v != null) hora = v; return hora; }});
})();
