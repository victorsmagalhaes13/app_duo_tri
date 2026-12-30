/* Olho de Águia — cena 3D (three.js r128): céu, lugares, prédio com interior, pessoas, carros, drones, armas e pós-processamento.
   Unidades em metros. O prédio-alvo tem a fachada em z = 0 (interior para -z); o atirador fica em +z, olhando para -z. */
(function(){
'use strict';
const T = THREE, A = window.Aguia, TAU = Math.PI * 2;
const cor = h => new T.Color(h).convertSRGBToLinear();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const W = 40, FH = 3.6, PROF = 7;
const N = A.cena = {W, FH};

/* ===== Montador: junta caixas e formas de um mesmo material numa malha só ===== */
const m4 = new T.Matrix4(), n3 = new T.Matrix3(), v3 = new T.Vector3(), q4 = new T.Quaternion(), e3 = new T.Euler();
const CUBO = new T.BoxGeometry(1, 1, 1).toNonIndexed();
const planas = new WeakMap();
function semIndice(g){ if (!g.index) return g; if (!planas.has(g)) planas.set(g, g.toNonIndexed()); return planas.get(g); }
function matriz(x, y, z, rx, ry, rz, sx, sy, sz){
  return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz));
}
class Lote {
  constructor(){ this.p = []; this.n = []; this.u = []; this.c = []; }
  get vazio(){ return !this.p.length; }
  add(geo, mat, c, uvK){
    const g = semIndice(geo), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    const fn = typeof c === 'function' ? c : null; c = fn ? null : c && c.isColor ? c : cor(c || '#ffffff'); uvK = uvK == null ? 1 : uvK; n3.getNormalMatrix(mat);
    for (let i = 0; i < p.count; i++){
      v3.fromBufferAttribute(p, i); if (fn) c = fn(v3); v3.applyMatrix4(mat); this.p.push(v3.x, v3.y, v3.z);
      v3.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); this.n.push(v3.x, v3.y, v3.z);
      this.u.push(u ? u.getX(i) * uvK : 0, u ? u.getY(i) * uvK : 0); this.c.push(c.r, c.g, c.b);
    }
    return this;
  }
  /* folhagem: um cartão solto, com a normal da copa (e não a do cartão) para a luz ficar macia */
  carta(x, y, z, tam, rx, ry, rz, nx, ny, nz, c, larg){
    e3.set(rx, ry, rz); q4.setFromEuler(e3); const l = Math.hypot(nx, ny, nz) || 1, w = (larg || 1) * tam / 2, h = tam / 2;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]){ v3.set(a * w, b * h, 0).applyQuaternion(q4); this.p.push(x + v3.x, y + v3.y, z + v3.z); this.n.push(nx / l, ny / l, nz / l); this.u.push((a + 1) / 2, (b + 1) / 2); this.c.push(c.r, c.g, c.b); }
    return this;
  }
  /* caixa pelo centro; uv em metros do mundo (ou locais, para as janelas dos prédios de fundo) */
  caixa(x, y, z, w, h, d, c, o){
    o = o || {}; c = c && c.isColor ? c : cor(c);
    const p = CUBO.attributes.position, n = CUBO.attributes.normal, s = Math.sin(o.ry || 0), k = Math.cos(o.ry || 0);
    for (let i = 0; i < p.count; i++){
      const px = p.getX(i) * w, py = p.getY(i) * h, pz = p.getZ(i) * d, nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
      this.p.push(x + px * k + pz * s, y + py, z - px * s + pz * k); this.n.push(nx * k + nz * s, ny, -nx * s + nz * k);
      const ax = o.local ? px + w / 2 : x + px, ay = o.local ? py + h / 2 : y + py, az = o.local ? pz + d / 2 : z + pz;
      if (ny) this.u.push(o.local ? 0 : ax, o.local ? 0 : az); else if (nx) this.u.push(az, ay); else this.u.push(ax, ay);
      this.c.push(c.r, c.g, c.b);
    }
    return this;
  }
  geo(){
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    return g;
  }
  malha(mat, sombra, recebe){
    const m = new T.Mesh(this.geo(), mat); m.castShadow = !!sombra; m.receiveShadow = recebe !== false;
    if (mat.userData.recorte){ m.customDepthMaterial = mat.userData.recorte.sombra; m.layers.enable(mat.userData.recorte.camada); } else if (!mat.transparent) m.layers.enable(1);
    return m;
  }
}

