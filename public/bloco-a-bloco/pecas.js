/* Bloco a Bloco — peças, cores e modelos (mesas e cenários em cenarios.js, encomendas em encomendas.js).
   Medidas: 1 casa = 1 unidade; 1 nível = LH (meio bloco). Peça na origem: centro da base em (0,0,0), frente em +z.
   A ordem de TIPOS e CORES é usada no save (índices): só acrescente no fim. `diag`: peça simétrica pela diagonal e `vira`: lados diferentes (as duas mudam o giro no espelho). */
(function(){
  'use strict';
  const T = window.THREE, LH = .5;

  /* ===== Malha: junta geometrias em partes: t (cor da peça), f (cor fixa), g (vidro), n (luz na cor da peça), l (luz de cor fixa, só nos cenários) ===== */
  class Malha {
    constructor(){ this.p = {}; }
    add(parte, geo, x, y, z, cor, rx, ry, rz){
      const g = geo.index ? geo.toNonIndexed() : geo;
      const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0));
      m.setPosition(x || 0, y || 0, z || 0);
      g.applyMatrix4(m);
      const d = this.p[parte] || (this.p[parte] = { pos: [], nor: [], col: [] });
      const P = g.attributes.position.array, N = g.attributes.normal.array;
      const c = new T.Color(cor || '#ffffff').convertSRGBToLinear();
      for (let i = 0; i < P.length; i += 3){ d.pos.push(P[i], P[i + 1], P[i + 2]); d.nor.push(N[i], N[i + 1], N[i + 2]); d.col.push(c.r, c.g, c.b); }
      return this;
    }
    fim(){
      const r = {};
      for (const k in this.p){
        const d = this.p[k], g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(d.pos, 3));
        g.setAttribute('normal', new T.Float32BufferAttribute(d.nor, 3));
        if (k === 'f' || k === 'l') g.setAttribute('color', new T.Float32BufferAttribute(d.col, 3));
        r[k] = g;
      }
      return r;
    }
  }

  /* Caixa de cantos macios (normais arredondadas), centrada */
  function caixa(w, h, d, b){
    b = Math.min(b == null ? .07 : b, w / 2.01, h / 2.01, d / 2.01);
    const g = new T.BoxGeometry(w, h, d, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, L = [w, h, d];
    const v = [0, 0, 0], n = [0, 0, 0];
    for (let i = 0; i < P.count; i++){
      const q = [P.getX(i), P.getY(i), P.getZ(i)];
      for (let a = 0; a < 3; a++){
        const s = Math.round((q[a] / L[a] + .5) * 3);
        n[a] = s === 0 ? -1 : s === 3 ? 1 : 0;
        v[a] = s <= 1 ? -L[a] / 2 + b : L[a] / 2 - b;
      }
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      P.setXYZ(i, v[0] + n[0] / l * b, v[1] + n[1] / l * b, v[2] + n[2] / l * b);
      N.setXYZ(i, n[0] / l, n[1] / l, n[2] / l);
    }
    return g;
  }
  const facetas = g => { const k = g.index ? g.toNonIndexed() : g; k.computeVertexNormals(); return k; };
  /* Pino "gema": losango lapidado, a marca das nossas peças */
  function pino(){
    const m = new Malha();
    m.add('t', facetas(new T.CylinderGeometry(.33, .37, .1, 4, 1, true)), 0, .05, 0);
    m.add('t', facetas(new T.CylinderGeometry(.17, .33, .09, 4)), 0, .145, 0);
    return m.fim().t;
  }
  const extr = (pts, esp, b) => {
    b = b == null ? .05 : b;
    const s = pts instanceof T.Shape ? pts : new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    const g = new T.ExtrudeGeometry(s, { depth: esp - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 14 });
    g.translate(0, 0, -(esp - 2 * b) / 2);
    return g;
  };
  /* Perfil (z, y) esticado na largura x */
  const perfil = (pts, w, b) => { const g = extr(pts.map(p => [-p[0], p[1]]).reverse(), w, b); g.rotateY(Math.PI / 2); return g; };
  const torno = (pts, seg) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg || 28);
  const esfera = (r, a) => new T.SphereGeometry(r, a || 16, Math.max(8, (a || 16) * .7 | 0));
  const cil = (a, b, h, s) => new T.CylinderGeometry(a, b, h, s || 20);
  const F = .985; // folga entre peças vizinhas

  const bola = (r, sx, sy, sz, a) => { const g = esfera(r, a || 12); g.scale(sx, sy, sz); return g; };
  /* Forma vista de cima, em pé sobre a mesa: Shape (x, -z) ou lista de pontos [x, z] */
  const deitada = (m, forma, h) => { const g = extr(forma instanceof T.Shape ? forma : forma.map(p => [p[0], -p[1]]), h * LH - .01, .04); g.rotateX(-Math.PI / 2); m.add('t', g, 0, h * LH / 2, 0); };
  const planta = (id, nome, cat, w, d, h, preco, tem, pts) => ({ id, nome, cat, w, d, h, preco, ini: 0, pinos: tem, vao: (i, k) => !tem(i, k), faz: m => deitada(m, pts, h) });
  const canto4 = (i, k) => (i === 0 || i === 3) && (k === 0 || k === 3);
  const naCurva = (i, k) => { const q = Math.hypot(i + .5, k + .5); return q > 2.7 && q < 4.4; };
  /* Tronco de faces planas: anéis [y, x0, x1, z0, z1] de baixo para cima */
  function tronco(A){
    const v = [], q = ([y, a, b, c, d]) => [[a, y, d], [b, y, d], [b, y, c], [a, y, c]], t = (...p) => p.forEach(i => v.push(...i));
    for (let n = 0; n + 1 < A.length; n++){ const p = q(A[n]), u = q(A[n + 1]); for (let i = 0; i < 4; i++){ const j = (i + 1) % 4; t(p[i], p[j], u[j], p[i], u[j], u[i]); } }
    const b = q(A[0]), u = q(A[A.length - 1]); t(b[0], b[2], b[1], b[0], b[3], b[2], u[0], u[1], u[2], u[0], u[2], u[3]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
  }
  function roda(m, R, L, gomos){
    const p = torno([[R * .57, -L], [R * .9, -L], [R, -L * .78], [R, L * .78], [R * .9, L], [R * .57, L]], 32), n = gomos || 10; p.rotateZ(Math.PI / 2);
    m.add('f', p, 0, R, 0, '#30344a').add('t', cil(R * .59, R * .59, L * 1.9, 24), 0, R, 0, null, 0, 0, Math.PI / 2);
    for (let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; m.add('f', caixa(L * 1.7, R * .1, R * .15, .02), 0, R + R * .97 * Math.cos(a), R * .97 * Math.sin(a), '#454b68', a); }
    [-1, 1].forEach(s => m.add('f', cil(R * .3, R * .38, L * .24, 8), s * L * 1.02, R, 0, '#ffffff', 0, 0, -s * Math.PI / 2));
  }
  function pessoa(m, saia){
    [-1, 1].forEach(s => { m.add('f', caixa(.24, .5, .3, .05), s * .15, .25, 0, saia ? '#ffd3a1' : '#3a4166').add('f', caixa(.26, .14, .38, .05), s * .15, .07, .03, '#5a3b2c').add('t', caixa(.15, .52, .2, .05), s * .39, .86, 0, null, 0, 0, s * .1).add('f', esfera(.09, 10), s * .42, .56, 0, '#ffd3a1').add('f', esfera(.042, 8), s * .12, 1.5, .285, '#2a2430'); });
    if (saia) m.add('t', cil(.27, .44, .5, 18), 0, .56, 0).add('t', caixa(.58, .5, .4, .08), 0, .94, 0); else m.add('t', caixa(.62, .66, .4, .06), 0, .82, 0);
    m.add('f', cil(.29, .29, .48, 20), 0, 1.42, 0, '#ffd3a1').add('f', caixa(.17, .04, .04, .01), 0, 1.33, .285, '#c2485a');
    const c = saia ? '#e8a02c' : '#6b3f22'; m.add('f', bola(.335, 1, .72, 1, 16), 0, 1.68, -.03, c).add('f', caixa(.6, .4, .2, .08), 0, 1.5, -.22, c);
    if (saia) [-1, 1].forEach(s => m.add('f', bola(.14, 1, 1.5, 1, 10), s * .34, 1.4, -.12, c));
  }
  function bicho(m){
    m.add('t', caixa(.58, .5, 1.2, .14), 0, .56, -.18).add('t', caixa(.62, .54, .54, .14), 0, 1.02, .5); [[-1, .25], [1, .25], [-1, -.6], [1, -.6]].forEach(([s, z]) => m.add('t', caixa(.18, .42, .2, .05), s * .19, .21, z));
    m.add('t', caixa(.12, .12, .4, .05), 0, .84, -.86, null, .7); [-1, 1].forEach(s => m.add('f', esfera(.06, 8), s * .16, 1.12, .76, '#2a2430'));
  }

  const corpo = (m, w, d, h) => m.add('t', caixa(w - 1 + F, h * LH - .01, d - 1 + F), 0, h * LH / 2, 0);

  /* ===== Tipos ===== pinos: 'todos' | null | (i,k) => bool ; vao: (i,k,nivel) => bool (casa livre) */
  const bloco = (id, nome, w, d, h, preco, ini) => ({ id, nome, cat: h === 1 ? 'Placas' : 'Blocos', w, d, h, preco, ini, pinos: 'todos', faz: m => corpo(m, w, d, h) });
  const rampa = (id, nome, w, preco, ini) => ({ id, nome, cat: 'Telhados', w, d: 2, h: 2, preco, ini, pinos: (i, k) => k === 0,
    faz: m => m.add('t', perfil([[-F, 0], [F, 0], [F, .2], [-.02, .99], [-F, .99]], w - 1 + F, .035)) });

  const TIPOS = [
    bloco('b11', 'Bloco 1×1', 1, 1, 2, 12, 24),
    bloco('b12', 'Bloco 1×2', 2, 1, 2, 14, 24),
    bloco('b22', 'Bloco 2×2', 2, 2, 2, 16, 24),
    bloco('b23', 'Bloco 2×3', 3, 2, 2, 18, 12),
    bloco('b24', 'Bloco 2×4', 4, 2, 2, 20, 20),
    bloco('b14', 'Bloco 1×4', 4, 1, 2, 18, 16),
    bloco('p22', 'Placa 2×2', 2, 2, 1, 12, 8),
    bloco('p24', 'Placa 2×4', 4, 2, 1, 14, 10),
    bloco('p44', 'Placa 4×4', 4, 4, 1, 20, 6),
    { id: 'l22', nome: 'Piso liso', cat: 'Placas', w: 2, d: 2, h: 1, preco: 14, ini: 6, pinos: null, faz: m => corpo(m, 2, 2, 1) },
    rampa('r12', 'Telha estreita', 1, 14, 8),
    rampa('r22', 'Telha média', 2, 18, 8),
    rampa('r24', 'Telha larga', 4, 26, 0),
    { id: 'c1', nome: 'Coluna', cat: 'Blocos', w: 1, d: 1, h: 2, preco: 14, ini: 8, pinos: 'todos',
      faz: m => m.add('t', torno([[0, 0], [.42, 0], [.46, .05], [.46, .05], [.46, .93], [.46, .93], [.4, .99], [.4, .99], [0, .99]])) },
    { id: 'c2', nome: 'Torre redonda', cat: 'Blocos', w: 2, d: 2, h: 2, preco: 24, ini: 0, pinos: 'todos',
      faz: m => m.add('t', torno([[0, 0], [.94, 0], [.98, .05], [.98, .05], [.98, .92], [.98, .92], [.92, .99], [.92, .99], [0, .99]], 40)) },
    { id: 'k1', nome: 'Cone', cat: 'Telhados', w: 1, d: 1, h: 2, preco: 14, ini: 4, pinos: null,
      faz: m => m.add('t', torno([[0, 0], [.46, 0], [.46, .1], [.46, .1], [.12, .92], [.06, .98], [0, .99]])) },
    { id: 'k2', nome: 'Cone gigante', cat: 'Telhados', w: 2, d: 2, h: 4, preco: 34, ini: 0, pinos: null,
      faz: m => m.add('t', torno([[0, 0], [.98, 0], [.98, .14], [.98, .14], [.2, 1.82], [.1, 1.95], [0, 1.98]], 40)) },
    { id: 'dom', nome: 'Cúpula', cat: 'Telhados', w: 2, d: 2, h: 2, preco: 28, ini: 0, pinos: null,
      faz: m => m.add('t', torno([[0, 0], [.98, 0], [.98, .08], [.98, .08], ...Array.from({ length: 12 }, (_, i) => { const a = i / 11 * Math.PI / 2; return [.94 * Math.cos(a), .08 + .9 * Math.sin(a)]; })], 40)) },
    { id: 'arc', nome: 'Arco', cat: 'Blocos', w: 4, d: 1, h: 4, preco: 30, ini: 2, pinos: 'todos', vao: (i, k, y) => i > 0 && i < 3 && y < 3,
      faz: m => { const s = new T.Shape(); s.moveTo(-1.99, 0); s.lineTo(-1, 0); s.lineTo(-1, .5); s.absarc(0, .5, 1, Math.PI, 0, true); s.lineTo(1, 0); s.lineTo(1.99, 0); s.lineTo(1.99, 1.99); s.lineTo(-1.99, 1.99); s.closePath(); m.add('t', extr(s, F, .04)); } },
    { id: 'jan', nome: 'Janela', cat: 'Casa', w: 2, d: 1, h: 4, preco: 22, ini: 4, pinos: 'todos',
      faz: m => {
        [[-.88, 1], [.88, 1]].forEach(([x, y]) => m.add('t', caixa(.22, 1.98, F, .05), x, y, 0));
        m.add('t', caixa(1.7, .22, F, .05), 0, .12, 0).add('t', caixa(1.7, .22, F, .05), 0, 1.87, 0);
        m.add('f', caixa(.07, 1.56, .14, .02), 0, 1, 0, '#ffffff').add('f', caixa(1.56, .07, .14, .02), 0, 1, 0, '#ffffff');
        m.add('g', caixa(1.56, 1.56, .06, .01), 0, 1, 0);
      } },
    { id: 'por', nome: 'Porta', cat: 'Casa', w: 2, d: 1, h: 6, preco: 30, ini: 1, pinos: 'todos',
      faz: m => {
        m.add('t', caixa(.2, 2.98, F, .05), -.89, 1.49, 0).add('t', caixa(.2, 2.98, F, .05), .89, 1.49, 0).add('t', caixa(1.7, .26, F, .05), 0, 2.85, 0);
        m.add('f', caixa(1.56, 2.68, .22, .04), 0, 1.36, .1, '#c9793a');
        [-.36, .36].forEach(x => m.add('f', caixa(.52, 1, .08, .03), x, .72, .2, '#a95c26'));
        m.add('f', extr(new T.Shape().absarc(0, 0, .52, 0, Math.PI, false), .1, .02), 0, 1.6, .2, '#bdeaff');
        m.add('f', esfera(.09), .6, 1.32, .3, '#ffd24a');
      } },
    { id: 'cer', nome: 'Cerquinha', cat: 'Casa', w: 4, d: 1, h: 2, preco: 14, ini: 4, pinos: null,
      faz: m => {
        for (let i = 0; i < 5; i++) m.add('t', extr([[-.16, 0], [.16, 0], [.16, .74], [0, .97], [-.16, .74]], .16, .03), -1.7 + i * .85, 0, 0);
        m.add('t', caixa(3.9, .13, .12, .03), 0, .28, -.1).add('t', caixa(3.9, .13, .12, .03), 0, .62, -.1);
      } },
    { id: 'rod', nome: 'Roda', cat: 'Veículos', w: 1, d: 2, h: 4, preco: 26, ini: 4, pinos: 'todos',
      faz: m => {
        const pneu = torno([[.5, -.38], [.8, -.38], [.88, -.3], [.88, .3], [.8, .38], [.5, .38]], 32); pneu.rotateZ(Math.PI / 2);
        m.add('f', pneu, 0, .88, 0, '#30344a');
        for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; m.add('f', caixa(.66, .1, .13, .02), 0, .88 + .87 * Math.cos(a), .87 * Math.sin(a), '#454b68', a); }
        m.add('t', cil(.52, .52, .72, 28), 0, .88, 0, null, 0, 0, Math.PI / 2);
        [-1, 1].forEach(s => { m.add('f', cil(.3, .36, .1, 8), s * .4, .88, 0, '#ffffff', 0, 0, -s * Math.PI / 2); });
        m.add('t', caixa(F, .24, 1.97, .06), 0, 1.875, 0);
      } },
    { id: 'flo', nome: 'Flor', cat: 'Natureza', w: 1, d: 1, h: 2, preco: 8, ini: 8, pinos: null,
      faz: m => {
        m.add('f', cil(.05, .07, .6, 8), 0, .3, 0, '#3fae55').add('f', cil(.26, .3, .08, 8), 0, .04, 0, '#3fae55');
        [-1, 1].forEach(s => { const g = esfera(.16, 10); g.scale(1.3, .35, .7); m.add('f', g, s * .2, .28, 0, '#5ccc6c', 0, 0, s * .5); });
        for (let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2, g = esfera(.17, 10); g.scale(1, .55, 1); m.add('t', g, Math.cos(a) * .24, .7, Math.sin(a) * .24); }
        m.add('f', esfera(.15, 12), 0, .76, 0, '#ffd23f');
      } },
    { id: 'arv', nome: 'Árvore', cat: 'Natureza', w: 2, d: 2, h: 6, preco: 24, ini: 3, pinos: null,
      faz: m => {
        m.add('f', torno([[0, 0], [.5, 0], [.3, .14], [.2, .4], [.19, 1.3], [0, 1.3]], 10), 0, 0, 0, '#9a5f35');
        [[0, 1.75, 0, .82], [-.38, 1.35, .22, .52], [.4, 1.42, -.14, .54], [.12, 1.4, .42, .46], [.05, 2.4, -.02, .55]].forEach(q => m.add('t', facetas(new T.IcosahedronGeometry(q[3], 1)), q[0], q[1], q[2]));
      } },
    { id: 'luz', nome: 'Luminária', cat: 'Casa', w: 1, d: 1, h: 4, preco: 24, ini: 1, pinos: null,
      faz: m => {
        m.add('f', cil(.22, .34, .14, 8), 0, .07, 0, '#3b4262').add('f', cil(.06, .08, 1.3, 10), 0, .75, 0, '#3b4262').add('f', cil(.24, .14, .12, 8), 0, 1.36, 0, '#3b4262');
        m.add('n', esfera(.32, 18), 0, 1.6, 0);
      } },
    { id: 'ban', nome: 'Bandeirinha', cat: 'Festa', w: 1, d: 1, h: 6, preco: 14, ini: 2, pinos: null,
      faz: m => {
        m.add('f', cil(.22, .28, .1, 8), 0, .05, 0, '#ffffff').add('f', cil(.05, .05, 2.8, 10), 0, 1.4, 0, '#ffffff').add('f', esfera(.1, 12), 0, 2.86, 0, '#ffd24a');
        m.add('t', extr([[.04, 1.75], [.5, 1.9], [1.1, 1.78], [.86, 2.24], [1.1, 2.68], [.5, 2.78], [.04, 2.68]], .08, .02));
      } },
    { id: 'olh', nome: 'Olho', cat: 'Carinhas', w: 1, d: 1, h: 2, preco: 14, ini: 4, pinos: 'todos',
      faz: m => { corpo(m, 1, 1, 2);
        const b = esfera(.37, 20); b.scale(1, 1, .35); m.add('f', b, 0, .52, .47, '#ffffff');
        const p = esfera(.2, 16); p.scale(1, 1, .3); m.add('f', p, .03, .5, .58, '#2a2f52'); m.add('f', esfera(.06, 8), -.04, .6, .635, '#ffffff'); } },
    { id: 'sor', nome: 'Sorriso', cat: 'Carinhas', w: 2, d: 1, h: 2, preco: 16, ini: 1, pinos: 'todos',
      faz: m => { corpo(m, 2, 1, 2);
        m.add('f', extr(new T.Shape().absarc(0, 0, .52, Math.PI, Math.PI * 2, false), .08, .02), 0, .74, .49, '#7b2140');
        const l = esfera(.2, 12); l.scale(1.3, .8, .3); m.add('f', l, 0, .38, .53, '#ff7d96');
        m.add('f', caixa(.8, .1, .06, .02), 0, .69, .53, '#ffffff'); } },
    { id: 'est', nome: 'Estrela', cat: 'Festa', w: 1, d: 1, h: 2, preco: 16, ini: 0, pinos: null,
      faz: m => { m.add('f', cil(.2, .28, .12, 8), 0, .06, 0, '#ffffff');
        m.add('t', extr(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .22 : .47; return [Math.cos(a) * r, .53 + Math.sin(a) * r]; }), .3, .06)); } },
    { id: 'cor', nome: 'Coração', cat: 'Festa', w: 1, d: 1, h: 2, preco: 16, ini: 0, pinos: null,
      faz: m => { m.add('f', cil(.2, .28, .12, 8), 0, .06, 0, '#ffffff');
        const s = new T.Shape(); s.moveTo(0, .1); s.bezierCurveTo(-.2, .3, -.48, .46, -.46, .7); s.bezierCurveTo(-.44, .98, -.1, 1.02, 0, .76); s.bezierCurveTo(.1, 1.02, .44, .98, .46, .7); s.bezierCurveTo(.48, .46, .2, .3, 0, .1);
        m.add('t', extr(s, .34, .07)); } },
    { id: 'hel', nome: 'Hélice', cat: 'Veículos', w: 3, d: 3, h: 1, preco: 30, ini: 0, pinos: (i, k) => i === 1 && k === 1,
      faz: m => { m.add('f', cil(.4, .46, .49, 8), 0, .245, 0, '#ffffff');
        for (let i = 0; i < 4; i++){ const g = caixa(1.2, .1, .42, .04); g.translate(.85, 0, 0); g.rotateX(.22); m.add('t', g, 0, .28, 0, null, 0, i * Math.PI / 2); } } },
    { id: 'esc', nome: 'Escada', cat: 'Casa', w: 2, d: 2, h: 4, preco: 28, ini: 0, pinos: null,
      faz: m => m.add('t', perfil([[-F, 0], [F, 0], [F, .5], [.5, .5], [.5, 1], [0, 1], [0, 1.5], [-.5, 1.5], [-.5, 1.99], [-F, 1.99]], 1.98, .03)) },
    { id: 'ame', nome: 'Ameia', cat: 'Castelo', w: 2, d: 1, h: 2, preco: 16, ini: 0, pinos: null,
      faz: m => { m.add('t', caixa(1.985, .5, F), 0, .25, 0); [-.68, .68].forEach(x => m.add('t', caixa(.62, .56, F), x, .71, 0)); } },
    { id: 'asa', nome: 'Asa', cat: 'Veículos', w: 4, d: 2, h: 1, preco: 24, ini: 0, pinos: (i, k) => k === 0,
      faz: m => { const g = extr([[-1.99, .99], [1.99, .99], [1.99, .2], [.9, -.99], [-.9, -.99], [-1.99, .2]], .49, .05); g.rotateX(-Math.PI / 2); m.add('t', g, 0, .245, 0); } },
    { id: 'por2', nome: 'Portal de castelo', cat: 'Castelo', w: 4, d: 1, h: 6, preco: 48, ini: 0, pinos: 'todos',
      faz: m => { const s = new T.Shape(); s.moveTo(-1.99, 0); s.lineTo(-1.2, 0); s.lineTo(-1.2, 1.3); s.absarc(0, 1.3, 1.2, Math.PI, 0, true); s.lineTo(1.2, 0); s.lineTo(1.99, 0); s.lineTo(1.99, 2.99); s.lineTo(-1.99, 2.99); s.closePath();
        m.add('t', extr(s, F, .04));
        for (let i = -2; i <= 2; i++) m.add('f', cil(.06, .06, i === 0 ? 2.5 : Math.abs(i) === 1 ? 2.4 : 2, 8), i * .45, i === 0 ? 1.25 : Math.abs(i) === 1 ? 1.2 : 1, 0, '#4a5170');
        [.5, 1.1, 1.7].forEach(y => m.add('f', caixa(2.38, .1, .1, .02), 0, y, 0, '#4a5170')); } },
    { id: 'cri', nome: 'Cristal', cat: 'Natureza', w: 1, d: 1, h: 4, preco: 26, ini: 0, pinos: null,
      faz: m => { m.add('t', facetas(cil(.3, .2, 1.1, 6)), 0, .55, 0).add('t', facetas(cil(0, .3, .8, 6)), 0, 1.5, 0);
        m.add('t', facetas(cil(0, .16, .8, 6)), .26, .4, .1, null, 0, 0, -.35).add('t', facetas(cil(0, .15, .7, 6)), -.24, .35, .14, null, .2, 0, .4); } },

    /* ----- Blocos ----- */
    bloco('b13', 'Bloco 1×3', 3, 1, 2, 16, 0),
    bloco('b16', 'Bloco 1×6', 6, 1, 2, 24, 0),
    bloco('b26', 'Bloco 2×6', 6, 2, 2, 28, 0),
    bloco('b28', 'Bloco 2×8', 8, 2, 2, 34, 0),
    bloco('b44', 'Bloco 4×4', 4, 4, 2, 34, 0),
    bloco('a11', 'Pilar alto', 1, 1, 6, 22, 0),
    bloco('a22', 'Pilar grosso', 2, 2, 6, 34, 0),
    Object.assign(planta('q22', 'Quina', 'Blocos', 2, 2, 2, 16, (i, k) => !(i && k), [[-.99, -.99], [.99, -.99], [.99, -.01], [-.01, -.01], [-.01, .99], [-.99, .99]]), { diag: true }),
    Object.assign(planta('q33', 'Quina grande', 'Blocos', 3, 3, 2, 22, (i, k) => !(i && k), [[-1.49, -1.49], [1.49, -1.49], [1.49, -.51], [-.51, -.51], [-.51, 1.49], [-1.49, 1.49]]), { diag: true }),
    planta('te3', 'Bloco em T', 'Blocos', 3, 2, 2, 18, (i, k) => !k || i === 1, [[-1.49, -.99], [1.49, -.99], [1.49, -.01], [.49, -.01], [.49, .99], [-.49, .99], [-.49, -.01], [-1.49, -.01]]),
    planta('cru', 'Bloco em cruz', 'Blocos', 3, 3, 2, 24, (i, k) => i === 1 || k === 1, [[-.49, -1.49], [.49, -1.49], [.49, -.49], [1.49, -.49], [1.49, .49], [.49, .49], [.49, 1.49], [-.49, 1.49], [-.49, .49], [-1.49, .49], [-1.49, -.49], [-.49, -.49]]),
    { id: 'cur', nome: 'Canto curvo', cat: 'Blocos', w: 2, d: 2, h: 2, preco: 22, ini: 0, diag: true, pinos: (i, k) => !(i && k),
      faz: m => { const s = new T.Shape(); s.moveTo(-.99, .99); s.lineTo(.99, .99); s.absarc(-.99, .99, 1.98, 0, -Math.PI / 2, true); s.closePath(); deitada(m, s, 2); } },
    { id: 'mcu', nome: 'Muro curvo', cat: 'Blocos', w: 4, d: 4, h: 2, preco: 30, ini: 0, vao: (i, k) => !naCurva(i, k), diag: true, pinos: (i, k) => Math.abs(Math.hypot(i + .5, k + .5) - 3.54) < .1,
      faz: m => { const s = new T.Shape(), c = -1.99; s.moveTo(c + 3.1, -c); s.lineTo(c + 3.98, -c); s.absarc(c, -c, 3.98, 0, -Math.PI / 2, true); s.lineTo(c, -c - 3.1); s.absarc(c, -c, 3.1, -Math.PI / 2, 0, false); deitada(m, s, 2); } },
    { id: 'oct', nome: 'Torre oitavada', cat: 'Blocos', w: 2, d: 2, h: 2, preco: 24, ini: 0, pinos: 'todos', faz: m => m.add('t', facetas(cil(1.06, 1.06, .99, 8)), 0, .495, 0, null, 0, Math.PI / 8) },
    { id: 'c4', nome: 'Torre gigante', cat: 'Blocos', w: 4, d: 4, h: 2, preco: 44, ini: 0, vao: canto4, pinos: (i, k) => !canto4(i, k),
      faz: m => m.add('t', torno([[0, 0], [1.94, 0], [1.98, .05], [1.98, .05], [1.98, .92], [1.98, .92], [1.92, .99], [1.92, .99], [0, .99]], 56)) },
    { id: 'ar3', nome: 'Arco pequeno', cat: 'Blocos', w: 3, d: 1, h: 3, preco: 22, ini: 0, pinos: 'todos', vao: (i, k, y) => i === 1 && y < 2,
      faz: m => { const s = new T.Shape(); s.moveTo(-1.49, 0); s.lineTo(-.5, 0); s.lineTo(-.5, .5); s.absarc(0, .5, .5, Math.PI, 0, true); s.lineTo(.5, 0); s.lineTo(1.49, 0); s.lineTo(1.49, 1.49); s.lineTo(-1.49, 1.49); s.closePath(); m.add('t', extr(s, F, .04)); } },
    { id: 'ar6', nome: 'Arco de ponte', cat: 'Blocos', w: 6, d: 2, h: 6, preco: 52, ini: 0, pinos: 'todos', vao: (i, k, y) => i > 0 && i < 5 && y < 4,
      faz: m => { const s = new T.Shape(); s.moveTo(-2.99, 0); s.lineTo(-2, 0); s.lineTo(-2, .5); s.absarc(0, .5, 2, Math.PI, 0, true); s.lineTo(2, 0); s.lineTo(2.99, 0); s.lineTo(2.99, 2.99); s.lineTo(-2.99, 2.99); s.closePath(); m.add('t', extr(s, 1.98, .04)); } },
    { id: 'tij', nome: 'Bloco de tijolinhos', cat: 'Blocos', w: 4, d: 1, h: 2, preco: 24, ini: 0, pinos: 'todos',
      faz: m => { m.add('t', caixa(3.94, .97, .86, .03), 0, .485, 0); [0, 1, 2].forEach(l => (l % 2 ? [[-1.775, .43], [-.995, .93], [0, .93], [.995, .93], [1.775, .43]] : [[-1.4925, .93], [-.4975, .93], [.4975, .93], [1.4925, .93]]).forEach(([x, w]) => m.add('t', caixa(w, .28, F, .04), x, .165 + l * .325, 0))); } },

    /* ----- Placas ----- */
    bloco('p12', 'Placa 1×2', 2, 1, 1, 10, 0),
    bloco('p14', 'Placa 1×4', 4, 1, 1, 12, 0),
    bloco('p28', 'Placa 2×8', 8, 2, 1, 22, 0),
    bloco('p66', 'Placa 6×6', 6, 6, 1, 34, 0),
    bloco('p88', 'Placa 8×8', 8, 8, 1, 50, 0),
    { id: 'pr4', nome: 'Placa redonda', cat: 'Placas', w: 4, d: 4, h: 1, preco: 26, ini: 0, vao: canto4, pinos: (i, k) => !canto4(i, k),
      faz: m => m.add('t', torno([[0, 0], [1.94, 0], [1.98, .05], [1.98, .05], [1.98, .43], [1.98, .43], [1.92, .49], [1.92, .49], [0, .49]], 56)) },
    { id: 'l44', nome: 'Piso liso grande', cat: 'Placas', w: 4, d: 4, h: 1, preco: 26, ini: 0, pinos: null, faz: m => corpo(m, 4, 4, 1) },
    { id: 'xad', nome: 'Piso xadrez', cat: 'Placas', w: 4, d: 4, h: 1, preco: 30, ini: 0, pinos: null,
      faz: m => { m.add('t', caixa(3.98, .4, 3.98, .04), 0, .2, 0); for (let i = 0; i < 16; i++) m.add((i + (i >> 2)) % 2 ? 'f' : 't', caixa(.97, .12, .97, .03), i % 4 - 1.5, .43, (i >> 2) - 1.5, '#ffffff'); } },
    { id: 'rua', nome: 'Rua', cat: 'Placas', w: 4, d: 4, h: 1, preco: 26, ini: 0, pinos: null,
      faz: m => { m.add('f', caixa(3.98, .4, 3.98, .03), 0, .2, 0, '#4b526b'); [-1.78, 1.78].forEach(x => m.add('t', caixa(.42, .49, 3.98, .04), x, .245, 0)); [-1, 1].forEach(z => m.add('f', caixa(.16, .03, 1.1, .01), 0, .41, z, '#ffffff')); } },
    { id: 'lag', nome: 'Laguinho', cat: 'Placas', w: 4, d: 4, h: 1, preco: 30, ini: 0, pinos: null,
      faz: m => { m.add('f', caixa(3.8, .16, 3.8, .03), 0, .1, 0, '#2f8fe0'); m.add('g', caixa(3.5, .26, 3.5, .06), 0, .3, 0); [-1.84, 1.84].forEach(a => m.add('t', caixa(.3, .49, 3.98, .08), a, .245, 0).add('t', caixa(3.4, .49, .3, .08), 0, .245, a));
        [[-.8, .6, .42], [.7, -.5, .5], [1, .9, .3]].forEach(([x, z, r]) => m.add('f', cil(r, r, .05, 14), x, .45, z, '#4fbf62')); m.add('f', bola(.15, 1, .8, 1), .7, .47, -.5, '#ff8fc4'); } },

    /* ----- Telhados ----- */
    { id: 'r2l', nome: 'Rampa suave', cat: 'Telhados', w: 2, d: 4, h: 2, preco: 24, ini: 0, pinos: (i, k) => k === 0, faz: m => m.add('t', perfil([[-1.985, 0], [1.985, 0], [1.985, .16], [-1.02, .99], [-1.985, .99]], 1.985, .035)) },
    { id: 'rin', nome: 'Telha invertida', cat: 'Telhados', w: 2, d: 2, h: 2, preco: 18, ini: 0, pinos: 'todos', vao: (i, k, y) => k === 1 && y === 0, faz: m => m.add('t', perfil([[-F, 0], [.02, 0], [F, .8], [F, .99], [-F, .99]], 1.985, .035)) },
    { id: 'rqu', nome: 'Quina de telhado', cat: 'Telhados', w: 2, d: 2, h: 2, preco: 20, ini: 0, diag: true, pinos: (i, k) => !i && !k, faz: m => m.add('t', tronco([[0, -F, F, -F, F], [.2, -F, F, -F, F], [.99, -F, -.02, -F, -.02]])) },
    { id: 'cum', nome: 'Cumeeira', cat: 'Telhados', w: 4, d: 2, h: 2, preco: 26, ini: 0, pinos: null, faz: m => m.add('t', perfil([[-F, 0], [F, 0], [F, .16], [0, .97], [-F, .16]], 3.985, .03)) },
    { id: 'pi2', nome: 'Pirâmide', cat: 'Telhados', w: 2, d: 2, h: 3, preco: 22, ini: 0, pinos: null, faz: m => m.add('t', tronco([[0, -F, F, -F, F], [.12, -F, F, -F, F], [1.48, -.02, .02, -.02, .02]])) },
    { id: 'pi4', nome: 'Pirâmide gigante', cat: 'Telhados', w: 4, d: 4, h: 5, preco: 48, ini: 0, pinos: null, faz: m => m.add('t', tronco([[0, -1.985, 1.985, -1.985, 1.985], [.16, -1.985, 1.985, -1.985, 1.985], [2.48, -.03, .03, -.03, .03]])) },
    { id: 'do4', nome: 'Cúpula gigante', cat: 'Telhados', w: 4, d: 4, h: 4, preco: 56, ini: 0, pinos: null,
      faz: m => m.add('t', torno([[0, 0], [1.98, 0], [1.98, .14], [1.98, .14], ...Array.from({ length: 16 }, (_, i) => { const a = i / 15 * Math.PI / 2; return [1.92 * Math.cos(a), .14 + 1.84 * Math.sin(a)]; })], 56)) },
    { id: 'ceb', nome: 'Cúpula de palácio', cat: 'Telhados', w: 2, d: 2, h: 6, preco: 44, ini: 0, pinos: null,
      faz: m => { m.add('t', torno([[0, 0], [.8, 0], [.8, .2], [.8, .2], [.72, .3], [.92, .62], [.97, .95], [.86, 1.32], [.6, 1.64], [.3, 1.92], [.12, 2.2], [0, 2.4]], 40)); m.add('f', torno([[0, 2.25], [.09, 2.3], [.05, 2.45], [.14, 2.58], [.05, 2.7], [0, 2.95]], 14), 0, 0, 0, '#ffc23a'); } },
    { id: 'cha', nome: 'Chaminé', cat: 'Telhados', w: 1, d: 1, h: 4, preco: 18, ini: 0, pinos: null,
      faz: m => { for (let l = 0; l < 5; l++) m.add('t', caixa(l % 2 ? .74 : .7, .33, l % 2 ? .7 : .74, .04), 0, .17 + l * .33, 0); m.add('t', caixa(.94, .2, .94, .05), 0, 1.74, 0).add('f', cil(.22, .25, .2, 12), 0, 1.88, 0, '#3a4166'); } },

    /* ----- Casa ----- */
    { id: 'jre', nome: 'Janela redonda', cat: 'Casa', w: 2, d: 1, h: 4, preco: 26, ini: 0, pinos: 'todos',
      faz: m => { const s = new T.Shape([[-.99, 0], [.99, 0], [.99, 1.98], [-.99, 1.98]].map(p => new T.Vector2(p[0], p[1]))), h = new T.Path(); h.absarc(0, .99, .72, 0, Math.PI * 2, true); s.holes.push(h);
        const g = new T.ExtrudeGeometry(s, { depth: F, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -F / 2); m.add('t', g);
        m.add('f', caixa(.07, 1.44, .14, .02), 0, .99, 0, '#ffffff').add('f', caixa(1.44, .07, .14, .02), 0, .99, 0, '#ffffff').add('g', cil(.72, .72, .06, 28), 0, .99, 0, null, Math.PI / 2); } },
    { id: 'jgr', nome: 'Vitrine', cat: 'Casa', w: 4, d: 1, h: 6, preco: 38, ini: 0, pinos: 'todos',
      faz: m => { [-1.88, 1.88].forEach(x => m.add('t', caixa(.22, 2.98, F, .05), x, 1.49, 0)); [.12, 2.87].forEach(y => m.add('t', caixa(3.7, .22, F, .05), 0, y, 0)); m.add('f', caixa(.08, 2.6, .14, .02), 0, 1.5, 0, '#ffffff').add('g', caixa(3.56, 2.56, .06, .01), 0, 1.5, 0); } },
    { id: 'gar', nome: 'Portão de garagem', cat: 'Casa', w: 4, d: 1, h: 6, preco: 36, ini: 0, pinos: 'todos',
      faz: m => { [-1.88, 1.88].forEach(x => m.add('t', caixa(.22, 2.98, F, .05), x, 1.49, 0)); m.add('t', caixa(3.7, .3, F, .05), 0, 2.83, 0); for (let i = 0; i < 5; i++) m.add('f', caixa(3.54, .51, .2, .04), 0, .27 + i * .53, .12, i % 2 ? '#e3e9f4' : '#f7f9fd'); m.add('f', caixa(.6, .1, .1, .03), 0, .42, .27, '#3a4166'); } },
    { id: 'var', nome: 'Varandinha', cat: 'Casa', w: 4, d: 1, h: 2, preco: 18, ini: 0, pinos: null,
      faz: m => { for (let i = 0; i < 7; i++) m.add('t', torno([[0, 0], [.13, 0], [.08, .15], [.14, .4], [.07, .62], [.12, .78], [0, .78]], 12), -1.74 + i * .58, .1, 0); m.add('t', caixa(3.96, .14, .5, .04), 0, .07, 0).add('t', caixa(3.96, .16, .44, .05), 0, .9, 0); } },
    { id: 'mes', nome: 'Mesinha', cat: 'Casa', w: 2, d: 2, h: 2, preco: 18, ini: 0, pinos: null, faz: m => { m.add('t', caixa(1.94, .16, 1.94, .06), 0, .9, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => m.add('f', cil(.1, .07, .84, 10), a * .74, .42, b * .74, '#b9804e')); } },
    { id: 'cad', nome: 'Cadeira', cat: 'Casa', w: 1, d: 1, h: 3, preco: 14, ini: 0, pinos: null, faz: m => { m.add('t', caixa(.8, .12, .8, .04), 0, .56, 0).add('t', caixa(.8, .5, .12, .05), 0, 1.18, -.34); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => m.add('f', caixa(.1, b < 0 ? 1.2 : .52, .1, .02), a * .32, b < 0 ? .6 : .26, b * .34, '#b9804e')); } },
    { id: 'sof', nome: 'Sofá', cat: 'Casa', w: 3, d: 2, h: 3, preco: 28, ini: 0, pinos: null, faz: m => { m.add('t', caixa(2.9, .5, 1.7, .1), 0, .33, .08).add('t', caixa(2.9, 1.1, .5, .16), 0, .9, -.7); [-1.26, 1.26].forEach(x => m.add('t', caixa(.42, .95, 1.8, .16), x, .52, .05)); [-.52, .52].forEach(x => m.add('t', caixa(1, .24, 1.2, .1), x, .68, .3).add('f', caixa(.5, .5, .16, .08), x * 1.3, 1, -.35, '#fff3dc', -.25)); } },
    { id: 'cam', nome: 'Cama', cat: 'Casa', w: 2, d: 4, h: 3, preco: 30, ini: 0, pinos: null, faz: m => { m.add('f', caixa(1.9, .35, 3.8, .06), 0, .3, 0, '#b9804e').add('f', caixa(1.9, 1.35, .2, .08), 0, .7, -1.88, '#b9804e').add('f', caixa(1.8, .3, 3.6, .1), 0, .6, .05, '#ffffff').add('t', caixa(1.88, .3, 2.4, .1), 0, .68, .7).add('f', caixa(1.3, .26, .7, .12), 0, .84, -1.3, '#ffffff'); } },

    /* ----- Castelo ----- */
    { id: 'mur', nome: 'Muralha', cat: 'Castelo', w: 4, d: 1, h: 6, preco: 38, ini: 0, pinos: 'todos',
      faz: m => { m.add('t', caixa(3.985, 2.98, .86, .04), 0, 1.49, 0); [[-1.3, .4, .9], [.2, .5, 1], [1.4, .9, .7], [-.6, 1.1, .8], [-1.5, 1.6, .6], [.7, 1.6, 1.1], [-.4, 2.2, .9], [1.5, 2.3, .6], [-1.4, 2.5, .8]].forEach(([x, y, w]) => m.add('t', caixa(w, .36, F, .06), x, y, 0)); } },
    { id: 'sei', nome: 'Seteira', cat: 'Castelo', w: 2, d: 1, h: 4, preco: 24, ini: 0, pinos: 'todos',
      faz: m => { [-.56, .56].forEach(x => m.add('t', caixa(.86, 1.98, F, .05), x, .99, 0)); [.2, 1.78].forEach(y => m.add('t', caixa(.4, .4, F, .03), 0, y, 0)); m.add('f', caixa(.3, 1.3, .3, .02), 0, .99, 0, '#2a2f52'); } },
    { id: 'tor', nome: 'Topo de torre', cat: 'Castelo', w: 4, d: 4, h: 3, preco: 46, ini: 0, pinos: null, vao: (i, k, y) => canto4(i, k) || (y > 0 && i > 0 && i < 3 && k > 0 && k < 3),
      faz: m => { m.add('t', torno([[0, 0], [1.8, 0], [1.98, .3], [1.98, .3], [1.98, .9], [1.98, .9], [1.6, .9], [1.6, .9], [1.6, .48], [1.6, .48], [0, .48]], 48)); for (let i = 0; i < 8; i++){ const g = caixa(.74, .62, .36, .05); g.translate(0, 0, 1.78); m.add('t', g, 0, 1.17, 0, null, 0, i * Math.PI / 4); } } },
    { id: 'toc', nome: 'Tocha', cat: 'Castelo', w: 1, d: 1, h: 4, preco: 20, ini: 0, pinos: null,
      faz: m => { m.add('f', cil(.24, .32, .14, 8), 0, .07, 0, '#4a5170').add('f', cil(.12, .08, 1.1, 8), 0, .65, 0, '#8a5a38').add('f', cil(.3, .16, .3, 8), 0, 1.25, 0, '#4a5170').add('n', torno([[0, 1.3], [.22, 1.38], [.25, 1.52], [.12, 1.75], [0, 1.95]], 10)); } },
    { id: 'esd', nome: 'Escudo', cat: 'Castelo', w: 1, d: 1, h: 2, preco: 16, ini: 0, pinos: 'todos',
      faz: m => { corpo(m, 1, 1, 2); const s = new T.Shape(); s.moveTo(-.34, .86); s.lineTo(.34, .86); s.lineTo(.34, .5); s.quadraticCurveTo(.3, .22, 0, .1); s.quadraticCurveTo(-.3, .22, -.34, .5); s.closePath(); m.add('f', extr(s, .12, .03), 0, 0, .49, '#ffc23a').add('f', caixa(.1, .56, .06, .02), 0, .52, .55, '#ffffff').add('f', caixa(.5, .1, .06, .02), 0, .6, .55, '#ffffff'); } },

    /* ----- Veículos ----- */
    { id: 'ro2', nome: 'Rodinha', cat: 'Veículos', w: 1, d: 1, h: 2, preco: 18, ini: 0, pinos: 'todos', faz: m => { roda(m, .42, .3); m.add('t', caixa(F, .16, F, .05), 0, .91, 0); } },
    { id: 'rgi', nome: 'Roda de trator', cat: 'Veículos', w: 1, d: 4, h: 8, preco: 44, ini: 0, pinos: 'todos', faz: m => { roda(m, 1.86, .42, 18); m.add('t', caixa(F, .24, 3.97, .06), 0, 3.875, 0); } },
    { id: 'pab', nome: 'Para-brisa', cat: 'Veículos', w: 4, d: 2, h: 4, preco: 32, ini: 0, pinos: (i, k) => k === 0,
      faz: m => { m.add('t', caixa(3.985, .2, 1.98, .05), 0, .1, 0).add('t', caixa(3.985, .2, .96, .05), 0, 1.88, -.5); m.add('g', perfil([[-.9, .2], [.9, .2], [-.06, 1.8], [-.9, 1.8]], 3.8, .02)); [-1.94, 1.94].forEach(x => m.add('t', caixa(.1, 1.86, .12, .02), x, .98, .46, null, -.53)); } },
    { id: 'far', nome: 'Farol', cat: 'Veículos', w: 1, d: 1, h: 2, preco: 16, ini: 0, pinos: 'todos', faz: m => { corpo(m, 1, 1, 2); m.add('f', cil(.4, .4, .1, 20), 0, .5, .5, '#ffffff', Math.PI / 2); m.add('n', bola(.32, 1, 1, .4, 18), 0, .5, .54); } },
    { id: 'tur', nome: 'Turbina', cat: 'Veículos', w: 2, d: 2, h: 4, preco: 34, ini: 0, pinos: 'todos',
      faz: m => { m.add('t', torno([[0, .7], [.6, .7], [.98, 1.2], [.98, 1.2], [.98, 1.99], [.98, 1.99], [0, 1.99]], 32)); m.add('f', torno([[.7, 0], [.9, 0], [.9, 0], [.5, .75], [.4, .75]], 28), 0, 0, 0, '#5b6480').add('n', torno([[0, .02], [.68, .02], [.3, .6], [0, .6]], 20)); } },
    { id: 'pro', nome: 'Proa de barco', cat: 'Veículos', w: 4, d: 4, h: 2, preco: 36, ini: 0, vao: (i, k) => k === 3 && (i === 0 || i === 3), pinos: (i, k) => k < 2 || (k === 2 && i > 0 && i < 3),
      faz: m => { const s = new T.Shape(); s.moveTo(-1.99, 1.99); s.lineTo(1.99, 1.99); s.lineTo(1.99, .1); s.quadraticCurveTo(1.8, -1.2, 0, -1.99); s.quadraticCurveTo(-1.8, -1.2, -1.99, .1); s.closePath(); deitada(m, s, 2); } },
    { id: 'vel', nome: 'Vela', cat: 'Veículos', w: 4, d: 1, h: 10, preco: 34, ini: 0, vira: true, pinos: null, vao: (i, k, y) => i !== 1 && y < 1,
      faz: m => { m.add('f', cil(.3, .36, .12, 10), -.5, .06, 0, '#8a5a38').add('f', cil(.08, .1, 4.9, 10), -.5, 2.45, 0, '#b9804e').add('f', caixa(2.5, .1, .1, .03), .7, .78, 0, '#b9804e'); m.add('t', extr([[-.38, .9], [1.9, .9], [-.38, 4.7]], .1, .02)).add('f', extr([[-.64, 1.1], [-1.8, 1.1], [-.64, 4.2]], .08, .02), 0, 0, 0, '#ffffff'); } },
    { id: 'tri', nome: 'Trilho', cat: 'Veículos', w: 2, d: 4, h: 1, preco: 18, ini: 0, pinos: null, faz: m => { for (let i = 0; i < 5; i++) m.add('f', caixa(1.94, .2, .4, .04), 0, .1, -1.6 + i * .8, '#8a5a38'); [-.62, .62].forEach(x => m.add('t', caixa(.16, .24, 3.98, .03), x, .32, 0)); } },
    { id: 'vol', nome: 'Volante', cat: 'Veículos', w: 1, d: 1, h: 2, preco: 14, ini: 0, pinos: null, faz: m => { m.add('f', cil(.2, .3, .12, 10), 0, .06, 0, '#3a4166').add('f', cil(.07, .09, .6, 8), 0, .35, -.05, '#3a4166', .3); m.add('t', new T.TorusGeometry(.33, .07, 8, 24), 0, .68, .05, null, -.9).add('f', caixa(.6, .07, .08, .02), 0, .68, .05, '#3a4166', -.9); } },

    /* ----- Natureza ----- */
    { id: 'pin', nome: 'Pinheiro', cat: 'Natureza', w: 2, d: 2, h: 8, preco: 28, ini: 0, pinos: null, faz: m => { m.add('f', cil(.2, .3, .9, 9), 0, .45, 0, '#9a5f35'); [[.96, 1.3, 1.2], [.78, 1.2, 1.95], [.6, 1.1, 2.65], [.4, .9, 3.4]].forEach(([r, h, y]) => m.add('t', facetas(cil(.06, r, h, 9)), 0, y, 0, null, 0, y)); } },
    { id: 'pal', nome: 'Palmeira', cat: 'Natureza', w: 2, d: 2, h: 8, preco: 30, ini: 0, pinos: null,
      faz: m => { for (let j = 0; j < 7; j++) m.add('f', cil(.15, .2, .5, 8), 0, .25 + j * .46, 0, j % 2 ? '#b9804e' : '#a56d3f'); for (let j = 0; j < 7; j++){ const g = bola(.5, 1, .1, .4, 10); g.translate(.42, 0, 0); g.rotateZ(j % 2 ? -.45 : .1); m.add('t', g, 0, 3.45, 0, null, 0, j / 7 * Math.PI * 2); } [0, 2, 4].forEach(a => m.add('f', esfera(.13, 10), Math.cos(a) * .2, 3.25, Math.sin(a) * .2, '#7a4a2c')); } },
    { id: 'cac', nome: 'Cacto', cat: 'Natureza', w: 1, d: 1, h: 4, preco: 18, ini: 0, pinos: null, faz: m => { m.add('t', cil(.2, .22, 1.5, 12), 0, .75, 0).add('t', esfera(.2, 12), 0, 1.5, 0); [[-1, .75], [1, 1]].forEach(([s, y]) => m.add('t', cil(.1, .1, .3, 8), s * .25, y, 0, null, 0, 0, Math.PI / 2).add('t', esfera(.1, 8), s * .37, y, 0).add('t', cil(.1, .1, .4, 8), s * .37, y + .2, 0).add('t', esfera(.1, 8), s * .37, y + .4, 0)); m.add('f', bola(.13, 1, .7, 1, 10), 0, 1.72, 0, '#ff7fb0'); } },
    { id: 'cog', nome: 'Cogumelo', cat: 'Natureza', w: 2, d: 2, h: 4, preco: 24, ini: 0, pinos: null,
      faz: m => { m.add('f', torno([[0, 0], [.42, 0], [.34, .4], [.3, 1], [0, 1]], 18), 0, 0, 0, '#fff1d8').add('t', torno([[0, .95], [.9, .85], [.97, 1], [.86, 1.4], [.55, 1.75], [0, 1.92]], 28)); [[0, 1.86, .1, .2], [.55, 1.55, .3, .18], [-.5, 1.5, .45, .2], [.2, 1.5, -.66, .19], [-.55, 1.55, -.35, .16]].forEach(([x, y, z, r]) => m.add('f', bola(r, 1, .5, 1, 10), x, y, z, '#ffffff')); } },
    { id: 'ped', nome: 'Pedra', cat: 'Natureza', w: 2, d: 2, h: 2, preco: 14, ini: 0, pinos: null, faz: m => { const g = facetas(new T.IcosahedronGeometry(.8, 0)); g.scale(1.1, .62, 1); m.add('t', g, -.05, .42, 0, null, 0, .4).add('t', facetas(new T.IcosahedronGeometry(.36, 0)), .6, .26, .55); } },
    { id: 'arb', nome: 'Arbusto', cat: 'Natureza', w: 2, d: 1, h: 2, preco: 14, ini: 0, pinos: null, faz: m => { [[-.55, .4, 0, .4], [0, .5, 0, .46], [.55, .38, 0, .4]].forEach(q => m.add('t', facetas(new T.IcosahedronGeometry(q[3], 1)), q[0], q[1], q[2])); [[-.5, .7, .25], [.1, .85, .25], [.6, .6, .3], [-.1, .4, .42]].forEach(q => m.add('f', esfera(.07, 8), q[0], q[1], q[2], '#ff5a6e')); } },
    { id: 'tul', nome: 'Tulipa', cat: 'Natureza', w: 1, d: 1, h: 3, preco: 10, ini: 0, pinos: null, faz: m => { m.add('f', cil(.05, .07, 1, 8), 0, .5, 0, '#3fae55').add('f', cil(.24, .28, .08, 8), 0, .04, 0, '#3fae55'); [-1, 1].forEach(s => m.add('f', bola(.34, .28, 1, .5, 10), s * .2, .4, 0, '#5ccc6c', 0, 0, -s * .4)); m.add('t', torno([[0, .9], [.2, .96], [.27, 1.15], [.2, 1.4], [.12, 1.34], [0, 1.2]], 6)); } },

    /* ----- Festa ----- */
    { id: 'bal', nome: 'Balão', cat: 'Festa', w: 1, d: 1, h: 6, preco: 16, ini: 0, pinos: null, faz: m => { m.add('f', cil(.2, .26, .14, 8), 0, .07, 0, '#ffffff').add('f', cil(.02, .02, 1.7, 6), 0, .95, 0, '#ffffff').add('t', bola(.46, 1, 1.2, 1, 20), 0, 2.35, 0).add('t', cil(.02, .1, .14, 8), 0, 1.77, 0); m.add('f', bola(.1, .7, 1.2, .4, 8), -.2, 2.6, .36, '#ffffff'); } },
    { id: 'pre', nome: 'Presente', cat: 'Festa', w: 2, d: 2, h: 4, preco: 24, ini: 0, pinos: null, faz: m => { m.add('t', caixa(1.8, 1.2, 1.8, .05), 0, .6, 0).add('t', caixa(1.95, .3, 1.95, .05), 0, 1.3, 0).add('f', caixa(.34, 1.48, 1.98, .03), 0, .74, 0, '#ffffff').add('f', caixa(1.98, 1.48, .34, .03), 0, .74, 0, '#ffffff'); [-1, 1].forEach(s => m.add('f', bola(.3, 1.3, .8, .7), s * .34, 1.66, 0, '#ffffff', 0, 0, s * .4)); m.add('f', esfera(.17, 10), 0, 1.58, 0, '#ffffff'); } },
    { id: 'bol', nome: 'Bolo', cat: 'Festa', w: 2, d: 2, h: 4, preco: 28, ini: 0, pinos: null,
      faz: m => { m.add('f', cil(.97, .97, .08, 32), 0, .04, 0, '#ffffff').add('t', cil(.86, .86, .6, 32), 0, .38, 0).add('f', cil(.89, .89, .16, 32), 0, .72, 0, '#fff6ea').add('t', cil(.54, .54, .45, 28), 0, 1, 0).add('f', cil(.57, .57, .13, 28), 0, 1.25, 0, '#fff6ea'); for (let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2; m.add('f', esfera(.09, 8), Math.cos(a) * .72, .84, Math.sin(a) * .72, '#ff4d6a').add('f', esfera(.09, 8), Math.cos(a) * .87, .62, Math.sin(a) * .87, '#fff6ea'); } m.add('f', cil(.05, .05, .4, 8), 0, 1.5, 0, '#5ac0ff').add('n', bola(.08, 1, 1.7, 1, 8), 0, 1.8, 0); } },
    { id: 'sve', nome: 'Sorvete', cat: 'Festa', w: 1, d: 1, h: 4, preco: 18, ini: 0, pinos: null, faz: m => { m.add('f', cil(.4, .16, .95, 14), 0, .5, 0, '#e0a45c').add('f', cil(.44, .42, .12, 14), 0, .98, 0, '#c9863f').add('t', esfera(.42, 18), 0, 1.22, 0).add('f', bola(.34, 1, .9, 1, 16), 0, 1.6, 0, '#fff6ea').add('f', esfera(.09, 8), 0, 1.9, 0, '#e0263c'); } },
    { id: 'lua', nome: 'Lua', cat: 'Festa', w: 1, d: 1, h: 2, preco: 16, ini: 0, pinos: null, faz: m => { m.add('f', cil(.2, .28, .12, 8), 0, .06, 0, '#ffffff'); const s = new T.Shape(); s.absarc(0, .54, .44, .9, Math.PI * 2 - .9, false); s.absarc(.24, .54, .346, -1.474, 1.474, true); m.add('n', extr(s, .26, .03)); } },

    /* ----- Carinhas ----- */
    { id: 'olg', nome: 'Olhão', cat: 'Carinhas', w: 2, d: 1, h: 4, preco: 24, ini: 0, pinos: 'todos', faz: m => { corpo(m, 2, 1, 4); m.add('f', bola(.82, 1, 1, .3, 28), 0, 1, .44, '#ffffff').add('t', bola(.5, 1, 1, .3, 24), .05, .97, .58).add('f', bola(.3, 1, 1, .3, 20), .06, .96, .67, '#2a2f52').add('f', esfera(.1, 10), -.1, 1.16, .74, '#ffffff'); } },
    { id: 'olb', nome: 'Olho bravo', cat: 'Carinhas', w: 1, d: 1, h: 2, preco: 14, ini: 0, pinos: 'todos', faz: m => { corpo(m, 1, 1, 2); m.add('f', bola(.35, 1, 1, .35, 20), 0, .46, .47, '#ffffff').add('f', bola(.17, 1, 1, .3, 14), .05, .42, .57, '#2a2f52').add('f', caixa(.84, .2, .2, .05), 0, .76, .58, '#2a2f52', 0, 0, -.35); } },
    { id: 'den', nome: 'Boca com dentes', cat: 'Carinhas', w: 2, d: 1, h: 2, preco: 18, ini: 0, pinos: 'todos', faz: m => { corpo(m, 2, 1, 2); m.add('f', caixa(1.5, .6, .1, .04), 0, .48, .48, '#5e1a35'); for (let i = 0; i < 5; i++) m.add('f', facetas(cil(.13, .01, .26, 4)), -.56 + i * .28, .66, .54, '#ffffff', 0, Math.PI / 4); for (let i = 0; i < 4; i++) m.add('f', facetas(cil(.01, .13, .24, 4)), -.42 + i * .28, .3, .54, '#ffffff', 0, Math.PI / 4); } },
    { id: 'nar', nome: 'Nariz', cat: 'Carinhas', w: 1, d: 1, h: 2, preco: 12, ini: 0, pinos: 'todos', faz: m => { m.add('t', caixa(F, .99, .8, .06), 0, .495, -.09).add('t', bola(.3, 1.1, 1, .7, 16), 0, .5, .3); } },
    { id: 'ore', nome: 'Orelha', cat: 'Carinhas', w: 1, d: 1, h: 2, preco: 12, ini: 0, pinos: null, faz: m => { m.add('t', extr([[-.46, 0], [.46, 0], [.1, .94], [-.1, .94]], .5, .06)).add('f', extr([[-.26, .12], [.26, .12], [0, .68]], .08, .02), 0, 0, .24, '#ffb3c9'); } },
    { id: 'chi', nome: 'Chifre', cat: 'Carinhas', w: 1, d: 1, h: 3, preco: 14, ini: 0, pinos: null, faz: m => { for (let j = 0; j < 7; j++) m.add(j % 2 ? 'f' : 't', cil(.3 - (j + 1) * .04, .32 - j * .04, .22, 14), 0, .11 + j * .2, 0, '#ffffff'); } },
    { id: 'ant', nome: 'Antena', cat: 'Carinhas', w: 1, d: 1, h: 4, preco: 16, ini: 0, pinos: null, faz: m => { m.add('f', cil(.2, .3, .14, 10), 0, .07, 0, '#5b6480'); for (let j = 0; j < 9; j++) m.add('f', new T.TorusGeometry(.12, .035, 6, 12), 0, .2 + j * .14, 0, '#aab3c9', Math.PI / 2); m.add('n', esfera(.26, 16), 0, 1.68, 0); } },

    /* ----- Turma ----- */
    { id: 'bon', nome: 'Boneco', cat: 'Turma', w: 1, d: 1, h: 4, preco: 22, ini: 0, pinos: null, faz: m => pessoa(m, false) },
    { id: 'bna', nome: 'Boneca', cat: 'Turma', w: 1, d: 1, h: 4, preco: 22, ini: 0, pinos: null, faz: m => pessoa(m, true) },
    { id: 'rob', nome: 'Robozinho', cat: 'Turma', w: 1, d: 1, h: 4, preco: 26, ini: 0, pinos: null,
      faz: m => { m.add('f', caixa(.7, .22, .6, .06), 0, .11, 0, '#4b526b').add('t', caixa(.74, .75, .56, .08), 0, .62, 0).add('f', caixa(.4, .3, .06, .02), 0, .66, .29, '#dfe6f2').add('n', esfera(.07, 8), .1, .66, .33); [-1, 1].forEach(s => m.add('f', caixa(.12, .56, .16, .04), s * .43, .62, 0, '#9aa6c0').add('n', bola(.09, 1, 1, .5, 10), s * .14, 1.32, .29)); m.add('t', caixa(.66, .52, .54, .1), 0, 1.3, 0).add('f', cil(.03, .03, .3, 6), 0, 1.68, 0, '#9aa6c0').add('f', esfera(.08, 8), 0, 1.86, 0, '#ff5a5a'); } },
    { id: 'cao', nome: 'Cachorrinho', cat: 'Turma', w: 1, d: 2, h: 3, preco: 22, ini: 0, pinos: null, faz: m => { bicho(m); [-1, 1].forEach(s => m.add('f', bola(.2, .4, 1.2, .8, 10), s * .34, .98, .42, '#7a4a2c')); m.add('f', caixa(.3, .22, .24, .06), 0, .9, .8, '#fff1d8').add('f', esfera(.07, 8), 0, 1, .91, '#2a2430'); } },
    { id: 'gat', nome: 'Gatinho', cat: 'Turma', w: 1, d: 2, h: 3, preco: 22, ini: 0, pinos: null, faz: m => { bicho(m); [-1, 1].forEach(s => m.add('t', facetas(cil(.01, .15, .26, 4)), s * .2, 1.36, .5, null, 0, Math.PI / 4)); m.add('f', esfera(.05, 8), 0, .98, .79, '#ff7d96'); [-1, 1].forEach(s => [.94, .88].forEach(y => m.add('f', caixa(.24, .02, .02, .005), s * .26, y, .77, '#ffffff'))); m.add('t', cil(.07, .08, .5, 8), 0, 1.02, -.8); } },
    { id: 'pat', nome: 'Patinho', cat: 'Turma', w: 1, d: 1, h: 2, preco: 14, ini: 0, pinos: null, faz: m => { m.add('t', bola(.4, .9, .75, 1.1, 16), 0, .32, -.04).add('t', esfera(.25, 14), 0, .7, .14).add('t', facetas(cil(.01, .16, .3, 5)), 0, .5, -.42, null, -.7).add('f', bola(.13, 1.1, .45, 1, 10), 0, .66, .38, '#ff8a1f'); [-1, 1].forEach(s => m.add('f', esfera(.04, 8), s * .13, .78, .34, '#2a2430').add('t', bola(.22, .3, .6, 1, 10), s * .35, .36, -.06)); } },
    { id: 'din', nome: 'Dinossauro', cat: 'Turma', w: 2, d: 4, h: 6, preco: 48, ini: 0, pinos: null,
      faz: m => { m.add('t', bola(.7, .95, 1, 1.35, 20), 0, 1.2, -.2); [[-1, .3], [1, .3], [-1, -.7], [1, -.7]].forEach(([s, z]) => m.add('t', cil(.2, .24, .85, 12), s * .42, .42, z)); for (let j = 0; j < 5; j++) m.add('t', bola(.38 - j * .02, 1, 1.1, 1, 14), 0, 1.5 + j * .24, .5 + j * .14, null); m.add('t', bola(.42, .95, .85, 1.2, 18), 0, 2.55, 1.3); for (let j = 0; j < 4; j++) m.add('t', bola(.36 - j * .08, 1, 1, 1.3, 12), 0, .95 - j * .12, -1.05 - j * .22);
        [-1, 1].forEach(s => m.add('f', esfera(.1, 10), s * .28, 2.7, 1.52, '#ffffff').add('f', esfera(.055, 8), s * .32, 2.71, 1.6, '#2a2430')); m.add('f', bola(.52, .8, .8, 1.3, 14), 0, 1.02, -.15, '#fff1c9'); [[1.98, .1], [2, -.35], [1.72, -.8]].forEach(([y, z]) => m.add('f', facetas(cil(.01, .17, .34, 4)), 0, y, z, '#ffb03a')); } }
  ];
  const IDX = {}; TIPOS.forEach((t, i) => { IDX[t.id] = i; });

  /* Casas ocupadas de um tipo em cada rotação: [dx, dz, nível, temPinoEmCima] a partir do canto menor */
  const cacheCel = {};
  function celulas(t, r){
    const k = t * 4 + r; if (cacheCel[k]) return cacheCel[k];
    const p = TIPOS[t], W = r % 2 ? p.d : p.w, D = r % 2 ? p.w : p.d, L = [];
    for (let i = 0; i < p.w; i++) for (let j = 0; j < p.d; j++){
      let x = i + .5 - p.w / 2, z = j + .5 - p.d / 2;
      for (let n = 0; n < r; n++) [x, z] = [z, -x];
      const dx = Math.round(x + W / 2 - .5), dz = Math.round(z + D / 2 - .5);
      const pin = p.pinos === 'todos' || (typeof p.pinos === 'function' && p.pinos(i, j));
      for (let y = 0; y < p.h; y++) if (!p.vao || !p.vao(i, j, y)) L.push([dx, dz, y, pin && y === p.h - 1]);
    }
    return (cacheCel[k] = L);
  }

  const cacheGeo = {};
  let gPino = null;
  function geometria(t){
    if (cacheGeo[t]) return cacheGeo[t];
    const p = TIPOS[t], m = new Malha(); gPino = gPino || pino();
    p.faz(m);
    if (p.pinos) for (let i = 0; i < p.w; i++) for (let k = 0; k < p.d; k++)
      if (p.pinos === 'todos' || p.pinos(i, k)) m.add('t', gPino.clone(), i + .5 - p.w / 2, p.h * LH - .01, k + .5 - p.d / 2);
    return (cacheGeo[t] = m.fim());
  }

  /* ===== Cores ===== */
  const cor = (id, nome, hex, preco, fin) => ({ id, nome, hex, preco: preco || 0, fin: fin || 'normal' });
  const CORES = [
    cor('cereja', 'Cereja', '#f0324f'), cor('tangerina', 'Tangerina', '#ff8420'), cor('girassol', 'Girassol', '#ffcf1f'),
    cor('limao', 'Limão', '#8ed62f'), cor('floresta', 'Floresta', '#22a862'), cor('ceu', 'Céu', '#2ba4ff'),
    cor('uva', 'Uva', '#8b57f5'), cor('nuvem', 'Nuvem', '#ffffff'), cor('noite', 'Noite', '#3a4166'),
    cor('chiclete', 'Chiclete', '#ff74bd', 40), cor('menta', 'Menta', '#74e9cb', 40), cor('areia', 'Areia', '#efd29b', 40),
    cor('chocolate', 'Chocolate', '#8c5230', 40), cor('pedra', 'Pedra', '#a3afc4', 40), cor('marinho', 'Marinho', '#2748c4', 50),
    cor('vinho', 'Vinho', '#a01d4b', 50), cor('pessego', 'Pêssego', '#ffb594', 50), cor('lavanda', 'Lavanda', '#c5b0ff', 50),
    cor('turquesa', 'Turquesa', '#10c3c8', 50),
    cor('vceu', 'Vidro azul', '#6fd2ff', 90, 'vidro'), cor('vrosa', 'Vidro rosa', '#ff8fcf', 90, 'vidro'), cor('vlimao', 'Vidro limão', '#b9f25a', 90, 'vidro'),
    cor('ouro', 'Ouro', '#ffc23a', 130, 'metal'), cor('prata', 'Prata', '#dfe6f2', 130, 'metal'), cor('cobre', 'Cobre', '#f0895a', 130, 'metal'),
    cor('nrosa', 'Neon rosa', '#ff3fa6', 150, 'neon'), cor('nverde', 'Neon verde', '#4dff86', 150, 'neon'), cor('nazul', 'Neon azul', '#3fd6ff', 150, 'neon')
  ];

  /* ===== Modelos prontos (abertura e demonstração) ===== */
  const C = {}; CORES.forEach((c, i) => { C[c.id] = i; });
  const P = (id, x, y, z, r, c) => ({ t: IDX[id], x: x + 16, y, z: z + 16, r: r || 0, c: C[c] }); // desenhados numa grade de 32, no meio da de 64
  function casa(){
    const L = [];
    [12, 16].forEach(x => { L.push(P('p44', x, 0, 13, 0, 'nuvem'), P('p24', x, 0, 17, 0, 'nuvem')); });
    [1, 3, 5].forEach((y, i) => {
      const c = ['girassol', 'girassol', 'tangerina'][i];
      L.push(P('b14', 12, y, 13, 0, c), P('b14', 16, y, 13, 0, c), P('b14', 12, y, 14, 1, c), P('b14', 19, y, 14, 1, c));
      if (i === 0) L.push(P('b12', 12, y, 18, 0, c), P('b11', 14, y, 18, 0, c), P('b11', 17, y, 18, 0, c), P('b12', 18, y, 18, 0, c));
      else L.push(P('b11', 14, y, 18, 0, c), P('b11', 17, y, 18, 0, c));
    });
    L.push(P('jan', 12, 3, 18, 0, 'ceu'), P('jan', 18, 3, 18, 0, 'ceu'), P('por', 15, 1, 18, 0, 'cereja'));
    [12, 16].forEach(x => { L.push(P('p44', x, 7, 13, 0, 'nuvem'), P('p24', x, 7, 17, 0, 'nuvem')); });
    [12, 16].forEach(x => { L.push(P('r24', x, 8, 17, 0, 'cereja'), P('r24', x, 8, 13, 2, 'cereja'), P('b24', x, 8, 15, 0, 'cereja')); });
    [12, 16].forEach(x => { L.push(P('r24', x, 10, 16, 0, 'cereja'), P('r24', x, 10, 14, 2, 'cereja')); });
    [12, 14, 16].forEach(x => L.push(P('l22', x, 12, 15, 0, 'uva')));
    L.push(P('b22', 18, 12, 15, 0, 'nuvem'), P('p22', 18, 14, 15, 0, 'noite'));
    L.push(P('arv', 9, 0, 19, 0, 'limao'), P('arv', 21, 0, 14, 0, 'floresta'), P('luz', 18, 0, 21, 0, 'girassol'));
    [['cereja', 12], ['uva', 13], ['tangerina', 18], ['ceu', 19]].forEach(([c, x]) => L.push(P('flo', x, 0, 19, 0, c)));
    L.push(P('l22', 15, 0, 19, 0, 'tangerina'), P('l22', 15, 0, 21, 0, 'tangerina'), P('cer', 11, 0, 22, 0, 'nuvem'), P('cer', 18, 0, 22, 0, 'nuvem'));
    return L;
  }
  function carro(){
    return [P('rod', 13, 0, 11, 0, 'girassol'), P('rod', 18, 0, 11, 0, 'girassol'), P('rod', 13, 0, 17, 0, 'girassol'), P('rod', 18, 0, 17, 0, 'girassol'),
      P('p44', 13, 4, 11, 0, 'noite'), P('p44', 13, 4, 15, 0, 'noite'), P('p24', 17, 4, 11, 1, 'noite'), P('p24', 17, 4, 15, 1, 'noite'),
      P('b24', 13, 5, 12, 0, 'ceu'), P('b22', 17, 5, 12, 0, 'ceu'), P('b22', 13, 5, 14, 0, 'ceu'), P('b24', 15, 5, 14, 0, 'ceu'), P('b24', 13, 5, 16, 0, 'ceu'), P('b22', 17, 5, 16, 0, 'ceu'),
      P('jan', 14, 7, 13, 0, 'nuvem'), P('jan', 16, 7, 13, 0, 'nuvem'), P('jan', 14, 7, 16, 0, 'nuvem'), P('jan', 16, 7, 16, 0, 'nuvem'),
      P('olh', 14, 7, 17, 0, 'uva'), P('sor', 15, 7, 17, 0, 'uva'), P('olh', 17, 7, 17, 0, 'uva'),
      P('p44', 14, 11, 13, 0, 'cereja'), P('b24', 14, 12, 14, 0, 'tangerina'), P('ban', 14, 14, 14, 0, 'limao'), P('est', 17, 14, 15, 0, 'girassol')];
  }
  const MODELOS = [casa, carro];

  window.BB = { LH, TIPOS, IDX, CORES, MODELOS, Malha, caixa, facetas, torno, esfera, cil, extr, celulas, geometria, pino: () => (gPino = gPino || pino()) };
})();
