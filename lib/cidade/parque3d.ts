/* Miolim City — o parque de diversões em 3D (montanha-russa, roda-gigante, carrossel, xícaras, barco viking e torre) e `fazLugares`, que
   monta todos os lugares grandes. Os brinquedos andam pelo relógio comum, com ou sem gente: a peça e quem está nela usam a mesma conta. */

import { caixa } from './avatar';
import { esperaTorre, torre, type ZonaPlanta } from './lugares';
import { TAU, fazAcademia, fazParquinho, fazShopping, kit, noAssento, type Quadro, type ZonaViva } from './lugares3d';
import { fazBairro } from './moradia3d';
import { ASSENTO, type LojaMundo, type Lugar, type Obra } from './vila';

/* eslint-disable @typescript-eslint/no-explicit-any */

export function fazLugares(o: Obra, zonas: ZonaPlanta[], lojas: LojaMundo[]): Required<ZonaViva> {
  const feitas = zonas.map((z): ZonaViva => { const l = lojas.filter(x => x.loja.onde === z.id); return z.id === 'shopping' ? fazShopping(o, z, l) : z.id === 'academia' ? fazAcademia(o, z, l) : z.id === 'parquinho' ? fazParquinho(o, z) : z.id === 'bairro' ? fazBairro(o, z) : fazParque(o, z, l); });
  return { lugares: feitas.flatMap(f => f.lugares), anima: q => feitas.forEach(f => f.anima(q)), moradias: tem => feitas.forEach(f => f.moradias?.(tem)) };
}

const CORES = ['#ff7f8e', '#e9b75f', '#5ad2e6', '#8a6bff', '#6fdc8c'];

/* ---------- Trilho da montanha-russa ---------- */
/** Altura e raio a cada 1/16 de volta, a partir da estação (lado esquerdo de quem entra). */
const ALT = [1.1, 1.1, 5.5, 10.5, 14, 9.5, 5, 9, 5.4, 3.4, 8, 10.2, 6, 3.4, 4.8, 1.1], RAIO = [35, 35, 35, 35, 34, 35, 33, 36, 34, 36, 35, 35, 36, 35, 33, 35];
const PARADA = 8, N = 900;
function trilho(T: any) {
  const curva = new T.CatmullRomCurve3(ALT.map((h, i) => { const a = -Math.PI / 2 + ((i - 0.5) / 16) * TAU; return new T.Vector3(Math.sin(a) * RAIO[i], h, Math.cos(a) * RAIO[i]); }), true, 'centripetal'); curva.arcLengthDivisions = 2000;
  const p: any[] = curva.getSpacedPoints(N).slice(0, N), total = curva.getLength(), ds = total / N;
  const em = (s: number) => { const u = (((s % total) + total) % total) / ds, i = Math.floor(u) % N, k = u - Math.floor(u), a = p[i], b = p[(i + 1) % N], d = p[(i + 2) % N]; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, tx: (b.x - a.x) * (1 - k) + (d.x - b.x) * k, ty: (b.y - a.y) * (1 - k) + (d.y - b.y) * k, tz: (b.z - a.z) * (1 - k) + (d.z - b.z) * k }; };
  // Ponto de parada: o meio do trecho plano da estação. Sobe puxada pela corrente; depois a velocidade vem da altura e freia no fim.
  const inicio = p.reduce((m, q, i) => (q.x < 0 && Math.abs(q.z) < Math.abs(p[m].z) ? i : m), 0) * ds, topo = p.reduce((m, q, i) => (q.y > p[m].y ? i : m), 0) * ds, tempo = [0], resta = (s: number) => total - s;
  for (let i = 0; i < N; i++) { const s = i * ds, abs = (inicio + s) % total, y = em(abs).y, v = abs >= inicio && abs < topo ? 5.5 : Math.sqrt(16 + 15 * Math.max(0, p[Math.round(topo / ds) % N].y - y)); tempo.push(tempo[i] + ds / Math.min(v, 1 + s * 0.9, 1 + resta(s) * 0.55)); }
  const volta = tempo[N], ciclo = volta + PARADA;
  /** Metros andados desde a parada no instante t. */
  const onde = (t: number) => { const c = (t % ciclo) - PARADA; if (c <= 0) return inicio; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (tempo[m] <= c) a = m; else b = m; } return inicio + (a + (c - tempo[a]) / (tempo[b] - tempo[a])) * ds; };
  return { em, onde, total, inicio, espera: (t: number) => { const c = t % ciclo; return c < PARADA - 1 ? 0 : Math.ceil(ciclo - c); } };
}

