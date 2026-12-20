/* Rolê de Skate — física, manobras, objetivos, oficina e telas */
(function(){
'use strict';
const S = window.Salao, D = window.RS, T = window.THREE, fx = S.fx, $ = id => document.getElementById(id), K = 'role-de-skate:';
const cv = $('c'), st = $('stage'), view = $('view');
const semJogo = (t, p) => { $('cx').innerHTML = `<h2>${t}</h2><p>${p}</p>`; };
if (!T || !D.FASES) return semJogo('Não deu para carregar o 3D', 'Recarregue a página com internet ligada.');
const toque = window.matchMedia('(pointer: coarse)').matches;
let rd; try { rd = new T.WebGLRenderer({canvas: cv, antialias: !toque, powerPreference: 'high-performance'}); } catch(e){ return semJogo('Seu navegador não abre jogos em 3D', 'Ative a aceleração de vídeo ou tente outro navegador.'); }
let pix = Math.min(window.devicePixelRatio || 1, toque ? 1.25 : 1.6); rd.setPixelRatio(pix); rd.shadowMap.enabled = !toque; rd.shadowMap.type = T.PCFSoftShadowMap;
if (toque) st.classList.add('toque');

const PI = Math.PI, TAU = PI * 2, G = 14, DT = 1 / 120;
const lim = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), pega = l => l[Math.floor(Math.random() * l.length)];
const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), CIMA = V(0, 1, 0), ease = t => t * t * (3 - 2 * t), dp = D.ponto;

/* ===== Progresso ===== */
const NOVO = {nome: '', criado: false, vis: D.VIS0, sk: {shape: 'primeiro', truck: 't0', roda: 'r0', lixa: 'l0'}, tem: [], mel: {}, atr: {v: 1, p: 1, g: 1, e: 1, s: 1}, pts: 3, xp: 0, grana: 200, feitos: {}, colh: {}, vaos: {}, combo: 0, sess: {}, fase: 'praca', musica: true, ajuda: true};
const lido = S.store.get(K + 'jogo', null), SV = Object.assign(JSON.parse(JSON.stringify(NOVO)), lido || {});
SV.vis = Object.assign({}, D.VIS0, SV.vis); SV.atr = Object.assign({}, NOVO.atr, SV.atr); SV.sk = Object.assign({}, NOVO.sk, SV.sk);
let iniciado = false;
const salva = () => { if (SV.criado) S.store.set(K + 'jogo', SV); placarBaixo(); };
S.progresso(K + 'jogo', {jogando: () => iniciado, pausar: () => pausa(), salvar: () => salva()});
const nivel = () => D.nivelDe(SV.xp), totalFeito = () => Object.values(SV.feitos).reduce((s, l) => s + l.length, 0), fez = (f, id) => (SV.feitos[f] || []).includes(id);
const acha = (l, id) => l.find(x => x.id === id) || l[0];
function atributos(sk){ const o = {}, sh = acha(D.SHAPES, sk.shape), pc = [sh, acha(D.TRUCKS, sk.truck), acha(D.RODAS, sk.roda), acha(D.LIXAS, sk.lixa)]; for (const a of 'vpge') o[a] = pc.reduce((s, x) => s + (x.st[a] || 0), 0) + (SV.mel[sh.id] || 0) * .4; o.s = 0; return o; }
let AT = {}; const recalc = () => { const b = atributos(SV.sk); for (const a of 'vpges') AT[a] = lim((SV.atr[a] + b[a]) / (a === 's' ? 10 : 21), 0, 1); };
recalc();
function placarBaixo(){ $('sObj').textContent = totalFeito() + '/' + D.TOTAL; $('sNiv').textContent = nivel(); $('sCmb').textContent = dp(SV.combo); $('sRec').textContent = dp(S.store.get(K + 'recorde', 0)); }
placarBaixo();
const tem = (k, id, preco) => !preco || SV.tem.includes(k + ':' + id);

/* ===== Cenas e câmera ===== */
const cam = new T.PerspectiveCamera(62, 1, .1, 700);
let W = null, FASE = null, modo = 'menu', mapaImg = null; // menu | jogo | pausa | oficina
function tamanho(){ const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; rd.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 74 : 62; desloca(); }
function desloca(){ const w = view.clientWidth, h = view.clientHeight; if (modo === 'oficina'){ const o = $('ofi').getBoundingClientRect(), v = view.getBoundingClientRect(), lado = o.width < v.width * .9; cam.setViewOffset(w, h, lado ? o.width / 2 : 0, lado ? 0 : o.height / 2, w, h); } else cam.clearViewOffset(); cam.updateProjectionMatrix(); }
new ResizeObserver(tamanho).observe(view); window.addEventListener('resize', tamanho);

/* skatista do jogador: pv (posição e base) → gira (mortal, inclinação) → modelo */
const pv = new T.Group(), gira = new T.Group(); pv.add(gira); gira.position.y = .8; let sk = null;
const sombra = new T.Mesh(new T.PlaneGeometry(1.1, 1.1), new T.MeshBasicMaterial({map: D.brilho(), color: '#000', transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6}));
function montaSk(){ if (sk) sk.descarta(); sk = D.criaSkatista(SV.vis, SV.sk); sk.g.position.y = -.8; gira.add(sk.g); }
/* junta um boneco parado em poucas malhas (NPCs) */
function assa(b){
  const g = new T.Group(), L = {p: [], n: [], c: []}, v = V(), nm = new T.Matrix3(); b.g.updateMatrixWorld(true); const inv = b.g.matrixWorld.clone().invert(), M = new T.Matrix4();
  b.g.traverse(o => { if (!o.isMesh || !o.visible) return; let p = o; while (p){ if (!p.visible) return; p = p.parent; } M.multiplyMatrices(inv, o.matrixWorld); if (o.material.map || o.material.transparent){ const m = new T.Mesh(o.geometry, o.material); m.matrixAutoUpdate = false; m.matrix.copy(M); m.castShadow = true; g.add(m); return; }
    const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = q.attributes.position, N = q.attributes.normal, k = o.material.color; nm.getNormalMatrix(M); for (let i = 0; i < P.count; i++){ v.fromBufferAttribute(P, i).applyMatrix4(M); L.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); L.n.push(v.x, v.y, v.z); L.c.push(k.r, k.g, k.b); } });
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(L.p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(L.n, 3)); q.setAttribute('color', new T.Float32BufferAttribute(L.c, 3)); const m = new T.Mesh(q, new T.MeshStandardMaterial({vertexColors: true, roughness: .8})); m.castShadow = true; g.add(m); return g;
}

/* faíscas e poeira */
const NP = 220, pp = new Float32Array(NP * 3).fill(-99), pc = new Float32Array(NP * 3), pd = Array.from({length: NP}, () => ({t: 0, v: V()})); let pi_ = 0;
const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('color', new T.BufferAttribute(pc, 3)); const part = new T.Points(pg, new T.PointsMaterial({size: .13, map: D.brilho(), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending})); part.frustumCulled = false;
const CT = new T.Color();
function solta(p, n, cor, f, up){ if (fx.menosMovimento()) n = Math.ceil(n / 4); for (let i = 0; i < n; i++){ const k = pi_ = (pi_ + 1) % NP, d = pd[k]; d.t = d.m = rnd(.25, .7); d.v.set(rnd(-1, 1) * f, rnd(.2, 1) * (up || f), rnd(-1, 1) * f); pp[k * 3] = p.x + rnd(-.12, .12); pp[k * 3 + 1] = p.y + .05; pp[k * 3 + 2] = p.z + rnd(-.12, .12); CT.set(Array.isArray(cor) ? pega(cor) : cor); d.c = [CT.r, CT.g, CT.b]; } }
function passoPart(dt){ for (let k = 0; k < NP; k++){ const d = pd[k]; if (d.t <= 0){ pp[k * 3 + 1] = -99; continue; } d.t -= dt; d.v.y -= 9 * dt; pp[k * 3] += d.v.x * dt; pp[k * 3 + 1] += d.v.y * dt; pp[k * 3 + 2] += d.v.z * dt; const q = Math.max(0, d.t / d.m); for (let i = 0; i < 3; i++) pc[k * 3 + i] = d.c[i] * q; } pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true; }
const FESTA = ['#ff2e7e', '#ffd23f', '#39f0e0', '#9be15d', '#b05bff'];

/* ===== Som contínuo: rodas e trilho ===== */
let som = null;
function sons(){ const a = S.audio(); if (!a){ if (som) som.r.gain.value = som.t.gain.value = 0; return; } if (!som){ const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); let u = 0; for (let i = 0; i < d.length; i++){ u = u * .6 + (Math.random() * 2 - 1) * .4; d[i] = u; } const cria = (f, q, t) => { const s = a.createBufferSource(), k = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; s.loop = true; k.type = t; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k).connect(g).connect(a.destination); s.start(); return [g, k]; }; const [r, rf] = cria(420, .6, 'lowpass'), [t] = cria(3100, 5, 'bandpass'); som = {r, rf, t}; }
  const on = modo === 'jogo', v = J.v.length(); som.r.gain.value += ((on && J.est === 'chao' ? Math.min(.26, v * .022) : 0) - som.r.gain.value) * .25; som.rf.frequency.value = 260 + v * 55; som.t.gain.value += ((on && (J.est === 'trilho') ? .34 : 0) - som.t.gain.value) * .3; }
const N = {E2: 82.4, G2: 98, A2: 110, B2: 123.5, D3: 146.8, E3: 164.8, G3: 196, A3: 220, B3: 246.9, D4: 293.7, E4: 329.6, G4: 392};
const musica = fx.musica({bpm: 148, vozes: [
  {notas: [N.E2, N.E2, 0, N.E2, N.G2, 0, N.A2, N.G2, N.E2, N.E2, 0, N.E2, N.B2, N.A2, N.G2, 0, N.A2, N.A2, 0, N.A2, N.G2, 0, N.G2, N.G2, N.E2, N.E2, 0, N.E2, N.D3, N.B2, N.A2, N.G2], tipo: 'sawtooth', vol: .02, dura: .85},
  {notas: [N.E3, 0, 0, N.G3, 0, 0, N.A3, 0, N.B3, 0, N.A3, 0, N.G3, 0, 0, 0, N.A3, 0, 0, N.B3, 0, 0, N.D4, 0, N.E4, 0, N.D4, 0, N.B3, 0, N.G3, 0], tipo: 'square', vol: .008, dura: 1.1},
  {notas: [58, 0, 0, 0, 0, 0, 58, 0, 58, 0, 0, 58, 0, 0, 0, 0], tipo: 'sine', vol: .07, dura: .6}]});
const tocaMusica = () => { SV.musica && modo === 'jogo' && !S.demo ? musica.tocar() : musica.parar(); };

/* ===== Entrada ===== */
const inp = {x: 0, y: 0, pulo: false, flip: false, grab: false, grind: false, usa: false}, tecl = {}, joy = {x: 0, y: 0, on: false}, pad = {};
let hist = [], agora = 0, ux = 0, uy = 0;
function eixos(){ let x = (tecl.right || pad.right ? 1 : 0) - (tecl.left || pad.left ? 1 : 0), y = (tecl.up || pad.up ? 1 : 0) - (tecl.down || pad.down ? 1 : 0); if (joy.on){ x = Math.abs(joy.x) > .28 ? joy.x : 0; y = Math.abs(joy.y) > .38 ? joy.y : 0; } if (S.demo || ia.on){ x = ia.x; y = ia.y; } inp.x = x; inp.y = y;
  const sx = Math.sign(Math.round(x * 1.2)), sy = Math.sign(Math.round(y * 1.2)); if (sx !== ux){ ux = sx; if (sx) hist.push({d: sx > 0 ? 'R' : 'L', t: agora}); } if (sy !== uy){ uy = sy; if (sy){ hist.push({d: sy > 0 ? 'U' : 'D', t: agora}); const a = hist[hist.length - 2]; if (a && agora - a.t < .32 && 'UD'.includes(a.d)){ J.manPed = agora; J.manTipo = sy > 0 ? 'nose' : 'manual'; } } } if (hist.length > 6) hist.shift(); }
const direcao = () => (inp.y > .4 ? 'U' : inp.y < -.4 ? 'D' : '') + (inp.x > .4 ? 'R' : inp.x < -.4 ? 'L' : '');
const MAPA = {KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'pulo', KeyK: 'pulo', KeyJ: 'flip', KeyL: 'grab', KeyI: 'grind', KeyU: 'manual', KeyE: 'usa', ShiftLeft: 'usa', KeyR: 'volta', KeyP: 'pausa', Escape: 'pausa'};
const digita = t => t && t.closest && t.closest('input');
window.addEventListener('keydown', e => { if (S.demo || digita(e.target)) return; const a = MAPA[e.code]; if (!a) return; if (modo === 'jogo' || a === 'pausa') e.preventDefault(); if (e.repeat) return; if (a === 'pausa'){ if (modo === 'jogo') pausa(); else if (modo === 'pausa' && aoVoltar) aoVoltar(); return; } if (modo !== 'jogo') return; tecl[a] = true; acao(a, true); });
window.addEventListener('keyup', e => { const a = MAPA[e.code]; if (a){ tecl[a] = false; if (modo === 'jogo') acao(a, false); } });
const soltaTudo = () => { for (const k in tecl) tecl[k] = false; for (const k of ['pulo', 'flip', 'grab', 'grind', 'usa']) inp[k] = false; joy.on = false; joy.x = joy.y = 0; };
window.addEventListener('blur', () => { soltaTudo(); if (modo === 'jogo' && !S.demo) pausa(); });
document.addEventListener('visibilitychange', () => { if (document.hidden){ if (iniciado) salva(); if (modo === 'jogo' && !S.demo) pausa(); } });
const lePad = fx.controle({pulo: [0], flip: [2], grab: [1], grind: [3], usa: [5, 7], manual: [4, 6], pausa: [9], up: [12], down: [13], left: [14], right: [15]}, (a, on) => { if (['up', 'down', 'left', 'right'].includes(a)){ pad[a] = on; return; } if (a === 'pausa'){ if (on){ if (modo === 'jogo') pausa(); else if (modo === 'pausa' && aoVoltar) aoVoltar(); } return; } if (modo === 'jogo') acao(a, on); else if (on && a === 'pulo'){ const b = document.querySelector('#ov:not([hidden]) .btn.primary'); if (b) b.click(); } });
for (const [id, a] of [['tPulo', 'pulo'], ['tFlip', 'flip'], ['tGrab', 'grab'], ['tGrind', 'grind'], ['tUsa', 'usa'], ['tMan', 'manual']]){ const b = $(id), v = on => e => { e.preventDefault(); if (modo !== 'jogo') return; if (on && b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch(_){} b.classList.toggle('on', on); acao(a, on); }; b.addEventListener('pointerdown', v(true)); b.addEventListener('pointerup', v(false)); b.addEventListener('pointercancel', v(false)); }
$('tPausa').addEventListener('click', () => pausa());
{ const b = $('base'), i = b.firstElementChild; let id = null; const move = e => { const r = b.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = -(e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1){ x /= l; y /= l; } joy.x = x; joy.y = y; i.style.transform = `translate(${x * R * .6}px,${-y * R * .6}px)`; }; const fim = () => { id = null; joy.on = false; joy.x = joy.y = 0; i.style.transform = ''; };
  b.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; joy.on = true; try { b.setPointerCapture(id); } catch(_){} move(e); }); b.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); }); b.addEventListener('pointerup', fim); b.addEventListener('pointercancel', fim); }
cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !st.classList.contains('toque')) st.classList.add('toque'); });

