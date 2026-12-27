/* Linha de Fogo: base visual (cor linear, materiais com relevo, céu, geometria com oclusão e pós-processamento).
   LinhaVisual(THREE, alta) → ferramentas usadas pelo jogo, pelas armas e pelos bonecos.
   alta = aparelho com mouse: materiais físicos, reflexo do céu, HDR com bloom. No toque fica a versão leve. */
window.LinhaVisual = function (T3, alta) {
'use strict';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const suave = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const EXPO = 1;

/* As cores do jogo são escritas em sRGB ('#rrggbb'); a luz é calculada em espaço linear.
   Só nesta página: toda cor escrita em código já entra convertida. */
const set0 = T3.Color.prototype.set;
T3.Color.prototype.set = function (v) {
  set0.call(this, v);
  if (!(v && v.isColor)) this.convertSRGBToLinear();
  return this;
};
// tira um pouco da saturação: cor de tinta e pedra de verdade, não de desenho
function natural(cor, s = .8, l = 1) {
  const c = new T3.Color(cor), h = {}; c.getHSL(h); c.setHSL(h.h, h.s * s, h.l * l); return c;
}

/* ---------- Ruído que se repete sem emenda ---------- */
let semente = 7;
const rnd = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
const LADO = alta ? 512 : 256;
function fbm(freq, oit) {
  const n = LADO, out = new Float32Array(n * n); let amp = .5, soma = 0;
  for (let o = 0, f = freq; o < oit && f <= n / 2; o++, f *= 2, amp *= .5) {
    const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = rnd();
    soma += amp;
    for (let y = 0; y < n; y++) {
      const v = y * f / n, y0 = v | 0, ty = v - y0, wy = ty * ty * (3 - 2 * ty), r0 = y0 * f, r1 = ((y0 + 1) % f) * f;
      for (let x = 0; x < n; x++) {
        const u = x * f / n, x0 = u | 0, tx = u - x0, wx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % f;
        out[y * n + x] += amp * mix(mix(g[r0 + x0], g[r0 + x1], wx), mix(g[r1 + x0], g[r1 + x1], wx), wy);
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= soma;
  return out;
}
const RB = fbm(4, 5), RM = fbm(16, 4), RF = fbm(64, 3);
const am = (R, u, v) => { const n = LADO; let x = Math.floor(u * n) % n, y = Math.floor(v * n) % n; if (x < 0) x += n; if (y < 0) y += n; return R[y * n + x]; };
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

function dado(px, srgb) {
  const t = new T3.DataTexture(px, LADO, LADO, T3.RGBAFormat);
  t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = api.aniso; if (srgb) t.encoding = T3.sRGBEncoding; t.needsUpdate = true; return t;
}
/* fn(u, v, s) preenche s: r,g,b (0..1), h (altura), ro (aspereza), e (brilho próprio) */
function gera(fn, relevo) {
  const n = LADO, cor = new Uint8Array(n * n * 4), alt = new Float32Array(n * n), asp = new Uint8Array(n * n * 4);
  let luz = null; const s = {};
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    s.r = s.g = s.b = .8; s.h = 0; s.ro = .8; s.e = 0;
    fn((x + .5) / n, (y + .5) / n, s);
    const i = y * n + x, j = i * 4;
    cor[j] = clamp(s.r, 0, 1) * 255; cor[j + 1] = clamp(s.g, 0, 1) * 255; cor[j + 2] = clamp(s.b, 0, 1) * 255; cor[j + 3] = 255;
    alt[i] = s.h; asp[j] = 255; asp[j + 1] = clamp(s.ro, .04, 1) * 255; asp[j + 2] = 255; asp[j + 3] = 255;
    if (s.e > 0) { if (!luz) { luz = new Uint8Array(n * n * 4); for (let k = 3; k < luz.length; k += 4) luz[k] = 255; } luz[j] = luz[j + 1] = luz[j + 2] = clamp(s.e, 0, 1) * 255; }
  }
  const r = { map: dado(cor, true), emissiveMap: luz ? dado(luz, true) : null };
  if (alta) {
    const nor = new Uint8Array(n * n * 4), k = relevo * n / 512;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x, dx = (alt[y * n + (x + 1) % n] - alt[y * n + (x + n - 1) % n]) * k, dy = (alt[((y + 1) % n) * n + x] - alt[((y + n - 1) % n) * n + x]) * k;
      const l = 1 / Math.hypot(dx, dy, 1), j = i * 4;
      nor[j] = (-dx * l * .5 + .5) * 255; nor[j + 1] = (-dy * l * .5 + .5) * 255; nor[j + 2] = (l * .5 + .5) * 255; nor[j + 3] = 255;
    }
    r.normalMap = dado(nor); r.roughnessMap = dado(asp);
  }
  return r;
}
const cinza = (s, v) => { s.r = s.g = s.b = v; };
// distância até a borda de um retângulo de lado 1 (0 na borda)
const borda = (u, v, au, av) => Math.min(Math.min(u, 1 - u) * au, Math.min(v, 1 - v) * av);

/* v = 0 é o pé da parede. Cada ladrilho cobre 2,5 m, menos os marcados como "face inteira". */
const ESTILOS = {
  tijolo: [6, (u, v, s) => {
    const L = 16, C = 7, wv = v + (am(RM, u, v) - .5) * .004, r = Math.floor(wv * L), uu = u * C + (r % 2) * .5, c = Math.floor(uu) % C;
    const b = borda(uu - Math.floor(uu), wv * L - r, 2.3, 1), k = suave(.05, .16, b + (am(RF, u, v) - .5) * .07), id = hash(r, c);
    const g = am(RF, u * 2, v * 2), m = am(RB, u, v), tj = .62 + id * .36 + (g - .5) * .3;
    s.r = mix(.66 + g * .16, tj, k); s.g = mix(.68 + g * .16, tj * (.86 + id * .16), k); s.b = mix(.66 + g * .16, tj * (.82 + id * .2), k);
    const suj = .74 + m * .42; s.r *= suj; s.g *= suj; s.b *= suj;
    s.h = k * (.75 + id * .25) + g * .3; s.ro = .82 + g * .16;
  }],
  pedra: [7, (u, v, s) => {
    const L = 5, wv = v + (am(RB, u, v) - .5) * .016, r = Math.floor(wv * L), C = 3 + (hash(r, 3) * 2 | 0), uu = u * C + hash(r, 9) + (am(RB, v, u) - .5) * .06, c = Math.floor(uu) % C;
    const b = borda(uu - Math.floor(uu), wv * L - r, 1.7, 1), k = suave(.025, .12, b + (am(RM, u, v) - .5) * .05), id = hash(r + 20, c), g = am(RF, u, v), m = am(RM, u, v), q = am(RB, u * 2, v * 2);
    let t = mix(.34, .62 + id * .24, k) + (g - .5) * .28 + (m - .5) * .3;
    s.r = t * (1 + (id - .5) * .08); s.g = t; s.b = t * (1 - (id - .5) * .1);
    const musgo = suave(.56, .72, q) * .35; s.r = mix(s.r, t * .72, musgo); s.b = mix(s.b, t * .62, musgo);
    s.h = k * .9 + m * .7 + g * .28; s.ro = .8 + g * .2;
  }],
  gelo: [4, (u, v, s) => {
    const L = 2.0, r = Math.floor(v * L), uu = u * 2 + (r % 2) * .5, b = borda(uu - Math.floor(uu), v * L - r, 1, 1), k = suave(.008, .035, b);
    const q = am(RB, u, v), m = am(RM, u, v), tr = 1 - suave(0, .035, Math.abs(q - .5)), t2 = 1 - suave(0, .02, Math.abs(am(RB, v + .3, u) - .52));
    const t = .7 + q * .3 + tr * .18 + t2 * .12;
    s.r = t * mix(.75, .93, m) * mix(.7, 1, k); s.g = t * mix(.8, 1, k); s.b = t * mix(.9, 1.04, k);
    s.h = k * .6 + q * .8 - tr * .15; s.ro = .16 + m * .3 + (1 - k) * .3;
  }],
  basalto: [8, (u, v, s) => {
    const C = 9, uu = u * C + (am(RB, u, v) - .5) * .5, c = Math.floor(uu) % C, h0 = hash(c, 1), L = 3, vv = v * L + h0 * 3, r = Math.floor(vv) % L;
    const b = borda(uu - Math.floor(uu), vv - Math.floor(vv), 1, 3), k = suave(.03, .2, b), id = hash(c, r + 5), g = am(RF, u, v), m = am(RM, u, v);
    cinza(s, mix(.24, .56 + id * .2, k) + (g - .5) * .3 + (m - .5) * .2);
    s.h = k * (.7 + id * .4) + g * .4 + m * .3; s.ro = .72 + g * .25;
    const q = am(RB, u * 1 + .37, v), f = 1 - suave(0, .016, Math.abs(q - .5)); s.e = f * suave(.95, .1, v) * suave(.42, .62, am(RB, v, u + .2));
  }],
  painel: [4, (u, v, s) => {
    const pu = u * 2 % 1, pv = v * 2 % 1, b = borda(pu, pv, 1, 1), g = am(RF, u, v), m = am(RM, u, v), q = am(RB, u, v), id = hash(Math.floor(u * 2), Math.floor(v * 2));
    let t = .7 + id * .1 + (g - .5) * .06 + (q - .5) * .22, h = suave(.006, .03, b);
    const b2 = borda(clamp((pu - .14) / .72, 0, 1), clamp((pv - .16) / .5, 0, 1), .72, .5); if (b2 > 0) { h -= suave(0, .02, b2) * .5; t -= .06; if (Math.floor(pv * 40) % 3 === 0 && b2 > .05) { h -= .35; t -= .14; } }
    for (const x of [.07, .93]) for (const y of [.07, .93]) { const d = Math.hypot(pu - x, pv - y); if (d < .018) { h += .5; t += .1; } else if (d < .026) t -= .2; }
    t *= mix(.45, 1, suave(.004, .02, b)); const risco = suave(.7, .78, m); t += risco * .1;
    cinza(s, t); s.h = h; s.ro = .38 + q * .3 + g * .1; const y = Math.abs(v - .585); s.e = y < .012 ? 1 : 0; if (y < .012) cinza(s, 1); else if (y < .024) { cinza(s, .2); s.h -= .5; }
  }],
  concreto: [4, (u, v, s) => {
    const b = borda(u * 2 % 1, v, 1.25, 2.5), k = suave(.005, .02, b), g = am(RF, u, v), m = am(RM, u, v), q = am(RB, u, v);
    let t = .74 + (g - .5) * .16 + (q - .5) * .3, h = k * .5 + m * .25 + g * .2; const po = suave(.73, .77, am(RF, v, u)); h -= po * .5; t -= po * .15;
    for (const y of [.25, .75]) { const d = Math.hypot((u * 4 % 1 - .5) / 4, v - y); if (d < .012) { h -= .8; t -= .3; } }
    cinza(s, t * mix(.6, 1, k)); s.h = h; s.ro = .85 + g * .1;
  }],
  conteiner: [9, (u, v, s) => {
    const o = u * 9 % 1, h = suave(.06, .2, o) - suave(.56, .7, o), g = am(RF, u, v), m = am(RM, u, v), q = am(RB, u, v);
    const suj = am(RB, u * 3, v * .4), fer = suave(.68, .8, q * .6 + m * .34 + (1 - v) * .16) * .8, t = .84 + h * .1 - suave(.4, .75, suj) * .2 + (g - .5) * .07;
    s.r = mix(t, .42 + g * .2, fer); s.g = mix(t, .3 + g * .1, fer); s.b = mix(t, .22, fer); s.h = h * 1.5 + g * .06 + fer * m * .4; s.ro = mix(.42 + q * .22, .95, fer);
  }],
  bloco: [6, (u, v, s) => {   // face inteira
    const g = am(RF, u, v), m = am(RM, u, v), q = am(RB, u, v), b = borda(u, v, 1, 1), d = Math.abs(u - .5) + Math.abs(v - .5);
    let h = suave(.0, .03, b) - (suave(.09, .1, b) - suave(.115, .125, b)) * .6; h -= (suave(.3, .29, d) - suave(.265, .255, d)) * .6; h += suave(.17, .15, d) * .5; h -= suave(.05, .04, Math.hypot(u - .5, v - .5)) * .8;
    const lasca = suave(.62, .72, m) * .5, t = .74 + (g - .5) * .2 + (q - .5) * .3 + (h - .8) * .18 - lasca * .12;
    cinza(s, t); s.h = h - lasca * .5 + g * .22; s.ro = .72 + g * .24;
  }],
  tenda: [4, (u, v, s) => {   // face inteira
    const f = Math.floor(u * 10) % 2, g = am(RF, u * 2, v * 2), q = am(RB, u * 2, v * .3), tr = (Math.sin(u * LADO * 1.6) + Math.sin(v * LADO * 1.6)) * .04;
    const t = (f ? .5 : .98) * (.82 + q * .3) + (g - .5) * .08; cinza(s, t); const ba = v > .9 ? .12 * (Math.abs((u * 10 % 1) - .5) < .46 ? 1 : 0) : 0;
    s.r += ba; s.h = q * 2.2 + tr + g * .1 + (v > .9 ? .6 : 0); s.ro = .92; if (v > .885 && v < .9) cinza(s, t * .5);
  }],
  metal: [6, (u, v, s) => {   // face inteira
    const pu = u * 2 % 1, pv = v * 2 % 1, b = borda(pu, pv, 1, 1), g = am(RF, u, v), q = am(RB, u, v), m = am(RM, u, v);
    let h = suave(.004, .02, b), t = .72 + (q - .5) * .32 + (g - .5) * .08; const ru = pu * 6 % 1 - .5, rv = pv * 6 % 1 - .5;
    if (Math.min(pu, 1 - pu, pv, 1 - pv) < .1) { const d = Math.hypot(ru, rv); if (d < .2) { h += .8 * suave(.2, .1, d); t += .06; } }
    t *= mix(.4, 1, h > 1 ? 1 : suave(.004, .02, b)); const fer = suave(.6, .72, q * .5 + m * .5); s.r = mix(t, .4, fer * .8); s.g = mix(t, .27, fer * .8); s.b = mix(t, .19, fer * .8);
    if (v < .16 && v > .02) { const l = ((u * 8 + v * 8) % 1) < .5; if (l) cinza(s, .1 + g * .06); }
    s.h = h + g * .08; s.ro = mix(.4 + q * .25, .92, fer);
  }],
  chapa: [6, (u, v, s) => {
    const n = 14, a = u * n, b2 = v * n, p = (Math.floor(a) + Math.floor(b2)) % 2, x = a % 1 - .5, y = b2 % 1 - .5, xr = p ? x + y : x - y, yr = p ? x - y : x + y;
    const d = Math.hypot(xr / .62, yr / .14), k = suave(1, .6, d), g = am(RF, u, v), q = am(RB, u, v), m = am(RM, u, v), b = borda(u * 2 % 1, v * 2 % 1, 1, 1);
    const fer = suave(.62, .74, q * .55 + m * .45), t = (.6 + k * .24 + (q - .5) * .3 + (g - .5) * .08) * mix(.4, 1, suave(.003, .012, b));
    s.r = mix(t, .42, fer * .7); s.g = mix(t, .3, fer * .7); s.b = mix(t, .22, fer * .7); s.h = k * .9 + suave(.003, .012, b); s.ro = mix(.46 - k * .14 + q * .2, .9, fer);
  }],
  laje: [5, (u, v, s) => {
    const uu = u * 2, vv = v * 2, id = hash(Math.floor(uu) + 3, Math.floor(vv) + 8), b = borda(uu % 1, vv % 1, 1, 1), g = am(RF, u, v), m = am(RM, u, v), q = am(RB, u, v), k = suave(.01, .05, b + (m - .5) * .03);
    cinza(s, mix(.36, .66 + id * .16, k) + (g - .5) * .2 + (q - .5) * .3); s.h = k * .9 + m * .3 + g * .25; s.ro = .7 + g * .25;
  }],
  caixote: [7, (u, v, s) => {   // face inteira (2,5 × 1,1 m)
    const A = 2.27, x = u * A, moldura = Math.min(Math.min(x, A - x), Math.min(v, 1 - v)), quadro = moldura < .13;
    const diag = !quadro && Math.abs((v - .5) - (u - .5) * .8) < .07; const vertical = quadro && Math.min(x, A - x) < .13;
    const tb = Math.floor(v * 6), gu = vertical ? v * .5 : u, gv = vertical ? u * 5 : v * 1.6 + tb * .37, veio = am(RB, gu * .5, gv * 3) * .6 + am(RM, gu * .35, gv * 2.4) * .4, g = am(RF, gu * .5, gv * 3);
    const id = quadro ? hash(vertical ? 1 : 2, 3) : diag ? .7 : hash(tb, 12);
    let h = quadro ? 1.2 : diag ? .95 : .3, t = .62 + id * .2 + (veio - .5) * .7 + (g - .5) * .2;
    if (!quadro && !diag) { const f = v * 6 % 1, k = suave(.02, .09, Math.min(f, 1 - f)); h *= k; t *= mix(.32, 1, k); }
    const eb = quadro ? .13 - moldura : diag ? .07 - Math.abs((v - .5) - (u - .5) * .8) : 1; t *= mix(.55, 1, suave(0, .025, eb)); t *= mix(.6, 1, suave(0, .02, moldura));
    if (quadro) { const cx = Math.min(x, A - x), cy = Math.min(v, 1 - v); for (const [a, b] of [[.04, .04], [.09, .09], [.04, .5], [.09, .46]]) if (Math.hypot(cx - a, cy - b) < .011) { t = .18; h += .5; } }
    s.r = t; s.g = t * (.9 + g * .06); s.b = t * .8; s.h = h + veio * .5; s.ro = .7 + g * .25;
  }],
  modulo: [6, (u, v, s) => {   // face inteira: módulo de carga da estação espacial
    const g = am(RF, u, v), q = am(RB, u, v), m = am(RM, u, v), b = borda(u, v, 2.5, 2.6), c = borda(clamp((u - .13) / .74, 0, 1), clamp((v - .16) / .68, 0, 1), 1.85, 1.77);
    let t = .8 + (q - .5) * .16 + (g - .5) * .05, h = suave(0, .06, b); const canto = Math.min(u, 1 - u) < .13 && Math.min(v, 1 - v) < .13;
    if (c > 0) { h -= suave(0, .05, c) * .6; t = t * .86 * mix(.5, 1, suave(0, .035, c)); if (v > .56 && v < .76 && u > .2 && u < .8 && Math.floor(v * 60) % 2) { h -= .3; t *= .55; } }
    if (canto) { t = .3 + g * .08; h += .4; }
    t -= suave(.7, .8, m) * .08; t *= mix(.4, 1, suave(0, .03, b)); cinza(s, t);
    if (v > .2 && v < .27 && u > .2 && u < .8) cinza(s, (u * 14 + v * 4) % 1 < .5 ? .12 : .85);
    s.h = h; s.ro = .36 + q * .2 + g * .08; if (u > .22 && u < .78 && Math.abs(v - .44) < .014) { s.e = 1; cinza(s, 1); }
  }],
  maleta: [6, (u, v, s) => {   // face inteira (2,5 × 1,1 m): caixa de equipamento
    const g = am(RF, u, v), q = am(RB, u, v), m = am(RM, u, v), x = u * 2.27, b = Math.min(x, 2.27 - x, v, 1 - v);
    let t = .78 + (q - .5) * .2 + (g - .5) * .07, h = suave(0, .05, b);
    if (b > .12) { const r = suave(.2, .3, Math.abs((x * 3) % 1 - .5)); h += r * .5; t *= .8 + r * .12; }
    if (Math.abs(v - .66) < .014) { t *= .25; h -= .6; }
    for (const f of [.45, 1.82]) if (Math.abs(x - f) < .09 && Math.abs(v - .66) < .11) { t = .34 + g * .1; h = 1.5; }
    if (Math.abs(x - 1.135) < .3 && Math.abs(v - .4) < .09) { t = .22; h = .1; }
    if (Math.min(x, 2.27 - x) < .13 && Math.min(v, 1 - v) < .13) { t = .28 + g * .08; h = 1.3; }
    t -= suave(.7, .8, m) * .1; cinza(s, t * mix(.45, 1, suave(0, .03, b))); s.h = h; s.ro = .5 + q * .2 + g * .1;
  }],
  // detalhe do piso (multiplica o desenho grande do chão; média perto de .5)
  'd-concreto': [4, (u, v, s) => { const g = am(RF, u, v), m = am(RM, u, v), q = am(RB, u, v), r = (1 - suave(0, .006, Math.abs(q - .47))) * suave(.5, .62, am(RB, v + .4, u)), p = suave(.74, .78, am(RF, v, u)); cinza(s, .7 + (g - .5) * .3 + (m - .5) * .2 - r * .05 - p * .14); s.h = g * .35 + m * .3 - r * .25 - p * .5; s.ro = .68 + g * .2 + q * .1; }],
  'd-pedra': [6, (u, v, s) => { const g = am(RF, u, v), m = am(RM, u, v), q = am(RB, u, v), r = 1 - suave(0, .01, Math.abs(q - .52)); cinza(s, .7 + (g - .5) * .32 + (m - .5) * .36 - r * .14); s.h = g * .5 + m * .9 - r * .6; s.ro = .66 + g * .25; }],
  'd-areia': [4, (u, v, s) => { const g = am(RF, u, v), m = am(RM, u, v), o = Math.sin((v * 12 + am(RB, u, v) * 3.4) * Math.PI * 2) * .5 + .5, d = am(RF, v * 2, u * 2); cinza(s, .7 + (g - .5) * .3 + (o - .5) * .1 + (d - .5) * .18); s.r *= 1.02; s.b *= .97; s.h = o * .9 + g * .6 + m * .3; s.ro = .95; }],
  'd-grama': [7, (u, v, s) => { const a = am(RF, u + v * .3, v * .35), b = am(RF, u * 1 - v * .35, v * .3 + .5), g = Math.max(a, b), q = am(RB, u, v), m = am(RM, u, v), t = .62 + (g - .58) * 1.2 + (m - .5) * .4; s.r = t * (.9 + q * .3); s.g = t * 1.04; s.b = t * .85; s.h = g * 2 + m * .8; s.ro = .9; }],
  'd-neve': [3, (u, v, s) => { const g = am(RF, u, v), m = am(RM, u, v), q = am(RB, u, v); cinza(s, .73 + (g - .5) * .1 + (q - .5) * .12); s.b *= 1.03; s.h = q * 2.6 + m * .8 + g * .25; s.ro = .5 + g * .4; }],
  'd-basalto': [8, (u, v, s) => { const g = am(RF, u, v), m = am(RM, u, v), q = am(RB, u, v), r = 1 - suave(0, .03, Math.abs(m - .5)); cinza(s, .7 + (g - .5) * .4 + (q - .5) * .4 - r * .2); s.h = g * .7 + m * .9 - r * .5; s.ro = .55 + g * .35; }],
  'd-nave': [2, (u, v, s) => { const g = am(RF, u, v), q = am(RB, u, v), m = am(RF, u * .12, v * 2); cinza(s, .72 + (q - .5) * .16 + (g - .5) * .08 + (m - .5) * .08); s.h = g * .2 + m * .25; s.ro = .34 + suave(.4, .62, q) * .3 + g * .08; }],
  'd-neon': [2, (u, v, s) => { const g = am(RF, u, v), q = am(RB, u, v), m = am(RM, u, v); cinza(s, .72 + (q - .5) * .24 + (g - .5) * .08); s.h = g * .25 + m * .2; s.ro = .14 + suave(.4, .62, q) * .5; }],
  // objetos
  arma: [1.6, (u, v, s) => { const g = am(RF, u, v), q = am(RB, u, v), m = am(RF, u * .1, v * 2), r = suave(.7, .78, m) * suave(.45, .6, q); cinza(s, .8 + (q - .5) * .2 + r * .25); s.h = g * .5 - r * .3; s.ro = .6 + (q - .5) * .5 + (g - .5) * .2 - r * .15; }],
  polimero: [5, (u, v, s) => { const g = am(RF, u, v), f = am(RF, v * 2, u * 2), q = am(RB, u, v); cinza(s, .82 + (g - .5) * .14 + (q - .5) * .12); s.h = f * .8 + g * .6; s.ro = .8 + (q - .5) * .25; }],
  madeira: [2.4, (u, v, s) => { const w = am(RB, u * .6, v * 2), o = Math.sin((v * 9 + w * 5) * Math.PI * 2) * .5 + .5, g = am(RF, u * .15, v * 3), t = .5 + o * .28 + (g - .5) * .4; s.r = t * 1.08; s.g = t * .84; s.b = t * .6; s.h = o * .3 + g * .5; s.ro = .36 + g * .3; }],
  tecido: [5, (u, v, s) => { const a = Math.sin(u * Math.PI * 128), b = Math.sin(v * Math.PI * 128), q = am(RB, u, v), g = am(RF, u, v), m = am(RM, u, v); cinza(s, .74 + (a * b) * .06 + (q - .5) * .3 + (g - .5) * .16); s.h = (a + b) * .22 + q * 3 + m * .7; s.ro = .94; }],
  folha: [9, (u, v, s) => { const g = am(RF, u, v), m = am(RM, u, v), q = am(RB, u, v), t = .5 + (g - .5) * .9 + (m - .5) * .7; s.r = t * (.9 + q * .3); s.g = t * 1.05; s.b = t * .8; s.h = g * 2.4 + m * 2; s.ro = .8; }],
  onda: [5, (u, v, s) => { const q = am(RB, u, v), m = am(RM, u, v); cinza(s, .8 + (q - .5) * .3); s.h = q * 3 + m * 1; s.ro = .12; }],
};
const feitos = {};
function textura(nome) {
  if (!feitos[nome]) {
    feitos[nome] = gera(ESTILOS[nome][1], ESTILOS[nome][0]);
    for (const k in feitos[nome]) if (feitos[nome][k]) feitos[nome][k].isShared = true;
  }
  return feitos[nome];
}
/* Material com relevo e reflexo (alta) ou simples (celular). o: tex, color, rough, metal, env, vertexColors, emissive… */
function material(o) {
  const t = o.tex ? textura(o.tex) : {}, p = { map: t.map || null, color: o.color == null ? 0xffffff : o.color, vertexColors: !!o.vertexColors, side: o.side || T3.FrontSide };
  if (o.emissive) { p.emissive = o.emissive; p.emissiveMap = t.emissiveMap || null; p.emissiveIntensity = o.brilho || 1; }
  if (o.transparent) { p.transparent = true; p.opacity = o.opacity; }
  if (!alta && !o.fisico) return new T3.MeshLambertMaterial(p);
  if (alta) { p.normalMap = t.normalMap || null; p.roughnessMap = t.roughnessMap || null; if (o.relevo) p.normalScale = new T3.Vector2(o.relevo, o.relevo); }
  p.roughness = o.rough == null ? 1 : o.rough; p.metalness = o.metal || 0; p.envMapIntensity = o.env == null ? .6 : o.env;
  return new T3.MeshStandardMaterial(p);
}
/* Piso: desenho grande do mapa + detalhe fino repetido, com relevo */
function pisoDetalhado(mat, tex, rep) {
  const t = textura(tex);
  mat.onBeforeCompile = sh => {
    sh.uniforms.detMap = { value: t.map }; sh.uniforms.detNor = { value: t.normalMap || null }; sh.uniforms.detAsp = { value: t.roughnessMap || null };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDet;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvDet = position.xy * ${rep.toFixed(4)};`);
    let f = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vDet; uniform sampler2D detMap, detNor, detAsp;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n vec3 dA = texture2D(detMap, vDet).rgb, dB = texture2D(detMap, vDet.yx * .37 + .3).rgb; diffuseColor.rgb *= mix(vec3(1.), dA * 1.42, .85) * mix(vec3(1.), dB * 1.42, .55);');
    if (alta) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= mix(texture2D(detAsp, vDet).g, texture2D(detAsp, vDet.yx * .23).g, .5);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n vec3 dn = texture2D(detNor, vDet).xyz * 2. - 1.; vec3 dm = texture2D(detNor, vDet.yx * .37 + .3).xyz * 2. - 1.; dn.xy += dm.yx * .6; normal = normalize((viewMatrix * vec4(dn.x, dn.z, -dn.y, 0.)).xyz);');
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'piso' + rep;
  return mat;
}

/* ---------- Junta várias peças numa malha só por material ---------- */
const m4 = new T3.Matrix4(), qt = new T3.Quaternion(), eu = new T3.Euler(), v1 = new T3.Vector3(), v2 = new T3.Vector3(), n3 = new T3.Matrix3();
class Pecas {
  constructor(uv = 4) { this.l = new Map(); this.uv = uv; }
  /* geo é consumida. cor (opcional) vira cor de vértice; topo/pe escurecem para simular oclusão */
  add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, cor = null) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    eu.set(rx, ry, rz); qt.setFromEuler(eu); m4.compose(v1.set(x, y, z), qt, v2.set(sx, sy, sz)); g.applyMatrix4(m4);
    if (!this.l.has(mat)) this.l.set(mat, []);
    this.l.get(mat).push([g, cor ? new T3.Color(cor) : null]);
    if (g !== geo) geo.dispose();
    return this;
  }
  grupo(alvo) {
    const G = alvo || new T3.Group();
    for (const [mat, lista] of this.l) {
      let n = 0; for (const [g] of lista) n += g.attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = mat.vertexColors ? new Float32Array(n * 3) : null; let o = 0;
      for (const [g, cor] of lista) {
        const p = g.attributes.position, nn = g.attributes.normal; P.set(p.array, o * 3); N.set(nn.array, o * 3);
        for (let i = 0; i < p.count; i += 3) {
          // projeção de textura pela face (a mesma para o triângulo todo)
          const ax = Math.abs(nn.getX(i) + nn.getX(i + 1) + nn.getX(i + 2)), ay = Math.abs(nn.getY(i) + nn.getY(i + 1) + nn.getY(i + 2)), az = Math.abs(nn.getZ(i) + nn.getZ(i + 1) + nn.getZ(i + 2));
          for (let k = i; k < i + 3; k++) {
            const x = p.getX(k), y = p.getY(k), z = p.getZ(k), j = (o + k) * 2;
            if (ax >= ay && ax >= az) { U[j] = z * this.uv; U[j + 1] = y * this.uv; } else if (ay >= az) { U[j] = z * this.uv; U[j + 1] = x * this.uv; } else { U[j] = x * this.uv; U[j + 1] = y * this.uv; }
          }
        }
        if (C) for (let k = 0; k < p.count; k++) { const j = (o + k) * 3; C[j] = cor ? cor.r : 1; C[j + 1] = cor ? cor.g : 1; C[j + 2] = cor ? cor.b : 1; }
        o += p.count; g.dispose();
      }
      const b = new T3.BufferGeometry(); b.setAttribute('position', new T3.BufferAttribute(P, 3)); b.setAttribute('normal', new T3.BufferAttribute(N, 3)); b.setAttribute('uv', new T3.BufferAttribute(U, 2));
      if (C) b.setAttribute('color', new T3.BufferAttribute(C, 3));
      G.add(new T3.Mesh(b, mat));
    }
    this.l.clear(); return G;
  }
}
/* Perfil visto de lado [frente, altura], com a espessura e quinas chanfradas. A frente aponta para -Z. */
function perfil(pts, larg, ch = .002, furos) {
  const s = new T3.Shape(); pts.forEach((p, i) => { if (!i) s.moveTo(p[0], p[1]); else if (p.length === 4) s.quadraticCurveTo(p[2], p[3], p[0], p[1]); else s.lineTo(p[0], p[1]); });
  (furos || []).forEach(f => { const h = new T3.Path(); f.forEach((p, i) => { if (!i) h.moveTo(p[0], p[1]); else if (p.length === 4) h.quadraticCurveTo(p[2], p[3], p[0], p[1]); else h.lineTo(p[0], p[1]); }); s.holes.push(h); });
  const c = Math.min(ch, larg * .45), g = new T3.ExtrudeGeometry(s, { depth: larg - 2 * c, bevelEnabled: c > 0, bevelThickness: c, bevelSize: c, bevelOffset: -c, bevelSegments: alta ? 2 : 1, curveSegments: alta ? 8 : 4 });
  g.translate(0, 0, -(larg - 2 * c) / 2); g.rotateY(Math.PI / 2); return g;
}
// caixa de cantos arredondados (w = x, h = y, d = z)
function caixa(w, h, d, r = .004) {
  r = Math.min(r, w * .45, h * .45, d * .45); const s = new T3.Shape(), a = d / 2, b = h / 2, q = r * 1.2;
  s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.quadraticCurveTo(a, -b, a, -b + q); s.lineTo(a, b - q); s.quadraticCurveTo(a, b, a - q, b); s.lineTo(-a + q, b); s.quadraticCurveTo(-a, b, -a, b - q); s.lineTo(-a, -b + q); s.quadraticCurveTo(-a, -b, -a + q, -b);
  const g = new T3.ExtrudeGeometry(s, { depth: w - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: alta ? 2 : 1, curveSegments: alta ? 3 : 1 });
  g.translate(0, 0, -(w - 2 * r) / 2); g.rotateY(Math.PI / 2); return g;
}
// torneado ao longo do cano: [[frente, raio], …]
function torno(pts, seg = alta ? 20 : 10) {
  const g = new T3.LatheGeometry(pts.map(p => new T3.Vector2(Math.max(p[1], .00001), p[0])), seg); g.rotateX(-Math.PI / 2); return g;
}
// tubo de pontas redondas entre dois pontos
function membro(a, b, r0, r1 = r0, seg = alta ? 12 : 7) {
  const A = new T3.Vector3(...a), B = new T3.Vector3(...b), L = A.distanceTo(B), p = [], n = alta ? 4 : 2;
  for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + i / n * Math.PI / 2; p.push(new T3.Vector2(Math.max(.00001, Math.cos(t) * r0), Math.sin(t) * r0)); }
  for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2; p.push(new T3.Vector2(Math.max(.00001, Math.cos(t) * r1), L + Math.sin(t) * r1)); }
  const g = new T3.LatheGeometry(p, seg); g.applyMatrix4(new T3.Matrix4().makeRotationFromQuaternion(new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 1, 0), B.clone().sub(A).normalize()))); g.translate(A.x, A.y, A.z); return g;
}

/* ---------- Blocos do mapa: só faces visíveis, textura contínua e oclusão nos cantos ---------- */
function blocos({ W, H, CELL, h, celulas, cor, face, ladrilho = 2.5, topo = true }) {
  const P = [], N = [], U = [], C = [], I = []; const alt = (x, z) => (x < 0 || z < 0 || x >= W || z >= H) ? 0 : h[z * W + x];
  const quad = (v, n, uv, ao, c) => { const b = P.length / 3; for (let k = 0; k < 4; k++) { P.push(...v[k]); N.push(...n); U.push(...uv[k]); C.push(c.r * ao[k], c.g * ao[k], c.b * ao[k]); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (const i of celulas) {
    const cx = i % W, cz = (i / W) | 0, hh = h[i], c = cor(i);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const hn = alt(cx + dx, cz + dz); if (hn >= hh) continue;
      // t = tangente para a direita de quem olha a face
      const tx = dz, tz = -dx, ox = (cx + .5 + dx * .5) * CELL, oz = (cz + .5 + dz * .5) * CELL;
      const qe = alt(cx + dx - tx, cz + dz - tz), qd = alt(cx + dx + tx, cz + dz + tz);
      const cols = [-.5, -.22, .22, .5], lin = [hn]; for (const y of [.35, 1.2]) if (hn + y < hh - .1) lin.push(hn + y); lin.push(hh);
      const ao = (s, y) => { let a = .46 + .54 * suave(-.1, 1.3, y - hn); if (s === -.5 && qe > y + .02) a *= .58; if (s === .5 && qd > y + .02) a *= .58; if (Math.abs(s) < .3) { if (s < 0 && qe > y + .02) a *= .94; if (s > 0 && qd > y + .02) a *= .94; } return a; };
      const larg = (cx * Math.abs(tx) + cz * Math.abs(tz)) * CELL, sin = tx + tz;
      for (let a = 0; a < 3; a++) for (let b = 0; b + 1 < lin.length; b++) {
        const s = [[cols[a], lin[b]], [cols[a + 1], lin[b]], [cols[a + 1], lin[b + 1]], [cols[a], lin[b + 1]]];
        quad(s.map(([k, y]) => [ox + tx * k * CELL, y, oz + tz * k * CELL]), [dx, 0, dz],
          s.map(([k, y]) => face ? [k + .5, (y - hn) / (hh - hn)] : [(larg * sin + (k + .5 * sin) * CELL) / ladrilho, y / ladrilho]), s.map(([k, y]) => ao(k, y)), c);
      }
    }
    if (topo) {
      const x0 = cx * CELL, z0 = cz * CELL, s = [[0, 1], [1, 1], [1, 0], [0, 0]];
      const oc = (a, b) => { const x = a ? 1 : -1, z = b ? 1 : -1; let n = 0; if (alt(cx + x, cz) > hh + .1) n++; if (alt(cx, cz + z) > hh + .1) n++; if (alt(cx + x, cz + z) > hh + .1) n++; return [1, .72, .58, .5][n]; };
      quad(s.map(([a, b]) => [x0 + a * CELL, hh, z0 + b * CELL]), [0, 1, 0], s.map(([a, b]) => face ? [a, 1 - b] : [(x0 + a * CELL) / ladrilho, -(z0 + b * CELL) / ladrilho]), s.map(([a, b]) => oc(a, b)), c);
    }
  }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.setIndex(I);
  return g;
}

/* ---------- Céu ---------- */
function materialCeu(T, chao) {
  const c = v => new T3.Color(v), nuv = T.nuvens || T.sky[1];
  return new T3.ShaderMaterial({
    side: T3.BackSide, depthWrite: false, fog: false,
    uniforms: { c0: { value: c(T.sky[0]) }, c1: { value: c(T.sky[1]) }, c2: { value: c(T.sky[2]) }, sc: { value: c(T.sun.c) }, nc: { value: c(nuv) }, sd: { value: new T3.Vector3(...T.sun.d).normalize() }, t: { value: 0 },
      sol: { value: T.lua || T.estrelas ? 0 : 1 }, op: { value: T.nuvens ? .92 : .4 }, ch: { value: c(chao || T.sky[2]) }, temCh: { value: chao ? 1 : 0 }, ganho: { value: chao && (T.lua || T.estrelas) ? (T.aurora ? 1.5 : 4.5) : 1 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 c0,c1,c2,sc,nc,sd,ch; uniform float t,sol,op,temCh,ganho;
      float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < ${alta ? 6 : 4}; i++){ s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return s; }
      void main(){
        vec3 v = normalize(d); float h = v.y, s = max(dot(v, sd), 0.);
        vec3 col = mix(c2, c1, smoothstep(0., .3, h)); col = mix(col, c0, smoothstep(.18, .85, h));
        col += sc * (pow(s, 6.) * .16 + pow(s, 48.) * .3) * mix(.35, 1., sol);
        col += sc * smoothstep(.9992, .9997, s) * 14. * sol;
        if (h > .01){
          vec2 p = v.xz / (h + .16) * 1.15 + vec2(t * .006, t * .003); float n = fb(p + fb(p * .7) * .6), m = fb(p + sd.xz * .22 + fb(p * .7) * .6);
          float de = smoothstep(.5, .86, n) * smoothstep(.01, .16, h) * op, lz = clamp(.62 + (n - m) * 3.2, 0., 1.);
          vec3 nu = mix(nc * mix(c1, vec3(.55), .55), nc * 1.18, lz) + sc * pow(s, 10.) * .5 * (1. - de) * sol; col = mix(col, nu, de);
        }
        col = mix(col, vec3(dot(col, vec3(.3, .55, .15))), temCh * .6) * ganho; col = mix(col, ch, temCh * smoothstep(.02, -.1, h));
        col += (hs(gl_FragCoord.xy) - .5) / 200.;
        gl_FragColor = vec4(max(col, 0.), 1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`,
  });
}
// reflexo do céu para metal, vidro e gelo
function ambiente(renderer, T) {
  const s = new T3.Scene(), chao = new T3.Color(T.floor.a).multiplyScalar(.42), m = materialCeu(T, chao); s.add(new T3.Mesh(new T3.SphereGeometry(10, 32, 20), m));
  if (T.neon) T.neon.forEach((c, i) => { const p = new T3.Mesh(new T3.BoxGeometry(3, .5, .5), new T3.MeshBasicMaterial({ color: new T3.Color(c).multiplyScalar(5) })); const a = i / T.neon.length * 6.28; p.position.set(Math.cos(a) * 7, 1.5, Math.sin(a) * 7); p.rotation.y = -a + Math.PI / 2; s.add(p); });
  const g = new T3.PMREMGenerator(renderer), tm = renderer.toneMapping; renderer.toneMapping = T3.NoToneMapping;
  const rt = g.fromScene(s, .02); renderer.toneMapping = tm; g.dispose(); s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return rt;
}

/* ---------- Pós-processamento: HDR, bloom, tom de filme e vinheta ---------- */
class Pos {
  constructor(r) {
    this.r = r; this.cam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.cena = new T3.Scene();
    this.q = new T3.Mesh(new T3.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.cena.add(this.q);
    const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', M = (uniforms, fs, extra) => new T3.ShaderMaterial(Object.assign({ uniforms, vertexShader: vs, fragmentShader: 'varying vec2 u; ' + fs, depthTest: false, depthWrite: false, toneMapped: false }, extra));
    this.claro = M({ a: { value: null }, p: { value: new T3.Vector2() } }, 'uniform sampler2D a; uniform vec2 p; vec3 c(vec2 o){ vec3 v = min(texture2D(a, u + o * p).rgb, vec3(12.)); float l = max(v.r, max(v.g, v.b)); return v * smoothstep(.95, 2.1, l) / (1. + l * .25); } void main(){ gl_FragColor = vec4((c(vec2(-1)) + c(vec2(1)) + c(vec2(1,-1)) + c(vec2(-1,1))) * .25, 1.); }');
    this.desce = M({ a: { value: null }, p: { value: new T3.Vector2() } }, 'uniform sampler2D a; uniform vec2 p; void main(){ vec3 s = texture2D(a, u).rgb * 4.; s += texture2D(a, u + p).rgb + texture2D(a, u - p).rgb + texture2D(a, u + vec2(p.x, -p.y)).rgb + texture2D(a, u + vec2(-p.x, p.y)).rgb; gl_FragColor = vec4(s / 8., 1.); }');
    this.sobe = M({ a: { value: null }, p: { value: new T3.Vector2() } }, 'uniform sampler2D a; uniform vec2 p; void main(){ vec3 s = vec3(0.); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture2D(a, u + vec2(i, j) * p).rgb * (i == 0 ? 2. : 1.) * (j == 0 ? 2. : 1.); gl_FragColor = vec4(s / 16. * .85, 1.); }', { blending: T3.AdditiveBlending, transparent: true });
    this.fim = M({ a: { value: null }, b: { value: null }, e: { value: EXPO }, dor: { value: 0 } }, `uniform sampler2D a, b; uniform float e, dor;
      vec3 rrt(vec3 v){ return (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .432951) + .238081); }
      void main(){
        vec2 q = u - .5; float r = dot(q, q); vec3 c = texture2D(a, u).rgb; vec2 ab = q * r * .003; c.r = texture2D(a, u - ab).r; c.b = texture2D(a, u + ab).b;
        c += texture2D(b, u).rgb * .55; c *= e / .6;
        c = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777) * c; c = rrt(c); c = mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602) * c; c = clamp(c, 0., 1.);
        float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.12 - dor * .7);
        c *= 1. - smoothstep(.12, .62, r) * .42;
        c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
        gl_FragColor = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., 1.);
      }`);
    this.mips = [];
  }
  tamanho(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.solta();
    const o = { type: T3.HalfFloatType, format: T3.RGBAFormat, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter };
    this.rt = new T3.WebGLMultisampleRenderTarget(w, h, o); this.rt.samples = 4;
    for (let i = 0, a = w, b = h; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(new T3.WebGLRenderTarget(a, b, Object.assign({ depthBuffer: false }, o))); }
  }
  solta() { if (this.rt) this.rt.dispose(); this.mips.forEach(m => m.dispose()); this.mips = []; this.rt = null; }
  passa(mat, tex, alvo, k = 1) { mat.uniforms.a.value = tex.texture; if (mat.uniforms.p) mat.uniforms.p.value.set(k / tex.width, k / tex.height); this.q.material = mat; this.r.setRenderTarget(alvo); this.r.render(this.cena, this.cam); }
  aplica(dor) {
    const m = this.mips; this.passa(this.claro, this.rt, m[0]);
    for (let i = 1; i < m.length; i++) this.passa(this.desce, m[i - 1], m[i]);
    for (let i = m.length - 1; i > 0; i--) this.passa(this.sobe, m[i], m[i - 1]);
    this.fim.uniforms.b.value = m[0].texture; this.fim.uniforms.dor.value = dor; this.passa(this.fim, this.rt, null);
  }
}

/* ---------- Texturas de efeito ---------- */
function telaTex(n, fn) { const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.isShared = true; return t; }
const bola = (x, a, b, r, cor, al) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(${cor},${al})`); g.addColorStop(1, `rgba(${cor},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, 2 * r, 2 * r); };
const FX = {
  fumaca: telaTex(128, (x, n) => { for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 34, l = 200 + Math.random() * 55 | 0; bola(x, n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r, 12 + Math.random() * 16, `${l},${l},${l}`, .27); } }),
  clarao: telaTex(256, (x, n) => {
    x.translate(n / 2, n / 2); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28 + Math.random() * .4, L = 50 + Math.random() * 72, w = 6 + Math.random() * 9; x.save(); x.rotate(a); const g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,225,160,.95)'); g.addColorStop(.4, 'rgba(255,150,50,.55)'); g.addColorStop(1, 'rgba(255,80,10,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -w); x.quadraticCurveTo(L * .4, -w * .7, L, 0); x.quadraticCurveTo(L * .4, w * .7, 0, w); x.fill(); x.restore(); }
    bola(x, 0, 0, 70, '255,190,90', .8); bola(x, 0, 0, 34, '255,250,225', 1);
  }),
  chama: telaTex(128, (x, n) => { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const t = i / 26; bola(x, n / 2 + (Math.random() - .5) * 34 * (1 - t), n * .86 - t * n * .7, (1 - t) * 26 + 5, t < .4 ? '255,220,120' : '255,110,30', .24); } }),
  furo: telaTex(64, (x, n) => { bola(x, 32, 32, 30, '20,18,16', .55); bola(x, 32, 32, 12, '0,0,0', 1); bola(x, 32, 32, 9, '0,0,0', 1); x.strokeStyle = 'rgba(15,13,12,.5)'; x.lineWidth = 1.2; for (let i = 0; i < 7; i++) { const a = Math.random() * 6.28, r = 12 + Math.random() * 13; x.beginPath(); x.moveTo(32 + Math.cos(a) * 6, 32 + Math.sin(a) * 6); x.lineTo(32 + Math.cos(a + .2) * r, 32 + Math.sin(a + .2) * r); x.stroke(); } }),
  capim: telaTex(128, (x, n) => { for (let i = 0; i < 34; i++) { const a = 14 + Math.random() * 100, h = 40 + Math.random() * 78, d = (Math.random() - .5) * 46, w = 2.5 + Math.random() * 3, l = 120 + Math.random() * 110 | 0; const g = x.createLinearGradient(0, n, 0, n - h); g.addColorStop(0, `rgb(${l * .4 | 0},${l * .5 | 0},${l * .3 | 0})`); g.addColorStop(1, `rgb(${l * .95 | 0},${l},${l * .6 | 0})`); x.fillStyle = g; x.beginPath(); x.moveTo(a - w, n); x.quadraticCurveTo(a, n - h * .6, a + d, n - h); x.quadraticCurveTo(a + w, n - h * .5, a + w, n); x.fill(); } }),
};

