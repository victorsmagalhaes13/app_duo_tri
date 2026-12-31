/* Miolim City — desenho 3D do shopping, da academia e do parquinho, e o `kit` que monta qualquer lugar grande (posição e textos em
   lugares.ts; o parque de diversões está em parque3d.ts). Tudo que não se mexe é fundido em poucas malhas (`fundir`), então o lugar
   pode ter centenas de peças. Coordenadas locais: +z é a entrada, virada para a cidade. */

import { caixa, type Postura } from './avatar';
import { LOJAS } from './convivencia';
import type { AtividadeId } from './jardins';
import type { Brinquedo, Mov, ZonaPlanta } from './lugares';
import type { ImovelId } from './moradia';
import { ASSENTO, fazLoja, vendedores, type LojaMundo, type Lugar, type Obra } from './vila';

/* eslint-disable @typescript-eslint/no-explicit-any */

export const TAU = Math.PI * 2;
type V3 = { x: number; y: number; z: number };
export type Quadro = { t: number; dt: number; ex: number; ez: number; cam: V3 };
/** moradias = quais imóveis são de quem joga aqui (só o bairro). */
export type ZonaViva = { lugares: Lugar[]; anima: (q: Quadro) => void; moradias?: (tem: ImovelId[]) => void };

/** Junta as malhas de cor lisa de `g` em poucas, com a cor nos vértices. Ficam de fora textura, transparência e InstancedMesh. */
export function fundir(T: any, g: any) {
  g.updateMatrixWorld(true);
  const inv = new T.Matrix4().copy(g.matrixWorld).invert(), m4 = new T.Matrix4(), m3 = new T.Matrix3(), v = new T.Vector3(), potes = new Map<string, any[]>(), soltas: any[] = [];
  // Grupo que se move por conta própria (`kit.grupo`) dentro de outro fica de fora: é fundido à parte.
  const anda = (o: any) => { junta(o); for (const f of o.children) if (!f.userData.movel) anda(f); };
  const junta = (o: any) => {
    if (!o.isMesh || o.isInstancedMesh || o.material.map || o.material.transparent) return;
    const k = [o.material.isMeshBasicMaterial ? 'luz' : 'cor', o.material.side, o.material.isMeshBasicMaterial || !o.castShadow ? 0 : 1].join();
    (potes.get(k) || potes.set(k, []).get(k)!).push(o); soltas.push(o);
  };
  anda(g);
  const prontas = [...potes.values()].map(l => {
    let nv = 0, ni = 0; for (const o of l) { nv += o.geometry.attributes.position.count; ni += (o.geometry.index || o.geometry.attributes.position).count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), cor = new Float32Array(nv * 3), idx = new Uint32Array(ni); let a = 0, b = 0;
    for (const o of l) {
      const p = o.geometry.attributes.position, n = o.geometry.attributes.normal, i = o.geometry.index, c = o.material.color; m4.multiplyMatrices(inv, o.matrixWorld); m3.getNormalMatrix(m4);
      for (let k = 0; k < p.count; k++) { const q = (a + k) * 3; v.fromBufferAttribute(p, k).applyMatrix4(m4).toArray(pos, q); v.fromBufferAttribute(n, k).applyMatrix3(m3).normalize().toArray(nor, q); cor[q] = c.r; cor[q + 1] = c.g; cor[q + 2] = c.b; }
      const t = (i || p).count; for (let k = 0; k < t; k++) idx[b + k] = a + (i ? i.getX(k) : k);
      a += p.count; b += t;
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('color', new T.BufferAttribute(cor, 3)); geo.setIndex(new T.BufferAttribute(idx, 1));
    const luz = l[0].material.isMeshBasicMaterial, m = new T.Mesh(geo, new (luz ? T.MeshBasicMaterial : T.MeshLambertMaterial)({ vertexColors: true, side: l[0].material.side })); m.castShadow = !luz && l[0].castShadow; m.receiveShadow = !luz; return m;
  });
  soltas.forEach(o => o.parent.remove(o)); prontas.forEach(m => g.add(m));
}

/** Ferramentas para montar um lugar: `fixo` guarda o que não se mexe; `grupo()` cria uma peça que se move. */
export function kit(o: Obra, z: ZonaPlanta) {
  const { T } = o, raiz = new T.Group(), fixo = new T.Group(), chaos = new T.Group(), lojasG = new T.Group(), local = new T.Group(), lugares: Lugar[] = [], movel: any[] = [], S = Math.sin(z.ry), C = Math.cos(z.ry);
  local.position.set(z.x, 0, z.z); local.rotation.y = z.ry; local.add(fixo, chaos); raiz.add(local, lojasG); o.cena.add(raiz);
  const L = (x: number, y: number): [number, number] => [z.x + x * C + y * S, z.z - x * S + y * C];
  const mats: Record<string, any> = {}, cor = (c: string) => (mats[c] ||= o.lam(c)), brilho = (c: string) => (mats['*' + c] ||= o.luz(c));
  const peca = (geo: any, m: any, x = 0, y = 0, d = 0, pai = fixo) => { const p = o.add(geo, typeof m === 'string' ? (m[0] === '*' ? brilho(m.slice(1)) : cor(m)) : m, x, y, d, pai); p.castShadow = p.receiveShadow = true; return p; };
  const cil = (a: number, b: number, h: number, s = 18) => new T.CylinderGeometry(a, b, h, s), bx = (w: number, h: number, d: number) => new T.BoxGeometry(w, h, d), bola = (r: number, s = 16) => new T.SphereGeometry(r, s, Math.round(s * 0.75));
  /** Peça deitada no chão. */
  const chao = (geo: any, m: any, x: number, y: number, d: number, giro = 0) => { const p = peca(geo, m, x, y, d); p.rotation.set(-Math.PI / 2, giro, 0, 'YXZ'); p.castShadow = false; return p; };
  const rolo = (x: number, d: number, r: number) => { const [a, b] = L(x, d); o.rolo(a, b, r); }, bloco = (x: number, d: number, w: number, p: number, giro = 0) => { const [a, b] = L(x, d); o.bloco(a, b, w, p, z.ry + giro); }, halo = (x: number, y: number, d: number, c = '#ffc46b', t = 4) => { const [a, b] = L(x, d); o.halo(a, y, b, c, t); };
  /** Haste entre dois pontos. */
  const haste = (a: number[], b: number[], r: number, m: any, pai = fixo, s = 8) => { const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), p = peca(cil(r, r, v.length(), s), m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, pai); p.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); return p; };
  const grupo = (x = 0, y = 0, d = 0, pai = local) => { const g = new T.Group(); g.userData.movel = true; pai.add(g); movel.push([g, x, y, d]); return g; };
  /** Lugar parado em (x, d), olhando para `ang`; ao levantar, a pessoa fica `sai` metros à frente (negativo = atrás). */
  const lugar = (x: number, d: number, ang: number, sai: number, extra: { atividade?: AtividadeId; postura?: Postura } = {}) => { const [a, b] = L(x, d), [sx, sz] = L(x + Math.sin(ang) * sai, d + Math.cos(ang) * sai); const l: Lugar = { x: a, z: b, ry: z.ry + ang, sx, sz, dentro: -1, ...extra }; lugares.push(l); return l; };
  /** Brinquedo de `n` lugares: `mov(i, t, dentro)` em coordenadas locais; (px, pz) = a porta; os pontos de rede ficam em grade a partir dela. */
  const brinquedo = (b: Omit<Brinquedo, 'porta' | 'mov' | 'alcance'> & { alcance?: number }, n: number, px: number, pz: number, mov: (i: number, t: number, dentro: number) => Mov, extra: { postura?: Postura; saida?: [number, number] } = {}) => {
    const [ax, az] = L(px, pz), col = Math.min(n, 5), [sx, sz] = extra.saida ? L(...extra.saida) : [ax, az], meus: Lugar[] = [];
    for (let i = 0; i < n; i++) {
      const [x, d] = L(px + ((i % col) - (col - 1) / 2) * 0.6, pz + Math.floor(i / col) * 0.6);
      meus.push({ x, z: d, ry: z.ry, sx, sz, postura: extra.postura, dentro: -1, brinquedo: { ...b, alcance: b.alcance || 2.4, porta: { x: ax, z: az }, mov: (t, q) => { const m = mov(i, t, q), [a, c] = L(m.x, m.z); return { ...m, x: a, z: c, ry: m.ry + z.ry }; } } });
    }
    lugares.push(...meus);
    chao(new T.RingGeometry(1.05, 1.28, 36), '*' + z.cor, px, 0.092, pz);
    return meus;
  };
  const banco = (x: number, d: number, ang: number, c: string) => { const p = peca(caixa(T, 2.6, 0.16, 0.75, 0.07), c, x, ASSENTO - 0.02, d); p.rotation.y = ang; peca(bx(2.1, 0.42, 0.5), '#2a2466', x, 0.2, d).rotation.y = ang; bloco(x, d, 1.4, 0.45, ang); for (const s of [-0.62, 0.62]) lugar(x + Math.cos(ang) * s, d - Math.sin(ang) * s, ang, 1.05); };
  const poste = (x: number, d: number) => { peca(cil(0.07, 0.11, 4.4, 10), '#2b2566', x, 2.2, d); peca(bola(0.32), '*#ffe2a6', x, 4.55, d); halo(x, 4.55, d, '#ffc46b', 4.2); rolo(x, d, 0.25); };
  const letreiro = (texto: string, w: number, h: number, x: number, y: number, d: number, giro = 0, fundo = '#171338') => { const map = o.tela(1024, Math.round((1024 * h) / w), (c, a, b) => { c.fillStyle = fundo; c.fillRect(0, 0, a, b); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; o.escreve(c, texto, a / 2, b * 0.54, a * 0.92, b * 0.66); }), q = o.add(new T.PlaneGeometry(w, h), o.luz('#ffffff', { map }), x, y, d, chaos); q.rotation.y = giro; return q; };
  /** Portal da entrada, com o nome dos dois lados. */
  const portal = (d: number) => {
    for (const s of [-1, 1]) { peca(caixa(T, 0.9, 4.8, 0.9, 0.18), '#2b2566', s * 4.6, 2.4, d); peca(caixa(T, 1.3, 0.5, 1.3, 0.14), z.cor, s * 4.6, 0.25, d); peca(bola(0.55), '*' + z.cor, s * 4.6, 5.2, d); rolo(s * 4.6, d, 0.75); halo(s * 4.6, 5.2, d, z.cor, 3.6); }
    peca(caixa(T, 9.4, 1.5, 0.44, 0.18), '#171338', 0, 5.3, d); peca(bx(9, 0.09, 0.5), '*' + z.cor, 0, 4.52, d); letreiro(z.nome, 8.8, 1.2, 0, 5.3, d + 0.24); letreiro(z.nome, 8.8, 1.2, 0, 5.3, d - 0.24, Math.PI);
  };
  const piso = (map: any) => { const p = o.add(new T.CircleGeometry(z.r, 72), o.lam('#ffffff', { map }), 0, 0.058, 0, chaos); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; chao(new T.RingGeometry(z.r - 0.5, z.r - 0.1, 80), '*' + z.cor, 0, 0.075, 0); };
  let gente: ((dt: number, x: number, d: number) => void) | null = null;
  const lojas = (l: LojaMundo[]) => { const ob: Obra = { ...o, cena: lojasG, add: (g, m, x, y, d, pai) => o.add(g, m, x, y, d, pai || lojasG) }; l.forEach(x => fazLoja(ob, x, true)); gente = vendedores(o, l, 24); };
  /** Fecha a montagem: funde o que é parado e devolve a animação, que esconde o lugar de quem está longe. */
  const pronto = (mexe: (q: Quadro, px: number, pz: number) => void = () => {}): ZonaViva => {
    [fixo, lojasG].forEach(g => fundir(T, g));
    for (const [g, x, y, d] of movel) { fundir(T, g); g.position.set(x, y, d); }
    return { lugares, anima(q) {
      const dx = q.ex - z.x, dz = q.ez - z.z; gente?.(q.dt, q.ex, q.ez);
      raiz.visible = Math.hypot(dx, dz) < z.r + 85 || Math.hypot(q.cam.x - z.x, q.cam.z - z.z) < z.r + 85;
      if (raiz.visible) mexe(q, dx * C - dz * S, dx * S + dz * C);
    } };
  };
  return { T, o, z, L, cor, peca, cil, bx, bola, chao, rolo, bloco, halo, haste, grupo, lugar, brinquedo, banco, poste, letreiro, portal, piso, lojas, pronto, raiz, fixo };
}
export type Kit = ReturnType<typeof kit>;