/* ===== Texturas geradas uma vez ===== */
const TX = {};
function tela(w, h, f){ const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function textura(c, rx, ry, linear){
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx || 1, ry || rx || 1); t.anisotropy = 8;
  if (!linear) t.encoding = T.sRGBEncoding; return t;
}
/* ruído que se repete sem emenda, 0 a 1 */
function fbm(n, base, oit, seed){
  const r = A.sorteio(seed), out = new Float32Array(n * n); let amp = 1, tot = 0;
  for (let o = 0, f = base; o < oit; o++, f *= 2, amp *= .5){
    const g = Array.from({length: f * f}, r); tot += amp;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++){
      const fx = x / n * f, fy = y / n * f, x0 = fx | 0, y0 = fy | 0, x1 = (x0 + 1) % f, y1 = (y0 + 1) % f;
      let a = fx - x0, b = fy - y0; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
      out[y * n + x] += amp * lerp(lerp(g[y0 * f + x0], g[y0 * f + x1], a), lerp(g[y1 * f + x0], g[y1 * f + x1], a), b);
    }
  }
  let mi = 9, ma = -9; for (const v of out){ mi = Math.min(mi, v); ma = Math.max(ma, v); }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - mi) / (ma - mi);
  return out;
}
function deRuido(n, f, fn){ return tela(n, n, c => { const im = c.createImageData(n, n); for (let i = 0; i < n * n; i++){ const v = fn(f[i], i % n, (i / n) | 0); im.data[i * 4] = v[0]; im.data[i * 4 + 1] = v[1]; im.data[i * 4 + 2] = v[2]; im.data[i * 4 + 3] = v[3] == null ? 255 : v[3]; } c.putImageData(im, 0, 0); }); }
function texturas(){
  const nv = fbm(256, 4, 6, 7), gr = fbm(256, 32, 3, 11), md = fbm(256, 8, 5, 5);
  TX.nuvem = textura(deRuido(256, nv, v => [v * 255, v * 255, v * 255]), 1, 1, true);
  const cinza = (v, a, b) => { const g = a + (b - a) * v; return [g, g, g]; };
  TX.concreto = textura(tela(512, 512, (c, w, h) => { c.drawImage(deRuido(256, gr, (v, x, y) => cinza(v * .45 + nv[y * 256 + x] * .55, 172, 255)), 0, 0, w, h); const r = A.sorteio(17);
    for (let i = 0; i < 60; i++){ const x = r() * w, y = r() * h, l = 30 + r() * 190, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, `rgba(60,48,36,${.05 + r() * .13})`); g.addColorStop(1, 'rgba(60,48,36,0)'); c.fillStyle = g; for (const o of [0, -h]) c.fillRect(x, y + o, 2 + r() * 12, l); }
    c.fillStyle = 'rgba(40,34,28,.38)'; c.fillRect(0, 0, w, 2); c.fillRect(0, h / 2, w, 2); c.fillRect(0, 0, 2, h); c.fillRect(w / 2, 0, 2, h); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, 2, w, 1); c.fillRect(0, h / 2 + 2, w, 1); }), 1 / 7.2);
  TX.reflexo = textura(tela(512, 256, (c, w, h) => { const r = A.sorteio(31); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(.62, '#c4ced6'); g.addColorStop(1, '#6e7880'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let x = 0; x < w;){ const l = 18 + r() * 44, a = h * (.25 + r() * .5); c.fillStyle = `rgba(30,40,50,${.45 + r() * .3})`; c.fillRect(x, h - a, l, a); x += l + r() * 26; } c.filter = 'blur(3px)'; c.drawImage(c.canvas, 0, 0); }), 1 / 17, 1 / 3.6);
  TX.asfalto = textura(tela(1024, 1024, (c, w, h) => { const r = A.sorteio(41); c.drawImage(deRuido(256, gr, (v, x, y) => cinza(v * .6 + nv[y * 256 + x] * .4, 150, 232)), 0, 0, w, h);
    for (let i = 0; i < 26000; i++){ const g = 90 + r() * 165; c.fillStyle = `rgba(${g},${g},${g},.4)`; c.fillRect(r() * w, r() * h, 1.6, 1.6); }
    for (let i = 0; i < 5; i++){ c.fillStyle = `rgba(30,30,32,${.12 + r() * .16})`; c.fillRect(r() * w * .8, r() * h * .8, 90 + r() * 190, 60 + r() * 130); }
    for (let i = 0; i < 9; i++){ const x = r() * w, y = r() * h, q = 20 + r() * 50, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(15,15,18,.32)'); g.addColorStop(1, 'rgba(15,15,18,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
    c.strokeStyle = 'rgba(18,18,20,.55)'; for (let i = 0; i < 9; i++){ let x = r() * w, y = r() * h, a = r() * TAU; c.lineWidth = 1 + r() * 1.6; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 22; k++){ a += (r() - .5) * 1.1; x += Math.cos(a) * 13; y += Math.sin(a) * 13; c.lineTo(x, y); } c.stroke(); }
  }), 1 / 11);
  /* poças: onde o ruído é baixo, o asfalto molhado vira espelho */
  TX.poca = textura(deRuido(256, nv, (v, x, y) => { const k = clamp((md[y * 256 + x] * .35 + v * .65 - .36) * 6, 0, 1); return [255, 28 + k * 150, 0]; }), 1 / 11, 1 / 11, true);
  TX.calcada = textura(tela(512, 512, (c, w) => { const r = A.sorteio(43), n = 6, q = w / n; c.drawImage(deRuido(256, gr, (v, x, y) => cinza(v * .5 + nv[y * 256 + x] * .5, 188, 250)), 0, 0, w, w);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++){ c.fillStyle = r() < .5 ? `rgba(0,0,0,${r() * .1})` : `rgba(255,255,255,${r() * .12})`; c.fillRect(x * q, y * q, q, q); c.strokeStyle = 'rgba(38,34,30,.5)'; c.lineWidth = 2; c.strokeRect(x * q, y * q, q, q); }
    for (let i = 0; i < 26; i++){ const x = r() * w, y = r() * w, s = 6 + r() * 34, g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, `rgba(50,42,34,${.08 + r() * .14})`); g.addColorStop(1, 'rgba(50,42,34,0)'); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2); } }), 1 / 4.8);
  TX.grama = textura(tela(512, 512, (c, w) => { const r = A.sorteio(47); c.drawImage(deRuido(256, nv, (v, x, y) => { const k = .8 + v * .1 + md[y * 256 + x] * .1; return [122 * k, 134 * k, 78 * k]; }), 0, 0, w, w);
    for (let i = 0; i < 15000; i++){ const k = r(), x = r() * w, y = r() * w; c.strokeStyle = k < .5 ? `rgba(38,52,20,${.16 + r() * .3})` : `rgba(${140 + r() * 60},${150 + r() * 45},88,${.12 + r() * .28})`; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 5, y - 3 - r() * 6); c.stroke(); } }), 1 / 5);
  /* folhas soltas, ramo de pinheiro (recortados pela transparência); o fundo quase invisível evita contorno preto */
  TX.folhas = textura(tela(256, 256, (c, w) => { const r = A.sorteio(53); c.fillStyle = 'rgba(120,120,120,.02)'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 150; i++){ const a = r() * TAU, d = Math.sqrt(r()) * 104, g = 95 + i * .75 + r() * 45, l = 11 + r() * 9; c.save(); c.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); c.rotate(r() * TAU); c.fillStyle = `rgb(${g},${g},${g * .92})`; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -l * .62, l, 0); c.quadraticCurveTo(0, l * .62, -l, 0); c.fill(); c.strokeStyle = `rgba(0,0,0,.2)`; c.lineWidth = 1; c.beginPath(); c.moveTo(-l, 0); c.lineTo(l, 0); c.stroke(); c.restore(); } }));
  TX.ramo = textura(tela(256, 256, (c, w) => { const r = A.sorteio(59); c.fillStyle = 'rgba(110,110,110,.02)'; c.fillRect(0, 0, w, w); c.lineCap = 'round';
    const galho = (x0, y0, x1, y1, n, t) => { c.strokeStyle = '#5a4a3c'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); const an = Math.atan2(y1 - y0, x1 - x0); for (let i = 0; i < n; i++){ const k = i / n, g = 105 + r() * 140, l = t * (1.1 - k * .55); c.strokeStyle = `rgb(${g * .94},${g},${g * .92})`; c.lineWidth = 2.2; for (const s of [-1, 1]){ const b = an + s * (.62 + r() * .4); c.beginPath(); c.moveTo(lerp(x0, x1, k), lerp(y0, y1, k)); c.lineTo(lerp(x0, x1, k) + Math.cos(b) * l, lerp(y0, y1, k) + Math.sin(b) * l); c.stroke(); } } };
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]){ const y = 226 - i * 34, l = 100 - i * 13; galho(128, y, 128 + s * l, y - l * .5, 30, 24); } galho(128, 254, 128, 10, 60, 26); }));
  /* veios da coronha, amassados do tecido e reboco das paredes de dentro */
  TX.nogueira = textura(tela(512, 256, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){ const n = nv[(y & 255) * 256 + (x >> 1 & 255)], m = gr[((y * 2) & 255) * 256 + (x >> 3 & 255)], k = clamp(.76 + .085 * Math.sin(y * .22 + n * 15) + (m - .5) * .3, .3, 1.05), i = (y * w + x) * 4; im.data[i] = 250 * k; im.data[i + 1] = 246 * k * (.55 + k * .5); im.data[i + 2] = 236 * k * (.42 + k * .6); im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }), 2.6, 7);
  TX.tecido = textura(deRuido(256, md, (v, x, y) => { const k = v * .55 + nv[((y + x) & 255) * 256 + (x & 255)] * .45 + ((x + y) & 1) * .02; return cinza(k, 0, 255); }), 2, 1.4, true);
  TX.reboco = textura(deRuido(256, gr, (v, x, y) => cinza(v * .25 + nv[y * 256 + x] * .75, 214, 255)), 1 / 3);
  TX.areia = textura(deRuido(256, gr, (v, x, y) => cinza(v * .4 + nv[y * 256 + x] * .6, 205, 255)), 1 / 9);
  TX.folha = textura(deRuido(256, gr, v => cinza(v > .5 ? 1 : v * 1.4, 95, 255)), 2);
  TX.mata = textura(deRuido(256, gr, (v, x, y) => cinza(clamp((v * .7 + nv[y * 256 + x] * .3 - .25) * 1.7, 0, 1), 118, 255)));
  TX.tijolo = textura(tela(256, 256, (c, w, h) => {
    c.fillStyle = '#b9b0a6'; c.fillRect(0, 0, w, h); const r = A.sorteio(3);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++){ const g = 190 + r() * 65; c.fillStyle = `rgb(${g},${g * .93},${g * .9})`; c.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); }
  }), 1 / 2);
  TX.metal = textura(tela(256, 64, (c, w, h) => { for (let x = 0; x < w; x++){ const g = 205 + Math.sin(x / w * TAU * 8) * 48; c.fillStyle = `rgb(${g},${g},${g})`; c.fillRect(x, 0, 1, h); } }), 1 / 2, 1);
  TX.madeira = textura(tela(256, 256, (c, w, h) => { const r = A.sorteio(9); for (let y = 0; y < 8; y++){ const g = 205 + r() * 50; c.fillStyle = `rgb(${g},${g},${g})`; c.fillRect(0, y * 32, w, 31); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, y * 32 + 31, w, 1); for (let i = 0; i < 9; i++){ c.fillStyle = `rgba(0,0,0,${r() * .16})`; c.fillRect(r() * w, y * 32 + r() * 30, 40 + r() * 160, 1.4); } } }), 1 / 2);
  /* prédios de fundo: 8 x 8 janelas (24 m x 25,6 m): cor, luz da noite e brilho do vidro (rugosidade no verde, metal no azul) */
  const jan = (seed, tipo) => {
    const r = A.sorteio(seed), S = Array.from({length: 64}, () => [r(), r(), r(), r()]), larg = tipo ? 116 : 72, alt = tipo ? 90 : 84;
    const cada = f => { for (let i = 0; i < 64; i++) f(i % 8 * 128 + (128 - larg) / 2, (i >> 3) * 128 + 20, S[i], i); };
    const dia = tela(1024, 1024, (c, w) => {
      c.drawImage(TX.concreto.image, 0, 0, w, w); c.fillStyle = 'rgba(255,255,255,.42)'; c.fillRect(0, 0, w, w);
      if (tipo) for (let y = 0; y < 8; y++){ c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, y * 128 + 112, w, 6); }
      cada((x, y, [a, b, d, e]) => {
        c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x - 3, y - 4, larg + 6, alt + 6);
        const g = c.createLinearGradient(x, y, x + larg * .3, y + alt); g.addColorStop(0, '#8fa3b0'); g.addColorStop(.45, '#4d5f6b'); g.addColorStop(1, '#1d262d'); c.fillStyle = g; c.fillRect(x, y, larg, alt);
        if (a > .52){ const q = alt * (.2 + b * .6); c.fillStyle = d > .5 ? 'rgba(226,220,206,.72)' : 'rgba(158,160,158,.7)'; c.fillRect(x, y, larg, q); c.fillStyle = 'rgba(0,0,0,.14)'; for (let k = 4; k < q; k += 5) c.fillRect(x, y + k, larg, 1.4); }
        else if (a > .3){ const q = larg * (.12 + b * .16); for (let k = 0; k < q; k += 5){ c.fillStyle = `rgba(${205 + (k % 2) * 25},${198 + (k % 2) * 25},182,.8)`; c.fillRect(x + k, y, 4, alt); c.fillRect(x + larg - k - 4, y, 4, alt); } }
        c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(x + larg * .2, y); c.lineTo(x + larg * .5, y); c.lineTo(x + larg * .2, y + alt); c.lineTo(x - 0, y + alt); c.lineTo(x, y + alt * .7); c.fill();
        c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(x, y, larg, 7); c.fillRect(x, y, 4, alt);
        c.fillStyle = tipo ? '#4b5157' : '#d9d6cf'; c.fillRect(x + larg / 2 - 1.5, y, 3, alt); if (tipo){ c.fillRect(x + larg / 4, y, 2, alt); c.fillRect(x + larg * .75, y, 2, alt); } c.fillRect(x, y + alt * .3, larg, 2);
        if (!tipo){ c.fillStyle = '#e6e1d6'; c.fillRect(x - 7, y + alt, larg + 14, 6); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x - 7, y + alt + 6, larg + 14, 5); const v = c.createLinearGradient(0, y + alt + 8, 0, y + alt + 40); v.addColorStop(0, 'rgba(60,50,40,.2)'); v.addColorStop(1, 'rgba(60,50,40,0)'); c.fillStyle = v; c.fillRect(x - 5, y + alt + 8, larg + 10, 26);
          if (e > .8){ c.fillStyle = '#c9cbc8'; c.fillRect(x + larg * .55, y + alt - 14, 30, 22); c.fillStyle = '#5a5e60'; c.beginPath(); c.arc(x + larg * .55 + 13, y + alt - 3, 8, 0, TAU); c.fill(); } }
      });
    });
    const noite = tela(512, 512, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512); c.scale(.5, .5); cada((x, y, [a, b, d, e], i) => {
      if (e > .4) return; const k = .25 + b * .6, g = c.createLinearGradient(0, y, 0, y + alt); g.addColorStop(0, ['#ffdca6', '#ffe9cc', '#ffcf8c', '#d6e4f2'][i * 7 % 4]); g.addColorStop(1, ['#a8743a', '#b8925e', '#8f5c28', '#7f93a8'][i * 7 % 4]); c.globalAlpha = k; c.fillStyle = g; c.fillRect(x, y, larg, alt);
      c.globalAlpha = 1; c.fillStyle = 'rgba(0,0,0,.6)'; if (a > .52) c.fillRect(x, y, larg, alt * (.2 + b * .6) * .8); else { c.fillRect(x, y, larg * .16, alt); c.fillRect(x + larg * .84, y, larg * .16, alt); } if (d > .6) c.fillRect(x + larg * d * .6, y + alt * .55, larg * .22, alt * .45); c.fillStyle = '#000'; c.fillRect(x + larg / 2 - 2, y, 4, alt); }); });
    const brilho = tela(256, 256, c => { c.fillStyle = 'rgb(0,226,0)'; c.fillRect(0, 0, 256, 256); c.scale(.25, .25); c.fillStyle = 'rgb(0,26,120)'; cada((x, y) => c.fillRect(x, y, larg, alt)); });
    return [textura(dia, 1 / 24, 1 / 25.6), textura(noite, 1 / 24, 1 / 25.6), textura(brilho, 1 / 24, 1 / 25.6, true)];
  };
  TX.jan = [jan(21, 0), jan(22, 1)];
  /* água: mapa de normais do ruído */
  TX.agua = textura(deRuido(256, md, (v, x, y) => { const h = (a, b) => md[((b + 256) % 256) * 256 + (a + 256) % 256]; return [128 + (h(x - 1, y) - h(x + 1, y)) * 620, 128 + (h(x, y - 1) - h(x, y + 1)) * 620, 255]; }), 60, 60, true);
  TX.palma = textura(tela(128, 512, (c, w, h) => { const r = A.sorteio(61); c.fillStyle = 'rgba(120,120,120,.02)'; c.fillRect(0, 0, w, h); for (let y = 30; y < h; y += 4.6){ const l = 60 * Math.sin(Math.min(1, (h - y) / h * 1.25 + .1) * Math.PI * .56 + .25); for (const s of [-1, 1]){ const g = 135 + r() * 110; c.strokeStyle = `rgb(${g},${g},${g * .85})`; c.lineWidth = 2.6 + r() * 1.2; c.beginPath(); c.moveTo(64, y); c.quadraticCurveTo(64 + s * l * .55, y - 8, 64 + s * l * (.8 + r() * .2), y - 24 - r() * 10); c.stroke(); } } c.fillStyle = '#e8dfb0'; c.fillRect(61, 0, 6, h); }));
  TX.brilho = textura(tela(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }));
  TX.fogo = textura(tela(128, 128, c => { const r = A.sorteio(67); c.translate(64, 64); for (let i = 0; i < 9; i++){ c.save(); c.rotate(i / 9 * TAU + r() * .5); const l = 26 + r() * 36, g = c.createLinearGradient(0, 0, l, 0); g.addColorStop(0, 'rgba(255,240,205,.95)'); g.addColorStop(.5, 'rgba(255,170,80,.5)'); g.addColorStop(1, 'rgba(255,110,30,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -7); c.quadraticCurveTo(l * .5, -6, l, 0); c.quadraticCurveTo(l * .5, 6, 0, 7); c.fill(); c.restore(); } const g = c.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, 'rgba(255,255,245,1)'); g.addColorStop(.4, 'rgba(255,214,140,.7)'); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); }));
  TX.trinca = textura(tela(128, 128, c => { const r = A.sorteio(4); c.strokeStyle = '#f2f8ff'; c.translate(64, 64); for (let i = 0; i < 11; i++){ let a = i / 11 * TAU + r() * .4, x = 0, y = 0; c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, 0); for (let k = 0; k < 4; k++){ a += (r() - .5) * .6; x += Math.cos(a) * (8 + r() * 8); y += Math.sin(a) * (8 + r() * 8); c.lineTo(x, y); } c.stroke(); } for (const R of [12, 25]){ c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke(); } c.fillStyle = '#05080c'; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); }));
}

/* ===== Materiais ===== */
const luzes = {interior: {value: .4}, fundo: {value: 0}, termica: {value: 0}, vento: {value: 0}, folha: {value: .1}};
/* deixa a superfície com um tanto de luz própria (lâmpadas do interior), mais clara perto do teto */
function comLuz(m, u, ambiente){
  m.onBeforeCompile = s => {
    s.uniforms.uLuz = u; s.uniforms.uTerm = luzes.termica;
    s.vertexShader = 'varying float vAlt, vFun;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvAlt = (modelMatrix * vec4(position, 1.)).y; vFun = (modelMatrix * vec4(position, 1.)).z;');
    s.fragmentShader = 'uniform float uLuz, uTerm; varying float vAlt, vFun;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\n float kA = ${ambiente ? `mix(.42, 1.25, smoothstep(0., .95, fract((vAlt - .02) / ${FH.toFixed(2)}))) * mix(.62, 1.15, smoothstep(-7., -3., vFun))` : '1.'}; totalEmissiveRadiance += diffuseColor.rgb * uLuz * kA;` + (ambiente ? '' : ' totalEmissiveRadiance += vec3(1.5) * uTerm;'));
  };
  m.customProgramCacheKey = () => 'luz' + (ambiente ? 1 : 0);
  return m;
}
/* folhagem recortada: normal da copa nos dois lados, um pouco de luz atravessando a folha e balanço do vento */
let camadas = 2; const recortes = [];
function folhagem(o, forca, clara){
  const m = new T.MeshStandardMaterial(Object.assign({vertexColors: true, alphaTest: .4, side: T.DoubleSide, roughness: .82, metalness: 0}, o));
  m.onBeforeCompile = s => { s.uniforms.uVento = luzes.vento; s.uniforms.uFolha = luzes.folha;
    s.vertexShader = 'uniform float uVento;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n float vb = uVento * 1.7 + position.x * .7 + position.z * .5; transformed.x += (sin(vb) + sin(vb * 2.3 + position.y) * .5) * ${forca.toFixed(3)} * smoothstep(.6, 5., position.y); transformed.y += sin(vb * 1.6 + position.x * 3.) * ${(forca * .5).toFixed(3)} * smoothstep(.6, 5., position.y);`);
    s.fragmentShader = 'uniform float uFolha;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal); geometryNormal = normal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uFolha' + (clara ? ' * 2.2;' : ';')); };
  m.customProgramCacheKey = () => 'folha' + forca + !!clara;
  const c = {camada: camadas++, sombra: new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, map: o.map, alphaTest: .4, side: T.DoubleSide}), prof: new T.MeshBasicMaterial({map: o.map, alphaTest: .4, side: T.DoubleSide})}; recortes.push(c); m.userData.recorte = c;
  return m;
}
/* mar: duas ondas em escalas diferentes, que somem com a distância em vez de virar listras */
function mar(){
  const m = new T.MeshStandardMaterial({color: cor('#0a4a68'), roughness: .14, metalness: .05, normalMap: TX.agua});
  m.onBeforeCompile = s => { s.uniforms.uVento = luzes.vento;
    s.vertexShader = 'varying vec3 vMar;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvMar = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = 'uniform float uVento; varying vec3 vMar;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', `float dm = length(vViewPosition); vec2 wm = vMar.xz * vec2(1., .55), tm = vec2(uVento * .012, uVento * .02);
      vec2 on = (texture2D(normalMap, wm * .011 + tm * .5).xy - .5) * 1.1 + (texture2D(normalMap, wm * .047 - tm).xy - .5) * .8 + (texture2D(normalMap, wm.yx * .19 + tm * 1.7).xy - .5) * .5 * smoothstep(420., 90., dm);
      normal = normalize((viewMatrix * vec4(on.x * .55, 1., on.y * .55 * mix(1., .45, smoothstep(150., 900., dm)), 0.)).xyz);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness + .22 * smoothstep(120., 1200., length(vViewPosition));'); };
  return m;
}
const MT = {};
function materiais(){
  const S = o => new T.MeshStandardMaterial(Object.assign({vertexColors: true, roughness: .85, metalness: 0}, o));
  const rel = (t, k) => ({map: TX[t], bumpMap: TX[t], bumpScale: k});
  MT.concreto = S(rel('concreto', .02)); MT.tijolo = S(rel('tijolo', .05)); MT.metalOnda = S(Object.assign(rel('metal', .06), {roughness: .55, metalness: .25})); MT.madeira = S(rel('madeira', .03));
  MT.liso = S({roughness: .7}); MT.metal = S({roughness: .4, metalness: .7});
  MT.interior = comLuz(S({map: TX.reboco, roughness: .85}), luzes.interior, true); MT.piso = comLuz(S({map: TX.madeira, roughness: .45}), luzes.interior, true);
  MT.asfalto = S({map: TX.asfalto, bumpMap: TX.asfalto, bumpScale: .012, roughness: .92}); MT.calcada = S(rel('calcada', .012)); MT.tinta = S({map: TX.asfalto, roughness: .75}); MT.areia = S({map: TX.areia, roughness: 1}); MT.terra = S({map: TX.areia, roughness: 1}); MT.mata = S({map: TX.mata, roughness: 1});
  MT.copa = folhagem({map: TX.folhas}, .05); MT.pinho = folhagem({map: TX.ramo}, .03); MT.palma = folhagem({map: TX.palma, color: cor('#7d9a50')}, .09, true);
  MT.pintura = S({roughness: .24, metalness: .3}); MT.vidroCarro = S({roughness: .06, metalness: .85});
  MT.vidro = new T.MeshStandardMaterial({color: cor('#dfe8ec'), map: TX.reflexo, transparent: true, opacity: .3, roughness: .05, metalness: 1, depthWrite: false, envMapIntensity: 1.3});
  MT.neon = new T.MeshBasicMaterial({vertexColors: true}); MT.neon.toneMapped = false;
  MT.agua = mar();
  MT.fundo = TX.jan.map(([d, n, b]) => new T.MeshStandardMaterial({map: d, vertexColors: true, roughness: 1, metalness: 1, roughnessMap: b, metalnessMap: b, emissiveMap: n, emissive: 0xffffff, emissiveIntensity: 0}));
  for (const k in MT) for (const m of [].concat(MT[k])) if (m.isMeshStandardMaterial) m.envMapIntensity = k === 'vidro' ? .75 : k === 'fundo' ? .7 : k === 'vidroCarro' || k === 'pintura' || k === 'agua' ? .95 : .42;
  MT.luzChao = new T.MeshBasicMaterial({map: TX.brilho, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: cor('#ffb35a')});
}

/* ===== Horas do dia ===== */
const HORAS = {
  manha: {zen: '#3a6ba8', hor: '#cfdde4', sol: [.62, .5, .55], solC: '#ffe0b8', solI: 2.7, amb: .34, ceu: '#b3c6d8', chao: '#8f8573', nuv: .52, nuvC: '#f1f3f5', interior: .26, nevoa: '#c3d1da', sat: .98, exp: .86},
  dia:   {zen: '#2a5fa6', hor: '#b4cfe0', sol: [-.5, .72, .5], solC: '#fff0dc', solI: 2.8, amb: .34, ceu: '#adc4da', chao: '#8c8475', nuv: .46, nuvC: '#f4f6f8', interior: .24, nevoa: '#b2c8d6', sat: 1, exp: .84},
  tarde: {zen: '#39467e', hor: '#ffab6e', sol: [.8, .34, .5], solC: '#ffb47c', solI: 2.7, amb: .32, ceu: '#b79fb6', chao: '#594a4a', nuv: .5, nuvC: '#e08a6c', interior: .4, nevoa: '#d3a08a', sat: 1.04, exp: .88, aceso: .7},
  noite: {zen: '#03060e', hor: '#1d2c4a', sol: [-.4, .7, .6], solC: '#8fa9e0', solI: .5, amb: .28, ceu: '#445a8c', chao: '#1d2230', nuv: .35, nuvC: '#26324e', interior: .46, nevoa: '#141f38', sat: .98, exp: 1.08, aceso: 1.5, noite: true},
  chuva: {zen: '#3a4650', hor: '#808e98', sol: [.3, .8, .55], solC: '#c6d1da', solI: .7, amb: .26, ceu: '#93a1ac', chao: '#40464b', nuv: .95, nuvC: '#5f6d78', interior: .46, nevoa: '#7b8992', sat: .96, exp: 1.04, aceso: 1, molhado: true}
};

/* ===== Céu ===== */
let ceu, ceuU;
function fazCeu(){
  ceuU = {zen: {value: new T.Color()}, hor: {value: new T.Color()}, sol: {value: new T.Vector3()}, solC: {value: new T.Color()}, nuvC: {value: new T.Color()}, nuv: {value: .5}, noite: {value: 0}, t: {value: 0}, tx: {value: TX.nuvem}};
  ceu = new T.Mesh(new T.SphereGeometry(3000, 40, 24), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: ceuU,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 zen, hor, sol, solC, nuvC; uniform float nuv, noite, t; uniform sampler2D tx;
      void main(){ vec3 d = normalize(vD); float h = max(d.y, 0.);
        vec3 c = mix(hor, zen, pow(min(1., h * 1.7), .62));
        float s = max(dot(d, sol), 0.); c += solC * (pow(s, 700.) * 9. * (1. - noite) + pow(s, 9.) * .3 * (1. - noite * .8));
        vec3 la = normalize(vec3(-.2, .155, -1.)); float dl = distance(d, la);
        c += noite * (vec3(1., .96, .86) * smoothstep(.0245, .0225, dl) * (1.5 + texture2D(tx, (d.xy - la.xy) * 9.).r) + vec3(.35, .5, .9) * exp(-dl * 13.) * .5);
        vec2 u = d.xz / (h + .14) * .1; float n = texture2D(tx, u + t).r * .54 + texture2D(tx, u * 2.7 - t * 1.6).r * .28 + texture2D(tx, u * 7.3 + t * 2.).r * .18;
        float k = smoothstep(1. - nuv, 1.34 - nuv, n) * smoothstep(.0, .07, h), n2 = texture2D(tx, u + t + sol.xz * .02).r;
        vec3 nc = mix(nuvC * .62, nuvC * 1.12, smoothstep(1.02 - nuv, 1.5 - nuv, n)) * (1. - .22 * smoothstep(.35, .8, n2)); c = mix(c, nc + solC * pow(s, 4.) * .25, k * .88);
        if (d.y < 0.) c = hor * .75;
        gl_FragColor = vec4(c, 1.);
        #include <encodings_fragment>
      }`}));
  ceu.renderOrder = -10; ceu.frustumCulled = false;
}

/* ===== Vegetação ===== */
const BOLA = (() => { const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++){ v3.fromBufferAttribute(p, i); const k = 1 + Math.sin(v3.x * 7 + v3.y * 5) * .07 + Math.sin(v3.z * 9 - v3.y * 6) * .07; n.setXYZ(i, v3.x, v3.y, v3.z); p.setXYZ(i, v3.x * k, v3.y * k, v3.z * k); } return g; })();
const CIL = new T.CylinderGeometry(1, 1, 1, 14), CONE = new T.ConeGeometry(1, 1, 12, 1), ESF = new T.SphereGeometry(1, 20, 14);
/* copa = tufos de cartões com folhas, mais escuros por dentro e por baixo */
function tufo(fo, x, y, z, R, n, tam, r, c, ox, oy, oz, achata){
  for (let i = 0; i < n; i++){ const u = r() * 2 - 1, a = r() * TAU, k = Math.sqrt(1 - u * u), d = R * (.55 + r() * .5), dx = Math.cos(a) * k, dz = Math.sin(a) * k, px = x + dx * d, py = y + u * d * (achata || .8), pz = z + dz * d, q = c.clone().multiplyScalar(.55 + .3 * (u * .5 + .5) + r() * .28);
    fo.carta(px, py, pz, tam * (.75 + r() * .5), (r() - .5) * 2.2, r() * TAU, r() * TAU, (px - ox) + dx * R * .5, (py - oy) + u * R * .4 + R * .25, (pz - oz) + dz * R * .5, q); }
}
const TRONCO = new T.CylinderGeometry(.62, 1, 1, 9);
function galho(tr, x0, y0, z0, x1, y1, z1, R, c){ const d = new T.Vector3(x1 - x0, y1 - y0, z1 - z0), l = d.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); tr.add(TRONCO, new T.Matrix4().compose(new T.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), q, new T.Vector3(R, l, R)), c); }
function arvore(tr, fo, x, z, h, r, tons){
  const casca = '#5a4c40', y0 = h * .38, c0 = cor(tons[Math.floor(r() * tons.length)]); galho(tr, x, 0, z, x + (r() - .5) * .3, y0, z, .17, casca);
  for (let i = 0; i < 9; i++){ const a = i / 7 * TAU + r() * .5, alto = i > 6, k = alto ? h * .07 : h * (.17 + r() * .06), px = x + Math.cos(a) * k, py = h * (alto ? .82 : .56 + r() * .16), pz = z + Math.sin(a) * k, c = c0.clone(); c.offsetHSL((r() - .5) * .025, 0, (r() - .5) * .04);
    galho(tr, x, y0 * .92, z, px, py, pz, .075, casca); tufo(fo, px, py, pz, h * .16, 34, h * .15, r, c, x, h * .6, z); }
}
function pinheiro(tr, fo, x, z, h, r, neve, longe){
  tr.add(TRONCO, matriz(x, h * .3, z, 0, 0, 0, .15, h * .6, .15), '#4a3a30'); const niv = longe ? 9 : 15, b = cor('#3f5e48'), bn = cor('#eef3f8');
  for (let i = 0; i < niv; i++){ const k = i / (niv - 1), y = h * (.13 + k * .8), R = h * .27 * Math.pow(1 - k, .85) + h * .035, n = longe ? 7 : Math.round(12 - k * 5), a0 = r() * TAU;
    for (let j = 0; j < n; j++){ const a = a0 + j / n * TAU + (r() - .5) * .3, dx = Math.sin(a), dz = Math.cos(a), L = R * (.9 + r() * .25), q = b.clone().multiplyScalar(.6 + k * .3 + r() * .35), cai = 2.38 - k * .35 + (r() - .5) * .2, sy = Math.cos(cai) * .5, sz = Math.sin(cai) * .5;
      e3.set(cai, a, 0, 'YXZ'); q4.setFromEuler(e3); e3.order = 'XYZ'; const rx = new T.Euler().setFromQuaternion(q4, 'XYZ'), w = longe ? 1.2 : .95;
      fo.carta(x + dx * L * sz, y + L * sy, z + dz * L * sz, L, rx.x, rx.y, rx.z, dx, .6, dz, q, w);
      if (neve && r() < .75) fo.carta(x + dx * (L * sz * .84 + .06), y + L * sy * .8 + h * .012, z + dz * (L * sz * .84 + .06), L * .74, rx.x, rx.y, rx.z, dx * .6, 1, dz * .6, bn, w * .74); } }
  for (let j = 0; j < 2; j++) fo.carta(x, h * .97, z, h * .13, 0, j * 1.57, 0, 0, 1, .4, neve ? bn : b, .55);
}
const FRONDE = (() => { const g = new T.PlaneGeometry(1.15, 3.1, 2, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), k = (p.getY(i) + 1.55) / 3.1; p.setXYZ(i, x, .75 * Math.sin(k * 2.1) - k * k * 1.7 - Math.abs(x) * .4, k * 2.9); } g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++){ const s = n.getY(i) < 0 ? -1 : 1, x = n.getX(i) * s * .5, y = n.getY(i) * s + .7, z = n.getZ(i) * s * .5 + .25, l = Math.hypot(x, y, z); n.setXYZ(i, x / l, y / l, z / l); } return g; })();
function palmeira(tr, pa, x, z, h, r){
  const inc = (r() - .5) * .22; let px = x, py = 0;
  for (let i = 0; i < 16; i++){ const s = h / 16, a = inc * i * .15; tr.add(TRONCO, matriz(px + Math.sin(a) * s / 2, py + s / 2, z, Math.PI, 0, a, .19 - i * .005, s * 1.08, .19 - i * .005), i % 2 ? '#8a7a66' : '#75675a'); px += Math.sin(a) * s; py += Math.cos(a) * s; }
  for (let i = 0; i < 22; i++){ const v = cor('#ffffff').multiplyScalar(.75 + r() * .5); if (i > 19) v.setRGB(1.15, .85, .6); e3.set(i > 19 ? .35 : -.72 + (i % 5) * .2, i * 2.4 + r() * .3, 0, 'YXZ'); pa.add(FRONDE, new T.Matrix4().compose(new T.Vector3(px, py, z), new T.Quaternion().setFromEuler(e3), new T.Vector3(1, 1, 1).multiplyScalar(h * (.115 + r() * .025))), v); e3.order = 'XYZ'; }
  for (let i = 0; i < 5; i++) tr.add(ESF, matriz(px + Math.cos(i * 1.3) * .2, py - .22, z + Math.sin(i * 1.3) * .2, 0, 0, 0, .13), '#6f7a3c');
}
/* morro de pedra e mata: relevo em anéis, rocha onde é íngreme */
const RU = fbm(128, 4, 5, 77);
function morro(G, x, z, R, h, seed, noite){
  const na = 72, nr = 26, p = [], ix = [], c = [], ru = (a, b) => RU[((Math.floor(b * 20 + seed * 13) % 128 + 128) % 128) * 128 + ((Math.floor(a / TAU * 128) % 128 + 128) % 128)];
  for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++){ const k = i / nr, a = j / na * TAU, n = ru(a, k * 2) - .5, q = Math.pow(Math.max(0, 1 - Math.pow(k, 2.3)), .8), d = R * k * (1 + n * .22 * Math.sin(k * 3)); p.push(x + Math.cos(a) * d * 1.15, h * q * (1 + n * .16 * (1 - k * .4)) - 1.5, z + Math.sin(a) * d); }
  for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++){ const a = i * (na + 1) + j, b = a + na + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal, mata = cor('#3a5230'), mata2 = cor('#5c7040'), pedra = cor('#8d8379'), pedra2 = cor('#59524c');
  for (let i = 0; i < n.count; i++){ const v = RU[(i * 37 + seed * 91) % 16384], w = ru((i % (na + 1)) / na * TAU, Math.floor(i / (na + 1)) / nr * 3), k = clamp((.62 - n.getY(i) + (w - .5) * .5) * 5, 0, 1), t = mata.clone().lerp(mata2, v).lerp(pedra.clone().lerp(pedra2, w), k); c.push(t.r, t.g, t.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(p.flatMap((v, i) => i % 3 === 0 ? [v * .03, (p[i + 1] + p[i + 2] * .4) * .03] : []), 2)); G.add(new T.Mesh(g, MT.mata));
}
function relevo(larg, prof, alt, z, seed, cores, neve){
  const nx = 160, nz = 34, g = new T.PlaneGeometry(larg, prof, nx, nz); g.rotateX(-Math.PI / 2);
  const f = fbm(128, 4, 5, seed), p = g.attributes.position, c = [], a = cor(cores[0]), b = cor(cores[1]), nv = cor('#ccd8e4');
  for (let i = 0; i < p.count; i++){
    const ix = i % (nx + 1), iz = Math.floor(i / (nx + 1)), k = Math.sin(iz / nz * Math.PI), v = f[(iz * 4 % 128) * 128 + (ix * 128 / nx | 0) % 128];
    const h = Math.pow(v, 1.5) * alt * k; p.setY(i, h - 2);
    const q = neve ? clamp((h / alt - .1) * 5 + v - .5, 0, 1) : 0, t = a.clone().lerp(b, clamp(v * 1.4 - .2, 0, 1)).lerp(nv, q); c.push(t.r, t.g, t.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  const m = new T.Mesh(g, MT.terra); m.position.z = z; return m;
}

/* ===== Prédio-alvo ===== */
const FACHADAS = {
  concreto: {mat: 'concreto', cores: [['#cfc4ae', '#8f8574'], ['#bfc2c1', '#666e74'], ['#c9b28e', '#75644f'], ['#c6ad9e', '#77615a']]},
  vidro:    {mat: 'liso', cores: [['#4a545e', '#8d98a2'], ['#3f4c4e', '#83918f'], ['#43464b', '#a3937a']], vidro: 1},
  tijolo:   {mat: 'tijolo', cores: [['#a5644e', '#d6cbb6'], ['#8f5244', '#c7b894'], ['#b0805f', '#ddd5c6']]},
  hotel:    {mat: 'concreto', cores: [['#e2dacb', '#b5a38b'], ['#d8c8aa', '#938a7b'], ['#d8c5b5', '#80868c']], varanda: 1},
  armazem:  {mat: 'metalOnda', cores: [['#94574a', '#c6bdab'], ['#5f7a83', '#b8b19d'], ['#9a9c98', '#53585e']]},
  chale:    {mat: 'madeira', cores: [['#8c6644', '#d8cbb6'], ['#6e5039', '#8f8a70'], ['#9a7450', '#6b463a']], varanda: 1}
};
const PAREDES = ['#e0dacd', '#c9d1cf', '#d6cab4', '#c2b0a2', '#c2c9b9', '#b4bdc5', '#cfcacd', '#d9ceb0'];
const LOJAS = [['PADARIA', '#6b3a22', '#f3e3c3'], ['FARMÁCIA', '#e9ece9', '#1f6b45'], ['CAFÉ', '#2e2622', '#e6cfa3'], ['LIVRARIA', '#26384a', '#eee6d2'], ['MERCEARIA', '#355238', '#f0ead6'], ['ÓTICA', '#eceae4', '#2c3e58'], ['FLORES', '#d9d2c2', '#70344a'], ['RELOJOARIA', '#1f2123', '#cdb27a']];
const NOMES = {cidade: ['HORIZONTE', 'EDIFÍCIO SOL', 'CENTRAL'], orla: ['HOTEL AURORA', 'MIRAMAR', 'BRISA'], porto: ['DOCA 9', 'CARGAS LESTE', 'ALFÂNDEGA'], neve: ['POUSADA ALPINA']};
const INTERIOR = -PROF;

function predio(s, H, G, solidos){
  const r = A.sorteio(s.seed + 5), r2 = A.sorteio(s.seed + 6), F = FACHADAS[s.estilo], par = F.cores[Math.floor(r() * F.cores.length)], P = cor(par[0]), D = cor(par[1]), placas = new Lote();
  const NA = s.andares, ALT = NA * FH, fac = new Lote(), tri = new Lote(), inn = new Lote(), piso = new Lote(), luz = new Lote(), vid = new Lote(), met = new Lote(), verde = new Lote();
  const andares = [], X0 = -W / 2, X1 = W / 2, escuro = P.clone().multiplyScalar(.62), acesa = [];
  for (let k = 0; k < NA; k++){
    const y0 = k * FH, ops = [], terreo = k === 0, vidro = !terreo && (F.vidro ? r() < .8 : r() < .2), varanda = !terreo && F.varanda;
    let x = X0 + 1.2;
    if (terreo) for (; x + 4.6 < X1 - .6; x += 5.35) ops.push({x, y: y0 + .16, w: 4.6, h: 2.85});
    else if (vidro) for (; x + 2.7 < X1 - .5; x += 2.86) ops.push({x, y: y0 + .3, w: 2.7, h: 2.75});
    else if (varanda) for (; x + 3.4 < X1 - .6; x += 4.75) ops.push({x: x + .3, y: y0 + .16, w: 3.4, h: 2.7});
    else for (x += r() * .5; ;){ const w = 2.6 + r() * 1.7; if (x + w > X1 - 1) break; ops.push({x, y: y0 + .62, w, h: 2.35}); x += w + 1 + r() * 1.5; }
    /* parede com os vãos */
    let q = X0; const z = -.2, esp = .4;
    const cx = terreo ? escuro : P;
    for (const o of ops){
      if (o.x > q) fac.caixa((q + o.x) / 2, y0 + FH / 2, z, o.x - q, FH, esp, vidro && F.vidro ? escuro : cx);
      const p = o.y - y0, t = y0 + FH - o.y - o.h; fac.caixa(o.x + o.w / 2, y0 + p / 2, z, o.w, p, esp, vidro ? D.clone().multiplyScalar(.75) : cx); fac.caixa(o.x + o.w / 2, y0 + FH - t / 2, z, o.w, t, esp, cx);
      q = o.x + o.w;
      /* caixilho, peitoril, cortina */
      const c = o.x + o.w / 2, m = o.y + o.h / 2, b = .07, cc = s.estilo === 'tijolo' || s.estilo === 'hotel' || s.estilo === 'chale' ? '#ffffff' : '#20262e';
      met.caixa(o.x + b / 2, m, -.12, b, o.h, .14, cc).caixa(o.x + o.w - b / 2, m, -.12, b, o.h, .14, cc).caixa(c, o.y + b / 2, -.12, o.w, b, .14, cc).caixa(c, o.y + o.h - b / 2, -.12, o.w, b, .14, cc);
      if (o.w > 3) met.caixa(o.x + o.w / 2, m, -.13, .045, o.h, .08, cc);
      vid.caixa(c, m, -.15, o.w, o.h, .01, '#ffffff');
      if (!terreo && !vidro && !varanda) tri.caixa(c, o.y - .07, .1, o.w + .3, .12, .3, D);
      if (!terreo && r() < .55){ const cur = cor(['#e9e4d9', '#d3ccbe', '#a9adab', '#bcae97', '#f0ece4'][Math.floor(r() * 5)]), l = .28 + r() * .16; for (const xx of [o.x + l / 2 + .05, o.x + o.w - l / 2 - .05]) for (let i = 0; i < 8; i++) inn.caixa(xx + (i - 3.5) * l / 8, m, -.43 - (i % 2) * .035, l / 8 + .004, o.h, .04, cur.clone().multiplyScalar(i % 2 ? .78 : 1)); }
      else if (!terreo && r2() < .3){ const q = .2 + r2() * .16; for (let i = 0; i * .07 < q; i++) inn.caixa(c, o.y + o.h - .04 - i * .07, -.4, o.w - .16, .045, .05, i % 2 ? '#c9c6bd' : '#dedbd2'); }
      if (varanda){
        fac.caixa(c, y0 + .02, .62, o.w + .7, .2, 1.3, D); const L = o.w + .6;
        met.caixa(c, y0 + 1.08, 1.2, L, .06, .06, '#ffffff'); for (const xx of [-L / 2, L / 2]) met.caixa(c + xx, y0 + 1.08, .62, .05, .05, 1.2, '#ffffff').caixa(c + xx, y0 + .6, 1.2, .05, 1, .05, '#ffffff');
        if (s.estilo === 'chale') for (let i = 0; i <= 14; i++) met.caixa(c - L / 2 + L * i / 14, y0 + .6, 1.2, .035, .95, .035, '#5f4433'); else vid.caixa(c, y0 + .6, 1.2, L, .9, .01, '#ffffff');
        if (r2() < .4){ const xx = c + (r2() - .5) * (L - .8); tri.add(TRONCO, matriz(xx, y0 + .3, .95, Math.PI, 0, 0, .15, .36, .15), '#8a6a55'); tufo(verde, xx, y0 + .72, .95, .2, 16, .26, r2, cor('#6d8552'), xx, y0 + .5, .95); }
      }
      if (terreo){ const nl = Math.floor((o.x - X0) / 5.35), tol = r() < .5, t1 = ['#7a3a38', '#8a7448', '#3f5e58', '#44546e'][Math.floor(r() * 4)];
        if (tol) for (let i = 0; i < 12; i++) tri.add(CUBO, matriz(o.x + (i + .5) * o.w / 12, y0 + 3.05, .6, .42, 0, 0, o.w / 12, .035, 1.35), i % 2 ? '#e2dccd' : t1); if (tol) for (let i = 0; i < 12; i++) tri.caixa(o.x + (i + .5) * o.w / 12, y0 + 2.68, 1.215, o.w / 12 - .03, .16, .02, i % 2 ? '#e2dccd' : t1);
        if (!tol){ const q = (nl + s.seed) % LOJAS.length, a = placas.p.length / 3; fac.caixa(c, y0 + 3.2, .06, o.w + .1, .5, .12, LOJAS[q][1]); placas.caixa(c, y0 + 3.2, .125, 3.2, .4, .005, '#ffffff'); for (let i = a; i < placas.p.length / 3; i++){ const px = (placas.p[i * 3] - c) / 3.2 + .5, py = (placas.p[i * 3 + 1] - y0 - 3.2) / .4 + .5; placas.u[i * 2] = px; placas.u[i * 2 + 1] = 1 - (q + 1 - py) / LOJAS.length; } if (H.aceso) for (const d of [-1.2, 1.2]) luz.caixa(c + d, y0 + 3.5, .3, .22, .05, .1, cor('#ffe2b0').multiplyScalar(2.4)); } }
      /* aparelho de ar e escorrido embaixo da janela */
      if (!terreo && !vidro && !varanda && r2() < .3){ const xx = o.x + o.w * (.25 + r2() * .5); tri.caixa(xx, o.y - .42, .28, .82, .5, .42, '#c6c7c2'); tri.add(CIL, matriz(xx - .12, o.y - .42, .492, Math.PI / 2, 0, 0, .19, .012, .19), '#4d5153'); for (let i = 0; i < 5; i++) tri.caixa(xx - .12, o.y - .54 + i * .06, .502, .36, .012, .01, '#8d908e'); met.caixa(xx, o.y - .7, .22, .7, .04, .4, '#565b5e'); }
    }
    fac.caixa((q + X1) / 2, y0 + FH / 2, z, X1 - q, FH, esp, cx);
    if (k) tri.caixa(0, y0, .06, W + .5, .22, .6, D);
    /* laje, teto e paredes de dentro */
    piso.caixa(0, y0 + .04, INTERIOR / 2 - .2, W - .5, .14, PROF - .1, ['#a5835f', '#7d6350', '#8a8d8e', '#b8a285'][Math.floor(r() * 4)]);
    inn.caixa(0, y0 + FH - .12, INTERIOR / 2 - .2, W - .5, .14, PROF - .1, '#f5f2ea');
    /* salas */
    const divs = [X0]; for (let w = X0 + 5 + r() * 4; w < X1 - 4; w += 5.5 + r() * 5) divs.push(w); divs.push(X1);
    for (let i = 0; i < divs.length - 1; i++){
      const a = divs[i], b = divs[i + 1], c = (a + b) / 2, L = b - a, on = !H.noite || r() < .72, f = on ? 1 : .13, C = h => cor(h).multiplyScalar(f), par2 = PAREDES[Math.floor(r() * PAREDES.length)];
      acesa.push(on);
      inn.caixa(c, y0 + FH / 2, INTERIOR, L, FH - .2, .12, C(par2)); inn.caixa(c, y0 + .22, INTERIOR + .08, L, .16, .05, C('#ffffff'));
      if (i) { inn.caixa(a, y0 + FH / 2, -5.6, .14, FH - .2, 2.8, C(par2)); inn.caixa(a, y0 + FH / 2, -.8, .14, FH - .2, .8, C(par2)); inn.caixa(a, y0 + 2.95, -2.7, .14, 1.1, 3.1, C(par2)); }
      if (on) for (let xx = a + 1.4; xx < b - 1; xx += 2.8) luz.caixa(xx, y0 + FH - .22, -3, 1.3, .05, .5, cor(H.noite || H.aceso ? '#ffe2b0' : '#fff6e2').multiplyScalar(H.noite ? 3 : 2));
      /* móveis, atrás da faixa em que as pessoas andam */
      for (let xx = a + .7; xx < b - 1.2;){
        const t = r(), z = -5.1, y = y0 + .11; let w = 1.8;
        if (t < .24){ inn.caixa(xx + .8, y + .74, z, 1.6, .05, .75, C('#a4825f')); for (const d of [.08, 1.52]) inn.caixa(xx + d, y + .36, z, .05, .72, .7, C('#3a3f45')); inn.caixa(xx + .8, y + 1.08, z - .1, .72, .44, .04, C('#14181d')).caixa(xx + .8, y + .8, z - .1, .22, .1, .14, C('#14181d')); luz.caixa(xx + .8, y + 1.08, z - .07, .66, .38, .01, C('#6f9dbd')); inn.caixa(xx + .8, y + .78, z + .16, .44, .02, .15, C('#2a2d31')).caixa(xx + 1.35, y + .8, z + .05, .26, .06, .34, C('#e6e3da')); const cd = C(r2() < .6 ? '#3b4047' : '#6b4a3d'); inn.add(ESF, matriz(xx + .8, y + .52, z + .75, 0, 0, 0, .29, .07, .28), cd).add(ESF, matriz(xx + .8, y + .88, z + .98, 0, 0, 0, .25, .34, .06), cd).add(CIL, matriz(xx + .8, y + .27, z + .78, 0, 0, 0, .03, .45, .03), C('#22252a')); for (let i = 0; i < 5; i++) inn.add(CUBO, matriz(xx + .8 + Math.cos(i * 1.257) * .14, y + .06, z + .78 + Math.sin(i * 1.257) * .14, 0, -i * 1.257, 0, .28, .03, .04), C('#22252a')); w = 2; }
        else if (t < .42){ const md = C('#6f5440'); inn.caixa(xx + .7, y + 1.05, z - 1.56, 1.4, 2.1, .06, md); for (const d of [.02, 1.38]) inn.caixa(xx + d, y + 1.05, z - 1.35, .04, 2.1, .42, md); for (let l = 0; l < 5; l++) inn.caixa(xx + .7, y + .14 + l * .48, z - 1.35, 1.4, .035, .42, md); for (let l = 0; l < 4; l++) for (let j = 0; j < 14; j++) if (r2() < .86) inn.caixa(xx + .09 + j * .094, y + .3 + l * .48, z - 1.3, .055 + r2() * .03, .24 + r2() * .12, .2, C(['#7d4038', '#a08a54', '#5a6b4e', '#3f5670', '#cfc8b8', '#544a60', '#2f3338'][Math.floor(r2() * 7)])); w = 1.7; }
        else if (t < .58){ const s1 = ['#73787c', '#8f7864', '#56646f', '#7c5a50'][Math.floor(r() * 4)], K = C(s1), K2 = C(s1).multiplyScalar(1.12); inn.caixa(xx + 1, y + .26, z - .6, 2, .28, .9, K).caixa(xx + 1, y + .7, z - 1, 2, .6, .2, K); for (const d of [.55, 1.45]) inn.add(ESF, matriz(xx + d, y + .45, z - .55, 0, 0, 0, .46, .1, .44), K2).add(ESF, matriz(xx + d, y + .74, z - .88, 0, 0, 0, .45, .27, .13), K2); for (const d of [.08, 1.92]) inn.caixa(xx + d, y + .4, z - .6, .2, .5, .95, K); inn.add(ESF, matriz(xx + .42, y + .68, z - .72, -.3, 0, .2, .22, .2, .08), C('#c4ab7c')); inn.caixa(xx + 1, y + 1.95, INTERIOR + .1, 1.3, .85, .05, C('#3d342c')).caixa(xx + 1, y + 1.95, INTERIOR + .13, 1.2, .75, .03, C('#e4dfd3')).caixa(xx + 1, y + 1.95, INTERIOR + .15, .9, .5, .03, C(['#a06a50', '#5d7a94', '#6f8468'][Math.floor(r() * 3)])).caixa(xx + 1, y + 1.82, INTERIOR + .17, .9, .24, .02, C('#33424f')); w = 2.4; }
        else if (t < .72){ inn.add(TRONCO, matriz(xx + .4, y + .22, z - .7, Math.PI, 0, 0, .25, .44, .25), C('#d8d2c5')).add(CIL, matriz(xx + .4, y + .6, z - .7, 0, 0, .06, .02, .7, .02), C('#5b4a3a')); for (let j = 0; j < 22; j++){ const a = j * 2.4, e = .5 + (j % 5) * .24; inn.add(ESF, matriz(xx + .4 + Math.cos(a) * .2, y + .72 + (j % 7) * .13, z - .7 + Math.sin(a) * .2, Math.sin(a) * e, 0, -Math.cos(a) * e, .045, .2, .02), C(j % 3 ? '#56704a' : '#71875a')); } w = .95; }
        else if (t < .84){ inn.add(CIL, matriz(xx + .3, y + .8, z - .8, 0, 0, 0, .018, 1.6, .018), C('#2b2f36')).add(CIL, matriz(xx + .3, y + .02, z - .8, 0, 0, 0, .16, .03, .16), C('#2b2f36')); luz.add(TRONCO, matriz(xx + .3, y + 1.7, z - .8, 0, 0, 0, .24, .3, .24), C('#ffdcae').multiplyScalar(1.4)); w = .9; }
        else { const pt = C(['#e4dfd4', '#8a7058', '#a8a59c'][Math.floor(r() * 3)]); inn.caixa(xx + .6, y + 1.03, INTERIOR + .1, 1.16, 2.14, .1, pt.clone().multiplyScalar(.75)).caixa(xx + .6, y + 1, INTERIOR + .14, 1, 2.02, .08, pt); for (const yy of [.55, 1.5]) inn.caixa(xx + .6, y + yy, INTERIOR + .185, .74, yy > 1 ? .8 : .66, .015, pt.clone().multiplyScalar(.88)); inn.add(ESF, matriz(xx + 1, y + 1, INTERIOR + .23, 0, 0, 0, .04), C('#b8a272')); w = 1.5; }
        xx += w + .3 + r() * 1.4;
      }
    }
    andares.push({y: y0 + .11, ops});
  }
  /* laterais, fundo, telhado e platibanda */
  for (const sx of [-1, 1]) fac.caixa(sx * (W / 2 - .15), ALT / 2, INTERIOR / 2 - .2, .4, ALT, PROF - .1, P);
  fac.caixa(0, ALT / 2, INTERIOR - 4, W, ALT, 7.6, P);
  fac.caixa(0, ALT + .06, -5.4, W, .3, 11, s.lugar === 'neve' ? '#f4f6f8' : '#8d8a84');
  for (const sx of [-1, 1]){ met.add(CIL, matriz(sx * (W / 2 - .5), ALT / 2, .1, 0, 0, 0, .06, ALT, .06), '#6b6f70'); for (let y = 1; y < ALT; y += 2.4) met.caixa(sx * (W / 2 - .5), y, .06, .2, .05, .16, '#54585a'); }
  fac.caixa(0, ALT + .42, -.2, W, .75, .3, P); tri.caixa(0, ALT + .84, -.18, W + .5, .13, .6, D);
  if (s.lugar === 'neve') tri.caixa(0, ALT + .97, -.18, W + .5, .16, .62, '#ffffff');
  const ty = ALT + .2, tx = -W / 2 + 5 + r() * 5;
  tri.add(CIL, matriz(tx, ty + 3.1, -7, 0, 0, 0, 1.5, 2.6, 1.5), '#d7dde2').add(CONE, matriz(tx, ty + 4.8, -7, 0, 0, 0, 1.65, .9, 1.65), D); for (const a of [-1, 1]) for (const b of [-1, 1]) met.caixa(tx + a, ty + .9, -7 + b, .12, 1.9, .12, '#5b636b');
  for (let i = 0; i < 4; i++){ const xx = 4 + i * 3.6; met.caixa(xx, ty + .6, -6.4, 1.9, 1.1, 1.3, '#c9d0d6').add(CIL, matriz(xx, ty + 1.18, -6.4, 0, 0, 0, .5, .08, .5), '#3a4149'); }
  met.add(CIL, matriz(W / 2 - 2, ty + 3.6, -7, 0, 0, 0, .05, 7.2, .05), '#8a8f93'); for (const y of [4, 5.2, 6.2]) met.caixa(W / 2 - 2, ty + y, -7, 1.3, .04, .04, '#b9bec1');
  /* letreiro no telhado */
  const nome = NOMES[s.lugar][Math.floor(r() * NOMES[s.lugar].length)], lt = textura(tela(1024, 160, (c, w, h) => { c.font = '800 128px "Bricolage Grotesque","Segoe UI",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(nome, w / 2, h / 2 + 6, w - 20); }));
  const lm = new T.Mesh(new T.PlaneGeometry(15, 2.35), new T.MeshBasicMaterial({map: lt, transparent: true, color: H.aceso ? cor('#ffd9a0').multiplyScalar(1.9) : cor('#5b6064')})); lm.position.set(-1, ty + 3.6, -8.6); lm.material.userData.proprio = true; G.add(lm);
  if (!placas.vazio){ if (!TX.placas) TX.placas = textura(tela(1024, 1024, (c, w, h) => { const q = h / LOJAS.length; LOJAS.forEach(([n, f, l], i) => { c.fillStyle = f; c.fillRect(0, i * q, w, q); c.fillStyle = l; c.font = `700 ${q * .66}px "Bricolage Grotesque",Georgia,serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, w / 2, (i + .54) * q); }); })); if (!MT.placas) MT.placas = new T.MeshStandardMaterial({map: TX.placas, roughness: .6, envMapIntensity: .4}); G.add(placas.malha(MT.placas)); }
  for (let i = 0; i < 6; i++) met.caixa(-7.5 + i * 2.6, ty + 1.8, -8.8, .1, 3.6, .1, '#454c54');
  const mf = fac.malha(MT[F.mat], true), mi = inn.malha(MT.interior, false), mp = piso.malha(MT.piso, false), mv = new T.Mesh(vid.geo(), MT.vidro), ml = luz.malha(MT.neon, false, false);
  mv.renderOrder = 5; mp.castShadow = true;
  G.add(mf, tri.malha(MT.liso, true), mi, mp, ml, met.malha(MT.metal, true), mv); if (!verde.vazio) G.add(verde.malha(MT.copa, true));
  solidos.push(mf, mi, mp);
  return {andares, alt: ALT, telhado: ALT + .21};
}

