/* Linha de Fogo: mapa Zona Espacial (interior de uma estação em órbita).
   LinhaEspaco(ctx) → { luminarias, montar(), teto }. Só desenha: colisão e altura do teto vêm da grade do mapa.
   teto = grupo escondido no menu, onde a câmera olha a estação de cima. */
window.LinhaEspaco = function (ctx) {
'use strict';
const { T3, V, scene, M, T, W, H, CELL, CX, CORREDOR, PEITORIL, amb, brilho, instancias, glowTex, ALTA, sombras, tela, texDe } = ctx;
const ALT = M.alt, LADO = W * CELL, VERGA = ALT - 1.6;   // a janela vai do peitoril até a verga
const teto = new T3.Group(), DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ch = (x, z) => (x < 0 || z < 0 || x >= W || z >= H) ? ' ' : M.ch[z * W + x];
const parede = c => '#VR '.includes(c);
const caixa = () => new T3.BoxGeometry(1, 1, 1);
const cada = fn => { for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) fn(ch(x, z), x, z); };
const aceso = (cor, k) => new T3.MeshBasicMaterial({ color: brilho(cor, k) });
const metal = (cor, tex = 'arma') => V.material({ tex, color: V.natural(cor, .7, .8), rough: .8, metal: .4, env: .7 });

// luminárias do teto: também definem as poças de luz pintadas no piso
const luminarias = [];
cada((c, x, z) => {
  if (parede(c) || c === 'H') return;
  if (c === 'o' ? (x + z) % 2 === 0 : x % 4 === 2 && z % 4 === 1) luminarias.push({ cx: x, cz: z, dx: 0, dz: 0, baixo: c === 'o' });
});

function montarTeto() {
  const g = new T3.PlaneGeometry(LADO, LADO), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W, uv.getY(i) * H);
  const forro = new T3.Mesh(g, V.material({ tex: 'painel', color: V.natural('#8794aa', .6, .8), metal: .3, env: .4 }));
  forro.rotation.x = Math.PI / 2; forro.position.set(CX, ALT, CX); teto.add(forro);

  // vigas e tubulação
  const vigas = [], tubos = [];
  for (let i = 4; i < W; i += 4) vigas.push({ x: i * CELL, y: ALT - .2, z: CX, sx: .4, sy: .4, sz: LADO }, { x: CX, y: ALT - .14, z: i * CELL, sx: LADO, sy: .28, sz: .3 });
  teto.add(instancias(caixa(), metal('#5d697f'), vigas));
  [[4.6, '#ff9a3a', .13], [5.1, '#c9d3e2', .18], [15.4, '#c9d3e2', .16], [20.4, '#3d86f5', .13], [26.9, '#c9d3e2', .18], [27.4, '#ff9a3a', .13]].forEach(([x, c, r]) => tubos.push({ x: x * CELL, y: ALT - .5, z: CX, sx: r, sy: LADO, sz: r, rx: Math.PI / 2, c }));
  teto.add(instancias(new T3.CylinderGeometry(1, 1, 1, ALTA ? 12 : 7), metal('#ffffff'), tubos));

  // corredores: bloco que desce até a altura do corredor
  const bl = [], faixa = [], fio = [], hh = ALT - CORREDOR;
  cada((c, x, z) => {
    if (c !== 'o') return;
    const X = (x + .5) * CELL, Z = (z + .5) * CELL;
    bl.push({ x: X, y: CORREDOR + hh / 2, z: Z, sx: CELL, sy: hh, sz: CELL });
    for (const [dx, dz] of DIR) {
      const v = ch(x + dx, z + dz); if (v === 'o' || parede(v)) continue;   // boca do corredor
      const px = X + dx * CELL / 2, pz = Z + dz * CELL / 2;
      faixa.push({ x: px + dx * .03, y: CORREDOR + .28, z: pz + dz * .03, sx: CELL, sy: .3, sz: .08, ry: Math.atan2(dx, dz) });
      fio.push({ x: px + dx * .04, y: CORREDOR + .06, z: pz + dz * .04, sx: dx ? .1 : CELL, sy: .07, sz: dz ? .1 : CELL });
    }
  });
  const mb = instancias(caixa(), V.material({ tex: 'painel', color: V.natural('#aab6c8', .6, .8), metal: .3, env: .5 }), bl);
  mb.castShadow = mb.receiveShadow = sombras; teto.add(mb);
  const [c, x] = tela(128, 16); x.fillStyle = '#f2a01e'; x.fillRect(0, 0, 128, 16); x.fillStyle = '#17181c';
  for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i * 16, 16); x.lineTo(i * 16 + 8, 16); x.lineTo(i * 16 + 16, 0); x.lineTo(i * 16 + 8, 0); x.fill(); }
  teto.add(instancias(caixa(), new T3.MeshLambertMaterial({ map: texDe(c) }), faixa), instancias(caixa(), aceso(T.wall.trim, 2), fio));

  teto.add(instancias(caixa(), aceso(T.lamp, 2.2), luminarias.map(l => ({ x: (l.cx + .5) * CELL, y: (l.baixo ? CORREDOR : ALT) - .03, z: (l.cz + .5) * CELL, sx: l.baixo ? 1.5 : 2, sy: .06, sz: l.baixo ? .28 : .5 }))));
  scene.add(teto);
}

