/* Linha de Fogo: modelos das armas, das mãos em primeira pessoa e dos soldados.
   Medidas em metros. Na arma: cano em y = 0 apontando para -Z, punho perto de z = 0, lado direito em +X.
   LinhaArmas(THREE, V) com V = LinhaVisual(…). */
window.LinhaArmas = function (T3, V) {
'use strict';
const { Pecas, perfil, caixa, torno, membro, material } = V, PI = Math.PI;

/* ---------- Materiais compartilhados ---------- */
const fixo = m => { m.userData.isShared = true; return m; };
const F = o => fixo(material(Object.assign({ fisico: true, env: 1 }, o)));
const MT = {
  metal: F({ tex: 'arma', color: '#5a5c60', metal: .9, rough: .66, env: 1, relevo: .16 }),
  escuro: F({ tex: 'arma', color: '#36373a', metal: .75, rough: .8, env: .95, relevo: .16 }),
  aco: F({ tex: 'arma', color: '#b8b9bc', metal: 1, rough: .45, env: 1.1, relevo: .12 }),
  poli: F({ tex: 'polimero', color: '#2b2c2f', metal: 0, rough: .82, env: .7, relevo: .12 }),
  areia: F({ tex: 'polimero', color: '#8a7a5c', metal: 0, rough: .85, env: .7, relevo: .25 }),
  oliva: F({ tex: 'polimero', color: '#525a40', metal: 0, rough: .85, env: .7 }),
  borr: F({ tex: 'polimero', color: '#1a1b1d', metal: 0, rough: 1, env: .45, relevo: .15 }),
  mad: F({ tex: 'madeira', color: '#8a5a38', metal: 0, rough: .95, env: .8, relevo: .3 }),
  latao: F({ color: '#d9a441', metal: 1, rough: .28, env: 1.3 }),
  cartu: F({ color: '#8c1a16', metal: 0, rough: .55, env: .8 }),
  luva: F({ tex: 'tecido', color: '#34363a', rough: 1, env: .6, relevo: .16 }),
  couro: F({ tex: 'polimero', color: '#3b3732', rough: .85, env: .6 }),
  vidro: fixo(new T3.MeshStandardMaterial({ color: 0x18344a, metalness: .9, roughness: .06, envMapIntensity: 1.8 })),
  lente: fixo(new T3.MeshStandardMaterial({ color: 0x86b8c8, metalness: .2, roughness: .05, transparent: true, opacity: .13, envMapIntensity: 1.2, side: T3.DoubleSide, depthWrite: false })),
  preto: fixo(new T3.MeshBasicMaterial({ color: 0x030303 })),
  trit: fixo(new T3.MeshBasicMaterial({ color: new T3.Color('#6dff9a').multiplyScalar(1.6) })),
};
const acentos = {};
function acento(cor) { return acentos[cor] || (acentos[cor] = F({ tex: 'arma', color: V.natural(cor, .85, .86), metal: .55, rough: .6, env: 1, relevo: .14 })); }
const mangas = {};
function manga(cor) { return mangas[cor] || (mangas[cor] = F({ tex: 'tecido', color: new T3.Color('#3a3d42').lerp(V.natural(cor, .6, .42), .16), rough: 1, env: .5, relevo: .2 })); }

const cil = (r, L, seg = V.alta ? 16 : 8) => { const g = new T3.CylinderGeometry(r, r, L, seg); g.rotateX(PI / 2); return g; };   // eixo no cano
const pino = (r, L) => { const g = new T3.CylinderGeometry(r, r, L, V.alta ? 12 : 6); g.rotateZ(PI / 2); return g; };               // eixo de lado a lado
/* trilho com dentes, de f0 a f1 */
function trilho(p, m, f0, f1, y, det) {
  p.add(perfil([[f0, y], [f1, y], [f1, y + .0045], [f0, y + .0045]], .0155, .001), m);
  if (!det) { p.add(perfil([[f0, y + .004], [f1, y + .004], [f1, y + .0085], [f0, y + .0085]], .021, .001), m); return; }
  for (let f = f0 + .0015; f < f1 - .005; f += .0102) p.add(caixa(.0212, .0048, .0056, .0009), m, 0, y + .0066, -(f + .0028));
}
const parafuso = (p, x, y, f, r = .0028) => { p.add(pino(r, .002), MT.aco, x, y, -f); p.add(pino(r * .5, .0024), MT.preto, x, y, -f); };
/* punho anatômico inclinado, com textura e canais para os dedos */
function punho(p, m, f, y, L = .1, det = true) {
  p.add(perfil([[f + .02, y], [f - .034, y], [f - .044, y - .012, f - .046, y - .004], [f - .05, y - L * .5, f - .038, y - L * .3], [f - .066, y - L], [f - .02, y - L - .008], [f - .008, y - L * .72, f - .01, y - L * .9], [f + .006, y - L * .4, f + .006, y - L * .6], [f + .011, y - .02, f - .002, y - .03]], .029, .0075), m);
  if (det) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) p.add(caixa(.0016, .003, .026, .0007), MT.borr, s * .0147, y - .026 - i * .0095, -(f - .017 - i * .0046), -.02);
}
function guarda(p, m, f, y, L = .056, h = .034) {
  p.add(perfil([[f, y], [f + L, y], [f + L, y - h * .6], [f + L - .012, y - h, f + L, y - h], [f + .008, y - h], [f, y - h + .008, f, y - h]], .011, .002,
    [[[f + .004, y - .002], [f + .004, y - h + .009], [f + .01, y - h + .004, f + .004, y - h + .004], [f + L - .013, y - h + .004], [f + L - .004, y - h * .6, f + L - .004, y - h + .004], [f + L - .004, y - .002]]]), m);
  p.add(perfil([[f + L * .52, y], [f + L * .66, y], [f + L * .6, y - h * .72, f + L * .56, y - h * .35], [f + L * .72, y - h * .82], [f + L * .5, y - h * .8, f + L * .58, y - h * .9], [f + L * .5, y - h * .3]], .006, .0015), MT.aco);
}
/* mira holográfica: moldura, vidro e ponto */
function holo(p, G, f, y, acc, det) {
  const L = .062;
  p.add(perfil([[f, y], [f + L, y], [f + L, y + .011], [f + L - .006, y + .015], [f + .004, y + .015], [f, y + .011]], .03, .002), MT.poli);
  const s = new T3.Shape(), w = .0195, h = .034; s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h - .008); s.quadraticCurveTo(w, h, w - .008, h); s.lineTo(-w + .008, h); s.quadraticCurveTo(-w, h, -w, h - .008); s.closePath();
  const b = new T3.Path(), w2 = w - .0028, y0 = .002, h2 = h - .003; b.moveTo(-w2, y0); b.lineTo(-w2, h2 - .006); b.quadraticCurveTo(-w2, h2, -w2 + .006, h2); b.lineTo(w2 - .006, h2); b.quadraticCurveTo(w2, h2, w2, h2 - .006); b.lineTo(w2, y0); b.closePath(); s.holes.push(b);
  const g = new T3.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .0009, bevelThickness: .0012, bevelSegments: 1, curveSegments: 5 }); p.add(g, MT.escuro, 0, y + .014, -(f + .044));
  p.add(caixa(.012, .008, .02, .002), acc, .0175, y + .009, -(f + .034));
  if (det) { parafuso(p, .0158, y + .006, f + .012); parafuso(p, .0158, y + .006, f + .05); p.add(pino(.0055, .006), MT.escuro, -.018, y + .008, -(f + .02)); }
  const v = new T3.Mesh(new T3.PlaneGeometry(w2 * 2, h2 - y0), MT.lente); v.position.set(0, y + .014 + (h2 + y0) / 2, -(f + .03)); G.add(v);
  const r = new T3.Group(), mr = new T3.MeshBasicMaterial({ color: new T3.Color('#ff2a1c').multiplyScalar(V.alta ? 2.6 : 1), transparent: true, opacity: 0, depthWrite: false, side: T3.DoubleSide });
  const an = new T3.Mesh(new T3.RingGeometry(.0052, .0056, 36), mr), po = new T3.Mesh(new T3.CircleGeometry(.0006, 12), mr); r.add(an, po); r.position.set(0, y + .014 + .0175, -(f + .0285)); r.material = mr; G.add(r); G.userData.ret = r;
  return y + .014 + .0175;
}
const novo = () => ({ g: new T3.Group(), partes: {} });
const parte = (A, nome, fn, uv = 14) => { const p = new Pecas(uv); fn(p); const g = p.grupo(); A.g.add(g); A.partes[nome] = g; return g; };

