/* Rolê de Skate — modelo 3D do skatista e do skate. O corpo é posto por juntas (IK de pernas e braços):
   cada pose é um punhado de números, então qualquer pose mistura com qualquer outra.
   Espaço do modelo: +z = frente do skate, +y = cima. Base regular olha para -x (pé esquerdo na frente); goofy espelha. */
(function(){
'use strict';
const D = window.RS, T = window.THREE; if (!T) return;
const V = (x, y, z) => new T.Vector3(x, y, z), Y = V(0, 1, 0), PI = Math.PI;
const std = (cor, o) => new T.MeshStandardMaterial(Object.assign({color: cor, roughness: .78, metalness: .02}, o));

/* cápsula afinada ao longo de +y, de 0 a len */
function capsula(r1, r2, len, seg){
  const p = []; for (let i = 0; i <= 5; i++){ const a = -PI / 2 + i / 5 * PI / 2; p.push(new T.Vector2(Math.max(.0001, Math.cos(a) * r1), Math.sin(a) * r1)); }
  for (let i = 0; i <= 5; i++){ const a = i / 5 * PI / 2; p.push(new T.Vector2(Math.max(.0001, Math.cos(a) * r2), len + Math.sin(a) * r2)); }
  return new T.LatheGeometry(p, seg || 12);
}
const torno = (pts, seg) => new T.LatheGeometry(pts.map(q => new T.Vector2(Math.max(.0001, q[0]), q[1])), seg || 18, PI);
const tela = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
const escurece = (cor, k) => '#' + new T.Color(cor).multiplyScalar(k).getHexString();

/* ===== Skate ===== */
D.criaSkate = function(sk){
  const g = new T.Group(), L = .86, HL = L / 2, NZ = 30, NX = 6;
  const achar = (l, id) => l.find(x => x.id === id) || l[0];
  const trk = achar(D.TRUCKS, sk.truck), rod = achar(D.RODAS, sk.roda), lix = achar(D.LIXAS, sk.lixa);
  const meia = z => { const a = Math.abs(z), k = HL - .115; return a < k ? .114 : Math.sqrt(Math.max(0, 1 - Math.pow((a - k) / .115, 2))) * .114; };
  const alt = (z, x) => { const a = Math.max(0, Math.abs(z) - .25); return .098 + a * a * 2.1 + a * .1 + (x / .114) * (x / .114) * .008; };
  const face = cima => {
    const pos = [], uv = [], ix = [];
    for (let i = 0; i <= NZ; i++) for (let j = 0; j <= NX; j++){
      const z = -HL * Math.cos(PI * i / NZ), w = Math.max(.002, meia(z)), x = -w + 2 * w * j / NX;
      pos.push(x, alt(z, x) + (cima ? .014 : 0), z); uv.push(.5 - x / .228, .5 + z / L);
    }
    for (let i = 0; i < NZ; i++) for (let j = 0; j < NX; j++){ const a = i * (NX + 1) + j, b = a + 1, c = a + NX + 1, d = c + 1; cima ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); return q;
  };
  const borda = () => { const pos = [], ix = []; for (const s of [-1, 1]) for (let i = 0; i <= NZ; i++){ const z = -HL * Math.cos(PI * i / NZ), x = s * Math.max(.002, meia(z)); pos.push(x, alt(z, x), z, x, alt(z, x) + .014, z); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < NZ; i++){ const a = k * (NZ + 1) * 2 + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setIndex(ix); q.computeVertexNormals(); return q; };
  const arte = new T.CanvasTexture(D.arteShape(sk.shape, document.createElement('canvas'))); arte.anisotropy = 8;
  const lixaT = tela(64, 256, (c, w, h) => { c.fillStyle = lix.cor; c.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++){ c.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.16)'; c.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4); } if (lix.id === 'l5'){ const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ff4d8e'); q.addColorStop(1, '#ffd23f'); c.globalAlpha = .7; c.fillStyle = q; c.fillRect(0, 0, w, h); } });
  const put = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  put(face(true), std('#ffffff', {map: lixaT, roughness: 1}));
  put(face(false), std('#ffffff', {map: arte, roughness: .42}));
  put(borda(), std('#d9a766', {side: T.DoubleSide}));
  const metal = std(trk.cor, {metalness: .55, roughness: .32}), gum = std(rod.cor, {roughness: .45, emissive: rod.luz ? rod.cor : '#000', emissiveIntensity: .9}), nuc = std('#39404c');
  g.userData.rodas = [];
  for (const z of [-.255, .255]){
    put(new T.BoxGeometry(.06, .035, .1), metal).position.set(0, .08, z);
    const e = put(new T.CylinderGeometry(.014, .014, .2, 8), metal); e.rotation.z = PI / 2; e.position.set(0, .04, z);
    for (const x of [-.095, .095]){ const w = put(new T.CylinderGeometry(.036, .036, .045, 14), gum); w.rotation.z = PI / 2; w.position.set(x, .036, z); const n = put(new T.CylinderGeometry(.013, .013, .048, 8), nuc); n.rotation.z = PI / 2; n.position.copy(w.position); g.userData.rodas.push(w); }
  }
  return g;
};

