/* Plantão 190 — mundo: a cidade de São Bento em grade (9 avenidas × 9 ruas), bairros, delegacia, hospital,
   presídio e colisão. Tudo sai de uma semente fixa. Texturas e materiais em visual.js; pessoas, veículos e armas em modelos.js.
   Os sorteios de R() definem a planta (não acrescente nem tire nenhum: há saves com posição); enfeite novo usa R2(). */
function criaCidade(V){
  'use strict';
  const {T, leve, mats, Malha} = V, PI = Math.PI, TAU = PI * 2;
  const lim = (v, a, b) => v < a ? a : v > b ? b : v, mist = (a, b, k) => a + (b - a) * k;
  function semente(s){ let a = s >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const R = semente(190), rnd = (a, b) => a + R() * (b - a), ri = n => Math.floor(R() * n), pega = a => a[ri(a.length)];
  const R2 = semente(911), pega2 = a => a[Math.floor(R2() * a.length)], FONTES = [];

  /* ---------- grade da cidade ---------- */
  const BL = 80, NR = 9, LIM = 333, PR = 31; // PR: meia-volta da calçada onde os pedestres andam
  const RX = i => -320 + i * BL, BC = i => -280 + i * BL;
  const grupo = new T.Group();
  const PED = 160, pedacos = new Map();
  const malhaEm = (x, z, tipo = 'cor') => { const k = tipo + Math.floor((x + 1000) / PED) + ',' + Math.floor((z + 1000) / PED); let m = pedacos.get(k); if (!m){ pedacos.set(k, m = new Malha()); m.tipo = tipo; } return m; };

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

  /* ---------- letreiros: textos soltos e um mural com ruas e lojas ---------- */
  const cacheTex = new Map();
  function texTexto(txt, fundo, frente, larg){
    const k = txt + fundo + frente + larg; let t = cacheTex.get(k); if (t) return t;
    const cv = document.createElement('canvas'); cv.width = larg || 512; cv.height = 128; const g = cv.getContext('2d');
    if (fundo){ g.fillStyle = fundo; g.fillRect(0, 0, cv.width, cv.height); } g.fillStyle = frente; g.textAlign = 'center'; g.textBaseline = 'middle';
    let f = 92; g.font = `800 ${f}px Arial, system-ui, sans-serif`; while (g.measureText(txt).width > cv.width - 26 && f > 20){ f -= 4; g.font = `800 ${f}px Arial, system-ui, sans-serif`; }
    g.fillText(txt, cv.width / 2, cv.height / 2 + 5);
    t = V.textura(cv, true, true); cacheTex.set(k, t); return t;
  }
  function placa(txt, x, y, z, ry, w, h, fundo, frente){
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({map: texTexto(txt, fundo || '#1a3a8a', frente || '#ffffff', Math.min(2048, Math.round(128 * w / h))), roughness: .4, metalness: 0, emissive: new T.Color('#ffffff'), emissiveIntensity: 0})); m.material.emissiveMap = m.material.map; V.ligaLuz(m.material);
    m.position.set(x + Math.sin(ry) * .06, y, z + Math.cos(ry) * .06); m.rotation.y = ry; grupo.add(m); PLACAS.push(m);
    const im = Math.abs(Math.sin(ry)) > .5; malhaEm(x, z).caixa(x, y, z, im ? .1 : w + .14, h + .14, im ? w + .14 : .1, '#2a2d31', {r: .4, mt: .5}); return m;
  }
  const LOJAS = [['PADARIA PÃO QUENTE', '#8a2f1c', '#ffe6b0'], ['FARMÁCIA SÃO BENTO', '#f4f6f4', '#c01f2a'], ['LANCHONETE DO ZÉ', '#e0a818', '#6a1410'], ['ÓTICA VISÃO', '#10324e', '#e8f4ff'], ['AÇOUGUE BOI GORDO', '#a01c20', '#ffffff'], ['PAPELARIA ESCOLAR', '#1f5aa8', '#ffe45a'], ['BAR E PETISCARIA', '#1c3a22', '#f0d890'], ['CELULAR & CIA', '#1a1a22', '#4ae0d0'], ['SALÃO DA BETE', '#7a2a62', '#ffd8ee'], ['PET SHOP AMIGÃO', '#2a8a7a', '#ffffff'], ['MODAS ELEGANCE', '#e8e0d4', '#2a2420'], ['MATERIAIS SILVA', '#e07820', '#1a1a1a'], ['PASTELARIA CENTRAL', '#d8c020', '#8a1a10'], ['RESTAURANTE SABOR', '#5a2a1a', '#ffd9a0'], ['MERCEARIA DA VILA', '#2a6a34', '#ffffff'], ['BICICLETARIA PEDAL', '#22303e', '#ffb03a']];
  const LN = 20, mural = document.createElement('canvas'); mural.width = 1024; mural.height = LN * 64;
  { const g = mural.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
    AVS.concat(RUAS).map(t => [t, '#12397e', '#ffffff']).concat(LOJAS).forEach(([t, a, b], i) => { const x = i % 2 * 512, y = (i >> 1) * 64; g.fillStyle = a; g.fillRect(x, y, 512, 64); let f = 44; g.font = `800 ${f}px Arial, sans-serif`; while (g.measureText(t).width > 470){ f -= 2; g.font = `800 ${f}px Arial, sans-serif`; } g.fillStyle = b; g.fillText(t, x + 256, y + 34); }); }
  { const t = V.textura(mural, true, true); mats.letreiro = new T.MeshStandardMaterial({map: t, emissiveMap: t, emissive: new T.Color('#ffffff'), roughness: .4, metalness: 0}); V.ligaLuz(mats.letreiro); }
  const uvMural = i => { const u = i % 2 * .5, v = 1 - ((i >> 1) + 1) / LN; return [[u + .002, v + .001], [u + .498, v + .001], [u + .498, v + 1 / LN - .001], [u + .002, v + 1 / LN - .001]]; };
  /* placa do mural virada para o lado (0 +z, 1 +x, 2 −z, 3 −x) */
  const LADO = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  function painelM(i, x, y, z, w, h, l){ const [nx, nz] = LADO[l], tx = nz * w / 2, tz = -nx * w / 2; malhaEm(x, z, 'letreiro').quad([x - tx, y - h / 2, z - tz], [x + tx, y - h / 2, z + tz], [x + tx, y + h / 2, z + tz], [x - tx, y + h / 2, z - tz], '#ffffff', {uv: uvMural(i)}); }

  /* ---------- peças do cenário ---------- */
  const T3 = {r: .3, mt: .7}, FOSCO = {r: .95}, METAL = {r: .45, mt: .6};
  /* quatro paredes com a textura contada em vãos (3 m) e andares (3,2 m) inteiros */
  function paredes(m, x, z, w, d, y0, y1, cor, bx, by, du, dv, ou, ov){
    for (let l = 0; l < 4; l++){
      const [nx, nz] = LADO[l], c = nx ? d : w, px = x + nx * w / 2, pz = z + nz * d / 2, tx = nz * c / 2, tz = -nx * c / 2, n = Math.max(1, Math.round(c / bx)) / du, a = by ? Math.max(1, Math.round((y1 - y0) / by)) / dv : 1, u = ou + l * (du === 8 ? .5 : .25);
      m.quad([px - tx, y0, pz - tz], [px + tx, y0, pz + tz], [px + tx, y1, pz + tz], [px - tx, y1, pz - tz], cor, {uv: [[u, ov], [u + n, ov], [u + n, ov + a], [u, ov + a]]});
    }
  }
  /* peça fina encostada na parede: t anda ao longo dela, sai é quanto ela avança */
  function naParede(m, x, z, w, d, l, t, y, larg, alt, esp, sai, cor, o){ const [nx, nz] = LADO[l]; m.caixa(x + nx * (w / 2 + sai) + nz * t, y, z + nz * (d / 2 + sai) - nx * t, nx ? esp : larg, alt, nx ? larg : esp, cor, o); }
  function abertura(x, z, w, d, l, t, y, la, al, o = {}){
    const m = malhaEm(x, z), luz = R2() < .4 ? .16 + R2() * .26 : 0, cx = o.caixilho || '#e8e6e0';
    naParede(m, x, z, w, d, l, t, y, la + .16, al + .16, .1, .03, cx, {r: .6}); naParede(m, x, z, w, d, l, t, y, la, al, .05, .065, '#1c262d', {r: .06, mt: .5, e: luz}); naParede(m, x, z, w, d, l, t, y, .05, al, .04, .085, cx, {r: .6}); naParede(m, x, z, w, d, l, t, y - al / 2 - .11, la + .3, .07, .2, .09, '#c8c4ba', FOSCO);
    if (o.grade && !leve) for (let q = -la / 2 + .1; q <= la / 2 - .05; q += .17) naParede(m, x, z, w, d, l, t + q, y, .022, al, .022, .13, '#24262a', METAL);
  }
  function porta(x, z, w, d, l, t, cor, la, al){ const m = malhaEm(x, z); naParede(m, x, z, w, d, l, t, al / 2 + .12, la + .2, al + .1, .1, .03, '#d8d4ca', FOSCO); naParede(m, x, z, w, d, l, t, al / 2 + .1, la, al, .06, .065, cor, {r: .5}); naParede(m, x, z, w, d, l, t + la * .36, al * .48 + .1, .04, .14, .05, .11, '#b8b4a8', T3); naParede(m, x, z, w, d, l, t, .16, la + .5, .1, .7, .3, '#a8a49a', FOSCO); }
  function sombraBase(x, z, w, d){ const m = malhaEm(x, z, 'ao'), e = 1.5, y = .145; for (let l = 0; l < 4; l++){ const [nx, nz] = LADO[l], c = (nx ? d : w) / 2, px = x + nx * w / 2, pz = z + nz * d / 2; m.quad([px - nz * c, y, pz + nx * c], [px + nz * c, y, pz - nx * c], [px + nx * e + nz * (c + e), y, pz + nz * e - nx * (c + e)], [px + nx * e - nz * (c + e), y, pz + nz * e + nx * (c + e)], '#000000', {uv: [[0, 0], [1, 0], [1, 1], [0, 1]]}); } }
  function telhado(x, z, w, d, h, borda){
    const m = malhaEm(x, z), c = malhaEm(x, z, 'concreto'), e = .3; c.caixa(x, h + .06, z, w, .12, d, '#9a9c9c');
    for (let l = 0; l < 4; l++){ const [nx, nz] = LADO[l]; m.caixa(x + nx * (w / 2 - e / 2 + .08), h + .42, z + nz * (d / 2 - e / 2 + .08), nx ? e : w + .16, .95, nx ? d + .16 : e, borda, {r: .85}); }
    const k = 1 + Math.floor(R2() * 3); for (let i = 0; i < k; i++){ const px = x + (R2() - .5) * w * .7, pz = z + (R2() - .5) * d * .7; m.caixa(px, h + .7, pz, 1.7, 1.1, 1.2, '#c4c6c4', {r: .5, mt: .3}).cil(px, h + 1.28, pz, .42, .42, .08, '#2a2c2e', 14, METAL); }
    if (w > 14){ c.caixa(x + w * .15, h + 1.7, z - d * .1, w * .28, 3.2, d * .28, '#d4d0c8'); m.cil(x - w * .25, h + 1.2, z + d * .22, 1.3, 1.3, 2.2, '#8aa0ac', 16, {r: .6}).cil(x + w * .15, h + 5.4, z - d * .1, .05, .08, 4.4, '#8a8c90', 6, METAL).caixa(x + w * .15, h + 6.6, z - d * .1, 1.6, .05, .05, '#8a8c90', METAL).bola(x + w * .15, h + 7.65, z - d * .1, .1, '#ff2a1a', {seg: 6, e: 1}); }
  }
  function gastaR(h, o){ for (let y = o.ini || 1.3; y + (o.jh || 1.3) < h - .3; y += o.pis || 3.2) R(); } // mantém a planta igual: os sorteios antigos das janelas continuam contados
  function predio(x, z, w, d, h, cor, o = {}){
    if (!o.semJan) gastaR(h, o);
    const m = malhaEm(x, z), est = o.est != null ? o.est : Math.floor(R2() * 4), claro = o.puro ? cor : est === 1 ? '#c8d0d4' : clareia(cor, .5), t0 = o.terreo ? 4.2 : o.base != null ? o.base : 0;
    if (o.terreo){
      paredes(malhaEm(x, z, 'loja'), x, z, w, d, 0, t0, '#ffffff', 6, 0, 4, 1, Math.floor(R2() * 4) / 4, 0);
      for (let l = 0; l < 4; l++){ const c = LADO[l][0] ? d : w, n = Math.max(1, Math.round(c / 6)), v = c / n; for (let i = 0; i < n; i++){ if (o.liso || R2() < .22) continue; const t = -c / 2 + (i + .5) * v, [nx, nz] = LADO[l], px = x + nx * (w / 2 + .13) + nz * t, pz = z + nz * (d / 2 + .13) - nx * t; naParede(m, x, z, w, d, l, t, 3.78, v * .84, .74, .12, .06, '#22252a', {r: .5}); painelM(18 + Math.floor(R2() * 16), px, 3.78, pz, v * .82, .68, l);
        if (R2() < .4){ const q = v * .42, a = [px - nz * q, 3.36, pz + nx * q], b = [px + nz * q, 3.36, pz - nx * q], s = 1.25; malhaEm(x, z, 'reboco').quad(a, b, [b[0] + nx * s, 2.86, b[2] + nz * s], [a[0] + nx * s, 2.86, a[2] + nz * s], pega2(['#8a2a26', '#2a5a3a', '#26406e', '#c8a040', '#e0dcd0'])); } } }
      m.caixa(x, t0 + .08, z, w + .5, .2, d + .5, '#c4c0b6', FOSCO);
    } else if (t0){ paredes(malhaEm(x, z, 'reboco'), x, z, w, d, 0, t0, o.corBase || claro, 6, 0, 1, 1, 0, 0); }
    if (o.liso) malhaEm(x, z, 'reboco').caixa(x, (h + t0) / 2, z, w, h - t0, d, cor);
    else {
      const ou = Math.floor(R2() * 2) / 2, ov = Math.floor(R2() * 8) / 8; paredes(malhaEm(x, z, 'fach' + est), x, z, w, d, t0, h, claro, 3, 3.2, 8, 8, ou, ov);
      const nA = Math.max(1, Math.round((h - t0) / 3.2)), pe = (h - t0) / nA;
      if (est === 2 && !leve && h > 9) for (let l = 0; l < 4; l++){ const c = LADO[l][0] ? d : w, n = Math.max(1, Math.round(c / 3)), v = c / n; for (let i = 0; i + 1 < n; i++){ if (i % 4 !== 1) continue; const t = -c / 2 + (i + 1) * v; for (let a = 0; a < nA; a++){ const y = t0 + a * pe; naParede(m, x, z, w, d, l, t, y + .1, v * 1.9, .16, 1.3, .65, '#d8d4ca', FOSCO); naParede(m, x, z, w, d, l, t, y + .66, v * 1.88, .8, .04, 1.26, '#5a6e76', {r: .08, mt: .5}); naParede(m, x, z, w, d, l, t, y + 1.1, v * 1.92, .05, .07, 1.26, '#c4c8ca', T3); } } }
      if (est === 0 && !leve) for (let a = 1; a < nA; a++) m.caixa(x, t0 + a * pe, z, w + .22, .16, d + .22, clareia(cor, .62), FOSCO);
    }
    telhado(x, z, w, d, h, o.borda || clareia(cor, .35)); sombraBase(x, z, w, d);
    solido(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h + (o.topo ? 1 : 0), 'predio');
  }
  const clareia = (c, k) => '#' + new T.Color(c).lerp(new T.Color('#ffffff'), k).getHexString();
  function duasAguas(x, z, w, d, h, rh, cor, telha, mt, mp){
    const m = malhaEm(x, z, mt), p = malhaEm(x, z, mp), x0 = x - w / 2 - .45, x1 = x + w / 2 + .45, z0 = z - d / 2 - .45, z1 = z + d / 2 + .45, e = .12;
    if (w >= d){
      m.quad([x0, h, z0], [x1, h, z0], [x1, h + rh, z], [x0, h + rh, z], telha).quad([x0, h, z1], [x1, h, z1], [x1, h + rh, z], [x0, h + rh, z], telha);
      for (const s of [x0 + .45, x1 - .45]) p.poli([[s, h, z0 + .45], [s, h, z1 - .45], [s, h + rh * .97, z]], cor, {cima: false});
      malhaEm(x, z).caixa(x, h + rh + .02, z, w + .95, .14, .34, telha, FOSCO).caixa(x, h - .02, z0, w + .9, e, e, '#e4e0d6', FOSCO).caixa(x, h - .02, z1, w + .9, e, e, '#e4e0d6', FOSCO);
    } else {
      const o = {gira: true}; m.quad([x0, h, z0], [x0, h, z1], [x, h + rh, z1], [x, h + rh, z0], telha, o).quad([x1, h, z0], [x1, h, z1], [x, h + rh, z1], [x, h + rh, z0], telha, o);
      for (const s of [z0 + .45, z1 - .45]) p.poli([[x0 + .45, h, s], [x1 - .45, h, s], [x, h + rh * .97, s]], cor, {cima: false});
      malhaEm(x, z).caixa(x, h + rh + .02, z, .34, .14, d + .95, telha, FOSCO).caixa(x0, h - .02, z, e, e, d + .9, '#e4e0d6', FOSCO).caixa(x1, h - .02, z, e, e, d + .9, '#e4e0d6', FOSCO);
    }
  }
  function casa(x, z, w, d, h, cor, telha, o = {}){
    gastaR(h, {jh: .9, pis: 3, ini: 1.2}); const rh = o.rh || 2.2, galp = !!o.rh, m = malhaEm(x, z);
    malhaEm(x, z, galp ? 'zinco' : 'reboco').caixa(x, h / 2, z, w, h, d, galp ? clareia(cor, .3) : cor); duasAguas(x, z, w, d, h, rh, galp ? clareia(cor, .3) : cor, galp ? '#c8ccce' : clareia(telha, .18), galp ? 'zinco' : 'telha', galp ? 'zinco' : 'reboco');
    m.caixa(x, .3, z, w + .06, .6, d + .06, galp ? '#8a8680' : clareia(cor, -.0) === cor ? '#8c8478' : cor, FOSCO); sombraBase(x, z, w, d);
    if (galp){ for (let l = 0; l < 4; l++){ const c = LADO[l][0] ? d : w; for (let t = -c / 2 + 3; t < c / 2 - 2; t += 5){ naParede(m, x, z, w, d, l, t, h - 1.5, 3.4, 1, .08, .03, '#4a5a62', {r: .15, mt: .4, e: R2() < .3 ? .2 : 0}); } } for (let q = -1; q <= 1; q++) m.cil(x + q * w * .3, h + rh + .5, z, .5, .5, .8, '#b8bcbe', 12, T3); }
    else {
      const andares = h > 5.4 ? 2 : 1, fr = Math.abs(z - BC(blocoDe(x, z)[1])) > 2 && z > BC(blocoDe(x, z)[1]) ? 0 : 2;
      for (let a = 0; a < andares; a++) for (let l = 0; l < 4; l++){ const c = LADO[l][0] ? d : w, y = a * 2.9 + 1.65; for (const s of [-1, 1]){ if (l === fr && !a && s > 0) continue; abertura(x, z, w, d, l, s * c * .27, y, 1.5, 1.15, {grade: !a}); } }
      porta(x, z, w, d, fr, 0, pega2(['#6a4428', '#4a3220', '#e8e6e0', '#2a4a5a']), .95, 2.1); naParede(m, x, z, w, d, fr, w * .3, 1.25, 2.7, 2.3, .08, .05, '#8c9094', T3); for (let q = 0; q < 5; q++) naParede(m, x, z, w, d, fr, w * .3, .35 + q * .46, 2.7, .03, .02, .1, '#5a5e62', METAL);
      m.cil(x + w * .32, h + rh * .9, z - d * .2, .5, .5, .1, '#d8dadc', 14, {rx: .9, r: .4, mt: .4}); // antena
      if (!leve) for (let k = 0; k < 5; k++){ const l = (fr + 1 + 2 * (k % 2)) % 4, c = LADO[l][0] ? d : w; arbusto(x + LADO[l][0] * (w / 2 + .6) + LADO[l][1] * (R2() - .5) * c * .8, z + LADO[l][1] * (d / 2 + .6) - LADO[l][0] * (R2() - .5) * c * .8, .5 + R2() * .3); }
    }
    solido(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h + rh, 'predio');
  }
  /* sobrado de vila: reboco colorido ou tijolo à vista, laje com caixa d'água */
  function sobrado(x, z, w, d, h, cor){
    gastaR(h, {jh: .9, pis: 3}); const m = malhaEm(x, z), tj = R2() < .34, na = Math.max(1, Math.floor(h / 2.7)), c2 = clareia(cor, .22);
    if (tj && na > 1){ malhaEm(x, z, 'reboco').caixa(x, 1.4, z, w, 2.8, d, c2); malhaEm(x, z, 'tijolo').caixa(x, (h + 2.8) / 2, z, w, h - 2.8, d, '#ffffff'); } else malhaEm(x, z, tj ? 'tijolo' : 'reboco').caixa(x, h / 2, z, w, h, d, tj ? '#ffffff' : c2);
    const c = malhaEm(x, z, 'concreto'); for (let a = 1; a <= na; a++) if (a * 2.8 < h - .5) c.caixa(x, a * 2.8, z, w + .1, .2, d + .1, '#d8d4cc'); c.caixa(x, h + .3, z, w, .6, d, '#c8c2b8');
    for (let a = 0; a < na; a++) for (let l = 0; l < 4; l++){ const L0 = LADO[l][0] ? d : w; for (const s of [-1, 1]){ if (!a && s < 0){ if (l % 2 === 0) porta(x, z, w, d, l, -L0 * .26, pega2(['#5a6e7a', '#8a3a2a', '#3a3a3e', '#6a4a30']), 1, 2.1); continue; } abertura(x, z, w, d, l, s * L0 * .25, a * 2.8 + 1.65, 1.2, 1, {grade: true, caixilho: pega2(['#e8e6e0', '#3a3e42', '#8a6a4a'])}); } }
    if (h > 5 && R2() < .6) for (const l of [0, 2]){ const q = z > BC(blocoDe(x, z)[1]) ? 0 : 2; if (l !== q) continue; naParede(m, x, z, w, d, l, 0, 2.95, w * .8, .16, 1.2, .6, '#c4beb4', FOSCO); for (let t = -w * .39; t <= w * .39; t += .2) naParede(m, x, z, w, d, l, t, 3.5, .03, .95, .03, 1.16, '#2a2c30', METAL); naParede(m, x, z, w, d, l, 0, 3.98, w * .8, .05, .06, 1.16, '#2a2c30', METAL); }
    m.cil(x + w * .25, h + 1.2, z - d * .2, .72, .6, 1.1, '#2f6ea8', 16, {r: .5}).cil(x + w * .25, h + 1.8, z - d * .2, .5, .74, .16, '#285f94', 16, {r: .5}); for (const a of [-1, 1]) for (const b of [-1, 1]) if (R2() < .5) for (const q of [-.12, .12]) m.cil(x + a * (w / 2 - .3) + q, h + 1.1, z + b * (d / 2 - .3), .012, .012, 1.1, '#6a3e28', 4, METAL);
    m.cil(x - w * .3, h + 1.05, z + d * .25, .42, .42, .07, '#d0d2d4', 14, {rx: 1, r: .4, mt: .4}).cil(x - w * .3, h + .8, z + d * .2, .02, .02, .7, '#8a8c90', 5, METAL); sombraBase(x, z, w, d);
    solido(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h, 'predio');
  }

  /* ---------- plantas ---------- */
  function cartao(m, cx, cy, cz, tam, ax, ay, up, n, cor, uv, k = 1){
    const c = V.corLin(cor), a = Math.cos(ax), b = Math.sin(ax), ca = Math.cos(ay), sa = Math.sin(ay), cr = Math.cos(up), sr = Math.sin(up);
    const X = [a * cr + b * sa * sr, ca * sr, -b * cr + a * sa * sr], Y = [-a * sr + b * sa * cr, ca * cr, b * sr + a * sa * cr], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const i of [0, 1, 2, 0, 2, 3]){ const u = q[i][0] * tam, v = q[i][1] * tam * k; m.v(cx + X[0] * u + Y[0] * v, cy + X[1] * u + Y[1] * v, cz + X[2] * u + Y[2] * v, n[0], n[1], n[2], c, uv[0] + (q[i][0] + 1) / 2 * uv[2], uv[1] + (q[i][1] + 1) / 2 * uv[3]); }
  }
  const UV_F = [0, 0, .5, 1];
  function copa(x, y, z, rx, ry, n, tam, tons){
    const m = malhaEm(x, z, 'folha');
    for (let i = 0; i < n; i++){ const v = 1 - (i + .5) / n * 1.75, s = Math.sqrt(Math.max(0, 1 - v * v)), a = i * 2.39996 + R2() * .7, k = .62 + R2() * .42, dx = Math.cos(a) * s, dz = Math.sin(a) * s, ny = v + .3, l = Math.hypot(dx, ny, dz) || 1; const t = tons[Math.floor(R2() * tons.length)]; cartao(m, x + dx * rx * k, y + v * ry * k, z + dz * rx * k, tam * (.8 + R2() * .5), a + R2() - .5, (R2() - .5) * 1.5 - v * .5, R2() * 6.28, [dx / l, ny / l, dz / l], sombreia(t, .55 + .45 * lim((v + 1) / 1.5, 0, 1)), UV_F); }
  }
  const cSom = new Map(); function sombreia(c, k){ k = Math.round(k * 8) / 8; const q = c + k; let r = cSom.get(q); if (!r) cSom.set(q, r = '#' + new T.Color(c).multiplyScalar(k).getHexString()); return r; }
  const VERDES = [['#5c8438', '#6b9440', '#4c7432'], ['#4a7a3a', '#5a8a42', '#3e6a30'], ['#75963e', '#678a3a', '#88a24a']], IPE = [['#f0c020', '#ffd640', '#e0a818'], ['#d87ab0', '#e898c4', '#c0629a'], ['#9a62c0', '#b07ed4', '#8450aa']];
  function arbusto(x, z, r){ copa(x, r * .7, z, r, r * .8, 7, r * .8, VERDES[1]); }
  function palmeira(x, z, s){
    const m = malhaEm(x, z), f = malhaEm(x, z, 'folha'), h = 7.5 * s, tx = (R2() - .5) * .5, tz = (R2() - .5) * .5, n = 6; for (let i = 0; i < n; i++){ const t = (i + .5) / n; m.cil(x + tx * t * t, h * t, z + tz * t * t, (.2 - t * .07) * s, (.23 - t * .07) * s, h / n * 1.02, i % 2 ? '#8a8072' : '#7e7466', 10, FOSCO); }
    m.cil(x + tx, h + .4 * s, z + tz, .1 * s, .14 * s, 1 * s, '#6a8a3e', 10, FOSCO); const nf = leve ? 9 : 14;
    for (let i = 0; i < nf; i++){ const a = i / nf * TAU + R2() * .3, el = .75 - (i % 3) * .42, L = 1.5 * s, c = V.corLin(pega2(['#6a8238', '#7c9242', '#586e2e'])); let px = x + tx, py = h + .8 * s, pz = z + tz, e = el;
      for (let q = 0; q < 3; q++){ const dx = Math.cos(a) * Math.cos(e) * L, dy = Math.sin(e) * L, dz = Math.sin(a) * Math.cos(e) * L, bx = -Math.sin(a) * .5 * s, bz = Math.cos(a) * .5 * s, u0 = .5 + q / 6, u1 = .5 + (q + 1) / 6, P = [[px - bx, py, pz - bz, u0, 0], [px + dx - bx, py + dy, pz + dz - bz, u1, 0], [px + dx + bx, py + dy, pz + dz + bz, u1, 1], [px + bx, py, pz + bz, u0, 1]]; for (const w of [0, 1, 2, 0, 2, 3]){ const g = P[w]; f.v(g[0], g[1], g[2], Math.cos(a) * .35, .9, Math.sin(a) * .35, c, g[3], g[4]); } px += dx; py += dy; pz += dz; e -= .55; } }
  }
  function arvore(x, z, k, tipo){
    const s = k || rnd(.85, 1.25); R(); const dupla = R() < .6; circulo(x, z, .35 * s, 6, 'arvore');
    if (tipo === 'palma'){ palmeira(x, z, s); return; }
    const m = malhaEm(x, z), q = R2(), flor = tipo !== 'mata' && q < .16, tons = flor ? IPE[Math.floor(R2() * 3)] : VERDES[Math.floor(R2() * 3)], h = 2.7 * s, inc = (R2() - .5) * .14, n = leve ? 12 : tipo === 'mata' ? 16 : 30, casca = flor ? '#7a6a5a' : '#5e4e3e';
    m.cil(x, h / 2, z, .13 * s, .22 * s, h, casca, 8, {rz: inc, r: .95}).cil(x, .12, z, .2 * s, .36 * s, .26, casca, 8, FOSCO); for (let i = 0; i < 3; i++){ const a = i / 3 * TAU + q * 6; m.cil(x + Math.cos(a) * .45 * s, h + .4 * s, z + Math.sin(a) * .45 * s, .04 * s, .1 * s, 1.5 * s, casca, 6, {rz: -Math.cos(a) * .7, rx: Math.sin(a) * .7, r: .95}); }
    copa(x, h + 1.15 * s, z, 1.75 * s, 1.35 * s, n, .78 * s, tons); if (dupla) copa(x + .7 * s, h + 1.9 * s, z - .35 * s, 1.15 * s, .95 * s, n >> 1, .7 * s, tons);
    if (tipo !== 'mata') malhaEm(x, z, 'ao').poli([[x - 1.1, .15, z - 1.1], [x + 1.1, .15, z - 1.1], [x + 1.1, .15, z + 1.1], [x - 1.1, .15, z + 1.1]], '#000000', {uv: [[0, .55], [1, .55], [1, .55], [0, .55]]});
  }

  /* ---------- rua: postes, fiação, bancos, lixeiras, orelhões ---------- */
  const comFio = new Set();
  function poste(x, z, ax, az, fio){
    const m = malhaEm(x, z), c = malhaEm(x, z, 'concreto'), AL = {r: .5, mt: .5};
    if (fio){ c.cil(x, 4.4, z, .11, .17, 8.8, '#cfcac0', 8); m.caixa(x, 8.3, z, az ? .1 : 1.7, .12, az ? 1.7 : .1, '#6a5644', FOSCO); for (const q of [-.7, 0, .7]) m.cil(x + (az ? 0 : q), 8.44, z + (az ? q : 0), .035, .05, .16, '#6a3a28', 6, {r: .3}); comFio.add(Math.round(x * 10) + ',' + Math.round(z * 10)); if (R2() < .2) m.cil(x - ax * .42, 7, z - az * .42, .3, .3, .95, '#8a8e90', 12, METAL).caixa(x - ax * .2, 7, z - az * .2, .3, .1, .3, '#5a5e62', METAL); }
    else m.cil(x, 3.3, z, .06, .1, 6.6, '#3c4046', 10, AL).cil(x, .3, z, .15, .18, .6, '#34383e', 10, AL);
    m.cil(x + ax * .62, 6.5, z + az * .62, .035, .045, 1.35, '#3c4046', 8, {rz: ax * -1.42, rx: az * 1.42, r: .5, mt: .5}).caixa(x + ax * 1.4, 6.56, z + az * 1.4, ax ? .72 : .28, .1, az ? .72 : .28, '#4a4e54', AL).caixa(x + ax * 1.42, 6.5, z + az * 1.42, ax ? .54 : .2, .03, az ? .54 : .2, '#ffdcae', {r: .3, e: 1});
    circulo(x, z, .18, 6.6, 'poste');
  }
  function fiacao(){
    const p = [], n = leve ? 4 : 8, vao = (x0, z0, x1, z1) => { const ax = x0 === x1; for (const [q, y, f] of [[-.7, 8.5, .55], [0, 8.5, .6], [.7, 8.5, .55], [.12, 7.4, .8], [.12, 7.15, .95]]){ let a = null; for (let i = 0; i <= n; i++){ const t = i / n, b = [mist(x0, x1, t) + (ax ? q : 0), y - f * 4 * t * (1 - t), mist(z0, z1, t) + (ax ? 0 : q)]; if (a) p.push(...a, ...b); a = b; } } };
    const tem = (x, z) => comFio.has(Math.round(x * 10) + ',' + Math.round(z * 10));
    for (let b = 0; b < 8; b++) for (const s of [-1, 1]) for (let k = 0; k < 15; k++){ const c = BC(b) + s * 32.6, t = -300 + k * 40; if (tem(c, t) && tem(c, t + 40)) vao(c, t, c, t + 40); if (tem(t, c) && tem(t + 40, c)) vao(t, c, t + 40, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); grupo.add(new T.LineSegments(g, mats.fio));
  }
  function banco_(x, z, r){ const m = malhaEm(x, z), b = (dx, y, dz, w, h, d, c, o) => m.caixa(x + (r ? dz : dx), y, z + (r ? dx : dz), r ? d : w, h, r ? w : d, c, o); for (const q of [-.17, 0, .17]) b(0, .46, q, 1.8, .045, .14, '#8a5a34', {r: .6}); for (const q of [.62, .8]) b(0, q, -.27, 1.8, .12, .04, '#8a5a34', {r: .6}); for (const s of [-.75, .75]){ b(s, .23, 0, .06, .46, .46, '#24272a', METAL); b(s, .66, -.25, .05, .5, .05, '#24272a', METAL); } }
  function orelhao(x, z, rx, rz){ const m = malhaEm(x, z), c = pega2(['#1f6ab8', '#e07a1c']); m.cil(x, .75, z, .05, .06, 1.5, '#8a8e92', 8, METAL).caixa(x + rx * .05, 1.45, z + rz * .05, rx ? .16 : .3, .42, rx ? .3 : .16, '#2a5aa0', {r: .4}).bola(x - rx * .1, 1.62, z - rz * .1, .52, c, {sy: 1.05, sx: rx ? .72 : 1, sz: rz ? .72 : 1, seg: 14, r: .25}).bola(x + rx * .1, 1.6, z + rz * .1, .46, '#16181a', {sx: rx ? .66 : .94, sz: rz ? .66 : .94, seg: 12, r: .6}); circulo(x, z, .4, 2.1, 'poste'); }
  function lixeira(x, z){ malhaEm(x, z).cil(x, .72, z, .2, .15, .52, pega2(['#2f7a3a', '#2f7a3a', '#d87a20']), 12, {r: .5}).cil(x, .99, z, .21, .21, .05, '#22262a', 12, {r: .5}).cil(x + .22, .5, z, .03, .03, 1, '#5a5e62', 6, METAL); }
  function esquina(bi, bj){ const x = BC(bi) + 32.2, z = BC(bj) + 32.2, m = malhaEm(x, z); m.cil(x, 1.5, z, .03, .035, 3, '#8a8e92', 8, METAL); for (const [i, l, y] of [[bi + 1, 1, 2.85], [9 + bj + 1, 0, 2.58]]){ const [nx, nz] = LADO[l]; m.caixa(x, y, z, nx ? .03 : 1.12, .25, nx ? 1.12 : .03, '#d8dadc', METAL); painelM(i, x + nx * .02, y, z + nz * .02, 1.08, .21, l); painelM(i, x - nx * .02, y, z - nz * .02, 1.08, .21, l + 2); } }
  function container(x, z, w, d, n){
    const m = malhaEm(x, z), t = malhaEm(x, z, 'zinco');
    for (let k = 0; k < n; k++){ const c = pega(['#c84a3a', '#3a7ac8', '#e8a83a', '#3aa86a', '#8a4ac8', '#d0d0d0', '#2a6a7a']), y = 1.36 + k * 2.62, e = sombreia(c, .75); t.caixa(x, y, z, w - .08, 2.5, d - .08, clareia(c, .06)); for (const a of [-1, 1]){ for (const b of [-1, 1]){ m.caixa(x + a * (w / 2 - .07), y, z + b * (d / 2 - .07), .16, 2.58, .16, e, {r: .5}); } for (const q of [-1.24, 1.24]){ m.caixa(x, y + q, z + a * (d / 2 - .05), w, .12, .12, e, {r: .5}).caixa(x + a * (w / 2 - .05), y + q, z, .12, .12, d, e, {r: .5}); } for (const q of [-.55, -.2, .2, .55]) m.cil(x + a * (w / 2 + .01), y, z + q, .02, .02, 2.3, '#b8bcbe', 5, METAL); } }
    sombraBase(x, z, w, d); solido(x - w / 2, z - d / 2, x + w / 2, z + d / 2, n * 2.62, 'predio');
  }
  function carroParado(tipo, cor, x, z, h){ if (cor === null && !VD[tipo].pol) R(); const v = veiculo(tipo, cor); v.g.position.set(x, .12, z); v.g.rotation.y = h; grupo.add(v.g); caixaRot(x, z, v.W, v.L, h, 1.6, 'carro'); return v; }
  function linhasVagas(x0, x1, z, comp, passo){ const m = malhaEm((x0 + x1) / 2, z, 'tinta'); for (let x = x0; x <= x1; x += passo) m.quad([x - .07, .137, z - comp / 2], [x + .07, .137, z - comp / 2], [x + .07, .137, z + comp / 2], [x - .07, .137, z + comp / 2], '#e8e8e0'); }

  /* ---------- modelos ---------- */
  const PAL_CIV = ['#9a1f22', '#1f3f78', '#e4e6e8', '#1a1b1e', '#a4a8ac', '#8a8e94', '#2c4a3a', '#4a2430', '#b8bcc0', '#3c4650', '#f0f1f2', '#5a4c3e'];
  const {VD, pessoa, veiculo: fazVeic, arma} = criaModelos(V, texTexto), veiculo = (tipo, cor) => fazVeic(tipo, cor || VD[tipo].pol || pega2(PAL_CIV));

  /* ---------- chão, mar e ruas ---------- */
  { const g = new Malha(), a = new Malha(), P = (m, x0, z0, x1, z1, y, c) => m.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], c);
    P(g, -1700, -1700, 336, 1700, -.06, '#e4e8d8'); grupo.add(g.mesh('grama')); P(a, 336, -1700, 2200, 1700, -.7, '#1c4f63'); grupo.add(a.mesh('agua'));
    const c = malhaEm(330, 0, 'concreto'); c.caixa(337, -.3, 0, 3, 1.1, 760, '#c4c0b6'); for (let z = -326; z <= 326; z += 4) malhaEm(334, z).caixa(336.4, .7, z, .1, .95, .1, '#d8dadc', METAL); for (let z = -326; z < 326; z += 40) for (const y of [.65, 1.12]) malhaEm(334, z).cil(336.4, y, z + 20, .035, .035, 40, '#d8dadc', 6, {rx: PI / 2, r: .4, mt: .6}); }
  const cBranco = '#e2e2da', cAmar = '#e0ac28', faixaChao = (x0, z0, x1, z1, y, c) => malhaEm((x0 + x1) / 2, (z0 + z1) / 2, 'tinta').quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], c);
  for (let i = 0; i < NR; i++){
    const c = RX(i); for (let k = -1; k <= 8; k++){ // avenidas inteiras, ruas só entre elas: nada se sobrepõe
      const a = k < 0 ? -327 : RX(k) - 7, b = k < 0 ? -327 : k === 8 ? 327 : RX(k + 1) - 7; if (k >= 0) malhaEm(c, (a + b) / 2, 'asfalto').quad([c - 7, .02, a], [c - 7, .02, b], [c + 7, .02, b], [c + 7, .02, a], '#ffffff');
      if (k >= 0 && k < 8) malhaEm(RX(k) + 40, c, 'asfalto').quad([RX(k) + 7, .02, c - 7], [RX(k) + 7, .02, c + 7], [RX(k + 1) - 7, .02, c + 7], [RX(k + 1) - 7, .02, c - 7], '#ffffff');
    }
    for (let k = 0; k < 8; k++){
      const a = RX(k) + 12.4, b = RX(k + 1) - 12.4; for (let t = a; t < b; t += 6){ const e = Math.min(t + 3, b); faixaChao(c - .07, t, c + .07, e, .03, cAmar); faixaChao(t, c - .07, e, c + .07, .03, cAmar); }
      for (const s of [-6.55, 6.55]){ faixaChao(c + s - .06, a, c + s + .06, b, .03, cBranco); faixaChao(a, c + s - .06, b, c + s + .06, .03, cBranco); }
      faixaChao(c + .2, a - .5, c + 6.6, a - .1, .03, cBranco); faixaChao(c - 6.6, b + .1, c - .2, b + .5, .03, cBranco); faixaChao(a - .5, c - 6.6, a - .1, c - .2, .03, cBranco); faixaChao(b + .1, c + .2, b + .5, c + 6.6, .03, cBranco);
      for (let q = 0; q < 3; q++){ const t = a + R2() * (b - a), s = (R2() - .5) * 10, w = .8 + R2() * 1.6, l = 1 + R2() * 4; if (R2() < .5) faixaChao(c + s - w / 2, t, c + s + w / 2, t + l, .026, '#17181a'); else faixaChao(t, c + s - w / 2, t + l, c + s + w / 2, .026, '#17181a'); }
      for (const [x, z] of [[c + 2.2, a + R2() * 50], [a + R2() * 50, c - 2.2]]) malhaEm(x, z).cil(x, .025, z, .36, .36, .02, '#4a4c4e', 16, {r: .7, mt: .2});
    }
  }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NR; j++){ const x = RX(i), z = RX(j); for (let q = -4; q <= 4; q++){ const o = q * 1.35; for (const s of [-1, 1]){ const a = s > 0 ? 8.2 : -11.2; faixaChao(x + o - .3, z + a, x + o + .3, z + a + 3, .031, cBranco); faixaChao(x + a, z + o - .3, x + a + 3, z + o + .3, .031, cBranco); } } }

  /* porta de vidro dupla com moldura, virada para s (±z) */
  function portaVidro(x, z, s, w){ const m = malhaEm(x, z); m.caixa(x, 1.55, z, w + .3, 3.1, .16, '#3a3e44', T3).caixa(x, 1.5, z + s * .07, w, 2.9, .06, '#22323c', {r: .05, mt: .5, e: .3}).caixa(x, 1.5, z + s * .11, .07, 2.9, .06, '#4a4e54', T3).caixa(x, 2.4, z + s * .11, w, .06, .06, '#4a4e54', T3); for (const q of [-.16, .16]) m.caixa(x + q, 1.25, z + s * .15, .03, .6, .04, '#d0d4d8', T3); }
  /* ---------- quarteirões ---------- */
  const PASTEL = ['#e8d8b8', '#d8e0e8', '#e8c8b0', '#c8d8c0', '#f0e0c8', '#e0d0e0', '#d0c8b8', '#f0e8d8'];
  const VIVA = ['#e8a05a', '#d86a5a', '#5ab4a8', '#e8d05a', '#a87ae8', '#7ac85a', '#e8e0d0', '#5a8ae8', '#e87aa0', '#c8b48a'];
  const CINZA = ['#8a929c', '#a8acb0', '#6a7684', '#b8b0a0', '#7a8a9a', '#9aa4ae', '#c0b8a8', '#5a6a7a', '#9a8a7a'];
  const TELHA = ['#a8503a', '#8a4a3a', '#6a6a6a', '#9a6a4a'];
  const BLOCOS = [];
  for (let bi = 0; bi < 8; bi++) for (let bj = 0; bj < 8; bj++){
    const cx = BC(bi), cz = BC(bj), tipo = ESP[bi + ',' + bj] || bairroDe(bi, bj), m = malhaEm(cx, cz);
    BLOCOS.push({bi, bj, cx, cz, tipo});
    const fino = tipo === 'centro' || tipo === 'praca' || tipo === 'banco';
    malhaEm(cx, cz, fino ? 'portuguesa' : 'calcada').caixa(cx, .06, cz, 66, .12, 66, '#ffffff'); for (const s of [-1, 1]) malhaEm(cx, cz, 'concreto').caixa(cx + s * 32.86, .07, cz, .3, .15, 66.02, '#e8e4da').caixa(cx, .07, cz + s * 32.86, 66.02, .15, .3, '#e8e4da');
    const chaoCor = {centro: '#9a9890', jardins: '#5e8a44', vila: '#8a7a6a', industrial: '#7a7670', porto: '#6e6e6c', oeste: '#7e8a64', delegacia: '#9a9a96', hospital: '#9a9a96', banco: '#a8a49c', praca: '#5a8a44', shopping: '#8e8c88', mercado: '#8e8c88', posto: '#8e8c88', cadeia: '#8a8680', parque: '#5a8e46'}[tipo];
    const verde = tipo === 'jardins' || tipo === 'oeste' || tipo === 'praca' || tipo === 'parque';
    malhaEm(cx, cz, verde ? 'grama' : ['shopping', 'mercado', 'posto', 'porto', 'industrial'].includes(tipo) ? 'asfalto' : 'concreto').caixa(cx, .065, cz, 58, .13, 58, verde ? '#ffffff' : ['shopping', 'mercado', 'posto', 'porto', 'industrial'].includes(tipo) ? '#ffffff' : clareia(chaoCor, .45));
    const fio = ['jardins', 'vila', 'industrial', 'porto', 'oeste'].includes(tipo); esquina(bi, bj); lixeira(cx - 32.1, cz + 9); lixeira(cx + 12, cz - 32.1); if (R2() < .45) orelhao(cx + 32.1, cz - 12, 1, 0); if (R2() < .3) orelhao(cx - 12, cz + 32.1, 0, 1);
    // postes nas calçadas
    for (const s of [-1, 1]){ poste(cx + s * 32.6, cz - 20, s, 0, fio); poste(cx + s * 32.6, cz + 20, s, 0, fio); poste(cx - 20, cz + s * 32.6, 0, s, fio); poste(cx + 20, cz + s * 32.6, 0, s, fio); }
    if (tipo === 'jardins' || tipo === 'oeste' || tipo === 'praca' || tipo === 'parque') for (const s of [-1, 1]){ arvore(cx + s * 32.4, cz, .8); arvore(cx, cz + s * 32.4, .8); }
    const L = (dx, dz) => [cx + dx, cz + dz];
    if (tipo === 'centro'){
      const perto = 1 - Math.min(1, Math.max(Math.abs(cx), Math.abs(cz)) / 200);
      if (R() < .22){ const w = rnd(40, 50), d = rnd(40, 50); predio(cx, cz, w, d, rnd(30, 50) + perto * 30, pega(CINZA), {topo: true, terreo: true}); }
      else for (const a of [-1, 1]) for (const b of [-1, 1]){ const [x, z] = L(a * 14.5, b * 14.5); predio(x, z, rnd(20, 26), rnd(20, 26), rnd(12, 26) + perto * rnd(8, 40), pega(CINZA), {topo: R() < .7, terreo: true}); }
    } else if (tipo === 'jardins'){
      for (const a of [-1, 1]) for (const b of [-1, 1]){
        const [x, z] = L(a * 14, b * 14); casa(x, z, rnd(11, 15), rnd(9, 12), rnd(3.6, 6.5), pega(PASTEL), pega(TELHA));
        arvore(x + a * 11, z + b * 11); if (R() < .5) arvore(x - a * 11, z + b * 11, .9);
      }
    } else if (tipo === 'vila'){
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]){
        const [x, z] = L(a * 18.6, b * 18.6), w = rnd(10, 14), d = rnd(10, 14), h = rnd(3, 7.5);
        sobrado(x, z, w, d, h, pega(VIVA));
      }
    } else if (tipo === 'industrial'){
      casa(cx, cz - 13, 50, 22, 9, pega(['#b0a890', '#9aa0a8', '#a8a090']), '#8a8e92', {rh: 2.5});
      casa(cx, cz + 15, 46, 18, 8, pega(['#b0a890', '#9aa0a8', '#a8a090']), '#7a7e82', {rh: 2});
      m.caixa(cx - 10, 2.2, cz - 1.95, 8, 4.4, .1, '#5a6066', METAL).caixa(cx + 10, 2.2, cz - 1.95, 8, 4.4, .1, '#5a6066', METAL); for (const s of [-10, 10]) for (let q = 0; q < 9; q++) m.caixa(cx + s, .4 + q * .48, cz - 1.88, 8, .05, .06, '#3e4348', METAL);
    } else if (tipo === 'porto'){
      for (const a of [-1, 1]) for (let k = -1; k <= 1; k++) for (const b of [-1, 1]) container(cx + a * 15, cz + k * 16 + b * 1.4, 12.2, 2.5, 1 + ri(3));
    } else if (tipo === 'oeste'){
      for (const a of [-1, 1]) for (const b of [-1, 1]){
        const [x, z] = L(a * 14.5, b * 14.5);
        if (R() < .5) predio(x, z, rnd(16, 24), rnd(16, 24), rnd(8, 22), pega(CINZA.concat(PASTEL)), {topo: R() < .5, terreo: R2() < .5}); else { casa(x, z, rnd(11, 14), rnd(10, 13), rnd(3.5, 6), pega(PASTEL), pega(TELHA)); arvore(x + a * 10, z - b * 10); }
      }
    } else if (tipo === 'delegacia'){
      predio(40, 56, 42, 22, 9.5, '#e6eaee', {topo: true, borda: '#16388c', est: 0, base: 3.1, puro: true});
      m.caixa(40, 3.35, 56, 42.3, .6, 22.3, '#16388c', {r: .4}); for (let q = -18; q <= 18; q += 4.5) if (Math.abs(q) > 6) abertura(40, 56, 42, 22, 2, q, 1.75, 2.2, 1.4, {grade: true}); for (const s of [-1, 1]) for (let q = -7; q <= 7; q += 4.6) abertura(40, 56, 42, 22, s > 0 ? 1 : 3, q, 1.75, 2, 1.4, {grade: true});
      m.caixa(40, 4.2, 43.4, 12, .3, 3.4, '#eef1f4', {r: .5}).caixa(40, 4.2, 41.68, 12.04, .34, .06, '#16388c', {r: .4}).cil(35, 2.1, 42.2, .16, .16, 4.2, '#c8ccd0', 14, T3).cil(45, 2.1, 42.2, .16, .16, 4.2, '#c8ccd0', 14, T3).caixa(40, 4.03, 43.2, 5, .03, .5, '#fff2dc', {e: .9}); malhaEm(40, 40, 'concreto').caixa(40, .16, 43.4, 12, .1, 3.6, '#dcd8d0');
      portaVidro(40, 44.94, -1, 4.2);
      placa('DELEGACIA DE POLÍCIA', 40, 7.3, 44.8, PI, 16, 2, '#1a3a8a', '#ffffff');
      for (const [q, a, b, c] of [[56.6, '#1f8a3c', '#f0c820', '#1a3a8a'], [59.4, '#f0f2f4', '#16388c', '#d8a820']]){ m.cil(q, 5, 40, .045, .07, 10, '#d8dcde', 10, T3).bola(q, 10.05, 40, .09, '#d8b040', T3).caixa(q + .86, 9.25, 40, 1.65, 1.1, .02, a, FOSCO).bola(q + .86, 9.25, 40, .42, b, {sz: .05, sx: 1.5, r: .9}).bola(q + .86, 9.25, 40, .24, c, {sz: .14, r: .9}); }
      linhasVagas(14, 30, 30, 5, 4); linhasVagas(50, 66, 30, 5, 4);
      carroParado('viatura', null, 16, 30, 0); carroParado('viatura', null, 24, 30, 0); carroParado('suv', null, 56, 30, 0); carroParado('viatura', null, 64, 30, 0);
      local('Delegacia', 40, 14, []);
    } else if (tipo === 'hospital'){
      predio(-120, 134, 44, 24, 15, '#eef0f0', {topo: true, borda: '#b82a2a', est: 0, base: 3.6, puro: true});
      m.caixa(-120, 4.2, 120.2, 12, .3, 4, '#eef1f4', {r: .5}).caixa(-120, 4.03, 120, 5, .03, .5, '#f4f8ff', {e: .9}); for (const q of [-125.6, -114.4]) m.cil(q, 2.1, 118.6, .16, .16, 4.1, '#c8ccd0', 14, T3); portaVidro(-120, 121.94, -1, 5); for (let q = -18; q <= 18; q += 4.5) if (Math.abs(q) > 6) abertura(-120, 134, 44, 24, 2, q, 1.9, 2.4, 1.5);
      placa('HOSPITAL', -120, 9.5, 121.8, PI, 12, 2.2, '#ffffff', '#c83a3a');
      placa('+', -134, 12, 121.8, PI, 2.4, 2.4, '#c83a3a', '#ffffff'); placa('+', -106, 12, 121.8, PI, 2.4, 2.4, '#c83a3a', '#ffffff');
      carroParado('ambul', null, -100, 112, PI / 2);
    } else if (tipo === 'banco'){
      predio(-40, -52, 36, 22, 20, '#5a7a9a', {topo: true, pis: 3.4, jh: 2, est: 1, base: 5.2, corBase: '#d8d2c4'});
      for (let k = -2; k <= 2; k++){ m.cil(-40 + k * 6, 2.5, -40.2, .38, .45, 5, '#e0dacb', 20, {r: .6}).caixa(-40 + k * 6, .3, -40.2, 1.1, .4, 1.1, '#cfc8b8', FOSCO).caixa(-40 + k * 6, 4.85, -40.2, 1.1, .3, 1.1, '#cfc8b8', FOSCO); circulo(-40 + k * 6, -40.2, .45, 5, 'coluna'); }
      m.caixa(-40, 5.25, -40.2, 34, .6, 3, '#e0dacb', {r: .6}); portaVidro(-40, -40.94, 1, 4.6); for (const q of [-12, -6.5, 6.5, 12]) abertura(-40, -52, 36, 22, 0, q, 2.3, 3, 2.6);
      placa('BANCO SÃO BENTO', -40, 7.2, -40.85, 0, 16, 2, '#0a3a2a', '#ffd84a');
      local('Banco São Bento', -40, -30, ['banco']);
    } else if (tipo === 'praca'){
      malhaEm(cx, cz, 'portuguesa').caixa(cx, .14, cz, 6, .03, 58, '#ffffff').caixa(cx - 16, .14, cz, 26, .03, 6, '#ffffff').caixa(cx + 16, .14, cz, 26, .03, 6, '#ffffff').cil(cx, .145, cz, 8.4, 8.4, .036, '#ffffff', 36); m.caixa(cx + 13, 1.35, cz + 22, 4.4, 2.5, 2.6, '#2a6a4a', {r: .4}).caixa(cx + 13, 2.7, cz + 22, 5, .16, 3.4, '#1e4a34', {r: .4}).caixa(cx + 13, 1.6, cz + 23.32, 3.8, 1.2, .06, '#c8b070', {r: .5, e: .35}); solido(cx + 10.8, cz + 20.7, cx + 15.2, cz + 23.3, 2.8, 'predio'); painelM(23, cx + 13, 2.45, cz + 23.36, 3.4, .4, 0);
      const pd = malhaEm(cx, cz, 'concreto'); pd.cil(cx, .4, cz, 4.3, 4.5, .8, '#e0dcd2', 36).cil(cx, 1.5, cz, .35, .6, 2, '#e0dcd2', 16).cil(cx, 2.5, cz, 1.9, .5, .4, '#e0dcd2', 24).cil(cx, 3.2, cz, .2, .3, 1.2, '#e0dcd2', 12).cil(cx, 3.9, cz, .9, .25, .26, '#e0dcd2', 18); malhaEm(cx, cz, 'agua').cil(cx, .82, cz, 3.8, 3.8, .04, '#3a7a8a', 32).cil(cx, 2.71, cz, 1.7, 1.7, .02, '#3a7a8a', 24); FONTES.push({x: cx, z: cz});
      circulo(cx, cz, 4.4, .8, 'fonte');
      for (let k = 0; k < 10; k++){ const a = k / 10 * TAU + .3; arvore(cx + Math.cos(a) * rnd(18, 24), cz + Math.sin(a) * rnd(18, 24), 0, k % 5 === 2 ? 'palma' : ''); }
      for (const s of [-1, 1]){ banco_(cx + s * 8, cz + 5, 0); banco_(cx + s * 8, cz - 5, 0); banco_(cx + 5, cz + s * 8, 1); banco_(cx - 5, cz + s * 8, 1); }
      local('Praça da Matriz', cx, cz + 10, ['trafico', 'furto', 'vandalismo', 'assalto']); local('Praça da Matriz', cx - 12, cz - 6, ['trafico', 'furto', 'vandalismo']);
    } else if (tipo === 'shopping'){
      predio(120, 132, 54, 32, 13, '#d8d0c8', {topo: true, borda: '#7a2450', jh: 2.4, pis: 5, terreo: true, liso: true}); for (let q = -24; q <= 24; q += 8) m.caixa(120 + q, 8.6, 115.9, .5, 8.6, .4, '#7a2450', {r: .5});
      placa('SHOPPING SÃO BENTO', 120, 10.5, 115.8, PI, 22, 2.4, '#8a2a5a', '#ffffff');
      portaVidro(120, 115.9, -1, 8); m.caixa(120, 3.5, 114.6, 10, .2, 2.6, '#7a2450', {r: .4});
      linhasVagas(96, 144, 100, 5, 4.2);
      carroParado('carro', '#c83a3a', 104.2, 100, 0); carroParado('hatch', '#3a6ac8', 116.8, 100, PI); carroParado('carro', '#e8e8e8', 133.6, 100, 0);
      local('Shopping São Bento', 120, 108, ['furto', 'assalto', 'roubo_carro']);
    } else if (tipo === 'mercado'){
      predio(-200, -52, 40, 22, 7, '#e8d8b0', {topo: true, borda: '#b82e20', jh: 2, pis: 8, terreo: true, liso: true});
      placa('SUPERMERCADO', -200, 5.6, -40.85, 0, 14, 2, '#c83a2a', '#ffffff');
      portaVidro(-200, -40.94, 1, 6);
      linhasVagas(-220, -180, -26, 5, 4.4); carroParado('pickup', '#4a6a3a', -211.2, -26, PI); carroParado('hatch', '#e8c84a', -193.6, -26, 0);
      local('Supermercado Bom Preço', -200, -36, ['loja', 'furto']);
    } else if (tipo === 'posto'){
      m.caixa(120, 5.65, -182, 24, .7, 14, '#f0f2f2', {r: .35}).caixa(120, 5.42, -182, 24.1, .24, 14.1, '#1f8a44', {r: .3, e: .7}); for (const a of [-7, 0, 7]) for (const b of [-3.4, 3.4]) m.caixa(120 + a, 5.28, -182 + b, 1.6, .05, .8, '#f4fbff', {e: .95}); malhaEm(120, -182, 'concreto').caixa(120, .14, -182, 22, .05, 13, '#d4d2cc');
      for (const a of [-1, 1]) for (const b of [-1, 1]){ m.cil(120 + a * 9, 2.7, -182 + b * 4.5, .28, .28, 5.4, '#d8d8d8'); circulo(120 + a * 9, -182 + b * 4.5, .3, 5.4, 'coluna'); }
      for (const a of [-1, 0, 1]){ m.caixa(120 + a * 6, .2, -182, 1.6, .24, 1.2, '#e0c030', FOSCO).caixa(120 + a * 6, 1.1, -182, 1, 1.7, .56, '#1f8a44', {r: .3}).caixa(120 + a * 6, 1.5, -182, .8, .5, .6, '#0c1216', {r: .1, e: .1}).caixa(120 + a * 6, 2.05, -182, 1.04, .24, .6, '#f4f6f4', {r: .3}); for (const s of [-1, 1]) m.cil(120 + a * 6 + s * .52, 1, -182, .02, .02, 1.1, '#101214', 6).caixa(120 + a * 6 + s * .54, 1.4, -182, .06, .24, .1, s > 0 ? '#c02020' : '#d8b020', {r: .4}); solido(119.5 + a * 6, -182.3, 120.5 + a * 6, -181.7, 1.6, 'bomba'); }
      predio(120, -214, 22, 12, 4.5, '#f0e8d8', {jh: 1.8, pis: 6, topo: true, borda: '#1f8a44', terreo: true, liso: true});
      placa('POSTO AURORA', 120, 6.4, -174.9, 0, 10, 1.6, '#2a8a4a', '#ffffff'); placa('CONVENIÊNCIA', 120, 3.6, -207.85, 0, 8, 1.2, '#ffffff', '#2a8a4a');
      local('Posto Aurora', 112, -200, ['loja', 'roubo_carro']);
    } else if (tipo === 'parque'){
      malhaEm(-200, 200, 'concreto').cil(-200, .16, 200, 14.7, 14.9, .1, '#c8c0ae', 48); malhaEm(-200, 200, 'agua').cil(-200, .2, 200, 14.1, 14.1, .06, '#2a5f5a', 48); circulo(-200, 200, 13.6, .4, 'lago');
      malhaEm(-200, 176, 'calcada').caixa(-200, .15, 176, 4, .03, 16, '#e8dcc0');
      for (let k = 0; k < 16; k++){ const a = k / 16 * TAU, r = rnd(17, 26); arvore(-200 + Math.cos(a) * r, 200 + Math.sin(a) * r, 0, k % 4 === 1 ? 'palma' : ''); }
      banco_(-206, 182, 0); banco_(-194, 182, 0);
      local('Parque do Lago', -200, 178, ['trafico', 'assalto', 'furto']);
    } else if (tipo === 'cadeia'){
      const parede = '#b8b0a0', h = 6;
      solido(253.4, -306, 254.6, -284, h, 'muro'); solido(253.4, -276, 254.6, -254, h, 'muro');
      solido(305.4, -306, 306.6, -254, h, 'muro'); solido(254, -306.6, 306, -305.4, h, 'muro'); solido(254, -254.6, 306, -253.4, h, 'muro');
      malhaEm(cx, cz, 'concreto').caixa(254, h / 2, -295, 1.2, h, 22, parede).caixa(254, h / 2, -265, 1.2, h, 22, parede).caixa(306, h / 2, -280, 1.2, h, 52.4, parede).caixa(280, h / 2, -306, 52, h, 1.2, parede).caixa(280, h / 2, -254, 52, h, 1.2, parede);
      for (const [x0, z0, x1, z1] of [[254, -306, 254, -254], [306, -306, 306, -254], [254, -306, 306, -306], [254, -254, 306, -254]]) for (let t = 0; t <= 1.0001; t += 1 / 26) m.caixa(mist(x0, x1, t), h + .35, mist(z0, z1, t), .08, .7, .08, '#5a5a5a', METAL);
      if (!leve) for (const [x0, z0, x1, z1] of [[254, -306, 254, -254], [306, -306, 306, -254], [254, -306, 306, -306], [254, -254, 306, -254]]) for (let t = 0; t < 52; t += .55) m.poe(new T.TorusGeometry(.3, .014, 3, 8), mist(x0, x1, t / 52), h + .55, mist(z0, z1, t / 52), '#a8acb0', {ry: x0 === x1 ? .35 : PI / 2 + .35, r: .3, mt: .8});
      malhaEm(254, -280, 'concreto').caixa(254, h + .8, -280, 1.6, 1.6, 9.6, '#b0aa9c'); for (let q = -3.7; q <= 3.71; q += .37) m.cil(254, 3, -280 + q, .035, .035, 6, '#3a3e44', 6, METAL); for (const q of [.5, 3, 5.6]) m.caixa(254, q, -280, .1, .12, 7.6, '#3a3e44', METAL);
      placa('PRESÍDIO ESTADUAL', 253.1, h + .8, -280, -PI / 2, 9.2, 1.4, '#3a3a3a', '#ffd84a');
      for (const [x, z] of [[254, -306], [306, -306], [254, -254], [306, -254]]){
        const tc = malhaEm(x, z, 'concreto'); tc.cil(x, 4.5, z, 1.4, 1.7, 9, '#c8c0b0', 16).caixa(x, 9.4, z, 3.7, 1, 3.7, '#b8b0a0').caixa(x, 11.3, z, 4.4, .3, 4.4, '#8a8680'); for (const a of [-1, 1]) for (const b of [-1, 1]) m.caixa(x + a * 1.75, 10.5, z + b * 1.75, .14, 1.4, .14, '#3a3e42', METAL);
        m.caixa(x, 10.5, z, 3.4, 1.2, 3.4, '#1c2830', {r: .06, mt: .5, e: .22}).bola(x, 11.8, z, .3, '#fff4dc', {e: 1}); circulo(x, z, 1.7, 9, 'torre');
      }
      predio(297, -280, 14, 44, 6.5, '#a8a294', {jh: .6, pis: 3.2, ini: 2.4, liso: true}); for (let q = -20; q <= 20; q += 2.6) for (const y of [2.2, 5.2]) for (const l of [1, 3]) if (y > 3 || l === 1) abertura(297, -280, 14, 44, l, q, y, 1, .6, {grade: true, caixilho: '#5a5e62'});
      for (let z = -300; z <= -260; z += 1.1) m.caixa(289.92, 1.4, z, .1, 2.6, .08, '#3a3a3a');
      for (let z = -300; z <= -260; z += 5.5) m.caixa(289.9, 1.4, z, .14, 2.8, .2, '#6a6a6a');
      predio(263, -296, 12, 9, 4.2, '#c8c0b0', {jh: 1, pis: 5, topo: true, borda: '#4a4a4a', liso: true}); for (const q of [-4, 4]) abertura(263, -296, 12, 9, 0, q, 1.7, 1.8, 1.2, {grade: true});
      m.caixa(263, 1.2, -291.45, 1.6, 2.4, .1, '#3a2a1e'); placa('ADMINISTRAÇÃO', 263, 3.3, -291.4, 0, 6, .9, '#3a3a3a', '#ffffff');
      m.caixa(276, .14, -272, 18, .02, 24, '#a8a094');
      m.cil(270, 1.6, -262, .08, .08, 3.2, '#666').cil(282, 1.6, -262, .08, .08, 3.2, '#666');
    }
  }
  // fileira de árvores e morros em volta da cidade (o mar fica a leste)
  for (let t = -340; t <= 340; t += 9){ arvore(-342 + rnd(-2, 2), t, 0, 'mata'); arvore(t, -342 + rnd(-2, 2), 0, 'mata'); arvore(t, 342 + rnd(-2, 2), 0, 'mata'); }
  { // serra ao fundo (some do lado do mar)
    const mm = new Malha(), na = leve ? 64 : 128, as = Array.from({length: na + 1}, (_, i) => i / na * TAU), rs = [370, 420, 480, 560, 660, 780, 920, 1100], on = (a, k, f) => Math.sin(a * k + f) * .5 + .5;
    mm.grade(as, rs, (a, r) => { const x = Math.cos(a) * r, z = Math.sin(a) * r, t = (r - 370) / 730, m = lim((300 - x) / 260, 0, 1), q = on(a, 5, r * .006) * .5 + on(a, 13, r * .011 + 2) * .3 + on(a, 29, r * .02 + 4) * .2; return [x, -3 + m * Math.pow(t, .8) * (40 + q * 170) * (1 - Math.pow(t, 6) * .3), z]; }, (i, j) => [['#93a87c', '#879e74', '#7b946c'][(i * 7 + j * 3) % 3]], p => [p[0], -900, p[2]]);
    grupo.add(mm.mesh('grama')); }
  fiacao();

  for (const m of pedacos.values()) if (m.p.length) grupo.add(m.mesh(m.tipo));
  grupo.updateMatrixWorld(true); grupo.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) o.matrixAutoUpdate = false; });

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

  return {grupo, mats, Malha, BL, NR, LIM, PR, RX, BC, BLOCOS, DP, HOSP, CAD, LOCAIS, AVS, RUAS, ESP, PLACAS, FONTES,
    empurra, raio, visivel, solido, circulo, consulta, endereco, bairroEm, blocoDe, bairroDe, no, noPerto, vizinhos, calcada, pontoRua, naRua,
    pessoa, veiculo, VD, arma, placa, texTexto, lim, mist};
}
