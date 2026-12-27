/* Todo Mundo Vendo — a casa da convivência: cômodos, móveis, paredes que baixam, colisão, caminhos e rotina dos moradores.
   V.mansao() → { g, chao, colide, objs, porta(id), caminho, segue, solto, npc, passo, tira } ; não conhece as regras do jogo (ver convivio.js). */
(function(){
'use strict';
const V = window.TMV, { rand, clamp, pick, rbox, cil, esf, toro, malha, brilho } = V;

/* nome, x0, z0, x1, z1 */
const SALAS = [['Quarto', -15, -10, -6, -3], ['Cozinha', -15, -3, -6, 4], ['Sala', -6, -10, 6, 4], ['Confessionário', 6, -10, 11, -4], ['Banheiro', 11, -10, 15, -4], ['Quarto do Chefe', 6, -4, 15, 4], ['Academia', -15, 10.5, -8.5, 17], ['Piscina', 4, 7.4, 12, 14.2]];
V.salaDe = (x, z) => { const s = SALAS.find(s => x >= s[1] && x < s[3] && z >= s[2] && z < s[4]); return s ? s[0] : 'Jardim'; };

/* balão com emoji acima da cabeça */
V.balao = function(a, e, seg){
  if (!a.bal){ a.bal = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); a.bal.scale.set(.85, .85, 1); a.bal.position.y = 2.72; a.b.root.add(a.bal); }
  a.bal.material.map = emoji(e); a.bal.material.needsUpdate = true; a.bal.visible = true; a.balT = seg || 2;
};
const emoji = e => V.tex('bal' + e, 128, 128, x => { x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 56, 50, 0, 7); x.fill(); x.beginPath(); x.moveTo(48, 98); x.lineTo(64, 124); x.lineTo(80, 98); x.fill(); x.fillStyle = '#2a1450'; x.font = '60px "Segoe UI Emoji","Noto Color Emoji","Apple Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 64, 60); });

const PISC = { x0: 4, x1: 12, z0: 8, z1: 13.5 }, RAIO = .36;

V.mansao = function(){
  const g = new THREE.Group(), P = [], caixas = [], paredes = [], lugares = [], objs = [];
  const add = (ge, c, p, s, r) => P.push({ g: ge, c, p, s, r });
  const bloq = (x, z, w, d) => caixas.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  /* peça num móvel girado: lx/lz no eixo do móvel */
  const gira = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
  const senta = (x, z, yaw, ax, az, y) => lugares.push({ x, z, yaw, pose: 'senta', ax, az, y: y || 0, sent: true });
  const fica = (x, z, yaw, pose) => lugares.push({ x, z, yaw, pose: pose || '', ax: x, az: z });

  /* ----- Pisos ----- */
  const chapa = (x0, z0, x1, z1, y, c) => add(rbox(x1 - x0, .3, z1 - z0, .02), c, [(x0 + x1) / 2, y - .15, (z0 + z1) / 2]);
  const verde = '#62c96b';
  chapa(-90, -90, PISC.x0, 90, -.02, verde); chapa(PISC.x1, -90, 90, 90, -.02, verde); chapa(PISC.x0, -90, PISC.x1, PISC.z0, -.02, verde); chapa(PISC.x0, PISC.z1, PISC.x1, 90, -.02, verde);
  chapa(-15, -10, -6, -3, .005, '#b9a4ff'); chapa(-15, -3, -6, 4, .005, '#ffffff'); chapa(-6, -10, 6, 4, .005, '#eec48f'); chapa(6, -10, 11, -4, .005, '#4b2f8c'); chapa(11, -10, 15, -4, .005, '#c9f3ff'); chapa(6, -4, 15, 4, .005, '#d98a4e');
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) chapa(-15 + i, -3 + j, -14 + i, -2 + j, .012, '#8ff0de');
  for (let i = 0; i < 11; i++) if (i % 2) chapa(-6, -10 + i * 1.27, 6, -8.73 + i * 1.27, .012, '#e5b67c');
  chapa(-15, 4, 15, 6.6, .005, '#d9a066'); for (let i = 0; i < 15; i += 2) chapa(-15 + i * 2, 4, -13 + i * 2, 6.6, .012, '#cf9358');
  chapa(-15, 10.5, -8.5, 17, .005, '#4a4570'); chapa(-14.4, 11.1, -9.1, 16.4, .012, '#5d5790');
  add(cil(3, 3, .04, 40), '#ff5f9e', [0, .02, -6.2]); add(cil(2.5, 2.5, .04, 40), '#ffd23f', [0, .03, -6.2]); add(cil(1.9, 1.9, .04, 40), '#ff8fc0', [0, .04, -6.2]);
  add(cil(2, 2, .04, 32), '#ffffff', [-10.6, .02, -5]); add(cil(1.7, 1.7, .04, 32), '#7a5cff', [-10.6, .03, -5]);
  add(cil(2.1, 2.1, .04, 32), '#ffd23f', [9.6, .02, 0]); add(cil(1.8, 1.8, .04, 32), '#c0264f', [9.6, .03, 0]); add(cil(1.7, 1.7, .04, 32), '#ff4d8d', [8.5, .02, -7.2]);
  /* piscina rasa, com deque branco */
  chapa(PISC.x0, PISC.z0, PISC.x1, PISC.z1, -.35, '#8fe6ff'); chapa(PISC.x0 - .6, PISC.z0 - .6, PISC.x1 + .6, PISC.z0, .02, '#ffffff'); chapa(PISC.x0 - .6, PISC.z1, PISC.x1 + .6, PISC.z1 + .6, .02, '#ffffff'); chapa(PISC.x0 - .6, PISC.z0, PISC.x0, PISC.z1, .02, '#ffffff'); chapa(PISC.x1, PISC.z0, PISC.x1 + .6, PISC.z1, .02, '#ffffff');
  const agua = malha(new THREE.PlaneGeometry(PISC.x1 - PISC.x0, PISC.z1 - PISC.z0), new THREE.MeshBasicMaterial({ color: V.cor('#25b9ee'), transparent: true, opacity: .62, depthWrite: false }), (PISC.x0 + PISC.x1) / 2, -.09, (PISC.z0 + PISC.z1) / 2, g); agua.rotation.x = -Math.PI / 2; agua.castShadow = false;
  add(toro(.5, .16), '#ff6fcf', [10.4, -.03, 12.2], 1, [Math.PI / 2, 0, 0]); add(toro(.5, .165, 1), '#ffffff', [10.4, -.03, 12.2], 1, [Math.PI / 2, 0, 0]);
  /* pista de dança */
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) chapa(-6.5 + i, 10.2 + j, -5.5 + i, 11.2 + j, .012, V.FESTA[(i * 2 + j) % 6]);

  /* ----- Paredes: baixam quando ficam entre a câmera e o jogador ----- */
  function parede(x0, z0, x1, z1, c, o){
    o = o || {}; const h = o.h || 2.8, hz = Math.abs(x1 - x0) > Math.abs(z1 - z0), w = hz ? Math.abs(x1 - x0) + .2 : .24, d = hz ? .24 : Math.abs(z1 - z0) + .2, x = (x0 + x1) / 2, z = (z0 + z1) / 2, q = new THREE.Group(), deco = new THREE.Group();
    q.position.set(x, 0, z); g.add(q); V.fundida([{ g: rbox(w, h, d, .03), c, p: [0, h / 2, 0] }, { g: rbox(w + .04, .12, d + .06, .03), c: '#ffffff', p: [0, h, 0] }, { g: rbox(w + .02, .18, d + .04, .02), c: '#ffffff', p: [0, .09, 0] }], q);
    if (o.deco){ V.fundida(o.deco, deco); q.add(deco); }
    if (!o.solta) bloq(x, z, w, d); const p = { q, deco, x0, z0, x1, z1, k: 1 }; paredes.push(p); return p;
  }
  const olho = (y, z, e) => [{ g: esf(1, 22), c: '#ffffff', p: [0, y, z], s: [1.05 * e, .62 * e, .08] }, { g: esf(1, 20), c: '#ff4d8d', p: [0, y, z + .05], s: [.46 * e, .46 * e, .08] }, { g: esf(1, 16), c: '#2a1450', p: [0, y, z + .1], s: [.24 * e, .24 * e, .07] }, { g: esf(1, 10), c: '#ffffff', p: [.12 * e, y + .13 * e, z + .16], s: [.08 * e, .08 * e, .03] }];
  const quadros = (n, z, l) => { const r = []; for (let i = 0; i < n; i++){ const x = (i - (n - 1) / 2) * l; r.push({ g: rbox(.95, 1.05, .08, .03), c: '#ffffff', p: [x, 1.85, z] }, { g: rbox(.78, .88, .08, .03), c: V.FESTA[(i * 2 + 1) % 6], p: [x, 1.85, z + .03] }, { g: esf(1, 14), c: V.FESTA[(i * 2 + 4) % 6], p: [x, 1.85, z + .06], s: [.24, .24, .05] }); } return r; };
  const LIL = '#8f74ff', TEA = '#2fb9b0', ROX = '#5b2f9e', AZU = '#58b9f0', OUR = '#f0a92e', ROS = '#ff7fb0', JAR = '#ff8a5c';
  parede(-15, -10, -6, -10, LIL, { deco: quadros(4, .14, 1.9) });
  parede(-6, -10, 6, -10, TEA, { deco: [{ g: rbox(4.2, 2, .14, .06), c: '#20183f', p: [0, 1.55, .16] }, { g: rbox(3.9, 1.7, .1, .04), c: '#6a3fc4', p: [0, 1.55, .2] }, ...olho(1.55, .24, 1.05), ...[-4.4, -3.3, 3.3, 4.4].map((x, i) => ({ g: rbox(.7, 1.5, .1, .05), c: V.FESTA[i], p: [x, 1.6, .15] }))] });
  const almof = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) almof.push({ g: rbox(.78, .84, .16, .08), c: (i + j) % 2 ? '#7a3fe0' : '#6431c4', p: [-2.05 + i * .82, .55 + j * .88, .16] });
  parede(6, -10, 11, -10, ROX, { deco: [...almof, ...olho(2.15, .26, .62)] });
  parede(11, -10, 15, -10, AZU, { deco: [{ g: rbox(2.7, 1.3, .08, .05), c: '#ffd23f', p: [0, 1.75, .14] }, { g: rbox(2.5, 1.1, .08, .04), c: '#dffaff', p: [0, 1.75, .17] }, ...[-1.1, -.55, 0, .55, 1.1].map(x => ({ g: esf(.08, 10), c: '#fff3a8', p: [x, 2.5, .2] }))] });
  parede(-15, -10, -15, -3, LIL); parede(-15, -3, -15, 4, TEA); parede(15, -10, 15, -4, AZU); parede(15, -4, 15, 4, OUR);
  parede(-6, -10, -6, -7.6, LIL); parede(-6, -5.4, -6, -3, LIL); parede(-6, -3, -6, -.8, TEA); parede(-6, 1.4, -6, 4, TEA);
  parede(6, -10, 6, -8, ROX); parede(6, -6, 6, -4, ROX); parede(6, -4, 6, -1.1, OUR); parede(6, 1.1, 6, 4, OUR);
  parede(-15, -3, -6, -3, TEA, { deco: [-3, -1.5, 0, 1.5, 3].map((x, i) => ({ g: rbox(1.4, .8, .3, .06), c: i % 2 ? '#ffd23f' : '#ff8a3d', p: [x, 2.05, .26] })) });
  parede(6, -4, 11, -4, OUR); parede(11, -4, 12, -4, OUR); parede(14, -4, 15, -4, OUR); parede(11, -10, 11, -4, AZU);
  parede(-15, 4, -12, 4, ROS); parede(-10, 4, -6, 4, ROS); parede(-6, 4, -2.2, 4, ROS); parede(2.2, 4, 6, 4, ROS); parede(6, 4, 15, 4, ROS);
  parede(-15, 4, -15, 17, JAR, { h: 2.3 }); parede(15, 4, 15, 17, JAR, { h: 2.3 }); parede(-15, 17, -1.6, 17, JAR, { h: 2.3 }); parede(1.6, 17, 15, 17, JAR, { h: 2.3 });
  /* porta do confessionário: abre para quem chega perto */
  const porta = parede(6, -8, 6, -6, '#ff3048', { h: 2.4, solta: true }); let abre = 0;
  const luz = malha(esf(.17, 12), new THREE.MeshBasicMaterial({ color: 0xff3048 }), 5.75, 2.95, -7, g); luz.castShadow = false;
  const placa = (t, x, y, z, e) => { const s = V.plaquinha(t, '#ffd23f'); s.position.set(x, y, z); s.scale.multiplyScalar(e || 1.5); g.add(s); return s; };
  placa('Confessionário', 5.7, 3.4, -7, 1.7); placa('Arena de provas', 0, 3.3, 17, 1.7);
  parede(-1.6, 17, 1.6, 17, '#ff4d8d', { h: 2.6, deco: [...[-1.7, 1.7].map(x => ({ g: rbox(.5, 3, .5, .1), c: '#7a3fe0', p: [x, 1.5, 0] })), { g: rbox(4, .6, .6, .15), c: '#ffd23f', p: [0, 3, 0] }] });

  /* ----- Móveis ----- */
  function sofa(x, z, ry, n, c, c2){
    const w = n * .95 + .4, a = (ge, cc, lx, y, lz) => { const p = gira(x, z, ry, lx, lz); add(ge, cc, [p[0], y, p[1]], 1, [0, ry, 0]); };
    a(rbox(w, .46, 1.05, .14), c, 0, .24, 0); a(rbox(w, .72, .32, .14), c, 0, .68, -.42); for (const s of [-1, 1]) a(rbox(.26, .66, 1.05, .12), c, s * (w / 2), .4, 0); a(rbox(.5, .42, .16, .08), c2, -w / 2 + .45, .72, -.2);
    const deitado = Math.abs(Math.sin(ry)) > .5; bloq(x, z, deitado ? 1.15 : w + .26, deitado ? w + .26 : 1.15);
    for (let i = 0; i < n; i++){ const lx = (i - (n - 1) / 2) * .95, p = gira(x, z, ry, lx, .1), q = gira(x, z, ry, lx, 1.05); senta(p[0], p[1], ry, q[0], q[1]); }
  }
  const planta = (x, z, e) => { e = e || 1; add(cil(.36 * e, .27 * e, .6 * e, 14), '#ffffff', [x, .3 * e, z]); for (let i = 0; i < 7; i++) add(esf(1, 10), i % 2 ? '#37c871' : '#209a5a', [x + Math.sin(i * .9) * .34 * e, (1 + i % 3 * .22) * e, z + Math.cos(i * .9) * .34 * e], [.13 * e, .5 * e, .2 * e], [Math.cos(i * .9) * .5, 0, -Math.sin(i * .9) * .5]); bloq(x, z, .6 * e, .6 * e); };
  sofa(0, -3.4, Math.PI, 4, '#ff5f9e', '#ffd23f'); sofa(-3.7, -6.2, Math.PI / 2, 2, '#7a5cff', '#ff8a3d'); sofa(3.7, -6.2, -Math.PI / 2, 2, '#38a3ff', '#ffd23f');
  add(cil(.85, .75, .34, 28), '#ffffff', [0, .2, -6.2]); add(cil(.12, .09, .2, 10), '#ff4d6d', [.3, .47, -6]); add(esf(.16, 10), '#54d66a', [-.25, .46, -6.4]); bloq(0, -6.2, 1.5, 1.5);
  planta(-5.3, -9.3); planta(5.3, -9.3); planta(-5.3, 3.3); planta(5.3, 3.3);
  /* mesa de jantar da sala */
  add(rbox(3.6, .12, 1.3, .05), '#ffffff', [0, .82, .5]); for (const x of [-1.3, 1.3]) add(cil(.1, .16, .78, 10), '#7a3fe0', [x, .4, .5]); for (let i = 0; i < 3; i++) add(cil(.22, .2, .05, 14), V.FESTA[i], [-1.1 + i * 1.1, .91, .5]); bloq(0, .5, 3.6, 1.2);
  for (const x of [-1.1, 0, 1.1]){ add(cil(.27, .22, .46, 14), '#ff8a3d', [x, .24, 1.6]); senta(x, 1.55, Math.PI, x, 2.5); }
  /* quarto */
  [-13.6, -11.2, -8.8].forEach((x, i) => { const c = ['#ff6fcf', '#38a3ff', '#ffd23f'][i]; add(rbox(1.7, .4, 2.6, .1), '#ffffff', [x, .22, -8.6]); add(rbox(1.72, .22, 1.7, .1), c, [x, .43, -8.15]); add(rbox(1.2, .22, .55, .1), '#ffffff', [x, .5, -9.45]); add(rbox(1.8, 1.1, .16, .07), c, [x, .6, -9.8]); bloq(x, -8.55, 1.7, 2.6); for (const s of [-.4, .4]) senta(x + s, -7.45, 0, x + s, -6.4, .03); });
  add(rbox(.8, 1.9, 2.2, .06), '#ffffff', [-14.5, .95, -4.6]); for (const s of [-.5, .5]) add(rbox(.1, 1.6, .9, .03), '#ff8fc0', [-14.08, .95, -4.6 + s]); bloq(-14.5, -4.6, .9, 2.2);
  /* cozinha */
  add(rbox(1, .92, 5.2, .05), '#ff8a3d', [-14.4, .46, -.3]); add(rbox(1.1, .1, 5.3, .03), '#ffffff', [-14.4, .95, -.3]); add(rbox(.8, .05, .95, .02), '#2c2a4a', [-14.4, 1.01, 0]); for (const a of [-.2, .2]) add(cil(.15, .15, .03, 14), '#ff3048', [-14.4 + a, 1.04, a]); add(cil(.24, .2, .26, 16), '#7a5cff', [-14.2, 1.18, -.2]); add(rbox(.6, .05, .8, .02), '#8fe6ff', [-14.4, 1.01, -1.8]); bloq(-14.4, -.3, 1.1, 5.3);
  add(rbox(1, 1.95, 1.05, .1), '#ff4d6d', [-14.4, .98, 3.1]); add(rbox(.05, .5, .06, .02), '#ffffff', [-13.88, 1.3, 2.75]); bloq(-14.4, 3.1, 1.05, 1.1);
  add(rbox(1.4, .92, 3, .08), '#1fc8b4', [-10.5, .46, .4]); add(rbox(1.7, .1, 3.3, .04), '#ffffff', [-10.5, .95, .4]); add(esf(.2, 12), '#ff3048', [-10.6, 1.12, .9]); add(esf(.17, 12), '#ffd23f', [-10.3, 1.12, 1.1]); add(cil(.3, .2, .16, 16), '#38a3ff', [-10.5, 1.08, -.4]); bloq(-10.5, .4, 1.6, 3.2);
  fica(-9.1, -.4, -Math.PI / 2, 'fala'); fica(-9.1, 1.2, -Math.PI / 2); fica(-12, 1.1, Math.PI / 2, 'fala'); fica(-12.1, 3.1, 2.2);
  /* confessionário */
  add(rbox(1.5, .5, 1.2, .16), '#ff3048', [8.5, .27, -8.6]); add(rbox(1.5, 1.45, .4, .18), '#ff3048', [8.5, .95, -9.1]); for (const s of [-1, 1]) add(rbox(.3, .8, 1.2, .13), '#d91f45', [8.5 + s * .75, .5, -8.6]); bloq(8.5, -8.7, 1.8, 1.4);
  for (const s of [-1, 1]){ add(cil(.05, .05, 2, 8), '#ffd23f', [8.5 + s * 1.9, 1, -9.2]); add(esf(.24, 12), '#fff3a8', [8.5 + s * 1.9, 2.1, -9.2]); }
  /* banheiro */
  add(rbox(3, .85, .8, .08), '#ffffff', [13, .43, -9.5]); for (const s of [-.7, .7]) add(cil(.3, .2, .14, 18), '#8fe6ff', [13 + s, .9, -9.45]); bloq(13, -9.5, 3, .9);
  add(rbox(1.1, .62, 2.3, .2), '#ffffff', [11.8, .33, -6.6]); add(rbox(.85, .1, 2, .04), '#8fe6ff', [11.8, .62, -6.6]); for (let i = 0; i < 6; i++) add(esf(.15 + i % 3 * .04, 10), '#ffffff', [11.65 + i % 2 * .3, .7, -7.3 + i * .28]); bloq(11.8, -6.6, 1.2, 2.4);
  /* quarto do Chefe */
  add(rbox(2.9, .45, 2.4, .12), '#ffffff', [13.3, .25, 0]); add(rbox(1.9, .24, 2.42, .1), '#c0264f', [12.8, .48, 0]); for (const s of [-.55, .55]) add(rbox(.6, .24, .85, .1), '#ffffff', [14.2, .56, s]); add(rbox(.2, 1.7, 2.7, .1), '#ffd23f', [14.8, .85, 0]); bloq(13.3, 0, 3, 2.4);
  add(cil(.3, .26, .2, 14), '#ffd23f', [14.7, 1.85, 0]); for (let i = 0; i < 5; i++) add(cil(.01, .07, .2, 6), '#ffd23f', [14.7 + Math.cos(i * 1.257) * .25, 2.04, Math.sin(i * 1.257) * .25]);
  sofa(8.6, 3.2, Math.PI, 2, '#ffb52e', '#c0264f'); planta(14.3, 3.3); planta(6.8, -3.3); fica(10, -2.4, .6); fica(11, -2.2, -1.6, 'fala');
  /* jardim */
  sofa(-14, 7.6, Math.PI / 2, 2, '#1fc8b4', '#ff6fcf'); sofa(8, 15.6, Math.PI, 3, '#ffd23f', '#ff4d8d'); planta(14.1, 5.1, 1.3); planta(14.1, 16, 1.3); planta(3, 16.1, 1.2); planta(-7.6, 16.1, 1.2);
  add(rbox(2.6, 1, .8, .1), '#7a3fe0', [-4, .5, 15.7]); add(rbox(2.7, .1, .9, .03), '#ffd23f', [-4, 1.02, 15.7]); for (const s of [-.6, .6]) add(cil(.32, .32, .06, 20), '#2c2a4a', [-4 + s, 1.1, 15.7]); bloq(-4, 15.7, 2.7, .9);
  for (const s of [-1, 1]){ add(rbox(.8, 1.7, .7, .08), '#2c2a4a', [-4 + s * 2.1, .85, 15.8]); add(cil(.27, .27, .06, 18), '#ff4d8d', [-4 + s * 2.1, .6, 15.44], 1, [Math.PI / 2, 0, 0]); add(cil(.17, .17, .06, 16), '#ffd23f', [-4 + s * 2.1, 1.25, 15.44], 1, [Math.PI / 2, 0, 0]); bloq(-4 + s * 2.1, 15.8, .8, .7); }
  fica(-5.4, 12.9, .4, 'danca'); fica(-3, 12.6, -.4, 'danca'); fica(-4.2, 11.2, 0, 'danca'); fica(6.2, 10.4, .9, ''); fica(7.6, 11.4, -2.2, 'fala'); fica(9.8, 9.6, -1.4); fica(1.2, 8.6, -1.5, 'fala'); fica(-.4, 8.7, 1.5); fica(3.4, 5.4, 0);
  /* academia */
  add(rbox(1, .22, 2.2, .08), '#2c2a4a', [-13.6, .13, 13.4]); add(rbox(.8, .06, 1.9, .02), '#8a84a8', [-13.6, .26, 13.4]); for (const s of [-.45, .45]) add(cil(.05, .05, 1.2, 8), '#ffd23f', [-13.6 + s, .8, 12.45]); add(rbox(1, .3, .14, .05), '#ff4d8d', [-13.6, 1.4, 12.42]); bloq(-13.6, 13.4, 1.1, 2.3);
  add(rbox(2.4, .5, .6, .06), '#ffffff', [-11.6, .3, 16.3]); for (let i = 0; i < 4; i++){ const x = -12.4 + i * .55; add(cil(.05, .05, .36, 8), '#8a84a8', [x, .68, 16.3], 1, [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) add(cil(.14, .14, .12, 12), V.FESTA[i], [x, .68, 16.3 + s * .19], 1, [Math.PI / 2, 0, 0]); } bloq(-11.6, 16.3, 2.4, .7);
  fica(-11.8, 12.4, .3, 'treina'); fica(-10, 14.2, -.6, 'treina');
  /* do lado de fora: árvores e refletores com câmeras */
  for (let i = 0; i < 26; i++){ const a = i / 26 * V.TAU + .1, r = 27 + i % 4 * 3.4, x = Math.sin(a) * r, z = Math.cos(a) * r + 3; add(cil(.3, .45, 2.6, 8), '#8a5a34', [x, 1.3, z]); add(esf(1, 12), i % 3 ? '#2fae5e' : '#54d66a', [x, 3.9 + i % 3 * .4, z], [1.9, 2.1, 1.9]); }
  for (const [x, z] of [[-15.6, -10.6], [15.6, -10.6], [-15.6, 17.6], [15.6, 17.6]]){ add(cil(.14, .2, 5, 8), '#4b2f8c', [x, 2.5, z]); const y = Math.atan2(-x, 3.5 - z); add(rbox(.6, .5, .95, .1), '#ffd23f', [x, 5.1, z], 1, [0, y, 0]); add(esf(.24, 12), '#2a1450', [x + Math.sin(y) * .5, 5.1, z + Math.cos(y) * .5]); }
  V.fundida(P, g);
  const drone = V.drone(); drone.g.scale.setScalar(.55); drone.g.position.set(2, 3.4, 8); g.add(drone.g);

  /* ----- Pontos de interação ----- */
  const anelG = V.geo('anelCasa', () => { const r = new THREE.RingGeometry(.5, .66, 28); r.rotateX(-Math.PI / 2); return r; });
  [['fogao', '🍳', 'Cozinhar', -13.2, 0], ['roda', '💬', 'Puxar uma roda de conversa', 1.9, -8.1], ['cama', '🌙', 'Fingir que dorme', -10, -6.1], ['espelho', '🪞', 'Falar com o público no espelho', 13, -8.3], ['chefe', '👑', 'Quarto do Chefe', 10.9, 0], ['som', '🎵', 'Ligar o som', -4, 14.4], ['treino', '💪', 'Treinar', -12, 14.6], ['piscina', '🏊', 'Chamar para a piscina', 7.9, 6.9], ['conf', '🎥', 'Entrar no confessionário', 8.5, -6.9], ['arena', '🏁', 'Ir para a prova', 0, 16]].forEach(([id, ic, nome, x, z]) => {
    const q = new THREE.Group(); q.position.set(x, 0, z); const anel = malha(anelG, brilho('#ffd23f', .85), 0, .06, 0, q); anel.castShadow = anel.receiveShadow = false;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emoji(ic), transparent: true, depthWrite: false })); s.scale.set(.8, .8, 1); s.position.y = 1.9; q.add(s); g.add(q); objs.push({ id, nome, x, z, q, s, anel, on: true });
  });

  /* ----- Colisão e caminhos ----- */
  const livre = (x, z, r) => { if (x < -14.6 || x > 14.6 || z < -9.6 || z > 16.6) return false; for (const b of caixas) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false; return true; };
  const NX = 60, NZ = 54, X0 = -14.75, Z0 = -9.75, gr = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) gr[j * NX + i] = livre(X0 + i * .5, Z0 + j * .5, RAIO + .04) ? 1 : 0;
  function celula(x, z){ const i = Math.round((x - X0) / .5), j = Math.round((z - Z0) / .5); for (let r = 0; r < 8; r++){ let m = -1, md = 99; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++){ const p = i + a, q = j + b; if (Math.max(Math.abs(a), Math.abs(b)) !== r || p < 0 || q < 0 || p >= NX || q >= NZ || !gr[q * NX + p]) continue; const d = Math.hypot(X0 + p * .5 - x, Z0 + q * .5 - z); if (d < md){ md = d; m = q * NX + p; } } if (m >= 0) return m; } return -1; }
  const ve = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .2); for (let i = 1; i < n; i++) if (!livre(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, RAIO + .02)) return false; return true; };
  function caminho(x0, z0, x1, z1){
    const de = celula(x0, z0), ate = celula(x1, z1); if (de < 0 || ate < 0) return []; const veio = new Int32Array(NX * NZ).fill(-1), f = [ate]; veio[ate] = ate;
    for (let k = 0; k < f.length && veio[de] < 0; k++){ const c = f[k], i = c % NX, j = c / NX | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]){ const p = i + a, q = j + b, n = q * NX + p; if (p < 0 || q < 0 || p >= NX || q >= NZ || veio[n] >= 0 || !gr[n] || a && b && (!gr[j * NX + p] || !gr[q * NX + i])) continue; veio[n] = c; f.push(n); } }
    if (veio[de] < 0) return []; const pt = []; for (let c = de; ; c = veio[c]){ pt.push([X0 + c % NX * .5, Z0 + (c / NX | 0) * .5]); if (c === ate) break; }
    if (livre(x1, z1, RAIO)) pt.push([x1, z1]); const r = []; let i = 0; while (i < pt.length - 1){ let j = pt.length - 1; while (j > i + 1 && !ve(pt[i], pt[j])) j--; r.push(pt[j]); i = j; } return r.length ? r : pt;
  }
  /* anda pela rota; devolve true quando chegou */
  function segue(a, rota, v){ while (rota.length && Math.hypot(rota[0][0] - a.x, rota[0][1] - a.z) < (rota.length > 1 ? .3 : .16)) rota.shift(); if (!rota.length){ a.ix = a.iz = 0; return true; } const dx = rota[0][0] - a.x, dz = rota[0][1] - a.z, d = Math.hypot(dx, dz) || 1, k = v * (rota.length > 1 ? 1 : clamp(d / .5, .35, 1)); a.ix = dx / d * k; a.iz = dz / d * k; return false; }
  const chao = (x, z) => x > PISC.x0 && x < PISC.x1 && z > PISC.z0 && z < PISC.z1 ? -.35 : 0;
  function colide(a){
    for (let v = 0; v < 2; v++) for (const b of caixas){ const nx = clamp(a.x, b.x0, b.x1), nz = clamp(a.z, b.z0, b.z1), dx = a.x - nx, dz = a.z - nz, d = Math.hypot(dx, dz); if (d >= RAIO) continue;
      if (d > 1e-4){ a.x = nx + dx / d * RAIO; a.z = nz + dz / d * RAIO; } else { const l = [a.x - b.x0, b.x1 - a.x, a.z - b.z0, b.z1 - a.z], m = Math.min(...l), i = l.indexOf(m); if (i === 0) a.x = b.x0 - RAIO; else if (i === 1) a.x = b.x1 + RAIO; else if (i === 2) a.z = b.z0 - RAIO; else a.z = b.z1 + RAIO; } }
    a.x = clamp(a.x, -14.6, 14.6); a.z = clamp(a.z, -9.6, 16.6);
  }

  /* ----- Rotina dos moradores ----- */
  const M = { g, objs, chao, colide, caminho, segue, lugares, porta: id => objs.find(o => o.id === id) };
  const larga = a => { if (a.lug){ a.lug.dono = null; a.lug = null; } };
  function escolhe(a, filtro){ const l = lugares.filter(s => !s.dono && s !== a.lug && (!filtro || filtro(s))); return l.length ? pick(l) : null; }
  function vai(a, s){ if (!s) return; larga(a); s.dono = a; a.lug = s; a.b.pose = ''; if (a.sent){ a.modo = 'levanta'; a.tm = 0; } else { a.modo = 'anda'; a.rota = caminho(a.x, a.z, s.ax, s.az); a.fixaYaw = null; } a.t = rand(9, 24); a.lim = 22; }
  function instala(a){ const s = a.lug; a.x = s.x; a.z = s.z; a.y = s.sent ? s.y : chao(s.x, s.z); a.vx = a.vz = a.vy = 0; a.sent = !!s.sent; a.saiu = s.sent ? s : null; a.b.pose = s.pose; a.fixaYaw = a.yaw = s.yaw; a.modo = 'fica'; a.t = rand(3, 20); }
  M.poe = (a, filtro) => { const s = escolhe(a, filtro) || escolhe(a); larga(a); if (s){ s.dono = a; a.lug = s; a.saiu = null; instala(a); } };
  M.chama = (a, filtro) => { const s = escolhe(a, filtro); if (s) vai(a, s); return !!s; };
  M.tira = larga;
  M.npc = function(a, dt){
    a.ix = a.iz = 0; if (a.preso){ if (!a.sent) V.move(a, dt, M); return; }
    if (a.modo === 'fica'){ a.t -= dt; if (!a.sent) V.move(a, dt, M); if (a.t <= 0) vai(a, escolhe(a)); if (a.t <= 0) a.t = 5; return; }
    if (a.modo === 'levanta'){ const o = a.saiu || { ax: a.x, az: a.z }; a.sent = true; a.tm += dt * 2.6; a.x += (o.ax - a.x) * Math.min(1, dt * 7); a.z += (o.az - a.z) * Math.min(1, dt * 7); if (a.tm >= 1){ a.sent = false; a.modo = 'anda'; a.fixaYaw = null; a.rota = caminho(a.x, a.z, a.lug.ax, a.lug.az); } return; }
    if (a.modo === 'senta'){ const s = a.lug; a.tm += dt * 2.4; a.x += (s.x - a.x) * Math.min(1, dt * 7); a.z += (s.z - a.z) * Math.min(1, dt * 7); a.y = s.y; if (a.tm >= 1) instala(a), a.t = rand(9, 24); return; }
    a.lim -= dt; const ch = segue(a, a.rota || (a.rota = []), 1); V.move(a, dt, M);
    if (ch || a.lim <= 0){ const s = a.lug; if (!s || a.lim <= 0){ vai(a, escolhe(a)); return; } a.vx = a.vz = 0; a.fixaYaw = s.yaw; if (s.sent){ a.modo = 'senta'; a.sent = true; a.saiu = s; a.tm = 0; a.b.pose = 'senta'; } else { a.modo = 'fica'; a.b.pose = s.pose; } }
  };

  /* ----- Quadro ----- */
  const cruza = (ax, az, bx, bz, p) => { const d = (bx - ax) * (p.z1 - p.z0) - (bz - az) * (p.x1 - p.x0); if (Math.abs(d) < 1e-6) return false; const t = ((p.x0 - ax) * (p.z1 - p.z0) - (p.z0 - az) * (p.x1 - p.x0)) / d, u = ((p.x0 - ax) * (bz - az) - (p.z0 - az) * (bx - ax)) / d; return t > 0 && t < 1 && u > -.02 && u < 1.02; };
  let tb = 2;
  M.passo = function(dt, eu, gente){
    const c = V.cam.position, dx = c.x - eu.x, dz = c.z - eu.z, d = Math.hypot(dx, dz) || 1, nx = -dz / d * 2, nz = dx / d * 2, k = 1 - Math.exp(-dt * 10);
    for (const p of paredes){ const tapa = cruza(eu.x, eu.z, c.x, c.z, p) || cruza(eu.x + nx, eu.z + nz, c.x + nx, c.z + nz, p) || cruza(eu.x - nx, eu.z - nz, c.x - nx, c.z - nz, p); p.k += ((tapa ? .13 : 1) - p.k) * k; p.q.scale.y = p.k; p.deco.visible = p.k > .6; }
    const perto = [eu, ...gente].some(a => Math.hypot(a.x - 6, a.z + 7) < 1.9); abre += ((perto ? 1 : 0) - abre) * k; porta.q.position.z = -7 + abre * 1.86; porta.q.scale.x = .5;
    luz.material.color.set(Math.sin(V.C.t * 6) > 0 ? 0xff3048 : 0x7a1028);
    for (const o of objs){ o.q.visible = o.on; o.s.position.y = 1.9 + Math.sin(V.C.t * 2.4 + o.x) * .09; const e = 1 + Math.sin(V.C.t * 4 + o.z) * .09; o.anel.scale.set(e, 1, e); }
    agua.position.y = -.09 + Math.sin(V.C.t * 1.4) * .015; const dr = drone.g, al = Math.atan2(-dx, -dz) + .75; dr.position.x += (eu.x + Math.sin(al) * 3.4 - dr.position.x) * dt * 1.3; dr.position.z += (eu.z + Math.cos(al) * 3.4 - dr.position.z) * dt * 1.3; dr.position.y = 3.5 + Math.sin(V.C.t * 1.9) * .15; dr.rotation.y = Math.atan2(eu.x - dr.position.x, eu.z - dr.position.z); drone.passo(dt, V.C.t);
    for (const a of gente) if (a.bal && a.balT > 0 && (a.balT -= dt) <= 0) a.bal.visible = false;
    tb -= dt; if (tb <= 0){ tb = rand(.9, 2.2); const a = pick(gente); if (a && !a.preso && a.modo === 'fica' && !(a.balT > 0)){ const b = gente.find(b => b !== a && Math.hypot(a.x - b.x, a.z - b.z) < 2.6); if (b) V.balao(a, pick(['💬', '😂', '🤔', '😮', '🙌']), 1.8); else if (a.b.pose === 'danca') V.balao(a, '🎶', 1.8); } }
  };
  return M;
};
})();
