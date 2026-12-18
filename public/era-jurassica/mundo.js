/* Era Jurássica — mundo: relevo, mar, rios, lago, vulcão, cânions, vegetação, recursos, colisão e modelos 3D
   (personagem personalizável, dinossauros articulados, ferramentas e construções).
   Tudo sai de uma semente fixa: os ids das árvores, pedras e recursos são os mesmos em qualquer aparelho. */
function criaMundo(T, leve){
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const lim = (v, a, b) => v < a ? a : v > b ? b : v, mist = (a, b, k) => a + (b - a) * k;
  const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function semente(s){ let a = s >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const R = semente(1907), rnd = (a, b) => a + R() * (b - a);
  function h2(i, j){ let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function ruido(x, z){
    const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    return mist(mist(h2(i, j), h2(i + 1, j), u), mist(h2(i, j + 1), h2(i + 1, j + 1), u), v) * 2 - 1;
  }
  function fbm(x, z, o){ let s = 0, a = 1, f = 1, n = 0; for (let k = 0; k < o; k++){ s += ruido(x * f + k * 17.3, z * f - k * 9.1) * a; n += a; a *= .5; f *= 2.03; } return s / n; }

  const mats = {
    cor: new T.MeshLambertMaterial({vertexColors: true}),
    duplo: new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}),
    plano: new T.MeshPhongMaterial({vertexColors: true, flatShading: true, shininess: 0, specular: 0x000000}),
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
    geo(){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
    mesh(mat){ return new T.Mesh(this.geo(), mat || mats.cor); }
  }

  /* ---------- colisão: círculos e caixas numa grade ---------- */
  const CEL = 16, grade = new Map(); let carimbo = 0;
  const ck = (i, j) => (i + 100) * 512 + (j + 100);
  function registra(s){
    s.cel = [];
    for (let i = Math.floor(s.x0 / CEL); i <= Math.floor(s.x1 / CEL); i++) for (let j = Math.floor(s.z0 / CEL); j <= Math.floor(s.z1 / CEL); j++){
      const k = ck(i, j); let a = grade.get(k); if (!a) grade.set(k, a = []); a.push(s); s.cel.push(k);
    }
    return s;
  }
  function solido(x0, z0, x1, z1, h, tipo, ref){ return registra({x0, z0, x1, z1, h, tipo, ref}); }
  function circulo(x, z, r, h, tipo, ref){ return registra({c: true, x, z, r, x0: x - r, z0: z - r, x1: x + r, z1: z + r, h, tipo, ref}); }
  function tira(s){ if (!s) return; for (const k of s.cel || []){ const a = grade.get(k), i = a ? a.indexOf(s) : -1; if (i >= 0) a.splice(i, 1); } s.cel = []; }
  function consulta(x0, z0, x1, z1, fn){
    const st = ++carimbo;
    for (let i = Math.floor(x0 / CEL); i <= Math.floor(x1 / CEL); i++) for (let j = Math.floor(z0 / CEL); j <= Math.floor(z1 / CEL); j++){
      const a = grade.get(ck(i, j)); if (!a) continue;
      for (const s of a){ if (s.st === st) continue; s.st = st; fn(s); }
    }
  }
  function livre(x, z, r){
    let ok = true;
    consulta(x - r, z - r, x + r, z + r, s => {
      if (!ok) return;
      if (s.c){ if (Math.hypot(x - s.x, z - s.z) < s.r + r) ok = false; }
      else if (x + r > s.x0 && x - r < s.x1 && z + r > s.z0 && z - r < s.z1) ok = false;
    });
    return ok;
  }
  /* empurra um círculo para fora dos sólidos (ignora o que for mais baixo que "pula") */
  function empurra(o, r, pula){
    let bate = null;
    consulta(o.x - r, o.z - r, o.x + r, o.z + r, s => {
      if (pula && s.h < pula) return;
      if (s.c){ const dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz), m = r + s.r; if (d < m && d > 1e-4){ o.x += dx / d * (m - d); o.z += dz / d * (m - d); bate = s; } return; }
      const cx = lim(o.x, s.x0, s.x1), cz = lim(o.z, s.z0, s.z1), dx = o.x - cx, dz = o.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) return;
      if (d2 > 1e-8){ const d = Math.sqrt(d2), k = (r - d) / d; o.x += dx * k; o.z += dz * k; }
      else { const e = [o.x - s.x0, s.x1 - o.x, o.z - s.z0, s.z1 - o.z], m = Math.min(...e); if (m === e[0]) o.x = s.x0 - r; else if (m === e[1]) o.x = s.x1 + r; else if (m === e[2]) o.z = s.z0 - r; else o.z = s.z1 + r; }
      bate = s;
    });
    return bate;
  }

  /* ---------- o vale ---------- */
  const RAIO = 470, M = 600, LADO = M * 2;
  const raioCosta = a => RAIO + 48 * Math.sin(3 * a + .7) + 30 * Math.sin(5 * a + 2.2) + 14 * Math.sin(11 * a + .3) + 8 * Math.sin(17 * a + 1.1);
  const pol = (a, k) => { const r = raioCosta(a) * k; return {x: Math.cos(a) * r, z: Math.sin(a) * r}; };
  const VULCAO = {x: 30, z: -300, r: 160, h: 104};
  const LAGO = {x: -40, z: 60, r: 48};
  const PANTANO = {x: 290, z: 60, r: 125};
  const FLORESTA = {x: -270, z: 60, r: 210};
  const MESAS = {x: -230, z: -250, r: 135};
  const PLANICIE = {x: 180, z: 230, r: 190};
  const PRAIA = pol(PI / 2 - .08, .9);
  const RIOS = [
    [[18, -150], [-8, -60], [-40, 60]],
    [[-40, 60], [12, 150], [70, 255], [52, 360], [70, 560]],
  ];
  function distRio(x, z){
    let m = 1e9;
    for (const r of RIOS) for (let i = 0; i < r.length - 1; i++){
      const [ax, az] = r[i], [bx, bz] = r[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      const t = lim(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < m) m = d;
    }
    return m + ruido(x * .05, z * .05) * 2.5;
  }
  const mesaK = (x, z) => { const m = fbm(x * .018 + 50, z * .018 - 30, 3); return suave(-.02, .1, m); };

  function altCru(x, z){
    const a = Math.atan2(z, x), d = Math.hypot(x, z), rc = raioCosta(a), e = (rc - d) / rc;
    const n = fbm(x * .009 + 3, z * .009 - 7, 4);
    let h;
    if (e < 0) h = Math.max(-14, -1.1 + e * 60 + n);
    else h = mist(-1.1, 1.5, suave(0, .045, e)) + suave(.03, .2, e) * (4 + (n + .3) * 10 + fbm(x * .04, z * .04, 2) * 2.2);
    const dm = Math.hypot(x - MESAS.x, z - MESAS.z);
    if (dm < MESAS.r + 50){ const k = suave(MESAS.r + 50, MESAS.r - 30, dm) * suave(0, .12, e); const m = mesaK(x, z); h += k * (6 + m * 24 + fbm(x * .1, z * .1, 2) * 1.2); }
    const dv = Math.hypot(x - VULCAO.x, z - VULCAO.z);
    if (dv < VULCAO.r){
      h += VULCAO.h * Math.pow(1 - dv / VULCAO.r, 1.7) * (1 + fbm(x * .04, z * .04, 2) * .14);
      if (dv < 27) h -= Math.pow(1 - dv / 27, 1.25) * 42;
    }
    const dp = Math.hypot(x - PANTANO.x, z - PANTANO.z);
    if (dp < PANTANO.r) h = mist(h, .45 + fbm(x * .045, z * .045, 3) * 2.1, suave(PANTANO.r, PANTANO.r * .55, dp));
    const dl = Math.hypot(x - LAGO.x, z - LAGO.z);
    if (dl < LAGO.r + 36){ const alvo = dl < LAGO.r ? -3.6 * (1 - dl / LAGO.r) - .7 : 1.3; h = mist(h, alvo, suave(LAGO.r + 36, LAGO.r - 4, dl)); }
    const dr = distRio(x, z), w = 6.5;
    if (dr < w + 16 && dv > 30) h = Math.min(h, mist(h, dr < w ? -1.7 : .9, suave(w + 16, w - 1, dr)));
    return h;
  }
  const planos = [];
  function aplaina(p, r0, r1, y){ p.y = y == null ? altCru(p.x, p.z) : y; planos.push({p, r0, r1}); }
  const NINHO = {x: VULCAO.x + 31, z: VULCAO.z + 6};
  aplaina(NINHO, 5, 11); aplaina(PRAIA, 6, 18, 1.9);
  function alt(x, z){
    let h = altCru(x, z);
    for (const q of planos){ const d = Math.hypot(x - q.p.x, z - q.p.z); if (d < q.r1) h = mist(h, q.p.y, suave(q.r1, q.r0, d)); }
    return h;
  }
  const N = leve ? 190 : 250, PASSO = LADO / N, NV = N + 1, H = new Float32Array(NV * NV);
  for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) H[j * NV + i] = alt(-M + i * PASSO, -M + j * PASSO);
  function altura(x, z){
    const gx = (x + M) / PASSO, gz = (z + M) / PASSO;
    if (gx < 0 || gz < 0 || gx >= N || gz >= N) return -14;
    const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, b = j * NV + i;
    const a0 = H[b], b0 = H[b + 1], c0 = H[b + NV], d0 = H[b + NV + 1];
    return fx + fz < 1 ? a0 + (b0 - a0) * fx + (c0 - a0) * fz : d0 + (c0 - d0) * (1 - fx) + (b0 - d0) * (1 - fz);
  }
  const inclEm = (x, z) => Math.hypot(altura(x + 1.5, z) - altura(x - 1.5, z), altura(x, z + 1.5) - altura(x, z - 1.5)) / 3;
  const ehMar = (x, z) => { const a = Math.atan2(z, x); return Math.hypot(x, z) > raioCosta(a) * .985; };
  const LAVA = {x: VULCAO.x, z: VULCAO.z, r: 15, y: 0};
  LAVA.y = altura(VULCAO.x, VULCAO.z) + 2.2;
  const naLava = (x, z) => Math.hypot(x - LAVA.x, z - LAVA.z) < LAVA.r - 1 && altura(x, z) < LAVA.y;

  /* biomas (0..1) */
  function bioma(x, z){
    const f = lim(1.15 - Math.hypot(x - FLORESTA.x, z - FLORESTA.z) / FLORESTA.r + fbm(x * .008 + 9, z * .008, 2) * .7, 0, 1);
    const p = lim(1.2 - Math.hypot(x - PANTANO.x, z - PANTANO.z) / PANTANO.r + fbm(x * .02, z * .02 + 5, 2) * .3, 0, 1);
    const ms = suave(MESAS.r + 40, MESAS.r - 40, Math.hypot(x - MESAS.x, z - MESAS.z));
    const v = suave(VULCAO.r * .95, VULCAO.r * .45, Math.hypot(x - VULCAO.x, z - VULCAO.z));
    const l = suave(LAGO.r + 60, LAGO.r + 10, Math.hypot(x - LAGO.x, z - LAGO.z));
    const h = altura(x, z), pr = h < 2.6 && h > -.2 && !p ? 1 : 0;
    const pl = lim(1 - f - p - ms - v, 0, 1);
    return {floresta: f, pantano: p, mesas: ms, vulcao: v, lago: l, praia: pr, planicie: pl};
  }

  const grupo = new T.Group();
  /* chão: cores fortes por bioma, altura e inclinação; facetado (low poly) */
  {
    const C = s => new T.Color(s);
    const cAreia = C('#f6cf82'), cAreiaM = C('#e8a862'), cFundo = C('#0a6a8a'), cFundo2 = C('#15a8b8');
    const cGrama = C('#5cc63e'), cGrama2 = C('#9ad83e'), cMata = C('#1f9a55'), cMata2 = C('#127a4a');
    const cPant = C('#4a9a5a'), cLodo = C('#7a8a3a'), cRocha = C('#e0663a'), cRocha2 = C('#b8402e'), cTopo = C('#f2a24a');
    const cVulc = C('#5a3448'), cCinza = C('#3a2a3a'), cRio = C('#d8c07a'), out = C('#000'), tmp = C('#000');
    const pos = [], cor = [];
    const corEm = (x, z, h, s) => {
      const b = bioma(x, z), n = ruido(x * .13, z * .13) * .5 + ruido(x * .031, z * .031) * .5;
      if (h < -.3) out.copy(cFundo2).lerp(cFundo, lim(-h / 9, 0, 1));
      else if (h < 2.2 && !b.pantano) out.copy(h < .5 ? cAreiaM : cAreia);
      else {
        out.copy(cGrama).lerp(cGrama2, lim(ruido(x * .012 + 4, z * .012) * .8 + .35, 0, 1) * (.35 + b.planicie * .5));
        out.lerp(tmp.copy(cMata).lerp(cMata2, lim(n + .5, 0, 1)), b.floresta * .95);
        if (b.pantano) out.lerp(tmp.copy(cPant).lerp(cLodo, lim(n + .4, 0, 1)), b.pantano);
        if (h < 2.8 && !b.pantano) out.lerp(cAreia, (2.8 - h) / .6);
        if (b.mesas > .05){ const k = lim(b.mesas * 1.4 * (s > .35 ? 1 : .55), 0, 1); out.lerp(tmp.copy(cRocha).lerp(cRocha2, lim((h % 7) / 7, 0, 1)), k); if (s < .25 && h > 18) out.lerp(cTopo, b.mesas * .5); }
        if (s > .7) out.lerp(cRocha2, lim((s - .7) * 2, 0, .8));
        if (b.vulcao){ out.lerp(cVulc, b.vulcao * .9); if (h > 70) out.lerp(cCinza, lim((h - 70) / 18, 0, 1)); }
      }
      if (h > -.5 && h < 1.6 && distRio(x, z) < 11) out.lerp(cRio, .45);
      out.multiplyScalar(.95 + n * .08);
      return out;
    };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){
      const x0 = -M + i * PASSO, z0 = -M + j * PASSO, x1 = x0 + PASSO, z1 = z0 + PASSO;
      const a = H[j * NV + i], b = H[j * NV + i + 1], c = H[(j + 1) * NV + i], d = H[(j + 1) * NV + i + 1];
      const tris = [[[x0, a, z0], [x0, c, z1], [x1, b, z0]], [[x1, b, z0], [x0, c, z1], [x1, d, z1]]];
      for (const t of tris){
        const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cz = (t[0][2] + t[1][2] + t[2][2]) / 3, ch = (t[0][1] + t[1][1] + t[2][1]) / 3;
        const s = Math.max(Math.abs(t[0][1] - t[1][1]), Math.abs(t[0][1] - t[2][1]), Math.abs(t[1][1] - t[2][1])) / PASSO;
        const k = corEm(cx, cz, ch, s);
        for (const p of t){ pos.push(p[0], p[1], p[2]); cor.push(k.r, k.g, k.b); }
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
    grupo.add(new T.Mesh(g, mats.plano));
  }
  /* água: um só plano (mar, rios, lago e poças do pântano estão abaixo de 0) */
  const agua = new T.Mesh(new T.PlaneGeometry(4000, 4000, 1, 1), new T.MeshPhongMaterial({color: '#22d0d8', transparent: true, opacity: .78, shininess: 90, specular: '#c8fff8'}));
  agua.rotation.x = -PI / 2; agua.position.y = 0; grupo.add(agua);
  const lava = new T.Mesh(new T.CircleGeometry(LAVA.r + 4, 28), new T.MeshBasicMaterial({color: '#ff5a1f'}));
  lava.rotation.x = -PI / 2; lava.position.set(LAVA.x, LAVA.y, LAVA.z); grupo.add(lava);
  const lava2 = new T.Mesh(new T.CircleGeometry(LAVA.r * .55, 20), new T.MeshBasicMaterial({color: '#ffd23f', transparent: true, opacity: .7}));
  lava2.rotation.x = -PI / 2; lava2.position.set(LAVA.x + 2, LAVA.y + .05, LAVA.z - 1); grupo.add(lava2);

  /* ---------- vegetação e recursos (instanciados por pedaço, com ids fixos) ---------- */
  const gConifera = () => { const m = new Malha().cil(0, 2.2, 0, .22, .4, 4.4, '#7a4a2e', 6); [['#147a52', 2.6, 3.4], ['#1f9a62', 2, 5.1], ['#36b874', 1.4, 6.6], ['#5ad08a', .8, 7.9]].forEach(([c, r, y]) => m.cone(0, y, 0, r, 2.6, c, 7)); return m.geo(); };
  const gAraucaria = () => { const m = new Malha().cil(0, 5, 0, .3, .5, 10, '#8a5a3a', 6); m.bola(0, 10.4, 0, 3.4, '#1a8a4a', {det: 0, sy: .32}).bola(0, 11.2, 0, 2.4, '#2aa85a', {det: 0, sy: .35}).bola(0, 9.4, 0, 2.6, '#137040', {det: 0, sy: .3}); for (let k = 0; k < 5; k++){ const a = k / 5 * TAU; m.cil(Math.cos(a) * 1.3, 9.6, Math.sin(a) * 1.3, .07, .1, 2.8, '#7a4a2e', 4, {ry: -a, rz: PI / 2 - .3}); } return m.geo(); };
  const gCica = () => { const m = new Malha().cil(0, .8, 0, .45, .55, 1.6, '#a8743a', 7).cil(0, 1.7, 0, .3, .45, .3, '#c8924a', 7); for (let k = 0; k < 9; k++){ const a = k / 9 * TAU; m.caixa(Math.cos(a) * 1.1, 2.1, Math.sin(a) * 1.1, 2.4, .05, .5, k % 2 ? '#5ad84a' : '#3ab83e', {ry: -a, rz: -.42}); } m.bola(0, 1.95, 0, .28, '#ff7a2a', {det: 0}); return m.geo(); };
  const gFeto = () => { const m = new Malha().cil(0, 1.6, 0, .14, .24, 3.2, '#5a3a2a', 5); for (let k = 0; k < 8; k++){ const a = k / 8 * TAU; m.caixa(Math.cos(a) * 1.2, 3.1, Math.sin(a) * 1.2, 2.6, .04, .6, k % 2 ? '#a8e83a' : '#7ad03a', {ry: -a, rz: -.5}); } return m.geo(); };
  const gArbusto = () => new Malha().bola(0, .6, 0, .85, '#2aa84a', {det: 0, sy: .8}).bola(.55, .5, .3, .6, '#3ac05a', {det: 0}).bola(-.5, .45, -.25, .62, '#1f9040', {det: 0}).geo();
  const gBagas = () => { const m = new Malha(); [[.3, 1, .5], [-.45, .85, .42], [.65, .72, -.3], [-.2, 1.05, -.52], [.8, .55, .48], [-.8, .55, -.1], [.1, 1.18, .1], [.42, .75, .8]].forEach(([x, y, z], i) => m.bola(x, y, z, .13, i % 3 ? '#ff2d8a' : '#ff8a1a', {det: 0})); return m.geo(); };
  const gPedra = () => new Malha().bola(0, .55, 0, 1.25, '#d86a4a', {det: 0, sx: 1.2, sy: .85}).bola(.75, .35, .4, .75, '#b8483a', {det: 0}).bola(-.5, .3, -.5, .6, '#e8845a', {det: 0}).geo();
  const gSilex = () => { const m = new Malha().bola(0, .3, 0, .7, '#4a4a7a', {det: 0, sy: .6}); [[.2, .7, .1, .3, 1.3], [-.3, .6, -.2, .25, 1], [.4, .5, -.35, .2, .8], [-.1, .55, .4, .22, .9]].forEach(([x, y, z, r, h], i) => m.cone(x, y, z, r, h, i % 2 ? '#5ab8ff' : '#8a7aff', 4, {rx: x, rz: -z})); return m.geo(); };
  const gJunco = () => { const m = new Malha(); for (let i = 0; i < 8; i++){ const x = Math.cos(i * 2.4) * .3, z = Math.sin(i * 2.4) * .3, h = 1.3 + (i % 3) * .3; m.cil(x, h / 2, z, .03, .04, h, '#7ad04a', 3, {rx: Math.sin(i) * .15, rz: Math.cos(i) * .15}); if (i % 2) m.cil(x, h, z, .07, .07, .3, '#8a5a2a', 5); } return m.geo(); };
  const gErvas = () => { const m = new Malha(); for (let i = 0; i < 5; i++){ const x = Math.cos(i * 1.3) * .22, z = Math.sin(i * 1.3) * .22; m.cil(x, .28, z, .02, .03, .56, '#3a9a3a', 3).bola(x, .6, z, .12, i % 2 ? '#b04ae0' : '#e05ad8', {det: 0}); } return m.geo(); };
  const gOssos = () => { const m = new Malha(), c = '#f6ecd6'; m.cil(0, .35, 0, .14, .16, 4.4, c, 6, {rx: PI / 2}); for (let k = -3; k <= 3; k++){ m.cil(.55, .55, k * .55, .06, .08, 1.4, c, 4, {rz: -.9}).cil(-.55, .55, k * .55, .06, .08, 1.4, c, 4, {rz: .9}); } m.bola(0, .5, 2.6, .55, c, {det: 0, sz: 1.5}).bola(.25, .62, 2.7, .12, '#3a2a2a', {det: 0}); return m.geo(); };
  const gFlores = () => { const m = new Malha(), cs = ['#ff4a6a', '#ffd23f', '#ff8ad8', '#5ad2ff', '#ffffff', '#ff8a2a']; for (let i = 0; i < 7; i++){ const x = Math.cos(i * 2.1) * .6, z = Math.sin(i * 2.1) * .6; m.cil(x, .2, z, .015, .02, .4, '#3a9a3a', 3).bola(x, .42, z, .11, cs[(i * 5) % cs.length], {det: 0, sy: .55}); } return m.geo(); };
  const gGrama = () => { const m = new Malha(); for (let i = 0; i < 6; i++) m.cone(Math.cos(i * 2.4) * .3, .35, Math.sin(i * 2.4) * .3, .07, .75, i % 2 ? '#a8e04a' : '#6ac83a', 3, {rx: Math.sin(i * 1.7) * .3, rz: Math.cos(i * 1.3) * .3}); return m.geo(); };
  const gCogumelo = () => new Malha().cil(0, .9, 0, .18, .26, 1.8, '#f6ecd6', 6).bola(0, 1.9, 0, 1, '#ff5a2a', {det: 1, sy: .45}).bola(.4, 2.18, .2, .14, '#ffffff', {det: 0}).bola(-.35, 2.12, -.3, .12, '#ffffff', {det: 0}).bola(.05, 2.3, -.1, .1, '#ffffff', {det: 0}).cil(.9, .4, .5, .08, .12, .8, '#f6ecd6', 5).bola(.9, .85, .5, .42, '#ffb02a', {det: 0, sy: .45}).geo();

  const TIPOS = {
    conifera: {geo: gConifera(), col: .55, alt: 6, corte: 7},
    araucaria: {geo: gAraucaria(), col: .7, alt: 10, corte: 10},
    cica: {geo: gCica(), col: .7, alt: 2, corte: 4},
    feto: {geo: gFeto(), col: .35, alt: 3, corte: 3},
    pedra: {geo: gPedra(), col: 1.15, alt: 1.4, corte: 8, pedra: true},
    silex: {geo: gSilex(), col: .8, alt: 1, corte: 6, pedra: true},
    arbusto: {geo: gArbusto()},
    bagas: {geo: gBagas()},
    junco: {geo: gJunco()},
    ervas: {geo: gErvas()},
    ossos: {geo: gOssos()},
    cogumelo: {geo: gCogumelo(), col: .35, alt: 2},
    flores: {geo: gFlores(), deco: true},
    grama: {geo: gGrama(), deco: true},
  };
  for (const k in TIPOS) TIPOS[k].lista = [];
  const nos = [], CN = 24, gradeNos = new Map();
  function novoNo(tipo, x, z, s, ry){
    const t = TIPOS[tipo], no = {id: nos.length, tipo, x, z, y: altura(x, z), s, ry, ok: true, hp: 0, fruta: tipo === 'arbusto'};
    nos.push(no); t.lista.push(no);
    if (!t.deco){ const c = (Math.floor(x / CN) + 100) * 1000 + Math.floor(z / CN) + 100; let a = gradeNos.get(c); if (!a) gradeNos.set(c, a = []); a.push(no); }
    if (t.col) no.sol = circulo(x, z, t.col * s, t.alt, 'no', no);
    return no;
  }
  const naPraiaInicial = (x, z, r) => Math.hypot(x - PRAIA.x, z - PRAIA.z) < r;
  const LEVE = leve ? .6 : 1;
  const ESPALHA = [
    ['conifera', 2000, (b, h) => h > 2.6 ? b.floresta * .9 + b.planicie * .05 + b.vulcao * .15 * (h < 50) : 0, .8, 1.3],
    ['araucaria', 700, (b, h) => h > 2.6 ? b.floresta * .35 + b.planicie * .12 + b.lago * .2 : 0, .8, 1.25],
    ['cica', 900, (b, h) => h > 2 ? b.planicie * .35 + b.praia * .6 + b.mesas * .1 + b.floresta * .1 : 0, .8, 1.3],
    ['feto', 1100, (b, h) => h > 1 ? b.pantano * .8 + b.floresta * .4 + b.lago * .3 : 0, .8, 1.4],
    ['arbusto', 700, (b, h) => h > 2 ? b.planicie * .4 + b.floresta * .4 + b.lago * .4 : 0, .8, 1.2],
    ['pedra', 700, (b, h) => h > 1.5 ? b.mesas * .8 + b.vulcao * .6 + b.planicie * .08 + b.praia * .1 : 0, .7, 1.5],
    ['silex', 380, (b, h) => h > 2 ? b.mesas * .8 + b.vulcao * .5 + b.floresta * .03 : 0, .8, 1.3],
    ['junco', 1300, (b, h, x, z) => h > -.4 && h < 1.6 && !ehMar(x, z) ? .9 : 0, .8, 1.2],
    ['ervas', 450, (b, h) => h > 1 ? b.pantano * .8 + b.floresta * .25 + b.lago * .3 : 0, .9, 1.2],
    ['ossos', 70, (b, h) => h > 1.8 ? b.mesas * .6 + b.vulcao * .5 + b.praia * .4 + b.planicie * .08 : 0, .8, 1.2],
    ['cogumelo', 380, (b, h) => h > .8 ? b.pantano * .7 + b.floresta * .12 : 0, .7, 1.6],
    ['flores', 2600, (b, h) => h > 2.2 ? b.planicie * .8 + b.lago * .6 + b.floresta * .15 + b.mesas * .1 : 0, .8, 1.5],
    ['grama', 3000, (b, h) => h > 2.2 ? .6 - b.vulcao * .5 : 0, .8, 1.4],
  ];
  for (const [tipo, n, peso, s0, s1] of ESPALHA){
    const t = TIPOS[tipo], qt = Math.round(n * (t.deco ? LEVE : 1));
    for (let i = 0; i < qt; i++){
      const x = rnd(-M + 10, M - 10), z = rnd(-M + 10, M - 10), r = R(), sc = rnd(s0, s1), ry = rnd(0, TAU);
      const h = altura(x, z); if (h < -.5 || ehMar(x, z) || naLava(x, z)) continue;
      if (Math.hypot(x - VULCAO.x, z - VULCAO.z) < 34) continue;
      if (naPraiaInicial(x, z, t.col ? 14 : 7) || Math.hypot(x - NINHO.x, z - NINHO.z) < 9) continue;
      if (t.col && inclEm(x, z) > .75) continue;
      const b = bioma(x, z); if (r > peso(b, h, x, z)) continue;
      if (t.col && !livre(x, z, t.col * sc + .6)) continue;
      const no = novoNo(tipo, x, z, sc, ry);
      if (tipo === 'arbusto') no.bag = true;
    }
  }
  /* alguns recursos garantidos perto da praia para o começo */
  {
    const p = PRAIA, extra = [['pedra', 16, -6], ['cica', -12, -10], ['arbusto', 10, -16], ['junco', -6, -18], ['conifera', -18, -22], ['conifera', 20, -24], ['arbusto', -20, -6], ['silex', 26, -12], ['feto', 4, -26], ['ervas', -14, -26]];
    for (const [t, dx, dz] of extra){ const x = p.x + dx, z = p.z + dz; if (altura(x, z) > -.2){ const n = novoNo(t, x, z, 1, rnd(0, TAU)); if (t === 'arbusto') n.bag = true; } }
  }
  /* pedaços instanciados */
  const CH = 150, pedacos = [];
  const mz = new T.Matrix4(), qz = new T.Quaternion(), vz = new T.Vector3(), sz = new T.Vector3(), eix = new T.Vector3(0, 1, 0);
  function matDe(n, on){ qz.setFromAxisAngle(eix, n.ry); vz.set(n.x, n.y, n.z); const s = on ? n.s : 0; sz.set(s, s, s); return mz.compose(vz, qz, sz); }
  {
    const porPed = new Map();
    for (const n of nos){
      const k = Math.floor((n.x + M) / CH) * 100 + Math.floor((n.z + M) / CH);
      let p = porPed.get(k); if (!p) porPed.set(k, p = {});
      (p[n.tipo] = p[n.tipo] || []).push(n);
      if (n.bag) (p.bagas = p.bagas || []).push(n);
    }
    for (const [k, p] of porPed){
      const px = (Math.floor(k / 100) + .5) * CH - M, pz = (k % 100 + .5) * CH - M;
      for (const tipo in p){
        const l = p[tipo], im = new T.InstancedMesh(TIPOS[tipo].geo, mats.cor, l.length);
        l.forEach((n, i) => { im.setMatrixAt(i, matDe(n, true)); if (tipo === 'bagas'){ n.imB = im; n.iiB = i; } else { n.im = im; n.ii = i; } });
        im.instanceMatrix.needsUpdate = true; im.frustumCulled = false;
        let y0 = 1e9, y1 = -1e9; for (const n of l){ y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y + 12); }
        grupo.add(im); pedacos.push({x: px, z: pz, im, deco: !!TIPOS[tipo].deco, esf: new T.Sphere(new T.Vector3(px, (y0 + y1) / 2, pz), Math.hypot(CH * .72, (y1 - y0) / 2))});
      }
    }
  }
  function poeNo(n, on){
    n.ok = on; n.im.setMatrixAt(n.ii, matDe(n, on)); n.im.instanceMatrix.needsUpdate = true;
    if (n.sol){ if (on && !n.sol.cel.length) registra(n.sol); else if (!on) tira(n.sol); }
    if (n.bag) poeBagas(n, on && n.fruta);
  }
  function poeBagas(n, on){ if (!n.imB) return; n.fruta = on; n.imB.setMatrixAt(n.iiB, matDe(n, on && n.ok)); n.imB.instanceMatrix.needsUpdate = true; }
  function pertoNos(x, z, r, fn){
    for (let i = Math.floor((x - r) / CN); i <= Math.floor((x + r) / CN); i++) for (let j = Math.floor((z - r) / CN); j <= Math.floor((z + r) / CN); j++){
      const a = gradeNos.get((i + 100) * 1000 + j + 100); if (a) for (const n of a) if (Math.hypot(n.x - x, n.z - z) < r) fn(n);
    }
  }

  /* nuvens fofas */
  const nuvens = new T.Group();
  {
    const g = new Malha().bola(0, 0, 0, 9, '#ffffff', {det: 1, sy: .55}).bola(8, -1, 2, 7, '#fff4fa', {det: 1, sy: .6}).bola(-8, -1.5, -1, 6.5, '#f4f8ff', {det: 1, sy: .6}).bola(3, 3, -2, 6, '#ffffff', {det: 1, sy: .7}).geo();
    const mat = new T.MeshLambertMaterial({vertexColors: true, emissive: '#606070', transparent: true, opacity: .92});
    for (let i = 0; i < (leve ? 14 : 24); i++){ const m = new T.Mesh(g, mat); const a = rnd(0, TAU), r = rnd(80, 640); m.position.set(Math.cos(a) * r, rnd(95, 140), Math.sin(a) * r); const s = rnd(.8, 2); m.scale.set(s, s, s); m.rotation.y = rnd(0, TAU); nuvens.add(m); }
    grupo.add(nuvens);
  }

  /* ninho no topo do vulcão */
  {
    const m = new Malha(), N0 = NINHO;
    for (let k = 0; k < 16; k++){ const a = k / 16 * TAU; m.cil(N0.x + Math.cos(a) * 2.1, N0.y + .35, N0.z + Math.sin(a) * 2.1, .1, .12, 2.4, k % 2 ? '#8a5a2e' : '#a8743a', 4, {ry: -a, rz: PI / 2 + .3}); }
    m.bola(N0.x, N0.y + .1, N0.z, 2, '#7a4a2a', {det: 1, sy: .2});
    [['#5ad2ff', .4, .2], ['#ff8ad8', -.5, .3], ['#ffd23f', .05, -.55]].forEach(([c, dx, dz]) => m.bola(N0.x + dx, N0.y + .55, N0.z + dz, .38, c, {det: 1, sy: 1.3}));
    grupo.add(m.mesh());
  }

  /* zonas */
  const ZONAS = [
    {id: 'praia', nome: 'Praia das Conchas', sub: 'Onde a maré te deixou', x: PRAIA.x, z: PRAIA.z, r: 70},
    {id: 'ninho', nome: 'Ninho dos Céus', sub: 'O topo do Monte Brasa, onde só se chega voando', x: NINHO.x, z: NINHO.z, r: 14},
    {id: 'vulcao', nome: 'Monte Brasa', sub: 'O vulcão ainda ferve: não pise na lava', x: VULCAO.x, z: VULCAO.z, r: 120},
    {id: 'lago', nome: 'Lago Espelho', sub: 'Água doce e gigantes bebendo', x: LAGO.x, z: LAGO.z, r: 80},
    {id: 'pantano', nome: 'Pântano Esmeralda', sub: 'Cuidado com o cuspe dos Dilofossauros', x: PANTANO.x, z: PANTANO.z, r: 120},
    {id: 'floresta', nome: 'Floresta Ancestral', sub: 'Coníferas gigantes e predadores à espreita', x: FLORESTA.x, z: FLORESTA.z, r: 170},
    {id: 'canions', nome: 'Cânions Rubros', sub: 'Sílex brilhante e ninhos de Pteranodonte', x: MESAS.x, z: MESAS.z, r: 130},
    {id: 'planicie', nome: 'Planície dos Gigantes', sub: 'Manadas pastando até onde a vista alcança', x: PLANICIE.x, z: PLANICIE.z, r: 170},
  ];
  const zonaEm = (x, z) => ZONAS.find(q => Math.hypot(x - q.x, z - q.z) < q.r) || null;

  /* ---------- personagem personalizável ---------- */
  function pessoa(v){
    const mat = k => new T.MeshLambertMaterial({color: k});
    const M_ = {pele: mat('#e8b48a'), cab: mat('#1a1210'), roupa: mat('#a8743a'), roupa2: mat('#7a4a2a'), pint: mat('#ff3a3a'), olho: mat('#1a1a22'), branco: mat('#ffffff'), pena: mat('#ff4a8a'), pena2: mat('#ffd23f')};
    const caixa = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x || 0, y || 0, z || 0); return o; };
    const cil = (r1, r2, h, m, x, y, z, seg) => { const o = new T.Mesh(new T.CylinderGeometry(r1, r2, h, seg || 8), m); o.position.set(x || 0, y || 0, z || 0); return o; };
    const bola = (r, m, x, y, z) => { const o = new T.Mesh(new T.SphereGeometry(r, 10, 8), m); o.position.set(x || 0, y || 0, z || 0); return o; };
    const g = new T.Group(), corpo = new T.Group(); corpo.position.y = .95; g.add(corpo);
    const tronco = new T.Group(); corpo.add(tronco);
    const cab = new T.Group(); cab.position.y = .78; corpo.add(cab);
    cab.add(caixa(.34, .36, .32, M_.pele, 0, .17, 0));
    cab.add(caixa(.07, .06, .02, M_.olho, -.08, .2, .165), caixa(.07, .06, .02, M_.olho, .08, .2, .165), caixa(.06, .07, .05, M_.pele, 0, .12, .18));
    const cabelo = new T.Group(); cab.add(cabelo); const pint = new T.Group(); cab.add(pint); const roupa = new T.Group(); corpo.add(roupa);
    const braco = s => { const b = new T.Group(); b.position.set(s * .33, .6, 0); b.add(cil(.075, .065, .62, M_.pele, 0, -.3, 0)); const mao = new T.Group(); mao.position.y = -.62; b.add(mao); mao.add(bola(.075, M_.pele)); b.userData.mao = mao; return b; };
    const perna = s => { const p = new T.Group(); p.position.set(s * .12, .95, 0); p.add(cil(.095, .08, .9, M_.pele, 0, -.45, 0)); p.add(caixa(.15, .1, .26, M_.roupa2, 0, -.9, .04)); p.add(cil(.1, .1, .14, M_.roupa2, 0, -.78, 0)); return p; };
    const bE = braco(-1), bD = braco(1), pE = perna(-1), pD = perna(1); corpo.add(bE, bD); g.add(pE, pD);
    const P = {g, corpo, cab, bE, bD, pE, pD, mao: bD.userData.mao, maoE: bE.userData.mao, M: M_};
    P.veste = function(v){
      M_.pele.color.set(v.pele); M_.cab.color.set(v.corCab); M_.roupa.color.set(v.corRoupa); M_.roupa2.color.copy(new T.Color(v.corRoupa).multiplyScalar(.6)); M_.pint.color.set(v.corPint);
      M_.pena.color.set(v.corPint); M_.pena2.color.set(v.corCab);
      const larg = {magro: .86, medio: 1, forte: 1.18}[v.corpo] || 1;
      while (tronco.children.length) tronco.remove(tronco.children[0]);
      tronco.add(caixa(.5 * larg, .62, .28, M_.pele, 0, .4, 0), caixa(.46 * larg, .2, .27, M_.pele, 0, 0, 0));
      bE.position.x = -.29 * larg - .04; bD.position.x = .29 * larg + .04;
      while (roupa.children.length) roupa.remove(roupa.children[0]);
      if (v.roupa === 'tanga'){ roupa.add(caixa(.5 * larg, .2, .3, M_.roupa, 0, -.02, 0), caixa(.22, .3, .04, M_.roupa, 0, -.2, .15), caixa(.08, .7, .3, M_.roupa2, 0, .42, 0)); roupa.children[2].rotation.z = .7; }
      else if (v.roupa === 'tunica'){ roupa.add(caixa(.53 * larg, .64, .31, M_.roupa, 0, .4, 0), caixa(.56 * larg, .34, .34, M_.roupa, 0, -.08, 0), caixa(.54 * larg, .06, .32, M_.roupa2, 0, .1, 0)); }
      else { roupa.add(caixa(.5 * larg, .2, .3, M_.roupa, 0, -.02, 0), caixa(.53 * larg, .36, .3, M_.roupa, 0, .55, 0)); for (let i = 0; i < 7; i++){ const f = caixa(.07, .26, .03, i % 2 ? M_.pena : M_.pena2, (i - 3) * .075 * larg, .28, .16); f.rotation.z = (i - 3) * .06; roupa.add(f); } for (let i = 0; i < 5; i++){ const f = caixa(.06, .3, .03, i % 2 ? M_.pena2 : M_.pena, (i - 2) * .09, -.22, .16); roupa.add(f); } }
      while (cabelo.children.length) cabelo.remove(cabelo.children[0]);
      const tampa = () => cabelo.add(caixa(.37, .12, .35, M_.cab, 0, .38, 0), caixa(.37, .26, .08, M_.cab, 0, .26, -.15));
      if (v.cabelo === 'curto'){ tampa(); cabelo.add(caixa(.04, .14, .3, M_.cab, -.185, .3, -.01), caixa(.04, .14, .3, M_.cab, .185, .3, -.01)); }
      else if (v.cabelo === 'longo'){ tampa(); cabelo.add(caixa(.38, .52, .1, M_.cab, 0, .08, -.17), caixa(.05, .4, .3, M_.cab, -.19, .17, -.02), caixa(.05, .4, .3, M_.cab, .19, .17, -.02)); }
      else if (v.cabelo === 'moicano'){ for (let i = 0; i < 5; i++) cabelo.add(caixa(.07, .14 + (i === 1 || i === 2 ? .08 : 0), .08, M_.cab, 0, .42 + (i === 1 || i === 2 ? .04 : 0), .13 - i * .08)); }
      else if (v.cabelo === 'coque'){ tampa(); cabelo.add(bola(.12, M_.cab, 0, .48, -.12)); }
      else if (v.cabelo === 'trancas'){ tampa(); for (const s of [-1, 1]){ for (let i = 0; i < 4; i++) cabelo.add(bola(.055, M_.cab, s * .19, .2 - i * .11, -.08)); cabelo.add(bola(.045, M_.pint, s * .19, -.25, -.08)); } }
      while (pint.children.length) pint.remove(pint.children[0]);
      if (v.pintura === 'listras') pint.add(caixa(.02, .03, .1, M_.pint, -.17, .13, .08), caixa(.02, .03, .1, M_.pint, -.17, .08, .08), caixa(.02, .03, .1, M_.pint, .17, .13, .08), caixa(.02, .03, .1, M_.pint, .17, .08, .08), caixa(.03, .14, .02, M_.pint, 0, .3, .165));
      else if (v.pintura === 'mascara') pint.add(caixa(.35, .08, .02, M_.pint, 0, .2, .162));
      else if (v.pintura === 'pontos') [[-.12, .1], [.12, .1], [-.06, .29], [.06, .29], [0, .31]].forEach(([x, y]) => pint.add(caixa(.035, .035, .02, M_.pint, x, y, .163)));
    };
    P.veste(v || {pele: '#e8b48a', cabelo: 'curto', corCab: '#1a1210', roupa: 'tanga', corRoupa: '#a8743a', pintura: 'listras', corPint: '#ff3a3a', corpo: 'medio'});
    return P;
  }

  /* ---------- dinossauros ---------- */
  const VIS = {
    compsognato: {tipo: 'bip', cor: '#9ae04a', barriga: '#fff6a0', marca: '#1f8a4a', olho: '#ffd23f', faixas: true, pesc: .8},
    driossauro: {tipo: 'bip', cor: '#3ac0f0', barriga: '#eafaff', marca: '#1a4aa8', olho: '#ffd23f', faixas: true, pesc: 1.1},
    dilofossauro: {tipo: 'bip', cor: '#ffc83a', barriga: '#fff2c8', marca: '#e8452a', olho: '#3a1a1a', crista: '#ff2d8a', babado: '#ff2d8a', faixas: true, pesc: 1.15},
    alossauro: {tipo: 'bip', cor: '#d8402e', barriga: '#f6d8b0', marca: '#5a1a2a', olho: '#ffd23f', chifres: '#ffd23f', faixas: true, pesc: .9, cabeca: 1.4},
    estegossauro: {tipo: 'quad', cor: '#f08a3a', barriga: '#fde0a8', marca: '#8a3a1a', olho: '#1a1a1a', placas: '#ff2d6a', placas2: '#ffd23f'},
    braquiossauro: {tipo: 'quad', longo: true, cor: '#7a7aec', barriga: '#e8e6ff', marca: '#3a3aa0', olho: '#1a1a1a', manchas: '#b8f0ff'},
    pteranodonte: {tipo: 'voa', cor: '#a05ae0', barriga: '#f6ecff', marca: '#ff7a2a', olho: '#1a1a1a', bico: '#ffd23f'},
  };
  const cacheDino = {};
  function pecasDino(esp){
    if (cacheDino[esp]) return cacheDino[esp];
    const V = VIS[esp], p = {};
    if (V.tipo === 'bip'){
      const cb = V.cabeca || 1;
      p.corpo = new Malha().bola(0, 0, 0, .55, V.cor, {sx: .82, sy: .85, sz: 1.5}).bola(0, -.14, .12, .48, V.barriga, {sx: .72, sy: .66, sz: 1.32});
      if (V.faixas) for (let i = 0; i < 4; i++) p.corpo.bola(0, .38, -.45 + i * .3, .13, V.marca, {det: 0, sx: 2.4, sy: .7, sz: .8});
      p.braco = new Malha().cil(0, -.15, .05, .05, .04, .34, V.cor, 5, {rx: .5}).cone(0, -.33, .14, .04, .1, '#fff6e0', 4, {rx: 2});
      p.pesc = new Malha().cil(0, .22, .14, .17, .25, .6 * V.pesc, V.cor, 7, {rx: .9}).cil(0, .19, .2, .12, .17, .5 * V.pesc, V.barriga, 6, {rx: .9});
      const h = new Malha().bola(0, 0, .14 * cb, .25 * cb, V.cor, {sx: .85, sy: .78, sz: 1.3}).caixa(0, -.02, .4 * cb, .24 * cb, .2 * cb, .38 * cb, V.cor)
        .bola(-.13 * cb, .09 * cb, .2 * cb, .055 * cb, V.olho, {det: 0}).bola(.13 * cb, .09 * cb, .2 * cb, .055 * cb, V.olho, {det: 0});
      for (let i = 0; i < 5; i++) h.cone(-.09 * cb, -.13 * cb, (.25 + i * .07) * cb, .02 * cb, .07 * cb, '#ffffff', 3, {rx: PI}).cone(.09 * cb, -.13 * cb, (.25 + i * .07) * cb, .02 * cb, .07 * cb, '#ffffff', 3, {rx: PI});
      if (V.crista) h.caixa(-.07, .2, .28, .03, .2, .5, V.crista, {rx: -.15}).caixa(.07, .2, .28, .03, .2, .5, V.crista, {rx: -.15});
      if (V.chifres) h.cone(-.12 * cb, .19 * cb, .3 * cb, .05 * cb, .14 * cb, V.chifres, 4).cone(.12 * cb, .19 * cb, .3 * cb, .05 * cb, .14 * cb, V.chifres, 4).caixa(0, .12 * cb, .45 * cb, .05 * cb, .05 * cb, .2 * cb, V.marca);
      p.cab = h;
      p.babado = V.babado ? new Malha().cil(0, 0, 0, .55, .3, .08, V.babado, 12, {rx: PI / 2 - .3}).cil(0, 0, .01, .45, .25, .08, '#ffd23f', 12, {rx: PI / 2 - .3}) : null;
      p.mand = new Malha().caixa(0, -.04, .22 * cb, .2 * cb, .08 * cb, .42 * cb, V.barriga);
      for (let i = 0; i < 4; i++) p.mand.cone(0, .03, (.12 + i * .08) * cb, .02, .06, '#ffffff', 3);
      p.cauda = [0, 1, 2, 3, 4].map(i => { const r1 = .34 - i * .065, r2 = Math.max(.04, r1 - .065); return new Malha().cil(0, 0, -.27, r1, r2, .56, V.faixas && i % 2 ? V.marca : V.cor, 7, {rx: PI / 2}); });
      p.coxa = new Malha().bola(0, -.24, 0, .27, V.cor, {sx: .75, sy: 1.25, sz: 1.05});
      p.canela = new Malha().cil(0, -.3, -.02, .08, .12, .6, V.cor, 6, {rx: -.1}).caixa(0, -.6, .1, .22, .08, .36, V.marca).cone(-.07, -.6, .3, .03, .1, '#fff6e0', 3, {rx: PI / 2}).cone(.07, -.6, .3, .03, .1, '#fff6e0', 3, {rx: PI / 2});
    } else if (V.tipo === 'quad'){
      const L = V.longo;
      p.corpo = new Malha().bola(0, 0, 0, .8, V.cor, {sx: .9, sy: .85, sz: 1.5}).bola(0, -.2, 0, .72, V.barriga, {sx: .8, sy: .65, sz: 1.35});
      if (V.manchas) for (let i = 0; i < 9; i++) p.corpo.bola(Math.sin(i * 2.1) * .45, .45 + Math.cos(i * 3.3) * .15, -.8 + i * .2, .14, V.manchas, {det: 0, sy: .5});
      if (V.placas) for (let i = 0; i < 9; i++){ const z = -1 + i * .25, hh = .35 + Math.sin(i / 8 * PI) * .45; p.corpo.caixa(i % 2 ? .07 : -.07, .62 + hh / 2, z, .05, hh, hh * .85, i % 3 === 1 ? V.placas2 : V.placas, {rx: PI / 4, sy: 1}); }
      p.pesc = L ? new Malha().cil(0, .5, 0, .26, .4, 1.2, V.cor, 8).cil(0, .45, .12, .2, .3, 1.1, V.barriga, 6)
                 : new Malha().cil(0, .05, .25, .28, .38, .6, V.cor, 7, {rx: 1.3});
      p.pesc2 = L ? new Malha().cil(0, .55, 0, .2, .26, 1.2, V.cor, 8) : null;
      p.pesc3 = L ? new Malha().cil(0, .5, 0, .16, .2, 1.1, V.cor, 8) : null;
      const cb = L ? .9 : .85;
      p.cab = new Malha().bola(0, 0, .12, .28 * cb, V.cor, {sx: .9, sy: .85, sz: 1.3}).caixa(0, -.04, .36 * cb, .26 * cb, .2 * cb, .32 * cb, V.cor).bola(-.15 * cb, .08, .16, .05, V.olho, {det: 0}).bola(.15 * cb, .08, .16, .05, V.olho, {det: 0});
      if (L) p.cab.bola(0, .16, .02, .16, V.cor, {sx: .9});
      p.mand = new Malha().caixa(0, -.03, .2 * cb, .22 * cb, .07, .34 * cb, V.barriga);
      p.cauda = [0, 1, 2, 3, 4].map(i => { const r1 = .46 - i * .085, r2 = Math.max(.05, r1 - .085), m = new Malha().cil(0, 0, -.33, r1, r2, .68, V.cor, 7, {rx: PI / 2}); if (V.placas && i === 4){ m.cone(-.12, .05, -.4, .05, .5, V.placas2, 4, {rz: 1.2, rx: -.4}).cone(.12, .05, -.4, .05, .5, V.placas2, 4, {rz: -1.2, rx: -.4}).cone(-.12, .05, -.15, .05, .45, V.placas2, 4, {rz: 1.1, rx: -.3}).cone(.12, .05, -.15, .05, .45, V.placas2, 4, {rz: -1.1, rx: -.3}); } if (V.placas && i < 3) m.caixa(0, r1 * .8 + .12, -.3, .05, .24, .22, V.placas, {rx: PI / 4}); if (V.manchas && i % 2) m.bola(0, r1 * .7, -.3, r1 * .5, V.manchas, {det: 0, sy: .4}); return m; });
      p.coxa = new Malha().cil(0, -.38, 0, .19, .25, .8, V.cor, 7);
      p.canela = new Malha().cil(0, -.38, 0, .2, .17, .78, V.cor, 7).cil(0, -.76, .03, .23, .23, .1, V.marca, 7);
    } else {
      p.corpo = new Malha().bola(0, 0, 0, .3, V.cor, {sx: .9, sy: .9, sz: 1.7}).bola(0, -.08, .05, .25, V.barriga, {sx: .8, sy: .7, sz: 1.5});
      p.pesc = new Malha().cil(0, .1, .14, .09, .12, .3, V.cor, 6, {rx: 1.1});
      p.cab = new Malha().bola(0, 0, 0, .15, V.cor, {sz: 1.3}).cone(0, -.02, .5, .08, .75, V.bico, 5, {rx: PI / 2}).caixa(0, .1, -.35, .04, .14, .6, V.marca, {rx: -.25}).bola(-.09, .05, .05, .035, V.olho, {det: 0}).bola(.09, .05, .05, .035, V.olho, {det: 0});
      p.mand = new Malha().cone(0, -.06, .4, .05, .55, V.bico, 4, {rx: PI / 2});
      p.cauda = [new Malha().cil(0, 0, -.2, .1, .03, .4, V.cor, 5, {rx: PI / 2})];
      const asa = s => new Malha().tri([0, 0, .28], [s * 1.5, .05, .02], [0, 0, -.3], V.cor).tri([0, -.01, .28], [0, -.01, -.3], [s * 1.5, .04, .02], V.barriga).tri([s * .2, .02, .24], [s * 1.5, .06, .02], [s * .9, .04, .17], V.marca);
      const asa2 = s => new Malha().tri([0, 0, .02], [s * 1.6, 0, -.25], [0, 0, -.3], V.cor).tri([0, -.01, .02], [0, -.01, -.3], [s * 1.6, -.01, -.25], V.barriga).tri([s * 1.2, .005, -.12], [s * 1.6, .005, -.25], [s * 1.1, .005, -.26], V.marca);
      p.asaE = asa(-1); p.asaD = asa(1); p.asaE2 = asa2(-1); p.asaD2 = asa2(1);
      p.coxa = new Malha().cil(0, -.12, 0, .04, .05, .26, V.cor, 5);
      p.canela = new Malha().cil(0, -.12, 0, .03, .04, .24, V.cor, 5).caixa(0, -.25, .05, .08, .03, .12, V.bico);
    }
    for (const k in p){ if (!p[k]) continue; if (Array.isArray(p[k])) p[k] = p[k].map(m => m.geo()); else p[k] = p[k].geo(); }
    return cacheDino[esp] = p;
  }
  /* monta o dinossauro com juntas; escala 1 = tamanho base da espécie */
  function dino(esp, esc){
    const V = VIS[esp], p = pecasDino(esp), mat = V.tipo === 'voa' ? mats.duplo : mats.cor;
    const me = g => new T.Mesh(g, mat);
    const g = new T.Group(), raiz = new T.Group(); g.add(raiz); raiz.scale.setScalar(esc);
    const D = {g, raiz, pernas: [], cauda: [], tipo: V.tipo};
    if (V.tipo === 'bip'){
      const hip = 1.15; D.hip = hip;
      const corpo = new T.Group(); corpo.position.y = hip; raiz.add(corpo); corpo.add(me(p.corpo)); D.corpo = corpo;
      for (const s of [-1, 1]){ const b = new T.Group(); b.position.set(s * .26, -.1, .55); b.add(me(p.braco)); corpo.add(b); }
      const pesc = new T.Group(); pesc.position.set(0, .2, .62); corpo.add(pesc); pesc.add(me(p.pesc)); D.pesc = pesc;
      const cab = new T.Group(); cab.position.set(0, .42 * V.pesc, .45 * V.pesc); pesc.add(cab); cab.add(me(p.cab)); D.cab = cab;
      if (p.babado){ const b = me(p.babado); b.position.set(0, -.02, -.05); b.visible = false; cab.add(b); D.babado = b; }
      const mand = new T.Group(); mand.position.set(0, -.11, .1 * (V.cabeca || 1)); cab.add(mand); mand.add(me(p.mand)); D.mand = mand;
      let pai = corpo, z = -.72;
      for (const gc of p.cauda){ const s = new T.Group(); s.position.set(0, pai === corpo ? .06 : 0, z); pai.add(s); s.add(me(gc)); D.cauda.push(s); pai = s; z = -.54; }
      for (const s of [-1, 1]){ const c = new T.Group(); c.position.set(s * .3, hip, -.12); raiz.add(c); c.add(me(p.coxa)); const j = new T.Group(); j.position.set(0, -.55, .02); c.add(j); j.add(me(p.canela)); D.pernas.push({c, j, f: s < 0 ? 0 : PI}); }
    } else if (V.tipo === 'quad'){
      const L = V.longo, hip = L ? 1.75 : 1.55; D.hip = hip;
      const corpo = new T.Group(); corpo.position.y = hip; raiz.add(corpo); corpo.add(me(p.corpo)); D.corpo = corpo; if (L) corpo.rotation.x = -.12;
      const pesc = new T.Group(); pesc.position.set(0, L ? .35 : -.05, L ? 1 : 1.05); corpo.add(pesc); pesc.add(me(p.pesc)); D.pesc = pesc;
      let cab;
      if (L){
        pesc.rotation.x = .55; const p2 = new T.Group(); p2.position.y = 1.1; pesc.add(p2); p2.add(me(p.pesc2)); p2.rotation.x = -.2;
        const p3 = new T.Group(); p3.position.y = 1.15; p2.add(p3); p3.add(me(p.pesc3)); p3.rotation.x = -.15;
        cab = new T.Group(); cab.position.y = 1.05; p3.add(cab); cab.rotation.x = -.2; D.pesc2 = p2; D.pesc3 = p3;
      } else { cab = new T.Group(); cab.position.set(0, -.05, .5); pesc.add(cab); cab.rotation.x = .35; }
      cab.add(me(p.cab)); D.cab = cab;
      const mand = new T.Group(); mand.position.set(0, -.1, .1); cab.add(mand); mand.add(me(p.mand)); D.mand = mand;
      let pai = corpo, z = -1.05;
      for (const gc of p.cauda){ const s = new T.Group(); s.position.set(0, pai === corpo ? .1 : 0, z); pai.add(s); s.add(me(gc)); D.cauda.push(s); pai = s; z = -.64; }
      const pos = [[-.55, .85, L ? 1.25 : 1], [.55, .85, L ? 1.25 : 1], [-.55, -.8, 1], [.55, -.8, 1]];
      pos.forEach(([x, zz, k], i) => { const c = new T.Group(); c.position.set(x, hip + (L && zz > 0 ? .12 : 0), zz); raiz.add(c); const m1 = me(p.coxa); c.add(m1); const j = new T.Group(); j.position.set(0, -.78, 0); c.add(j); j.add(me(p.canela)); c.scale.y = (k * hip) / 1.55; D.pernas.push({c, j, f: [0, PI, PI, 0][i]}); });
    } else {
      D.hip = .55;
      const corpo = new T.Group(); corpo.position.y = .55; raiz.add(corpo); corpo.add(me(p.corpo)); D.corpo = corpo;
      const pesc = new T.Group(); pesc.position.set(0, .08, .4); corpo.add(pesc); pesc.add(me(p.pesc)); D.pesc = pesc;
      const cab = new T.Group(); cab.position.set(0, .22, .3); pesc.add(cab); cab.add(me(p.cab)); D.cab = cab;
      const mand = new T.Group(); cab.add(mand); mand.add(me(p.mand)); D.mand = mand;
      const cd = new T.Group(); cd.position.z = -.48; corpo.add(cd); cd.add(me(p.cauda[0])); D.cauda.push(cd);
      D.asas = [];
      for (const s of [-1, 1]){ const a = new T.Group(); a.position.set(s * .2, .08, .05); corpo.add(a); a.add(me(s < 0 ? p.asaE : p.asaD)); const a2 = new T.Group(); a2.position.set(s * 1.5, .05, .02); a.add(a2); a2.add(me(s < 0 ? p.asaE2 : p.asaD2)); D.asas.push({a, a2, s}); }
      for (const s of [-1, 1]){ const c = new T.Group(); c.position.set(s * .12, .45, -.2); raiz.add(c); c.add(me(p.coxa)); const j = new T.Group(); j.position.y = -.24; c.add(j); j.add(me(p.canela)); D.pernas.push({c, j, f: s < 0 ? 0 : PI}); }
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = false; });
    return D;
  }

  /* ---------- ferramentas na mão (apontam para -y, a partir do punho) ---------- */
  function arma(id){
    const m = new Malha();
    if (id === 'machado' || id === 'machadoSilex'){ const s = id === 'machado'; m.cil(0, -.3, 0, .035, .04, .8, '#8a5a2e', 5).caixa(0, -.62, .1, .06, .2, .26, s ? '#9a8a80' : '#5ab8ff').caixa(0, -.62, 0, .08, .1, .08, '#c8a060'); }
    else if (id === 'lanca'){ m.cil(0, -.2, 0, .03, .03, 1.9, '#a8743a', 5).cone(0, -1.25, 0, .06, .26, '#4a4a7a', 4, {rx: PI}).caixa(0, -1.08, 0, .07, .06, .07, '#e05a3a'); }
    else if (id === 'porrete'){ m.cil(0, -.35, 0, .04, .1, .8, '#8a5a2e', 6); for (let i = 0; i < 6; i++) m.cone(Math.cos(i) * .1, -.6 + (i % 3) * .08, Math.sin(i) * .1, .03, .1, '#f0e6d0', 3, {rz: -Math.cos(i) * 1.4, rx: Math.sin(i) * 1.4}); }
    else if (id === 'boleadeira'){ m.cil(0, -.15, 0, .01, .01, .3, '#c8a060', 3); [[-.12, -.38], [.12, -.38], [0, -.45]].forEach(([x, y], i) => m.cil(x / 2, (y - .3) / 2 - .1, 0, .008, .008, .3, '#c8a060', 3, {rz: x * 2}).bola(x, y, 0, .07, ['#e05a3a', '#ffd23f', '#5ad2ff'][i], {det: 0})); }
    else if (id === 'zarabatana'){ m.cil(0, -.1, 0, .025, .03, 1.3, '#6aa83a', 6).cil(0, .3, 0, .035, .035, .06, '#ffd23f', 6).cil(0, -.5, 0, .035, .035, .06, '#ff2d8a', 6); }
    else return new T.Group();
    const o = m.mesh(); return o;
  }
  /* ---------- construções ---------- */
  function chamas(k){
    const g = new T.Group();
    [['#ff3a1f', .32, .9, 0], ['#ff8a1a', .24, .75, .1], ['#ffd23f', .14, .5, .2]].forEach(([c, r, h, y]) => { const m = new T.Mesh(new T.ConeGeometry(r * k, h * k, 6), new T.MeshBasicMaterial({color: c, transparent: true, opacity: .9})); m.position.y = (h / 2 + y * .3) * k; g.add(m); });
    return g;
  }
  function fogueira(){
    const m = new Malha();
    for (let k = 0; k < 9; k++){ const a = k / 9 * TAU; m.bola(Math.cos(a) * .7, .12, Math.sin(a) * .7, .2, k % 2 ? '#8a7a8a' : '#6a5a6a', {det: 0, sy: .7}); }
    m.cil(0, .18, 0, .07, .09, 1.2, '#7a4a2e', 5, {rz: PI / 2, ry: .4}).cil(0, .22, 0, .07, .09, 1.2, '#8a5a2e', 5, {rz: PI / 2, ry: 2}).cil(0, .26, 0, .07, .09, 1.1, '#6a4028', 5, {rz: PI / 2, ry: 3.3});
    const g = new T.Group(); g.add(m.mesh()); const f = chamas(1); f.position.y = .2; g.add(f); g.userData.f = f; return g;
  }
  function abrigo(){
    const m = new Malha();
    for (const s of [-1, 1]) m.cil(s * 1.6, 1.1, 0, .09, .11, 2.6, '#8a5a2e', 5, {rz: s * .62}).cil(s * 1.6, 1.1, 1.9, .09, .11, 2.6, '#8a5a2e', 5, {rz: s * .62}).cil(s * 1.6, 1.1, -1.9, .09, .11, 2.6, '#8a5a2e', 5, {rz: s * .62});
    m.cil(0, 2.2, 0, .1, .1, 4.4, '#7a4a2e', 5, {rx: PI / 2});
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) m.caixa(s * (.45 + i * .28), 1.9 - i * .38, 0, .7, .08, 4.1, i % 2 ? '#3ac05a' : '#5ad84a', {rz: s * -.93});
    m.caixa(0, .05, -.2, 2.2, .1, 2.6, '#c8924a').caixa(0, .14, -.5, 1.6, .08, 1.6, '#e05a3a');
    return m.mesh();
  }

  return {grupo, agua, lava, lava2, nuvens, altura, inclEm, ehMar, naLava, bioma, M, LADO, RAIO, PRAIA, VULCAO, LAGO, PANTANO, FLORESTA, MESAS, PLANICIE, NINHO, LAVA, ZONAS, zonaEm,
    nos, TIPOS, pertoNos, poeNo, poeBagas, pedacos, empurra, circulo, solido, tira, livre, pessoa, dino, VIS, arma, chamas, fogueira, abrigo, Malha, mats, lim, mist, suave, ruido, fbm, distRio};
}