/* ===== Lugares ===== */
const bloco = (L, x, y0, z, w, h, d, c) => { w = Math.max(6, Math.round(w / 3) * 3); h = Math.round(h / 3.2) * 3.2; L.caixa(x, y0 + h / 2, z, w, h, Math.round(d / 3) * 3, c, {local: true}); return h; };
const CORES_PREDIO = ['#cdc2ae', '#a98370', '#c2c7c9', '#bfa680', '#94675a', '#94a3ab', '#c4ae9f', '#768791', '#b3aeb2', '#a3a894'];
function lugar(s, H, G, solidos, anima){
  const r = A.sorteio(s.seed + 77), f0 = new Lote(), f1 = new Lote(), cal = new Lote(), asf = new Lote(), tr = new Lote(), fo = new Lote(), pa = new Lote(), gen = new Lote(), met = new Lote(), nev = new Lote(), pin = new Lote(), neon = new Lote(), ond = new Lote(), tin = new Lote(), con = new Lote(), vit = new Lote();
  /* prédio vizinho: corpo, platibanda e o que fica no telhado; os de perto ganham térreo com vitrines */
  const pr = (L, x, y0, z, w, h, d, c, perto) => {
    h = bloco(L, x, y0, z, w, h, d, c); w = Math.max(6, Math.round(w / 3) * 3); d = Math.round(d / 3) * 3; const e = c.clone().multiplyScalar(.82);
    con.caixa(x, h + .3, z + d / 2 - .1, w + .3, .8, .35, e).caixa(x - w / 2, h + .3, z, .35, .8, d, e).caixa(x + w / 2, h + .3, z, .35, .8, d, e);
    con.caixa(x + (r() - .5) * w * .4, h + 1.4, z - d * .1, 3.4, 2.8, 3.6, e); if (r() < .6) met.caixa(x + (r() - .5) * w * .6, h + .7, z + d * .25, 1.8, 1.2, 1.4, '#a9adae'); if (r() < .4) met.add(CIL, matriz(x + (r() - .5) * w * .5, h + 4.4, z, 0, 0, 0, .05, 6, .05), '#6d7275');
    if (perto){ con.caixa(x, 1.7, z, w + .24, 3.4, d + .24, '#77736b').caixa(x, 3.5, z, w + .6, .22, d + .7, e); for (let q = -w / 2 + 2; q < w / 2 - 1; q += 3.4){ vit.caixa(x + q, 1.55, z + d / 2 + .13, 2.7, 2.5, .04, '#1b242b'); met.caixa(x + q, 1.55, z + d / 2 + .16, .06, 2.5, .05, '#34383b').caixa(x + q, 2.3, z + d / 2 + .16, 2.7, .05, .05, '#34383b'); if (H.aceso) neon.caixa(x + q, 2.55, z + d / 2 + .16, 2.3, .16, .03, cor('#ffd9a0').multiplyScalar(1.1)); } }
  };
  const pick = a => a[Math.floor(r() * a.length)], neve = s.lugar === 'neve', cp = () => cor(pick(CORES_PREDIO)).multiplyScalar(.8 + r() * .25), mad = new Lote();
  /* rua: calçada, 4 faixas, canteiro de cá */
  asf.caixa(0, -.05, 13, 260, .1, 13.4, neve ? '#7d8388' : H.molhado ? '#4a4e52' : '#74767a');
  cal.caixa(0, .02, 3.1, 260, .22, 6.4, neve ? '#eef2f6' : '#bdb5a7'); con.caixa(0, .06, 6.35, 260, .26, .25, neve ? '#dfe6ee' : '#c4beb2'); cal.caixa(0, .02, 21.4, 260, .22, 3.6, neve ? '#eef2f6' : '#b5ad9f');
  for (let x = -128; x < 130; x += 4) for (const z of [9.7, 16.4]) tin.caixa(x, .012, z, 2, .01, .13, '#e9e7df'); for (const z of [12.9, 13.2]) tin.caixa(0, .012, z, 260, .01, .11, '#d9ab3e');
  for (const x of [-24, 24]) for (let z = 7.2; z < 19.4; z += 1.05) tin.caixa(x, .014, z, 3.4, .012, .52, '#e4e2da');
  for (let i = 0; i < 7; i++) con.add(CIL, matriz(-48 + i * 16 + r() * 5, .006, pick([8, 11.4, 14.8, 18]), 0, 0, 0, .42, .03, .42), '#4d4e50'); for (let x = -56; x < 60; x += 16) con.caixa(x, .012, 6.75, 1, .03, .4, '#3a3b3d');
  const chao = new T.Mesh(new T.PlaneGeometry(1600, 260), new T.MeshStandardMaterial({color: cor(neve ? '#c3ccd5' : s.lugar === 'porto' ? '#8f9294' : s.lugar === 'orla' ? '#d2bf9a' : '#b2c0a0'), map: s.lugar === 'cidade' ? TX.grama : TX.areia, roughness: 1, envMapIntensity: .4})); chao.material.userData.proprio = true;
  chao.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? 260 : 1600); }); chao.rotation.x = -Math.PI / 2; chao.position.set(0, -.12, 130 + 20); chao.receiveShadow = true; chao.layers.enable(1); G.add(chao);
  const tras = new T.Mesh(new T.PlaneGeometry(1600, s.lugar === 'cidade' || neve ? 900 : s.lugar === 'orla' ? 60 : 45), new T.MeshStandardMaterial({color: cor(neve ? '#bcc7d2' : s.lugar === 'orla' ? '#d8c59f' : '#85888a'), map: TX.areia, roughness: 1, envMapIntensity: .4})); tras.material.userData.proprio = true;
  tras.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? 60 : 1600); }); tras.rotation.x = -Math.PI / 2; tras.position.set(0, -.12, 20 - tras.geometry.parameters.height / 2); tras.receiveShadow = true; tras.layers.enable(1); G.add(tras);
  /* postes, bancos, lixeiras e canteiros */
  for (let x = -63; x <= 63; x += 14){ if (Math.abs(x) < 3) continue; met.add(TRONCO, matriz(x, 3, 5.7, 0, 0, 0, .1, 6, .1), '#3f4447').add(CIL, matriz(x, .3, 5.7, 0, 0, 0, .15, .6, .15), '#3f4447').caixa(x, 6, 6.4, .08, .08, 1.5, '#3f4447').caixa(x, 5.98, 7, .34, .1, .7, '#3f4447'); neon.caixa(x, 5.92, 7, .26, .04, .5, cor('#ffd9a0').multiplyScalar(H.aceso ? 4 : .45));
    if (H.aceso){ const l = new T.Mesh(new T.PlaneGeometry(11, 9), MT.luzChao); l.rotation.x = -Math.PI / 2; l.position.set(x, .17, 7); G.add(l); } }
  for (let x = -18; x <= 18; x += 6){ con.caixa(x + 2.7, .33, 4.6, 2, .46, .74, '#8f8a80').caixa(x + 2.7, .57, 4.6, 2.1, .06, .84, '#a39d92'); const fl = neve ? null : pick(['#c9b8bd', '#b0596a', '#c9a25a', '#d8d2c6']); for (let i = 0; i < 4; i++){ const px = x + 2.05 + i * .43; tufo(fo, px, .74, 4.6, .24, 16, .3, r, cor(neve ? '#dfe6ea' : '#64794c'), px, .5, 4.6); if (fl) for (let k = 0; k < 6; k++) fo.carta(px + (r() - .5) * .42, .9 + r() * .12, 4.6 + (r() - .5) * .4, .12, r() * 2, r() * 6, 0, 0, 1, .5, cor(fl)); } }
  for (const x of [-21.4, -10.2, 13.8, 21.4]){ for (let i = 0; i < 4; i++) con.caixa(x, .5, 4.35 + i * .13, 1.8, .05, .1, '#8a6a4c'); for (let i = 0; i < 3; i++) con.caixa(x, .7 + i * .14, 4.25, 1.8, .1, .04, '#8a6a4c'); for (const d of [-.75, .75]) met.caixa(x + d, .36, 4.5, .06, .5, .5, '#33373a').caixa(x + d, .75, 4.22, .05, .6, .05, '#33373a'); met.add(CIL, matriz(x + 1.6, .5, 4.6, 0, 0, 0, .22, .76, .22), '#4c5a50').add(CIL, matriz(x + 1.6, .9, 4.6, 0, 0, 0, .24, .06, .24), '#2f3634'); }

  /* do lado de cá, abaixo da linha de tiro: só a câmera da bala passa por aqui */
  if (s.lugar !== 'orla') for (const z of [44, 86]) cal.caixa(0, -.1, z, 260, .06, 3, neve ? '#d5dce3' : '#b5ad9f');
  for (let i = 0; i < 46; i++){ const x = -75 + (i * 47 % 150) + r() * 6, z = 60 + (i * 29 % 48), q = 3.4 + r() * 1.3; if (Math.abs(z - 86) < 3 || q * 1.12 > 16.5 * (z - 22) / (s.dist - 22)) continue;
    if (neve) pinheiro(tr, pin, x, z, q + .4, r, true, true); else if (s.lugar === 'cidade') arvore(tr, fo, x, z, q, r, ['#6f8a4a', '#7f9452', '#657f49']); else if (s.lugar === 'orla') tufo(fo, x, .5, z, .9, 40, .8, r, cor('#6f8456'), x, 0, z, .6); else if (i % 2) ond.caixa(x, 1.2, z, 6.1, 2.55, 2.44, pick(['#9c4038', '#3f6d68', '#3d5f86', '#b5953f', '#c2c4c1'])); }

  if (s.lugar === 'cidade'){
    for (const l of [-1, 1]) for (let i = 0; i < 4; i++) pr(i % 2 ? f0 : f1, l * (33 + i * 24 + r() * 2), 0, -9, 18 + r() * 3, 16 + r() * 26, 18, cp(), true);
    for (let f = 0; f < 5; f++) for (let x = -190 - f * 60; x < 190 + f * 60; x += 21 + r() * 9) pr(r() < .5 ? f0 : f1, x, 0, -48 - f * 46 - r() * 16, 15 + r() * 9, 14 + f * 9 + r() * (26 + f * 13), 18, cp());
    G.add(relevo(2600, 500, 230, -1050, 31, ['#5d7060', '#83907a']));
    for (let i = 0; i < 16; i++) arvore(tr, fo, (i % 2 ? 1 : -1) * (24.5 + r() * 44), i < 8 ? 4.2 : 21.6 + r() * 2, 5.5 + r() * 2.5, r, ['#6f8a4a', '#7f9452', '#8a9a58', '#657f49']);
  }
  if (s.lugar === 'orla'){
    for (let i = 0; i < 3; i++) pr(i % 2 ? f0 : f1, -36 - i * 23, 0, -9, 18, 16 + r() * 20, 15, cp(), true); pr(f1, 58, 0, -9, 18, 13, 15, cp(), true);
    const mar = new T.Mesh(new T.PlaneGeometry(5000, 2600), MT.agua); mar.rotation.x = -Math.PI / 2; mar.position.set(0, -.1, -38 - 1300); G.add(mar);
    /* espuma: faixas quebradas, mais ralas para o fundo */
    for (let i = 0; i < 4; i++) for (let x = -160; x < 160; x += 3){ const y = Math.sin(x * .11 + i * 2) * .9 + Math.sin(x * .37 + i) * .35; if (i && r() < .3 + i * .12) continue; tin.caixa(x + r(), .01 + i * .002, -38.6 - i * 4.2 + y, 3.4, .03, (.5 - i * .09) * (.5 + r()), '#f2f4f3'); }
    /* morros de pedra na baía */
    for (const [x, z, R, h] of [[-150, -620, 62, 150], [-235, -680, 105, 74], [-60, -780, 100, 46], [150, -900, 170, 120], [290, -860, 140, 165], [420, -950, 210, 100], [-380, -900, 220, 130]]) morro(G, x, z, R * 1.25, h, x + 500);
    for (let i = 0; i < 7; i++){ const x = (i % 2 ? 1 : -1) * (26 + r() * 90), z = -90 - r() * 230; gen.add(ESF, matriz(x, .7, z, 0, 0, 0, 2.7, .9, .85), '#e9e7e1').caixa(x - .3, 1.3, z, 1.8, .5, 1, '#d8d5cc'); met.add(CIL, matriz(x, 5, z, 0, 0, 0, .06, 9, .06), '#c9ccce'); const sv = new T.BufferGeometry(); sv.setAttribute('position', new T.Float32BufferAttribute([.12, 1.7, 0, 2.5, 1.8, .25, .1, 9.2, 0, -.12, 1.7, 0, -.1, 8.2, 0, -2.3, 1.7, .2], 3)); sv.setAttribute('normal', new T.Float32BufferAttribute([0, .2, 1, .3, .2, 1, 0, .2, 1, 0, .2, 1, 0, .2, 1, -.3, .2, 1], 3)); gen.add(sv, matriz(x, 0, z), pick(['#efece4', '#f4f1ea', '#e2dccf', '#c98a72'])); }
    for (let i = 0; i < 22; i++){ const x = (i % 2 ? 1 : -1) * (22 + r() * 34), z = -15 - r() * 16; met.add(CIL, matriz(x, 1.1, z, 0, 0, 0, .03, 2.2, .03), '#d8d5cc'); const g1 = pick(['#b0564c', '#c9a45c', '#4f7f86', '#ddd6c6']); for (let k = 0; k < 8; k++){ const w = new T.CylinderGeometry(.05, 1.45, .55, 2, 1, false, k * TAU / 8, TAU / 8); gen.add(w, matriz(x, 2.3, z), k % 2 ? '#eae5d8' : g1); } gen.caixa(x + 1, .3, z + .6, .65, .07, 1.8, '#e4dfd2').add(CUBO, matriz(x + 1, .55, z - .4, -.7, 0, 0, .65, .06, .8), '#e4dfd2'); }
    for (let i = 0; i < 18; i++) palmeira(tr, pa, (i % 2 ? 1 : -1) * (23.5 + (i >> 1) * 6 + r() * 2), i % 3 ? 4.3 : -13 - r() * 5, 8 + r() * 4, r);
  }
  if (s.lugar === 'porto'){
    const mar = new T.Mesh(new T.PlaneGeometry(4000, 2000), MT.agua); mar.rotation.x = -Math.PI / 2; mar.position.set(0, -.6, -34 - 1000); G.add(mar);
    const cc = ['#9c4038', '#b07a4c', '#3f6d68', '#3d5f86', '#b5953f', '#c2c4c1', '#6b4a4a', '#54704f'];
    for (const l of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++){ const n = 1 + Math.floor(r() * 5); for (let k = 0; k < n; k++){ const x = l * (28.5 + i * 7), z = -3 - j * 4.2, c = pick(cc); ond.caixa(x, 1.3 + k * 2.6, z, 6.1, 2.55, 2.44, c); met.caixa(x, 2.55 + k * 2.6, z, 6.12, .12, 2.48, '#3a3f45'); } }
    for (const [x, c] of [[-52, '#b5623f'], [50, '#b8933c'], [98, '#b5623f']]){ for (const a of [-7, 7]) for (const b of [-22, -31]) gen.caixa(x + a, 17, b, 1.1, 34, 1.1, c); for (const b of [-22, -31]){ gen.caixa(x, 20, b, 14, 1.2, 1, c).caixa(x, 33, b, 14, 1.2, 1, c); for (const q of [-1, 1]) gen.add(CUBO, matriz(x, 26.5, b, 0, 0, q * .72, .4, 18, .4), c); } gen.caixa(x, 34.5, -38, 2, 2, 62, c).caixa(x, 44, -30, 1, 20, 1, c).caixa(x, 32, -27, 4, 3, 4, '#d9d8d2'); for (const d of [-1.4, 1.4]) met.caixa(x + d, 24, -46, .07, 19, .07, '#20262c'); for (let y = 2; y < 33; y += 1.2) met.caixa(x + 7.7, y, -22, .5, .06, .06, '#5b6164'); ond.caixa(x, 13.5, -46, 2.44, 2.55, 6.1, pick(cc)); neon.caixa(x, 54.3, -30, .5, .5, .5, cor('#ff2a2a').multiplyScalar(3)); }
    /* navio */
    gen.caixa(28, 6, -72, 150, 7, 20, '#2b3440').caixa(28, 1, -72, 150, 3.4, 20.1, '#6e302c').caixa(28, 10.2, -72, 150, 1.6, 20.4, '#d5d2c8').caixa(88, 21, -72, 14, 22, 18, '#dcdad3').caixa(88, 33, -72, 5, 6, 6, '#b8933c'); for (let y = 13; y < 31; y += 2.6) for (let x = 82.5; x < 95; x += 1.8) vit.caixa(x, y, -62.95, 1, 1, .1, '#1b242b'); for (let x = -40; x < 76; x += 7) for (let k = 0, n = 2 + r() * 4; k < n; k++) ond.caixa(x, 12.4 + k * 2.6, -66 - r() * 2, 6.2, 2.5, 7, pick(cc)); neon.caixa(88, 26, -62.9, 11, 1.4, .1, cor(H.aceso ? '#ffdf9a' : '#6b8593').multiplyScalar(H.aceso ? 2 : .6));
    for (let x = -420; x < 420; x += 24 + r() * 14) pr(r() < .5 ? f0 : f1, x, 0, -520 - r() * 60, 18 + r() * 12, 25 + r() * 80, 18, cp());
    G.add(relevo(2600, 400, 170, -1050, 12, ['#5d6f66', '#858f80']));
  }
  if (neve){
    for (const l of [-1, 1]) for (let i = 0; i < 4; i++){ const x = l * (31 + i * 17), z = -7 - r() * 8, h = 5 + r() * 3, c = pick(['#7a5640', '#6b4a3c', '#8c6b4c', '#5b666b']); mad.caixa(x, h / 2, z, 10, h, 9, c).caixa(x, h * .5, z + 4.9, 10.2, .16, .9, '#4d3a2d'); con.caixa(x, .5, z, 10.3, 1, 9.3, '#837e76'); const tel = new T.CylinderGeometry(4.2, 4.2, 11.4, 3); nev.add(tel, matriz(x, h + 1.7, z, 0, 0, Math.PI / 2).multiply(matriz(0, 0, 0, 0, Math.PI / 2, 0, 1.6, 1, .95)), '#cfd6dd');
      for (const y of [h * .27, h * .76]) for (let k = -1; k <= 1; k++){ const q = x + k * 2.9; if (H.aceso) neon.caixa(q, y, z + 4.52, 1.2, 1.3, .06, cor('#ffc98a').multiplyScalar(1.3)); else vit.caixa(q, y, z + 4.52, 1.2, 1.3, .06, '#27333b'); mad.caixa(q, y + .7, z + 4.56, 1.5, .12, .12, '#d5c9b4').caixa(q, y - .7, z + 4.58, 1.5, .1, .2, '#d5c9b4').caixa(q, y, z + 4.57, .06, 1.3, .06, '#d5c9b4'); for (const d of [-.95, .95]) mad.caixa(q + d, y, z + 4.56, .5, 1.35, .06, '#4a5a4c'); } con.caixa(x + 2.8, h + 4, z - 1, 1, 3, 1, '#79695e'); nev.caixa(x + 2.8, h + 5.6, z - 1, 1.15, .22, 1.15, '#f4f6f8'); }
    for (let i = 0; i < 130; i++){ const l = i % 2 ? 1 : -1, p = i < 26; pinheiro(tr, pin, l * (p ? 24 + r() * 60 : r() * 190), p ? (r() < .5 ? 3.5 : 22) + r() : -22 - r() * 160, 6 + r() * 9, r, true, !p); }
    G.add(relevo(2400, 560, 420, -760, 8, ['#5f6b78', '#8c98a5'], true)); G.add(relevo(1800, 240, 20, -330, 19, ['#a9b6c4', '#c6d0da'], true));
  }
  const add = (l, m, s1) => { if (!l.vazio) G.add(l.malha(m, s1)); };
  add(f0, MT.fundo[0], true); add(f1, MT.fundo[1], true); add(cal, MT.calcada); add(con, MT.concreto, true); add(asf, MT.asfalto); add(tin, MT.tinta); add(vit, MT.vidroCarro); add(mad, MT.madeira, true); add(tr, MT.liso, true); add(fo, MT.copa, true); add(pin, MT.pinho, true); add(gen, MT.liso, true); add(met, MT.metal, true); add(nev, MT.liso, true); add(ond, MT.metalOnda, true); add(neon, MT.neon);
  if (!pa.vazio) G.add(pa.malha(MT.palma, true));
}