/** Pés de quem está sentado no ponto (x, y, z), com o corpo inclinado. */
export function noAssento(x: number, y: number, z: number, ry: number, incl: number): Mov { const s = Math.sin(incl) * ASSENTO; return { x: x - Math.sin(ry) * s, y: y - Math.cos(incl) * ASSENTO, z: z - Math.cos(ry) * s, ry, incl }; }
/** De 0 a 1 enquanto alguém está em um dos lugares; volta a 0 devagar quando esvazia. */
export const embalo = (l: Lugar[]) => { let k = 0; return (dt: number) => (k += ((l.some(x => (x.dentro ?? -1) >= 0) ? 1 : 0) - k) * Math.min(1, dt * 0.9)); };

const ladrilho = (o: Obra, r: number, a: string[], junta: string, lado = 2) => o.tela(1024, 1024, (c, w) => { const n = Math.round((r * 2) / lado), k = w / n; c.fillStyle = junta; c.fillRect(0, 0, w, w); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = a[(i * 3 + j * 5 + ((i * j) % 2)) % a.length]; c.fillRect(i * k + 1, j * k + 1, k - 2, k - 2); } });

/* ================= Shopping ================= */

const SX = 25, SZ0 = -24, SZ1 = 15;
/** As dez vagas: três de cada lado e quatro no fundo. */
const vagas: [x: number, z: number, ry: number][] = [[-21.3, 9.4, Math.PI / 2], [-21.3, -0.4, Math.PI / 2], [-21.3, -10.2, Math.PI / 2], [-14.4, -20.8, 0], [-4.8, -20.8, 0], [4.8, -20.8, 0], [14.4, -20.8, 0], [21.3, -10.2, -Math.PI / 2], [21.3, -0.4, -Math.PI / 2], [21.3, 9.4, -Math.PI / 2]];
/** Lojas de cada lugar, já no mundo. */
export function lojasDasZonas(zonas: ZonaPlanta[]): LojaMundo[] {
  return zonas.flatMap(z => LOJAS.filter(l => l.onde === z.id).flatMap((loja, i) => {
    const v = z.id === 'shopping' ? vagas[i] : z.id === 'parque' ? [-11, 24, 0.5] : [-13, 6.2, Math.PI / 2]; if (!v) return [];
    const [x, d, a] = v, S = Math.sin(z.ry), C = Math.cos(z.ry), em = (u: number, w: number) => [z.x + u * C + w * S, z.z - u * S + w * C], [wx, wz] = em(x, d), [px, pz] = em(x + Math.sin(a) * 4.2, d + Math.cos(a) * 4.2);
    return [{ loja, x: wx, z: wz, ry: z.ry + a, px, pz }];
  }));
}