const MODELOS = {
  /* Pistola de serviço: ferrolho de aço, armação de polímero */
  pistola(acc, det) {
    const A = novo(), p = new Pecas(14);
    p.add(perfil([[-.058, -.004], [.112, -.004], [.112, -.017], [.108, -.021, .112, -.021], [.05, -.021], [.046, -.026], [-.02, -.026], [-.05, -.02], [-.064, -.012, -.058, -.02], [-.066, -.006, -.07, -.008]], .0235, .002), MT.poli);
    punho(p, MT.poli, .008, -.018, .098, det); guarda(p, MT.poli, .012, -.02, .05, .032);
    for (const f of det ? [.066, .078, .09] : []) p.add(caixa(.0246, .0022, .0045, .0006), MT.poli, 0, -.0215, -f);
    p.add(caixa(.0025, .0055, .022, .001), MT.escuro, -.0128, -.009, -.006); p.add(caixa(.0025, .006, .012, .001), MT.escuro, -.0128, -.0085, -.052);
    p.add(pino(.0028, .0262), MT.aco, 0, -.0165, -.04); p.add(pino(.0022, .0262), MT.aco, 0, -.013, .012);
    p.add(torno([[.05, 0], [.05, .0068], [.1265, .0068], [.1285, .006], [.1285, .0045], [.12, .0044], [.12, 0]]), MT.aco, 0, .008);
    p.add(torno([[.116, 0], [.1287, .0043]]), MT.preto, 0, .008);
    p.grupo(A.g);
    parte(A, 'movel', q => {
      q.add(perfil([[-.062, -.003], [.12, -.003], [.12, .014], [.114, .0235, .12, .0235], [-.058, .0235], [-.064, .016, -.064, .0235]], .0255, .0028), MT.metal);
      for (let i = 0; i < (det ? 8 : 3); i++) q.add(caixa(.0268, .017, .0019, .0006), MT.escuro, 0, .0095, .054 - i * .0042, .22);
      for (let i = 0; i < (det ? 5 : 0); i++) q.add(caixa(.0268, .014, .0019, .0006), MT.escuro, 0, .0085, -.092 - i * .0042, .22);
      q.add(caixa(.004, .0105, .036, .001), MT.aco, .0117, .0155, -.03); q.add(caixa(.0162, .003, .034, .001), MT.aco, .003, .0228, -.03);
      q.add(caixa(.0262, .0026, .1, .0008), acc, 0, .0028, -.025);
      for (const s of [-1, 1]) q.add(caixa(.0072, .0085, .0085, .0012), MT.escuro, s * .0067, .0275, .05);
      q.add(caixa(.018, .0035, .0095, .001), MT.escuro, 0, .0244, .05); q.add(perfil([[.104, .0225], [.114, .0225], [.112, .031], [.107, .031]], .0036, .0006), MT.escuro);
      for (const s of [-1, 1]) q.add(new T3.SphereGeometry(.0013, 6, 5), MT.trit, s * .0067, .0288, .0545); q.add(new T3.SphereGeometry(.0014, 6, 5), MT.trit, 0, .0288, -.1045);
    }, 14);
    parte(A, 'pente', q => { q.add(perfil([[-.053, -.118], [-.012, -.126], [-.013, -.133], [-.06, -.125]], .029, .003), acc); q.add(perfil([[-.025, -.02], [.004, -.02], [-.016, -.118], [-.05, -.112]], .019, .002), MT.aco); });
    return Object.assign(A, { tip: [.135, .008], mira: .031, longe: .36, ejet: [.016, .02, -.03], maoE: [-.004, -.05, -.006], pega: 'pistola', cano: .02, mao: [.008, -.018], maoPente: [-.004, -.14, .03] });
  },
  /* Submetralhadora compacta */
  smg(acc, det) {
    const A = novo(), p = new Pecas(14);
    p.add(perfil([[-.115, -.014], [.16, -.014], [.16, .02], [.154, .026, .16, .026], [-.108, .026], [-.115, .018, -.115, .026]], .036, .004), MT.escuro);
    p.add(perfil([[-.1, -.012], [.12, -.012], [.12, -.05], [.064, -.056], [.058, -.036], [-.055, -.036], [-.1, -.024]], .0315, .0035), MT.poli);
    punho(p, MT.poli, -.012, -.032, .1, det); guarda(p, MT.poli, .0, -.034, .058, .034);
    trilho(p, MT.escuro, -.1, .3, .026, det);
    p.add(perfil([[.155, -.024], [.31, -.024], [.31, .015], [.302, .024, .31, .024], [.155, .024]], .041, .007), MT.poli);
    for (const s of [-1, 1]) for (let i = 0; i < (det ? 4 : 0); i++) { p.add(caixa(.0025, .0095, .025, .001), MT.preto, s * .0198, .003, -(.178 + i * .033)); }
    p.add(caixa(.0425, .0035, .13, .001), acc, 0, -.0125, -.235);
    // silenciador curto com ranhuras
    const sup = [[.3, 0], [.3, .0085], [.325, .0085], [.325, .0165], [.329, .0178]]; for (let i = 0; i < 5; i++) { const f = .345 + i * .018; sup.push([f, .0178], [f + .001, .0165], [f + .005, .0165], [f + .006, .0178]); } sup.push([.446, .0178], [.45, .016], [.45, .006], [.44, .0055], [.44, 0]); p.add(torno(sup), MT.metal);
    p.add(torno([[.438, 0], [.4502, .0056]]), MT.preto);
    // empunhadura vertical
    p.add(perfil([[.215, -.024], [.252, -.024], [.249, -.034], [.247, -.094, .242, -.06], [.24, -.102, .248, -.102], [.224, -.102], [.217, -.094, .216, -.102], [.218, -.034, .223, -.06]], .026, .007), MT.borr);
    // coronha retrátil
    for (const s of [-1, 1]) p.add(cil(.0042, .15), MT.aco, s * .013, .006, .165); p.add(perfil([[-.225, .022], [-.245, .024], [-.25, -.088], [-.236, -.092], [-.226, -.03, -.226, -.06]], .032, .006), MT.poli); p.add(perfil([[-.243, .023], [-.255, .021], [-.26, -.088], [-.248, -.09]], .034, .004), MT.borr);
    p.add(caixa(.0025, .012, .044, .001), MT.preto, .0178, .009, -.035); p.add(caixa(.004, .004, .018, .001), MT.aco, -.0185, -.02, .02); p.add(pino(.006, .037), MT.escuro, 0, -.022, .03);
    if (det) { parafuso(p, .0165, -.02, .1); parafuso(p, .0165, -.028, -.03); parafuso(p, .018, -.004, -.085); p.add(caixa(.0372, .002, .12, .0006), MT.metal, 0, -.0015, .02); }
    const y = holo(p, A.g, .0, .0345, acc, det);
    p.add(perfil([[.283, .034], [.297, .034], [.295, .058], [.286, .058]], .004, .001), MT.escuro); for (const s of [-1, 1]) p.add(perfil([[.28, .034], [.3, .034], [.297, .056], [.284, .056]], .003, .001), MT.escuro, s * .009);
    p.grupo(A.g);
    parte(A, 'movel', q => { q.add(caixa(.0035, .0095, .034, .001), MT.aco, .0176, .009, -.034); q.add(caixa(.02, .007, .008, .002), MT.escuro, -.024, .015, -.13); });
    parte(A, 'pente', q => { q.add(perfil([[.068, -.04], [.108, -.04], [.114, -.13, .108, -.09], [.136, -.212, .121, -.17], [.1, -.222], [.074, -.13, .08, -.18]], .0215, .003), MT.escuro); for (let i = 0; i < (det ? 5 : 0); i++) q.add(caixa(.023, .0025, .03, .0008), MT.metal, 0, -.085 - i * .024, -(.0915 + i * i * .0013), .06 + i * .05); q.add(perfil([[.1, -.216], [.138, -.206], [.141, -.214], [.101, -.226]], .025, .003), acc); });
    return Object.assign(A, { tip: [.46, 0], mira: y, longe: .24, ejet: [.022, .01, -.035], maoE: [0, -.058, -.234], pega: 'vertical', cano: .018, mao: [-.012, -.032], maoPente: [-.004, -.17, -.115] });
  },
  /* Espingarda de repetição: aço oxidado e madeira */
  escopeta(acc, det) {
    const A = novo(), p = new Pecas(14);
    p.add(perfil([[-.085, -.03], [-.06, -.044, -.075, -.044], [.13, -.044], [.13, .016], [.12, .021, .13, .021], [-.03, .021], [-.085, -.002, -.075, .02]], .038, .008), MT.metal);
    p.add(torno([[.12, 0], [.12, .0135], [.18, .012], [.59, .0112], [.592, .0125], [.6, .0125], [.6, .0092], [.585, .009], [.585, 0]]), MT.metal, 0, .003); p.add(torno([[.57, 0], [.6005, .0091]]), MT.preto, 0, .003);
    p.add(torno([[.12, 0], [.12, .0128], [.5, .0128], [.503, .0145], [.525, .0145], [.53, .011], [.53, 0]]), MT.escuro, 0, -.0275);
    p.add(perfil([[.478, .012], [.496, .012], [.496, -.042], [.478, -.042]], .017, .003), MT.escuro);
    // fita ventilada sobre o cano
    p.add(perfil([[.115, .0215], [.592, .0185], [.592, .0212], [.115, .0245]], .0085, .0008), MT.escuro); for (let f = .15; f < .58; f += det ? .028 : .1) p.add(caixa(.004, .008, .006, .0008), MT.escuro, 0, .0165, -f);
    p.add(new T3.SphereGeometry(.0032, 10, 8), MT.latao, 0, .0245, -.584);
    guarda(p, MT.metal, .0, -.042, .062, .034);
    // coronha
    p.add(perfil([[-.06, -.0], [-.078, -.043], [-.1, -.055, -.085, -.05], [-.125, -.085, -.118, -.062], [-.145, -.088, -.132, -.096], [-.2, -.072, -.17, -.07], [-.345, -.118], [-.352, .002], [-.18, -.004, -.3, .006], [-.11, -.012, -.14, -.018]], .035, .013), MT.mad);
    p.add(perfil([[-.344, -.118], [-.362, -.12], [-.369, .003], [-.35, .003]], .036, .006), MT.borr);
    p.add(caixa(.0025, .017, .062, .002), MT.preto, .0185, .001, -.055); p.add(caixa(.0028, .0025, .11, .0008), acc, .0188, -.026, -.04); p.add(caixa(.0028, .0025, .11, .0008), acc, -.0188, -.026, -.04);
    if (det) { parafuso(p, .019, -.036, -.03, .0035); parafuso(p, .019, -.036, .075, .0035); parafuso(p, .019, -.012, -.06, .003); }
    // cartuchos reserva no lado esquerdo
    p.add(caixa(.007, .03, .115, .002), MT.poli, -.0215, -.008, -.045);
    for (let i = 0; i < (det ? 5 : 3); i++) { const z = .0 - i * .0225; const c = new T3.CylinderGeometry(.0092, .0092, .046, 12), b = new T3.CylinderGeometry(.0096, .0096, .013, 12); p.add(c, MT.cartu, -.031, .0, z); p.add(b, MT.latao, -.031, -.026, z); }
    p.grupo(A.g);
    parte(A, 'movel', q => q.add(caixa(.003, .0145, .056, .002), MT.aco, .0184, .001, -.055));
    parte(A, 'bomba', q => {
      q.add(torno([[.25, .0135], [.25, .019], [.256, .0225], [.262, .0235], [.402, .0235], [.41, .021], [.412, .0135]], det ? 24 : 10), MT.mad, 0, -.0265); for (let i = 0; i < (det ? 9 : 4); i++) q.add(torno([[.27 + i * .0145, .0232], [.271 + i * .0145, .0248], [.277 + i * .0145, .0248], [.278 + i * .0145, .0232]], det ? 24 : 10), MT.mad, 0, -.0265);
      for (const s of [-1, 1]) q.add(caixa(.003, .006, .16, .001), MT.escuro, s * .0135, -.024, -.18);
    });
    return Object.assign(A, { tip: [.61, .003], mira: .0305, longe: .36, ejet: [.024, .004, -.055], maoE: [0, -.026, -.335], pega: 'bomba', cano: .024, mao: [-.075, -.03] });
  },
  /* Fuzil de assalto: alumínio, guarda-mão com encaixes, holográfica e freio de boca */
  fuzil(acc, det) {
    const A = novo(), p = new Pecas(14);
    p.add(perfil([[-.1, -.013], [.115, -.013], [.115, .022], [.11, .028, .115, .028], [-.095, .028], [-.1, .02, -.1, .028]], .0345, .004), MT.escuro);
    p.add(perfil([[-.102, -.012], [.112, -.012], [.114, -.066], [.108, -.072, .114, -.072], [.046, -.074], [.04, -.066, .04, -.074], [.038, -.042], [-.052, -.042], [-.086, -.034, -.07, -.042], [-.108, -.018, -.104, -.03]], .031, .0035), MT.metal);
    p.add(perfil([[.042, -.03], [.113, -.03], [.115, -.074], [.043, -.076]], .0345, .004), MT.metal);
    punho(p, MT.borr, -.026, -.038, .104, det); guarda(p, MT.metal, -.018, -.04, .06, .034);
    trilho(p, MT.escuro, -.098, .425, .028, det);
    // guarda-mão octogonal
    const oct = [[-.012, -.0275], [.012, -.0275], [.0225, -.017], [.0225, .015], [.013, .027], [-.013, .027], [-.0225, .015], [-.0225, -.017]], so = new T3.Shape(); oct.forEach((q, i) => i ? so.lineTo(q[0], q[1]) : so.moveTo(q[0], q[1]));
    p.add(new T3.ExtrudeGeometry(so, { depth: .302, bevelEnabled: true, bevelSize: .0012, bevelThickness: .002, bevelSegments: 1 }), MT.escuro, 0, 0, -.42);
    p.add(torno([[.108, .012], [.108, .0245], [.126, .0245], [.126, .012]], 12), MT.metal);
    for (let i = 0; i < (det ? 6 : 0); i++) { const f = .15 + i * .044; for (const s of [-1, 1]) { p.add(caixa(.0022, .0075, .03, .001), MT.preto, s * .0229, -.001, -f - .012); p.add(caixa(.0022, .0055, .03, .001), MT.preto, s * .0181, .0215, -f - .012, 0, 0, s * .73); } p.add(caixa(.0075, .0022, .03, .001), MT.preto, 0, -.0282, -f - .012); }
    for (const s of [-1, 1]) p.add(caixa(.0018, .0035, .27, .0006), acc, s * .0232, -.0105, -.27);
    // cano, bloco de gás e freio de boca
    p.add(torno([[.4, 0], [.4, .0088], [.452, .0088], [.454, .0072], [.545, .0072], [.545, .0098], [.55, .0112], [.606, .0112], [.61, .0098], [.61, .0055], [.6, .005], [.6, 0]]), MT.metal); p.add(torno([[.592, 0], [.6102, .0054]]), MT.preto);
    for (let i = 0; i < (det ? 3 : 0); i++) for (const s of [-1, 1]) p.add(caixa(.004, .0105, .0075, .001), MT.preto, s * .0098, 0, -(.562 + i * .0145));
    p.add(perfil([[.432, -.008], [.452, -.008], [.452, .019], [.447, .024], [.436, .024], [.432, .02]], .016, .002), MT.escuro);
    // miras de ferro rebatidas
    p.add(caixa(.018, .008, .032, .002), MT.poli, 0, .0405, .078); p.add(caixa(.018, .008, .03, .002), MT.poli, 0, .0405, -.402);
    // coronha
    p.add(torno([[-.25, 0], [-.25, .0145], [-.105, .0145], [-.105, .018], [-.095, .018], [-.095, 0]]), MT.escuro, 0, .004);
    p.add(perfil([[-.142, .021], [-.142, -.012], [-.155, -.022, -.142, -.022], [-.196, -.028], [-.23, -.074, -.212, -.034], [-.268, -.106, -.24, -.098], [-.292, -.108], [-.298, .016], [-.286, .024, -.298, .024], [-.15, .024]], .036, .007, [[[-.2, -.012], [-.268, -.012], [-.268, -.074], [-.244, -.072, -.256, -.08], [-.212, -.026, -.224, -.034]]]), MT.poli);
    p.add(perfil([[-.29, .022], [-.306, .021], [-.312, -.06, -.314, -.02], [-.303, -.112], [-.287, -.11]], .038, .005), MT.borr);
    // lado direito: janela, tampa, auxiliar de fechamento, retém e seletor
    p.add(caixa(.0025, .0135, .052, .0015), MT.preto, .0166, .0075, -.045); p.add(caixa(.002, .012, .05, .001), MT.metal, .0186, -.007, -.045, 0, 0, .35); p.add(pino(.006, .009), MT.escuro, .018, .012, .035);
    p.add(caixa(.004, .006, .012, .001), MT.escuro, .0168, -.03, -.035); p.add(pino(.0052, .036), MT.escuro, 0, -.0265, .034); p.add(caixa(.002, .0035, .013, .0008), MT.aco, -.0178, -.0265, .029); p.add(perfil([[.02, -.012], [.036, -.012], [.034, -.034], [.026, -.036], [.024, -.022]], .003, .0008), MT.escuro, -.017);
    if (det) { for (const [y, f] of [[-.02, .098], [-.019, -.083], [-.031, -.004], [-.031, .02]]) p.add(pino(.0032, .0325), MT.aco, 0, y, -f); }
    p.add(perfil([[-.088, .0275], [-.112, .0275], [-.114, .021], [-.104, .019], [-.088, .021]], .017, .002), MT.escuro); p.add(caixa(.036, .006, .009, .002), MT.escuro, 0, .024, .106);
    const y = holo(p, A.g, -.012, .0372, acc, det);
    p.grupo(A.g);
    parte(A, 'movel', q => { q.add(caixa(.0032, .0105, .042, .001), MT.aco, .0167, .008, -.047); q.add(pino(.003, .004), MT.escuro, .0175, .006, -.034); });
    parte(A, 'pente', q => {
      q.add(perfil([[.05, -.05], [.106, -.05], [.108, -.12, .106, -.085], [.133, -.222, .115, -.18], [.08, -.236], [.053, -.13, .06, -.19]], .0225, .0035), MT.poli);
      for (const s of [-1, 1]) for (let i = 0; i < (det ? 3 : 0); i++) q.add(perfil([[.062 + i * .0145, -.085], [.067 + i * .0145, -.085], [.069 + i * .0145, -.13, .067 + i * .0145, -.105], [.0885 + i * .0145, -.208, .076 + i * .0145, -.17], [.083 + i * .0145, -.209], [.064 + i * .0145, -.13, .071 + i * .0145, -.17]], .002, .0006), MT.borr, s * .0115);
      q.add(perfil([[.079, -.23], [.134, -.216], [.138, -.225], [.08, -.242]], .027, .003), acc); q.add(caixa(.012, .006, .04, .002), MT.latao, 0, -.0495, -.08);
    });
    return Object.assign(A, { tip: [.62, 0], mira: y, longe: .24, ejet: [.022, .01, -.045], maoE: [0, -.0285, -.29], pega: 'guarda', cano: .024, mao: [-.026, -.038], maoPente: [-.004, -.17, -.1] });
  },
  /* Rifle de precisão: ferrolho, chassi, cano pesado raiado e luneta grande */
  precisao(acc, det) {
    const A = novo(), p = new Pecas(14), CH = MT.areia;
    p.add(torno([[-.11, 0], [-.11, .0155], [-.105, .0175], [.15, .0175], [.152, .0155], [.17, .0155], [.17, 0]]), MT.escuro);
    p.add(torno([[.16, 0], [.16, .0148], [.22, .013], [.6, .0105], [.6, .0125], [.612, .0145], [.69, .0145], [.696, .0125], [.696, .006], [.685, .0055], [.685, 0]]), MT.metal); p.add(torno([[.67, 0], [.6962, .0059]]), MT.preto);
    for (let i = 0; i < (det ? 6 : 0); i++) { const a = i / 6 * PI * 2; p.add(caixa(.0035, .0028, .28, .001), MT.preto, Math.cos(a) * .0112, Math.sin(a) * .0112, -.41, .004 * Math.sin(a), -.004 * Math.cos(a), a - PI / 2); }
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) p.add(caixa(.007, .013, .012, .0015), MT.preto, s * .0118, .001, -(.627 + i * .021));
    // chassi
    p.add(perfil([[-.115, -.006], [.17, -.006], [.36, -.008], [.366, -.02, .37, -.01], [.35, -.036, .364, -.036], [.13, -.044], [.126, -.056], [.05, -.058], [.046, -.046], [-.06, -.046], [-.115, -.03]], .043, .008), CH);
    for (const s of [-1, 1]) for (let i = 0; i < (det ? 4 : 0); i++) p.add(caixa(.0025, .009, .032, .001), MT.preto, s * .0212, -.021, -(.19 + i * .043));
    punho(p, CH, -.032, -.04, .108, det); guarda(p, CH, -.02, -.044, .062, .034);
    p.add(perfil([[-.11, -.002], [-.118, -.034], [-.2, -.034], [-.25, -.062, -.23, -.036], [-.262, -.12, -.252, -.1], [-.34, -.126], [-.346, .0], [-.3, .006], [-.3, .0], [-.11, .0]], .036, .008, [[[-.19, -.012], [-.262, -.012], [-.262, -.05, -.264, -.03], [-.215, -.024, -.232, -.026]]]), CH);
    p.add(perfil([[-.165, .001], [-.168, .024], [-.18, .031, -.17, .031], [-.285, .031], [-.296, .022, -.296, .031], [-.296, .001]], .035, .009), MT.borr);
    p.add(perfil([[-.34, .004], [-.36, .003], [-.367, -.06, -.369, -.03], [-.356, -.13], [-.336, -.128]], .038, .006), MT.borr);
    p.add(caixa(.0445, .0032, .11, .001), acc, 0, -.0135, -.265); p.add(caixa(.003, .014, .07, .0015), MT.preto, .0163, .006, -.06);
    trilho(p, MT.escuro, -.095, .15, .017, det);
    // bipé recolhido
    p.add(caixa(.034, .012, .026, .003), MT.escuro, 0, -.042, -.335); for (const s of [-1, 1]) { p.add(membro([s * .019, -.05, -.335], [s * .021, -.046, -.2], .005, .004), MT.escuro); p.add(membro([s * .021, -.046, -.21], [s * .021, -.0455, -.185], .0065), MT.borr); }
    // luneta
    const Y = .066; p.add(torno([[-.15, .001], [-.15, .0195], [-.146, .0215], [-.112, .0215], [-.108, .0195], [-.09, .0165], [-.07, .0152], [.0, .0152], [.001, .0185], [.04, .0185], [.041, .0152], [.1, .0152], [.14, .0235], [.146, .026], [.218, .026], [.222, .0245], [.222, .0225], [.2, .0215], [.2, .001]], det ? 28 : 12), MT.escuro, 0, Y);
    p.add(torno([[.19, 0], [.2, .0214]], 24), MT.vidro, 0, Y); { const o = new T3.CircleGeometry(.0172, 22); p.add(o, MT.vidro, 0, Y, .1503); }
    for (const [x, y, rz] of [[0, Y + .024, 0], [.024, Y, -PI / 2]]) { const c = new T3.CylinderGeometry(.0108, .0115, .017, 20); p.add(c, MT.escuro, x, y, -.02, 0, 0, rz); for (let i = 0; i < (det ? 14 : 0); i++) { const a = i / 14 * PI * 2; if (!rz) p.add(caixa(.0016, .012, .0016, .0004), MT.metal, x + Math.cos(a) * .0112, y + .001, -.02 + Math.sin(a) * .0112); else p.add(caixa(.012, .0016, .0016, .0004), MT.metal, x + .001, y + Math.cos(a) * .0112, -.02 + Math.sin(a) * .0112); } }
    p.add(torno([[-.142, .0216], [-.141, .0226], [-.12, .0226], [-.119, .0216]], 24), acc, 0, Y);
    for (const f of [-.055, .075]) { p.add(torno([[f, .015], [f, .0192], [f + .018, .0192], [f + .018, .015]], 20), MT.metal, 0, Y); p.add(perfil([[f, .023], [f + .018, .023], [f + .018, Y - .012], [f, Y - .012]], .018, .002), MT.metal); if (det) { parafuso(p, .0195, Y, f + .005, .002); parafuso(p, .0195, Y, f + .013, .002); } }
    p.grupo(A.g);
    parte(A, 'movel', q => { q.add(torno([[-.135, 0], [-.135, .008], [-.128, .012], [-.108, .012], [-.108, .0095], [-.02, .0095], [-.02, 0]]), MT.aco, 0, .002); q.add(membro([.008, -.002, .068], [.052, -.026, .074], .0042, .0036), MT.aco); q.add(new T3.SphereGeometry(.0105, 14, 10), MT.borr, .056, -.0285, .0745); });
    parte(A, 'pente', q => { q.add(perfil([[.054, -.05], [.12, -.05], [.121, -.108], [.056, -.114]], .025, .003), MT.escuro); q.add(perfil([[.053, -.108], [.122, -.102], [.123, -.112], [.054, -.119]], .029, .003), acc); });
    return Object.assign(A, { tip: [.71, 0], mira: Y, longe: .36, ejet: [.022, .01, -.06], maoE: [0, -.036, -.24], pega: 'guarda', cano: .026, mao: [-.032, -.04], maoPente: [-.004, -.12, -.09] });
  },
};
Object.assign(MODELOS, window.LinhaArsenal(T3, V, { MT, trilho, punho, guarda, holo, parafuso, pino, cil, novo, parte, base: MODELOS }));   // as outras armas da loja (arsenal.js)
/* cor: cor do agente; det: detalhes finos (primeira pessoa e loja) */
function arma(k, cor, det = true) { return MODELOS[k](acento(cor), det && V.alta || det === 2); }