/* ===== Rosto e roupa em canvas ===== */
function rosto(v){
  const pele = D.PELES[v.pele], esc = escurece(pele, .72), cab = D.CABELOS_COR[v.corCabelo];
  return tela(1024, 512, (c, w, h) => {
    c.fillStyle = pele; c.fillRect(0, 0, w, h);
    const X = 256, Yo = 262;
    const el = (x, y, rx, ry, f, rot) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, 7); c.fill(); };
    c.globalAlpha = .28; el(X - 84, Yo + 42, 30, 18, '#ff5a4d'); el(X + 84, Yo + 42, 30, 18, '#ff5a4d'); c.globalAlpha = 1;
    if (v.barba === 'cheia'){ c.fillStyle = cab; c.beginPath(); c.moveTo(X - 150, Yo - 10); c.quadraticCurveTo(X - 122, Yo + 62, X - 50, Yo + 58); c.quadraticCurveTo(X, Yo + 40, X + 50, Yo + 58); c.quadraticCurveTo(X + 122, Yo + 62, X + 150, Yo - 10); c.lineTo(X + 170, Yo + 210); c.lineTo(X - 170, Yo + 210); c.fill(); }
    if (v.barba === 'cavanha'){ el(X, Yo + 116, 34, 34, cab); el(X, Yo + 64, 46, 11, cab); el(X - 41, Yo + 88, 9, 30, cab); el(X + 41, Yo + 88, 9, 30, cab); }
    if (v.barba === 'bigode'){ el(X - 24, Yo + 64, 30, 11, cab, -.15); el(X + 24, Yo + 64, 30, 11, cab, .15); }
    for (const s of [-1, 1]){
      const x = X + s * 56;
      el(x, Yo - 6, 30, 33, '#fff'); el(x + s * -3, Yo - 2, 18, 21, D.OLHOS[v.olhos]); el(x + s * -3, Yo - 1, 9, 11, '#0c0a0a'); el(x + 4 - s * 3, Yo - 10, 6, 7, '#fff');
      c.strokeStyle = '#1a1210'; c.lineWidth = v.cilios ? 8 : 5; c.lineCap = 'round'; c.beginPath(); c.ellipse(x, Yo - 6, 31, 33, 0, PI * 1.08, PI * 1.92); c.stroke();
      if (v.cilios){ c.lineWidth = 5; for (let k = 0; k < 3; k++){ c.beginPath(); c.moveTo(x + s * (20 + k * 5), Yo - 30 + k * 8); c.lineTo(x + s * (32 + k * 5), Yo - 44 + k * 9); c.stroke(); } }
      c.strokeStyle = v.cabelo === 'careca' ? escurece(pele, .45) : escurece(cab, .8); c.lineWidth = 11; c.beginPath(); const b = v.expr === 'serio' ? 9 : -5; c.moveTo(x - s * 26, Yo - 50 + b); c.quadraticCurveTo(x, Yo - 66, x + s * 32, Yo - 54); c.stroke();
    }
    c.lineCap = 'round';
    if (v.expr === 'serio'){ c.strokeStyle = escurece(pele, .45); c.lineWidth = 8; c.beginPath(); c.moveTo(X - 26, Yo + 86); c.quadraticCurveTo(X, Yo + 80, X + 26, Yo + 86); c.stroke(); }
    else { c.fillStyle = '#7a1f26'; c.beginPath(); c.moveTo(X - 40, Yo + 74); c.quadraticCurveTo(X, Yo + 88, X + 40, Yo + 74); c.quadraticCurveTo(X + 22, Yo + 118, X, Yo + 118); c.quadraticCurveTo(X - 22, Yo + 118, X - 40, Yo + 74); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(X - 34, Yo + 77); c.quadraticCurveTo(X, Yo + 90, X + 34, Yo + 77); c.lineTo(X + 28, Yo + 88); c.quadraticCurveTo(X, Yo + 98, X - 28, Yo + 88); c.fill();
      if (v.expr === 'lingua'){ el(X + 6, Yo + 122, 17, 25, '#ff7a8e'); c.strokeStyle = '#d24f66'; c.lineWidth = 3; c.beginPath(); c.moveTo(X + 6, Yo + 108); c.lineTo(X + 6, Yo + 134); c.stroke(); } }
    if (v.marca === 'sardas') for (let i = 0; i < 16; i++) el(X + (i % 2 ? 1 : -1) * (50 + (i * 37) % 60), Yo + 28 + (i * 23) % 26, 3.4, 3.4, esc);
    if (v.marca === 'curativo'){ c.save(); c.translate(X + 92, Yo + 34); c.rotate(-.5); c.fillStyle = '#f2d3a2'; c.fillRect(-34, -12, 68, 24); c.fillStyle = '#e3b87c'; c.fillRect(-12, -12, 24, 24); c.restore(); }
    if (v.marca === 'tinta'){ c.fillStyle = '#39f0e0'; c.fillRect(X - 112, Yo + 30, 48, 10); c.fillStyle = '#ff5bd0'; c.fillRect(X - 108, Yo + 47, 48, 10); c.fillStyle = '#39f0e0'; c.fillRect(X + 64, Yo + 30, 48, 10); c.fillStyle = '#ff5bd0'; c.fillRect(X + 60, Yo + 47, 48, 10); }
  });
}
function tecido(v){
  const cor = D.CORES[v.corCima], e = D.CORES[v.corEstampa];
  return tela(1024, 512, (c, w, h) => {
    c.fillStyle = cor; c.fillRect(0, 0, w, h);
    if (v.cima === 'xadrez'){ // camisa aberta sobre camiseta branca
      for (let x = 0; x < w; x += 64){ c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x, 0, 30, h); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x + 44, 0, 6, h); }
      for (let y = 0; y < h; y += 64){ c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, y, w, 30); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(0, y + 44, w, 6); }
      c.fillStyle = '#f6f4ee'; c.fillRect(w / 2 - 70, 0, 140, h);
    }
    const desenha = (X, k) => {
      c.save(); c.translate(X, 250); c.scale(k, k); c.fillStyle = e; c.strokeStyle = e; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (v.estampa === 'raio'){ c.beginPath(); c.moveTo(22, -110); c.lineTo(-58, 18); c.lineTo(-6, 18); c.lineTo(-26, 112); c.lineTo(60, -28); c.lineTo(6, -28); c.closePath(); c.fill(); }
      if (v.estampa === 'dez'){ c.font = '900 190px "Bricolage Grotesque",Impact,sans-serif'; c.fillText('10', 0, 8); }
      if (v.estampa === 'miolim'){ c.font = '900 84px "Bricolage Grotesque",sans-serif'; c.fillText('miolim', 0, 62); c.fillStyle = '#e9b75f'; c.beginPath(); c.arc(-44, -40, 36, 0, 7); c.fill(); c.fillStyle = '#ff7f8e'; c.beginPath(); c.moveTo(10, -80); c.lineTo(48, -10); c.lineTo(-28, -10); c.fill(); c.fillStyle = '#5ad2e6'; c.fillRect(28, -62, 56, 56); }
      if (v.estampa === 'caveira'){ c.beginPath(); c.arc(0, -18, 78, 0, 7); c.fill(); c.fillRect(-44, 40, 88, 46); c.fillStyle = cor; c.beginPath(); c.arc(-30, -14, 21, 0, 7); c.arc(30, -14, 21, 0, 7); c.fill(); c.beginPath(); c.moveTo(0, 12); c.lineTo(-13, 36); c.lineTo(13, 36); c.fill(); for (let i = -1; i < 2; i++) c.fillRect(i * 26 - 3, 52, 6, 34); }
      c.restore();
    };
    if (v.estampa === 'listras'){ c.fillStyle = e; for (let y = 60; y < h; y += 92) c.fillRect(0, y, w, 40); }
    else if (v.estampa === 'chama'){ c.fillStyle = e; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 64){ c.quadraticCurveTo(x + 8, h - 170, x + 22, h - 230 - (x * 7 % 90)); c.quadraticCurveTo(x + 48, h - 150, x + 64, h - 60); } c.lineTo(w, h); c.fill(); }
    else if (v.estampa === 'tiedye'){ for (const X of [w / 2, 0, w]) for (let a = 14; a > 0; a--){ c.fillStyle = a % 3 === 0 ? cor : a % 3 === 1 ? e : '#fff'; c.globalAlpha = .8; c.beginPath(); for (let t = 0; t <= 40; t++){ const q = t / 40 * 2 * PI, rr = a * 24 + Math.sin(q * 9 + a) * 13; c.lineTo(X + Math.cos(q) * rr, 250 + Math.sin(q) * rr); } c.fill(); } c.globalAlpha = 1; }
    else { desenha(w / 2, .95); if (v.estampa === 'dez' || v.estampa === 'caveira'){ desenha(0, 1.1); desenha(w, 1.1); } }
    if (v.cima === 'moletom'){ c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 6; c.beginPath(); c.moveTo(w / 2 - 130, h - 30); c.lineTo(w / 2 - 92, h - 130); c.lineTo(w / 2 + 92, h - 130); c.lineTo(w / 2 + 130, h - 30); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.moveTo(w / 2 - 34, 0); c.lineTo(w / 2 - 40, 130); c.moveTo(w / 2 + 34, 0); c.lineTo(w / 2 + 40, 130); c.stroke(); }
    if (v.cima === 'jaqueta'){ c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, h - 56, w, 56); c.fillStyle = '#e8ecf2'; c.fillRect(w / 2 - 6, 0, 12, h); }
  });
}