/* ===== Pessoas ===== */
function lathe(pts, seg){ const g = new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg || 16); return g; }
function capsula(r1, r2, h){ const p = []; for (let i = 0; i <= 5; i++){ const a = -Math.PI / 2 + i / 5 * Math.PI / 2; p.push([Math.max(.0005, Math.cos(a) * r2), -h + Math.sin(a) * r2]); } for (let i = 0; i <= 5; i++){ const a = i / 5 * Math.PI / 2; p.push([Math.max(.0005, Math.cos(a) * r1), Math.sin(a) * r1]); } return lathe(p, 18); }
let GP;
/* cabeça esculpida a partir de uma esfera: queixo, nariz, órbitas, maçãs do rosto e boca */
const gau = (x, s) => Math.exp(-x * x / (2 * s * s));
function geoCabeca(){
  const g = new T.SphereGeometry(1, 46, 38, -Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++){ let x = p.getX(i), y = p.getY(i), z = p.getZ(i); /* mais pontos na frente, onde fica o rosto */ const rr = Math.hypot(x, z); let an = Math.atan2(x, z); an -= .42 * Math.sin(an); x = Math.sin(an) * rr; z = Math.cos(an) * rr; const fr = clamp(z * 2, 0, 1), baixo = clamp(-y - .05, 0, 1);
    const ax = Math.abs(x); x *= 1 - baixo * .27 + gau(y + .12, .2) * fr * .05; z *= 1 - baixo * (z > 0 ? .1 : .5);
    z += fr * (gau(x, .11) * (gau(y + .16, .1) * .26 + gau(y - .04, .16) * .1) - gau(ax - .37, .16) * gau(y - .1, .11) * .13 + gau(ax - .3, .26) * gau(y - .3, .09) * .05 + gau(x, .2) * gau(y + .5, .06) * .07 - gau(x, .22) * gau(y + .41, .035) * .04 + gau(x, .22) * gau(y + .84, .1) * .1);
    p.setXYZ(i, x * .09, y * .128 + .1, z * .106); }
  g.computeVertexNormals(); return g;
}
function geosPessoa(){
  GP = {coxa: capsula(.094, .066, .42), canela: capsula(.068, .05, .42), braco: capsula(.063, .049, .27), ante: capsula(.052, .036, .25), saia: lathe([[.27, -.5], [.25, -.42], [.18, 0], [.15, .1]], 18),
    tronco: lathe([[.001, -.06], [.15, -.05], [.168, .03], [.156, .1], [.15, .16], [.158, .23], [.17, .3], [.186, .37], [.197, .43], [.19, .48], [.165, .515], [.11, .55], [.066, .57], [.05, .572], [.001, .56]], 48), cinto: new T.CylinderGeometry(1, 1, 1, 48),
    cabeca: geoCabeca(), dedo: new T.CylinderGeometry(.9, .7, 1, 6),
    cabelo: new T.SphereGeometry(1, 40, 14, 0, TAU, 0, Math.PI * .56), aba: new T.CylinderGeometry(.21, .21, .015, 24), copa: new T.CylinderGeometry(.115, .13, .13, 20), pala: new T.CylinderGeometry(.1, .1, .014, 16, 1, false, -Math.PI / 2, Math.PI)};
}
/* mão pendente (palma para o corpo): k = lado */
function mao(l, y, c, k){
  l.add(ESF, matriz(0, y, .004, 0, 0, 0, .021, .046, .038), c, 0);
  for (let i = 0; i < 4; i++){ const z = -.024 + i * .0175, t = .052 - Math.abs(i - 1.6) * .006; l.add(GP.dedo, matriz(-k * .003, y - .036 - t / 2, z + .002, 0, 0, -k * .12, .0095, t, .0095), c, 0).add(GP.dedo, matriz(-k * .013, y - .036 - t * 1.32, z + .002, 0, 0, -k * .42, .0082, t * .75, .0082), c, 0); }
  l.add(GP.dedo, matriz(-k * .008, y - .02, .04, -.55, 0, 0, .011, .06, .011), c, 0);
}
/* fios: claro e escuro alternando em volta da cabeça */
const fios = c => { const b = cor(c), v = new T.Color(); return p => { const a = Math.atan2(p.x, p.z), k = .74 + .34 * Math.abs(Math.sin(a * 17 + p.y * 3)) + .2 * Math.max(0, p.y); return v.copy(b).multiplyScalar(k); }; };
function pessoa(o){
  const g = new T.Group(), corpo = new T.Group(), uL = {value: .4}, mat = comLuz(new T.MeshStandardMaterial({vertexColors: true, roughness: .78, envMapIntensity: .45, bumpMap: TX.tecido, bumpScale: .0055}), uL), cap = o.tipo === 'cap';
  mat.userData.proprio = true; g.add(corpo); corpo.position.y = .92;
  const M = (l, pai, x, y, z) => { const m = l.malha(mat, true); m.position.set(x || 0, y || 0, z || 0); pai.add(m); return m; };
  const blusa = o.blusa, calca = o.calca, luva = cap ? '#15181c' : o.pele, manga = o.mangaCurta ? o.pele : blusa;
  /* tronco */
  const t = new Lote(); t.add(GP.tronco, matriz(0, 0, 0, 0, 0, 0, 1.04, 1, .66), o.aberta && !cap ? (a => { const b = cor(blusa), i = cor(o.aberta), z = b.clone().multiplyScalar(.45); return p => { const l = .03 + Math.max(0, p.y - .2) * .1, x = Math.abs(p.x); return p.z > 0 && x < l ? i : p.z > 0 && x < l + .016 ? z : b; }; })() : blusa).add(TRONCO, matriz(0, .6, -.004, 0, 0, 0, .066, .14, .064), cap ? '#1b1e22' : o.pele, 0); { const q = cor(calca); for (let i = 0; i < t.p.length; i += 3) if (t.p[i + 1] < .05){ t.c[i] = q.r; t.c[i + 1] = q.g; t.c[i + 2] = q.b; } } t.add(ESF, matriz(0, -.015, 0, 0, 0, 0, .17, .066, .112), calca, 0);
  for (const x of [-1, 1]) t.add(ESF, matriz(x * .15, .452, 0, 0, 0, x * -.55, .095, .056, .068), blusa);
  if (!o.saia) t.add(GP.cinto, matriz(0, .052, 0, 0, 0, 0, .179, .036, .119), '#2a1c14', 0).caixa(0, .055, .124, .05, .04, .02, '#a89468');
  if (!cap && !o.saia) t.add(GP.cinto, matriz(0, .088, 0, 0, 0, 0, .176, .036, .117), cor(blusa).multiplyScalar(.78));
  if (cap){
    const cv = o.chefe ? '#7a1420' : '#3d4436'; t.add(GP.tronco, matriz(0, .05, 0, 0, 0, 0, 1.13, .84, .86), cv);
    for (const x of [-.1, 0, .1]) t.caixa(x, .19, .15, .08, .13, .055, '#2a2f26'); t.caixa(-.1, .36, .145, .08, .1, .04, '#22261f').caixa(.09, .37, .15, .09, .035, .02, '#c8b98a'); t.caixa(0, .32, -.17, .26, .32, .1, '#2a2f26'); for (const x of [-.11, .11]) t.caixa(x, .49, .02, .06, .05, .24, '#22261f');
  } else {
    for (const x of [-.09, .09]) t.caixa(x, .17, .112, .07, .012, .012, cor(blusa).multiplyScalar(.5));
    if (o.gravata) t.caixa(0, .34, .138, .045, .32, .02, o.gravata);
    t.add(new T.TorusGeometry(.072, .02, 8, 18), matriz(0, .555, .005, Math.PI / 2, 0, 0), cor(blusa).multiplyScalar(.75));
    if (o.mochila) t.add(ESF, matriz(0, .3, -.185, 0, 0, 0, .15, .215, .1), o.mochila).add(ESF, matriz(0, .22, -.255, 0, 0, 0, .1, .1, .055), cor(o.mochila).multiplyScalar(.8)).caixa(0, .4, -.262, .17, .012, .05, '#26282b').caixa(0, .52, -.15, .06, .05, .02, '#26282b').caixa(-.1, .4, .115, .035, .3, .02, o.mochila).caixa(.1, .4, .115, .035, .3, .02, o.mochila);
    if (o.saia) t.add(GP.saia, matriz(0, 0, 0, 0, 0, 0, 1, 1, .8), calca);
  }
  const tronco = M(t, corpo, 0, 0, 0);
  /* cabeça */
  const c = new Lote(), pele = o.pele, pb = cor(cap ? '#1b1e22' : pele), labio = pb.clone().lerp(cor('#8f3f3a'), .5), rubor = pb.clone().lerp(cor('#b5564a'), .22), sombra = pb.clone().multiplyScalar(.74), pv = new T.Color(), pl = cor(pele);
  c.add(GP.cabeca, matriz(0, .01, 0), cap ? (p => p.z > .05 && Math.abs(p.y - .117) < .02 && Math.abs(p.x) < .066 ? pl : pb) : (p => { const y = (p.y - .1) / .128, x = p.x / .09, f = p.z > .03 ? 1 : 0; pv.copy(pb).lerp(rubor, f * gau(Math.abs(x) - .42, .2) * gau(y + .2, .18) + f * gau(x, .14) * gau(y + .16, .1) * .7).lerp(labio, f * clamp(1.9 * gau(x, .23) * gau(y + .5, .06), 0, 1)).lerp(sombra, f * gau(x, .22) * gau(y + .5, .018) * .8).lerp(sombra, f * gau(Math.abs(x) - .37, .16) * gau(y - .13, .1) * .7); if (o.barbaRala && y < -.28) pv.lerp(sombra, .5); return pv; }), 0);
  for (const x of [-.034, .034]){ c.add(ESF, matriz(x, .124, .0835, 0, 0, 0, .0135, .0078, .012), '#d6d0c8', 0).add(ESF, matriz(x, .124, .0935, 0, 0, 0, .0066, .0074, .004), '#3a2415', 0).add(ESF, matriz(x, .124, .0966, 0, 0, 0, .003, .0035, .002), '#050403', 0).add(ESF, matriz(x, .1322, .085, .3, 0, 0, .0165, .005, .0125), cap ? pl.clone().multiplyScalar(.8) : sombra, 0); if (!cap) c.add(ESF, matriz(x * 1.06, .1475, .0935, .2, 0, x > 0 ? -.1 : .1, .02, .0042, .008), cor(o.cabelo).multiplyScalar(.8), 0).add(ESF, matriz(x * 2.62, .108, -.004, 0, x > 0 ? .35 : -.35, 0, .011, .029, .019), pele, 0).add(ESF, matriz(x * 2.72, .108, 0, 0, x > 0 ? .35 : -.35, 0, .007, .018, .011), sombra, 0); }
  if (!cap){
    const K = fios(o.cabelo), tp = o.tipoCabelo;
    if (tp !== 'careca'){ c.add(GP.cabelo, matriz(0, .128, -.012, -.36, 0, 0, .103, .122, .1195), K, 0); if (tp === 'longo') c.add(ESF, matriz(0, .03, -.062, 0, 0, 0, .104, .19, .062), K, 0); if (tp === 'coque') c.add(ESF, matriz(0, .22, -.09, 0, 0, 0, .055), K, 0); if (tp === 'crespo') for (let i = 0; i < 26; i++){ const a = i * 2.4, e = i / 26; c.add(ESF, matriz(Math.cos(a) * .1 * Math.sqrt(1 - e * e), .15 + e * .1, Math.sin(a) * .1 * Math.sqrt(1 - e * e) - .022, a, 0, 0, .042), K, 0); } }
    if (o.barba) c.add(GP.cabeca, matriz(0, .003, -.001, 0, 0, 0, 1.055, 1.02, 1.045), p => { const y = (p.y - .1) / .128, l = -.27 - .3 * gau(p.x / .09, .2) * (p.z > 0 && y > -.62 ? 1 : 0); return p.z > -.03 ? K(p).lerp(pb, clamp((y - l) * 7 + .5, 0, 1)) : pb; }, 0);
    if (o.oculos){ for (const x of [-.04, .04]) c.caixa(x, .127, .118, .062, .04, .016, o.oculos); c.caixa(0, .135, .12, .02, .009, .01, o.oculos).caixa(-.093, .135, .06, .008, .01, .12, o.oculos).caixa(.093, .135, .06, .008, .01, .12, o.oculos); }
    const h = o.chapeu; if (h){ if (h.tipo === 'bone') c.add(GP.cabelo, matriz(0, .15, -.005, 0, 0, 0, .112, .115, .124), h.cor, 0).add(GP.pala, matriz(0, .153, .1, .14, 0, 0, .98, .7, 1.05), cor(h.cor).multiplyScalar(.85), 0).add(ESF, matriz(0, .264, -.005, 0, 0, 0, .012, .006, .012), h.cor, 0); if (h.tipo === 'chapeu') c.add(GP.copa, matriz(0, .24, -.005), h.cor).add(GP.aba, matriz(0, .182, -.005), h.cor).add(CIL, matriz(0, .195, -.005, 0, 0, 0, .134, .026, .134), '#1c1c1c'); if (h.tipo === 'gorro') c.add(GP.cabelo, matriz(0, .135, -.008, 0, 0, 0, .122, .15, .13), h.cor).add(ESF, matriz(0, .295, -.008, 0, 0, 0, .036), '#ffffff'); }
  } else if (o.chefe) c.add(ESF, matriz(.02, .205, -.01, 0, 0, -.25, .14, .05, .14), '#e01e37').caixa(-.05, .2, .105, .03, .03, .02, '#ffd166');
  else c.add(GP.cabelo, matriz(0, .14, -.008, 0, 0, 0, .1, .108, .114), '#23272b', 0);
  const cabeca = M(c, tronco, 0, .622, .006);
  const lado = k => {
    const b = M(new Lote().add(GP.braco, matriz(0, 0, 0), blusa), tronco, k * .202, .445, 0); b.rotation.order = 'YXZ';
    const la = new Lote().add(GP.ante, matriz(0, 0, 0), manga, o.mangaCurta && !cap ? 0 : 1); if (!o.mangaCurta || cap) la.add(CIL, matriz(0, -.262, 0, 0, 0, 0, .042, .026, .042), cor(blusa).multiplyScalar(.7)); mao(la, -.315, luva, k);
    const a = M(la, b, 0, -.28, 0);
    const cx = M(new Lote().add(GP.coxa, matriz(0, 0, 0), o.saia ? pele : calca, o.saia ? 0 : 1), corpo, k * .092, -.03, 0), sp = o.sapato || '#1d1f22';
    const cn = M(new Lote().add(GP.canela, matriz(0, 0, 0), o.saia ? pele : calca, o.saia ? 0 : 1).add(ESF, matriz(0, -.43, 0, 0, 0, 0, .046, .055, .062), sp, 0).add(ESF, matriz(0, -.442, .075, .1, 0, 0, .05, .036, .095), sp, 0).add(ESF, matriz(0, -.468, .05, 0, 0, 0, .052, .013, .12), cap ? '#0c0d0f' : '#8f8a80', 0), cx, 0, -.43, 0);
    return {b, a, cx, cn};
  };
  const E = lado(1), D = lado(-1);
  const p = {g, corpo, tronco, cabeca, E, D, mat, uL, pose: {}};
  if (cap){ const f = new Lote(); f.caixa(0, 0, .1, .045, .075, .42, '#15181c').caixa(0, .01, .46, .05, .05, .3, '#23272d').add(CIL, matriz(0, .01, .72, Math.PI / 2, 0, 0, .012, .28, .012), '#0c0d0f').caixa(0, -.12, .2, .035, .19, .07, '#0f1114').caixa(0, -.03, -.2, .04, .11, .2, '#5a3a22').caixa(0, .07, .1, .03, .04, .16, '#0c0d0f'); p.fuzil = M(f, tronco, -.06, .3, .27); }
  return p;
}
/* ângulos-alvo das juntas; k = suavização (1 = imediato) */
function posar(p, nome, fase, k){
  const s = Math.sin(fase), c = Math.cos(fase), z = {h: .92, incl: 0, eb: [.06 * s, .1], ea: -.18, db: [-.06 * s, .1], da: -.18, ec: 0, en: 0, dc: 0, dn: 0, cab: 0, fz: null};
  if (nome === 'anda' || nome === 'corre'){ const q = nome === 'corre' ? 1.5 : 1; z.ec = -s * .5 * q; z.dc = s * .5 * q; z.en = Math.max(0, c) * .75 * q; z.dn = Math.max(0, -c) * .75 * q; z.eb = [s * .5 * q, .1]; z.db = [-s * .5 * q, .1]; z.ea = z.da = -.35 * q; z.h = .915 + Math.abs(c) * .02; z.incl = .06 * q; }
  if (nome === 'maos'){ z.eb = [-2.75 + s * .04, .34]; z.db = [-2.75 - s * .04, .34]; z.ea = z.da = -.35; z.cab = .1; }
  if (nome === 'joelhos'){ z.h = .5; z.en = z.dn = 1.52; z.eb = [-2.6 + s * .05, .5]; z.db = [-2.6 - s * .05, .5]; z.ea = z.da = -1; z.cab = .2; }
  if (nome === 'agacha'){ z.h = .5; z.ec = -1.75; z.en = 1.9; z.dc = -.35; z.dn = 1.8; z.incl = .35; z.eb = z.db = [-1.3, .1]; z.ea = z.da = -1.7; z.cab = .2; }
  if (nome === 'comemora'){ z.eb = [-2.7, .35 + s * .15]; z.db = [-2.7, .35 - s * .15]; z.ea = z.da = -.15; z.h = .93 + Math.abs(s) * .05; }
  if (nome === 'fala'){ z.eb = [-.35, .15]; z.ea = -2.25; z.db = [-.35 + s * .15, .1]; z.da = -1 + s * .25; z.cab = s * .06; }
  if (nome === 'caido'){ z.eb = [-.4, .9]; z.db = [.3, .7]; z.ea = z.da = -.4; z.ec = -.35; z.en = .6; z.dn = .2; }
  if (p.fuzil && nome !== 'caido'){ const mira = nome === 'mira'; if (nome === 'agacha' || mira || nome === 'anda' || nome === 'parado'){ z.db = mira ? [-1.0, .2, -.35] : [-.4, .12, -.3]; z.da = mira ? -1.05 : -1.05; z.eb = mira ? [-1.42, 0, -.42] : [-.85, 0, -.5]; z.ea = mira ? -.25 : -.75; z.fz = mira ? [0, .44, .2, 0] : [-.02, .24, .19, .42]; } }
  k = k == null ? 1 : k;
  const L = (o, e, v) => { o[e] = lerp(o[e], v, k); };
  L(p.corpo.position, 'y', z.h); L(p.tronco.rotation, 'x', z.incl); L(p.cabeca.rotation, 'x', z.cab);
  L(p.E.b.rotation, 'x', z.eb[0]); L(p.E.b.rotation, 'z', z.eb[1]); L(p.E.b.rotation, 'y', z.eb[2] || 0); L(p.D.b.rotation, 'y', -(z.db[2] || 0)); L(p.E.a.rotation, 'x', z.ea); L(p.D.b.rotation, 'x', z.db[0]); L(p.D.b.rotation, 'z', -z.db[1]); L(p.D.a.rotation, 'x', z.da);
  L(p.E.cx.rotation, 'x', z.ec); L(p.E.cn.rotation, 'x', z.en); L(p.D.cx.rotation, 'x', z.dc); L(p.D.cn.rotation, 'x', z.dn);
  if (z.fz){ L(p.fuzil.position, 'x', z.fz[0]); L(p.fuzil.position, 'y', z.fz[1]); L(p.fuzil.position, 'z', z.fz[2]); L(p.fuzil.rotation, 'x', z.fz[3]); }
}