/* ---------- Mãos ---------- */
const dedo = (p, m, pts, r) => { for (let i = 0; i + 1 < pts.length; i++) p.add(membro(pts[i], pts[i + 1], r * (1 - i * .07), r * (1 - (i + 1) * .07)), m); };
function braco(p, a, b, cor) {
  const A = new T3.Vector3(...a), B = new T3.Vector3(...b), P = t => A.clone().lerp(B, t).toArray(), M = manga(cor);
  p.add(membro(P(-.02), P(.16), .027, .031), MT.luva); p.add(membro(P(.12), P(.17), .0345, .0345), MT.couro);
  p.add(membro(P(.2), P(.55), .037, .047), M); p.add(membro(P(.5), P(1.05), .047, .058), M);
  for (const t of [.27, .36, .47]) p.add(membro(P(t), P(t + .035), .0415 + t * .018, .0425 + t * .018), M);   // dobras do tecido
}
/* mão direita no punho (origem: topo do punho da arma) */
function maoDireita(cor, f, y) {
  const p = new Pecas(9), z = -f, G = MT.luva;
  p.add(caixa(.024, .078, .056, .012), G, .02, y - .04, z + .032, -.24, .12, .04); p.add(caixa(.05, .07, .026, .012), G, .002, y - .036, z + .054, -.24); p.add(caixa(.011, .034, .04, .005), MT.couro, .0315, y - .024, z + .026, -.24, .12, .04);
  for (let i = 0; i < 3; i++) { const h = y - .034 - i * .0215, a = z + .008 + i * .0065; dedo(p, G, [[.026, h, a + .018], [.0235, h - .001, a - .017], [-.004, h - .002, a - .0275], [-.0235, h - .002, a - .008]], .0106); p.add(caixa(.01, .013, .016, .004), MT.couro, .034, h, a + .013); }
  dedo(p, G, [[.026, y - .012, z + .02], [.0245, y - .009, z - .022], [.014, y - .017, z - .05]], .0098);              // indicador na guarda
  dedo(p, G, [[-.004, y - .008, z + .05], [-.022, y - .006, z + .03], [-.0235, y - .011, z - .006]], .0112);           // polegar
  braco(p, [.012, y - .062, z + .075], [.105, y - .235, z + .37], cor); return p.grupo();
}
/* mão esquerda; origem no ponto de pega */
function maoEsquerda(cor, pega, r) {
  const p = new Pecas(9), G = MT.luva;
  if (pega === 'pistola') {
    p.add(caixa(.026, .07, .056, .012), G, -.026, -.006, .02, -.2, -.1); for (let i = 0; i < 4; i++) { const h = .015 - i * .0205; dedo(p, G, [[-.03, h, -.002 + i * .005], [-.014, h - .002, -.034 + i * .006], [.016, h - .003, -.034 + i * .006], [.034, h - .003, -.012 + i * .006]], .0104); }
    dedo(p, G, [[-.029, .02, .028], [-.028, .034, .0], [-.0235, .034, -.03]], .011); braco(p, [-.03, -.03, .05], [-.17, -.2, .33], cor);
  } else if (pega === 'vertical') {
    p.add(caixa(.026, .078, .054, .012), G, -.026, -.004, .012, 0, -.1); for (let i = 0; i < 4; i++) { const h = .024 - i * .021; dedo(p, G, [[-.028, h, -.01], [-.014, h, -.03], [.015, h - .001, -.03], [.0255, h - .001, -.004], [.014, h - .001, .018]], .0104); }
    dedo(p, G, [[-.024, .03, .026], [-.004, .03, .032], [.021, .028, .018]], .011); braco(p, [-.03, -.028, .036], [-.2, -.2, .33], cor);
  } else {   // palma por baixo, dedos subindo pelo lado direito
    p.add(caixa(.058, .024, .085, .011), G, -.004, -.017, .002, 0, .1, -.12); p.add(caixa(.022, .034, .075, .01), G, -r - .009, .0, .008, 0, .06, .1); p.add(caixa(.036, .009, .05, .004), MT.couro, -.008, -.0295, .002, 0, .1, -.12);
    for (let i = 0; i < 4; i++) { const z = -.034 + i * .0212; dedo(p, G, [[-.004, -.0145, z], [r * .8, -.0125, z - .002], [r + .0095, .006, z - .003], [r + .005, .025, z - .002]], .0104); }
    dedo(p, G, [[-r - .009, .01, .02], [-r - .0085, .023, -.012], [-r - .003, .03, -.04]], .0112); braco(p, [-.022, -.024, .046], [-.2, -.2, .36], cor);
  }
  return p.grupo();
}
/* Arma em primeira pessoa com as duas mãos */
function primeiraPessoa(k, cor) {
  const A = arma(k, cor, 2); if (A.g.userData.ret) A.partes.ret = A.g.userData.ret;
  const [f, y] = A.mao;   // topo do punho: [frente, altura]
  const d = maoDireita(cor, f, y); A.g.add(d); A.partes.maoD = d;
  const e = maoEsquerda(cor, A.pega, A.cano); e.position.set(...A.maoE); e.userData.casa = e.position.clone(); A.g.add(e); A.partes.maoEsq = e;
  return A;
}