/* ---------- Natureza ---------- */
function deforma(g, fn) { const p = g.attributes.position, v = new T3.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v, i); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
function montanha(neve) {
  const seg = alta ? 48 : 24, lin = alta ? 22 : 11, g = new T3.PlaneGeometry(1, 1, seg, lin), C = [], o = Math.random();
  deforma(g, v => {
    const a = (v.x + .5) * Math.PI * 2, t = v.y + .5, u = (v.x + .5) + o, r = 1 - Math.abs(am(RB, u, t * .35) - .5) * 2, m = am(RM, u, t * .5);
    const raio = Math.pow(1 - t, 1.15) * (.72 + r * .5) + (m - .5) * .12 * (1 - t), y = t * (.86 + r * .14) - .5 + (m - .5) * .07 * (1 - t);
    v.set(Math.cos(a) * raio, y, -Math.sin(a) * raio); const n = neve ? suave(.42, .6, t + (m - .5) * .3) : 0, s = .62 + r * .42; C.push(mix(s, 1.35, n), mix(s, 1.35, n), mix(s, 1.35, n));
  });
  g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); return g;
}
function copa(tipo) {
  let g; const C = [];
  if (tipo === 'folha') {   // folha de palmeira: tira curva com as bordas caídas
    g = new T3.PlaneGeometry(1, 1, 8, 2); g.rotateX(-Math.PI / 2);
    deforma(g, v => { const t = v.x + .5, w = Math.sin(Math.min(1, t * 1.15 + .12) * Math.PI) * .9 + .06, b = Math.abs(v.z) * 2; v.z *= w; v.y = -t * t * 1.5 + .35 - b * .35 * w; });
  } else {
    g = tipo === 'cone' ? new T3.ConeGeometry(1, 1, alta ? 18 : 9, alta ? 6 : 2) : new T3.IcosahedronGeometry(1, alta ? 4 : 2);
    const d = new Map(); deforma(g, v => { const k = v.toArray().map(q => q.toFixed(3)).join(); let f = d.get(k); if (f == null) { f = am(RM, Math.atan2(v.z, v.x) / 6.283 + 1, v.y * .3 + 1) * .7 + am(RF, Math.atan2(v.z, v.x) / 6.283 + 1, v.y * .3 + 1) * .3; d.set(k, f); } const e = tipo === 'cone' ? .66 + f * .68 : .6 + f * .8; v.x *= e; v.z *= e; if (tipo !== 'cone') v.y *= e; else v.y -= (1 - f) * .12 * Math.hypot(v.x, v.z); });
  }
  const p = g.attributes.position; g.computeBoundingBox(); const b = g.boundingBox; for (let i = 0; i < p.count; i++) { const s = tipo === 'folha' ? 1 : .5 + .62 * (p.getY(i) - b.min.y) / (b.max.y - b.min.y); C.push(s, s, s); }
  g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); return g;
}

const api = { alta, aniso: 4, natural, suave, textura, material, pisoDetalhado, Pecas, perfil, caixa, torno, membro, blocos, materialCeu, ambiente, Pos, FX, montanha, copa, EXPO, ESTILOS };
return api;
};
