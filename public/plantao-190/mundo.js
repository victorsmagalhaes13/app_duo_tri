/* Plantão 190 — mundo: a cidade de São Bento em grade (9 avenidas × 9 ruas), bairros, delegacia, hospital,
   presídio, colisão e os modelos 3D (pessoas, veículos, armas e placas). Tudo sai de uma semente fixa. */
function criaCidade(T, leve){
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const lim = (v, a, b) => v < a ? a : v > b ? b : v, mist = (a, b, k) => a + (b - a) * k;
  function semente(s){ let a = s >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const R = semente(190), rnd = (a, b) => a + R() * (b - a), ri = n => Math.floor(R() * n), pega = a => a[ri(a.length)];

  const mats = {
    cor: new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}),
    luz: new T.MeshBasicMaterial({vertexColors: true}),
    jan: new T.MeshBasicMaterial({vertexColors: true}), // janelas e lâmpadas: a cor do material acende à noite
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
    cil(x, y, z, r1, r2, h, cor, seg, o){ return this.poe(new T.CylinderGeometry(r1, r2, h, seg || 8), x, y, z, cor, o); }
    cone(x, y, z, r, h, cor, seg, o){ return this.poe(new T.ConeGeometry(r, h, seg || 6), x, y, z, cor, o); }
    bola(x, y, z, r, cor, o = {}){ return this.poe(new T.IcosahedronGeometry(r, o.det == null ? 1 : o.det), x, y, z, cor, o); }
    tri(a, b, c, cor){ const k = new T.Color(cor); this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i++) this.c.push(k.r, k.g, k.b); return this; }
    quad(a, b, c, d, cor){ return this.tri(a, b, c, cor).tri(a, c, d, cor); }
    geo(){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
    mesh(mat){ return new T.Mesh(this.geo(), mat || mats.cor); }
  }

  /* ---------- grade da cidade ---------- */
  const BL = 80, NR = 9, LIM = 333, PR = 31; // PR: meia-volta da calçada onde os pedestres andam
  const RX = i => -320 + i * BL, BC = i => -280 + i * BL;
  const grupo = new T.Group();
  const PED = 160, pedacos = new Map();
  const malhaEm = (x, z, j) => { const k = (j ? 'j' : 'c') + Math.floor((x + 1000) / PED) + ',' + Math.floor((z + 1000) / PED); let m = pedacos.get(k); if (!m){ pedacos.set(k, m = new Malha()); m.jan = !!j; } return m; };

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
  function solido(x0, z0, x1, z1, h, tipo){ return registra({x0, z0, x1, z1, h, tipo}); }
  function caixaRot(x, z, w, d, r, h, tipo){ const imp = Math.round(r / (PI / 2)) % 2 !== 0, hw = (imp ? d : w) / 2, hd = (imp ? w : d) / 2; return solido(x - hw, z - hd, x + hw, z + hd, h, tipo); }
  function circulo(x, z, r, h, tipo){ return registra({c: true, x, z, r, x0: x - r, z0: z - r, x1: x + r, z1: z + r, h, tipo}); }
  function consulta(x0, z0, x1, z1, fn){
    const st = ++carimbo;
    for (let i = Math.floor(x0 / CEL); i <= Math.floor(x1 / CEL); i++) for (let j = Math.floor(z0 / CEL); j <= Math.floor(z1 / CEL); j++){
      const a = grade.get(ck(i, j)); if (!a) continue;
      for (const s of a){ if (s.st === st) continue; s.st = st; fn(s); }
    }
  }
  /* empurra um círculo para fora dos sólidos; devolve o último sólido tocado (e a normal em o.nx/o.nz) */
  function empurra(o, r, filtro){
    let bate = null; o.nx = 0; o.nz = 0;
    consulta(o.x - r, o.z - r, o.x + r, o.z + r, s => {
      if (filtro && !filtro(s)) return;
      if (s.c){ const dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz), m = r + s.r; if (d < m && d > 1e-4){ o.x += dx / d * (m - d); o.z += dz / d * (m - d); o.nx = dx / d; o.nz = dz / d; bate = s; } return; }
      const cx = lim(o.x, s.x0, s.x1), cz = lim(o.z, s.z0, s.z1), dx = o.x - cx, dz = o.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) return;
      if (d2 > 1e-8){ const d = Math.sqrt(d2), k = (r - d) / d; o.x += dx * k; o.z += dz * k; o.nx = dx / d; o.nz = dz / d; }
      else {
        const e = [o.x - s.x0, s.x1 - o.x, o.z - s.z0, s.z1 - o.z], m = Math.min(e[0], e[1], e[2], e[3]);
        if (m === e[0]){ o.x = s.x0 - r; o.nx = -1; } else if (m === e[1]){ o.x = s.x1 + r; o.nx = 1; } else if (m === e[2]){ o.z = s.z0 - r; o.nz = -1; } else { o.z = s.z1 + r; o.nz = 1; }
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
      if (s.c){ eixo(ox, dx, s.x - s.r * .8, s.x + s.r * .8); eixo(oz, dz, s.z - s.r * .8, s.z + s.r * .8); }
      else { eixo(ox, dx, s.x0, s.x1); eixo(oz, dz, s.z0, s.z1); }
      eixo(oy, dy, 0, s.h);
      if (t1 >= t0 && t0 < best) best = t0;
    });
    return best;
  }
  const visivel = (ax, ay, az, bx, by, bz) => { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz); if (d < .01) return true; return raio(ax, ay, az, dx / d, dy / d, dz / d, d, s => s.h > 1.6 && s.tipo !== 'poste' && s.tipo !== 'arvore') >= d - .3; };

  /* ---------- nomes ---------- */
  const AVS = ['Av. do Contorno', 'Av. Brasil', 'Av. Getúlio Vargas', 'Av. Sete de Setembro', 'Av. Central', 'Av. Tiradentes', 'Av. dos Andradas', 'Av. do Porto', 'Av. Beira-Mar'];
  const RUAS = ['Rua da Estação', 'Rua das Flores', 'Rua Quinze de Novembro', 'Rua do Comércio', 'Rua Direita', 'Rua da Matriz', 'Rua dos Ipês', 'Rua das Acácias', 'Rua da Serra'];
  const BAIRROS = {centro: 'Centro', jardins: 'Jardins', vila: 'Vila Operária', industrial: 'Distrito Industrial', porto: 'Porto', oeste: 'Zona Oeste'};
  function bairroDe(bi, bj){
    if (bi >= 2 && bi <= 5 && bj >= 2 && bj <= 5) return 'centro';
    if (bj >= 6) return 'jardins';
    if (bi >= 6) return bj <= 1 ? 'industrial' : 'porto';
    if (bj <= 1) return bi <= 3 ? 'vila' : 'industrial';
    return 'oeste';
  }
  const blocoDe = (x, z) => [lim(Math.floor((x + 320) / BL), 0, 7), lim(Math.floor((z + 320) / BL), 0, 7)];
  const bairroEm = (x, z) => { const [bi, bj] = blocoDe(x, z); return BAIRROS[bairroDe(bi, bj)]; };
  function endereco(x, z){
    const i = lim(Math.round((x + 320) / BL), 0, 8), j = lim(Math.round((z + 320) / BL), 0, 8), dx = Math.abs(x - RX(i)), dz = Math.abs(z - RX(j));
    const rua = dx < 14 && dz < 14 ? `${AVS[i]} esquina com ${RUAS[j]}` : dx < dz ? `${AVS[i]}, altura da ${RUAS[j]}` : `${RUAS[j]}, perto da ${AVS[i]}`;
    return rua + ' · ' + bairroEm(x, z);
  }

  /* ---------- especiais ---------- */
  const ESP = {'4,4': 'delegacia', '2,5': 'hospital', '3,3': 'banco', '4,3': 'praca', '5,5': 'shopping', '1,3': 'mercado', '5,1': 'posto', '7,0': 'cadeia', '1,6': 'parque'};
  const DP = {x: 40, z: 40, porta: {x: 40, z: 43.2}, gar: {x: 40, z: 30, h: PI}, spawn: {x: 39, z: 33.4}, nome: 'Delegacia'};
  const HOSP = {x: -120, z: 112, h: PI, nome: 'Hospital'};
  const CAD = {x: 280, z: -280, gate: {x: 252, z: -280}, saida: {x: 243, z: -280}, esc: {x: 263, z: -290}, rev: {x: 287, z: -272},
    patio: {x0: 266, x1: 285, z0: -285, z1: -259}, guardas: [{x: 249, z: -286, h: -PI / 2}, {x: 249, z: -274, h: -PI / 2}, {x: 268, z: -262, h: PI / 2}, {x: 284, z: -284, h: -PI / 2}, {x: 276, z: -258, h: PI}, {x: 258, z: -268, h: PI / 2}], nome: 'Presídio'};
  const LOCAIS = [];
  const local = (nome, x, z, tipos) => LOCAIS.push({nome, x, z, tipos});
  const PLACAS = [];

  /* ---------- placas com texto ---------- */
  const cacheTex = new Map();
  function texTexto(txt, fundo, frente, larg){
    const k = txt + fundo + frente; let t = cacheTex.get(k); if (t) return t;
    const cv = document.createElement('canvas'); cv.width = larg || 512; cv.height = 128; const g = cv.getContext('2d');
    g.fillStyle = fundo; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = frente; g.textAlign = 'center'; g.textBaseline = 'middle';
    let f = 84; g.font = `800 ${f}px system-ui, sans-serif`; while (g.measureText(txt).width > cv.width - 30 && f > 20){ f -= 4; g.font = `800 ${f}px system-ui, sans-serif`; }
    g.fillText(txt, cv.width / 2, cv.height / 2 + 4);
    t = new T.CanvasTexture(cv); t.anisotropy = 4; cacheTex.set(k, t); return t;
  }
  function placa(txt, x, y, z, ry, w, h, fundo, frente){
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: texTexto(txt, fundo || '#1a3a8a', frente || '#ffffff'), side: T.DoubleSide}));
    m.position.set(x, y, z); m.rotation.y = ry; grupo.add(m); PLACAS.push(m); return m;
  }

  /* ---------- peças do cenário ---------- */
  // brilho de cada faixa de janelas: a cor (vidro de dia, luz amarela à noite) vem do material
  const JAN = ['#ffffff', '#d8d8d8', '#3a3a3a', '#2e2e2e', '#f4f4f4', '#444444', '#bcbcbc', '#353535', '#2a2a2a'];
  function janelas(x, z, w, d, h, o = {}){
    const jm = malhaEm(x, z, true), pis = o.pis || 3.2, jh = o.jh || 1.3;
    for (let y = o.ini || 1.3; y + jh < h - .3; y += pis) jm.caixa(x, y + jh / 2, z, w + .08, jh, d + .08, pega(JAN));
  }
  function predio(x, z, w, d, h, cor, o = {}){
    const m = malhaEm(x, z); m.caixa(x, h / 2, z, w, h, d, cor);
    if (o.topo){ m.caixa(x, h + .35, z, w + .4, .7, d + .4, o.borda || '#5a5e64'); m.caixa(x + w * .15, h + 1.2, z - d * .1, w * .28, 1.6, d * .28, '#7a7e84'); }
    if (!o.semJan) janelas(x, z, w, d, h, o);
    solido(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h + (o.topo ? 1 : 0), 'predio');
  }
  function casa(x, z, w, d, h, cor, telha, o = {}){
    const m = malhaEm(x, z); m.caixa(x, h / 2, z, w, h, d, cor);
    const rh = o.rh || 2.2, x0 = x - w / 2 - .4, x1 = x + w / 2 + .4, z0 = z - d / 2 - .4, z1 = z + d / 2 + .4;
    if (w >= d){
      m.quad([x0, h, z0], [x1, h, z0], [x1, h + rh, z], [x0, h + rh, z], telha).quad([x0, h, z1], [x1, h, z1], [x1, h + rh, z], [x0, h + rh, z], telha);
      m.tri([x0 + .4, h, z0 + .4], [x0 + .4, h, z1 - .4], [x0 + .4, h + rh, z], cor).tri([x1 - .4, h, z0 + .4], [x1 - .4, h, z1 - .4], [x1 - .4, h + rh, z], cor);
    } else {
      m.quad([x0, h, z0], [x0, h, z1], [x, h + rh, z1], [x, h + rh, z0], telha).quad([x1, h, z0], [x1, h, z1], [x, h + rh, z1], [x, h + rh, z0], telha);
      m.tri([x0 + .4, h, z0 + .4], [x1 - .4, h, z0 + .4], [x, h + rh, z0 + .4], cor).tri([x0 + .4, h, z1 - .4], [x1 - .4, h, z1 - .4], [x, h + rh, z1 - .4], cor);
    }
    janelas(x, z, w, d, h, {jh: .9, pis: 3, ini: 1.2});
    solido(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h + rh, 'predio');
  }
  function arvore(x, z, k){
    const m = malhaEm(x, z), s = k || rnd(.85, 1.25);
    m.cil(x, 1.3 * s, z, .16 * s, .24 * s, 2.6 * s, '#5a4028', 6).bola(x, 3.4 * s, z, 1.7 * s, pega(['#3e7a34', '#4a8a3a', '#2f6a2e', '#5a8a3a']), {det: 0});
    if (R() < .6) m.bola(x + .6 * s, 4.3 * s, z - .3 * s, 1.1 * s, '#4e8e3e', {det: 0});
    circulo(x, z, .35 * s, 6, 'arvore');
  }
  function poste(x, z, ax, az){
    const m = malhaEm(x, z); m.cil(x, 3.3, z, .1, .14, 6.6, '#4a4e54', 6).caixa(x + ax * .7, 6.55, z + az * .7, .12 + Math.abs(ax) * 1.3, .12, .12 + Math.abs(az) * 1.3, '#4a4e54');
    malhaEm(x, z, true).caixa(x + ax * 1.3, 6.42, z + az * 1.3, .5, .14, .5, '#ffffff');
    circulo(x, z, .18, 6.6, 'poste');
  }
  function banco_(x, z, r){ const m = malhaEm(x, z); m.caixa(x, .45, z, r ? .5 : 1.8, .1, r ? 1.8 : .5, '#8a5a34').caixa(x, .22, z, r ? .4 : 1.6, .44, r ? 1.6 : .4, '#3a3a3a'); }
  function container(x, z, w, d, n){
    const m = malhaEm(x, z);
    for (let k = 0; k < n; k++){ const c = pega(['#c84a3a', '#3a7ac8', '#e8a83a', '#3aa86a', '#8a4ac8', '#d0d0d0', '#2a6a7a']); m.caixa(x, 1.3 + k * 2.62, z, w, 2.6, d, c); for (let q = -2; q <= 2; q++) m.caixa(x + (w > d ? q * w / 5 : 0), 1.3 + k * 2.62, z + (w > d ? 0 : q * d / 5), w > d ? .08 : w + .04, 2.4, w > d ? d + .04 : .08, '#3a3a3a'); }
    solido(x - w / 2, z - d / 2, x + w / 2, z + d / 2, n * 2.62, 'predio');
  }
  function carroParado(tipo, cor, x, z, h){ const v = veiculo(tipo, cor); v.g.position.set(x, 0, z); v.g.rotation.y = h; grupo.add(v.g); caixaRot(x, z, v.W, v.L, h, 1.6, 'carro'); return v; }
  function linhasVagas(x0, x1, z, comp, passo){ const m = malhaEm((x0 + x1) / 2, z); for (let x = x0; x <= x1; x += passo) m.caixa(x, .13, z, .14, .02, comp, '#e8e8e0'); }

  /* ---------- dados dos veículos (usados já nos quarteirões) ---------- */
  const VD = {
    carro: {w: 1.85, l: 4.3, hb: .55, ch: .5, cab: .48, cz: -.05},
    hatch: {w: 1.75, l: 3.7, hb: .56, ch: .52, cab: .56, cz: -.1},
    pickup: {w: 1.95, l: 4.9, hb: .62, ch: .56, cab: .34, cz: .12, cacamba: true},
    van: {w: 2, l: 4.9, van: true},
    viatura: {w: 1.88, l: 4.4, hb: .55, ch: .5, cab: .48, cz: -.05, pol: '#f4f6f8', faixa: '#1a3a8a'},
    suv: {w: 2.05, l: 4.8, hb: .76, ch: .6, cab: .6, cz: -.08, pol: '#2a2e34', faixa: '#c8a030'},
    camburao: {w: 2.1, l: 5.4, van: true, pol: '#f4f6f8', faixa: '#1a3a8a', grade: true},
    ambul: {w: 2.1, l: 5.2, van: true, pol: '#ffffff', faixa: '#c83a3a', sirV: true},
    moto: {w: .8, l: 2.1, moto: true, pol: '#f4f6f8'},
  };
  const cacheV = new Map(), vidro = '#22303c', preto = '#16181a';
  const PAL_CIV = ['#c83a3a', '#3a6ac8', '#e8e8e8', '#2a2a2e', '#a8acb0', '#e8c84a', '#3a8a5a', '#8a3a6a', '#d87a3a', '#5a6a7a', '#f0f0f0', '#7a5a3a'];

  /* ---------- chão, mar e ruas ---------- */
  const chao = new Malha();
  chao.quad([-1400, 0, -1400], [336, 0, -1400], [336, 0, 1400], [-1400, 0, 1400], '#56683c');
  chao.quad([336, -.7, -1400], [1600, -.7, -1400], [1600, -.7, 1400], [336, -.7, 1400], '#2a6a8c');
  chao.caixa(338, -.2, 0, 4, 1.1, 760, '#8a8a84');
  const asf = '#3a3c40', faixa = '#e8c040', branco = '#e8e8e0';
  for (let i = 0; i < NR; i++){
    const c = RX(i);
    chao.quad([c - 7, .02, -327], [c + 7, .02, -327], [c + 7, .02, 327], [c - 7, .02, 327], asf);
    chao.quad([-327, .021, c - 7], [327, .021, c - 7], [327, .021, c + 7], [-327, .021, c + 7], asf);
    for (let k = 0; k < 8; k++){
      const a = RX(k) + 9, b = RX(k + 1) - 9;
      for (let t = a; t < b; t += 6){ const e = Math.min(t + 3, b); chao.quad([c - .12, .04, t], [c + .12, .04, t], [c + .12, .04, e], [c - .12, .04, e], faixa).quad([t, .04, c - .12], [e, .04, c - .12], [e, .04, c + .12], [t, .04, c + .12], faixa); }
    }
  }
  // faixas de pedestre nas esquinas
  for (let i = 0; i < NR; i++) for (let j = 0; j < NR; j++){
    const x = RX(i), z = RX(j);
    for (let q = -3; q <= 3; q++){
      const o = q * 1.6;
      for (const s of [-1, 1]){
        chao.quad([x + o - .45, .05, z + s * 7.6], [x + o + .45, .05, z + s * 7.6], [x + o + .45, .05, z + s * 10.4], [x + o - .45, .05, z + s * 10.4], branco);
        chao.quad([x + s * 7.6, .05, z + o - .45], [x + s * 10.4, .05, z + o - .45], [x + s * 10.4, .05, z + o + .45], [x + s * 7.6, .05, z + o + .45], branco);
      }
    }
  }
  grupo.add(chao.mesh());

  /* ---------- quarteirões ---------- */
  const PASTEL = ['#e8d8b8', '#d8e0e8', '#e8c8b0', '#c8d8c0', '#f0e0c8', '#e0d0e0', '#d0c8b8', '#f0e8d8'];
  const VIVA = ['#e8a05a', '#d86a5a', '#5ab4a8', '#e8d05a', '#a87ae8', '#7ac85a', '#e8e0d0', '#5a8ae8', '#e87aa0', '#c8b48a'];
  const CINZA = ['#8a929c', '#a8acb0', '#6a7684', '#b8b0a0', '#7a8a9a', '#9aa4ae', '#c0b8a8', '#5a6a7a', '#9a8a7a'];
  const TELHA = ['#a8503a', '#8a4a3a', '#6a6a6a', '#9a6a4a'];
  const BLOCOS = [];
  for (let bi = 0; bi < 8; bi++) for (let bj = 0; bj < 8; bj++){
    const cx = BC(bi), cz = BC(bj), tipo = ESP[bi + ',' + bj] || bairroDe(bi, bj), m = malhaEm(cx, cz);
    BLOCOS.push({bi, bj, cx, cz, tipo});
    m.caixa(cx, .06, cz, 66, .12, 66, '#8c8a84');
    const chaoCor = {centro: '#9a9890', jardins: '#5e8a44', vila: '#8a7a6a', industrial: '#7a7670', porto: '#6e6e6c', oeste: '#7e8a64', delegacia: '#9a9a96', hospital: '#9a9a96', banco: '#a8a49c', praca: '#5a8a44', shopping: '#8e8c88', mercado: '#8e8c88', posto: '#8e8c88', cadeia: '#8a8680', parque: '#5a8e46'}[tipo];
    m.caixa(cx, .065, cz, 58, .13, 58, chaoCor);
    // postes nas calçadas
    for (const s of [-1, 1]){ poste(cx + s * 32.6, cz - 20, s, 0); poste(cx + s * 32.6, cz + 20, s, 0); poste(cx - 20, cz + s * 32.6, 0, s); poste(cx + 20, cz + s * 32.6, 0, s); }
    if (tipo === 'jardins' || tipo === 'oeste' || tipo === 'praca' || tipo === 'parque') for (const s of [-1, 1]){ arvore(cx + s * 32.4, cz, .8); arvore(cx, cz + s * 32.4, .8); }
    const L = (dx, dz) => [cx + dx, cz + dz];
    if (tipo === 'centro'){
      const perto = 1 - Math.min(1, Math.max(Math.abs(cx), Math.abs(cz)) / 200);
      if (R() < .22){ const w = rnd(40, 50), d = rnd(40, 50); predio(cx, cz, w, d, rnd(30, 50) + perto * 30, pega(CINZA), {topo: true}); }
      else for (const a of [-1, 1]) for (const b of [-1, 1]){ const [x, z] = L(a * 14.5, b * 14.5); predio(x, z, rnd(20, 26), rnd(20, 26), rnd(12, 26) + perto * rnd(8, 40), pega(CINZA), {topo: R() < .7}); }
    } else if (tipo === 'jardins'){
      for (const a of [-1, 1]) for (const b of [-1, 1]){
        const [x, z] = L(a * 14, b * 14); casa(x, z, rnd(11, 15), rnd(9, 12), rnd(3.6, 6.5), pega(PASTEL), pega(TELHA));
        arvore(x + a * 11, z + b * 11); if (R() < .5) arvore(x - a * 11, z + b * 11, .9);
      }
    } else if (tipo === 'vila'){
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]){
        const [x, z] = L(a * 18.6, b * 18.6), w = rnd(10, 14), d = rnd(10, 14), h = rnd(3, 7.5);
        predio(x, z, w, d, h, pega(VIVA), {jh: .9, pis: 3});
        malhaEm(x, z).caixa(x, h + .3, z, w, .6, d, '#7a7068').cil(x + w * .25, h + 1.1, z - d * .2, .7, .7, 1.1, '#3a7ac8', 10);
      }
    } else if (tipo === 'industrial'){
      casa(cx, cz - 13, 50, 22, 9, pega(['#b0a890', '#9aa0a8', '#a8a090']), '#8a8e92', {rh: 2.5});
      casa(cx, cz + 15, 46, 18, 8, pega(['#b0a890', '#9aa0a8', '#a8a090']), '#7a7e82', {rh: 2});
      m.caixa(cx - 10, 2.2, cz - 1.95, 8, 4.4, .1, '#4a4e54').caixa(cx + 10, 2.2, cz - 1.95, 8, 4.4, .1, '#4a4e54');
    } else if (tipo === 'porto'){
      for (const a of [-1, 1]) for (let k = -1; k <= 1; k++) for (const b of [-1, 1]) container(cx + a * 15, cz + k * 16 + b * 1.4, 12.2, 2.5, 1 + ri(3));
    } else if (tipo === 'oeste'){
      for (const a of [-1, 1]) for (const b of [-1, 1]){
        const [x, z] = L(a * 14.5, b * 14.5);
        if (R() < .5) predio(x, z, rnd(16, 24), rnd(16, 24), rnd(8, 22), pega(CINZA.concat(PASTEL)), {topo: R() < .5}); else { casa(x, z, rnd(11, 14), rnd(10, 13), rnd(3.5, 6), pega(PASTEL), pega(TELHA)); arvore(x + a * 10, z - b * 10); }
      }
    } else if (tipo === 'delegacia'){
      predio(40, 56, 42, 22, 9.5, '#e6eaee', {topo: true, borda: '#1a3a8a'});
      m.caixa(40, 3.6, 56, 42.12, 1.1, 22.12, '#1a3a8a');
      m.caixa(40, 4.2, 43.4, 12, .3, 3.4, '#dde2e8').cil(35, 2.1, 42.2, .2, .2, 4.2, '#c8ccd0').cil(45, 2.1, 42.2, .2, .2, 4.2, '#c8ccd0');
      m.caixa(40, 1.45, 44.98, 3.2, 2.9, .1, '#2a3a5a');
      placa('DELEGACIA DE POLÍCIA', 40, 7.3, 44.8, PI, 16, 2, '#1a3a8a', '#ffffff');
      m.cil(58, 5, 40, .1, .1, 10, '#c8ccd0'); m.caixa(58.9, 9.2, 40, 1.8, 1.1, .05, '#1a3a8a');
      linhasVagas(14, 30, 30, 5, 4); linhasVagas(50, 66, 30, 5, 4);
      carroParado('viatura', null, 16, 30, 0); carroParado('viatura', null, 24, 30, 0); carroParado('suv', null, 56, 30, 0); carroParado('viatura', null, 64, 30, 0);
      local('Delegacia', 40, 14, []);
    } else if (tipo === 'hospital'){
      predio(-120, 134, 44, 24, 15, '#eef0f0', {topo: true, borda: '#c83a3a'});
      m.caixa(-120, 4.2, 120.2, 12, .3, 4, '#dde2e8').caixa(-120, 1.45, 121.95, 4, 2.9, .1, '#2a4a5a');
      placa('HOSPITAL', -120, 9.5, 121.8, PI, 12, 2.2, '#ffffff', '#c83a3a');
      placa('+', -134, 12, 121.8, PI, 2.4, 2.4, '#c83a3a', '#ffffff'); placa('+', -106, 12, 121.8, PI, 2.4, 2.4, '#c83a3a', '#ffffff');
      carroParado('ambul', null, -100, 112, PI / 2);
    } else if (tipo === 'banco'){
      predio(-40, -52, 36, 22, 20, '#5a7a9a', {topo: true, pis: 3.4, jh: 2});
      for (let k = -2; k <= 2; k++){ m.cil(-40 + k * 6, 2.5, -40.2, .45, .45, 5, '#e8e4d8', 10); circulo(-40 + k * 6, -40.2, .45, 5, 'coluna'); }
      m.caixa(-40, 5.2, -40.2, 34, .5, 3, '#e8e4d8').caixa(-40, 1.6, -40.95, 4, 3.2, .1, '#1a2a3a');
      placa('BANCO SÃO BENTO', -40, 7.2, -40.85, 0, 16, 2, '#0a3a2a', '#ffd84a');
      local('Banco São Bento', -40, -30, ['banco']);
    } else if (tipo === 'praca'){
      m.caixa(cx, .14, cz, 6, .02, 58, '#c8b890').caixa(cx, .14, cz, 58, .02, 6, '#c8b890');
      m.cil(cx, .4, cz, 4.2, 4.4, .8, '#a0a0a0', 18).cil(cx, .82, cz, 3.7, 3.7, .06, '#5ab0e0', 18).cil(cx, 1.6, cz, .4, .6, 2.4, '#a8a8a8', 8).cil(cx, 2.9, cz, 1.2, .3, .3, '#a8a8a8', 10);
      circulo(cx, cz, 4.4, .8, 'fonte');
      for (let k = 0; k < 10; k++){ const a = k / 10 * TAU + .3; arvore(cx + Math.cos(a) * rnd(18, 24), cz + Math.sin(a) * rnd(18, 24)); }
      for (const s of [-1, 1]){ banco_(cx + s * 8, cz + 5, 0); banco_(cx + s * 8, cz - 5, 0); banco_(cx + 5, cz + s * 8, 1); banco_(cx - 5, cz + s * 8, 1); }
      local('Praça da Matriz', cx, cz + 10, ['trafico', 'furto', 'vandalismo', 'assalto']); local('Praça da Matriz', cx - 12, cz - 6, ['trafico', 'furto', 'vandalismo']);
    } else if (tipo === 'shopping'){
      predio(120, 132, 54, 32, 13, '#d8d0c8', {topo: true, borda: '#8a2a5a', jh: 2.4, pis: 5});
      placa('SHOPPING SÃO BENTO', 120, 10.5, 115.8, PI, 22, 2.4, '#8a2a5a', '#ffffff');
      m.caixa(120, 1.6, 115.95, 8, 3.2, .1, '#2a3a4a');
      linhasVagas(96, 144, 100, 5, 4.2);
      carroParado('carro', '#c83a3a', 104.2, 100, 0); carroParado('hatch', '#3a6ac8', 116.8, 100, PI); carroParado('carro', '#e8e8e8', 133.6, 100, 0);
      local('Shopping São Bento', 120, 108, ['furto', 'assalto', 'roubo_carro']);
    } else if (tipo === 'mercado'){
      predio(-200, -52, 40, 22, 7, '#e8d8b0', {topo: true, borda: '#c83a2a', jh: 2, pis: 8});
      placa('SUPERMERCADO', -200, 5.6, -40.85, 0, 14, 2, '#c83a2a', '#ffffff');
      m.caixa(-200, 1.6, -40.95, 6, 3.2, .1, '#2a3a4a');
      linhasVagas(-220, -180, -26, 5, 4.4); carroParado('pickup', '#4a6a3a', -211.2, -26, PI); carroParado('hatch', '#e8c84a', -193.6, -26, 0);
      local('Supermercado Bom Preço', -200, -36, ['loja', 'furto']);
    } else if (tipo === 'posto'){
      m.caixa(120, 5.6, -182, 24, .6, 14, '#f0f0f0').caixa(120, 5.15, -182, 24.1, .3, 14.1, '#2a8a4a');
      for (const a of [-1, 1]) for (const b of [-1, 1]){ m.cil(120 + a * 9, 2.7, -182 + b * 4.5, .28, .28, 5.4, '#d8d8d8'); circulo(120 + a * 9, -182 + b * 4.5, .3, 5.4, 'coluna'); }
      for (const a of [-1, 0, 1]){ m.caixa(120 + a * 6, .8, -182, 1, 1.6, .6, '#e83a3a').caixa(120 + a * 6, 1.4, -182, 1.04, .3, .64, '#ffffff'); solido(119.5 + a * 6, -182.3, 120.5 + a * 6, -181.7, 1.6, 'bomba'); }
      predio(120, -214, 22, 12, 4.5, '#f0e8d8', {jh: 1.8, pis: 6, topo: true, borda: '#2a8a4a'});
      placa('POSTO AURORA', 120, 6.4, -175, PI, 10, 1.6, '#2a8a4a', '#ffffff'); placa('CONVENIÊNCIA', 120, 3.6, -207.85, 0, 8, 1.2, '#ffffff', '#2a8a4a');
      local('Posto Aurora', 112, -200, ['loja', 'roubo_carro']);
    } else if (tipo === 'parque'){
      m.cil(-200, .16, 200, 14, 14, .06, '#4a90b0', 28); circulo(-200, 200, 13.6, .4, 'lago');
      m.caixa(-200, .15, 176, 4, .02, 16, '#c8b890');
      for (let k = 0; k < 16; k++){ const a = k / 16 * TAU, r = rnd(17, 26); arvore(-200 + Math.cos(a) * r, 200 + Math.sin(a) * r); }
      banco_(-206, 182, 0); banco_(-194, 182, 0);
      local('Parque do Lago', -200, 178, ['trafico', 'assalto', 'furto']);
    } else if (tipo === 'cadeia'){
      const parede = '#b8b0a0', h = 6;
      solido(253.4, -306, 254.6, -284, h, 'muro'); solido(253.4, -276, 254.6, -254, h, 'muro');
      solido(305.4, -306, 306.6, -254, h, 'muro'); solido(254, -306.6, 306, -305.4, h, 'muro'); solido(254, -254.6, 306, -253.4, h, 'muro');
      m.caixa(254, h / 2, -295, 1.2, h, 22, parede).caixa(254, h / 2, -265, 1.2, h, 22, parede).caixa(306, h / 2, -280, 1.2, h, 52.4, parede).caixa(280, h / 2, -306, 52, h, 1.2, parede).caixa(280, h / 2, -254, 52, h, 1.2, parede);
      for (const [x0, z0, x1, z1] of [[254, -306, 254, -254], [306, -306, 306, -254], [254, -306, 306, -306], [254, -254, 306, -254]]) for (let t = 0; t <= 1.0001; t += 1 / 26) m.caixa(mist(x0, x1, t), h + .35, mist(z0, z1, t), .14, .7, .14, '#5a5a5a');
      m.caixa(254, h + .8, -280, 1.6, 1.6, 9.6, '#8a8478');
      placa('PRESÍDIO ESTADUAL', 253.1, h + .8, -280, -PI / 2, 9.2, 1.4, '#3a3a3a', '#ffd84a');
      for (const [x, z] of [[254, -306], [306, -306], [254, -254], [306, -254]]){
        m.cil(x, 4.5, z, 1.4, 1.7, 9, '#a8a090', 8).caixa(x, 10, z, 3.6, 2.2, 3.6, '#8a8478').caixa(x, 11.3, z, 4.2, .4, 4.2, '#5a5a5a');
        malhaEm(x, z, true).caixa(x, 10.2, z, 3.7, .8, 3.7, '#9a9a9a'); circulo(x, z, 1.7, 9, 'torre');
      }
      predio(297, -280, 14, 44, 6.5, '#a8a294', {jh: .6, pis: 3.2, ini: 2.4});
      for (let z = -300; z <= -260; z += 1.1) m.caixa(289.92, 1.4, z, .1, 2.6, .08, '#3a3a3a');
      for (let z = -300; z <= -260; z += 5.5) m.caixa(289.9, 1.4, z, .14, 2.8, .2, '#6a6a6a');
      predio(263, -296, 12, 9, 4.2, '#c8c0b0', {jh: 1, pis: 5, topo: true, borda: '#3a3a3a'});
      m.caixa(263, 1.2, -291.45, 1.6, 2.4, .1, '#3a2a1e'); placa('ADMINISTRAÇÃO', 263, 3.3, -291.4, 0, 6, .9, '#3a3a3a', '#ffffff');
      m.caixa(276, .14, -272, 18, .02, 24, '#a8a094');
      m.cil(270, 1.6, -262, .08, .08, 3.2, '#666').cil(282, 1.6, -262, .08, .08, 3.2, '#666');
    }
  }
  // fileira de árvores e morros em volta da cidade (o mar fica a leste)
  for (let t = -340; t <= 340; t += 9){ arvore(-342 + rnd(-2, 2), t); arvore(t, -342 + rnd(-2, 2)); arvore(t, 342 + rnd(-2, 2)); }
  { const mm = new Malha(); for (let k = 0; k < 22; k++){ const a = k / 22 * TAU, r = rnd(430, 520), x = Math.cos(a) * r, z = Math.sin(a) * r; if (x > 300) continue; mm.bola(x, -10, z, rnd(60, 110), pega(['#4a5e3a', '#56683e', '#40543a']), {det: 1, sy: rnd(.35, .6)}); } grupo.add(mm.mesh()); }

  for (const m of pedacos.values()) if (m.p.length) grupo.add(m.mesh(m.jan ? mats.jan : mats.cor));

  /* ---------- lugares e caminhos ---------- */
  const no = (i, j) => ({i, j, x: RX(i), z: RX(j)});
  const noPerto = (x, z) => no(lim(Math.round((x + 320) / BL), 0, 8), lim(Math.round((z + 320) / BL), 0, 8));
  function vizinhos(n){ const r = []; if (n.i > 0) r.push(no(n.i - 1, n.j)); if (n.i < 8) r.push(no(n.i + 1, n.j)); if (n.j > 0) r.push(no(n.i, n.j - 1)); if (n.j < 8) r.push(no(n.i, n.j + 1)); return r; }
  /* ponto na calçada ao redor de um quarteirão (s de 0 a 8·PR) */
  function calcada(bi, bj, s){
    const P = PR, per = 8 * P; s = ((s % per) + per) % per; const seg = Math.floor(s / (2 * P)), u = s % (2 * P) - P, cx = BC(bi), cz = BC(bj);
    if (seg === 0) return {x: cx + u, z: cz - P, h: PI / 2};
    if (seg === 1) return {x: cx + P, z: cz + u, h: 0};
    if (seg === 2) return {x: cx - u, z: cz + P, h: -PI / 2};
    return {x: cx - P, z: cz - u, h: PI};
  }
  /* faixa da rua mais perto (mão direita), com o rumo do trânsito */
  function pontoRua(x, z){
    const i = lim(Math.round((x + 320) / BL), 0, 8), j = lim(Math.round((z + 320) / BL), 0, 8);
    if (Math.abs(x - RX(i)) < Math.abs(z - RX(j))){ const s = x > RX(i) ? 1 : -1; return {x: RX(i) + s * 3.5, z: lim(z, -316, 316), h: s < 0 ? 0 : PI}; }
    const s = z > RX(j) ? 1 : -1; return {x: lim(x, -316, 316), z: RX(j) + s * 3.5, h: s > 0 ? PI / 2 : -PI / 2};
  }
  const naRua = (x, z) => { const i = Math.round((x + 320) / BL), j = Math.round((z + 320) / BL); return (i >= 0 && i <= 8 && Math.abs(x - RX(i)) < 7) || (j >= 0 && j <= 8 && Math.abs(z - RX(j)) < 7); };

  /* ---------- modelos: pessoas ---------- */
  const cacheP = new Map();
  function geoPessoa(c){
    const k = JSON.stringify(c);
    let G = cacheP.get(k); if (G) return G;
    const s = c.larg || 1;
    const tr = new Malha().caixa(0, .4, 0, .56 * s, .72, .32 * s, c.camisa).caixa(0, .04, 0, .52 * s, .14, .3 * s, c.calca);
    if (c.colete) tr.caixa(0, .44, 0, .6 * s, .5, .36 * s, c.colete).caixa(.14, .58, .185 * s, .1, .08, .02, '#e8c040');
    if (c.cinto) tr.caixa(0, .1, 0, .58 * s, .08, .34 * s, c.cinto);
    const cab = new Malha().caixa(0, .18, 0, .32, .34, .32, c.pele).caixa(0, .37, -.02, .34, .08, .36, c.cabelo).caixa(0, .24, -.16, .34, .24, .06, c.cabelo)
      .caixa(-.075, .2, .165, .05, .05, .02, '#1a1a1a').caixa(.075, .2, .165, .05, .05, .02, '#1a1a1a');
    if (c.chapeu === 'quepe') cab.caixa(0, .4, 0, .37, .1, .38, c.chapeuCor).caixa(0, .36, .21, .32, .04, .14, '#111').caixa(0, .4, .195, .08, .06, .02, '#e8c040');
    else if (c.chapeu === 'bone') cab.caixa(0, .39, 0, .35, .09, .36, c.chapeuCor).caixa(0, .36, .23, .3, .03, .16, c.chapeuCor);
    else if (c.chapeu === 'capuz') cab.caixa(0, .4, -.02, .38, .06, .38, c.chapeuCor).caixa(0, .22, -.19, .38, .4, .06, c.chapeuCor).caixa(.185, .23, -.02, .04, .38, .36, c.chapeuCor).caixa(-.185, .23, -.02, .04, .38, .36, c.chapeuCor);
    else if (c.chapeu === 'touca') cab.caixa(0, .38, -.01, .35, .12, .35, c.chapeuCor);
    if (c.mascara) cab.caixa(0, .1, .17, .3, .14, .03, c.mascara);
    const br = new Malha().caixa(0, -.18, 0, .17, .38, .18, c.manga || c.camisa).caixa(0, -.5, 0, .14, .3, .15, c.pele);
    const pe = new Malha().caixa(0, -.4, 0, .22, .8, .24, c.calca).caixa(0, -.85, .05, .23, .1, .32, c.sapato || '#2a2420');
    G = {tr: tr.geo(), cab: cab.geo(), br: br.geo(), pe: pe.geo()}; cacheP.set(k, G); return G;
  }
  function pessoa(c){
    const G = geoPessoa(c), s = c.larg || 1, g = new T.Group(), corpo = new T.Group(); corpo.position.y = .9; g.add(corpo);
    const tr = new T.Mesh(G.tr, mats.cor), cab = new T.Mesh(G.cab, mats.cor); cab.position.y = .78; corpo.add(tr, cab);
    const bE = new T.Mesh(G.br, mats.cor), bD = new T.Mesh(G.br, mats.cor); bE.position.set(.36 * s, .7, 0); bD.position.set(-.36 * s, .7, 0); corpo.add(bE, bD);
    const pE = new T.Mesh(G.pe, mats.cor), pD = new T.Mesh(G.pe, mats.cor); pE.position.x = .14 * s; pD.position.x = -.14 * s; corpo.add(pE, pD);
    const mao = new T.Group(); mao.position.y = -.62; bD.add(mao);
    g.scale.setScalar(c.alt || .92);
    return {g, corpo, cab, bE, bD, pE, pD, mao};
  }

  /* ---------- modelos: veículos (frente para +z) ---------- */
  function geoVeiculo(tipo, cor){
    const k = tipo + cor; let G = cacheV.get(k); if (G) return G;
    const D = VD[tipo], m = new Malha(), w = D.w, L = D.l, y0 = .32;
    let teto = 1.5;
    if (D.moto){
      m.cil(0, .34, L * .36, .32, .32, .14, preto, 12, {rz: PI / 2}).cil(0, .34, -L * .36, .32, .32, .14, preto, 12, {rz: PI / 2})
        .caixa(0, .62, 0, .34, .34, 1.2, cor).caixa(0, .86, -.25, .3, .12, .7, '#1a1a1a').caixa(0, .95, .6, .54, .36, .2, cor)
        .caixa(0, 1.2, .64, .46, .22, .04, '#9ab0c0').caixa(0, .62, -.78, .32, .22, .5, cor).caixa(0, .55, .78, .06, .5, .06, '#888', {rx: .3})
        .caixa(.32, 1.0, .48, .3, .05, .05, '#222').caixa(-.32, 1.0, .48, .3, .05, .05, '#222');
      teto = 1.1;
    } else if (D.van){
      const hb = 1.75; m.caixa(0, y0 + hb / 2, 0, w, hb, L, cor).caixa(0, y0 + 1.25, L / 2 + .01, w * .86, .62, .04, vidro);
      for (const s of [-1, 1]) m.caixa(s * (w / 2 + .01), y0 + 1.25, L * .34, .04, .55, 1.1, vidro);
      if (D.faixa) for (const s of [-1, 1]) m.caixa(s * (w / 2 + .012), y0 + .75, 0, .02, .22, L * .9, D.faixa);
      if (D.grade) for (const s of [-1, 1]){ m.caixa(s * (w / 2 + .012), y0 + 1.25, -L * .2, .02, .5, 1.8, '#1a1a1a'); for (let q = -3; q <= 3; q++) m.caixa(s * (w / 2 + .025), y0 + 1.25, -L * .2 + q * .26, .02, .5, .05, '#b0b0b0'); }
      teto = y0 + hb;
    } else {
      const hb = D.hb, cl = L * D.cab, cz = L * D.cz, ch = D.ch;
      m.caixa(0, y0 + hb / 2, 0, w, hb, L, cor).caixa(0, y0 + hb + ch / 2, cz, w * .9, ch, cl, vidro).caixa(0, y0 + hb + ch + .04, cz, w * .88, .08, cl * .94, cor);
      m.caixa(0, y0 + hb + ch * .5, cz, w * .92, ch * .2, cl * .3, cor);
      if (D.cacamba){ m.caixa(w / 2 - .06, y0 + hb + .22, -L * .25, .1, .44, L * .46, cor).caixa(-w / 2 + .06, y0 + hb + .22, -L * .25, .1, .44, L * .46, cor).caixa(0, y0 + hb + .22, -L / 2 + .05, w, .44, .1, cor); }
      if (D.faixa) for (const s of [-1, 1]) m.caixa(s * (w / 2 + .01), y0 + hb * .5, 0, .02, .18, L * .82, D.faixa);
      if (D.pol) m.caixa(0, y0 + hb + .01, L * .32, w * .7, .02, L * .2, D.faixa || '#222');
      teto = y0 + hb + ch + .08;
    }
    if (!D.moto){
      for (const a of [-1, 1]) for (const b of [-1, 1]) m.cil(a * (w / 2 - .08), .36, b * L * .32, .36, .36, .26, preto, 10, {rz: PI / 2}).cil(a * (w / 2 - .02), .36, b * L * .32, .18, .18, .26, '#9a9a9a', 8, {rz: PI / 2});
      m.caixa(0, y0 + .1, L / 2, w + .04, .2, .14, '#2a2a2a').caixa(0, y0 + .1, -L / 2, w + .04, .2, .14, '#2a2a2a');
    }
    const luz = new Malha();
    if (D.moto) luz.caixa(0, .98, .71, .16, .12, .04, '#fff4c8').caixa(0, .75, -1.04, .16, .08, .04, '#d02020');
    else for (const s of [-1, 1]) luz.caixa(s * w * .32, y0 + (D.van ? .55 : D.hb * .62), L / 2 + .02, .38, .16, .04, '#fff4c8').caixa(s * w * .34, y0 + (D.van ? .55 : D.hb * .62), -L / 2 - .02, .34, .14, .04, '#d02020');
    if (D.pol && !D.moto) m.caixa(0, teto + .06, D.van ? L * .3 : L * D.cz, w * .62, .1, .34, '#222');
    G = {m: m.geo(), luz: luz.geo(), teto, w, L}; cacheV.set(k, G); return G;
  }
  function veiculo(tipo, cor){
    const D = VD[tipo]; cor = cor || D.pol || pega(PAL_CIV);
    const G = geoVeiculo(tipo, cor), g = new T.Group(), corpo = new T.Group(); g.add(corpo);
    corpo.add(new T.Mesh(G.m, mats.cor), new T.Mesh(G.luz, mats.luz));
    let sir = null;
    if (D.pol){
      const a = new T.Mesh(new T.BoxGeometry(D.moto ? .12 : G.w * .26, .14, D.moto ? .12 : .3), new T.MeshBasicMaterial({color: '#ff2a2a'}));
      const b = new T.Mesh(a.geometry, new T.MeshBasicMaterial({color: '#2a5aff'}));
      if (D.moto){ a.position.set(.14, 1.02, -.96); b.position.set(-.14, 1.02, -.96); }
      else { const zz = D.van ? G.L * .3 : G.L * D.cz; a.position.set(G.w * .16, G.teto + .16, zz); b.position.set(-G.w * .16, G.teto + .16, zz); }
      corpo.add(a, b); sir = [a, b];
      if (!D.moto) for (const s of [-1, 1]){ const p = new T.Mesh(new T.PlaneGeometry(1.5, .32), new T.MeshBasicMaterial({map: texTexto(tipo === 'ambul' ? 'AMBULÂNCIA' : 'POLÍCIA', D.pol, tipo === 'suv' ? '#e8c040' : tipo === 'ambul' ? '#c83a3a' : '#1a3a8a', 512), transparent: false})); p.position.set(s * (G.w / 2 + .03), D.van ? (D.grade ? 1.85 : 1.25) : .32 + D.hb * .8, D.van ? -G.L * .2 : -.1); p.rotation.y = s * PI / 2; corpo.add(p); }
    }
    return {g, corpo, sir, L: G.L, W: G.w, teto: G.teto};
  }

  /* ---------- modelos: armas (na mão, apontando para -Y) ---------- */
  function arma(id){
    const m = new Malha();
    if (id === 'cassetete') m.cil(0, -.32, 0, .028, .03, .66, '#1a1a1a', 6).cil(0, -.1, .08, .02, .02, .16, '#1a1a1a', 6, {rx: PI / 2});
    else if (id === 'taser') m.caixa(0, -.1, .04, .06, .22, .1, '#e8c020').caixa(0, -.22, .04, .05, .04, .08, '#222').caixa(0, .02, -.04, .055, .1, .14, '#222', {rx: .25});
    else if (id === 'pistola') m.caixa(0, -.12, .05, .06, .28, .09, '#2e2e32').caixa(0, .01, -.05, .055, .1, .16, '#3a3a40', {rx: .25});
    else if (id === 'espingarda') m.caixa(0, -.32, .05, .07, .74, .08, '#2a2a2e').cil(0, -.82, .08, .03, .03, .3, '#1e1e22', 6).caixa(0, .16, 0, .08, .4, .12, '#3a3a3a').caixa(0, -.3, .13, .07, .32, .06, '#4a4a4a');
    else if (id === 'fuzil') m.caixa(0, -.25, .04, .07, .7, .1, '#3a3e36').cil(0, -.78, .06, .025, .025, .4, '#1e1e22', 6).caixa(0, .18, 0, .07, .36, .14, '#2e322a').caixa(0, -.2, -.11, .06, .1, .24, '#2a2a2e', {rx: .25}).caixa(0, -.3, .14, .05, .2, .05, '#1e1e22');
    else if (id === 'faca') m.caixa(0, -.03, 0, .04, .12, .05, '#2a2220').caixa(0, -.21, 0, .015, .26, .05, '#c8ccd0');
    else if (id === 'spray') m.cil(0, -.08, 0, .045, .045, .2, '#e84a8a', 8).cil(0, -.2, 0, .015, .015, .04, '#222', 6);
    else return null;
    return m.mesh();
  }

  return {grupo, mats, Malha, BL, NR, LIM, PR, RX, BC, BLOCOS, DP, HOSP, CAD, LOCAIS, AVS, RUAS, ESP, PLACAS,
    empurra, raio, visivel, solido, circulo, consulta, endereco, bairroEm, blocoDe, bairroDe, no, noPerto, vizinhos, calcada, pontoRua, naRua,
    pessoa, veiculo, VD, arma, placa, texTexto, lim, mist};
}
