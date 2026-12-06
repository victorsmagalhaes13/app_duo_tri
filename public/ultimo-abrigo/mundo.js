/* Último Abrigo — mundo: chão, estradas, a Vila Serena, prédios, árvores, carros, colisão e os modelos 3D.
   Tudo sai de uma semente fixa: os ids dos pontos de saque são os mesmos em qualquer aparelho. */
function criaMundo(T, leve){
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const lim = (v, a, b) => v < a ? a : v > b ? b : v, mist = (a, b, k) => a + (b - a) * k;
  const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function semente(s){ let a = s >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const R = semente(1206), rnd = (a, b) => a + R() * (b - a), ri = n => Math.floor(R() * n), pega = a => a[ri(a.length)];
  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };

  const mats = {
    cor: new T.MeshPhongMaterial({vertexColors: true, side: T.DoubleSide, shininess: 4, specular: 0x0c0c0c}),
    luz: new T.MeshBasicMaterial({vertexColors: true}),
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

  const grupo = new T.Group(), M = 520, LADO = M * 2;
  const BASE = {x: -40, z: 110, r: 40};
  /* lugares fixos das instalações da base (relativos ao centro); r = para onde a frente aponta */
  const SLOTS = {
    abrigo: {x: 0, z: 0, r: 2, w: 10, d: 8},
    bancada: {x: -15, z: -4, r: 1, w: 3.4, d: 1.6},
    horta: {x: 15, z: 9, r: 3, w: 7, d: 7, livre: true},
    coletor: {x: 15, z: -6, r: 3, w: 2.6, d: 2.6},
    enfermaria: {x: -15, z: 9, r: 1, w: 4.4, d: 4.4},
    radio: {x: 7, z: 13, r: 0, w: 1.6, d: 1.6},
  };

  /* pedaços do cenário estático, juntos por região para poucas chamadas de desenho */
  const PED = 130, pedacos = new Map();
  const malhaEm = (x, z) => { const k = Math.floor((x + M + 200) / PED) * 100 + Math.floor((z + M + 200) / PED); let m = pedacos.get(k); if (!m) pedacos.set(k, m = new Malha()); return m; };
  /* desenha em coordenadas locais de uma construção girada em r quartos de volta */
  function local(x, z, r, y0 = 0, m){
    const a = r * PI / 2, c = Math.cos(a), s = Math.sin(a); m = m || malhaEm(x, z);
    const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], V = q => { const w = P(q[0], q[2]); return [w[0], q[1] + y0, w[1]]; };
    const op = o => Object.assign({}, o, {ry: a + ((o && o.ry) || 0)});
    const L = {
      m, P, a,
      caixa(lx, y, lz, w, h, d, cor, o){ const p = P(lx, lz); m.caixa(p[0], y + y0, p[1], w, h, d, cor, op(o)); return L; },
      cil(lx, y, lz, r1, r2, h, cor, seg, o){ const p = P(lx, lz); m.cil(p[0], y + y0, p[1], r1, r2, h, cor, seg, op(o)); return L; },
      cone(lx, y, lz, rr, h, cor, seg, o){ const p = P(lx, lz); m.cone(p[0], y + y0, p[1], rr, h, cor, seg, op(o)); return L; },
      bola(lx, y, lz, rr, cor, o){ const p = P(lx, lz); m.bola(p[0], y + y0, p[1], rr, cor, op(o)); return L; },
      tri(A, B, C, cor){ m.tri(V(A), V(B), V(C), cor); return L; },
      quad(A, B, C, D, cor){ m.quad(V(A), V(B), V(C), V(D), cor); return L; },
    };
    return L;
  }

  /* ---------- colisão: caixas alinhadas e círculos numa grade ---------- */
  const CEL = 16, grade = new Map(); let carimbo = 0;
  const ck = (i, j) => (i + 80) * 512 + (j + 80);
  function registra(s){
    s.cel = [];
    for (let i = Math.floor(s.x0 / CEL); i <= Math.floor(s.x1 / CEL); i++) for (let j = Math.floor(s.z0 / CEL); j <= Math.floor(s.z1 / CEL); j++){
      const k = ck(i, j); let a = grade.get(k); if (!a) grade.set(k, a = []); a.push(s); s.cel.push(k);
    }
    return s;
  }
  function solido(x0, z0, x1, z1, h, tipo, ref){ return registra({x0, z0, x1, z1, h, tipo, ref}); }
  function caixaRot(x, z, w, d, r, h, tipo, ref){ const imp = Math.round(r) % 2 !== 0, hw = (imp ? d : w) / 2, hd = (imp ? w : d) / 2; return solido(x - hw, z - hd, x + hw, z + hd, h, tipo, ref); }
  function circulo(x, z, r, h, tipo, ref){ return registra({c: true, x, z, r, x0: x - r, z0: z - r, x1: x + r, z1: z + r, h, tipo, ref}); }
  function tira(s){ for (const k of s.cel || []){ const a = grade.get(k), i = a ? a.indexOf(s) : -1; if (i >= 0) a.splice(i, 1); } s.cel = []; }
  function consulta(x0, z0, x1, z1, fn){
    const st = ++carimbo;
    for (let i = Math.floor(x0 / CEL); i <= Math.floor(x1 / CEL); i++) for (let j = Math.floor(z0 / CEL); j <= Math.floor(z1 / CEL); j++){
      const a = grade.get(ck(i, j)); if (!a) continue;
      for (const s of a){ if (s.st === st) continue; s.st = st; fn(s); }
    }
  }
  function livre(x0, z0, x1, z1, folga, filtro){
    let ok = true; const f = folga || 0;
    consulta(x0 - f, z0 - f, x1 + f, z1 + f, s => { if (ok && (!filtro || filtro(s)) && s.x1 > x0 - f && s.x0 < x1 + f && s.z1 > z0 - f && s.z0 < z1 + f) ok = false; });
    return ok;
  }
  /* empurra um círculo para fora dos sólidos; devolve o último sólido tocado */
  function empurra(o, r, filtro){
    let bate = null;
    consulta(o.x - r, o.z - r, o.x + r, o.z + r, s => {
      if (filtro && !filtro(s)) return;
      if (s.c){ const dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz), m = r + s.r; if (d < m && d > 1e-4){ o.x += dx / d * (m - d); o.z += dz / d * (m - d); bate = s; } return; }
      const cx = lim(o.x, s.x0, s.x1), cz = lim(o.z, s.z0, s.z1), dx = o.x - cx, dz = o.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) return;
      if (d2 > 1e-8){ const d = Math.sqrt(d2), k = (r - d) / d; o.x += dx * k; o.z += dz * k; }
      else {
        const e = [o.x - s.x0, s.x1 - o.x, o.z - s.z0, s.z1 - o.z], m = Math.min(e[0], e[1], e[2], e[3]);
        if (m === e[0]) o.x = s.x0 - r; else if (m === e[1]) o.x = s.x1 + r; else if (m === e[2]) o.z = s.z0 - r; else o.z = s.z1 + r;
      }
      bate = s;
    });
    return bate;
  }
  /* raio contra os sólidos (cada um vai do chão até s.h); devolve a distância do primeiro impacto */
  function raio(ox, oy, oz, dx, dy, dz, max, filtro){
    let best = max; const x1 = ox + dx * max, z1 = oz + dz * max;
    consulta(Math.min(ox, x1), Math.min(oz, z1), Math.max(ox, x1), Math.max(oz, z1), s => {
      if (filtro && !filtro(s)) return;
      let t0 = 0, t1 = best;
      const eixo = (o, d, a, b) => { if (Math.abs(d) < 1e-9){ if (o < a || o > b) t1 = -1; return; } let u = (a - o) / d, v = (b - o) / d; if (u > v){ const q = u; u = v; v = q; } if (u > t0) t0 = u; if (v < t1) t1 = v; };
      eixo(ox, dx, s.x0, s.x1); eixo(oy, dy, 0, s.h); eixo(oz, dz, s.z0, s.z1);
      if (t1 >= t0 && t0 < best) best = t0;
    });
    return best;
  }

  /* ---------- zonas e estradas ---------- */
  const ZONAS = [
    {id: 'base', nome: 'Sítio Esperança', sub: 'Seu abrigo', x: BASE.x, z: BASE.z, r: 62, dens: 0},
    {id: 'vila', nome: 'Vila Serena', sub: 'Hospital, mercado, farmácia e delegacia', x: 255, z: -275, r: 190, dens: 1.5},
    {id: 'ferro', nome: 'Ferro-Velho', sub: 'Sucata e peças aos montes', x: -330, z: -22, r: 80, dens: 1.1},
    {id: 'mata', nome: 'Mata Fechada', sub: 'Madeira e cabanas de caça', x: -320, z: -330, r: 175, dens: .6},
    {id: 'fazendas', nome: 'Fazendas do Sul', sub: 'Celeiros, silos e roças secas', x: -270, z: 340, r: 170, dens: .8},
    {id: 'quartel', nome: 'Base Militar', sub: 'Munição, armas e muitos mortos', x: 340, z: 322, r: 110, dens: 2.1},
    {id: 'posto', nome: 'Posto da Rodovia', sub: 'Loja de conveniência', x: 165, z: 56, r: 45, dens: 1.1},
  ];
  const zonaEm = (x, z) => { for (const q of ZONAS) if (Math.hypot(x - q.x, z - q.z) < q.r) return q; return null; };
  const VX = [130, 180, 230, 280, 330, 380], VZ = [-400, -350, -300, -250, -200, -150];
  const ESTRADAS = [
    [-M, 40, M, 40, 10], [130, -M, 130, M, 9], [BASE.x, 40, BASE.x, BASE.z - 15, 6],
    [330, 40, 330, 268, 7], [-260, 40, -260, 300, 6], [-300, -268, -300, 40, 5], [-330, 24, -330, 40, 6],
  ];
  for (const x of VX) if (x !== 130) ESTRADAS.push([x, -404, x, -146, 8]);
  for (const z of VZ) ESTRADAS.push([126, z, 384, z, 8]);
  const naEstrada = (x, z, f = 0) => ESTRADAS.some(([x0, z0, x1, z1, w]) => x > Math.min(x0, x1) - w / 2 - f && x < Math.max(x0, x1) + w / 2 + f && z > Math.min(z0, z1) - w / 2 - f && z < Math.max(z0, z1) + w / 2 + f);

  /* ---------- chão ---------- */
  function corChao(x, z){
    const n = Math.sin(x * .031 + Math.cos(z * .027) * 2.2) * Math.cos(z * .034 - x * .013) + Math.sin(x * .11 + z * .07) * .25;
    if (Math.abs(x) > M || Math.abs(z) > M) return n > 0 ? '#3e5530' : '#3a4e2c';
    if (Math.hypot(x + 320, z + 330) < 175) return n > .2 ? '#3f5a30' : n < -.3 ? '#4a4a30' : '#435e33';
    return n > .5 ? '#7d7a4c' : n > .15 ? '#68743f' : n < -.5 ? '#4c6638' : '#5a7040';
  }
  (() => {
    const tam = LADO + 400, seg = leve ? 96 : 140, g = new T.PlaneGeometry(tam, tam, seg, seg); g.rotateX(-PI / 2);
    const n = g.toNonIndexed(); g.dispose();
    const p = n.attributes.position.array, cores = new Float32Array(p.length), c = new T.Color();
    for (let i = 0; i < p.length; i += 9){
      const x = (p[i] + p[i + 3] + p[i + 6]) / 3, z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
      c.set(corChao(x, z)); const v = .94 + hash(x, z) * .1;
      for (let j = 0; j < 3; j++){ cores[i + j * 3] = c.r * v; cores[i + j * 3 + 1] = c.g * v; cores[i + j * 3 + 2] = c.b * v; }
    }
    n.setAttribute('color', new T.BufferAttribute(cores, 3)); n.computeVertexNormals();
    grupo.add(new T.Mesh(n, mats.cor));
  })();
  const AREAS = [];
  function chapa(x0, z0, x1, z1, y, cor, mapa){ malhaEm((x0 + x1) / 2, (z0 + z1) / 2).quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], cor); if (mapa) AREAS.push({x0, z0, x1, z1, cor}); }
  for (const [x0, z0, x1, z1, w] of ESTRADAS){
    const a = Math.min(x0, x1) - w / 2, b = Math.max(x0, x1) + w / 2, c = Math.min(z0, z1) - w / 2, d = Math.max(z0, z1) + w / 2;
    chapa(a, c, b, d, .03, w >= 8 ? '#3a3c40' : '#4a463e');
    if (w >= 8){
      const longo = b - a > d - c, L = longo ? b - a : d - c;
      for (let s = 4; s < L - 4; s += 9){ if (hash(s, a + c) < .25) continue; if (longo) chapa(a + s, (c + d) / 2 - .12, a + s + 3.5, (c + d) / 2 + .12, .045, '#a8984e'); else chapa((a + b) / 2 - .12, c + s, (a + b) / 2 + .12, c + s + 3.5, .045, '#a8984e'); }
      for (let k = 0; k < L / 30; k++){ const u = rnd(0, L - 3), v = rnd(-w / 2 + 1, w / 2 - 2), s2 = rnd(1, 2.5); if (longo) chapa(a + u, (c + d) / 2 + v, a + u + s2, (c + d) / 2 + v + rnd(.3, 1.2), .04, '#2a2c2e'); else chapa((a + b) / 2 + v, c + u, (a + b) / 2 + v + rnd(.3, 1.2), c + u + s2, .04, '#2a2c2e'); }
    }
  }

  /* ---------- prédios ---------- */
  const PAREDES = ['#b8a88a', '#a8b4b8', '#c8b49a', '#9aa88a', '#c4a4a0', '#a89a80', '#b4b4a8', '#d0c0a0', '#a0a8b8'];
  const TELHAS = ['#7a3a2e', '#5a4a44', '#6a3428', '#4a4e56', '#7a5a3a'];
  /* tab: [item, mín, máx, chance] — "arma:x" é uma arma */
  const TIPOS = {
    casa: {nome: 'Casa', seg: 2, tab: [['comida', 1, 3, .8], ['agua', 1, 2, .7], ['pano', 1, 2, .6], ['madeira', 1, 3, .5], ['remedio', 1, 1, .25], ['municao', 3, 8, .14], ['pecas', 1, 1, .2]]},
    mercado: {nome: 'Mercado', seg: 3, tab: [['comida', 4, 8, 1], ['agua', 4, 7, 1], ['pano', 1, 3, .5], ['remedio', 1, 1, .3]]},
    farmacia: {nome: 'Farmácia', seg: 2.5, tab: [['remedio', 2, 4, 1], ['agua', 1, 3, .7], ['pano', 1, 2, .5]]},
    hospital: {nome: 'Hospital', seg: 3, tab: [['remedio', 2, 4, 1], ['pano', 2, 3, .8], ['pecas', 1, 2, .5], ['agua', 1, 2, .5]]},
    delegacia: {nome: 'Delegacia', seg: 3, tab: [['municao', 12, 24, 1], ['sucata', 1, 3, .6], ['arma:pistola', 1, 1, .55], ['arma:espingarda', 1, 1, .2], ['remedio', 1, 1, .3]]},
    escola: {nome: 'Escola', seg: 2.5, tab: [['comida', 2, 4, .9], ['agua', 1, 3, .8], ['pano', 1, 3, .7], ['pecas', 1, 2, .5], ['madeira', 1, 3, .6]]},
    igreja: {nome: 'Igreja', seg: 2.5, tab: [['comida', 1, 3, .7], ['agua', 2, 4, .8], ['pano', 2, 4, .8], ['madeira', 2, 4, .6]]},
    loja: {nome: 'Loja de ferragens', seg: 2.5, tab: [['sucata', 2, 5, 1], ['pecas', 1, 3, .8], ['madeira', 2, 4, .6], ['arma:facao', 1, 1, .2], ['arma:machado', 1, 1, .12]]},
    posto: {nome: 'Loja de conveniência', seg: 2.5, tab: [['comida', 2, 5, 1], ['agua', 2, 5, 1], ['pecas', 1, 2, .5], ['sucata', 1, 2, .5]]},
    galpao: {nome: 'Galpão', seg: 3, tab: [['sucata', 3, 6, 1], ['pecas', 1, 3, .8], ['madeira', 1, 3, .4], ['arma:facao', 1, 1, .1]]},
    celeiro: {nome: 'Celeiro', seg: 2.5, tab: [['madeira', 3, 6, 1], ['comida', 1, 4, .8], ['agua', 1, 2, .5], ['arma:machado', 1, 1, .12]]},
    cabana: {nome: 'Cabana de caça', seg: 2, tab: [['madeira', 2, 4, 1], ['comida', 1, 2, .6], ['municao', 4, 10, .45], ['arma:espingarda', 1, 1, .1]]},
    quartel: {nome: 'Alojamento militar', seg: 3, tab: [['municao', 15, 30, 1], ['remedio', 1, 2, .7], ['comida', 2, 3, .7], ['arma:rifle', 1, 1, .25], ['arma:espingarda', 1, 1, .25], ['pecas', 1, 3, .5]]},
    carro: {nome: 'Carro abandonado', seg: 1.4, tab: [['sucata', 1, 3, .9], ['pecas', 1, 1, .45], ['comida', 1, 1, .3], ['agua', 1, 1, .3], ['municao', 2, 6, .1]]},
    sucata: {nome: 'Monte de sucata', seg: 1.6, tab: [['sucata', 2, 5, 1], ['pecas', 1, 2, .45]]},
    caixa: {nome: 'Caixa militar', seg: 2, tab: [['municao', 15, 35, 1], ['remedio', 1, 2, .5], ['pecas', 2, 4, .6], ['arma:rifle', 1, 1, .2], ['arma:espingarda', 1, 1, .15]]},
  };
  const DIM = {
    casa: () => ({w: rnd(8, 10), d: rnd(7, 9), h: 3.2, teto: 'duas', parede: pega(PAREDES), telha: pega(TELHAS)}),
    mercado: () => ({w: 20, d: 14, h: 5, teto: 'reta', parede: '#c8c0b0', placa: '#c83a2a', larga: true}),
    farmacia: () => ({w: 10, d: 10, h: 4.2, teto: 'reta', parede: '#e0e4dc', placa: '#2a9a4a', cruz: '#2ac85a'}),
    hospital: () => ({w: 30, d: 18, h: 8.6, teto: 'reta', parede: '#e8e8e0', placa: '#c83a2a', cruz: '#e03a2a', andares: 2, larga: true}),
    delegacia: () => ({w: 16, d: 12, h: 4.6, teto: 'reta', parede: '#8a9ab0', placa: '#2a4a8a'}),
    escola: () => ({w: 24, d: 12, h: 4.6, teto: 'duas', parede: '#e0c890', telha: '#8a4a2e'}),
    igreja: () => ({w: 10, d: 18, h: 7, teto: 'duas', parede: '#ece4d4', telha: '#5a4a44', torre: true}),
    loja: () => ({w: 12, d: 10, h: 4.2, teto: 'reta', parede: '#b0a090', placa: '#e8a02a'}),
    posto: () => ({w: 10, d: 8, h: 3.8, teto: 'reta', parede: '#e8e4dc', placa: '#2a6ac8'}),
    galpao: () => ({w: 16, d: 12, h: 6, teto: 'duas', parede: '#7a8088', telha: '#5a6068', baixo: true, larga: true}),
    celeiro: () => ({w: 12, d: 16, h: 6, teto: 'duas', parede: '#9a3a2a', telha: '#4a3a34', larga: true}),
    cabana: () => ({w: 6, d: 6, h: 2.8, teto: 'duas', parede: '#7a5a3a', telha: '#4a3a2a'}),
    quartel: () => ({w: 20, d: 8, h: 3.6, teto: 'duas', parede: '#5a6a44', telha: '#3a4430', baixo: true}),
  };
  function telhado(L, w, d, h, rh, cor, parede){
    const a = w / 2 + .35, b = d / 2 + .35;
    if (w >= d){
      L.quad([-a, h, b], [a, h, b], [a, h + rh, 0], [-a, h + rh, 0], cor).quad([-a, h, -b], [a, h, -b], [a, h + rh, 0], [-a, h + rh, 0], cor);
      L.tri([-w / 2, h, d / 2], [-w / 2, h, -d / 2], [-w / 2, h + rh, 0], parede).tri([w / 2, h, d / 2], [w / 2, h, -d / 2], [w / 2, h + rh, 0], parede);
    } else {
      L.quad([a, h, -b], [a, h, b], [0, h + rh, b], [0, h + rh, -b], cor).quad([-a, h, -b], [-a, h, b], [0, h + rh, b], [0, h + rh, -b], cor);
      L.tri([-w / 2, h, d / 2], [w / 2, h, d / 2], [0, h + rh, d / 2], parede).tri([-w / 2, h, -d / 2], [w / 2, h, -d / 2], [0, h + rh, -d / 2], parede);
    }
  }
  function janela(L, lx, y, lz, lado){
    const vid = R() < .4 ? '#2a3440' : '#1a1e24', tb = '#7a5a3a';
    if (!lado){ L.caixa(lx, y, lz + .04, 1.2, 1, .06, vid); if (R() < .55){ L.caixa(lx, y + .2, lz + .1, 1.4, .18, .05, tb, {rz: rnd(-.25, .25)}); L.caixa(lx, y - .2, lz + .1, 1.4, .18, .05, tb, {rz: rnd(-.25, .25)}); } }
    else { const s = Math.sign(lx); L.caixa(lx + s * .04, y, lz, .06, 1, 1.2, vid); if (R() < .55) L.caixa(lx + s * .1, y, lz, .05, .18, 1.4, tb, {rx: rnd(-.25, .25)}); }
  }
  const predios = [], pontos = [];
  function ponto(tipo, x, z, o = {}){ const P = TIPOS[tipo]; const p = {id: 'q' + pontos.length, tipo, nome: o.nome || P.nome, x, z, seg: P.seg, tab: P.tab, raio: o.raio || 2.3, predio: o.predio || null}; pontos.push(p); return p; }
  function predio(tipo, x, z, r){
    const D = DIM[tipo](), {w, d, h} = D, L = local(x, z, r), rh = D.teto === 'duas' ? Math.min(w, d) * (D.baixo ? .22 : .38) : 0;
    L.caixa(0, h / 2, 0, w, h, d, D.parede).caixa(0, .2, 0, w + .14, .4, d + .14, '#5a5650');
    if (D.teto === 'duas') telhado(L, w, d, h, rh, D.telha, D.parede);
    else {
      L.caixa(0, h + .1, 0, w + .3, .2, d + .3, '#4e4c48');
      L.caixa(0, h + .45, d / 2 + .05, w + .3, .5, .2, D.parede).caixa(0, h + .45, -d / 2 - .05, w + .3, .5, .2, D.parede).caixa(w / 2 + .05, h + .45, 0, .2, .5, d + .3, D.parede).caixa(-w / 2 - .05, h + .45, 0, .2, .5, d + .3, D.parede);
      if (R() < .7) L.caixa(rnd(-w / 4, w / 4), h + .65, rnd(-d / 4, d / 4), 1.4, .9, 1, '#9a9a94');
    }
    const pw = D.larga ? 3.2 : 1.3, ph = D.larga ? 3 : 2.25;
    L.caixa(0, ph / 2, d / 2 + .05, pw, ph, .1, R() < .35 ? '#141210' : '#3a2e24');
    const jy = [1.7, 5.4];
    for (let a = 0; a < (D.andares || 1); a++){
      const n = Math.floor((w - 2) / 3.2);
      for (let k = 0; k < n; k++){ const lx = -w / 2 + 1.6 + (k + .5) * (w - 3.2) / n; if (a === 0 && Math.abs(lx) < pw / 2 + .9) continue; janela(L, lx, jy[a], d / 2, 0); }
      const n2 = Math.floor((d - 2) / 3.2);
      for (let k = 0; k < n2; k++){ const lz = -d / 2 + 1.6 + (k + .5) * (d - 3.2) / n2; janela(L, w / 2, jy[a], lz, 1); janela(L, -w / 2, jy[a], lz, 1); }
    }
    const py = Math.min(h - .6, 3.4);
    if (D.placa) L.caixa(0, py, d / 2 + .2, Math.min(w * .6, 8), .8, .16, D.placa);
    if (D.cruz) L.caixa(w / 2 - 1.3, py, d / 2 + .25, .9, .28, .1, D.cruz).caixa(w / 2 - 1.3, py, d / 2 + .25, .28, .9, .1, D.cruz);
    if (D.torre){ const th = h + 6; L.caixa(0, th / 2, d / 2 - 1.6, 3.2, th, 3.2, D.parede).cone(0, th + 1.4, d / 2 - 1.6, 2.4, 2.8, D.telha, 4, {ry: PI / 4}).caixa(0, th + 3.3, d / 2 - 1.6, .12, 1.2, .12, '#3a3a3a').caixa(0, th + 3.5, d / 2 - 1.6, .7, .12, .12, '#3a3a3a').caixa(0, th - 2, d / 2 + .02, 1, 1.4, .06, '#1a1e24'); }
    for (let k = 0; k < 3; k++) if (R() < .5) L.caixa(rnd(-w / 3, w / 3), rnd(.6, 2.2), d / 2 + .06, rnd(.4, 1.1), rnd(.3, .8), .02, R() < .5 ? '#3a2a22' : '#4a1a16');
    const p = {id: 'p' + predios.length, tipo, nome: TIPOS[tipo].nome, x, z, w, d, r, hw: (r % 2 ? d : w) / 2, hd: (r % 2 ? w : d) / 2, cor: D.parede};
    const s = caixaRot(x, z, w, d, r, h + rh + (D.torre ? 6 : 0), 'predio', p);
    const [px, pz] = L.P(0, d / 2 + 1.6); p.porta = {x: px, z: pz}; p.lat = {x: Math.cos(L.a), z: -Math.sin(L.a)};
    predios.push(p); ponto(tipo, px, pz, {predio: p});
    if (D.larga || tipo === 'escola' || tipo === 'quartel'){ const [bx, bz] = L.P(0, -d / 2 - 1.6); ponto(tipo, bx, bz, {predio: p, nome: TIPOS[tipo].nome + ' (fundos)'}); }
    return p;
  }

  /* ---------- carros, cercas e entulho ---------- */
  const CORES_CARRO = ['#7a2a24', '#2a4a6a', '#c8c4b8', '#3a3a3e', '#8a7a3a', '#4a6a4a', '#6a6a70', '#5a3a5a', '#9a5a2a'];
  function carro(x, z, r, o = {}){
    const q = Math.round(r) % 2 !== 0, L = local(x, z, r, o.y || 0);
    if (o.cam){
      const c = '#4a5232'; L.caixa(0, .9, 2.2, 2.3, 1.4, 1.9, c).caixa(0, 1.5, 2.8, 2.1, .5, .3, '#1c2228').caixa(0, .55, -1, 2.4, .5, 4.4, '#2a2a2a').caixa(0, 1.7, -1.1, 2.4, 1.9, 4.2, '#5a6040');
      for (const zz of [2.2, -.2, -2.4]) for (const s of [-1, 1]) L.cil(s * 1.1, .48, zz, .48, .48, .32, '#1a1a1a', 8, {rz: PI / 2});
      caixaRot(x, z, 2.5, 6.6, Math.round(r), 2.8, 'carro');
      if (o.loot !== false){ const [px, pz] = L.P(2.2, -1); ponto('caixa', px, pz, {nome: 'Caminhão militar'}); }
      return;
    }
    const cor = o.queimado ? '#2a2826' : o.pol ? '#e8e8e8' : (o.cor || pega(CORES_CARRO)), vid = o.queimado ? '#141414' : '#1c2228';
    L.caixa(0, .62, 0, 1.85, .62, 4.3, cor).caixa(0, 1.2, -.2, 1.7, .36, 2.24, vid).caixa(0, 1.44, -.2, 1.62, .1, 2.1, cor).caixa(0, .62, 2.16, 1.6, .2, .04, '#2a2a2a');
    if (o.pol) L.caixa(0, .66, 0, 1.87, .22, 4.32, '#1a1a1a').caixa(0, 1.56, -.2, .9, .14, .26, '#2a5ae8').caixa(.3, 1.56, -.2, .3, .15, .27, '#e83a2a');
    if (!o.queimado) L.caixa(.6, .72, 2.16, .3, .14, .04, '#d8d0a0').caixa(-.6, .72, 2.16, .3, .14, .04, '#d8d0a0');
    for (const zz of [1.35, -1.35]) for (const s of [-1, 1]) L.cil(s * .9, .36, zz, .36, .36, .26, '#1a1a1a', 8, {rz: PI / 2});
    for (let k = 0; k < 3; k++) if (R() < .6) L.caixa(R() < .5 ? .93 : -.93, rnd(.45, .8), rnd(-1.8, 1.8), .02, rnd(.15, .35), rnd(.3, .9), '#6a4a2a');
    if (!o.y) caixaRot(x, z, 1.9, 4.3, Math.round(r), 1.5, 'carro');
    if (o.loot !== false && !o.y){ const [px, pz] = L.P(q ? 1.9 : 1.9, .3); ponto('carro', px, pz, {nome: o.pol ? 'Viatura' : o.queimado ? 'Carro queimado' : undefined}); }
  }
  const CERCAS = [];
  function cerca(x0, z0, x1, z1, tipo, vaos = []){
    const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, passo = tipo === 'metal' ? 2 : 3, ry = Math.atan2(dx, dz);
    CERCAS.push({x0, z0, x1, z1, tipo, vaos});
    for (let s = 0; s < L - .01; s += passo){
      const m = s + passo / 2; if (vaos.some(([a, b]) => m > a && m < b)) continue;
      const cx = x0 + dx * m, cz = z0 + dz * m, mm = malhaEm(cx, cz);
      if (tipo === 'metal') mm.caixa(cx, 1.2, cz, .08, 2.4 + rnd(-.25, .2), passo, pega(['#6a7078', '#7a6050', '#5a6068', '#8a6a4a']), {ry});
      else { mm.cil(cx - dx * passo / 2, 1.3, cz - dz * passo / 2, .05, .05, 2.6, '#6a6e74', 5); for (const y of [.5, 1.2, 1.9]) mm.caixa(cx, y, cz, .03, .03, passo, '#8a8e94', {ry}); mm.caixa(cx, 2.55, cz, .06, .06, passo, '#4a4e54', {ry}); }
      const hx = Math.abs(dx) * passo / 2 + .12, hz = Math.abs(dz) * passo / 2 + .12; solido(cx - hx, cz - hz, cx + hx, cz + hz, 2.4, 'cerca');
    }
  }
  function entulho(x, z){
    const m = malhaEm(x, z);
    for (let k = 0; k < 9; k++) m.caixa(x + rnd(-3, 3), rnd(.1, .7), z + rnd(-3, 3), rnd(.5, 1.6), rnd(.2, .8), rnd(.5, 1.6), pega(['#8a8478', '#6a645a', '#7a5a3a', '#5a5650']), {ry: rnd(0, PI), rx: rnd(-.3, .3)});
    m.caixa(x - 2.5, 1, z, .3, 2, 4, '#8a8478').caixa(x, .7, z - 2.6, 4, 1.4, .3, '#7a746a');
    circulo(x, z, 2.6, 1.4, 'entulho');
  }
  function sucata(x, z){
    const m = malhaEm(x, z);
    for (let k = 0; k < 14; k++){ const a = rnd(0, TAU), d = rnd(0, 1.4); m.caixa(x + Math.cos(a) * d, rnd(.2, 1.4 - d * .6), z + Math.sin(a) * d, rnd(.4, 1.2), rnd(.2, .6), rnd(.4, 1.2), pega(['#6a6e74', '#7a5a3a', '#8a6a4a', '#5a5e64', '#9a7a5a']), {ry: rnd(0, PI), rx: rnd(-.5, .5), rz: rnd(-.5, .5)}); }
    m.cil(x + .8, .4, z - .6, .4, .4, .3, '#1a1a1a', 8, {rz: PI / 2 + .3});
    circulo(x, z, 1.5, 1.6, 'sucata'); ponto('sucata', x, z, {raio: 3.2});
  }
  function barraca(x, z){
    const L = local(x, z, 0), c = '#4a5a3a';
    L.caixa(0, .05, 0, 4.6, .1, 4.6, '#3a3a2a').quad([-2.2, 0, 2.2], [2.2, 0, 2.2], [0, 2.6, 0], [0, 2.6, 0], c).quad([-2.2, 0, -2.2], [2.2, 0, -2.2], [0, 2.6, 0], [0, 2.6, 0], '#42522f').quad([2.2, 0, -2.2], [2.2, 0, 2.2], [0, 2.6, 0], [0, 2.6, 0], c).quad([-2.2, 0, -2.2], [-2.2, 0, 2.2], [0, 2.6, 0], [0, 2.6, 0], '#42522f');
    L.tri([-.6, 0, 2.21], [.6, 0, 2.21], [0, 1.4, 1.75], '#1a1e16');
    solido(x - 2.2, z - 2.2, x + 2.2, z + 2.2, 2.6, 'predio'); ponto('caixa', x, z + 3.2, {nome: 'Barraca militar'});
  }
  function caixaMil(x, z){
    const m = malhaEm(x, z); m.caixa(x, .5, z, 1.5, 1, 1, '#4a5232').caixa(x, .5, z + .51, 1.2, .14, .02, '#c8b44a').caixa(x, 1.02, z, 1.55, .06, 1.05, '#3a4228');
    solido(x - .75, z - .5, x + .75, z + .5, 1, 'caixa'); ponto('caixa', x, z + 1.4, {raio: 1.6});
  }
  function torre(x, z){
    const m = malhaEm(x, z);
    for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]]){ m.cil(x + a, 3, z + b, .1, .12, 6, '#5a4a3a', 5); circulo(x + a, z + b, .15, 6, 'poste'); }
    m.caixa(x, 6.1, z, 3.2, .2, 3.2, '#6a5a44').caixa(x, 6.7, z + 1.55, 3.2, 1, .08, '#6a5a44').caixa(x, 6.7, z - 1.55, 3.2, 1, .08, '#6a5a44').caixa(x + 1.55, 6.7, z, .08, 1, 3.2, '#6a5a44').caixa(x - 1.55, 6.7, z, .08, 1, 3.2, '#6a5a44');
    m.cone(x, 8.4, z, 2.4, 1.2, '#4a5232', 4, {ry: PI / 4});
  }

  /* ---------- árvores (instanciadas, dá para cortar) ---------- */
  const arvores = [];
  function poeArv(x, z, t){
    if (Math.abs(x) > M + 150 || Math.abs(z) > M + 150) return false;
    if (naEstrada(x, z, 2.2) || Math.hypot(x - BASE.x, z - BASE.z) < BASE.r + 8) return false;
    if (!livre(x - .6, z - .6, x + .6, z + .6, 1.4)) return false;
    const s = rnd(.8, 1.3), i = arvores.length; arvores.push({x, z, t, s, a: rnd(0, TAU), ok: true});
    if (Math.abs(x) < M + 5 && Math.abs(z) < M + 5) circulo(x, z, .45 * s, 8, 'arvore', i);
    return true;
  }

  /* ---------- a base: abrigo (colisão fixa), fogueira, estacas da área de construção ---------- */
  chapa(BASE.x - 36, BASE.z - 36, BASE.x + 36, BASE.z + 36, .012, '#5e6044');
  malhaEm(BASE.x, BASE.z).poe(new T.CircleGeometry(BASE.r - 4, 36), BASE.x, .016, BASE.z, '#665e46', {rx: -PI / 2});
  { const sl = SLOTS.abrigo; caixaRot(BASE.x + sl.x, BASE.z + sl.z, sl.w, sl.d, sl.r, 5.4, 'abrigo'); }
  const FOGUEIRA = {x: BASE.x + 9, z: BASE.z - 12};
  { const m = malhaEm(FOGUEIRA.x, FOGUEIRA.z);
    for (let k = 0; k < 9; k++){ const a = k / 9 * TAU; m.bola(FOGUEIRA.x + Math.cos(a) * .75, .12, FOGUEIRA.z + Math.sin(a) * .75, .2, '#6a6660', {det: 0}); }
    for (let k = 0; k < 4; k++) m.cil(FOGUEIRA.x, .25, FOGUEIRA.z, .07, .09, 1.1, '#5a3e28', 5, {rz: PI / 2 - .3, ry: k * PI / 4});
    for (const [a, b] of [[-1.8, 0], [1.8, .3]]) m.caixa(FOGUEIRA.x + a, .25, FOGUEIRA.z + b, .4, .5, 1.6, '#6a5034');
    circulo(FOGUEIRA.x, FOGUEIRA.z, .8, .6, 'fogueira'); }
  for (let k = 0; k < 28; k++){ const a = k / 28 * TAU, x = BASE.x + Math.sin(a) * BASE.r, z = BASE.z + Math.cos(a) * BASE.r; if (naEstrada(x, z, 1)) continue; malhaEm(x, z).caixa(x, .4, z, .08, .8, .08, '#8a6a44').caixa(x + .14, .7, z, .24, .16, .02, '#d8b84a'); }
  malhaEm(BASE.x, BASE.z - 40).caixa(BASE.x + 4, 1.1, BASE.z - 40, 3, 1.1, .1, '#8a6a44').caixa(BASE.x + 2.7, .6, BASE.z - 40, .12, 1.2, .12, '#5a4430').caixa(BASE.x + 5.3, .6, BASE.z - 40, .12, 1.2, .12, '#5a4430').caixa(BASE.x + 4, 1.1, BASE.z - 40.06, 2.4, .2, .02, '#e8e0c8');

  /* ---------- Vila Serena ---------- */
  chapa(124, -406, 386, -144, .012, '#5d5e55', true);
  const ESPECIAIS = {'2,2': 'hospital', '1,3': 'mercado', '3,1': 'delegacia', '0,1': 'escola', '1,1': 'igreja', '3,3': 'praca', '2,3': 'farmacia', '4,2': 'loja'};
  const marcos = {};
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++){
    const bx = 155 + 50 * i, bz = -375 + 50 * j, e = ESPECIAIS[i + ',' + j];
    chapa(bx - 20, bz - 20, bx + 20, bz + 20, .02, '#77756c');
    chapa(bx - 17.5, bz - 17.5, bx + 17.5, bz + 17.5, .025, e === 'praca' ? '#4f6a3a' : e === 'hospital' || e === 'mercado' || e === 'delegacia' ? '#55565a' : '#5f6a48');
    if (e === 'hospital') marcos.hospital = predio('hospital', bx, bz + 1, 0);
    else if (e === 'mercado'){ marcos.mercado = predio('mercado', bx, bz - 2, 0); carro(bx - 7, bz + 12, 1); carro(bx + 6, bz + 13, 1.1, {queimado: true}); }
    else if (e === 'delegacia'){ marcos.delegacia = predio('delegacia', bx, bz - 2, 0); carro(bx - 7, bz + 12, 1, {pol: true}); carro(bx + 7, bz + 12, .95, {pol: true}); }
    else if (e === 'escola') marcos.escola = predio('escola', bx, bz - 1, 0);
    else if (e === 'igreja') marcos.igreja = predio('igreja', bx, bz, 0);
    else if (e === 'praca'){
      const m = malhaEm(bx, bz); m.cil(bx, .4, bz, 2.6, 2.8, .8, '#8a8478', 14).cil(bx, .82, bz, 2.3, 2.3, .06, '#3a5a6a', 14).cil(bx, 1.4, bz, .3, .4, 1.4, '#8a8478', 8);
      circulo(bx, bz, 2.8, .9, 'fonte');
      for (const [a, b, rr] of [[-9, -6, 0], [9, -6, 0], [-9, 6, 2], [9, 6, 2]]){ const L = local(bx + a, bz + b, rr); L.caixa(0, .45, 0, 2.2, .08, .6, '#7a5a3a').caixa(0, .75, -.28, 2.2, .5, .06, '#7a5a3a').caixa(-.9, .22, 0, .1, .44, .5, '#3a3a3a').caixa(.9, .22, 0, .1, .44, .5, '#3a3a3a'); }
      for (let k = 0; k < 8; k++){ const a = k / 8 * TAU + .3; poeArv(bx + Math.cos(a) * 13, bz + Math.sin(a) * 13, 1); }
    }
    else for (const [qx, qz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]){
      const x = bx + qx, z = bz + qz;
      if (e === 'farmacia' && qx < 0 && qz > 0){ marcos.farmacia = predio('farmacia', x, z + 1.5, 0); continue; }
      if (e === 'loja' && qx > 0 && qz < 0){ marcos.loja = predio('loja', x, z - 1.5, 2); continue; }
      if (R() < .14){ entulho(x, z); continue; }
      predio('casa', x + rnd(-1, 1), z + (qz < 0 ? -1.6 : 1.6), qz < 0 ? 2 : 0);
    }
  }
  for (const x of VX) for (let z = -392; z < -150; z += rnd(16, 34)){ if (VZ.some(v => Math.abs(z - v) < 8) || R() > .5) continue; carro(x + (R() < .5 ? -2 : 2), z, rnd(-.12, .12) + (R() < .5 ? 2 : 0), {queimado: R() < .2}); }
  for (const z of VZ) for (let x = 140; x < 375; x += rnd(16, 34)){ if (VX.some(v => Math.abs(x - v) < 8) || R() > .45) continue; carro(x, z + (R() < .5 ? -2 : 2), 1 + rnd(-.12, .12) + (R() < .5 ? 2 : 0), {queimado: R() < .2}); }

  /* ---------- Posto da Rodovia ---------- */
  chapa(140, 45.5, 192, 72, .02, '#5c5c58', true);
  marcos.posto = predio('posto', 170, 65, 2);
  { const m = malhaEm(165, 51);
    m.caixa(165, 4.4, 51, 16, .4, 8, '#e8e4dc').caixa(165, 4.4, 47, 16.1, .5, .1, '#2a6ac8');
    for (const [a, b] of [[158, 49], [172, 49], [158, 53], [172, 53]]){ m.caixa(a, 2.1, b, .35, 4.2, .35, '#c8c4bc'); circulo(a, b, .25, 4.2, 'poste'); }
    for (const a of [162, 168]){ m.caixa(a, .6, 51, .8, 1.2, .6, '#c83a2a').caixa(a, 1.25, 51, .7, .3, .5, '#e8e4dc'); solido(a - .4, 50.7, a + .4, 51.3, 1.4, 'poste'); }
    carro(160, 55, 1.05); }

  /* ---------- Ferro-Velho ---------- */
  chapa(-386, -72, -274, 26, .015, '#6a604e', true);
  cerca(-385, -70, -275, -70, 'metal'); cerca(-275, -70, -275, 25, 'metal'); cerca(-275, 25, -385, 25, 'metal', [[47, 63]]); cerca(-385, 25, -385, -70, 'metal');
  marcos.galpao = predio('galpao', -355, -52, 0); predio('galpao', -300, -52, 0);
  for (let k = 0, t = 0; k < 9 && t < 200; t++){ const x = rnd(-375, -285), z = rnd(-32, 14); if (!livre(x - 2, z - 2, x + 2, z + 2, 1.5)) continue; sucata(x, z); k++; }
  for (let k = 0, t = 0; k < 14 && t < 300; t++){ const x = rnd(-378, -282), z = rnd(-34, 16), r = R() < .5 ? 0 : 1; if (!livre(x - 2.6, z - 2.6, x + 2.6, z + 2.6, 1)) continue; carro(x, z, r + rnd(-.1, .1), {queimado: R() < .35, loot: R() < .6}); if (R() < .5) carro(x, z, r + rnd(-.15, .15), {y: 1.3, queimado: R() < .5}); k++; }

  /* ---------- Base Militar ---------- */
  chapa(278, 268, 402, 377, .015, '#857a58', true);
  cerca(280, 270, 400, 270, 'tela', [[42, 58]]); cerca(400, 270, 400, 375, 'tela'); cerca(400, 375, 280, 375, 'tela'); cerca(280, 375, 280, 270, 'tela');
  marcos.quartel = predio('quartel', 305, 292, 0); predio('quartel', 375, 292, 0);
  for (const [x, z] of [[298, 345], [322, 350], [358, 350], [382, 345]]) barraca(x, z);
  for (let k = 0; k < 6; k++) caixaMil(330 + (k % 3) * 3.4, 318 + Math.floor(k / 3) * 4.2);
  torre(286, 276); torre(394, 276); torre(286, 369); torre(394, 369);
  carro(312, 322, 0, {cam: true}); carro(354, 322, 0, {cam: true, loot: false});
  { const m = malhaEm(340, 365); m.caixa(340, 1.2, 365, 2.4, 2, 7, '#3a4a2e').caixa(340, 1.4, 368.5, 2, 1.4, 1.2, '#1c2228').caixa(340, 1.6, 360, .5, .5, 5, '#3a4a2e').caixa(340, 2.4, 357.6, .1, 1.6, .8, '#3a4a2e').caixa(340, 2.5, 365, 11, .08, .3, '#2a2a2a', {ry: .6}).caixa(338.4, .3, 365, .1, .1, 6, '#2a2a2a').caixa(341.6, .3, 365, .1, .1, 6, '#2a2a2a'); solido(338.8, 361.5, 341.2, 368.5, 2.2, 'carro'); ponto('caixa', 342.4, 366, {nome: 'Helicóptero caído'}); }
  for (const [a, b] of [[318, 266], [342, 266]]){ const m = malhaEm(a, b); for (let k = 0; k < 6; k++) m.bola(a - 2 + (k % 3) * 1.4, .3 + Math.floor(k / 3) * .5, b, .4, '#a89a6a', {sx: 1.6, sy: .55, det: 0}); solido(a - 2.6, b - .5, a + 2.6, b + .5, 1, 'saco'); }

  /* ---------- Fazendas do Sul ---------- */
  function roca(x0, z0, x1, z1){ chapa(x0, z0, x1, z1, .02, '#5a4a30', true); for (let z = z0 + 1; z < z1 - .5; z += 2.2) chapa(x0 + .5, z, x1 - .5, z + .9, .03, R() < .5 ? '#8a8a3a' : '#7a7a34'); }
  function silo(x, z){ const m = malhaEm(x, z); m.cil(x, 5, z, 2.6, 2.6, 10, '#a8acb0', 12).cone(x, 11, z, 2.8, 2, '#8a8e94', 12); circulo(x, z, 2.6, 12, 'silo'); }
  marcos.fazenda1 = predio('casa', -284, 190, 1); predio('celeiro', -312, 214, 1); silo(-326, 186); roca(-360, 232, -296, 282);
  predio('casa', -244, 330, 3); marcos.celeiro2 = predio('celeiro', -218, 352, 3); silo(-200, 328); roca(-236, 378, -172, 430);
  marcos.fazenda3 = predio('casa', -318, 402, 0); marcos.celeiro3 = predio('celeiro', -348, 398, 0); roca(-384, 432, -300, 480);
  for (const [x, z] of [[-300, 300], [-206, 300]]) carro(x, z, rnd(-.2, .2));
  carro(-262, 150, 0, {queimado: true});

  /* ---------- Mata Fechada ---------- */
  marcos.cabana1 = predio('cabana', -360, -380, 0); predio('cabana', -258, -332, 1); predio('cabana', -410, -236, 0); predio('cabana', -222, -430, 2);

  /* ---------- casas na beira das estradas ---------- */
  for (const [x, z, r] of [[-470, 56, 2], [-430, 24, 0], [-180, 58, 2], [-140, 24, 0], [40, 58, 2], [70, 24, 0], [240, 58, 2], [420, 24, 0], [470, 58, 2], [148, 150, 3], [112, 220, 1], [148, 300, 3], [112, -60, 1], [148, -110, 3], [346, 120, 3], [314, 180, 1], [-80, 24, 0], [10, 24, 0]])
    if (livre(x - 6, z - 6, x + 6, z + 6, 1)) predio('casa', x, z, r);
  for (let x = -500; x < 500; x += rnd(18, 40)){ if ([-260, -300, -330, BASE.x, 130, 330].some(v => Math.abs(x - v) < 9) || R() > .55) continue; const z = 40 + (R() < .5 ? -2.4 : 2.4); if (livre(x - 2.6, z - 1.2, x + 2.6, z + 1.2, .5)) carro(x, z, 1 + rnd(-.15, .15) + (R() < .5 ? 2 : 0), {queimado: R() < .25}); }
  for (let z = -500; z < 500; z += rnd(22, 46)){ if ((z > -410 && z < -140) || Math.abs(z - 40) < 10 || R() > .5) continue; const x = 130 + (R() < .5 ? -2.2 : 2.2); if (livre(x - 1.2, z - 2.6, x + 1.2, z + 2.6, .5)) carro(x, z, rnd(-.15, .15) + (R() < .5 ? 2 : 0), {queimado: R() < .25}); }

  /* ---------- sobreviventes esperando resgate ---------- */
  const SOBREV = [];
  function esperando(id, nome, papel, p, lado){ if (!p) return; const x = p.porta.x + p.lat.x * 2.6 * lado, z = p.porta.z + p.lat.z * 2.6 * lado; SOBREV.push({id, nome, papel, x, z, onde: p.nome}); }
  esperando('ana', 'Ana', 'medico', marcos.igreja, 1);
  esperando('beto', 'Beto', 'catador', marcos.posto, -1);
  esperando('clara', 'Clara', 'cozinheiro', marcos.fazenda1, 1);
  esperando('davi', 'Davi', 'atirador', marcos.delegacia, 1);
  esperando('elis', 'Elis', 'mecanico', marcos.galpao, 1);
  esperando('fabio', 'Fábio', 'catador', marcos.cabana1, 1);
  esperando('gabi', 'Gabi', 'atirador', marcos.quartel, -1);
  esperando('hugo', 'Hugo', 'cozinheiro', marcos.escola, -1);
  esperando('iara', 'Iara', 'medico', marcos.hospital, -1);
  esperando('joao', 'João', 'mecanico', marcos.celeiro3, 1);

  /* ---------- árvores espalhadas (depois de tudo, para não ocupar prédios) ---------- */
  const Rv = semente(99); const rv = (a, b) => a + Rv() * (b - a);
  const proibido = (x, z) => (x > 120 && x < 390 && z > -410 && z < -140) || (x > -390 && x < -270 && z > -75 && z < 30) || (x > 275 && x < 405 && z > 265 && z < 380) || (x > 135 && x < 195 && z > 44 && z < 75);
  for (let k = 0; k < 420; k++){ const a = Rv() * TAU, d = Math.sqrt(Rv()) * 170, x = -320 + Math.cos(a) * d, z = -330 + Math.sin(a) * d; if (!proibido(x, z)) poeArv(x, z, Rv() < .62 ? 0 : Rv() < .8 ? 1 : 2); }
  for (let k = 0; k < 520; k++){ const x = rv(-M, M), z = rv(-M, M); if (!proibido(x, z)) poeArv(x, z, Rv() < .5 ? 1 : Rv() < .55 ? 0 : 2); }
  for (let k = 0; k < 380; k++){ const s = Rv() < .5 ? 1 : -1, u = rv(-M - 60, M + 60), v = s * rv(M - 25, M + 90); if (Rv() < .5) poeArv(u, v, Rv() < .5 ? 0 : 1); else poeArv(v, u, Rv() < .5 ? 0 : 1); }
  for (let k = 0; k < 90; k++){ const x = rv(-M, M), z = rv(-M, M); if (proibido(x, z) || naEstrada(x, z, 1) || Math.hypot(x - BASE.x, z - BASE.z) < BASE.r + 4) continue; malhaEm(x, z).bola(x, .2, z, rv(.4, 1.1), Rv() < .5 ? '#7a766c' : '#6a665e', {det: 0, sy: .6, ry: rv(0, 3)}); }

  const geoArv = [
    new Malha().cil(0, 1.5, 0, .18, .28, 3, '#5a4030', 6).cone(0, 3.6, 0, 1.9, 3.2, '#2f4a2a', 7).cone(0, 5.2, 0, 1.45, 2.6, '#35532e', 7).cone(0, 6.6, 0, .95, 2, '#3a5a32', 7).geo(),
    new Malha().cil(0, 1.4, 0, .2, .3, 2.8, '#5a4636', 6).bola(0, 3.8, 0, 2, '#4a6a34', {det: 0}).bola(.9, 3.3, .5, 1.4, '#557a3a', {det: 0}).bola(-.8, 3.5, -.4, 1.3, '#41602e', {det: 0}).geo(),
    new Malha().cil(0, 2, 0, .16, .3, 4, '#4a3e34', 5).cil(.5, 3.2, 0, .06, .1, 1.8, '#4a3e34', 4, {rz: -.7}).cil(-.5, 2.8, .2, .06, .1, 1.6, '#4a3e34', 4, {rz: .8}).cil(0, 3.6, -.5, .05, .09, 1.4, '#4a3e34', 4, {rx: -.7}).geo(),
  ];
  const geoToco = new Malha().cil(0, .3, 0, .26, .32, .6, '#6a5040', 7).cil(0, .61, 0, .24, .24, .02, '#c8a878', 7).geo();
  const imArv = geoArv.map((g, t) => { const n = arvores.filter(a => a.t === t).length, im = new T.InstancedMesh(g, mats.cor, Math.max(1, n)); im.count = n; grupo.add(im); return im; });
  const imToco = new T.InstancedMesh(geoToco, mats.cor, Math.max(1, arvores.length)); grupo.add(imToco);
  const mz = new T.Matrix4(), qz = new T.Quaternion(), vz = new T.Vector3(), sz = new T.Vector3(), eixoY = new T.Vector3(0, 1, 0);
  { const c = [0, 0, 0]; arvores.forEach(a => { a.i = c[a.t]++; }); }
  function poeArvore(k){
    const a = arvores[k]; qz.setFromAxisAngle(eixoY, a.a); vz.set(a.x, 0, a.z);
    sz.setScalar(a.ok ? a.s : 0); mz.compose(vz, qz, sz); imArv[a.t].setMatrixAt(a.i, mz); imArv[a.t].instanceMatrix.needsUpdate = true;
    sz.setScalar(a.ok ? 0 : a.s); mz.compose(vz, qz, sz); imToco.setMatrixAt(k, mz); imToco.instanceMatrix.needsUpdate = true;
  }
  arvores.forEach((a, k) => poeArvore(k));
  for (const m of pedacos.values()) if (m.p.length) grupo.add(m.mesh());

  /* ---------- modelos: pessoas, zumbis, armas, defesas e instalações ---------- */
  const cacheP = new Map(), cacheOlho = {};
  function geoPessoa(c){
    const k = [c.pele, c.camisa, c.calca, c.cabelo, c.sapato, c.mochila || '', c.barriga || 0, c.larg || 1, c.zumbi ? 1 : 0].join('|');
    let G = cacheP.get(k); if (G) return G;
    const s = c.larg || 1, b = c.barriga || 0;
    const tr = new Malha().caixa(0, .4, 0, .56 * s, .72, .32 * s, c.camisa).caixa(0, .04, 0, .52 * s, .14, .3 * s, c.calca);
    if (b) tr.bola(0, .3, .1, .36 * s, '#a8a060', {sy: .9, sx: 1.1});
    if (c.mochila) tr.caixa(0, .42, -.25 * s, .42, .52, .2, c.mochila).caixa(0, .7, -.25 * s, .44, .1, .22, '#3a3a2a').caixa(0, .18, -.27 * s, .5, .14, .16, '#5a6a4a');
    if (c.zumbi) tr.caixa(.12 * s, .3, .165 * s, .16, .2, .02, '#5a1a14').caixa(-.15 * s, .55, .165 * s, .12, .14, .02, '#6a2018').caixa(.05, .12, -.165 * s, .2, .12, .02, '#4a1410');
    const cab = new Malha().caixa(0, .18, 0, .32, .34, .32, c.pele).caixa(0, .37, -.02, .34, .08, .36, c.cabelo).caixa(0, .24, -.16, .34, .24, .06, c.cabelo);
    if (c.zumbi) cab.caixa(0, .06, .165, .14, .05, .02, '#2a0a0a'); else cab.caixa(-.075, .2, .165, .05, .05, .02, '#1a1a1a').caixa(.075, .2, .165, .05, .05, .02, '#1a1a1a');
    const br = new Malha().caixa(0, -.18, 0, .17, .38, .18, c.zumbi && b ? c.pele : c.camisa).caixa(0, -.5, 0, .14, .3, .15, c.pele);
    const pe = new Malha().caixa(0, -.4, 0, .22, .8, .24, c.calca).caixa(0, -.85, .05, .23, .1, .32, c.sapato || '#2a2420');
    G = {tr: tr.geo(), cab: cab.geo(), br: br.geo(), pe: pe.geo()}; cacheP.set(k, G); return G;
  }
  function pessoa(c){
    const G = geoPessoa(c), s = c.larg || 1, g = new T.Group(), corpo = new T.Group(); corpo.position.y = .9; g.add(corpo);
    const tr = new T.Mesh(G.tr, mats.cor), cab = new T.Mesh(G.cab, mats.cor); cab.position.y = .78; corpo.add(tr, cab);
    if (c.zumbi){ const cor = c.olho || '#ffe04a'; if (!cacheOlho[cor]) cacheOlho[cor] = new Malha().caixa(-.075, .2, .165, .07, .05, .02, cor).caixa(.075, .2, .165, .07, .05, .02, cor).geo(); cab.add(new T.Mesh(cacheOlho[cor], mats.luz)); }
    const bE = new T.Mesh(G.br, mats.cor), bD = new T.Mesh(G.br, mats.cor); bE.position.set(.36 * s, .7, 0); bD.position.set(-.36 * s, .7, 0); corpo.add(bE, bD);
    const pE = new T.Mesh(G.pe, mats.cor), pD = new T.Mesh(G.pe, mats.cor); pE.position.x = .14 * s; pD.position.x = -.14 * s; corpo.add(pE, pD);
    const mao = new T.Group(); mao.position.y = -.62; bD.add(mao);
    g.scale.setScalar(c.alt || .92);
    return {g, corpo, cab, bE, bD, pE, pD, mao};
  }
  function arma(id){
    const m = new Malha();
    if (id === 'taco') m.cil(0, -.45, 0, .028, .05, .9, '#a87a4a', 6).cil(0, .05, 0, .032, .032, .14, '#2a2220', 6);
    else if (id === 'facao') m.caixa(0, .04, 0, .05, .16, .07, '#2a2220').caixa(0, -.05, 0, .04, .03, .14, '#5a5a5a').caixa(0, -.38, .02, .015, .62, .09, '#c8ccd0');
    else if (id === 'machado') m.cil(0, -.35, 0, .03, .035, .95, '#8a6a44', 6).caixa(0, -.74, .1, .035, .22, .28, '#9aa0a8').caixa(0, -.74, -.06, .04, .1, .08, '#6a6e74');
    else if (id === 'pistola') m.caixa(0, -.12, .05, .06, .28, .09, '#2e2e32').caixa(0, .01, -.05, .055, .1, .16, '#3a3a40', {rx: .25});
    else if (id === 'espingarda') m.caixa(0, -.32, .05, .07, .74, .08, '#2a2a2e').cil(0, -.82, .08, .03, .03, .3, '#1e1e22', 6).caixa(0, .16, 0, .08, .4, .12, '#6a4a2a').caixa(0, -.3, .13, .07, .32, .06, '#7a5a3a');
    else if (id === 'rifle') m.caixa(0, -.25, .04, .07, .7, .1, '#3a3e36').cil(0, -.78, .06, .025, .025, .4, '#1e1e22', 6).caixa(0, .18, 0, .07, .36, .14, '#2e322a').caixa(0, -.2, -.11, .06, .1, .24, '#2a2a2e', {rx: .25}).caixa(0, -.3, .14, .05, .2, .05, '#1e1e22');
    return m.mesh();
  }
  function saco(){ return new Malha().caixa(0, .22, 0, .5, .44, .36, '#7a5a34').caixa(0, .46, 0, .3, .08, .2, '#5a4024').caixa(0, .25, .19, .3, .2, .02, '#d8c060').mesh(); }
  function peca(id){
    const m = new Malha(), L = local(0, 0, 0, 0, m), g = new T.Group(); let cab = null;
    if (id === 'muro_m'){ L.caixa(-1.85, 1.25, 0, .26, 2.5, .3, '#5a4630').caixa(1.85, 1.25, 0, .26, 2.5, .3, '#5a4630'); for (let i = 0; i < 5; i++) L.caixa(0, .3 + i * .46, .02, 3.9, .4, .12, i % 2 ? '#8a6a44' : '#7a5a3a', {rz: (i % 2 ? 1 : -1) * .012}); L.caixa(0, 1.2, -.12, .14, 2.6, .1, '#6a5034', {rz: 1}); }
    else if (id === 'muro_f'){ L.caixa(-1.9, 1.3, 0, .16, 2.6, .16, '#3a3a3e').caixa(1.9, 1.3, 0, .16, 2.6, .16, '#3a3a3e'); ['#7a8088', '#8a6a5a', '#6a7078'].forEach((c, i) => { L.caixa(-1.27 + i * 1.27, 1.25, 0, 1.3, 2.4, .08, c); for (let k = 0; k < 4; k++) L.caixa(-1.8 + i * 1.27 + k * .3, 1.25, .05, .05, 2.4, .02, '#5a5e64'); }); L.caixa(0, 2.66, 0, 4, .05, .05, '#2a2a2a'); for (let k = 0; k < 9; k++) L.cone(-1.8 + k * .45, 2.7, 0, .05, .25, '#4a4a4e', 4); }
    else if (id === 'portao'){ L.caixa(-1.92, 1.3, 0, .2, 2.6, .24, '#4a3a28').caixa(1.92, 1.3, 0, .2, 2.6, .24, '#4a3a28').caixa(0, 2.5, 0, 4, .18, .24, '#4a3a28'); for (const s of [-1, 1]){ L.caixa(s * .92, 1.15, 0, 1.75, 2.1, .1, '#a8844a').caixa(s * .92, 1.15, .07, .12, 2.5, .05, '#6a5034', {rz: .69 * s}).caixa(s * .92, .4, .07, 1.75, .14, .05, '#6a5034').caixa(s * .92, 1.9, .07, 1.75, .14, .05, '#6a5034'); } L.caixa(.06, 1.15, .1, .08, .3, .05, '#2a2a2a'); }
    else if (id === 'espinhos'){ L.caixa(0, .16, 0, 4, .18, .22, '#5a4630').caixa(-1.6, .16, 0, .2, .18, 1.2, '#5a4630').caixa(1.6, .16, 0, .2, .18, 1.2, '#5a4630'); for (let i = 0; i < 8; i++) L.cone(-1.75 + i * .5, .5, i % 2 ? .25 : -.25, .07, .95, '#9a7a4a', 4, {rx: i % 2 ? .75 : -.75}); }
    else if (id === 'torreta'){ L.cil(0, .35, 0, .7, .8, .7, '#5a5e52', 8).caixa(0, .85, 0, .3, .6, .3, '#3a3a3e'); for (let k = 0; k < 6; k++){ const a = k / 6 * TAU; L.bola(Math.cos(a) * .75, .2, Math.sin(a) * .75, .28, '#a89a6a', {sx: 1.4, sy: .6, det: 0, ry: -a}); } const c = new Malha(); c.caixa(0, 0, 0, .6, .4, .7, '#4a5048').cil(0, 0, .6, .06, .06, .8, '#2a2a2e', 6, {rx: PI / 2}).caixa(0, .25, -.1, .2, .12, .3, '#2a2a2e').caixa(.36, 0, 0, .12, .3, .4, '#6a6e5a'); cab = c.mesh(); cab.position.y = 1.25; g.add(cab); }
    g.add(m.mesh()); return {g, cab};
  }
  function facil(id, n){
    const m = new Malha(), L = local(0, 0, 0, 0, m), sl = SLOTS[id];
    if (!n){
      const a = sl.w / 2, b = sl.d / 2, f = '#e8d8a0';
      for (const [x, z] of [[-a, -b], [a, -b], [a, b], [-a, b]]) L.caixa(x, .35, z, .08, .7, .08, '#8a6a44');
      L.caixa(0, .6, b, sl.w, .02, .02, f).caixa(0, .6, -b, sl.w, .02, .02, f).caixa(a, .6, 0, .02, .02, sl.d, f).caixa(-a, .6, 0, .02, .02, sl.d, f);
      L.caixa(0, .5, b + .4, .06, 1, .06, '#6a5034').caixa(0, 1, b + .44, .8, .45, .04, '#c8b080');
      return m.mesh();
    }
    if (id === 'abrigo'){
      const w = 10, d = 8, h = 3.2, par = n >= 4 ? '#9a968a' : '#8a7458', tb = n >= 3 ? '#6a7078' : '#7a5a3a';
      L.caixa(0, h / 2, 0, w, h, d, par).caixa(0, .2, 0, w + .14, .4, d + .14, '#5a5650');
      if (n < 4) for (let y = .55; y < h; y += .45) L.caixa(0, y, d / 2 + .02, w, .04, .02, '#6a5840').caixa(0, y, -d / 2 - .02, w, .04, .02, '#6a5840');
      telhado(L, w, d, h, 2.2, n >= 2 ? '#6a6e72' : '#6a4a30', par);
      L.caixa(-2.5, h + 1.6, -1.2, .6, 1.8, .6, '#6a5a4a');
      L.caixa(0, 1.15, d / 2 + .05, 1.4, 2.3, .1, '#4a3626').caixa(.5, 1.1, d / 2 + .12, .08, .08, .06, '#c8a040').caixa(0, 2.6, d / 2 + .2, .3, .2, .3, '#ffe8a0');
      for (const x of [-3, 3]){ L.caixa(x, 1.7, d / 2 + .03, 1.3, 1, .06, '#1a1e24').caixa(x, 1.9, d / 2 + .09, 1.5, .18, .05, tb, {rz: .15}).caixa(x, 1.5, d / 2 + .09, 1.5, .18, .05, tb, {rz: -.15}); }
      for (const s of [-1, 1]){ L.caixa(s * (w / 2 + .03), 1.7, 0, .06, 1, 1.3, '#1a1e24').caixa(s * (w / 2 + .09), 1.7, 0, .05, .18, 1.5, tb, {rx: .2}); }
      if (n >= 2){ for (const [x, y] of [[-3.8, 1], [3.6, 2.2], [-1.6, 2.6]]) L.caixa(x, y, d / 2 + .06, 1.2, .9, .04, '#7a8088'); for (let i = 0; i < 8; i++) L.bola(-4.4 + i * .55 + (i > 3 ? 3.2 : 0), .3, d / 2 + .7, .32, '#a89a6a', {sx: 1.4, sy: .55, det: 0}); }
      if (n >= 3){ L.caixa(0, h + 2.3, 0, w + .8, .05, .05, '#2a2a2a'); for (let k = 0; k < 12; k++) L.cone(-5.2 + k * .95, h + 2.35, 0, .05, .3, '#3a3a3a', 4); for (const s of [-1, 1]) L.cil(s * 3.6, .7, d / 2 + 1.6, .12, .12, 2.2, '#6a5034', 5, {rx: .9}); }
      if (n >= 4){ const x = w / 2 + 1.4, z = -d / 2 + 1.4; for (const [a, b] of [[-.9, -.9], [.9, -.9], [.9, .9], [-.9, .9]]) L.cil(x + a, 2.6, z + b, .09, .1, 5.2, '#6a6e72', 5); L.caixa(x, 5.2, z, 2.2, .16, 2.2, '#5a5e62').caixa(x, 5.7, z + 1.05, 2.2, .9, .08, '#7a8088').caixa(x + 1.05, 5.7, z, .08, .9, 2.2, '#7a8088').caixa(x - 1.05, 5.7, z, .08, .9, 2.2, '#7a8088'); L.cil(-3.6, h + 3.4, 1.4, .03, .03, 3, '#8a8e94', 4); }
      return m.mesh();
    }
    if (id === 'bancada'){
      L.caixa(0, .9, 0, 3.2, .1, 1.3, '#8a6a44').caixa(0, .3, 0, 3, .05, 1.2, '#6a5034');
      for (const [x, z] of [[-1.5, -.55], [1.5, -.55], [1.5, .55], [-1.5, .55]]) L.caixa(x, .45, z, .1, .9, .1, '#5a4430');
      L.caixa(-.8, .98, .2, .5, .05, .06, '#6a4a2a').caixa(-.58, 1, .2, .08, .08, .2, '#6a6e74').caixa(.4, .96, -.1, .7, .02, .2, '#b8bcc4').caixa(0, .4, 0, .8, .2, .5, '#5a6a8a');
      if (n >= 2) L.caixa(1.3, 1.05, .3, .3, .2, .25, '#3a5a8a').caixa(-1.2, 1.1, -.3, .6, .3, .3, '#b83a2a');
      if (n >= 3) L.caixa(0, 1.8, -.62, 3.2, 1.4, .06, '#a88a5a').caixa(-.8, 1.9, -.56, .1, .6, .04, '#5a5e64').caixa(0, 2, -.56, .5, .08, .04, '#5a5e64').caixa(.8, 1.8, -.56, .3, .3, .04, '#c83a2a').caixa(0, 2.7, -.3, .6, .1, .2, '#ffe8a0');
      return m.mesh();
    }
    if (id === 'horta'){
      const k = 2 * n;
      for (let i = 0; i < k; i++){ const z = -3 + (i + .5) * 6 / k; L.caixa(0, .15, z, 6, .3, 6 / k * .7, '#4a3424'); for (let j = 0; j < 7; j++){ L.cone(-2.7 + j * .9, .55, z, .22, .55, ['#4a8a3a', '#5a9a40', '#3a7a34'][(i + j) % 3], 5); if (n >= 2 && j % 3 === 0) L.bola(-2.6 + j * .9, .55, z + .12, .08, '#d83a2a', {det: 0}); } }
      for (const s of [-1, 1]){ L.caixa(s * 3.4, .35, 0, .06, .06, 7, '#8a6a44'); L.caixa(0, .35, s * 3.4, 7, .06, .06, '#8a6a44'); }
      if (n >= 3) for (const s of [-1, 1]){ L.caixa(s * 3.3, 1.2, 0, .08, 2.4, .08, '#c8ccd0').caixa(s * 3.3, 1.2, 3.3, .08, 2.4, .08, '#c8ccd0').caixa(s * 3.3, 1.2, -3.3, .08, 2.4, .08, '#c8ccd0').caixa(0, 2.4, s * 3.3, 6.7, .08, .08, '#c8ccd0'); }
      return m.mesh();
    }
    if (id === 'coletor'){
      for (let i = 0; i < n; i++){ const [x, z] = [[-.6, .6], [.6, .6], [0, -.6]][i]; L.cil(x, .5, z, .45, .45, 1, '#2a5a9a', 10).cil(x, 1.01, z, .46, .46, .04, '#1a3a6a', 10); }
      for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]]) L.caixa(x, 1.3, z, .08, 2.6, .08, '#6a5034');
      L.cone(0, 2.3, 0, 1.6, .7, '#3a6a8a', 4, {rx: PI, ry: PI / 4}).cil(0, 1.6, 0, .06, .06, .8, '#8a8e94', 5);
      if (n >= 3) L.cil(0, 3.3, 0, .9, .9, 1.2, '#7a8a94', 10);
      return m.mesh();
    }
    if (id === 'enfermaria'){
      const s = n >= 2 ? 1 : .85, w = 4.2 * s;
      L.caixa(0, 1, 0, w, 2, w, '#e8e4d8'); telhado(L, w, w, 2, 1, '#d8d4c8', '#e8e4d8');
      L.caixa(0, .9, w / 2 + .02, 1, 1.8, .03, '#8a8678').caixa(0, 2.4, w / 2 + .3, .7, .22, .03, '#d83a2a').caixa(0, 2.4, w / 2 + .3, .22, .7, .03, '#d83a2a');
      if (n >= 2) L.caixa(w / 2 + .7, .4, 0, .7, .1, 1.9, '#6a7a5a').caixa(w / 2 + .7, .2, .8, .05, .4, .05, '#3a3a3a').caixa(w / 2 + .7, .2, -.8, .05, .4, .05, '#3a3a3a');
      if (n >= 3) L.caixa(-w / 2 - .4, .8, 0, .6, 1.6, 1, '#e8e8e8').caixa(-w / 2 - .71, 1, 0, .02, .3, .3, '#d83a2a');
      return m.mesh();
    }
    if (id === 'radio'){
      const hm = 5 + 3 * n;
      L.caixa(0, .5, 0, 1.2, 1, .8, '#5a6048').caixa(0, 1.1, 0, .8, .2, .5, '#2a2a2e').caixa(.2, 1.12, .26, .2, .1, .02, '#7aff9a');
      L.cil(.5, hm / 2, -.3, .05, .08, hm, '#8a8e94', 5); for (let y = 2; y < hm; y += 1.5) L.caixa(.5, y, -.3, .5, .03, .03, '#8a8e94');
      L.caixa(.5, hm / 2, -.3, .02, hm, .02, '#4a4a4a', {rz: .2});
      if (n >= 2) L.cil(.5, hm - 1, .1, .5, .1, .2, '#c8ccd0', 10, {rx: -1.1});
      return m.mesh();
    }
    return m.mesh();
  }

  return {grupo, mats, Malha, M, LADO, BASE, SLOTS, ZONAS, zonaEm, ESTRADAS, AREAS, CERCAS, predios, pontos, arvores, poeArvore, SOBREV, FOGUEIRA, TIPOS,
    lim, mist, suave, consulta, livre, empurra, raio, solido, caixaRot, circulo, tira, naEstrada,
    pessoa, arma, peca, facil, saco};
}
