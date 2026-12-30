/* Miolim City — a vila de convivência em 3D: fora do calçadão, no fim de uma avenida sem estandes. Lojas e lanchonetes em arco,
   mesas, rodas de conversa e uma árvore com banco em volta. Também as estações de patinete da praça e da vila.
   A posição depende só da planta, então é igual para todos. */

import { AVATAR_F, AVATAR_M, caixa, criarBoneco, type Avatar, type Boneco, type Postura } from './avatar';
import { LOJAS, fmtMoedas, type Loja } from './convivencia';
import { criarItem, criarPatinete } from './itens3d';
import type { AtividadeId } from './jardins';
import type { Brinquedo } from './lugares';

/* eslint-disable @typescript-eslint/no-explicit-any */

export const VILA_R = 32;
/** Altura de todo assento acima do chão. */
export const ASSENTO = 0.46;
const LOJA_D = 24, LOJA_L = 9, LOJA_P = 5.4;

/** x, z, para onde a pessoa sentada olha, e o ponto (sx, sz) em que ela fica ao levantar. Nos jardins e na academia, a atividade do lugar e,
    se ela não é sentada num banco, a postura em que a pessoa começa. brinquedo = lugar que se mexe (lugares.ts). dentro = há quantos
    segundos está ocupado (-1 = vazio; só nos lugares que o usam, atualizado pelo Mundo a cada quadro). */
export type Lugar = { x: number; z: number; ry: number; sx: number; sz: number; atividade?: AtividadeId; postura?: Postura | null; brinquedo?: Brinquedo; dentro?: number };
export type Ponto = { x: number; z: number };
export type VilaPlanta = Ponto & { ry: number; r: number };
export type LojaMundo = { loja: Loja; x: number; z: number; ry: number; px: number; pz: number };
export type Estacao = Ponto & { ry: number; px: number; pz: number };

/** O que o Mundo empresta para montar as peças. */
export type Obra = {
  T: any; cena: any;
  add: (geo: any, mat: any, x?: number, y?: number, z?: number, pai?: any) => any;
  lam: (cor: string, o?: object) => any; luz: (cor: string, o?: object) => any;
  tela: (w: number, h: number, f: (c: CanvasRenderingContext2D, w: number, h: number) => void) => any;
  varios: (geo: any, mat: any, n: number, sombra?: boolean) => (i: number, x: number, y: number, z: number, ry?: number, sx?: number, sy?: number, sz?: number, cor?: string) => void;
  halo: (x: number, y: number, z: number, cor: string, t?: number) => void;
  bloco: (x: number, z: number, w: number, d: number, ry: number) => void;
  rolo: (x: number, z: number, r: number) => void;
  escreve: (c: CanvasRenderingContext2D, texto: string, x: number, y: number, larg: number, f: number, peso?: number) => void;
};

/** Ponto local (z para a cidade) → mundo. */
const local = (v: VilaPlanta) => (x: number, z: number): [number, number] => [v.x + x * Math.cos(v.ry) + z * Math.sin(v.ry), v.z - x * Math.sin(v.ry) + z * Math.cos(v.ry)];

export function lojasDaVila(v: VilaPlanta): LojaMundo[] {
  const L = local(v), LOJAS_VILA = LOJAS.filter(l => !l.onde);
  return LOJAS_VILA.map((loja, i) => {
    // da esquerda para a direita de quem chega olhando para o fundo (-z)
    const a = Math.PI + (LOJAS_VILA.length / 2 - 0.5 - i) * 0.56, [x, z] = L(Math.sin(a) * LOJA_D, Math.cos(a) * LOJA_D), k = LOJA_D - LOJA_P / 2 - 1.5, [px, pz] = L(Math.sin(a) * k, Math.cos(a) * k);
    return { loja, x, z, ry: v.ry + a + Math.PI, px, pz };
  });
}