function acao(a, on){
  if (a === 'volta'){ if (on) volta(); return; }
  if (a === 'manual'){ if (on){ if (J.man){ J.man = null; J.fecha = .02; } else { J.manPed = agora; J.manTipo = inp.y > .4 ? 'nose' : 'manual'; } } return; }
  if (a in inp) inp[a] = on;
  if (a === 'pulo'){ if (J.est === 'cai'){ if (on && J.tc > .5) levanta(); return; } if (!on) pula(); return; }
  if (a === 'usa'){ if (on) usa(); return; }
  if (on && (a === 'flip' || a === 'grab')) J.fila = {a, d: direcao(), t: agora, esp: especialDe(a)};
  if (on && a === 'grind'){ J.grindD = direcao(); J.grindEsp = especialDe('grind'); J.grindT = agora; }
}
function especialDe(tipo){ if (J.esp < 1) return null; const h = hist.filter(x => agora - x.t < .75).slice(-2).map(x => x.d).join(''); const e = D.ESPECIAIS.find(x => x.tipo === tipo && x.seq === h && tem('esp', x.id, x.preco)); return e || null; }

/* ===== Skatista: física ===== */
const J = {p: V(), v: V(), f: V(0, 0, 1), u: V(0, 1, 0), est: 'chao', esp: 0, carga: 0, giro: 0, fakie: false, seg: V(), segF: V(0, 0, 1)};
const n1 = V(), n2 = V(), t1 = V(), t2 = V(), t3 = V(), Q1 = {}, Q2 = {}, Q3 = {}, qt = new T.Quaternion(), mt = new T.Matrix4();
let C = [], usos = {}, OB = null, pontos = 0, SES = null;
function nasce(x, z, ang, y){ const q = W.consulta(x, z, y || 3, 0, Q1), a = ang * PI / 180; J.p.set(x, q.h, z); J.f.set(Math.sin(a), 0, Math.cos(a)); J.v.copy(J.f).multiplyScalar(3); J.u.set(0, 1, 0); Object.assign(J, {ad: J.f.clone(), est: 'chao', giro: 0, fakie: false, vert: null, trk: null, man: null, tr: null, carga: 0, fecha: 0, tAr: 0, fila: null, manPed: -9, grindT: -9, grindCd: 0, parado: false, usaT: -9, saiu: null, tc: 0, yMax: 0, sup: null, inc: 0, pous: 0, remo: 0, invul: .6}); J.seg.copy(J.p); J.segF.copy(J.f); camY = Math.atan2(J.f.x, J.f.z); camP.set(J.p.x - J.f.x * 5, J.p.y + 2.4, J.p.z - J.f.z * 5); C = []; mostraCombo(); }
function volta(){ if (J.est === 'cai') return; falha(true); const i = FASE.inicio; nasce(i[0], i[1], i[2]); }

/* normal da parede mais próxima de uma forma */
function nParede(s, x, z, o){ const dx = x - s.x, dz = z - s.z; if (s.canto){ o.set(dx, 0, dz).normalize(); return o; } const p = dx * s.s + dz * s.c, u = dx * s.c - dz * s.s, a = [u - s.w / 2, -s.w / 2 - u, p - s.p0 - s.d, s.p0 - p]; let k = 0; for (let i = 1; i < 4; i++) if (a[i] > a[k]) k = i; return k === 0 ? o.set(s.c, 0, -s.s) : k === 1 ? o.set(-s.c, 0, s.s) : k === 2 ? o.set(s.s, 0, s.c) : o.set(-s.s, 0, -s.c); }
function nBorda(x, z, o){ const ax = Math.abs(x) - W.lx, az = Math.abs(z) - W.lz; return ax > az ? o.set(-Math.sign(x), 0, 0) : o.set(0, 0, -Math.sign(z)); }
function bate(n){ // rebate na parede sem derrubar
  const vn = J.v.dot(n), sp = J.v.length(); if (vn >= 0) return; J.v.addScaledVector(n, -vn * (vn < -.8 * sp ? 1.45 : 1.12)); J.v.multiplyScalar(vn < -.8 * sp ? .75 : .93); if (vn < -3){ S.sfx('thud'); tremor = Math.min(.25, -vn * .02); if (J.man) J.man.v += rnd(-1, 1) * 1.6; } J.p.addScaledVector(n, .03);
}
const impulso = () => { const c = lim(J.carga / .45, 0, 1); return 4.5 + c * (1.35 + AT.p * 2.2) + (J.esp >= 1 ? .5 : 0); };

function passoChao(dt){
  const q = W.consulta(J.p.x, J.p.z, J.p.y, .35, Q1), n = W.normal(q, n1), plano = n.y > .93; J.sup = q.s; J.inc = Math.hypot(q.gx, q.gz);
  let sp = J.v.length(); if (sp < .05){ J.v.copy(J.f).addScaledVector(n, -J.f.dot(n)).normalize().multiplyScalar(.05); sp = .05; }
  // curva
  const tx = (J.man ? 1.5 : 2.5) * (sp > 8 ? .85 : 1) * (inp.y < -.4 ? 1.55 : 1); if (inp.x) J.v.applyAxisAngle(n, -inp.x * tx * dt);
  // gravidade na rampa
  t1.set(0, -G, 0).addScaledVector(n, G * n.y); J.v.addScaledVector(t1, dt); sp = J.v.length();
  const cruz = 6.8 + AT.v * 3.4, top = cruz * 1.2 + 1.2 + (J.esp >= 1 ? 1.4 : 0); let alvo = inp.pulo ? top : cruz;
  if (inp.pulo){ J.carga += dt; }
  J.remo = Math.max(0, J.remo - dt);
  if (J.parado && (inp.y > .3 || inp.pulo || inp.x)) J.parado = false;
  if (plano && !J.man){
    if (inp.y < -.4 && !inp.x){ sp = Math.max(0, sp - 9 * dt); if (sp < .2) J.parado = true; }
    else if (!J.parado && sp < alvo){ sp += (sp < 4 ? 6.5 : 3.6) * dt; if (!inp.pulo && sp < cruz - .3 && J.remo <= 0 && sp > .8){ J.remo = .85; S.sfx('step', .7, 1.4); } }
  } else if (J.man) sp -= .35 * dt; else if (inp.pulo && sp < top + 2) sp += 1.5 * dt; // bombear a transição
  if (sp > top) sp -= (sp - top) * .35 * dt; if (J.parado) sp = Math.max(0, sp - 12 * dt);
  J.v.setLength(Math.max(.02, sp));
  // anda em passinhos de até 5 cm
  const k = Math.max(1, Math.ceil(sp * dt / .05)), h = dt / k; let m = n;
  for (let i = 0; i < k; i++){
    const x = J.p.x + J.v.x * h, z = J.p.z + J.v.z * h, y = J.p.y + J.v.y * h;
    if (W.fora(x, z)){ bate(nBorda(x, z, t2)); J.p.x = lim(J.p.x, -W.lx + .36, W.lx - .36); J.p.z = lim(J.p.z, -W.lz + .36, W.lz - .36); break; }
    const r = W.consulta(x, z, Math.max(J.p.y, y), J.inc > .6 ? .5 : .33, Q2);
    if (r.parede && r.parede !== J.sup){ nParede(r.parede, J.p.x, J.p.z, t2); bate(t2); if (J.v.dot(t2) >= 0 && W.consulta(J.p.x, J.p.z, J.p.y, .33, Q3).parede) J.p.addScaledVector(t2, .08); break; }
    W.normal(r, n2); const conv = J.v.dot(n2) / (J.v.length() || 1);
    if (r.h < y - .16 || (conv > .22 && (sp > 1.2 || J.inc > 1.1))){
      if (r.s && r.s.tipo === 'quarto' && conv > .5 && J.v.y < .5 && sp < 6.5 && r.h > J.p.y - .7){ J.p.set(x, r.h, z); J.v.addScaledVector(n2, -J.v.dot(n2)).setLength(sp + .4); n1.copy(n2); S.sfx('clack', .5); continue; } // drop na borda
      J.p.x = x; J.p.z = z; J.p.y = Math.max(y, r.h); decola(false); return;
    }
    J.p.set(x, r.h, z); const s0 = J.v.length(); J.v.addScaledVector(n2, -J.v.dot(n2)); if (J.v.lengthSq() > 1e-6) J.v.setLength(s0); J.sup = r.s; J.inc = Math.hypot(r.gx, r.gz); n1.copy(n2);
  }
  J.u.lerp(n1, 1 - Math.exp(-18 * dt)).normalize(); viraPara(J.v, n1, 10 * dt);
  // manual, fim de combo
  if (agora - J.manPed < .5 && !J.man && J.inc < .5 && J.v.length() > 1.6 && !inp.pulo){ J.manPed = -9; J.man = {tipo: J.manTipo || 'manual', b: rnd(-.08, .08), v: 0, t: 0, e: soma(J.manTipo === 'nose' ? 'Nose Manual' : 'Manual', 100)}; J.fecha = 0; S.sfx('clack', .5); }
  if (J.man){ const a = J.man; a.t += dt; a.e.p += 130 * dt; if (equilibra(a, inp.y, .85, dt)) return cai('Perdeu o equilíbrio'); if (J.v.length() < 1.4){ J.man = null; J.fecha = .01; } }
  else if (J.fecha > 0){ J.fecha -= dt; if (J.fecha <= 0) banca(); }
  if (plano && J.est === 'chao' && (J.tSeg = (J.tSeg || 0) + dt) > .4 && !q.s && !W.fora(J.p.x * 1.04, J.p.z * 1.04)){ J.tSeg = 0; J.seg.copy(J.p); J.segF.copy(J.f); }
}
/* gira J.f em torno de n até a direção d */
function viraPara(d, n, passo){ t1.copy(d).addScaledVector(n, -d.dot(n)); if (t1.lengthSq() < 1e-4) return; t1.normalize(); J.f.addScaledVector(n, -J.f.dot(n)); if (J.f.lengthSq() < 1e-4) J.f.copy(t1); J.f.normalize(); const a = Math.atan2(t2.crossVectors(J.f, t1).dot(n), J.f.dot(t1)); J.f.applyAxisAngle(n, Math.abs(a) < passo ? a : Math.sign(a) * passo); }

function equilibra(a, e, dif, dt){ // agulha instável: devolve true se caiu
  const f = (SV.ajuda ? .62 : 1) * dif * (1.25 - AT.e * .75), inst = 1 + a.t * .22; a.v += (a.b * 5.2 * inst + Math.sin(agora * 3.1 + a.t * 5) * 1.1 + rnd(-1, 1) * 4) * f * dt; a.v += e * 7.5 * dt; a.v *= 1 - 1.5 * dt; a.b += a.v * dt; return Math.abs(a.b) > 1;
}

/* sai do chão. pulo = com ollie */
function decola(pulo, vy){
  const s = J.sup; J.saiu = J.p.clone(); J.est = 'ar'; J.tAr = 0; J.giro = 0; J.yMax = J.p.y; J.trk = null; J.fez = pulo; J.manAr = !!J.man && !pulo; J.man = null; J.vert = null; J.fecha = 0; J.y0 = J.p.y;
  if (s && s.tipo === 'quarto' && J.inc > (pulo ? .9 : 1.1) && J.v.y > (pulo ? 1 : .05)){ vertical(s, pulo ? vy * .55 : 0); return; }
  if (pulo){ if (J.v.y < 0) J.v.y *= .3; J.v.y += vy; } J.ad = V(J.v.x, 0, J.v.z); if (J.ad.lengthSq() < .01) J.ad.copy(J.f).setY(0); J.ad.normalize(); J.f.copy(J.ad);
}
function eixosVert(s){ const v = J.vert; v.s = s; if (s.canto){ t1.set(J.p.x - s.x, 0, J.p.z - s.z).normalize(); v.n.copy(t1).negate(); } else v.n.set(-s.s, 0, -s.c); v.l.crossVectors(CIMA, v.n).normalize(); }
function vertical(s, extra){ // ar de vert: preso ao plano da borda, volta para a rampa
  const sp = J.v.length(); J.vert = {n: V(), l: V(), t: 0}; eixosVert(s); const a = J.vert, vl = J.v.dot(a.l), vy = Math.sqrt(Math.max(1, sp * sp - vl * vl)) + extra; a.vl = vl; J.v.copy(a.l).multiplyScalar(vl); J.v.y = vy; a.f0 = J.v.clone().normalize(); a.sg = vl >= 0 ? -1 : 1; if (Math.abs(vl) < .3) a.sg = Math.random() < .5 ? 1 : -1; const yl = s.perfil(s.D - .1, s); a.T = Math.max(.35, (vy + Math.sqrt(Math.max(.1, vy * vy + 2 * G * (J.p.y - yl)))) / G); J.yMax = J.p.y;
}
function pula(){
  const vy = impulso(); J.carga = 0;
  if (J.est === 'chao'){ if (J.parado && J.v.length() < 1){ J.parado = false; return; } J.sup = W.consulta(J.p.x, J.p.z, J.p.y, .35, Q1).s; J.inc = Math.hypot(Q1.gx, Q1.gz); J.fecha = 0; decola(true, vy); S.sfx('clack', 1, .9); S.sfx('whoosh', .35); solta(J.p, 5, '#cbbfa8', 1); return; }
  if (J.est === 'trilho'){ const r = J.tr, s = r.r.lip; sai(); if (s){ J.sup = s; J.v.copy(r.r.dir).multiplyScalar(r.s * r.vel); entraVert(s, vy * .95); } else { J.v.copy(r.r.dir).multiplyScalar(r.s * r.vel); J.v.y = Math.max(0, J.v.y * .4) + vy * .95; if (inp.x){ t1.set(J.v.x, 0, J.v.z).normalize(); t2.crossVectors(t1, CIMA); J.v.addScaledVector(t2, inp.x * 2.4); } arDe(); } J.fez = true; S.sfx('clack', 1, .9); return; }
  if (J.est === 'lip'){ const s = J.tr.r.lip; sai(); J.v.set(0, 0, 0); entraVert(s, 4.4); J.fez = true; S.sfx('clack', 1); return; }
  if (J.est === 'parede'){ const n = J.par.n; J.p.addScaledVector(n, .3); J.v.addScaledVector(n, 3.4); J.v.y = 5.6; J.est = 'ar'; J.tAr = 0; J.giro = 0; J.saiu = J.p.clone(); arDe(); J.fez = true; soma('Wallie', 250); S.sfx('clack', 1); return; }
  // ollie atrasado logo depois de sair da borda
  if (J.est === 'ar' && J.tAr < .14 && !J.fez){ J.v.y += vy * (J.vert ? .55 : 1); J.fez = true; if (J.vert){ const a = J.vert, yl = a.s.perfil(a.s.D - .1, a.s); a.T = a.t + (J.v.y + Math.sqrt(Math.max(.1, J.v.y * J.v.y + 2 * G * (J.p.y - yl)))) / G; } S.sfx('clack', 1, .9); }
}
function arDe(){ J.ad = V(J.v.x, 0, J.v.z); if (J.ad.lengthSq() < .01) J.ad.copy(J.f).setY(0); J.ad.normalize(); J.f.copy(J.ad); J.vert = null; }
function entraVert(s, vy){ const vl = J.v.clone(); J.est = 'ar'; J.tAr = 0; J.giro = 0; J.saiu = J.p.clone(); J.vert = {n: V(), l: V(), t: 0}; eixosVert(s); const a = J.vert, l = vl.dot(a.l); J.v.copy(a.l).multiplyScalar(l); J.v.y = vy; a.f0 = J.v.clone().normalize(); a.sg = l >= 0 ? -1 : 1; a.T = Math.max(.35, 2 * vy / G + .14); poeVert(); J.yMax = J.p.y; }
function poeVert(){ const a = J.vert, s = a.s; let pc = s.D - .1; if (J.v.y > 0 && J.p.y < s.H + .05){ const h = Math.max(0, Math.min(s.H, J.p.y - .05)); pc = Math.min(pc, Math.sqrt(Math.max(0, s.R * s.R - (s.R - h) * (s.R - h)))); } if (s.canto){ const r = s.a + pc; t1.set(J.p.x - s.x, 0, J.p.z - s.z).normalize(); J.p.x = s.x + t1.x * r; J.p.z = s.z + t1.z * r; } else { const dx = J.p.x - s.x, dz = J.p.z - s.z, u = dx * s.c - dz * s.s; J.p.x = s.x + pc * s.s + u * s.c; J.p.z = s.z + pc * s.c - u * s.s; } }