/* Janelas: verga, montantes e vidro na face de dentro (é nela que a bala para) */
function janelas() {
  const verga = [], mont = [], vidro = [], hv = VERGA - PEITORIL, ym = PEITORIL + hv / 2;
  cada((c, x, z) => {
    if (c !== 'V') return;
    const dx = x === 0 ? 1 : x === W - 1 ? -1 : 0, dz = dx ? 0 : z === 0 ? 1 : -1, X = (x + .5) * CELL, Z = (z + .5) * CELL;
    const fx = X + dx * (CELL / 2 - .05), fz = Z + dz * (CELL / 2 - .05), lado = (e, y, h, l, t) => ({ x: fx + dz * e, y, z: fz + dx * e, sx: dx ? t : l, sy: h, sz: dz ? t : l });
    verga.push({ x: X, y: (VERGA + ALT) / 2, z: Z, sx: CELL, sy: ALT - VERGA, sz: CELL });
    vidro.push(lado(0, ym, hv, CELL, .04));
    mont.push(lado(-CELL / 2, ym, hv, .16, .2), lado(CELL / 2, ym, hv, .16, .2), lado(0, PEITORIL + .05, .12, CELL, .24), lado(0, VERGA - .05, .12, CELL, .24));
  });
  const mv = instancias(caixa(), V.material({ tex: 'painel', color: V.natural(T.wall.c, .62, .84), metal: .35 }), verga); mv.receiveShadow = sombras;
  scene.add(mv, instancias(caixa(), metal('#4a5568'), mont));
  const v = instancias(caixa(), V.material({ color: 0x9fd4ff, rough: .06, metal: 0, env: .5, transparent: true, opacity: .05 }), vidro); v.material.depthWrite = false; scene.add(v);
}

