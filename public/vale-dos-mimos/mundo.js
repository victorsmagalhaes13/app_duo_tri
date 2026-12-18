/* Vale dos Mimos — mundo: terreno com biomas, céu, água, vila, decoração e os modelos 3D (mimos, treinadores, cápsulas). */
function criaMundo(T, leve){
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const lim = (v, a, b) => v < a ? a : v > b ? b : v, mist = (a, b, k) => a + (b - a) * k;
  const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function semente(s){ let a = s >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const rr = semente(20261218), rnd = (a, b) => a + rr() * (b - a), pega = a => a[Math.floor(rr() * a.length)];

  /* ---------- ruído ---------- */
  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  function ruido(x, z){
    const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
    return mist(mist(a, b, u), mist(c, d, u), v) * 2 - 1;
  }
  const fbm = (x, z, o = 4) => { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < o; i++){ s += ruido(x * f, z * f) * a; n += a; a *= .5; f *= 2.03; } return s / n; };

  /* ---------- mapa ---------- */
  const M = 600, R = 545;
  const BIO = {
    prado:  {x: 0, z: 0, s: 230, cor: '#4cc85a', cor2: '#8ad84a'},
    bosque: {x: -340, z: 50, s: 170, cor: '#1fae8a', cor2: '#6a6ae8'},
    praia:  {x: 40, z: 400, s: 170, cor: '#7ad65a', cor2: '#f0d080'},
    campo:  {x: 350, z: 90, s: 170, cor: '#a8d83a', cor2: '#a888f0'},
    vulcao: {x: 290, z: -300, s: 165, cor: '#d8643a', cor2: '#8a3a4a'},
    neve:   {x: -240, z: -330, s: 180, cor: '#eef6ff', cor2: '#b0a0e0'},
  };
  const BIO_IDS = Object.keys(BIO);
  const VULCAO = {x: 300, z: -320}, PICO = {x: -250, z: -350};
  function pesos(x, z){
    const w = {}; let s = 0;
    for (const id of BIO_IDS){ const b = BIO[id], d = Math.hypot(x - b.x, z - b.z) / b.s; const v = Math.exp(-d * d * (id === 'prado' ? 1.4 : 1)); w[id] = v; s += v; }
    for (const id of BIO_IDS) w[id] /= s || 1; return w;
  }
  function hBio(id, x, z){
    switch (id){
      case 'prado': return 2.4 + fbm(x * .012, z * .012) * 3.2;
      case 'bosque': return 3.5 + fbm(x * .015 + 9, z * .015) * 7;
      case 'praia': return 1.6 + fbm(x * .01, z * .01 + 4) * 1.6;
      case 'campo': return 6 + Math.sin(x * .035) * Math.cos(z * .03) * 5 + fbm(x * .01, z * .01) * 4;
      case 'vulcao': { const d = Math.hypot(x - VULCAO.x, z - VULCAO.z), c = Math.max(0, 1 - d / 175); let h = 4 + Math.pow(c, 1.5) * 58 + fbm(x * .02, z * .02) * 3; if (d < 26) h -= (1 - d / 26) * 14; return h; }
      case 'neve': { const d = Math.hypot(x - PICO.x, z - PICO.z), c = Math.max(0, 1 - d / 190); return 8 + Math.pow(c, 1.6) * 62 + Math.abs(fbm(x * .018, z * .018)) * 22 * (1 - c * .6); }
    }
    return 2;
  }
  /* lugares planos: vila e arenas */
  const ARENAS = [
    {id: 'flora', x: -300, z: 70}, {id: 'marina', x: 70, z: 330}, {id: 'brasa', x: 205, z: -205}, {id: 'gelo', x: -150, z: -255},
  ];
  function bruto(x, z){
    const d = Math.hypot(x, z), borda = R + ruido(x * .006, z * .006) * 55 + ruido(x * .02, z * .02) * 10;
    const terra = 1 - suave(borda - 130, borda + 10, d);
    const w = pesos(x, z); let h = 0; for (const id of BIO_IDS) h += w[id] * hBio(id, x, z);
    return mist(-9, h, terra) - (1 - terra) * 2;
  }
  for (const a of ARENAS) a.y = bruto(a.x, a.z);
  const VILA_Y = 2.6;
  function altura(x, z){
    let h = bruto(x, z);
    const dv = Math.hypot(x, z), v = Math.exp(-Math.pow(dv / 78, 4)); h = mist(h, VILA_Y, v);
    for (const a of ARENAS){ const da = Math.hypot(x - a.x, z - a.z); if (da < 50){ const k = Math.exp(-Math.pow(da / 24, 4)); h = mist(h, a.y, k); } }
    return h;
  }
  function bioma(x, z){ const w = pesos(x, z); let m = 'prado', mv = -1; for (const id of BIO_IDS) if (w[id] > mv){ mv = w[id]; m = id; } if (Math.hypot(x, z) < 95) return 'vila'; return m; }

  /* ---------- materiais ---------- */
  const grad = new T.DataTexture(new Uint8Array([120, 120, 120, 205, 205, 205, 255, 255, 255]), 3, 1, T.RGBFormat);
  grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;
  const matsToon = {};
  const toon = (cor, o = {}) => { const k = cor + (o.em || '') + (o.op || ''); if (!matsToon[k]){ matsToon[k] = new T.MeshToonMaterial({color: cor, gradientMap: grad, emissive: o.em || '#000000', transparent: !!o.op, opacity: o.op || 1}); } return matsToon[k]; };
  const matVC = new T.MeshToonMaterial({vertexColors: true, gradientMap: grad});
  const matLuz = new T.MeshBasicMaterial({vertexColors: true});
  const matContorno = {};
  const contorno = cor => matContorno[cor] || (matContorno[cor] = new T.MeshBasicMaterial({color: cor, side: T.BackSide}));
  const tom = (h, k) => { const c = new T.Color(h); c.r = Math.min(1, c.r * k); c.g = Math.min(1, c.g * k); c.b = Math.min(1, c.b * k); return '#' + c.getHexString(); };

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
    cil(x, y, z, r1, r2, h, cor, seg, o){ return this.poe(new T.CylinderGeometry(r1, r2, h, seg || 8), x, y, z, cor, o); }
    cone(x, y, z, r, h, cor, seg, o){ return this.poe(new T.ConeGeometry(r, h, seg || 8), x, y, z, cor, o); }
    bola(x, y, z, r, cor, o = {}){ return this.poe(new T.IcosahedronGeometry(r, o.det == null ? 1 : o.det), x, y, z, cor, o); }
    geo(){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
    mesh(mat){ return new T.Mesh(this.geo(), mat || matVC); }
  }

  const grupo = new T.Group();

  /* ---------- terreno ---------- */
  const N = leve ? 150 : 220, PASSO = M * 2 / N, H = new Float32Array((N + 1) * (N + 1));
  const caminhos = [];
  for (const id of ['bosque', 'praia', 'campo', 'vulcao', 'neve']){ const b = BIO[id]; caminhos.push({x: b.x * .82, z: b.z * .82}); }
  for (const a of ARENAS) caminhos.push(a);
  function distCaminho(x, z){
    let m = 1e9;
    for (const c of caminhos){ const L2 = c.x * c.x + c.z * c.z, t = lim((x * c.x + z * c.z) / L2, 0, 1), px = c.x * t, pz = c.z * t; const curva = Math.sin(t * PI * 2) * 14; const nx = -c.z / Math.sqrt(L2), nz = c.x / Math.sqrt(L2); m = Math.min(m, Math.hypot(x - px - nx * curva, z - pz - nz * curva)); }
    return m;
  }
  const cBio = {}; for (const id of BIO_IDS) cBio[id] = [new T.Color(BIO[id].cor), new T.Color(BIO[id].cor2)];
  const cAreia = new T.Color('#f8d890'), cTrilha = new T.Color('#e8c08a'), cPraca = new T.Color('#f0b8c8'), cPraca2 = new T.Color('#f8d0a0'), cFundo = new T.Color('#3ad0d8'), cNeve = new T.Color('#ffffff'), cNeveSombra = new T.Color('#bcd4ff'), cRocha = new T.Color('#a898d0'), cLava = new T.Color('#5a3a48');
  {
    const geo = new T.PlaneGeometry(M * 2, M * 2, N, N); geo.rotateX(-PI / 2);
    const pos = geo.attributes.position, cores = new Float32Array(pos.count * 3), c = new T.Color(), t = new T.Color();
    for (let i = 0; i < pos.count; i++){
      const x = pos.getX(i), z = pos.getZ(i), h = altura(x, z); pos.setY(i, h);
      const ix = Math.round((x + M) / PASSO), iz = Math.round((z + M) / PASSO); H[iz * (N + 1) + ix] = h;
      const w = pesos(x, z); c.setRGB(0, 0, 0);
      for (const id of BIO_IDS){
        const n = fbm(x * .03 + 3, z * .03, 3) * .5 + .5; let k = n;
        if (id === 'campo') k = fbm(x * .022 + 7, z * .022, 3) > .18 ? .85 + n * .15 : n * .3;
        if (id === 'praia') k = n * .4;
        if (id === 'prado' || id === 'bosque') k = suave(.35, .75, n);
        t.copy(cBio[id][0]).lerp(cBio[id][1], k);
        if (id === 'neve') t.copy(cNeve).lerp(cNeveSombra, n * .55 + suave(30, 8, h) * .25).lerp(cRocha, suave(.55, .8, n) * .35);
        if (id === 'vulcao' && h > 30) t.lerp(cLava, suave(30, 55, h));
        c.r += t.r * w[id]; c.g += t.g * w[id]; c.b += t.b * w[id];
      }
      if (h < 2.1) c.lerp(cAreia, suave(2.1, 1.2, h));
      if (h < -.3) c.copy(cAreia).lerp(cFundo, suave(-.3, -4, h));
      const dv = Math.hypot(x, z);
      if (dv < 34) c.lerp(Math.floor(dv / 5) % 2 ? cPraca : cPraca2, suave(34, 30, dv)); else if (h > 1 && distCaminho(x, z) < 4.2 && dv > 28) c.lerp(cTrilha, .85);
      cores[i * 3] = c.r; cores[i * 3 + 1] = c.g; cores[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new T.BufferAttribute(cores, 3)); geo.computeVertexNormals();
    const chao = new T.Mesh(geo, new T.MeshLambertMaterial({vertexColors: true})); grupo.add(chao);
  }
  /* altura exata do triângulo da malha (em cima das arenas, o piso delas) */
  function chao(x, z){
    for (const a of ARENAS){ const dx = x - a.x, dz = z - a.z; if (dx * dx + dz * dz < 16.5 * 16.5) return Math.max(chaoMalha(x, z), a.y + .22); }
    return chaoMalha(x, z);
  }
  function chaoMalha(x, z){
    const fx = (x + M) / PASSO, fz = (z + M) / PASSO; if (fx < 0 || fz < 0 || fx >= N || fz >= N) return -9;
    const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz, k = iz * (N + 1) + ix;
    const a = H[k], b = H[k + 1], c = H[k + N + 1], d = H[k + N + 2];
    return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }

  /* ---------- água ---------- */
  const aguaMat = new T.MeshPhongMaterial({color: '#3cc8f0', transparent: true, opacity: .82, shininess: 90, specular: '#ffffff'});
  const agua = new T.Mesh(new T.PlaneGeometry(4000, 4000, 1, 1), aguaMat); agua.rotation.x = -PI / 2; agua.position.y = .05; grupo.add(agua);
  /* espuma em volta da ilha */
  {
    const m = new Malha();
    for (let a = 0; a < TAU; a += .012){
      let d0 = 380; for (let d = 380; d < 700; d += 2){ if (altura(Math.cos(a) * d, Math.sin(a) * d) < 0){ d0 = d; break; } }
      m.caixa(Math.cos(a) * d0, .12, Math.sin(a) * d0, 2.4, .05, 6.5, '#ffffff', {ry: -a});
    }
    const espuma = new T.Mesh(m.geo(), new T.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: .55})); grupo.add(espuma);
  }

  /* ---------- céu ---------- */
  const ceuU = {cTopo: {value: new T.Color('#5ab4ff')}, cMeio: {value: new T.Color('#a8d8ff')}, cBaixo: {value: new T.Color('#ffd0ea')}};
  const ceu = new T.Mesh(new T.SphereGeometry(1800, 32, 16), new T.ShaderMaterial({uniforms: ceuU, side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 cTopo; uniform vec3 cMeio; uniform vec3 cBaixo; varying vec3 vP; void main(){ float y = vP.y; vec3 c = y > 0.12 ? mix(cMeio, cTopo, smoothstep(0.12, 0.7, y)) : mix(cBaixo, cMeio, smoothstep(-0.05, 0.12, y)); gl_FragColor = vec4(c, 1.0); }'}));
  ceu.renderOrder = -1;
  const ceuG = new T.Group(); ceuG.add(ceu);
  /* arco-íris */
  const arco = new T.Group();
  ['#ff5a6a', '#ff9a4a', '#ffe14a', '#6ae07a', '#4ab8ff', '#7a6aff', '#c88aff'].forEach((c, i) => {
    const m = new T.Mesh(new T.TorusGeometry(900 - i * 22, 11, 6, 64, PI), new T.MeshBasicMaterial({color: c, transparent: true, opacity: .32, fog: false, depthWrite: false})); arco.add(m);
  });
  arco.position.set(-300, -260, -1350); arco.rotation.y = .25; ceuG.add(arco);
  /* sol e estrelas */
  const solM = new T.Mesh(new T.CircleGeometry(70, 32), new T.MeshBasicMaterial({color: '#fff6c8', fog: false, transparent: true})); ceuG.add(solM);
  const estrelasG = new T.BufferGeometry(), ep = [];
  for (let i = 0; i < 700; i++){ const a = rnd(0, TAU), y = rnd(.08, 1), r = Math.sqrt(1 - y * y); ep.push(Math.cos(a) * r * 1700, y * 1700, Math.sin(a) * r * 1700); }
  estrelasG.setAttribute('position', new T.Float32BufferAttribute(ep, 3));
  const estrelas = new T.Points(estrelasG, new T.PointsMaterial({color: '#ffffff', size: 3.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false})); ceuG.add(estrelas);
  /* nuvens fofas */
  const nuvens = new T.Group();
  {
    const m = new Malha();
    for (let i = 0; i < 26; i++){
      const a = rnd(0, TAU), d = rnd(250, 900), x = Math.cos(a) * d, z = Math.sin(a) * d, y = rnd(110, 170), k = rnd(.8, 1.8);
      for (let j = 0; j < 6; j++) m.bola(x + rnd(-22, 22) * k, y + rnd(-3, 6) * k, z + rnd(-10, 10) * k, rnd(9, 16) * k, j < 2 ? '#fff4fa' : '#ffffff', {sy: .7});
    }
    const nm = new T.Mesh(m.geo(), new T.MeshLambertMaterial({vertexColors: true, emissive: '#b8b0d8'})); nuvens.add(nm); nuvens.userData.mat = nm.material;
  }
  grupo.add(nuvens);

  /* ---------- decoração ---------- */
  const colisores = []; // {x, z, r}
  const decor = new Malha(), brilhos = new Malha();
  function pertoDeAlgo(x, z, r){ for (const c of colisores) if (Math.hypot(c.x - x, c.z - z) < c.r + r) return true; return false; }
  const ocupado = (x, z, r) => Math.hypot(x, z) < 100 || distCaminho(x, z) < 6 || ARENAS.some(a => Math.hypot(a.x - x, a.z - z) < 30) || pertoDeAlgo(x, z, r);
  const CANOPIA = {prado: ['#ff9ad8', '#7affd8', '#ffe14a', '#8ae86a', '#ffb07a'], campo: ['#ffc84a', '#ff9a4a', '#ffe14a', '#c8e85a'], bosque: ['#2ab88a', '#7a6aff', '#3ad0b0', '#b07aff'], praia: ['#5fd36a']};
  function arvore(x, z, bio){
    const y = chao(x, z) - .2, cor = pega(CANOPIA[bio] || CANOPIA.prado), k = rnd(.8, 1.35);
    decor.cil(x, y + 2.2 * k, z, .35 * k, .5 * k, 4.4 * k, '#a8744a', 7);
    decor.bola(x, y + 5.8 * k, z, 2.6 * k, cor, {det: 1});
    decor.bola(x + 1.4 * k, y + 5 * k, z + .4 * k, 1.7 * k, tom(cor, 1.08), {det: 1});
    decor.bola(x - 1.2 * k, y + 5.3 * k, z - .6 * k, 1.8 * k, tom(cor, .92), {det: 1});
    colisores.push({x, z, r: .9 * k});
  }
  function palmeira(x, z){
    const y = chao(x, z) - .2, k = rnd(.9, 1.2), inc = rnd(-.25, .25);
    for (let i = 0; i < 6; i++) decor.cil(x + i * inc * .9 * k, y + (i + .5) * 1.25 * k, z, .3 * k, .36 * k, 1.3 * k, i % 2 ? '#c8945a' : '#b07a48', 7);
    const tx = x + 6 * inc * .9 * k, ty = y + 7.6 * k;
    for (let j = 0; j < 7; j++){ const a = j / 7 * TAU; decor.bola(tx + Math.cos(a) * 2 * k, ty - .3 * k, z + Math.sin(a) * 2 * k, 1.1 * k, j % 2 ? '#3ac860' : '#5fe07a', {sx: 2.2, sy: .25, sz: .8, ry: -a, det: 1}); }
    decor.bola(tx, ty - .6 * k, z + .4 * k, .38 * k, '#8a5a2a'); decor.bola(tx + .4 * k, ty - .7 * k, z - .2 * k, .38 * k, '#8a5a2a');
    colisores.push({x, z, r: .7});
  }
  function cogumelo(x, z, grande){
    const y = chao(x, z) - .1, k = grande ? rnd(2.2, 3.4) : rnd(.5, .9), cor = pega(['#ff5a7a', '#c86aff', '#ff8a3a', '#4ab8ff']);
    decor.cil(x, y + 1.2 * k, z, .38 * k, .5 * k, 2.4 * k, '#fff4e0', 8);
    decor.poe(new T.SphereGeometry(1.4 * k, 12, 8, 0, TAU, 0, PI / 2), x, y + 2.3 * k, z, cor, {sy: .75});
    for (let i = 0; i < 6; i++){ const a = i / 6 * TAU + rnd(0, .5), r = rnd(.6, 1.05) * k; decor.bola(x + Math.cos(a) * r, y + 2.3 * k + Math.sqrt(Math.max(0, 1.96 * k * k - r * r)) * .75 - .02, z + Math.sin(a) * r, .2 * k, '#ffffff', {det: 0}); }
    if (grande) colisores.push({x, z, r: .8 * k * .5});
  }
  function pinheiro(x, z){
    const y = chao(x, z) - .2, k = rnd(.9, 1.5);
    decor.cil(x, y + 1 * k, z, .3 * k, .4 * k, 2 * k, '#8a5a3a', 6);
    for (let i = 0; i < 3; i++){ decor.cone(x, y + (2.4 + i * 1.7) * k, z, (2.6 - i * .7) * k, 2.6 * k, i % 2 ? '#3aa88a' : '#2a9a7a', 8); decor.cone(x, y + (2.9 + i * 1.7) * k, z, (1.8 - i * .5) * k, 1.4 * k, '#ffffff', 8); }
    colisores.push({x, z, r: .9 * k * .6});
  }
  function pedra(x, z, cor){
    const y = chao(x, z), k = rnd(.8, 2.4);
    decor.bola(x, y + .3 * k, z, k, cor || '#c8b8e0', {det: 0, sy: rnd(.5, .8), ry: rnd(0, TAU)});
    colisores.push({x, z, r: k * .8});
  }
  function cristal(x, z, cor){
    const y = chao(x, z), k = rnd(.8, 1.8);
    for (let i = 0; i < 3; i++) brilhos.poe(new T.OctahedronGeometry(.7 * k, 0), x + rnd(-.8, .8) * k, y + 1 * k, z + rnd(-.8, .8) * k, cor, {sy: 2.2, rx: rnd(-.4, .4), rz: rnd(-.4, .4)});
    colisores.push({x, z, r: k * .8});
  }
  function boneco(x, z){
    const y = chao(x, z);
    decor.bola(x, y + 1, z, 1.1, '#ffffff', {det: 1}); decor.bola(x, y + 2.4, z, .75, '#ffffff', {det: 1});
    decor.cone(x, y + 2.4, z + .85, .14, .6, '#ff8a3a', 6, {rx: PI / 2}); decor.bola(x - .25, y + 2.6, z + .62, .09, '#2a2a3a', {det: 0}); decor.bola(x + .25, y + 2.6, z + .62, .09, '#2a2a3a', {det: 0});
    decor.cil(x, y + 3.15, z, .5, .5, .5, '#ff5a7a', 10); decor.cil(x, y + 2.9, z, .75, .75, .08, '#ff5a7a', 12);
    colisores.push({x, z, r: 1.1});
  }
  function moinho(x, z){
    const y = chao(x, z);
    decor.cil(x, y + 4, z, 1.6, 2.4, 8, '#fff4e0', 8); decor.cone(x, y + 9.2, z, 2.4, 2.6, '#ff5a7a', 8);
    colisores.push({x, z, r: 2.6});
    return {x, y: y + 7.4, z};
  }
  function moita(x, z, cor){
    const y = chao(x, z), k = rnd(.6, 1.1);
    decor.bola(x, y + .5 * k, z, .95 * k, cor, {det: 1, sy: .75}); decor.bola(x + .7 * k, y + .35 * k, z + .2 * k, .65 * k, tom(cor, 1.1), {det: 1, sy: .8}); decor.bola(x - .6 * k, y + .4 * k, z - .3 * k, .7 * k, tom(cor, .9), {det: 1, sy: .8});
    if (rr() < .5) for (let i = 0; i < 4; i++) decor.bola(x + rnd(-.8, .8) * k, y + rnd(.7, 1.1) * k, z + rnd(-.6, .6) * k, .14, pega(['#ff5a8a', '#ffffff', '#ffe14a', '#c86aff']), {det: 0});
  }
  function guardaSol(x, z){
    const y = chao(x, z), c1 = pega(['#ff5a7a', '#3ab4ff', '#ffd23f', '#7a5aff']);
    decor.cil(x, y + 1.6, z, .07, .07, 3.2, '#ffffff', 6);
    for (let i = 0; i < 8; i++) decor.poe(new T.ConeGeometry(2.2, .9, 8, 1, true, i / 8 * TAU, TAU / 8), x, y + 3.3, z, i % 2 ? c1 : '#ffffff');
    decor.caixa(x + 1.4, y + .08, z + .6, 1.2, .1, 2.2, pega(['#ff9ad8', '#7affd8', '#fff6a0']), {ry: rr() * TAU});
    colisores.push({x, z, r: .4});
  }
  function estrelaMar(x, z){
    const y = chao(x, z) + .05, cor = pega(['#ff7a5a', '#ff9ad8', '#ffb84a']);
    for (let i = 0; i < 5; i++){ const a = i / 5 * TAU; decor.bola(x + Math.cos(a) * .32, y, z + Math.sin(a) * .32, .2, cor, {det: 0, sx: 1.8, sy: .35, sz: .7, ry: -a}); }
    decor.bola(x, y + .03, z, .2, cor, {det: 0, sy: .4});
  }
  const moinhos = [];
  /* espalha conforme o bioma */
  for (let i = 0; i < (leve ? 9000 : 15000); i++){
    const x = rnd(-M + 20, M - 20), z = rnd(-M + 20, M - 20), h = altura(x, z); if (h < 1.6) continue;
    const b = bioma(x, z), u = rr();
    if (b === 'vila') continue;
    if (b === 'prado'){ if (u < .06 && !ocupado(x, z, 3)) arvore(x, z, 'prado'); else if (u < .1 && !ocupado(x, z, 1.5)) moita(x, z, pega(['#3ab86a', '#5ac85a', '#2aa87a'])); else if (u < .11 && !ocupado(x, z, 2)) pedra(x, z, '#e8dcf0'); }
    else if (b === 'bosque'){ if (u < .1 && !ocupado(x, z, 3)) arvore(x, z, 'bosque'); else if (u < .15 && !ocupado(x, z, 4)) cogumelo(x, z, true); else if (u < .3) cogumelo(x, z, false); else if (u < .36 && !ocupado(x, z, 1.5)) moita(x, z, pega(['#1a9a7a', '#3a7ad8', '#2ab88a'])); }
    else if (b === 'praia'){ if (h < 5 && u < .07 && !ocupado(x, z, 3)) palmeira(x, z); else if (h < 3 && u < .085 && !ocupado(x, z, 3)) guardaSol(x, z); else if (h < 3.5 && u < .16) estrelaMar(x, z); else if (u < .18 && !ocupado(x, z, 2)) pedra(x, z, '#ffd8c8'); else if (u < .2 && !ocupado(x, z, 3)) arvore(x, z, 'praia'); }
    else if (b === 'campo'){ if (u < .045 && !ocupado(x, z, 3)) arvore(x, z, 'campo'); else if (u < .07 && !ocupado(x, z, 1.5)) moita(x, z, pega(['#8ac83a', '#b8d83a', '#6ab84a'])); else if (u < .08 && !ocupado(x, z, 2)) pedra(x, z, '#e8e0c8'); else if (u < .083 && moinhos.length < 6 && !ocupado(x, z, 8)) moinhos.push(moinho(x, z)); }
    else if (b === 'vulcao'){ if (u < .05 && !ocupado(x, z, 2)) pedra(x, z, pega(['#6a4a58', '#8a5a5a', '#5a3a48'])); else if (u < .08 && !ocupado(x, z, 2)) cristal(x, z, pega(['#ff8a3a', '#ffd23f', '#ff5a5a'])); }
    else if (b === 'neve'){ if (h < 52 && u < .09 && !ocupado(x, z, 3)) pinheiro(x, z); else if (u < .11 && !ocupado(x, z, 2)) cristal(x, z, pega(['#8fe8ff', '#c8a8ff', '#ffffff'])); else if (u < .116 && !ocupado(x, z, 3)) boneco(x, z); else if (u < .13 && !ocupado(x, z, 2)) pedra(x, z, '#d8d0f0'); }
  }

  /* flores (instanciadas, com cor por flor) */
  const flores = [];
  for (let i = 0; i < (leve ? 2200 : 4200); i++){
    const x = rnd(-M, M), z = rnd(-M, M), h = altura(x, z), b = bioma(x, z); if (h < 2 || Math.hypot(x, z) < 34 || distCaminho(x, z) < 5) continue;
    if (b === 'neve' || b === 'vulcao' || (b === 'praia' && rr() < .7) || (b === 'vila' && rr() < .5)) continue;
    const cor = b === 'campo' ? pega(['#c8a8ff', '#ffe14a', '#b48aff', '#ff9a4a']) : b === 'bosque' ? pega(['#7affd8', '#c86aff', '#4ab8ff', '#ff8fd0']) : pega(['#ff5a8a', '#ffe14a', '#ff9ad8', '#ffffff', '#ff8a3a', '#a86aff', '#5ad2e6']);
    flores.push({x, z, y: chao(x, z), cor});
  }
  {
    const caule = new T.InstancedMesh(new T.CylinderGeometry(.04, .05, .7, 4), new T.MeshLambertMaterial({color: '#3aa84a'}), flores.length);
    const flor = new T.InstancedMesh(new T.IcosahedronGeometry(.28, 0), new T.MeshToonMaterial({gradientMap: grad}), flores.length);
    const miolo = new T.InstancedMesh(new T.IcosahedronGeometry(.13, 0), new T.MeshBasicMaterial({color: '#fff6a0'}), flores.length);
    const mt = new T.Matrix4(), c = new T.Color();
    flores.forEach((f, i) => {
      const k = rnd(.8, 1.4); mt.makeScale(k, k, k); mt.setPosition(f.x, f.y + .35 * k, f.z); caule.setMatrixAt(i, mt);
      mt.makeScale(k, k * .55, k); mt.setPosition(f.x, f.y + .72 * k, f.z); flor.setMatrixAt(i, mt); flor.setColorAt(i, c.set(f.cor));
      mt.makeScale(k, k, k); mt.setPosition(f.x, f.y + .82 * k, f.z); miolo.setMatrixAt(i, mt);
    });
    grupo.add(caule, flor, miolo);
  }
  /* tufos de grama */
  {
    const tufos = []; for (let i = 0; i < (leve ? 5000 : 10000); i++){ const x = rnd(-M, M), z = rnd(-M, M), h = altura(x, z), b = bioma(x, z); if (h < 2.2 || b === 'neve' || b === 'vulcao' || Math.hypot(x, z) < 34 || distCaminho(x, z) < 4) continue; tufos.push({x, z, y: chao(x, z), b}); }
    const im = new T.InstancedMesh(new T.ConeGeometry(.22, .9, 3), new T.MeshLambertMaterial({color: '#ffffff'}), tufos.length), mt = new T.Matrix4(), c = new T.Color(), q = new T.Quaternion(), e = new T.Euler();
    tufos.forEach((f, i) => { const k = rnd(.7, 1.3); q.setFromEuler(e.set(rnd(-.2, .2), rnd(0, TAU), rnd(-.2, .2))); mt.compose(new T.Vector3(f.x, f.y + .35 * k, f.z), q, new T.Vector3(k, k, k)); im.setMatrixAt(i, mt); im.setColorAt(i, c.set(BIO[f.b] ? BIO[f.b].cor : '#7fe07a').multiplyScalar(rnd(.8, 1.05))); });
    grupo.add(im);
  }

  /* ---------- vila ---------- */
  const PREDIOS = [];
  function predio(id, nome, x, z, cor, telhado, larg, prof, alt, extra){
    const y = VILA_Y - .1, ang = Math.atan2(-x, -z); // porta virada para a praça
    const g = new Malha(), ca = Math.cos(ang), sa = Math.sin(ang);
    const L = (lx, lz) => [x + lx * ca + lz * sa, z - lx * sa + lz * ca];
    g.caixa(x, y + alt / 2, z, larg, alt, prof, cor, {ry: ang});
    g.caixa(x, y + .25, z, larg + .6, .5, prof + .6, '#fff4e0', {ry: ang});
    // telhado em duas águas
    const tl = Math.hypot(larg / 2 + .6, alt * .45);
    g.caixa(...(() => { const [a, b] = L(-larg / 4 - .15, 0); return [a, y + alt + alt * .22, b]; })(), tl, .45, prof + 1.2, telhado, {ry: ang, rz: Math.atan2(alt * .45, larg / 2 + .6)});
    g.caixa(...(() => { const [a, b] = L(larg / 4 + .15, 0); return [a, y + alt + alt * .22, b]; })(), tl, .45, prof + 1.2, telhado, {ry: ang, rz: -Math.atan2(alt * .45, larg / 2 + .6)});
    g.poe(new T.CylinderGeometry(0, 1, 1, 3, 1), ...(() => { const [a, b] = L(0, prof / 2 - .2); return [a, y + alt + alt * .2, b]; })(), cor, {ry: ang, sx: larg * .6, sy: alt * .42, sz: .2});
    g.poe(new T.CylinderGeometry(0, 1, 1, 3, 1), ...(() => { const [a, b] = L(0, -prof / 2 + .2); return [a, y + alt + alt * .2, b]; })(), cor, {ry: ang, sx: larg * .6, sy: alt * .42, sz: .2});
    // porta e janelas
    const [px, pz] = L(0, prof / 2 + .05); g.caixa(px, y + 1.4, pz, 1.8, 2.8, .2, '#8a5a3a', {ry: ang}); g.bola(...(() => { const [a, b] = L(.55, prof / 2 + .18); return [a, y + 1.4, b]; })(), .12, '#ffd23f', {det: 0});
    for (const s of [-1, 1]){ const [wx, wz] = L(s * larg * .3, prof / 2 + .06); g.caixa(wx, y + alt * .62, wz, 1.6, 1.4, .18, '#bff0ff', {ry: ang}); g.caixa(wx, y + alt * .62 - .8, wz, 1.9, .25, .4, '#fff4e0', {ry: ang}); const [fx, fz] = L(s * larg * .3, prof / 2 + .3); g.bola(fx, y + alt * .62 - .62, fz, .28, pega(['#ff5a8a', '#ffe14a', '#c86aff']), {det: 0, sx: 2.4}); }
    // placa
    const [sx, sz] = L(0, prof / 2 + .25); g.caixa(sx, y + alt - .3, sz, Math.min(larg * .7, 5), .9, .15, '#fff4e0', {ry: ang});
    if (extra) extra(g, L, y, ang);
    grupo.add(g.mesh());
    const porta = {x: x + (prof / 2 + 2.4) * sa, z: z + (prof / 2 + 2.4) * ca};
    PREDIOS.push({id, nome, x, z, porta, ang, r: Math.max(larg, prof) * .62, alt: y + alt + 3});
    for (let i = -1; i <= 1; i++){ const [cx, cz] = L(i * larg / 3, 0); colisores.push({x: cx, z: cz, r: Math.min(larg / 3, prof / 2) + .6}); }
  }
  predio('loja', 'Loja Docinho', -36, -26, '#ffd0ea', '#ff5a8a', 9, 8, 5.4, (g, L, y, ang) => { const [a, b] = L(0, 4.6); g.caixa(a, y + 3.6, b, 7, .3, 2, '#ff9ad8', {ry: ang, rx: .25}); });
  predio('atelie', 'Ateliê Estrela', 36, -26, '#e0d0ff', '#7a5aff', 9, 8, 5.4);
  predio('lab', 'Laboratório da Profª Lumi', 0, -50, '#f0fffa', '#3ad0b0', 13, 9, 6.5, (g, L, y) => { const [a, b] = L(0, -1.5); g.poe(new T.SphereGeometry(3.4, 16, 10, 0, TAU, 0, PI / 2), a, y + 6.6, b, '#bff4ff'); g.cil(a, y + 10.2, b, .12, .12, 1.4, '#ffffff', 6); g.bola(a, y + 11, b, .35, '#ff5a8a', {det: 1}); });
  predio('casa1', 'Casa', -52, 24, '#fff0b0', '#ff8a3a', 7, 7, 4.6);
  predio('casa2', 'Casa', 52, 24, '#c8f4ff', '#3a8aff', 7, 7, 4.6);
  predio('casa3', 'Casa', -24, 56, '#d0ffd8', '#5fd36a', 7, 7, 4.6);
  predio('casa4', 'Casa', 26, 56, '#ffe0c8', '#c86aff', 7, 7, 4.6);
  /* fonte do carinho */
  const FONTE = {x: 0, z: 0, r: 5.2};
  {
    const g = new Malha(), y = VILA_Y - .1;
    g.cil(0, y + .5, 0, 5, 5.2, 1, '#fff4e0', 20); g.cil(0, y + .95, 0, 4.4, 4.4, .2, '#7ae0ff', 20);
    g.cil(0, y + 2, 0, .6, .8, 2.4, '#fff4e0', 10); g.cil(0, y + 3.2, 0, 2, 1.6, .4, '#fff4e0', 14); g.cil(0, y + 3.38, 0, 1.7, 1.7, .1, '#7ae0ff', 14);
    // coração no topo
    g.bola(-.32, y + 4.35, 0, .5, '#ff5a8a', {det: 1}); g.bola(.32, y + 4.35, 0, .5, '#ff5a8a', {det: 1}); g.cone(0, y + 3.8, 0, .72, .9, '#ff5a8a', 10, {rx: PI});
    grupo.add(g.mesh());
    colisores.push({x: 0, z: 0, r: 5.4});
  }
  /* postes, cercas, bancos e canteiros na vila */
  {
    const g = new Malha(), y = VILA_Y - .1;
    for (let i = 0; i < 10; i++){ const a = i / 10 * TAU + .3, x = Math.cos(a) * 31, z = Math.sin(a) * 31; g.cil(x, y + 1.8, z, .1, .14, 3.6, '#5a4a6a', 6); brilhos.bola(x, y + 3.8, z, .45, '#fff6c8'); }
    for (let i = 0; i < 6; i++){ const a = i / 6 * TAU, x = Math.cos(a) * 14, z = Math.sin(a) * 14; g.cil(x, y + .35, z, 1.6, 1.8, .7, '#fff4e0', 12); for (let j = 0; j < 6; j++) g.bola(x + rnd(-1, 1), y + .9, z + rnd(-1, 1), .4, pega(['#ff5a8a', '#ffe14a', '#c86aff', '#ff9a4a']), {det: 0}); colisores.push({x, z, r: 1.8}); }
    // cerca em volta da vila (com portões nas trilhas)
    for (let a = 0; a < TAU; a += .045){
      const x = Math.cos(a) * 92, z = Math.sin(a) * 92; if (distCaminho(x, z) < 9) continue;
      const h = altura(x, z); g.caixa(x, h + .6, z, .3, 1.2, .3, '#fff4e0'); g.caixa(x, h + .85, z, .2, .18, 4.3, '#ffd0ea', {ry: -a}); colisores.push({x, z, r: 1.3});
    }
    grupo.add(g.mesh());
  }
  /* arenas dos guardiões */
  for (const a of ARENAS){
    const g = new Malha(), cor = {flora: '#5fd36a', marina: '#3ab4ff', brasa: '#ff7a3a', gelo: '#8fe8ff'}[a.id];
    g.cil(a.x, a.y - 1.5, a.z, 16, 17, 3.3, '#fff4e0', 28); g.cil(a.x, a.y + .17, a.z, 14.5, 14.5, .1, cor, 28); g.cil(a.x, a.y + .2, a.z, 4, 4, .1, '#ffffff', 20); g.cil(a.x, a.y + .21, a.z, 3.6, 3.6, .1, cor, 20);
    for (let i = 0; i < 8; i++){ const t = i / 8 * TAU, x = a.x + Math.cos(t) * 16.5, z = a.z + Math.sin(t) * 16.5; g.cil(x, a.y + 2.5, z, .16, .16, 5, '#ffffff', 6); g.caixa(x + .6, a.y + 4.3, z, 1.2, .8, .05, i % 2 ? cor : '#ffffff', {ry: -t}); colisores.push({x, z, r: .35}); }
    grupo.add(g.mesh());
  }

  /* ---------- arbustos com frutinhas (colhíveis) ---------- */
  const ARBUSTOS = [];
  {
    let tent = 0;
    while (ARBUSTOS.length < 46 && tent++ < 4000){
      const x = rnd(-M + 40, M - 40), z = rnd(-M + 40, M - 40), h = altura(x, z), b = bioma(x, z);
      if (h < 2.2 || b === 'vila' || (b === 'neve' && h > 30) || (b === 'vulcao' && h > 22) || ocupado(x, z, 3)) continue;
      const maca = rr() < .3, fruta = maca ? 'maca' : 'amora', y = chao(x, z);
      const g = new T.Group(); g.position.set(x, y, z);
      const corpo = new Malha(); corpo.bola(0, .9, 0, 1.3, '#3ab86a', {det: 1, sy: .8}); corpo.bola(.8, .7, .3, .9, '#4ac87a', {det: 1}); corpo.bola(-.7, .75, -.3, .95, '#2aa85a', {det: 1});
      g.add(corpo.mesh());
      const frutas = new Malha(); for (let i = 0; i < 7; i++){ const a = i / 7 * TAU + rnd(0, .4), r = rnd(.9, 1.3); frutas.bola(Math.cos(a) * r, rnd(.6, 1.6), Math.sin(a) * r, maca ? .3 : .22, maca ? '#ff3a4a' : '#a85aff', {det: 1}); }
      const fm = frutas.mesh(); g.add(fm); grupo.add(g);
      ARBUSTOS.push({i: ARBUSTOS.length, x, z, y, fruta, m: fm}); colisores.push({x, z, r: 1.4});
    }
  }

  const decorMesh = decor.mesh(); grupo.add(decorMesh);
  const brilhoMesh = brilhos.mesh(matLuz); grupo.add(brilhoMesh);
  /* lava na cratera */
  const lava = new T.Mesh(new T.CircleGeometry(14, 24), new T.MeshBasicMaterial({color: '#ff7a2a'})); lava.rotation.x = -PI / 2; lava.position.set(VULCAO.x, altura(VULCAO.x, VULCAO.z) + .6, VULCAO.z); grupo.add(lava);
  /* hélices dos moinhos */
  const helices = moinhos.map(m => { const h = new Malha(); for (let i = 0; i < 4; i++){ const a = i / 4 * TAU; h.caixa(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0, 5, .7, .1, '#ffffff', {rz: a}); } h.cil(0, 0, 0, .4, .4, .6, '#ff5a7a', 8, {rx: PI / 2}); const mm = h.mesh(); mm.position.set(m.x, m.y, m.z + 2.6); grupo.add(mm); return mm; });

  /* grade de colisão */
  const GC = 20, grade = new Map();
  for (const c of colisores){ const gx = Math.floor((c.x + M) / GC), gz = Math.floor((c.z + M) / GC); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++){ const k = (gx + i) + ',' + (gz + j); if (!grade.has(k)) grade.set(k, []); grade.get(k).push(c); } }
  function colide(x, z, r){ const l = grade.get(Math.floor((x + M) / GC) + ',' + Math.floor((z + M) / GC)); if (!l) return null; for (const c of l){ const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); if (d < c.r + r) return {c, dx, dz, d}; } return null; }

  /* =========================================================
     MODELOS
     ========================================================= */
  const G = {
    bola: new T.SphereGeometry(1, 20, 14), bolaB: new T.SphereGeometry(1, 12, 8), cone: new T.ConeGeometry(1, 1, 14), cil: new T.CylinderGeometry(1, 1, 1, 14),
    meia: new T.SphereGeometry(1, 18, 10, 0, TAU, 0, PI / 2), toro: new T.TorusGeometry(1, .2, 8, 20, PI), octa: new T.OctahedronGeometry(1, 0), caixa: new T.BoxGeometry(1, 1, 1), circ: new T.CircleGeometry(1, 20),
  };
  {
    const s = new T.Shape(); for (let i = 0; i < 10; i++){ const a = i / 10 * TAU - PI / 2, r = i % 2 ? .45 : 1; i ? s.lineTo(Math.cos(a) * r, -Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, -Math.sin(a) * r); }
    G.estrela = new T.ExtrudeGeometry(s, {depth: .35, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 1}); G.estrela.center();
  }
  function peca(geo, cor, x, y, z, sx, sy, sz, o = {}){
    const m = new T.Mesh(geo, o.mat || toon(cor, o)); m.position.set(x, y, z); m.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz);
    if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    if (o.borda){ const b = new T.Mesh(geo, contorno(o.borda)); b.scale.setScalar(1.07); m.add(b); }
    return m;
  }
  const sombraGeo = new T.CircleGeometry(1, 20), sombraMat = new T.MeshBasicMaterial({color: '#3a2a5a', transparent: true, opacity: .28, depthWrite: false});
  function sombra(r){ const s = new T.Mesh(sombraGeo, sombraMat); s.rotation.x = -PI / 2; s.scale.setScalar(r); s.position.y = .05; s.renderOrder = 1; return s; }

  /* rosto fofo: olhos grandes com brilho, bochechas e sorriso */
  function rosto(pai, r, cor, iris){
    const f = new T.Group(); pai.add(f);
    const olhos = [];
    for (const s of [-1, 1]){
      const o = new T.Group(); o.position.set(s * r * .36, r * .1, r * .86); f.add(o);
      o.add(peca(G.bola, '#24182e', 0, 0, 0, r * .2, r * .26, r * .12));
      if (iris) o.add(peca(G.bola, iris, 0, -r * .05, r * .05, r * .13, r * .14, r * .08));
      o.add(peca(G.bola, '#ffffff', -s * r * .06, r * .09, r * .09, r * .075, r * .075, r * .05, {mat: new T.MeshBasicMaterial({color: '#ffffff'})}));
      o.add(peca(G.bola, '#ffffff', s * r * .05, -r * .07, r * .1, r * .035, r * .035, r * .03, {mat: new T.MeshBasicMaterial({color: '#ffffff'})}));
      o.rotation.y = s * .28; olhos.push(o);
      const b = peca(G.bola, '#ff8fb0', s * r * .6, -r * .16, r * .74, r * .14, r * .08, r * .05, {op: .75}); b.rotation.y = s * .6; f.add(b);
    }
    const boca = peca(G.toro, '#5a2a3a', 0, -r * .14, r * .97, r * .09, r * .09, r * .09, {rx: 0, rz: PI}); f.add(boca);
    return {olhos, boca};
  }

  /* ---------- mimos ---------- */
  function criaMimo(esp, o = {}){
    const m = esp.m, k = (m.esc || 1) * (o.esc || 1), raiz = new T.Group(), g = new T.Group(); raiz.add(g);
    const c1 = o.brilhante ? tom(m.c1, 1.0) : m.c1, borda = tom(c1, .35);
    const ud = {g, olhos: [], orelhas: [], asas: [], pernas: [], cauda: null, voa: m.corpo === 'flutua', alt: 1, k, esp: esp.id};
    let corpo, cab, rc, cy;
    if (m.corpo === 'bola'){
      corpo = peca(G.bola, c1, 0, .55, 0, .58, .52, .56, {borda}); g.add(corpo); cab = corpo; rc = .55; cy = .55;
      corpo.add(peca(G.bola, m.c2, 0, -.25, .55, .55, .5, .3));
      for (const s of [-1, 1]){ const p = peca(G.bola, tom(c1, .9), s * .3, .1, .2, .18, .14, .22); g.add(p); ud.pernas.push(p); }
      ud.alt = 1.15;
    } else if (m.corpo === 'pera'){
      corpo = peca(G.bola, c1, 0, .5, 0, .6, .55, .55, {borda}); g.add(corpo);
      corpo.add(peca(G.bola, m.c2, 0, -.1, .55, .62, .7, .3));
      cab = peca(G.bola, c1, 0, 1.12, .05, .46, .44, .44, {borda}); g.add(cab); rc = 1; cy = 1.12;
      for (const s of [-1, 1]){ const p = peca(G.bola, tom(c1, .9), s * .32, .08, .2, .18, .12, .24); g.add(p); ud.pernas.push(p); const b = peca(G.bola, c1, s * .58, .6, .1, .12, .22, .12, {rz: s * .5}); g.add(b); }
      ud.alt = 1.65;
    } else if (m.corpo === 'quad'){
      corpo = peca(G.bola, c1, 0, .62, -.05, .42, .4, .58, {borda}); g.add(corpo);
      corpo.add(peca(G.bola, m.c2, 0, -.35, .1, .7, .45, .8));
      cab = peca(G.bola, c1, 0, 1.08, .5, .44, .42, .42, {borda}); g.add(cab); rc = 1; cy = 1.08;
      cab.add(peca(G.bola, m.c2, 0, -.35, .62, .45, .32, .35));
      for (const [px, pz] of [[-.24, .34], [.24, .34], [-.24, -.38], [.24, -.38]]){ const p = peca(G.bola, tom(c1, .92), px, .2, pz, .14, .24, .14); g.add(p); ud.pernas.push(p); }
      ud.alt = 1.55;
    } else if (m.corpo === 'ave'){
      corpo = peca(G.bola, c1, 0, .6, 0, .55, .55, .52, {borda}); g.add(corpo); cab = corpo; rc = .55; cy = .6;
      corpo.add(peca(G.bola, m.c2, 0, -.3, .5, .6, .55, .3));
      corpo.add(peca(G.cone, m.c3, 0, -.05, 1.05, .14, .22, .14, {rx: PI / 2}));
      for (const s of [-1, 1]){ const a = peca(G.bola, tom(c1, .88), s * .55, .62, -.05, .12, .34, .28, {rz: s * .3}); g.add(a); ud.asas.push(a); const p = peca(G.cil, m.c3, s * .2, .08, .05, .05, .16, .05); g.add(p); ud.pernas.push(p); }
      ud.alt = 1.2;
    } else { // flutua
      corpo = peca(G.bola, c1, 0, 1, 0, .55, .52, .52, {borda}); g.add(corpo); cab = corpo; rc = .53; cy = 1;
      corpo.add(peca(G.bola, m.c2, 0, -.3, .5, .55, .45, .3));
      for (const s of [-1, 1]){ const b = peca(G.bola, c1, s * .55, .82, .15, .12, .18, .12, {rz: s * .6}); g.add(b); }
      ud.alt = 1.6;
    }
    ud.corpo = corpo; ud.cab = cab;
    /* rosto */
    const r = rosto(cab, 1, c1, m.olho); ud.olhos = r.olhos; ud.boca = r.boca;
    if (cab !== corpo){} // rosto já no lugar
    const topoY = 1.0; // em coordenadas da cabeça (raio 1)
    /* orelhas */
    for (const s of [-1, 1]){
      let e = null;
      switch (m.orelha){
        case 'gato': e = peca(G.cone, c1, s * .55, .85, 0, .3, .55, .22, {borda, rz: -s * .35}); e.add(peca(G.cone, '#ffb8d0', 0, -.05, .55, .6, .7, .3)); break;
        case 'coelho': e = peca(G.bola, c1, s * .38, 1.35, -.05, .2, .62, .14, {borda, rz: -s * .22}); e.add(peca(G.bola, '#ffb8d0', 0, 0, .5, .55, .8, .5)); break;
        case 'urso': e = peca(G.bola, c1, s * .62, .72, 0, .26, .26, .16, {borda}); e.add(peca(G.bola, m.c2, 0, 0, .5, .6, .6, .5)); break;
        case 'antena': e = new T.Group(); e.position.set(s * .32, .9, 0); e.rotation.z = -s * .3; e.add(peca(G.cil, '#3a2a3a', 0, .3, 0, .035, .6, .035)); e.add(peca(G.bola, m.c3, 0, .65, 0, .12)); break;
        case 'folha': e = peca(G.bola, m.c3, s * .55, .9, 0, .14, .42, .26, {rz: -s * .7, borda: tom(m.c3, .4)}); break;
        case 'chifre': e = peca(G.cone, m.c3 === '#ff8fd0' ? '#ffd23f' : m.c3, s * .45, .95, -.1, .12, .45, .12, {rz: -s * .45}); break;
        case 'barbatana': e = peca(G.bola, m.c3, s * .9, .3, -.1, .12, .3, .3, {rz: -s * .5, borda: tom(m.c3, .4)}); break;
        case 'asinha': e = peca(G.bola, m.c3, s * .62, .55, -.2, .08, .25, .35, {rz: -s * .8}); break;
      }
      if (e){ cab.add(e); ud.orelhas.push(e); }
    }
    /* topo */
    const top = new T.Group(); top.position.y = topoY; cab.add(top);
    switch (m.top){
      case 'flor': for (let i = 0; i < 5; i++){ const a = i / 5 * TAU; top.add(peca(G.bola, m.c3, Math.cos(a) * .2, .05, Math.sin(a) * .2, .16, .08, .16)); } top.add(peca(G.bola, '#ffe14a', 0, .1, 0, .12)); break;
      case 'broto': top.add(peca(G.cil, '#3fa84a', 0, .15, 0, .04, .3, .04)); for (const s of [-1, 1]) top.add(peca(G.bola, '#5fd36a', s * .16, .32, 0, .18, .06, .1, {rz: s * .4, borda: '#1a5a2a'})); break;
      case 'chama': top.add(peca(G.cone, '#ff7a3a', 0, .2, -.05, .26, .55, .26, {em: '#a83a00'})); top.add(peca(G.cone, '#ffe14a', 0, .14, .02, .14, .36, .14, {em: '#a87a00'})); break;
      case 'cristal': top.add(peca(G.octa, m.c3, 0, .2, 0, .17, .34, .17, {em: tom(m.c3, .3)})); top.add(peca(G.octa, m.c3, .18, .08, 0, .09, .18, .09, {rz: -.5})); break;
      case 'cogumelo': { const ch = peca(G.meia, m.c3, 0, -.32, 0, 1.25, .95, 1.25, {borda: tom(m.c3, .4)}); top.add(ch); for (let i = 0; i < 7; i++){ const a = i / 7 * TAU, rr2 = .7; ch.add(peca(G.bola, '#ffffff', Math.cos(a) * rr2 * .9, .62, Math.sin(a) * rr2 * .9, .16, .08, .16)); } break; }
      case 'coroa': { const c = peca(G.cil, '#ffd23f', 0, .05, 0, .28, .14, .28, {em: '#5a4a00'}); top.add(c); for (let i = 0; i < 5; i++){ const a = i / 5 * TAU; top.add(peca(G.cone, '#ffd23f', Math.cos(a) * .24, .2, Math.sin(a) * .24, .07, .18, .07, {em: '#5a4a00'})); } top.add(peca(G.bola, '#ff5a8a', 0, .08, .28, .06)); break; }
      case 'estrela': { const e = peca(G.estrela, '#ffe14a', 0, .35, 0, .2, .2, .2, {em: '#8a6a00'}); top.add(e); ud.estrela = e; break; }
      case 'concha': top.add(peca(G.meia, m.c3, 0, -.05, -.1, .4, .3, .34, {rx: -.3, borda: tom(m.c3, .5)})); break;
      case 'nuvem': for (let i = 0; i < 4; i++) top.add(peca(G.bola, '#ffffff', (i - 1.5) * .18, .05 + (i % 2) * .08, 0, .2)); break;
      case 'pena': top.add(peca(G.bola, m.c3, 0, .3, -.1, .08, .3, .12, {rx: -.4})); top.add(peca(G.bola, m.c3, .12, .25, -.1, .07, .24, .1, {rx: -.4, rz: -.4})); break;
      case 'neve': top.add(peca(G.meia, '#ffffff', 0, -.15, 0, .75, .4, .75)); break;
      case 'unicornio': top.add(peca(G.cone, '#ffd23f', 0, .35, .25, .12, .6, .12, {rx: .4, em: '#5a4a00'})); break;
    }
    /* cauda */
    const cauda = new T.Group(); cauda.position.set(0, m.corpo === 'quad' ? .7 : m.corpo === 'flutua' ? .75 : .45, m.corpo === 'quad' ? -.6 : -.5); g.add(cauda); ud.cauda = cauda;
    switch (m.cauda){
      case 'bola': cauda.add(peca(G.bola, m.c2, 0, 0, -.05, .18)); break;
      case 'raposa': cauda.add(peca(G.bola, c1, 0, .25, -.25, .2, .42, .2, {rx: -.7, borda})); cauda.add(peca(G.bola, m.c2, 0, .55, -.48, .14, .18, .14)); break;
      case 'chama': cauda.add(peca(G.cil, c1, 0, .1, -.15, .06, .4, .06, {rx: -.9})); cauda.add(peca(G.cone, '#ff7a3a', 0, .35, -.35, .18, .42, .18, {em: '#a83a00'})); cauda.add(peca(G.cone, '#ffe14a', 0, .3, -.33, .1, .28, .1, {em: '#a87a00'})); break;
      case 'raio': cauda.add(peca(G.caixa, m.c1, 0, .2, -.1, .08, .4, .14, {rz: .5})); cauda.add(peca(G.caixa, m.c1, .1, .45, -.12, .08, .35, .2, {rz: -.5})); cauda.add(peca(G.caixa, m.c3, 0, .7, -.14, .08, .35, .3, {rz: .5})); break;
      case 'folha': cauda.add(peca(G.bola, '#5fd36a', 0, .15, -.2, .08, .3, .22, {rx: -.6, borda: '#1a5a2a'})); break;
      case 'peixe': cauda.add(peca(G.cone, m.c3, 0, .05, -.18, .26, .35, .1, {rx: -PI / 2, rz: PI / 2})); break;
      case 'nuvem': for (let i = 0; i < 3; i++) cauda.add(peca(G.bola, i ? m.c2 : c1, 0, -.15 - i * .14, .1 + i * .02, .2 - i * .05)); break;
    }
    /* extras */
    if (m.asas) for (const s of [-1, 1]){ const a = new T.Group(); a.position.set(s * .3, m.corpo === 'flutua' ? 1.2 : m.corpo === 'quad' ? .95 : .85, -.3); const p = peca(G.bola, m.corpo === 'quad' && esp.id === 'labaredo' ? '#ffb84a' : '#ffffff', s * .35, .15, 0, .4, .22, .08, {op: .85, rz: s * .3}); a.add(p); g.add(a); ud.asas.push(a); }
    if (m.manchas) for (let i = 0; i < 6; i++){ const a = PI * .15 + i * PI * .14, y = Math.sin(i * 2.1) * .25 + .15, rx = Math.sqrt(1 - y * y) * .97; corpo.add(peca(G.bola, m.manchas, Math.cos(a) * rx * (i % 2 ? 1 : -1), y, -Math.sin(a) * rx, .17, .15, .1, {ry: (i % 2 ? 1 : -1) * (PI / 2 - a)})); }
    if (m.listras) for (let i = 0; i < 2; i++) corpo.add(peca(G.cil, m.listras, 0, -.15 + i * .35, -.05, 1.0 - i * .08, .12, 1.0 - i * .08));
    if (m.casco) g.add(peca(G.meia, m.casco, 0, .78, -.1, .5, .42, .66, {borda: tom(m.casco, .4)}));
    if (m.arco){ ['#ff5a6a', '#ff9a4a', '#ffe14a', '#6ae07a', '#4ab8ff', '#a86aff'].forEach((c, i) => g.add(peca(G.bola, c, 0, 1.1 - i * .04, .35 - i * .17, .16, .2, .14))); }
    g.scale.setScalar(k);
    const sb = sombra(.6 * k); raiz.add(sb); ud.sombra = sb;
    ud.alt *= k; ud.fase = Math.random() * 10; ud.pisca = 2 + Math.random() * 3;
    raiz.userData = ud; return raiz;
  }
  /* anima: idle, andar, ataque e alegria */
  function animaMimo(raiz, t, dt, estado = {}){
    const ud = raiz.userData, f = t * 1 + ud.fase, g = ud.g, k = ud.k;
    const anda = estado.anda || 0, pulo = estado.pulo || 0;
    let y = 0, sy = 1;
    if (ud.voa){ y = .25 + Math.sin(f * 2.2) * .12; }
    else { const b = Math.abs(Math.sin(f * (anda ? 9 : 2.4))); y = anda ? b * .18 : 0; sy = 1 + (anda ? (b - .5) * .1 : Math.sin(f * 2.4) * .035); }
    g.position.y = (y + pulo) * k; g.scale.set(k / Math.sqrt(sy), k * sy, k / Math.sqrt(sy));
    ud.pisca -= dt; const fecha = ud.pisca < .12; if (ud.pisca < 0) ud.pisca = 2 + Math.random() * 3.5;
    for (const o of ud.olhos) o.scale.y = estado.dorme ? .15 : fecha ? .12 : estado.feliz ? .55 : 1;
    if (ud.cauda) ud.cauda.rotation.y = Math.sin(f * (estado.feliz ? 14 : 4)) * (estado.feliz ? .6 : .3);
    ud.orelhas.forEach((o, i) => { o.rotation.x = Math.sin(f * 3 + i) * .08; });
    ud.asas.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * (Math.sin(f * (ud.voa || anda ? 16 : 5)) * .45); });
    ud.pernas.forEach((p, i) => { p.position.y = p.userData.y0 == null ? (p.userData.y0 = p.position.y) : p.userData.y0; if (anda) p.position.y = p.userData.y0 + Math.max(0, Math.sin(f * 9 + i * PI)) * .1; });
    if (ud.estrela) ud.estrela.rotation.y = f * 2;
    if (ud.sombra) ud.sombra.scale.setScalar(.6 * k * (1 - Math.min(.5, (y + pulo) * .5)));
  }

  /* ---------- treinador ---------- */
  function criaTreinador(v){
    const raiz = new T.Group(), g = new T.Group(); raiz.add(g);
    const pele = v.pele, cB = v.cBlusa, cC = v.cCalca, cS = v.cSapato, cH = v.cChapeu, cM = v.cMochila, borda = '#2a1a3a';
    const ud = {g, bracos: [], pernas: []};
    /* pernas */
    for (const s of [-1, 1]){
      const p = new T.Group(); p.position.set(s * .17, .72, 0); g.add(p); ud.pernas.push(p);
      const curta = v.calca === 'bermuda' || v.calca === 'saia';
      p.add(peca(G.cil, curta ? pele : v.calca === 'meia' ? '#ffffff' : cC, 0, -.32, 0, .1, .58, .1));
      if (v.calca === 'bermuda') p.add(peca(G.cil, cC, 0, -.12, 0, .125, .28, .125));
      if (v.calca === 'meia') for (let i = 0; i < 3; i++) p.add(peca(G.cil, cC, 0, -.5 + i * .14, 0, .108, .06, .108));
      const bota = v.sapato === 'bota';
      p.add(peca(G.bola, v.sapato === 'sandalia' ? pele : cS, 0, -.64, .06, .13, bota ? .14 : .09, .19));
      if (bota) p.add(peca(G.cil, cS, 0, -.5, 0, .12, .22, .12));
      if (v.sapato === 'tenis') p.add(peca(G.bola, '#ffffff', 0, -.7, .07, .135, .04, .2));
      if (v.sapato === 'sandalia') p.add(peca(G.caixa, cS, 0, -.72, .06, .24, .04, .36));
      if (v.sapato === 'patins'){ p.add(peca(G.caixa, '#ffffff', 0, -.74, .06, .1, .05, .4)); for (const z of [-.12, .22]) p.add(peca(G.cil, '#ffd23f', 0, -.8, z, .06, .06, .06, {rz: PI / 2})); }
    }
    /* tronco */
    const tronco = new T.Group(); tronco.position.y = .72; g.add(tronco); ud.tronco = tronco;
    tronco.add(peca(G.bola, v.calca === 'saia' ? cC : cC, 0, .05, 0, .27, .17, .2));
    if (v.calca === 'saia') tronco.add(peca(G.cone, cC, 0, -.05, 0, .34, .34, .3));
    const camisa = v.blusa === 'macacao' ? '#ffffff' : cB;
    tronco.add(peca(G.cil, camisa, 0, .33, 0, .25, .5, .19, {borda}));
    tronco.add(peca(G.bola, camisa, 0, .58, 0, .25, .08, .19));
    if (v.blusa === 'vestido') tronco.add(peca(G.cone, cB, 0, .02, 0, .4, .5, .34));
    if (v.blusa === 'macacao'){ tronco.add(peca(G.caixa, cB, 0, .22, .1, .4, .32, .05)); for (const s of [-1, 1]) tronco.add(peca(G.caixa, cB, s * .13, .45, .02, .06, .3, .4)); tronco.add(peca(G.cil, cB, 0, .1, 0, .26, .2, .2)); }
    if (v.blusa === 'jaqueta'){ tronco.add(peca(G.caixa, tom(cB, .6), 0, .35, .19, .03, .48, .02)); tronco.add(peca(G.cil, tom(cB, 1.2), 0, .6, 0, .2, .07, .17)); }
    if (v.blusa === 'moletom') tronco.add(peca(G.toro, cB, 0, .6, -.08, .2, .2, .25, {rx: PI / 2 + .3}));
    if (v.blusa === 'capa'){ const c = peca(G.caixa, cB, 0, .1, -.22, .55, .95, .03, {rx: .12}); tronco.add(c); ud.capa = c; tronco.add(peca(G.estrela, '#ffd23f', 0, .35, .2, .1, .1, .05, {em: '#5a4a00'})); }
    /* braços */
    for (const s of [-1, 1]){
      const b = new T.Group(); b.position.set(s * .32, 1.28, 0); g.add(b); ud.bracos.push(b);
      const manga = v.blusa === 'regata' || v.blusa === 'vestido' ? null : v.blusa === 'camiseta' || v.blusa === 'macacao' ? 'curta' : 'longa';
      b.add(peca(G.cil, manga === 'longa' ? cB : pele, 0, -.24, 0, .075, .44, .075));
      if (manga === 'curta') b.add(peca(G.cil, v.blusa === 'macacao' ? '#ffffff' : cB, 0, -.08, 0, .095, .18, .095));
      b.add(peca(G.bola, pele, 0, -.5, 0, .095));
      b.rotation.z = s * .12;
    }
    /* cabeça */
    const cab = new T.Group(); cab.position.y = 1.72; g.add(cab); ud.cab = cab;
    cab.add(peca(G.bola, pele, 0, 0, 0, .4, .38, .37, {borda}));
    for (const s of [-1, 1]) cab.add(peca(G.bola, pele, s * .39, -.02, 0, .07, .1, .06));
    const face = new T.Group(); face.scale.setScalar(.38); cab.add(face);
    const r = rosto(face, 1, pele, v.olhos); ud.olhos = r.olhos;
    /* cabelo */
    const cc = v.cCabelo, cabelo = (geo, x, y, z, sx, sy, sz, o = {}) => cab.add(peca(geo, cc, x, y, z, sx, sy, sz, o));
    const tampa = () => { cabelo(G.meia, 0, .02, -.02, .425, .4, .41, {rx: -.25}); cabelo(G.bola, 0, .2, .26, .3, .1, .12, {rx: .3}); };
    switch (v.cabelo){
      case 'curto': tampa(); for (const s of [-1, 1]) cabelo(G.bola, s * .3, .05, .18, .1, .16, .1); break;
      case 'rabo': tampa(); cabelo(G.bola, 0, .05, -.42, .14, .3, .14, {rx: .5}); cabelo(G.bola, 0, -.2, -.48, .12, .22, .12); break;
      case 'marias': tampa(); for (const s of [-1, 1]){ cabelo(G.bola, s * .42, .02, -.18, .14, .22, .14, {rz: s * .5}); cabelo(G.bola, s * .52, -.18, -.2, .12, .2, .12); } break;
      case 'coque': tampa(); cabelo(G.bola, 0, .42, -.12, .19); break;
      case 'crespo': cabelo(G.bola, 0, .12, -.06, .56, .5, .52); cab.children[cab.children.length - 1].position.z = -.08; break;
      case 'longo': tampa(); cabelo(G.bola, 0, -.18, -.22, .42, .52, .25); for (const s of [-1, 1]) cabelo(G.bola, s * .33, -.18, .02, .12, .34, .14); break;
      case 'moicano': cabelo(G.caixa, 0, .3, -.05, .1, .26, .62, {rx: -.2}); break;
      case 'careca': cabelo(G.meia, 0, .03, -.02, .405, .385, .38, {rx: -.25, op: .35}); break;
    }
    /* chapéu */
    switch (v.chapeu){
      case 'bone': cab.add(peca(G.meia, cH, 0, .1, -.02, .43, .34, .43)); cab.add(peca(G.cil, cH, 0, .12, .38, .26, .03, .2)); cab.add(peca(G.bola, '#ffffff', 0, .44, 0, .05)); break;
      case 'palha': cab.add(peca(G.cil, '#f4d48a', 0, .26, 0, .7, .04, .7)); cab.add(peca(G.cil, '#f4d48a', 0, .38, 0, .32, .26, .32)); cab.add(peca(G.cil, cH, 0, .3, 0, .335, .07, .335)); break;
      case 'gorro': cab.add(peca(G.meia, cH, 0, .06, 0, .44, .42, .44)); cab.add(peca(G.cil, '#ffffff', 0, .08, 0, .45, .1, .45)); cab.add(peca(G.bola, '#ffffff', 0, .52, 0, .12)); break;
      case 'laco': for (const s of [-1, 1]) cab.add(peca(G.cone, cH, s * .15, .4, -.05, .12, .22, .08, {rz: s * PI / 2})); cab.add(peca(G.bola, cH, 0, .4, -.05, .06)); break;
      case 'orelhas': for (const s of [-1, 1]){ const o = peca(G.cone, cH, s * .25, .42, -.02, .12, .22, .07, {rz: -s * .3}); o.add(peca(G.cone, '#ffb8d0', 0, -.05, .5, .6, .7, .4)); cab.add(o); } cab.add(peca(G.toro, cH, 0, .2, 0, .4, .4, .4, {rz: 0, rx: 0, ry: PI / 2})); break;
      case 'coroa': cab.add(peca(G.cil, '#ffd23f', 0, .42, 0, .2, .1, .2, {em: '#5a4a00'})); for (let i = 0; i < 5; i++){ const a = i / 5 * TAU; cab.add(peca(G.cone, '#ffd23f', Math.cos(a) * .18, .53, Math.sin(a) * .18, .05, .14, .05, {em: '#5a4a00'})); } break;
      case 'bruxa': cab.add(peca(G.cil, cH, 0, .3, 0, .62, .04, .62)); cab.add(peca(G.cone, cH, 0, .7, -.08, .3, .8, .3, {rx: -.18})); cab.add(peca(G.estrela, '#ffe14a', 0, .6, .22, .07, .07, .04, {em: '#5a4a00'})); break;
    }
    /* costas */
    switch (v.mochila){
      case 'mochila': g.add(peca(G.caixa, cM, 0, 1.08, -.27, .36, .42, .18)); g.add(peca(G.caixa, tom(cM, .8), 0, .97, -.37, .26, .18, .06)); break;
      case 'asinhas': for (const s of [-1, 1]){ const a = peca(G.bola, cM, s * .25, 1.2, -.28, .32, .2, .04, {op: .75, rz: s * .4}); g.add(a); ud.asinhas = (ud.asinhas || []).concat(a); } break;
      case 'casco': g.add(peca(G.meia, cM, 0, 1.0, -.2, .32, .3, .36, {rx: -PI / 2, borda})); break;
      case 'balao': { const b = new T.Group(); b.position.set(.38, 1.0, -.1); g.add(b); b.add(peca(G.cil, '#ffffff', 0, .9, 0, .008, 1.8, .008)); b.add(peca(G.bola, cM, 0, 2.05, 0, .32, .38, .32)); ud.balao = b; break; }
    }
    const sb = sombra(.42); raiz.add(sb);
    ud.fase = Math.random() * 10; ud.pisca = 3; raiz.userData = ud; return raiz;
  }
  function animaTreinador(raiz, t, dt, e = {}){
    const ud = raiz.userData, f = t + ud.fase, anda = e.anda || 0, vel = e.corre ? 13 : 9;
    const s = anda ? Math.sin(f * vel) : 0;
    ud.pernas[0].rotation.x = s * .7 * anda; ud.pernas[1].rotation.x = -s * .7 * anda;
    if (!e.lanca){ ud.bracos[0].rotation.x = -s * .6 * anda; ud.bracos[1].rotation.x = s * .6 * anda; }
    else { ud.bracos[1].rotation.x = -PI * .9 + e.lanca * PI * 1.2; ud.bracos[0].rotation.x = 0; }
    ud.g.position.y = anda ? Math.abs(Math.cos(f * vel)) * .06 : Math.sin(f * 2) * .01;
    ud.tronco.rotation.y = anda ? s * .08 : 0; ud.cab.rotation.z = anda ? 0 : Math.sin(f * .8) * .04;
    ud.pisca -= dt; const fecha = ud.pisca < .12; if (ud.pisca < 0) ud.pisca = 2.5 + Math.random() * 3;
    for (const o of ud.olhos) o.scale.y = fecha ? .12 : e.feliz ? .5 : 1;
    if (ud.capa) ud.capa.rotation.x = .12 + anda * (.35 + Math.sin(f * vel * 2) * .08);
    if (ud.asinhas) ud.asinhas.forEach((a, i) => a.rotation.y = (i ? -1 : 1) * Math.sin(f * 8) * .35);
    if (ud.balao) ud.balao.rotation.z = Math.sin(f * 1.3) * .12 - anda * .15;
  }

  /* ---------- cápsula ---------- */
  function criaCapsula(c){
    const g = new T.Group();
    g.add(peca(G.meia, c.cor, 0, 0, 0, .28, .28, .28, {borda: '#2a1a3a'}));
    g.add(peca(G.meia, c.cor2, 0, 0, 0, .28, .28, .28, {rx: PI, borda: '#2a1a3a'}));
    g.add(peca(G.cil, '#2a1a3a', 0, 0, 0, .285, .04, .285));
    g.add(peca(G.cil, '#ffffff', 0, 0, .25, .08, .05, .08, {rx: PI / 2, borda: '#2a1a3a'}));
    if (c.arco) ['#ff5a6a', '#ffe14a', '#6ae07a', '#4ab8ff', '#a86aff'].forEach((k, i) => g.add(peca(G.bola, k, Math.cos(i * 1.2 + 2) * .2, .17, Math.sin(i * 1.2 + 2) * .2, .045)));
    if (c.n.includes('Estrela')) g.add(peca(G.estrela, '#ffffff', 0, .2, .12, .07, .07, .04));
    return g;
  }

  /* placa flutuante para as arenas e prédios: desenhada no HUD */
  return {grupo, ceuG, ceuU, solM, estrelas, arco, nuvens, aguaMat, lava, helices, M, R, altura, chao, bioma, BIO, VULCAO, PICO, ARENAS, PREDIOS, FONTE, ARBUSTOS, VILA_Y, colide, criaMimo, animaMimo, criaTreinador, animaTreinador, criaCapsula, Malha, toon, peca, G, sombra, lim, mist, suave, tom, semente, distCaminho};
}