function passoAr(dt){
  J.tAr += dt; J.v.y -= G * dt; J.yMax = Math.max(J.yMax, J.p.y); J.grindCd -= dt;
  // giro do jogador, com ajuda para alinhar no fim
  const vg = (6.4 + AT.g * 4.4) * (J.esp >= 1 ? 1.12 : 1), travaG = J.trk && J.trk.m && J.trk.m.mortal; if (inp.x && !travaG){ J.gv = lim((J.gv || 0) - inp.x * 60 * dt, -vg, vg); if (Math.sign(J.gv) === Math.sign(inp.x)) J.gv = -inp.x * 2; } else { const al = Math.round(J.giro / PI) * PI, e = al - J.giro; J.gv = lim(e * 11, -7.5, 7.5); } J.giro += J.gv * dt;
  const a = J.vert;
  if (a){
    a.t += dt; J.p.addScaledVector(J.v, dt); const q = W.consulta(J.p.x, J.p.z, J.p.y + 1.5, 0, Q1);
    if (q.s !== a.s && q.s && q.s.tipo === 'quarto' && Math.abs(q.s.H - a.s.H) < .5){ const l = J.v.dot(a.l); const n0 = a.n.clone(); eixosVert(q.s); if (n0.dot(a.n) > .1){ const y = J.v.y; J.v.copy(a.l).multiplyScalar(l); J.v.y = y; a.f0.copy(J.v).setY(Math.abs(y) + .5).normalize(); } else { a.n.copy(n0); } }
    else if (a.s.canto && q.s === a.s){ const l = J.v.dot(a.l), y = J.v.y; eixosVert(a.s); J.v.copy(a.l).multiplyScalar(l); J.v.y = y; }
    const dentro = q.s && q.s.tipo === 'quarto'; if (dentro) poeVert(); a.fora = !dentro; if (W.fora(J.p.x, J.p.z)) bate(nBorda(J.p.x, J.p.z, t2));
    t3.copy(a.fora ? CIMA : a.n); J.u.lerp(t3, 1 - Math.exp(-11 * dt)).normalize();
    J.f.copy(a.f0).addScaledVector(a.n, -a.f0.dot(a.n)).normalize().applyAxisAngle(a.n, a.sg * PI * ease(lim(a.t / a.T, 0, 1))); if (a.fora) J.f.copy(J.ad && 0 ? J.ad : J.v).setY(0); J.f.addScaledVector(J.u, -J.f.dot(J.u)); if (J.f.lengthSq() < 1e-4) J.f.set(J.u.z, 0, -J.u.x); J.f.normalize();
    manobraAr(dt); if (J.est !== 'ar') return; if (inp.grind && tentaTrilho()) return;
    const r = W.consulta(J.p.x, J.p.z, J.p.y, .6, Q2); if (J.p.y <= r.h && J.v.y <= 0) pousa(r); else if (J.p.y < r.h) J.p.y = r.h; return;
  }
  const k = Math.max(1, Math.ceil(J.v.length() * dt / .07)), h = dt / k;
  for (let i = 0; i < k; i++){
    const x = J.p.x + J.v.x * h, z = J.p.z + J.v.z * h, y = J.p.y + J.v.y * h;
    if (W.fora(x, z)){ if (inp.grind && tentaParede()) return; bate(nBorda(x, z, t2)); arGuarda(); J.p.y += J.v.y * h; break; }
    const r = W.consulta(x, z, y, J.v.y > 1 ? .28 : .4, Q1);
    if (r.parede){ const s = r.parede, dx = J.p.x - s.x, dz = J.p.z - s.z, pl = dx * s.s + dz * s.c, ul = dx * s.c - dz * s.s, sobre = s.perfil && (s.canto ? true : Math.abs(ul) < s.w / 2 && pl > s.p0 - .12 && pl < s.p0 + s.d);
      if (sobre){ const t = W.consulta(x, z, y + 9, 0, Q2); J.p.set(x, t.h, z); return pousa(t); }
      if (inp.grind && tentaParede()) return; if (s.y0 - y < .75 && s.plano && J.v.y < 2 && J.v.y > -5 && s.y0 < 2.2 && s.base < 0){ J.p.y = s.y0 + .02; J.v.y = Math.max(0, J.v.y); continue; } // raspou na quina: sobe
      bate(nParede(s, J.p.x, J.p.z, t2)); arGuarda(); J.p.y += J.v.y * h; break; }
    J.p.set(x, y, z); if (y <= r.h && J.v.y <= .5){ J.p.y = r.h; return pousa(r); } if (y < r.h) J.p.y = r.h;
  }
  // corpo acompanha o chão que vem aí
  const g = W.consulta(J.p.x + J.v.x * .12, J.p.z + J.v.z * .12, J.p.y, .5, Q2); if (J.p.y - g.h < 1.6 && J.v.y < 0) W.normal(g, t3); else t3.copy(J.p.y - g.h > .2 ? CIMA : J.u); J.u.lerp(t3, 1 - Math.exp(-7 * dt)).normalize(); J.f.copy(J.ad).addScaledVector(J.u, -J.ad.dot(J.u)).normalize();
  manobraAr(dt); if (J.est === 'ar' && inp.grind) tentaTrilho() || tentaParede();
}
const arGuarda = () => { if (J.v.x * J.v.x + J.v.z * J.v.z > .04) J.ad.set(J.v.x, 0, J.v.z).normalize(); };

function manobraAr(dt){
  const t = J.trk;
  if (t){ t.t += dt;
    if (t.a === 'flip'){ if (J.fila && J.fila.a === 'flip' && !J.fila.esp && !t.dup && !t.m.mortal && t.t > t.d * .22 && t.t < t.d * .8 && J.fila.d === t.dir){ J.fila = null; t.dup = true; t.d *= 1.5; t.t *= 1.0; t.voltas = 2; t.e.n = t.m.n + ' duplo'; t.e.p *= 1.9; S.sfx('flip', 1, 1.3); } if (t.t >= t.d){ J.trk = null; S.sfx('clack', .5, 1.3); } }
    else { t.e.p = (t.m.p * .45 + t.m.p * 1.15 * Math.min(t.t, 2.2)) * t.k; if (!inp.grab || t.sol){ t.sol = (t.sol || 0) + dt; if (t.sol > .13) J.trk = null; } }
  }
  if (!J.trk && J.fila && agora - J.fila.t < .3 && J.tAr > .03){ const f = J.fila; J.fila = null; const m = f.esp || (f.a === 'flip' ? D.FLIPS : D.GRABS)[f.d]; const e = soma(m.n, m.p, !!f.esp); J.trk = {a: f.a, m, dir: f.d, t: 0, d: (m.d || 0) * (1.1 - AT.g * .25), voltas: 1, e, k: e.k, esp: !!f.esp}; J.fez = true; S.sfx(f.esp ? 'power' : f.a === 'flip' ? 'flip' : 'whoosh', .8, 1.2); if (f.esp){ grita(m.n + '!', ''); solta(t1.copy(J.p).setY(J.p.y + .8), 26, FESTA, 4); hist = []; } }
}

function pousa(r){
  W.normal(r, n2); const imp = -J.v.dot(n2), t = J.trk, dv = J.vert; J.sup = r.s; J.inc = Math.hypot(r.gx, r.gz);
  const al = J.giro - Math.round(J.giro / PI) * PI, meias = Math.round(J.giro / PI);
  if (t && t.a === 'flip' && t.t < t.d * .72) return cai('O flip não fechou'); if (t && t.a === 'grab' && inp.grab && !J.manAr) return cai('Solte o grab antes'); if (Math.abs(al) > .98) return cai('Caiu torto');
  if (dv && dv.fora && J.yMax - J.p.y > 7) return cai('Passou da rampa');
  J.trk = null; const sp = J.v.length(); J.v.addScaledVector(n2, -J.v.dot(n2)); if (dv && !dv.fora) J.v.setLength(Math.max(3, Math.min(sp, 15))); else if (J.v.length() < 1) J.v.copy(J.f).setLength(1.2);
  contaGiro(meias); if (meias % 2) J.fakie = !J.fakie; J.f.copy(J.v).normalize(); J.giro = 0; J.gv = 0; J.est = 'chao'; J.pous = .28; J.u.lerp(n2, .6).normalize(); if (inp.pulo) J.carga = .05; J.tPouso = agora; J.deVert = !!dv && J.inc > .4;
  if (dv && J.yMax - dv.s.H > 1.6 && C.length){ const m = J.yMax - dv.s.H; soma('Aéreo de ' + m.toFixed(1).replace('.', ',') + ' m', Math.round(m * 120)); } if (dv){ J.alt = J.yMax - dv.s.H; evento('altura', J.alt); }
  confereVao(); S.sfx('clack', lim(imp * .12, .35, 1), .8); S.sfx('step', 1); if (imp > 5){ tremor = Math.min(.16, imp * .012); solta(J.p, 8, '#b8ad9a', 1.6); fx.vibrar(18); }
  J.vert = null; if (J.manAr){ J.manPed = agora; J.manTipo = 'manual'; J.manAr = false; }
  if (agora - J.usaT < .2 && J.deVert) reverte(); if (C.length) J.fecha = .24; else evento('pouso');
}
function contaGiro(m){ const g = Math.abs(m) * 180; if (g >= 180 && (J.tAr > .25)) soma(g + '°', {180: 100, 360: 300, 540: 600, 720: 1100, 900: 1900, 1080: 3000}[g] || 4000); }
function reverte(){ J.usaT = -9; J.fakie = !J.fakie; J.rev = .35; soma('Revert', 100); J.fecha = .4; S.sfx('break', .4, 1.6); solta(J.p, 10, '#ddd', 1.5); }

/* ===== Trilhos, bordas e muros ===== */
function tentaTrilho(){
  if (J.grindCd > 0) return false; let best = null, bd = 9; const p = J.p;
  for (const r of W.trilhos){ const dx = p.x - r.a.x, dy = p.y - r.a.y, dz = p.z - r.a.z, t = lim(dx * r.dir.x + dy * r.dir.y + dz * r.dir.z, 0, r.L), rx = r.a.x + r.dir.x * t, ry = r.a.y + r.dir.y * t, rz = r.a.z + r.dir.z * t, dh = Math.hypot(p.x - rx, p.z - rz), dv = p.y - ry; if (dh > 1.05 || dv < -.5 || dv > .85 || (J.v.y > 4.5 && !r.lip)) continue; if (r.lip && !J.vert && J.v.y < -6) continue; const hv = Math.hypot(J.v.x, J.v.z), cs = hv > 2 ? Math.abs(J.v.x * r.dir.x + J.v.z * r.dir.z) / hv : 1; if (cs < .3 && !r.lip && r.L < 3.2) continue; const d = dh + Math.abs(dv) * .6 + (1 - cs) * .9; if (d < bd){ bd = d; best = {r, t}; } }
  if (!best) return false; const r = best.r, vh = Math.hypot(J.v.x, J.v.z), al = J.v.dot(r.dir); if (J.trk && J.trk.a === 'flip' && J.trk.t < J.trk.d * .6) return false;
  const m = Math.round(J.giro / PI); if (J.saiu && J.tAr > .25) contaGiro(m); if (m % 2) J.fakie = !J.fakie; J.trk = null; confereVao();
  if (r.lip && J.vert && Math.abs(J.v.dot(J.vert.l)) < 2.4){ const d = J.grindD || '', q = D.LIPS[d] || D.LIPS['']; J.est = 'lip'; eixosVert(r.lip); J.tr = {r, t: best.t, b: rnd(-.12, .12), v: 0, tipo: q, e: soma(q.n, q.p), n: J.vert.n.clone(), tm: 0}; J.tr.t0 = 0; J.giro = 0; J.vert = null; S.sfx('capture'); fx.vibrar(25); return true; }
  const esp = J.grindEsp && agora - J.grindT < 1.2 ? J.grindEsp : null, q = esp || D.GRINDS[J.grindD || ''] || D.GRINDS['']; const sg = Math.abs(al) > .8 ? Math.sign(al) : (Math.sign(J.f.dot(r.dir)) || 1);
  J.tr = {r, t: best.t, s: sg, vel: lim(Math.max(Math.abs(al), vh * .85, 5.2), 5, 14), b: rnd(-.14, .14), v: 0, tipo: q, e: soma(q.n, q.p, !!esp), tm: 0, m: 0}; J.est = 'trilho'; J.vert = null; J.giro = 0; J.grindEsp = null; J.saiu = null; t1.copy(r.dir).multiplyScalar(sg); J.f.copy(t1); if (esp) grita(q.n + '!', '');
  S.sfx('clack', 1, 1.5); S.sfx('zap', .3, .6); fx.vibrar(25); return true;
}
function sai(){ J.grindCd = .28; J.est = 'ar'; J.tAr = 0; J.giro = 0; J.gv = 0; J.yMax = J.p.y; J.saiu = J.p.clone(); J.trk = null; J.man = null; J.carga = 0; }
function passoTrilho(dt){
  const a = J.tr; a.t0 = 1; a.tm += dt; if (inp.pulo) J.carga += dt; const r = a.r; a.vel = Math.max(3.4, a.vel - G * r.dir.y * a.s * dt * .6 - .25 * dt); a.t += a.s * a.vel * dt; a.m += a.vel * dt; evento('grind', a.vel * dt); a.e.p += a.tipo.p * .95 * dt * a.e.k;
  J.u.lerp(CIMA, 1 - Math.exp(-14 * dt)).normalize(); t1.copy(r.dir).multiplyScalar(a.s); viraPara(t1, J.u, 16 * dt); t1.copy(r.dir).multiplyScalar(a.s);
  t2.copy(r.a).addScaledVector(r.dir, lim(a.t, 0, r.L)); t2.y -= .03; J.p.lerp(t2, 1 - Math.exp(-40 * dt)); J.v.copy(t1).multiplyScalar(a.vel);
  if (Math.random() < dt * 46) solta(J.p, a.tipo.fogo ? 5 : 2, a.tipo.fogo ? ['#ff7a1a', '#ffd23f', '#ff3b2e'] : ['#fff3b0', '#ffb84a'], 1.5, 2.4);
  if (equilibra(a, inp.x, a.tipo.p > 900 ? 1 : .9, dt)) return cai('Escorregou do trilho');
  if (a.t < 0 || a.t > r.L){ // emenda no próximo trecho ou sai voando
    const fim = a.t < 0 ? r.a : r.b; for (const o of W.trilhos){ if (o === r || !!o.lip !== !!r.lip) continue; for (const [pt, s, t0] of [[o.a, 1, 0], [o.b, -1, o.L]]) if (pt.distanceTo(fim) < .5 && t1.dot(o.dir) * s > .45){ a.r = o; a.t = t0; a.s = s; return; } }
    const lp = r.lip; sai(); J.p.copy(fim); J.v.copy(t1).multiplyScalar(a.vel); J.v.y = Math.max(J.v.y, 0) + 1.7; if (lp){ eixosVertTmp(lp); J.v.addScaledVector(t3, 1.2); } arDe(); J.fez = true;
  }
}
function eixosVertTmp(s){ if (s.canto) t3.set(s.x - J.p.x, 0, s.z - J.p.z).normalize(); else t3.set(-s.s, 0, -s.c); }
function passoLip(dt){
  const a = J.tr, r = a.r; a.tm += dt; a.e.p += a.tipo.p * .8 * dt; t2.copy(r.a).addScaledVector(r.dir, a.t); J.p.lerp(t2, 1 - Math.exp(-22 * dt)); J.v.set(0, 0, 0); J.u.lerp(CIMA, 1 - Math.exp(-9 * dt)).normalize(); viraPara(t1.copy(a.n).negate(), J.u, 9 * dt); if (inp.pulo) J.carga += dt;
  if (equilibra(a, inp.x, .95, dt)) return cai('Perdeu a borda'); if (!inp.grind && a.tm > .25){ const s = r.lip; sai(); J.v.set(0, 0, 0); entraVert(s, 1.6); J.grindCd = .6; J.fez = true; }
}
function tentaParede(){
  if (J.grindCd > 0 || J.p.y < .25 || J.vert) return false; const vh = Math.hypot(J.v.x, J.v.z); if (vh < 3.5) return false; let n = null;
  if (Math.abs(J.p.x) > W.lx - .95 || Math.abs(J.p.z) > W.lz - .95){ if (J.p.y < 2.3) n = nBorda(J.p.x, J.p.z, V()); }
  else for (const [a, b] of [[.75, 0], [-.75, 0], [0, .75], [0, -.75]]){ const q = W.consulta(J.p.x + a, J.p.z + b, J.p.y, .3, Q3); if (q.parede && q.parede.y0 > J.p.y + .9){ n = nParede(q.parede, J.p.x, J.p.z, V()); break; } }
  if (!n) return false; const vn = J.v.dot(n); if (vn > .6 || -vn > vh * .93) return false; J.v.addScaledVector(n, -vn); const y = J.v.y; J.v.y = 0; J.v.setLength(Math.max(5, vh * .92)); J.v.y = Math.max(y, 1.6); J.est = 'parede'; J.par = {n, t: 0, e: soma('Wallride', 200)}; J.trk = null; J.giro = 0; S.sfx('whoosh', 1, .6); fx.vibrar(20); return true;
}
function passoParede(dt){
  const a = J.par; a.t += dt; a.e.p += 220 * dt; const solto = !(Math.abs(J.p.x - a.n.x * .2) > W.lx - .12 || Math.abs(J.p.z - a.n.z * .2) > W.lz - .12) && !W.consulta(J.p.x - a.n.x * .16, J.p.z - a.n.z * .16, J.p.y, .3, Q3).parede; if (solto) J.p.addScaledVector(a.n, -3 * dt); J.v.y -= G * .42 * dt; if (inp.pulo) J.carga += dt; const x = J.p.x + J.v.x * dt, z = J.p.z + J.v.z * dt, b = W.fora(x - a.n.x * .7, z - a.n.z * .7), q = W.consulta(x - a.n.x * .9, z - a.n.z * .9, J.p.y, .3, Q3), ch = W.consulta(x, z, J.p.y, .3, Q1); J.p.y += J.v.y * dt; J.p.x = lim(x, -W.lx + .15, W.lx - .15); J.p.z = lim(z, -W.lz + .15, W.lz - .15);
  t3.copy(a.n).multiplyScalar(.9).add(CIMA).normalize(); J.u.lerp(t3, 1 - Math.exp(-10 * dt)).normalize(); viraPara(J.v, J.u, 14 * dt); if (Math.random() < dt * 20) solta(J.p, 1, '#ddd', .8);
  if (J.p.y <= ch.h){ J.p.y = ch.h; J.est = 'ar'; J.tAr = .2; J.saiu = null; arDe(); return pousa(ch); } if ((!b && !q.parede) || a.t > 1.5 || (ch.parede)){ J.est = 'ar'; J.tAr = 0; J.saiu = null; J.v.addScaledVector(a.n, 1.4); J.p.addScaledVector(a.n, .3); J.grindCd = .4; arDe(); J.fez = true; }
}