/* Reator: 2 × 2 células no centro, fechado por vidro, com a energia subindo */
function reator() {
  const L = CELL * 2, g = new T3.Group(); g.position.set(CX, 0, CX); scene.add(g);
  const bx = (w, h, d, m, x, y, z) => { const o = new T3.Mesh(caixa(), m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = o.receiveShadow = sombras; g.add(o); return o; };
  const esc = metal('#4a5568'), cla = V.material({ tex: 'painel', color: V.natural(T.wall.c, .6, .8), metal: .35 }), luz = aceso(T.wall.trim, 2.2);
  bx(L, 1.9, L, cla, 0, .95, 0); bx(L, 1.3, L, cla, 0, ALT - .65, 0);
  bx(L + .04, .08, L + .04, luz, 0, 1.86, 0); bx(L + .04, .08, L + .04, luz, 0, ALT - 1.28, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) bx(.5, ALT, .5, esc, a * (L / 2 - .24), ALT / 2, b * (L / 2 - .24));
  const y0 = 1.9, y1 = ALT - 1.3, ym = (y0 + y1) / 2, soma = (cor, op) => new T3.MeshBasicMaterial({ color: brilho(cor, 1.8), transparent: true, opacity: op, blending: T3.AdditiveBlending, depthWrite: false });
  const cil = (r, m) => { const o = new T3.Mesh(new T3.CylinderGeometry(r, r, y1 - y0, ALTA ? 28 : 14, 1, true), m); o.position.y = ym; g.add(o); return o; };
  const nuc = cil(.55, aceso('#c8f6ff', 2)), halo = cil(1.15, soma('#38d6ff', .35)), aneis = [], ma = aceso('#7fe9ff', 1.8);
  for (let i = 0; i < 4; i++) { const o = new T3.Mesh(new T3.TorusGeometry(1.55, .07, 6, ALTA ? 32 : 18), ma); o.rotation.x = Math.PI / 2; g.add(o); aneis.push(o); }
  const vd = new T3.Mesh(caixa(), V.material({ color: 0x9fe4ff, rough: .05, env: .7, transparent: true, opacity: .1 })); vd.material.depthWrite = false; vd.scale.set(L - .06, y1 - y0, L - .06); vd.position.y = ym; g.add(vd);
  amb.anim.push(() => {
    const k = 1 + Math.sin(amb.t * 5) * .08; nuc.scale.set(k, 1, k); halo.scale.set(2 - k, 1, 2 - k); halo.material.opacity = .3 + Math.sin(amb.t * 3.1) * .1;
    aneis.forEach((o, i) => { o.position.y = y0 + .15 + ((amb.t * .28 + i / aneis.length) % 1) * (y1 - y0 - .3); });
  });
}

/* Telas de controle nas paredes */
function telas() {
  const [c, x] = tela(256, 128); x.fillStyle = '#04121f'; x.fillRect(0, 0, 256, 128);
  x.strokeStyle = 'rgba(80,200,255,.25)'; for (let i = 0; i <= 256; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
  x.strokeStyle = '#5fe6ff'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 120; i++) x.lineTo(12 + i, 44 + Math.sin(i * .16) * 16 * Math.sin(i * .031 + .4)); x.stroke();
  for (let i = 0; i < 9; i++) { const h = 8 + Math.abs(Math.sin(i * 2.3)) * 34; x.fillStyle = i === 5 ? '#ff9a3a' : '#3fa9ff'; x.fillRect(14 + i * 13, 118 - h, 9, h); }
  x.beginPath(); x.arc(196, 62, 40, 0, 7); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.ellipse(196, 62, 40, 14, .5, 0, 7); x.stroke(); x.fillStyle = '#ff9a3a'; x.beginPath(); x.arc(220, 48, 5, 0, 7); x.fill();
  const it = [], mol = [];
  cada((v, a, b) => {
    if (v !== '#' || (a * 3 + b * 5) % 8) return;
    for (const [dx, dz] of DIR) {
      if (!'.t'.includes(ch(a + dx, b + dz))) continue;
      const px = (a + .5 + dx * .5) * CELL, pz = (b + .5 + dz * .5) * CELL, ry = Math.atan2(dx, dz);
      mol.push({ x: px + dx * .03, y: 2.1, z: pz + dz * .03, sx: 1.9, sy: 1.05, sz: .08, ry }); it.push({ x: px + dx * .08, y: 2.1, z: pz + dz * .08, sx: 1.76, sy: .9, sz: 1, ry }); break;
    }
  });
  scene.add(instancias(caixa(), metal('#2c3444'), mol), instancias(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ map: texDe(c), color: brilho(0xffffff, 1.3) }), it));
}

