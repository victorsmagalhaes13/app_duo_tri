/* Miolim City — desenho do céu: cores do dia, sol, lua, estrelas, nuvens, névoa, chuva e raios, conforme o Ceu de clima.ts.
   Mudanças de hora e de clima entram aos poucos. As luzes e a névoa são as da cena de mundo.ts. */

import type { Ceu } from './clima';
import type { ZonaPlanta } from './lugares';

/* eslint-disable @typescript-eslint/no-explicit-any */
const CORES = ['topo', 'meio', 'baixo', 'horizonte', 'nevoa', 'ceu', 'chao', 'sol', 'nuvem'] as const, NUMEROS = ['hemi', 'forca', 'estrelas'] as const;
type Paleta = Record<(typeof CORES)[number], string> & Record<(typeof NUMEROS)[number], number>;
const PALETA: Record<'noite' | 'amanhecer' | 'entardecer' | 'dia', Paleta> = {
  noite: { topo: '#070a1c', meio: '#14163f', baixo: '#33256f', horizonte: '#1f6f8f', nevoa: '#1d1c4a', ceu: '#8fa8ff', chao: '#3b2f7a', hemi: 0.72, sol: '#9fc4ff', forca: 0.42, nuvem: '#4d5288', estrelas: 1 },
  amanhecer: { topo: '#2c3f8c', meio: '#8a78c4', baixo: '#ffab9e', horizonte: '#ffe0a3', nevoa: '#a98bb4', ceu: '#ffdcd6', chao: '#6a68b4', hemi: 0.82, sol: '#ffdca8', forca: 0.66, nuvem: '#ffd3cc', estrelas: 0.25 },
  entardecer: { topo: '#1b1446', meio: '#6a2f86', baixo: '#ff6f86', horizonte: '#ffc766', nevoa: '#8a4a86', ceu: '#ffc4c9', chao: '#5a4aa8', hemi: 0.82, sol: '#ffd08a', forca: 0.72, nuvem: '#ffc2b4', estrelas: 0.55 },
  dia: { topo: '#2a86dc', meio: '#62c1ee', baixo: '#bfeaf2', horizonte: '#fff0c9', nevoa: '#bfe3ee', ceu: '#ffffff', chao: '#8fb8c9', hemi: 0.85, sol: '#fff3d6', forca: 0.68, nuvem: '#ffffff', estrelas: 0 },
};
const LUA = [-0.5, 0.5, -0.71], NUVENS = 26, POR_NUVEM = 5;
const sorteio = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const suave = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

export type ObraCeu = { T: any; cena: any; cam: any; hemi: any; luz: any; /** Celular: menos gotas. */ leve: boolean; zonas: ZonaPlanta[]; som: (nome: string, forca?: number) => void };
export type CeuVivo = {
  /** Muda o céu; o primeiro vale na hora, os seguintes entram em alguns segundos. */
  mudar: (c: Ceu) => void;
  passo: (t: number, dt: number) => void;
  /** De onde vem a luz (sol ou lua), nunca rente ao chão. */
  direcao: { x: number; y: number; z: number };
  /** 0 a 1: quanto as lâmpadas aparecem. */
  lampadas: number;
};

/** Partes cobertas dos lugares grandes, em medidas do próprio lugar (centro e meia largura): ali não chove. */
const COBERTOS: Partial<Record<string, [x: number, z: number, w: number, d: number]>> = { shopping: [0, -4.5, 25.5, 20], academia: [2, -5, 12.5, 7.8] };

