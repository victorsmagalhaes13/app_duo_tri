/* Miolim — visual dos mundos abertos em 3D (three.js r128). Só aparência: nada aqui muda regra de jogo.
   Uso: const V = Salao.visual3d(THREE, renderer, {leve: toque, pal, chao, sat, raio}) ANTES de criar qualquer material;
        V.monta(cena, cam, sol, hemi); V.luz({dir, dia, tarde, foco}) a cada quadro; V.tamanho(l, a) no resize; V.desenha(dt).
   As cores do jogo continuam em sRGB: os shaders convertem para linear, e a imagem final passa por ACES.
   Com mouse: MeshLambertMaterial vira material físico com relevo, reflexo do céu, HDR, brilho e raios de sol.
   No toque (leve): fica o material simples, com o mesmo céu, água, vegetação e cor de filme. */
(function(){
'use strict';
Salao.visual3d = function(T, renderer, op){
  op = Object.assign({leve: false, sat: 1.12, contraste: 1.06, raio: 60, chao: '#4a5a3a', brilho: 1}, op);
  const gl2 = renderer.capabilities.isWebGL2, gl = renderer.getContext(), hdr = !op.leve && gl2 && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const leve = op.leve, PI = Math.PI, TAU = PI * 2, lim = (v, a, b) => v < a ? a : v > b ? b : v, mist = (a, b, k) => a + (b - a) * k;
  const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let sm = 11; const R = () => (sm = sm * 16807 % 2147483647) / 2147483647, RR = (a, b) => a + (b - a) * R();
  const C = c => new T.Color(c);
  const U = {t: {value: 0}, dia: {value: 1}, ruido: {value: null}, alto: {value: C('#2f7fd8')}, baixo: {value: C('#bfe0f4')}, sol: {value: new T.Vector3(0, 1, 0)}, corSol: {value: C('#fff')}, noite: {value: 0}, nuvem: {value: C('#fff')}, nubla: {value: op.nubla == null ? .5 : op.nubla}, chao: {value: C(op.chao)}, amb: {value: 0}, nevoa: {value: new T.Vector2(100, 1000)}};

  /* ---------- trechos de shader: cor linear, brilho extra e neblina antes do tom de filme ---------- */
  const K = T.ShaderChunk;
  K.color_fragment += '\ndiffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.)), vec3(2.2));\n#ifdef BRILHO\ndiffuseColor.rgb *= float(BRILHO);\n#endif';
  K.emissivemap_fragment += '\ntotalEmissiveRadiance = pow(max(totalEmissiveRadiance, vec3(0.)), vec3(2.2)) * 2.2;';
  K.tonemapping_fragment = K.fog_fragment.replace('fogColor,', 'pow(fogColor, vec3(2.2)),') + '\n' + K.tonemapping_fragment; K.fog_fragment = '';
  const brilha = (m, k) => { m.defines = Object.assign(m.defines || {}, {BRILHO: k.toFixed(2)}); return m; };

  /* ---------- ruído que se repete sem emenda: manchas, médio, fino e veios ---------- */
  const N = 256;
  function campo(per, oit){
    const f = new Float32Array(N * N); let amp = .5, soma = 0;
    for (let o = 0; o < oit && per <= N; o++, per *= 2, amp *= .5){
      const g = new Float32Array(per * per); for (let i = 0; i < g.length; i++) g[i] = R(); soma += amp;
      for (let y = 0; y < N; y++){ const v = y / N * per, a = v | 0, tv = v - a, ty = tv * tv * (3 - 2 * tv), l0 = a * per, l1 = (a + 1) % per * per;
        for (let x = 0; x < N; x++){ const u = x / N * per, b = u | 0, tu = u - b, tx = tu * tu * (3 - 2 * tu), c = (b + 1) % per, s = g[l0 + b] + (g[l0 + c] - g[l0 + b]) * tx, q = g[l1 + b] + (g[l1 + c] - g[l1 + b]) * tx; f[y * N + x] += (s + (q - s) * ty) * amp; } }
    }
    let mi = 9, ma = -9; for (const v of f){ if (v < mi) mi = v; if (v > ma) ma = v; } for (let i = 0; i < f.length; i++) f[i] = (f[i] - mi) / (ma - mi); return f;
  }
  { const a = campo(4, 6), b = campo(16, 4), c = campo(28, 3), d = campo(6, 4), px = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++){ px[i * 4] = a[i] * 255; px[i * 4 + 1] = b[i] * 255; px[i * 4 + 2] = c[i] * 255; px[i * 4 + 3] = d[i] * 255; }
    const t = new T.DataTexture(px, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = leve ? 1 : 4; t.needsUpdate = true; U.ruido.value = t; }

  /* ---------- material com detalhe ---------- */
  const GLSL = `
varying vec3 vOb; varying vec3 vOn; varying float vBr; uniform sampler2D uRd; uniform float uDia; float rugo = 0.; vec3 gN; vec2 gT;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec4 triP(vec3 o, float e){ vec3 a = abs(normalize(vOn)); return mix(texture2D(uRd, (a.x > a.z ? o.zy : o.xy) * e), texture2D(uRd, o.xz * e), smoothstep(.45, .8, a.y)); }
vec4 tri(float e){ return triP(vOb, e); }
`;
  /* altura do relevo em cada tipo; medida em três pontos vizinhos, para a luz não sair quadriculada */
  const ALT = {
    liso: 'return triP(o, 1.7).b * .3;', pele: 'return triP(o, 3.1).b * .14;',
    chao: 'vec4 b = triP(o, .043), d = triP(o, .29); float ra = smoothstep(.05, .0, abs(b.a - .5)); vec2 g = vec2(texture2D(uRd, o.xz * vec2(2.3, .9)).b, texture2D(uRd, o.zx * vec2(1.9, .8) + .4).b); return mix(d.g * 1.5 + b.g * 2.4 - ra * .8, max(g.x, g.y) * .5 + b.g * .8, gVe);',
    obra: S2(),
    rua: 'return (triP(o, 1.3).b * .3 + triP(o, .21).g * .5) * (1. - gVe);',
    madeira: 'vec3 an = abs(normalize(vOn)); float t = (an.y > .6 ? o.x : o.y) / .3, l = an.x > an.z || an.y > .6 ? o.z : o.x, f = fract(t); return (smoothstep(0., .14, min(f, 1. - f)) * .5 + texture2D(uRd, vec2(l * .16 + h21(vec2(floor(t), 7.)), t * .45)).g * .3) * gPt;',
    escama: 'vec3 an = abs(normalize(vOn)); vec2 q = (an.x > an.y ? o.zy : o.zx) * vec2(4.6, 5.6); float l = floor(q.y); vec2 f = vec2(fract(q.x + .5 * mod(l, 2.)) - .5, fract(q.y)); return smoothstep(.72, .1, length(vec2(f.x * 1.05, f.y - .1))) * .6 * gPt;',
  };
  function S2(){ return `vec2 q = vec2(dot(o.xz, gT), o.y); float ay = abs(gN.y), g = triP(o, .5).g; if (gTi < .5) return g * .2;
    if (gTi < 1.5){ vec2 e = vec2(ESCX, ESCY); float l = floor(q.y / e.y); vec2 f = fract(vec2(q.x / e.x + .5 * mod(l, 2.) + h21(vec2(l, 3.)) * .3, q.y / e.y)); float bo = min(min(f.x, 1. - f.x) * e.x, min(f.y, 1. - f.y) * e.y) + (g - .5) * .07; return (smoothstep(.0, .11, bo) * .9 + g * .5) * gPt; }
    if (gTi < 2.5){ float t = q.x / .34; return (texture2D(uRd, vec2(q.x * 1.6, q.y * .11 + h21(vec2(floor(t), 1.)))).g * .35 + smoothstep(0., .1, min(fract(t), 1. - fract(t))) * .25) * gPt; }
    float s = sqrt(max(1. - gN.y * gN.y, .05)), l = q.y / s / .42, u = q.x / .5 + .5 * mod(floor(l), 2.), fu = abs(fract(u) - .5) * 2.; return ((1. - fract(l)) * .8 + (1. - fu * fu) * .4) * gPt;`; }
  const COR = {
    liso: 'vec4 a = tri(.31), b = tri(1.7); c *= .84 + .16 * a.g + .16 * b.b;',
    pele: 'vec4 b = tri(3.1); c *= .9 + .2 * b.b;',
    chao: `vec4 a = tri(.0071), b = tri(.043), d = tri(.29); float pe = 1. / (1. + length(vViewPosition) * .02), ve = smoothstep(.0, .035, c.g - max(c.r, c.b)), luz = dot(c, vec3(.3, .6, .1));
      c *= mix(.72, 1.3, b.r) * mix(.8, 1.2, a.g);
      c = mix(c, c * vec3(1.4, 1.1, .6), ve * smoothstep(.45, .75, a.r) * .5); c = mix(c, c * vec3(.62, .86, .7), ve * smoothstep(.5, .3, a.a) * .7);
      float gr = texture2D(uRd, vOb.xz * vec2(2.3, .9)).b, g2 = texture2D(uRd, vOb.zx * vec2(1.9, .8) + .4).b; gr = max(gr, g2); gVe = ve;
      c *= mix(1., .5 + gr * .85, ve * mix(.25, .8, pe));
      float ra = smoothstep(.05, .0, abs(b.a - .5)) * (1. - ve); c *= 1. - ra * .38 * step(luz, .75); c *= mix(1., .62 + d.g * .8, (1. - ve) * step(luz, .75));
      rugo = -.12 * (1. - ve);`,
    /* a face plana usa a normal da malha; na curva, o ângulo é arredondado: longe da origem a derivada treme */
    obra: `vec3 gn = normalize(cross(dFdx(vOb), dFdy(vOb))); vec2 tg; if (length(fwidth(vOn)) < 2e-5){ gn = normalize(vOn); tg = normalize(vec2(-gn.z, gn.x) + 1e-5); } else { float an = floor(atan(gn.x, -gn.z) * 10.18592 + .5) / 10.18592; tg = vec2(cos(an), sin(an)); } vec2 q = vec2(dot(vOb.xz, tg), vOb.y); vec4 a = tri(.06), b = tri(.5), d = tri(1.9);
      gN = gn; gT = tg; gTi = 0.; gPt = 1.; float mx = max(c.r, max(c.g, c.b)), sa = (mx - min(c.r, min(c.g, c.b))) / max(mx, .001), lj = dot(c, vec3(.3, .6, .1)), ay = abs(gn.y), fw = max(fwidth(q.x), fwidth(q.y));
      c *= .78 + .22 * a.r + .22 * b.g;
      if (ay < .3){
        #ifdef PEDRA
        bool pd = true;
        #elif defined(REBOCO)
        bool pd = lj < .42 && sa < .26;
        #else
        bool pd = sa < .24 || lj < .06 && sa < .5;
        #endif
        if (pd){ vec2 e = vec2(ESCX, ESCY); float l = floor(q.y / e.y); vec2 p = vec2(q.x / e.x + .5 * mod(l, 2.) + h21(vec2(l, 3.)) * .3, q.y / e.y), f = fract(p); float bo = min(min(f.x, 1. - f.x) * e.x, min(f.y, 1. - f.y) * e.y) + (b.g - .5) * .07, id = h21(floor(p)), k = smoothstep(.015, .09, bo), pt = 1. - smoothstep(.12, .5, fw / e.y); c *= mix(1., mix(.42, .74 + id * .44, k), pt); gTi = 1.; gPt = pt; }
        else if (lj > .22 && sa < .6 || lj > .34){ c *= mix(.82, 1.06, smoothstep(.3, .6, a.a)); }
        else { float t = q.x / .34, id = h21(vec2(floor(t), 1.)), f = fract(t), v = texture2D(uRd, vec2(q.x * 1.6, q.y * .11 + id)).g, pt = 1. - smoothstep(.1, .3, fw); c *= mix(1., (.66 + id * .34) * (.62 + v * .66) * smoothstep(0., .07, min(f, 1. - f)), pt); gTi = 2.; gPt = pt; }
      } else if (ay < .97 && gn.y * float(gl_FrontFacing ? 1 : -1) != 0.){ float s = sqrt(max(1. - gn.y * gn.y, .05)), l = q.y / s / .42, li = floor(l), f = fract(l); float u = q.x / .5 + .5 * mod(li, 2.), id = h21(vec2(floor(u), li)), fu = abs(fract(u) - .5) * 2., pt = 1. - smoothstep(.12, .4, fw); c *= mix(1., (.66 + id * .5) * mix(.45, 1., smoothstep(0., .25, f)) * mix(.6, 1., smoothstep(1., .75, fu)), pt); gTi = 3.; gPt = pt; rugo = -.15; }
      else c *= .7 + b.r * .5;`,
    escama: `vec3 an = abs(normalize(vOn)); vec2 q = an.x > an.y ? vOb.zy : vOb.zx; q *= vec2(4.6, 5.6); float l = floor(q.y); vec2 f = vec2(fract(q.x + .5 * mod(l, 2.)) - .5, fract(q.y)); float r = length(vec2(f.x * 1.05, f.y - .1)), k = smoothstep(.72, .3, r); vec4 a = tri(.17), b = tri(1.4); float pt = 1. - smoothstep(.25, .7, max(fwidth(q.x), fwidth(q.y)));
      c *= mix(1., .5 + k * .78, pt) * (.74 + a.r * .55); c = mix(c, c * vec3(1.35, .95, .7), smoothstep(.55, .8, a.a) * .5); gPt = pt; rugo = -.3 * k;`,
    /* tábuas deitadas: cascos, conveses, móveis */
    madeira: 'vec3 an = abs(normalize(vOn)); float t = (an.y > .6 ? vOb.x : vOb.y) / .3, l = an.x > an.z || an.y > .6 ? vOb.z : vOb.x, id = h21(vec2(floor(t), 7.)), f = fract(t), v = texture2D(uRd, vec2(l * .16 + id, t * .45)).g, v2 = texture2D(uRd, vec2(l * .5, t * 1.7 + id)).b, pt = 1. - smoothstep(.12, .4, fwidth(t)), ju = step(.985, fract(l / 3.1 + id * 5.)); c *= mix(1., (.72 + id * .32) * (.66 + v * .5 + v2 * .14) * mix(.35, 1., smoothstep(0., .12, min(f, 1. - f))) * (1. - ju * .4), pt); gPt = pt; rugo = -.12;',
    /* asfalto e calçada: grão, remendos, trincas e poças que refletem o céu */
    rua: 'vec4 a = tri(1.3), b = tri(.031), d = tri(.21); float lz = dot(c, vec3(.3, .6, .1)), es = smoothstep(.16, .06, lz), po = es * smoothstep(.66, .74, b.r) * smoothstep(.3, .6, d.g); c *= (.8 + .34 * a.b) * mix(.74, 1.2, b.g) * (1. - .4 * smoothstep(.035, .0, abs(d.a - .5)) * es); c *= 1. - po * .5; rugo = -.6 * po; gVe = po;',
    fachada: 'vec4 a = tri(.045); c *= (.78 + .36 * a.r) * mix(.55, 1., smoothstep(0., 3.2, vOb.y)) * (.86 + .28 * texture2D(uRd, vec2((vOb.x + vOb.z) * .21, vOb.y * .012)).g);',
    folha: 'c *= .86 + .3 * tri(.4).g;', nada: '',
  };
  function detalha(m, tipo, o){
    o = o || {}; if (leve && tipo !== 'folha') return m;
    m.onBeforeCompile = s => {
      s.uniforms.uRd = U.ruido; s.uniforms.uT = U.t; s.uniforms.uDia = U.dia;
      let v = s.vertexShader, f = s.fragmentShader;
      v = v.replace('#include <common>', '#include <common>\nvarying vec3 vOb; varying vec3 vOn; varying float vBr; attribute float aBr; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb = position; vOn = normal; vBr = aBr;' + (o.vento ? `
{ float fz = uT * 1.5 + position.x * .5 + position.y * .3;
#ifdef USE_INSTANCING
fz += instanceMatrix[3].x * .21 + instanceMatrix[3].z * .17;
#endif
float q = max(0., position.y - ${(o.pe || 0).toFixed(2)}) * ${o.vento.toFixed(3)}; transformed.x += (sin(fz) + .4 * sin(fz * 2.7)) * q; transformed.z += cos(fz * .83) * q * .7; }` : ''));
      f = f.replace('#include <common>', '#include <common>' + (leve ? GLSL : GLSL + (ALT[tipo] ? 'float gVe = 0., gPt = 1., gTi = 0.; float altR(vec3 o){ ' + ALT[tipo] + ' }\n' : 'float gVe = 0., gPt = 1., gTi = 0.;\n'))).replace('#include <map_fragment>', '#include <map_fragment>' + (o.recorte ? '\ndiffuseColor.rgb /= max(diffuseColor.a, .05);' : ''))
        .replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 c = diffuseColor.rgb;\n' + (leve ? '' : COR[tipo]) + '\ndiffuseColor.rgb = max(c, vec3(0.)); }');
      if (!leve){
        f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(clamp(roughnessFactor + rugo, .05, 1.), .2, vBr);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(metalnessFactor, smoothstep(.7, 1.1, vBr));');
        if (tipo === 'folha') f = f.replace('#include <normal_fragment_maps>', 'normal = normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1., 1.05, .7) * .2 * uDia;');
        else if (ALT[tipo]) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 P = -vViewPosition, sx = dFdx(P), sy = dFdy(P), ka = cross(sy, normal), kb = cross(normal, sx); float de = dot(sx, ka), h0 = altR(vOb); vec2 d = vec2(altR(vOb + dFdx(vOb)) - h0, altR(vOb + dFdy(vOb)) - h0) * ${(o.relevo || .06).toFixed(3)} / (1. + length(vViewPosition) * .012);
normal = normalize(abs(de) * normal - sign(de) * (d.x * ka + d.y * kb)); }`);
      }
      else f = f.replace(/\( gl_FrontFacing \)/g, '( true )'); // folha: o verso recebe a mesma luz da frente
      s.vertexShader = v; s.fragmentShader = f;
    };
    const ch = 'v3d' + tipo + JSON.stringify(o) + leve; m.customProgramCacheKey = () => ch; return m;
  }
  const Lambert = T.MeshLambertMaterial, Std = T.MeshStandardMaterial;
  function mat(p, tipo, o){
    p = Object.assign({}, p); const ru = p.roughness, me = p.metalness, ei = p.envMapIntensity; delete p.roughness; delete p.metalness; delete p.envMapIntensity; let m;
    if (leve){ delete p.flatShading; delete p.normalMap; delete p.roughnessMap; delete p.metalnessMap; m = new Lambert(p); } else m = new Std(Object.assign({roughness: ru == null ? .86 : ru, metalness: me || 0, envMapIntensity: ei == null ? 1 : ei}, p));
    if (o && (o.escx || o.pedra)) { m.defines = Object.assign(m.defines || {}, {ESCX: (o.escx || 1.5).toFixed(2), ESCY: (o.escy || .75).toFixed(2)}); if (o.pedra) m.defines.PEDRA = 1; if (o.reboco) m.defines.REBOCO = 1; }
    return detalha(m, tipo || 'liso', o);
  }
  if (!leve) T.MeshLambertMaterial = function(p){ return mat(p, 'liso'); };
  const obra = (pedra, escx, escy, reboco) => mat({vertexColors: true, side: T.DoubleSide, roughness: .9}, 'obra', {pedra: pedra ? 1 : 0, reboco: reboco ? 1 : 0, escx: escx || 1.5, escy: escy || .75, relevo: .07});

  /* ---------- vegetação em cartões recortados ---------- */
  const tela = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tx = c => { const t = new T.CanvasTexture(c); t.anisotropy = leve ? 1 : 4; return t; };
  const cinza = (a, b, k) => { const t = Math.floor(RR(a, b)); return `rgb(${t},${t},${Math.floor(t * (k || .88))})`; };
  /* quatro quadros: 0 folhas, 1 galho de pinheiro, 2 folha de palmeira, 3 liso (tronco) */
  const texFolha = tx(tela(512, 512, g => {
    for (let i = 0; i < 330; i++){ const a = R() * TAU, r = Math.sqrt(R()) * 98, k = 1 - i / 330; g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(R() * TAU); g.fillStyle = cinza(150 - k * 70, 255 - k * 80); g.beginPath(); g.ellipse(0, 0, RR(11, 18), RR(5, 8), 0, 0, TAU); g.fill(); g.restore(); }
    g.save(); g.translate(256, 0); g.strokeStyle = '#8a7a60'; g.lineWidth = 6; g.beginPath(); g.moveTo(4, 128); g.lineTo(246, 132); g.stroke();
    for (let i = 0; i < 420; i++){ const x = RR(8, 244), l = (1 - x / 262) * 92 + 16, s = R() < .5 ? -1 : 1; g.strokeStyle = cinza(120, 250, .92); g.lineWidth = RR(2.4, 4.4); g.beginPath(); g.moveTo(x, 130); g.lineTo(x + RR(14, 34), 130 + s * l * RR(.45, 1)); g.stroke(); } g.restore();
    g.save(); g.translate(0, 256); g.strokeStyle = '#c8c098'; g.lineWidth = 5; g.beginPath(); g.moveTo(2, 128); g.lineTo(252, 128); g.stroke();
    for (let i = 0; i < 74; i++){ const x = 4 + i * 3.3, k = Math.sin(Math.min(1, (i + 7) / 80) * PI) * 98 + 12; for (const s of [-1, 1]){ g.fillStyle = cinza(140, 250, .85); g.beginPath(); g.moveTo(x - 3, 128); g.quadraticCurveTo(x + 12, 128 + s * k * .6, x + 34, 128 + s * k); g.quadraticCurveTo(x + 20, 128 + s * k * .5, x + 5, 128); g.fill(); } } g.restore();
    g.fillStyle = '#fff'; g.fillRect(256, 256, 256, 256); for (let i = 0; i < 700; i++){ g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,240,220'},.12)`; g.fillRect(256 + R() * 256, 256 + R() * 256, 3, RR(14, 60)); }
  }));
  const pFolha = {map: texFolha, alphaTest: .42, side: T.DoubleSide, vertexColors: true, roughness: .92, envMapIntensity: .7};
  const matFolha = mat(pFolha, 'folha', {vento: .012, pe: 1.5, recorte: 1}), sombraFolha = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, map: texFolha, alphaTest: .42});
  class Ramos {
    constructor(){ this.p = []; this.n = []; this.c = []; this.u = []; }
    v(p, n, c, u, w, q){ this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c.r, c.g, c.b); this.u.push((q % 2 + lim(u, .01, .99)) / 2, 1 - ((q >> 1) + lim(w, .01, .99)) / 2); }
    /* cartão de centro o, eixos a e b (meias medidas) */
    carta(o, a, b, cor, q, cen){ const pt = (s, t) => [o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t], nn = p => { const d = [p[0] - cen[0], p[1] - cen[1] + .4, p[2] - cen[2]], l = Math.hypot(...d) || 1; return d.map(v => v / l); };
      const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(k => pt(k[0], k[1])), W = [[0, 1], [1, 1], [1, 0], [0, 0]]; for (const i of [0, 1, 2, 0, 2, 3]) this.v(Q[i], nn(Q[i]), cor, W[i][0], W[i][1], q); return this; }
    tronco(pts, cor, seg){ seg = seg || 7; const k = C(cor); for (let i = 1; i < pts.length; i++) for (let j = 0; j < seg; j++){ const P = (q, a) => { const c = Math.cos(a), s = Math.sin(a); return [[q[0] + c * q[3], q[1], q[2] + s * q[3]], [c, 0, s]]; }, a0 = j / seg * TAU, a1 = (j + 1) / seg * TAU, A = P(pts[i - 1], a0), B = P(pts[i - 1], a1), D = P(pts[i], a0), E = P(pts[i], a1);
      for (const [q, u, w] of [[A, 0, 1], [E, 1, 0], [B, 1, 1], [A, 0, 1], [D, 0, 0], [E, 1, 0]]) this.v(q[0], q[1], k, .1 + (j + u) / seg * .8, .1 + w * .8, 3); } return this; }
    geo(){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); return g; }
  }
  /* o: {tronco, cores: [escuro, claro], alt (centro da copa), r, n, tam} */
  function arvore(tipo, o){
    const m = new Ramos(), A = C(o.cores[0]), B = C(o.cores[1]), n = Math.round((o.n || 44) * (leve ? .6 : 1)), cor = k => A.clone().lerp(B, lim(k, 0, 1)), al = o.alt, r = o.r;
    if (tipo === 'folha'){
      m.tronco([[0, -.6, 0, .42 * r / 2.3], [.05, al * .35, 0, .28 * r / 2.3], [0, al * .8, .05, .16 * r / 2.3], [.1, al, 0, .05]], o.tronco); for (let i = 0; i < 3; i++){ const a = i * 2.1 + .5; m.tronco([[0, al * .55, 0, .11], [Math.cos(a) * r * .55, al * .95, Math.sin(a) * r * .55, .04]], o.tronco, 5); }
      const cen = [0, al - r * .25, 0]; for (let i = 0; i < n; i++){ const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y), k = RR(.55, 1), p = [Math.cos(a) * q * r * k, al + y * r * .82 * k, Math.sin(a) * q * r * k], t = r * (o.tam || .46) * RR(.8, 1.25), g = R() * TAU, e = RR(-.9, .9), cg = Math.cos(g), sg = Math.sin(g);
        m.carta(p, [cg * t, 0, sg * t], [-sg * Math.sin(e) * t, Math.cos(e) * t, cg * Math.sin(e) * t], cor(.35 + y * .4 + (k - .8) * .8 + RR(-.18, .18)), 0, cen); }
    } else if (tipo === 'pinho'){
      m.tronco([[0, -.6, 0, .3], [0, al * .6, 0, .15], [0, al, 0, .03]], o.tronco); const and = o.andares || 7, nn = Math.max(5, Math.round(n / and));
      for (let i = 0; i < and; i++){ const k = i / (and - 1), y = mist(al * .22, al * .95, k), L = mist(r, r * .2, Math.pow(k, .9)); for (let j = 0; j < nn; j++){ const a = j / nn * TAU + i * 1.1 + RR(-.2, .2), c = Math.cos(a), s = Math.sin(a), h = L * RR(.46, .56), q = -.38 + k * .5, w = L * .46;
        m.carta([c * h, y + q * h, s * h], [c * h, q * h, s * h], [-s * w, w * .28, c * w], cor(.25 + k * .55 + RR(-.15, .2)), 1, [0, y - L * .7, 0]); } }
      m.carta([0, al, 0], [0, .7, 0], [.45, 0, 0], B, 1, [0, al - 1, 0]).carta([0, al, 0], [0, .7, 0], [0, 0, .45], B, 1, [0, al - 1, 0]);
    } else { // palmeira
      const x = o.torta || 0; m.tronco([[0, -1, 0, .26], [x * .12, al * .3, 0, .2], [x * .45, al * .65, 0, .17], [x, al, 0, .14]], o.tronco, 7); const f = o.folhas || 10;
      for (let i = 0; i < f; i++){ const a = i / f * TAU + RR(-.15, .15), c = Math.cos(a), s = Math.sin(a), L = r * RR(.88, 1.12), w = r * .27, sb = i % 2 ? .5 : .24; let P = [x, al, 0]; const cr = cor(RR(.2, 1)); const passo = 3;
        for (let j = 0; j < passo; j++){ const e = sb - (j + .5) * .62, l = L / passo, E = [P[0] + c * l * Math.cos(e), P[1] + l * Math.sin(e), P[2] + s * l * Math.cos(e)], nr = [0, 1, 0], q = (o0, t, z) => m.v([o0[0] - s * w * t, o0[1] - Math.abs(t) * w * .35, o0[2] + c * w * t], nr, cr, (j + z) / passo, .5 + t * .5, 2);
          for (const t of [-1, 0]){ q(P, t, 0); q(E, t, 1); q(E, t + 1, 1); q(P, t, 0); q(E, t + 1, 1); q(P, t + 1, 0); } P = E; } }
      if (o.coco) for (let i = 0; i < 4; i++) m.tronco([[x + Math.cos(i * 1.6) * .22, al - .5, Math.sin(i * 1.6) * .22, .02], [x + Math.cos(i * 1.6) * .22, al - .32, Math.sin(i * 1.6) * .22, .17], [x + Math.cos(i * 1.6) * .22, al - .12, Math.sin(i * 1.6) * .22, .02]], '#6a4a22', 6);
    }
    return m.geo();
  }
  const usaFolha = im => { im.material = matFolha; im.customDepthMaterial = sombraFolha; return im; };

  /* capim: tufos de dois cartões cruzados, com a normal do chão */
  const texCapim = tx(tela(256, 128, g => { for (let i = 0; i < 90; i++){ const x = RR(10, 246), h = RR(44, 122), d = RR(-34, 34), w = RR(2.5, 5), q = g.createLinearGradient(0, 128, 0, 128 - h), t = RR(170, 255) | 0; q.addColorStop(0, `rgb(${t * .32 | 0},${t * .36 | 0},${t * .3 | 0})`); q.addColorStop(1, `rgb(${t},${t},${t * .8 | 0})`); g.fillStyle = q; g.beginPath(); g.moveTo(x - w, 128); g.quadraticCurveTo(x, 128 - h * .6, x + d, 128 - h); g.quadraticCurveTo(x + w, 128 - h * .5, x + w, 128); g.fill(); } }));
  function capimGeo(lg, h){ const g = new T.BufferGeometry(), p = [], u = [], n = [], c = []; for (const a of leve ? [.4, 1.97] : [.2, 1.25, 2.3]){ const x = Math.cos(a) * lg / 2, z = Math.sin(a) * lg / 2; for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]){ p.push(x * s, h * t - .04, z * s); u.push((s + 1) / 2, t); n.push(0, 1, 0); c.push(1, 1, 1); } }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; }
  const matCapim = mat({map: texCapim, alphaTest: .4, side: T.DoubleSide, vertexColors: true, roughness: 1, envMapIntensity: .55}, 'folha', {vento: .11, recorte: 1});
  /* campo de capim em volta de quem joga. o: {altura, onde(x, z, h) -> 0..1, cor(c, x, z, sorte), n, passo} */
  function capim(o){
    const n = o.n || (leve ? 22 : 74), e = o.passo || (leve ? 1.6 : .92), meio = n * e / 2, im = new T.InstancedMesh(capimGeo(o.larg || 1.5, o.alto || .55), matCapim, n * n), ob = new T.Object3D(), c = new T.Color(); let gx0 = 1e9, gz0 = 1e9; im.frustumCulled = false; im.receiveShadow = true; for (let i = 0; i < n * n; i++) im.setColorAt(i, c);
    const h2 = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
    im.userData.passo = (x, z) => { const gx = Math.round(x / e), gz = Math.round(z / e); if (Math.abs(gx - gx0) < 3 && Math.abs(gz - gz0) < 3) return; gx0 = gx; gz0 = gz; let k = 0;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const cx = gx + i - (n >> 1), cz = gz + j - (n >> 1), a = h2(cx, cz), b = h2(cz + 77, cx), px = (cx + a) * e, pz = (cz + b) * e, h = o.altura(px, pz), q = o.onde(px, pz, h, a); if (q <= .05) continue; ob.position.set(px, h, pz); ob.rotation.set(0, a * 7, 0); ob.scale.setScalar(q * (.65 + b * .7) * suave(1, .72, Math.max(Math.abs(px - x), Math.abs(pz - z)) / meio) + .001); ob.updateMatrix(); im.setMatrixAt(k, ob.matrix); o.cor(c, px, pz, b, a); im.setColorAt(k++, c); }
      im.count = k; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; };
    return im;
  }

  /* ---------- gente: corpos torneados, no lugar das caixas ----------
     Origens iguais às dos bonecos dos jogos: tronco no quadril, cabeça no pescoço, braço no ombro, perna no quadril; a frente é +z. */
  class Corpo {
    constructor(){ this.p = []; this.n = []; this.c = []; this.b = []; }
    poe(g, x, y, z, cor, o){ o = o || {}; const q = g.index ? g.toNonIndexed() : g, m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1)); q.applyMatrix4(m); const P = q.attributes.position.array, Nn = q.attributes.normal.array, k = C(cor);
      for (let i = 0; i < P.length; i += 3){ this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(Nn[i], Nn[i + 1], Nn[i + 2]); this.c.push(k.r, k.g, k.b); this.b.push(o.br || 0); } g.dispose(); return this; }
    bola(x, y, z, a, b, c, cor, o){ const s = leve ? 9 : 16; return this.poe(new T.SphereGeometry(1, s, Math.round(s * .75)), x, y, z, cor, Object.assign({sx: a, sy: b, sz: c}, o)); }
    /* [[raio, altura], …] de baixo para cima; sz achata a profundidade */
    torno(pts, cor, o){ o = o || {}; const cv = pts.length > 2 && !o.reto && !leve ? new T.SplineCurve(pts.map(p => new T.Vector2(p[0], p[1]))).getPoints(pts.length * 3) : pts.map(p => new T.Vector2(p[0], p[1])); cv.forEach(p => { p.x = Math.max(.0005, p.x); }); return this.poe(new T.LatheGeometry(cv, o.seg || (leve ? 9 : 16)), o.x || 0, o.y || 0, o.z || 0, cor, o); }
    cone(x, y, z, r, h, cor, o){ return this.poe(new T.ConeGeometry(r, h, leve ? 6 : 10), x, y, z, cor, o); }
    caixa(x, y, z, w, h, d, cor, o){ return this.poe(new T.BoxGeometry(w, h, d), x, y, z, cor, o); }
    /* tubo por pontos [x, y, z, raio]: chifres, patas, ossos, galhos */
    tubo(pts, cor, o){ o = o || {}; const seg = o.seg || (leve ? 6 : 10), cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2]))), n = o.n || (pts.length - 1) * (leve ? 2 : 4), P = [], I = [], a = new T.Vector3(), b = new T.Vector3(), t = new T.Vector3(), up = new T.Vector3();
      for (let i = 0; i <= n; i++){ const u = i / n, f = u * (pts.length - 1), k = Math.min(pts.length - 2, f | 0), r = mist(pts[k][3], pts[k + 1][3], f - k), c = cv.getPoint(u); t.copy(cv.getTangent(u)); up.set(0, 1, 0); if (Math.abs(t.y) > .9) up.set(0, 0, 1); a.crossVectors(up, t).normalize(); b.crossVectors(t, a); for (let j = 0; j < seg; j++){ const g = j / seg * TAU, x = Math.cos(g) * r, y = Math.sin(g) * r; P.push(c.x + a.x * x + b.x * y, c.y + a.y * x + b.y * y, c.z + a.z * x + b.z * y); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++){ const q = i * seg + j, w = i * seg + (j + 1) % seg; I.push(q, w, q + seg, w, w + seg, q + seg); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return this.poe(g, 0, 0, 0, cor, {br: o.br}); }
    /* corpo de carro: fatias {z, w, y0, y1} ao longo de z, com cantos arredondados; af afina em cima */
    loft(fat, cor, o){ o = o || {}; const seg = o.seg || (leve ? 12 : 24), e = o.e || .42, P = [], I = [], n = fat.length; for (const f of fat) for (let j = 0; j < seg; j++){ const a = j / seg * TAU + .0001, c = Math.cos(a), s = Math.sin(a), y = (f.y0 + f.y1) / 2 + Math.sign(s) * Math.pow(Math.abs(s), e) * (f.y1 - f.y0) / 2, k = (y - f.y0) / Math.max(.001, f.y1 - f.y0); P.push(Math.sign(c) * Math.pow(Math.abs(c), e) * f.w / 2 * (1 - (o.af || 0) * k), y, f.z); }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++){ const q = i * seg + j, w = i * seg + (j + 1) % seg; I.push(q, w, q + seg, w, w + seg, q + seg); } for (const [b, inv] of [[0, 1], [(n - 1) * seg, 0]]) for (let j = 1; j < seg - 1; j++) inv ? I.push(b, b + j + 1, b + j) : I.push(b, b + j, b + j + 1);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return this.poe(g, 0, 0, 0, cor, {br: o.br}); }
    /* muda a cor de cada ponto: f(x, y, z) devolve o multiplicador */
    tinge(f){ for (let i = 0; i < this.p.length; i += 3){ const k = f(this.p[i], this.p[i + 1], this.p[i + 2]); for (let j = 0; j < 3; j++) this.c[i + j] = Math.min(1, this.c[i + j] * k); } return this; }
    dobra(f){ for (let i = 0; i < this.p.length; i += 3) f(this.p, i); return this; }
    geo(){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aBr', new T.Float32BufferAttribute(this.b, 1)); return g; }
  }
  const tom = (c, k) => '#' + C(c).multiplyScalar(k).getHexString();
  const gente = {
    tronco(o){
      const m = new Corpo(), l = o.largo || 1, rp = o.roupa || '#5a6a4a', s = {sx: l, sz: .66 * l};
      m.torno([[.2, -.08], [.225, .02], [.205, .14], [.19, .22], [.235, .38], [.268, .5], [.25, .6], [.15, .665], [.07, .69]], rp, s).torno([[.075, .62], [.066, .7], [.07, .78]], o.pele || '#e0b48c', {sx: 1.05, sz: .95});
      m.torno([[.225, .0], [.236, .035], [.23, .09], [.21, .1]], o.cinto || '#3a2a1e', {sx: l, sz: .7 * l, reto: 1}).caixa(0, .045, .163 * l, .075, .07, .02, '#e0b84a', {br: 1});
      if (o.gola) m.torno([[.12, .64], [.105, .72], [.1, .735]], o.gola, {sx: 1.05, sz: .9}); if (o.camisa) m.bola(0, .42, .125 * l, .07, .22, .06 * l, o.camisa);
      if (o.faixa) m.bola(0, .34, .12 * l, .085, .27, .075 * l, o.faixa);
      if (o.metal){ m.torno([[.2, .13], [.212, .22], [.255, .38], [.288, .5], [.265, .6], [.17, .655]], o.metal, {sx: l, sz: .72 * l, br: .92}).bola(0, .42, .15 * l, .03, .2, .05, tom(o.metal, 1.15), {br: .92}); for (const k of [-1, 1]) m.bola(k * .3 * l, .575, 0, .118 * l, .085, .125 * l, o.metal, {br: .92, rz: -k * .5}).bola(k * .335 * l, .51, 0, .1 * l, .075, .11 * l, tom(o.metal, .85), {br: .92, rz: -k * .3}); }
      if (o.saia) m.torno([[.345, -.76], [.3, -.5], [.25, -.2], [.222, .02]], rp, s);
      else m.torno([[.262, -.2], [.245, -.1], [.228, .02]], o.quadril || tom(rp, .82), s);
      if (o.casaco) m.torno([[.29, -.24], [.262, .1], [.285, .5], [.27, .61], [.12, .69]], o.casaco, {sx: l, sz: .7 * l, phi: 1});
      return m.geo();
    },
    cabeca(o){
      const m = new Corpo(), p = o.pele || '#e0b48c', esc = tom(p, .8);
      m.bola(0, .215, -.01, .15, .185, .172, p).bola(0, .115, .035, .112, .11, .122, p).bola(0, .175, .168, .024, .042, .03, p).bola(0, .15, .178, .03, .02, .022, p).bola(0, .085, .148, .045, .011, .014, '#8a3f38').bola(0, .045, .115, .05, .035, .04, p);
      for (const s of [-1, 1]){ m.bola(s * .148, .19, 0, .022, .045, .032, esc); if (!o.olho || o.olho === '#201810') m.bola(s * .06, .212, .137, .029, .02, .02, '#f6f2ea').bola(s * .06, .212, .153, .0135, .0145, .008, '#2a1a12', {br: .6}); else m.bola(s * .06, .212, .143, .032, .022, .024, o.olho); m.bola(s * .062, .252, .148, .04, .009, .014, o.barba || (o.cabelo && o.cabelo !== '#f0ece0' ? tom(o.cabelo, .7) : '#3a2a1e'), {rz: -s * .12}); }
      if (o.cabelo){ const c = C(o.cabelo).getHSL({}).l > .8 ? tom(o.cabelo, .82) : o.cabelo; m.poe(new T.SphereGeometry(1, leve ? 10 : 18, leve ? 6 : 12, 0, TAU, 0, PI * .52), 0, .235, -.018, c, {sx: .168, sy: .188, sz: .19, rx: -.34}).bola(0, .2, -.09, .155, .16, .115, c); for (let i = 0; i < 7; i++) m.bola(-.12 + i * .04, .335 + Math.sin(i) * .012, .08, .04, .028, .075, tom(c, .9 + (i % 3) * .1), {ry: (i - 3) * .16, rx: .5}); if (o.longo) for (let i = -4; i <= 4; i++) m.tubo([[i * .012, .4, -.03, .03], [i * .034, .3, -.17, .04], [i * .036, .08, -.205, .038], [i * .032, -.16, -.19 + Math.abs(i) * .008, .008]], tom(c, i % 2 ? .8 : 1), {seg: 6}); if (o.longo) m.bola(0, .02, -.125, .15, .24, .06, tom(c, .8)).bola(-.13, .1, -.03, .035, .16, .07, c).bola(.13, .1, -.03, .035, .16, .07, c); }
      if (o.barba){ m.bola(0, .05, .09, .105, .1, .095, o.barba).bola(0, .108, .16, .065, .018, .02, o.barba); if (o.barbao) m.cone(0, -.14, .1, .1, .36, o.barba, {rx: PI}); }
      if (o.orelha) for (const s of [-1, 1]) m.cone(s * .2, .235, -.02, .038, .2, p, {rz: -s * 1.15});
      if (o.bone) m.poe(new T.SphereGeometry(1, 16, 9, 0, TAU, 0, PI * .5), 0, .25, -.01, o.bone, {sx: .172, sy: .155, sz: .192}).bola(0, .262, .17, .115, .014, .1, o.bone, {rx: .12});
      if (o.chapeu) m.torno([[.43, .3], [.42, .33], [.2, .37], [.15, .5], [.08, .75], [.03, .96], [.002, .98]], o.chapeu, {seg: 18, rx: -.08}).torno([[.2, .375], [.2, .42], [.17, .43]], tom(o.chapeu, .6), {reto: 1});
      if (o.tapa) m.bola(.06, .212, .152, .04, .034, .018, '#0c0a0a').tubo([[.09, .23, .15, .008], [.158, .27, .03, .008], [.12, .29, -.12, .008]], '#0c0a0a', {seg: 5});
      if (o.lenco) m.poe(new T.SphereGeometry(1, 16, 9, 0, TAU, 0, PI * .5), 0, .238, -.012, o.lenco, {sx: .172, sy: .17, sz: .19, rx: -.12}).bola(0, .19, -.19, .035, .08, .03, o.lenco);
      if (o.tricornio){ const t = o.tricornio; m.torno([[.18, .27], [.182, .34], [.14, .42], [.03, .45]], t, {sz: 1.08}); for (let i = 0; i < 3; i++){ const a = i * TAU / 3 + PI / 6, b = a + TAU / 3; m.tubo([[Math.cos(a) * .4, .3, Math.sin(a) * .42, .02], [Math.cos((a + b) / 2) * .2, .41, Math.sin((a + b) / 2) * .22, .075], [Math.cos(b) * .4, .3, Math.sin(b) * .42, .02]], t).tubo([[Math.cos(a) * .4, .32, Math.sin(a) * .42, .012], [Math.cos((a + b) / 2) * .22, .485, Math.sin((a + b) / 2) * .24, .014], [Math.cos(b) * .4, .32, Math.sin(b) * .42, .012]], '#e0b84a', {seg: 5, br: 1}); } }
      if (o.elmo) m.poe(new T.SphereGeometry(1, leve ? 10 : 18, 10, 0, TAU, 0, PI * .56), 0, .225, -.012, o.elmo, {sx: .185, sy: .205, sz: .205, br: .92, rx: -.12}).torno([[.186, .0], [.194, .02], [.186, .045]], tom(o.elmo, 1.3), {y: .235, sz: 1.1, reto: 1, br: .92}).caixa(0, .2, .198, .03, .13, .02, tom(o.elmo, 1.2), {br: .92}).cone(0, .47, -.02, .025, .12, tom(o.elmo, 1.3), {br: .92});
      if (o.coroa){ m.torno([[.165, .3], [.172, .33], [.178, .37]], '#f2c238', {reto: 1, sz: 1.08, br: 1}); for (let i = 0; i < 8; i++){ const a = i / 8 * TAU; m.cone(Math.cos(a) * .172, .42, Math.sin(a) * .185, .025, .12, '#f2c238', {br: 1}); } }
      if (o.chifre) for (const s of [-1, 1]) m.cone(s * .16, .37, .02, .055, .22, '#3a2a20', {rz: -s * .9}).cone(s * .26, .52, .02, .036, .28, '#d8c8a8', {rz: -s * .22});
      if (o.capuz){ m.poe(new T.SphereGeometry(1, 18, 14, PI * .5 + .75, TAU - 1.5), 0, .19, -.03, o.capuz, {sx: .215, sy: .26, sz: .235}).torno([[.25, -.12], [.23, -.02], [.17, .06]], o.capuz, {sz: .85}).cone(0, .43, -.1, .08, .18, o.capuz, {rx: -.7}); if (o.vazio && C(o.vazio).getHSL({}).l < .08) m.bola(0, .19, .04, .16, .19, .15, '#030304'), [-1, 1].forEach(s => m.bola(s * .06, .21, .18, .026, .016, .02, o.olho || '#fff')); }
      return m.geo();
    },
    braco(o){
      const m = new Corpo(), l = o.largo || 1, r = o.roupa || '#5a6a4a', p = o.pele || '#e0b48c', s = {sx: l, sz: l}, cu = o.curta;
      m.bola(0, -.025, 0, .088 * l, .095, .09 * l, r).torno([[.056, -.34], [.066, -.22], [.078, -.1], [.076, 0]], r, s).torno([[.04, -.585], [.05, -.48], [.062, -.38], [.057, -.31]], cu ? p : r, s);
      if (!cu) m.torno([[.047, -.575], [.052, -.555], [.052, -.52]], tom(r, .7), Object.assign({reto: 1}, s)); if (o.metal) m.torno([[.052, -.56], [.066, -.44], [.074, -.36]], o.metal, Object.assign({br: .92}, s)).bola(0, -.33, .02, .055 * l, .05, .055 * l, o.metal, {br: .92});
      const mao = o.luva || p; m.bola(0, -.635, .008, .034 * l, .062, .045 * l, mao).bola(0, -.68, .022, .03 * l, .04, .036 * l, mao).bola(0, -.63, .05, .014 * l, .038, .016 * l, mao, {rx: -.5});
      return m.dobra((P, i) => { const y = P[i + 1]; if (y < -.3) P[i + 2] += (-.3 - y) * .16; }).geo();
    },
    perna(o){
      const m = new Corpo(), l = o.largo || 1, c = o.calca || '#4a3a2c', b = o.bota || '#3a2a1e', s = {sx: l, sz: l};
      m.torno([[.058, -.7], [.074, -.54], [.07, -.42], [.092, -.22], [.108, -.06], [.1, .04]], c, s);
      if (o.curta) m.torno([[.052, -.76], [.07, -.56], [.066, -.44]], o.pele || '#e0b48c', s); else m.torno([[.066, -.8], [.07, -.66], [.082, -.52], [.086, -.47]], b, s);
      if (o.metal) m.bola(0, -.43, .05, .06 * l, .075, .05, o.metal, {br: .92}); m.bola(0, -.795, .055, .064 * l, .05, .145, b).bola(0, -.775, 0, .062 * l, .07, .075, b).bola(0, -.832, .055, .068 * l, .018, .15, '#17120e');
      return m.geo();
    },
    capa(o){ // pano com ondas, preso nos ombros
      const l = o.largo || 1, g = new T.PlaneGeometry(1, 1, leve ? 6 : 12, leve ? 4 : 10), P = g.attributes.position, cs = [], a = C(o.capa), k = new T.Color(); for (let i = 0; i < P.count; i++){ const u = P.getX(i), t = .5 - P.getY(i), w = mist(.46, .8, Math.pow(t, .7)) * l, on = Math.sin(u * 17) * .035 * t; P.setXYZ(i, u * w, -t * 1.18, on - (1 - 4 * u * u) * .05 * l); k.copy(a).multiplyScalar(.82 + Math.cos(u * 17) * .2 * t); cs.push(k.r, k.g, k.b); } g.setAttribute('color', new T.Float32BufferAttribute(cs, 3)); g.computeVertexNormals(); return g; },
  };
  { const pronto = new Map(); for (const k in gente){ const f = gente[k]; gente[k] = o => { const c = k + JSON.stringify(o); let g = pronto.get(c); if (!g) pronto.set(c, g = f(o)); return g; }; } } // corpos iguais usam a mesma malha
  /* gente parada numa malha só, para tripulação e figurantes */
  function junta(ps){ const m = new Corpo(), M4 = new T.Matrix4(), v = new T.Vector3(); for (const [g, x, y, z, rx, rz] of ps){ M4.makeRotationFromEuler(new T.Euler(rx || 0, 0, rz || 0)); const P = g.attributes.position.array, Nn = g.attributes.normal.array, B = g.attributes.aBr; for (let i = 0; i < P.length; i += 3){ v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(M4); m.p.push(v.x + x, v.y + y, v.z + z); v.set(Nn[i], Nn[i + 1], Nn[i + 2]).applyMatrix4(M4); m.n.push(v.x, v.y, v.z); m.b.push(B ? B.array[i / 3] : 0); } for (const c of g.attributes.color.array) m.c.push(c); } return m.geo(); }
  const parados = new Map(); function pessoa(o){ const k = JSON.stringify(o); if (!parados.has(k)){ const l = o.largo || 1, b = gente.braco(o), p = gente.perna(o); parados.set(k, junta([[gente.tronco(o), 0, .82, 0], [gente.cabeca(o), 0, 1.52, 0], [b, .355 * l, 1.42, 0, -.12, .1], [b, -.355 * l, 1.42, 0, .1, -.1], [p, .13 * l, .84, 0], [p, -.13 * l, .84, 0]])); } return parados.get(k); }
  /* chama: dois cartões cruzados */
  const texChama = tx(tela(64, 128, g => { for (const [w, h, c] of [[30, 120, 'rgba(255,70,10,.5)'], [23, 96, 'rgba(255,140,30,.75)'], [14, 66, 'rgba(255,225,120,1)']]){ const q = g.createLinearGradient(0, 128, 0, 128 - h); q.addColorStop(0, c); q.addColorStop(.55, c); q.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(32, 128 - h); g.bezierCurveTo(32 + w * .5, 128 - h * .62, 32 + w * 1.15, 128 - h * .3, 32 + w * .55, 126); g.lineTo(32 - w * .55, 126); g.bezierCurveTo(32 - w * 1.2, 128 - h * .3, 32 - w * .3, 128 - h * .6, 32, 128 - h); g.fill(); } }));
  const chamaGeo = (() => { const p = [], u = []; for (const a of [0, PI / 2]){ const x = Math.cos(a) * .36, z = Math.sin(a) * .36; for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]){ p.push(x * s, t * 1.5 - .5, z * s); u.push((s + 1) / 2, t); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); return g; })();
  const matChama = brilha(new T.MeshBasicMaterial({map: texChama, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false}), 5);
  const matGente = mat({vertexColors: true, side: T.DoubleSide, roughness: .74}, 'pele', {relevo: .02});

  /* ---------- céu ---------- */
  const CEU = `
vec3 lin(vec3 c){ return pow(max(c, vec3(0.)), vec3(2.2)); }
vec3 ceuBase(vec3 d){ float y = max(d.y, 0.), s = max(dot(d, sol), 0.); vec3 c = mix(lin(baixo), lin(alto), 1. - pow(1. - y, 3.4)); c *= mix(1.25, .75, noite);
  c += lin(corSol) * (pow(s, 5.) * .22 * (1. - y * .6) + pow(s, 48.) * .5) * (1. - noite); return c; }
`;
  const uCeu = {t: U.t, ruido: U.ruido, alto: U.alto, baixo: U.baixo, sol: U.sol, corSol: U.corSol, noite: U.noite, nuvem: U.nuvem, nubla: U.nubla, chao: U.chao, amb: U.amb};
  const fsCeu = `uniform float t, noite, nubla, amb; uniform sampler2D ruido; uniform vec3 alto, baixo, sol, corSol, nuvem, chao; varying vec3 vD;${CEU}
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec3 d = normalize(vD), c = ceuBase(d); float s = max(dot(d, sol), 0.); vec3 cs = lin(corSol);
  if (amb < .5 && d.y > -.05){
    c += cs * smoothstep(.99935, .9997, s) * 26. * (1. - noite);
    if (noite > .02){ vec3 lu = normalize(vec3(.42, .5, -.72)); vec2 e = d.xz / (abs(d.y) + .35) * 120., ce = floor(e); float q = h2(ce); c += mix(vec3(.6, .75, 1.), vec3(1., .85, .6), h2(ce + 7.)) * step(.985, q) * smoothstep(.45, .05, length(fract(e) - .5)) * noite * 1.6 * smoothstep(.02, .25, d.y) * (.6 + .4 * sin(t * 2.5 + q * 900.));
      float vl = texture2D(ruido, d.xy * .6 + d.z * .3).r; c += vec3(.16, .12, .34) * pow(vl, 3.) * smoothstep(.5, .0, abs(d.x * .6 + d.y * .5 - d.z * .3)) * noite * smoothstep(0., .3, d.y) * .5;
      float m = dot(d, lu); c += vec3(.8, .9, 1.15) * (smoothstep(.9987, .9991, m) * 2.6 * (.6 + .6 * texture2D(ruido, d.xy * 7.).g) + pow(max(m, 0.), 90.) * .22) * noite; }
  }
  if (d.y > .008){ vec2 p = d.xz / (d.y + .14); vec2 w = vec2(t * .0016, t * .0009); float a = texture2D(ruido, p * .052 + w).r, b = texture2D(ruido, p * .17 - w * .6).g, f = texture2D(ruido, p * .55 + w * 2.).b, de = a * .66 + b * .25 + f * .09, k = smoothstep(1. - nubla * .95 - .08, 1.12 - nubla * .72, de + .12) * smoothstep(.008, .16, d.y);
    float a2 = texture2D(ruido, (p + sol.xz * .55) * .052 + w).r; float lz = clamp(.55 + (a - a2) * 2.6 + (b - .5) * .35, 0., 1.);
    vec3 n = mix(mix(lin(baixo), lin(alto), .45) * .72 + .03, lin(nuvem) * 1.25 + cs * .2 * (1. - noite), lz) * mix(1., .16, noite) + cs * pow(s, 8.) * .9 * (1. - k * .6) * (1. - noite); c = mix(c, n, k * .92);
    float ci = texture2D(ruido, vec2(p.x * .02 + p.y * .012, p.y * .09) + w * .4).a; c = mix(c, lin(nuvem) * mix(1.1, .1, noite) + cs * .1, smoothstep(.56, .9, ci) * .34 * smoothstep(.05, .35, d.y) * (1. - k)); }
  if (amb > .5) c = mix(min(c, vec3(5.)), lin(chao) * mix(.9, .05, noite), smoothstep(.02, -.12, d.y)), c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, ${(op.azul == null ? .6 : op.azul).toFixed(2)}) * mix(${(op.ambiente || 1.25).toFixed(2)}, 1.7, noite); else c = mix(c, lin(baixo) * mix(1.1, .8, noite), smoothstep(.03, -.03, d.y));
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`;
  const vsCeu = 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = p.xyww; }';
  const geoCeu = new T.SphereGeometry(50, 32, 20), ceu = new T.Mesh(geoCeu, new T.ShaderMaterial({uniforms: uCeu, vertexShader: vsCeu, fragmentShader: fsCeu, side: T.BackSide, depthWrite: false, fog: false})); ceu.frustumCulled = false; ceu.renderOrder = -10;
  const cenaAmb = new T.Scene(); { const q = new T.Mesh(geoCeu, new T.ShaderMaterial({uniforms: Object.assign({}, uCeu, {amb: {value: 1}}), vertexShader: vsCeu, fragmentShader: fsCeu, side: T.BackSide, depthWrite: false, fog: false})); q.frustumCulled = false; cenaAmb.add(q); }

  /* ---------- água: ondas, reflexo do céu, brilho do sol, raso claro e espuma na praia ----------
     o: {altura(x, z), lado (o mapa vai de -lado/2 a lado/2), n, fundo, raso, ondas: glsl que preenche "vec2 g" (inclinação) em (p, t), opaco} */
  function agua(o){
    let map = null; if (o.altura){ const n = o.n || 512, px = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const h = o.altura((i + .5) / n * o.lado - o.lado / 2, (j + .5) / n * o.lado - o.lado / 2), k = (j * n + i) * 4; px[k] = lim((h + 12) / 14, 0, 1) * 255; px[k + 3] = 255; } map = new T.DataTexture(px, n, n, T.RGBAFormat); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true; }
    const u = {t: U.t, ruido: U.ruido, alto: U.alto, baixo: U.baixo, sol: U.sol, corSol: U.corSol, noite: U.noite, nevoa: U.nevoa, fundo: {value: C(o.fundo || '#0b4a6a')}, raso: {value: C(o.raso || '#2fc4c0')}, mapa: {value: map}, lado: {value: o.lado || 1}, forca: {value: o.forca || 1}, tw: o.tempo || U.t};
    return new T.ShaderMaterial({uniforms: u, transparent: true, fog: false, side: T.DoubleSide,
      vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float t, tw, noite, lado, forca; uniform sampler2D ruido, mapa; uniform vec3 alto, baixo, sol, corSol, fundo, raso; uniform vec2 nevoa; varying vec3 vP;${CEU}
void main(){ vec2 p = vP.xz; vec3 V = cameraPosition - vP; float di = length(V); V /= di; vec2 g = vec2(0.); ${o.ondas || ''}
  float pe = 1. / (1. + di * .006); vec4 a = texture2D(ruido, p * .021 + vec2(t * .011, t * .007)), b = texture2D(ruido, p.yx * .055 - vec2(t * .017, -t * .012)), c = texture2D(ruido, p * .19 + vec2(-t * .04, t * .03));
  const float e = .004; float a1 = texture2D(ruido, p * .021 + vec2(t * .011 + e, t * .007)).g, a2 = texture2D(ruido, p * .021 + vec2(t * .011, t * .007 + e)).g, b1 = texture2D(ruido, p.yx * .055 - vec2(t * .017 - e, -t * .012)).g, b2 = texture2D(ruido, p.yx * .055 - vec2(t * .017, -t * .012 - e)).g;
  g += (vec2(a1 - a.g, a2 - a.g) * 1.7 + vec2(b2 - b.g, b1 - b.g) * 1.5) * forca * mix(.35, 1., pe) + (c.gb - .5) * .16 * pe * forca;
  vec3 n = normalize(vec3(-g.x, 1., -g.y)); if (V.y < 0.) n.y = -n.y; float nv = max(dot(n, V), .02), fr = .025 + .975 * pow(1. - nv, 5.); fr = min(fr, .66);
  float h = -12.; ${o.altura ? 'vec2 q = p / lado + .5; if (q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1.) h = texture2D(mapa, q).r * 14. - 12.;' : ''} float pr = max(vP.y - h, 0.);
  vec3 r = reflect(-V, n); r.y = abs(r.y); vec3 re = ceuBase(r); float nu = texture2D(ruido, r.xz / (r.y + .2) * .052 + t * .0016).r; re = mix(re, lin(baixo) * 1.3 + .05 * (1. - noite), smoothstep(.55, .8, nu) * .4);
  float lu = max(sol.y, 0.) * (1. - noite) * 1.15 + .22 * (1. - noite) + mix(.03, .17, noite); vec3 co = mix(lin(raso) * 1.15, lin(fundo), smoothstep(.2, 7.5, pr)) * lu; co += lin(raso) * max(g.x * sol.x + g.y * sol.z, 0.) * .5 * (1. - noite) + lin(raso) * .1 * (a.r - .4) * lu;
  vec3 H = normalize(V + sol); float sp = pow(max(dot(n, H), 0.), 420.) * 14. + pow(max(dot(n, H), 0.), 60.) * .35; vec3 c3 = mix(co, re, fr) + lin(corSol) * sp * (1. - noite);
  vec3 lua = normalize(vec3(.42, .5, -.72)); c3 += vec3(.5, .62, .85) * pow(max(dot(n, normalize(V + lua)), 0.), 160.) * 1.3 * noite;
  float on = sin(pr * 3.2 - t * 1.3 + a.r * 7.), es = smoothstep(1.7, .1, pr) * smoothstep(.35, .75, c.g * .5 + b.r * .4 + on * .2) + smoothstep(.45, .0, pr) * .75; ${o.crista ? 'es += smoothstep(' + o.crista[0] + ', ' + o.crista[1] + ', vP.y + (b.r - .5) * .9) * smoothstep(.5, .72, c.g * .6 + a.b * .4) * .8;' : ''} es = clamp(es, 0., 1.);
  c3 = mix(c3, vec3(.9, .97, 1.) * (lu + .1), es * .85); float al = ${o.opaco ? '1.' : 'mix(smoothstep(-.05, 3.2, pr) * .55 + .4, 1., max(max(fr, es), smoothstep(2.6, 6.5, pr)))'};
  float f = smoothstep(nevoa.x, nevoa.y, di); c3 = mix(c3, lin(baixo) * mix(1.1, .8, noite), f); gl_FragColor = vec4(max(c3, 0.), max(al, f));
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`});
  }

  /* ---------- pós-processamento ---------- */
  function criaPos(){
    const o = {type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false}, sem = Object.assign({depthBuffer: false}, o), alvo = new T.WebGLMultisampleRenderTarget(4, 4, o); alvo.samples = 4;
    const A = [4, 10, 24].map(() => [new T.WebGLRenderTarget(4, 4, sem), new T.WebGLRenderTarget(4, 4, sem)]), ra = new T.WebGLRenderTarget(4, 4, sem), c2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), ce = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2)); q.frustumCulled = false; ce.add(q);
    const mk = (fs, u) => new T.ShaderMaterial({uniforms: u, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v;' + fs, depthTest: false, depthWrite: false, toneMapped: false}), P = () => ({value: new T.Vector2()}), X = () => ({value: null});
    const desce = mk('uniform sampler2D tx; uniform vec2 p; uniform float lm; vec3 s(vec2 o){ vec3 c = min(texture2D(tx, v + o * p).rgb, vec3(14.)); float l = max(c.r, max(c.g, c.b)); return c * max(0., l - lm) / max(l, 1e-4); } void main(){ gl_FragColor = vec4((s(vec2(-1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1.))) * .25, 1.); }', {tx: X(), p: P(), lm: {value: 1}});
    const borra = mk('uniform sampler2D tx; uniform vec2 p; void main(){ vec3 c = texture2D(tx, v).rgb * .227; c += (texture2D(tx, v + p * 1.385).rgb + texture2D(tx, v - p * 1.385).rgb) * .316; c += (texture2D(tx, v + p * 3.231).rgb + texture2D(tx, v - p * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', {tx: X(), p: P()});
    const raios = mk('uniform sampler2D tx; uniform vec2 s; void main(){ vec2 d = (s - v) / 22., q = v; vec3 c = vec3(0.); float w = 1.; for (int i = 0; i < 22; i++){ q += d; c += min(texture2D(tx, q).rgb, vec3(3.)) * w; w *= .94; } gl_FragColor = vec4(c / 22., 1.); }', {tx: X(), s: P()});
    const fim = mk(`uniform sampler2D tx, b0, b1, b2, rr; uniform float ex, fr, sat, con, bri; uniform vec3 somb, claro;
vec3 aces(vec3 c){ c *= ex / .6; c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
void main(){ vec3 c = texture2D(tx, v).rgb + (texture2D(b0, v).rgb * .3 + texture2D(b1, v).rgb * .3 + texture2D(b2, v).rgb * .28) * bri + texture2D(rr, v).rgb * fr; c = aces(c); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, mix(min(sat, .72), sat, smoothstep(.02, .32, l))); c = clamp((c - .5) * con + .5, 0., 1.); c += somb * (1. - l) * (1. - l) + claro * l * l; vec2 q = v - .5; c *= 1. - dot(q, q) * .5; gl_FragColor = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., 1.); }`,
      {tx: X(), b0: X(), b1: X(), b2: X(), rr: X(), ex: {value: 1}, fr: {value: 0}, sat: {value: op.sat}, con: {value: op.contraste}, bri: {value: op.brilho}, somb: {value: new T.Vector3(...(op.sombra || [-.004, 0, .014]))}, claro: {value: new T.Vector3(...(op.claro || [.014, .006, -.012]))}});
    const passa = (m, d) => { q.material = m; renderer.setRenderTarget(d); renderer.render(ce, c2); }, ps = new T.Vector3(), fr0 = new T.Vector3();
    return {
      tamanho(w, h){ alvo.setSize(w, h); A.forEach((a, i) => { const k = [4, 10, 24][i]; for (const x of a) x.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))); }); ra.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)); },
      desenha(cena, cam, ex){
        const som = renderer.shadowMap.autoUpdate; renderer.setRenderTarget(alvo); renderer.render(cena, cam); renderer.shadowMap.autoUpdate = false; let de = alvo;
        A.forEach(([a, b], i) => { desce.uniforms.tx.value = de.texture; desce.uniforms.p.value.set(1 / de.width, 1 / de.height); desce.uniforms.lm.value = i ? 0 : 1.15; passa(desce, a); if (!i){ // raios de sol, a partir das partes claras
            ps.copy(U.sol.value).multiplyScalar(500).add(cam.position); cam.getWorldDirection(fr0); const f = fr0.dot(U.sol.value); let k = 0; if (f > .1){ ps.project(cam); const m = Math.max(Math.abs(ps.x), Math.abs(ps.y)); k = suave(1.7, .8, m) * suave(.1, .5, f) * (1 - U.noite.value); } fim.uniforms.fr.value = k * .55; if (k > .01){ raios.uniforms.tx.value = a.texture; raios.uniforms.s.value.set(ps.x * .5 + .5, ps.y * .5 + .5); passa(raios, ra); } }
          borra.uniforms.tx.value = a.texture; borra.uniforms.p.value.set(1 / a.width, 0); passa(borra, b); borra.uniforms.tx.value = b.texture; borra.uniforms.p.value.set(0, 1 / a.height); passa(borra, a); de = a; });
        const u = fim.uniforms; u.tx.value = alvo.texture; u.b0.value = A[0][0].texture; u.b1.value = A[1][0].texture; u.b2.value = A[2][0].texture; u.rr.value = ra.texture; u.ex.value = ex; passa(fim, null); renderer.shadowMap.autoUpdate = som;
      },
    };
  }

  /* ---------- luz do dia, sombra e desenho ---------- */
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = hdr ? T.NoToneMapping : T.ACESFilmicToneMapping; if (!leve){ renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; }
  const PAL = Object.assign({dia: ['#1f6fd0', '#b4daf2'], tarde: ['#3a4a94', '#ff9a5a'], noite: ['#0a1236', '#26305e'], solDia: '#fff0d4', solTarde: '#ff9448', lua: '#8fb0ff', nuvem: '#ffffff', nuvemTarde: '#ffc0a0'}, op.pal), Q = {}; for (const k in PAL) Q[k] = Array.isArray(PAL[k]) ? PAL[k].map(C) : C(PAL[k]);
  const pos = hdr ? criaPos() : null, pm = leve ? null : new T.PMREMGenerator(renderer), LUA = new T.Vector3(.42, .6, -.72).normalize(), dir = new T.Vector3(), ax = new T.Vector3(), ay = new T.Vector3(), foco = new T.Vector3(), cima = new T.Vector3(0, 1, 0);
  let cena, cam, sol, hemi, amb = null, chAmb = '', ex = 1, LV = 1, AV = 1; const niveis = leve ? [1.2, 1, .8] : [1.5, 1.25, 1, .8]; let nv = 0, somaT = 0, nT = 0, folga = 0;
  function tamanho(w, h){ LV = w; AV = h; const d = Math.min(window.devicePixelRatio || 1, niveis[nv]) * (niveis[nv] < 1 && (window.devicePixelRatio || 1) >= 1 ? 1 : 1); renderer.setPixelRatio(d); renderer.setSize(w, h, false); if (pos) pos.tamanho(Math.max(2, Math.floor(w * d)), Math.max(2, Math.floor(h * d))); }
  function monta(c, m, s, h){
    cena = c; cam = m; sol = s; hemi = h; cena.add(ceu); cena.background = null;
    if (!leve){ sol.castShadow = true; const r = op.raio; sol.shadow.mapSize.set(2048, 2048); if (sol.shadow.map){ sol.shadow.map.dispose(); sol.shadow.map = null; } Object.assign(sol.shadow.camera, {left: -r, right: r, top: r, bottom: -r, near: 1, far: 520}); sol.shadow.camera.updateProjectionMatrix(); sol.shadow.bias = -.0004; sol.shadow.normalBias = r / 900; }
  }
  /* o: {dir: direção do sol (pode estar abaixo do horizonte), dia 0..1, tarde 0..1, foco: {x, y, z}, tinta: [alto, baixo, quanto], escuro 0..1} */
  function luz(o){
    const d = o.dia, ta = o.tarde || 0, es = o.escuro || 0, no = 1 - d; U.dia.value = d * (1 - es * .7); U.noite.value = suave(.45, .98, no) * (1 - es * .6);
    U.alto.value.copy(Q.noite[0]).lerp(Q.dia[0], d).lerp(Q.tarde[0], ta * .8); U.baixo.value.copy(Q.noite[1]).lerp(Q.dia[1], d).lerp(Q.tarde[1], ta * .9); if (o.tinta){ U.alto.value.lerp(o.tinta[0], o.tinta[2]); U.baixo.value.lerp(o.tinta[1], o.tinta[2]); }
    U.corSol.value.copy(Q.solDia).lerp(Q.solTarde, ta); U.nuvem.value.copy(Q.nuvem).lerp(Q.nuvemTarde, ta * .85).lerp(U.baixo.value, es * .8); U.sol.value.copy(o.dir).normalize(); if (es) U.corSol.value.multiplyScalar(1 - es * .7);
    const k = suave(.02, .3, d) * suave(-.03, .12, U.sol.value.y); if (k > .002){ dir.copy(U.sol.value); dir.y = Math.max(dir.y, .16); dir.normalize(); sol.color.copy(U.corSol.value); sol.intensity = 2.7 * k * (1 - es * .45); } else { dir.copy(LUA); sol.color.copy(Q.lua); sol.intensity = .42 * suave(.7, 1, no); }
    hemi.color.copy(U.baixo.value).lerp(U.alto.value, .35); hemi.groundColor.copy(U.chao.value); hemi.intensity = leve ? mist(.75, .8, d) : mist(.55, .2, d) + es * .3; ex = mist(1.5, op.expo || .82, d); renderer.toneMappingExposure = ex * .95;
    if (cena.fog){ cena.fog.color.copy(U.baixo.value); if (cena.fog.near != null) U.nevoa.value.set(cena.fog.near, cena.fog.far); }
    foco.set(o.foco.x, o.foco.y || 0, o.foco.z); if (!leve){ // presa à grade de pontos da sombra, para ela não tremer
      const f = ay.set(0, 0, 0); cam.getWorldDirection(f); f.y = 0; foco.addScaledVector(f.normalize(), op.raio * .5); const g = op.raio * 2 / 2048; ax.crossVectors(cima, dir).normalize(); ay.crossVectors(dir, ax); const u = Math.round(foco.dot(ax) / g) * g, v = Math.round(foco.dot(ay) / g) * g, w = foco.dot(dir); sol.target.position.set(0, 0, 0).addScaledVector(ax, u).addScaledVector(ay, v).addScaledVector(dir, w); }
    else sol.target.position.copy(foco); sol.position.copy(sol.target.position).addScaledVector(dir, 240); sol.target.updateMatrixWorld();
    if (pm){ const q = [U.sol.value.y * 7, U.sol.value.x * 5, d * 9, es * 5, o.tinta ? o.tinta[2] * 4 : 0].map(Math.round).join(); if (q !== chAmb){ chAmb = q; const n = pm.fromScene(cenaAmb, 0, .1, 100); cena.environment = n.texture; if (amb) amb.dispose(); amb = n; } }
  }
  /* reduz a resolução sozinho se o aparelho não acompanha */
  function mede(dt){ if (document.hidden || dt <= 0 || dt > .2){ somaT = nT = 0; return; } if ((folga += dt) < 6) return; somaT += dt; if (++nT < 100) return; const m = somaT / nT; somaT = nT = 0; if (m > .027 && nv < niveis.length - 1){ nv++; folga = 3; tamanho(LV, AV); } }
  function desenha(dt){ U.t.value = (U.t.value + (dt || 0)) % 3000; if (dt) mede(dt); if (pos) pos.desenha(cena, cam, ex); else { renderer.setRenderTarget(null); renderer.render(cena, cam); } }

  /* relevo a partir de um desenho em tons de cinza */
  function relevoDe(c, k){ const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, A = (x, y) => s[(((y + h) % h) * w + (x + w) % w) * 4]; return tela(w, h, g => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){ const dx = (A(x - 1, y) - A(x + 1, y)) / 255 * k, dy = (A(x, y + 1) - A(x, y - 1)) / 255 * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; im.data[i] = (dx / l * .5 + .5) * 255; im.data[i + 1] = (dy / l * .5 + .5) * 255; im.data[i + 2] = (1 / l * .5 + .5) * 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }); }
  /* halo macio: brilho em volta de lâmpadas, fogo e poças de luz no chão */
  const texHalo = tx(tela(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.5)'); q.addColorStop(.6, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
  const matHalo = (cor, k) => brilha(new T.MeshBasicMaterial({map: texHalo, color: cor, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}), k || 1);
  return {leve, U, relevoDe, junta, pessoa, chamaGeo, matChama, mat, obra, detalha, brilha, arvore, usaFolha, matFolha, sombraFolha, capim, capimGeo, matCapim, gente, matGente, Corpo, agua, monta, luz, tamanho, desenha, texHalo, matHalo, tela, tx, lim, mist, suave};
};
})();