const VENDEDORES: Partial<Avatar>[] = [
  { cabelo: 'curto', corTopo: '#7fa8ff', oculos: 'redondo' },
  { cabelo: 'cacheado', corTopo: '#5ad2e6', oculos: 'redondo' }, { cabelo: 'chanel', corTopo: '#8a6bff', cabeca: 'laco' }, { cabelo: 'coque', topo: 'vestido', corTopo: '#ff7f8e' },
  { cabelo: 'curto', cabeca: 'bone', corTopo: '#e9b75f', corExtra: '#ff6b4a' }, { cabelo: 'black', topo: 'camiseta', corTopo: '#2b3040', barba: 'cavanhaque' }, { cabelo: 'trancas', corTopo: '#6fdc8c', cabeca: 'gorro' },
];

/** Vendedores atrás dos balcões: aparecem de perto e acenam para quem chega. */
export function vendedores(o: Obra, lojas: LojaMundo[], alcance = 48): (dt: number, ex: number, ez: number) => void {
  const gente = lojas.map((l, i) => {
    const grupo = new o.T.Group(), av = { ...(i % 2 ? AVATAR_F : AVATAR_M), ...VENDEDORES[i % VENDEDORES.length] } as Avatar, d = -0.55; o.cena.add(grupo);
    grupo.position.set(l.x + Math.sin(l.ry) * d, 0.2, l.z + Math.cos(l.ry) * d); grupo.rotation.y = l.ry;
    const boneco: Boneco = criarBoneco(o.T, av, false); grupo.add(boneco.grupo);
    return { g: grupo, boneco, l, perto: false };
  });
  return (dt, ex, ez) => {
    for (const x of gente) {
      const d = Math.hypot(x.l.x - ex, x.l.z - ez); x.g.visible = d < alcance; if (!x.g.visible) continue;
      const perto = d < 7; if (perto && !x.perto) x.boneco.gesto('acenar'); x.perto = perto;
      x.boneco.animar(dt, 0, false);
    }
  };
}

