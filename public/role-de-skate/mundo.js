/* Rolê de Skate — construção das pistas.
   Cada peça entra duas vezes: como malha (juntada por material) e como forma física (`formas`), um relevo
   analítico h(x, z). Rampas são um perfil y(p) esticado na largura; p cresce na direção da subida. */
(function(){
'use strict';
const D = window.RS, T = window.THREE; if (!T) return;
const PI = Math.PI, TAU = PI * 2, rad = g => g * PI / 180, V = (x, y, z) => new T.Vector3(x, y, z);
const sorteio = s => () => (s = s * 16807 % 2147483647) / 2147483647;

/* ===== Texturas ===== */
const cacheT = {};
function tex(nome, w, h, fn, rep){
  if (cacheT[nome]) return cacheT[nome];
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.anisotropy = 8; if (rep !== false) t.wrapS = t.wrapT = T.RepeatWrapping; return cacheT[nome] = t;
}
const graos = (c, w, h, n, a) => { const r = sorteio(91); for (let i = 0; i < n; i++){ c.fillStyle = r() < .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; const t = 1 + r() * 2.4; c.fillRect(r() * w, r() * h, t, t); } };
const TX = {
  concreto: () => tex('concreto', 512, 512, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); graos(c, w, h, 9000, .06); const r = sorteio(5); for (let i = 0; i < 20; i++){ const g = c.createRadialGradient(0, 0, 0, 0, 0, 60 + r() * 60); g.addColorStop(0, 'rgba(0,0,0,.05)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(r() * w, r() * h); c.fillStyle = g; c.fillRect(-130, -130, 260, 260); c.restore(); } c.strokeStyle = 'rgba(0,0,0,.17)'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,.09)'; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); }),
  asfalto: () => tex('asfalto', 512, 512, (c, w, h) => { c.fillStyle = '#e8e8ee'; c.fillRect(0, 0, w, h); graos(c, w, h, 26000, .11); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(60, 0); c.lineTo(90, 130); c.lineTo(70, 220); c.lineTo(130, 340); c.lineTo(110, 512); c.stroke(); }),
  calcadao: () => tex('calcadao', 512, 512, (c, w, h) => { c.fillStyle = '#f6f1e4'; c.fillRect(0, 0, w, h); c.fillStyle = '#23262e'; for (let k = 0; k < 2; k++){ const y = k * 256 + 64; c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x / w * TAU) * 62); for (let x = w; x >= 0; x -= 8) c.lineTo(x, y + 128 + Math.sin(x / w * TAU) * 62); c.fill(); } c.strokeStyle = 'rgba(120,110,95,.28)'; c.lineWidth = 1; for (let i = 0; i < 512; i += 16){ c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } }),
  madeira: () => tex('madeira', 512, 512, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); const r = sorteio(3); for (let i = 0; i < 8; i++){ c.fillStyle = `rgba(90,50,20,${.05 + r() * .13})`; c.fillRect(0, i * 64, w, 64); c.fillStyle = 'rgba(40,20,5,.4)'; c.fillRect(0, i * 64, w, 3); c.strokeStyle = 'rgba(90,50,20,.16)'; for (let k = 0; k < 4; k++){ const y = i * 64 + 10 + r() * 46; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(170, y + r() * 10, 340, y - r() * 10, w, y); c.stroke(); } } }),
  tijolo: () => tex('tijolo', 512, 512, (c, w, h) => { c.fillStyle = '#d8cfc6'; c.fillRect(0, 0, w, h); const r = sorteio(8); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++){ const k = 215 + Math.floor(r() * 40); c.fillStyle = `rgb(${k},${k - 6},${k - 12})`; c.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } }),
  predio: () => tex('predio', 512, 512, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); const r = sorteio(17); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++){ const X = x * 128 + 26, YY = y * 128 + 22; c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(X - 6, YY - 6, 88, 92); const g = c.createLinearGradient(X, YY, X + 76, YY + 80); g.addColorStop(0, '#3d5f86'); g.addColorStop(.5, '#8fc0dd'); g.addColorStop(1, '#2d4766'); c.fillStyle = g; c.fillRect(X, YY, 76, 80); if (r() < .45){ c.fillStyle = ['#f4e3c0', '#e9a0a0', '#bfe0c8'][Math.floor(r() * 3)]; c.fillRect(X, YY, 28 + r() * 20, 80); } c.fillStyle = '#fff'; c.fillRect(X + 36, YY, 4, 80); c.fillRect(X - 8, YY + 80, 92, 8); if (r() < .3){ c.fillStyle = '#d5dae0'; c.fillRect(X + 40, YY + 62, 38, 26); c.fillStyle = '#8e98a4'; c.beginPath(); c.arc(X + 59, YY + 75, 9, 0, 7); c.fill(); } } c.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < 4; y++) c.fillRect(0, y * 128, w, 5); }),
  luzes: () => tex('luzes', 512, 512, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const r = sorteio(29); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (r() < .58){ c.fillStyle = ['#ffdf8f', '#ffc766', '#8fd8ff', '#ffb0e8'][Math.floor(r() * 4)]; c.fillRect(x * 128 + 26, y * 128 + 22, 76, 80); } })
};