/* ---------- Soldado ---------- */
const CARA = { brasa: ['#d9a27c', '#3a2a20'], nevoa: ['#b98a68', '#1c1a24'], faro: ['#8a5a3c', '#14110f'], muralha: ['#e2b48e', '#5a4030'], faisca: ['#c48e62', '#2a1c14'], saci: ['#6b4530', '#17110e'] };
const pano = fixo(material({ tex: 'tecido', vertexColors: true, rough: 1, env: .5, relevo: .6 })), duro = fixo(material({ tex: 'polimero', vertexColors: true, rough: .8, metal: 0, env: .7, relevo: .3 })), pele = fixo(material({ color: '#ffffff', vertexColors: true, rough: .62, env: .5 })), visor = fixo(material({ color: '#0b1a24', rough: .08, metal: .9, env: 1.8 }));
const luzes = [0, 1].map(t => fixo(new T3.MeshBasicMaterial({ color: new T3.Color(t ? '#ff3350' : '#2fe0ff').multiplyScalar(V.alta ? 1.7 : 1) })));
const prontos = {};
/* Retorna { g, torso, cabeca, pernas:[{coxa, canela}], arma (grupo onde a arma entra) } */
function soldado(id, cor, time) {
  const chave = id + time; let M = prontos[chave];
  if (!M) {   // as malhas são montadas uma vez por agente e time e depois reaproveitadas
    const c = V.natural(cor, .78, .5), cEsc = V.natural(cor, .55, .3), base = new T3.Color('#4a4e55').lerp(cEsc, .35), esc = '#26292f', cinto = '#1b1d21', luz = luzes[time], [tomPele, cabelo] = CARA[id] || CARA.brasa;
    const T = (p, g, m, k, ...r) => p.add(g, m, r[0] || 0, r[1] || 0, r[2] || 0, r[3] || 0, r[4] || 0, r[5] || 0, r[6] || 1, r[7] || r[6] || 1, r[8] || r[6] || 1, k);
    const tor = new Pecas(4);
    T(tor, membro([0, .0, .0], [0, .16, .0], .15, .155), pano, base, 0, .06, 0, 0, 0, 0, 1.08, 1, .8);                         // cintura
    T(tor, membro([0, 0, 0], [0, .24, 0], .165, .185), pano, base, 0, .25, .005, 0, 0, 0, 1.12, 1, .74);                       // tronco
    T(tor, caixa(.35, .36, .085, .03), duro, c, 0, .36, -.105, .05); T(tor, caixa(.35, .38, .08, .03), duro, c, 0, .36, .115, -.03);   // placas do colete
    for (const s of [-1, 1]) { T(tor, caixa(.07, .05, .25, .02), duro, esc, s * .115, .545, .005); T(tor, caixa(.05, .15, .2, .015), duro, esc, s * .185, .25, .005); }
    for (let i = -1; i <= 1; i++) { T(tor, caixa(.082, .12, .045, .012), pano, cEsc, i * .092, .23, -.162, .04); T(tor, caixa(.07, .02, .05, .006), duro, esc, i * .092, .285, -.163, .04); }
    T(tor, caixa(.13, .07, .035, .01), pano, cEsc, -.075, .43, -.158, .05); T(tor, caixa(.03, .06, .03, .006), duro, cinto, .11, .47, -.155); T(tor, membro([.11, .5, -.155], [.125, .62, -.14], .004), duro, cinto);
    T(tor, caixa(.27, .31, .13, .035), pano, cEsc, 0, .36, .205); T(tor, caixa(.2, .13, .06, .02), pano, base, 0, .29, .285); T(tor, caixa(.29, .02, .135, .008), duro, esc, 0, .44, .206);
    T(tor, caixa(.03, .15, .012, .005), luz, null, -.07, .4, .276); T(tor, caixa(.1, .022, .014, .005), luz, null, .085, .455, -.15, .05);      // luzes do time
    T(tor, membro([-.13, 0, 0], [.13, 0, 0], .055), duro, cinto, 0, .06, 0, 0, 0, 0, 1, 1, 2.2); for (const s of [-1, 1]) T(tor, caixa(.05, .1, .1, .014), pano, cEsc, s * .19, .03, .03);
    T(tor, membro([0, .52, .01], [0, .66, -.005], .066, .056), pele, tomPele);
    // braços segurando a arma (ombro → cotovelo → mão)
    const longa = new Pecas(4), curta = new Pecas(4), br = (q, s, ot, m, om) => { T(q, membro(om, ot, .066, .05), pano, base); T(q, membro(ot, m, .05, .036), pano, base); T(q, caixa(.115, .1, .13, .04), duro, c, om[0] + s * .02, om[1] + .005, om[2], 0, 0, -s * .35); T(q, membro(ot, [ot[0], ot[1] - .012, ot[2]], .058), duro, esc); T(q, caixa(.066, .07, .085, .022), duro, '#1d1f23', ...m); const a = new T3.Vector3(...om).lerp(new T3.Vector3(...ot), .55).toArray(); T(q, caixa(.02, .05, .06, .008), luz, null, a[0] + s * .058, a[1], a[2]); };
    br(longa, 1, [.31, .27, -.04], [.168, .33, -.215], [.23, .5, .0]); br(longa, -1, [-.2, .22, -.24], [.125, .345, -.47], [-.23, .5, -.01]);
    br(curta, 1, [.255, .29, -.2], [.075, .375, -.42], [.23, .5, .0]); br(curta, -1, [-.215, .27, -.2], [.025, .365, -.43], [-.23, .5, -.01]);
    const cab = new Pecas(5);
    T(cab, new T3.SphereGeometry(.104, 18, 14), pele, tomPele, 0, .01, -.005, 0, 0, 0, .92, 1.16, 1.04); T(cab, caixa(.085, .06, .07, .028), pele, tomPele, 0, -.075, -.055); T(cab, caixa(.024, .04, .03, .01), pele, tomPele, 0, -.018, -.112);
    for (const s of [-1, 1]) T(cab, caixa(.018, .05, .032, .008), pele, tomPele, s * .098, -.015, .01);
    T(cab, new T3.SphereGeometry(.129, V.alta ? 22 : 12, 12, 0, PI * 2, 0, PI * .56), duro, c, 0, .032, .012, -.12, 0, 0, .96, 1.02, 1.12); T(cab, torno([[-.008, .118], [-.008, .131], [.008, .131], [.008, .118]], 20), duro, esc, 0, .02, .012, PI / 2 - .12, 0, 0, .97, 1.13, 1);
    for (const s of [-1, 1]) { T(cab, caixa(.035, .075, .06, .018), duro, esc, s * .118, -.012, .015); T(cab, caixa(.012, .02, .09, .004), duro, cinto, s * .125, .055, 0); T(cab, membro([s * .1, -.05, .0], [s * .035, -.115, -.07], .007), duro, cinto); }
    T(cab, caixa(.186, .062, .05, .022), duro, cinto, 0, .018, -.098); T(cab, caixa(.166, .044, .05, .02), visor, null, 0, .018, -.107); T(cab, caixa(.16, .006, .012, .003), luz, null, 0, .052, -.124);
    T(cab, caixa(.04, .035, .03, .008), duro, esc, 0, .1, -.125); T(cab, membro([.105, -.03, .0], [.045, -.075, -.115], .0045), duro, cinto);
    if (id === 'nevoa' || id === 'faisca') T(cab, membro([0, -.02, .1], [0, -.17, .13], .035, .02), pano, cabelo); else if (id === 'muralha') T(cab, caixa(.1, .05, .06, .024), pano, cabelo, 0, -.09, -.06); else if (id === 'faro') T(cab, caixa(.17, .085, .14, .035), pano, cEsc, 0, -.085, -.03); else if (id === 'saci') T(cab, membro([0, .13, .05], [0, .17, .24], .075, .018), pano, c);   // ponta do gorro
    const coxa = new Pecas(4), can = new Pecas(4);
    T(coxa, membro([0, -.01, 0], [0, -.38, -.012], .095, .066), pano, base); T(coxa, caixa(.045, .13, .1, .014), pano, cEsc, .082, -.19, .0); T(coxa, caixa(.12, .02, .13, .008), duro, cinto, .012, -.12, 0);
    T(can, membro([0, 0, 0], [0, -.31, .015], .066, .048), pano, base); T(can, caixa(.105, .115, .05, .024), duro, c, 0, .0, -.058); T(can, caixa(.12, .018, .12, .006), duro, cinto, 0, -.055, 0);
    T(can, membro([0, -.24, .014], [0, -.36, .01], .06, .058), duro, '#2b2622'); T(can, caixa(.105, .075, .26, .034), duro, '#2b2622', 0, -.375, -.045); T(can, caixa(.112, .026, .272, .01), duro, '#121212', 0, -.412, -.045);
    M = prontos[chave] = { tor: tor.grupo(), longa: longa.grupo(), curta: curta.grupo(), cab: cab.grupo(), coxa: coxa.grupo(), can: can.grupo() };
    for (const k in M) M[k].traverse(o => { if (o.geometry) o.geometry.userData.isShared = true; });
  }
  const g = new T3.Group(), torso = new T3.Group(), cabeca = new T3.Group(), pernas = [];
  torso.position.y = .84; const longa = M.longa.clone(), curta = M.curta.clone(); torso.add(M.tor.clone(), longa, curta); cabeca.position.set(0, .765, -.01); cabeca.add(M.cab.clone()); torso.add(cabeca); g.add(torso);
  for (const s of [-1, 1]) { const q = new T3.Group(), n = new T3.Group(); q.position.set(s * .1, .86, 0); const a = M.coxa.clone(); a.scale.x = s; a.scale.z = 1.14; a.scale.x *= 1.14; q.add(a); n.scale.set(1.12, 1, 1.12); n.position.set(0, -.4, -.012); n.add(M.can.clone()); q.add(n); g.add(q); pernas.push({ coxa: q, canela: n }); }
  const mao = new T3.Group(); mao.scale.setScalar(1.12); torso.add(mao);
  // a pistola é segurada à frente com as duas mãos juntas; as outras, com a mão esquerda no guarda-mão
  const pose = pistola => { longa.visible = !pistola; curta.visible = pistola; mao.userData.z = pistola ? -.415 : -.2; mao.position.set(pistola ? .055 : .15, pistola ? .445 : .395, mao.userData.z); };
  pose(false); return { g, torso, cabeca, pernas, mao, pose };
}
const armasProntas = {};
function armaSoldado(k, cor) {
  const c = k + cor; if (!armasProntas[c]) { const A = arma(k, cor, false); A.g.traverse(o => { if (o.geometry) o.geometry.userData.isShared = true; }); armasProntas[c] = A; }
  return { g: armasProntas[c].g.clone(), tip: armasProntas[c].tip };
}

