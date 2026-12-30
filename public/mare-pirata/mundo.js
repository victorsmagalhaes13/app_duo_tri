/* Maré Pirata — mundo: mar com ondas, ilhas, portos, árvores e os modelos 3D (navios, pirata, barris, baús). */
function criaMundo(T, leve, V){
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const lim = (v, a, b) => v < a ? a : v > b ? b : v, mist = (a, b, k) => a + (b - a) * k;
  const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function semente(s){ let a = s >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  const mats = {
    cor: V.mat({vertexColors: true, side: T.DoubleSide}), obra: V.obra(false, 1.4, .7, true), mad: V.mat({vertexColors: true, side: T.DoubleSide, roughness: .72}, 'madeira', {relevo: .06}),
    vela: V.mat({vertexColors: true, side: T.DoubleSide, emissive: '#4c483e'}, 'pele', {relevo: .03}),
    luz: V.brilha(new T.MeshBasicMaterial({vertexColors: true}), 2.6),
    reliq: V.mat({vertexColors: true, emissive: '#3a2c08', roughness: .3, metalness: .7}), janela: V.mat({color: '#1c1712', emissive: '#ffa838', emissiveIntensity: 0}),
  };

  /* junta várias peças coloridas numa geometria só */
  class Malha {
    constructor(){ this.p = []; this.c = []; this.n = []; }
    poe(g, x, y, z, cor, o = {}){
      const m = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'));
      m.compose(new T.Vector3(x, y, z), q, new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
      const n = g.index ? g.toNonIndexed() : g; n.applyMatrix4(m);
      const a = n.attributes.position.array, nn = n.attributes.normal.array, col = new T.Color(cor); for (let i = 0; i < nn.length; i++) this.n.push(nn[i]);
      for (let i = 0; i < a.length; i++) this.p.push(a[i]);
      for (let i = 0; i < a.length / 3; i++) this.c.push(col.r, col.g, col.b);
      g.dispose(); if (n !== g) n.dispose(); return this;
    }
    caixa(x, y, z, w, h, d, cor, o){ return this.poe(new T.BoxGeometry(w, h, d), x, y, z, cor, o); }
    cil(x, y, z, r1, r2, h, cor, seg, o){ return this.poe(new T.CylinderGeometry(r1, r2, h, seg || 7), x, y, z, cor, o); }
    cone(x, y, z, r, h, cor, seg, o){ return this.poe(new T.ConeGeometry(r, h, seg || 6), x, y, z, cor, o); }
    bola(x, y, z, r, cor, o = {}){ return this.poe(new T.IcosahedronGeometry(r, o.det == null ? 1 : o.det), x, y, z, cor, o); }
    tri(a, b, c, cor){ const k = new T.Color(cor), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz) || 1; for (let i = 0; i < 3; i++) this.n.push(nx / l, ny / l, nz / l); this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i++) this.c.push(k.r, k.g, k.b); return this; }
    quad(a, b, c, d, cor){ return this.tri(a, b, c, cor).tri(a, c, d, cor); }
    /* superfície curva e lisa: f(u, v) dá o ponto e cor(u, v) a cor de cada quadro */
    grade(ni, nj, f, cor, inv){
      const P = [], I = [], k = new T.Color(); for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) P.push(...f(i / ni, j / nj)); for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++){ const a = i * (nj + 1) + j, b = a + nj + 1; if (inv) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal.array; I.forEach((q, e) => { const c = e / 6 | 0, i = c / nj | 0; if (e % 6 === 0) k.set(typeof cor === 'function' ? cor((i + .5) / ni, (c % nj + .5) / nj) : cor); this.p.push(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]); this.n.push(N[q * 3], N[q * 3 + 1], N[q * 3 + 2]); this.c.push(k.r, k.g, k.b); }); g.dispose(); return this;
    }
    corda(a, b, r, cor, seg){ const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new T.CylinderGeometry(r, r, l, seg || 4, 1, true); g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()))); return this.poe(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, cor); }
    geo(){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.computeBoundingSphere(); return g; }
    mesh(mat){ const m = new T.Mesh(this.geo(), mat || mats.cor); m.castShadow = m.receiveShadow = !leve && mat !== mats.luz; return m; }
  }

  const grupo = new T.Group();
  const M = 2600, LADO = M * 2;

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
    // mares distantes
    {id: 'esmeralda', nome: 'Porto Esmeralda', sub: 'Porto livre, madeira barata', x: -2050, z: -1700, r: 150, h: 26, porto: true, doca: .69},
    {id: 'coral', nome: 'Porto Coral', sub: 'Mercado farto de pano e ferro', x: 2150, z: 1900, r: 145, h: 24, porto: true, doca: -2.42},
    {id: 'mangue', nome: 'Ilha do Mangue', sub: 'Raízes, lama e caranguejos', x: -2000, z: 600, r: 130, h: 14},
    {id: 'vulcao', nome: 'Ilha do Vulcão', sub: 'A montanha ainda fumega', x: 2050, z: -250, r: 145, h: 72, vulcao: true, rocha: true},
    {id: 'grande', nome: 'Ilha Grande', sub: 'Selva sem fim', x: -300, z: -2200, r: 190, h: 48},
    {id: 'gemea1', nome: 'Gêmea do Norte', sub: 'Uma de duas irmãs', x: 900, z: -2150, r: 85, h: 30},
    {id: 'gemea2', nome: 'Gêmea do Sul', sub: 'A outra irmã, mais baixa', x: 1100, z: -1950, r: 80, h: 22},
    {id: 'baleia', nome: 'Ilha da Baleia', sub: 'Parece uma baleia dormindo', x: -1950, z: 2150, r: 120, h: 20},
    {id: 'ossos', nome: 'Baía dos Ossos', sub: 'Esqueletos de navios na areia', x: -2300, z: -500, r: 100, h: 34, rocha: true},
    {id: 'dourada', nome: 'Ilha Dourada', sub: 'Areia que brilha ao sol', x: 300, z: 2250, r: 110, h: 18},
    {id: 'sombras', nome: 'Atol das Sombras', sub: 'Um anel de recifes escuros', x: 2250, z: 900, r: 120, h: 8, atol: true},
    {id: 'pedras', nome: 'Ilha das Pedras', sub: 'Rochas como dentes', x: -1650, z: -2250, r: 75, h: 36, rocha: true},
    {id: 'conchas', nome: 'Praia das Conchas', sub: 'Pérolas dentro das conchas', x: 1600, z: 2350, r: 80, h: 10},
    {id: 'jardim', nome: 'Jardim Suspenso', sub: 'Flores no alto do morro', x: -950, z: -1750, r: 100, h: 42},
    {id: 'serpente', nome: 'Ilha da Serpente', sub: 'Uma trilha em ziguezague', x: 2300, z: -1300, r: 110, h: 32},
    {id: 'cristal', nome: 'Gruta de Cristal', sub: 'Pedras que brilham no escuro', x: -2300, z: 1400, r: 90, h: 38, rocha: true, cristais: true},
    {id: 'vigia', nome: 'Ilha do Vigia', sub: 'Um farol na beira do mundo', x: 1700, z: 600, r: 70, h: 24, farol: true},
    {id: 'gaivota', nome: 'Ilhota da Gaivota', sub: 'Ninhos por toda parte', x: 600, z: 1650, r: 60, h: 12},
    {id: 'macacos', nome: 'Ilha dos Macacos', sub: 'Gritaria nas copas', x: -1550, z: 1050, r: 95, h: 28},
    {id: 'tubarao', nome: 'Rochedo do Tubarão', sub: 'Barbatanas rondam a pedra', x: 1650, z: -700, r: 60, h: 30, rocha: true},
    {id: 'brumas', nome: 'Ilha das Brumas', sub: 'Sempre coberta de névoa', x: 0, z: -1750, r: 85, h: 26},
    {id: 'sal', nome: 'Salinas', sub: 'Montes brancos de sal', x: -700, z: 2300, r: 90, h: 10},
    {id: 'canela', nome: 'Ilha da Canela', sub: 'Cheiro de especiaria no ar', x: 2250, z: -2250, r: 85, h: 28},
    {id: 'naufrago', nome: 'Ilha do Náufrago', sub: 'Um coqueiro e muita solidão', x: -2350, z: -2350, r: 55, h: 8},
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
    const v = -5.5 + 7.5 * suave(0, .14, k) + (il.h - 2) * Math.pow(suave(.1, 1, k), il.rocha ? .8 : 1.25) + ond;
    return il.vulcao ? v - Math.max(0, k - .8) * il.h * 2.4 : v;
  }
  function altura(x, z){
    let h = -30;
    for (const il of ILHAS){ const R = il.r * 1.4; if (Math.abs(x - il.x) > R || Math.abs(z - il.z) > R) continue; const v = hIlha(il, x, z); if (v > h) h = v; }
    return h;
  }
  function ilhaEm(x, z, folga){ for (const il of ILHAS) if (Math.hypot(x - il.x, z - il.z) < il.r + (folga || 0)) return il; return null; }

  function corChao(il, h, k, d){
    if (h < -1.2) return '#bfa774';
    if (h < 1.3) return il.id === 'dourada' ? '#f4d878' : il.id === 'sal' ? '#f4f0e6' : '#ead8a0';
    if (il.vulcao) return d < .17 ? (k > .5 ? '#ff7a2a' : '#e8481e') : h > il.h * .5 ? '#3a302c' : h > il.h * .25 ? '#5a4a40' : '#4f7a3c';
    if (il.cristais && h > il.h * .5) return k > .5 ? '#5a6a8a' : '#4a5a78';
    if (il.id === 'sal' && h > 3) return k > .4 ? '#f4f0e6' : '#d8d0c0';
    if (il.id === 'jardim' && h > il.h * .6) return k > .6 ? '#d870a8' : k > .3 ? '#e8c04a' : '#5caa48';
    if (il.id === 'brumas') return k > .5 ? '#4a7a5a' : '#3e6a4e';
    if (il.caveira) return h > il.h * .55 ? '#3e3a3e' : k > .5 ? '#5a5a3a' : '#4c4a40';
    if (il.rocha) return h > il.h * .4 ? '#6e6a66' : '#8a8478';
    if (h > il.h * .78 && il.h > 25) return '#8a8172';
    return k > .5 ? '#5c9a44' : k > .2 ? '#4f8a3c' : '#6aa84e';
  }
  const matChao = V.mat({vertexColors: true, roughness: .95}, 'chao', {relevo: .13});
  for (const il of ILHAS){
    const seg = Math.round(lim(il.r / (leve ? 4.5 : 2), 24, leve ? 48 : 104)), tam = il.r * 2.7;
    const g = new T.PlaneGeometry(tam, tam, seg, seg); g.rotateX(-PI / 2);
    const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setY(i, Math.max(-14, hIlha(il, pa.getX(i) + il.x, pa.getZ(i) + il.z)));
    const p = pa.array, cores = new Float32Array(p.length), c = new T.Color();
    for (let i = 0; i < p.length; i += 3){
      const h = p[i + 1], x = p[i] + il.x, z = p[i + 2] + il.z; c.set(corChao(il, h + Math.sin(x * .5) * Math.cos(z * .43) * .25, (Math.sin(x * .09 + il.s) * Math.cos(z * .08) + 1) / 2, Math.hypot(x - il.x, z - il.z) / il.r)); const v = 1 + Math.sin(x * 1.7 + z * 2.3) * .05; cores[i] = c.r * v; cores[i + 1] = c.g * v; cores[i + 2] = c.b * v;
    }
    g.setAttribute('color', new T.BufferAttribute(cores, 3)); g.computeVertexNormals();
    const m = new T.Mesh(g, matChao); m.receiveShadow = !leve; m.position.set(il.x, 0, il.z); grupo.add(m);
  }

  /* ---------- coqueiros (instanciados, dá para cortar) ---------- */
  const coqueiroG = V.arvore('palmeira', {tronco: '#8f7048', cores: ['#2f7a2a', '#a4d04a'], alt: 6.2, r: 4.1, torta: .95, coco: true, folhas: leve ? 8 : 11});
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
  /* uma malha por ilha, para a câmera descartar as que não vê */
  const instanciada = (geo, l, il) => { const g = new T.BufferGeometry(); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); g.boundingSphere = new T.Sphere(new T.Vector3(il.x, il.h * .4, il.z), il.r * 1.2 + il.h * .5 + 8); const m = V.usaFolha(new T.InstancedMesh(g, mats.cor, l)); m.castShadow = m.receiveShadow = !leve; grupo.add(m); return m; };
  for (const il of ILHAS){ const l = arvores.filter(a => a.il === il.id); if (!l.length) continue; const m = instanciada(coqueiroG, l.length, il); l.forEach((a, i) => { a.im = m; a.k = i; }); }
  const mz = new T.Matrix4(), qz = new T.Quaternion(), ez = new T.Euler();
  function poeArvore(i){ const a = arvores[i]; qz.setFromEuler(ez.set(0, a.rot, 0)); mz.compose(new T.Vector3(a.x, a.y, a.z), qz, new T.Vector3(a.s, a.ok ? a.s : .001, a.s)); a.im.setMatrixAt(a.k, mz); a.im.instanceMatrix.needsUpdate = true; }
  arvores.forEach((a, i) => poeArvore(i));
  { // mata baixa, só de enfeite
    const mato = [V.arvore('folha', {tronco: '#5a4028', cores: ['#1f5a20', '#7ab83a'], alt: 1, r: 1.5, n: 22, tam: .55}), V.arvore('palmeira', {tronco: '#5a6a30', cores: ['#2a7a30', '#8ac84a'], alt: .3, r: 2, folhas: 9})];
    for (const il of ILHAS){ const r = semente(il.s * 4321 + 5), ps = [[], []], n = il.rocha || il.id === 'sal' ? 6 : Math.min(leve ? 60 : 190, il.r * il.r / 75); for (let t = 0; t < n * 4 && ps[0].length + ps[1].length < n; t++){ const a = r() * TAU, d = Math.sqrt(r()) * il.r * .95, x = il.x + Math.cos(a) * d, z = il.z + Math.sin(a) * d, h = hIlha(il, x, z); if (h < 1.7 || h > il.h * .78 || il.porto && h < 14 && Math.abs(((a - il.doca) % TAU + TAU + PI) % TAU - PI) < 1.3) continue; ps[r() < .6 ? 0 : 1].push([x, h - .15, z, .6 + r() * .9, r() * TAU]); }
      ps.forEach((l, q) => { if (!l.length) return; const m = instanciada(mato[q], l.length, il); l.forEach((a, i) => { mz.compose(new T.Vector3(a[0], a[1], a[2]), qz.setFromEuler(ez.set(0, a[4], 0)), new T.Vector3(a[3], a[3], a[3])); m.setMatrixAt(i, mz); }); }); }
  }

  /* ---------- portos, farol, caveira, pedras ---------- */
  function praia(il, ang){ // ponto de areia na direção ang, e um ponto de água funda adiante
    let d = il.r * .3, sx = il.x, sz = il.z;
    for (; d < il.r * 1.6; d += 2){ sx = il.x + Math.cos(ang) * d; sz = il.z + Math.sin(ang) * d; if (altura(sx, sz) < .4) break; }
    return {x: sx, z: sz};
  }
  const casasM = new Malha(), enfeite = new Malha(), brilhoM = new Malha(), madM = new Malha(), vidroM = new Malha();
  /* ponto no eixo da casa girada */
  const eixo = (x, z, ry, a, b) => [x + a * Math.cos(ry) + b * Math.sin(ry), z - a * Math.sin(ry) + b * Math.cos(ry)];
  function detalhaCasa(x, y, z, w, h, d, ry, teto){ let q; casasM.caixa(x, y + .35, z, w + .3, .9, d + .3, '#8a8276', {ry}); for (const a of [-1, 1]) for (const b of [-1, 1]){ q = eixo(x, z, ry, a * w / 2, b * d / 2); casasM.caixa(q[0], y + h / 2, q[1], .4, h, .4, '#5a3a22', {ry}); }
    for (const b of [-1, 1]){ q = eixo(x, z, ry, 0, b * d / 2); casasM.caixa(q[0], y + h - .2, q[1], w + .3, .3, .34, '#5a3a22', {ry}); for (const a of [-1, 1]){ q = eixo(x, z, ry, a * w * .31, b * (d / 2 + .05)); vidroM.caixa(q[0], y + h * .52, q[1], .95, 1.15, .14, '#fff', {ry}); for (const s of [-1, 1]){ q = eixo(x, z, ry, a * w * .31 + s * .7, b * (d / 2 + .1)); casasM.caixa(q[0], y + h * .52, q[1], .38, 1.3, .12, teto, {ry}); } } q = eixo(x, z, ry, b * (w / 2 + .05), 0); vidroM.caixa(q[0], y + h * .52, q[1], .14, 1.15, .95, '#fff', {ry}); }
    q = eixo(x, z, ry, w * .28, -d * .22); casasM.caixa(q[0], y + h + 1.2, q[1], .8, 2.8, .8, '#7a6a60', {ry}); }
  for (const il of ILHAS){
    const r = semente(il.s * 333 + 1);
    if (il.porto){
      const s = praia(il, il.doca), ca = Math.cos(il.doca), sa = Math.sin(il.doca);
      il.doc = {x: s.x + ca * 46, z: s.z + sa * 46};
      // píer
      madM.caixa(s.x + ca * 14, 1.3, s.z + sa * 14, 5, .35, 40, '#a07c50', {ry: PI / 2 - il.doca}); for (const l of [-2.3, 2.3]) madM.caixa(s.x + ca * 14 - sa * l, 1.55, s.z + sa * 14 + ca * l, .3, .22, 40, '#6a4a2c', {ry: PI / 2 - il.doca});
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
        detalhaCasa(x, h - .5, z, w, hh, dd, ry, teto); n++;
      }
      // taverna e estaleiro (maiores)
      const tv = praia(il, il.doca + .5), te = {x: mist(tv.x, il.x, .18), z: mist(tv.z, il.z, .18)}, th = Math.max(1, altura(te.x, te.z));
      casasM.caixa(te.x, th + 3, te.z, 12, 7, 9, '#9a6a3a', {ry: -il.doca}).cone(te.x, th + 8.2, te.z, 8.8, 3.6, '#5a2a1a', 4, {ry: -il.doca + PI / 4}); detalhaCasa(te.x, th - .5, te.z, 12, 7, 9, -il.doca, '#7a2f22');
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
    if (il.vulcao){ const h = altura(il.x, il.z); brilhoM.cil(il.x, h + 1.2, il.z, il.r * .14, il.r * .14, .4, '#ff6a1a', 18); il.cratera = {x: il.x, y: h + 2, z: il.z}; }
    if (il.cristais) for (let i = 0; i < 30; i++){
      const a = r() * TAU, d = il.r * (.12 + r() * .62), x = il.x + Math.cos(a) * d, z = il.z + Math.sin(a) * d, h = altura(x, z); if (h < 2) continue;
      brilhoM.cone(x, h + 1, z, .5 + r() * .8, 3 + r() * 5, ['#8fe8ff', '#c08aff', '#7affd8'][i % 3], 5, {rx: (r() - .5) * .7, rz: (r() - .5) * .7});
    }
    if (il.id === 'ossos') for (let i = 0; i < 4; i++){ // costelas de navios na areia
      const s = praia(il, r() * TAU), ry = r() * PI, h = altura(s.x, s.z);
      for (let k = -3; k <= 3; k++) enfeite.cil(s.x + Math.cos(ry) * k * 1.6, h + 1.6, s.z + Math.sin(ry) * k * 1.6, .18, .25, 4.5, '#e8e0cc', 5, {ry, rz: .5});
    }
    if (il.id === 'sal') for (let i = 0; i < 18; i++){ const a = r() * TAU, d = il.r * (.1 + r() * .6), x = il.x + Math.cos(a) * d, z = il.z + Math.sin(a) * d, h = altura(x, z); if (h > 2) enfeite.cone(x, h + 1.2, z, 1.8 + r() * 1.5, 2.4 + r() * 1.6, '#fbf8f0', 7); }
    if (il.id === 'conchas' || il.id === 'tartaruga' || il.id === 'dourada') for (let i = 0; i < 26; i++){ const s = praia(il, r() * TAU), k = r(); enfeite.bola(s.x + (k - .5) * 3, altura(s.x, s.z) + .1, s.z + (r() - .5) * 3, .35 + k * .4, ['#ffb8c8', '#f2ece0', '#ffd8a0', '#e8a0a0'][i % 4], {det: 0, sy: .5}); }
    if (il.id === 'jardim') for (let i = 0; i < 60; i++){ const a = r() * TAU, d = il.r * r() * .7, x = il.x + Math.cos(a) * d, z = il.z + Math.sin(a) * d, h = altura(x, z); if (h > 3) enfeite.bola(x, h + .5, z, .5 + r() * .4, ['#ff6aa8', '#ffd23f', '#ff8a4a', '#b88aff', '#ffffff'][i % 5], {det: 0}); }
    // pedras na praia
    const np = il.porto ? 3 : 7;
    for (let i = 0; i < np; i++){ const a = r() * TAU, s = praia(il, a), z2 = r(); enfeite.bola(s.x, altura(s.x, s.z) - .3, s.z, 1 + z2 * 2.6, il.caveira ? '#3a363a' : '#7a746a', {det: 0, sy: .6 + r() * .5, ry: r() * 3}); }
  }
  grupo.add(casasM.mesh(mats.obra), enfeite.mesh(), madM.mesh(mats.mad), vidroM.mesh(mats.janela), brilhoM.mesh(mats.luz));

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

  /* ---------- naufrágios (mergulhe parado em cima deles) ---------- */
  const NAUFRAGIOS = [
    {id: 'clara', nome: 'Santa Clara', x: -600, z: -1350}, {id: 'dourado', nome: 'Galeão Dourado', x: 1750, z: 1450}, {id: 'bruxa', nome: 'Bruxa do Mar', x: -1700, z: -1300},
    {id: 'real', nome: 'Fragata Real', x: 2450, z: -1800}, {id: 'negra', nome: 'Pérola Escura', x: -150, z: -2450}, {id: 'velha', nome: 'Velha Senhora', x: -2450, z: 2450},
    {id: 'lagrima', nome: 'Lágrima', x: 450, z: 1950}, {id: 'trovao', nome: 'Trovão', x: 2450, z: 250}, {id: 'sereia', nome: 'Canto da Sereia', x: -1150, z: 2000},
    {id: 'ferro', nome: 'Casco de Ferro', x: -2450, z: 250}, {id: 'corsario', nome: 'Corsário', x: 1200, z: -2450}, {id: 'ventos', nome: 'Rosa dos Ventos', x: -1300, z: -500},
  ];
  const destrocoG = new Malha()
    .caixa(0, -1.2, 0, 6, 3.4, 18, '#4a3420', {rz: .55, rx: .12}).caixa(1.6, .2, -7, 5.4, 2.6, 4.6, '#5a3a22', {rz: .65, rx: .32})
    .cil(-1.2, 3.4, 2, .35, .45, 11, '#3a2818', 6, {rz: -.62, rx: .22}).cil(2.4, 1.2, 5, .25, .3, 6, '#3a2818', 6, {rz: .9, rx: -.4})
    .caixa(-4.4, 6, 2.6, 4.2, 2.6, .1, '#c8bca0', {rz: -.62, ry: .2}).caixa(-2.8, 4.2, 3.4, .08, 3, .08, '#2a1e16', {rz: .3})
    .caixa(3.4, -.4, 3, .6, 3, .5, '#3a2818', {rz: .2}).caixa(3.2, -.2, -1, .6, 3.2, .5, '#3a2818', {rz: .25}).caixa(3, 0, -4, .6, 3.4, .5, '#3a2818', {rz: .3})
    .bola(-3, -.6, -6, 2, '#6a645a', {det: 0, sy: .5}).bola(4, -.8, 7, 1.6, '#6a645a', {det: 0, sy: .5}).geo();
  for (const n of NAUFRAGIOS){
    for (let t = 0; t < 40 && altura(n.x, n.z) > -24; t++){ const il = ilhaEm(n.x, n.z, 120); if (!il) break; const d = Math.hypot(n.x - il.x, n.z - il.z) || 1; n.x += (n.x - il.x) / d * 20; n.z += (n.z - il.z) / d * 20; }
    const m = new T.Mesh(destrocoG, mats.mad); m.castShadow = !leve; m.position.set(n.x, -.6, n.z); m.rotation.y = (n.x * 7 + n.z * 3) % TAU; grupo.add(m); n.m = m;
  }

  /* ---------- relíquias: objetos valiosos, em ilhas ou dentro de naufrágios ---------- */
  const RELIQ = [
    {id: 'idolo', nome: 'Ídolo de Ouro', il: 'grande', valor: 900, forma: 'idolo', cor: '#ffd23f'},
    {id: 'calice', nome: 'Cálice de Prata', il: 'jardim', valor: 600, forma: 'calice', cor: '#dfe4ec'},
    {id: 'perola', nome: 'Pérola Negra', il: 'conchas', valor: 800, forma: 'perola', cor: '#2a2a3a'},
    {id: 'mascara', nome: 'Máscara de Jade', il: 'serpente', valor: 850, forma: 'mascara', cor: '#3ac88a'},
    {id: 'astrolabio', nome: 'Astrolábio de Bronze', il: 'vigia', valor: 500, forma: 'anel', cor: '#c8843a'},
    {id: 'rubi', nome: 'Olho do Vulcão', il: 'vulcao', valor: 1200, forma: 'gema', cor: '#ff2a3a'},
    {id: 'dente', nome: 'Dente de Megalodonte', il: 'ossos', valor: 700, forma: 'dente', cor: '#f2ead8'},
    {id: 'coracao', nome: 'Coração de Cristal', il: 'cristal', valor: 1000, forma: 'gema', cor: '#8fe8ff'},
    {id: 'sino', nome: 'Sino de Ouro', il: 'sino', valor: 550, forma: 'sino', cor: '#ffd23f'},
    {id: 'bussola', nome: 'Bússola Encantada', il: 'sombras', valor: 900, forma: 'anel', cor: '#7affd8'},
    {id: 'cetro', nome: 'Cetro do Rei Afogado', il: 'baleia', valor: 750, forma: 'cetro', cor: '#ffd23f'},
    {id: 'colar', nome: 'Colar de Esmeraldas', il: 'gemea1', valor: 700, forma: 'gema', cor: '#2ad86a'},
    {id: 'canela', nome: 'Arca de Especiarias', il: 'canela', valor: 650, forma: 'arca', cor: '#c8743a'},
    {id: 'tridente', nome: 'Tridente de Coral', nauf: 'dourado', valor: 1100, forma: 'cetro', cor: '#ff8a6a'},
    {id: 'sextante', nome: 'Sextante do Almirante', nauf: 'real', valor: 800, forma: 'anel', cor: '#ffd23f'},
    {id: 'dobroes', nome: 'Baú de Dobrões', nauf: 'velha', valor: 1300, forma: 'arca', cor: '#ffd23f'},
  ];
  function formaReliq(f, cor){
    const m = new Malha();
    if (f === 'idolo') m.caixa(0, .5, 0, .7, 1, .5, cor).caixa(0, 1.25, 0, .55, .55, .5, cor).caixa(-.12, 1.3, .26, .1, .1, .04, '#ff2a3a').caixa(.12, 1.3, .26, .1, .1, .04, '#ff2a3a').cone(0, 1.75, 0, .35, .4, cor, 4);
    else if (f === 'calice') m.cil(0, .1, 0, .35, .4, .2, cor, 10).cil(0, .5, 0, .08, .08, .6, cor, 6).cone(0, 1.05, 0, .45, .7, cor, 10, {rx: PI});
    else if (f === 'perola') m.caixa(0, .15, 0, 1, .3, .8, '#f2c8d8').bola(0, .6, 0, .32, cor, {det: 2});
    else if (f === 'mascara') m.caixa(0, .9, 0, .9, 1.2, .14, cor).caixa(-.2, 1.05, .08, .18, .12, .04, '#141414').caixa(.2, 1.05, .08, .18, .12, .04, '#141414').caixa(0, .6, .08, .36, .08, .04, '#141414');
    else if (f === 'anel') m.poe(new T.TorusGeometry(.55, .1, 6, 16), 0, .9, 0, cor).caixa(0, .9, 0, 1, .06, .06, cor).cil(0, .2, 0, .08, .12, .5, cor, 6);
    else if (f === 'gema') m.poe(new T.OctahedronGeometry(.55, 0), 0, .9, 0, cor, {sy: 1.4});
    else if (f === 'dente') m.cone(0, .9, 0, .45, 1.5, cor, 5);
    else if (f === 'sino') m.cone(0, .8, 0, .55, 1, cor, 10).bola(0, 1.35, 0, .16, cor, {det: 0}).bola(0, .28, 0, .14, '#8a6a2a', {det: 0});
    else if (f === 'cetro') m.cil(0, .9, 0, .07, .07, 1.8, cor, 6).bola(0, 1.9, 0, .25, '#7affd8', {det: 0}).caixa(0, 1.7, 0, .6, .08, .08, cor);
    else m.caixa(0, .4, 0, 1, .6, .7, cor).caixa(0, .74, 0, 1.06, .1, .76, '#ffd23f');
    return m.geo();
  }
  const pedestalG = new Malha().cil(0, .3, 0, .9, 1.1, .6, '#8a8478', 8).cil(0, .7, 0, .7, .8, .2, '#a8a294', 8).geo();
  for (const q of RELIQ){
    const g = new T.Group(), it = new T.Mesh(formaReliq(q.forma, q.cor), mats.reliq); it.position.y = .9; g.add(it); q.item = it; q.m = g;
    if (q.nauf){ const n = NAUFRAGIOS.find(w => w.id === q.nauf); q.x = n.x; q.z = n.z; q.y = 0; continue; }
    const il = ilha(q.il), r = semente(il.s * 555 + 11); g.add(new T.Mesh(pedestalG, mats.cor)); let ok = false;
    for (let t = 0; t < 500 && !ok; t++){
      const a = r() * TAU, d = il.atol ? il.r * (.64 + r() * .14) : il.r * (.1 + r() * .65), x = il.x + Math.cos(a) * d, z = il.z + Math.sin(a) * d, h = altura(x, z);
      if (h > 1.8 && h < Math.max(6, il.h * .75) && (!il.tes || Math.hypot(il.tes.x - x, il.tes.z - z) > 12) && !arvores.some(w => Math.hypot(w.x - x, w.z - z) < 3)){ q.x = x; q.y = h - .1; q.z = z; ok = true; }
    }
    if (!ok){ const s = praia(il, 1); q.x = mist(s.x, il.x, .2); q.z = mist(s.z, il.z, .2); q.y = altura(q.x, q.z); }
    g.position.set(q.x, q.y, q.z); grupo.add(g);
  }

  /* ---------- mar ---------- */
  const AG = leve ? 64 : 96, AL = 1500, PASSO = AL / AG;
  const aguaG = new T.PlaneGeometry(AL, AL, AG, AG); aguaG.rotateX(-PI / 2);
  const aguaBase = Float32Array.from(aguaG.attributes.position.array);
  const relogio = {value: 0}, aguaMat = V.agua({altura, lado: LADO, n: leve ? 700 : 1500, fundo: '#07446e', raso: '#28c8c0', tempo: relogio, crista: ['.75', '1.35'],
    ondas: 'float a0 = cos(p.x * .045 + tw * 1.1), b0 = cos(p.y * .06 - tw * .85 + p.x * .015), c0 = cos((p.x + p.y) * .1 + tw * 1.8); g = vec2(.0248 * a0 + .006 * b0 + .022 * c0, .024 * b0 + .022 * c0) * 1.5;'});
  const agua = new T.Mesh(aguaG, aguaMat); agua.frustumCulled = false; grupo.add(agua);
  /* mar distante: moldura plana em volta da parte com ondas, sem emenda */
  const longe = new T.Mesh((() => { const a = AL / 2, b = 9000, g = new T.BufferGeometry(), P = []; for (const [x0, z0, x1, z1] of [[-b, -b, b, -a], [-b, a, b, b], [-b, -a, -a, a], [a, -a, b, a]]) P.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); return g; })(), aguaMat); longe.frustumCulled = false; grupo.add(longe);
  const some = new Float32Array(aguaBase.length / 3); for (let i = 0; i < some.length; i++) some[i] = 1 - suave(.36, .49, Math.max(Math.abs(aguaBase[i * 3]), Math.abs(aguaBase[i * 3 + 2])) / AL);
  function onda(x, z, t){ return .55 * Math.sin(x * .045 + t * 1.1) + .4 * Math.sin(z * .06 - t * .85 + x * .015) + .22 * Math.sin((x + z) * .1 + t * 1.8); }
  function passoAgua(cx, cz, t){
    const ox = Math.round(cx / PASSO) * PASSO, oz = Math.round(cz / PASSO) * PASSO; agua.position.set(ox, 0, oz); longe.position.set(ox, 0, oz); relogio.value = t;
    const a = aguaG.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) a[i + 1] = onda(aguaBase[i] + ox, aguaBase[i + 2] + oz, t) * some[i / 3];
    aguaG.attributes.position.needsUpdate = true;
  }
  /* capim nas ilhas, em volta de quem anda em terra */
  const cCap = new T.Color(), capim = V.capim({altura, alto: .7, onde(x, z, h, s){ if (h < 1.9) return 0; const il = ilhaEm(x, z, 0); return !il || il.rocha || il.vulcao || il.id === 'sal' || h > il.h * .76 && il.h > 25 || il.porto && s < .12 ? 0 : .6 + s * .6; },
    cor(c, x, z, s, q){ const il = ilhaEm(x, z, 0); c.set(corChao(il, altura(x, z), (Math.sin(x * .09 + il.s) * Math.cos(z * .08) + 1) / 2, .5)).offsetHSL((s - .5) * .04, .05, .03 + s * .08); if (q > .985) c.set(s < .5 ? '#ff7ab0' : '#ffe27a'); }}); grupo.add(capim);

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
  /* símbolos desenhados numa caixa de -50 a 50; furo = cor dos buracos (ou null para recortar) */
  function simbolo(g, tipo, cor, furo){
    g.save(); g.fillStyle = cor; g.strokeStyle = cor; g.lineCap = 'round'; g.lineJoin = 'round';
    const buraco = f => { g.save(); if (furo){ g.fillStyle = furo; g.strokeStyle = furo; } else g.globalCompositeOperation = 'destination-out'; f(); g.restore(); };
    const linha = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
    const disco = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const poli = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
    const cranio = (x, y, s) => { disco(x, y, 22 * s); g.fillRect(x - 12 * s, y + 10 * s, 24 * s, 16 * s); buraco(() => { disco(x - 8 * s, y - 1 * s, 6 * s); disco(x + 8 * s, y - 1 * s, 6 * s); g.fillRect(x - 2 * s, y + 8 * s, 4 * s, 7 * s); for (const k of [-6, -1, 4]) g.fillRect(x + k * s, y + 19 * s, 2 * s, 7 * s); }); };
    if (tipo === 'caveira'){ linha(10, -30, 18, 30, 42); linha(10, 30, 18, -30, 42); cranio(0, -14, 1); }
    else if (tipo === 'espadas'){ for (const s of [1, -1]){ linha(6, -32 * s, -38, 24 * s, 30); linha(10, 24 * s, 30, 34 * s, 42); linha(6, 14.7 * s, 37.6, 33.3 * s, 22.4); } cranio(0, -32, .55); }
    else if (tipo === 'ampulheta'){ g.fillRect(-28, -46, 56, 9); g.fillRect(-28, 37, 56, 9); poli(-21, -37, 21, -37, 4, 0, 21, 37, -21, 37, -4, 0); buraco(() => poli(-13, -30, 13, -30, 3, -9, -3, -9)); }
    else if (tipo === 'coracao'){ g.beginPath(); g.moveTo(0, 34); g.bezierCurveTo(-56, -4, -30, -44, 0, -16); g.bezierCurveTo(30, -44, 56, -4, 0, 34); g.fill(); buraco(() => linha(5, -30, 30, 28, -28)); linha(7, 30, -30, 42, -42); linha(5, 22, -38, 38, -22); disco(-8, 44, 3.5); disco(6, 48, 3); }
    else if (tipo === 'ancora'){ g.lineWidth = 6; g.beginPath(); g.arc(0, -38, 8, 0, TAU); g.stroke(); linha(8, 0, -30, 0, 36); linha(7, -18, -20, 18, -20); g.lineWidth = 7; g.beginPath(); g.arc(0, 6, 30, .2 * PI, .8 * PI); g.stroke(); poli(18, 22, 36, 12, 30, 32); poli(-18, 22, -36, 12, -30, 32); }
    else if (tipo === 'lua'){ disco(-4, 0, 34); buraco(() => disco(12, -8, 29)); estrela(g, 20, -6, 11, 4.5); }
    else if (tipo === 'estrela') estrela(g, 0, 3, 44, 18);
    else if (tipo === 'polvo'){ disco(0, -14, 24); for (let i = 0; i < 6; i++){ const x = -25 + i * 10; g.lineWidth = 7; g.beginPath(); g.moveTo(x * .7, 0); g.quadraticCurveTo(x * 1.1, 26, x + (i % 2 ? 8 : -8), 40); g.stroke(); } buraco(() => { disco(-9, -14, 5); disco(9, -14, 5); }); }
    g.restore();
  }
  function estrela(g, x, y, R, r){ g.beginPath(); for (let i = 0; i < 10; i++){ const a = -PI / 2 + i * PI / 5, k = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); g.fill(); }
  function pintaBandeira(g, w, h, b){
    g.fillStyle = b.fundo; g.fillRect(0, 0, w, h);
    if (b.listra){ g.fillStyle = b.listra; g.fillRect(0, h * .78, w, h * .1); g.fillRect(0, h * .12, w, h * .1); }
    g.save(); g.translate(w / 2, h / 2); const s = Math.min(w, h) / 100 * .82; g.scale(s, s); simbolo(g, b.desenho, b.cor, b.fundo); g.restore();
  }
  function bandeiraPropria(b){
    const c = document.createElement('canvas'); c.width = 128; c.height = 80; pintaBandeira(c.getContext('2d'), 128, 80, b);
    return new T.MeshLambertMaterial({map: new T.CanvasTexture(c), side: T.DoubleSide});
  }
  const BAND = {};
  const matBand = b => { if (typeof b !== 'object') return BAND[b] || (BAND[b] = bandeira(b)); const k = [b.desenho, b.fundo, b.cor, b.listra].join(); return BAND[k] || (BAND[k] = bandeiraPropria(b)); };
  /* máscara de um símbolo para pintar a vela, amostrada em grade */
  const MASC = {};
  function mascara(tipo){
    if (MASC[tipo]) return MASC[tipo];
    const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d');
    g.translate(24, 24); g.scale(.36, .36); simbolo(g, tipo, '#000', null);
    const d = g.getImageData(0, 0, 48, 48).data; return (MASC[tipo] = (u, v) => d[(Math.min(47, Math.floor(v * 48)) * 48 + Math.min(47, Math.floor(u * 48))) * 4 + 3] > 110);
  }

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
    const N = NAVIOS[tipo], E = typeof estilo === 'object' ? estilo : ESTILO[estilo], {L, B, D, alt} = N, m = new Malha(), luzM = new Malha(), S = 12, sec = [];
    const deck = alt * .7, corte = u => { const w = larg(u) * B / 2, top = alt + Math.pow(Math.abs(u - .45) / .55, 2) * alt * .7, fu = -D * (u > .82 ? mist(1, .25, (u - .82) / .18) : 1); return {z: -L / 2 + u * L, w, top, fu, pts: [[w, top], [w * .97, 0], [w * .74, fu * .62], [0, fu]]}; };
    for (let i = 0; i <= S; i++) sec.push(corte(i / S));
    /* contorno do casco: barriga cheia embaixo da borda e quilha fina */
    const perfil = (q, v) => { const y = mist(q.top, q.fu, v), k = v < .5 ? 1 + Math.sin(v * 2 * PI) * .055 : Math.pow(Math.max(0, 1 - (v - .5) * 2), .55); return [q.w * k, y]; }, NU = leve ? 16 : 30, NV = leve ? 7 : 12;
    for (const s of [1, -1]) m.grade(NU, NV, (u, v) => { const q = corte(u), p = perfil(q, v); return [p[0] * s, p[1], q.z]; }, (u, v) => { const q = corte(u), y = mist(q.top, q.fu, v); return y > q.top * .52 ? E.alto : y > -.12 ? E.casco : E.fundo; }, s > 0);
    m.grade(NU, 2, (u, v) => { const q = corte(u); return [mist(-1, 1, v) * q.w * .97, deck, q.z]; }, E.conves);
    m.grade(1, NV, (u, v) => { const p = perfil(sec[0], v); return [p[0] * (u * 2 - 1), p[1], sec[0].z]; }, (u, v) => v < .3 ? E.alto : v < .62 ? E.casco : E.fundo);
    for (const s of [1, -1]) for (let i = 0; i < NU; i++){ const a = corte(i / NU), b = corte((i + 1) / NU); m.corda([a.w * s, a.top + .03, a.z], [b.w * s, b.top + .03, b.z], .05 + L * .003, E.casco, 5); if (tipo !== 'bote') m.corda([a.w * s * 1.02, a.top - .36, a.z], [b.w * s * 1.02, b.top - .36, b.z], .1, E.faixa, 5).corda([a.w * s * 1.055, a.top * .5, a.z], [b.w * s * 1.055, b.top * .5, b.z], .06, E.faixa, 5); }
    const s0 = sec[0];
    if (tipo !== 'bote'){
      const cz = -L / 2 + L * .12, cl = L * .22;
      m.caixa(0, s0.top + alt * .35, cz, B * .82, alt * .9, cl, E.alto).caixa(0, s0.top + alt * .82, cz, B * .86, .14, cl + .2, E.casco);
      for (const k of [-1, 0, 1]){ m.caixa(k * B * .22, s0.top + alt * .35, -L / 2 + .02, B * .15, alt * .45, .1, E.faixa); luzM.caixa(k * B * .22, s0.top + alt * .35, -L / 2 - .02, B * .1, alt * .32, .1, '#e08a2a'); } for (const k of [-1, 1]) m.corda([k * B * .43, s0.top + alt * 1.25, cz - cl / 2], [k * B * .43, s0.top + alt * 1.25, cz + cl / 2], .07, E.faixa, 5).corda([k * B * .43, s0.top + alt * .8, cz + cl / 2], [k * B * .43, s0.top + alt * 1.25, cz + cl / 2], .07, E.faixa, 5).corda([k * B * .43, s0.top + alt * .8, cz - cl / 2], [k * B * .43, s0.top + alt * 1.25, cz - cl / 2], .07, E.faixa, 5); m.corda([-B * .43, s0.top + alt * 1.25, cz - cl / 2], [B * .43, s0.top + alt * 1.25, cz - cl / 2], .07, E.faixa, 5).caixa(0, deck + .32, L * .06, B * .3, .3, L * .1, E.casco).caixa(0, deck + .5, L * .06, B * .26, .06, L * .085, '#2a1c12');
      m.cil(0, alt * 1.3, L / 2 + L * .06, .12, .2, L * .3, E.casco, 5, {rx: PI / 2 - .35});
    } else { m.caixa(0, deck + .15, -L * .15, B * .7, .12, .5, E.conves).caixa(0, deck + .15, L * .1, B * .6, .12, .5, E.conves); for (const s of [1, -1]) m.cil(s * B * .75, deck + .1, 0, .06, .06, 3.2, '#8a6a44', 4, {rz: s * 1.2, rx: .2}); }
    const canhoes = [], n = N.canhoes / 2;
    for (let i = 0; i < n; i++){
      const z = n === 1 ? 0 : -L * .22 + i / (n - 1) * L * .46, u = (z + L / 2) / L, w = larg(u) * B / 2, y = deck + .55;
      for (const s of [1, -1]){ m.cil(s * (w + .15), y, z, .17, .25, 1.15, E.canhao || '#1a1a1e', 10, {rz: -s * PI / 2}).caixa(s * w * 1.03, y, z, .1, .85, .85, E.faixa).caixa(s * w * 1.05, y, z, .1, .64, .64, '#120c08'); canhoes.push({x: s * (w + .5), y, z, s}); }
    }
    /* carranca na proa */
    const sc = Math.max(.55, L / 13), fz = L / 2 + .2 * sc, fy = alt * 1.05;
    if (E.carranca === 'sereia'){
      m.cone(0, fy, fz, .34 * sc, 1.5 * sc, '#d8a84a', 6, {rx: -2.1}).bola(0, fy + .7 * sc, fz + .8 * sc, .27 * sc, '#e8c070', {det: 1});
      m.cone(0, fy + .62 * sc, fz + .62 * sc, .24 * sc, .7 * sc, '#b8542a', 5, {rx: -2.4}).caixa(0, fy - .4 * sc, fz - .66 * sc, .9 * sc, .08 * sc, .4 * sc, '#d8a84a', {rx: .5});
    } else if (E.carranca === 'dragao'){
      m.cone(0, fy + .2 * sc, fz + .1 * sc, .32 * sc, 1.8 * sc, '#3a8a4a', 6, {rx: .9}).caixa(0, fy + .86 * sc, fz + .95 * sc, .46 * sc, .4 * sc, .8 * sc, '#3a8a4a', {rx: -.3});
      m.caixa(0, fy + .62 * sc, fz + 1.1 * sc, .38 * sc, .12 * sc, .7 * sc, '#2e6e3a', {rx: -.05});
      for (const s of [1, -1]){ m.bola(s * .2 * sc, fy + .95 * sc, fz + 1.15 * sc, .07 * sc, '#ff4a2a', {det: 0}).cone(s * .15 * sc, fy + 1.15 * sc, fz + .72 * sc, .06 * sc, .45 * sc, '#e8dcc0', 4, {rx: -.9}); }
    } else if (E.carranca === 'aguia'){
      m.bola(0, fy + .3 * sc, fz + .3 * sc, .42 * sc, '#c8902a', {det: 0, sy: 1.2}).bola(0, fy + .82 * sc, fz + .6 * sc, .24 * sc, '#f2ece0', {det: 1}).cone(0, fy + .78 * sc, fz + .92 * sc, .08 * sc, .32 * sc, '#ffd23f', 4, {rx: PI / 2 + .3});
      for (const s of [1, -1]) m.caixa(s * .62 * sc, fy + .6 * sc, fz + .1 * sc, .08 * sc, .5 * sc, 1.3 * sc, '#b8802a', {rz: s * .7, rx: -.3});
    }
    /* lanternas de popa (acesas de noite) */
    if (E.lanterna){
      const ls = Math.max(.8, L / 15), pts = tipo === 'bote' ? [[0, deck + .1, L * .36]] : [[B * .34, s0.top + alt * .89, -L / 2 + .35], [-B * .34, s0.top + alt * .89, -L / 2 + .35]];
      for (const [x, y, z] of pts){ m.cil(x, y + .5 * ls, z, .05 * ls, .05 * ls, 1 * ls, '#2a1e16', 4).cone(x, y + 1.42 * ls, z, .26 * ls, .2 * ls, '#2a1e16', 4); luzM.caixa(x, y + 1.15 * ls, z, .36 * ls, .44 * ls, .36 * ls, '#ffd27a'); }
    }
    const g = new T.Group(), c = new T.Group(); g.add(c); g.rotation.order = 'YXZ';
    const casco = m.mesh(mats.mad); c.add(casco); if (luzM.p.length) c.add(luzM.mesh(mats.luz));
    const emb = E.emblema && E.emblema !== 'nenhum' ? mascara(E.emblema) : null, velaEsc = new T.Color(E.vela).multiplyScalar(.93).getStyle();
    const velas = [], hm = tipo === 'bote' ? 4.2 : L * .78, mast = new Malha();
    N.mastros.forEach((f, k) => {
      const z = f * L, h = hm * (k === 0 && N.mastros.length > 1 ? 1 : k === 1 ? 1.08 : .92);
      mast.cil(0, deck + h / 2, z, .12 + L * .005, .2 + L * .009, h, '#6a4628', 9);
      if (tipo !== 'bote'){ mast.cil(0, deck + h * .99, z, .75, .5, .55, '#5a3a20', 10); for (const s of [1, -1]){ const pe = [-1, 0, 1].map(q => { const u = lim((z + q * L * .045) / L + .47, .03, .97), t = corte(u); return [t.w * s, t.top, t.z]; }), al = [0, deck + h * .9, z]; for (const q of pe) mast.corda(q, al, .035, '#2a2018'); if (!leve) for (let e = 1; e < 8; e++){ const v = e / 9, P = q => q.map((n, i) => mist(n, al[i], v)); mast.corda(P(pe[0]), P(pe[2]), .022, '#2a2018', 3); } } }
      const vg = new T.Group(); vg.position.set(0, deck + h * .95, z); c.add(vg);
      const vm = new Malha(), W = tipo === 'bote' ? 2.6 : B * 1.55, H = h * .75, cols = emb ? 18 : leve ? 6 : 12, rows = emb ? 16 : leve ? 5 : 10;
      vm.grade(rows, cols, (a, b) => { const lg = W * mist(.86, 1.04, a), x = (b - .5) * lg, y = -a * H + Math.sin(b * PI) * a * a * H * .07, curva = Math.pow(Math.sin(b * PI), .8) * Math.sin(a * PI * .86 + .22) * W * .24; return [x, y, curva]; }, (a, b) => emb && emb(b, a) ? E.emblemaCor : (Math.floor(b * 6) + Math.floor(a * 4)) % 2 ? E.vela : velaEsc);
      mast.cil(0, deck + h * .95, z, .09, .09, W + .6, '#6a4628', 7, {rz: PI / 2});
      const vela = vm.mesh(mats.vela); vg.add(vela); velas.push(vg);
      if (k === 0 || N.mastros.length === 1){ const bd = new T.Mesh(new T.PlaneGeometry(2.8, 1.75, 6, 1), matBand(bandTipo || estilo)); bd.position.set(0, deck + h + .9, z - 1.25); bd.rotation.y = PI / 2; c.add(bd); g.userData.band = bd; }
    });
    c.add(mast.mesh(mats.mad));
    g.userData = Object.assign(g.userData, {velas, canhoes, L, B, deck, c});
    return g;
  }

  /* pirata a pé */
  function boneco(o = {}){
    const g = new T.Group(), c = new T.Group(); g.add(c);
    const f = {pele: o.pele || '#d8a47c', roupa: o.roupa || '#a02a22', casaco: 1, calca: '#3a322c', camisa: '#f2ead8', faixa: '#ffd23f', cabelo: '#2a1a10', barba: '#2a1a10', tapa: 1, tricornio: '#1e1a1c', gola: '#f2ead8'}; delete f.casaco; delete f.faixa; const G = V.gente, poe = (g, x, y) => { const k = new T.Mesh(g, V.matGente); k.castShadow = k.receiveShadow = !leve; k.position.set(x, y, 0); c.add(k); return k; };
    poe(G.tronco(f), 0, .82); poe(G.cabeca(f), 0, 1.52); const bg = G.braco(f), pg = G.perna(f), be = poe(bg, .355, 1.42), bd = poe(bg, -.355, 1.42), pe = poe(pg, .13, .84), pd = poe(pg, -.13, .84);
    return {g, c, be, bd, pe, pd, f: 0};
  }

  /* objetos */
  const geos = {
    caixa: new Malha().caixa(0, .2, 0, 1.6, 1.2, 1.6, '#8a6236').caixa(0, .82, 0, 1.7, .08, 1.7, '#5a3a22').caixa(0, .2, .81, 1.62, .16, .02, '#5a3a22').geo(),
    barril: new Malha().cil(0, .1, 0, .7, .7, 1.7, '#7a5230', 9, {rx: PI / 2}).cil(0, .1, .55, .73, .73, .12, '#3a3a3e', 9, {rx: PI / 2}).cil(0, .1, -.55, .73, .73, .12, '#3a3a3e', 9, {rx: PI / 2}).geo(),
    garrafa: new Malha().cil(0, .1, 0, .28, .28, .9, '#7ad8a8', 7, {rx: PI / 2 - .4}).cil(0, .36, .55, .12, .14, .4, '#7ad8a8', 6, {rx: PI / 2 - .4}).cil(0, .45, .76, .1, .1, .14, '#8a6236', 6, {rx: PI / 2 - .4}).caixa(0, .14, 0, .14, .3, .5, '#f2e8c8', {rx: -.4}).geo(),
    bau: new Malha().caixa(0, .4, 0, 1.6, .8, 1, '#6a4422').cil(0, .8, 0, .5, .5, 1.6, '#7a5230', 8, {rz: PI / 2, sz: 2, sy: .7}).caixa(0, .4, 0, 1.64, .14, 1.04, '#ffd23f').caixa(0, .55, .52, .22, .28, .06, '#ffd23f').geo(),
    xis: new Malha().caixa(0, .05, 0, 4.2, .12, .7, '#c8322e', {ry: PI / 4}).caixa(0, .05, 0, 4.2, .12, .7, '#c8322e', {ry: -PI / 4}).geo(),
    bala: new T.IcosahedronGeometry(.34, 2),
  };
  const matBala = new T.MeshLambertMaterial({color: '#18181c'});

  return {grupo, M, LADO, ILHAS, larg, ilha, altura, ilhaEm, onda, passoAgua, agua, aguaMat, longe, capim, NAVIOS, navioModelo, boneco, geos, matBala, mats, Malha, arvores, poeArvore, lim, mist, suave, matBand,
    simbolo, pintaBandeira, NAUFRAGIOS, RELIQ};
}