export function fazCeu({ T, cena, cam, hemi, luz, leve, zonas, som }: ObraCeu): CeuVivo {
  const cor = () => new T.Color(), pal: any = {};
  for (const [id, p] of Object.entries(PALETA)) { pal[id] = { ...p }; for (const k of CORES) pal[id][k] = new T.Color(p[k]); }
  const nova = () => Object.fromEntries(CORES.map(k => [k, cor()])) as any, meia = nova(), agora = nova(), cinza = cor();
  const mistura = (s: any, a: any, b: any, k: number) => { for (const c of CORES) s[c].copy(a[c]).lerp(b[c], k); for (const n of NUMEROS) s[n] = a[n] + (b[n] - a[n]) * k; };

  const U = { a: { value: cor() }, b: { value: cor() }, c: { value: cor() }, d: { value: cor() }, s: { value: cor() }, e: { value: 1 }, o: { value: 1 }, dir: { value: new T.Vector3(0, 1, 0) } };
  const domo = new T.Mesh(new T.SphereGeometry(600, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 v; uniform vec3 a, b, c, d, s, dir; uniform float e, o;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){
        vec3 n = normalize(v); float y = n.y;
        vec3 k = mix(d, c, smoothstep(-0.02, 0.13, y)); k = mix(k, b, smoothstep(0.1, 0.38, y)); k = mix(k, a, smoothstep(0.34, 0.85, y));
        vec3 g = n * 170.0; float st = step(0.9975, h(floor(g))) * smoothstep(0.5, 0.0, length(fract(g) - 0.5)); k += st * e * smoothstep(0.08, 0.4, y);
        float q = dot(n, dir); k += s * pow(max(q, 0.0), 14.0) * 0.38 * o; k = mix(k, s * 1.12, smoothstep(0.9882, 0.9893, q) * o);
        gl_FragColor = vec4(k, 1.0);
      }`,
  }));
  cena.add(domo);

  // nuvens: a quantidade à vista e a cor mudam com o tempo; o vento leva
  const mNuvem = new T.MeshBasicMaterial({ transparent: true, opacity: 0.32, fog: false, depthWrite: false }), nuvens = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), mNuvem, NUVENS * POR_NUVEM);
  nuvens.frustumCulled = false; cena.add(nuvens);
  { const rnd = sorteio(77), o = new T.Object3D(); for (let n = 0; n < NUVENS; n++) { const a = rnd() * 6.28, d = 230 + rnd() * 130, y = 62 + rnd() * 70; for (let k = 0; k < POR_NUVEM; k++) { o.position.set(Math.sin(a) * d + (k - 2) * 11 * Math.cos(a), y + rnd() * 5, Math.cos(a) * d - (k - 2) * 11 * Math.sin(a)); o.scale.set(13 - Math.abs(k - 2) * 3, 3.4, 9); o.updateMatrix(); nuvens.setMatrixAt(n * POR_NUVEM + k, o.matrix); } } }

  // chuva: riscos em volta da câmera, movidos na placa de vídeo
  const n = leve ? 1300 : 3200, b = new Float32Array(n * 6), f = new Float32Array(n * 4), rnd = sorteio(31);
  for (let i = 0; i < n; i++) { const p = [rnd(), rnd(), rnd()]; b.set(p, i * 6); b.set(p, i * 6 + 3); f.set([0, i / n, 1, i / n], i * 4); }
  const gG = new T.BufferGeometry(); gG.setAttribute('position', new T.BufferAttribute(b, 3)); gG.setAttribute('f', new T.BufferAttribute(f, 2));
  const caixas = zonas.flatMap(z => { const k = COBERTOS[z.id], s = Math.sin(z.ry), c = Math.cos(z.ry); return k ? [{ q: new T.Vector4(z.x + k[0] * c + k[1] * s, z.z - k[0] * s + k[1] * c, k[2], k[3]), g: new T.Vector2(s, c) }] : []; });
  while (caixas.length < 2) caixas.push({ q: new T.Vector4(0, 0, -1, -1), g: new T.Vector2(0, 1) });
  const UC = { t: { value: 0 }, q: { value: 0 }, vento: { value: 0 }, cor: { value: cor() }, c: { value: new T.Vector3() }, z: { value: caixas.slice(0, 2).map(x => x.q) }, g: { value: caixas.slice(0, 2).map(x => x.g) } };
  const gotas = new T.LineSegments(gG, new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: UC,
    vertexShader: `attribute vec2 f; varying float v; uniform float t, q, vento; uniform vec3 c; uniform vec4 z[2]; uniform vec2 g[2];
      void main(){
        float cai = t * (17.0 + 5.0 * fract(f.y * 91.7));
        vec3 p = vec3(position.x * 32.0 + vento * cai, position.y * 26.0 - cai, position.z * 32.0);
        p = mod(p - c + vec3(16.0, 13.0, 16.0), vec3(32.0, 26.0, 32.0)) - vec3(16.0, 13.0, 16.0) + c;
        float d = distance(p, c); v = step(f.y, q) * smoothstep(1.0, 4.0, d) * smoothstep(17.0, 10.0, d) * 0.75;
        for (int i = 0; i < 2; i++) { vec2 e = p.xz - z[i].xy; if (p.y < 9.0 && abs(e.x * g[i].y - e.y * g[i].x) < z[i].z && abs(e.x * g[i].x + e.y * g[i].y) < z[i].w) v = 0.0; }
        p += f.x * vec3(-vento, 1.0, 0.0) * 0.85;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: 'varying float v; uniform vec3 cor; void main(){ gl_FragColor = vec4(cor, v); }',
  }));
  gotas.frustumCulled = false; gotas.visible = false; cena.add(gotas);

  let alvo: Ceu | null = null, atual: Ceu | null = null, parado = false, clarao = 0, base = hemi.intensity, proximo = 8, trovao = 0;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vivo: CeuVivo = { mudar: c => { alvo = c; parado = false; if (!atual) { atual = { ...c, sol: [...c.sol] }; pinta(atual); } }, passo, direcao: { x: LUA[0], y: LUA[1], z: LUA[2] }, lampadas: 1 };

  function pinta(c: Ceu) {
    const a = c.altura, n = c.nuvens;
    mistura(meia, pal.entardecer, pal.amanhecer, c.manha);
    if (a < 3) mistura(agora, pal.noite, meia, suave(-13, -2, a)); else mistura(agora, meia, pal.dia, suave(8, 22, a));
    // Nublado: as cores perdem a força; chovendo, escurecem.
    for (const k of ['topo', 'meio', 'baixo', 'horizonte', 'nevoa', 'nuvem'] as const) {
      const x = agora[k], l = (x.r * 0.3 + x.g * 0.59 + x.b * 0.11) * (1 - c.chuva * (k === 'nuvem' ? 0.4 : 0.25));
      x.lerp(cinza.setRGB(l * 0.9, l * 0.96, l * 1.07), n * (k === 'nuvem' ? 0.7 : 0.82));
    }
    for (const [k, v] of [['horizonte', 0.92], ['baixo', 0.88], ['meio', 0.6]] as const) agora[k].lerp(agora.nevoa, Math.max(c.nevoa, c.chuva * 0.7) * v);
    U.a.value.copy(agora.topo); U.b.value.copy(agora.meio); U.c.value.copy(agora.baixo); U.d.value.copy(agora.horizonte); U.s.value.copy(agora.sol); U.e.value = agora.estrelas * Math.max(0, 1 - n * 1.25);
    // O sol dá lugar à lua quando já se pôs; um some antes de o outro aparecer.
    const dia = a > -4, troca = suave(0, 2.5, Math.abs(a + 4)), [x, y, z] = dia ? c.sol : LUA, m = Math.hypot(x, y, z) || 1;
    U.dir.value.set(x / m, y / m, z / m); U.o.value = troca * Math.max(0, 1 - n * 1.1);
    const alto = Math.max(y / m, 0.36), r = Math.hypot(x / m, alto, z / m); Object.assign(vivo.direcao, { x: x / m / r, y: alto / r, z: z / m / r });
    luz.color.copy(agora.sol); luz.intensity = agora.forca * troca * (1 - n * 0.62);
    hemi.color.copy(agora.ceu).lerp(cinza.set('#c3cfe0'), n * 0.45); hemi.groundColor.copy(agora.chao); base = agora.hemi * (1 - n * 0.1 - c.chuva * 0.08);
    const nv = c.nevoa, ch = c.chuva; cena.fog.color.copy(agora.nevoa); cena.fog.near = 60 - 48 * nv - 22 * ch * (1 - nv); cena.fog.far = 260 - 165 * nv - 80 * ch * (1 - nv);
    mNuvem.color.copy(agora.nuvem); mNuvem.opacity = 0.3 + 0.42 * n; nuvens.count = POR_NUVEM * Math.round(4 + (NUVENS - 4) * n);
    UC.q.value = ch; UC.cor.value.copy(agora.nuvem).lerp(cinza.set('#dcecff'), 0.55); gotas.visible = ch > 0.02;
    vivo.lampadas = Math.max(1 - suave(1, 14, a), ch * 0.6, nv * 0.5);
  }

  function passo(t: number, dt: number) {
    domo.position.set(cam.position.x, 0, cam.position.z);
    if (!atual || !alvo) return;
    if (!parado) {
      const k = Math.min(1, dt * 0.9), g = alvo; let falta = 0;
      const vai = (x: number, y: number) => { falta = Math.max(falta, Math.abs(y - x)); return x + (y - x) * k; };
      for (const c of ['altura', 'manha', 'nuvens', 'chuva', 'nevoa', 'raios', 'vento'] as const) atual[c] = vai(atual[c], g[c]);
      atual.sol = atual.sol.map((v, i) => vai(v, g.sol[i])) as Ceu['sol'];
      if (falta < 0.002) { atual = { ...g, sol: [...g.sol] }; parado = true; }
      pinta(atual);
    }
    nuvens.rotation.y += dt * (0.0012 + atual.vento * 0.00012);
    if (gotas.visible) { UC.t.value = t; UC.vento.value = atual.vento * 0.008; UC.c.value.copy(cam.position); }
    // Trovoada: um clarão só, de vez em quando, e o trovão depois. Quem pede menos movimento só ouve.
    if (atual.raios > 0.5) {
      if ((proximo -= dt) < 0) { proximo = 14 + Math.random() * 22; clarao = calmo ? 0 : 1; trovao = 0.8 + Math.random() * 2.2; }
      if (trovao > 0 && (trovao -= dt) <= 0) som('boom', 0.3);
    }
    clarao = Math.max(0, clarao - dt * 2.4); hemi.intensity = base + clarao * clarao * 0.6;
  }
  return vivo;
}