/* Grafites: letras gordas com contorno duplo, degradê, respingos e figuras */
const PAL = [['#ff2e7e', '#ffd23f', '#16e0d0', '#2a1150'], ['#3f7bff', '#39f0e0', '#ff5bd0', '#10143a'], ['#ff7a1a', '#ffe24a', '#ff2e63', '#3a0d2e'], ['#9be15d', '#1fb489', '#ffd23f', '#0d2f3a'], ['#b05bff', '#ff7ab8', '#39c9e6', '#1d0f45'], ['#ffd23f', '#ff4d5e', '#3fd0ff', '#1a1a2e']];
function grafite(palavra, i, w, h){
  w = w || 1024; h = h || 256;
  return tex('g' + palavra + i + w + h, w, h, c => {
    const p = PAL[i % PAL.length], r = sorteio(palavra.length * 977 + i * 131 + 3);
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, p[3]); g.addColorStop(.5, p[2]); g.addColorStop(1, p[3]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 16; k++){ c.fillStyle = p[k % 3]; c.globalAlpha = .55; c.beginPath(); const x = r() * w, y = r() * h, t = h * (.15 + r() * .4), n = r(); if (n < .4) c.arc(x, y, t * .6, 0, 7); else if (n < .7){ c.moveTo(x, y - t); c.lineTo(x + t, y + t * .5); c.lineTo(x - t, y + t * .7); } else { c.save(); c.translate(x, y); c.rotate(r() * 3); c.rect(-t, -t * .12, t * 2, t * .24); c.restore(); } c.fill(); }
    c.globalAlpha = 1;
    let tam = h * .74; c.font = `900 ${tam}px "Bricolage Grotesque",Impact,"Arial Black",sans-serif`; const la = c.measureText(palavra).width; if (la > w * .8){ tam *= w * .8 / la; c.font = `900 ${tam}px "Bricolage Grotesque",Impact,"Arial Black",sans-serif`; }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.save(); c.translate(w / 2, h * .53); c.rotate(-.035); c.transform(1, 0, -.1, 1, 0, 0);
    c.fillStyle = c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = tam * .28; c.strokeText(palavra, tam * .07, tam * .07);
    c.strokeStyle = '#fff'; c.lineWidth = tam * .27; c.strokeText(palavra, 0, 0); c.strokeStyle = '#0e0b16'; c.lineWidth = tam * .18; c.strokeText(palavra, 0, 0);
    const q = c.createLinearGradient(0, -tam * .45, 0, tam * .45); q.addColorStop(0, p[1]); q.addColorStop(.55, p[0]); q.addColorStop(1, p[2]); c.fillStyle = q; c.fillText(palavra, 0, 0);
    c.globalCompositeOperation = 'source-atop'; c.restore();
    for (let k = 0; k < 9; k++){ const x = w * (.12 + r() * .76), y = h * (.6 + r() * .15); c.fillStyle = p[k % 2]; c.fillRect(x, y, 5, h * (.1 + r() * .25)); c.beginPath(); c.arc(x + 2.5, y + h * .22, 5, 0, 7); }
    for (let k = 0; k < 60; k++){ c.fillStyle = ['#fff', p[1], p[0]][k % 3]; c.beginPath(); c.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); c.fill(); }
    const estrela = (x, y, t) => { c.fillStyle = '#fff'; c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * PI / 4, rr = k % 2 ? t * .25 : t; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); };
    estrela(w * .12, h * .22, h * .13); estrela(w * .9, h * .7, h * .1); estrela(w * .8, h * .18, h * .07);
    if (w > 600){ const x = w * .06, y = h * .72, t = h * .2; c.fillStyle = p[1]; c.strokeStyle = '#0e0b16'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, t, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; for (const s of [-1, 1]){ c.beginPath(); c.arc(x + s * t * .36, y - t * .15, t * .28, 0, 7); c.fill(); c.stroke(); } c.fillStyle = '#0e0b16'; c.beginPath(); c.arc(x - t * .28, y - t * .12, t * .1, 0, 7); c.arc(x + t * .44, y - t * .12, t * .1, 0, 7); c.fill(); c.beginPath(); c.arc(x, y + t * .25, t * .42, .1, PI - .1); c.stroke(); }
  });
}
const brilho = () => tex('brilho', 128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }, false);
D.brilho = brilho;

/* ===== Malha por material ===== */
class Lote {
  constructor(){ this.p = []; this.n = []; this.c = []; this.u = []; }
  quad(a, b, c, d, cor, uv, ns){
    let n; if (!ns){ n = V().subVectors(b, a).cross(V().subVectors(d, a)); if (n.lengthSq() < 1e-9) n.subVectors(c, b).cross(V().subVectors(d, b)); n.normalize(); }
    const pts = [a, b, c, a, c, d], ix = [0, 1, 2, 0, 2, 3];
    for (let i = 0; i < 6; i++){ const q = pts[i], k = ns ? ns[ix[i]] : n, co = Array.isArray(cor) ? cor[ix[i]] : cor, w = uv ? uv[ix[i]] : [0, 0]; this.p.push(q.x, q.y, q.z); this.n.push(k.x, k.y, k.z); this.c.push(co.r, co.g, co.b); this.u.push(w[0], w[1]); }
  }
  geo(g, M, cor){ g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, v = V(), nm = new T.Matrix3().getNormalMatrix(M); for (let i = 0; i < P.count; i++){ v.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(cor.r, cor.g, cor.b); this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); } }
  malha(mat){ const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); return new T.Mesh(g, mat); }
}