export function fazShopping(o: Obra, z: ZonaPlanta, lojas: LojaMundo[]): ZonaViva {
  const k = kit(o, z), { T, peca, cil, bx, bola, chao } = k, meio = (SZ0 + SZ1) / 2, fundo = SZ1 - SZ0, claro = '#f4ead8', roxo = '#4d43a6';
  k.piso(ladrilho(o, z.r, ['#5a4fb4', '#5349b0', '#4b41a5'], '#3f3690', 2.4)); k.portal(z.r - 7);
  const dentro = o.tela(512, 512, (c, w) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { c.fillStyle = (i + j) % 2 ? '#c4b6ac' : '#ad9c96'; c.fillRect((i * w) / 16, (j * w) / 16, w / 16, w / 16); } c.strokeStyle = '#3f93a8'; c.lineWidth = 5; c.strokeRect(120, 120, w - 240, w - 240); });
  chao(new T.PlaneGeometry(SX * 2, fundo), o.lam('#ffffff', { map: dentro }), 0, 0.07, meio);
  // paredes de fora e fachada, com vidro dos dois lados da entrada
  peca(bx(SX * 2, 7.4, 0.4), claro, 0, 3.7, SZ0); for (const s of [-1, 1]) peca(bx(0.4, 7.4, fundo), claro, s * SX, 3.7, meio);
  for (const s of [-1, 1]) {
    peca(bx(SX - 6, 1.1, 0.5), roxo, s * (SX + 6) / 2, 0.6, SZ1); peca(bx(SX - 6, 2.3, 0.5), claro, s * (SX + 6) / 2, 6.25, SZ1);
    const vidro = o.add(new T.PlaneGeometry(SX - 6, 4), o.lam('#8be6f5', { transparent: true, opacity: 0.32, side: T.DoubleSide, depthWrite: false }), s * (SX + 6) / 2, 3.1, SZ1, k.fixo); vidro.castShadow = false;
    for (let i = 0; i < 6; i++) peca(bx(0.22, 7.4, 0.6), roxo, s * (6 + i * 3.8), 3.7, SZ1);
    for (let i = 0; i < 2; i++) k.bloco(s * (10.75 + i * 9.5), SZ1, 4.75, 0.35);
    for (let i = 0; i < 4; i++) k.bloco(s * SX, SZ0 + 4.9 + i * 9.75, 4.9, 0.3, Math.PI / 2);
    for (let i = 0; i < 3; i++) k.bloco(s * (4.2 + i * 8.4), SZ0, 4.2, 0.3);
  }
  peca(bx(12.4, 1.6, 0.6), roxo, 0, 6.6, SZ1); peca(caixa(T, 17, 2.9, 0.8, 0.3), '#171338', 0, 9, SZ1); peca(bx(16.4, 0.14, 0.9), '*#ff7f8e', 0, 7.52, SZ1); peca(bx(16.4, 0.14, 0.9), '*#e9b75f', 0, 10.48, SZ1); k.letreiro('Shopping Miolim', 16, 2.4, 0, 9, SZ1 + 0.42);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.halo(s * (8 + i * 4.6), 7, SZ1 + 0.6, ['#e9b75f', '#ff7f8e', '#5ad2e6'][i % 3], 3);
  // teto: some para quem está dentro, senão taparia a câmera
  const teto = k.grupo(); peca(bx(SX * 2 + 1, 0.4, 9), roxo, 0, 7.6, SZ0 + 4, teto); peca(bx(SX * 2 + 1, 0.4, 5), roxo, 0, 7.6, SZ1 - 2, teto); for (const s of [-1, 1]) peca(bx(9.5, 0.4, fundo - 12), roxo, s * (SX - 4.4), 7.6, meio + 2, teto);
  for (let i = 0; i < 7; i++) peca(bx(0.3, 0.3, fundo - 12), '#fff6e6', -15.6 + i * 5.2, 8 + (3 - Math.abs(i - 3)) * 0.75, meio + 2, teto);
  const claraboia = o.add(new T.CylinderGeometry(42.6, 42.6, fundo - 12, 20, 1, true, -0.377, 0.754), o.lam('#8be6f5', { transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false }), 0, -31.8, meio + 2, teto); claraboia.rotation.x = -Math.PI / 2;
  // jardim do centro, com banco em volta
  peca(cil(1.9, 2.1, 0.6, 30), roxo, 0, 0.36, -5); chao(new T.CircleGeometry(1.8, 28), '#23a184', 0, 0.67, -5); peca(cil(0.2, 0.34, 3.2, 10), '#7a4a55', 0, 2.1, -5); for (const [x, y, d, r] of [[0, 4.5, 0, 1.5], [1.1, 3.9, 0.5, 1.05], [-1, 4, -0.5, 1.1], [0.2, 3.7, -1.1, 0.9]]) peca(new T.IcosahedronGeometry(r, 2), x ? '#3fbf83' : '#63d69b', x, y, -5 + d);
  const anel = chao(new T.RingGeometry(2.2, 3, 40), o.lam('#e9b75f', { side: T.DoubleSide }), 0, ASSENTO + 0.06, -5); anel.castShadow = true; peca(new T.CylinderGeometry(2.7, 2.7, 0.44, 36, 1, true), o.lam('#2a2466', { side: T.DoubleSide }), 0, 0.26, -5); k.rolo(0, -5, 2.95);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; k.lugar(Math.sin(a) * 2.65, -5 + Math.cos(a) * 2.65, a, 1.2); }
  // praça de alimentação
  const cores = ['#ff7f8e', '#e9b75f', '#5ad2e6'];
  [[-9.5, -9.5], [9.5, -9.5], [-9.5, -1], [9.5, -1], [-9.5, 7.5], [9.5, 7.5]].forEach(([x, d], i) => {
    peca(cil(0.95, 0.95, 0.07, 28), '#ffffff', x, 0.8, d); peca(cil(0.08, 0.34, 0.76, 12), '#2a2466', x, 0.42, d); peca(cil(0.09, 0.07, 0.2, 12), cores[(i + 2) % 3], x, 0.94, d); k.rolo(x, d, 0.9);
    for (let n = 0; n < 4; n++) { const a = Math.PI / 4 + (n * Math.PI) / 2, bxx = x + Math.sin(a) * 1.36, bz = d + Math.cos(a) * 1.36; peca(cil(0.33, 0.3, 0.1, 20), cores[i % 3], bxx, ASSENTO + 0.02, bz); peca(cil(0.07, 0.16, 0.42, 10), '#2a2466', bxx, 0.25, bz); k.rolo(bxx, bz, 0.28); k.lugar(bxx, bz, a + Math.PI, -0.95); }
    k.halo(x, 5.2, d, '#ffd9a0', 4.5);
  });
  // vasos na entrada e carrinhos de compras
  for (const s of [-1, 1]) for (const d of [SZ1 - 1.6, SZ1 + 1.8]) { peca(cil(0.6, 0.45, 0.8, 18), '#ff7f8e', s * 6.9, 0.45, d); peca(new T.IcosahedronGeometry(0.78, 1), '#23a184', s * 6.9, 1.35, d); k.rolo(s * 6.9, d, 0.6); }
  for (let i = 0; i < 4; i++) { const x = 11 + i * 0.6, d = SZ1 + 1.7; peca(bx(0.5, 0.45, 0.8), '#c9c3ee', x, 0.78, d); peca(bx(0.52, 0.06, 0.08), '#ff7f8e', x, 1.08, d + 0.48); for (const s of [-1, 1]) for (const q of [-1, 1]) peca(cil(0.03, 0.03, 0.5, 6), '#2b2566', x + s * 0.2, 0.3, d + q * 0.3); } k.bloco(11.9, SZ1 + 1.7, 1.25, 0.5);
  k.banco(-13, SZ1 + 2.2, 0, '#e9b75f'); k.banco(-18, SZ1 + 2.2, 0, '#5ad2e6'); for (const s of [-1, 1]) k.poste(s * 12, 24);
  k.lojas(lojas);
  return k.pronto((q, x, d) => { const C = Math.cos(z.ry), S = Math.sin(z.ry), cx = q.cam.x - z.x, cz = q.cam.z - z.z, u = cx * C - cz * S, v = cx * S + cz * C, em = (a: number, b: number) => Math.abs(a) < SX + 0.5 && b > SZ0 - 0.5 && b < SZ1 + 1.5; teto.visible = !em(x, d) && !em(u, v); });
}