/* ===== Carros e drones ===== */
const PERFIL = {
  sedan: {c: [[-2.2, .38], [-2.24, .82], [-1.5, .95], [1, .93], [2.05, .8], [2.22, .55], [2.18, .34]], v: [[-1.62, .93], [-1.05, 1.42], [.35, 1.44], [1.12, .92]], l: 1.76, h: 1.46},
  suv: {c: [[-2.2, .45], [-2.24, 1.05], [-2.1, 1.12], [1.15, 1.08], [2.1, .98], [2.24, .62], [2.2, .42]], v: [[-2.08, 1.1], [-1.85, 1.72], [.45, 1.74], [1.2, 1.06]], l: 1.86, h: 1.76},
  esportivo: {c: [[-2.15, .32], [-2.2, .82], [-1.7, .92], [.7, .8], [2.05, .62], [2.24, .42], [2.2, .28]], v: [[-1.5, .88], [-.75, 1.2], [.1, 1.2], [.98, .78]], l: 1.86, h: 1.22},
  van: {c: [[-2.4, .42], [-2.44, 1.2], [1.5, 1.2], [2.3, 1.02], [2.46, .62], [2.42, .4]], v: [[-2.42, 1.18], [-2.36, 2.05], [1, 2.05], [1.72, 1.16]], l: 1.9, h: 2.08}
};
const PNEU = new T.TorusGeometry(.25, .085, 10, 32), ARO = new T.TorusGeometry(.212, .014, 6, 32);
/* arredonda os cantos do contorno e, depois, a luz nas emendas suaves (até 42 graus) */
function redondo(p, n){ for (; n > 0; n--) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [[a[0] * .8 + b[0] * .2, a[1] * .8 + b[1] * .2], [a[0] * .2 + b[0] * .8, a[1] * .2 + b[1] * .8]]; }); return p; }
function suaviza(g){
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), o = n.array.slice();
  for (let i = 0; i < p.count; i++){ const k = Math.round(p.getX(i) * 2e3) + '_' + Math.round(p.getY(i) * 2e3) + '_' + Math.round(p.getZ(i) * 2e3); if (!m.has(k)) m.set(k, []); m.get(k).push(i); }
  for (const q of m.values()) for (const i of q){ let x = 0, y = 0, z = 0; for (const j of q) if (o[i * 3] * o[j * 3] + o[i * 3 + 1] * o[j * 3 + 1] + o[i * 3 + 2] * o[j * 3 + 2] > .74){ x += o[j * 3]; y += o[j * 3 + 1]; z += o[j * 3 + 2]; } const l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); }
  return g;
}
const RODA = new T.CylinderGeometry(1, 1, 1, 36);
function viga(l, a, b, w, h, c){ const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = d.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); l.add(CUBO, new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new T.Vector3(w, t, h)), c); }
function perfil(pts, larg, chanfro){
  const f = new T.Shape(); f.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => f.lineTo(p[0], p[1])); f.closePath();
  const g = new T.ExtrudeGeometry(f, {depth: larg - chanfro * 2, bevelEnabled: true, bevelThickness: chanfro, bevelSize: chanfro * .7, bevelSegments: 3}); g.translate(0, 0, -(larg - chanfro * 2) / 2); return suaviza(g);
}
/* carroceria mais estreita em cima e nas pontas, como num carro de verdade */
function afina(g, y0, y1, k, ponta){ const p = g.attributes.position; for (let i = 0; i < p.count; i++){ const q = clamp((p.getY(i) - y0) / (y1 - y0), 0, 1); p.setZ(i, p.getZ(i) * (1 - k * q) * (1 - ponta * Math.pow(Math.min(1, Math.abs(p.getX(i)) / 2.3), 5))); } g.computeVertexNormals(); return suaviza(g); }
/* carro de frente para +x */
function carro(c, tipo, o){
  const P = PERFIL[tipo], g = new T.Group(), b = new Lote(), v = new Lote(), s = new Lote(), n = new Lote(); o = o || {};
  if (!P.gc){ const yv = P.v[0][1]; const [v1, v2] = [P.v[1], P.v[2]]; P.gc = afina(perfil(redondo(P.c, 2), P.l, .12), .3, 1.3, .06, .13); P.gv = afina(perfil(P.v, P.l - .18, .07), yv, P.h, .17, 0); P.gt = perfil(redondo([[v1[0] - .1, P.h - .05], [v1[0] + .12, P.h + .02], [v2[0] - .12, P.h + .02], [v2[0] + .12, P.h - .05]], 1), (P.l - .18) * .83 + .02, .05); }
  const yv = P.v[0][1], pr = '#17191c', ld = P.l / 2;
  b.add(P.gc, matriz(0, 0, 0), c).add(P.gt, matriz(0, 0, 0), c); v.add(P.gv, matriz(0, 0, 0), '#10171c');
  { const zb = ld - .1, zt = (ld - .09) * .83 - .015; for (const z of [-1, 1]) for (const [a, e] of [[P.v[0], P.v[1]], [P.v[3], P.v[2]]]) viga(b, [a[0], a[1] - .02, z * zb], [e[0], e[1], z * zt], .09, .07, c); }
  for (const z of [-1, 1]){ const ang = z * -.17 * (P.l / 2 - .09) / (P.h - yv); b.add(CUBO, matriz(-.32, (yv + P.h) / 2, z * (ld - .165), ang, 0, 0, .07, P.h - yv, .05), pr);
    for (const x of [-1.05, -.3, .72]) s.caixa(x, .66, z * (ld - .018), .012, .5, .02, pr); for (const x of [-.86, .02]) s.caixa(x, .8, z * (ld - .012), .16, .026, .03, '#4c5053'); s.caixa(-.1, .36, z * (ld - .03), 2.1, .09, .05, pr); b.add(ESF, matriz(P.v[3][0] - .3, yv + .1, z * (ld + .01), 0, 0, 0, .06, .07, .11), c); s.caixa(P.v[3][0] - .3, yv + .03, z * (ld - .08), .05, .04, .14, pr); }
  for (const x of [-1.4, 1.36]) for (const z of [-1, 1]){ s.add(RODA, matriz(x, .37, z * (ld - .12), Math.PI / 2, 0, 0, .4, .25, .4), '#0b0c0d'); s.add(PNEU, matriz(x, .33, z * (ld - .09), 0, 0, 0, 1), '#1a1b1d'); s.add(RODA, matriz(x, .33, z * (ld - .03), Math.PI / 2, 0, 0, .225, .05, .225), '#33373a').add(ARO, matriz(x, .33, z * (ld - .004), 0, 0, 0, 1), '#8b9195'); for (let i = 0; i < 10; i++){ const a = Math.floor(i / 2) * TAU / 5 + (i % 2 ? .16 : -.16); s.add(CUBO, matriz(x + Math.cos(a) * .115, .33 + Math.sin(a) * .115, z * (ld + .002), 0, 0, a, .2, .026, .02), '#7e8488'); } s.add(CIL, matriz(x, .33, z * (ld + .008), Math.PI / 2, 0, 0, .05, .02, .05), '#d0d4d6'); }
  s.caixa(0, .33, 0, 3.9, .16, P.l - .3, pr); const hy = P.c[P.c.length - 2][1], fx = P.c[P.c.length - 2][0] + .05, tx = P.c[1][0] - .06;
  s.caixa(fx, hy + .04, 0, .06, .15, P.l * .42, '#0d0e10').caixa(fx + .01, hy - .14, 0, .06, .1, P.l * .6, '#0d0e10').caixa(fx + .035, hy - .02, 0, .02, .1, .4, '#d9d9d2').caixa(tx - .02, .56, 0, .03, .1, .4, '#d9d9d2').caixa(tx, .42, 0, .1, .12, P.l * .72, pr); for (let i = -1; i <= 1; i++) s.caixa(fx + .035, hy + .04 + i * .045, 0, .01, .012, P.l * .4, '#9aa0a3');
  for (const z of [-1, 1]){ n.caixa(P.c[P.c.length - 2][0] + .04, hy + .1, z * (P.l / 2 - .34), .06, .13, .34, cor('#fff6da').multiplyScalar(o.farol ? 5 : 1.1)); n.caixa(P.c[1][0] - .05, P.c[1][1] - .1, z * (P.l / 2 - .3), .05, .13, .32, cor('#ff1f1f').multiplyScalar(o.farol ? 2.6 : .8)); }
  if (o.taxi) n.caixa(-.2, P.h + .1, 0, .3, .16, .6, cor('#ffe38a').multiplyScalar(1.2));
  if (o.faixa) b.caixa(-.1, .72, P.l / 2 + .055, 3.2, .16, .02, o.faixa).caixa(-.1, .72, -P.l / 2 - .055, 3.2, .16, .02, o.faixa);
  if (o.policia){ g.luzes = ['#ff1a1a', '#1a5bff'].map((k, i) => { const m = new T.Mesh(new T.BoxGeometry(.3, .14, .5), new T.MeshBasicMaterial({color: cor(k)})); m.material.userData.proprio = true; m.userData.cor = cor(k); m.position.set(-.35, P.h + .09, i ? .3 : -.3); g.add(m); return m; }); }
  g.add(b.malha(MT.pintura, true), v.malha(MT.vidroCarro, true), s.malha(MT.liso, true), n.malha(MT.neon, false, false)); g.alturaCarro = P.h; g.largCarro = P.l;
  return g;
}
function drone(c){
  const g = new T.Group(), b = new Lote(), n = new Lote(), uL = {value: .25}, mat = comLuz(new T.MeshStandardMaterial({vertexColors: true, roughness: .4, metalness: .3}), uL); mat.userData.proprio = true;
  b.add(ESF, matriz(0, 0, 0, 0, 0, 0, .3, .13, .22), c).add(ESF, matriz(0, -.13, .12, 0, 0, 0, .09), '#14181d'); n.add(ESF, matriz(0, -.13, .2, 0, 0, 0, .035), cor('#ff3030').multiplyScalar(4)).caixa(-.18, .02, .2, .05, .03, .03, cor('#35ff6b').multiplyScalar(4)).caixa(.18, .02, .2, .05, .03, .03, cor('#ff3030').multiplyScalar(4));
  g.helices = []; for (const x of [-1, 1]) for (const z of [-1, 1]){ b.add(CUBO, matriz(x * .27, .02, z * .24, 0, -x * z * .72, 0, .5, .035, .05), '#e9eef2').add(CIL, matriz(x * .45, .06, z * .4, 0, 0, 0, .045, .11, .045), '#20262c'); const h = new T.Mesh(new T.CylinderGeometry(.27, .27, .008, 24), new T.MeshBasicMaterial({color: cor('#dfeaf2'), transparent: true, opacity: .34, depthWrite: false})); h.material.userData.proprio = true; h.position.set(x * .45, .13, z * .4); g.add(h); g.helices.push(h); }
  g.add(b.malha(mat, true), n.malha(MT.neon, false, false)); g.uL = uL; return g;
}