/* ---------- Foto da arma para a loja e o placar de munição ---------- */
function retrato(renderer, k, cor, env) {
  const w = 420, h = 150, A = arma(k, cor, 2), s = new T3.Scene(); s.environment = env || null; s.add(A.g, new T3.HemisphereLight(0xffffff, 0x556070, 1.1));
  const l = new T3.DirectionalLight(0xffffff, 2.4); l.position.set(2, 3, -1); s.add(l); const l2 = new T3.DirectionalLight(0xa8d0ff, 1.2); l2.position.set(1, -.4, 2); s.add(l2);
  const b = new T3.Box3().setFromObject(A.g), c = b.getCenter(new T3.Vector3()), t = b.getSize(new T3.Vector3()), m = Math.max(t.z / w, t.y / h, .00095) * 1.06, cam = new T3.OrthographicCamera(-w * m / 2, w * m / 2, h * m / 2, -h * m / 2, .01, 5);
  cam.position.set(2, c.y + .16, c.z); cam.lookAt(0, c.y, c.z);
  const rt = new T3.WebGLRenderTarget(w * 2, h * 2); rt.texture.encoding = T3.sRGBEncoding; const px = new Uint8Array(w * h * 16), ant = renderer.toneMapping, cor0 = new T3.Color(), a0 = renderer.getClearAlpha(); renderer.getClearColor(cor0);
  renderer.toneMapping = T3.ACESFilmicToneMapping; renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(s, cam); renderer.readRenderTargetPixels(rt, 0, 0, w * 2, h * 2, px);
  renderer.setRenderTarget(null); renderer.toneMapping = ant; renderer.setClearColor(cor0, a0); rt.dispose(); A.g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  const mk = (a, d) => { const e = document.createElement('canvas'); e.width = a; e.height = d; return e; }, g = mk(w * 2, h * 2), x = g.getContext('2d'), im = x.createImageData(w * 2, h * 2);
  for (let y = 0; y < h * 2; y++) im.data.set(px.subarray((h * 2 - 1 - y) * w * 8, (h * 2 - y) * w * 8), y * w * 8);
  x.putImageData(im, 0, 0); const f = mk(w, h), z = f.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(g, 0, 0, w, h); return f.toDataURL();
}
return { arma, primeiraPessoa, soldado, armaSoldado, retrato, MT };
};