/* ---------- Lá fora ---------- */
const SAIDA = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
/* Superfície pintada uma vez numa textura: ruído em shader demora demais para compilar no Windows */
const mix = (a, b, t) => a + (b - a) * t, suave = V.suave, tab = new Float32Array(4096).map(() => Math.random());
const no = (x, y, z) => tab[(x * 157 + y * 1031 + z * 2689) & 4095];
function vn(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k; a *= a * (3 - 2 * a); b *= b * (3 - 2 * b); c *= c * (3 - 2 * c);
  return mix(mix(mix(no(i, j, k), no(i + 1, j, k), a), mix(no(i, j + 1, k), no(i + 1, j + 1, k), a), b), mix(mix(no(i, j, k + 1), no(i + 1, j, k + 1), a), mix(no(i, j + 1, k + 1), no(i + 1, j + 1, k + 1), a), b), c);
}
function fb(x, y, z, n) { let a = .5, s = 0; for (let i = 0; i < n; i++) { s += a * vn(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 7.1; z = z * 2.03 + 7.1; a *= .5; } return s; }
// pinta(x, y, z, c): c = [r, g, b, luz própria], de 0 a 1 em espaço linear
function superficie(w, pinta) {
  const h = w / 2, px = new Uint8Array(w * h * 4), c = [0, 0, 0, 0];
  for (let j = 0; j < h; j++) { const f = (j + .5) / h * Math.PI, y = -Math.cos(f), r = Math.sin(f);
    for (let i = 0; i < w; i++) { const t = i / w * Math.PI * 2, k = (j * w + i) * 4; c[3] = 0; pinta(-Math.cos(t) * r, y, Math.sin(t) * r, c); for (let q = 0; q < 4; q++) px[k + q] = Math.sqrt(Math.max(0, Math.min(1, c[q]))) * 255; } }
  const t = new T3.DataTexture(px, w, h, T3.RGBAFormat); t.wrapS = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function planeta(raio, pos, luz, atm, tex) {
  const mat = new T3.ShaderMaterial({
    fog: false, uniforms: { map: { value: tex }, ld: { value: new T3.Vector3(...luz).normalize() }, atm: { value: new T3.Color(atm) } },
    vertexShader: 'varying vec3 n, w; varying vec2 u; void main(){ u = uv; n = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.); w = cameraPosition - p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 n, w; varying vec2 u; uniform sampler2D map; uniform vec3 ld, atm;
      void main(){ vec4 t = texture2D(map, u); t *= t; vec3 N = normalize(n), c;
        float d = dot(N, ld), l = smoothstep(-.12, .75, d), f = pow(1. - max(dot(N, normalize(w)), 0.), 2.6);
        c = t.rgb * (l * 1.15 + .012) + atm * f * (.1 + l * 1.3) + vec3(1., .72, .38) * t.a * 1.6 * (1. - smoothstep(-.1, .12, d));
        gl_FragColor = vec4(c, 1.); ${SAIDA} }`,
  });
  mat.addEventListener('dispose', () => tex.dispose());
  const m = new T3.Mesh(new T3.SphereGeometry(raio, 64, 40), mat);
  m.position.set(...pos); scene.add(m); return m;
}
function nave(cor) {
  const P = new V.Pecas(.5), g = new T3.Group(), a = metal(cor), b = metal('#39435a'), v = aceso('#ffd9a0', 1.4), j = aceso('#5fd0ff', 3);
  const cil = (r0, r1, h, m, x, y, z) => P.add(new T3.CylinderGeometry(r0, r1, h, 14), m, x, y, z, Math.PI / 2);
  cil(2.2, 2.4, 11, a, 0, 0, 0); cil(2.4, .9, 4, a, 0, 0, -7.4); cil(2.6, 2.6, .8, b, 0, 0, 2); cil(1.5, 2, 1.6, b, 0, 0, 6.2); cil(1.4, 1.4, .3, j, 0, 0, 7);
  for (const s of [-1, 1]) { P.add(new T3.BoxGeometry(6, .3, 4), a, s * 4.4, -.4, 2.6); cil(.8, .9, 5, b, s * 7, -.4, 2.8); cil(.65, .65, .3, j, s * 7, -.4, 5.4); }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) P.add(new T3.BoxGeometry(.12, .4, .7), v, s * 2.27, .6, -4 + i * 1.5);
  P.grupo(g); return g;
}
function fora() {
  // planeta azul (janelas da esquerda) com nuvens e cidades acesas no lado escuro
  const LT = ALTA ? 768 : 384, OIT = ALTA ? 6 : 5;
  const p1 = planeta(115, [-215, -28, CX - 14], [.75, .4, .5], '#4aa6ff', superficie(LT, (x, y, z, c) => {
    const a = fb(x * 2.3 + 3, y * 2.3 + 3, z * 2.3 + 3, OIT), t = suave(.49, .53, a), r = suave(.44, .6, fb(x * 5, y * 5, z * 5, 3)), m = suave(.3, .5, a), pol = suave(.8, .9, Math.abs(y) + (a - .5) * .4);
    const v = fb(x * 3, y * 3, z * 3, 3) * 1.6, nu = suave(.5, .74, fb(x * 4.2 + v, y * 4.2 + v, z * 4.2 + v, OIT)) * .85;
    c[0] = mix(mix(mix(.004, .01, m), mix(.05, .3, r), t), .85, pol); c[1] = mix(mix(mix(.03, .12, m), mix(.13, .22, r), t), .92, pol); c[2] = mix(mix(mix(.12, .26, m), mix(.05, .11, r), t), 1, pol);
    for (let q = 0; q < 3; q++) c[q] = mix(c[q], .9, nu);
    c[3] = t * suave(.62, .78, vn(x * 60, y * 60, z * 60)) * suave(.45, .62, vn(x * 9, y * 9, z * 9)) * (1 - nu);
  }));
  // gigante gasoso com anéis (janelas da direita)
  const p2 = planeta(46, [LADO + 200, 34, CX + 26], [-.7, .35, -.5], '#ffb27a', superficie(LT / 2, (x, y, z, c) => {
    const f = y + (fb(x * 2.5, y * 7, z * 2.5, 4) - .5) * .16, k = .5 + .5 * Math.sin(f * 24), e = suave(.6, 1, Math.sin(f * 11 + 1)) * .6;
    c[0] = mix(mix(.62, .92, k), .4, e); c[1] = mix(mix(.3, .72, k), .15, e); c[2] = mix(mix(.13, .46, k), .08, e);
  }));
  p2.rotation.set(.4, 0, .3);
  const an = new T3.Mesh(new T3.RingGeometry(60, 98, 96, 1), new T3.ShaderMaterial({ side: T3.DoubleSide, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p; void main(){ float r = length(p.xy), k = (r - 60.) / 38., a = (.45 + .3 * sin(r * 1.7) + .25 * sin(r * 4.3 + 1.)) * smoothstep(0., .06, k) * smoothstep(1., .9, k) * (1. - .85 * smoothstep(.03, 0., abs(k - .62)));
      gl_FragColor = vec4(vec3(.85, .68, .5), clamp(a, 0., 1.) * .8); ${SAIDA} }` }));
  an.position.copy(p2.position); an.rotation.set(-Math.PI / 2 + .42, .3, 0); scene.add(an);
  amb.anim.push(dt => { p1.rotation.y += dt * .006; p2.rotation.y += dt * .015; });
  // estrela próxima, atrás da base de cima
  for (const [e, o] of [[150, .5], [44, 1]]) { const s = new T3.Sprite(new T3.SpriteMaterial({ map: glowTex, color: brilho(0xfff0d0, o * 2), transparent: true, opacity: o, fog: false, depthWrite: false, blending: T3.AdditiveBlending })); s.position.set(CX + 60, 60, -320); s.scale.setScalar(e); scene.add(s); }

  // casco e painéis solares
  const cas = [], pai = [];
  cas.push({ x: CX, y: -2.1, z: CX, sx: LADO + 3, sy: 4, sz: LADO + 3, c: '#6b778d' }, { x: CX, y: -6, z: CX, sx: 40, sy: 4, sz: 40, c: '#4d586d' });
  for (const s of [-1, 1]) for (const x of [16, LADO - 16]) {
    const z0 = s < 0 ? 0 : LADO; cas.push({ x, y: -1, z: z0 + s * 25, sx: 1, sy: 1, sz: 50, c: '#a9b4c6' });
    for (let i = 0; i < 4; i++) for (const l of [-1, 1]) pai.push({ x: x + l * 8, y: -.6, z: z0 + s * (13 + i * 10.5), sx: 14, sy: .25, sz: 9, rz: l * .12 });
  }
  scene.add(instancias(caixa(), V.material({ tex: 'chapa', metal: .4, env: .5 }), cas));
  const [c, x] = tela(256, 128); x.fillStyle = '#c4cede'; x.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 16; i++) for (let k = 0; k < 8; k++) { x.fillStyle = (i + k) % 2 ? '#17377e' : '#1d4596'; x.fillRect(i * 16 + 1, k * 16 + 1, 14, 14); }
  scene.add(instancias(caixa(), V.material({ rough: .3, metal: .3, env: .8 }), pai));
  scene.children[scene.children.length - 1].material.map = texDe(c);

  const doca = nave('#e4e9f0'); doca.position.set(LADO + 17, 1.4, CX - 26); doca.rotation.y = .25; scene.add(doca);
  const pas = nave('#ff9a3a'); scene.add(pas);
  amb.anim.push(() => { const k = (amb.t / 46) % 1; pas.position.set(-46 - k * 10, 9 + k * 5, LADO + 160 - k * (LADO + 320)); pas.rotation.z = Math.sin(amb.t * .4) * .15; });
}

return { luminarias, teto, montar() { montarTeto(); janelas(); reator(); telas(); fora(); } };
};
