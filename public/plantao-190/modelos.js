/* Plantão 190 — modelos 3D: pessoas (um esqueleto simples com cotovelo e joelho), veículos com lataria curva e armas.
   Frente sempre para +z. As medidas de colisão dos veículos são as de VD (w × l). */
function criaModelos(V, texTexto){
  'use strict';
  const {T, leve, mats, Malha, lin} = V, PI = Math.PI, TAU = PI * 2, mist = (a, b, k) => a + (b - a) * k, lim = (v, a, b) => v < a ? a : v > b ? b : v;
  const VD = {
    carro: {w: 1.85, l: 4.3}, hatch: {w: 1.75, l: 3.7}, pickup: {w: 1.95, l: 4.9}, van: {w: 2, l: 4.9, van: true},
    viatura: {w: 1.88, l: 4.4, pol: '#eef1f4', faixa: '#16388c'}, suv: {w: 2.05, l: 4.8, pol: '#24282e', faixa: '#c8a030'},
    camburao: {w: 2.1, l: 5.4, van: true, pol: '#eef1f4', faixa: '#16388c', grade: true}, ambul: {w: 2.1, l: 5.2, van: true, pol: '#f6f8fa', faixa: '#c02a2a', sirV: true},
    moto: {w: .8, l: 2.1, moto: true, pol: '#eef1f4', faixa: '#16388c'},
  };
  const PINTA = {r: .24, mt: .32}, VIDRO = {r: .04, mt: .72}, PRETO = {r: .6}, CROMO = {r: .16, mt: .95}, BORR = {r: .9}, vidro = '#232c32', preto = '#101214';

  /* ---------- pessoas ---------- */
  const OSSOS = [['corpo', -1, 0, .9, 0], ['cab', 0, 0, .7, 0], ['bE', 0, .188, .585, 0], ['aE', 2, 0, -.29, 0], ['bD', 0, -.188, .585, 0], ['aD', 4, 0, -.29, 0], ['pE', 0, .095, 0, 0], ['cE', 6, 0, -.42, 0], ['pD', 0, -.095, 0, 0], ['cD', 8, 0, -.42, 0]];
  const seg = leve ? 8 : 12, volta = Array.from({length: seg + 1}, (_, i) => i / seg * TAU);
  /* tubo de anéis elípticos: [y, raio x, raio z, desvio x, desvio z, cor, opções] */
  function tubo(m, x, z, an, pot){
    m.grade(an.map((_, i) => i), volta, (i, a) => { const q = an[i], s = Math.sin(a), c = Math.cos(a), k = pot || 1; return [x + (q[3] || 0) + Math.sign(s) * Math.pow(Math.abs(s), k) * q[1], q[0], z + (q[4] || 0) + Math.sign(c) * Math.pow(Math.abs(c), k) * q[2]]; },
      i => [an[i][5], an[i][6]], p => [x, p[1], z]);
    return m;
  }
  const cacheP = new Map(), MIST = (y, meio, faixa) => lim((meio + faixa - y) / (faixa * 2), 0, 1);
  function escurece(c, k){ const q = new T.Color(c); q.multiplyScalar(k); return '#' + q.getHexString(); }
  function geoPessoa(c){
    const k = JSON.stringify(c); let G = cacheP.get(k); if (G) return G;
    const m = new Malha(), s = c.larg || (c.fem ? .9 : 1), PELE = {r: .55}, PANO = {r: .9}, COURO = {r: .42}, f = c.fem; m.ossos = {i: [], w: []};
    const fixo = b => { m.peso = () => [b, b, 0]; }, junta = (a, b, y, fx) => { m.peso = (x, yy) => [a, b, MIST(yy, y, fx)]; };
    const cam = c.camisa, esc = escurece(cam, .82), cal = c.calca, longa = !!(c.manga || c.chapeu === 'capuz' || c.farda);
    // tronco (o quadril acompanha as pernas um pouco)
    fixo(0);
    tubo(m, 0, 0, [[.8, .1, .08, 0, 0, cal, PANO], [.85, .145 * s, .1, 0, -.005, cal, PANO], [.93, (f ? .168 : .158) * s, .112, 0, -.008, cal, PANO], [1.0, (f ? .15 : .152) * s, .104, 0, 0, cal, PANO], [1.0, (f ? .156 : .16) * s, .11, 0, 0, cam, PANO], [1.1, (f ? .134 : .155) * s, .102, 0, 0, cam, PANO], [1.24, (f ? .152 : .17) * s, f ? .116 : .112, 0, f ? .012 : .004, cam, PANO], [1.36, (f ? .166 : .188) * s, f ? .124 : .118, 0, f ? .018 : .004, cam, PANO], [1.45, (f ? .178 : .205) * s, .108, 0, -.004, cam, PANO], [1.505, (f ? .15 : .178) * s, .092, 0, -.008, cam, PANO], [1.55, .108 * s, .076, 0, -.01, cam, PANO], [1.588, .066, .064, 0, -.006, cam, PANO], [1.565, f ? .046 : .055, .055, 0, -.004, c.pele, PELE], [1.655, f ? .046 : .056, .057, 0, .002, c.pele, PELE]], .86);
    m.bola(0, 1.55, .035, .062, esc, {sy: .34, sz: .9, seg: 10, r: .9}); // gola
    m.caixa(0, 1.29, .122, .008, .42, .006, esc, PANO);
    // braços
    for (const l of [1, -1]){
      const bi = l > 0 ? 2 : 4, x = .188 * l * (f ? .93 : 1), mg = longa ? (c.manga || cam) : null, t = f ? .88 : 1;
      junta(bi, bi + 1, 1.21, .045);
      m.bola(x - l * .034, 1.44, -.003, .068 * t, cam, {sy: 1, sz: 1.12, sx: .95, seg: 12, r: .9});
      if (longa) tubo(m, x, 0, [[1.5, .012, .012, -l * .02, 0, mg, PANO], [1.492, .042 * t, .046 * t, -l * .014, 0, mg, PANO], [1.465, .06 * t, .067 * t, -l * .004, 0, mg, PANO], [1.36, .054 * t, .06 * t, 0, 0, mg, PANO], [1.25, .046 * t, .052 * t, 0, 0, mg, PANO], [1.21, .044 * t, .05 * t, 0, 0, mg, PANO], [1.17, .045 * t, .05 * t, 0, 0, mg, PANO], [1.06, .042 * t, .045 * t, 0, 0, mg, PANO], [.975, .037, .04, 0, 0, mg, PANO], [.97, .026, .03, 0, 0, c.pele, PELE], [.93, .025, .03, 0, 0, c.pele, PELE]]);
      else tubo(m, x, 0, [[1.5, .012, .012, -l * .02, 0, cam, PANO], [1.492, .042 * t, .046 * t, -l * .014, 0, cam, PANO], [1.465, .061 * t, .068 * t, -l * .004, 0, cam, PANO], [1.36, .06 * t, .065 * t, 0, 0, cam, PANO], [1.27, .059 * t, .064 * t, 0, 0, cam, PANO], [1.27, .042 * t, .046 * t, 0, 0, c.pele, PELE], [1.21, .038 * t, .042 * t, 0, 0, c.pele, PELE], [1.15, .041 * t, .043 * t, 0, 0, c.pele, PELE], [1.05, .034 * t, .037 * t, 0, 0, c.pele, PELE], [.95, .025, .03, 0, 0, c.pele, PELE], [.92, .024, .03, 0, 0, c.pele, PELE]]);
      fixo(bi + 1); m.bola(x, .885, .004, .04, c.pele, {sx: .55, sy: 1.25, sz: .95, seg: 8, r: .55}).bola(x - l * .004, .89, .036, .016, c.pele, {sy: 1.9, seg: 6, r: .55}).bola(x, .845, .012, .03, c.pele, {sx: .6, sy: 1.1, sz: 1, seg: 6, r: .55});
      if (c.farda){ junta(bi, bi + 1, 1.21, .045); m.caixa(x + l * .055, 1.4, 0, .012, .075, .06, '#1a3a8a', PANO).caixa(x + l * .061, 1.4, 0, .004, .04, .03, '#e8c040', {r: .4}); }
      // pernas
      const pi = l > 0 ? 6 : 8, px = .095 * l * (f ? 1.02 : 1); junta(pi, pi + 1, .48, .05);
      tubo(m, px, 0, [[.92, .082 * s, .098, 0, -.004, cal, PANO], [.8, .083 * s, .095, 0, 0, cal, PANO], [.64, .07, .08, 0, 0, cal, PANO], [.53, .06, .068, 0, .004, cal, PANO], [.48, .057, .065, 0, .004, cal, PANO], [.42, .056, .065, 0, -.002, cal, PANO], [.33, .058, .068, 0, -.01, cal, PANO], [.18, .05, .056, 0, -.004, cal, PANO], [.07, .052, .06, 0, .002, cal, PANO], [.07, .03, .036, 0, 0, '#1a1a1a', PANO]]);
      fixo(pi + 1); const sp = c.sapato || '#2a2420'; m.bola(px, .055, .045, .05, sp, {sx: .95, sy: .9, sz: 2.5, seg: 10, r: .45}).caixa(px, .014, .045, .088, .026, .25, escurece(sp, .5), BORR);
      if (c.farda) tubo(m, px, 0, [[.2, .056, .062, 0, 0, sp, COURO], [.06, .05, .062, 0, .006, sp, COURO]]);
    }
    // cabeça
    fixo(1); const CY = 1.722, cara = (x, y, z, e) => { e *= 1.12; const b = y < 0 ? 1 + y * .34 : 1 - y * y * .06; return [x * .079 * b * e, CY + y * .112 * e, (z * (z < 0 ? .102 : .092) + (y < -.2 ? (-y - .2) * .022 : 0)) * e]; };
    const la = Array.from({length: leve ? 8 : 11}, (_, i, n) => i / (leve ? 7 : 10) * PI), esf = (e, cel) => m.grade(la, volta, (a, b) => cara(Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b), e), cel, [0, CY, 0]);
    esf(1, () => [c.pele, PELE]);
    const nl = la.length - 1; // cabelo: a parte de cima e a de trás da mesma forma, um pouco maior
    if (c.cabelo) esf(1.075, (i, j) => { const y = Math.cos((la[i] + la[i + 1]) / 2), z = Math.cos((volta[j] + volta[j + 1]) / 2); return y > .5 || (z < .25 && y > -.05) || (z < -.35 && y > (f ? -1 : -.55)) ? [c.cabelo, {r: .7}] : null; });
    if (f && c.cabelo){ m.peso = () => [1, 0, .35]; m.bola(0, CY - .13, -.075, .085, c.cabelo, {sy: 1.75, sz: .62, seg: 10, r: .7}); fixo(1); }
    m.bola(0, CY - .01, .107, .0115, c.pele, {sy: 1.7, sz: 1.2, seg: 8, r: .55});
    for (const l of [1, -1]){
      m.bola(l * .09, CY - .002, -.004, .021, c.pele, {sx: .45, sy: 1.25, seg: 8, r: .55}).bola(l * .03, CY + .018, .091, .0122, '#e4dfd6', {sy: .58, sz: .6, seg: 8, r: .3}).bola(l * .03, CY + .018, .0978, .0072, '#1c120c', {seg: 6, r: .2}).caixa(l * .031, CY + .043, .0985, .036, .007, .01, c.cabelo || '#2a2018', {r: .8, rz: l * -.1});
    }
    m.caixa(0, CY - .058, .102, .042, .008, .01, f ? '#a8484a' : escurece(c.pele, .66), {r: .5});
    const ch = c.chapeuCor;
    if (c.chapeu === 'quepe') m.cil(0, CY + .078, 0, .1, .099, .05, '#0c1220', 18, {r: .5, sz: 1.14}).cil(0, CY + .122, .008, .138, .1, .045, ch, 20, {r: .75, sz: 1.08, rx: .1}).cil(0, CY + .147, .012, .13, .138, .012, ch, 20, {r: .75, sz: 1.08, rx: .1}).bola(0, CY + .06, .088, .078, '#0a0a0c', {sy: .1, sz: .75, rx: .34, r: .15}).bola(0, CY + .108, .117, .021, '#e8c040', {sz: .4, seg: 8, r: .25, mt: .9});
    else if (c.chapeu === 'bone') m.grade(la.filter(a => a < 1.5), volta, (a, b) => { const q = cara(Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b), 1.13); q[1] = Math.max(q[1], CY + .02); return q; }, () => [ch, PANO], [0, CY, 0]).bola(0, CY + .04, .108, .076, ch, {sy: .1, sz: .95, rx: .16, r: .9});
    else if (c.chapeu === 'capuz'){ esf(1.22, (i, j) => { const y = Math.cos((la[i] + la[i + 1]) / 2), z = Math.cos((volta[j] + volta[j + 1]) / 2); return z < .42 || y > .72 ? [ch, PANO] : null; }); m.bola(0, 1.58, -.03, .1, ch, {sy: .5, seg: 10, r: .9}); }
    else if (c.chapeu === 'touca') m.grade(la.filter(a => a < 1.6), volta, (a, b) => cara(Math.sin(a) * Math.sin(b), Math.cos(a) * 1.06, Math.sin(a) * Math.cos(b), 1.12), () => [ch, PANO], [0, CY, 0]);
    if (c.mascara) esf(1.05, (i, j) => { const y = Math.cos((la[i] + la[i + 1]) / 2); return y < .02 ? [c.mascara, PANO] : null; });
    // equipamento
    fixo(0);
    if (c.farda){
      m.caixa(-.08, 1.36, .123, .07, .075, .012, esc, PANO).caixa(.08, 1.36, .123, .07, .075, .012, esc, PANO).caixa(-.08, 1.415, .124, .062, .014, .006, '#101010', PANO).bola(.085, 1.425, .124, .02, '#e8c040', {sy: 1.2, sz: .3, seg: 8, r: .25, mt: .9});
      m.caixa(.13, 1.45, .078, .04, .07, .03, '#14161a', PRETO).cil(.142, 1.52, .078, .005, .005, .08, '#14161a', 6, PRETO);
    }
    if (c.colete){
      const v = c.colete, VO = {r: .85}; tubo(m, 0, 0, [[1.04, .1, .1, 0, 0, v, VO], [1.05, .178 * s, .132, 0, 0, v, VO], [1.2, .184 * s, .138, 0, 0, v, VO], [1.36, .194 * s, .142, 0, .002, v, VO], [1.46, .15 * s, .128, 0, 0, v, VO], [1.51, .11 * s, .1, 0, -.005, v, VO], [1.52, .06, .06, 0, 0, v, VO]], .8);
      for (const x of [-.1, -.033, .033, .1]) m.caixa(x, 1.15, .146, .056, .1, .034, escurece(v, .8), VO).caixa(x, 1.195, .15, .058, .03, .034, escurece(v, 1.25), VO);
      m.caixa(0, 1.33, .148, .15, .036, .006, '#d8dce0', PANO);
    }
    if (c.cinto || c.farda){
      const z = c.cinto || '#16161a'; tubo(m, 0, 0, [[.985, .168 * s, .12, 0, 0, z, COURO], [1.035, .168 * s, .12, 0, 0, z, COURO]], .86); m.caixa(0, 1.01, .122, .05, .042, .012, '#b8b8b0', CROMO);
      m.caixa(-.182, .93, .01, .035, .17, .075, '#0e0e10', COURO).caixa(-.186, 1.03, .012, .03, .06, .04, '#1c1c20', PRETO).caixa(.17, .98, .05, .04, .08, .05, '#0e0e10', COURO).caixa(.15, .98, -.075, .05, .08, .04, '#0e0e10', COURO).cil(.178, .9, -.02, .014, .014, .24, '#0e0e10', 8, COURO);
    }
    m.peso = null; G = m.geo(); G.boundingSphere.center.set(0, 1, 0); G.boundingSphere.radius = 1.45; cacheP.set(k, G); return G;
  }
  let inversas = null; const PLACA_COSTAS = new T.PlaneGeometry(.33, .083), matCostas = new T.MeshStandardMaterial({roughness: .8, transparent: true, polygonOffset: true, polygonOffsetFactor: -2});
  function pessoa(c){
    const g = new T.Group(), o = {}, bs = OSSOS.map(([n, p, x, y, z]) => { const b = new T.Bone(); b.position.set(x, y, z); o[n] = b; return b; }); OSSOS.forEach((q, i) => { if (q[1] >= 0) bs[q[1]].add(bs[i]); });
    const m = new T.SkinnedMesh(geoPessoa(c), mats.gente); m.castShadow = m.receiveShadow = true; g.add(bs[0], m);
    if (!inversas){ g.updateMatrixWorld(true); inversas = bs.map(b => new T.Matrix4().copy(b.matrixWorld).invert()); }
    m.bind(new T.Skeleton(bs, inversas), new T.Matrix4());
    const mao = new T.Group(); mao.position.y = -.33; o.aD.add(mao);
    if (c.costas){ if (!matCostas.map) matCostas.map = texTexto(c.costas, null, '#e8ecf0', 512); const q = new T.Mesh(PLACA_COSTAS, matCostas); q.position.set(0, .44, c.colete ? -.15 : -.124); q.rotation.y = PI; bs[0].add(q); }
    g.scale.setScalar(c.alt || (c.fem ? .885 : .925));
    /* cotovelos e joelhos (positivo = dobra) */
    const dobra = (eE, eD, jE, jD) => { o.aE.rotation.x = -eE; o.aD.rotation.x = -eD; o.cE.rotation.x = jE; o.cD.rotation.x = jD; };
    return {g, corpo: o.corpo, cab: o.cab, bE: o.bE, bD: o.bD, pE: o.pE, pD: o.pD, mao, dobra};
  }

  /* ---------- veículos ---------- */
  const seq = (z, pts) => { for (let i = 1; i < pts.length; i++) if (z <= pts[i][0] || i === pts.length - 1){ const a = pts[i - 1], b = pts[i], t = lim((z - a[0]) / (b[0] - a[0]), 0, 1); return mist(a[1], b[1], t * t * (3 - 2 * t)); } };
  /* perfis em fração do comprimento, da traseira (−.5) para a frente (.5): linha de cima da lataria e cabine */
  const FORMA = {
    carro: {topo: [[-.5, .86], [-.47, .95], [-.3, .97], [.18, .93], [.4, .8], [.47, .73], [.5, .62]], zc: .215, zt: .06, zr: -.2, zb: -.36, H: 1.44, raio: .325, janelas: [[.05, .47], [.52, .9]]},
    hatch: {topo: [[-.5, .9], [-.47, .98], [-.3, .98], [.2, .95], [.4, .83], [.47, .75], [.5, .63]], zc: .235, zt: .07, zr: -.36, zb: -.475, H: 1.5, raio: .32, janelas: [[.05, .46], [.51, .9]]},
    suv: {topo: [[-.5, 1.02], [-.47, 1.12], [-.3, 1.12], [.2, 1.1], [.38, 1.02], [.46, .95], [.5, .8]], zc: .225, zt: .09, zr: -.41, zb: -.475, H: 1.8, raio: .4, janelas: [[.05, .36], [.41, .68], [.73, .95]], alto: .1},
    pickup: {topo: [[-.5, 1.04], [-.48, 1.08], [-.14, 1.08], [.18, 1.05], [.38, .98], [.46, .92], [.5, .76]], zc: .215, zt: .085, zr: -.1, zb: -.135, H: 1.74, raio: .4, janelas: [[.06, .5], [.56, .93]], alto: .1, cacamba: true},
    van: {topo: [[-.5, 1.08], [-.48, 1.12], [.3, 1.12], [.41, 1.03], [.47, .94], [.5, .74]], zc: .43, zt: .27, zr: -.482, zb: -.495, H: 2.1, raio: .36, janelas: [[.035, .22]], furgao: true},
  };
  FORMA.viatura = FORMA.carro; FORMA.camburao = FORMA.ambul = FORMA.van;
  const RODA = new Map();
  function geoRoda(r, larg){
    const k = r + '/' + larg; let g = RODA.get(k); if (g) return g; const m = new Malha(), sg = leve ? 14 : 22, a = Array.from({length: sg + 1}, (_, i) => i / sg * TAU), h = larg / 2;
    const pf = [[-h, r * .62], [-h, r * .9], [-h * .8, r * .985], [0, r], [h * .8, r * .985], [h, r * .9], [h, r * .66], [h * .72, r * .64], [h * .45, r * .56], [h * .4, 0]];
    m.grade(pf.map((_, i) => i), a, (i, t) => [pf[i][0], Math.sin(t) * pf[i][1], Math.cos(t) * pf[i][1]], i => i < 6 ? ['#121314', BORR] : i < 8 ? ['#b4b8bc', CROMO] : ['#26282b', {r: .5, mt: .6}], p => [Math.sign(p[0]) * -.05, 0, 0]);
    for (let i = 0; i < 5; i++){ const t = i / 5 * TAU; m.caixa(h * .62, Math.cos(t) * r * .33, Math.sin(t) * r * .33, h * .3, r * .58, r * .15, '#aeb2b6', {r: .22, mt: .9, rx: t}); }
    m.cil(h * .66, 0, 0, r * .13, r * .15, h * .5, '#7e8286', 10, {rz: PI / 2, r: .3, mt: .8}); g = m.geo(); RODA.set(k, g); return g;
  }
  const cacheV = new Map();
  function geoMoto(cor, faixa){
    const m = new Malha();
    m.caixa(0, .42, .02, .22, .3, .42, '#1c1e21', {r: .45, mt: .6}).cil(0, .5, .06, .11, .12, .34, '#3a3d42', 12, {r: .35, mt: .8, rz: PI / 2}).cil(.15, .3, -.42, .045, .055, .72, '#8c9094', 10, Object.assign({rx: PI / 2 - .12}, CROMO));
    m.bola(0, .84, .2, .2, cor, Object.assign({sx: .8, sy: .72, sz: 1.35}, PINTA)).bola(0, .83, -.32, .2, '#141416', {sx: .72, sy: .34, sz: 1.9, r: .7}).bola(0, .78, -.72, .16, cor, Object.assign({sx: .8, sy: .5, sz: 1.5}, PINTA)).caixa(0, .84, .2, .3, .05, .4, faixa, PINTA);
    for (const l of [1, -1]){ m.caixa(l * .27, .66, -.68, .17, .3, .42, cor, PINTA).caixa(l * .358, .68, -.68, .006, .08, .4, faixa, PINTA).cil(l * .085, .62, .7, .024, .03, .72, '#a8acb0', 8, Object.assign({rx: -.42}, CROMO)).cil(l * .22, 1.08, .43, .015, .015, .3, '#1a1a1c', 8, {rz: PI / 2 + l * .15, ry: l * .3, r: .6}).bola(l * .32, 1.22, .42, .055, '#141416', {sy: .7, sz: .4, r: .4}).cil(l * .29, 1.14, .43, .007, .007, .14, '#141416', 6); }
    m.bola(0, .98, .6, .19, cor, Object.assign({sy: 1.05, sz: .85}, PINTA)).bola(0, 1.2, .56, .17, '#5a6a74', {sy: 1.15, sz: .35, rx: -.45, r: .05, mt: .5}).bola(0, .97, .735, .085, '#fff4dc', {sz: .5, r: .1, e: .95}).bola(0, .66, .72, .1, cor, Object.assign({sx: .8, sy: .35, sz: 2.4}, PINTA)).caixa(0, .8, -.95, .16, .06, .04, '#c01818', {r: .2, e: .62}).caixa(0, .6, -.98, .18, .13, .01, '#d8dcd8', {r: .5});
    return {m: m.geo(), freio: null, teto: 1.1, w: .8, L: 2.1, raio: .32, rodas: [[0, .72], [0, -.7]], larg: .15};
  }
  function geoVeiculo(tipo, cor){
    const kk = tipo + cor; let G = cacheV.get(kk); if (G) return G; const D = VD[tipo];
    if (D.moto){ G = geoMoto(cor, D.faixa); cacheV.set(kk, G); return G; }
    const F = FORMA[tipo], m = new Malha(), L = D.l, W = D.w / 2, r = F.raio, Ra = r + .065, yb0 = .2 + (F.alto || 0), zr1 = L * .305, zr2 = -L * .3, fx = D.faixa;
    const topo = z => seq(z / L, F.topo), meia = z => { const k = Math.abs(z) / (L / 2), e = Math.max(0, k - .72) / .28; return W * (1 - e * e * (z > 0 ? .19 : .11)); };
    // estações: bem juntas em volta das caixas de roda para o arco sair redondo
    const zs = new Set([-L / 2, -L / 2 + .03, -L / 2 + .09, L / 2 - .1, L / 2 - .035, L / 2]); for (let z = -L / 2 + .2; z < L / 2 - .12; z += leve ? .3 : .2) zs.add(z);
    for (const c of [zr1, zr2]){ const n = leve ? 8 : 12; for (const z of [...zs]) if (Math.abs(z - c) < Ra + .03) zs.delete(z); for (let i = 0; i <= n; i++) zs.add(c + Ra * Math.cos(i / n * PI)); zs.add(c - Ra - .012); zs.add(c + Ra + .012); }
    const us = [...zs].sort((a, b) => a - b), base = z => { let y = yb0; for (const c of [zr1, zr2]){ const d = Math.abs(z - c); if (d < Ra) y = Math.max(y, r + Math.sqrt(Ra * Ra - d * d) * .97); } return y; };
    const nv = 8, furg = F.furgao, corte = [[.94, 0], [1, .16], [1, .3], [1, .66], [.985, .86], [.93, .97], [.8, 1.0], [.42, 1.012], [0, 1.018]];
    for (const l of [1, -1]) m.grade(us, corte.map((_, i) => i), (z, j) => {
      const b = base(z), t = topo(z), pt = corte[j], end = Math.min(1, (L / 2 - Math.abs(z)) / .1), w = meia(z) * (.93 + .07 * Math.sqrt(Math.max(0, end))); let y = b + (t - b) * pt[1]; if (j === 1) y = Math.max(b + .015, y); return [l * w * pt[0], y, z];
    }, (i, j) => {
      const z = (us[i] + us[i + 1]) / 2; if (j === 0 && base(z) < yb0 + .02) return ['#17191b', PRETO];
      if (fx && j === 2 && Math.abs(z) < L * .47) return [fx, PINTA]; if (F.cacamba && j >= 6 && z < L * F.zb - .06 && z > -L / 2 + .1) return ['#0f1011', {r: .8}];
      if (fx && !furg && tipo !== 'suv' && j >= 5 && z > L * .25 && z < L * .3) return [fx, PINTA]; return [cor, PINTA];
    }, p => [0, .6, p[2] * .85]);
    // frente, traseira, fundo e caixas de roda escuras
    for (const s of [1, -1]){ const z = s * L / 2, t = topo(z), w = meia(z) * .93; m.quad([-w, yb0, z], [w, yb0, z], [w * .94, t, z], [-w * .94, t, z], cor, Object.assign({cima: false}, PINTA)); if (s < 0) m.quad([w, yb0, z], [-w, yb0, z], [-w * .94, t, z], [w * .94, t, z], cor, Object.assign({cima: false}, PINTA)); }
    m.caixa(0, .42 + (F.alto || 0), 0, (W - .27) * 2, .46, L - .2, '#0b0c0d', BORR).caixa(0, yb0 + .03, 0, W * 1.8, .04, zr1 - zr2 - Ra * 2, '#0b0c0d', BORR);
    // cabine
    const H = F.H, wb = z => meia(z) * (furg ? .955 : .9), wt = W * (furg ? .83 : .68), zc = F.zc * L, zt = F.zt * L, zr = F.zr * L, zb = F.zb * L, hv = [0, .07, .5, .88, 1];
    const uj = new Set([0, 1]); for (const q of F.janelas){ uj.add(q[0]); uj.add(q[1]); } if (furg) for (const q of [.3, .5, .7, .85]) uj.add(q); for (const q of [.2, .8]) uj.add(q); const uu = [...uj].sort((a, b) => a - b);
    const lado = (u, v) => { const z = mist(mist(zc, zb, u), mist(zt, zr, u), v), b = topo(z) - .015, zz = mist(zc, zb, u); return [mist(wb(zz), wt, Math.pow(v, 1.25)), mist(topo(zz) - .012, H - .045, v), z]; };
    for (const l of [1, -1]) m.grade(uu, hv, (u, v) => { const p = lado(u, v); return [p[0] * l, p[1], p[2]]; }, (i, j) => { const u = (uu[i] + uu[i + 1]) / 2, jan = F.janelas.some(q => u > q[0] && u < q[1]); return jan && j > 0 && j < 3 ? [vidro, VIDRO] : jan ? [preto, {r: .35}] : !furg && u > F.janelas[0][1] && u < F.janelas[F.janelas.length - 1][0] ? [preto, {r: .3}] : fx && furg && j === 0 ? [fx, PINTA] : [cor, PINTA]; }, p => [0, p[1] - .2, p[2] * .5]);
    const vx = [-1, -.93, -.5, 0, .5, .93, 1], vidroF = (u, zz) => m.grade(vx, hv, (x, v) => { const p = lado(u, v); return [p[0] * x, p[1] + (1 - x * x) * .035 * v, p[2] + zz * (1 - x * x) * .09]; }, (i, j) => u && furg ? (i > 0 && i < 5 && i !== 2 && i !== 3 && j === 2 ? [vidro, VIDRO] : [cor, PINTA]) : i > 0 && i < 5 && j < 3 ? [vidro, VIDRO] : [j === 0 || j === 3 ? preto : cor, j === 0 || j === 3 ? {r: .3} : PINTA], [0, .8, 0]);
    vidroF(0, 1); vidroF(1, furg ? .1 : -1);
    m.grade([0, .08, .3, .6, .92, 1], vx, (u, x) => { const z = mist(zt + (1 - x * x) * .09, zr - (1 - x * x) * (furg ? -.009 : .09), u), k = Math.min(1, Math.min(u, 1 - u) * 12); return [wt * x, H - .045 + (1 - x * x) * .035 + Math.sqrt(Math.max(0, 1 - x * x)) * .03 * k, z]; }, () => [cor, PINTA], [0, 0, 0]);
    // frisos das portas, maçanetas, retrovisores
    const risco = furg ? [zc - .55, zc - 1.6, -L * .06] : F.janelas.length > 2 || tipo !== 'pickup' ? [zt + .12, mist(zt, zr, .52), zr2 + Ra + .03] : [zt + .1, zr];
    for (const l of [1, -1]){
      for (const z of risco) m.caixa(l * (W + .001), mist(yb0, topo(z), .5), z, .006, (topo(z) - yb0) * .74, .012, '#0c0d0e', PRETO);
      for (const z of risco.slice(0, 2)) m.caixa(l * (W + .008), topo(z) * .83, z - .22, .02, .026, .15, fx ? '#1a1c1e' : cor, {r: .3, mt: .3});
      m.bola(l * (W + .075), topo(zc) + .075, zc - .3, .085, fx ? '#1a1c1e' : cor, Object.assign({sx: 1.15, sy: .8, sz: .55}, PINTA)).caixa(l * (W + .075), topo(zc) + .075, zc - .345, .14, .1, .006, '#6a7a84', {r: .05, mt: .9});
      m.caixa(l * W * .995, yb0 + .02, (zr1 + zr2) / 2, .03, .07, zr1 - zr2 - Ra * 2, '#141517', PRETO);
    }
    // frente: faróis, grade, para-choque e placa
    const yf = topo(L / 2 - .1), zf = L / 2, alt = furg ? .18 : .13, yl = furg ? yf - .14 : yf - .115;
    for (const l of [1, -1]){
      const xf = l * W * .58; m.caixa(xf, yl, zf - .06, W * .38, alt, .13, '#20262a', {r: .08, mt: .4, ry: l * .2}).caixa(xf, yl, zf + .002, W * .32, alt * .55, .02, '#f4f6f8', {r: .08, mt: .3, e: .95, ry: l * .2}).caixa(xf + l * W * .19, yl, zf - .085, W * .06, alt * .7, .1, '#d8862a', {r: .15, ry: l * .3}).bola(l * W * .5, yb0 + .15, zf - .015, .05, '#dfe4e6', {sz: .6, r: .1, mt: .4});
    }
    m.caixa(0, yl - .02, zf - .012, W * .72, alt * .8, .05, '#0d0f10', {r: .35}); for (let q = 0; q < 3; q++) m.caixa(0, yl - .02 + (q - 1) * alt * .24, zf + .014, W * .7, .012, .012, '#8a8e92', CROMO);
    m.caixa(0, yb0 + .07, zf - .02, W * 1.2, .13, .09, '#15171a', PRETO).caixa(0, yb0 + .25, zf + .012, .42, .13, .012, '#eceeea', {r: .4}).caixa(0, yb0 + .3, zf + .02, .42, .028, .002, '#1a3a9a', {r: .4});
    // traseira
    const zt2 = -L / 2, yr = topo(zt2 + .1), yt = furg ? .92 : yr - .15, fr = new Malha();
    for (const l of [1, -1]){ m.caixa(l * W * (furg ? .74 : .63), yt, zt2 + .04, W * (furg ? .2 : .36), furg ? .42 : .15, .13, '#8a0f12', {r: .1, mt: .2, e: .6, ry: l * -.12}).caixa(l * W * (furg ? .74 : .63), yt - (furg ? .12 : .035), zt2 - .026, W * (furg ? .14 : .28), .035, .012, '#e8e2da', {r: .15}); fr.caixa(l * W * (furg ? .74 : .63), yt + (furg ? .1 : .025), zt2 - .036, W * (furg ? .15 : .28), furg ? .12 : .055, .012, '#ffffff'); }
    if (!furg) m.caixa(0, yr - .04, zt2 - .004, W * 1.56, .012, .012, '#0c0d0e', PRETO).caixa(0, yb0 + .3, zt2 - .004, W * 1.66, .012, .012, '#0c0d0e', PRETO).caixa(0, yt + .06, zt2 - .012, .6, .022, .014, '#b8bcc0', CROMO);
    m.caixa(0, yb0 + .09, zt2 + .02, W * 1.5, .17, .1, '#15171a', PRETO).caixa(0, furg ? .62 : yb0 + .4, zt2 - .008, .42, .13, .012, '#eceeea', {r: .4}).caixa(0, (furg ? .62 : yb0 + .4) + .05, zt2 - .016, .42, .028, .002, '#1a3a9a', {r: .4}).cil(W * .55, yb0 - .02, zt2 + .06, .032, .032, .16, '#6a6e72', 10, Object.assign({rx: PI / 2}, CROMO));
    if (furg){ m.caixa(0, 1.3, zt2 - .012, .012, 1.35, .02, '#0c0d0e', PRETO).caixa(.09, 1.0, zt2 - .03, .03, .18, .03, '#1a1c1e', PRETO); }
    if (D.grade) for (const l of [1, -1]) for (let q = 0; q < 2; q++){ const z = -L * .05 - q * 1.05, x = l * (mist(W * .955, wt, .5) + .012); m.caixa(x, 1.62, z, .02, .34, .8, '#121416', {r: .3}); for (let i = -4; i <= 4; i++) m.caixa(x + l * .014, 1.62, z + i * .09, .012, .34, .012, '#8a8e92', CROMO); }
    if (F.cacamba){ for (const l of [1, -1]) m.cil(l * W * .62, 1.42, zb - .06, .03, .03, .7, '#1a1c1e', 8, PRETO); m.cil(0, 1.76, zb - .06, .03, .03, W * 1.26, '#1a1c1e', 8, Object.assign({rz: PI / 2}, PRETO)); }
    if (tipo === 'suv'){ m.cil(0, .62, zf + .1, .035, .035, W * 1.3, '#141517', 10, {rz: PI / 2, r: .5}); for (const l of [1, -1]) m.cil(l * W * .5, .66, zf + .09, .03, .03, .5, '#141517', 8, {r: .5}).caixa(l * wt * .86, H + .045, (zt + zr) / 2, .04, .04, (zt - zr) * .84, '#1a1c1e', PRETO); }
    m.cil(-W * .3, H + .22, zr + .15, .006, .008, .5, '#101214', 6, {rx: -.35, r: .5});
    G = {m: m.geo(), freio: fr.geo(), teto: H + .02, w: D.w, L, raio: r, larg: .22, rodas: [[W - .125, zr1], [-(W - .125), zr1], [W - .125, zr2], [-(W - .125), zr2]], zSir: furg ? zt - .35 : (zt + zr) / 2 + .12, wt, furg};
    cacheV.set(kk, G); return G;
  }
  const PLANO = new T.PlaneGeometry(1, 1), matLetra = new Map();
  function letra(txt, cor, w, h){ const k = txt + cor; let m = matLetra.get(k); if (!m) matLetra.set(k, m = new T.MeshStandardMaterial({map: texTexto(txt, null, cor, Math.round(128 * w / h)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: .35, metalness: .1})); const p = new T.Mesh(PLANO, m); p.scale.set(w, h, 1); p.receiveShadow = true; return p; }
  const bSir = new T.BoxGeometry(1, 1, 1), barra = new Map();
  function veiculo(tipo, cor){
    const D = VD[tipo]; cor = cor || D.pol; const G = geoVeiculo(tipo, cor), g = new T.Group(), corpo = new T.Group(); g.add(corpo);
    const lat = new T.Mesh(G.m, mats.cor); lat.castShadow = lat.receiveShadow = true; corpo.add(lat);
    const rodas = G.rodas.map(([x, z], i) => { const q = new T.Group(), w = new T.Mesh(geoRoda(G.raio, G.larg), mats.cor); q.position.set(x, G.raio, z); if (x < 0) q.rotation.y = PI; w.castShadow = true; q.add(w); (D.moto ? corpo : g).add(q); return {q, w, lado: x < 0 ? -1 : 1, frente: z > 0}; });
    let freio = null; if (G.freio){ freio = new T.Mesh(G.freio, mats.freio); freio.visible = false; corpo.add(freio); }
    const som = new T.Mesh(PLANO, mats.sombra); som.rotation.x = -PI / 2; som.scale.set(G.w * (D.moto ? 1.3 : 1.42), G.L * 1.24, 1); som.position.y = .15; som.renderOrder = 3; g.add(som);
    const fxe = new T.Mesh(PLANO, mats.feixe); fxe.rotation.set(-PI / 2, 0, PI); fxe.scale.set(9, 17, 1); fxe.position.set(0, .16, G.L / 2 + 8.3); fxe.renderOrder = 4; fxe.visible = false; g.add(fxe);
    let sir = null;
    if (D.pol){
      const a = new T.Mesh(bSir, new T.MeshBasicMaterial({color: lin('#5a1a1a')})), b = new T.Mesh(bSir, new T.MeshBasicMaterial({color: lin('#1a2a5a')}));
      if (D.moto){ for (const [q, l] of [[a, 1], [b, -1]]){ q.scale.set(.1, .1, .1); q.position.set(l * .2, 1.12, -.84); } const h = new Malha().cil(0, .98, -.84, .012, .012, .3, '#1a1a1c', 6).caixa(0, 1.07, -.84, .5, .025, .06, '#1a1a1c', PRETO).mesh(); corpo.add(h); }
      else {
        const w = G.wt * .92; for (const [q, l] of [[a, 1], [b, -1]]){ q.scale.set(w * .74, .085, .24); q.position.set(l * w * .56, G.teto + .115, G.zSir); }
        const k = tipo; let bg = barra.get(k); if (!bg){ const h = new Malha(); h.caixa(0, G.teto + .05, G.zSir, w * 2.02, .045, .32, '#0e0f11', PRETO).caixa(0, G.teto + .115, G.zSir, w * .36, .09, .26, '#c8ccd0', {r: .2, mt: .5}).caixa(0, G.teto + .172, G.zSir, w * 1.98, .022, .27, '#15171a', {r: .25}); for (const l of [1, -1]) h.caixa(l * w * .98, G.teto + .11, G.zSir, .05, .1, .28, '#15171a', PRETO).caixa(l * w * .8, G.teto + .01, G.zSir, .06, .06, .2, '#0e0f11', PRETO); barra.set(k, bg = h.geo()); }
        const h = new T.Mesh(bg, mats.cor); h.castShadow = true; corpo.add(h);
      }
      corpo.add(a, b); sir = [a, b];
      if (!D.moto){
        const am = tipo === 'ambul', nome = am ? 'AMBULÂNCIA' : 'POLÍCIA', x = G.w / 2 + .006, c2 = tipo === 'suv' ? '#14161a' : '#ffffff', c1 = tipo === 'suv' ? '#f0c848' : am ? '#c02a2a' : '#16388c';
        for (const s of [-1, 1]){
          const p = letra(nome, c2, am ? 1.35 : 1.25, .2); p.position.set(s * x, G.furg ? .6 : tipo === 'suv' ? .67 : .555, -.02); p.rotation.y = s * PI / 2; corpo.add(p);
          if (G.furg){ const q = letra(nome, c1, am ? 2.1 : 1.8, .34); q.position.set(s * (G.w / 2 * .955 + .004), D.grade ? 1.24 : 1.45, -G.L * .16); q.rotation.set(0, s * PI / 2, 0); q.rotation.order = 'YXZ'; q.rotation.x = -.1; corpo.add(q); }
        }
        const e = letra(am ? '192' : '190', c1, .34, .13); e.position.set(G.furg ? -.5 : 0, G.furg ? 1.5 : tipo === 'suv' ? .96 : .725, -G.L / 2 - .014); e.rotation.y = PI; corpo.add(e);
        const t = letra(am ? '192' : '190', c1, .95, .5); t.rotation.set(-PI / 2, 0, PI); t.position.set(0, G.teto + .012, G.furg ? -G.L * .2 : G.zSir - .5); corpo.add(t);
      }
    }
    let giro = 0;
    /* rodas que giram e viram, luz de freio, facho e lataria queimada */
    const anda = (v, ster, dt, luz, freia) => { giro = (giro + v * dt / G.raio) % TAU; for (const r of rodas){ r.w.rotation.x = giro * r.lado; if (r.frente) r.q.rotation.y = (r.lado < 0 ? PI : 0) - ster * .42; } if (freio) freio.visible = !!freia; fxe.visible = !!luz; };
    const queima = () => { corpo.traverse(o => { if (o.isMesh && o.material === mats.cor) o.material = mats.queimado; else if (o.isMesh && o.material !== mats.freio) o.visible = false; }); for (const r of rodas) r.w.material = mats.queimado; if (freio) freio.visible = false; };
    return {g, corpo, sir, L: G.L, W: G.w, teto: G.teto, anda, queima};
  }

  /* ---------- armas (na mão, apontando para −Y) ---------- */
  const cacheA = new Map();
  function arma(id){
    let g = cacheA.get(id); if (g === undefined){
      const m = new Malha(), AC = {r: .34, mt: .75}, PL = {r: .62}; let ok = true;
      if (id === 'cassetete') m.cil(0, -.3, 0, .016, .018, .6, '#121214', 10, PL).cil(0, -.06, .06, .012, .012, .12, '#121214', 8, {rx: PI / 2, r: .6}).bola(0, -.6, 0, .017, '#121214', PL);
      else if (id === 'taser') m.caixa(0, -.09, .035, .036, .17, .055, '#d8b41c', PL).caixa(0, -.185, .035, .038, .03, .05, '#17181a', PL).caixa(0, 0, -.025, .032, .05, .11, '#17181a', {rx: .25, r: .6}).caixa(0, -.07, .065, .02, .06, .012, '#17181a', PL);
      else if (id === 'pistola') m.caixa(0, -.095, .046, .028, .2, .032, '#26282c', AC).caixa(0, -.085, .022, .026, .165, .022, '#141517', PL).cil(0, -.197, .046, .007, .007, .012, '#050505', 8).caixa(0, .002, -.022, .028, .045, .1, '#141517', {rx: .22, r: .7}).caixa(0, -.045, -.002, .008, .05, .006, '#141517', PL).caixa(0, -.185, .065, .006, .01, .008, '#e8e8e8', PL).caixa(0, -.005, .065, .016, .01, .008, '#141517', PL);
      else if (id === 'espingarda') m.cil(0, -.52, .062, .011, .011, .62, '#1c1d20', 10, AC).cil(0, -.44, .036, .013, .013, .44, '#1c1d20', 10, AC).cil(0, -.42, .036, .024, .024, .17, '#17181a', 10, PL).caixa(0, -.12, .05, .036, .24, .062, '#232427', AC).caixa(0, .02, 0, .03, .05, .1, '#17181a', {rx: .3, r: .7}).caixa(0, .17, .012, .034, .3, .07, '#17181a', {rx: .08, r: .7}).caixa(0, .32, .0, .036, .02, .11, '#0c0c0d', BORR).caixa(0, -.82, .078, .006, .012, .012, '#e8b040', AC);
      else if (id === 'fuzil') m.caixa(0, -.12, .045, .04, .28, .062, '#1e2023', AC).caixa(0, -.36, .05, .044, .24, .05, '#17181a', PL).cil(0, -.58, .05, .009, .009, .26, '#141517', 8, AC).cil(0, -.72, .05, .014, .014, .05, '#141517', 8, AC).caixa(0, -.15, -.055, .026, .07, .15, '#17181a', {rx: .22, r: .6}).caixa(0, .01, -.015, .03, .045, .1, '#17181a', {rx: .3, r: .7}).caixa(0, .16, .035, .032, .2, .045, '#17181a', PL).caixa(0, .25, .015, .036, .05, .1, '#17181a', PL).caixa(0, -.12, .088, .018, .26, .012, '#141517', PL).cil(0, -.1, .108, .016, .016, .09, '#101113', 10, AC).caixa(0, -.47, .085, .008, .012, .03, '#141517', AC);
      else if (id === 'faca') m.caixa(0, -.015, 0, .02, .1, .026, '#1a1614', PL).caixa(0, -.066, 0, .024, .01, .04, '#6a6e72', CROMO).caixa(0, -.15, .002, .004, .16, .028, '#d0d4d8', {r: .15, mt: .95});
      else if (id === 'spray') m.cil(0, -.06, 0, .028, .028, .15, '#d83a7a', 12, {r: .25, mt: .4}).cil(0, -.145, 0, .018, .026, .025, '#c8ccd0', 12, CROMO).cil(0, -.165, 0, .009, .009, .02, '#f0f0f0', 8);
      else ok = false;
      g = ok ? m.geo() : null; cacheA.set(id, g);
    }
    if (!g) return null; const q = new T.Mesh(g, mats.cor); q.castShadow = true; return q;
  }
  return {VD, pessoa, veiculo, arma};
}