/* ===== Armas ===== (cano para -z, origem na empunhadura) */
function perfilZ(pts, larg, ch){ const g = perfil(pts.length > 14 ? redondo(pts, 1) : pts, larg, ch); g.rotateY(Math.PI / 2); return g; }
function arma(def, pecas, pint, supressor){
  const g = new T.Group(), met = new Lote(), pol = new Lote(), mad = new Lote(), vid = new Lote(), K = cor(pint.cor), nl = pecas.luneta || 0, nc = pecas.cano || 0, L = def.cano * (1 + nc * .03);
  const cz = (y, z0, z1, r, c) => met.add(CIL, matriz(0, y, (z0 + z1) / 2, Math.PI / 2, 0, 0, r, Math.abs(z1 - z0), r), c), aco = '#5c646e', preto = '#1a1d22';
  /* cano, com aletas nos pesados */
  const rc = .0105 + (def.cano - .5) * .012; cz(.045, -.18, -.18 - L, rc, aco); if (def.cano > .7) for (let i = 0; i < 9; i++) cz(.045, -.26 - i * .028, -.268 - i * .028, rc * 1.45, preto);
  const boca = -.18 - L; if (supressor){ cz(.045, boca + .03, boca - .2, .024, preto); for (let i = 0; i < 4; i++) cz(.045, boca - .02 - i * .045, boca - .026 - i * .045, .0255, aco); g.boca = boca - .2; }
  else { cz(.045, boca + .01, boca - .06, rc * 1.7, preto); if (nc > 1) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) met.caixa(s * rc * 1.5, .045, boca - .02 - i * .02, .012, .012, .008, aco); g.boca = boca - .06; }
  /* caixa da culatra */
  met.add(perfilZ([[-.13, .015], [-.13, .066], [-.1, .078], [.17, .078], [.2, .06], [.2, .015]], .046, .006), matriz(0, 0, 0), preto); met.caixa(.0245, .053, -.02, .004, .02, .09, aco);
  for (let i = 0; i < 16; i++) met.caixa(0, .083, .1 - i * .018, .022, .008, .009, preto);
  met.caixa(0, -.012, -.055, .006, .006, .09, preto).caixa(0, -.03, -.1, .006, .036, .006, preto).caixa(0, -.018, -.05, .005, .028, .006, aco);
  const pl = .06 + def.pente * .008 + (pecas.carregador || 0) * .008; met.add(CUBO, matriz(0, .01 - pl / 2, -.135, .08, 0, 0, .026, pl, .062), preto).add(CUBO, matriz(0, .008 - pl, -.14, .08, 0, 0, .03, .012, .068), aco);
  /* coronha */
  if (def.coronha === 'madeira') mad.add(perfilZ([[-.48, -.085], [-.48, .035], [-.46, .047], [-.4, .05], [-.28, .042], [-.2, .034], [-.1, .03], [.42, .028], [.455, .018], [.465, .004], [.44, -.006], [.25, -.014], [.02, -.016], [-.04, -.032], [-.055, -.06], [-.066, -.108], [-.09, -.12], [-.115, -.112], [-.125, -.07], [-.15, -.042], [-.2, -.034], [-.32, -.056]], .048, .012), matriz(0, 0, 0), pint.id === 'grafite' ? '#7d5a40' : K);
  else {
    const px = def.coronha === 'pesada' ? 1.15 : 1; pol.add(perfilZ([[-.46, -.1], [-.46, .045], [-.24, .045], [-.24, .02], [-.12, .02], [-.12, -.002], [-.2, -.005], [-.27, -.04], [-.33, -.1]], .042 * px, .006), matriz(0, 0, 0), K);
    pol.add(perfilZ([[-.12, .028], [.5, .028], [.52, .012], [.5, -.012], [-.04, -.014], [-.08, -.12], [-.125, -.115], [-.12, -.02]], .05 * px, .006), matriz(0, 0, 0), K); pol.caixa(0, .065, .33, .034, .022, .15, '#14171b');
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) met.caixa(s * .0262 * px, .01, -.22 - i * .045, .002, .012, .03, '#0c0e11'); if (def.coronha !== 'tatica' || pecas.coronha > 2) for (const s of [-1, 1]) met.add(CIL, matriz(s * .035, -.075, -.45, 0, 0, s * .32, .006, .15, .006), aco).add(ESF, matriz(s * .06, -.15, -.45, 0, 0, 0, .011), '#14171b');
  }
  met.caixa(0, -.02, .468, .04, .12, .014, '#0d0f12');
  /* luneta: cresce com o aumento */
  const R = .017 + def.zoom * .0011 + nl * .001, S = .1 + def.zoom * .006 + nl * .006, y = .098 + R; const lz = (a, b, r1, c) => cz(y, a, b, r1, c);
  lz(.1, -.12, .0145, preto); lz(-.12, -.12 - S, R, preto); lz(-.12 - S, -.135 - S, R * 1.08, nl > 2 ? '#e0a52a' : aco); lz(.1, .17, R * .92, preto); lz(.17, .176, R * .98, aco); met.add(CIL, matriz(0, y + .022, -.02, 0, 0, 0, .013, .022, .013), aco).add(CIL, matriz(.022, y, -.02, 0, 0, Math.PI / 2, .012, .02, .012), aco); for (const z of [.05, -.09]) met.caixa(0, .098, z, .026, .03, .022, aco);
  vid.add(CIL, matriz(0, y, -.1355 - S, Math.PI / 2, 0, 0, R * .9, .003, R * .9), '#2b2140').add(CIL, matriz(0, y, .1765, Math.PI / 2, 0, 0, R * .8, .003, R * .8), '#0a1016'); met.add(new T.TorusGeometry(R * .9, R * .1, 8, 30), matriz(0, y, .177), preto);
  const fer = new T.Group(), fl = new Lote(); fl.add(CIL, matriz(.04, .045, .1, 0, 0, Math.PI / 2 - .5, .0055, .06, .0055), aco).add(ESF, matriz(.066, .031, .1, 0, 0, 0, .0125), preto).add(CIL, matriz(0, .055, .1, Math.PI / 2, 0, 0, .011, .12, .011), aco); fer.add(fl.malha(MT.armaMetal, true)); g.ferrolho = fer;
  g.add(met.malha(MT.armaMetal, true), pol.malha(pint.id === 'ouro' ? MT.ouro : MT.armaCorpo, true), vid.malha(MT.vidroCarro), fer); if (!mad.vazio) g.add(mad.malha(pint.id === 'ouro' ? MT.ouro : MT.armaMadeira, true)); g.comp = -g.boca + .47; g.meio = (g.boca + .47) / 2;
  return g;
}
/* mão esquerda enluvada segurando a telha do fuzil, com a manga da farda (só na visão de quem atira) */
function maoApoio(){
  const g = new T.Group(), l = new Lote(), lv = '#2b2d2b', lv2 = '#3a3c38', mg = '#4b5142', z0 = -.3;
  l.add(ESF, matriz(-.004, -.036, z0, 0, .1, 0, .042, .024, .056), lv).add(ESF, matriz(-.03, -.03, z0 + .02, 0, 0, .5, .022, .03, .05), lv2);
  for (let i = 0; i < 4; i++){ const z = z0 - .042 + i * .0255; l.add(ESF, matriz(.026, -.03, z, 0, 0, .75, .026, .0125, .0125), lv).add(ESF, matriz(.0365, -.008, z, 0, 0, 1.45, .023, .0115, .0118), lv2).add(ESF, matriz(.033, .013, z, 0, 0, 2.1, .016, .0105, .011), lv); }
  l.add(ESF, matriz(-.037, -.004, z0 - .012, .25, 0, -.12, .013, .03, .016), lv).add(ESF, matriz(-.0345, .019, z0 - .026, .5, 0, -.3, .0115, .02, .013), lv2);
  const a = new T.Vector3(-.03, -.045, z0 + .045), b = new T.Vector3(-.19, -.36, .12), d = b.clone().sub(a), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), d.clone().normalize()), em = (k, r1, len, c, geo) => l.add(geo || CIL, new T.Matrix4().compose(a.clone().addScaledVector(d, k), q, new T.Vector3(r1, len, r1)), c);
  em(.05, .03, .07, lv); em(.12, .036, .022, '#1f211f'); em(.62, .058, d.length(), mg, MANGA); for (let i = 0; i < 5; i++) em(.2 + i * .13, .041 + i * .0035, .035, i % 2 ? '#454b3d' : '#525847', ESF);
  g.add(l.malha(MT.armaPano, true)); return g;
}
const MANGA = new T.CylinderGeometry(.7, 1.1, 1, 22, 1);