/* ação contextual: falar, revert, transferir, elevador */
function usa(){
  J.usaT = agora; if (J.est === 'chao'){ if (agora - J.tPouso < .24 && J.deVert && C.length) return reverte(); if (perto) return perto(); }
  if (J.est === 'ar') transfere();
}
function transfere(){ // procura descida ou plataforma à frente e mira nela
  const a = J.vert; if (a) t3.copy(a.n).negate(); else t3.copy(J.ad); let alvo = null;
  for (let d = a ? .25 : 1; d < 7; d += .2){ const x = J.p.x + t3.x * d, z = J.p.z + t3.z * d; if (W.fora(x, z)) break; const q = W.consulta(x, z, J.p.y + 2, 0, Q3), k = q.gx * t3.x + q.gz * t3.z; if (q.s && q.s.tipo === 'quarto' && k < -1.2 && q.h > .8){ alvo = {d: d + .12, h: q.h, s: q.s}; break; } }
  if (!alvo && a){ const d = a.s.D ? 1.1 : 1, q = W.consulta(J.p.x + t3.x * d, J.p.z + t3.z * d, J.p.y + 2, 0, Q3); if (!W.fora(J.p.x + t3.x * d, J.p.z + t3.z * d) && q.h > 1) alvo = {d, h: q.h}; }
  if (!alvo) return; const disc = J.v.y * J.v.y + 2 * G * (J.p.y - alvo.h); if (disc < 0) return; const tt = (J.v.y + Math.sqrt(disc)) / G; if (tt < .12) return; const l = a ? J.v.dot(a.l) : 0, y = J.v.y; if (a) J.v.copy(a.l).multiplyScalar(l * .5); else J.v.set(0, 0, 0); J.v.addScaledVector(t3, alvo.d / tt); J.v.y = y; J.ad = t3.clone(); J.vert = null; J.fez = true; J.f.copy(t3); soma(alvo.s ? (a ? 'Spine Transfer' : 'Acid Drop') : 'Saída na plataforma', alvo.s ? 500 : 100); S.sfx('whoosh', 1, 1.3);
}

/* ===== Queda ===== */
function cai(txt){ if (J.invul > 0 && !txt) return; J.est = 'cai'; J.tc = 0; J.tr = null; J.man = null; J.vert = null; J.trk = null; J.giro = 0; J.carga = 0; J.gq = [rnd(-5, 5), rnd(3, 7)]; J.v.multiplyScalar(.6); J.v.y = Math.max(1.6, J.v.y * .2); J.bd = {p: J.p.clone().setY(J.p.y + .2), v: V(J.v.x * .7 + rnd(-2, 2), rnd(3, 5), J.v.z * .7 + rnd(-2, 2)), r: rnd(5, 11)}; falha(); grita(txt, '', true); S.sfx('hurt'); S.sfx('break', .8, .8); tremor = .3; fx.vibrar([60, 40, 80]); J.esp = Math.max(0, J.esp - .45); evento('queda'); }
function passoQueda(dt){ J.tc += dt; J.v.y -= G * dt; const x = J.p.x + J.v.x * dt, z = J.p.z + J.v.z * dt; if (!W.fora(x, z)){ const q = W.consulta(x, z, J.p.y, .5, Q1); if (q.parede){ J.v.x *= -.3; J.v.z *= -.3; } else { J.p.x = x; J.p.z = z; } } else { J.v.x *= -.3; J.v.z *= -.3; } J.p.y += J.v.y * dt; const c = W.consulta(J.p.x, J.p.z, J.p.y, .6, Q1); if (J.p.y < c.h){ J.p.y = c.h; if (J.v.y < -2) S.sfx('thud'); J.v.y = J.v.y < -3 ? -J.v.y * .25 : 0; J.v.x *= 1 - 5 * dt; J.v.z *= 1 - 5 * dt; } J.u.lerp(CIMA, 4 * dt).normalize();
  const b = J.bd; b.v.y -= G * dt; b.p.addScaledVector(b.v, dt); const q = W.consulta(b.p.x, b.p.z, b.p.y, .5, Q2); if (b.p.y < q.h + .05){ b.p.y = q.h + .05; b.v.y *= -.4; b.v.x *= .7; b.v.z *= .7; b.r *= .6; if (b.v.y > 1) S.sfx('clack', .4); } if (J.tc > 1.7) levanta(); }
function levanta(){ $('vidro').style.opacity = .55; J.p.copy(J.seg); const q = W.consulta(J.p.x, J.p.z, J.p.y + .5, 0, Q1); J.p.y = q.h; J.f.copy(J.segF); J.v.copy(J.f).multiplyScalar(3); J.u.set(0, 1, 0); J.est = 'chao'; J.invul = .6; J.fakie = false; J.giro = 0; J.fecha = 0; J.parado = false; J.manPed = -9; J.trk = null; gira.rotation.set(0, 0, 0); camP.set(J.p.x - J.f.x * 5, J.p.y + 2.4, J.p.z - J.f.z * 5); camY = Math.atan2(J.f.x, J.f.z); }

/* ===== Combo ===== */
const FATOR = [1, .75, .5, .25, .1];
function soma(n, p, esp){ const u = usos[n] || 0, k = esp ? 1 : FATOR[Math.min(u, 4)]; usos[n] = u + 1; const e = {n, p: p * k, k}; C.push(e); J.fecha = 0; evento('trick', n); return e; }
const baseC = () => C.reduce((s, e) => s + e.p, 0);
function banca(){ J.fecha = 0; if (!C.length) return; const t = Math.round(baseC() * C.length), l = C.map(e => e.n); C = []; usos = reduz(usos); pontos += t; J.esp = lim(J.esp + t / (5200 - AT.s * 2600), 0, 1); mostraFim(t, l, true); if (t > SV.combo){ SV.combo = t; if (t > 1500) S.toast('Novo melhor combo: ' + dp(t)); } S.sfx(t > 5000 ? 'power' : 'coin', 1, 1); fx.vibrar(20); if (!S.demo){ ganhaXp(Math.min(900, t / 30)); SV.grana += Math.min(500, Math.floor(t / 70)); } evento('banca', t, l); J.espT = 0; }
const reduz = u => { const o = {}; for (const k in u) if (u[k] > 1) o[k] = u[k] - 1; return o; };
function falha(quieto){ if (C.length && !quieto) mostraFim(Math.round(baseC() * C.length), C.map(e => e.n), false); C = []; usos = {}; J.fecha = 0; }
function ganhaXp(x){ const a = nivel(); SV.xp += x; const b = nivel(); if (b > a){ SV.pts += (b - a) * 2; grita('Nível ' + b + '!', '+2 pontos de atributo na oficina'); S.sfx('oneup'); solta(t1.copy(J.p).setY(J.p.y + 1), 40, FESTA, 5); } }
function confereVao(){ if (!J.saiu) return; const a = J.saiu, b = J.p, em = (r, p) => p.x >= r[0] && p.x <= r[2] && p.z >= r[1] && p.z <= r[3]; for (const v of FASE.vaos){ if ((em(v.de, a) && em(v.para, b)) || (v.volta && em(v.para, a) && em(v.de, b))){ soma(v.nome, v.pts); const k = FASE.id + '.' + v.id; if (!SV.vaos[k] && !S.demo){ SV.vaos[k] = 1; SV.grana += 100; grita('Vão encontrado!', v.nome + ' · $ 100'); } else grita(v.nome, '+' + v.pts); S.sfx('score'); evento('vao', v.id); } } J.saiu = null; }

