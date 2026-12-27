/* Linha de Fogo: modelos das demais armas da loja (os cinco primeiros ficam em armas.js).
   Mesmas medidas e eixos de armas.js. LinhaArsenal(THREE, V, K) com K = peças e materiais de armas.js;
   K.base = modelos de armas.js, reaproveitados pelas variações. */
window.LinhaArsenal = function (T3, V, K) {
'use strict';
const { perfil, caixa, torno, membro, Pecas } = V, { MT, trilho, punho, guarda, holo, parafuso, pino, cil, novo, parte, base } = K, PI = Math.PI;

const disco = (r, L, seg) => { const g = new T3.CylinderGeometry(r, r, L, seg); g.rotateZ(PI / 2); return g; };   // eixo de lado a lado
const boca = (p, f, r, y = 0) => p.add(torno([[f - .02, 0], [f + .0004, r]]), MT.preto, 0, y);
/* luneta: Y = altura do eixo, f0..f1 = comprimento, e = grossura */
function luneta(p, Y, f0, f1, e, acc, det) {
  const L = f1 - f0, a = f0 + L * .2, b = f0 + L * .66;
  p.add(torno([[f0, .001], [f0, .018 * e], [f0 + .004, .0198 * e], [a - .012, .0198 * e], [a, .0145 * e], [b, .0145 * e], [f1 - .06, .0215 * e], [f1 - .004, .0225 * e], [f1, .021 * e], [f1, .0195 * e], [f1 - .016, .0185 * e], [f1 - .016, .001]], det ? 26 : 12), MT.escuro, 0, Y);
  p.add(torno([[f1 - .024, 0], [f1 - .016, .0184 * e]], 22), MT.vidro, 0, Y); p.add(new T3.CircleGeometry(.0158 * e, 20), MT.vidro, 0, Y, -f0 + .0004);
  p.add(torno([[f0 + .006, .0199 * e], [f0 + .007, .0209 * e], [f0 + .02, .0209 * e], [f0 + .021, .0199 * e]], 22), acc, 0, Y);
  const m = (a + b) / 2; for (const [x, y, rz] of [[0, Y + .02 * e, 0], [.02 * e, Y, -PI / 2]]) p.add(new T3.CylinderGeometry(.0095, .0102, .015, det ? 18 : 8), MT.metal, x, y, -m, 0, 0, rz);
  return [a + .006, b - .022];
}
/* argolas que prendem a luneta ao trilho */
function argolas(p, Y, fs, y0, e, det) {
  for (const f of fs) { p.add(torno([[f, .0144 * e], [f, .0184 * e], [f + .016, .0184 * e], [f + .016, .0144 * e]], 18), MT.metal, 0, Y); p.add(perfil([[f, y0], [f + .016, y0], [f + .016, Y - .011], [f, Y - .011]], .017, .002), MT.metal); if (det) parafuso(p, .0188 * e, Y, f + .008, .0022); }
}
function bipe(p, f, y) {
  p.add(caixa(.034, .012, .026, .003), MT.escuro, 0, y, -f); for (const s of [-1, 1]) { p.add(membro([s * .019, y - .008, -f], [s * .021, y - .004, -f + .135], .005, .004), MT.escuro); p.add(membro([s * .021, y - .004, -f + .125], [s * .021, y - .0035, -f + .15], .0065), MT.borr); }
}

return {
  /* Pistola automática: a de serviço com pente longo, compensador e punho estendido */
  automatica(acc, det) {
    const A = base.pistola(acc, det), p = new Pecas(14), q = new Pecas(14);
    p.add(perfil([[.121, -.01], [.166, -.01], [.17, -.004], [.17, .018], [.164, .0235], [.121, .0235]], .0265, .003), MT.escuro);
    for (let i = 0; i < 3; i++) p.add(caixa(.015, .003, .007, .001), MT.preto, 0, .0232, -(.132 + i * .012)); for (const s of [-1, 1]) p.add(caixa(.002, .008, .026, .001), acc, s * .0132, .006, -.145);
    p.add(torno([[.16, 0], [.1704, .0058]]), MT.preto, 0, .008); p.grupo(A.g);
    q.add(perfil([[-.05, -.112], [-.016, -.118], [-.043, -.205], [-.08, -.196]], .019, .002), MT.aco); q.add(perfil([[-.076, -.192], [-.04, -.201], [-.043, -.211], [-.083, -.202]], .025, .003), acc);
    for (let i = 0; i < (det ? 4 : 0); i++) q.add(caixa(.0196, .0022, .02, .0006), MT.escuro, 0, -.142 - i * .013, .043 + i * .0041, -.25); q.grupo(A.partes.pente);
    return Object.assign(A, { tip: [.178, .008] });
  },
  /* Revólver de cano longo: aço polido, cabo de madeira e tambor de seis tiros */
  revolver(acc, det) {
    const A = novo(), p = new Pecas(14), y = .008;
    p.add(perfil([[-.05, -.012], [-.046, .012], [-.03, .0245, -.044, .0245], [.062, .0245], [.068, .018, .068, .0245], [.068, -.03], [.06, -.036, .068, -.036], [-.03, -.036], [-.05, -.026, -.046, -.036]], .0205, .003, [[[.002, -.0285], [.002, .0155], [.051, .0155], [.051, -.0285]]]), MT.aco);
    p.add(torno([[.05, 0], [.05, .0085], [.205, .0085], [.207, .0075], [.207, .0055], [.198, .005], [.198, 0]]), MT.aco, 0, y); boca(p, .2068, .0054, y);
    p.add(perfil([[.064, .004], [.2, .004], [.2, -.008], [.192, -.014, .2, -.014], [.064, -.014]], .0155, .004), MT.aco); p.add(perfil([[.055, .013], [.204, .013], [.204, .0235], [.055, .0245]], .0085, .001), MT.aco);
    for (let i = 0; i < (det ? 5 : 0); i++) p.add(caixa(.0092, .004, .012, .001), MT.preto, 0, .0185, -(.09 + i * .021));
    p.add(perfil([[.174, .023], [.198, .023], [.197, .035], [.19, .035]], .0035, .0006), MT.escuro); p.add(caixa(.0037, .005, .003, .0004), acc, 0, .0315, -.1935, -.4); for (const s of [-1, 1]) p.add(caixa(.0052, .0085, .009, .001), MT.escuro, s * .0055, .0285, .03);
    p.add(perfil([[-.038, .006], [-.05, .026], [-.066, .033, -.056, .034], [-.064, .027], [-.056, .018, -.056, .024], [-.052, .0]], .0075, .0015), MT.escuro);
    punho(p, MT.mad, .002, -.022, .104, false); for (const s of [-1, 1]) { p.add(pino(.0065, .0015), acc, s * .0148, -.05, .026); if (det) parafuso(p, s * .0148, -.092, -.045, .003); }
    guarda(p, MT.aco, .008, -.034, .052, .032); if (det) { parafuso(p, .0104, -.018, -.022); parafuso(p, .0104, -.031, .03); }
    p.grupo(A.g);
    const t = parte(A, 'tambor', q => {
      q.add(torno([[.004, 0], [.004, .0175], [.007, .0195], [.044, .0195], [.049, .0175], [.049, 0]], det ? 30 : 12), MT.aco);
      for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, b = a + PI / 6; q.add(caixa(.0065, .003, .026, .0014), MT.preto, Math.sin(b) * .0192, Math.cos(b) * .0192, -.034, 0, 0, -b); q.add(cil(.0052, .002, 10), MT.latao, Math.sin(a) * .0125, Math.cos(a) * .0125, -.0036); }
    });
    t.position.y = t.userData.y = -.0065;
    return Object.assign(A, { tip: [.215, y], mira: .0345, longe: .37, maoE: [-.004, -.05, -.006], pega: 'pistola', cano: .02, mao: [.002, -.022] });
  },
  /* Submetralhadora compacta: caixa de aço, pente dentro do punho e coronha dobrada */
  compacta(acc, det) {
    const A = novo(), p = new Pecas(14);
    p.add(perfil([[-.12, -.024], [.16, -.024], [.165, -.018], [.165, .018], [.158, .025, .165, .025], [-.112, .025], [-.12, .017, -.12, .025]], .041, .004), MT.metal);
    p.add(perfil([[.075, -.02], [.158, -.02], [.158, -.036], [.15, -.042, .158, -.042], [.082, -.042], [.075, -.036, .075, -.042]], .044, .006), MT.poli);
    for (const s of [-1, 1]) for (let i = 0; i < (det ? 5 : 0); i++) p.add(caixa(.002, .012, .004, .0008), MT.preto, s * .0222, -.03, -(.09 + i * .0135));
    punho(p, MT.poli, .008, -.022, .1, det); guarda(p, MT.metal, .014, -.022, .056, .034);
    p.add(torno([[.16, 0], [.16, .015], [.172, .0165], [.184, .015], [.184, .009], [.225, .009], [.227, .0078], [.227, .006], [.22, 0]]), MT.escuro); boca(p, .2268, .0058);
    for (const s of [-1, 1]) p.add(caixa(.0022, .004, .2, .0008), acc, s * .0208, .013, -.03);
    p.add(caixa(.003, .012, .04, .001), MT.preto, .0205, .005, -.05); p.add(caixa(.012, .003, .15, .001), MT.preto, 0, .0252, -.05);
    // coronha de arame dobrada por baixo da traseira
    for (const s of [-1, 1]) p.add(membro([s * .017, .008, .115], [s * .017, .002, .235], .004), MT.escuro); p.add(membro([-.017, .002, .235], [.017, .002, .235], .004), MT.escuro); p.add(perfil([[-.228, .02], [-.242, .02], [-.242, -.055], [-.228, -.055]], .03, .005), MT.borr);
    p.add(perfil([[.13, .024], [.15, .024], [.147, .046], [.134, .046]], .0035, .0008), MT.escuro); for (const s of [-1, 1]) { p.add(perfil([[.126, .024], [.154, .024], [.15, .044], [.131, .044]], .003, .001), MT.escuro, s * .0095); p.add(caixa(.006, .016, .012, .0015), MT.escuro, s * .0068, .033, .1); }
    if (det) { parafuso(p, .0206, -.012, .13); parafuso(p, .0206, -.012, -.095); }
    p.grupo(A.g);
    parte(A, 'movel', q => { q.add(caixa(.0035, .009, .032, .001), MT.aco, .0206, .005, -.05); q.add(pino(.006, .012), MT.escuro, 0, .031, -.09); q.add(caixa(.013, .009, .011, .002), MT.escuro, 0, .031, -.09); });
    parte(A, 'pente', q => { q.add(perfil([[-.018, -.03], [.004, -.03], [-.04, -.22], [-.068, -.212]], .02, .002), MT.escuro); q.add(perfil([[-.065, -.206], [-.036, -.214], [-.038, -.224], [-.07, -.215]], .025, .003), acc); });
    return Object.assign(A, { tip: [.235, 0], mira: .043, longe: .3, maoE: [0, -.042, -.118], pega: 'guarda', cano: .024, mao: [.008, -.022], maoPente: [-.004, -.16, .035], vm: [.095, -.115, -.31] });
  },
  /* Submetralhadora de tambor: aletas no cano, madeira escura e disco de 50 tiros */
  tambor(acc, det) {
    const A = novo(), p = new Pecas(14);
    p.add(perfil([[-.13, -.02], [-.1, -.036, -.12, -.036], [.13, -.036], [.13, .018], [.124, .024, .13, .024], [-.11, .024], [-.13, .01, -.13, .024]], .038, .005), MT.metal);
    const al = [[.12, 0], [.12, .017]]; for (let i = 0; i < (det ? 13 : 5); i++) { const d = det ? .0125 : .032, f = .132 + i * d; al.push([f, .017], [f + d * .1, .0105], [f + d * .5, .0105], [f + d * .6, .017]); }
    al.push([.305, .0098], [.41, .0092], [.41, .0135], [.414, .0145], [.46, .0145], [.464, .013], [.464, .006], [.455, 0]); p.add(torno(al, det ? 22 : 10), MT.escuro); boca(p, .4638, .0059);
    for (const s of [-1, 1]) for (let i = 0; i < (det ? 3 : 0); i++) p.add(caixa(.003, .008, .006, .001), MT.preto, s * .0135, .004, -(.425 + i * .012));
    // telha de madeira na frente
    p.add(perfil([[.135, -.016], [.33, -.014], [.336, -.022, .338, -.014], [.33, -.04], [.15, -.046], [.135, -.04]], .036, .011), MT.mad);
    punho(p, MT.mad, -.03, -.034, .1, false); guarda(p, MT.metal, -.02, -.035, .06, .034);
    p.add(perfil([[-.115, .008], [-.115, -.03], [-.16, -.036], [-.2, -.05, -.18, -.04], [-.35, -.115], [-.356, -.008], [-.2, .002, -.29, .004]], .034, .012), MT.mad); p.add(perfil([[-.349, -.115], [-.36, -.116], [-.366, -.007], [-.353, -.006]], .035, .004), MT.metal);
    p.add(caixa(.0025, .013, .05, .001), MT.preto, .0188, .006, -.055); for (const s of [-1, 1]) p.add(caixa(.0022, .003, .2, .0006), acc, s * .0192, -.0255, .005);
    p.add(perfil([[.418, .012], [.436, .012], [.432, .044], [.424, .044]], .0038, .0008), MT.escuro); p.add(perfil([[-.09, .022], [-.06, .022], [-.066, .046], [-.08, .046]], .022, .002, [[[-.082, .032], [-.068, .032], [-.07, .041], [-.079, .041]]]), MT.escuro);
    if (det) { parafuso(p, .0192, -.012, .1); parafuso(p, .0192, -.012, -.1); }
    p.grupo(A.g);
    parte(A, 'movel', q => { q.add(caixa(.003, .01, .04, .001), MT.aco, .0186, .006, -.055); q.add(caixa(.01, .012, .014, .003), MT.aco, 0, .03, -.085); });
    parte(A, 'pente', q => {
      const n = det ? 40 : 16, Y = -.086, z = -.085; q.add(caixa(.03, .03, .05, .003), MT.metal, 0, -.038, z);
      q.add(disco(.06, .038, n), MT.escuro, 0, Y, z); q.add(disco(.056, .043, n), MT.metal, 0, Y, z); q.add(disco(.034, .046, n), MT.escuro, 0, Y, z); q.add(disco(.013, .05, 16), acc, 0, Y, z);
      for (let i = 0; i < (det ? 8 : 0); i++) { const a = i / 8 * PI * 2; q.add(caixa(.0445, .004, .014, .0012), MT.escuro, 0, Y + Math.sin(a) * .045, z + Math.cos(a) * .045, -a); }
    });
    return Object.assign(A, { tip: [.475, 0], mira: .0425, longe: .3, maoE: [0, -.042, -.255], pega: 'guarda', cano: .02, mao: [-.03, -.034], maoPente: [-.006, -.13, -.085] });
  },
  /* Espingarda de cano duplo: abre no meio para recarregar */
  dupla(acc, det) {
    const A = novo(), p = new Pecas(14), H = [.075, -.022];   // dobradiça [frente, altura]
    p.add(perfil([[-.075, -.03], [-.055, -.046, -.07, -.046], [.07, -.046], [.085, -.034, .085, -.046], [.085, -.022], [.012, -.022], [.012, .016], [-.04, .019], [-.075, -.004, -.07, .018]], .044, .007), MT.aco);
    p.add(perfil([[-.05, .017], [-.02, .018], [-.026, .025], [-.05, .024]], .008, .002), MT.escuro);
    for (const s of [-1, 1]) { p.add(caixa(.002, .02, .055, .002), acc, s * .0222, -.014, .02); if (det) { parafuso(p, s * .0226, -.036, -.03, .0035); parafuso(p, s * .0226, -.034, .06, .004); } }
    guarda(p, MT.metal, -.01, -.044, .07, .034);
    p.add(perfil([[-.06, .004], [-.07, -.044], [-.1, -.056, -.085, -.05], [-.125, -.086, -.118, -.064], [-.145, -.089, -.132, -.097], [-.2, -.072, -.17, -.07], [-.33, -.115], [-.336, .0], [-.18, -.006, -.28, .004], [-.105, -.012, -.135, -.018]], .036, .013), MT.mad); p.add(perfil([[-.328, -.115], [-.342, -.117], [-.348, .001], [-.334, .001]], .037, .006), MT.borr);
    p.grupo(A.g);
    const c = parte(A, 'canos', q => {
      const dz = H[0], dy = -H[1];
      for (const s of [-1, 1]) { q.add(torno([[.014, 0], [.014, .0135], [.09, .0128], [.45, .0112], [.452, .0105], [.452, .009], [.44, 0]]), MT.metal, s * .0118, dy, dz); q.add(torno([[.43, 0], [.4524, .0089]]), MT.preto, s * .0118, dy, dz); q.add(cil(.0092, .002, 14), MT.latao, s * .0118, dy, dz - .0135); }
      q.add(perfil([[.014, .008], [.448, .006], [.448, .0125], [.014, .016]], .0075, .001), MT.escuro, 0, dy, dz); q.add(new T3.SphereGeometry(.003, 10, 8), MT.latao, 0, dy + .0145, dz - .44);
      q.add(perfil([[.09, -.006], [.3, -.006], [.312, -.016, .312, -.006], [.29, -.03, .308, -.028], [.1, -.036], [.09, -.03, .09, -.036]], .046, .012), MT.mad, 0, dy, dz);
      for (const s of [-1, 1]) for (let i = 0; i < (det ? 6 : 0); i++) q.add(caixa(.0016, .003, .13, .0006), MT.borr, s * .0229, dy - .0125 - i * .0028, dz - .19);
      q.add(caixa(.0475, .004, .012, .001), acc, 0, dy - .012, dz - .3);
    });
    c.position.set(0, H[1], -H[0]);
    return Object.assign(A, { tip: [.465, 0], mira: .0185, longe: .36, maoE: [0, -.03, -.2], pega: 'guarda', cano: .025, mao: [-.07, -.03] });
  },
  /* Escopeta automática: polímero, cano grosso e carregador largo */
  autoesc(acc, det) {
    const A = novo(), p = new Pecas(14);
    p.add(perfil([[-.115, -.034], [.135, -.034], [.14, -.026], [.14, .02], [.13, .03, .14, .03], [-.105, .03], [-.115, .02, -.115, .03]], .042, .005), MT.metal);
    p.add(perfil([[.135, -.034], [.37, -.03], [.378, -.02, .38, -.03], [.378, .016], [.366, .026, .378, .026], [.135, .029]], .05, .01), MT.poli);
    for (const s of [-1, 1]) { for (let i = 0; i < (det ? 5 : 3); i++) p.add(caixa(.0025, .012, .028, .003), MT.preto, s * .0244, .006, -(.17 + i * .041)); p.add(caixa(.0022, .0035, .3, .0008), acc, s * .0216, -.006, .02, 0, 0, 0, 1, 1, .7); }
    p.add(torno([[.37, 0], [.37, .0142], [.5, .0135], [.502, .019], [.507, .0205], [.575, .0205], [.58, .0185], [.58, .0095], [.565, 0]]), MT.escuro); boca(p, .5796, .0093);
    for (let i = 0; i < (det ? 4 : 0); i++) for (const s of [-1, 1]) p.add(caixa(.004, .02, .0065, .001), MT.preto, s * .0185, 0, -(.519 + i * .014));
    p.add(cil(.0085, .12), MT.metal, 0, -.022, -.42); punho(p, MT.borr, -.026, -.032, .104, det); guarda(p, MT.poli, -.016, -.033, .062, .035); trilho(p, MT.escuro, -.1, .36, .029, det);
    p.add(perfil([[-.112, .018], [-.112, -.026], [-.16, -.032], [-.27, -.095, -.22, -.04], [-.31, -.1], [-.316, .016], [-.3, .024, -.316, .024], [-.13, .024]], .036, .007, [[[-.17, -.006], [-.285, -.006], [-.285, -.07], [-.262, -.066, -.27, -.074], [-.19, -.02, -.22, -.03]]]), MT.poli); p.add(perfil([[-.306, .022], [-.325, .02], [-.33, -.102], [-.304, -.102]], .038, .005), MT.borr);
    p.add(caixa(.0025, .017, .066, .002), MT.preto, .0205, .008, -.05); if (det) { parafuso(p, .0212, -.022, .11); parafuso(p, .0212, -.022, -.09); }
    const y = holo(p, A.g, .0, .038, acc, det);
    p.grupo(A.g);
    parte(A, 'movel', q => { q.add(caixa(.003, .015, .058, .002), MT.aco, .0206, .008, -.05); q.add(pino(.0045, .02), MT.aco, .029, .008, -.066); });
    parte(A, 'pente', q => { q.add(perfil([[.042, -.03], [.112, -.03], [.116, -.11, .112, -.07], [.13, -.188, .122, -.15], [.062, -.2], [.045, -.11, .05, -.15]], .034, .005), MT.poli); for (const s of [-1, 1]) for (let i = 0; i < (det ? 4 : 0); i++) q.add(caixa(.003, .017, .046, .002), MT.cartu, s * .0163, -.062 - i * .03, -(.08 + i * i * .0014), .05 * i); q.add(perfil([[.06, -.194], [.13, -.183], [.133, -.193], [.061, -.206]], .038, .004), acc); });
    return Object.assign(A, { tip: [.59, 0], mira: y, longe: .24, maoE: [0, -.032, -.27], pega: 'guarda', cano: .027, mao: [-.026, -.032], maoPente: [-.004, -.15, -.09] });
  },
  /* Fuzil de rajada: corpo inteiriço com o carregador atrás do punho */
  rajada(acc, det) {
    const A = novo(), p = new Pecas(14);
    p.add(perfil([[-.31, -.012], [-.305, -.105], [-.285, -.112, -.303, -.112], [-.19, -.07], [-.06, -.062], [-.02, -.036], [.1, -.036], [.13, -.046, .115, -.036], [.24, -.044], [.27, -.03, .264, -.044], [.27, .012], [.25, .028, .27, .028], [-.28, .03], [-.31, .012, -.31, .03]], .046, .01), MT.oliva);
    p.add(perfil([[-.303, .02], [-.324, .018], [-.328, -.11], [-.298, -.112]], .044, .006), MT.borr); p.add(perfil([[-.27, .026], [-.13, .026], [-.13, .036], [-.14, .04, -.13, .04], [-.26, .04], [-.27, .034, -.27, .04]], .036, .006), MT.borr);
    for (const s of [-1, 1]) { p.add(perfil([[-.25, -.03], [-.05, -.022], [.1, -.012], [.1, -.006], [-.05, -.014], [-.25, -.02]], .002, .0006), acc, s * .0232); for (let i = 0; i < (det ? 5 : 0); i++) p.add(caixa(.0025, .022, .009, .002), MT.preto, s * .0228, -.008, -(.15 + i * .022), .25); }
    p.add(caixa(.0025, .015, .055, .002), MT.preto, .0228, .006, .13); punho(p, MT.borr, .036, -.03, .1, det); guarda(p, MT.poli, .044, -.034, .07, .036);
    p.add(torno([[.26, 0], [.26, .0105], [.33, .0095], [.42, .0085], [.42, .0112], [.425, .0122], [.49, .0122], [.494, .0105], [.494, .0055], [.485, 0]]), MT.metal); boca(p, .4938, .0054); for (let i = 0; i < (det ? 4 : 0); i++) p.add(torno([[.432 + i * .013, .0121], [.4325 + i * .013, .0128], [.437 + i * .013, .0128], [.4375 + i * .013, .0121]]), MT.preto);
    p.add(caixa(.02, .02, .022, .003), MT.escuro, 0, .008, -.3);
    // alça de transporte com a mira em cima
    p.add(perfil([[-.09, .026], [-.07, .052, -.084, .05], [.15, .052], [.18, .026, .172, .05], [.155, .026], [.135, .04, .148, .04], [-.045, .04], [-.06, .026, -.056, .04]], .024, .004), MT.poli); trilho(p, MT.escuro, -.06, .14, .052, det);
    const y = holo(p, A.g, .01, .06, acc, det);
    p.grupo(A.g);
    parte(A, 'movel', q => { q.add(caixa(.0032, .012, .046, .001), MT.aco, .0229, .006, .13); q.add(caixa(.014, .008, .014, .002), MT.escuro, 0, .035, -.09); });
    parte(A, 'pente', q => { q.add(perfil([[-.165, -.06], [-.105, -.05], [-.104, -.11, -.106, -.08], [-.085, -.2, -.096, -.16], [-.135, -.212], [-.162, -.12, -.154, -.17]], .024, .0035), MT.metal); for (let i = 0; i < (det ? 3 : 0); i++) q.add(caixa(.0256, .003, .042, .0008), MT.escuro, 0, -.1 - i * .03, .132 - i * i * .0018, .05 + i * .05); q.add(perfil([[-.137, -.205], [-.083, -.193], [-.08, -.203], [-.137, -.217]], .028, .003), acc); });
    return Object.assign(A, { tip: [.505, 0], mira: y, longe: .22, maoE: [0, -.044, -.195], pega: 'guarda', cano: .024, mao: [.036, -.03], maoPente: [-.006, -.15, .13], vm: [.1, -.13, -.23] });
  },
  /* Fuzil silenciado: o de assalto em areia, com supressor longo e empunhadura vertical */
  silenciado(acc, det) {
    const A = base.fuzil(acc, det); A.g.traverse(o => { if (o.isMesh) { if (o.material === MT.metal) o.material = MT.areia; else if (o.material === MT.poli) o.material = MT.oliva; } });
    const p = new Pecas(14), s = [[.52, 0], [.52, .013], [.53, .0195]]; for (let i = 0; i < 6; i++) { const f = .55 + i * .03; s.push([f, .0195], [f + .001, .0178], [f + .006, .0178], [f + .007, .0195]); } s.push([.742, .0195], [.748, .0175], [.748, .006], [.735, 0]);
    p.add(torno(s, det ? 24 : 10), MT.escuro); boca(p, .7478, .0059); p.add(torno([[.533, .0196], [.534, .0204], [.543, .0204], [.544, .0196]], det ? 24 : 10), acc);
    p.add(perfil([[.212, -.026], [.256, -.026], [.25, -.04], [.248, -.1, .243, -.066], [.241, -.108, .249, -.108], [.224, -.108], [.217, -.1, .216, -.108], [.219, -.04, .224, -.066]], .027, .007), MT.borr); p.grupo(A.g);
    return Object.assign(A, { tip: [.758, 0], maoE: [0, -.064, -.234], pega: 'vertical' });
  },
  /* Fuzil pesado: aço estampado, madeira e carregador curvo */
  pesado(acc, det) {
    const A = novo(), p = new Pecas(14);
    p.add(perfil([[-.115, -.034], [.13, -.034], [.13, .012], [-.115, .012]], .034, .003), MT.metal); p.add(perfil([[-.115, .008], [.1, .008], [.1, .026], [.09, .031, .1, .031], [-.09, .035], [-.115, .02, -.112, .035]], .031, .009), MT.escuro);
    for (let i = 0; i < (det ? 4 : 0); i++) p.add(caixa(.0325, .012, .004, .0015), MT.escuro, 0, .022, .06 - i * .022);
    p.add(perfil([[.128, -.034], [.15, -.034], [.15, .034], [.128, .036]], .034, .003), MT.metal);
    p.add(perfil([[.15, -.03], [.2, -.034, .17, -.036], [.31, -.026], [.31, .006], [.15, .008]], .046, .013), MT.mad); p.add(perfil([[.15, .014], [.305, .014], [.305, .034], [.15, .037]], .034, .01), MT.mad); for (const s of [-1, 1]) for (let i = 0; i < (det ? 3 : 0); i++) p.add(caixa(.002, .006, .024, .002), MT.preto, s * .0168, .026, -(.185 + i * .04));
    p.add(torno([[.12, 0], [.12, .0088], [.53, .0078], [.53, .0105], [.536, .0115], [.575, .0115], [.592, .0095], [.592, .0055], [.58, 0]]), MT.metal); boca(p, .5918, .0054); for (const s of [-1, 1]) p.add(caixa(.004, .009, .014, .001), MT.preto, s * .0105, .002, -.556);
    p.add(cil(.0085, .1), MT.metal, 0, .025, -.35); p.add(perfil([[.385, -.012], [.412, -.012], [.42, .01], [.402, .036], [.385, .036]], .02, .003), MT.escuro); p.add(torno([[.305, .012], [.305, .021], [.32, .021], [.32, .012]], 14), MT.metal, 0, -.002);
    // miras de ferro
    p.add(perfil([[.482, -.01], [.51, -.01], [.51, .012], [.502, .03], [.488, .03], [.482, .012]], .017, .003), MT.escuro); p.add(torno([[.488, .0095], [.488, .0125], [.502, .0125], [.502, .0095]], 18), MT.escuro, 0, .042); p.add(caixa(.0022, .016, .003, .0005), MT.aco, 0, .038, -.495);
    p.add(perfil([[.1, .03], [.146, .034], [.146, .041], [.104, .05], [.1, .046]], .018, .002), MT.escuro); for (const s of [-1, 1]) p.add(caixa(.0062, .008, .005, .0008), MT.escuro, s * .0055, .05, -.104);
    p.add(membro([.0, -.014, -.37], [0, -.014, -.52], .0028), MT.aco); punho(p, MT.mad, -.03, -.034, .1, false); guarda(p, MT.metal, -.022, -.034, .062, .034);
    p.add(perfil([[-.11, .008], [-.11, -.03], [-.17, -.038], [-.345, -.112], [-.352, -.002], [-.16, .008]], .036, .011), MT.mad); p.add(perfil([[-.343, -.112], [-.354, -.114], [-.361, -.001], [-.349, .0]], .037, .004), MT.metal);
    p.add(caixa(.0025, .013, .062, .001), MT.preto, .0165, .006, -.05); p.add(perfil([[-.07, .002], [.04, .008], [.04, .002], [-.05, -.012], [-.07, -.016]], .0025, .0008), MT.aco, .0186); for (const s of [-1, 1]) p.add(caixa(.0022, .0035, .1, .0008), acc, s * .0174, -.026, .045);
    if (det) for (const [y, f] of [[-.012, .115], [-.02, -.095], [-.018, -.02]]) p.add(pino(.0032, .0355), MT.aco, 0, y, -f);
    p.grupo(A.g);
    parte(A, 'movel', q => { q.add(caixa(.0032, .011, .055, .001), MT.aco, .0168, .008, -.05); q.add(membro([.016, .008, -.075], [.036, .008, -.075], .0042), MT.aco); });
    parte(A, 'pente', q => { q.add(perfil([[.045, -.03], [.108, -.03], [.128, -.115, .112, -.075], [.182, -.198, .15, -.163], [.132, -.226], [.07, -.125, .092, -.178]], .025, .004), MT.metal); for (const s of [-1, 1]) for (let i = 0; i < (det ? 2 : 0); i++) q.add(perfil([[.06 + i * .02, -.05], [.066 + i * .02, -.05], [.084 + i * .02, -.12, .07 + i * .02, -.085], [.132 + i * .018, -.196, .102 + i * .02, -.16], [.127 + i * .018, -.199], [.078 + i * .02, -.122, .098 + i * .02, -.165]], .0025, .0008), MT.escuro, s * .0125); q.add(perfil([[.131, -.22], [.183, -.191], [.188, -.199], [.134, -.231]], .029, .003), acc); });
    return Object.assign(A, { tip: [.602, 0], mira: .046, longe: .28, maoE: [0, -.03, -.23], pega: 'guarda', cano: .024, mao: [-.03, -.034], maoPente: [-.004, -.15, -.1] });
  },
  /* Rifle leve: ferrolho, coronha de madeira inteira e luneta curta */
  batedor(acc, det) {
    const A = novo(), p = new Pecas(14);
    p.add(torno([[-.11, 0], [-.11, .0135], [-.105, .015], [.13, .015], [.14, .0125], [.2, .0105], [.63, .0078], [.63, .0102], [.655, .0102], [.658, .009], [.658, .005], [.648, 0]]), MT.metal); boca(p, .6578, .0049);
    p.add(perfil([[-.12, -.004], [.4, -.004], [.412, -.014, .414, -.004], [.39, -.026, .408, -.026], [.16, -.036], [.13, -.046, .145, -.04], [-.04, -.044], [-.075, -.062, -.06, -.046], [-.098, -.112, -.086, -.09], [-.128, -.118, -.112, -.124], [-.14, -.07, -.138, -.1], [-.18, -.056, -.15, -.052], [-.345, -.118], [-.352, .0], [-.2, .002, -.29, .01], [-.135, -.01, -.16, -.004]], .038, .012), MT.mad);
    p.add(perfil([[-.343, -.118], [-.36, -.12], [-.367, .001], [-.35, .001]], .038, .006), MT.borr); p.add(perfil([[-.17, .0], [-.3, .004], [-.3, .02], [-.29, .026, -.3, .026], [-.19, .024], [-.17, .012, -.176, .024]], .03, .008), MT.mad);
    p.add(caixa(.0392, .003, .1, .001), acc, 0, -.0165, -.3); guarda(p, MT.metal, -.03, -.042, .062, .034); p.add(caixa(.003, .012, .06, .0015), MT.preto, .0142, .006, -.05); if (det) { parafuso(p, .0186, -.026, .12, .0035); parafuso(p, .0186, -.026, -.05, .0035); }
    p.add(caixa(.016, .006, .2, .001), MT.escuro, 0, .0165, -.02); const Y = .05, fs = luneta(p, Y, -.12, .15, .84, acc, det); argolas(p, Y, fs, .018, .84, det);
    p.grupo(A.g);
    parte(A, 'movel', q => { q.add(torno([[-.135, 0], [-.135, .007], [-.128, .0105], [-.108, .0105], [-.108, .0085], [-.02, .0085], [-.02, 0]]), MT.aco, 0, .002); q.add(membro([.007, -.002, .068], [.046, -.024, .074], .0038, .0033), MT.aco); q.add(new T3.SphereGeometry(.0092, 14, 10), MT.aco, .05, -.0265, .0745); });
    parte(A, 'pente', q => { q.add(perfil([[.05, -.036], [.112, -.036], [.113, -.078], [.052, -.082]], .024, .003), MT.escuro); q.add(perfil([[.05, -.077], [.114, -.073], [.115, -.082], [.051, -.087]], .027, .003), acc); });
    return Object.assign(A, { tip: [.668, 0], mira: Y, longe: .33, maoE: [0, -.032, -.24], pega: 'guarda', cano: .023, mao: [-.07, -.03], maoPente: [-.004, -.1, -.08] });
  },
  /* Fuzil de atirador: semiautomático de cano longo, coronha vazada e luneta */
  marcador(acc, det) {
    const A = novo(), p = new Pecas(14);
    p.add(perfil([[-.115, -.036], [.14, -.036], [.145, -.028], [.145, .016], [.135, .026, .145, .026], [-.1, .028], [-.115, .014, -.115, .028]], .036, .005), MT.metal);
    p.add(perfil([[.145, -.03], [.4, -.024], [.408, -.014, .41, -.024], [.408, .01], [.396, .022, .408, .022], [.145, .025]], .044, .01), MT.oliva); for (const s of [-1, 1]) for (let i = 0; i < (det ? 6 : 3); i++) p.add(caixa(.0025, .01, .024, .003), MT.preto, s * .0213, .0, -(.175 + i * .037));
    p.add(torno([[.4, 0], [.4, .0098], [.66, .0082], [.66, .0112], [.665, .0122], [.735, .0112], [.74, .0098], [.74, .0055], [.73, 0]]), MT.metal); boca(p, .7398, .0054); for (let i = 0; i < (det ? 4 : 0); i++) for (const s of [-1, 1]) p.add(caixa(.004, .008, .008, .001), MT.preto, s * .0102, 0, -(.677 + i * .014));
    p.add(perfil([[.44, -.01], [.468, -.01], [.468, .02], [.455, .03], [.44, .026]], .017, .003), MT.escuro); p.add(cil(.007, .06), MT.metal, 0, .015, -.425); bipe(p, .385, -.036);
    punho(p, MT.oliva, -.03, -.036, .104, det); guarda(p, MT.metal, -.02, -.036, .062, .034);
    p.add(perfil([[-.112, .02], [-.112, -.03], [-.19, -.036], [-.31, -.115, -.25, -.06], [-.345, -.12], [-.35, .012], [-.335, .022, -.35, .022]], .036, .008, [[[-.17, .0], [-.315, .0], [-.315, -.078], [-.29, -.07, -.3, -.08], [-.2, -.018, -.24, -.026]]]), MT.oliva); p.add(perfil([[-.343, .02], [-.36, .018], [-.366, -.122], [-.34, -.122]], .038, .006), MT.borr); p.add(perfil([[-.17, .02], [-.3, .02], [-.3, .034], [-.18, .034]], .032, .007), MT.borr);
    for (const s of [-1, 1]) p.add(caixa(.0022, .0035, .2, .0008), acc, s * .0184, -.008, .01); p.add(caixa(.0025, .014, .06, .0015), MT.preto, .0175, .008, -.05); trilho(p, MT.escuro, -.1, .16, .027, det); if (det) { parafuso(p, .0184, -.024, .12); parafuso(p, .0184, -.024, -.09); }
    const Y = .067, fs = luneta(p, Y, -.13, .19, .96, acc, det); argolas(p, Y, fs, .035, .96, det);
    p.grupo(A.g);
    parte(A, 'movel', q => { q.add(caixa(.0032, .012, .054, .001), MT.aco, .0176, .008, -.05); q.add(pino(.0042, .018), MT.aco, .025, .008, -.07); });
    parte(A, 'pente', q => { q.add(perfil([[.046, -.03], [.112, -.03], [.12, -.13, .114, -.08], [.066, -.142], [.05, -.08, .056, -.11]], .025, .004), MT.escuro); q.add(perfil([[.063, -.136], [.121, -.124], [.124, -.133], [.064, -.147]], .029, .003), acc); });
    return Object.assign(A, { tip: [.75, 0], mira: Y, longe: .35, maoE: [0, -.028, -.25], pega: 'guarda', cano: .024, mao: [-.03, -.036], maoPente: [-.004, -.13, -.09], vm: [.102, -.13, -.24] });
  },
  /* Metralhadora: cano pesado com camisa furada, bipé e caixa de munição com fita */
  metralhadora(acc, det) {
    const A = novo(), p = new Pecas(14);
    p.add(perfil([[-.14, -.04], [.16, -.04], [.165, -.03], [.165, .018], [-.14, .018]], .05, .005), MT.metal); p.add(perfil([[-.13, .014], [.14, .014], [.14, .032], [.128, .04, .14, .04], [-.11, .04], [-.13, .026, -.13, .04]], .046, .007), MT.escuro); trilho(p, MT.escuro, -.09, .12, .04, det);
    p.add(torno([[.16, 0], [.16, .0225], [.165, .024], [.4, .024], [.408, .021], [.408, .012], [.6, .011], [.6, .015], [.61, .017], [.668, .0205], [.672, .019], [.672, .008], [.65, 0]], det ? 24 : 10), MT.escuro); p.add(torno([[.64, 0], [.6724, .0078]]), MT.preto);
    for (let i = 0; i < (det ? 6 : 3); i++) for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2 + (i % 2) * PI / 6; p.add(caixa(.009, .003, .02, .003), MT.preto, Math.sin(a) * .0232, Math.cos(a) * .0232, -(.19 + i * (det ? .036 : .07)), 0, 0, -a); }
    p.add(perfil([[.17, -.018], [.36, -.018], [.366, -.03, .368, -.018], [.35, -.044], [.18, -.048], [.17, -.04, .17, -.048]], .046, .01), MT.poli); bipe(p, .44, -.024); p.add(caixa(.016, .02, .018, .003), MT.escuro, 0, -.014, -.44);
    // alça de transporte virada para a esquerda
    p.add(membro([-.012, .02, -.2], [-.05, .05, -.2], .0045), MT.escuro); p.add(membro([-.05, .05, -.165], [-.05, .05, -.275], .0095), MT.borr);
    punho(p, MT.borr, -.034, -.04, .104, det); guarda(p, MT.metal, -.024, -.04, .064, .035);
    p.add(perfil([[-.138, .02], [-.138, -.032], [-.2, -.036], [-.29, -.1, -.25, -.05], [-.345, -.112], [-.352, .02], [-.34, .03, -.352, .03], [-.16, .03]], .042, .01), MT.poli); p.add(perfil([[-.342, .028], [-.362, .026], [-.368, -.112], [-.338, -.114]], .044, .006), MT.borr);
    for (const s of [-1, 1]) p.add(caixa(.0022, .004, .24, .0008), acc, s * .0254, -.026, .005); p.add(caixa(.0025, .018, .06, .002), MT.preto, .0245, .004, -.06); if (det) { parafuso(p, .0254, -.008, .14, .0035); parafuso(p, .0254, -.012, -.11, .0035); }
    const y = holo(p, A.g, -.02, .049, acc, det);
    p.grupo(A.g);
    parte(A, 'movel', q => { q.add(caixa(.003, .016, .05, .002), MT.aco, .0247, .004, -.06); q.add(pino(.005, .022), MT.aco, .034, -.012, -.1); });
    parte(A, 'pente', q => {
      q.add(perfil([[.03, -.044], [.145, -.044], [.15, -.05, .15, -.044], [.15, -.155], [.14, -.165, .15, -.165], [.035, -.165], [.025, -.155, .025, -.165], [.025, -.05]], .085, .007), MT.oliva, -.018); q.add(caixa(.087, .008, .118, .002), acc, -.018, -.068, -.0875); for (const s of [-1, 1]) q.add(caixa(.002, .06, .08, .002), MT.escuro, -.018 + s * .043, -.118, -.0875);
      for (let i = 0; i < (det ? 7 : 4); i++) { const t = i / (det ? 6 : 3), x = -.05 + t * .026, h = -.045 + t * .058; q.add(cil(.0046, .044, 8), MT.latao, x, h, -.082); q.add(cil(.0032, .014, 8), MT.cartu, x, h, -.11); }
    });
    return Object.assign(A, { tip: [.685, 0], mira: y, longe: .24, maoE: [0, -.046, -.265], pega: 'guarda', cano: .025, mao: [-.034, -.04], maoPente: [-.02, -.18, -.09], vm: [.115, -.14, -.25] });
  },
};
};