/* ================= Academia ================= */

export function fazAcademia(o: Obra, z: ZonaPlanta, lojas: LojaMundo[]): ZonaViva {
  const k = kit(o, z), { T, peca, cil, bx, bola, chao } = k, ferro = '#20263f', prata = '#b8bfce';
  k.piso(ladrilho(o, z.r, ['#3f8f7a', '#3a8672', '#459983'], '#2f7564', 2.2)); k.portal(z.r - 6.6);
  const borracha = o.tela(512, 340, (c, w, h) => { c.fillStyle = '#2b3048'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = ['#343a55', '#242942', '#4a5273', '#6fdc8c'][i % 40 === 0 ? 3 : i % 3]; c.fillRect((i * 97.3) % w, (i * 53.7) % h, 2, 2); } c.strokeStyle = '#6fdc8c'; c.lineWidth = 5; c.strokeRect(10, 10, w - 20, h - 20); });
  chao(new T.PlaneGeometry(24, 15), o.lam('#ffffff', { map: borracha }), 2, 0.07, -5);
  // parede do fundo com espelho, colunas e cobertura
  peca(bx(24, 5, 0.4), '#f4ead8', 2, 2.5, -12.4); peca(bx(20, 2.6, 0.08), '#9fdcea', 2, 2.3, -12.16); for (let i = 1; i < 5; i++) peca(bx(0.06, 2.6, 0.1), '#ffffff', -8 + i * 4, 2.3, -12.14); for (let i = 0; i < 3; i++) k.bloco(-6 + i * 8, -12.4, 4.1, 0.3);
  for (const x of [-9.6, 13.6]) for (const d of [-12, 2.2]) { peca(caixa(T, 0.5, 5, 0.5, 0.12), '#6fdc8c', x, 2.5, d); k.rolo(x, d, 0.4); }
  const teto = k.grupo(); peca(bx(25, 0.35, 15.6), '#2b2566', 2, 5.2, -5, teto); peca(bx(25.2, 0.12, 15.8), '*#6fdc8c', 2, 5.42, -5, teto); for (let i = 0; i < 3; i++) k.halo(-6 + i * 8, 4.4, -5, '#d9ffe4', 5);
  // esteiras
  for (let i = 0; i < 4; i++) {
    const x = -7.6 + i * 2.6, d = -9; peca(caixa(T, 1.1, 0.16, 2.3, 0.05), ferro, x, 0.16, d); peca(bx(0.76, 0.02, 2.1), '#4a5273', x, 0.25, d); for (const s of [-1, 1]) { peca(bx(0.12, 0.05, 2.2), '#6fdc8c', x + s * 0.46, 0.26, d); k.haste([x + s * 0.48, 0.2, d + 0.95], [x + s * 0.48, 1.25, d + 1.15], 0.035, prata); k.haste([x + s * 0.48, 1.1, d + 1.1], [x + s * 0.48, 1.1, d + 0.4], 0.028, prata); }
    peca(caixa(T, 1.06, 0.4, 0.14, 0.05), ferro, x, 1.38, d + 1.16).rotation.x = 0.35; peca(bx(0.6, 0.22, 0.02), '*#8be6f5', x, 1.4, d + 1.08).rotation.x = 0.35; k.bloco(x, d, 0.55, 1.15); k.lugar(x, d - 0.1, 0, -1.75, { atividade: 'esteira', postura: 'correr' });
  }
  // bicicletas
  for (let i = 0; i < 3; i++) {
    const x = 4.6 + i * 2.5, d = -9; for (const s of [-0.75, 0.75]) peca(bx(0.75, 0.09, 0.14), ferro, x, 0.12, d + s); k.haste([x, 0.14, d - 0.75], [x, 0.14, d + 0.75], 0.05, prata); const r = peca(cil(0.36, 0.36, 0.08, 26), '#5ad2e6', x, 0.55, d + 0.62); r.rotation.z = Math.PI / 2; peca(cil(0.12, 0.12, 0.1, 16), ferro, x, 0.55, d + 0.62).rotation.z = Math.PI / 2;
    k.haste([x, 0.14, d - 0.1], [x, 1.08, d - 0.14], 0.055, ferro); peca(caixa(T, 0.26, 0.09, 0.32, 0.04), '#ff7f8e', x, 1.1, d - 0.12); k.haste([x, 0.6, d + 0.55], [x, 1.42, d + 0.62], 0.045, ferro); k.haste([x - 0.3, 1.44, d + 0.55], [x + 0.3, 1.44, d + 0.55], 0.03, prata); peca(bx(0.28, 0.2, 0.03), '*#8be6f5', x, 1.6, d + 0.66).rotation.x = 0.3;
    k.bloco(x, d, 0.4, 0.95); k.lugar(x, d - 0.1, 0, -1.6, { atividade: 'bicicleta', postura: 'pedalar' });
  }
  // bancos de peito
  for (let i = 0; i < 3; i++) { const x = -7 + i * 2.9, d = -3.2; peca(caixa(T, 0.56, 0.14, 1.9, 0.05), '#e9b75f', x, 0.52, d); for (const s of [-0.7, 0.7]) peca(bx(0.6, 0.44, 0.1), ferro, x, 0.24, d + s); k.bloco(x, d, 0.3, 0.95); k.lugar(x, d, 0, 1.6, { atividade: 'supino', postura: 'supino' }); }
  // suporte de halteres, com três lugares na frente dele
  for (const y of [0.5, 1]) peca(bx(5.6, 0.07, 0.5), ferro, 7.2, y, -4.6); for (const x of [4.5, 7.2, 9.9]) peca(bx(0.1, 1.05, 0.5), prata, x, 0.55, -4.6);
  for (let i = 0; i < 14; i++) { const x = 4.9 + (i % 7) * 0.76, y = 0.64 + (i > 6 ? 0.5 : 0), r = 0.09 + (i % 7) * 0.008, c = ['#ff7f8e', '#5ad2e6', '#e9b75f'][i % 3]; peca(cil(0.025, 0.025, 0.32, 8), prata, x, y, -4.6).rotation.x = Math.PI / 2; for (const s of [-1, 1]) peca(cil(r, r, 0.09, 14), c, x, y, -4.6 + s * 0.14).rotation.x = Math.PI / 2; } k.bloco(7.2, -4.6, 2.85, 0.3);
  for (let i = 0; i < 3; i++) { chao(new T.CircleGeometry(0.62, 26), '#b99cff', 5.2 + i * 2, 0.08, -2.9); k.lugar(5.2 + i * 2, -2.9, 0, 1.2, { atividade: 'halteres', postura: 'halteres' }); }
  // colchonetes
  for (let i = 0; i < 4; i++) { const x = -7.4 + i * 2, d = 0.9, m = peca(caixa(T, 0.95, 0.06, 2.1, 0.02), ['#8a6bff', '#ff7f8e', '#5ad2e6', '#e9b75f'][i], x, 0.1, d); m.castShadow = false; k.lugar(x, d, 0, 1.5, { atividade: 'abdominal', postura: 'abdominal' }); }
  // sacos de boxe, que balançam com os golpes
  const sacos = [5.4, 9.4].map(x => {
    for (const s of [-1, 1]) { k.haste([x + s * 1.1, 0, -0.2], [x + s * 1.1, 3.4, -0.2], 0.07, ferro); k.rolo(x + s * 1.1, -0.2, 0.15); } k.haste([x - 1.1, 3.4, -0.2], [x + 1.1, 3.4, -0.2], 0.07, ferro);
    const g = k.grupo(x, 3.4, -0.2); peca(cil(0.02, 0.02, 0.9, 6), prata, 0, -0.45, 0, g); peca(cil(0.3, 0.3, 1.5, 22), '#d4213d', 0, -1.65, 0, g); for (const y of [-1, -2.3]) peca(cil(0.31, 0.31, 0.12, 22), '#ffffff', 0, y, 0, g);
    k.rolo(x, -0.2, 0.32); return { g, l: k.lugar(x, 0.72, Math.PI, -0.9, { atividade: 'boxe', postura: 'boxe' }), q: 0 };
  });
  // fora da cobertura: bancos, luzes e o balcão
  k.banco(4, 5.2, 0, '#6fdc8c'); k.banco(9, 5.2, 0, '#e9b75f'); k.poste(-7, 12.5); k.poste(7, 12.5); k.poste(14, 6);
  peca(cil(0.3, 0.34, 0.95, 18), '#8be6f5', 12.2, 0.5, 3.6); peca(bola(0.3), '#5ad2e6', 12.2, 1.15, 3.6); k.rolo(12.2, 3.6, 0.4);
  k.lojas(lojas);
  return k.pronto((q, x, d) => {
    const perto = (u: number, v: number) => u > -10.5 && u < 14.5 && v > -13 && v < 3.4, C = Math.cos(z.ry), S = Math.sin(z.ry), cx = q.cam.x - z.x, cz = q.cam.z - z.z; teto.visible = !perto(x, d) && !perto(cx * C - cz * S, cx * S + cz * C);
    for (const s of sacos) { s.q += (((s.l.dentro ?? -1) >= 0 ? 1 : 0) - s.q) * Math.min(1, q.dt * 3); s.g.rotation.x = -Math.abs(Math.sin(q.t * 5)) * 0.14 * s.q; }
  });
}