const PORTES = {magro: {o: .165, p: .145, c: .12, b: .9}, medio: {o: .185, p: .165, c: .135, b: 1}, forte: {o: .215, p: .195, c: .16, b: 1.2}, curvas: {o: .172, p: .158, c: .112, b: .95, q: 1.22}};
const COXA = .42, CANELA = .42, BRA = .275, ANTE = .265;

D.criaSkatista = function(vis, sk){
  const v = Object.assign({}, D.VIS0, vis), raiz = new T.Group(), corpo = new T.Group(); raiz.add(corpo);
  const pr = PORTES[v.porte] || PORTES.medio, pele = std(D.PELES[v.pele], {roughness: .62}), corC = D.CORES[v.corCima], corB = D.CORES[v.corBaixo];
  const tx = tecido(v); if (v.goofy){ tx.wrapS = T.RepeatWrapping; tx.repeat.x = -1; }
  const pano = std('#fff', {map: tx, side: T.DoubleSide}), manga = v.cima === 'xadrez' ? std(escurece(corC, .86)) : std(v.cima === 'jaqueta' ? escurece(corC, .8) : corC), calca = std(corB, {roughness: .9}), cab = std(D.CABELOS_COR[v.corCabelo], {roughness: .85});
  const mesh = (pai, geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; pai.add(o); return o; };
  const seg = () => { const g = new T.Group(); corpo.add(g); return g; };

  /* tronco: origem no quadril; +z = peito, +x = lado esquerdo */
  const tron = seg(), solto = v.cima === 'moletom' || v.cima === 'jaqueta' ? 1.1 : 1, q = pr.q || 1;
  const t1 = mesh(tron, torno([[pr.p * .6 * q, -.1], [pr.p * 1.06 * q * solto, -.09], [pr.p * 1.02 * q * solto, .0], [pr.c * 1.14 * solto, .17], [pr.p * 1.02 * solto, .33], [pr.o * .93 * solto, .43], [pr.o * .7, .505], [.062, .545]]), pano); t1.scale.z = .7;
  const quad = mesh(tron, new T.SphereGeometry(pr.p * 1.0 * q, 14, 10), calca, 0, -.085, 0); quad.scale.set(.95, .62, .7);
  mesh(tron, new T.CylinderGeometry(.052, .06, .13, 10), pele, 0, .57, .005);
  if (v.porte === 'curvas'){ for (const s of [-1, 1]){ const b = mesh(tron, new T.SphereGeometry(.07, 12, 10), v.cima === 'xadrez' ? std('#f6f4ee') : manga, s * .064, .335, .068); b.scale.set(1, .95, .85); } }
  if (v.cima === 'moletom'){ const c = mesh(tron, new T.TorusGeometry(.1, .05, 8, 16), manga, 0, .52, -.045); c.rotation.x = 1.25; c.scale.set(1.1, 1, 1); }
  if (v.cima === 'jaqueta'){ const c = mesh(tron, new T.TorusGeometry(.078, .026, 8, 16), std(escurece(corC, .55)), 0, .54, 0); c.rotation.x = PI / 2; }
  const ex = std(D.CORES[v.corExtra]);
  if (v.costas === 'mochila'){ const m = mesh(tron, new T.SphereGeometry(.15, 14, 12), ex, 0, .25, -.2); m.scale.set(1, 1.35, .62); const b = mesh(tron, new T.SphereGeometry(.09, 12, 10), std(escurece(D.CORES[v.corExtra], .75)), 0, .18, -.28); b.scale.set(1, .9, .5); for (const s of [-1, 1]){ const a = mesh(tron, new T.TorusGeometry(.14, .017, 6, 16, PI), b.material, s * .1, .33, 0); a.rotation.set(0, PI / 2, 0); a.rotation.y = s > 0 ? PI / 2 : PI / 2; a.scale.set(.95, 1.2, 1); } }
  if (v.costas === 'corrente'){ const o = std('#ffd25a', {metalness: .8, roughness: .25}); const c = mesh(tron, new T.TorusGeometry(.105, .011, 6, 24), o, 0, .45, .055); c.rotation.x = 1.0; const p = mesh(tron, new T.CylinderGeometry(.036, .036, .012, 16), o, 0, .345, .142); p.rotation.x = PI / 2; }
  if (v.costas === 'asas'){ const wt = tela(256, 256, (c) => { const k = [D.CORES[v.corExtra], '#ff5bd0', '#ffd23f', '#39f0e0']; for (let i = 0; i < 4; i++){ c.fillStyle = k[i]; c.strokeStyle = '#101018'; c.lineWidth = 7; c.beginPath(); c.moveTo(6, 120); c.quadraticCurveTo(90, 8 + i * 48, 244 - i * 30, 22 + i * 58); c.quadraticCurveTo(170, 100 + i * 40, 6, 160); c.closePath(); c.fill(); c.stroke(); } });
    for (const s of [-1, 1]){ const gg = new T.PlaneGeometry(.62, .62); gg.translate(.31, 0, 0); const a = mesh(tron, gg, new T.MeshStandardMaterial({map: wt, transparent: true, alphaTest: .3, side: T.DoubleSide, emissive: '#fff', emissiveMap: wt, emissiveIntensity: .25}), s * .05, .34, -.13); a.scale.x = s; a.rotation.y = s * .45; a.name = 'asa'; } }

  /* cabeça: +z = rosto */
  const cabe = seg(); cabe.scale.setScalar(1.06);
  const cr = mesh(cabe, new T.SphereGeometry(.142, 28, 22), std('#fff', {map: rosto(v), roughness: .6}), 0, .04, 0); cr.scale.set(.95, 1.1, 1);
  if (v.goofy){ cr.material.map.wrapS = T.RepeatWrapping; cr.material.map.repeat.x = -1; cr.material.map.offset.x = .5; }
  const nz = mesh(cabe, new T.SphereGeometry(.023, 10, 8), pele, 0, .02, .142); nz.scale.set(.95, .9, .9);
  for (const s of [-1, 1]){ const o = mesh(cabe, new T.SphereGeometry(.032, 10, 8), pele, s * .135, .03, -.005); o.scale.set(.5, 1, .8); }
  const chapeu = v.cabeca && v.cabeca !== 'fone' && v.cabeca !== 'coroa';
  const calota = (r, th, m, y, z, rx) => { const o = mesh(cabe, new T.SphereGeometry(r, 24, 14, 0, PI * 2, 0, th), m, 0, y, z); o.rotation.x = rx; return o; };
  if (v.cabelo !== 'careca'){
    const c = calota(v.cabelo === 'raspado' ? .1475 : .156, PI * .56, cab, .05, -.008, -.42); c.scale.set(.97, 1.06, 1.02);
    if (!chapeu && (v.cabelo === 'curto')){ for (let i = 0; i < 9; i++){ const a = -1 + i / 4, o = mesh(cabe, new T.SphereGeometry(.05, 8, 6), cab, Math.sin(a) * .1, .165 + (i % 2) * .014, .07 * Math.cos(a) + .012); o.scale.set(1, .75, 1.1); } }
    if (v.cabelo === 'black'){ if (!chapeu) for (let i = 0; i < 40; i++){ const a = i * 2.4, y = 1 - i / 40 * 1.35, r = Math.sqrt(Math.max(0, 1 - y * y)); const z = Math.sin(a) * r; if (z > .45 && y < .55) continue; mesh(cabe, new T.SphereGeometry(.072, 8, 6), cab, Math.cos(a) * r * .16, .09 + y * .15, z * .15 - .025); } else for (let i = 0; i < 14; i++){ const a = PI + (i / 13 - .5) * 3.6; mesh(cabe, new T.SphereGeometry(.062, 8, 6), cab, Math.sin(a) * .145, .03 + (i % 2) * .035, Math.cos(a) * .135); } }
    if (v.cabelo === 'longo'){ const o = mesh(cabe, torno([[.12, .1], [.155, 0], [.16, -.14], [.125, -.27], [.03, -.31]], 16), cab, 0, .03, -.035); o.scale.z = .75; const m = mesh(cabe, new T.SphereGeometry(.06, 8, 6), cab, .07, .16, .085); m.scale.set(1.3, .7, .8); m.visible = !chapeu; }
    if (v.cabelo === 'rabo'){ mesh(cabe, new T.SphereGeometry(.045, 10, 8), cab, 0, .12, -.155); const o = mesh(cabe, capsula(.05, .018, .25), cab, 0, .12, -.18); o.rotation.x = PI + .5; o.name = 'mexe'; }
    if (v.cabelo === 'coque'){ mesh(cabe, new T.SphereGeometry(.068, 12, 10), cab, 0, chapeu ? .04 : .21, chapeu ? -.18 : -.06); }
    if (v.cabelo === 'dreads' || v.cabelo === 'trancas'){ const n = v.cabelo === 'dreads' ? 15 : 8, l = v.cabelo === 'dreads' ? .24 : .33; for (let i = 0; i < n; i++){ const a = PI + (i / (n - 1) - .5) * 4; const o = mesh(cabe, capsula(.021, .013, l - (i % 3) * .03, 7), cab, Math.sin(a) * .135, .09, Math.cos(a) * .135 - .01); o.rotation.set(PI - Math.cos(a) * .16, 0, Math.sin(a) * .16); if (v.cabelo === 'trancas') mesh(o, new T.SphereGeometry(.02, 8, 6), std(['#ffd23f', '#ff5fa8', '#39c9e6'][i % 3]), 0, l - (i % 3) * .03, 0); } }
    if (v.cabelo === 'moicano' && !chapeu) for (let i = 0; i < 9; i++){ const a = -.75 + i * .3; const o = mesh(cabe, new T.ConeGeometry(.04, .17, 8), cab, 0, .05 + Math.cos(a) * .2, -Math.sin(a) * .2); o.rotation.x = -a; o.scale.x = .55; }
  }
  const chm = std(D.CORES[v.corCabeca], {roughness: .7}), chd = std(escurece(D.CORES[v.corCabeca], .7));
  if (v.cabeca === 'bone' || v.cabeca === 'boneTras'){ const g = new T.Group(); cabe.add(g); if (v.cabeca === 'boneTras') g.rotation.y = PI; const tr = v.cabeca === 'boneTras';
    const c = mesh(g, new T.SphereGeometry(.164, 24, 12, 0, PI * 2, 0, PI * .5), chm, 0, .085, tr ? .0 : -.006); c.scale.set(.98, .92, 1.03); const a = mesh(g, new T.CylinderGeometry(.115, .115, .012, 20, 1, false, -PI / 2, PI), chd, 0, .088, .115); a.scale.set(1.05, 1, 1.2); a.rotation.x = .12; mesh(g, new T.SphereGeometry(.015, 8, 6), chd, 0, .235, 0); }
  if (v.cabeca === 'gorro'){ const c = calota(.168, PI * .53, chm, .07, -.006, -.14); c.scale.y = 1.08; const b = mesh(cabe, new T.TorusGeometry(.152, .025, 8, 24), chd, 0, .088, -.004); b.rotation.x = PI / 2 - .14; mesh(cabe, new T.SphereGeometry(.04, 10, 8), chd, 0, .26, -.03); }
  if (v.cabeca === 'bucket'){ const o = mesh(cabe, torno([[.0, .25], [.125, .25], [.158, .11], [.235, .045], [.232, .035], [.15, .09]], 22), chm); o.material.side = T.DoubleSide; }
  if (v.cabeca === 'capacete'){ const c = calota(.178, PI * .52, std(D.CORES[v.corCabeca], {roughness: .25}), .06, -.008, -.1); c.scale.set(.98, 1.02, 1.06); for (let i = -1; i < 2; i++){ const f = mesh(cabe, new T.BoxGeometry(.018, .012, .12), std('#15181e'), i * .055, .238 - Math.abs(i) * .012, 0); f.castShadow = false; } for (const s of [-1, 1]){ const f = mesh(cabe, new T.CylinderGeometry(.006, .006, .2, 6), std('#15181e'), s * .115, -.02, .03); f.rotation.z = s * .5; } }
  if (v.cabeca === 'fone'){ const a = mesh(cabe, new T.TorusGeometry(.17, .014, 8, 24, PI), chm, 0, .05, 0); for (const s of [-1, 1]){ const f = mesh(cabe, new T.CylinderGeometry(.052, .052, .045, 16), chm, s * .165, .035, 0); f.rotation.z = PI / 2; } a.scale.y = 1.12; }
  if (v.cabeca === 'coroa'){ const o = std('#ffcf3a', {metalness: .75, roughness: .25}); const b = mesh(cabe, new T.CylinderGeometry(.13, .12, .05, 20, 1, true), o, 0, .2, 0); b.material.side = T.DoubleSide; for (let i = 0; i < 7; i++){ const a = i / 7 * PI * 2; mesh(cabe, new T.ConeGeometry(.026, .07, 4), o, Math.sin(a) * .128, .255, Math.cos(a) * .128); mesh(cabe, new T.SphereGeometry(.012, 8, 6), std(['#ff4d5e', '#39c9e6', '#9be15d'][i % 3]), Math.sin(a) * .132, .2, Math.cos(a) * .132); } }
  if (v.oculos){ const le = v.oculos === 'grau' ? new T.MeshStandardMaterial({color: '#cfeaff', transparent: true, opacity: .28, roughness: .1}) : v.oculos === 'escuro' ? std('#0b0d12', {roughness: .12, metalness: .3}) : std('#ff5bd0', {roughness: .08, metalness: .7, emissive: '#5a1aff', emissiveIntensity: .5}); const ar = std(v.oculos === 'neon' ? '#39f0e0' : '#15181e');
    for (const s of [-1, 1]){ const l = mesh(cabe, new T.CylinderGeometry(.042, .042, .008, 18), le, s * .052, .046, .138); l.rotation.set(PI / 2, 0, -s * .0); l.rotation.z = -s * .28; const a = mesh(cabe, new T.TorusGeometry(.042, .006, 6, 20), ar, s * .052, .046, .14); a.rotation.y = s * .28; const p = mesh(cabe, new T.BoxGeometry(.006, .008, .14), ar, s * .128, .05, .06); p.rotation.y = -s * .14; } mesh(cabe, new T.BoxGeometry(.026, .007, .007), ar, 0, .05, .147); }

  /* membros */
  const B = pr.b, longa = ['moletom', 'xadrez', 'jaqueta'].includes(v.cima), lg = {jeans: 1, bermuda: 1.2, larga: 1.35, cargo: 1.2}[v.baixo] || 1;
  const bracos = [], pernas = [];
  for (const s of [1, -1]){ // 1 = esquerdo
    const a = seg(), b = seg(), m = seg();
    mesh(a, capsula(.052 * B, .042 * B, BRA), longa ? manga : pele);
    if (longa) a.children[0].scale.set(1.18, 1, 1.18); else if (v.cima === 'camiseta') mesh(a, capsula(.07 * B, .064 * B, BRA * .5), manga);
    mesh(b, capsula(.042 * B, .031 * B, ANTE * (longa ? .95 : 1)), longa ? manga : pele); if (longa) b.children[0].scale.set(1.25, 1, 1.25);
    if (v.prot === 'kit') mesh(b, new T.SphereGeometry(.06, 10, 8), std('#15181e'), 0, .0, 0);
    const pm = mesh(m, new T.SphereGeometry(.042, 12, 10), pele, 0, .035, 0); pm.scale.set(.75, 1.15, 1); const dd = mesh(m, capsula(.013, .011, .04, 6), pele, 0, .03, .035); dd.rotation.x = .8; const ds = mesh(m, new T.SphereGeometry(.03, 10, 8), pele, 0, .075, -.004); ds.scale.set(.7, 1.1, 1.15);
    bracos.push({a, b, m});
    const c = seg(), d = seg(), p = seg();
    mesh(c, capsula(.082 * lg * B * .98, .06 * lg, COXA), calca);
    if (v.baixo === 'bermuda'){ mesh(d, capsula(.052, .037, CANELA), pele); mesh(d, capsula(.074, .078, .1), calca); mesh(d, new T.CylinderGeometry(.043, .047, .1, 12), std('#f4f1ea'), 0, CANELA - .1, 0); }
    else { mesh(d, capsula(.058 * lg, (v.baixo === 'larga' ? .078 : .05) * lg, CANELA - .03), calca); }
    if (v.baixo === 'cargo') mesh(c, new T.BoxGeometry(.06, .13, .11), std(escurece(corB, .85)), s * .075, .24, 0);
    if (v.prot){ const j = mesh(d, new T.SphereGeometry(.076, 12, 8), std('#15181e'), 0, .0, .022); j.scale.set(1, 1.15, .95); const h2 = mesh(d, new T.SphereGeometry(.045, 10, 8), std('#e8ecf2'), 0, .0, .065); h2.scale.set(1, 1.1, .6); }
    /* tênis: bico em +z */
    const tn = std(D.CORES[v.corTenis]), sola = std(v.tenis === 'neon' ? '#7dff5b' : '#f7f4ec', v.tenis === 'neon' ? {emissive: '#5dff3b', emissiveIntensity: .8} : {});
    const fm = new T.Shape(); fm.moveTo(-.1, 0); fm.lineTo(.135, 0); fm.quadraticCurveTo(.17, .045, .1, .062); fm.lineTo(.02, .1); fm.lineTo(-.0, v.tenis === 'alto' ? .16 : .115); fm.lineTo(-.095, v.tenis === 'alto' ? .165 : .12); fm.quadraticCurveTo(-.115, .06, -.1, 0);
    const gx = new T.ExtrudeGeometry(fm, {depth: .055, bevelEnabled: true, bevelSize: .016, bevelThickness: .018, bevelSegments: 3, curveSegments: 6}); gx.rotateY(-PI / 2); gx.translate(.0275, .014, 0); mesh(p, gx, tn);
    const so = new T.Shape(); so.moveTo(-.11, 0); so.lineTo(.13, 0); so.quadraticCurveTo(.165, .012, .16, .03); so.lineTo(-.118, .03); so.closePath();
    const gs = new T.ExtrudeGeometry(so, {depth: .064, bevelEnabled: true, bevelSize: .012, bevelThickness: .016, bevelSegments: 2, curveSegments: 4}); gs.rotateY(-PI / 2); gs.translate(.032, .004, 0); mesh(p, gs, sola);
    for (let i = 0; i < 3; i++) mesh(p, new T.BoxGeometry(.052, .007, .009), std('#fff'), 0, .098 + i * -.011, .04 + i * .017).castShadow = false;
    pernas.push({c, d, p});
  }
  corpo.scale.set(v.goofy ? -1 : 1, 1, 1); raiz.scale.setScalar(v.alt);
  const skate = D.criaSkate(sk); corpo.add(skate);

  /* ===== Pose ===== */
  const A1 = V(), A2 = V(), A3 = V(), tu = V(), f1 = V(), l1 = V(), f2 = V(), l2 = V(), up2 = V(), M = new T.Matrix4(), pole = V(), dir = V(), mid = V(), fim = V(), tmp = V(), pp = V();
  function ik(o1, o2, ini, alvo, a, b, po){
    dir.subVectors(alvo, ini); let L = dir.length(); dir.multiplyScalar(1 / (L || 1)); L = Math.min(L, a + b - .002); L = Math.max(L, Math.abs(a - b) + .02);
    const k = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - k * k));
    pp.copy(po).addScaledVector(dir, -po.dot(dir)); if (pp.lengthSq() < 1e-5) pp.set(1, 0, 0); pp.normalize();
    mid.copy(ini).addScaledVector(dir, k).addScaledVector(pp, h); fim.copy(ini).addScaledVector(dir, L);
    o1.position.copy(ini); alinha(o1, tmp.subVectors(mid, ini), pp); o2.position.copy(mid); alinha(o2, tmp.subVectors(fim, mid), pp);
  }
  const bx = V(), by = V(), bz = V();
  function alinha(o, d, frente){ by.copy(d).normalize(); bz.copy(frente).addScaledVector(by, -frente.dot(by)); if (bz.lengthSq() < 1e-6) bz.set(0, 0, 1).addScaledVector(by, -by.z); bz.normalize(); bx.crossVectors(by, bz); M.makeBasis(bx, by, bz); o.quaternion.setFromRotationMatrix(M); }
  const eixo = (ang, f, l) => { f.set(Math.sin(ang), 0, Math.cos(ang)); l.set(Math.cos(ang), 0, -Math.sin(ang)); };

  /* P: ver D.POSES; b: {yaw,pitch,rola,y,x,z} do skate */
  function pose(P, b){
    skate.position.set(b.x || 0, (b.y || 0), b.z || 0); skate.rotation.set(0, 0, 0, 'YXZ'); skate.rotation.set(b.pitch || 0, b.yaw || 0, b.rola || 0, 'YXZ');
    // gira em torno do centro do shape, não das rodas
    tmp.set(0, .09, 0).applyEuler(skate.rotation); skate.position.x -= tmp.x; skate.position.y += .09 - tmp.y; skate.position.z -= tmp.z;
    skate.updateMatrix();
    eixo(P.pel, f1, l1); eixo(P.che, f2, l2);
    A1.set(P.hx, P.hy, P.hz);
    tu.set(0, 1, 0).addScaledVector(f2, P.lean); tu.z += P.side; tu.normalize(); if (P.tomba) tu.applyAxisAngle(l1, P.tomba);
    // base do tronco
    bz.copy(f2).addScaledVector(tu, -f2.dot(tu)).normalize(); bx.crossVectors(tu, bz); M.makeBasis(bx, tu, bz); tron.position.copy(A1); tron.quaternion.setFromRotationMatrix(M);
    const tf = f2.copy(bz), tl = l2.copy(bx);
    // cabeça
    up2.copy(tu).lerp(Y, .55).normalize(); cabe.position.copy(A1).addScaledVector(tu, .6).addScaledVector(up2, .075).addScaledVector(tf, .015);
    eixo(P.hea, bz, bx); bz.y = -P.hpi; bz.addScaledVector(up2, -bz.dot(up2)).normalize(); bx.crossVectors(up2, bz); M.makeBasis(bx, up2, bz); cabe.quaternion.setFromRotationMatrix(M);
    for (let i = 0; i < 2; i++){
      const s = i ? -1 : 1, h = i ? P.hr : P.hl, gb = i ? P.gr : P.gl, kb = i ? P.kr : P.kl, B1 = bracos[i], L1 = pernas[i];
      A2.copy(A1).addScaledVector(tu, .455).addScaledVector(tl, s * (pr.o * .98));
      A3.copy(A2).addScaledVector(tl, s * h[0]).addScaledVector(tu, h[1]).addScaledVector(tf, h[2]);
      if (gb && kb > 0){ tmp.set(gb[0], gb[1] == null ? .1 : gb[1], gb[2]).applyMatrix4(skate.matrix); A3.lerp(tmp, kb); }
      pole.set(0, -.35, 0).addScaledVector(tl, s * .55).addScaledVector(tf, -.7);
      ik(B1.a, B1.b, A2, A3, BRA, ANTE, pole); B1.m.position.copy(fim); B1.m.quaternion.copy(B1.b.quaternion);
      // perna: alvo é o tornozelo
      const fo = i ? P.fr : P.fl, so = i ? P.sr : P.sl, ya = i ? P.yr : P.yl;
      A2.copy(A1).addScaledVector(l1, s * .085 * q).addScaledVector(tu, -.06);
      up2.set(0, 1, 0);
      tmp.set(fo[0], fo[1], fo[2]); A3.copy(tmp);
      if (so < 1){ tmp.applyMatrix4(skate.matrix); A3.lerp(tmp, 1 - so); dir.set(0, 1, 0).applyEuler(skate.rotation); up2.lerp(dir, 1 - so).normalize(); }
      L1.p.position.copy(A3);
      f1.set(Math.sin(ya), 0, Math.cos(ya)); if (so < 1){ dir.copy(f1).applyEuler(skate.rotation); f1.lerp(dir, 1 - so); }
      bz.copy(f1).addScaledVector(up2, -f1.dot(up2)).normalize(); bx.crossVectors(up2, bz); M.makeBasis(bx, up2, bz); L1.p.quaternion.setFromRotationMatrix(M);
      A3.addScaledVector(up2, .105).addScaledVector(bz, -.045);
      eixo(P.pel, f1, dir); pole.copy(f1).addScaledVector(bz, .5).addScaledVector(l1, s * .32); pole.y += .12;
      ik(L1.c, L1.d, A2, A3, COXA, CANELA, pole);
      // se a perna não alcança, o pé acompanha
      A3.sub(fim); if (A3.lengthSq() > 1e-5) L1.p.position.sub(A3);
    }
  }
  return {g: raiz, corpo, skate, pose, cabeca: cabe, tronco: tron, vis: v,
    descarta(){ raiz.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material){ if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); if (raiz.parent) raiz.parent.remove(raiz); }};
};

