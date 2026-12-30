/* Miolim City — avatar: opções de personalização, validação e o boneco 3D (three.js r128 de public/shared/vendor).
   O avatar é um objeto pequeno de ids e cores, salvo em Salao.store ("cidade:avatar", vai para a conta) e enviado aos
   outros jogadores da cidade. Tudo que chega de fora passa por validaAvatar: só valem as opções listadas aqui. */

/* eslint-disable @typescript-eslint/no-explicit-any */
type T3 = any;

export const PELES = ['#fbe0cd', '#f3c9a5', '#e0aa7e', '#c68a5c', '#a56b41', '#7f4e2f', '#5c3722', '#3d2417'];
export const CORES_CABELO = ['#1b1720', '#3b2418', '#6b3f22', '#a8642c', '#e2b25a', '#f3dfae', '#c9432f', '#ff7f8e', '#5ad2e6', '#8a6bff', '#6fdc8c', '#e8ebf2'];
export const CORES_OLHOS = ['#4a2c1a', '#8a5a2b', '#3f8f5a', '#2f7fd6', '#7a8794', '#8a5cff'];
export const CORES_ROUPA = ['#e9b75f', '#ff7f8e', '#5ad2e6', '#8a6bff', '#6fdc8c', '#ff6b4a', '#2f6bff', '#ff5fd2', '#f4f1ea', '#9aa3b5', '#2b3040', '#14171f'];

type Opcao = readonly [id: string, nome: string];
export const OPCOES = {
  corpo: [['f', 'Feminino'], ['m', 'Masculino']],
  cabelo: [
    ['curto', 'Curto'], ['topete', 'Topete'], ['cacheado', 'Cacheado'], ['black', 'Black power'], ['longo', 'Longo'], ['chanel', 'Chanel'],
    ['rabo', 'Rabo de cavalo'], ['coque', 'Coque'], ['trancas', 'Tranças'], ['moicano', 'Moicano'], ['raspado', 'Raspado'], ['careca', 'Careca'],
  ],
  olhos: [['vivos', 'Vivos'], ['doces', 'Doces'], ['felizes', 'Felizes'], ['serios', 'Tranquilos'], ['estrela', 'Estrela']],
  boca: [['sorriso', 'Sorriso'], ['aberta', 'Sorrisão'], ['lado', 'De lado'], ['batom', 'Batom'], ['serena', 'Serena']],
  barba: [['nenhuma', 'Sem barba'], ['bigode', 'Bigode'], ['cavanhaque', 'Cavanhaque'], ['cheia', 'Barba cheia']],
  topo: [['miolim', 'Camiseta Miolim'], ['camiseta', 'Camiseta'], ['regata', 'Regata'], ['moletom', 'Moletom'], ['jaqueta', 'Jaqueta'], ['vestido', 'Vestido']],
  baixo: [['calca', 'Calça'], ['jogger', 'Jogger'], ['short', 'Short'], ['saia', 'Saia']],
  calcado: [['tenis', 'Tênis'], ['bota', 'Bota']],
  cabeca: [
    ['nada', 'Nada'], ['bone', 'Boné'], ['gorro', 'Gorro'], ['headset', 'Headset'], ['coroa', 'Coroa'], ['orelhas', 'Orelhas de gato'], ['laco', 'Laço'],
  ],
  oculos: [['nada', 'Nada'], ['redondo', 'Redondo'], ['escuro', 'Escuro'], ['visor', 'Visor neon']],
  costas: [['nada', 'Nada'], ['mochila', 'Mochila'], ['asas', 'Asas'], ['capa', 'Capa']],
} satisfies Record<string, Opcao[]>;

export const CORES = {
  pele: PELES,
  corCabelo: CORES_CABELO,
  corOlhos: CORES_OLHOS,
  corTopo: CORES_ROUPA,
  corBaixo: CORES_ROUPA,
  corCalcado: CORES_ROUPA,
  corExtra: CORES_ROUPA,
};

export type CampoOpcao = keyof typeof OPCOES;
export type CampoCor = keyof typeof CORES;
export type Avatar = Record<CampoOpcao | CampoCor, string>;

export const AVATAR_F: Avatar = {
  corpo: 'f', cabelo: 'longo', olhos: 'vivos', boca: 'sorriso', barba: 'nenhuma', topo: 'miolim', baixo: 'saia', calcado: 'tenis', cabeca: 'nada', oculos: 'nada', costas: 'nada',
  pele: PELES[2], corCabelo: CORES_CABELO[2], corOlhos: CORES_OLHOS[0], corTopo: '#ff7f8e', corBaixo: '#5ad2e6', corCalcado: '#f4f1ea', corExtra: '#e9b75f',
};
export const AVATAR_M: Avatar = {
  ...AVATAR_F, corpo: 'm', cabelo: 'curto', baixo: 'jogger', corCabelo: CORES_CABELO[1], corTopo: '#5ad2e6', corBaixo: '#2b3040', corCalcado: '#e9b75f', corExtra: '#ff7f8e',
};

/** Devolve um avatar completo e válido (campo ausente ou desconhecido = padrão). */
export function validaAvatar(v: unknown): Avatar {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const base = o.corpo === 'm' ? AVATAR_M : AVATAR_F;
  const out = { ...base };
  (Object.keys(OPCOES) as CampoOpcao[]).forEach(k => {
    if ((OPCOES[k] as Opcao[]).some(x => x[0] === o[k])) out[k] = o[k] as string;
  });
  (Object.keys(CORES) as CampoCor[]).forEach(k => {
    if (CORES[k].includes(o[k] as string)) out[k] = o[k] as string;
  });
  return out;
}

export function avatarSurpresa(corpo?: string): Avatar {
  const um = <X,>(l: readonly X[]) => l[Math.floor(Math.random() * l.length)];
  const a = {} as Avatar;
  (Object.keys(OPCOES) as CampoOpcao[]).forEach(k => (a[k] = um(OPCOES[k] as Opcao[])[0]));
  (Object.keys(CORES) as CampoCor[]).forEach(k => (a[k] = um(CORES[k])));
  if (corpo) a.corpo = corpo;
  if (a.corpo === 'f' || Math.random() < 0.5) a.barba = 'nenhuma';
  return a;
}

/* ---------- Geometrias (compartilhadas entre todos os avatares da página) ---------- */

const geos = new Map<string, any>();
const g = (chave: string, cria: () => any) => {
  let x = geos.get(chave);
  if (!x) geos.set(chave, (x = cria()));
  return x;
};
const esfera = (T: T3, r: number) => g('e' + r, () => new T.SphereGeometry(r, 24, 18));
/** Cápsula de pé, do topo (y = 0) para baixo: comprimento total `h`. */
const capsula = (T: T3, r: number, h: number, r2 = r) =>
  g(`c${r}|${h}|${r2}`, () => {
    const p: any[] = [];
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; p.push(new T.Vector2(Math.cos(Math.PI / 2 - a) * r2, -h + r2 - Math.cos(a) * r2)); }
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; p.push(new T.Vector2(Math.cos(a) * r, -r + Math.sin(a) * r)); }
    p[0].x = 0; p[p.length - 1].x = 0;
    return new T.LatheGeometry(p, 18);
  });
export const caixa = (T: T3, w: number, h: number, d: number, r: number, s = 4) =>
  g(`b${w}|${h}|${d}|${r}|${s}`, () => {
    const b = new T.BoxGeometry(w, h, d, s, s, s), pos = b.attributes.position, nor = b.attributes.normal;
    const v = new T.Vector3(), c = new T.Vector3();
    // Vértices igualmente espaçados deixam o canto grosso: empurra-os para perto das bordas antes de arredondar.
    const perto = (x: number, m: number) => Math.sign(x) * Math.min(m, m * Math.pow(Math.abs(x) / m, 0.45));
    for (let i = 0; i < pos.count; i++) {
      v.set(perto(pos.getX(i), w / 2), perto(pos.getY(i), h / 2), perto(pos.getZ(i), d / 2));
      c.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z)));
      v.sub(c);
      if (v.lengthSq() > 1e-9) { v.normalize(); nor.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r); }
      v.add(c);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    return b;
  });
const torno = (T: T3, chave: string, pts: number[][], seg = 28) => g('t' + chave, () => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg));

const escurece = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(x => Math.max(0, Math.min(255, Math.round(x * k))));
  return `rgb(${c.join(',')})`;
};

/* ---------- Rosto (textura) ---------- */