/* ===== Objetivos ===== */
let npcs = [], itens = [], perto = null;
const fimT = new T.Vector3();
function texLetra(t, cor){ const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.font = '900 112px "Bricolage Grotesque",Impact,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.strokeStyle = '#1a1030'; q.lineWidth = 22; q.strokeText(t, 64, 68); q.strokeStyle = '#fff'; q.lineWidth = 10; q.strokeText(t, 64, 68); q.fillStyle = cor; q.fillText(t, 64, 68); return new T.CanvasTexture(c); }
const sprite = (t, cor, e) => { const s = new T.Sprite(new T.SpriteMaterial({map: texLetra(t, cor), transparent: true, depthWrite: false})); s.scale.setScalar(e); return s; };
const halo = (cor, e) => { const s = new T.Sprite(new T.SpriteMaterial({map: D.brilho(), color: cor, transparent: true, opacity: .6, depthWrite: false, blending: T.AdditiveBlending})); s.scale.setScalar(e); return s; };
function poeItem(tipo, pos, o){
  const g = new T.Group(), m = (geo, c, y, e) => { const x = new T.Mesh(geo, new T.MeshStandardMaterial({color: c, roughness: .5, emissive: e || c, emissiveIntensity: .25})); x.position.y = y || 0; x.castShadow = true; g.add(x); return x; };
  if (tipo === 'letra'){ g.add(halo('#ffd23f', 2.3), sprite(o.l, '#ffd23f', 1.25)); }
  else if (tipo === 'grana'){ const x = m(new T.BoxGeometry(.6, .32, .12), '#35c46a'); const f = sprite('$', '#9bffb0', .5); f.position.z = 0; g.add(halo('#7dffa0', 1.4), f); x.renderOrder = 1; }
  else if (tipo === 'fita'){ m(new T.BoxGeometry(.72, .42, .14), '#7a2bd0'); m(new T.BoxGeometry(.46, .18, .16), '#f4f1ea', .03); for (const s of [-.12, .12]){ const r = m(new T.CylinderGeometry(.06, .06, .18, 12), '#20242c', .03); r.rotation.x = PI / 2; r.position.x = s; } g.add(halo('#d08bff', 2.4)); }
  else { if (o.obj === 'lata'){ m(new T.CylinderGeometry(.14, .14, .42, 14), '#ff4d8e'); m(new T.CylinderGeometry(.09, .13, .08, 14), '#e8ecf2', .25); m(new T.CylinderGeometry(.045, .045, .08, 10), '#fff', .32); } else if (o.obj === 'coco'){ const c = m(new T.SphereGeometry(.28, 16, 12), '#5fb34a'); c.scale.y = 1.12; m(new T.CylinderGeometry(.1, .1, .04, 12), '#f7f1df', .3); m(new T.CylinderGeometry(.015, .015, .3, 6), '#ff4d5e', .42); } else { m(new T.ConeGeometry(.24, .6, 16), '#ff7a1a', .05); m(new T.CylinderGeometry(.15, .18, .1, 16), '#fff', .02); m(new T.BoxGeometry(.5, .05, .5), '#ff7a1a', -.25); } g.add(halo('#fff0a0', 1.7)); }
  g.position.set(...pos); W.cena.add(g); const it = Object.assign({tipo, g, pos: V(...pos), y: pos[1]}, o); itens.push(it); return it;
}
const tiraItem = it => { W.cena.remove(it.g); itens = itens.filter(x => x !== it); };
function montaObjetivos(){
  npcs = []; itens = []; const f = FASE;
  if (!SES) f.objetivos.forEach((o, i) => { if (!o.npc) return; const al = o.npc.length > 2, x = o.npc[0], z = al ? o.npc[2] : o.npc[1], b = D.criaSkatista(D.visualAleatorio(i * 7 + D.FASES.indexOf(f) * 31 + 5), {shape: pega(D.SHAPES).id, truck: 't0', roda: pega(D.RODAS).id, lixa: 'l0'}); const p = D.copiaPose(i % 2 ? D.POSES.joia : D.POSES.parado); b.skate.visible = true; b.pose(p, {x: .34, y: .4, z: .05, pitch: PI / 2, yaw: PI / 2}); const g = assa(b), y = W.consulta(x, z, al ? o.npc[1] : .6, .5, Q1).h; g.position.set(x, y, z); W.cena.add(g); const s = sprite(fez(f.id, o.id) ? '✓' : o.tipo === 'camp' ? '★' : '!', fez(f.id, o.id) ? '#9be15d' : '#ffd23f', .8); s.position.set(x, y + 2.35, z); W.cena.add(s); npcs.push({o, g, s, p: V(x, y, z)}); });
  if (!SES && !fez(f.id, 'fita')) poeItem('fita', f.fita, {}); f.grana.forEach((p, i) => { if (!SES && (SV.colh[f.id] || []).includes(i)) return; if (SES) return; poeItem('grana', p, {i}); });
}
function comecaObj(o){ // o relógio começa aqui
  limpaObj(); fala = null; OB = {o, t: o.tempo, pego: 0, m: 0, lista: (o.lista || []).slice(), volta: 1, notas: [], ok: []}; pontos = 0; usos = {}; C = [];
  if (o.tipo === 'letras') o.pos.forEach((p, i) => poeItem('letra', p, {l: o.palavra[i], i, ob: 1})); if (o.tipo === 'coleta') o.pos.forEach((p, i) => poeItem('obj', p, {obj: o.obj, i, ob: 1}));
  modoJogo(); grita(o.nome, textoAlvo(o)); S.sfx('power');
}
function limpaObj(){ itens.filter(i => i.ob).forEach(tiraItem); OB = null; }
const textoAlvo = o => ({pontos: () => `Faça ${dp(o.alvo)} pontos`, letras: () => o.combo ? 'Todas as letras no mesmo combo' : 'Pegue as 5 letras', coleta: () => `Recolha ${(o.pos || []).length}`, grind: () => `${o.alvo} m de grind no total`, manobras: () => o.lista.join(', '), combo: () => `Um combo de ${dp(o.alvo)} pontos`, altura: () => `Suba ${String(o.alvo).replace('.', ',')} m acima da borda`, vao: () => FASE.vaos.find(v => v.id === o.vao).nome, fita: () => 'Uma fita roxa brilha em algum lugar alto', camp: () => 'Duas voltas de 1 minuto; vale a melhor'})[o.tipo]();
function evento(t, a, b){
  if (!OB) return; const o = OB.o;
  if (t === 'banca'){ if (o.tipo === 'pontos' && pontos >= o.alvo) return venceu(); if (o.tipo === 'combo' && a >= o.alvo) return venceu(); if (o.tipo === 'manobras'){ for (const n of b){ const base = n.replace(' duplo', ''), i = OB.lista.indexOf(base); if (i >= 0){ OB.lista.splice(i, 1); OB.ok.push(base); S.sfx('score'); } } if (!OB.lista.length) return venceu(); } if (o.tipo === 'altura' && OB.alto >= o.alvo) return venceu(); if (o.tipo === 'vao' && OB.vao) return venceu(); if (o.tipo === 'letras' && o.combo && OB.pego === 5) return venceu(); if (o.combo) zeraLetras(); }
  if (t === 'pouso' && o.tipo === 'altura' && OB.alto >= o.alvo) return venceu();
  if (t === 'altura' && o.tipo === 'altura'){ OB.alto = Math.max(OB.alto || 0, a); if (a < o.alvo && a > .4) S.toast('Altura: ' + a.toFixed(1).replace('.', ',') + ' m'); }
  if (t === 'grind' && o.tipo === 'grind'){ OB.m += a; if (OB.m >= o.alvo) return venceu(); } if (t === 'vao' && o.tipo === 'vao' && a === o.vao) OB.vao = true; if (t === 'queda'){ OB.vao = false; OB.alto = 0; if (o.combo) zeraLetras(); }
}
function zeraLetras(){ if (!OB.pego) return; OB.pego = 0; itens.filter(i => i.ob).forEach(tiraItem); OB.o.pos.forEach((p, i) => poeItem('letra', p, {l: OB.o.palavra[i], i, ob: 1})); S.toast('O combo acabou: as letras voltaram'); }
function venceu(){ const o = OB.o, novo = !fez(FASE.id, o.id), k = D.FASES.indexOf(FASE) + 1; limpaObj(); if (novo){ (SV.feitos[FASE.id] = SV.feitos[FASE.id] || []).push(o.id); SV.grana += o.paga; if (o.tipo === 'camp') SV.pts += 2; } else SV.grana += Math.round(o.paga * .15); grita('Objetivo cumprido!', novo ? `${o.nome} · ${D.grana(o.paga)}` : `De novo! ${D.grana(o.paga * .15)}`); S.sfx('win'); fx.vibrar([40, 40, 80]); solta(t1.copy(J.p).setY(J.p.y + 1), 70, FESTA, 6); if (novo) setTimeout(() => ganhaXp(160 + k * 180), 900); const n = npcs.find(x => x.o === o); if (n && novo){ W.cena.remove(n.s); n.s = sprite('✓', '#9be15d', .8); n.s.position.copy(n.p).setY(n.p.y + 2.35); W.cena.add(n.s); } const pr = D.FASES.find(f => f.precisa === totalFeito()); if (novo && pr) setTimeout(() => { grita('Pista liberada!', pr.nome); S.sfx('oneup'); }, 3200); salva(); }
function perdeu(){ const o = OB.o; limpaObj(); falha(); grita('Tempo esgotado', o.nome, true); S.sfx('lose'); setTimeout(() => { if (modo === 'jogo' && !OB) tela(`<h2>Quase!</h2><p>${o.nome}: ${textoAlvo(o)}.</p>`, [['Tentar de novo', () => comecaObj(o), 1], ['Continuar o rolê', modoJogo]], modoJogo); }, 1100); }
function fimVolta(){ OB.notas.push(pontos); if (OB.volta < 2){ OB.volta = 2; OB.t = OB.o.tempo; const p = pontos; pontos = 0; falha(); const i = FASE.inicio; nasce(i[0], i[1], i[2]); tela(`<h2>Primeira volta: ${dp(p)}</h2><p>Vale a melhor das duas. Respira e vai de novo.</p>`, [['Segunda volta', modoJogo, 1]], modoJogo); return; }
  const o = OB.o, eu = Math.max(...OB.notas), r = o.rivais.map((n, i) => ({n, p: Math.round(o.alvo * (1 - i * .13 - Math.random() * .1) / 10) * 10})); r.push({n: SV.nome || 'Você', p: eu, eu: 1}); r.sort((a, b) => b.p - a.p); const pos = r.findIndex(x => x.eu) + 1; const ganhou = pos === 1; if (ganhou) venceu(); else { limpaObj(); if (pos < 4){ SV.grana += Math.round(o.paga * (pos === 2 ? .3 : .15)); salva(); } S.sfx('lose'); }
  const segue = () => intervalo('campeonato').then(modoJogo); tela(`<h2>${ganhou ? 'Primeiro lugar!' : pos + 'º lugar'}</h2><p>${o.nome}. ${ganhou ? 'O troféu é seu.' : 'Só o 1º lugar cumpre o objetivo.'}</p><table class="rank">${r.map((x, i) => `<tr${x.eu ? ' class="eu"' : ''}><td>${i + 1}º</td><td>${esc(x.n)}</td><td>${dp(x.p)}</td></tr>`).join('')}</table>`, ganhou ? [['Continuar o rolê', segue, 1]] : [['Tentar de novo', () => intervalo('campeonato').then(() => comecaObj(o)), 1], ['Continuar o rolê', segue]], segue); }
const intervalo = n => { try { return Promise.resolve(S.anuncios && S.anuncios.intervalo ? S.anuncios.intervalo(n) : 0).catch(() => {}); } catch(e){ return Promise.resolve(); } };
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

let fala = null, tDica = 0;
function passoObj(dt){
  for (const it of itens.slice()){ it.g.rotation.y += dt * 2; it.g.position.y = it.y + Math.sin(agora * 2.4 + it.pos.x) * .1; const dx = it.pos.x - J.p.x, dz = it.pos.z - J.p.z, dy = it.y - (J.p.y + .8); if (dx * dx + dz * dz < 1.9 && Math.abs(dy) < 1.35 && J.est !== 'cai'){ tiraItem(it); solta(it.pos, 18, FESTA, 3);
      if (it.tipo === 'grana'){ const v = 60 * (D.FASES.indexOf(FASE) + 1); SV.grana += v; (SV.colh[FASE.id] = SV.colh[FASE.id] || []).push(it.i); S.sfx('coin'); S.toast('+' + D.grana(v)); salva(); }
      else if (it.tipo === 'fita'){ const g = OB; OB = {o: FASE.objetivos.find(o => o.tipo === 'fita')}; const guarda = itens.filter(i => i.ob); itens = itens.filter(i => !i.ob); venceu(); OB = g; itens.push(...guarda); }
      else { OB.pego++; S.sfx('score', 1, 1 + OB.pego * .08); const o = OB.o; if (OB.pego === o.pos.length && !o.combo) return venceu(); if (o.combo && !C.length){ zeraLetras(); } } } }
  if (OB && OB.t != null){ OB.t -= dt; if (OB.t <= 0){ OB.t = 0; const ativo = C.length && J.est !== 'cai'; if (!ativo) OB.o.tipo === 'camp' ? fimVolta() : perdeu(); } }
  if (SES){ SES.t -= dt; if (SES.t <= 0){ SES.t = 0; if (!(C.length && J.est !== 'cai')) fimSessao(); } }
  perto = null; let d = '';
  if (!OB && !SES && J.est === 'chao' && J.v.length() < 13){ for (const n of npcs){ if (n.p.distanceTo(J.p) < 2.7){ perto = () => conversa(n.o); d = (toque ? 'Ação: ' : 'E: ') + n.o.nome; n.s.scale.setScalar(1.05); } else n.s.scale.setScalar(.8); } }
  const z = W.f.id === 'viaduto' && W.zona; if (z && J.est === 'chao' && Math.hypot(J.p.x - z.x, J.p.z - z.z) < z.r){ perto = () => { nasce(...z.para); J.v.multiplyScalar(.4); S.sfx('launch'); }; d = (toque ? 'Ação: ' : 'E: ') + z.txt; }
  if (tDica > 0 && !OB && !SES){ tDica -= dt; if (!d) d = 'Vá até quem tem um ! e fale para pegar objetivos'; } if (!d && J.parado) d = toque ? 'Analógico para cima: embalar' : 'Cima ou pulo: embalar'; if (!toque && d[0] === 'E' && d[1] === ':') d = S.teclas.nome(S.teclas.de('usa')[0] || 'KeyE') + d.slice(1); poe('dica', d); $('dica').hidden = !d;
}
function conversa(o){ const k = FASE.objetivos.indexOf(o), nome = ['Lua', 'Caco', 'Dona Cida', 'Biel', 'Nanda', 'Tico', 'Seu Jorge', 'Ravena'][(k + D.FASES.indexOf(FASE) * 3) % 8]; soltaTudo(); tela(`<h2>${nome}</h2><p>“${o.fala}”</p><ul class="objs"><li>${o.nome}<em>${D.grana(fez(FASE.id, o.id) ? o.paga * .15 : o.paga)}</em></li><li><small>${textoAlvo(o)} · ${o.tipo === 'camp' ? '2 × 1 min' : mmss(o.tempo)}</small></li></ul>`, [['Bora!', () => comecaObj(o), 1], ['Agora não', modoJogo]], modoJogo); }
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ===== HUD ===== */
const cache = {}; const poe = (id, t) => { if (cache[id] !== t){ cache[id] = t; $(id).textContent = t; } };
let tGrita = 0, tFim = 0;
function grita(a, b, mal){ if (S.demo && mal) return; const e = $('aviso'); e.firstElementChild.textContent = a; e.lastElementChild.textContent = b || ''; e.classList.toggle('mal', !!mal); e.classList.add('on'); tGrita = mal ? 1.3 : 2.4; }
function mostraCombo(){ if (tFim > 0 && !C.length) return; const c = $('cmb'); c.className = ''; if (!C.length){ poe('cmbN', ''); poe('cmbT', ''); return; } tFim = 0; poe('cmbN', dp(baseC()) + ' × ' + C.length); const l = C.slice(-6).map(e => e.n); poe('cmbT', (C.length > 6 ? '… + ' : '') + l.join(' + ')); }
function mostraFim(t, l, ok){ tFim = ok ? 1.5 : 1.1; $('cmb').className = ''; void $('cmb').offsetWidth; $('cmb').className = ok ? 'ok' : 'mal'; poe('cmbN', dp(t)); poe('cmbT', (l.length > 6 ? '… + ' : '') + l.slice(-6).join(' + ')); }
function alvoHud(){
  const e = $('alvo'); let h = ''; if (OB){ const o = OB.o; h = `<b>${o.nome}${o.tipo === 'camp' ? ' · volta ' + OB.volta : ''}</b>` + ({pontos: () => `${dp(pontos)} / ${dp(o.alvo)}`, letras: () => [...o.palavra].map((l, i) => itens.some(x => x.ob && x.i === i) ? `<i>${l}</i>` : `<u>${l}</u>`).join(' '), coleta: () => `${OB.pego} / ${o.pos.length}`, grind: () => `${Math.floor(OB.m)} / ${o.alvo} m`, manobras: () => o.lista.map(n => OB.ok.includes(n) ? `<s>${n}</s>` : n).join(', '), combo: () => `Combo de ${dp(o.alvo)}`, altura: () => textoAlvo(o), vao: () => textoAlvo(o), camp: () => 'Faça o máximo de pontos'})[o.tipo](); } else if (SES) h = `<b>Sessão de 2 minutos</b>Recorde: ${dp(S.store.get(K + 'recorde', 0))}`;
  if (cache.alvoH !== h){ cache.alvoH = h; e.innerHTML = h; e.hidden = !h; }
}
const mini = $('mini'), mq = mini.getContext('2d');
function hud(dt){
  if (tGrita > 0 && (tGrita -= dt) <= 0) $('aviso').classList.remove('on'); if (tFim > 0 && (tFim -= dt) <= 0) mostraCombo(); if (C.length) mostraCombo();
  const jogoP = OB || SES; poe('pts', jogoP ? dp(pontos) : (SV.nome || 'Rolê livre')); poe('ptsR', jogoP ? 'pontos' : FASE.nome + ' · ' + (SV.feitos[FASE.id] || []).length + '/' + FASE.objetivos.length + ' objetivos'); $('espB').firstElementChild.style.width = J.esp * 100 + '%'; $('espB').classList.toggle('cheia', J.esp >= 1); poe('espT', J.esp >= 1 ? 'ESPECIAL!' : '');
  const t = OB && OB.t != null ? OB.t : SES ? SES.t : null; $('tempo').hidden = t == null; if (t != null){ poe('tempo', mmss(t)); $('tempo').classList.toggle('fim', t < 10); } poe('grana', D.grana(SV.grana)); const nv = nivel(); poe('niv', 'Nível ' + nv + (SV.pts ? ' · ' + SV.pts + ' pontos livres' : '')); alvoHud();
  const a = J.est === 'trilho' || J.est === 'lip' ? J.tr : J.est === 'chao' ? J.man : null, e = $('eq'); e.hidden = !a; if (a){ const v = a === J.man; e.classList.toggle('vert', v); const i = e.firstElementChild, q = 50 + lim(a.b, -1, 1) * 50; i.style.left = v ? '' : q + '%'; i.style.top = v ? 100 - q + '%' : ''; }
  const vd = $('vidro'), op = +vd.style.opacity || 0; if (op > 0) vd.style.opacity = Math.max(0, op - dt * 2);
  // mapa e seta
  const w = mini.width, hh = mini.height, ex = w / (W.lx * 2), bola = (p, c, r) => { mq.fillStyle = c; mq.beginPath(); mq.arc((p.x + W.lx) * ex, (p.z + W.lz) * ex, r, 0, 7); mq.fill(); }; mq.drawImage(mapaImg, 0, 0, w, hh); if (!OB && !SES) for (const n of npcs) bola(n.p, fez(FASE.id, n.o.id) ? '#9be15d' : '#ffd23f', 4); for (const i of itens) if (i.ob) bola(i.pos, '#ff7ab8', 5); else if (i.tipo === 'grana') bola(i.pos, '#7dffa0', 2.4); mq.save(); mq.translate((J.p.x + W.lx) * ex, (J.p.z + W.lz) * ex); mq.rotate(PI - Math.atan2(J.f.x, J.f.z) + 0); mq.fillStyle = '#fff'; mq.strokeStyle = '#1a1030'; mq.lineWidth = 2; mq.beginPath(); mq.moveTo(0, -9); mq.lineTo(6, 7); mq.lineTo(-6, 7); mq.closePath(); mq.fill(); mq.stroke(); mq.restore();
  let al = null, bd = 1e9; if (OB){ for (const i of itens) if (i.ob){ const d = OB.o.tipo === 'letras' ? i.i * 1000 : i.pos.distanceTo(J.p); if (d < bd){ bd = d; al = i.pos; } } if (OB.o.tipo === 'vao'){ const r = FASE.vaos.find(v => v.id === OB.o.vao).de; al = fimT.set((r[0] + r[2]) / 2, 0, (r[1] + r[3]) / 2); } } else if (!SES) for (const n of npcs) if (!fez(FASE.id, n.o.id)){ const d = n.p.distanceTo(J.p); if (d < bd){ bd = d; al = n.p; } }
  const s = $('seta'); if (s.hidden !== !al) s.toggleAttribute('hidden', !al); if (al){ const g = Math.atan2(al.x - J.p.x, al.z - J.p.z) - camY; s.style.transform = `rotate(${-g * 180 / PI}deg)`; }
}

/* ===== Pose e câmera ===== */
const PO = D.copiaPose(D.POSES.andar), AL = D.copiaPose(D.POSES.andar), BO = {yaw: 0, pitch: 0, rola: 0, y: 0, x: 0, z: 0}; let camY = 0, camP = V(0, 3, -6), camL = V(), tremor = 0, yG = 0, remoF = 0;
const poeAl = p => { for (const k in p) if (Array.isArray(p[k])) { if (k === 'gl' || k === 'gr') AL[k] = p[k]; else for (let i = 0; i < 3; i++) AL[k][i] = p[k][i]; } else AL[k] = p[k]; };
function anima(dt){
  const b = {yaw: 0, pitch: 0, rola: 0, y: 0, x: 0, z: 0}; let vel = 13, inst = false, incl = 0, gy = 0, gp = 0; const t = J.trk, sg = SV.vis.goofy ? -1 : 1;
  if (J.est === 'chao'){
    poeAl(inp.pulo ? D.POSES.carga : J.man ? (J.man.tipo === 'nose' ? D.POSES.nose : D.POSES.manual) : J.inc > .5 ? D.POSES.ar : D.POSES.andar); if (J.inc > .5 && !inp.pulo){ AL.hl[1] = -.1; AL.hr[1] = -.1; AL.hy = .7; }
    if (J.pous > 0){ J.pous -= dt; AL.hy = .5; AL.lean = .7; vel = 20; } if (J.man){ b.pitch = (J.man.tipo === 'nose' ? .2 : -.2) + J.man.b * -.1; AL.hy += J.man.b * .05; AL.hl[1] = .05 + J.man.b * .4; AL.hr[1] = .05 - J.man.b * .4; }
    if (J.remo > .2 && !J.man && !inp.pulo){ const k = (.85 - J.remo) / .65, z = Math.cos(k * PI * 2); AL.sr = k < .9 ? 1 : 0; AL.fr[0] = -.2; AL.fr[1] = .015 + Math.max(0, -Math.sin(k * TAU)) * .22; AL.fr[2] = .18 * z - .18; AL.yr = -.35; AL.hy = .76; AL.lean = .34; AL.che = -.6; AL.hl[2] = .2 + z * .1; vel = 22; }
    if (J.parado && J.v.length() < .5){ AL.sr = 1; AL.fr = [-.24, .0, -.1]; AL.yr = -.6; AL.hy = .84; }
    incl = -inp.x * lim(J.v.length() * .035, 0, .3) * (J.inc > .5 ? .4 : 1); b.rola = -incl * .25;
  } else if (J.est === 'ar'){
    poeAl(D.POSES.ar); if (J.tAr < .13 && J.fez && !J.vert) b.pitch = -.35 * Math.sin(J.tAr / .13 * PI * .6); if (J.vert) AL.hy = .6; if (J.v.y < -5 && !t){ AL.hy = .72; AL.hl[1] = .25; AL.hr[1] = .3; }
    if (t && t.a === 'flip'){ const k = lim(t.t / t.d, 0, 1), m = t.m; poeAl(D.POSES.flip); b.rola = -(m.rola || 0) * t.voltas * TAU * k; b.yaw = (m.gira || 0) * t.voltas * TAU * k; b.pitch = (m.emb || 0) * t.voltas * TAU * k; b.y = Math.sin(PI * k) * .1; AL.sl = AL.sr = Math.sin(PI * k) > .2 ? 1 : 0; AL.fl = [.06, .46, .2]; AL.fr = [.04, .48, -.22]; inst = true; vel = 24; if (m.mortal) gp = -TAU * ease(k); }
    if (t && t.a === 'grab'){ const m = t.m, k = t.sol ? 0 : lim(t.t / .16, 0, 1); poeAl(D.POSES.grab); b.pitch = (m.pitch || 0) * k; b.rola = (m.rolaB || 0) * k; b.y = .06 * k; if (m.m.includes('f')){ AL.gl = [m.b[0], .1, m.b[1]]; AL.kl = k; } if (m.m.includes('t')){ AL.gr = [m.b[0] - (m.m === 'ft' ? .07 : 0), .1, m.b[1]]; AL.kr = k; } vel = 17;
      if (m.cristo){ AL.hy = .86; AL.lean = .0; AL.side = 0; AL.kl = 0; b.x = -.1; b.y = .75 * k; b.z = -.72 * k; b.rola = 1.5 * k; b.pitch = 0; AL.gr = [0, .1, .1]; AL.kr = k; AL.hl = [.56, .06, 0]; AL.sl = AL.sr = k; AL.fl = [0, .1, .09]; AL.fr = [0, .1, -.09]; AL.che = AL.pel = -1.57; }
      if (m.voo){ AL.hy = .8; AL.hz = -.55; AL.side = 1.5; AL.lean = .1; AL.sl = AL.sr = k; AL.fl = [0, .85, -1.3]; AL.fr = [.05, .95, -1.4]; AL.che = AL.pel = -1.57; b.y = .55 * k; b.z = .35 * k; b.pitch = -.2; } }
    if (Math.abs(J.gv || 0) > 3 && !t){ AL.hl[1] = .0; AL.hr[1] = .05; AL.hl[0] = .25; AL.hr[0] = .28; incl = J.gv * .02; }
  } else if (J.est === 'trilho'){ const a = J.tr, q = a.tipo; poeAl(D.POSES.grind); if (inp.pulo) AL.hy = .58; b.pitch = q.pitch || 0; b.rola = q.rola || 0; b.y = q.baixo ? -.06 : .0; gy = q.yaw; incl = -a.b * .55; AL.hl[1] = .1 + a.b * .5; AL.hr[1] = .1 - a.b * .5; if (q.danca){ const s = Math.sin(agora * 13); AL.hx = s * .09; AL.pel = -1.3 + s * .5; AL.che = -1 - s * .4; AL.hl[1] = .35 + s * .25; AL.hr[1] = .35 - s * .25; AL.hy = .76 + Math.abs(s) * .05; } if (q.agacha){ AL.hy = .46; AL.lean = .8; }
  } else if (J.est === 'lip'){ const a = J.tr, q = a.tipo; poeAl(D.POSES.grind); incl = a.b * .5; gy = PI / 2 * 0; b.pitch = q.n.startsWith('Blunt') ? -.6 : q.n.startsWith('Rock') ? .12 : 0; if (q.inv){ gp = -2.7 * ease(lim(a.tm / .35, 0, 1)); poeAl(D.POSES.grab); AL.hr = [.1, .52, .05]; AL.gl = [q.inv * .11, .1, .05]; AL.kl = 1; AL.kr = 0; AL.hy = .62; } else gy = q.n === 'Axle Stall' ? PI / 2 : 0;
  } else if (J.est === 'parede'){ poeAl(D.POSES.parede); }
  else { poeAl(D.POSES.queda); gp = J.tc < .55 ? -J.tc * J.gq[1] : lerpA(gira.rotation.x, -1.45, .2); incl = J.tc < .55 ? J.tc * J.gq[0] : gira.rotation.z * .9; AL.hy = J.tc > .6 ? .6 : .62; AL.hl[1] = .35 + Math.sin(agora * 17) * .12 * (J.tc < .8 ? 1 : 0); }
  if (AL.kl === 0 && J.est !== 'ar') AL.gl = null; D.misturaPose(PO, AL, 1 - Math.exp(-vel * dt)); AL.kl = AL.kr = 0;
  const kb = inst ? 1 : 1 - Math.exp(-16 * dt); for (const c in b){ if (!inst && (c === 'yaw' || c === 'rola' || c === 'pitch')) BO[c] = BO[c] - Math.round(BO[c] / TAU) * TAU; if (!inst && c === 'yaw' && Math.abs(BO.yaw) > PI * .75 - 0) BO.yaw -= Math.sign(BO.yaw) * PI; BO[c] += (b[c] - BO[c]) * kb; }
  yG += (gy * sg - yG) * (1 - Math.exp(-14 * dt)); if (J.rev > 0) J.rev -= dt; const rv = J.rev > 0 ? J.rev / .35 * PI : 0;
  // base: frente e cima do skate, com giro, fakie e variação do grind
  const u = J.u, f = t1.copy(J.f).addScaledVector(u, -J.f.dot(u)).normalize(); f.applyAxisAngle(u, (J.est === 'ar' ? J.giro : 0) + (J.fakie ? PI : 0) + yG + rv); t2.crossVectors(u, f); mt.makeBasis(t2, u, f); pv.position.copy(J.p); qt.setFromRotationMatrix(mt); if (J.est === 'cai' || J.est === 'ar' || J.rev > 0) pv.quaternion.copy(qt); else pv.quaternion.slerp(qt, 1 - Math.exp(-30 * dt));
  gira.rotation.x = J.est === 'cai' || gp ? gp : (Math.abs(gira.rotation.x) > 3 ? 0 : gira.rotation.x * Math.exp(-12 * dt)); gira.rotation.z += (incl * (J.fakie ? -1 : 1) - gira.rotation.z) * (1 - Math.exp(-12 * dt)); gira.position.y = J.est === 'cai' && J.tc > .5 ? .35 : .8;
  sk.pose(PO, BO); if (J.est === 'cai'){ const c = J.bd; pv.updateMatrixWorld(true); sk.skate.position.copy(c.p); sk.corpo.worldToLocal(sk.skate.position); sk.skate.rotation.set(J.tc * c.r, J.tc * 2, J.tc * c.r * .6); }
  const g = J.v.length() * dt / .036; if (J.est === 'chao') for (const r of sk.skate.userData.rodas) r.rotation.x += g;
  const q = W.consulta(J.p.x, J.p.z, J.p.y, .5, Q3); sombra.position.set(J.p.x, q.h + .025, J.p.z); W.normal(q, n2); sombra.quaternion.setFromUnitVectors(t2.set(0, 0, 1), n2); const al = J.p.y - q.h; sombra.scale.setScalar(1 + al * .16); sombra.material.opacity = lim(.55 - al * .06, .12, .55);
}
const lerpA = (a, b, k) => a + (b - a) * k;
function camera(dt){
  const vh = Math.hypot(J.v.x, J.v.z); let alvo = camY, k = 3.4, dist = 4.6, alt = 2.05, olho = 1.05;
  if (J.vert || J.est === 'lip'){ const n = J.vert ? J.vert.n : J.tr.n; alvo = Math.atan2(-n.x, -n.z); dist = 5.6; alt = J.vert && J.v.y < 0 ? 3.4 : 2.3; k = 3; olho = .8; } else if (vh > 1.2 && J.est !== 'cai'){ alvo = Math.atan2(J.v.x, J.v.z); if (J.inc > .7 && J.est === 'chao' && J.v.y > 0) k = 1.6; if (J.est === 'trilho'){ dist = 4.9; alt = 2.2; } }
  let d = (alvo - camY) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; camY += d * (1 - Math.exp(-k * dt)); if (cam.aspect < 1) dist *= 1.12;
  t1.set(J.p.x - Math.sin(camY) * dist, J.p.y + alt, J.p.z - Math.cos(camY) * dist); t1.x = lim(t1.x, -W.lx + .5, W.lx - .5); t1.z = lim(t1.z, -W.lz + .5, W.lz - .5);
  const q = W.consulta(t1.x, t1.z, t1.y, 2.4, Q3); t1.y = Math.max(t1.y, q.h + .75); if (q.parede){ for (let i = 1; i < 6; i++){ t1.lerp(t2.copy(J.p).setY(t1.y), .2); if (!W.consulta(t1.x, t1.z, t1.y, 2.4, Q3).parede) break; } }
  camP.lerp(t1, 1 - Math.exp(-9 * dt)); t2.copy(J.p).addScaledVector(J.u, olho * .55); t2.y += olho * .5; camL.lerp(t2, 1 - Math.exp(-16 * dt)); cam.position.copy(camP); if (tremor > .003 && !fx.menosMovimento()){ cam.position.x += rnd(-1, 1) * tremor; cam.position.y += rnd(-1, 1) * tremor; tremor *= Math.exp(-9 * dt); } cam.lookAt(camL);
  const fv = (cam.aspect < 1 ? 74 : 62) + lim((J.v.length() - 8) * 1.1, 0, 10); if (Math.abs(fv - cam.fov) > .05){ cam.fov += (fv - cam.fov) * (1 - Math.exp(-4 * dt)); cam.updateProjectionMatrix(); }
}

/* ===== Piloto automático (demonstração e testes) ===== */
const ia = {on: false, x: 0, y: 0, t: 0, alvo: null, solta: 0, tr: 0};
function pilota(dt){
  ia.t -= dt; ia.tr -= dt; const lst = W.trilhos.filter(r => !r.lip && r.L > 3 && r.a.y < 1.4), qs = W.formas.filter(s => s.tipo === 'quarto' && !s.canto && s.w > 9);
  if (!ia.alvo || ia.t < 0){ const s = pega(qs); ia.alvo = Math.random() < .5 ? pega(lst).a.clone() : V(s.x + s.c * rnd(-.3, .3) * s.w + s.s * 2, 0, s.z - s.s * rnd(-.3, .3) * s.w + s.c * 2); ia.t = rnd(5, 8); }
  const a = Math.atan2(ia.alvo.x - J.p.x, ia.alvo.z - J.p.z) - Math.atan2(J.v.x, J.v.z); let d = Math.atan2(Math.sin(a), Math.cos(a)); ia.x = 0; ia.y = 0;
  if (J.est === 'chao'){ ia.x = Math.abs(d) > .12 && J.inc < .6 ? lim(-d * 2, -1, 1) : 0; if (Math.hypot(ia.alvo.x - J.p.x, ia.alvo.z - J.p.z) < 1.5) ia.t = -1; if (J.man) ia.y = lim(-J.man.b * 3 - J.man.v, -1, 1); if (!inp.pulo && !J.man) acao('pulo', true); else if (J.carga > .55 && (J.inc > 1.6 || (J.inc < .2 && ia.tr < 0 && Math.abs(d) < .5 && pertoTrilho()))){ acao('pulo', false); ia.tr = .5; ia.fez = false; } }
  else if (J.est === 'ar'){ const tempo = J.vert ? J.vert.T - J.vert.t : J.v.y > 2 ? .55 : .2; if (!J.vert && pertoTrilho()){ if (!inp.grind){ acao('grind', true); J.grindD = pega(Object.keys(D.GRINDS)); } } else if (tempo > .85 && !J.trk){ const g = Math.random() < .5; J.fila = {a: g ? 'grab' : 'flip', d: pega(Object.keys(D.FLIPS)), t: agora, esp: null}; inp.grab = g; ia.gx = Math.random() < .6 ? pega([-1, 1]) : 0; } if (J.vert && tempo > .5) ia.x = ia.gx || 0; if (tempo < .42) inp.grab = false; if (J.v.y < 0 && J.p.y < 1.4 && Math.random() < dt * 4){ J.manPed = agora + .2; J.manTipo = 'manual'; } }
  else if (J.est === 'trilho'){ ia.x = lim(-J.tr.b * 3 - J.tr.v, -1, 1); if (J.tr.tm > .8) acao('pulo', true); if (J.tr.tm > 1.5 || J.tr.t < .5 || J.tr.t > J.tr.r.L - .5){ acao('pulo', false); acao('grind', false); ia.tr = .6; } } else if (J.est === 'lip'){ ia.x = lim(-J.tr.b * 3 - J.tr.v, -1, 1); if (J.tr.tm > 1) acao('grind', false); } else acao('grind', false);
}
const pertoTrilho = () => W.trilhos.some(r => { if (r.lip) return false; const dx = J.p.x + J.v.x * .25 - r.a.x, dz = J.p.z + J.v.z * .25 - r.a.z, t = lim(dx * r.dir.x + dz * r.dir.z, 0, r.L); return Math.hypot(dx - r.dir.x * t, dz - r.dir.z * t) < 1.1; });

/* ===== Fase, sessão e laço ===== */
function carrega(id){ const f = D.FASES.find(x => x.id === id) || D.FASES[0]; if (W) W.descarta(); FASE = f; W = new D.Mundo(f, toque); mapaImg = W.mapa(); mini.width = 264; mini.height = Math.round(264 * W.lz / W.lx); W.cena.add(pv, sombra, part); if (!sk) montaSk(); montaObjetivos(); J.esp = 0; nasce(...f.inicio); }
function entra(id, ses){ SES = ses ? {t: 120} : null; OB = null; pontos = 0; usos = {}; tela('<h2>Montando a pista…</h2>', []); requestAnimationFrame(() => setTimeout(() => { carrega(id); SV.fase = id; salva(); iniciado = true; modoJogo(); grita(FASE.nome, ses ? '2 minutos. Some tudo o que der!' : FASE.sub); if (!ses && !totalFeito() && !SV.dicas){ SV.dicas = 1; tDica = 9; } }, 30)); }
function fimSessao(){ const r = S.store.get(K + 'recorde', 0), p = pontos, novo = p > r; if (novo) S.store.set(K + 'recorde', p); SV.sess[FASE.id] = Math.max(SV.sess[FASE.id] || 0, p); const g = Math.min(1500, Math.round(p / 60)); SV.grana += g; salva(); SES.t = 999; S.sfx(novo ? 'win' : 'coin'); const id = FASE.id; tela(`<h2>${novo ? 'Novo recorde!' : 'Fim da sessão'}</h2><p>${FASE.nome}. Você ganhou ${D.grana(g)}.</p><div class="stats"><div class="stat"><span>Pontos</span><b>${dp(p)}</b></div><div class="stat"><span>Recorde</span><b>${dp(Math.max(p, r))}</b></div><div class="stat"><span>Nesta pista</span><b>${dp(SV.sess[id])}</b></div></div>`, [['De novo', () => intervalo('sessao').then(() => entra(id, true)), 1], ['Menu', () => intervalo('sessao').then(inicio)]], inicio); }
function modoJogo(){ modo = 'jogo'; aoVoltar = null; $('ov').hidden = true; $('ofi').hidden = true; $('hud').hidden = false; st.classList.add('jogando'); desloca(); soltaTudo(); tocaMusica(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }

let ult = 0, acum = 0, lento = 0, qual = 0, girC = 0;
function passo(dt){ agora += dt; J.invul -= dt; if (J.tr && J.est !== 'trilho' && J.est !== 'lip') J.tr = null; ({chao: passoChao, ar: passoAr, trilho: passoTrilho, lip: passoLip, parede: passoParede, cai: passoQueda})[J.est](dt); if (J.p.y < -3 || !isFinite(J.p.x + J.p.y + J.p.z + J.v.x)){ falha(true); const i = FASE.inicio; nasce(i[0], i[1], i[2]); } J.espT = (J.espT || 0) + dt; if (J.espT > 14) J.esp = Math.max(0, J.esp - dt * .04); }
function quadro(t){
  requestAnimationFrame(quadro); const real = (t - ult) / 1000 || 0, dt = Math.min(.05, real); ult = t; lePad();
  if (modo === 'jogo' && W){
    eixos(); if (S.demo || ia.on) pilota(dt); acum += dt; let n = 0; while (acum >= DT && modo === 'jogo' && n++ < 8){ passo(DT); acum -= DT; }
    if (modo === 'jogo') passoObj(dt); if (!W) return; anima(dt); camera(dt); passoPart(dt); for (const f of W.anim) f(agora); W.segue(J.p); hud(dt); rd.render(W.cena, cam);
    if (real < .2){ lento = lento * .98 + real * .02; if (lento > .031 && agora > 4 && qual < 3){ qual++; lento = .016; if (qual === 1){ pix = 1; rd.setPixelRatio(pix); tamanho(); } else if (qual === 2 && W.sol.castShadow){ W.sol.castShadow = false; } else { pix = .75; rd.setPixelRatio(pix); tamanho(); } } }
  } else if (modo === 'oficina') vitrine(dt);
  else if (modo === 'menu' && W){ girC += dt * .07; agora += dt; for (const f of W.anim) f(agora); const r = Math.min(W.lx, W.lz) * .62; cam.position.set(Math.sin(girC) * r, 8.5, Math.cos(girC) * r); cam.lookAt(0, 2, 0); anima(dt); passoPart(dt); W.segue(t1.set(0, 0, 0)); rd.render(W.cena, cam); }
  else if (W && modo === 'pausa') rd.render(W.cena, cam);
  sons();
}

/* ===== Telas ===== */
let aoVoltar = null;
function tela(html, bts, volta_, largo){ if (modo === 'jogo') modo = 'pausa'; else if (modo === 'oficina') modo = FASE && iniciado ? 'pausa' : 'menu'; $('ofi').hidden = true; desloca(); aoVoltar = volta_ || null; const c = $('cx'); c.className = 'menu' + (largo ? ' largo' : ''); c.innerHTML = html + (bts.length ? '<div class="fila"></div>' : ''); const f = c.querySelector('.fila:last-child'); bts.forEach(([t, fn, p]) => { const b = document.createElement('button'); b.className = 'btn' + (p ? ' primary' : ''); b.textContent = t; b.onclick = () => { S.sfx('tick'); fn(); }; f.appendChild(b); }); $('ov').hidden = false; $('ov').scrollTop = 0; st.classList.remove('jogando'); tocaMusica(); soltaTudo(); if (!toque){ const b = c.querySelector('.btn.primary'); if (b) b.focus({preventScroll: true}); } }
function pausa(){ if (modo !== 'jogo') return; salva(); const ob = OB, o = ob && ob.o; const l = FASE.objetivos.map(x => `<li class="${fez(FASE.id, x.id) ? 'ok' : ''}">${fez(FASE.id, x.id) ? '✓' : '○'} <span>${x.nome}<br><small>${textoAlvo(x)}</small></span><em>${D.grana(x.paga)}</em>${x.npc && !SES && !ob ? `<button class="btn" data-ir="${x.id}">Ir</button>` : ''}</li>`).join('');
  tela(`<h2>Pausa</h2><p>${SES ? 'Sessão de 2 minutos' : o ? 'Objetivo: ' + o.nome : FASE.nome}</p>${SES ? '' : `<ul class="objs">${l}</ul>`}<div class="fila"><button class="btn" data-o="mus">Música: ${SV.musica ? 'ligada' : 'desligada'}</button><button class="btn" data-o="aju">Ajuda no equilíbrio: ${SV.ajuda ? 'sim' : 'não'}</button></div>`,
    [['Continuar', modoJogo, 1], ...(o ? [['Desistir do objetivo', () => { limpaObj(); falha(true); modoJogo(); }]] : []), ...(SES ? [] : [['Oficina', () => oficina('shapes', pausaDaOficina)]]), ['Manobras', () => manobras(() => { modo = 'jogo'; pausa(); })], ['Sair da pista', () => intervalo('sair').then(inicio)]], modoJogo, true);
  $('cx').querySelectorAll('[data-ir]').forEach(b => b.onclick = () => { const x = FASE.objetivos.find(y => y.id === b.dataset.ir), p = npcs.find(n => n.o === x).p, i = FASE.inicio; falha(true); for (const [dx, dz] of [[0, -2], [0, 2], [2, 0], [-2, 0]]){ const q = W.consulta(p.x + dx, p.z + dz, p.y, .3, Q1); if (!q.parede && Math.abs(q.h - p.y) < .3 && q.gx === 0 && q.gz === 0){ nasce(p.x + dx, p.z + dz, Math.atan2(-dx, -dz) * 180 / PI); J.p.y = q.h; J.v.setLength(.1); J.parado = true; J.seg.set(i[0], 0, i[1]); break; } } modoJogo(); conversa(x); });
  const op = (k, f) => $('cx').querySelector(`[data-o=${k}]`).onclick = () => { f(); salva(); modo = 'jogo'; pausa(); }; op('mus', () => { SV.musica = !SV.musica; }); op('aju', () => { SV.ajuda = !SV.ajuda; }); }
const pausaDaOficina = () => { modo = 'jogo'; pausa(); };
function inicio(){
  iniciado = false; SES = null; OB = null; if (modo !== 'menu' || !W || W.f.id !== SV.fase){ if (!W || W.f.id !== SV.fase) carrega(SV.fase); } else if (!W) carrega(SV.fase); modo = 'menu'; $('hud').hidden = true; C = []; itens.filter(i => i.ob).forEach(tiraItem); placarBaixo();
  if (!SV.criado) return tela(`<div class="marca">Rolê de Skate</div><p>Crie seu skatista, pegue um skate emprestado e mostre seu estilo. Cumpra objetivos, ganhe dinheiro e troque de shape até virar pro.</p>`, [['Criar meu skatista', () => oficina('corpo', inicio, true), 1]]);
  tela(`<div class="marca">Rolê de Skate</div><p>${esc(SV.nome || 'Skatista')} · nível ${nivel()} · ${totalFeito()} de ${D.TOTAL} objetivos · ${D.grana(SV.grana)}</p>`, [['Carreira', () => fases(false), 1], ['Sessão de 2 minutos', () => fases(true)], ['Meu skatista', () => oficina('corpo', inicio)], [SV.pts ? `Oficina (${SV.pts} pontos)` : 'Oficina do skate', () => oficina('shapes', inicio)], ['Manobras', () => manobras(inicio)]]);
}
function capa(c, f){ const q = c.getContext('2d'); c.width = 330; c.height = 120; const g = q.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, f.ceu[0]); g.addColorStop(.7, f.ceu[1]); g.addColorStop(1, '#2a2440'); q.fillStyle = g; q.fillRect(0, 0, 330, 120); const r = D.sorteio(f.semente), k = {praca: ['#ff9a76', '#ffd28a', '#8fd3c8'], orla: ['#7a4a86', '#8c548c', '#c9708e'], centrao: ['#2f2a68', '#4a3f86', '#5a3a78'], viaduto: ['#9a98aa', '#b8b4c8', '#c9c6d8']}[f.id]; for (let x = 0; x < 330;){ const w = 22 + r() * 30, h = 26 + r() * 52; q.fillStyle = k[Math.floor(r() * 3)]; q.fillRect(x, 100 - h, w - 2, h); if (f.noite) for (let i = 0; i < 6; i++){ q.fillStyle = pega(FESTA); q.fillRect(x + 4 + (i % 2) * 10, 106 - h + Math.floor(i / 2) * 12, 5, 6); } x += w; } q.strokeStyle = '#ffd23f'; q.lineWidth = 5; q.beginPath(); q.moveTo(0, 112); q.lineTo(200, 112); q.quadraticCurveTo(262, 112, 268, 56); q.stroke(); q.drawImage(D.grafite(f.id === 'praca' ? 'RUA' : f.id === 'orla' ? 'SOL' : f.id === 'centrao' ? 'NEON' : '900', f.semente % 6).image, 12, 70, 120, 36); }
function fases(ses){ const tot = totalFeito(); tela(`<h2>${ses ? 'Sessão de 2 minutos' : 'Escolha a pista'}</h2><p>${ses ? 'Dois minutos, quantos combos couberem. O melhor resultado vai para o ranking.' : 'Cada pista tem 8 objetivos. Cumpra-os para abrir a próxima.'}</p><div class="fases">${D.FASES.map(f => `<button class="fase" data-f="${f.id}" ${tot < f.precisa ? 'disabled' : ''}><canvas></canvas><span><b>${f.nome}</b>${tot < f.precisa ? `Abre com ${f.precisa} objetivos` : ses ? 'Melhor: ' + dp(SV.sess[f.id] || 0) : (SV.feitos[f.id] || []).length + ' de ' + f.objetivos.length + ' objetivos'}</span></button>`).join('')}</div>`, [['Voltar', inicio]], inicio, true); $('cx').querySelectorAll('.fase').forEach(b => { capa(b.querySelector('canvas'), D.FASES.find(f => f.id === b.dataset.f)); b.onclick = () => entra(b.dataset.f, ses); }); }
const SETA = {'': '·', U: '↑', D: '↓', L: '←', R: '→', UL: '↖', UR: '↗', DL: '↙', DR: '↘'};
function manobras(v){ const l = (o, t) => `<p class="label" style="margin-top:12px">${t}</p><div class="chips">${Object.keys(o).map(k => `<span class="chip">${SETA[k]} ${o[k].n}<em>${o[k].p}</em></span>`).join('')}</div>`; const n = a => S.teclas.nome(S.teclas.de(a)[0]); tela(`<h2>Manobras</h2><p>Segure a direção e aperte o botão. Repetir o mesmo flip no meio dele faz o duplo.</p>${l(D.FLIPS, 'Flip' + (toque ? '' : ' · ' + n('flip')))}${l(D.GRABS, 'Grab' + (toque ? '' : ' · ' + n('grab')))}${l(D.GRINDS, 'Grind' + (toque ? '' : ' · ' + n('grind')))}<p class="label" style="margin-top:12px">Especiais (barra cheia)</p><div class="chips">${D.ESPECIAIS.map(e => `<span class="chip${tem('esp', e.id, e.preco) ? '' : ' fechado'}">${SETA[e.seq[0]]}${SETA[e.seq[1]]} + ${e.tipo} · ${e.n}<em>${e.p}</em></span>`).join('')}</div>`, [['Voltar', v, 1]], v, true); }

/* ===== Oficina ===== */
const vt = {cena: null, g: null, sk2: null, rot: .4, alvo: 0, foco: 0, t: 0}; let ofi = null;
function montaVitrine(){
  const c = vt.cena = new T.Scene(); c.background = new T.Color('#2a1a5a'); c.add(new T.HemisphereLight('#fff2ff', '#8a6ab0', .85)); const s = new T.DirectionalLight('#ffe9c8', .85); s.position.set(3, 6, 5); s.castShadow = !toque; s.shadow.mapSize.set(1024, 1024); Object.assign(s.shadow.camera, {left: -3, right: 3, top: 3, bottom: -3}); c.add(s); const r = new T.DirectionalLight('#39d6ff', .5); r.position.set(-4, 3, -3); c.add(r);
  const p = new T.Mesh(new T.PlaneGeometry(15, 5), new T.MeshLambertMaterial({map: D.grafite('ESTILO', 0, 2048, 512)})); p.position.set(0, 2.1, -2.6); c.add(p); const ch = new T.Mesh(new T.CircleGeometry(12, 48), new T.MeshLambertMaterial({color: '#4a3a7a'})); ch.rotation.x = -PI / 2; ch.receiveShadow = true; c.add(ch); const d = new T.Mesh(new T.CylinderGeometry(1.15, 1.25, .12, 48), new T.MeshStandardMaterial({color: '#d99a1c', roughness: .6})); d.position.y = .06; d.receiveShadow = true; c.add(d); vt.g = new T.Group(); vt.g.position.y = .12; c.add(vt.g); vt.h = new T.Group(); vt.h.position.set(0, 1.12, .1); c.add(vt.h);
}
function refaz(vis, skt){ if (vt.m) vt.m.descarta(); vt.m = D.criaSkatista(vis, skt); vt.g.add(vt.m.g); if (vt.sk2){ vt.h.remove(vt.sk2); vt.sk2.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } const s = D.criaSkate(skt); s.scale.setScalar(1.9); s.rotation.set(PI / 2, 0, 0); s.position.z = .1; vt.sk2 = new T.Group(); vt.sk2.add(s); vt.h.add(vt.sk2); vt.p = vt.p || D.copiaPose(D.POSES.parado); }
function vitrine(dt){ vt.t += dt; if (!vt.drag) vt.alvo += dt * (vt.foco ? .7 : .22); vt.rot += (vt.alvo - vt.rot) * (1 - Math.exp(-10 * dt)); vt.g.rotation.y = vt.rot; vt.h.rotation.y = vt.rot; vt.g.visible = !vt.foco; vt.h.visible = !!vt.foco; const p = D.copiaPose(vt.t % 9 > 6 ? D.POSES.joia : D.POSES.parado); p.hy += Math.sin(vt.t * 2) * .006; p.hea = Math.sin(vt.t * .7) * .3; p.side = Math.sin(vt.t * 1.1) * .02; D.misturaPose(vt.p, p, 1 - Math.exp(-6 * dt)); vt.m.skate.visible = false; vt.m.pose(vt.p, {}); const perto_ = ofi && ofi.aba === 'rosto' ? 1 : 0; vt.z = lerpA(vt.z == null ? 3.6 : vt.z, perto_ ? 1.55 : vt.foco ? 3.1 : 3.7, 1 - Math.exp(-5 * dt)); vt.y = lerpA(vt.y == null ? 1 : vt.y, perto_ ? 1.72 * SV.vis.alt : 1.08, 1 - Math.exp(-5 * dt)); cam.position.set(0, vt.y + .12, vt.z * (cam.aspect < .8 ? 1.95 : 1)); cam.lookAt(0, vt.y, 0); cam.fov = 44; cam.updateProjectionMatrix(); rd.render(vt.cena, cam); }
{ let x0 = 0; cv.addEventListener('pointerdown', e => { if (modo === 'oficina'){ vt.drag = true; x0 = e.clientX; try { cv.setPointerCapture(e.pointerId); } catch(_){} } }); cv.addEventListener('pointermove', e => { if (vt.drag){ vt.alvo += (e.clientX - x0) * .011; x0 = e.clientX; } }); for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { vt.drag = false; }); }
const ABAS = [['corpo', 'Corpo'], ['rosto', 'Rosto'], ['roupa', 'Roupa'], ['acess', 'Acessórios'], ['shapes', 'Skates'], ['pecas', 'Peças'], ['atr', 'Evolução'], ['esp', 'Especiais']];
function oficina(aba, volta_, criando){ if (!vt.cena) montaVitrine(); ofi = {aba, volta: volta_, criando}; modo = 'oficina'; aoVoltar = null; $('ov').hidden = true; $('hud').hidden = true; st.classList.remove('jogando'); $('ofi').hidden = false; vt.alvo = vt.rot = ['shapes', 'pecas'].includes(aba) ? PI - .5 : .35; refaz(SV.vis, SV.sk); desenhaOfi(); tamanho(); musica.parar(); }
function fechaOfi(){ if (ofi.criando){ const n = ($('nomeSk') ? $('nomeSk').value : SV.nome).trim().slice(0, 14); SV.nome = n || SV.nome || 'Skatista'; SV.criado = true; } recalc(); montaSk(); salva(); const v = ofi.volta, jogando = iniciado; ofi = null; $('ofi').hidden = true; modo = jogando ? 'pausa' : 'menu'; cam.fov = 62; tamanho(); if (jogando) $('hud').hidden = false; v(); }
const prova = {}; // item ainda não comprado, só na prévia
function desenhaOfi(){
  const {aba} = ofi, lst = ofi.criando ? ABAS.slice(0, 4) : ABAS, c = $('ofiC'), roll = c.scrollTop, mesma = c.dataset.aba === aba; $('ofiT').textContent = ofi.criando ? 'Crie seu skatista' : (SV.nome || 'Oficina') + ' · nível ' + nivel(); $('ofiG').textContent = D.grana(SV.grana); vt.foco = ['shapes', 'pecas'].includes(aba) ? 1 : 0; c.dataset.aba = aba;
  $('ofiA').innerHTML = lst.map(([k, n]) => `<button data-a="${k}" aria-pressed="${k === aba}">${n}${k === 'atr' && SV.pts ? ' (' + SV.pts + ')' : ''}</button>`).join(''); $('ofiA').querySelectorAll('button').forEach(b => b.onclick = () => { S.sfx('tick'); guardaNome(); limpaProva(); ofi.aba = b.dataset.a; desenhaOfi(); });
  if (D.VISUAL[aba]) abaVisual(c, aba); else if (aba === 'shapes') abaShapes(c); else if (aba === 'pecas') abaPecas(c); else if (aba === 'atr') abaAtr(c); else abaEsp(c);
  c.scrollTop = mesma ? roll : 0; const p = $('ofiP'); const i = lst.findIndex(x => x[0] === aba); p.innerHTML = (ofi.criando && i < 3 ? '<button class="btn" data-n="1">Próximo</button>' : '') + `<button class="btn primary" data-ok>${ofi.criando ? 'Bora pra rua!' : 'Pronto'}</button>`; p.querySelector('[data-ok]').onclick = () => { S.sfx('power'); guardaNome(); limpaProva(); fechaOfi(); }; const nx = p.querySelector('[data-n]'); if (nx) nx.onclick = () => { S.sfx('tick'); guardaNome(); limpaProva(); ofi.aba = lst[i + 1][0]; desenhaOfi(); };
}
function guardaNome(){ const n = $('nomeSk'); if (n) SV.nome = n.value.trim().slice(0, 14); }
function limpaProva(){ if (prova.k){ prova.k = null; refaz(SV.vis, SV.sk); } }
function compra(chave, preco, nv){ if (nivel() < (nv || 1)){ S.toast('Precisa do nível ' + nv); S.sfx('error'); return false; } if (SV.grana < preco){ S.toast('Faltam ' + D.grana(preco - SV.grana)); S.sfx('error'); return false; } SV.grana -= preco; SV.tem.push(chave); S.sfx('oneup'); salva(); return true; }
function abaVisual(c, aba){
  c.innerHTML = (aba === 'corpo' ? `<p class="label">Nome</p><input class="campo" id="nomeSk" maxlength="14" placeholder="Nome do skatista" value="${esc(SV.nome)}" autocomplete="off">` : '') + D.VISUAL[aba].map((g, gi) => `<p class="label">${g.nome}</p>` + (g.cor ? `<div class="cores">${D[g.cor].map((k, i) => `<button data-g="${gi}" data-i="${i}" style="background:${k}" aria-label="${g.nome} ${i + 1}" aria-pressed="${SV.vis[g.k] === i}"></button>`).join('')}</div>` : `<div class="chips">${g.op.map((o, i) => { const ok = tem(g.k, o[0], o[2]), fech = !ok && nivel() < (o[3] || 1), on = prova.k === g.k ? prova.v === o[0] : SV.vis[g.k] === o[0]; return `<button class="chip${fech ? ' fechado' : ''}" data-g="${gi}" data-i="${i}" aria-pressed="${on}">${o[1]}${ok ? '' : `<em>${fech ? 'nível ' + o[3] : prova.k === g.k && prova.v === o[0] ? 'Comprar ' + D.grana(o[2]) : D.grana(o[2])}</em>`}</button>`; }).join('')}</div>`)).join('');
  c.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { guardaNome(); const g = D.VISUAL[aba][+b.dataset.g], i = +b.dataset.i; S.sfx('tick'); if (g.cor){ SV.vis[g.k] = i; refaz(Object.assign({}, SV.vis, prova.k ? {[prova.k]: prova.v} : {}), SV.sk); return desenhaOfi(); } const o = g.op[i]; if (!tem(g.k, o[0], o[2])){ if (prova.k === g.k && prova.v === o[0]){ if (!compra(g.k + ':' + o[0], o[2], o[3])) return; } else { prova.k = g.k; prova.v = o[0]; refaz(Object.assign({}, SV.vis, {[g.k]: o[0]}), SV.sk); S.toast(nivel() < (o[3] || 1) ? 'Abre no nível ' + o[3] : 'Só provando. Toque de novo para comprar'); return desenhaOfi(); } } prova.k = null; SV.vis[g.k] = o[0]; refaz(SV.vis, SV.sk); desenhaOfi(); });
}
const barras = (a, b) => D.ATRIB.filter(x => x.id !== 's').map(x => `<div class="barra"><span>${x.nome}</span><i><u style="width:${a[x.id] / 11 * 100}%"></u></i><em>${a[x.id].toFixed(1).replace('.0', '').replace('.', ',')}</em></div>`).join('');
function abaShapes(c){
  const n = SV.mel[SV.sk.shape] || 0, at = acha(D.SHAPES, SV.sk.shape), cm = D.custoMel(at, n); c.innerHTML = `<p class="label">Seu skate</p>${barras(atributos(SV.sk))}<div class="item uso"><div><b>Melhorar ${at.nome}</b><small>Reforço ${n} de ${D.MEL_MAX}. Cada um sobe todos os atributos do skate.</small><span class="pips">${Array.from({length: D.MEL_MAX}, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></div>${n < D.MEL_MAX ? `<button class="btn primary" data-mel>${D.grana(cm)}</button>` : '<small>Máximo</small>'}</div><p class="label">Shapes</p>` + D.SHAPES.map(s => { const ok = tem('shape', s.id, s.preco), uso = SV.sk.shape === s.id; return `<div class="item${uso ? ' uso' : ''}"><canvas data-s="${s.id}"></canvas><div><b>${s.nome}</b><small>${s.txt}</small><small>Vel ${s.st.v} · Pulo ${s.st.p} · Giro ${s.st.g} · Equil. ${s.st.e}</small></div><button class="btn${ok && !uso ? ' primary' : ''}" data-c="${s.id}" ${uso ? 'disabled' : ''}>${uso ? 'Em uso' : ok ? 'Usar' : nivel() < s.nv ? 'Nível ' + s.nv : D.grana(s.preco)}</button></div>`; }).join('');
  c.querySelectorAll('canvas').forEach(k => { const a = D.arteShape(k.dataset.s, document.createElement('canvas')); k.width = 68; k.height = 208; k.getContext('2d').drawImage(a, 0, 0, 68, 208); k.style.cursor = 'pointer'; k.onclick = () => { prova.k = 'shape'; refaz(SV.vis, Object.assign({}, SV.sk, {shape: k.dataset.s})); S.sfx('tick'); }; });
  const m = c.querySelector('[data-mel]'); if (m) m.onclick = () => { if (SV.grana < cm){ S.toast('Faltam ' + D.grana(cm - SV.grana)); return S.sfx('error'); } SV.grana -= cm; SV.mel[at.id] = n + 1; S.sfx('power'); recalc(); salva(); desenhaOfi(); };
  c.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const s = acha(D.SHAPES, b.dataset.c); if (!tem('shape', s.id, s.preco) && !compra('shape:' + s.id, s.preco, s.nv)) return; SV.sk.shape = s.id; prova.k = null; S.sfx('clack'); recalc(); salva(); refaz(SV.vis, SV.sk); desenhaOfi(); });
}
function abaPecas(c){
  const tx = s => Object.entries(s).map(([k, v]) => '+' + v + ' ' + D.ATRIB.find(a => a.id === k).nome.toLowerCase()).join(' · ') || 'Sem bônus'; const G_ = [['truck', 'Trucks', D.TRUCKS], ['roda', 'Rodas', D.RODAS], ['lixa', 'Lixa', D.LIXAS]];
  c.innerHTML = `<p class="label">Seu skate</p>${barras(atributos(SV.sk))}` + G_.map(([k, n, l]) => `<p class="label">${n}</p>` + l.map(x => { const ok = tem(k, x.id, x.preco), uso = SV.sk[k] === x.id; return `<div class="item${uso ? ' uso' : ''}"><span class="bola" style="background:${x.cor}"></span><div><b>${x.nome}</b><small>${tx(x.st)}</small></div><button class="btn${ok && !uso ? ' primary' : ''}" data-k="" data-p="${k}" data-c="${x.id}" ${uso ? 'disabled' : ''}>${uso ? 'Em uso' : ok ? 'Usar' : nivel() < x.nv ? 'Nível ' + x.nv : D.grana(x.preco)}</button></div>`; }).join('')).join('');
  c.querySelectorAll('[data-p]').forEach(b => { b.removeAttribute('data-k'); b.onclick = () => { const k = b.dataset.p, x = acha(G_.find(g => g[0] === k)[2], b.dataset.c); if (!tem(k, x.id, x.preco) && !compra(k + ':' + x.id, x.preco, x.nv)) return; SV.sk[k] = x.id; S.sfx('clack'); recalc(); salva(); refaz(SV.vis, SV.sk); desenhaOfi(); }; });
}
function abaAtr(c){
  const nv = nivel(), a = D.xpDe(nv), b = D.xpDe(nv + 1); c.innerHTML = `<p class="label">Nível ${nv}</p><div class="barra"><span>Fama</span><i><u style="width:${lim((SV.xp - a) / (b - a), 0, 1) * 100}%"></u></i><em>${dp(SV.xp)}</em></div><p class="tx" style="color:var(--muted);font-size:.84rem;margin:10px 0">${SV.pts ? `Você tem <b style="color:var(--ink)">${SV.pts}</b> ${SV.pts === 1 ? 'ponto' : 'pontos'} para distribuir.` : 'Suba de nível com combos e objetivos para ganhar pontos.'}</p>` + D.ATRIB.map(x => `<div class="atr"><div><b>${x.nome}</b><small>${x.txt}</small><span class="pips">${Array.from({length: D.ATRIB_MAX}, (_, i) => `<i class="${i < SV.atr[x.id] ? 'on' : ''}"></i>`).join('')}</span></div><button class="btn primary" data-x="${x.id}" aria-label="Subir ${x.nome}" ${SV.pts && SV.atr[x.id] < D.ATRIB_MAX ? '' : 'disabled'}>+1</button></div>`).join('');
  c.querySelectorAll('[data-x]').forEach(k => k.onclick = () => { SV.pts--; SV.atr[k.dataset.x]++; S.sfx('power'); recalc(); salva(); desenhaOfi(); });
}
function abaEsp(c){ c.innerHTML = '<p class="tx" style="color:var(--muted);font-size:.84rem;margin:8px 0">Com a barra de especial cheia, toque as duas direções e o botão.</p>' + D.ESPECIAIS.map(e => { const ok = tem('esp', e.id, e.preco); return `<div class="item${ok ? ' uso' : ''}"><div><b>${e.n}</b><small>${SETA[e.seq[0]]} ${SETA[e.seq[1]]} + ${e.tipo} · ${dp(e.p)} pontos</small><small>${e.txt}</small></div>${ok ? '<small>Aprendida</small>' : `<button class="btn primary" data-e="${e.id}">${nivel() < e.nv ? 'Nível ' + e.nv : D.grana(e.preco)}</button>`}</div>`; }).join(''); c.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const e = D.ESPECIAIS.find(x => x.id === b.dataset.e); if (compra('esp:' + e.id, e.preco, e.nv)) desenhaOfi(); }); }