/** Constrói a vila e devolve os lugares para sentar e a animação dos vendedores. */
export function fazVila(o: Obra, v: VilaPlanta, lojas: LojaMundo[]): { lugares: Lugar[]; anima: (dt: number, ex: number, ez: number, cam: { x: number; y: number; z: number }) => void } {
  const { T } = o, L = local(v), lugares: Lugar[] = [];
  /** Assento em (x, z) olhando para o ângulo local `a`; levanta para `sai` metros à frente (negativo = atrás). */
  const lugar = (x: number, z: number, a: number, sai: number) => { const [wx, wz] = L(x, z), [sx, sz] = L(x + Math.sin(a) * sai, z + Math.cos(a) * sai); lugares.push({ x: wx, z: wz, ry: v.ry + a, sx, sz }); };

  // piso
  const piso = o.tela(1024, 1024, (c, w) => {
    c.fillStyle = '#7d5a4a'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2);
    for (let anel = 0; anel < 16; anel++) { const r0 = anel * 32, n = 7 + anel * 6; for (let i = 0; i < n; i++) { const a = (i + (anel % 2) / 2) / n * 6.2832, b = a + 6.2832 / n; c.beginPath(); c.arc(0, 0, r0 + 30, a + 0.007, b - 0.007); c.arc(0, 0, r0, b - 0.007, a + 0.007, true); c.closePath(); c.fillStyle = ['#c08a68', '#b57f60', '#cb9674', '#ad7759'][(i * 7 + anel * 3) % 4]; c.fill(); } }
    c.lineWidth = 7; c.strokeStyle = '#ffe2b0'; for (const r of [128, 340]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
  });
  const p = o.add(new T.CircleGeometry(v.r, 80), o.lam('#ffffff', { map: piso }), v.x, 0.058, v.z); p.rotation.x = -Math.PI / 2; p.receiveShadow = true;
  const fio = o.add(new T.RingGeometry(v.r - 0.5, v.r - 0.1, 90), o.luz('#9fe58a'), v.x, 0.075, v.z); fio.rotation.x = -Math.PI / 2;

  // árvore do centro, com banco em volta
  const copas = o.varios(new T.IcosahedronGeometry(1, 2), o.lam('#ffffff'), 8, true);
  o.add(new T.CylinderGeometry(2.2, 2.4, 0.62, 36), o.lam('#6a5fd0'), v.x, 0.31, v.z).receiveShadow = true;
  const terra = o.add(new T.CircleGeometry(2, 30), o.lam('#23a184'), v.x, 0.63, v.z); terra.rotation.x = -Math.PI / 2;
  o.add(new T.CylinderGeometry(0.38, 0.72, 4.6, 14), o.lam('#7a4a55'), v.x, 2.6, v.z).castShadow = true;
  [[0, 6.6, 0, 2.7], [1.9, 5.5, 0.6, 1.9], [-1.8, 5.6, 0.9, 1.9], [0.5, 5.3, -2, 1.9], [-1.1, 5.4, -1.6, 1.8], [0.7, 5.2, 2, 1.7], [1.1, 7.6, -0.6, 1.7], [-1, 7.4, 0.5, 1.6]].forEach(([x, y, z, r], i) => { const [wx, wz] = L(x, z); copas(i, wx, y, wz, i, r, r * 0.86, r, ['#ff8fa0', '#ffa9b4', '#f2738a'][i % 3]); });
  const anel = o.add(new T.RingGeometry(2.55, 3.35, 48), o.lam('#e9b75f', { side: T.DoubleSide }), v.x, ASSENTO + 0.07, v.z); anel.rotation.x = -Math.PI / 2; anel.castShadow = true;
  o.add(new T.CylinderGeometry(3.35, 3.35, 0.12, 48, 1, true), o.lam('#c9953f'), v.x, ASSENTO + 0.01, v.z);
  o.add(new T.CylinderGeometry(3, 3, 0.42, 40, 1, true), o.lam('#2a2466', { side: T.DoubleSide }), v.x, 0.23, v.z);
  o.rolo(v.x, v.z, 3.3);
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; lugar(Math.sin(a) * 3, Math.cos(a) * 3, a, 1.2); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, [x, z] = L(Math.sin(a) * 2.9, Math.cos(a) * 2.9); o.halo(x, 4.5 + (i % 2) * 0.5, z, ['#ffd27a', '#ff9fb0', '#8be6f5'][i % 3], 1.5); }

  // mesas com guarda-sol, entre a árvore e as lojas
  const mesas = [-1.65, -1.1, -0.55, 0, 0.55, 1.1, 1.65].map(k => Math.PI + k), n = mesas.length, cores = ['#ff7f8e', '#e9b75f', '#5ad2e6'];
  const tampo = o.varios(new T.CylinderGeometry(0.92, 0.92, 0.07, 30), o.lam('#fff3dc'), n, true), pe = o.varios(new T.CylinderGeometry(0.05, 0.05, 2.9, 10), o.lam('#f4f1ea'), n, true), base = o.varios(new T.CylinderGeometry(0.4, 0.46, 0.08, 20), o.lam('#2a2466'), n);
  // Um por mesa, e não InstancedMesh: cada guarda-sol some quando a câmera chega perto dele.
  const cone = new T.ConeGeometry(2, 0.75, 10), guardas: any[] = [], banco = o.varios(new T.CylinderGeometry(0.33, 0.3, 0.1, 22), o.lam('#ffffff'), n * 4 + 12, true), perna = o.varios(new T.CylinderGeometry(0.07, 0.16, 0.42, 12), o.lam('#2a2466'), n * 4);
  mesas.forEach((m, i) => {
    const x = Math.sin(m) * 13.4, z = Math.cos(m) * 13.4, [wx, wz] = L(x, z);
    tampo(i, wx, 0.8, wz); pe(i, wx, 1.5, wz); base(i, wx, 0.1, wz); const gs = o.add(cone, o.lam(cores[i % 3], { flatShading: true, side: T.DoubleSide }), wx, 3.1, wz); gs.rotation.y = v.ry + m; gs.castShadow = true; guardas.push(gs); o.rolo(wx, wz, 0.9);
    for (let k = 0; k < 4; k++) { const a = m + Math.PI / 4 + k * Math.PI / 2, bx = x + Math.sin(a) * 1.32, bz = z + Math.cos(a) * 1.32, [ax, az] = L(bx, bz); banco(i * 4 + k, ax, ASSENTO + 0.02, az, 0, 1, 1, 1, cores[(i + 1) % 3]); perna(i * 4 + k, ax, 0.24, az); o.rolo(ax, az, 0.28); lugar(bx, bz, a + Math.PI, -0.95); }
  });

  // rodas de conversa: pufes em volta de uma mesinha com lanterna
  [-1, 1].forEach((s, r) => {
    const x = s * 15.5, z = 12.5, [wx, wz] = L(x, z);
    const t = o.add(new T.CircleGeometry(3.4, 40), o.lam(r ? '#3b8f86' : '#8a4f9c'), wx, 0.068, wz); t.rotation.x = -Math.PI / 2; t.receiveShadow = true;
    o.add(new T.CylinderGeometry(0.62, 0.5, 0.42, 26), o.lam('#fff3dc'), wx, 0.27, wz).castShadow = true; o.add(new T.SphereGeometry(0.2, 18, 14), o.luz('#ffdf9a'), wx, 0.66, wz); o.halo(wx, 0.7, wz, '#ffc46b', 5); o.rolo(wx, wz, 0.62);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, bx = x + Math.sin(a) * 2.2, bz = z + Math.cos(a) * 2.2, [ax, az] = L(bx, bz); banco(n * 4 + r * 6 + k, ax, 0.28, az, 0, 1.45, 4.6, 1.45, cores[k % 3]); o.rolo(ax, az, 0.42); lugar(bx, bz, a + Math.PI, -1.1); }
  });

  // luzes na borda, menos na entrada
  const postes = o.varios(new T.CylinderGeometry(0.07, 0.11, 4.4, 10), o.lam('#2b2566'), 8, true), bolas = o.varios(new T.SphereGeometry(0.32, 16, 12), o.luz('#ffffff'), 8);
  for (let i = 0; i < 8; i++) { const a = 0.62 + i / 7 * (Math.PI * 2 - 1.24), [x, z] = L(Math.sin(a) * (v.r - 1.4), Math.cos(a) * (v.r - 1.4)); postes(i, x, 2.2, z); bolas(i, x, 4.55, z, 0, 1, 1, 1, '#ffe2a6'); o.halo(x, 4.55, z, '#ffc46b', 4.2); o.rolo(x, z, 0.25); }

  // lojas e lanchonetes
  lojas.forEach(l => fazLoja(o, l)); const gente = vendedores(o, lojas);
  return {
    lugares,
    anima(dt, ex, ez, cam) {
      for (const g of guardas) g.visible = cam.y < 2 || cam.y > 7 || Math.hypot(g.position.x - cam.x, g.position.z - cam.z) > 3.4;
      gente(dt, ex, ez);
    },
  };
}