function desenhaRosto(c: CanvasRenderingContext2D, a: Avatar, fechado: boolean) {
  c.clearRect(0, 0, 320, 256);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const f = a.corpo === 'f', X = 160, Y = 122, D = 62, tinta = '#241a1f';
  // bochechas
  for (const s of [-1, 1]) {
    const gr = c.createRadialGradient(X + s * 88, 162, 2, X + s * 88, 162, 24);
    gr.addColorStop(0, 'rgba(255,96,110,.42)'); gr.addColorStop(1, 'rgba(255,96,110,0)');
    c.fillStyle = gr; c.fillRect(X + s * 88 - 26, 134, 52, 56);
  }
  // sobrancelhas
  c.strokeStyle = a.cabelo === 'careca' ? escurece(a.pele, 0.5) : escurece(a.corCabelo, 0.7);
  c.lineWidth = f ? 5.5 : 9;
  for (const s of [-1, 1]) {
    c.beginPath();
    if (a.olhos === 'serios') { c.moveTo(X + s * (D - 22), 84); c.lineTo(X + s * (D + 22), 82); }
    else { c.moveTo(X + s * (D - 22), 86); c.quadraticCurveTo(X + s * (D + 4), 70, X + s * (D + 26), 84); }
    c.stroke();
  }
  // olhos
  for (const s of [-1, 1]) {
    const x = X + s * D;
    c.strokeStyle = tinta;
    if (fechado || a.olhos === 'felizes') {
      const cima = a.olhos === 'felizes';
      c.lineWidth = 7; c.beginPath();
      c.moveTo(x - 20, Y + (cima ? 8 : 2)); c.quadraticCurveTo(x, Y + (cima ? -20 : 16), x + 20, Y + (cima ? 8 : 2)); c.stroke();
    } else {
      const alto = a.olhos === 'doces' ? 29 : 26, larg = a.olhos === 'doces' ? 24 : 21;
      c.save();
      c.beginPath(); c.ellipse(x, Y, larg, alto, 0, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.clip();
      const ri = a.olhos === 'doces' ? 20 : 16;
      const gr = c.createLinearGradient(0, Y - ri, 0, Y + ri);
      gr.addColorStop(0, escurece(a.corOlhos, 0.65)); gr.addColorStop(1, escurece(a.corOlhos, 1.5));
      c.beginPath(); c.ellipse(x, Y + 2, ri, ri * 1.18, 0, 0, Math.PI * 2); c.fillStyle = gr; c.fill();
      if (a.olhos === 'estrela') {
        c.fillStyle = '#ffd772'; c.beginPath();
        for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, an = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(x + Math.cos(an) * r, Y + 2 + Math.sin(an) * r); }
        c.closePath(); c.fill();
      } else { c.beginPath(); c.ellipse(x, Y + 3, ri * 0.52, ri * 0.62, 0, 0, Math.PI * 2); c.fillStyle = '#120c12'; c.fill(); }
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(x - 6, Y - 7, 5.5, 0, 7); c.fill();
      c.beginPath(); c.arc(x + 7, Y + 9, 2.8, 0, 7); c.fill();
      if (a.olhos === 'serios') { c.fillStyle = a.pele; c.fillRect(x - 30, Y - 34, 60, 22); }
      c.restore();
      c.lineWidth = f ? 7 : 5; c.beginPath();
      if (a.olhos === 'serios') { c.moveTo(x - larg, Y - 11); c.lineTo(x + larg, Y - 11); }
      else c.ellipse(x, Y, larg, alto, 0, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
    }
    if (f) {
      c.lineWidth = 5; c.beginPath();
      c.moveTo(x + s * 19, Y - 12); c.lineTo(x + s * 30, Y - 20);
      c.moveTo(x + s * 21, Y - 3); c.lineTo(x + s * 32, Y - 7); c.stroke();
    }
  }
  // nariz
  c.strokeStyle = escurece(a.pele, 0.72); c.lineWidth = 5;
  c.beginPath(); c.moveTo(X - 6, 156); c.quadraticCurveTo(X, 161, X + 6, 156); c.stroke();
  // pelos do rosto (a barba cheia tem ainda o volume 3D, abaixo da boca)
  const pelo = escurece(a.cabelo === 'careca' ? '#3b2418' : a.corCabelo, 0.85);
  if (a.barba !== 'nenhuma') {
    c.fillStyle = pelo; c.beginPath();
    c.moveTo(X, 167); c.quadraticCurveTo(X + 20, 160, X + 36, 180); c.quadraticCurveTo(X + 14, 178, X, 175);
    c.quadraticCurveTo(X - 14, 178, X - 36, 180); c.quadraticCurveTo(X - 20, 160, X, 167); c.fill();
  }
  if (a.barba === 'cavanhaque') { c.beginPath(); c.ellipse(X, 224, 20, 20, 0, 0, 7); c.fill(); }
  // boca
  const by = a.barba === 'nenhuma' ? 180 : 188;
  c.strokeStyle = tinta; c.lineWidth = 6; c.beginPath();
  if (a.boca === 'sorriso') { c.moveTo(X - 24, by); c.quadraticCurveTo(X, by + 22, X + 24, by); c.stroke(); }
  else if (a.boca === 'aberta') {
    c.moveTo(X - 27, by - 3); c.quadraticCurveTo(X, by + 3, X + 27, by - 3); c.quadraticCurveTo(X + 20, by + 28, X, by + 28); c.quadraticCurveTo(X - 20, by + 28, X - 27, by - 3); c.closePath();
    c.fillStyle = '#7a1f2e'; c.fill(); c.save(); c.clip();
    c.fillStyle = '#fff'; c.fillRect(X - 30, by - 8, 60, 14); c.fillStyle = '#ff7f8e'; c.beginPath(); c.ellipse(X, by + 28, 15, 9, 0, 0, 7); c.fill(); c.restore();
    c.lineWidth = 4; c.stroke();
  } else if (a.boca === 'lado') { c.moveTo(X - 16, by + 6); c.quadraticCurveTo(X + 10, by + 12, X + 26, by - 4); c.stroke(); }
  else if (a.boca === 'batom') {
    c.fillStyle = '#e2425c'; c.moveTo(X - 25, by + 4); c.quadraticCurveTo(X - 10, by - 10, X, by - 2); c.quadraticCurveTo(X + 10, by - 10, X + 25, by + 4);
    c.quadraticCurveTo(X, by + 28, X - 25, by + 4); c.fill();
    c.strokeStyle = '#8f1f36'; c.lineWidth = 3; c.beginPath(); c.moveTo(X - 22, by + 4); c.quadraticCurveTo(X, by + 11, X + 22, by + 4); c.stroke();
  } else { c.moveTo(X - 13, by + 4); c.lineTo(X + 13, by + 4); c.stroke(); }
}

/** Círculo, triângulo e quadrado da marca, com a mistura de luz do logo. */
export function desenhaMarca(c: CanvasRenderingContext2D, x: number, y: number, lado: number) {
  const k = lado / 40;
  c.save(); c.translate(x, y); c.scale(k, k);
  c.fillStyle = '#e9b75f'; c.beginPath(); c.arc(14.5, 15, 6.5, 0, 7); c.fill();
  c.globalCompositeOperation = 'screen';
  c.fillStyle = '#ff7f8e'; c.beginPath(); c.moveTo(26, 8.5); c.lineTo(33, 20.5); c.lineTo(19, 20.5); c.closePath(); c.fill();
  c.fillStyle = '#5ad2e6'; c.beginPath(); c.moveTo(16, 20.5); c.lineTo(29, 20.5); c.lineTo(29, 33.5); c.lineTo(16, 33.5); c.closePath(); c.fill();
  c.restore();
}
let texMarca: any = null;
function marca(T: T3) {
  if (texMarca) return texMarca;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#171c24'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill();
  desenhaMarca(c, 4, 0, 120);
  return (texMarca = new T.CanvasTexture(cv));
}

/* ---------- Boneco ---------- */

/** comer: usado pelos itens das lanchonetes; não aparece na lista de gestos. */
export type Gesto = 'acenar' | 'dancar' | 'festejar' | 'aplaudir' | 'comer' | GestoNovo;
type GestoNovo = 'sim' | 'nao' | 'reverencia' | 'beijo' | 'rir' | 'apontar' | 'pensar' | 'continencia' | 'agradecer' | 'abraco' | 'duvida' | 'chorar' | 'vergonha' | 'torcer' | 'passinho' | 'robo' | 'girar' | 'polichinelo' | 'chute' | 'mortal';
/** Na ordem da lista; os dez primeiros têm tecla (1 a 9 e 0). Gesto novo = entrada aqui e em DURA + pose em POSES. */
export const GESTOS: [Gesto, string][] = [
  ['acenar', 'Acenar'], ['dancar', 'Dançar'], ['festejar', 'Festejar'], ['aplaudir', 'Aplaudir'], ['sim', 'Sim'], ['nao', 'Não'], ['rir', 'Rir'], ['beijo', 'Mandar beijo'], ['apontar', 'Apontar'], ['reverencia', 'Reverência'],
  ['agradecer', 'Agradecer'], ['abraco', 'Abraço'], ['duvida', 'Não sei'], ['pensar', 'Pensar'], ['vergonha', 'Vergonha'], ['chorar', 'Chorar'], ['continencia', 'Continência'], ['torcer', 'Torcer'],
  ['passinho', 'Passinho'], ['robo', 'Robô'], ['girar', 'Girar'], ['polichinelo', 'Polichinelo'], ['chute', 'Chute'], ['mortal', 'Mortal'],
];
const DURA: Record<Gesto, number> = {
  acenar: 2.2, dancar: 6, festejar: 2.6, aplaudir: 2.4, comer: 1.3, sim: 1.6, nao: 1.7, reverencia: 2.2, beijo: 1.9, rir: 2.8, apontar: 2.2, pensar: 3.4, continencia: 2.2, agradecer: 2.2, abraco: 2.6, duvida: 2, chorar: 3.4,
  vergonha: 2.8, torcer: 4.5, passinho: 6, robo: 6, girar: 1.5, polichinelo: 4.2, chute: 1.3, mortal: 1.15,
};

/** Pose do corpo num instante: ângulos de braços e pernas ([esquerdo, direito]; x negativo = para a frente), inclinação, giro e cabeça. */
type Corpo = { bx: number[]; bz: number[]; px: number[]; pz: number[]; y: number; giro: number; incl: number; lado: number; roda: number; cabX: number; cabY: number; cabZ: number };
const mix = (a: number, b: number, k: number) => a + (b - a) * k, suave = (u: number) => u * u * (3 - 2 * u);
/** Leva um braço (0 ou 1) até (x, z), com z contado para fora do corpo. */
const braco = (c: Corpo, i: number, x: number, z: number, k: number) => { c.bx[i] = mix(c.bx[i], x, k); c.bz[i] = mix(c.bz[i], i ? z : -z, k); };
/** Curva o tronco pelo quadril, com as pernas retas no chão. */
const curva = (c: Corpo, a: number) => { c.roda = a; c.px = [-a, -a]; };
/** t = segundos no gesto, k = 0 a 1 na entrada e na saída, u = parte já feita (0 a 1). */
const POSES: Record<GestoNovo, (c: Corpo, t: number, k: number, u: number) => void> = {
  sim: (c, t, k) => { c.cabX = (0.08 + Math.sin(t * 10) * 0.24) * k; },
  nao: (c, t, k) => { c.cabY = Math.sin(t * 10) * 0.55 * k; },
  reverencia: (c, _t, k, u) => { const q = Math.sin(Math.min(1, u * 1.1) * Math.PI) ** 0.6; curva(c, 0.85 * q); c.cabX = -0.1 * q; braco(c, 0, 0.35, 0.15, k); braco(c, 1, -1.1, -0.75, k); },
  beijo: (c, t, k) => { const v = suave(Math.min(1, Math.max(0, (t - 0.75) / 0.35))); braco(c, 1, mix(-2.2, -1.5, v), mix(-0.45, 0.3, v), k); c.cabX = mix(0.05, -0.1, v) * k; c.incl = 0.1 * v * k; },
  rir: (c, t, k) => { const h = Math.abs(Math.sin(t * 13)); c.y += h * 0.035 * k; c.incl = (-0.14 + h * 0.05) * k; c.cabX = (-0.26 + h * 0.1) * k; for (const i of [0, 1]) braco(c, i, -0.72, -0.5, k); },
  apontar: (c, t, k) => { braco(c, 1, -1.5 + Math.sin(t * 9) * 0.05, -0.04, k); braco(c, 0, 0.15, 0.3, k); c.incl = 0.06 * k; },
  pensar: (c, t, k) => { braco(c, 1, -2.0, -0.42, k); braco(c, 0, -0.75, -0.55, k); c.cabZ = (0.16 + Math.sin(t * 1.6) * 0.05) * k; c.cabX = -0.08 * k; c.cabY = Math.sin(t * 1.1) * 0.16 * k; },
  continencia: (c, _t, k) => { braco(c, 1, -2.72, 0.32, k); braco(c, 0, 0, 0.05, k); c.incl = -0.03 * k; },
  agradecer: (c, _t, k, u) => { for (const i of [0, 1]) braco(c, i, -1.35, -0.42, k); curva(c, Math.sin(u * Math.PI) * 0.4); c.cabX = Math.sin(u * Math.PI) * 0.1; },
  abraco: (c, t, k) => { const v = suave(Math.min(1, Math.max(0, (t - 1) / 0.5))); for (const i of [0, 1]) braco(c, i, -1.42, mix(1.05, -0.36, v), k); c.incl = 0.1 * v * k; c.cabZ = 0.14 * v * k; },
  duvida: (c, t, k) => { for (const i of [0, 1]) braco(c, i, -0.85, 0.85, k); c.y += Math.max(0, Math.sin(t * 5)) * 0.03 * k; c.cabZ = Math.sin(t * 3.2) * 0.2 * k; },
  chorar: (c, t, k) => { for (const i of [0, 1]) braco(c, i, -2.35 + Math.sin(t * 8 + i) * 0.05, -0.32, k); c.incl = 0.2 * k; c.cabX = 0.26 * k; c.y += Math.abs(Math.sin(t * 8)) * 0.02 * k; },
  vergonha: (c, t, k) => { braco(c, 1, -2.42, -0.36, k); c.incl = 0.12 * k; c.cabX = 0.22 * k; c.cabY = Math.sin(t * 4.5) * 0.16 * k; },
  torcer: (c, t, k) => { const s = Math.sin(t * 5); for (const i of [0, 1]) braco(c, i, -0.1, 2.75 + (i ? s : -s) * 0.4, k); c.lado = s * 0.1 * k; c.y += Math.abs(Math.cos(t * 5)) * 0.1 * k; c.cabZ = -s * 0.12 * k; },
  passinho: (c, t, k) => { const s = Math.sin(t * 9), g = Math.sin(t * 2.25); c.px = [s * 0.55 * k, -s * 0.55 * k]; c.pz = [-0.14 * k, 0.14 * k]; c.y += Math.abs(s) * 0.05 * k; c.lado = g * 0.24 * k; c.giro = g * 0.35 * k; for (const i of [0, 1]) braco(c, i, -0.85 + (i ? s : -s) * 0.55, 0.25, k); c.cabX = Math.abs(s) * 0.1 * k; },
  robo: (c, t, k) => { // muda de pose aos trancos, a cada meio segundo
    const n = Math.floor(t / 0.5), v = suave(Math.min(1, (t % 0.5) / 0.14)), P = [[-1.5, 0.1, 0, 0.1], [-1.5, 0.1, -1.5, 0.1], [0, 1.5, -1.5, 0.1], [0, 1.5, 0, 1.5], [-2.9, 0.1, 0, 1.5], [0, 0.1, -2.9, 0.1]], de = P[(n + 5) % 6], a = P[n % 6];
    for (const i of [0, 1]) braco(c, i, mix(de[i * 2], a[i * 2], v), mix(de[i * 2 + 1], a[i * 2 + 1], v), k);
    c.giro = mix([-0.45, 0.45][n % 2], [0.45, -0.45][n % 2], v) * k; c.cabY = -c.giro * 0.8;
  },
  girar: (c, _t, k, u) => { c.giro = suave(u) * Math.PI * 2; for (const i of [0, 1]) braco(c, i, 0, 1.35, k); c.y += Math.sin(u * Math.PI) * 0.12; },
  polichinelo: (c, t, k) => { const v = (1 - Math.cos(t * 9)) / 2; for (const i of [0, 1]) braco(c, i, 0, mix(0.15, 2.75, v), k); c.pz = [-0.42 * v * k, 0.42 * v * k]; c.y += Math.abs(Math.sin(t * 9)) * 0.13 * k - 0.05 * v * k; },
  chute: (c, _t, k, u) => { const v = u < 0.3 ? -suave(u / 0.3) * 0.45 : u < 0.5 ? mix(-0.45, 1, suave((u - 0.3) / 0.2)) : 1 - suave((u - 0.5) / 0.5); c.px[1] = -1.6 * v; c.incl = -0.22 * Math.max(0, v); braco(c, 0, -1.3, 0.1, k); braco(c, 1, 0.5, 0.5, k); },
  mortal: (c, _t, k, u) => { const v = suave(Math.min(1, Math.max(0, (u - 0.12) / 0.76))); c.roda = -v * Math.PI * 2; c.y += Math.sin(Math.min(1, Math.max(0, (u - 0.08) / 0.84)) * Math.PI) * 1.15; const j = Math.sin(v * Math.PI); c.px = [-1.25 * j, -1.25 * j]; for (const i of [0, 1]) braco(c, i, mix(-2.8, -1, j), 0.15, k); },
};
/* ---------- Posturas (jardins, academia e parquinho) ---------- */

/** Ao contrário do gesto, a postura fica até mudar. As pernas do boneco não dobram: só entram posições de perna esticada, menos
    a lótus, que tem pernas próprias. Postura nova = entrada em POSTURAS; a que se repete sem parar (treinos, cama elástica) tem ainda `mexe`. */
export type Postura = 'lotus' | 'montanha' | 'flexao' | 'cachorro' | 'guerreiro' | 'triangulo' | 'aviao' | 'savasana' | 'deitar'
  | 'correr' | 'pedalar' | 'supino' | 'halteres' | 'abdominal' | 'boxe' | 'salto';
/** b = braços [x, z para fora] esquerdo e direito; px e pz = pernas; y = altura; roda = giro para a frente pelo quadril; tomba = para o
    lado; nivel = quanto o nome desce junto com a cabeça. Ângulos das pernas contados a partir do tronco. */
type Alvo = { b: [number, number, number, number]; px: number[]; pz: number[]; y: number; roda: number; tomba: number; cabX: number; cabY: number; nivel: number; olhos?: boolean; /** Muda o que se move, a cada quadro. */ mexe?: (t: number) => Partial<Alvo> };
const DEITADO: Alvo = { b: [0, 0.42, 0, 0.42], px: [0, 0], pz: [-0.12, 0.12], y: -0.56, roda: -Math.PI / 2, tomba: 0, cabX: 0, cabY: 0, nivel: 1.45, olhos: true };
const EM_PE: Alvo = { b: [0, 0.12, 0, 0.12], px: [0, 0], pz: [-0.04, 0.04], y: 0, roda: 0, tomba: 0, cabX: 0, cabY: 0, nivel: 0 };
/** Uma repetição dos treinos de força a cada 3 s, como em TREINOS (lugares.ts). */
const TREINO_W = (Math.PI * 2) / 3;
const POSTURAS: Record<Postura, Alvo> = {
  lotus: { b: [-0.72, 0.2, -0.72, 0.2], px: [0, 0], pz: [0, 0], y: -0.68, roda: 0, tomba: 0, cabX: 0.04, cabY: 0, nivel: 0.68, olhos: true },
  montanha: { b: [0, 2.9, 0, 2.9], px: [0, 0], pz: [-0.04, 0.04], y: 0, roda: 0, tomba: 0, cabX: -0.16, cabY: 0, nivel: -0.05 },
  flexao: { b: [-1.8, 0.06, -1.8, 0.06], px: [-1.8, -1.8], pz: [-0.05, 0.05], y: 0, roda: 1.8, tomba: 0, cabX: 0.2, cabY: 0, nivel: 0.95 },
  cachorro: { b: [-2.5, 0.1, -2.5, 0.1], px: [-1.7, -1.7], pz: [-0.1, 0.1], y: -0.08, roda: 2.15, tomba: 0, cabX: 0.1, cabY: 0, nivel: 1.05 },
  guerreiro: { b: [0, 1.55, 0, 1.55], px: [0, 0], pz: [-0.52, 0.52], y: -0.1, roda: 0, tomba: 0, cabX: 0, cabY: 1.1, nivel: 0.1 },
  triangulo: { b: [0, 1.55, 0, 1.55], px: [0, 0], pz: [-0.52, 0.52], y: -0.1, roda: 0, tomba: -1, cabX: 0, cabY: 0, nivel: 0.4 },
  aviao: { b: [-2.9, 0.12, -2.9, 0.12], px: [-1.38, 0], pz: [0, 0], y: 0, roda: 1.38, tomba: 0, cabX: -0.45, cabY: 0, nivel: 0.75 },
  savasana: DEITADO,
  deitar: { ...DEITADO, b: [0, 0.3, 0, 0.3], y: -0.37, nivel: 1.25 },
  // o y conta a altura do aparelho: esteira 0,2 m, selim e banco
  correr: { ...EM_PE, y: 0.2, nivel: -0.2, mexe: t => { const s = Math.sin(t * 9); return { px: [s * 0.8, -s * 0.8], b: [-0.35 - s * 0.8, 0.12, -0.35 + s * 0.8, 0.12], y: 0.2 + Math.abs(Math.cos(t * 9)) * 0.06, roda: 0.07 }; } },
  pedalar: { ...EM_PE, y: 0.34, roda: 0.3, b: [-1.35, 0.02, -1.35, 0.02], nivel: -0.22, mexe: t => { const s = Math.sin(t * 6); return { px: [-0.62 + s * 0.34, -0.62 - s * 0.34] }; } },
  supino: { ...DEITADO, olhos: false, y: -0.2, nivel: 1.05, mexe: t => { const a = 0.12 + (0.5 - Math.cos(t * TREINO_W) / 2) * 1.2; return { b: [-1.57, a, -1.57, a] }; } },
  halteres: { ...EM_PE, pz: [-0.1, 0.1], mexe: t => { const s = Math.sin(t * TREINO_W / 2); return { b: [-Math.max(0, s) * 1.6, 0.14, -Math.max(0, -s) * 1.6, 0.14] }; } },
  abdominal: { ...DEITADO, olhos: false, y: -0.52, nivel: 0.7, mexe: t => { const u = 0.5 - Math.cos(t * TREINO_W) / 2; return { roda: -Math.PI / 2 + u * 1.05, px: [-u * 1.05, -u * 1.05], b: [-1.2 - u * 0.5, -0.2, -1.2 - u * 0.5, -0.2] }; } },
  boxe: { ...EM_PE, pz: [-0.2, 0.2], y: -0.02, roda: 0.08, mexe: t => { const s = Math.sin(t * 5); return { b: [-1.15 - Math.max(0, s) ** 3 * 0.5, Math.max(0, s) ** 3 * -0.2 - 0.05, -1.15 - Math.max(0, -s) ** 3 * 0.5, Math.max(0, -s) ** 3 * -0.2 - 0.05], px: [-0.2, 0.22], cabY: s * 0.12 }; } },
  salto: { ...EM_PE, mexe: t => { const s = Math.abs(Math.sin(t * 3)); return { b: [0, 0.6 + s * 1.7, 0, 0.6 + s * 1.7], pz: [-0.08 - s * 0.28, 0.08 + s * 0.28] }; } },
};
export const posturaOk = (p: unknown): p is Postura => typeof p === 'string' && Object.prototype.hasOwnProperty.call(POSTURAS, p);
/** Quanto o rótulo com o nome desce na postura. */
export const nivelDe = (p: Postura | null) => (p ? POSTURAS[p].nivel : 0);

export const gestoOk = (g: unknown): g is Gesto => typeof g === 'string' && Object.prototype.hasOwnProperty.call(DURA, g);

export type Boneco = {
  grupo: any;
  /** Altura do rótulo com o nome. */
  altura: number;
  gesto: (g: Gesto) => void;
  /** vel em m/s; noAr = pulando. */
  animar: (dt: number, vel: number, noAr: boolean) => void;
  /** Sentado (assento `assento` m acima dos pés) ou em pé na prancha do patinete (`prancha` m). 0 = não. */
  postura: (assento: number, prancha: number) => void;
  /** Postura de yoga ou descanso (null = nenhuma). */
  posar: (p: Postura | null) => void;
  /** Põe um objeto na mão (null = mão vazia). Quem criou o objeto é que o libera. */
  segurar: (o: any) => void;
  soltar: () => void;
};

/** Monta o boneco com os pés em y = 0, olhando para +z. */
export function criarBoneco(T: T3, av: Avatar, sombra = true): Boneco {
  const mats: any[] = [], texs: any[] = [];
  const mat = (cor: string, o: object = {}) => { const m = new T.MeshStandardMaterial({ color: cor, roughness: 0.72, metalness: 0, ...o }); mats.push(m); return m; };
  const f = av.corpo === 'f';
  const mPele = mat(av.pele), mCab = mat(av.corCabelo, { roughness: 0.55 }), mTopo = mat(av.corTopo), mBaixo = mat(av.corBaixo);
  const mPe = mat(av.corCalcado), mExtra = mat(av.corExtra, { roughness: 0.5 }), mSola = mat('#f4f1ea'), mEsc = mat('#1b1f29', { roughness: 0.4 });
  const grupo = new T.Group(), corpo = new T.Group();
  grupo.add(corpo);
  const poe = (pai: any, geo: any, m: any, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sombra; pai.add(o); return o;
  };

  /* --- pernas --- */
  const vestido = av.topo === 'vestido', saia = vestido || av.baixo === 'saia';
  const pernas = [-1, 1].map(s => {
    const p = new T.Group(); p.position.set(s * (f ? 0.1 : 0.11), 0.82, 0); corpo.add(p);
    const nua = saia || av.baixo === 'short';
    poe(p, capsula(T, f ? 0.088 : 0.094, 0.76, 0.066), nua ? mPele : mBaixo);
    if (!saia && av.baixo === 'short') poe(p, torno(T, 'short', [[0.115, -0.36], [0.108, -0.18], [0.1, 0.02]]), mBaixo).material.side = T.DoubleSide;
    if (!saia && av.baixo === 'jogger') { poe(p, capsula(T, 0.105, 0.62, 0.094), mBaixo); poe(p, g('punho', () => new T.TorusGeometry(0.075, 0.022, 8, 20)), mBaixo, 0, -0.62, 0).rotation.x = Math.PI / 2; }
    if (av.calcado === 'bota') { poe(p, torno(T, 'bota', [[0.07, -0.74], [0.092, -0.62], [0.1, -0.44], [0.104, -0.42]]), mPe).material.side = T.DoubleSide; }
    poe(p, caixa(T, 0.16, 0.13, 0.29, 0.06), mPe, 0, -0.735, 0.045);
    poe(p, caixa(T, 0.17, 0.05, 0.31, 0.024), av.calcado === 'bota' ? mEsc : mSola, 0, -0.795, 0.045);
    return p;
  });

  /* --- tronco --- */
  const tronco = new T.Group(); tronco.position.y = 0.76; corpo.add(tronco);
  const perfil = f
    ? [[0, -0.02], [0.13, -0.015], [0.168, 0.03], [0.166, 0.1], [0.132, 0.21], [0.15, 0.33], [0.166, 0.41], [0.14, 0.49], [0.06, 0.54], [0, 0.545]]
    : [[0, -0.02], [0.13, -0.015], [0.158, 0.03], [0.16, 0.12], [0.168, 0.24], [0.196, 0.39], [0.196, 0.46], [0.15, 0.525], [0.07, 0.56], [0, 0.565]];
  const larg = f ? 1.08 : 1.16, fundo = 0.78, folga = av.topo === 'moletom' || av.topo === 'jaqueta' ? 1.09 : 1;
  const t = poe(tronco, torno(T, 'tronco' + av.corpo, perfil), mTopo); t.scale.set(larg * folga, 1, fundo * folga);
  { const q = poe(tronco, torno(T, 'quadril', [[0, -0.06], [0.12, -0.05], [0.172, 0], [0.172, 0.05], [0.16, 0.08]]), mBaixo); q.scale.set(larg, 1, fundo + 0.04); if (vestido) q.scale.multiplyScalar(0.92); }
  let pano: any = null;
  if (saia) {
    const s = pano = poe(tronco, vestido
      ? torno(T, 'vest', [[0.138, 0.2], [0.172, 0.08], [0.22, -0.1], [0.3, -0.36], [0.31, -0.375]])
      : torno(T, 'saia', [[0.165, 0.09], [0.19, 0], [0.25, -0.16], [0.285, -0.25], [0.292, -0.265]]), vestido ? mTopo : mBaixo);
    s.scale.set(1.04, 1, 0.88); s.material.side = T.DoubleSide;
    if (vestido) { const cinto = poe(tronco, g('cinto', () => new T.TorusGeometry(0.146, 0.018, 8, 28)), mExtra, 0, 0.19, 0); cinto.rotation.x = Math.PI / 2; cinto.scale.set(1.06, 0.82, 1); }
  }
  if (av.topo === 'miolim') {
    const m = new T.MeshStandardMaterial({ map: marca(T), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }); mats.push(m);
    poe(tronco, g('logo', () => new T.CircleGeometry(0.088, 28)), m, 0, 0.36, (f ? 0.166 : 0.197) * fundo + 0.007).castShadow = false;
  }
  if (av.topo === 'moletom') {
    const h = poe(tronco, g('capuz', () => new T.TorusGeometry(0.125, 0.052, 10, 24)), mTopo, 0, 0.53, -0.025); h.rotation.x = Math.PI / 2 - 0.25;
    poe(tronco, caixa(T, 0.21, 0.12, 0.05, 0.022), mat(escurece(av.corTopo, 0.82)), 0, 0.13, 0.135);
    for (const s of [-1, 1]) poe(tronco, capsula(T, 0.007, 0.13), mSola, s * 0.045, 0.5, 0.165);
  }
  if (av.topo === 'jaqueta') {
    poe(tronco, caixa(T, 0.11, 0.42, 0.05, 0.02), mSola, 0, 0.27, f ? 0.12 : 0.138);
    for (const s of [-1, 1]) { const l = poe(tronco, caixa(T, 0.05, 0.17, 0.05, 0.018), mExtra, s * 0.075, 0.42, f ? 0.133 : 0.152); l.rotation.z = s * 0.32; }
  }

  /* --- braços --- */
  const manga = av.topo === 'moletom' || av.topo === 'jaqueta' ? 'longa' : av.topo === 'regata' || vestido ? 'nada' : 'curta';
  const bracos = [-1, 1].map(s => {
    const b = new T.Group(); b.position.set(s * (f ? 0.192 : 0.243), 1.21, 0); corpo.add(b);
    poe(b, capsula(T, f ? 0.05 : 0.06, 0.52, f ? 0.04 : 0.047), mPele, 0, 0.05, 0);
    if (manga === 'curta') poe(b, capsula(T, f ? 0.066 : 0.079, 0.23), mTopo, 0, 0.066, 0);
    if (manga === 'longa') { poe(b, capsula(T, f ? 0.07 : 0.08, 0.46, 0.062), mTopo, 0, 0.066, 0); }
    poe(b, esfera(T, 0.062), mPele, 0, -0.47, 0).scale.set(0.9, 1.1, 0.9);
    return b;
  });

  /* --- cabeça --- */
  poe(corpo, g('pescoco', () => new T.CylinderGeometry(0.058, 0.068, 0.14, 16)), mPele, 0, 1.335, 0);
  const R = 0.29, cab = new T.Group(); cab.position.y = 1.6; corpo.add(cab);
  const cranio = poe(cab, g('cranio', () => new T.SphereGeometry(R, 32, 24)), mPele); cranio.scale.set(1, 1.02, 0.96);
  for (const s of [-1, 1]) poe(cab, esfera(T, 0.055), mPele, s * 0.283, -0.02, 0).scale.set(0.55, 1, 0.8);
  const telas = [false, true].map(fechado => {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 256;
    desenhaRosto(cv.getContext('2d')!, av, fechado);
    const x = new T.CanvasTexture(cv); x.anisotropy = 4; texs.push(x); return x;
  });
  const mRosto = new T.MeshStandardMaterial({ map: telas[0], transparent: true, roughness: 0.6, depthWrite: false }); mats.push(mRosto);
  const rosto = poe(cab, g('rosto', () => new T.SphereGeometry(R * 1.006, 28, 20, Math.PI / 2 - 0.95, 1.9, 0.9, 1.5)), mRosto); rosto.scale.copy(cranio.scale); rosto.castShadow = false;
  if (av.barba === 'cheia') {
    const b = poe(cab, g('barba', () => new T.SphereGeometry(R * 1.05, 26, 10, Math.PI / 2 - 1.35, 2.7, Math.PI * 0.675, Math.PI * 0.27)), mCab); b.scale.set(1, 1.06, 1);
  }

  /* --- cabelo --- */
  const chapeu = av.cabeca === 'bone' || av.cabeca === 'gorro';
  const balanca: any[] = [];
  const calota = (r = 0.312, tilt = -0.62, len = 0.53) => { const c = poe(cab, g(`calota${r}|${len}`, () => new T.SphereGeometry(r, 30, 18, 0, Math.PI * 2, 0, Math.PI * len)), mCab); c.rotation.x = tilt; mCab.side = T.DoubleSide; return c; };
  const mecha = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rz = 0, rx = 0, pai = cab) => { const m = poe(pai, esfera(T, 0.1), mCab, x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, 0, rz); return m; };
  const franja = () => { mecha(-0.15, 0.2, 0.2, 1.05, 0.62, 0.62, 0.7, -0.5); mecha(0.0, 0.245, 0.2, 1.25, 0.6, 0.65, 0.25, -0.6); mecha(0.15, 0.2, 0.2, 1.05, 0.62, 0.62, -0.7, -0.5); };
  switch (av.cabelo) {
    case 'curto': calota(); if (!chapeu) { mecha(-0.12, 0.25, 0.17, 1.2, 0.62, 0.8, 0.5, -0.5); mecha(0.05, 0.27, 0.19, 1.4, 0.62, 0.8, -0.1, -0.5); mecha(0.17, 0.2, 0.17, 0.95, 0.6, 0.7, -0.75, -0.4); } break;
    case 'topete': calota(); if (!chapeu) { mecha(0, 0.31, 0.14, 1.9, 0.95, 1.1, 0, -0.35); mecha(-0.05, 0.38, 0.1, 1.4, 0.75, 1, 0.2, -0.3); mecha(0.08, 0.35, 0.02, 1.3, 0.8, 1.1, -0.2); } break;
    case 'cacheado':
      calota();
      for (let i = 0; i < (chapeu ? 0 : 34); i++) {
        const th = Math.acos(1 - (i + 0.5) / 34 * 1.02), ph = i * 2.39996, v = new T.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)).applyAxisAngle(new T.Vector3(1, 0, 0), -0.6).multiplyScalar(0.315);
        mecha(v.x, v.y, v.z, 0.82, 0.82, 0.82);
      }
      if (chapeu) for (let i = 0; i < 12; i++) { const an = Math.PI * (1.02 + i / 11 * 0.96); mecha(Math.cos(an) * 0.29, -0.05, Math.sin(an) * 0.28, 0.75, 0.75, 0.75); }
      break;
    case 'black': { calota(); const b = poe(cab, g('black', () => new T.IcosahedronGeometry(0.42, 4)), mCab, 0, chapeu ? 0.02 : 0.12, -0.14); if (chapeu) b.scale.set(1, 0.72, 0.8); break; }
    case 'longo': {
      calota(); if (!chapeu) franja();
      const c = new T.Group(); c.position.set(0, 0.02, -0.15); cab.add(c); balanca.push(c);
      mecha(0, -0.2, -0.05, 2.9, 3.9, 1.35, 0, 0, c); for (const s of [-1, 1]) { mecha(s * 0.24, -0.18, 0.1, 0.72, 3, 0.95, s * 0.06, 0, c); mecha(s * 0.13, -0.44, -0.04, 1.3, 1.7, 1, 0, 0, c); }
      break;
    }
    case 'chanel': {
      calota(); if (!chapeu) franja();
      const c = poe(cab, g('chanel', () => new T.SphereGeometry(0.335, 30, 16, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, Math.PI * 0.2, Math.PI * 0.53)), mCab, 0, -0.02, 0); c.scale.set(1, 1.04, 1); break;
    }
    case 'rabo': {
      calota(); if (!chapeu) franja();
      const c = new T.Group(); c.position.set(0, 0.16, -0.29); c.rotation.x = 0.5; cab.add(c); balanca.push(c);
      const el = poe(c, g('elastico', () => new T.TorusGeometry(0.055, 0.024, 8, 18)), mExtra); el.rotation.x = 1.1; mecha(0, -0.07, -0.08, 0.95, 1.3, 0.95, 0, 0.6, c); mecha(0, -0.25, -0.1, 1.05, 2.1, 0.95, 0, 0, c); mecha(0, -0.42, -0.07, 0.6, 1.2, 0.6, 0, -0.2, c); break;
    }
    case 'coque': calota(); if (!chapeu) { franja(); mecha(0, 0.38, -0.1, 1.35, 1.2, 1.35); const el = poe(cab, g('elastico2', () => new T.TorusGeometry(0.09, 0.025, 8, 20)), mExtra, 0, 0.3, -0.08); el.rotation.x = 1.4; } else mecha(0, -0.12, -0.32, 1, 1, 1); break;
    case 'trancas':
      calota(); if (!chapeu) franja();
      for (const s of [-1, 1]) {
        const c = new T.Group(); c.position.set(s * 0.27, -0.1, 0.03); c.rotation.z = s * 0.12; cab.add(c); balanca.push(c);
        for (let i = 0; i < 6; i++) mecha(0, -i * 0.085, i * 0.006, 0.72 - i * 0.04, 0.62, 0.66 - i * 0.04, 0, 0, c);
        poe(c, esfera(T, 0.04), mExtra, 0, -0.5, 0.03); mecha(0, -0.57, 0.03, 0.42, 0.6, 0.42, 0, 0, c);
      }
      break;
    case 'moicano': calota(0.298, -0.62, 0.5).material = mat(escurece(av.corCabelo, 0.55)); if (!chapeu) for (let i = 0; i < 8; i++) { const an = -0.75 + i * 0.32; mecha(0, Math.cos(an) * 0.35, -Math.sin(an) * 0.34, 0.48, 1.5 - Math.abs(i - 3) * 0.13, 0.85, 0, -an); } break;
    case 'raspado': calota(0.298, -0.62, 0.51).material = mat(escurece(av.corCabelo, 0.8), { roughness: 1 }); break;
  }

  /* --- cabeça: acessórios --- */
  if (av.cabeca === 'bone') {
    const c = new T.Group(); c.rotation.x = -0.1; cab.add(c);
    const b = poe(c, g('bone', () => new T.SphereGeometry(0.335, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.44)), mExtra, 0, 0.035, -0.01); b.material.side = T.DoubleSide;
    const v = poe(c, g('aba', () => new T.CylinderGeometry(0.2, 0.2, 0.022, 28)), mExtra, 0, 0.115, 0.3); v.scale.set(1.18, 1, 1.05); v.rotation.x = 0.16; poe(c, esfera(T, 0.024), mSola, 0, 0.37, -0.01);
  } else if (av.cabeca === 'gorro') {
    const b = poe(cab, g('gorro', () => new T.SphereGeometry(0.34, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.42)), mExtra, 0, 0.045, -0.03); b.scale.y = 1.12; b.rotation.x = -0.18;
    const a = poe(cab, g('gorroaba', () => new T.TorusGeometry(0.31, 0.048, 12, 34)), mSola, 0, 0.13, -0.045); a.rotation.x = Math.PI / 2 - 0.18; poe(cab, esfera(T, 0.082), mSola, 0, 0.46, -0.1);
  } else if (av.cabeca === 'headset') {
    poe(cab, g('arco', () => new T.TorusGeometry(0.345, 0.026, 10, 34, Math.PI)), mEsc);
    for (const s of [-1, 1]) { const c = poe(cab, g('fone', () => new T.CylinderGeometry(0.1, 0.1, 0.075, 24)), mEsc, s * 0.335, -0.01, 0); c.rotation.z = Math.PI / 2; const l = poe(cab, g('fonel', () => new T.TorusGeometry(0.072, 0.014, 8, 24)), mat(av.corExtra, { emissive: av.corExtra, emissiveIntensity: 0.8 }), s * 0.376, -0.01, 0); l.rotation.y = Math.PI / 2; }
    const m = poe(cab, capsula(T, 0.012, 0.24), mEsc, -0.33, -0.06, 0.04); m.rotation.x = -1.05; m.rotation.z = 0.3;
  } else if (av.cabeca === 'coroa') {
    const ouro = mat('#f2c14e', { metalness: 0.55, roughness: 0.28, side: T.DoubleSide }), alto = av.cabelo === 'black' ? 0.5 : av.cabelo === 'topete' || av.cabelo === 'moicano' ? 0.38 : 0.31;
    const c = new T.Group(); c.position.set(0, alto, -0.06); c.rotation.x = -0.15; cab.add(c); poe(c, g('coroa', () => new T.CylinderGeometry(0.2, 0.185, 0.09, 30, 1, true)), ouro);
    for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; poe(c, g('ponta', () => new T.ConeGeometry(0.055, 0.12, 4)), ouro, Math.cos(an) * 0.187, 0.09, Math.sin(an) * 0.187); poe(c, esfera(T, 0.02), mExtra, Math.cos(an) * 0.187, 0.16, Math.sin(an) * 0.187); }
  } else if (av.cabeca === 'orelhas') {
    const y = av.cabelo === 'black' ? 0.44 : 0.29;
    for (const s of [-1, 1]) { const c = new T.Group(); c.position.set(s * 0.17, y, -0.02); c.rotation.z = -s * 0.38; cab.add(c); poe(c, g('orelha', () => new T.ConeGeometry(0.095, 0.2, 20)), mCab).scale.z = 0.55; const i = poe(c, g('orelhai', () => new T.ConeGeometry(0.058, 0.13, 20)), mat('#ff9fb0'), 0, -0.012, 0.028); i.scale.z = 0.5; }
  } else if (av.cabeca === 'laco') {
    const c = new T.Group(); c.position.set(0.17, av.cabelo === 'black' ? 0.44 : 0.29, 0.05); c.rotation.z = -0.45; cab.add(c);
    for (const s of [-1, 1]) { const l = poe(c, g('laco', () => new T.ConeGeometry(0.085, 0.16, 18)), mExtra, s * 0.075, 0, 0); l.rotation.z = s * Math.PI / 2; l.scale.z = 0.5; } poe(c, esfera(T, 0.036), mExtra);
  }
  if (av.oculos !== 'nada') {
    const c = new T.Group(); c.position.set(0, 0, 0.285); cab.add(c);
    if (av.oculos === 'visor') {
      const v = poe(cab, g('visor', () => new T.CylinderGeometry(0.318, 0.318, 0.12, 34, 1, true, -1.15, 2.3)), mat(av.corExtra, { emissive: av.corExtra, emissiveIntensity: 0.75, transparent: true, opacity: 0.78, side: T.DoubleSide, roughness: 0.15 }), 0, 0, -0.005); v.castShadow = false;
    } else {
      for (const s of [-1, 1]) {
        const a = poe(c, g('aro', () => new T.TorusGeometry(0.083, 0.011, 10, 32)), av.oculos === 'escuro' ? mEsc : mExtra, s * 0.103, -0.005, 0.005); a.rotation.y = s * 0.34;
        if (av.oculos === 'escuro') { const l = poe(c, g('lente', () => new T.CircleGeometry(0.08, 28)), mat('#10131a', { roughness: 0.12, metalness: 0.3 }), s * 0.103, -0.005, 0.007); l.rotation.y = s * 0.34; }
        const h = poe(cab, capsula(T, 0.009, 0.27), av.oculos === 'escuro' ? mEsc : mExtra, s * 0.285, 0.005, 0.23); h.rotation.x = Math.PI / 2; h.rotation.z = -s * 0.03;
      }
      const p = poe(c, capsula(T, 0.01, 0.05), av.oculos === 'escuro' ? mEsc : mExtra, 0.025, 0.005, 0.02); p.rotation.z = -Math.PI / 2;
    }
  }

  /* --- costas --- */
  let asas: any[] = [], capa: any = null;
  if (av.costas === 'mochila') {
    poe(tronco, caixa(T, 0.32, 0.38, 0.17, 0.07), mExtra, 0, 0.29, -0.24); poe(tronco, caixa(T, 0.23, 0.17, 0.08, 0.035), mat(escurece(av.corExtra, 0.75)), 0, 0.2, -0.34);
    for (const s of [-1, 1]) { const a = poe(tronco, g('alca', () => new T.TorusGeometry(0.17, 0.02, 8, 20, Math.PI)), mat(escurece(av.corExtra, 0.75)), s * 0.12, 0.35, 0); a.rotation.y = Math.PI / 2; a.scale.y = 0.92; }
  } else if (av.costas === 'asas') {
    const geo = g('asa', () => { const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.12, 0.32, 0.4, 0.52, 0.72, 0.5); s.bezierCurveTo(0.68, 0.32, 0.62, 0.24, 0.54, 0.18); s.bezierCurveTo(0.56, 0.06, 0.48, -0.03, 0.4, -0.06); s.bezierCurveTo(0.38, -0.18, 0.26, -0.24, 0.16, -0.22); s.bezierCurveTo(0.08, -0.18, 0.03, -0.1, 0, 0); return new T.ShapeGeometry(s, 14); });
    const m = mat(av.corExtra, { side: T.DoubleSide, emissive: av.corExtra, emissiveIntensity: 0.4 });
    asas = [-1, 1].map(s => { const c = new T.Group(); c.position.set(s * 0.05, 0.34, -0.17); tronco.add(c); const a = poe(c, geo, m); a.scale.x = s; const b = poe(c, geo, mSola, 0, 0, -0.012); b.scale.set(s * 0.6, 0.6, 1); return c; });
  } else if (av.costas === 'capa') {
    capa = new T.Group(); capa.position.set(0, 0.48, -0.13); tronco.add(capa);
    const c = poe(capa, g('capa', () => { const x = new T.CylinderGeometry(0.2, 0.36, 0.95, 20, 6, true, Math.PI - 1.05, 2.1); x.translate(0, -0.475, 0.13); return x; }), mExtra); mExtra.side = T.DoubleSide; c.scale.z = 0.85;
  }

  /* --- pernas dobradas, só quando senta --- */
  let dobradas: any = null, assento = 0, prancha = 0, mao: any = null, par: any = null;
  const dobrar = () => {
    const d = new T.Group(); d.position.y = 0.82; corpo.add(d);
    const nua = saia || av.baixo === 'short', larga = av.baixo === 'jogger' && !saia, coxa = av.baixo === 'short' && !saia ? mBaixo : nua ? mPele : mBaixo;
    for (const s of [-1, 1]) {
      const x = s * (f ? 0.1 : 0.11), r = larga ? 0.105 : f ? 0.088 : 0.094;
      poe(d, capsula(T, r, 0.5, r * 0.9), coxa, x, 0, -0.06).rotation.x = -Math.PI / 2;
      poe(d, capsula(T, r * 0.9, 0.5, 0.066), av.calcado === 'bota' ? mPe : nua ? mPele : mBaixo, x, 0.06, 0.36);
      poe(d, caixa(T, 0.16, 0.13, 0.29, 0.06), mPe, x, -0.42, 0.41); poe(d, caixa(T, 0.17, 0.05, 0.31, 0.024), av.calcado === 'bota' ? mEsc : mSola, x, -0.48, 0.41);
    }
    return d;
  };

  /* --- pernas cruzadas, só na lótus --- */
  let cruzadas: any = null, posando: Postura | null = null, pv: Alvo | null = null, at = 0;
  const cruzar = () => {
    const d = new T.Group(); d.position.y = 0.82; corpo.add(d);
    const nua = saia || av.baixo === 'short', coxa = nua && saia ? mPele : mBaixo, canela = av.calcado === 'bota' ? mPe : nua ? mPele : mBaixo, r = f ? 0.088 : 0.094;
    const liga = (a: number[], b: number[], r1: number, r2: number, m: any) => { const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), c = poe(d, capsula(T, r1, +(v.length() + r2).toFixed(3), r2), m, a[0], a[1], a[2]); c.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), v.normalize()); };
    for (const s of [-1, 1]) {
      const j = [s * 0.4, -0.01, 0.27], pe = [-s * 0.12, -0.03, s > 0 ? 0.42 : 0.3];
      liga([s * 0.1, 0.01, -0.02], j, r, r * 0.86, coxa); liga(j, pe, r * 0.86, 0.066, canela);
      const p = poe(d, caixa(T, 0.16, 0.13, 0.29, 0.06), mPe, pe[0] - s * 0.09, pe[1], pe[2]); p.rotation.y = -s * 1.35;
    }
    return d;
  };
  const verPernas = () => { const c = posando === 'lotus'; if (c && !cruzadas) cruzadas = cruzar(); if (cruzadas) cruzadas.visible = c; pernas.forEach(x => (x.visible = !assento && !c)); if (pano) pano.scale.y = assento || c ? 0.4 : 1; };

  let fase = 0, tempo = Math.random() * 10, pisca = 2 + Math.random() * 3, g0: Gesto | null = null, gt = 0, mv = 0, ar = 0;
  const alvo = { bx: [0, 0], bz: [0, 0], px: [0, 0] };
  return {
    grupo,
    altura: av.cabelo === 'black' || av.cabeca === 'coroa' ? 2.35 : 2.2,
    gesto(x) { g0 = x; gt = 0; },
    postura(a, p) {
      assento = a; prancha = p;
      if (a && !dobradas) dobradas = dobrar();
      if (dobradas) dobradas.visible = !!a;
      verPernas();
    },
    posar(p) {
      if (p === posando) return;
      posando = p; verPernas();
      if (p && (!pv || at < 0.05)) { const a = POSTURAS[p]; pv = { ...a, b: [...a.b], px: [...a.px], pz: [...a.pz] }; }
    },
    segurar(o) {
      if (mao) bracos[0].remove(mao); if (par) bracos[1].remove(par); mao = o; par = null;
      if (o) { o.position.set(0, -0.47, 0); bracos[0].add(o); if (o.userData.par) bracos[1].add((par = o.clone())); } // halteres: um em cada mão
    },
    animar(dt, vel, noAr) {
      const rapido = vel; tempo += dt; if (prancha) vel = 0; mv += (Math.min(1.35, vel / 4.6) - mv) * Math.min(1, dt * 12); ar += ((noAr ? 1 : 0) - ar) * Math.min(1, dt * 14);
      fase += dt * (4.5 + vel * 1.15) * (vel > 0.1 ? 1 : 0.0);
      pisca -= dt; if (pisca < 0) pisca = 2.4 + Math.random() * 3.2; mRosto.map = pisca < 0.13 ? telas[1] : telas[0];
      if (posando || (vel > 0.4 && g0 && g0 !== 'comer')) g0 = null;
      const s = Math.sin(fase), resp = Math.sin(tempo * 1.9);
      let y = Math.abs(Math.cos(fase)) * 0.055 * mv, giro = 0, incl = 0.1 * mv * mv, lado = 0, cabX = 0, cabY = 0, cabZ = 0, roda = 0, pz = [0, 0];
      alvo.px = [s * 0.75 * mv, -s * 0.75 * mv]; alvo.bx = [-s * 0.72 * mv, s * 0.72 * mv]; alvo.bz = [-0.13 - resp * 0.02, 0.13 + resp * 0.02];
      if (assento) { alvo.bx = [-0.62, -0.62]; alvo.bz = [0.06, -0.06]; }
      if (mao) { alvo.bx[0] = -1.05 + alvo.bx[0] * 0.12; alvo.bz[0] = -0.1; }
      if (prancha) { alvo.bx = [-1.12, -1.12]; alvo.bz = [-0.04, 0.04]; alvo.px = [-0.16, 0.2]; incl = 0.05 + Math.min(0.1, rapido * 0.007); }
      if (g0) {
        gt += dt; const k = Math.min(1, gt * 6, (DURA[g0] - gt) * 6), w = Math.sin(gt * 11);
        if (g0 === 'acenar') { alvo.bz[1] = 0.13 + k * (2.45 + w * 0.32); alvo.bx[1] = -0.15 * k; cabZ = 0.12 * k; }
        else if (g0 === 'festejar') { alvo.bz = [-0.13 - k * (2.7 + w * 0.12), 0.13 + k * (2.7 + w * 0.12)]; y += Math.abs(Math.sin(gt * 7)) * 0.24 * k; cabX = -0.12 * k; }
        else if (g0 === 'comer') { alvo.bx[0] += (-2.05 + Math.sin(gt * 14) * 0.05 - alvo.bx[0]) * k; alvo.bz[0] += (0.5 - alvo.bz[0]) * k; cabX = 0.12 * k; }
        else if (g0 === 'aplaudir') { const p = Math.max(0, Math.sin(gt * 15)) * 0.22; alvo.bx = [-1.25 * k, -1.25 * k]; alvo.bz = [k * (0.42 - p), -k * (0.42 - p)]; }
        else if (g0 !== 'dancar') {
          const c: Corpo = { bx: alvo.bx, bz: alvo.bz, px: [...alvo.px], pz, y, giro, incl, lado, roda, cabX, cabY, cabZ };
          POSES[g0](c, gt, Math.max(0, k), Math.min(1, gt / DURA[g0]));
          if (k > 0.5 && ['rir', 'chorar', 'agradecer', 'beijo'].includes(g0)) mRosto.map = telas[1]; // olhos fechados
          ({ incl, cabX, cabY, cabZ } = c);
          // Sentado ou de patinete, só braços, tronco e cabeça acompanham: nada de salto, giro ou chute.
          if (assento || prancha) { incl += Math.max(0, c.roda); if (prancha) incl = Math.min(incl, 0.3); } else { ({ y, giro, lado, roda, pz } = c); alvo.px = c.px; }
        }
        else { const b = gt * 7.4; lado = Math.sin(b / 2) * 0.13 * k; giro = Math.sin(b / 2) * 0.45 * k; y += Math.abs(Math.sin(b)) * 0.06 * k; alvo.bz = [-0.13 - k * (1.15 + Math.sin(b) * 0.95), 0.13 + k * (1.15 - Math.sin(b) * 0.95)]; alvo.bx = [-0.5 * k, -0.5 * k]; alvo.px = [Math.max(0, Math.sin(b / 2)) * -0.5 * k, Math.max(0, -Math.sin(b / 2)) * -0.5 * k]; cabZ = Math.sin(b) * 0.1 * k; }
        if (gt >= DURA[g0]) g0 = null;
      }
      // Postura: vai de uma para a outra aos poucos, e solta depressa quando a pessoa levanta.
      let tomba = 0;
      at += ((posando ? 1 : 0) - at) * Math.min(1, dt * (posando ? 4 : 9));
      if (pv && at > 0.003) {
        const p = pv, mexe = posando && POSTURAS[posando].mexe, q = Math.min(1, dt * (mexe ? 16 : 2.6));
        if (posando) {
          const a = mexe ? { ...POSTURAS[posando], ...mexe(tempo) } : POSTURAS[posando]; for (let i = 0; i < 4; i++) p.b[i] = mix(p.b[i], a.b[i], q); for (let i = 0; i < 2; i++) { p.px[i] = mix(p.px[i], a.px[i], q); p.pz[i] = mix(p.pz[i], a.pz[i], q); }
          for (const c of ['y', 'roda', 'tomba', 'cabX', 'cabY'] as const) p[c] = mix(p[c], a[c], q);
          if (a.olhos) mRosto.map = telas[1];
        }
        for (const i of [0, 1]) { alvo.bx[i] = mix(alvo.bx[i], p.b[i * 2], at); alvo.bz[i] = mix(alvo.bz[i], (i ? 1 : -1) * (p.b[i * 2 + 1] + resp * 0.015), at); alvo.px[i] = mix(alvo.px[i], p.px[i], at); }
        pz = [0, 1].map(i => mix(pz[i], p.pz[i] - p.tomba, at));
        y = mix(y, p.y, at); roda = mix(roda, p.roda, at); tomba = p.tomba * at; incl *= 1 - at; giro *= 1 - at; lado *= 1 - at; cabX = mix(cabX, p.cabX, at); cabY = mix(cabY, p.cabY, at); cabZ *= 1 - at;
      }
      for (let i = 0; i < 2; i++) {
        const l = i ? 1 : -1;
        bracos[i].rotation.x = alvo.bx[i] * (1 - ar) - 0.5 * ar; bracos[i].rotation.z = alvo.bz[i] + l * 0.9 * ar;
        pernas[i].rotation.x = alvo.px[i] * (1 - ar) + (i ? -0.55 : 0.35) * ar; pernas[i].rotation.z = pz[i];
      }
      if (mao) mao.rotation.x = -bracos[0].rotation.x; if (par) par.rotation.x = -bracos[1].rotation.x; // o item fica de pé
      // sentado, a coxa (0.09 abaixo do quadril, que fica em 0.82) encosta no assento
      if (assento) y = assento + 0.09 - 0.82 + y * 0.3; else y += prancha;
      if (pano) pano.rotation.set(roda > 0 ? -roda : 0, 0, -tomba); // na reverência a saia fica reta com as pernas
      // no mortal e na reverência o corpo roda em torno do quadril (0.9 m), não dos pés
      const eixo = mix(0.9, 0.82, at); // nas posturas, as pernas pedem o quadril exato
      corpo.position.set(lado + eixo * Math.sin(tomba), y + eixo * (1 - Math.cos(roda)) + eixo * (1 - Math.cos(tomba)), -eixo * Math.sin(roda)); corpo.rotation.set(incl + roda, giro, tomba);
      tronco.scale.y = 1 + resp * 0.008; cab.rotation.set(cabX - incl * 0.6 + resp * 0.012, cabY, cabZ);
      balanca.forEach((c, i) => { c.rotation.x = (av.cabelo === 'rabo' ? 0.5 : 0) + Math.sin(fase * 2 + i) * 0.09 * mv + 0.16 * mv + resp * 0.012; });
      asas.forEach((c, i) => { c.rotation.y = (i ? 1 : -1) * (0.35 + Math.sin(tempo * (noAr ? 16 : 3.2)) * (noAr ? 0.5 : 0.16)); });
      if (capa) capa.rotation.x = 0.06 + mv * 0.42 + Math.sin(tempo * 2.4 + fase) * 0.035;
    },
    soltar() {
      mats.forEach(m => m.dispose()); texs.forEach(x => x.dispose());
      if (grupo.parent) grupo.parent.remove(grupo);
    },
  };
}
