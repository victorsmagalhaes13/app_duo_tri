/* Maré Pirata — mundo: mar com ondas, ilhas, portos, árvores e os modelos 3D (navios, pirata, barris, baús). */
function criaMundo(T, leve){
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const lim = (v, a, b) => v < a ? a : v > b ? b : v, mist = (a, b, k) => a + (b - a) * k;
  const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function semente(s){ let a = s >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  const mats = {
    cor: new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}),
    vela: new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide, emissive: '#55524a'}),
  };

  /* junta várias peças coloridas numa geometria só */
  class Malha {
    constructor(){ this.p = []; this.c = []; }
    poe(g, x, y, z, cor, o = {}){
      const m = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'));
      m.compose(new T.Vector3(x, y, z), q, new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
      const n = g.index ? g.toNonIndexed() : g; n.applyMatrix4(m);
      const a = n.attributes.position.array, col = new T.Color(cor);
      for (let i = 0; i < a.length; i++) this.p.push(a[i]);
      for (let i = 0; i < a.length / 3; i++) this.c.push(col.r, col.g, col.b);
      g.dispose(); if (n !== g) n.dispose(); return this;
    }
    caixa(x, y, z, w, h, d, cor, o){ return this.poe(new T.BoxGeometry(w, h, d), x, y, z, cor, o); }
    cil(x, y, z, r1, r2, h, cor, seg, o){ return this.poe(new T.CylinderGeometry(r1, r2, h, seg || 7), x, y, z, cor, o); }
    cone(x, y, z, r, h, cor, seg, o){ return this.poe(new T.ConeGeometry(r, h, seg || 6), x, y, z, cor, o); }
    bola(x, y, z, r, cor, o = {}){ return this.poe(new T.IcosahedronGeometry(r, o.det == null ? 1 : o.det), x, y, z, cor, o); }
    tri(a, b, c, cor){ const k = new T.Color(cor); this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i++) this.c.push(k.r, k.g, k.b); return this; }
    quad(a, b, c, d, cor){ return this.tri(a, b, c, cor).tri(a, c, d, cor); }
    geo(){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
    mesh(mat){ return new T.Mesh(this.geo(), mat || mats.cor); }
  }

  const grupo = new T.Group();
  const M = 1650, LADO = M * 2;

  /* ---------- ilhas ---------- */
  const ILHAS = [
    {id: 'velho', nome: 'Porto Velho', sub: 'Seu porto de origem', x: -900, z: 700, r: 150, h: 24, porto: true, doca: 0.75},
    {id: 'rubi', nome: 'Enseada Rubi', sub: 'Porto de contrabandistas', x: 760, z: 960, r: 140, h: 28, porto: true, doca: -2.3},
    {id: 'sol', nome: 'Baía do Sol', sub: 'Porto da Coroa, cheio de marinha', x: 960, z: -760, r: 150, h: 22, porto: true, doca: 2.6},
    {id: 'coco', nome: 'Ilhota do Coco', sub: 'Coqueiros e areia branca', x: -640, z: 440, r: 58, h: 9},
    {id: 'papagaios', nome: 'Ilha dos Papagaios', sub: 'Selva fechada e barulhenta', x: -380, z: -420, r: 95, h: 30},
    {id: 'sino', nome: 'Pedra do Sino', sub: 'Um rochedo que canta com o vento', x: 260, z: 300, r: 62, h: 34, rocha: true},
    {id: 'verde', nome: 'Ilha Verde', sub: 'Mata virgem até o topo', x: -1250, z: -50, r: 120, h: 38},
    {id: 'lua', nome: 'Ilha da Lua', sub: 'Dizem que um pirata morreu aqui', x: -1150, z: -950, r: 110, h: 44, peca: 1},
    {id: 'sereias', nome: 'Recife das Sereias', sub: 'Areia baixa e cantoria à noite', x: 180, z: -1200, r: 90, h: 11, peca: 2},
    {id: 'corvo', nome: 'Ilha do Corvo', sub: 'Penhascos e corvos', x: 1280, z: 250, r: 105, h: 50, peca: 3},
    {id: 'atol', nome: 'Atol Perdido', sub: 'Um anel de areia no meio do nada', x: -250, z: 1280, r: 110, h: 8, atol: true, peca: 4},
    {id: 'negro', nome: 'Rochedo Negro', sub: 'Pedra escura e afiada', x: 520, z: -380, r: 70, h: 40, rocha: true},
    {id: 'tartaruga', nome: 'Ilha da Tartaruga', sub: 'Praias de desova', x: 1250, z: 1250, r: 85, h: 16},
    {id: 'areia', nome: 'Baixio de Areia', sub: 'Mal sai da água', x: -1300, z: 1300, r: 72, h: 6},
    {id: 'farol', nome: 'Ilha do Farol', sub: 'O velho farol ainda acende', x: 110, z: 860, r: 66, h: 20, farol: true},
    {id: 'caveira', nome: 'Ilha da Caveira', sub: 'Onde a Coroa Afogada descansa', x: 1300, z: -1320, r: 118, h: 46, caveira: true, peca: 5},
  ];
  ILHAS.forEach((il, i) => { il.s = i * 1.7 + 0.3; });
  const ilha = id => ILHAS.find(l => l.id === id);

  function hIlha(il, x, z){
    const dx = x - il.x, dz = z - il.z, d = Math.hypot(dx, dz) / il.r;
    if (d > 1.35) return -30;
    const a = Math.atan2(dz, dx), n = .15 * Math.sin(a * 3 + il.s) + .09 * Math.sin(a * 5 + il.s * 2) + .05 * Math.sin(x * .07 + z * .05 + il.s);
    let k;
    if (il.atol) k = (.3 - Math.abs(d * (1 + n * .5) - .72)) * 3.2; else k = 1 - d * (1 + n);
    if (k <= 0) return -5.5 + k * 16;
    const ond = il.rocha ? 0 : Math.sin(x * .13) * Math.cos(z * .11) * .7 * suave(.2, .5, k);
    return -5.5 + 7.5 * suave(0, .14, k) + (il.h - 2) * Math.pow(suave(.1, 1, k), il.rocha ? .8 : 1.25) + ond;
  }
  function altura(x, z){
    let h = -30;
    for (const il of ILHAS){ const R = il.r * 1.4; if (Math.abs(x - il.x) > R || Math.abs(z - il.z) > R) continue; const v = hIlha(il, x, z); if (v > h) h = v; }
    return h;
  }
  function ilhaEm(x, z, folga){ for (const il of ILHAS) if (Math.hypot(x - il.x, z - il.z) < il.r + (folga || 0)) return il; return null; }

  function corChao(il, h, k){
    if (h < -1.2) return '#bfa774';
    if (h < 1.3) return '#ead8a0';
    if (il.caveira) return h > il.h * .55 ? '#3e3a3e' : k > .5 ? '#5a5a3a' : '#4c4a40';
    if (il.rocha) return h > il.h * .4 ? '#6e6a66' : '#8a8478';
    if (h > il.h * .78 && il.h > 25) return '#8a8172';
    return k > .5 ? '#5c9a44' : k > .2 ? '#4f8a3c' : '#6aa84e';
  }
  for (const il of ILHAS){
    const seg = Math.round(lim(il.r / (leve ? 4.5 : 2.9), 24, leve ? 48 : 72)), tam = il.r * 2.7;
    const g = new T.PlaneGeometry(tam, tam, seg, seg); g.rotateX(-PI / 2);
    const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setY(i, Math.max(-14, hIlha(il, pa.getX(i) + il.x, pa.getZ(i) + il.z)));
    const n = g.toNonIndexed(); g.dispose();
    const p = n.attributes.position.array, cores = new Float32Array(p.length), c = new T.Color();
    for (let i = 0; i < p.length; i += 9){
      const h = (p[i + 1] + p[i + 4] + p[i + 7]) / 3, x = (p[i] + p[i + 3] + p[i + 6]) / 3 + il.x, z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3 + il.z;
      c.set(corChao(il, h, (Math.sin(x * .09 + il.s) * Math.cos(z * .08) + 1) / 2));
      const v = 1 + Math.sin(x * 1.7 + z * 2.3) * .04;
      for (let j = 0; j < 3; j++){ cores[i + j * 3] = c.r * v; cores[i + j * 3 + 1] = c.g * v; cores[i + j * 3 + 2] = c.b * v; }
    }
    n.setAttribute('color', new T.BufferAttribute(cores, 3)); n.computeVertexNormals();
    const m = new T.Mesh(n, mats.cor); m.position.set(il.x, 0, il.z); grupo.add(m);
  }

  /* ---------- coqueiros (instanciados, dá para cortar) ---------- */
  const coqueiroG = (() => {
    const m = new Malha();
    for (let i = 0; i < 5; i++) m.cil(Math.pow(i / 5, 2) * .9, .9 + i * 1.15, 0, .2 - i * .02, .24 - i * .02, 1.2, i % 2 ? '#7a5a3a' : '#8a6a44', 6, {rz: -.08 - i * .03});
    for (let i = 0; i < 7; i++){ const a = i / 7 * TAU + .3, L = 4.2; m.cone(.6 + Math.sin(a) * .95 * L / 2, 6.1 - .32 * L / 2, Math.cos(a) * .95 * L / 2, .6, L, i % 2 ? '#3f8a3a' : '#4fa042', 4, {rx: 1.9, ry: a, sz: .3}); }
    m.bola(.55, 5.9, .25, .3, '#6a4a22', {det: 0}).bola(.75, 5.8, -.2, .28, '#6a4a22', {det: 0});
    return m.geo();
  })();
  const arvores = [];
  for (const il of ILHAS){
    const r = semente(il.s * 1000 + 7), n = il.rocha ? 4 : Math.min(70, Math.round(il.r * il.r / 230));
    let tent = 0;
    while (arvores.filter(a => a.il === il.id).length < n && tent++ < n * 12){
      const a = r() * TAU, d = Math.sqrt(r()) * il.r * .95, x = il.x + Math.cos(a) * d, z = il.z + Math.sin(a) * d, h = hIlha(il, x, z);
      if (h < 1.2 || h > Math.max(6, il.h * .72)) continue;
      if (il.porto && Math.abs(((a - il.doca) % TAU + TAU + PI) % TAU - PI) < .7) continue;
      arvores.push({il: il.id, x, y: h - .2, z, s: .8 + r() * .5, rot: r() * TAU, ok: true});
    }
  }
  const coqueiros = new T.InstancedMesh(coqueiroG, mats.cor, arvores.length);
  const mz = new T.Matrix4(), qz = new T.Quaternion(), ez = new T.Euler();
  function poeArvore(i){ const a = arvores[i]; qz.setFromEuler(ez.set(0, a.rot, 0)); mz.compose(new T.Vector3(a.x, a.y, a.z), qz, new T.Vector3(a.s, a.ok ? a.s : .001, a.s)); coqueiros.setMatrixAt(i, mz); coqueiros.instanceMatrix.needsUpdate = true; }
  arvores.forEach((a, i) => poeArvore(i)); grupo.add(coqueiros);

  /* ---------- portos, farol, caveira, pedras ---------- */
  function praia(il, ang){ // ponto de areia na direção ang, e um ponto de água funda adiante
    let d = il.r * .3, sx = il.x, sz = il.z;
    for (; d < il.r * 1.6; d += 2){ sx = il.x + Math.cos(ang) * d; sz = il.z + Math.sin(ang) * d; if (altura(sx, sz) < .4) break; }
    return {x: sx, z: sz};
  }
  const casasM = new Malha(), enfeite = new Malha();
  for (const il of ILHAS){
    const r = semente(il.s * 333 + 1);
    if (il.porto){
      const s = praia(il, il.doca), ca = Math.cos(il.doca), sa = Math.sin(il.doca);
      il.doc = {x: s.x + ca * 46, z: s.z + sa * 46};
      // píer
      enfeite.caixa(s.x + ca * 14, 1.3, s.z + sa * 14, 5, .35, 40, '#8a6a44', {ry: PI / 2 - il.doca});
      for (let k = -4; k <= 32; k += 6) for (const l of [-2.2, 2.2]) enfeite.cil(s.x + ca * k - sa * l, -1, s.z + sa * k + ca * l, .25, .25, 5, '#5a3a22', 5);
      enfeite.cil(s.x + ca * 34, 0, s.z + sa * 34, .6, .6, 3, '#d84a3a', 8).bola(s.x + ca * 34, 1.8, s.z + sa * 34, .5, '#ffd23f', {det: 0});
      // casas viradas para o mar
      let n = 0, t = 0;
      while (n < 16 && t++ < 400){
        const a = il.doca + (r() - .5) * 2.4, d = il.r * (.25 + r() * .55), x = il.x + Math.cos(a) * d, z = il.z + Math.sin(a) * d, h = altura(x, z);
        if (h < 1.6 || h > 14) continue; const w = 5 + r() * 4, dd = 5 + r() * 3, hh = 4 + r() * 3, ry = -a + PI / 2;
        const parede = ['#e8dcc0', '#d8b888', '#f0e4c8', '#c8d8d0', '#e8c8a8'][Math.floor(r() * 5)], teto = ['#a83a2a', '#7a4a3a', '#8a3a3a', '#5a4a6a'][Math.floor(r() * 4)];
        casasM.caixa(x, h + hh / 2 - .5, z, w, hh, dd, parede, {ry}).cone(x, h + hh + 1.3 - .5, z, Math.max(w, dd) * .74, 2.8, teto, 4, {ry: ry + PI / 4});
        casasM.caixa(x + Math.cos(a) * dd * .51, h + 1, z + Math.sin(a) * dd * .51, 1.2, 2, .2, '#5a3a22', {ry});
        n++;
      }
      // taverna e estaleiro (maiores)
      const tv = praia(il, il.doca + .5), te = {x: mist(tv.x, il.x, .18), z: mist(tv.z, il.z, .18)}, th = Math.max(1, altura(te.x, te.z));
      casasM.caixa(te.x, th + 3, te.z, 12, 7, 9, '#9a6a3a', {ry: -il.doca}).cone(te.x, th + 8.2, te.z, 8.8, 3.6, '#5a2a1a', 4, {ry: -il.doca + PI / 4});
      const es = praia(il, il.doca - .45), ee = {x: mist(es.x, il.x, .12), z: mist(es.z, il.z, .12)}, eh = Math.max(1, altura(ee.x, ee.z));
      for (const k of [-1, 1]) for (const j of [-1, 1]) casasM.cil(ee.x + Math.cos(il.doca) * k * 7 - Math.sin(il.doca) * j * 4, eh + 4, ee.z + Math.sin(il.doca) * k * 7 + Math.cos(il.doca) * j * 4, .4, .4, 8, '#5a3a22', 5);
      casasM.caixa(ee.x, eh + 8.2, ee.z, 9, .5, 16, '#6a4a2a', {ry: PI / 2 - il.doca});
      casasM.caixa(ee.x, eh + 1, ee.z, 3, 2.4, 10, '#a8743e', {ry: PI / 2 - il.doca});
      il.taverna = te; il.estaleiro = ee;
    }
    if (il.farol){ const h = altura(il.x, il.z); for (let i = 0; i < 6; i++) enfeite.cil(il.x, h + i * 3 + 1.5, il.z, 3 - i * .2, 3.1 - i * .2, 3, i % 2 ? '#d84a3a' : '#f2ece0', 10); enfeite.cil(il.x, h + 20, il.z, 1.8, 1.8, 2.4, '#ffe9a0', 8).cone(il.x, h + 22.5, il.z, 2.4, 2.6, '#3a3a3a', 8); il.luz = {x: il.x, y: h + 20, z: il.z}; }
    if (il.caveira){
      const h = altura(il.x, il.z) - 4, x = il.x, z = il.z + 8;
      enfeite.bola(x, h + 14, z, 13, '#d8d0bc', {det: 1, sy: .9}).caixa(x, h + 4, z + 5, 14, 8, 12, '#d8d0bc');
      enfeite.bola(x - 5, h + 13, z + 10, 3.6, '#141014', {det: 0}).bola(x + 5, h + 13, z + 10, 3.6, '#141014', {det: 0}).cone(x, h + 8.5, z + 11.5, 1.6, 3, '#141014', 3, {rx: PI});
      for (let i = -2; i <= 2; i++) enfeite.caixa(x + i * 2.4, h + 3.5, z + 11, 1.8, 2.6, .8, '#efe8d8');
    }
    // pedras na praia
    const np = il.porto ? 3 : 7;
    for (let i = 0; i < np; i++){ const a = r() * TAU, s = praia(il, a), z2 = r(); enfeite.bola(s.x, altura(s.x, s.z) - .3, s.z, 1 + z2 * 2.6, il.caveira ? '#3a363a' : '#7a746a', {det: 0, sy: .6 + r() * .5, ry: r() * 3}); }
  }
  grupo.add(casasM.mesh(), enfeite.mesh());

  /* tesouro enterrado: um lugar fixo por ilha que não é porto */
  for (const il of ILHAS){
    if (il.porto) continue;
    const r = semente(il.s * 777 + 3); let ok = false;
    for (let t = 0; t < 400 && !ok; t++){
      const a = r() * TAU, d = il.atol ? il.r * (.66 + r() * .12) : il.r * (.12 + r() * .55), x = il.x + Math.cos(a) * d, z = il.z + Math.sin(a) * d, h = altura(x, z);
      if (h > 1.6 && h < Math.max(5, il.h * .7) && !arvores.some(q => Math.hypot(q.x - x, q.z - z) < 3)){ il.tes = {x, y: h, z}; ok = true; }
    }
    if (!ok){ const s = praia(il, 0); il.tes = {x: mist(s.x, il.x, .2), y: 2, z: mist(s.z, il.z, .2)}; il.tes.y = altura(il.tes.x, il.tes.z); }
    if (il.caveira){ il.tes = {x: il.x, y: altura(il.x, il.z + 24), z: il.z + 24}; }
  }

  /* ---------- mar ---------- */
  const AG = leve ? 64 : 96, AL = 1500, PASSO = AL / AG;
  const aguaG = new T.PlaneGeometry(AL, AL, AG, AG); aguaG.rotateX(-PI / 2);
  const aguaBase = Float32Array.from(aguaG.attributes.position.array);
  const aguaMat = new T.MeshPhongMaterial({color: '#1d7396', specular: '#1c3846', shininess: 20, flatShading: true, transparent: true, opacity: .86});
  const agua = new T.Mesh(aguaG, aguaMat); agua.frustumCulled = false; grupo.add(agua);
  const longe = new T.Mesh(new T.RingGeometry(AL * .47, 9000, 48, 1), new T.MeshLambertMaterial({color: '#1d7396'})); longe.rotation.x = -PI / 2; longe.position.y = -.4; grupo.add(longe);
  function onda(x, z, t){ return .55 * Math.sin(x * .045 + t * 1.1) + .4 * Math.sin(z * .06 - t * .85 + x * .015) + .22 * Math.sin((x + z) * .1 + t * 1.8); }
  function passoAgua(cx, cz, t){
    const ox = Math.round(cx / PASSO) * PASSO, oz = Math.round(cz / PASSO) * PASSO; agua.position.set(ox, 0, oz); longe.position.x = ox; longe.position.z = oz;
    const a = aguaG.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) a[i + 1] = onda(aguaBase[i] + ox, aguaBase[i + 2] + oz, t);
    aguaG.attributes.position.needsUpdate = true;
  }

  /* nuvens */
  const nuvM = new Malha(), rn = semente(99);
  for (let i = 0; i < 40; i++){ const x = (rn() - .5) * LADO * 1.3, z = (rn() - .5) * LADO * 1.3, y = 170 + rn() * 70; for (let j = 0; j < 4; j++) nuvM.bola(x + (rn() - .5) * 40, y + rn() * 6, z + (rn() - .5) * 26, 14 + rn() * 12, '#ffffff', {det: 0, sy: .45}); }
  const nuvMat = new T.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .85, fog: false}), nuvens = new T.Mesh(nuvM.geo(), nuvMat); grupo.add(nuvens); nuvens.userData.mat = nuvMat;

  /* ---------- bandeiras ---------- */
  function bandeira(tipo){
    const c = document.createElement('canvas'); c.width = 128; c.height = 80; const g = c.getContext('2d');
    const fundo = {pirata: '#141418', rival: '#8a1a1a', marinha: '#1f3f8a', mercante: '#f2ece0', fantasma: '#0f2a1e'}[tipo] || '#141418';
    g.fillStyle = fundo; g.fillRect(0, 0, 128, 80);
    if (tipo === 'marinha'){ g.fillStyle = '#f2ece0'; g.fillRect(52, 0, 18, 80); g.fillRect(0, 31, 128, 18); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(61, 40, 7, 0, TAU); g.fill(); }
    else if (tipo === 'mercante'){ g.fillStyle = '#2a8a5a'; g.fillRect(0, 26, 128, 28); }
    else { const k = tipo === 'fantasma' ? '#8fffc0' : '#f2ece0'; g.fillStyle = k; g.strokeStyle = k; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(40, 58); g.lineTo(88, 74); g.moveTo(88, 58); g.lineTo(40, 74); g.stroke();
      g.beginPath(); g.arc(64, 32, 19, 0, TAU); g.fill(); g.fillRect(54, 42, 20, 14); g.fillStyle = fundo; g.beginPath(); g.arc(57, 31, 5, 0, TAU); g.arc(71, 31, 5, 0, TAU); g.fill(); g.fillRect(62, 39, 4, 6); }
    const t = new T.CanvasTexture(c); return new T.MeshLambertMaterial({map: t, side: T.DoubleSide});
  }
  const BAND = {}; const matBand = tipo => BAND[tipo] || (BAND[tipo] = bandeira(tipo));

  /* ---------- navios ---------- */
  const NAVIOS = {
    bote:    {nome: 'Bote', L: 7, B: 2.6, D: .9, alt: .7, mastros: [.12], hp: 70, vel: 10, giro: 1.15, canhoes: 0, trip: 2, min: 0, ordem: 0},
    chalupa: {nome: 'Chalupa', L: 13, B: 4.4, D: 1.7, alt: 1.4, mastros: [.06], hp: 180, vel: 15.5, giro: .78, canhoes: 4, trip: 6, min: 2, ordem: 1},
    brigue:  {nome: 'Brigue', L: 19, B: 6, D: 2.3, alt: 1.9, mastros: [.2, -.18], hp: 360, vel: 14.5, giro: .58, canhoes: 8, trip: 12, min: 5, ordem: 2},
    galeao:  {nome: 'Galeão', L: 27, B: 8.2, D: 3, alt: 2.5, mastros: [.25, 0, -.24], hp: 680, vel: 13.5, giro: .44, canhoes: 14, trip: 20, min: 9, ordem: 3},
  };
  const ESTILO = {
    pirata:   {casco: '#5a3a22', alto: '#7a5232', fundo: '#2e2018', faixa: '#c8a04a', vela: '#efe6d2', conves: '#a8865a'},
    rival:    {casco: '#3a2a26', alto: '#5a2a24', fundo: '#221816', faixa: '#a82a24', vela: '#c8b8a0', conves: '#8a6a4a'},
    marinha:  {casco: '#2a3a5a', alto: '#f2ead8', fundo: '#1a2030', faixa: '#ffd23f', vela: '#ffffff', conves: '#b8966a'},
    mercante: {casco: '#7a5a3a', alto: '#a8804e', fundo: '#3a2a1e', faixa: '#2a8a5a', vela: '#f2e8c8', conves: '#c0a070'},
    fantasma: {casco: '#1e2a26', alto: '#2e3e36', fundo: '#0e1412', faixa: '#5fe0a0', vela: '#5fae88', conves: '#3a4a42'},
  };
  function larg(u){ const w = u < .68 ? .8 + .2 * Math.sin(u / .68 * PI / 2) : Math.pow(Math.max(0, Math.cos((u - .68) / .32 * PI / 2)), .7); return Math.max(.05, w); }
  function navioModelo(tipo, estilo, bandTipo){
    const N = NAVIOS[tipo], E = ESTILO[estilo], {L, B, D, alt} = N, m = new Malha(), S = 12, sec = [];
    const deck = alt * .7;
    for (let i = 0; i <= S; i++){
      const u = i / S, z = -L / 2 + u * L, w = larg(u) * B / 2, top = alt + Math.pow(Math.abs(u - .45) / .55, 2) * alt * .7, fu = -D * (u > .82 ? mist(1, .25, (u - .82) / .18) : 1);
      sec.push({z, w, top, pts: [[w, top], [w * .97, 0], [w * .74, fu * .62], [0, fu]]});
    }
    const cs = [E.alto, E.casco, E.fundo];
    for (let i = 0; i < S; i++){
      const a = sec[i], b = sec[i + 1];
      for (let j = 0; j < 3; j++) for (const s of [1, -1]){
        const p = (q, k) => [q.pts[k][0] * s, q.pts[k][1], q.z];
        m.quad(p(a, j), p(b, j), p(b, j + 1), p(a, j + 1), cs[j]);
      }
      m.quad([-a.w * .95, deck, a.z], [a.w * .95, deck, a.z], [b.w * .95, deck, b.z], [-b.w * .95, deck, b.z], E.conves);
      if (tipo !== 'bote'){ const y = (a.top + b.top) / 2 - .25; m.quad([a.w * 1.01, y, a.z], [b.w * 1.01, y, b.z], [b.w * 1.01, y - .22, b.z], [a.w * 1.01, y - .22, a.z], E.faixa).quad([-a.w * 1.01, y, a.z], [-b.w * 1.01, y, b.z], [-b.w * 1.01, y - .22, b.z], [-a.w * 1.01, y - .22, a.z], E.faixa); }
    }
    const s0 = sec[0];
    for (let j = 0; j < 3; j++) m.quad([-s0.pts[j][0], s0.pts[j][1], s0.z], [s0.pts[j][0], s0.pts[j][1], s0.z], [s0.pts[j + 1][0], s0.pts[j + 1][1], s0.z], [-s0.pts[j + 1][0], s0.pts[j + 1][1], s0.z], cs[j]);
    if (tipo !== 'bote'){
      const cz = -L / 2 + L * .12, cl = L * .22;
      m.caixa(0, s0.top + alt * .35, cz, B * .82, alt * .9, cl, E.alto).caixa(0, s0.top + alt * .82, cz, B * .86, .14, cl + .2, E.casco);
      for (const k of [-1, 0, 1]) m.caixa(k * B * .22, s0.top + alt * .35, -L / 2 + .02, B * .12, alt * .35, .1, '#ffd98a');
      m.cil(0, alt * 1.3, L / 2 + L * .06, .12, .2, L * .3, E.casco, 5, {rx: PI / 2 - .35});
    } else { m.caixa(0, deck + .15, -L * .15, B * .7, .12, .5, E.conves).caixa(0, deck + .15, L * .1, B * .6, .12, .5, E.conves); for (const s of [1, -1]) m.cil(s * B * .75, deck + .1, 0, .06, .06, 3.2, '#8a6a44', 4, {rz: s * 1.2, rx: .2}); }
    const canhoes = [], n = N.canhoes / 2;
    for (let i = 0; i < n; i++){
      const z = n === 1 ? 0 : -L * .22 + i / (n - 1) * L * .46, u = (z + L / 2) / L, w = larg(u) * B / 2, y = deck + .55;
      for (const s of [1, -1]){ m.cil(s * (w + .15), y, z, .2, .26, 1.1, '#1a1a1e', 7, {rz: PI / 2}); canhoes.push({x: s * (w + .5), y, z, s}); }
    }
    const g = new T.Group(), c = new T.Group(); g.add(c); g.rotation.order = 'YXZ';
    const casco = m.mesh(); c.add(casco);
    const velas = [], hm = tipo === 'bote' ? 4.2 : L * .78, mast = new Malha();
    N.mastros.forEach((f, k) => {
      const z = f * L, h = hm * (k === 0 && N.mastros.length > 1 ? 1 : k === 1 ? 1.08 : .92);
      mast.cil(0, deck + h / 2, z, .14 + L * .006, .2 + L * .009, h, '#4a3020', 6);
      const vg = new T.Group(); vg.position.set(0, deck + h * .95, z); c.add(vg);
      const vm = new Malha(), W = tipo === 'bote' ? 2.6 : B * 1.55, H = h * .75, cols = 4, rows = 3;
      for (let a = 0; a < rows; a++) for (let b = 0; b < cols; b++){
        const P = (aa, bb) => { const x = -W / 2 + bb / cols * W, y = -aa / rows * H, curva = Math.sin(bb / cols * PI) * Math.sin(aa / rows * PI * .9 + .2) * W * .16; return [x, y, curva]; };
        vm.quad(P(a, b), P(a, b + 1), P(a + 1, b + 1), P(a + 1, b), (a + b) % 2 ? E.vela : new T.Color(E.vela).multiplyScalar(.93).getStyle());
      }
      mast.cil(0, deck + h * .95, z, .08, .08, W + .4, '#4a3020', 5, {rz: PI / 2});
      const vela = vm.mesh(mats.vela); vg.add(vela); velas.push(vg);
      if (k === 0 || N.mastros.length === 1){ const bd = new T.Mesh(new T.PlaneGeometry(2.4, 1.5), matBand(bandTipo || estilo)); bd.position.set(0, deck + h + .9, z - 1.25); bd.rotation.y = PI / 2; c.add(bd); g.userData.band = bd; }
    });
    c.add(mast.mesh());
    g.userData = Object.assign(g.userData, {velas, canhoes, L, B, deck, c});
    return g;
  }

  /* pirata a pé */
  function boneco(o = {}){
    const g = new T.Group(), c = new T.Group(); g.add(c);
    const peca = (m, x, y, z, pai) => { const k = m.mesh(); k.position.set(x, y, z); pai.add(k); return k; };
    peca(new Malha().caixa(0, 0, 0, .56, .66, .34, o.roupa || '#8a2a24').caixa(0, -.3, 0, .58, .12, .36, '#2a1e16').caixa(0, -.3, .18, .12, .1, .02, '#ffd23f').caixa(0, .1, .17, .34, .5, .02, '#f2ead8'), 0, .82, 0, c);
    peca(new Malha().caixa(0, 0, 0, .34, .38, .34, o.pele || '#d8a47c').caixa(-.09, .05, .17, .06, .06, .02, '#201810').caixa(.09, .05, .17, .12, .1, .02, '#141414').caixa(0, -.13, .17, .26, .1, .03, '#3a2a1e')
      .cone(0, .28, 0, .42, .3, '#1e1a1a', 3, {ry: PI}).caixa(0, .2, 0, .5, .06, .5, '#1e1a1a'), 0, 1.52, 0, c);
    const br = s => peca(new Malha().caixa(0, -.3, 0, .17, .6, .19, o.roupa || '#8a2a24').caixa(0, -.66, 0, .14, .13, .15, o.pele || '#d8a47c'), s * .37, 1.12, 0, c);
    const pr = s => peca(new Malha().caixa(0, -.4, 0, .2, .8, .22, '#3a322c').caixa(0, -.78, .05, .22, .14, .34, '#2a1e16'), s * .15, .8, 0, c);
    const be = br(1), bd = br(-1), pe = pr(1), pd = pr(-1);
    return {g, c, be, bd, pe, pd, f: 0};
  }

  /* objetos */
  const geos = {
    caixa: new Malha().caixa(0, .2, 0, 1.6, 1.2, 1.6, '#8a6236').caixa(0, .82, 0, 1.7, .08, 1.7, '#5a3a22').caixa(0, .2, .81, 1.62, .16, .02, '#5a3a22').geo(),
    barril: new Malha().cil(0, .1, 0, .7, .7, 1.7, '#7a5230', 9, {rx: PI / 2}).cil(0, .1, .55, .73, .73, .12, '#3a3a3e', 9, {rx: PI / 2}).cil(0, .1, -.55, .73, .73, .12, '#3a3a3e', 9, {rx: PI / 2}).geo(),
    garrafa: new Malha().cil(0, .1, 0, .28, .28, .9, '#7ad8a8', 7, {rx: PI / 2 - .4}).cil(0, .36, .55, .12, .14, .4, '#7ad8a8', 6, {rx: PI / 2 - .4}).cil(0, .45, .76, .1, .1, .14, '#8a6236', 6, {rx: PI / 2 - .4}).caixa(0, .14, 0, .14, .3, .5, '#f2e8c8', {rx: -.4}).geo(),
    bau: new Malha().caixa(0, .4, 0, 1.6, .8, 1, '#6a4422').cil(0, .8, 0, .5, .5, 1.6, '#7a5230', 8, {rz: PI / 2, sz: 2, sy: .7}).caixa(0, .4, 0, 1.64, .14, 1.04, '#ffd23f').caixa(0, .55, .52, .22, .28, .06, '#ffd23f').geo(),
    xis: new Malha().caixa(0, .05, 0, 4.2, .12, .7, '#c8322e', {ry: PI / 4}).caixa(0, .05, 0, 4.2, .12, .7, '#c8322e', {ry: -PI / 4}).geo(),
    bala: new T.IcosahedronGeometry(.34, 0),
  };
  const matBala = new T.MeshLambertMaterial({color: '#18181c'});

  return {grupo, M, LADO, ILHAS, larg, ilha, altura, ilhaEm, onda, passoAgua, agua, aguaMat, longe, nuvens, NAVIOS, navioModelo, boneco, geos, matBala, mats, Malha, arvores, poeArvore, coqueiros, lim, mist, suave, matBand};
}