/** `leve` = só uma prateleira de produtos (onde há muitas lojas juntas). */
export function fazLoja(o: Obra, l: LojaMundo, leve = false) {
  const { T } = o, g = new T.Group(), cor = l.loja.cor, W = LOJA_L, D = LOJA_P; g.position.set(l.x, 0, l.z); g.rotation.y = l.ry; o.cena.add(g);
  const peca = (geo: any, mat: any, x: number, y: number, z: number) => { const m = o.add(geo, mat, x, y, z, g); m.castShadow = m.receiveShadow = true; return m; };
  const parede = o.lam(l.loja.tipo === 'loja' ? '#fbe9d2' : '#fff4e3'), mCor = o.lam(cor), esc = o.lam('#171338'), madeira = o.lam('#a8683f');
  peca(caixa(T, W, 0.24, D, 0.08), o.lam('#4d43a6'), 0, 0.12, 0); peca(caixa(T, W, 4.5, 0.35, 0.1), parede, 0, 2.4, -D / 2 + 0.2);
  for (const s of [-1, 1]) peca(caixa(T, 0.35, 4.5, D - 0.5, 0.1), parede, s * (W / 2 - 0.18), 2.4, -0.2);
  peca(caixa(T, W + 0.5, 0.35, D + 0.4, 0.12), mCor, 0, 4.75, 0);
  // balcão e toldo listrado
  peca(caixa(T, W - 0.8, 0.95, 0.7, 0.1), mCor, 0, 0.7, D / 2 - 0.75); peca(caixa(T, W - 0.6, 0.1, 0.95, 0.04), madeira, 0, 1.22, D / 2 - 0.75);
  const listras = o.tela(256, 32, (c, w, h) => { for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#ffffff' : cor; c.fillRect(i * w / 12, 0, w / 12 + 1, h); } });
  const toldo = peca(new T.PlaneGeometry(W + 0.3, 1.9), o.lam('#ffffff', { map: listras, side: T.DoubleSide }), 0, 3.52, D / 2 + 0.55); toldo.rotation.x = -1.12;
  // letreiro
  peca(caixa(T, W - 0.4, 1.35, 0.4, 0.16), esc, 0, 5.45, D / 2 - 0.3);
  const nome = o.tela(1024, 160, (c, w, h) => { c.fillStyle = '#171338'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; o.escreve(c, l.loja.nome, w / 2, h / 2 + 5, w - 80, 112); });
  o.add(new T.PlaneGeometry(W - 0.8, 1.2), o.luz('#ffffff', { map: nome }), 0, 5.45, D / 2 - 0.085, g); peca(new T.BoxGeometry(W - 0.6, 0.08, 0.46), o.luz(cor), 0, 4.76, D / 2 - 0.28);
  // vitrine do fundo: prateleiras com os produtos, ou roupas na arara
  if (l.loja.itens.length) {
    for (const [y, dz] of [[1.75, 0], [2.85, 0]]) peca(new T.BoxGeometry(W - 1.4, 0.08, 0.6), madeira, 0, y, -D / 2 + 0.7 + dz);
    for (let i = leve ? 5 : 0; i < 10; i++) { const it = criarItem(T, l.loja.itens[i % l.loja.itens.length]); const alto = l.loja.itens[i % l.loja.itens.length] === 'balao'; it.scale.setScalar(alto ? 0.62 : 1.7); it.position.set(-3.2 + (i % 5) * 1.6, (i < 5 ? 1.79 : 2.89) + 0.14, -D / 2 + 0.75); g.add(it); }
    l.loja.itens.forEach((id, i) => { if (id === 'balao') return; const it = criarItem(T, id); it.scale.setScalar(1.5); it.position.set(-3.1 + i * 0.75, 1.4, D / 2 - 0.75); g.add(it); });
    if (leve) { const c = ['#ff7f8e', '#5ad2e6', '#e9b75f', '#8a6bff', '#6fdc8c']; for (let i = 0; i < 9; i++) peca(caixa(T, 0.5, 0.3 + (i % 3) * 0.12, 0.4, 0.05, 1), o.lam(c[(i * 2) % 5]), -3.2 + i * 0.8, 1.94 + (i % 3) * 0.06, -D / 2 + 0.72); }
  } else if (l.loja.aba === 'cabelo') { // espelhos redondos e cadeiras
    for (const x of [-2.6, 0, 2.6]) { const e = peca(new T.CylinderGeometry(0.78, 0.78, 0.08, 30), o.lam('#bfeaf2'), x, 2.75, -D / 2 + 0.45), a = peca(new T.TorusGeometry(0.8, 0.07, 8, 32), mCor, x, 2.75, -D / 2 + 0.48); e.rotation.x = Math.PI / 2; a.castShadow = false; peca(caixa(T, 0.8, 0.2, 0.7, 0.07), mCor, x, 1.15, -D / 2 + 1.4); peca(caixa(T, 0.8, 0.9, 0.18, 0.07), mCor, x, 1.65, -D / 2 + 1.1); peca(new T.CylinderGeometry(0.08, 0.3, 0.8, 14), esc, x, 0.64, -D / 2 + 1.4); }
  } else if (l.loja.aba === 'extras') { // óculos nas prateleiras
    for (const y of [1.75, 2.75]) { peca(new T.BoxGeometry(W - 1.4, 0.08, 0.5), madeira, 0, y, -D / 2 + 0.65); for (let i = 0; i < 6; i++) { const x = -3 + i * 1.2, m = o.lam(['#ff7f8e', '#171338', '#e9b75f', '#8a6bff'][(i + (y > 2 ? 2 : 0)) % 4]); for (const s of [-1, 1]) peca(new T.TorusGeometry(0.17, 0.035, 8, 20), m, x + s * 0.2, y + 0.3, -D / 2 + 0.75); peca(new T.BoxGeometry(0.1, 0.04, 0.04), m, x, y + 0.34, -D / 2 + 0.75); } }
  } else {
    const barra = peca(new T.CylinderGeometry(0.04, 0.04, W - 1.8, 8), madeira, 0, 3, -D / 2 + 0.8); barra.rotation.z = Math.PI / 2;
    ['#ff7f8e', '#5ad2e6', '#e9b75f', '#8a6bff', '#6fdc8c', '#ff6b4a', '#f4f1ea', '#2f6bff'].forEach((c, i) => { const x = -3 + i * 0.86, m = o.lam(c); peca(caixa(T, 0.5, 0.8, 0.16, 0.07), m, x, 2.45, -D / 2 + 0.8); for (const s of [-1, 1]) peca(caixa(T, 0.17, 0.36, 0.15, 0.06), m, x + s * 0.29, 2.64, -D / 2 + 0.8).rotation.z = s * 0.5; });
  }
  o.bloco(l.x, l.z, W / 2, D / 2 - 0.3, l.ry); o.halo(l.x, 3.4, l.z, '#ffd9a0', 7);
  const m = o.add(new T.RingGeometry(1.05, 1.28, 40), o.luz(cor), l.px, 0.09, l.pz); m.rotation.x = -Math.PI / 2;
}

/* ---------- Estações de patinete ---------- */

export type EstacaoViva = { placa: (preco: number | null) => void };
/** Monta a estação; `placa(null)` = fora de serviço (some com os patinetes), 0 = gratuito. */
export function fazEstacao(o: Obra, e: Estacao): EstacaoViva {
  const { T } = o, g = new T.Group(); g.position.set(e.x, 0, e.z); g.rotation.y = e.ry; o.cena.add(g);
  const b = o.add(caixa(T, 4.6, 0.12, 1.7, 0.05), o.lam('#2b2566'), 0, 0.1, 0, g); b.receiveShadow = true;
  o.add(new T.BoxGeometry(4.5, 0.03, 0.08), o.luz('#6fdc8c'), 0, 0.165, 0.84, g);
  const patinetes = [-1.1, 0, 1.1].map((x, i) => { const p = criarPatinete(T, ['#6fdc8c', '#e9b75f', '#ff7f8e'][i]); p.position.set(x, 0.16, 0); p.rotation.y = 0.35; g.add(p); return p; });
  o.add(caixa(T, 0.3, 2.9, 0.3, 0.08), o.lam('#2b2566'), -2.05, 1.5, -0.5, g).castShadow = true; o.add(caixa(T, 2.9, 1.3, 0.16, 0.06), o.lam('#171338'), -0.42, 2.75, -0.5, g).castShadow = true;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 220; const tx = new T.CanvasTexture(cv); tx.anisotropy = 8;
  for (const s of [0, Math.PI]) { const q = o.add(new T.PlaneGeometry(2.75, 1.18), o.luz('#ffffff', { map: tx }), -0.42, 2.75, s ? -0.59 : -0.41, g); q.rotation.y = s; }
  o.bloco(e.x, e.z, 2.3, 0.75, e.ry); o.halo(e.x, 1.2, e.z, '#6fdc8c', 4);
  const m = o.add(new T.RingGeometry(1.05, 1.28, 40), o.luz('#6fdc8c'), e.px, 0.09, e.pz); m.rotation.x = -Math.PI / 2;
  let antes: number | null | undefined;
  return {
    placa(preco) {
      if (preco === antes) return; antes = preco;
      const c = cv.getContext('2d')!; c.fillStyle = '#171338'; c.fillRect(0, 0, 512, 220); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#fff'; o.escreve(c, 'Patinete elétrico', 256, 70, 470, 56); c.fillStyle = preco === null ? '#ff9aa6' : preco ? '#ffd27a' : '#6fdc8c';
      o.escreve(c, preco === null ? 'Fora de serviço' : preco ? `Pedágio: ${fmtMoedas(preco)} por dia` : 'Gratuito', 256, 150, 470, 60); tx.needsUpdate = true;
      patinetes.forEach(p => (p.visible = preco !== null)); m.visible = preco !== null;
    },
  };
}