/* ===== Pós-processamento: brilho, cor, luneta ===== */
let R, tela0, pos, telaCena, telaCam, rtA, rtB, rtC, rtD, rtO, rtO2, mB1, mB2, mF, mO, mO2, mO3, matProf, quad, caps = false;
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
function posInit(){
  telaCena = new T.Scene(); telaCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; telaCena.add(quad);
  const S = (u, f) => new T.ShaderMaterial({uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + f, depthTest: false, depthWrite: false});
  mB1 = S({tx: {value: null}, px: {value: new T.Vector2()}, corte: {value: 1.1}}, `uniform sampler2D tx; uniform vec2 px; uniform float corte;
    vec3 a(vec2 o){ vec3 c = min(texture2D(tx, vUv + o * px).rgb, vec3(12.)); return c * smoothstep(corte, corte * 2.2, max(c.r, max(c.g, c.b))); }
    void main(){ gl_FragColor = vec4((a(vec2(-1.)) + a(vec2(1., -1.)) + a(vec2(-1., 1.)) + a(vec2(1.))) * .25, 1.); }`);
  mB2 = S({tx: {value: null}, d: {value: new T.Vector2()}}, `uniform sampler2D tx; uniform vec2 d;
    void main(){ vec3 c = texture2D(tx, vUv).rgb * .2; c += (texture2D(tx, vUv + d * 1.4).rgb + texture2D(tx, vUv - d * 1.4).rgb) * .19; c += (texture2D(tx, vUv + d * 3.3).rgb + texture2D(tx, vUv - d * 3.3).rgb) * .13; c += (texture2D(tx, vUv + d * 5.6).rgb + texture2D(tx, vUv - d * 5.6).rgb) * .08; gl_FragColor = vec4(c, 1.); }`);
  mF = S({tx: {value: null}, tb: {value: null}, asp: {value: 1}, raio: {value: .5}, lun: {value: 0}, term: {value: 0}, sat: {value: 1.2}, exp: {value: 1}, clarao: {value: 0}, dano: {value: 0}, t: {value: 0}},
    `uniform sampler2D tx, tb; uniform float asp, raio, lun, term, sat, exp, clarao, dano, t;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    void main(){ vec2 p = (vUv - .5) * vec2(asp, 1.); float r = length(p) / raio, dentro = 1. - smoothstep(.985, 1.005, r); vec2 u = vUv;
      vec2 ab = (vUv - .5) * lun * .005 * smoothstep(.6, 1., r) * dentro; u -= (vUv - .5) * lun * .022 * pow(min(r, 1.), 4.) * dentro;
      vec3 c = vec3(texture2D(tx, u + ab).r, texture2D(tx, u).g, texture2D(tx, u - ab).b) + texture2D(tb, u).rgb * .75;
      c = aces(c * exp); float l = dot(c, vec3(.2126, .7152, .0722)); c = max(vec3(0.), mix(vec3(l), c, sat)); c = mix(c, c * c * (3. - 2. * c), .16); c *= mix(vec3(.985, 1., 1.02), vec3(1.02, 1., .975), smoothstep(.05, .6, l));
      if (term > .01){ float g = pow(l, .8); vec3 f = mix(vec3(.01, .03, .12), vec3(.1, .35, .5), g); f = mix(f, vec3(1., .42, .05), smoothstep(.62, .85, g)); f = mix(f, vec3(1., .97, .8), smoothstep(.85, 1., g)); c = mix(c, f, term); }
      c += vec3(1., .85, .6) * clarao;
      float v = mix(1. - .3 * smoothstep(.45, 1.15, length(p) / max(asp, 1.) * 1.6), 1. - .78 * smoothstep(.66, 1., r), lun); c *= v; c += lun * dentro * vec3(.16, .2, .3) * .1 * smoothstep(.55, .97, r) * smoothstep(-.2, 1., dot(normalize(p + .0001), vec2(-.6, .8)));
      vec3 fora = vec3(.0012, .0016, .0025) + .02 * smoothstep(1.06, 1.0, r) * vec3(.5, .6, .8); c = mix(c, mix(fora, c, dentro), smoothstep(.35, .8, lun));
      c = mix(c, vec3(.75, .02, .02), dano * smoothstep(.3, 1.2, length(p)) * .7);
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0001)), vec3(1. / 2.4)) - .055, step(.0031308, c));
      float g = fract(sin(dot(gl_FragCoord.xy + t, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(c + (g - .5) * .014, 1.); }`);
  mF.toneMapped = false;
  /* sombra de contato (oclusão): lê a profundidade em meia resolução e escurece cantos e encontros */
  const alt2 = `uniform sampler2D td; uniform vec2 px, tg; uniform float n0, f0;
    float zv(vec2 u){ float d = texture2DLodEXT(td, u, 0.).x; return n0 * f0 / (f0 - d * (f0 - n0)); }
    vec3 pv(vec2 u, float z){ return vec3((u * 2. - 1.) * tg * z, -z); }\n`;
  const uD = {td: {value: null}, px: {value: new T.Vector2()}, tg: {value: new T.Vector2()}, n0: {value: 1}, f0: {value: 6000}};
  mO = S(Object.assign({raioM: {value: .95}}, uD), alt2 + `uniform float raioM;
    void main(){ float z = zv(vUv); if (z > 420.){ gl_FragColor = vec4(1.); return; } vec3 p = pv(vUv, z);
      vec3 a = pv(vUv + vec2(px.x, 0.), zv(vUv + vec2(px.x, 0.))) - p, b = p - pv(vUv - vec2(px.x, 0.), zv(vUv - vec2(px.x, 0.))), c = pv(vUv + vec2(0., px.y), zv(vUv + vec2(0., px.y))) - p, d = p - pv(vUv - vec2(0., px.y), zv(vUv - vec2(0., px.y)));
      vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
      float R = clamp(raioM / (z * tg.y) * .5 / px.y, 3., 64.), g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), s = 0.;
      for (int i = 0; i < 12; i++){ float k = (float(i) + g) / 12., t = float(i) * 2.399963 + g * 6.2831853; vec2 u = vUv + vec2(cos(t), sin(t)) * R * k * px; vec3 v = pv(u, zv(u)) - p; float l = dot(v, v); s += max(0., dot(v, n) - .02 - z * .00012) / (l + .06) * smoothstep(raioM * raioM * 2.2, 0., l); }
      gl_FragColor = vec4(vec3(clamp(1. - s * .17, .32, 1.)), 1.); }`);
  mO2 = S(Object.assign({tx: {value: null}}, uD), alt2 + `uniform sampler2D tx;
    void main(){ float z = zv(vUv), s = 0., w = 0.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++){ vec2 u = vUv + vec2(float(x), float(y)) * px; float k = 1. / (.02 + abs(zv(u) - z)); s += texture2DLodEXT(tx, u, 0.).r * k; w += k; } gl_FragColor = vec4(vec3(s / w), 1.); }`);
  /* o borrão sai em meia resolução; aqui só escurece a imagem com ele */
  mO3 = S({tx: {value: null}}, 'uniform sampler2D tx; void main(){ gl_FragColor = vec4(vec3(texture2D(tx, vUv).r), 1.); }');
  mO3.transparent = true; mO3.blending = T.CustomBlending; mO3.blendEquation = T.AddEquation; mO3.blendSrc = T.ZeroFactor; mO3.blendDst = T.SrcColorFactor;
  matProf = new T.MeshBasicMaterial({side: T.DoubleSide});
}
function alvos(w, h){
  [rtA, rtB, rtC, rtD, rtO, rtO2].forEach(r => { if (r){ if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); } }); rtD = rtO = rtO2 = null;
  const hdr = {type: caps ? T.HalfFloatType : T.UnsignedByteType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter};
  rtA = R.capabilities.isWebGL2 && caps ? new T.WebGLMultisampleRenderTarget(w, h, hdr) : new T.WebGLRenderTarget(w, h, hdr); if (rtA.samples !== undefined){ rtA.samples = NIVEIS[nivelQ].ms; /* a profundidade não é lida depois: sem isto ela seria copiada a cada passe */ R.setRenderTarget(rtA); rtA.depthBuffer = false; R.setRenderTarget(null); }
  const q = [Math.max(1, w >> 2), Math.max(1, h >> 2)], p = Object.assign({}, hdr, {depthBuffer: false}); rtB = new T.WebGLRenderTarget(q[0], q[1], p); rtC = new T.WebGLRenderTarget(q[0], q[1], p);
  if (NIVEIS[nivelQ].oc && R.capabilities.isWebGL2){ const a = Math.max(1, w >> 1), b = Math.max(1, h >> 1), o = {minFilter: T.NearestFilter, magFilter: T.NearestFilter}; rtD = new T.WebGLRenderTarget(a, b, o); rtD.depthTexture = new T.DepthTexture(a, b, T.UnsignedIntType); [rtO, rtO2] = [0, 1].map(() => new T.WebGLRenderTarget(a, b, {minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false})); }
}
function passo(mat, alvo){ quad.material = mat; R.setRenderTarget(alvo); R.render(telaCena, telaCam); }
function oclusao(){
  if (!rtD) return; const m = cam.layers.mask, u = mO.uniforms, t = Math.tan(cam.fov * Math.PI / 360);
  R.setRenderTarget(rtD); R.clear(); cam.layers.set(1); cenaP.overrideMaterial = matProf; const am = cenaP.environment, fg = cenaP.fog; cenaP.environment = null; cenaP.fog = null; R.render(cenaP, cam);
  for (const r of recortes) if (N.nivel && N.nivel.recortes.has(r)){ cam.layers.set(r.camada); cenaP.overrideMaterial = r.prof; R.render(cenaP, cam); }
  cenaP.overrideMaterial = null; cenaP.environment = am; cenaP.fog = fg; cam.layers.mask = m;
  u.td.value = rtD.depthTexture; u.px.value.set(1 / rtD.width, 1 / rtD.height); u.tg.value.set(t * cam.aspect, t); u.n0.value = cam.near; u.f0.value = cam.far; passo(mO, rtO); mO2.uniforms.tx.value = rtO.texture; passo(mO2, rtO2); mO3.uniforms.tx.value = rtO2.texture;
}