/* ===== Mundo ===== */
D.Mundo = class {
  constructor(fase, leve){
    this.f = fase; this.leve = leve; this.cena = new T.Scene(); this.lotes = {}; this.mats = {}; this.formas = []; this.trilhos = []; this.vaos = []; this.bichos = []; this.anim = []; this.r = sorteio(fase.semente || 77);
    this.lx = fase.lado[0] / 2; this.lz = fase.lado[1] / 2; this.noite = !!fase.noite;
    this.luz(); fase.monta(this); this.fecha();
  }
  cor(c){ return c.isColor ? c : new T.Color(c); }
  mat(nome){
    if (this.mats[nome]) return this.mats[nome];
    const o = {vertexColors: true}; let m;
    if (nome === 'liso') o.map = TX.concreto(); else if (nome === 'pura'){} else if (nome === 'luz') return this.mats[nome] = new T.MeshBasicMaterial({vertexColors: true});
    else if (nome === 'metal') return this.mats[nome] = new T.MeshStandardMaterial({vertexColors: true, metalness: .55, roughness: .35});
    else if (nome === 'predio'){ o.map = TX.predio(); if (this.noite){ o.emissiveMap = TX.luzes(); o.emissive = new T.Color('#fff'); o.emissiveIntensity = .9; } }
    else if (TX[nome]) o.map = TX[nome]();
    else if (nome.startsWith('g:')){ const [, p, i, w, h] = nome.split(':'); o.map = grafite(p, +i, +w || 0, +h || 0); if (this.noite){ o.emissiveMap = o.map; o.emissive = new T.Color('#fff'); o.emissiveIntensity = .28; } }
    m = new T.MeshLambertMaterial(o); return this.mats[nome] = m;
  }
  lote(n){ return this.lotes[n] || (this.lotes[n] = new Lote()); }

  /* local (u largura, y, p frente) → mundo */
  loc(x, z, rot){ const s = Math.sin(rad(rot)), c = Math.cos(rad(rot)); const f = (u, y, p) => V(x + p * s + u * c, y, z + p * c - u * s); f.s = s; f.c = c; return f; }
  /* caixa só visual; rot em graus; o: {uv: metros por repetição, topo: cor, mtopo, inteira: uv 0..1} */
  bloco(m, x, y, z, w, h, d, cor, rot, o){
    o = o || {}; const L = this.loc(x, z, rot || 0), l = this.lote(m), co = this.cor(cor), ct = o.topo ? this.cor(o.topo) : co, lt = o.mtopo ? this.lote(o.mtopo) : l, e = o.uv || 2, a = w / 2, b = d / 2, y1 = y + h;
    const q = (A, B, C, E, uw, uh, cc, ll) => (ll || l).quad(A, B, C, E, cc, o.inteira ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [uw / e, 0], [uw / e, uh / e], [0, uh / e]]);
    q(L(-a, y, b), L(a, y, b), L(a, y1, b), L(-a, y1, b), w, h, co); q(L(a, y, -b), L(-a, y, -b), L(-a, y1, -b), L(a, y1, -b), w, h, co);
    q(L(a, y, b), L(a, y, -b), L(a, y1, -b), L(a, y1, b), d, h, co); q(L(-a, y, -b), L(-a, y, b), L(-a, y1, b), L(-a, y1, -b), d, h, co);
    q(L(-a, y1, b), L(a, y1, b), L(a, y1, -b), L(-a, y1, -b), w, d, ct, lt); if (y > .3) q(L(-a, y, -b), L(a, y, -b), L(a, y, b), L(-a, y, b), w, d, co);
  }
  tubo(m, a, b, r, cor, seg){ const d = V().subVectors(b, a), g = new T.CylinderGeometry(r, r, d.length(), seg || 8), M = new T.Matrix4().compose(V().addVectors(a, b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)); this.lote(m).geo(g, M, this.cor(cor)); }
  solta(m, g, x, y, z, cor, esc, rx, ry, rz){ const e = Array.isArray(esc) ? V(...esc) : V(esc || 1, esc || 1, esc || 1); this.lote(m).geo(g, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), e), this.cor(cor)); }

  /* ===== Física ===== */
  forma(s){ const a = rad(s.rot || 0); s.s = Math.sin(a); s.c = Math.cos(a); s.y0 = s.y0 || 0; s.base = s.base == null ? -9 : s.base; s.p0 = s.p0 || 0; const R = Math.hypot(s.w / 2, Math.max(Math.abs(s.p0), Math.abs(s.p0 + s.d))) + .1; s.raio = s.canto ? s.a + s.d + .1 : R; this.formas.push(s); return s; }
  /* perfis: devolvem altura e deixam a inclinação em s.k */
  static quarto(R, H, deck){ const D0 = Math.sqrt(R * R - (R - H) * (R - H)); return {D: D0, d: D0 + deck, f(p, s){ if (p >= D0){ s.k = 0; return H; } if (p <= 0){ s.k = 0; return 0; } const q = Math.sqrt(R * R - p * p); s.k = p / q; return R - q; }}; }
  trilho(a, b, o){ const A = V(...a), B = V(...b), d = V().subVectors(B, A), L = d.length(); if (L < .4) return; this.trilhos.push(Object.assign({a: A, b: B, L, dir: d.multiplyScalar(1 / L)}, o)); }

  /* obstáculo retangular: anda em cima, bate do lado; quinas viram trilho quando dá para alcançar */
  caixa(x, z, w, d, h, o){
    o = o || {}; const rot = o.rot || 0, y0 = o.y || 0; if (o.v !== false) this.bloco(o.m || 'liso', x, y0, z, w, h, d, o.cor || '#cfd3da', rot, {topo: o.topo, mtopo: o.mtopo, uv: o.uv});
    const s = this.forma({x, z, rot, w, d, p0: -d / 2, y0: y0 + h, base: o.y ? y0 : -9, nome: o.nome}); s.plano = true;
    if (o.quina !== false && h + y0 > .24 && (h + y0 < 1.75 || o.quina)){ const L = this.loc(x, z, rot), y = y0 + h, a = w / 2, b = d / 2, P = (u, p) => { const v = L(u, y, p); return [v.x, v.y, v.z]; }; const q = o.quinas || 'fbed';
      if (q.includes('f')) this.trilho(P(-a, b), P(a, b), {nome: o.nome}); if (q.includes('b')) this.trilho(P(-a, -b), P(a, -b), {nome: o.nome}); if (q.includes('e')) this.trilho(P(a, -b), P(a, b), {nome: o.nome}); if (q.includes('d')) this.trilho(P(-a, -b), P(-a, b), {nome: o.nome});
      if (o.metal !== false){ const m = o.corMetal || '#e8edf4', t = (A, B) => this.tubo('metal', V(...A), V(...B), .035, m, 6); if (q.includes('f')) t(P(-a, b), P(a, b)); if (q.includes('b')) t(P(-a, -b), P(a, -b)); if (q.includes('e')) t(P(a, -b), P(a, b)); if (q.includes('d')) t(P(-a, -b), P(-a, b)); } }
    return s;
  }
  /* rampa reta: pé em (x, z), sobe na direção de rot */
  rampa(x, z, rot, w, d, h, o){
    o = o || {}; const h0 = o.h0 || 0, L = this.loc(x, z, rot), a = w / 2, l = this.lote(o.m || 'liso'), co = this.cor(o.cor || '#cfd3da'), ct = this.cor(o.topo || o.cor || '#cfd3da'), e = 2, com = Math.hypot(d, h - h0);
    if (o.v !== false){
      this.lote(o.mtopo || o.m || 'liso').quad(L(-a, h, d), L(a, h, d), L(a, h0, 0), L(-a, h0, 0), ct, o.mtopo && o.mtopo[0] === 'g' ? [[1, 1], [0, 1], [0, 0], [1, 0]] : [[0, 0], [w / e, 0], [w / e, com / e], [0, com / e]]);
      l.quad(L(a, 0, d), L(a, 0, 0), L(a, h0, 0), L(a, h, d), co, [[0, 0], [d / e, 0], [d / e, h0 / e], [0, h / e]]); l.quad(L(-a, 0, 0), L(-a, 0, d), L(-a, h, d), L(-a, h0, 0), co, [[0, 0], [d / e, 0], [d / e, h / e], [0, h0 / e]]);
      l.quad(L(-a, 0, d), L(a, 0, d), L(a, h, d), L(-a, h, d), co, [[0, 0], [w / e, 0], [w / e, h / e], [0, h / e]]); if (h0) l.quad(L(a, 0, 0), L(-a, 0, 0), L(-a, h0, 0), L(a, h0, 0), co, [[0, 0], [w / e, 0], [w / e, h0 / e], [0, h0 / e]]);
    }
    const k = (h - h0) / d; return this.forma({x, z, rot, w, d, tipo: 'rampa', nome: o.nome, perfil: (p, s) => { s.k = k; return h0 + k * p; }});
  }
  /* quarter pipe: pé em (x, z), sobe na direção de rot; R raio, deck = plataforma de cima */
  quarto(x, z, rot, w, R, o){
    o = o || {}; const H = o.H || R * .93, dk = o.deck == null ? 2 : o.deck, q = D.Mundo.quarto(R, H, dk), L = this.loc(x, z, rot), a = w / 2, co = this.cor(o.cor || '#d7dbe2'), c1 = this.cor(o.c1 || '#ffffff'), c2 = this.cor(o.c2 || '#ffffff'), N = 12, arte = o.arte && 'g:' + o.arte[0] + ':' + o.arte[1];
    const l = this.lote(arte || o.mtopo || 'liso'), lado = this.lote('liso'), arco = Math.asin(q.D / R) * R, reps = arte ? Math.max(1, Math.round(w / (arco * 3.6))) : w / 2;
    for (let i = 0; i < N; i++){
      const t0 = i / N * Math.asin(q.D / R), t1 = (i + 1) / N * Math.asin(q.D / R), p0 = Math.sin(t0) * R, p1 = Math.sin(t1) * R, y0 = R - Math.cos(t0) * R, y1 = R - Math.cos(t1) * R;
      const n = t => V(-Math.sin(t) * L.s, Math.cos(t), -Math.sin(t) * L.c), k0 = c1.clone().lerp(c2, i / N), k1 = c1.clone().lerp(c2, (i + 1) / N), v0 = arte ? i / N : t0 * R / 2, v1 = arte ? (i + 1) / N : t1 * R / 2;
      l.quad(L(-a, y1, p1), L(a, y1, p1), L(a, y0, p0), L(-a, y0, p0), [k1, k1, k0, k0], [[reps, v1], [0, v1], [0, v0], [reps, v0]], [n(t1), n(t1), n(t0), n(t0)]);
      lado.quad(L(a, 0, p1), L(a, 0, p0), L(a, y0, p0), L(a, y1, p1), co); lado.quad(L(-a, 0, p0), L(-a, 0, p1), L(-a, y1, p1), L(-a, y0, p0), co);
    }
    if (dk > .05){ const c = L(0, 0, q.D + dk / 2); this.bloco('liso', c.x, 0, c.z, w, H, dk, co, rot, {topo: o.topo || co, uv: 2}); }
    const A = L(-a, H + .01, q.D), B = L(a, H + .01, q.D); this.tubo('metal', A, B, .05, o.coping || '#ffd23f', 8);
    const s = this.forma({x, z, rot, w, d: q.d, D: q.D, H, R, tipo: 'quarto', nome: o.nome, perfil: q.f});
    this.trilho([A.x, A.y, A.z], [B.x, B.y, B.z], {lip: s, nome: o.nome}); return s;
  }
  /* canto de bowl: centro (x, z), 90° em volta de rot; a = raio do fundo plano */
  canto(x, z, rot, a, R, o){
    o = o || {}; const H = o.H || R * .93, dk = o.deck == null ? 2 : o.deck, q = D.Mundo.quarto(R, H, dk), co = this.cor(o.cor || '#d7dbe2'), c1 = this.cor(o.c1 || '#fff'), c2 = this.cor(o.c2 || '#fff'), NA = 12, N = 12, l = this.lote('liso'), P = (t, r, y) => V(x + Math.sin(t) * r, y, z + Math.cos(t) * r), ini = rad(rot - 45);
    for (let j = 0; j < NA; j++){
      const a0 = ini + j / NA * PI / 2, a1 = ini + (j + 1) / NA * PI / 2;
      for (let i = 0; i < N; i++){ const t0 = i / N * Math.asin(q.D / R), t1 = (i + 1) / N * Math.asin(q.D / R), r0 = a + Math.sin(t0) * R, r1 = a + Math.sin(t1) * R, y0 = R - Math.cos(t0) * R, y1 = R - Math.cos(t1) * R, n = (A, t) => V(-Math.sin(t) * Math.sin(A), Math.cos(t), -Math.sin(t) * Math.cos(A)), k0 = c1.clone().lerp(c2, i / N), k1 = c1.clone().lerp(c2, (i + 1) / N);
        l.quad(P(a0, r1, y1), P(a1, r1, y1), P(a1, r0, y0), P(a0, r0, y0), [k1, k1, k0, k0], [[j, i + 1], [j + 1, i + 1], [j + 1, i], [j, i]].map(e => [e[0] * .2, e[1] * .16]), [n(a0, t1), n(a1, t1), n(a1, t0), n(a0, t0)]); }
      const rl = a + q.D, rf = rl + dk; l.quad(P(a0, rf, H), P(a1, rf, H), P(a1, rl, H), P(a0, rl, H), co); l.quad(P(a0, rf, 0), P(a1, rf, 0), P(a1, rf, H), P(a0, rf, H), co);
      this.tubo('metal', P(a0, rl, H + .01), P(a1, rl, H + .01), .05, o.coping || '#ffd23f', 6);
    }
    const s = this.forma({x, z, rot, w: 1, d: q.d, D: q.D, H, R, a, canto: true, tipo: 'quarto', perfil: q.f}); const M = 5;
    for (let j = 0; j < M; j++){ const A = P(ini + j / M * PI / 2, a + q.D, H + .01), B = P(ini + (j + 1) / M * PI / 2, a + q.D, H + .01); this.trilho([A.x, A.y, A.z], [B.x, B.y, B.z], {lip: s}); } return s;
  }
  /* altura, inclinação e parede no ponto. y = altura atual, tol = degrau que se sobe sem bater */
  consulta(x, z, y, tol, saida){
    const r = saida || {}; r.h = 0; r.s = null; r.gx = 0; r.gz = 0; r.parede = null;
    for (const s of this.formas){
      const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz > s.raio * s.raio) continue;
      let p = dx * s.s + dz * s.c, u = dx * s.c - dz * s.s, top, gx = 0, gz = 0;
      if (s.canto){ if (p <= 0 || Math.abs(u) > p) continue; const q = Math.hypot(dx, dz) - s.a; if (q <= 0 || q > s.d) continue; top = s.perfil(q, s); if (s.k){ const i = s.k / (q + s.a); gx = dx * i; gz = dz * i; } }
      else { if (Math.abs(u) > s.w / 2 || p < s.p0 || p > s.p0 + s.d) continue; if (s.perfil){ top = s.y0 + s.perfil(p, s); gx = s.k * s.s; gz = s.k * s.c; } else top = s.y0; }
      if (top <= y + tol){ if (top > r.h || (top === r.h && !r.s)){ r.h = top; r.s = s; r.gx = gx; r.gz = gz; } }
      else if (s.base < y + 1.1) r.parede = s;
    }
    return r;
  }
  normal(q, n){ return n.set(-q.gx, 1, -q.gz).normalize(); }
  fora(x, z){ return Math.abs(x) > this.lx - .35 || Math.abs(z) > this.lz - .35; }

  /* ===== Peças prontas ===== */
  corrimao(a, b, o){ o = o || {}; const A = V(...a), B = V(...b), cor = o.cor || '#ff4d5e', n = Math.max(2, Math.round(A.distanceTo(B) / 2.4) + 1); this.tubo('metal', A, B, .04, cor, 8); for (let i = 0; i < n; i++){ const p = A.clone().lerp(B, n === 1 ? .5 : (i + .04) / (n - .92)), c = this.consulta(p.x, p.z, p.y, 0); this.tubo('metal', V(p.x, c.h, p.z), p, .03, cor, 6); } this.trilho(a, b, o); }
  escada(x, z, rot, w, d, h, o){ o = o || {}; const n = Math.round(h / .17), L = this.loc(x, z, rot); for (let i = 0; i < n; i++){ const c = L(0, 0, (i + .5) * d / n); this.bloco('liso', c.x, 0, c.z, w, (i + 1) * h / n, d / n, i % 2 ? (o.cor || '#d9dde4') : (o.cor2 || o.cor || '#c8cdd6'), rot, {uv: 2}); }
    this.rampa(x, z, rot, w, d, h, {v: false}).nome = o.nome;
    const P = (u, y, p) => { const v = L(u, y, p); return [v.x, v.y, v.z]; };
    for (const u of o.corrimaos || []) this.corrimao(P(u, .78, -.35), P(u, h + .78, d + .35), {cor: o.corR || '#ffd23f', nome: o.nomeR});
    for (const u of o.abas || []){ const c = L(u, 0, 0); this.rampa(c.x, c.z, rot, .55, d, h + .42, {h0: .42, cor: o.corA || '#e9b75f'}); for (const e of [-.27, .27]){ this.trilho(P(u + e, .42, 0), P(u + e, h + .42, d), {nome: o.nomeA}); this.tubo('metal', V(...P(u + e, .42, 0)), V(...P(u + e, h + .42, d)), .03, '#eef2f7', 6); } } }
  funbox(x, z, rot, w, topo, ram, h, o){ o = o || {}; const L = this.loc(x, z, rot), a = L(0, 0, -topo / 2 - ram), b = L(0, 0, topo / 2 + ram); this.rampa(a.x, a.z, rot, w, ram, h, {cor: o.cor, topo: o.c1, mtopo: o.arte && 'g:' + o.arte[0] + ':' + o.arte[1]}); this.rampa(b.x, b.z, rot + 180, w, ram, h, {cor: o.cor, topo: o.c1, mtopo: o.arte && 'g:' + o.arte[0] + ':' + o.arte[1]}); this.caixa(x, z, w, topo, h, {rot, cor: o.cor, topo: o.c2, quinas: 'ed'}); if (o.trilho){ const p = (u, y, k) => { const v = L(u, y, k); return [v.x, v.y, v.z]; }; for (const u of [].concat(o.trilho)) this.corrimao(p(u, h + .42, -topo / 2 - .2), p(u, h + .42, topo / 2 + .2), {cor: o.corR}); } }
  banco(x, z, rot, cor, len){ const l = len || 2.2, L = this.loc(x, z, rot || 0); this.caixa(x, z, l, .5, .08, {y: .4, rot, cor: cor || '#ff8a3d', m: 'madeira', base: .4}); for (const u of [-l * .38, l * .38]){ const c = L(u, 0, 0); this.bloco('liso', c.x, 0, c.z, .12, .4, .42, '#39404c', rot); } }
  mesa(x, z, rot, cor){ const L = this.loc(x, z, rot || 0); this.caixa(x, z, 2.1, .85, .09, {y: .7, rot, cor: cor || '#39c9e6', m: 'madeira'}); for (const p of [-.72, .72]){ const c = L(0, 0, p); this.caixa(c.x, c.z, 2.1, .34, .07, {y: .38, rot, cor: cor || '#39c9e6', m: 'madeira', metal: false}); } for (const u of [-.75, .75]){ const c = L(u, 0, 0); this.bloco('pura', c.x, 0, c.z, .09, .7, .7, '#39404c', rot); } }
  poste(x, z, rot){ const a = rad(rot || 0), bx = x + Math.sin(a) * 1.3, bz = z + Math.cos(a) * 1.3; this.tubo('pura', V(x, 0, z), V(x, 5.2, z), .07, '#2b3140'); this.tubo('pura', V(x, 5.1, z), V(bx, 5.4, bz), .05, '#2b3140'); this.bloco(this.noite ? 'luz' : 'pura', bx, 5.3, bz, .6, .1, .28, '#fff3c8', rot); this.forma({x, z, rot: 0, w: .3, d: .3, p0: -.15, y0: 5}); if (this.noite){ this.halo(bx, 5.2, bz, 3.4, '#ffd48a'); this.chaoLuz(bx, bz, 5.5, '#ffcf8a', .32); } }
  halo(x, y, z, t, cor, op){ const s = new T.Sprite(new T.SpriteMaterial({map: brilho(), color: cor, transparent: true, opacity: op || .55, depthWrite: false, blending: T.AdditiveBlending})); s.position.set(x, y, z); s.scale.setScalar(t); this.cena.add(s); return s; }
  chaoLuz(x, z, t, cor, op){ const m = new T.Mesh(new T.PlaneGeometry(t * 2, t * 2), new T.MeshBasicMaterial({map: brilho(), color: cor, transparent: true, opacity: op || .3, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4})); m.rotation.x = -PI / 2; m.position.set(x, .03, z); this.cena.add(m); }
  arvore(x, z, cor, t){ t = t || 1; const r = this.r; this.tubo('pura', V(x, 0, z), V(x + .12, 2.1 * t, z), .13 * t, '#6d4a2f', 7); const g = new T.IcosahedronGeometry(1, 1), b = new T.Color(cor || '#3fae5a'); for (let i = 0; i < 7; i++){ const a = i * 2.4, c = b.clone().offsetHSL(0, 0, (r() - .5) * .13); this.solta('pura', g, x + Math.cos(a) * .75 * t * (i ? 1 : 0), (2.6 + (i % 3) * .5) * t, z + Math.sin(a) * .75 * t * (i ? 1 : 0), c, (.75 + r() * .35) * t, r() * 3, r() * 3); } this.forma({x, z, rot: 0, w: .4, d: .4, p0: -.2, y0: 4}); }
  palmeira(x, z, h){ h = h || 6; const r = this.r, inc = (r() - .5) * 1.4; let p = V(x, 0, z); for (let i = 1; i <= 6; i++){ const t = i / 6, q = V(x + inc * t * t, h * t, z + inc * .4 * t * t); this.tubo('pura', p, q, .17 - t * .06, i % 2 ? '#a07a52' : '#8c6944', 7); p = q; }
    for (let i = 0; i < 11; i++){ const a = i / 11 * TAU + r(), l = 2.1 + r() * .6, vx = Math.cos(a), vz = Math.sin(a), cr = new T.Color(i % 2 ? '#2f9e58' : '#48bd63'); let A = p.clone(), w0 = .1; for (let k = 1; k <= 4; k++){ const t = k / 4, B = V(p.x + vx * l * t, p.y + .55 * Math.sin(t * 2.6) - t * t * 1.15, p.z + vz * l * t), w1 = [.34, .38, .26, .02][k - 1], s = V(-vz, 0, vx); const q = [A.clone().addScaledVector(s, -w0), A.clone().addScaledVector(s, w0), B.clone().addScaledVector(s, w1), B.clone().addScaledVector(s, -w1)]; this.lote('pura').quad(q[0], q[1], q[2], q[3], cr); this.lote('pura').quad(q[3], q[2], q[1], q[0], cr); A = B; w0 = w1; } }
    for (let i = 0; i < 4; i++) this.solta('pura', new T.SphereGeometry(.13, 8, 6), p.x + Math.cos(i * 1.6) * .2, p.y - .12, p.z + Math.sin(i * 1.6) * .2, '#7aa83c'); this.forma({x, z, rot: 0, w: .4, d: .4, p0: -.2, y0: 5}); }
  carro(x, z, rot, cor, o){ o = o || {}; const L = this.loc(x, z, rot), b = (u, y, p, w, h, d, c, m) => { const v = L(u, 0, p); this.bloco(m || 'pura', v.x, y, v.z, w, h, d, c, rot); }; b(0, .28, 0, 1.72, .5, 4.1, cor); b(0, .72, .95, 1.6, .06, 1.9, new T.Color(cor).offsetHSL(0, 0, .05)); b(0, .78, -.35, 1.46, .5, 2.1, '#26364c'); b(0, 1.26, -.35, 1.42, .07, 1.9, cor); for (const u of [-.6, .6]){ b(u, .5, 2.04, .36, .16, .06, '#fff6cf', this.noite ? 'luz' : 'pura'); b(u, .5, -2.04, .36, .16, .06, '#ff3b46', this.noite ? 'luz' : 'pura'); } b(0, .26, 2.06, 1.6, .14, .1, '#2b3140');
    for (const u of [-.82, .82]) for (const p of [-1.25, 1.3]){ this.tubo('pura', L(u - .11, .33, p), L(u + .11, .33, p), .33, '#15181e', 14); this.tubo('pura', L(u - .125, .33, p), L(u + .125, .33, p), .17, '#cfd6df', 10); }
    if (!o.longe){ const c1 = L(0, 0, 1.2), c2 = L(0, 0, -.35), c3 = L(0, 0, -1.72); this.caixa(c1.x, c1.z, 1.72, 1.7, .78, {rot, v: false, metal: false, quinas: 'fed', nome: 'carro'}); this.caixa(c2.x, c2.z, 1.46, 1.9, 1.33, {rot, v: false, metal: false, quinas: 'ed', nome: 'carro'}); this.caixa(c3.x, c3.z, 1.72, .7, .78, {rot, v: false, metal: false, quinas: 'bed', nome: 'carro'}); } }
  mural(x, z, rot, w, h, pal, i, y){ this.parede(x, z, rot, w, h, .3, 'g:' + pal + ':' + i, y); }
  parede(x, z, rot, w, h, d, m, y){ this.bloco(m, x, y || 0, z, w, h, d, '#ffffff', rot, {inteira: true}); this.caixa(x, z, w, d, h, {rot, v: false, y: y || 0, quina: false}); }
  /* pintura no chão: fn desenha num canvas de px por metro */
  pintura(x, z, w, d, fn, rot, op){ const e = this.leve ? 24 : 40, c = document.createElement('canvas'); c.width = Math.min(2048, w * e); c.height = Math.min(2048, d * e); const q = c.getContext('2d'); q.scale(c.width / w, c.height / d); fn(q, w, d); const t = new T.CanvasTexture(c); t.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshLambertMaterial({map: t, transparent: true, opacity: op || .92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})); m.rotation.set(-PI / 2, 0, rad(rot || 0)); m.position.set(x, .012, z); m.receiveShadow = true; this.cena.add(m); }
  chao(m, cor, e){ const w = this.lx * 2 + 60, d = this.lz * 2 + 60; this.lote(m).quad(V(-w / 2, 0, d / 2), V(w / 2, 0, d / 2), V(w / 2, 0, -d / 2), V(-w / 2, 0, -d / 2), this.cor(cor), [[0, 0], [w / e, 0], [w / e, d / e], [0, d / e]]); }
  /* muro grafitado em volta da pista; lados = 'nsle' */
  muros(lados, palavras, h){ h = h || 2.5; let i = 0; const faz = (x, z, rot, len) => { const n = Math.round(len / 9), w = len / n; for (let k = 0; k < n; k++){ const L = this.loc(x, z, rot), c = L(-len / 2 + w * (k + .5), 0, 0); this.mural(c.x, c.z, rot, w, h, palavras[i % palavras.length], i); i++; } const a = this.loc(x, z, rot)(0, 0, 0); this.bloco('liso', a.x, h, a.z, len + .3, .14, .5, '#2b3140', rot); };
    if (lados.includes('n')) faz(0, this.lz + .05, 180, this.lx * 2); if (lados.includes('s')) faz(0, -this.lz - .05, 0, this.lx * 2); if (lados.includes('l')) faz(this.lx + .05, 0, -90, this.lz * 2); if (lados.includes('o')) faz(-this.lx - .05, 0, 90, this.lz * 2); }
  predios(lados, cores, hmin, hmax, dist){ const r = this.r; dist = dist || 9; const faz = (x0, z0, dx, dz, len, rot) => { for (let t = -len / 2 - 8; t < len / 2 + 8;){ const w = 8 + r() * 7, h = hmin + r() * (hmax - hmin), dd = 9 + r() * 4, x = x0 + dx * (t + w / 2), z = z0 + dz * (t + w / 2), cor = cores[Math.floor(r() * cores.length)]; const X = x + (dx ? 0 : Math.sign(x0) * dd / 2), Z = z + (dz ? 0 : Math.sign(z0) * dd / 2), hh = Math.round(h / 3.4) * 3.4;
        this.bloco('predio', X, 3.2, Z, w - .25, hh, dd, cor, rot, {uv: 13.6, mtopo: 'pura', topo: '#8e8a86'}); this.bloco('tijolo', X, 0, Z, w - .1, 3.2, dd + .12, new T.Color(cor).multiplyScalar(.8), rot, {uv: 3}); this.bloco('pura', X, 3.2 + hh, Z, w, .4, dd + .3, new T.Color(cor).multiplyScalar(.7), rot);
        const fx = x - (dx ? 0 : Math.sign(x0) * .3), fz = z - (dz ? 0 : Math.sign(z0) * .3), tc = ['#ff4d5e', '#ffd23f', '#1fb489', '#3f7bff', '#e45bff', '#ff8a3d'][Math.floor(r() * 6)]; this.bloco(this.noite ? 'luz' : 'pura', fx, 2.55, fz, w * .72, .62, .5, tc, rot); this.bloco('pura', x - (dx ? 0 : Math.sign(x0) * .1), .0, z - (dz ? 0 : Math.sign(z0) * .1), w * .6, 2.3, .2, this.noite ? '#4a3560' : '#33485e', rot);
        if (r() < .5) this.solta('pura', new T.CylinderGeometry(.9, .9, 1.5, 12), X, 4.3 + hh, Z, '#4f8fd0'); if (r() < .4) this.tubo('pura', V(X + 1.5, 3 + hh, Z), V(X + 1.5, 6.6 + hh, Z), .05, '#777'); t += w; } };
    if (lados.includes('n')) faz(0, this.lz + dist, 1, 0, this.lx * 2, 0); if (lados.includes('s')) faz(0, -this.lz - dist, 1, 0, this.lx * 2, 0); if (lados.includes('l')) faz(this.lx + dist, 0, 0, 1, this.lz * 2, 90); if (lados.includes('o')) faz(-this.lx - dist, 0, 0, 1, this.lz * 2, 90); }
  /* bandeirinhas de varal */
  varal(a, b){ const A = V(...a), B = V(...b), n = Math.round(A.distanceTo(B) / .8), co = ['#ff4d5e', '#ffd23f', '#39c9e6', '#9be15d', '#ff7ab8', '#ff8a3d'], q = t => { const p = A.clone().lerp(B, t); p.y -= Math.sin(t * PI) * 1.1; return p; }; for (let i = 0; i < n; i++){ const p = q(i / n), s = q((i + 1) / n); this.tubo('pura', p, s, .012, '#333', 4); const m = p.clone().lerp(s, .15), e = p.clone().lerp(s, .85), d = p.clone().lerp(s, .5); d.y -= .5; const k = new T.Color(co[i % 6]); this.lote('pura').quad(m, d, e, e, k); this.lote('pura').quad(e, d, m, m, k); } }
  letreiro(x, y, z, rot, w, h, txt, cor){ const t = tex('let' + txt + cor, 512, Math.round(512 * h / w), (c, a, b) => { c.fillStyle = '#0d0a18'; c.fillRect(0, 0, a, b); c.strokeStyle = c.shadowColor = cor; c.shadowBlur = 18; c.lineWidth = 8; c.strokeRect(14, 14, a - 28, b - 28); let f = b * .56; c.font = `900 ${f}px "Bricolage Grotesque",Impact,sans-serif`; const l = c.measureText(txt).width; if (l > a * .84){ f *= a * .84 / l; c.font = `900 ${f}px "Bricolage Grotesque",Impact,sans-serif`; } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = cor; c.fillText(txt, a / 2, b / 2); c.fillStyle = '#fff'; c.globalAlpha = .65; c.fillText(txt, a / 2, b / 2); }, false); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: t, side: T.DoubleSide})); m.position.set(x, y, z); m.rotation.y = rad(rot); this.cena.add(m); if (this.noite) this.halo(x, y, z, w * 1.9, cor, .33); }

  luz(){
    const f = this.f, c = this.cena; c.fog = new T.Fog(f.ceu[1], f.nevoa || 60, (f.nevoa || 60) * 3.4); c.background = new T.Color(f.ceu[1]);
    c.add(new T.HemisphereLight(f.hemi[0], f.hemi[1], f.hemi[2])); const s = this.sol = new T.DirectionalLight(f.sol[0], f.sol[1]); this.solDir = V(...f.sol[2]).normalize(); c.add(s, s.target);
    if (!this.leve){ s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0006; s.shadow.normalBias = .03; Object.assign(s.shadow.camera, {left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90}); }
    const ceu = new T.Mesh(new T.SphereGeometry(330, 32, 18), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: {a: {value: new T.Color(f.ceu[0])}, b: {value: new T.Color(f.ceu[1])}, m: {value: new T.Color(f.ceu[2] || f.ceu[1])}, s: {value: this.solDir.clone()}, k: {value: new T.Color(f.corSol || '#fff')}}, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b,m,s,k;varying vec3 v;void main(){vec3 d=normalize(v);float h=clamp(d.y,0.,1.);vec3 c=mix(b,m,smoothstep(0.,.22,h));c=mix(c,a,smoothstep(.12,.75,h));float q=max(dot(d,s),0.);c+=k*(pow(q,420.)*1.3+pow(q,18.)*.28);gl_FragColor=vec4(c,1.);}'})); ceu.renderOrder = -5; this.ceu = ceu; c.add(ceu);
    if (f.noite){ const p = [], r = sorteio(4); for (let i = 0; i < 500; i++){ const a = r() * TAU, y = .12 + r() * .85, q = Math.sqrt(1 - y * y); p.push(Math.cos(a) * q * 300, y * 300, Math.sin(a) * q * 300); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); c.add(new T.Points(g, new T.PointsMaterial({color: '#fff', size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .8}))); }
    else { const nt = tex('nuvem', 256, 128, (q, w, h) => { const r = sorteio(12); for (let i = 0; i < 22; i++){ const x = 40 + r() * 176, y = 48 + r() * 40, t = 18 + r() * 30, g = q.createRadialGradient(x, y, 0, x, y, t); g.addColorStop(0, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, w, h); } }, false); const r = sorteio(33); for (let i = 0; i < 14; i++){ const a = r() * TAU, s2 = new T.Sprite(new T.SpriteMaterial({map: nt, fog: false, transparent: true, opacity: .8, depthWrite: false, color: f.nuvem || '#fff'})); s2.position.set(Math.cos(a) * 240, 50 + r() * 90, Math.sin(a) * 240); s2.scale.set(90 + r() * 60, 36 + r() * 20, 1); this.ceu.add(s2); } }
  }
  fecha(){ for (const n in this.lotes){ const m = this.lotes[n].malha(this.mat(n)); m.receiveShadow = n !== 'luz'; m.castShadow = !this.leve && n !== 'luz'; this.cena.add(m); } this.lotes = null; }
  /* a luz e o céu acompanham o skatista */
  segue(p){ this.ceu.position.set(p.x, 0, p.z); if (this.sol.castShadow){ const q = 1.5; this.sol.target.position.set(Math.round(p.x / q) * q, 0, Math.round(p.z / q) * q); } else this.sol.target.position.set(p.x, 0, p.z); this.sol.position.copy(this.sol.target.position).addScaledVector(this.solDir, 42); }
  mapa(){ // miniatura vista de cima
    const c = document.createElement('canvas'), e = 4; c.width = this.lx * 2 * e; c.height = this.lz * 2 * e; const q = c.getContext('2d'); q.scale(e, e); q.translate(this.lx, this.lz); q.fillStyle = 'rgba(20,24,34,.82)'; q.fillRect(-this.lx, -this.lz, this.lx * 2, this.lz * 2);
    for (const s of this.formas){ if (s.y0 > 3 && s.d < 1) continue; q.save(); q.translate(s.x, s.z); if (s.canto){ q.fillStyle = '#7a88a6'; q.beginPath(); const a = PI / 2 - rad(s.rot); q.arc(0, 0, s.a + s.d, a - PI / 4, a + PI / 4); q.arc(0, 0, s.a, a + PI / 4, a - PI / 4, true); q.fill(); } else { q.rotate(-rad(s.rot || 0)); q.fillStyle = s.tipo === 'quarto' ? '#7a88a6' : s.tipo === 'rampa' ? '#66738f' : s.y0 > 3 ? '#39404f' : '#8f9cb8'; q.fillRect(-s.w / 2, s.p0, s.w, s.d); } q.restore(); }
    q.strokeStyle = '#ffd23f'; q.lineWidth = .28; q.beginPath(); for (const t of this.trilhos) if (!t.lip){ q.moveTo(t.a.x, t.a.z); q.lineTo(t.b.x, t.b.z); } q.stroke(); return c;
  }
  descarta(){ this.cena.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); }
};
D.grafite = grafite; D.sorteio = sorteio;
})();