/* ================= Parquinho ================= */

export function fazParquinho(o: Obra, z: ZonaPlanta): ZonaViva {
  const k = kit(o, z), { T, peca, cil, bx, bola, chao } = k, cores = ['#ff7f8e', '#5ad2e6', '#e9b75f', '#6fdc8c'], mexe: ((q: Quadro) => void)[] = [];
  k.piso(o.tela(512, 512, (c, w) => { c.fillStyle = '#3a8fa0'; c.fillRect(0, 0, w, w); for (const [x, y, r, f] of [[150, 170, 130, '#c9785c'], [370, 160, 120, '#c9a052'], [150, 370, 125, '#62a672'], [370, 370, 125, '#9270b8'], [256, 256, 80, '#c7b183']] as [number, number, number, string][]) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } for (let i = 0; i < 1500; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.07)'; c.fillRect((i * 97.3) % w, (i * 61.7) % w, 3, 3); } }));
  k.portal(z.r - 6.4);
  // cerquinha colorida, aberta na entrada
  for (let i = 0; i < 64; i++) { const a = 0.72 + (i / 63) * (TAU - 1.44), x = Math.sin(a) * (z.r - 0.7), d = Math.cos(a) * (z.r - 0.7); const p = peca(caixa(T, 0.22, 1, 0.1, 0.04, 1), cores[i % 4], x, 0.55, d); p.rotation.y = a; if (i) { const b = a - (TAU - 1.44) / 63; k.haste([x, 0.62, d], [Math.sin(b) * (z.r - 0.7), 0.62, Math.cos(b) * (z.r - 0.7)], 0.035, '#fff3dc', undefined, 5); } }

  // balanços
  const ALTO = 2.9, CORDA = 2.25;
  for (const s of [-1, 1]) { k.haste([-6.6 + s * 3.1, 0, -4.9], [-6.6 + s * 2.8, ALTO, -4], 0.09, '#ff7f8e'); k.haste([-6.6 + s * 3.1, 0, -3.1], [-6.6 + s * 2.8, ALTO, -4], 0.09, '#ff7f8e'); k.rolo(-6.6 + s * 3.1, -4.9, 0.15); k.rolo(-6.6 + s * 3.1, -3.1, 0.15); } k.haste([-9.5, ALTO, -4], [-3.7, ALTO, -4], 0.09, '#e9b75f');
  for (let i = 0; i < 3; i++) {
    const x = -8.4 + i * 1.8; let e = 0; const ang = (t: number) => Math.sin(t * 2.1 + i * 0.7) * 0.6 * e;
    const g = k.grupo(x, ALTO, -4); for (const s of [-1, 1]) peca(cil(0.018, 0.018, CORDA, 6), '#fff3dc', s * 0.3, -CORDA / 2, 0, g); peca(caixa(T, 0.72, 0.07, 0.36, 0.03), cores[i], 0, -CORDA - 0.02, 0, g);
    const l = k.brinquedo({ nome: 'Balanço', acao: 'Balançar', alcance: 1.4 }, 1, x, -1.9, (_i, t) => { const a = ang(t); return noAssento(x, ALTO - Math.cos(a) * CORDA + 0.03, -4 + Math.sin(a) * CORDA, 0, -a); }), sobe = embalo(l);
    mexe.push(q => { e = sobe(q.dt); g.rotation.x = -ang(q.t); });
  }

  // escorregador duplo
  const EX = 5.6, topo = 2.3; for (const s of [-1, 1]) for (const d of [-7.4, -6]) { k.haste([EX + s * 1.15, 0, d], [EX + s * 1.15, 3.5, d], 0.08, '#8a6bff'); k.rolo(EX + s * 1.15, d, 0.15); } peca(caixa(T, 2.4, 0.12, 1.5, 0.04), '#e9b75f', EX, topo - 0.06, -6.7); const casa = peca(new T.ConeGeometry(2.05, 1.2, 4), '#ff7f8e', EX, 4.1, -6.7); casa.rotation.y = Math.PI / 4;
  for (const s of [-1, 1]) k.haste([EX + s * 0.4, 0, -8.6], [EX + s * 0.4, topo + 0.3, -7.4], 0.05, '#5ad2e6'); for (let i = 1; i < 7; i++) k.haste([EX - 0.4, i * 0.34, -8.6 + i * 0.165], [EX + 0.4, i * 0.34, -8.6 + i * 0.165], 0.04, '#fff3dc');
  const rampa = (u: number) => [(topo - 0.14) * (1 - u) ** 1.35 + 0.42, -6 + u * 5.2];
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const [y0, z0] = rampa(i / 12), [y1, z1] = rampa((i + 1) / 12), a = Math.atan2(y0 - y1, z1 - z0), c = Math.hypot(y0 - y1, z1 - z0) + 0.03; peca(bx(0.86, 0.06, c), s < 0 ? '#5ad2e6' : '#6fdc8c', EX + s * 0.52, (y0 + y1) / 2 - 0.03, (z0 + z1) / 2).rotation.x = a; for (const q of [-1, 1]) peca(bx(0.06, 0.26, c), '#fff3dc', EX + s * 0.52 + q * 0.45, (y0 + y1) / 2 + 0.08, (z0 + z1) / 2).rotation.x = a; }
  k.bloco(EX, -3.4, 1.1, 2.5); k.bloco(EX, -6.8, 1.2, 0.9);
  for (const s of [-1, 1]) k.brinquedo({ nome: 'Escorregador', acao: 'Descer no escorregador', alcance: 1.7, dura: 3.5 }, 1, EX + s * 2.6, -7.4, (_i, _t, q) => {
    const u = Math.max(0, Math.min(1, (q - 0.8) / 1.9)) ** 1.6, [y, d] = rampa(u), [y2, d2] = rampa(Math.min(1, u + 0.02)), a = u > 0 && u < 0.98 ? Math.atan2(y - y2, d2 - d) * 0.6 : 0; return noAssento(EX + s * 0.52, y + 0.05, d - (u ? 0 : 0.35 * (1 - Math.min(1, q / 0.8))), 0, -a);
  }, { saida: [EX + s * 0.52, 0.6] });

  // gangorras
  [2.6, 5].forEach((d, i) => {
    const x = -6.8; let e = 0; const ang = (t: number) => Math.sin(t * 1.7 + i * 1.5) * 0.26 * e + (1 - e) * 0.2; peca(new T.ConeGeometry(0.5, 0.85, 4), '#8a6bff', x, 0.42, d).rotation.y = Math.PI / 4; k.bloco(x, d, 2.2, 0.3);
    const g = k.grupo(x, 0.85, d); peca(caixa(T, 4.9, 0.1, 0.36, 0.04), cores[i], 0, 0, 0, g); for (const s of [-1, 1]) { peca(caixa(T, 0.5, 0.08, 0.5, 0.03), '#fff3dc', s * 2.1, 0.09, 0, g); peca(cil(0.03, 0.03, 0.44, 8), '#e9b75f', s * 1.65, 0.27, 0, g); peca(cil(0.025, 0.025, 0.42, 8), '#e9b75f', s * 1.65, 0.48, 0, g).rotation.x = Math.PI / 2; }
    const l = [-1, 1].flatMap(s => k.brinquedo({ nome: 'Gangorra', acao: 'Subir na gangorra', alcance: 1.3 }, 1, x + s * 3.3, d, (_i, t) => { const a = ang(t) * s; return noAssento(x + s * 2.1 * Math.cos(a), 0.85 + 2.1 * Math.sin(a) + 0.13, d, -s * Math.PI / 2, a); })), sobe = embalo(l);
    mexe.push(q => { e = sobe(q.dt); g.rotation.z = ang(q.t); });
  });

  // gira-gira
  { const x = 5.6, d = 4.4; let e = 0, a = 0; const g = k.grupo(x, 0, d); peca(cil(1.85, 1.95, 0.14, 36), '#5ad2e6', 0, 0.26, 0, g); peca(cil(0.14, 0.18, 1.2, 14), '#ff7f8e', 0, 0.8, 0, g); const volante = peca(new T.TorusGeometry(0.42, 0.04, 8, 24), '#e9b75f', 0, 1.3, 0, g); volante.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const b = (i / 5) * TAU; peca(caixa(T, 0.6, 0.14, 0.44, 0.05), cores[i % 4], Math.sin(b) * 1.3, 0.55, Math.cos(b) * 1.3, g).rotation.y = b; peca(cil(0.05, 0.05, 0.2, 8), '#fff3dc', Math.sin(b) * 1.3, 0.42, Math.cos(b) * 1.3, g); } k.rolo(x, d, 1.95);
    const l = k.brinquedo({ nome: 'Gira-gira', acao: 'Subir no gira-gira', alcance: 2 }, 5, x - 3, d + 0.4, i => { const b = a + (i / 5) * TAU; return { x: x + Math.sin(b) * 1.3, y: 0.62 - ASSENTO, z: d + Math.cos(b) * 1.3, ry: b + Math.PI, incl: 0 }; }), sobe = embalo(l);
    mexe.push(q => { e = sobe(q.dt); a = (a + q.dt * 1.7 * e) % TAU; g.rotation.y = a; }); }

  // camas elásticas
  for (const s of [-1, 1]) { const x = s * 1.9 - 0.4, d = -10.4; peca(new T.TorusGeometry(1.5, 0.12, 10, 36), cores[s < 0 ? 0 : 1], x, 0.62, d).rotation.x = Math.PI / 2; chao(new T.CircleGeometry(1.42, 34), '#20263f', x, 0.6, d); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; peca(cil(0.05, 0.05, 0.6, 8), '#fff3dc', x + Math.sin(a) * 1.5, 0.3, d + Math.cos(a) * 1.5); } k.rolo(x, d, 1.6);
    k.brinquedo({ nome: 'Cama elástica', acao: 'Pular na cama elástica', alcance: 1.3 }, 1, x, d + 2.7, (_i, _t, q) => ({ x, y: 0.6 + Math.abs(Math.sin(q * 3)) * 1.45, z: d, ry: Math.sin(q * 0.5) * 0.9, incl: 0 }), { postura: 'salto' }); }

  // caixa de areia
  { const d = 0.6; chao(new T.CircleGeometry(1.95, 36), '#f2d59a', -0.6, 0.14, d); peca(new T.TorusGeometry(2, 0.17, 10, 40), '#ff7f8e', -0.6, 0.14, d).rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.6; k.lugar(-0.6 + Math.sin(a) * 1.35, d + Math.cos(a) * 1.35, a + Math.PI, -1.3, { postura: 'lotus' }); }
    peca(cil(0.24, 0.3, 0.34, 14), '#e8c684', -0.6, 0.3, d); peca(new T.ConeGeometry(0.2, 0.26, 14), '#e8c684', -0.6, 0.58, d); peca(cil(0.12, 0.09, 0.2, 14), '#5ad2e6', -0.1, 0.24, d + 0.25); peca(bola(0.15), '#ff7f8e', -1.1, 0.28, d - 0.2); }
  k.banco(-7.8, 7.8, Math.PI - 0.6, '#e9b75f'); k.banco(7.8, 7.8, Math.PI + 0.6, '#5ad2e6'); k.poste(-10.5, 8); k.poste(10.5, 8); k.poste(-11, -8); k.poste(11, -8);
  return k.pronto(q => mexe.forEach(f => f(q)));
}
