/* Ilha do Náufrago — mundo: relevo da ilha, mar, lagoa, vegetação, aldeia, destroços do avião, farol, colisão e modelos 3D.
   Tudo sai de uma semente fixa: os ids das árvores, pedras e pontos de busca são os mesmos em qualquer aparelho. */
function criaIlha(T, leve){
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const lim = (v, a, b) => v < a ? a : v > b ? b : v, mist = (a, b, k) => a + (b - a) * k;
  const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function semente(s){ let a = s >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const R = semente(714), rnd = (a, b) => a + R() * (b - a);
  function h2(i, j){ let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function ruido(x, z){
    const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    return mist(mist(h2(i, j), h2(i + 1, j), u), mist(h2(i, j + 1), h2(i + 1, j + 1), u), v) * 2 - 1;
  }
  function fbm(x, z, o){ let s = 0, a = 1, f = 1, n = 0; for (let k = 0; k < o; k++){ s += ruido(x * f + k * 17.3, z * f - k * 9.1) * a; n += a; a *= .5; f *= 2.03; } return s / n; }

  const mats = {
    cor: new T.MeshLambertMaterial({vertexColors: true}),
    duplo: new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}),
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
  /* desenha em coordenadas locais de uma construção girada em a radianos (+z local = frente) */
  function local(x, z, a, y0, m){
    const c = Math.cos(a), s = Math.sin(a);
    const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const op = o => Object.assign({}, o, {ry: a + ((o && o.ry) || 0)});
    const L = {
      P,
      caixa(lx, y, lz, w, h, d, cor, o){ const p = P(lx, lz); m.caixa(p[0], y + y0, p[1], w, h, d, cor, op(o)); return L; },
      cil(lx, y, lz, r1, r2, h, cor, seg, o){ const p = P(lx, lz); m.cil(p[0], y + y0, p[1], r1, r2, h, cor, seg, op(o)); return L; },
      cone(lx, y, lz, rr, h, cor, seg, o){ const p = P(lx, lz); m.cone(p[0], y + y0, p[1], rr, h, cor, seg, op(o)); return L; },
      bola(lx, y, lz, rr, cor, o){ const p = P(lx, lz); m.bola(p[0], y + y0, p[1], rr, cor, op(o)); return L; },
    };
    return L;
  }

  /* ---------- colisão: caixas alinhadas e círculos numa grade ---------- */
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
    consulta(x0 - f, z0 - f, x1 + f, z1 + f, s => {
      if (!ok || (filtro && !filtro(s))) return;
      if (s.c){ const cx = lim(s.x, x0 - f, x1 + f), cz = lim(s.z, z0 - f, z1 + f); if (Math.hypot(cx - s.x, cz - s.z) < s.r) ok = false; }
      else if (s.x1 > x0 - f && s.x0 < x1 + f && s.z1 > z0 - f && s.z0 < z1 + f) ok = false;
    });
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
  function solidoEm(x, z, filtro){
    let r = null;
    consulta(x, z, x, z, s => { if (r || (filtro && !filtro(s))) return; if (s.c ? Math.hypot(x - s.x, z - s.z) < s.r : x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) r = s; });
    return r;
  }

  /* ---------- a ilha ---------- */
  const RAIO = 430, M = 640, LADO = M * 2;
  const raioCosta = a => RAIO + 55 * Math.sin(3 * a + 1.3) + 38 * Math.sin(5 * a + .4) + 18 * Math.sin(9 * a + 2.1) + 9 * Math.sin(14 * a + .7);
  const pol = (a, k) => { const r = raioCosta(a) * k; return {x: Math.cos(a) * r, z: Math.sin(a) * r}; };
  const VULCAO = {x: 30, z: -50, r: 165, h: 88};
  const LAGOA = {x: -150, z: 150, r: 32, y: 3.4};
  const ALDEIA = pol(-.62, .6);
  const PRAIA = pol(PI / 2 + .12, .955);
  const DESTROCOS = pol(.32, .985);
  const CABINE = pol(.4, 1.16);
  const FAROL = pol(-PI / 2 - .55, .9);
  const ROCHEDOS = pol(PI + .25, .6);
  const SELVA = pol(PI * .8, .5);
  const PICO = {x: VULCAO.x + 2, z: VULCAO.z + 19};

  function altCru(x, z){
    const a = Math.atan2(z, x), d = Math.hypot(x, z), rc = raioCosta(a), e = (rc - d) / rc;
    const n = fbm(x * .011 + 40, z * .011 - 20, 4);
    let h;
    if (e < 0) h = Math.max(-18, -1.2 + e * 70 + n * 1.2);
    else h = mist(-1.2, 1.7, suave(0, .05, e)) + suave(.04, .22, e) * (3.5 + (n + .3) * 9 + fbm(x * .035, z * .035, 3) * 2.2);
    const dv = Math.hypot(x - VULCAO.x, z - VULCAO.z);
    if (dv < VULCAO.r){
      h += VULCAO.h * Math.pow(1 - dv / VULCAO.r, 1.6) * (1 + fbm(x * .04, z * .04, 2) * .18);
      if (dv < 24) h -= Math.pow(1 - dv / 24, 1.5) * 26;
    }
    const dc = Math.hypot(x - CABINE.x, z - CABINE.z); if (dc < 34) h = Math.max(h, mist(-1.7, h, suave(12, 34, dc)));
    return h;
  }
  const planos = [];
  function aplaina(p, r0, r1){ p.y = altCru(p.x, p.z); planos.push({p, r0, r1}); }
  aplaina(ALDEIA, 56, 86); aplaina(FAROL, 15, 28); aplaina(PICO, 5, 11);
  function alt(x, z){
    let h = altCru(x, z);
    const dl = Math.hypot(x - LAGOA.x, z - LAGOA.z);
    if (dl < LAGOA.r + 30){ const alvo = dl < LAGOA.r ? LAGOA.y - .4 - 3.2 * (1 - dl / LAGOA.r) : LAGOA.y + .5; h = mist(h, alvo, suave(LAGOA.r + 30, LAGOA.r - 2, dl)); }
    for (const q of planos){ const d = Math.hypot(x - q.p.x, z - q.p.z); if (d < q.r1) h = mist(h, q.p.y, suave(q.r1, q.r0, d)); }
    return h;
  }
  const N = leve ? 170 : 240, PASSO = LADO / N, NV = N + 1, H = new Float32Array(NV * NV);
  for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) H[j * NV + i] = alt(-M + i * PASSO, -M + j * PASSO);
  /* altura exata da malha do chão (mesma triangulação) */
  function altura(x, z){
    const gx = (x + M) / PASSO, gz = (z + M) / PASSO;
    if (gx < 0 || gz < 0 || gx >= N || gz >= N) return -18;
    const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, b = j * NV + i;
    const a0 = H[b], b0 = H[b + 1], c0 = H[b + NV], d0 = H[b + NV + 1];
    return fx + fz < 1 ? a0 + (b0 - a0) * fx + (c0 - a0) * fz : d0 + (c0 - d0) * (1 - fx) + (b0 - d0) * (1 - fz);
  }
  const inclEm = (x, z) => Math.hypot(altura(x + 1.5, z) - altura(x - 1.5, z), altura(x, z + 1.5) - altura(x, z - 1.5)) / 3;
  const selvaK = (x, z) => lim(fbm(x * .006 + 11, z * .006 + 5, 3) * 1.4 + .2 + (1 - Math.min(1, Math.hypot(x - SELVA.x, z - SELVA.z) / 210)) * .9, 0, 1);
  const naLagoa = (x, z) => Math.hypot(x - LAGOA.x, z - LAGOA.z) < LAGOA.r + 1 && altura(x, z) < LAGOA.y;

  const grupo = new T.Group();
  /* chão com cores por altura, inclinação e mata */
  {
    const cAreia = new T.Color('#d8c48c'), cAreiaM = new T.Color('#b8a272'), cFundo = new T.Color('#1e4a5a'), cGrama = new T.Color('#6a9a3e'), cMata = new T.Color('#3e6e2a');
    const cRocha = new T.Color('#7a7064'), cLava = new T.Color('#4a3a34'), cTerra = new T.Color('#8a7450'), cLama = new T.Color('#6a6a44'), out = new T.Color();
    const pos = new Float32Array(NV * NV * 3), cor = new Float32Array(NV * NV * 3);
    for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++){
      const k = j * NV + i, x = -M + i * PASSO, z = -M + j * PASSO, h = H[k];
      const s = Math.hypot(H[j * NV + Math.min(N, i + 1)] - H[j * NV + Math.max(0, i - 1)], H[Math.min(N, j + 1) * NV + i] - H[Math.max(0, j - 1) * NV + i]) / (2 * PASSO);
      const n = ruido(x * .15, z * .15) * .5 + ruido(x * .03, z * .03) * .5;
      if (h < -.2) out.copy(cAreiaM).lerp(cFundo, lim(-h / 12, 0, 1));
      else if (h < 2.1){ out.copy(cAreia); if (h < .25) out.lerp(cAreiaM, .5); }
      else {
        out.copy(cGrama).lerp(cMata, selvaK(x, z)); if (h < 2.8) out.lerp(cAreia, (2.8 - h) / .7);
        if (s > .55 || h > 38) out.lerp(cRocha, lim(Math.max((s - .55) * 3, (h - 38) / 12), 0, 1));
        if (h > 58) out.lerp(cLava, lim((h - 58) / 10, 0, 1));
      }
      const da = Math.hypot(x - ALDEIA.x, z - ALDEIA.z); if (da < 50) out.lerp(cTerra, suave(50, 36, da) * .8);
      const dl = Math.hypot(x - LAGOA.x, z - LAGOA.z); if (dl < LAGOA.r + 6 && h > LAGOA.y - 1.2) out.lerp(cLama, .6 * suave(LAGOA.r + 6, LAGOA.r, dl));
      out.multiplyScalar(.92 + n * .12);
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; cor[k * 3] = out.r; cor[k * 3 + 1] = out.g; cor[k * 3 + 2] = out.b;
    }
    const idx = new Uint32Array(N * N * 6); let q = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){ const a = j * NV + i, b = a + 1, c = a + NV, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(cor, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
    grupo.add(new T.Mesh(g, new T.MeshLambertMaterial({vertexColors: true})));
  }
  /* mar, lagoa e espuma na beira */
  const mar = new T.Mesh(new T.PlaneGeometry(7000, 7000), new T.MeshPhongMaterial({color: '#1f86a8', transparent: true, opacity: .82, shininess: 50, specular: '#4a7a8a'}));
  mar.rotation.x = -PI / 2; grupo.add(mar);
  const lago = new T.Mesh(new T.CircleGeometry(LAGOA.r + 3, 40), new T.MeshPhongMaterial({color: '#3ab0c0', transparent: true, opacity: .82, shininess: 90, specular: '#c8f0f8'}));
  lago.rotation.x = -PI / 2; lago.position.set(LAGOA.x, LAGOA.y, LAGOA.z); grupo.add(lago);
  const espuma = (() => {
    const NA = leve ? 260 : 420, p = [];
    const borda = [];
    for (let k = 0; k < NA; k++){ const a = k / NA * TAU, c = Math.cos(a), s = Math.sin(a); let r = raioCosta(a) + 40; while (r > 60 && altura(c * r, s * r) < -.05) r -= .7; borda.push([c, s, r]); }
    for (let k = 0; k < NA; k++){
      const [c0, s0, r0] = borda[k], [c1, s1, r1] = borda[(k + 1) % NA];
      const A = [c0 * (r0 - 1.2), .07, s0 * (r0 - 1.2)], B = [c0 * (r0 + 3), .07, s0 * (r0 + 3)], C = [c1 * (r1 - 1.2), .07, s1 * (r1 - 1.2)], D = [c1 * (r1 + 3), .07, s1 * (r1 + 3)];
      p.push(...A, ...C, ...B, ...B, ...C, ...D);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    const m = new T.Mesh(g, new T.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .35, depthWrite: false, side: T.DoubleSide}));
    grupo.add(m); return m;
  })();

  /* ---------- vegetação e recursos (instanciados, com ids fixos) ---------- */
  function geoArvore(){
    return new Malha().cil(0, 2.6, 0, .22, .38, 5.2, '#6a4a2e', 6)
      .bola(0, 5.8, 0, 2.2, '#3e7a2a', {det: 0, sy: .8}).bola(.9, 6.8, .4, 1.6, '#4a8a32', {det: 0}).bola(-.8, 6.5, -.6, 1.7, '#356a24', {det: 0}).bola(.1, 7.6, -.2, 1.3, '#58983a', {det: 0}).geo();
  }
  function geoArvore2(){
    return new Malha().cil(0, 4.5, 0, .35, .6, 9, '#5a4030', 6).cil(0, .4, 0, .6, 1, .8, '#4a3428', 6).cil(1.4, 6.6, .2, .06, .06, 4.4, '#3a6a2a', 3, {rz: .25})
      .bola(0, 9.6, 0, 3.6, '#2e6a24', {det: 0, sy: .45}).bola(2.2, 9.2, 1, 2.4, '#3a7a2a', {det: 0, sy: .5}).bola(-2, 9.4, -1.2, 2.6, '#28601e', {det: 0, sy: .5}).bola(.5, 10.6, -.4, 2.2, '#44862e', {det: 0, sy: .5}).geo();
  }
  function geoPalmeira(){
    const m = new Malha(); let x = 0, y = 0;
    for (let i = 0; i < 6; i++){ const dx = .16 + i * .06; m.cil(x + dx / 2, y + .75, 0, .19 - i * .014, .23 - i * .014, 1.56, i % 2 ? '#8a6a44' : '#7a5a3a', 5, {rz: -Math.atan2(dx, 1.5)}); x += dx; y += 1.5; }
    for (let k = 0; k < 8; k++){ const a = k / 8 * TAU + .2; m.caixa(x + Math.cos(a) * 1.5, y - .2, Math.sin(a) * 1.5, 3.1, .06, .62, k % 2 ? '#4a9a3a' : '#3a8a2e', {ry: -a, rz: -.4}); }
    m.bola(x + .25, y - .45, .15, .2, '#6a4a22', {det: 0}).bola(x - .1, y - .5, -.25, .2, '#7a5a2a', {det: 0}).bola(x - .2, y - .42, .22, .2, '#6a4a22', {det: 0});
    return m.geo();
  }
  const geoPedra = () => new Malha().bola(0, .5, 0, 1.2, '#8a8278', {det: 0, sx: 1.2, sy: .8}).bola(.7, .3, .4, .7, '#7a7268', {det: 0}).geo();
  const geoArbusto = () => new Malha().bola(0, .55, 0, .8, '#3a7a2e', {det: 0, sy: .8}).bola(.5, .45, .3, .55, '#468a36', {det: 0}).bola(-.45, .4, -.2, .6, '#2e6a26', {det: 0}).geo();
  const geoBagas = () => { const m = new Malha(); [[.3, .95, .45], [-.4, .8, .4], [.6, .7, -.3], [-.2, .95, -.5], [.75, .55, .45], [-.75, .55, -.1], [.1, 1.08, .1], [.4, .7, .75]].forEach(([x, y, z]) => m.bola(x, y, z, .1, '#d8283a', {det: 0})); return m.geo(); };
  const geoCapim = () => { const m = new Malha(); for (let i = 0; i < 7; i++) m.cone(Math.cos(i * 2.4) * .25, .45, Math.sin(i * 2.4) * .25, .06, .95, i % 2 ? '#a8b84a' : '#8aa83a', 3, {rx: Math.sin(i * 1.7) * .35, rz: Math.cos(i * 1.3) * .35}); return m.geo(); };
  const geoErvas = () => { const m = new Malha(); for (let i = 0; i < 4; i++){ const x = Math.cos(i * 1.6) * .18, z = Math.sin(i * 1.6) * .18; m.cil(x, .25, z, .02, .03, .5, '#4a8a3a', 3).bola(x, .52, z, .09, i % 2 ? '#a05ad8' : '#c07ae8', {det: 0}).caixa(x, .2, z, .3, .02, .1, '#5a9a3a', {ry: i}); } return m.geo(); };
  const geoPedrinha = () => new Malha().bola(0, .08, 0, .22, '#9a948a', {det: 0, sy: .5}).bola(.3, .06, .15, .15, '#8a8478', {det: 0, sy: .6}).bola(-.2, .06, .25, .16, '#a8a296', {det: 0, sy: .5}).geo();
  const geoTronco = () => new Malha().cil(0, .25, 0, .24, .3, 3, '#c8b8a0', 6, {rz: PI / 2}).cil(.6, .45, .3, .07, .09, .9, '#b8a890', 4, {rz: .6, ry: .8}).geo();

  const TIPOS = {
    arvore: {geo: geoArvore(), col: .55, alt: 6, pedaco: true},
    arvore2: {geo: geoArvore2(), col: .7, alt: 9, pedaco: true},
    palmeira: {geo: geoPalmeira(), col: .4, alt: 8, pedaco: true},
    pedra: {geo: geoPedra(), col: 1.05, alt: 1.3, pedaco: true},
    arbusto: {geo: geoArbusto()},
    capim: {geo: geoCapim()},
    ervas: {geo: geoErvas()},
    pedrinha: {geo: geoPedrinha()},
    tronco: {geo: geoTronco()},
  };
  for (const k in TIPOS) TIPOS[k].lista = [];
  const nos = [], CN = 24, gradeNos = new Map();
  function novoNo(tipo, x, z, s, ry){
    const t = TIPOS[tipo], no = {id: nos.length, tipo, x, z, y: altura(x, z), s, ry, ok: true, hp: 0, fruta: tipo === 'arbusto'};
    nos.push(no); t.lista.push(no);
    const c = (Math.floor(x / CN) + 100) * 1000 + Math.floor(z / CN) + 100; let a = gradeNos.get(c); if (!a) gradeNos.set(c, a = []); a.push(no);
    if (t.col) no.sol = circulo(x, z, t.col * s, t.alt, 'no', no);
    return no;
  }
  function pertoNos(x, z, r, fn){
    for (let i = Math.floor((x - r) / CN); i <= Math.floor((x + r) / CN); i++) for (let j = Math.floor((z - r) / CN); j <= Math.floor((z + r) / CN); j++){
      const a = gradeNos.get((i + 100) * 1000 + j + 100); if (a) for (const n of a) fn(n);
    }
  }
  function vago(x, z, f){ let ok = true; pertoNos(x, z, f, n => { if (ok && Math.hypot(n.x - x, n.z - z) < f) ok = false; }); return ok; }
  const RESERVA = [{x: ALDEIA.x, z: ALDEIA.z, r: 52}, {x: FAROL.x, z: FAROL.z, r: 22}, {x: DESTROCOS.x, z: DESTROCOS.z, r: 26}, {x: PICO.x, z: PICO.z, r: 10}, {x: PRAIA.x, z: PRAIA.z, r: 7}, {x: LAGOA.x, z: LAGOA.z, r: LAGOA.r + 3}, {x: CABINE.x, z: CABINE.z, r: 30}];
  const reservado = (x, z) => RESERVA.some(q => Math.hypot(x - q.x, z - q.z) < q.r);
  function semeiaPerto(tipo, n, cx, cz, r0, r1, ok){
    for (let c = 0, t = 0; c < n && t < 600; t++){
      const a = R() * TAU, r = rnd(r0, r1), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (!ok(altura(x, z)) || !vago(x, z, 2.5) || Math.hypot(x - PRAIA.x, z - PRAIA.z) < 5) continue;
      novoNo(tipo, x, z, rnd(.9, 1.1), R() * TAU); c++;
    }
  }
  /* começo garantido: madeira, pedra e capim perto da praia onde você acorda */
  semeiaPerto('tronco', 5, PRAIA.x, PRAIA.z, 8, 40, h => h > .4 && h < 1.9);
  semeiaPerto('pedrinha', 5, PRAIA.x, PRAIA.z, 8, 40, h => h > .4 && h < 2.4);
  semeiaPerto('capim', 6, PRAIA.x, PRAIA.z, 20, 60, h => h > 2.3 && h < 20);
  semeiaPerto('arbusto', 3, PRAIA.x, PRAIA.z, 25, 70, h => h > 2.5 && h < 20);
  semeiaPerto('palmeira', 6, PRAIA.x, PRAIA.z, 12, 45, h => h > 1.7 && h < 6);
  function espalha(tipo, n, ok, folga){
    for (let c = 0, t = 0; c < n && t < n * 30; t++){
      const a = R() * TAU, r = Math.sqrt(R()) * (RAIO + 70), x = Math.cos(a) * r, z = Math.sin(a) * r, h = altura(x, z);
      if (!ok(x, z, h) || reservado(x, z) || !vago(x, z, folga)) continue;
      novoNo(tipo, x, z, rnd(.8, 1.25), R() * TAU); c++;
    }
  }
  const costa = (x, z) => 1 - Math.hypot(x, z) / raioCosta(Math.atan2(z, x));
  const q = leve ? .6 : 1;
  espalha('arvore2', 900 * q, (x, z, h) => h > 3 && h < 40 && inclEm(x, z) < .6 && selvaK(x, z) > .5 && R() < selvaK(x, z), 5);
  espalha('arvore', 2300 * q, (x, z, h) => h > 2.8 && h < 50 && inclEm(x, z) < .75 && R() < selvaK(x, z) * 1.1 + .12, 3.2);
  espalha('palmeira', 700 * q, (x, z, h) => h > 1.7 && h < 9 && (costa(x, z) < .16 || R() < .12), 3);
  espalha('pedra', 400 * q, (x, z, h) => h > 2 && (R() < .3 || Math.hypot(x - ROCHEDOS.x, z - ROCHEDOS.z) < 120 || h > 30), 3);
  espalha('arbusto', 460, (x, z, h) => h > 2.4 && h < 40, 2);
  espalha('capim', 520, (x, z, h) => h > 2.2 && h < 45, 1.6);
  espalha('ervas', 80, (x, z, h) => h > 3 && h < 35 && selvaK(x, z) > .55, 2);
  espalha('pedrinha', 220, (x, z, h) => h > .4 && h < 30 && (h < 2.1 || R() < .4), 2);
  espalha('tronco', 90, (x, z, h) => h > .3 && h < 1.9, 4);

  /* instâncias: as árvores e pedras vão em pedaços do mapa (a câmera só desenha o que vê) */
  const mtx = new T.Matrix4(), qq = new T.Quaternion(), vv = new T.Vector3(), ss = new T.Vector3(), eixoY = new T.Vector3(0, 1, 0), ZERO = new T.Matrix4().makeScale(0, 0, 0);
  function matNo(n, m){ qq.setFromAxisAngle(eixoY, n.ry); vv.set(n.x, n.y - .12, n.z); ss.set(n.s, n.s, n.s); return m.compose(vv, qq, ss); }
  const CH = 214, pedacos = [];
  for (const tipo in TIPOS){
    const t = TIPOS[tipo];
    if (!t.pedaco){
      const im = new T.InstancedMesh(t.geo, mats.cor, Math.max(1, t.lista.length)); im.frustumCulled = false;
      t.lista.forEach((n, i) => { n.im = im; n.k = i; im.setMatrixAt(i, matNo(n, mtx)); }); grupo.add(im);
      if (tipo === 'arbusto'){ t.bagas = new T.InstancedMesh(geoBagas(), mats.cor, Math.max(1, t.lista.length)); t.bagas.frustumCulled = false; t.lista.forEach((n, i) => t.bagas.setMatrixAt(i, matNo(n, mtx))); grupo.add(t.bagas); }
      continue;
    }
    const por = new Map();
    for (const n of t.lista){ const c = Math.floor((n.x + M) / CH) * 100 + Math.floor((n.z + M) / CH); let a = por.get(c); if (!a) por.set(c, a = []); a.push(n); }
    for (const l of por.values()){
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const n of l){ x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); z0 = Math.min(z0, n.z); z1 = Math.max(z1, n.z); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); }
      const g = new T.BufferGeometry(); for (const nm in t.geo.attributes) g.setAttribute(nm, t.geo.attributes[nm]);
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, cy = (y0 + y1) / 2 + 5;
      g.boundingSphere = new T.Sphere(new T.Vector3(cx, cy, cz), Math.hypot(x1 - x0, y1 - y0 + 10, z1 - z0) / 2 + 8);
      const im = new T.InstancedMesh(g, mats.cor, l.length);
      l.forEach((n, i) => { n.im = im; n.k = i; im.setMatrixAt(i, matNo(n, mtx)); });
      grupo.add(im); pedacos.push({im, x: cx, z: cz});
    }
  }
  function poeNo(n, vis){
    n.ok = vis; n.im.setMatrixAt(n.k, vis ? matNo(n, mtx) : ZERO); n.im.instanceMatrix.needsUpdate = true;
    if (n.tipo === 'arbusto') poeBagas(n, vis && n.fruta);
    if (n.sol){ if (vis){ if (!n.sol.cel.length) registra(n.sol); } else tira(n.sol); }
  }
  function poeBagas(n, vis){ const b = TIPOS.arbusto.bagas; n.fruta = vis; b.setMatrixAt(n.k, vis ? matNo(n, mtx) : ZERO); b.instanceMatrix.needsUpdate = true; }

  /* ---------- lugares ---------- */
  const est = new Malha(), PONTOS = [];
  function ponto(id, nome, x, z, tipo){ const p = {id, nome, x, z, y: Math.max(altura(x, z), -1.6), tipo}; PONTOS.push(p); return p; }
  const malaCor = ['#c83a3a', '#2a5aa8', '#e8b030', '#3a8a5a', '#8a4ac8', '#e86a2a', '#4a4a4a'];
  function mala(x, z, i, a){ const y = Math.max(altura(x, z), -.4); local(x, z, a, y, est).caixa(0, .3, 0, .9, .6, .3, malaCor[i % malaCor.length]).caixa(0, .66, 0, .3, .08, .05, '#2a2a2a').caixa(0, .3, .16, .7, .04, .02, '#e8e0d0'); circulo(x, z, .5, .7, 'mala'); }

  /* Aldeia dos Mascarados: cabanas em roda, totens, fogueira e paliçada */
  const CABANAS_ALD = [], BAU = {}, FOGO_ALDEIA = {x: ALDEIA.x, z: ALDEIA.z, y: ALDEIA.y};
  {
    const {x: cx, z: cz, y: cy} = ALDEIA;
    for (let i = 0; i < 7; i++){
      const a = i / 7 * TAU + .3, chefe = i === 0, r = chefe ? 31 : 27, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const L = local(x, z, Math.atan2(cx - x, cz - z), cy, est), R0 = chefe ? 4.6 : 3.2;
      L.cil(0, 1.2, 0, R0, R0, 2.4, i % 2 ? '#9a7a4a' : '#8a6a3e', 12).cone(0, 2.4 + (chefe ? 2.2 : 1.6), 0, R0 + 1.1, chefe ? 4.4 : 3.2, '#c9a85a', 12).cil(0, 2.4 + (chefe ? 4.5 : 3.3), 0, .15, .3, .8, '#8a6a3e', 5);
      L.caixa(0, .95, R0 - .05, 1.1, 1.9, .3, '#2a1e14');
      if (chefe){
        L.caixa(-1.3, 2.0, R0 + .12, .55, .7, .1, '#e8e0d0').caixa(1.3, 2.0, R0 + .12, .55, .7, .1, '#c83a2a').caixa(-1.42, 2.1, R0 + .18, .1, .08, .02, '#111').caixa(-1.18, 2.1, R0 + .18, .1, .08, .02, '#111').caixa(1.18, 2.1, R0 + .18, .1, .08, .02, '#111').caixa(1.42, 2.1, R0 + .18, .1, .08, .02, '#111');
        const p = L.P(0, R0 + 2.6); BAU.x = p[0]; BAU.z = p[1];
        L.caixa(0, .35, R0 + 2.6, 1.3, .7, .8, '#6a4024').caixa(0, .72, R0 + 2.6, 1.34, .1, .84, '#8a5a30').caixa(0, .45, R0 + 3.01, .2, .25, .04, '#e8c040');
        circulo(BAU.x, BAU.z, .75, 1, 'bau');
      }
      circulo(x, z, R0 + .2, 4, 'casa'); CABANAS_ALD.push({x, z, r: R0});
    }
    // fogueira central (as chamas o jogo põe)
    for (let i = 0; i < 10; i++){ const a = i / 10 * TAU; est.bola(cx + Math.cos(a) * 1.3, cy + .15, cz + Math.sin(a) * 1.3, .3, '#6a6660', {det: 0}); }
    for (let i = 0; i < 5; i++) est.cil(cx, cy + .3, cz, .09, .11, 2, '#4a3220', 5, {rz: PI / 2, ry: i * PI / 5});
    circulo(cx, cz, 1.6, .5, 'fogo');
    // totens
    for (let k = 0; k < 4; k++){
      const a = k * PI / 2 + .8, x = cx + Math.cos(a) * 13, z = cz + Math.sin(a) * 13, L = local(x, z, Math.atan2(cx - x, cz - z), cy, est);
      L.caixa(0, 1.2, 0, .9, 2.4, .9, '#7a5034').caixa(0, 2.9, 0, .8, 1, .8, '#8a6040');
      [[1.7, '#e8e0d0'], [3.0, '#f0c040']].forEach(([y, c]) => L.caixa(-.2, y, .46, .18, .14, .04, c).caixa(.2, y, .46, .18, .14, .04, c).caixa(0, y - .35, .46, .4, .1, .04, '#c83a2a'));
      L.caixa(0, 3.55, 0, 2.6, .3, .5, '#c83a2a').caixa(0, 3.8, 0, .5, .5, .5, '#3a6a8a');
      circulo(x, z, .7, 4, 'totem');
    }
    // paliçada com duas entradas
    const e1 = Math.atan2(-cz, -cx), e2 = e1 + PI * .9, RP = 45;
    for (let a = 0; a < TAU; a += 1.25 / RP){
      if (Math.abs(Math.atan2(Math.sin(a - e1), Math.cos(a - e1))) < .085 || Math.abs(Math.atan2(Math.sin(a - e2), Math.cos(a - e2))) < .085) continue;
      const x = cx + Math.cos(a) * RP, z = cz + Math.sin(a) * RP, y = altura(x, z), c = (a * 7 | 0) % 2 ? '#7a5a3a' : '#6a4a2e';
      est.cil(x, y + 1.3, z, .17, .2, 2.6, c, 5).cone(x, y + 2.85, z, .17, .5, c, 5);
      circulo(x, z, .42, 3, 'palica');
    }
    for (const e of [e1, e2]) for (const s of [-1, 1]){
      const a = e + s * .1, x = cx + Math.cos(a) * RP, z = cz + Math.sin(a) * RP, y = altura(x, z);
      est.cil(x, y + 2, z, .25, .3, 4, '#5a3a22', 6).caixa(x, y + 3.6, z, .7, .9, .2, s > 0 ? '#c83a2a' : '#e8e0d0', {ry: -a + PI / 2});
      circulo(x, z, .5, 4, 'palica');
    }
  }

  /* destroços do avião na praia: fuselagem, asa, turbina e malas espalhadas */
  const MALAS = [];
  {
    const a0 = .32, nx = Math.cos(a0), nz = Math.sin(a0), tx = -nz, tz = nx;
    const ex = Math.cos(.6) * tx + Math.sin(.6) * nx, ez = Math.cos(.6) * tz + Math.sin(.6) * nz;
    const cx = DESTROCOS.x - nx * 6, cz = DESTROCOS.z - nz * 6, ang = Math.atan2(-ez, ex);
    const L = local(cx, cz, ang, 1.0, est);
    L.cil(0, 0, 0, 2.3, 2.3, 18, '#e8ecf0', 14, {rz: PI / 2}).cil(-11, .5, 0, 1.0, 2.25, 4, '#e0e4e8', 14, {rz: PI / 2});
    L.caixa(-12.2, 2.9, 0, 3, 3.6, .25, '#e8ecf0', {rz: -.35}).caixa(-12.4, 3.1, 0, 1.6, 1.3, .28, '#e86a2a', {rz: -.35}).caixa(-12, .7, 0, 2.4, .15, 6.4, '#dde2e6');
    L.caixa(0, .4, 2.28, 18, .35, .06, '#2a5aa8').caixa(0, .4, -2.28, 18, .35, .06, '#2a5aa8');
    for (let i = 0; i < 13; i++){ L.caixa(-7.5 + i * 1.2, .95, 2.13, .34, .44, .06, '#1a2430').caixa(-7.5 + i * 1.2, .95, -2.13, .34, .44, .06, '#1a2430'); }
    L.cil(9.05, 0, 0, 2.2, 2.2, .12, '#14181e', 14, {rz: PI / 2});
    for (let k = 0; k < 10; k++){ const b = k / 10 * TAU; L.caixa(9.2 + (k % 3) * .15, Math.cos(b) * 2.2, Math.sin(b) * 2.2, .6 + (k % 2) * .4, .5, .4, '#5a5e66', {rx: b}); }
    L.caixa(-1.5, 1.2, 0, 1.1, 1.9, 4.65, '#c8ccd2');
    for (let i = -12; i <= 10; i += 2){ const p = L.P(i, 0); circulo(p[0], p[1], 2.25, 4, 'aviao'); }
    // asa e turbina caídas
    const w = L.P(-3, -9), yw = Math.max(altura(w[0], w[1]), -.6);
    local(w[0], w[1], ang + .5, yw, est).caixa(0, .25, 0, 12, .35, 3.6, '#c8ccd2').caixa(5.8, .3, 0, .8, .4, 3.7, '#e86a2a').cil(-1.5, .2, 2.4, .9, .9, 3.2, '#4a4e56', 10, {rx: PI / 2}).cil(-1.5, .2, 4.05, .7, .7, .1, '#14161a', 10, {rx: PI / 2});
    { const p = local(w[0], w[1], ang + .5, 0, est).P(0, 0); circulo(p[0], p[1], 2, 1, 'asa'); const p2 = local(w[0], w[1], ang + .5, 0, est).P(-4.5, 0); circulo(p2[0], p2[1], 1.8, 1, 'asa'); const p3 = local(w[0], w[1], ang + .5, 0, est).P(4.5, 0); circulo(p3[0], p3[1], 1.8, 1, 'asa'); }
    // porão e bagageiro: no lado mais seco
    const lA = L.P(-3, 4.2), lB = L.P(-3, -4.2), seco = altura(lA[0], lA[1]) > altura(lB[0], lB[1]) ? 1 : -1;
    const pp = L.P(-3, 4.2 * seco), pk = L.P(4, 4.2 * seco);
    L.caixa(-3, -.6, 2.4 * seco, 2.2, 1.6, .12, '#2a2e34');
    ponto('porao', 'Porão de carga', pp[0], pp[1], 'porao');
    ponto('bagageiro', 'Bagageiro da cabine', pk[0], pk[1], 'bagageiro');
    for (let i = 0; i < 7; i++){
      let x = 0, z = 0;
      for (let t = 0; t < 40; t++){ const b = R() * TAU, r = rnd(9, 26); x = cx + Math.cos(b) * r; z = cz + Math.sin(b) * r; const h = altura(x, z); if (h > .2 && h < 6 && livre(x - .6, z - .6, x + .6, z + .6)) break; }
      mala(x, z, i, R() * TAU); MALAS.push(ponto('mala' + i, 'Mala', x, z, 'mala'));
    }
  }
  /* o nariz do avião encalhado no recife */
  {
    const L = local(CABINE.x, CABINE.z, .9, -1.4, est);
    L.cil(0, 0, 0, 2.2, 2.3, 6, '#e8ecf0', 14, {rz: PI / 2 + .25}).cone(4.1, 1.05, 0, 2.2, 2.6, '#e8ecf0', 14, {rz: -PI / 2 + .25});
    L.caixa(3.1, 2.35, .8, .6, .35, .5, '#1a2430', {rz: .5}).caixa(3.1, 2.35, -.8, .6, .35, .5, '#1a2430', {rz: .5}).caixa(0, .5, 2.25, 5.8, .3, .06, '#2a5aa8', {rz: .25}).caixa(0, .5, -2.25, 5.8, .3, .06, '#2a5aa8', {rz: .25});
    L.cil(-2.95, -.75, 0, 2.1, 2.1, .12, '#14181e', 14, {rz: PI / 2 + .25});
    for (const i of [-2, 0, 2.5]){ const p = L.P(i, 0); circulo(p[0], p[1], 2.2, 3, 'aviao'); }
    const p = L.P(0, 3.4); ponto('cabine', 'Cabine do piloto', p[0], p[1], 'cabine');
  }
  /* Farol Abandonado e a casa do faroleiro */
  {
    const {x, z, y} = FAROL, L = local(x, z, 0, y, est);
    L.cil(0, 9, 0, 2.0, 2.8, 18, '#ece6da', 14).cil(0, 6, 0, 2.48, 2.6, 2, '#c8402e', 14).cil(0, 12.5, 0, 2.2, 2.31, 2, '#c8402e', 14);
    L.cil(0, 18.2, 0, 2.9, 2.9, .3, '#3a3a3a', 14).cil(0, 19.5, 0, 1.5, 1.5, 2.2, '#bfe0e8', 10).cone(0, 21.4, 0, 1.9, 1.6, '#c8402e', 10).caixa(0, 1.1, 2.7, 1, 2, .3, '#4a3a2a');
    circulo(x, z, 2.9, 18, 'farol');
    const hx = x + 9, hz = z + 3, hy = altura(hx, hz), H2 = local(hx, hz, .5, hy, est);
    H2.caixa(0, 1.5, 0, 7, 3, 5, '#d8cfbe').caixa(0, 3.45, -1.3, 7.4, .2, 3, '#8a4a3a', {rx: .5}).caixa(0, 3.45, 1.3, 7.4, .2, 3, '#7a3e30', {rx: -.5}).caixa(0, 1.1, 2.52, 1, 2.1, .1, '#3a2e24');
    H2.caixa(-2.3, 1.8, 2.52, 1, .9, .1, '#2a3a40').caixa(2.3, 1.8, 2.52, 1, .9, .1, '#2a3a40').caixa(2.3, 1.8, 2.56, 1.1, .1, .05, '#5a4a3a');
    { const a = H2.P(-1.8, 0), b = H2.P(1.8, 0); circulo(a[0], a[1], 2.6, 4, 'casa'); circulo(b[0], b[1], 2.6, 4, 'casa'); }
    ponto('farol', 'Depósito do farol', x, z + 4.2, 'farol');
    const pd = H2.P(0, 4); ponto('casafarol', 'Casa do faroleiro', pd[0], pd[1], 'casafarol');
  }
  /* Rochedos do Oeste: pedras enormes */
  for (let i = 0; i < 16; i++){
    const a = R() * TAU, r = rnd(6, 48), x = ROCHEDOS.x + Math.cos(a) * r, z = ROCHEDOS.z + Math.sin(a) * r, s = rnd(1.2, 2.6), y = altura(x, z);
    if (y < 1.5) continue;
    est.bola(x, y + s * .5, z, s * 1.6, i % 2 ? '#8a8278' : '#7a7268', {det: 0, sx: rnd(.9, 1.4), sy: rnd(.7, 1.1), sz: rnd(.9, 1.3), ry: R() * TAU});
    circulo(x, z, s * 1.45, s * 2, 'rocha');
  }
  /* marco de pedras no topo do vulcão, onde vai a fogueira de sinal */
  for (let i = 0; i < 6; i++){ const a = i / 6 * TAU; est.bola(PICO.x + Math.cos(a) * 3.2, PICO.y + .2, PICO.z + Math.sin(a) * 3.2, .35, '#5a524a', {det: 0}); }
  est.bola(PICO.x, PICO.y + .3, PICO.z - 4.5, .5, '#6a625a', {det: 0}).bola(PICO.x, PICO.y + .85, PICO.z - 4.5, .35, '#7a726a', {det: 0}).bola(PICO.x, PICO.y + 1.2, PICO.z - 4.5, .22, '#6a625a', {det: 0});
  /* caixas de carga que o mar trouxe para as praias */
  for (let i = 0, c = 0; c < 18 && i < 400; i++){
    const a = R() * TAU, rc = raioCosta(a); let r = rc;
    while (r > rc - 60 && altura(Math.cos(a) * r, Math.sin(a) * r) < .5) r -= 1;
    const x = Math.cos(a) * (r - rnd(1, 6)), z = Math.sin(a) * (r - rnd(1, 6)), h = altura(x, z);
    if (h < .4 || h > 2.4 || reservado(x, z) || !livre(x - 1, z - 1, x + 1, z + 1) || PONTOS.some(p => Math.hypot(p.x - x, p.z - z) < 30)) continue;
    const L = local(x, z, R() * TAU, h - .1, est);
    L.caixa(0, .45, 0, 1.2, .9, .9, '#8a6a3a').caixa(0, .45, 0, 1.22, .18, .92, '#e86a2a').caixa(0, .91, 0, 1.24, .04, .94, '#6a4a2a');
    circulo(x, z, .75, 1, 'caixa');
    ponto('caixa' + c, 'Caixa de carga', x, z, 'caixa'); c++;
  }
  ponto('bau', 'Baú do chefe', BAU.x, BAU.z, 'bau');
  grupo.add(est.mesh());

  const ZONAS = [
    {id: 'recife', nome: 'Recife da Cabine', sub: 'O nariz do avião encalhou aqui', x: CABINE.x, z: CABINE.z, r: 36},
    {id: 'vulcao', nome: 'Pico do Vulcão', sub: 'Daqui se vê a ilha inteira e o mar em volta', x: VULCAO.x, z: VULCAO.z, r: 48},
    {id: 'farol', nome: 'Farol Abandonado', sub: 'Ninguém acende essa luz há décadas', x: FAROL.x, z: FAROL.z, r: 50},
    {id: 'destrocos', nome: 'Destroços do Voo 714', sub: 'Malas, carga e o que sobrou do avião', x: DESTROCOS.x, z: DESTROCOS.z, r: 55},
    {id: 'lagoa', nome: 'Lagoa Azul', sub: 'Água doce! Beba à vontade', x: LAGOA.x, z: LAGOA.z, r: 62},
    {id: 'praia', nome: 'Praia do Naufrágio', sub: 'Onde o mar te deixou', x: PRAIA.x, z: PRAIA.z, r: 70},
    {id: 'aldeia', nome: 'Aldeia dos Mascarados', sub: 'Território da tribo. Eles não gostam de visitas', x: ALDEIA.x, z: ALDEIA.z, r: 85},
    {id: 'rochedos', nome: 'Rochedos do Oeste', sub: 'Pedra boa e javalis', x: ROCHEDOS.x, z: ROCHEDOS.z, r: 75},
    {id: 'selva', nome: 'Selva Fechada', sub: 'Onças e cobras. Ande com cuidado', x: SELVA.x, z: SELVA.z, r: 130},
  ];
  const zonaEm = (x, z) => { for (const q of ZONAS) if (Math.hypot(x - q.x, z - q.z) < q.r) return q; return null; };

  /* ---------- modelos ---------- */
  const cacheP = new Map();
  function geoPessoa(c){
    const k = JSON.stringify(c); if (cacheP.has(k)) return cacheP.get(k);
    const tr = new Malha(), cab = new Malha(), br = new Malha(), pe = new Malha();
    tr.caixa(0, .34, 0, .48, .62, .26, c.nativo ? c.pele : c.camisa);
    if (c.nativo){
      tr.caixa(0, .5, .135, .4, .06, .01, c.tinta).caixa(0, .36, .135, .3, .05, .01, c.tinta).caixa(0, .22, .135, .2, .05, .01, c.tinta).caixa(0, .06, 0, .5, .12, .28, '#6a4a2a');
      tr.cil(0, -.17, 0, .27, .38, .44, c.saia, 9);
    } else {
      tr.caixa(0, .02, 0, .5, .18, .28, c.calca).caixa(-.12, .06, .135, .1, .1, .01, c.camisa).caixa(.1, .4, .135, .16, .12, .01, '#b8a890').caixa(.16, .1, -.135, .14, .16, .01, '#a89880');
    }
    cab.caixa(0, .17, 0, .3, .32, .3, c.pele).caixa(0, .35, -.02, .32, .07, .33, c.cabelo).caixa(0, .2, -.15, .3, .3, .04, c.cabelo);
    if (c.mascara){
      cab.caixa(0, .16, .165, .34, .44, .05, c.mascara).caixa(-.075, .22, .19, .08, .06, .02, '#120c08').caixa(.075, .22, .19, .08, .06, .02, '#120c08').caixa(0, .05, .19, .16, .05, .02, '#120c08');
      cab.caixa(0, .33, .19, .3, .05, .02, c.tinta).caixa(-.12, .1, .19, .04, .14, .02, c.tinta).caixa(.12, .1, .19, .04, .14, .02, c.tinta);
    } else cab.caixa(-.07, .2, .151, .05, .05, .01, '#1a1410').caixa(.07, .2, .151, .05, .05, .01, '#1a1410').caixa(0, .05, .14, .24, .09, .03, c.barba || c.pele);
    if (c.cocar) for (let i = 0; i < 7; i++){ const a = (i - 3) * .28; cab.caixa(Math.sin(a) * .2, .5 + Math.cos(a) * .12, -.06, .07, .42, .03, i % 2 ? '#d83a2a' : '#f0c040', {rz: -a}); }
    br.caixa(0, -.14, 0, .15, .3, .16, c.nativo ? c.pele : c.camisa).caixa(0, -.42, 0, .13, .28, .14, c.pele);
    if (c.nativo) br.caixa(0, -.32, 0, .155, .05, .165, c.tinta);
    pe.caixa(0, -.14, 0, .19, .3, .21, c.nativo ? c.pele : c.calca).caixa(0, -.56, 0, .17, .56, .19, c.pele).caixa(0, -.87, .04, .18, .07, .26, c.sapato || c.pele);
    const G = {tr: tr.geo(), cab: cab.geo(), br: br.geo(), pe: pe.geo()}; cacheP.set(k, G); return G;
  }
  function pessoa(c){
    const G = geoPessoa(c), g = new T.Group(), corpo = new T.Group(); corpo.position.y = .9; g.add(corpo);
    const tr = new T.Mesh(G.tr, mats.cor), cab = new T.Mesh(G.cab, mats.cor); cab.position.y = .68; corpo.add(tr, cab);
    const bE = new T.Mesh(G.br, mats.cor), bD = new T.Mesh(G.br, mats.cor); bE.position.set(.33, .62, 0); bD.position.set(-.33, .62, 0); corpo.add(bE, bD);
    const pE = new T.Mesh(G.pe, mats.cor), pD = new T.Mesh(G.pe, mats.cor); pE.position.x = .13; pD.position.x = -.13; corpo.add(pE, pD);
    const mao = new T.Group(); mao.position.y = -.56; bD.add(mao);
    const maoE = new T.Group(); maoE.position.y = -.56; bE.add(maoE);
    g.scale.setScalar(c.esc || 1);
    return {g, corpo, cab, bE, bD, pE, pD, mao, maoE};
  }
  const cacheA = {};
  function animal(tipo){
    const g = new T.Group(), corpo = new T.Group(); g.add(corpo); const pernas = []; let cab = null, cauda = null; const seg = [];
    const parte = (geo, x, y, z, pai) => { const o = new T.Mesh(geo, mats.cor); o.position.set(x, y, z); (pai || corpo).add(o); return o; };
    const G = cacheA[tipo] || (cacheA[tipo] = {});
    if (tipo === 'javali'){
      G.c = G.c || new Malha().caixa(0, 0, 0, .62, .56, 1.15, '#4a3a2e').caixa(0, .3, -.05, .12, .14, .95, '#2a2018').caixa(0, -.04, -.58, .5, .48, .06, '#3e3026').geo();
      G.h = G.h || new Malha().caixa(0, 0, .2, .44, .42, .44, '#3e3026').caixa(0, -.08, .47, .24, .2, .16, '#7a5a50').caixa(-.15, .22, .05, .1, .14, .08, '#2a2018').caixa(.15, .22, .05, .1, .14, .08, '#2a2018')
        .cone(-.13, -.04, .52, .035, .2, '#f0e8d8', 4, {rx: -.7}).cone(.13, -.04, .52, .035, .2, '#f0e8d8', 4, {rx: -.7}).caixa(-.1, .08, .43, .05, .05, .02, '#1a0a0a').caixa(.1, .08, .43, .05, .05, .02, '#1a0a0a').geo();
      G.p = G.p || new Malha().caixa(0, -.17, 0, .13, .36, .14, '#3a2c22').caixa(0, -.36, .02, .13, .06, .16, '#1a1410').geo();
      parte(G.c, 0, .62, 0); cab = parte(G.h, 0, .66, .55);
      for (const [x, z] of [[.2, .38], [-.2, .38], [.2, -.4], [-.2, -.4]]) pernas.push(parte(G.p, x, .4, z));
      cauda = parte(G.t || (G.t = new Malha().cil(0, -.12, 0, .02, .03, .26, '#2a2018', 4).geo()), 0, .82, -.6);
    } else if (tipo === 'onca'){
      if (!G.c){ const m = new Malha().caixa(0, 0, 0, .5, .48, 1.4, '#d89a3a').caixa(0, -.18, 0, .42, .14, 1.2, '#f0d8a8');
        for (let i = 0; i < 16; i++){ const s = i % 2 ? 1 : -1; m.caixa(s * .255, (i % 3) * .1 - .05, -.6 + i * .075, .02, .09, .1, '#2a1a0e'); m.caixa(((i * 7) % 5 - 2) * .08, .245, -.55 + i * .07, .1, .02, .09, '#2a1a0e'); }
        G.c = m.geo(); }
      G.h = G.h || new Malha().caixa(0, 0, .2, .42, .38, .42, '#d89a3a').caixa(0, -.08, .44, .24, .18, .1, '#f0d8a8').cone(-.14, .24, .1, .07, .14, '#c88a2a', 4).cone(.14, .24, .1, .07, .14, '#c88a2a', 4)
        .caixa(-.1, .06, .42, .06, .04, .02, '#e8e040').caixa(.1, .06, .42, .06, .04, .02, '#e8e040').caixa(0, -.04, .5, .08, .05, .02, '#2a1a1a').geo();
      G.p = G.p || new Malha().caixa(0, -.24, 0, .14, .5, .15, '#d0923a').caixa(0, -.47, .03, .15, .06, .2, '#f0d8a8').geo();
      parte(G.c, 0, .72, 0); cab = parte(G.h, 0, .85, .72);
      for (const [x, z] of [[.17, .5], [-.17, .5], [.17, -.52], [-.17, -.52]]) pernas.push(parte(G.p, x, .52, z));
      cauda = parte(G.t || (G.t = new Malha().cil(0, -.4, 0, .04, .06, .8, '#d89a3a', 5).cil(0, -.82, 0, .045, .04, .12, '#2a1a0e', 5).geo()), 0, .82, -.7); cauda.rotation.x = -1.1;
    } else if (tipo === 'caranguejo'){
      G.c = G.c || new Malha().bola(0, 0, 0, .25, '#d8402a', {det: 0, sy: .45, sz: .8}).cil(-.08, .1, .15, .015, .015, .14, '#d8402a', 3).cil(.08, .1, .15, .015, .015, .14, '#d8402a', 3).bola(-.08, .18, .15, .035, '#111', {det: 0}).bola(.08, .18, .15, .035, '#111', {det: 0})
        .caixa(-.3, 0, .2, .14, .08, .16, '#e8502a', {ry: .5}).caixa(.3, 0, .2, .14, .08, .16, '#e8502a', {ry: -.5}).geo();
      G.p = G.p || new Malha().caixa(0, -.06, 0, .2, .03, .03, '#c8302a').geo();
      parte(G.c, 0, .16, 0);
      for (let i = 0; i < 6; i++){ const s = i < 3 ? 1 : -1, p = parte(G.p, s * .27, .12, (i % 3 - 1) * .1); p.rotation.z = s * .5; pernas.push(p); }
    } else if (tipo === 'cobra'){
      G.s = G.s || new Malha().bola(0, 0, 0, .1, '#4a7a2a', {det: 0, sz: 1.6}).caixa(0, .07, 0, .06, .02, .16, '#e8c83a').geo();
      G.h = G.h || new Malha().caixa(0, 0, .05, .2, .1, .24, '#3a6a22').caixa(-.06, .05, .12, .03, .03, .02, '#e8e040').caixa(.06, .05, .12, .03, .03, .02, '#e8e040').caixa(0, -.03, .2, .02, .01, .1, '#d83a3a').geo();
      for (let i = 0; i < 11; i++){ const o = new T.Mesh(G.s, mats.cor); o.scale.setScalar(1 - i * .06); g.add(o); seg.push(o); }
      cab = parte(G.h, 0, .1, 0, g); seg.unshift(cab);
    } else if (tipo === 'tubarao'){
      G.c = G.c || new Malha().bola(0, 0, 0, .7, '#6a7a84', {sx: .75, sy: .7, sz: 2.6}).bola(0, -.2, .3, .6, '#e8ecf0', {sx: .7, sy: .45, sz: 2.2}).caixa(0, .75, -.1, .1, 1, .9, '#5a6a74', {rx: -.5})
        .caixa(-.7, -.25, .4, .9, .08, .5, '#5a6a74', {rz: .4, ry: .4}).caixa(.7, -.25, .4, .9, .08, .5, '#5a6a74', {rz: -.4, ry: -.4}).caixa(-.25, .1, 1.5, .08, .08, .02, '#111').caixa(.25, .1, 1.5, .08, .08, .02, '#111').geo();
      G.t = G.t || new Malha().caixa(0, .3, -.4, .08, .9, .5, '#5a6a74', {rx: -.6}).caixa(0, -.25, -.35, .08, .6, .4, '#5a6a74', {rx: .7}).geo();
      parte(G.c, 0, 0, 0); cauda = parte(G.t, 0, 0, -1.7);
    }
    return {g, corpo, cab, pernas, cauda, seg};
  }
  const fogoMat = [new T.MeshBasicMaterial({color: '#ff6a1a', transparent: true, opacity: .85, depthWrite: false}), new T.MeshBasicMaterial({color: '#ffb23a', transparent: true, opacity: .9, depthWrite: false}), new T.MeshBasicMaterial({color: '#fff0a0', transparent: true, opacity: .95, depthWrite: false})];
  const fogoGeo = new T.ConeGeometry(.5, 1.4, 6);
  function chamas(k){
    const g = new T.Group();
    [[0, .6, 0, 1], [.25, .5, .15, .75], [-.2, .5, -.15, .7], [0, .55, 0, .55]].forEach(([x, y, z, s], i) => { const m = new T.Mesh(fogoGeo, fogoMat[Math.min(2, i === 3 ? 2 : i ? 1 : 0)]); m.position.set(x, y, z); m.scale.setScalar(s); m.userData.s = s; g.add(m); });
    g.scale.setScalar(k); return g;
  }
  function constr(t){
    const m = new Malha(), g = new T.Group(); let fogo = null, agua = null;
    if (t === 'fogueira'){
      for (let i = 0; i < 9; i++){ const a = i / 9 * TAU; m.bola(Math.cos(a) * .75, .12, Math.sin(a) * .75, .2, i % 2 ? '#7a7670' : '#8e8a84', {det: 0}); }
      for (let i = 0; i < 4; i++) m.cil(0, .18, 0, .07, .09, 1.3, '#5a3e26', 5, {rz: PI / 2, ry: i * PI / 4});
      m.cil(-1.1, .5, 0, .04, .04, 1, '#4a3220', 4).cil(1.1, .5, 0, .04, .04, 1, '#4a3220', 4).cil(0, 1, 0, .03, .03, 2.3, '#4a3220', 4, {rz: PI / 2});
      fogo = chamas(.8); g.add(fogo);
    } else if (t === 'cabana'){
      m.caixa(0, .2, 0, 4.2, .2, 4.2, '#8a6a44');
      for (const [x, z] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) m.cil(x, .4, z, .1, .12, .8, '#5a4028', 5);
      m.caixa(-1.25, 2.0, 0, 3.0, .16, 4.6, '#c9a85a', {rz: .78}).caixa(1.25, 2.0, 0, 3.0, .16, 4.6, '#b8984a', {rz: -.78}).cil(0, 3.08, 0, .1, .1, 4.8, '#5a4028', 5, {rx: PI / 2});
      for (let i = 0; i < 5; i++){ m.caixa(-1.25, 2.0 + .01, -1.8 + i * .9, 3.02, .17, .08, '#a8884a', {rz: .78}).caixa(1.25, 2.0 + .01, -1.8 + i * .9, 3.02, .17, .08, '#a8884a', {rz: -.78}); }
      m.tri([-2.1, .3, -2.1], [2.1, .3, -2.1], [0, 3, -2.1], '#a8884a').tri([2.1, .3, -2.1], [-2.1, .3, -2.1], [0, 3, -2.1], '#a8884a');
      m.caixa(0, .36, -.5, 1.8, .12, 2.4, '#5a8a3a').caixa(0, .45, -1.4, .6, .14, .4, '#c8b890');
    } else if (t === 'coletor'){
      for (const [x, z] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) m.cil(x, .8, z, .05, .06, 1.6, '#6a4a2e', 4);
      m.cone(0, 1.45, 0, 1.15, .8, '#4a8a3a', 8, {rx: PI}).cil(0, .32, 0, .42, .32, .64, '#a8643a', 9).cil(0, 1.0, 0, .04, .04, .6, '#4a8a3a', 4);
      agua = new T.Mesh(new T.CircleGeometry(.36, 10), new T.MeshBasicMaterial({color: '#5ac8e8'})); agua.rotation.x = -PI / 2; agua.position.y = .62; g.add(agua);
    } else if (t === 'bancada'){
      m.caixa(0, .85, 0, 2.2, .12, 1.0, '#9a7a50');
      for (const [x, z] of [[-1, -.4], [1, -.4], [-1, .4], [1, .4]]) m.caixa(x, .4, z, .12, .8, .12, '#6a4a2e');
      m.bola(-.6, 1, .1, .15, '#8a8680', {det: 0}).cil(.3, .95, 0, .03, .03, .7, '#8a6a44', 4, {rz: PI / 2, ry: .4}).bola(.62, .97, -.13, .1, '#8a8680', {det: 0, sx: 1.4}).cil(-.1, .95, -.25, .14, .14, .08, '#b8a060', 8);
    } else if (t === 'muro'){
      for (let i = 0; i < 9; i++){ const c = i % 2 ? '#7a5a3a' : '#6a4a2e'; m.cil(-1.8 + i * .45, 1.3, 0, .17, .2, 2.6, c, 6).cone(-1.8 + i * .45, 2.85, 0, .17, .5, c, 6); }
      m.caixa(0, .8, -.22, 4, .14, .1, '#5a4028').caixa(0, 1.9, -.22, 4, .14, .1, '#5a4028');
    } else if (t === 'estacas'){
      m.caixa(0, .15, 0, 3, .25, .3, '#5a4028');
      for (let i = 0; i < 6; i++) m.cil(-1.25 + i * .5, .55, .15, .02, .08, 1.1, '#9a7a50', 5, {rx: .6}).cil(-1.25 + i * .5, .55, -.15, .02, .08, 1.1, '#8a6a44', 5, {rx: -.6});
    } else if (t === 'sinal'){
      for (let i = 0; i < 12; i++){ const a = i / 12 * TAU; m.cil(Math.cos(a) * 1.1, 2.1, Math.sin(a) * 1.1, .09, .14, 4.4, i % 2 ? '#6a4a2e' : '#7a5a3a', 5, {rx: .3, ry: Math.atan2(-Math.cos(a), -Math.sin(a))}); }
      m.bola(0, 1.2, 0, 1.2, '#5a8a3a', {det: 0, sy: .8}).bola(0, 4.2, 0, .5, '#4a7a2e', {det: 0});
      for (let i = 0; i < 8; i++){ const a = i / 8 * TAU; m.bola(Math.cos(a) * 2.2, .15, Math.sin(a) * 2.2, .3, '#6a6660', {det: 0}); }
      fogo = chamas(2.6); fogo.visible = false; g.add(fogo);
    }
    if (m.p.length) g.add(m.mesh());
    return {g, fogo, agua};
  }
  /* armas na mão (apontam para -Y a partir da mão) */
  function arma(id){
    const m = new Malha();
    if (id === 'clava') m.cil(0, -.35, 0, .035, .08, .75, '#7a5a3a', 6).bola(0, -.7, .03, .1, '#6a4a2e', {det: 0});
    else if (id === 'machado') m.cil(0, -.3, 0, .03, .035, .78, '#8a6a44', 5).bola(0, -.62, .1, .12, '#8a8680', {det: 0, sx: .6, sz: 1.5}).cil(0, -.62, 0, .045, .045, .16, '#c8b070', 5);
    else if (id === 'lanca') m.cil(0, -.4, 0, .025, .03, 1.9, '#9a7a50', 5).cone(0, -1.45, 0, .05, .24, '#9a968e', 4, {rx: PI}).cil(0, -1.3, 0, .04, .04, .1, '#c8b070', 4);
    else if (id === 'faca') m.caixa(0, -.05, 0, .04, .14, .05, '#2a2220').caixa(0, -.24, .01, .012, .26, .06, '#c8ccd0');
    else if (id === 'facao') m.caixa(0, -.05, 0, .045, .16, .06, '#4a2a1a').caixa(0, -.14, 0, .05, .03, .12, '#5a5a5a').caixa(0, -.46, .02, .014, .6, .09, '#c8ccd0');
    else if (id === 'arco'){ for (let i = -4; i <= 4; i++){ const a = i / 4 * .9; m.caixa(0, -.1 + Math.sin(a) * .62, Math.cos(a) * .18 - .1, .035, .17, .04, '#7a5a3a', {rx: -a}); } m.cil(0, -.1, -.13, .004, .004, 1.1, '#e8e0c8', 3); }
    else if (id === 'tocha') m.cil(0, -.1, 0, .03, .04, .6, '#6a4a2e', 5).cil(0, -.42, 0, .07, .05, .16, '#8a6a3a', 6);
    else m.caixa(0, 0, 0, .01, .01, .01, '#000');
    return m.mesh();
  }
  const flecha = () => new Malha().cil(0, 0, 0, .012, .012, .8, '#9a7a50', 4, {rx: PI / 2}).cone(0, 0, .44, .035, .1, '#8a8680', 4, {rx: PI / 2}).caixa(0, .03, -.36, .01, .06, .12, '#e8e0d0').caixa(.03, 0, -.36, .06, .01, .12, '#d83a2a').mesh();
  const lancaVoo = () => new Malha().cil(0, 0, 0, .025, .025, 1.8, '#8a6a44', 5, {rx: PI / 2}).cone(0, 0, 1, .05, .24, '#4a4a4a', 4, {rx: PI / 2}).caixa(0, 0, -.8, .01, .14, .18, '#d83a2a').mesh();
  const saco = () => new Malha().caixa(0, .22, 0, .5, .44, .36, '#7a5a34').caixa(0, .46, 0, .3, .08, .2, '#5a4024').caixa(0, .25, .19, .3, .2, .02, '#d8c060').mesh();

  return {grupo, M, LADO, RAIO, altura, raioCosta, selvaK, naLagoa, inclEm, mar, lago, espuma, pedacos, nos, TIPOS, pertoNos, poeNo, poeBagas,
    PONTOS, MALAS, ZONAS, zonaEm, VULCAO, PICO, LAGOA, ALDEIA, PRAIA, DESTROCOS, CABINE, FAROL, ROCHEDOS, SELVA, BAU, CABANAS_ALD, FOGO_ALDEIA,
    empurra, livre, tira, registra, circulo, caixaRot, consulta, solidoEm,
    pessoa, animal, constr, chamas, arma, flecha, lancaVoo, saco, lim, mist, suave};
}