export function fazParque(o: Obra, z: ZonaPlanta, lojas: LojaMundo[]): ZonaViva {
  const k = kit(o, z), { T, peca, cil, bx, bola, chao } = k, mexe: ((q: Quadro) => void)[] = [];
  k.piso(o.tela(1024, 1024, (c, w) => {
    c.fillStyle = '#6b4f9e'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2);
    for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? '#7658ab' : '#5f4590'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, w / 2, (i / 24) * TAU, ((i + 1) / 24) * TAU); c.fill(); }
    const m = w / 2 / z.r; for (const [x, y, r, f] of [[0, 0, 7, '#c9ad80'], [-15, 9, 7, '#c9766a'], [15, 9, 7, '#639fae'], [-18, -9, 8, '#7fa86c'], [18, -9, 6, '#c9a052'], [0, -19, 9, '#957ab8']] as [number, number, number, string][]) { c.fillStyle = f; c.beginPath(); c.arc(x * m, y * m, r * m, 0, 7); c.fill(); }
    c.strokeStyle = '#ffe2b0'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 28 * m, 0, 7); c.stroke();
  })); k.portal(z.r - 6.4);

  /* --- Montanha-russa: volta por fora do parque --- */
  const tr = trilho(T), lado = (p: { tx: number; tz: number }, d: number) => { const h = Math.hypot(p.tx, p.tz); return [(p.tz / h) * d, (-p.tx / h) * d]; };
  { const n = 260; for (const s of [-0.55, 0.55]) { const pts = Array.from({ length: n }, (_, i) => { const q = tr.em((i / n) * tr.total), [a, b] = lado(q, s); return new T.Vector3(q.x + a, q.y, q.z + b); }); peca(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), n * 2, 0.085, 6, true), '#ff7f8e'); }
    for (let i = 0; i < n; i++) { const q = tr.em((i / n) * tr.total), [a, b] = lado(q, 0.55); k.haste([q.x - a, q.y - 0.05, q.z - b], [q.x + a, q.y - 0.05, q.z + b], 0.05, '#fff3dc', undefined, 5); }
    for (let i = 0; i < 44; i++) { const s = (i / 44) * tr.total, q = tr.em(s); if (q.y < 1.6 || (Math.abs(q.x) < 5.8 && q.z > 0)) continue; k.haste([q.x, 0, q.z], [q.x, q.y - 0.1, q.z], 0.15, i % 2 ? '#e9b75f' : '#5ad2e6'); k.rolo(q.x, q.z, 0.3); }
    for (let s = 0; s < tr.total; s += 1.1) { const q = tr.em(s); if (q.y < 2.7) k.rolo(q.x, q.z, 0.75); } // trecho baixo: não dá para atravessar
    // estação
    peca(caixa(T, 3.4, 0.3, 10, 0.08), '#4d43a6', -32.3, 0.15, 0); for (const d of [-4.6, 4.6]) { k.haste([-31, 0, d], [-31, 4.1, d], 0.13, '#2b2566'); k.rolo(-31, d, 0.25); k.haste([-37.2, 0, d], [-37.2, 4.1, d], 0.13, '#2b2566'); } peca(caixa(T, 7.6, 0.25, 10.6, 0.1), '#ff7f8e', -34, 4.2, 0); peca(caixa(T, 0.3, 1, 7, 0.1), '#171338', -30.1, 4.6, 0); k.letreiro('Montanha-russa', 6.6, 0.8, -29.93, 4.6, 0, Math.PI / 2); k.halo(-32, 3.4, 0, '#ffd9a0', 6);
    const L = 2.15, carros = [0, 1, 2, 3].map(i => { const g = k.grupo(); peca(caixa(T, 1.3, 0.34, 1.95, 0.12), CORES[i], 0, 0.3, 0, g); peca(caixa(T, 1.3, 0.62, 0.2, 0.08), CORES[i], 0, 0.7, -0.86, g); peca(caixa(T, 1.1, 0.14, 0.7, 0.05), '#20263f', 0, 0.5, -0.3, g); peca(caixa(T, 1.3, 0.34, 0.22, 0.08), CORES[i], 0, 0.55, 0.86, g); if (!i) peca(bola(0.34), CORES[i], 0, 0.42, 0.98, g).scale.set(1.7, 0.8, 0.9); for (const s of [-1, 1]) for (const d of [-0.6, 0.6]) peca(cil(0.15, 0.15, 0.1, 14), '#20263f', s * 0.55, 0.14, d, g).rotation.z = Math.PI / 2; return g; });
    const carro = (i: number, t: number) => { const q = tr.em(tr.onde(t) + (1.5 - i) * L), h = Math.hypot(q.tx, q.tz); return { ...q, ry: Math.atan2(q.tx, q.tz), incl: -Math.atan2(q.ty, h) }; };
    k.brinquedo({ nome: 'Montanha-russa', acao: 'Entrar na montanha-russa', espera: tr.espera, segue: true, alcance: 3 }, 8, -29, 0, (i, t) => {
      const c = carro(i >> 1, t), d = i % 2 ? 0.3 : -0.3, a = Math.cos(c.ry), b = Math.sin(c.ry), up = Math.cos(c.incl), fr = Math.sin(c.incl), alto = 0.6, tras = -0.3; return noAssento(c.x + a * d + b * (fr * alto + up * tras), c.y + up * alto - fr * tras, c.z - b * d + a * (fr * alto + up * tras), c.ry, c.incl);
    });
    mexe.push(q => carros.forEach((g, i) => { const c = carro(i, q.t); g.position.set(c.x, c.y, c.z); g.rotation.set(c.incl, c.ry, 0, 'YXZ'); })); }

  /* --- Roda-gigante --- */
  { const D = -20, EIXO = 13.2, R = 10.8, CAB = 10, volta = 48, roda = k.grupo(0, EIXO, D), ang = (i: number, t: number) => ((i / CAB + t / volta) % 1) * TAU;
    for (const s of [-1, 1]) { peca(new T.TorusGeometry(R, 0.14, 8, 72), '#fff3dc', 0, 0, s * 0.75, roda); peca(new T.TorusGeometry(R * 0.55, 0.09, 8, 50), '#5ad2e6', 0, 0, s * 0.75, roda); for (let i = 0; i < CAB; i++) { const a = (i / CAB) * TAU; k.haste([0, 0, s * 0.75], [Math.sin(a) * R, -Math.cos(a) * R, s * 0.75], 0.08, i % 2 ? '#ff7f8e' : '#e9b75f', roda, 6); } for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; peca(bola(0.17, 8), '*' + ['#ffe2a6', '#ff9fb0', '#8be6f5'][i % 3], Math.sin(a) * R, -Math.cos(a) * R, s * 0.95, roda); } }
    for (let i = 0; i < CAB; i++) { const a = (i / CAB) * TAU; k.haste([Math.sin(a) * R, -Math.cos(a) * R, -0.75], [Math.sin(a) * R, -Math.cos(a) * R, 0.75], 0.07, '#2b2566', roda, 6); } const cubo = peca(cil(0.9, 0.9, 2.6, 24), '#8a6bff', 0, 0, 0, roda); cubo.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) for (const x of [-1, 1]) { k.haste([x * 5.6, 0, D + s * 2.3], [0, EIXO, D + s * 1.4], 0.24, '#4d43a6', undefined, 10); k.rolo(x * 5.6, D + s * 2.3, 0.4); } peca(caixa(T, 6, 0.24, 3.4, 0.08), '#4d43a6', 0, 0.12, D); k.bloco(0, D, 3, 1.5); k.halo(0, EIXO, D, '#ff9fb0', 14);
    const cabines = Array.from({ length: CAB }, (_, i) => { const g = k.grupo(), c = CORES[i % 5]; peca(new T.CylinderGeometry(1.02, 0.78, 0.86, 22, 1, true), o.lam(c, { side: T.DoubleSide }), 0, -1.62, 0, g); peca(cil(0.8, 0.7, 0.1, 22), '#2b2566', 0, -2.03, 0, g); peca(new T.ConeGeometry(1.15, 0.5, 22), c, 0, -0.02, 0, g); for (let n = 0; n < 4; n++) { const a = (n / 4) * TAU + Math.PI / 4; peca(cil(0.03, 0.03, 1.1, 6), '#fff3dc', Math.sin(a) * 0.95, -0.72, Math.cos(a) * 0.95, g); } peca(bx(1.5, 0.1, 0.5), '#fff3dc', 0, -1.56, -0.22, g); return g; });
    k.brinquedo({ nome: 'Roda-gigante', acao: 'Entrar na roda-gigante' }, CAB * 2, 0, D + 5, (i, t) => { const a = ang(i >> 1, t); return { x: Math.sin(a) * R + (i % 2 ? 0.36 : -0.36), y: EIXO - Math.cos(a) * R - 1.51 - ASSENTO, z: D - 0.1, ry: 0, incl: 0 }; });
    mexe.push(q => { roda.rotation.z = ang(0, q.t); cabines.forEach((g, i) => { const a = ang(i, q.t); g.position.set(Math.sin(a) * R, EIXO - Math.cos(a) * R, D); }); }); }

  /* --- Carrossel --- */
  { const X = -15, D = 9, n = 10, R = 3.75, giro = (t: number) => (t * 0.5) % TAU, sobe = (i: number, t: number) => 0.24 * Math.sin(t * 2.1 + i * 2.1), g = k.grupo(X, 0, D); k.rolo(X, D, 5.1);
    peca(cil(5, 5.15, 0.3, 48), '#4d43a6', X, 0.17, D); peca(cil(4.9, 4.9, 0.06, 48), '#ffe2b0', 0, 0.36, 0, g); peca(cil(0.85, 0.95, 3.9, 20), '#ff7f8e', 0, 2.2, 0, g); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; peca(bx(0.4, 2.2, 0.06), '*#ffe2a6', Math.sin(a) * 0.96, 2.2, Math.cos(a) * 0.96, g).rotation.y = a; }
    for (let i = 0; i < 20; i++) peca(new T.ConeGeometry(5.3, 1.7, 4, 1, false, (i / 20) * TAU, TAU / 20 + 0.004), o.lam(i % 2 ? '#fff3dc' : '#ff7f8e', { side: T.DoubleSide }), 0, 5, 0, g); peca(new T.CylinderGeometry(5.3, 5.3, 0.55, 40, 1, true), o.lam('#e9b75f', { side: T.DoubleSide }), 0, 3.95, 0, g); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; peca(bola(0.12, 8), '*#fff6cf', Math.sin(a) * 5.36, 3.95, Math.cos(a) * 5.36, g); } peca(bola(0.3), '*#ffd27a', 0, 5.95, 0, g);
    const cavalos = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU, c = ['#fff6ee', '#f0c9a0', '#c9b3f5', '#ffc3cd', '#b5ecf5'][i % 5], s = CORES[i % 5], h = k.grupo(Math.sin(a) * R, 0, Math.cos(a) * R, g); peca(cil(0.035, 0.035, 3.6, 8), '#ffd27a', 0, 1, 0.3, h);
      peca(bola(0.3), c, 0, 0, 0, h).scale.set(0.8, 0.85, 1.75); const p = peca(cil(0.13, 0.2, 0.62, 12), c, 0, 0.34, 0.5, h); p.rotation.x = 0.55; peca(bola(0.17), c, 0, 0.62, 0.74, h).scale.set(0.8, 0.85, 1.45); peca(bx(0.07, 0.62, 0.14), s, 0, 0.44, 0.36, h).rotation.x = 0.55; peca(caixa(T, 0.5, 0.1, 0.55, 0.04), s, 0, 0.26, -0.08, h); peca(new T.ConeGeometry(0.09, 0.55, 8), s, 0, -0.05, -0.62, h).rotation.x = 0.5;
      for (const x of [-1, 1]) { peca(cil(0.065, 0.05, 0.6, 8), c, x * 0.14, -0.38, 0.38, h).rotation.x = -0.6; peca(cil(0.065, 0.05, 0.6, 8), c, x * 0.14, -0.38, -0.36, h).rotation.x = 0.5; peca(new T.ConeGeometry(0.045, 0.12, 8), c, x * 0.08, 0.8, 0.64, h); peca(bola(0.03, 8), '#1b1720', x * 0.12, 0.66, 0.84, h); }
      h.rotation.y = a + Math.PI / 2; return h;
    });
    k.brinquedo({ nome: 'Carrossel', acao: 'Subir no carrossel', segue: true }, n, X + 5.2, D + 4.6, (i, t) => { const a = giro(t) + (i / n) * TAU; return { x: X + Math.sin(a) * R, y: 1.25 + sobe(i, t) + 0.31 - ASSENTO, z: D + Math.cos(a) * R, ry: a + Math.PI / 2, incl: 0 }; });
    k.halo(X, 3.4, D, '#ffd27a', 11); mexe.push(q => { g.rotation.y = giro(q.t); cavalos.forEach((h, i) => (h.position.y = 1.25 + sobe(i, q.t))); }); }

  /* --- Xícaras --- */
  { const X = 15, D = 9, n = 5, R = 3, prato = (t: number) => (t * 0.5) % TAU, propria = (i: number, t: number) => ((i % 2 ? 1 : -1) * (t * 1.3) + i) % TAU, g = k.grupo(X, 0, D); k.rolo(X, D, 5);
    peca(cil(4.9, 5.05, 0.26, 48), '#4d43a6', X, 0.15, D); peca(cil(4.75, 4.75, 0.06, 48), '#c9f0e2', 0, 0.31, 0, g); peca(bola(0.8, 22), '#fff6ee', 0, 1.05, 0, g).scale.y = 0.9; peca(cil(0.5, 0.6, 0.14, 20), '#ff8fb0', 0, 1.72, 0, g); peca(bola(0.16), '#ff8fb0', 0, 1.88, 0, g); k.haste([0.6, 1, 0], [1.25, 1.55, 0], 0.13, '#fff6ee', g); const asa = peca(new T.TorusGeometry(0.42, 0.09, 8, 20), '#fff6ee', -0.85, 1.1, 0, g); asa.scale.x = 0.8;
    const xic = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, x = k.grupo(Math.sin(a) * R, 0.34, Math.cos(a) * R, g), c = CORES[i]; peca(cil(1.25, 1.05, 0.07, 28), '#fff6ee', 0, 0.05, 0, x); peca(new T.CylinderGeometry(1.1, 0.72, 0.95, 28, 1, true), o.lam(c, { side: T.DoubleSide }), 0, 0.56, 0, x); peca(cil(0.74, 0.72, 0.06, 24), c, 0, 0.12, 0, x); const b = peca(new T.TorusGeometry(1.1, 0.06, 8, 32), '#fff6ee', 0, 1.04, 0, x); b.rotation.x = Math.PI / 2; const h = peca(new T.TorusGeometry(0.3, 0.075, 8, 18), c, 1.18, 0.62, 0, x); h.scale.y = 1.15; peca(cil(0.05, 0.05, 0.5, 8), '#fff6ee', 0, 0.4, 0, x); peca(cil(0.26, 0.26, 0.05, 20), '#fff6ee', 0, 0.66, 0, x); return x; });
    k.brinquedo({ nome: 'Xícaras malucas', acao: 'Entrar em uma xícara' }, n * 2, X - 5.2, D + 4.6, (i, t) => { const c = i >> 1, a = prato(t) + (c / n) * TAU, b = prato(t) + propria(c, t) + (i % 2) * Math.PI; return { x: X + Math.sin(a) * R + Math.sin(b) * 0.46, y: 0.62, z: D + Math.cos(a) * R + Math.cos(b) * 0.46, ry: b + Math.PI, incl: 0 }; });
    k.halo(X, 2.4, D, '#8be6f5', 9); mexe.push(q => { g.rotation.y = prato(q.t); xic.forEach((x, i) => (x.rotation.y = propria(i, q.t))); }); }

  /* --- Barco viking --- */
  { const X = -18, D = -9.5, EIXO = 7.4, C = 5.5, ang = (t: number) => Math.sin(t * 1.15) * 0.92, g = k.grupo(X, EIXO, D), alto = C - 0.5;
    for (const s of [-1, 1]) { for (const x of [-1, 1]) { k.haste([X + x * 3.2, 0, D + s * 1.75], [X, EIXO, D + s * 1.35], 0.18, '#4d43a6', undefined, 10); k.rolo(X + x * 3.2, D + s * 1.75, 0.35); } for (const x of [-1, 1]) k.haste([0, 0, s * 0.95], [x * 2.4, -alto + 0.3, s * 0.8], 0.08, '#fff3dc', g, 6); } const e = peca(cil(0.26, 0.26, 3, 16), '#e9b75f', X, EIXO, D); e.rotation.x = Math.PI / 2; peca(caixa(T, 9, 0.16, 4, 0.06), '#4d43a6', X, 0.1, D); k.bloco(X, D, 4.6, 1.5);
    // casco em gomos, mais alto nas pontas
    for (let i = -6; i <= 6; i++) { const x = i * 0.62, sobe = (i / 6) ** 2, w = 1.9 - sobe * 1.1; peca(bx(0.66, 0.85, w), i % 2 ? '#a8683f' : '#8a5230', x, -C - 0.05 + sobe * 0.75, 0, g).rotation.z = i * 0.055; for (const s of [-1, 1]) peca(bx(0.66, 0.13, 0.13), '#ffd27a', x, -C + 0.5 + sobe * 0.9, s * w / 2, g).rotation.z = i * 0.07; }
    for (const s of [-1, 1]) { k.haste([s * 3.9, -C + 0.7, 0], [s * 4.7, -C + 2.1, 0], 0.17, '#8a5230', g); const p = peca(bola(0.36), '#6fdc8c', s * 4.85, -C + 2.3, 0, g); p.scale.x = 1.4; for (const q of [-1, 1]) peca(bola(0.07, 8), '#1b1720', s * 5.05, -C + 2.45, q * 0.24, g); peca(new T.ConeGeometry(0.1, 0.34, 8), '#ffd27a', s * 4.75, -C + 2.72, 0, g); }
    const us = [-2.15, -1.05, 1.05, 2.15]; for (const u of us) peca(caixa(T, 0.5, 0.12, 1.5, 0.05), '#ff7f8e', u, -alto + (u / 6) ** 2, 0, g);
    k.brinquedo({ nome: 'Barco viking', acao: 'Embarcar no barco viking' }, 8, X, D + 4.2, (i, t) => { const u = us[i >> 1], v = -alto + (u / 6) ** 2 + 0.06, a = ang(t), s = u < 0 ? 1 : -1, w = i % 2 ? 0.4 : -0.4; return noAssento(X + u * Math.cos(a) - v * Math.sin(a), EIXO + u * Math.sin(a) + v * Math.cos(a), D + w, s * Math.PI / 2, -a * s); });
    k.halo(X, EIXO, D, '#6fdc8c', 6); mexe.push(q => (g.rotation.z = ang(q.t))); }

  /* --- Torre --- */
  { const X = 18, D = -9.5, g = k.grupo(X, 0, D); peca(cil(2.7, 2.9, 0.3, 32), '#4d43a6', X, 0.17, D); k.rolo(X, D, 2.7); for (const a of [-1, 1]) for (const b of [-1, 1]) k.haste([X + a * 0.6, 0, D + b * 0.6], [X + a * 0.6, 22, D + b * 0.6], 0.12, '#fff3dc'); for (let y = 1; y < 22; y += 1.5) for (const a of [0, 1, 2, 3]) { const r = (a * Math.PI) / 2, x = X + Math.sin(r) * 0.6, d = D + Math.cos(r) * 0.6, q = peca(bx(1.2, 0.1, 0.08), y % 2 ? '#ff7f8e' : '#5ad2e6', x, y, d); q.rotation.y = r; q.rotation.z = a % 2 ? 0.7 : -0.7; }
    peca(new T.ConeGeometry(1.5, 1.5, 4), '#ff7f8e', X, 22.8, D).rotation.y = Math.PI / 4; peca(bola(0.4), '*#ffd27a', X, 23.8, D); k.halo(X, 23.8, D, '#ffd27a', 9);
    peca(caixa(T, 2.1, 0.4, 2.1, 0.12), '#8a6bff', 0, 0.55, 0, g); for (let n = 0; n < 4; n++) { const a = (n * Math.PI) / 2; const s = peca(caixa(T, 2, 0.14, 0.6, 0.05), CORES[n], Math.sin(a) * 1.35, 0.84, Math.cos(a) * 1.35, g), c = peca(caixa(T, 2, 1.3, 0.14, 0.05), CORES[n], Math.sin(a) * 1.02, 1.45, Math.cos(a) * 1.02, g); s.rotation.y = c.rotation.y = a; }
    k.brinquedo({ nome: 'Torre Miolim', acao: 'Sentar na torre', espera: esperaTorre }, 8, X, D + 4.6, (i, t) => { const a = ((i >> 1) * Math.PI) / 2, d = i % 2 ? 0.48 : -0.48; return { x: X + Math.sin(a) * 1.4 + Math.cos(a) * d, y: torre(t) + 0.92 - ASSENTO, z: D + Math.cos(a) * 1.4 - Math.sin(a) * d, ry: a, incl: 0 }; });
    mexe.push(q => (g.position.y = torre(q.t))); }

  /* --- Praça do meio, bancos, balões e luzes --- */
  peca(cil(1.5, 1.7, 0.5, 28), '#8a6bff', 0, 0.3, 1); k.rolo(0, 1, 1.7); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.3 + (i % 3) * 0.42, y = 3 + (i % 4) * 0.5; k.haste([0, 0.5, 1], [Math.sin(a) * r, y, 1 + Math.cos(a) * r], 0.012, '#ffffff', undefined, 4); peca(bola(0.42), CORES[i % 5], Math.sin(a) * r, y + 0.4, 1 + Math.cos(a) * r).scale.y = 1.15; }
  for (const [x, d, a] of [[-4.4, 3.6, 0.9], [4.4, 3.6, -0.9], [-4.4, -2, 2.2], [4.4, -2, -2.2], [7, 25, -0.4], [-24, 1, 1.57], [24, 1, -1.57]]) k.banco(x, d, a, CORES[Math.abs(Math.round(x)) % 5]);
  for (const [x, d] of [[-7, 17], [7, 17], [-24, -20], [24, -20], [-9, -9], [9, -9], [-26, 14], [26, 14]]) k.poste(x, d);
  // bandeirinhas entre os postes da entrada
  for (let i = 1; i < 14; i++) { const u = i / 14, x = -7 + u * 14, f = peca(new T.ConeGeometry(0.24, 0.5, 3), CORES[i % 5], x, 4.4 - Math.sin(u * Math.PI) * 0.7, 17); f.rotation.x = Math.PI; f.scale.z = 0.2; }
  k.lojas(lojas);
  return k.pronto(q => mexe.forEach(f => f(q)));
}