/* ===== Sombras =====
   O cenário não se mexe: a sombra dele é gravada uma vez por missão (fixa) e, a cada atualização, copiada para o mapa
   antes de desenhar só pessoas, carros e drones. A cópia é um triângulo que existe apenas no passe de sombra. */
let fixa = null, suja = true, copia = null; const parados = new Set();
function fazCopia(){
  if (!R.capabilities.isWebGL2) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(9), 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  copia = new T.Mesh(g, new T.MeshBasicMaterial({colorWrite: false, depthWrite: false, side: T.DoubleSide})); copia.frustumCulled = false; copia.castShadow = false;
  copia.customDepthMaterial = new T.ShaderMaterial({uniforms: {tx: {value: null}}, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(uv * 2. - 1., 0., 1.); }', fragmentShader: '#include <packing>\nvarying vec2 vUv; uniform sampler2D tx; void main(){ vec4 c = texture2D(tx, vUv); gl_FragColor = c; gl_FragDepthEXT = unpackRGBAToDepth(c); }', depthFunc: T.AlwaysDepth});
  /* desenhado depois das sombras e antes do fim da cena: aqui dá para adiar a junção das amostras para o último passe */
  copia.onBeforeRender = () => { if (adia) rtA.isWebGLMultisampleRenderTarget = false; };
  cenaP.add(copia);
}
function gravaFixa(){
  const fora = G.children.filter(o => o.visible && !parados.has(o)); fora.forEach(o => { o.visible = false; }); copia.castShadow = false;
  R.shadowMap.needsUpdate = true; R.setRenderTarget(rtA); R.clear(); R.render(cenaP, cam); fora.forEach(o => { o.visible = true; });
  const m = sol.shadow.map; sol.shadow.map = fixa; fixa = m; copia.customDepthMaterial.uniforms.tx.value = fixa.texture; copia.castShadow = true;
  parados.forEach(o => o.traverse(q => { q.castShadow = false; })); suja = false;
}

/* ===== Qualidade ===== e: pontos por lado, ms: amostras do serrilhado, oc: oclusão. Trocar de nível não recompila nada */
const NIVEIS = N.NIVEIS = [{e: 1, ms: 4, oc: 1}, {e: 1, ms: 2, oc: 1}, {e: 1, ms: 2, oc: 0}, {e: .84, ms: 2, oc: 0}, {e: .7, ms: 2, oc: 0}, {e: .58, ms: 2, oc: 0}, {e: .48, ms: 0, oc: 0}], TETO = 3.4e6;
let nivelQ = 0, fraca = false, adia = false;
/* placa integrada ou de celular: começa num nível leve e usa o filtro de sombra mais barato */
function placa(){
  const e = R.getContext().getExtension('WEBGL_debug_renderer_info'), n = e ? String(R.getContext().getParameter(e.UNMASKED_RENDERER_WEBGL)) : '';
  fraca = matchMedia('(pointer:coarse)').matches || /Intel(?!.*Arc)|Radeon(\(TM\)|™)?( RX)?( Vega)?( \d+)? Graphics|Vega \d+|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Basic Render/i.test(n); nivelQ = fraca ? 2 : 1;
}

/* ===== Núcleo ===== */
const cenaP = N.cena3 = new T.Scene(), cam = N.cam = new T.PerspectiveCamera(20, 1.7, 1, 6000), cenaA = new T.Scene(), camA = new T.PerspectiveCamera(46, 1.7, .01, 10);
let sol, hemi, hemiA, solA, pmrem, envAtual, tw = 1, th = 1, clarao;
N.iniciar = function(canvas){
  tela0 = canvas; R = N.R = new T.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance', alpha: true});
  caps = R.capabilities.isWebGL2 && !!R.extensions.get('EXT_color_buffer_float'); placa(); R.shadowMap.enabled = true; R.shadowMap.type = fraca ? T.BasicShadowMap : T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.autoClear = false; R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.NoToneMapping;
  /* filtro barato: 4 leituras com transição suave, no lugar de 16 */
  T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace(/shadow = texture2DCompare\( shadowMap, shadowCoord\.xy, shadowCoord\.z \);/, `vec2 tp = shadowCoord.xy * shadowMapSize - .5, ft = fract(tp), px = 1. / shadowMapSize, u0 = (floor(tp) + .5) * px;
    shadow = mix(mix(texture2DCompare(shadowMap, u0, shadowCoord.z), texture2DCompare(shadowMap, u0 + vec2(px.x, 0.), shadowCoord.z), ft.x), mix(texture2DCompare(shadowMap, u0 + vec2(0., px.y), shadowCoord.z), texture2DCompare(shadowMap, u0 + px, shadowCoord.z), ft.x), ft.y);`);
  texturas(); materiais(); geosPessoa(); fazCeu(); posInit(); pmrem = new T.PMREMGenerator(R);
  MT.armaMetal = new T.MeshStandardMaterial({vertexColors: true, roughness: .42, metalness: .55, envMapIntensity: .6, roughnessMap: TX.poca}); MT.armaMetal.roughnessMap = null; MT.armaCorpo = new T.MeshStandardMaterial({vertexColors: true, roughness: .62, metalness: .05, envMapIntensity: .5, bumpMap: TX.asfalto, bumpScale: .0006}); MT.armaMadeira = new T.MeshStandardMaterial({vertexColors: true, map: TX.nogueira, roughness: .42, metalness: 0, envMapIntensity: .55}); MT.armaPano = new T.MeshStandardMaterial({vertexColors: true, roughness: .92, envMapIntensity: .4, bumpMap: TX.tecido, bumpScale: .003}); MT.ouro = new T.MeshStandardMaterial({vertexColors: true, roughness: .2, metalness: 1});
  sol = new T.DirectionalLight(0xffffff, 3); sol.castShadow = true; { const q = matchMedia('(pointer:coarse)').matches ? 2048 : fraca ? 3072 : 4096; sol.shadow.mapSize.set(q, q); } sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; sol.shadow.radius = 1.6; const sc = sol.shadow.camera; sc.left = -46; sc.right = 46; sc.top = 40; sc.bottom = -26; sc.near = 10; sc.far = 260;
  hemi = new T.HemisphereLight(0xffffff, 0x888888, 1); fazCopia(); cenaP.add(sol, sol.target, hemi, ceu); cenaP.fog = new T.Fog(0xffffff, 150, 900);
  hemiA = new T.HemisphereLight(0xffffff, 0x555555, .7); solA = new T.DirectionalLight(0xffffff, 2.4); solA.position.set(1.4, 2, 1.2); cenaA.add(hemiA, solA);
  clarao = new T.Mesh(new T.PlaneGeometry(.6, .6), new T.MeshBasicMaterial({map: TX.fogo, blending: T.AdditiveBlending, transparent: true, depthWrite: false, color: cor('#ffc46b').multiplyScalar(5)})); clarao.visible = false; cenaA.add(clarao);
};
N.tamanho = function(w, h, dpr){ const escala = Math.min(1, Math.sqrt(TETO / (w * h * dpr * dpr))) * NIVEIS[nivelQ].e; tw = Math.max(2, Math.round(w * dpr * escala)); th = Math.max(2, Math.round(h * dpr * escala)); R.setPixelRatio(1); R.setSize(tw, th, false); alvos(tw, th); cam.aspect = camA.aspect = w / h; mF.uniforms.asp.value = w / h; };
N.qualidade = v => { if (v != null) nivelQ = clamp(v, 0, NIVEIS.length - 1); return nivelQ; };

let G = null; N.nivel = null;
function limpa(g){ g.traverse(o => { if (o.geometry && !planas.has(o.geometry)) o.geometry.dispose(); if (o.material && o.material.userData && o.material.userData.proprio){ if (o.material.map && !Object.values(TX).includes(o.material.map)) o.material.map.dispose(); o.material.dispose(); } }); g.parent && g.parent.remove(g); }
N.remover = limpa;
/* monta o lugar e o prédio de uma missão */
N.montar = function(m){
  if (G) limpa(G);
  const H = HORAS[m.hora], solidos = [], anima = []; G = new T.Group(); cenaP.add(G);
  const s = {seed: m.seed, dist: 92 + m.dist * .13, estilo: m.estilo, lugar: m.lugar, andares: m.estilo === 'chale' ? 4 : 5 + (m.seed % 3 === 0 ? 1 : 0)};
  ceuU.zen.value.copy(cor(H.zen)); ceuU.hor.value.copy(cor(H.hor)); ceuU.sol.value.set(...H.sol).normalize(); ceuU.solC.value.copy(cor(H.solC)); ceuU.nuvC.value.copy(cor(H.nuvC)); ceuU.nuv.value = H.nuv; ceuU.noite.value = H.noite ? 1 : 0;
  sol.color.copy(cor(H.solC)); sol.intensity = H.solI; sol.position.set(...H.sol).normalize().multiplyScalar(120); sol.position.y += 6; sol.target.position.set(0, 6, 0); hemi.color.copy(cor(H.ceu)); hemi.groundColor.copy(cor(H.chao)); hemi.intensity = H.amb;
  const dist = 92 + m.dist * .13; cenaP.fog.color.copy(cor(H.nevoa)); cenaP.fog.near = dist + 15; cenaP.fog.far = dist + (H.molhado ? 360 : m.lugar === 'neve' ? 2000 : m.lugar === 'orla' ? 2700 : 1050); luzes.folha.value = H.noite ? .02 : H.molhado ? .1 : m.hora === 'tarde' ? .2 : .3;
  luzes.interior.value = H.interior; MT.fundo.forEach(x => { x.emissiveIntensity = H.noite ? 1.25 : H.aceso ? H.aceso * .55 : 0; }); MT.asfalto.roughness = H.molhado ? 1 : .92; const rp = H.molhado ? TX.poca : null; if (MT.asfalto.roughnessMap !== rp){ MT.asfalto.roughnessMap = rp; MT.asfalto.needsUpdate = true; } MT.asfalto.envMapIntensity = H.molhado ? 1 : .42; MT.calcada.roughness = H.molhado ? .38 : .9; MT.concreto.roughness = H.molhado ? .5 : .85; MT.agua.color.copy(cor(H.noite ? '#0a1c30' : m.hora === 'tarde' ? '#2a4a5e' : H.molhado ? '#3c525c' : '#17566e'));
  MT.neon.fog = true; MT.luzChao.opacity = H.noite ? .5 : .25;
  if (envAtual) envAtual.dispose(); const cs = new T.Scene(), pai = ceu.parent; cs.add(ceu); envAtual = pmrem.fromScene(cs, .02, 1, 5000); pai.add(ceu); cenaP.add(ceu); cenaP.environment = envAtual.texture; cenaA.environment = envAtual.texture; R.setRenderTarget(null);
  MT.vidro.opacity = H.noite ? .1 : m.hora === 'tarde' ? .27 : .24; hemiA.color.copy(hemi.color); hemiA.intensity = .8 + H.amb; solA.color.copy(sol.color); solA.intensity = Math.max(1.5, H.solI);
  const p = predio(s, H, G, solidos); lugar(s, H, G, solidos, anima);
  if (H.noite || H.aceso) for (const x of [-26, 26]){ const l = new T.PointLight(cor(H.noite ? '#ffc98c' : '#ffc58a'), H.noite ? 1.7 : .6, 52, 1.1); l.position.set(x, 9, 15); G.add(l); }
  const policia = []; if (m.tipo === 'resgate' || m.tipo === 'protecao'){ for (const [x, ry] of [[-9, .12], [7.5, -.16]]){ const c = carro('#dfe1e1', 'sedan', {policia: 1, faixa: '#2a4678', farol: H.aceso}); c.position.set(x, 0, 8); c.rotation.y = ry; G.add(c); policia.push(c); } const l = new T.PointLight(0x2255ff, H.aceso ? 1.1 : .5, 20, 1.6); l.position.set(-1, 3.2, 7); G.add(l); policia.luz = l; }
  mF.uniforms.sat.value = H.sat; mF.uniforms.exp.value = H.exp; mB1.uniforms.corte.value = H.noite ? .9 : 1.5;
  const rec = new Set(); G.traverse(o => { const q = o.material && o.material.userData && o.material.userData.recorte; if (q) rec.add(q); });
  N.nivel = {G, H, dist, recortes: rec, andares: p.andares, alt: p.alt, telhado: p.telhado, solidos, policia, luzDentro: H.noite ? .5 : .42, luzFora: H.noite ? .2 : .05};
  parados.clear(); G.children.forEach(o => parados.add(o)); suja = true;
  cam.position.set(0, 16.5, dist); return N.nivel;
};
N.anima = function(t, dt){
  luzes.vento.value = t; ceuU.t.value = t * .0012; const L = N.nivel; if (!L) return;
  if (L.policia.length){ const f = Math.floor(t * 5) % 2; L.policia.forEach((c, k) => c.luzes.forEach((l, i) => l.material.color.copy(l.userData.cor).multiplyScalar((f + k) % 2 === i ? 6 : .35))); L.policia.luz.color.set(f ? 0x2255ff : 0xff2222); }
};
/* arma na mão */
let naMao = null;
N.empunhar = function(def, pecas, pint, sup){ if (naMao) limpa(naMao); naMao = arma(def, pecas, pint, sup); naMao.supressor = !!sup; naMao.add(maoApoio()); cenaA.add(naMao); };
let quadro = 0;
/* v = {luneta 0..1, raio (fração da altura), termica, clarao (tela), fogo (cano), coice, ferro 0..1, balanco:{x,y}, arma: bool, dano, t} */
N.desenhar = function(v){
  const f = mF.uniforms; f.lun.value = v.luneta; f.raio.value = v.raio; f.term.value = v.termica; f.clarao.value = v.clarao; f.dano.value = v.dano || 0; f.t.value = v.t % 10; luzes.termica.value = v.termica > .5 ? 1 : 0;
  /* sombras em quadros alternados: metade do custo, sem diferença visível */
  if (R.shadowMap.enabled){ if (suja && copia) gravaFixa(); if (quadro++ % 2 === 0) R.shadowMap.needsUpdate = true; }
  R.setRenderTarget(rtA); R.setClearColor(0x000000, 1); R.clear();
  const mao = v.arma && naMao && v.luneta < .55, oc = rtD && v.termica < .5, multi = rtA.isWebGLMultisampleRenderTarget;
  /* cada passe em rtA juntaria as amostras de novo: só o último faz isso */
  adia = multi && !!(mao || oc); R.render(cenaP, cam); if (multi) rtA.isWebGLMultisampleRenderTarget = true; adia = false;
  if (oc){ oclusao(); R.setRenderTarget(rtA); if (multi && mao) rtA.isWebGLMultisampleRenderTarget = false; quad.material = mO3; R.render(telaCena, telaCam); if (multi) rtA.isWebGLMultisampleRenderTarget = true; }
  R.setRenderTarget(rtA);
  if (mao){
    const k = v.luneta, p = camA.aspect < 1 ? .1 : .19; naMao.position.set(lerp(p, 0, k) + v.balanco.x, lerp(-.235, -.125, k) + v.balanco.y, -.78 + v.coice * .09 + k * .12); naMao.rotation.set(.05 + v.coice * .11, .12 * (1 - k), 0);
    naMao.ferrolho.position.z = v.ferro * .075; naMao.ferrolho.rotation.z = Math.min(1, v.ferro * 3) * .7;
    clarao.visible = v.fogo > .25; if (clarao.visible){ naMao.updateMatrixWorld(); clarao.position.set(0, .045, naMao.boca - .05).applyMatrix4(naMao.matrixWorld); clarao.rotation.z = v.t * 50; clarao.scale.setScalar(v.fogo * (naMao.supressor ? .35 : 1.1)); }
    R.clearDepth(); R.render(cenaA, camA);
  }
  mB1.uniforms.tx.value = rtA.texture; mB1.uniforms.px.value.set(1.5 / tw, 1.5 / th); passo(mB1, rtB);
  for (let i = 1; i <= 2; i++){ mB2.uniforms.tx.value = rtB.texture; mB2.uniforms.d.value.set(i * 4 / tw, 0); passo(mB2, rtC); mB2.uniforms.tx.value = rtC.texture; mB2.uniforms.d.value.set(0, i * 4 / th); passo(mB2, rtB); }
  f.tx.value = rtA.texture; f.tb.value = rtB.texture; passo(mF, null);
};
/* retrato de um objeto (armas da loja, fichas): devolve um <canvas> com fundo transparente */
let est = null;
N.foto = function(obj, w, h, olho, alvo, fov){
  if (!est){ const sc = new T.Scene(), rm = new T.Scene(), l = new T.DirectionalLight(0xffffff, 1.15), l2 = new T.DirectionalLight(cor('#ffc98f'), .9), l3 = new T.DirectionalLight(cor('#8fc0ea'), .8); l.position.set(-1, 2, 3); l2.position.set(3, .6, -1); l3.position.set(-3, .5, -1.5); sc.add(l, l2, l3, new T.HemisphereLight(0xffffff, 0x445566, .22));
    rm.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({color: 0x1b222c, side: T.BackSide}))); for (const [x, y, z, sx, sy, k] of [[0, 9, 2, 12, 1, 6], [-9, 2, 4, 1, 8, 2.4], [9, 1, 3, 1, 6, 3]]){ const m = new T.Mesh(new T.BoxGeometry(sx, sy, 8), new T.MeshBasicMaterial({color: new T.Color(k, k, k)})); m.position.set(x, y, z); rm.add(m); } sc.environment = pmrem.fromScene(rm, .03).texture; est = {sc, cam: new T.PerspectiveCamera(20, 1, .01, 60)}; }
  const e = 2, rt = new T.WebGLRenderTarget(w * e, h * e, {encoding: T.sRGBEncoding}), b = new Uint8Array(w * h * e * e * 4), tm = R.toneMapping;
  est.sc.add(obj); est.cam.fov = fov || 20; est.cam.aspect = w / h; est.cam.updateProjectionMatrix(); est.cam.position.set(...olho); est.cam.lookAt(new T.Vector3(...alvo)); const te = luzes.termica.value; luzes.termica.value = 0;
  R.toneMapping = T.ACESFilmicToneMapping; R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(est.sc, est.cam); R.readRenderTargetPixels(rt, 0, 0, w * e, h * e, b); R.setRenderTarget(null); R.toneMapping = tm; luzes.termica.value = te; est.sc.remove(obj); rt.dispose();
  const g = tela(w * e, h * e, c => { const im = c.createImageData(w * e, h * e), l = w * e * 4; for (let y = 0; y < h * e; y++) im.data.set(b.subarray((h * e - 1 - y) * l, (h * e - y) * l), y * l); c.putImageData(im, 0, 0); });
  return tela(w, h, c => { c.imageSmoothingQuality = 'high'; c.drawImage(g, 0, 0, w, h); });
};
Object.assign(N, {pessoa, posar, carro, drone, arma, cor, TX, MT, Lote, matriz, PERFIL});
})();