/* ===== Poses (base regular). Ângulos: 0 = frente do skate, -PI/2 = para o lado do peito.
   hl/hr mãos a partir do ombro [fora, cima, frente]; fl/fr pés no shape [x, y, z]; sl/sr 1 = pé solto do skate ===== */
const TOPO = .118, base = o => Object.assign({hx: .03, hy: .86, hz: -.02, pel: -1.35, che: -1.0, hea: -.2, hpi: .05, lean: .16, side: .02, tomba: 0,
  hl: [.2, -.34, .16], hr: [.22, -.34, .1], gl: null, gr: null, kl: 0, kr: 0, fl: [.0, TOPO, .23], fr: [.0, TOPO, -.25], yl: -1.15, yr: -1.6, sl: 0, sr: 0}, o);
D.POSES = {
  andar: base(),
  carga: base({hx: .07, hy: .56, hz: -.03, lean: .72, hpi: -.2, hl: [.3, -.2, .18], hr: [.34, -.1, -.05]}),
  ar: base({hx: .04, hy: .66, lean: .3, hpi: .2, hl: [.42, .12, .1], hr: [.44, .2, -.02]}),
  flip: base({hx: .03, hy: .86, lean: .25, hpi: .35, hl: [.46, .1, .06], hr: [.46, .16, 0]}),
  grab: base({hx: .05, hy: .47, lean: .62, hpi: .1, hl: [.42, .3, .05], hr: [.44, .34, -.05]}),
  grind: base({hx: .05, hy: .72, lean: .34, hpi: .1, hl: [.48, .04, .06], hr: [.5, .1, 0]}),
  manual: base({hx: .03, hy: .78, hz: -.14, lean: .28, hl: [.5, .0, .08], hr: [.5, .1, 0]}),
  nose: base({hx: .03, hy: .78, hz: .13, lean: .28, hl: [.5, .0, .08], hr: [.5, .1, 0]}),
  parede: base({hx: .04, hy: .68, lean: .2, hl: [.46, .3, .1], hr: [.4, -.1, .1]}),
  parado: base({hx: .0, hy: .93, hz: 0, pel: 0, che: 0, hea: 0, lean: .02, side: 0, hpi: 0, hl: [.1, -.5, .05], hr: [.1, -.5, .05], fl: [.14, 0, .04], fr: [-.14, 0, .0], yl: .25, yr: -.25, sl: 1, sr: 1}),
  joia: base({hx: .0, hy: .92, hz: 0, pel: 0, che: 0, hea: 0, lean: .0, side: 0, hpi: 0, hl: [.16, -.3, .12], hr: [.26, .3, .16], fl: [.15, 0, .04], fr: [-.15, 0, .0], yl: .25, yr: -.25, sl: 1, sr: 1}),
  queda: base({hx: .0, hy: .62, hz: 0, pel: -.8, che: -.4, lean: .4, hpi: .3, hl: [.4, .35, .25], hr: [.42, .3, .2], fl: [-.15, .2, .42], fr: [.2, .12, -.38], sl: 1, sr: 1})
};
const CH = Object.keys(D.POSES.andar);
D.copiaPose = p => { const o = {}; for (const k of CH) o[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; return o; };
/* a ← a + (b - a)·k */
D.misturaPose = function(a, b, k){
  for (const c of CH){ const x = b[c];
    if (c === 'gl' || c === 'gr'){ if (x) a[c] = x.slice(); continue; }
    if (Array.isArray(x)){ for (let i = 0; i < 3; i++) a[c][i] += (x[i] - a[c][i]) * k; } else a[c] += (x - a[c]) * k; }
  return a;
};
D.visualAleatorio = function(n){
  let s = n * 7919 + 13; const r = m => { s = s * 16807 % 2147483647; return s % m; }, pega = l => l[r(l.length)];
  return Object.assign({}, D.VIS0, {porte: pega(['magro', 'medio', 'forte', 'curvas']), alt: pega([.94, 1, 1.05]), pele: r(8), olhos: r(6), cilios: r(2) === 0, expr: pega(['sorriso', 'serio', 'sorriso']), barba: r(4) === 0 ? pega(['bigode', 'cavanha', 'cheia']) : '',
    cabelo: pega(['curto', 'black', 'longo', 'rabo', 'dreads', 'trancas', 'moicano', 'coque', 'raspado']), corCabelo: r(12), cima: pega(['camiseta', 'regata', 'moletom', 'xadrez', 'jaqueta']), corCima: r(16), estampa: pega(['', 'listras', 'raio', 'dez', 'tiedye', 'chama']), corEstampa: r(16),
    baixo: pega(['jeans', 'larga', 'bermuda', 'cargo']), corBaixo: r(16), corTenis: r(16), cabeca: pega(['', '', 'bone', 'gorro', 'bucket', 'fone']), corCabeca: r(16), oculos: pega(['', '', 'escuro', 'grau']), costas: pega(['', 'mochila', '']), corExtra: r(16)});
};
})();