/* ===== Começo ===== */
window.addEventListener('duotri:anuncio', e => { if (e.detail === 'inicio') musica.parar(); else tocaMusica(); });
tamanho(); let pronto = false;
function arranca(){ if (pronto) return; pronto = true; if (S.demo){ Object.assign(SV.atr, {v: 6, p: 7, g: 6, e: 10}); SV.vis = Object.assign({}, D.VIS0, {cabelo: 'dreads', cabeca: '', estampa: 'chama'}); SV.sk.shape = 'dragao'; recalc(); SV.nome = 'Rolê de Skate'; carrega(pega(D.FASES).id); iniciado = true; modoJogo(); } else inicio(); requestAnimationFrame(quadro); }
(document.fonts && document.fonts.load ? Promise.race([document.fonts.load('900 60px "Bricolage Grotesque"'), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(arranca, arranca); // os grafites usam a fonte da página
if (window.__testeSkate) window.__testeSkate({J, SV, ia, inp, cam, get W(){ return W; }, get C(){ return C; }, get OB(){ return OB; }, get modo(){ return modo; }, get pontos(){ return pontos; }, get itens(){ return itens; }, passo, pilota, acao, eixos, nivel, entra, nasce, oficina, comecaObj, modoJogo, pausa, tela, inicio, anima, camera, rd, vt, desenhaOfi: () => desenhaOfi(), setAba: a => { ofi.aba = a; desenhaOfi(); }, recalc, set agora(v){ agora = v; }, venceu, setP: v => { pontos = v; }, passoObj});
})();
