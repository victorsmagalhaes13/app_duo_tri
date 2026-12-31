/* Miolim City — o mundo 3D (three.js r128 de public/shared/vendor): a vila de convivência, onde todos chegam, ligada por
   uma avenida à praça da fonte e aos bairros dos jogos (um por categoria, com os estandes espalhados), câmera, controles, colisão e os outros jogadores.
   A planta depende só da lista de jogos recebida, então é igual para todos. Peças repetidas são InstancedMesh. */

import { caixa, criarBoneco, desenhaMarca, nivelDe, type Avatar, type Boneco, type Gesto, type Postura } from './avatar';
import { fazCeu, type CeuVivo } from './ceu3d';
import type { Ceu } from './clima';
import type { CidadeConfig } from './config';
import { MODO_NENHUM, pedagio, type ItemId, type LojaId, type Modo } from './convivencia';
import { SALAS, type EstadoEvento } from './eventos';
import { PRANCHA, criarItem, criarPatinete, solta3D } from './itens3d';
import { JARDIM_R, espalharJardins, type AtividadeId, type Jardim } from './jardins';
import { fazJardins } from './jardins3d';
import { estacoesDasZonas, posicionarZonas, type Mov, type ZonaId, type ZonaPlanta } from './lugares';
import { lojasDasZonas } from './lugares3d';
import { espalharCaixas, imoveisDoBairro, type Caixa, type ImovelId, type ImovelMundo } from './moradia';
import { fazCaixas } from './moradia3d';
import { fazLugares } from './parque3d';
import type { Pose } from './rede';
import { ASSENTO, VILA_R, fazEstacao, fazVila, lojasDaVila, type Estacao, type EstacaoViva, type LojaMundo, type Lugar, type Obra, type VilaPlanta } from './vila';

/* eslint-disable @typescript-eslint/no-explicit-any */
type T3 = any;

export type JogoCidade = { id: string; nome: string; cor: string; fundo: string; svg: string };
export type RuaCidade = { id: string; nome: string; cor: string; jogos: JogoCidade[] };
export type Estande = { jogo: JogoCidade; rua: string; cor: string; x: number; z: number; ry: number; px: number; pz: number; /** Onde o caminho até ele sai da rua. */ cx: number; cz: number };
export type Planta = { estandes: Estande[]; ruas: { id: string; nome: string; cor: string; ang: number; fim: number }[]; salas: { x: number; z: number; ry: number }[]; raio: number; vila: VilaPlanta; lojas: LojaMundo[]; estacoes: Estacao[]; jardins: Jardim[]; zonas: ZonaPlanta[]; imoveis: ImovelMundo[]; caixas: Caixa[] };
/** O que dá para fazer aqui, além de jogar. */
export type Acao = { tipo: 'sentar'; ocupado: boolean; atividade?: AtividadeId; /** O que o botão diz num brinquedo e em quantos segundos dá para entrar (0 = já). */ brinquedo?: string; nome?: string; espera?: number } | { tipo: 'loja'; loja: LojaId } | { tipo: 'estacao' } | { tipo: 'caixa' } | { tipo: 'imovel'; imovel: ImovelId };
/** Uma sala da rua "Eventos": o evento, o jogo e o que aparece no telão. */
export type SalaCidade = { id: string; nome: string; estado: EstadoEvento; jogo: JogoCidade; quando: string; rotulo: string; carregou: boolean; linhas: { posicao: number; nome: string; valor: string; eu: boolean }[] };

export type EventosMundo = {
  /** Estande ao alcance (ou null). */
  perto: (e: Estande | null) => void;
  /** Sala de evento em que o jogador está (ou null). */
  sala: (id: string | null) => void;
  /** Lugar para sentar, balcão, imóvel, caixa eletrônico ou estação de patinete ao alcance (ou null). */
  acao: (a: Acao | null) => void;
  /** Sentou, levantou, mudou de postura, subiu ou desceu do patinete. `atividade` = a do lugar (jardim ou academia) em que a pessoa está; `brinquedo` = o nome dele. */
  modo: (m: { sentado: boolean; patinete: boolean; postura: Postura | null; atividade: AtividadeId | null; brinquedo: string | null }) => void;
  /** A cada quadro, a posição daqui. */
  mover: (x: number, z: number, ry: number, vel: number, ar: boolean) => void;
  distancia: (uid: string, d: number) => void;
  som: (nome: string, forca?: number) => void;
};

const PRACA = 27, BASE_L = 6.4, BASE_P = 4.4;
/* Rua dos eventos: salas grandes, mais longe da praça, onde já há largura entre as ruas vizinhas. */
const SALA_INICIO = 58, SALA_PASSO = 13, SALA_L = 10, SALA_P = 7.4, SALA_LADO = 9.5;
/* Estandes: LADO = o mais perto da rua que um estande fica; ENTRE = distância mínima entre dois; BORDA = folga até o bairro vizinho. */
const INICIO = 46, LADO = 8.2, ENTRE = 11.5, BORDA = 4.7;

const sorteio = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/** Distância de um ponto ao segmento a-b. */
const aoSegmento = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => { const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * u, z - az - dz * u); };

/** Espalha `n` estandes pelo bairro de uma categoria: `d` = ao longo da rua, `s` = para o lado dela (negativo = outro lado). Sorteio
    com semente da própria categoria, então é igual para todos. `livre` recusa pontos já tomados por outra coisa. */
function espalhar(id: string, n: number, maior: number, meia: number, inicio: number, livre: (d: number, s: number) => boolean) {
  const rnd = sorteio([...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1), l: { d: number; s: number; giro: number }[] = [];
  // Bairro com poucos jogos também usa quase todo o comprimento do maior ("maior" = jogos dele).
  let fim = inicio + Math.max(n, maior * 0.85) * 9;
  for (let k = 0; k < n; k++) {
    // Os primeiros da lista ficam mais perto da praça; o passo cai com a distância porque lá o bairro é mais largo.
    let achou = false;
    for (let t = 0; !achou; t++) {
      if (t && t % 60 === 0) fim += 6;
      const base = inicio + (fim - inicio) * Math.sqrt(k / n), d = t ? Math.min(fim, base + rnd() * (6 + t * 0.35)) : base, max = d * Math.tan(meia) - BORDA / Math.cos(meia);
      const lado = (k % 2 ? 1 : -1) * (t > 40 && rnd() < 0.5 ? -1 : 1), s = lado * (LADO + (max - LADO) * rnd());
      // Entre a rua e a frente de um estande não pode haver outro.
      if (max < LADO || !livre(d, s) || l.some(o => Math.hypot(o.d - d, o.s - s) < ENTRE || (o.s * s > 0 && Math.abs(o.d - d) < 6.6))) continue;
      l.push({ d, s, giro: (rnd() - 0.5) * 0.7 }); achou = true;
    }
  }
  return l;
}

/** Posição de cada rua e estande. Um bairro por categoria em volta da praça, com a rua no meio e os estandes espalhados dos dois lados,
    mais a rua dos eventos (sempre existe, para a planta não mudar quando um evento começa ou acaba) e, ao lado dela, a avenida sem
    estandes que liga a cidade à vila de convivência, fora do calçadão, onde todos chegam. */
export function montarPlanta(ruas: RuaCidade[]): Planta {
  const uteis = ruas.filter(r => r.jogos.length), estandes: Estande[] = [], salas: Planta['salas'] = [];
  uteis.splice(Math.ceil(uteis.length / 2), 0, { id: 'eventos', nome: 'Eventos', cor: '#f7f2ff', jogos: [] }, { id: 'convivencia', nome: 'Convivência', cor: '#9fe58a', jogos: [] });
  // Meia largura do bairro, em ângulo; com poucas ruas, no máximo 45°. Muitas ruas = fatias estreitas: os estandes começam mais longe.
  const n = uteis.length, meia = Math.PI / n, abre = Math.min(meia, Math.PI / 4), inicio = Math.max(INICIO, (LADO + BORDA / Math.cos(abre)) / Math.tan(abre) + 0.5);
  const eixo = (i: number) => { const a = (i / n) * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a); return { a, dx, dz, nx: dz, nz: -dx }; };
  const maior = Math.max(...uteis.map(r => r.jogos.length));
  let raio = 70;
  const ie = uteis.findIndex(r => r.id === 'eventos'), e = eixo(ie), fimSalas = SALA_INICIO + (SALAS / 2 - 1) * SALA_PASSO + 8;
  for (let k = 0; k < SALAS; k++) { const d = SALA_INICIO + Math.floor(k / 2) * SALA_PASSO, s = k % 2 ? 1 : -1; salas.push({ x: e.dx * d + e.nx * s * SALA_LADO, z: e.dz * d + e.nz * s * SALA_LADO, ry: Math.atan2(-e.nx * s, -e.nz * s) }); }
  const saida = uteis.map((r, i) => {
    const { a, dx, dz, nx, nz } = eixo(i);
    let fim = r.id === 'eventos' ? fimSalas : inicio;
    const onde = espalhar(r.id, r.jogos.length, maior, abre, inicio, (d, s) => !salas.some(v => Math.hypot(dx * d + nx * s - v.x, dz * d + nz * s - v.z) < 10.5));
    onde.forEach(({ d, s, giro }, k) => {
      const x = dx * d + nx * s, z = dz * d + nz * s, ry = Math.atan2(-nx * Math.sign(s), -nz * Math.sign(s)) + giro, px = x + Math.sin(ry) * 3.7, pz = z + Math.cos(ry) * 3.7, da = px * dx + pz * dz;
      // Caminho: do lado da rua (5 m do eixo) até a frente do estande.
      estandes.push({ jogo: r.jogos[k], rua: r.id, cor: r.cor, x, z, ry, px, pz, cx: dx * da + nx * Math.sign(s) * 5, cz: dz * da + nz * Math.sign(s) * 5 });
      fim = Math.max(fim, d + 6); raio = Math.max(raio, Math.hypot(d, s) + 5);
    });
    raio = Math.max(raio, fim);
    return { id: r.id, nome: r.nome, cor: r.cor, ang: a, fim };
  });
  raio += 9;
  const av = saida.find(r => r.id === 'convivencia')!; av.fim = raio - 4;
  const dv = raio + VILA_R - 6, vila: VilaPlanta = { x: Math.sin(av.ang) * dv, z: Math.cos(av.ang) * dv, ry: av.ang + Math.PI, r: VILA_R };
  // Estações: quatro em volta da praça, nos vãos entre as ruas, viradas para a fonte; na entrada da vila, perto de onde todos chegam; e nas zonas (lugares.ts).
  const naPraca = (a: number): Estacao => ({ x: Math.sin(a) * 23, z: Math.cos(a) * 23, ry: a + Math.PI, px: Math.sin(a) * 20.8, pz: Math.cos(a) * 20.8 });
  const c = Math.cos(vila.ry), s = Math.sin(vila.ry), em = (x: number, z: number) => [vila.x + x * c + z * s, vila.z - x * s + z * c], [ex, ez] = em(-10, 23), [px, pz] = em(-8.9, 21.1);
  const iv = saida.indexOf(av), vaos = [...new Set([0, Math.floor(iv / 2), iv, iv + Math.floor((n - iv) / 2)])];
  // Jardins de atividades: nos vãos verdes que sobram, sem mexer no lugar de mais nada.
  const eixoRua = (r: { ang: number }) => [Math.sin(r.ang) * raio, Math.cos(r.ang) * raio];
  const jardins = espalharJardins(raio, (x, z) => Math.min(
    raio - 6 - Math.hypot(x, z), Math.hypot(x, z) - 36, Math.hypot(x - vila.x, z - vila.z) - vila.r - 3,
    ...saida.map(r => { const [a, b] = eixoRua(r); return aoSegmento(x, z, 0, 0, a, b) - (r.id === 'convivencia' ? 7.4 : 6.4); }), ...salas.map(q => Math.hypot(x - q.x, z - q.z) - 6.8),
    ...estandes.map(q => Math.min(Math.hypot(x - q.x, z - q.z) - 4.2, Math.hypot(x - q.px, z - q.pz) - 2.9, aoSegmento(x, z, q.cx, q.cz, q.px, q.pz) - 1.6)),
  ), (x, z) => {
    let m = Infinity, p: [number, number] = [0, 0];
    for (const r of saida) { const dx = Math.sin(r.ang), dz = Math.cos(r.ang), k = Math.max(0, x * dx + z * dz), q = Math.hypot(x - dx * k, z - dz * k); if (q < m) { m = q; p = [dx * k, dz * k]; } }
    return p;
  });
  // Shopping, academia, parquinho, parque e bairro: fora do calçadão, cada um no fim de uma rua.
  const zonas = posicionarZonas(raio, av.ang, saida.filter(r => r.id !== 'convivencia').map(r => r.ang));
  // Caixas eletrônicos da praça: em dois vãos sem estação, um de cada lado.
  const semEstacao = saida.map((_, i) => i).filter(i => !vaos.includes(i)), naFonte = [...new Set([0.25, 0.75].map(k => semEstacao[Math.floor(semEstacao.length * k)]))].filter(i => i !== undefined).map(i => saida[i].ang + meia);
  return { imoveis: imoveisDoBairro(zonas), caixas: espalharCaixas(naFonte, vila, zonas), zonas, jardins, estandes, ruas: saida, salas, raio, vila, lojas: [...lojasDaVila(vila), ...lojasDasZonas(zonas)], estacoes: [...vaos.map(i => naPraca(saida[i].ang + meia)), ...estacoesDasZonas(zonas), { x: ex, z: ez, ry: Math.atan2(px - ex, pz - ez), px, pz }] };
}

type Remoto = { /** Lugar em que está, quando ele se mexe ou conta o tempo, e há quantos segundos; `vista` = onde ela aparece, no brinquedo. */ lugar: Lugar | null; dentro: number; vista?: Mov | null; modo: Modo; patinete: any; mao: any; boneco: Boneco; x: number; z: number; ry: number; y: number; vy: number; alvo: Pose; rotulo: HTMLElement; altura: number };
type Bloco = { x: number; z: number; w: number; d: number; s: number; c: number };
type Sala = { k: string; g: any; cv: HTMLCanvasElement; tx: any; blocos: Bloco[]; rolos: { x: number; z: number; r: number }[]; feixe: any; tela: string; dados: SalaCidade | null; img: HTMLImageElement | null };

export class Mundo {
  readonly planta: Planta;
  eu = { x: 0, z: 0, y: 0, ry: 0, vy: 0, vel: 0 };
  yaw = 0; pitch = 0.3; zoom = 6.6;
  private r: any; private cena: any; private cam: any; private sol: any; private frente: any; private hemi: any; private ceu!: CeuVivo;
  private boneco: Boneco; private meuRotulo: HTMLElement;
  private outros = new Map<string, Remoto>();
  private blocos: Bloco[] = []; private rolos: { x: number; z: number; r: number }[] = [];
  private teclas = new Set<string>(); private joy = { x: 0, y: 0 }; private correndo = false;
  private vivo = true; private quadro = 0; private antes = 0; private tempo = 0; private distCam = 6.6; private passo = 0; private arrastou = 0;
  private perto: Estande | null = null; private salaPerto: string | null = null;
  private salas: (Sala | null)[] = Array(SALAS).fill(null); private blocosFixos: Bloco[] = []; private rolosFixos: { x: number; z: number; r: number }[] = [];
  private anima: ((t: number, dt: number) => void)[] = [];
  private lugares: Lugar[] = []; private vivos: Lugar[] = []; private dentro = 0; private areas: { x: number; z: number; r: number }[] = []; private inicio = Date.now() / 1000 - performance.now() / 1000; private relogio = 0; private quadroZ = { t: 0, dt: 0, ex: 0, ez: 0, cam: { x: 0, y: 0, z: 0 } }; private sentado: Lugar | null = null; private patinete: any = null; private mao: any = null; private item: ItemId | null = null; private postura: Postura | null = null;
  private placas: (tem: ImovelId[]) => void = () => {};
  private estacoes: EstacaoViva[] = []; private semPatinete = false; private acaoK = '';
  private confete: any = null; private feixe: any = null; private destaque = '';
  private lentos = 0; private pr = 1;
  private soltar: (() => void)[] = [];
  private halos: { x: number; y: number; z: number; cor: string; t: number }[] = [];
  pausado = false;

  constructor(private T: T3, private el: HTMLElement, private rotulos: HTMLElement, ruas: RuaCidade[], avatar: Avatar, apelido: string, private ev: EventosMundo, estande?: string | null) {
    this.planta = montarPlanta(ruas);
    this.areas = [{ x: 0, z: 0, r: this.planta.raio }, ...[this.planta.vila, ...this.planta.zonas].map(v => ({ x: v.x, z: v.z, r: v.r - 0.7 }))];
    const toque = matchMedia('(pointer:coarse)').matches;
    const r = (this.r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    this.pr = Math.min(devicePixelRatio || 1, toque ? 1.4 : 1.75);
    r.setPixelRatio(this.pr);
    r.shadowMap.enabled = !toque; r.shadowMap.type = T.PCFSoftShadowMap;
    r.domElement.className = 'cid-canvas'; r.domElement.setAttribute('aria-label', 'Miolim City, mundo 3D');
    el.prepend(r.domElement);
    this.cena = new T.Scene(); this.cam = new T.PerspectiveCamera(58, 1, 0.25, 900);
    this.cena.fog = new T.Fog('#8a4a86', 60, 260);
    this.hemi = new T.HemisphereLight('#fff', '#444', 0.9); this.cena.add(this.hemi);
    this.sol = new T.DirectionalLight('#fff', 0.8); this.cena.add(this.sol, this.sol.target);
    // luz fraca que acompanha a câmera: os rostos ficam claros mesmo de costas para o sol
    this.frente = new T.DirectionalLight('#fff1e2', 0.34); this.cena.add(this.frente, this.frente.target, new T.AmbientLight('#ffe9f0', 0.14));
    this.sol.castShadow = !toque;
    const s = this.sol.shadow; s.mapSize.set(2048, 2048); s.camera.left = s.camera.bottom = -32; s.camera.right = s.camera.top = 32; s.camera.near = 1; s.camera.far = 150; s.bias = -0.0006; s.normalBias = 0.03;

    this.ceu = fazCeu({ T, cena: this.cena, cam: this.cam, hemi: this.hemi, luz: this.sol, leve: toque, zonas: this.planta.zonas, som: (n, f) => this.ev.som(n, f) });
    this.fazChao(); this.fazPraca(); this.fazRuas(); this.fazEstandes(toque); this.fazVerde(); this.fazConvivencia(); this.fazHorizonte(); this.fazHalos();
    this.blocosFixos = this.blocos; this.rolosFixos = this.rolos;

    this.boneco = criarBoneco(T, avatar); this.cena.add(this.boneco.grupo);
    this.meuRotulo = this.fazRotulo(apelido, true);
    if (!estande || !this.irPara(estande)) this.irParaVila();
    this.controles(); this.medir();
    this.antes = performance.now();
    const roda = () => { if (!this.vivo) return; this.quadro = requestAnimationFrame(roda); this.passoDe(performance.now()); };
    roda();
  }

  /* ================= Cenário ================= */
  private add(geo: any, mat: any, x = 0, y = 0, z = 0, pai = this.cena) { const m = new this.T.Mesh(geo, mat); m.position.set(x, y, z); pai.add(m); return m; }
  private lam = (cor: string, o: object = {}) => new this.T.MeshLambertMaterial({ color: cor, ...o });
  private luz = (cor: string, o: object = {}) => new this.T.MeshBasicMaterial({ color: cor, ...o });
  private tela(w: number, h: number, f: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d')!, w, h);
    const t = new this.T.CanvasTexture(cv); t.anisotropy = 8; return t;
  }
  private varios(geo: any, mat: any, n: number, sombra = false) {
    const m = new this.T.InstancedMesh(geo, mat, Math.max(1, n)); m.count = n; m.frustumCulled = false; m.castShadow = sombra; m.receiveShadow = sombra; this.cena.add(m);
    const o = new this.T.Object3D(), c = new this.T.Color();
    return (i: number, x: number, y: number, z: number, ry = 0, sx = 1, sy = 1, sz = 1, cor?: string) => {
      o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (cor) m.setColorAt(i, c.set(cor));
    };
  }
  private halo(x: number, y: number, z: number, cor: string, t = 3) { this.halos.push({ x, y, z, cor, t }); }

  /** Céu, luzes, névoa e chuva: a hora e o clima de São Paulo ou o ambiente fixado pelo admin (clima.ts). */
  tempoDaCidade(c: Ceu) { this.ceu.mudar(c); }

  private fazChao() {
    const T = this.T, R = this.planta.raio, rnd = sorteio(5);
    const t = this.tela(256, 256, (c, w, h) => {
      c.fillStyle = '#1f9a80'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { c.fillStyle = ['#25a98c', '#1a8b75', '#36bd97', '#187f70'][i % 4]; c.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 2 + rnd() * 5); }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(70, 70);
    const g = this.add(new T.CircleGeometry(R + 130, 80), this.lam('#ffffff', { map: t })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true;
    // calçadão em volta da cidade
    const an = this.add(new T.RingGeometry(R - 5, R + 1, 120), this.lam('#4a3f9a'), 0, 0.03); an.rotation.x = -Math.PI / 2; an.receiveShadow = true;
    const l = this.add(new T.RingGeometry(R + 1, R + 1.35, 120), this.luz('#ff7f8e'), 0, 0.05); l.rotation.x = -Math.PI / 2;
  }

  private fazPraca() {
    const T = this.T;
    const t = this.tela(1024, 1024, (c, w) => {
      const m = w / 2; c.fillStyle = '#3a3286'; c.fillRect(0, 0, w, w); c.translate(m, m);
      for (let anel = 0; anel < 13; anel++) {
        const r0 = anel * 40, n = 6 + anel * 6;
        for (let i = 0; i < n; i++) { const a = (i + (anel % 2) / 2) / n * 6.2832, b = a + 6.2832 / n; c.beginPath(); c.arc(0, 0, r0 + 38, a + 0.006, b - 0.006); c.arc(0, 0, r0, b - 0.006, a + 0.006, true); c.closePath(); c.fillStyle = ['#4b41a5', '#443a99', '#5349b0', '#3f3690'][(i * 7 + anel * 3) % 4]; c.fill(); }
      }
      c.lineWidth = 9; [['#e9b75f', 172], ['#ff7f8e', 300], ['#5ad2e6', 432]].forEach(([k, r]) => { c.strokeStyle = k as string; c.beginPath(); c.arc(0, 0, r as number, 0, 7); c.stroke(); });
      for (let i = 0; i < 12; i++) { c.save(); c.rotate(i / 12 * 6.2832); c.translate(0, -366); c.fillStyle = ['#e9b75f', '#ff7f8e', '#5ad2e6'][i % 3]; c.beginPath(); if (i % 3 === 0) c.arc(0, 0, 22, 0, 7); else if (i % 3 === 1) { c.moveTo(0, -25); c.lineTo(25, 19); c.lineTo(-25, 19); } else c.rect(-20, -20, 40, 40); c.fill(); c.restore(); }
    });
    const p = this.add(new T.CircleGeometry(PRACA, 90), this.lam('#ffffff', { map: t }), 0, 0.06); p.rotation.x = -Math.PI / 2; p.receiveShadow = true;
    const b = this.add(new T.RingGeometry(PRACA, PRACA + 0.4, 90), this.luz('#e9b75f'), 0, 0.075); b.rotation.x = -Math.PI / 2;

    // fonte com a marca do Miolim
    const f = new T.Group(); this.cena.add(f);
    const pedra = this.lam('#6a5fd0'), agua = this.luz('#5ad2e6', { transparent: true, opacity: 0.82 });
    const borda = this.add(new T.TorusGeometry(5.4, 0.42, 14, 60), pedra, 0, 0.42, 0, f); borda.rotation.x = Math.PI / 2; borda.castShadow = true;
    this.add(new T.CylinderGeometry(5.6, 5.8, 0.5, 60, 1, true), pedra, 0, 0.25, 0, f);
    const a = this.add(new T.CircleGeometry(5.3, 60), agua, 0, 0.38, 0, f); a.rotation.x = -Math.PI / 2;
    this.add(new T.CylinderGeometry(1.4, 1.9, 1.5, 40), pedra, 0, 0.75, 0, f).castShadow = true;
    const fio = this.add(new T.TorusGeometry(1.5, 0.07, 8, 50), this.luz('#e9b75f'), 0, 1.5, 0, f); fio.rotation.x = Math.PI / 2;
    this.rolos.push({ x: 0, z: 0, r: 5.9 });
    const gotas = this.varios(new T.SphereGeometry(0.085, 6, 5), this.luz('#d6f8ff', { transparent: true, opacity: 0.85 }), 90);
    const nuvem = this.cena.children[this.cena.children.length - 1];
    this.anima.push(t2 => { for (let i = 0; i < 90; i++) { const an = (i % 15) / 15 * 6.2832, k = (t2 * 0.62 + i * 0.137) % 1, r = 4.7 - k * 2.9; gotas(i, Math.sin(an) * r, 0.4 + Math.sin(k * Math.PI) * 2.3, Math.cos(an) * r, 0, 1 - k * 0.4, 1, 1); } nuvem.instanceMatrix.needsUpdate = true; });

    const br = (cor: string) => new T.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.38, roughness: 0.28, metalness: 0.1 });
    const marca = new T.Group(); marca.position.y = 5.6; f.add(marca);
    const c1 = this.add(new T.SphereGeometry(1.35, 40, 28), br('#e9b75f'), -1.35, 1.15, 0, marca);
    const tri = new T.Shape(); tri.moveTo(0, 1.35); tri.lineTo(1.5, -1.2); tri.lineTo(-1.5, -1.2); tri.closePath();
    const gt = new T.ExtrudeGeometry(tri, { depth: 1, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 4 }); gt.center();
    const c2 = this.add(gt, br('#ff7f8e'), 1.5, 1.2, 0, marca), c3 = this.add(caixa(T, 2.4, 2.4, 2.4, 0.4, 6), br('#5ad2e6'), 0.1, -1.55, 0, marca);
    [c1, c2, c3].forEach(m => (m.castShadow = true));
    this.anima.push(t2 => { marca.rotation.y = t2 * 0.45; marca.position.y = 5.7 + Math.sin(t2 * 0.9) * 0.28; c2.rotation.z = Math.sin(t2 * 0.8) * 0.12; c3.rotation.x = Math.sin(t2 * 0.6) * 0.15; });
    this.halo(0, 5.8, 0, '#ff9f8e', 15); this.halo(0, 1.6, 0, '#5ad2e6', 9);
    const pt = new T.PointLight('#ffb48a', 0.75, 30, 1.6); pt.position.set(0, 6, 0); this.cena.add(pt);

    // bancos
    const banco = this.varios(caixa(T, 2.6, 0.16, 0.75, 0.07), this.lam('#ffffff'), 10, true), pe = this.varios(new T.BoxGeometry(2.1, 0.42, 0.5), this.lam('#2a2466'), 10, true);
    for (let i = 0; i < 10; i++) { const an = (i + 0.5) / 10 * 6.2832, x = Math.sin(an) * 11.5, z = Math.cos(an) * 11.5; banco(i, x, ASSENTO - 0.02, z, an, 1, 1, 1, ['#e9b75f', '#ff7f8e', '#5ad2e6'][i % 3]); pe(i, x, 0.2, z, an); this.bloco(x, z, 1.4, 0.45, an); this.lugaresNoBanco(x, z, an + Math.PI); }
  }
  /** Dois lugares num banco comum, olhando para `ry`. */
  private lugaresNoBanco(x: number, z: number, ry: number) {
    const fx = Math.sin(ry), fz = Math.cos(ry);
    for (const s of [-0.62, 0.62]) { const lx = x + fz * s, lz = z - fx * s; this.lugares.push({ x: lx, z: lz, ry, sx: lx + fx * 1.05, sz: lz + fz * 1.05 }); }
  }

  /** Bancos da avenida, vila de convivência (vila.ts) e estações de patinete. */
  private fazConvivencia() {
    const T = this.T, { vila, lojas, estacoes, ruas, raio } = this.planta, av = ruas.find(r => r.id === 'convivencia')!, dx = Math.sin(av.ang), dz = Math.cos(av.ang);
    const obra: Obra = {
      T, cena: this.cena, add: (g, m, x, y, z, pai) => this.add(g, m, x, y, z, pai), lam: this.lam, luz: this.luz, tela: (w, h, f) => this.tela(w, h, f), varios: (g, m, n, s) => this.varios(g, m, n, s),
      halo: (x, y, z, c, t) => this.halo(x, y, z, c, t), bloco: (x, z, w, d, ry) => this.bloco(x, z, w, d, ry), rolo: (x, z, r) => { this.rolos.push({ x, z, r }); }, escreve: (...a) => this.escreve(...a),
    };
    const ds: number[] = []; for (let d = 46; d < raio - 18; d += 14) ds.push(d);
    const banco = this.varios(caixa(T, 2.6, 0.16, 0.75, 0.07), this.lam('#ffffff'), ds.length * 2, true), pe = this.varios(new T.BoxGeometry(2.1, 0.42, 0.5), this.lam('#2a2466'), ds.length * 2, true);
    ds.forEach((d, i) => [-1, 1].forEach((s, k) => { const x = dx * d + dz * s * 6.3, z = dz * d - dx * s * 6.3, ry = Math.atan2(-dz * s, dx * s); banco(i * 2 + k, x, ASSENTO - 0.02, z, ry, 1, 1, 1, ['#9fe58a', '#e9b75f', '#ff7f8e'][(i + k) % 3]); pe(i * 2 + k, x, 0.2, z, ry); this.bloco(x, z, 1.4, 0.45, ry); this.lugaresNoBanco(x, z, ry); }));
    const js = fazJardins(obra, this.planta.jardins); this.lugares.push(...js.lugares); this.anima.push(() => js.perto(this.eu.x, this.eu.z, this.cam.position));
    const zs = fazLugares(obra, this.planta.zonas, lojas); this.lugares.push(...zs.lugares); this.placas = zs.moradias; fazCaixas(obra, this.planta.caixas);
    this.anima.push((_t, dt) => zs.anima(Object.assign(this.quadroZ, { t: this.relogio, dt, ex: this.eu.x, ez: this.eu.z, cam: this.cam.position })));
    const v = fazVila(obra, vila, lojas.filter(l => !l.loja.onde)); this.lugares.push(...v.lugares); this.anima.push((_t, dt) => v.anima(dt, this.eu.x, this.eu.z, this.cam.position));
    this.vivos = this.lugares.filter(l => l.dentro !== undefined);
    this.estacoes = estacoes.map(e => fazEstacao(obra, e));
  }

  private bloco(x: number, z: number, w: number, d: number, ry: number) { this.blocos.push({ x, z, w, d, s: Math.sin(ry), c: Math.cos(ry) }); }

  private fazRuas() {
    const T = this.T, { ruas } = this.planta;
    const t = this.tela(256, 256, (c, w) => {
      c.fillStyle = '#3f3790'; c.fillRect(0, 0, w, w);
      for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { c.fillStyle = ['#4a41a0', '#443b98', '#5148aa'][(i * 5 + k * 3) % 3]; c.fillRect(i * 64 + 2, k * 64 + 2, 60, 60); }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    // postes de luz: dos dois lados, do portal ao fim de cada rua, sem ficar na frente de estande, sala ou caminho
    const E = this.planta.estandes, luzes: [number, number][] = [];
    for (const r of ruas) for (let d = 38.6, k = 0; d < r.fim + 1; d += 17, k++) for (const s of k % 2 ? [1] : [-1, 1]) {
      const x = Math.sin(r.ang) * d + Math.cos(r.ang) * s * 5.9, z = Math.cos(r.ang) * d - Math.sin(r.ang) * s * 5.9;
      if (E.every(e => Math.hypot(e.x - x, e.z - z) > 4.4 && aoSegmento(x, z, e.cx, e.cz, e.px, e.pz) > 1.7) && this.planta.salas.every(v => Math.hypot(v.x - x, v.z - z) > 6.8) && Math.hypot(this.planta.vila.x - x, this.planta.vila.z - z) > VILA_R + 11) luzes.push([x, z]);
    }
    const postes = this.varios(new T.CylinderGeometry(0.07, 0.11, 4.4, 10), this.lam('#2b2566'), luzes.length, true), bolas = this.varios(new T.SphereGeometry(0.32, 16, 12), this.luz('#ffffff'), luzes.length);
    luzes.forEach(([x, z], i) => { postes(i, x, 2.2, z); bolas(i, x, 4.55, z, 0, 1, 1, 1, '#ffe2a6'); this.halo(x, 4.55, z, '#ffc46b', 4.2); this.rolos.push({ x, z, r: 0.25 }); });
    // caminhos da rua até a frente de cada estande
    const trilha = this.varios((() => { const g = new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; })(), this.lam('#ffffff'), E.length);
    this.cena.children[this.cena.children.length - 1].receiveShadow = true;
    const largo = this.varios((() => { const g = new T.CircleGeometry(1, 40); g.rotateX(-Math.PI / 2); return g; })(), this.lam('#ffffff'), E.length);
    this.cena.children[this.cena.children.length - 1].receiveShadow = true;
    E.forEach((e, i) => {
      const dx = e.px - e.cx, dz = e.pz - e.cz, c = Math.hypot(dx, dz);
      trilha(i, (e.px + e.cx) / 2, 0.03, (e.pz + e.cz) / 2, Math.atan2(dx, dz), 2.6, 1, c + 0.6, '#5a4fb4'); largo(i, e.x + (e.px - e.x) * 0.3, 0.026, e.z + (e.pz - e.z) * 0.3, 0, 5, 1, 5, '#4a41a0');
    });
    ruas.forEach((r, i) => {
      const dx = Math.sin(r.ang), dz = Math.cos(r.ang), nx = dz, nz = -dx, de = PRACA - 1.2, comp = r.fim - de, meio = de + comp / 2;
      const tx = t.clone(); tx.needsUpdate = true; tx.repeat.set(2.6, comp / 4.2);
      const p = this.add(new T.PlaneGeometry(10.8, comp), this.lam('#ffffff', { map: tx }), dx * meio, 0.035 + i * 0.0006, dz * meio); p.rotation.set(-Math.PI / 2, r.ang, 0, 'YXZ'); p.receiveShadow = true;
      // passarela até o calçadão de fora
      const R = this.planta.raio, sobra = R - 4 - r.fim;
      if (sobra > 0.5) { const q = this.add(new T.PlaneGeometry(4, sobra + 1), this.lam('#4a3f9a'), dx * (r.fim + sobra / 2), 0.032, dz * (r.fim + sobra / 2)); q.rotation.set(-Math.PI / 2, r.ang, 0, 'YXZ'); q.receiveShadow = true; }
      for (const s of [-1, 1]) { const l = this.add(new T.PlaneGeometry(0.16, comp - 2), this.luz(r.cor), dx * (meio + 1) + nx * s * 5.35, 0.07, dz * (meio + 1) + nz * s * 5.35); l.rotation.set(-Math.PI / 2, r.ang, 0, 'YXZ'); }
      // Quem vem da vila lê "Praça dos jogos" no portal da praça e "Jogos e eventos" no da saída da vila.
      const vila = r.id === 'convivencia';
      this.portal(r, 32, r.nome, vila ? 'Praça dos jogos' : r.nome);
      if (vila) this.portal(r, this.planta.raio - 13, r.nome, 'Jogos e eventos');
    });    // varal de luzes ligando os portais
    const n = ruas.length;
    if (n > 2) for (let i = 0; i < n; i++) { const a = ruas[i].ang, b = i + 1 < n ? ruas[i + 1].ang : Math.PI * 2; const p = (ang: number, s: number) => [Math.sin(ang) * 32 + Math.cos(ang) * s, Math.cos(ang) * 32 - Math.sin(ang) * s]; const [x0, z0] = p(a, 5.2), [x1, z1] = p(b, -5.2); for (let k = 1; k < 9; k++) { const u = k / 9; this.halo(x0 + (x1 - x0) * u, 5.4 - Math.sin(u * Math.PI) * 1.1, z0 + (z1 - z0) * u, ['#e9b75f', '#ff7f8e', '#5ad2e6'][k % 3], 0.75); } }
  }

  /** Portal sobre a rua, a `d` metros da praça: `ida` é o nome para quem sai da praça; `vinda`, para quem chega a ela. */
  private portal(r: Planta['ruas'][number], d: number, ida: string, vinda: string) {
    const T = this.T, dx = Math.sin(r.ang), dz = Math.cos(r.ang), nx = dz, nz = -dx, g = new T.Group(); g.position.set(dx * d, 0, dz * d); g.rotation.y = r.ang; this.cena.add(g);
    const cor = this.lam(r.cor, { emissive: r.cor, emissiveIntensity: 0.35 }), esc = this.lam('#2b2566');
    for (const s of [-1, 1]) {
      this.add(caixa(T, 1.1, 5.2, 1.1, 0.2), esc, s * 5.2, 2.6, 0, g).castShadow = true; this.add(caixa(T, 1.5, 0.5, 1.5, 0.14), cor, s * 5.2, 0.25, 0, g); this.add(new T.SphereGeometry(0.62, 22, 16), cor, s * 5.2, 5.65, 0, g);
      for (const y of [1.5, 3]) this.add(new T.BoxGeometry(1.14, 0.12, 1.14), cor, s * 5.2, y, 0, g);
      this.rolos.push({ x: dx * d + nx * s * 5.2, z: dz * d + nz * s * 5.2, r: 0.85 }); this.halo(dx * d + nx * s * 5.2, 5.65, dz * d + nz * s * 5.2, r.cor, 3.6);
    }
    const arco = this.add(new T.TorusGeometry(5.2, 0.2, 12, 50, Math.PI), cor, 0, 5.2, 0, g); arco.scale.y = 0.62;
    const placa = (nome: string) => this.tela(1024, 208, (c, w, h) => {
      c.fillStyle = '#171338'; c.beginPath(); (c as any).roundRect ? (c as any).roundRect(6, 6, w - 12, h - 12, 60) : c.rect(6, 6, w - 12, h - 12); c.fill(); c.lineWidth = 11; c.strokeStyle = r.cor; c.stroke();
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; let f = 108; do c.font = `800 ${f}px "Bricolage Grotesque", sans-serif`; while (c.measureText(nome).width > w - 130 && (f -= 4) > 40); c.fillText(nome, w / 2, h / 2 + 6);
    });
    const a = placa(ida), b = vinda === ida ? a : placa(vinda);
    for (const s of [0, Math.PI]) { const q = this.add(new T.PlaneGeometry(8.4, 1.7), this.luz('#ffffff', { map: s ? a : b, transparent: true }), 0, 5.75, s ? -0.26 : 0.26, g); q.rotation.y = s; }
    this.add(caixa(T, 8.1, 1.4, 0.44, 0.18), esc, 0, 5.75, 0, g);
  }

  private fazEstandes(toque: boolean) {
    const T = this.T, E = this.planta.estandes, n = E.length;
    const base = this.varios(caixa(T, BASE_L, 0.34, BASE_P, 0.12), this.lam('#ffffff'), n, true), parede = this.varios(caixa(T, 6, 4.9, 0.4, 0.14), this.lam('#ffffff'), n, true);
    const col = this.varios(caixa(T, 0.42, 4.2, 0.42, 0.12), this.lam('#ffffff'), n * 2, true), toldo = this.varios(this.geoToldo(), this.lam('#ffffff', { side: T.DoubleSide }), n, true);
    const fita = this.varios(new T.BoxGeometry(BASE_L - 0.2, 0.09, 0.06), this.luz('#ffffff'), n), balcao = this.varios(caixa(T, 0.95, 1.05, 0.7, 0.14), this.lam('#ffffff'), n * 2, true), tampo = this.varios(caixa(T, 1.1, 0.12, 0.85, 0.05), this.luz('#ffffff'), n * 2);
    const aneis = this.varios((() => { const g = new T.RingGeometry(1.05, 1.28, 40); g.rotateX(-Math.PI / 2); return g; })(), this.luz('#ffffff', { transparent: true, opacity: 0.95 }), n), mAn = this.cena.children[this.cena.children.length - 1];
    const disco = this.varios((() => { const g = new T.CircleGeometry(1.05, 36); g.rotateX(-Math.PI / 2); return g; })(), this.luz('#ffffff', { transparent: true, opacity: 0.25, depthWrite: false }), n);
    // cartaz (arte do jogo) e letreiro (nome) dividem uma textura só
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    [[-2.6, 2.6, 0.62, 3.87, 0, 0.8], [-3.05, 3.05, 4.62, 5.57, 0.8, 1]].forEach(([x0, x1, y0, y1, v0, v1], k) => { const z = k ? 0.5 : 0; pos.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z); uv.push(0, v0, 1, v0, 1, v1, 0, v1); const b = k * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); });
    const gc = new T.BufferGeometry(); gc.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gc.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); gc.setIndex(idx); gc.computeVertexNormals();
    const caixaLetreiro = this.varios(caixa(T, 6.4, 1.2, 0.42, 0.18), this.lam('#ffffff'), n, true);
    const L = (e: Estande, x: number, z: number) => [e.x + x * Math.cos(e.ry) + z * Math.sin(e.ry), e.z - x * Math.sin(e.ry) + z * Math.cos(e.ry)];
    const faixas: any[] = [];
    E.forEach((e, i) => {
      const cor = e.jogo.cor; let [x, z] = [e.x, e.z];
      base(i, x, 0.17, z, e.ry, 1, 1, 1, '#4d43a6'); [x, z] = L(e, 0, -1.85); parede(i, x, 2.7, z, e.ry, 1, 1, 1, '#2f2875'); this.bloco(x, z, 3.05, 0.3, e.ry);
      [-1, 1].forEach((s, k) => { [x, z] = L(e, s * 2.88, 1.72); col(i * 2 + k, x, 2.3, z, e.ry, 1, 1, 1, e.cor); this.rolos.push({ x, z, r: 0.3 }); [x, z] = L(e, s * 2.05, 1.5); balcao(i * 2 + k, x, 0.86, z, e.ry, 1, 1, 1, '#3a3286'); tampo(i * 2 + k, x, 1.43, z, e.ry, 1, 1, 1, cor); this.bloco(x, z, 0.52, 0.42, e.ry); });
      [x, z] = L(e, 0, 0); toldo(i, x, 4.32, z, e.ry, 1, 1, 1, cor); [x, z] = L(e, 0, 2.2); fita(i, x, 0.2, z, e.ry, 1, 1, 1, cor);
      [x, z] = L(e, 0, 1.98); caixaLetreiro(i, x, 5.1, z, e.ry, 1, 1, 1, e.cor);
      aneis(i, e.px, 0.085, e.pz, 0, 1, 1, 1, cor); disco(i, e.px, 0.08, e.pz, 0, 1, 1, 1, cor);
      const m = this.add(gc, this.luz('#171338'), ...([0, 0, 0] as [number, number, number])); [x, z] = L(e, 0, -1.63); m.position.set(x, 0, z); m.rotation.y = e.ry;
      // o letreiro vai na frente do estande; o cartaz, na parede do fundo
      faixas.push(m);
      [x, z] = L(e, 0, 0.4); this.halo(x, 2.4, z, cor, 5);
    });
    const pz = gc.attributes.position; for (let k = 4; k < 8; k++) pz.setZ(k, 3.61 + 0.235); pz.needsUpdate = true;
    gc.computeBoundingSphere();
    let px = 0; this.anima.push(t => { if (++px % 2) return; const s = 1 + Math.sin(t * 2.6) * 0.07; E.forEach((e, i) => aneis(i, e.px, 0.085, e.pz, 0, s, 1, s)); mAn.instanceMatrix.needsUpdate = true; });
    // artes: uma por vez, das mais próximas às mais distantes, para não travar a entrada
    const larg = toque ? 320 : 512;
    const carrega = async () => {
      try { await document.fonts.load('800 60px "Bricolage Grotesque"'); } catch { /* fonte do sistema */ }
      const fila = E.map((e, i) => ({ e, m: faixas[i] }));
      while (fila.length && this.vivo) {
        let k = 0, menor = Infinity; fila.forEach(({ e }, i) => { const d = Math.hypot(e.x - this.eu.x, e.z - this.eu.z); if (d < menor) { menor = d; k = i; } });
        const { e, m } = fila.splice(k, 1)[0];
        const img = await imagemDoSvg(e.jogo.svg);
        if (!this.vivo) return;
        const tx = this.tela(larg, Math.round(larg * 0.78125), (c, w, h) => {
          const h0 = Math.round(h * 0.2); c.fillStyle = e.jogo.fundo; c.fillRect(0, h0, w, h - h0); if (img) c.drawImage(img, 0, h0, w, h - h0);
          c.fillStyle = '#171338'; c.fillRect(0, 0, w, h0); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
          let f = h0 * 0.62; do c.font = `800 ${f}px "Bricolage Grotesque", sans-serif`; while (c.measureText(e.jogo.nome).width > w * 0.93 && (f -= 2) > 14); c.fillText(e.jogo.nome, w / 2, h0 * 0.54);
        });
        m.material.map = tx; m.material.color.set('#ffffff'); m.material.needsUpdate = true;
        await new Promise(ok => setTimeout(ok, 12));
      }
    };
    carrega();
  }
  /** Toldo inclinado em gomos, mais alto atrás. */
  private geoToldo() {
    const T = this.T, g = new T.PlaneGeometry(6.3, 4.3, 24, 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), v = (y + 2.15) / 4.3; p.setXYZ(i, x, 0.1 + v * 0.62 + Math.abs(Math.sin((x / 6.3) * Math.PI * 6)) * 0.14, -y + 0.25); }
    g.computeVertexNormals(); return g;
  }

  private fazVerde() {
    const T = this.T, rnd = sorteio(2024), { ruas, raio } = this.planta, n = ruas.length, arv: number[][] = [], flo: number[][] = [];
    const meia = Math.PI / Math.max(1, n);
    for (let i = 0; i < n; i++) {
      const a = ruas[i].ang + meia, dx = Math.sin(a), dz = Math.cos(a);
      for (let d = 38; d < raio - 8; d += 5 + d * 0.025) {
        const largura = d * Math.tan(Math.min(1.2, meia)) - 11.6;
        if (largura > 0.6) for (let k = 0; k < Math.min(3, 1 + Math.floor(largura / 4)); k++) { const s = (rnd() * 2 - 1) * largura, dd = d + rnd() * 3; arv.push([dx * dd + dz * s, dz * dd - dx * s, 0.8 + rnd() * 0.65, rnd()]); }
        if (largura > -1.2) for (let k = 0; k < 5; k++) { const s = (rnd() * 2 - 1) * Math.max(1, largura + 1.4), dd = d + rnd() * 4; flo.push([dx * dd + dz * s, dz * dd - dx * s, 0.6 + rnd() * 0.8, rnd()]); }
      }
    }
    for (let i = 0; i < 90; i++) { const a = rnd() * 6.2832, d = raio + 5 + rnd() * 26; arv.push([Math.sin(a) * d, Math.cos(a) * d, 1 + rnd() * 0.9, rnd()]); }
    // a rua dos eventos é mais larga: nada de árvore dentro das salas
    const E = this.planta.estandes, longe = (x: number, z: number, m: number) => E.every(e => Math.hypot(x - e.x, z - e.z) > m && aoSegmento(x, z, e.cx, e.cz, e.px, e.pz) > m - 3);
    for (const l of [arv, flo]) l.splice(0, l.length, ...l.filter(([x, z]) => longe(x, z, l === arv ? 5.8 : 4.4) && !this.planta.salas.some(s => Math.hypot(x - s.x, z - s.z) < 7.6) && [this.planta.vila, ...this.planta.zonas].every(v => Math.hypot(x - v.x, z - v.z) > v.r + 3) && this.planta.jardins.every(j => Math.hypot(x - j.x, z - j.z) > JARDIM_R + (l === arv ? 1.8 : 0.5))));
    const tronco = this.varios(new T.CylinderGeometry(0.16, 0.26, 2, 8), this.lam('#6b3f5a'), arv.length, true), copa = this.varios(new T.IcosahedronGeometry(1, 2), this.lam('#ffffff'), arv.length * 3, true);
    const cores = [['#ff7f8e', '#ff9aa6', '#f2637a'], ['#e9b75f', '#f7cf7c', '#de9d45'], ['#3cc7b4', '#5ad2e6', '#2aa9a4'], ['#b06be0', '#c78bf0', '#8f55cc'], ['#3fbf83', '#63d69b', '#2d9d70']];
    arv.forEach(([x, z, s, c], i) => {
      const p = cores[Math.floor(c * cores.length)]; tronco(i, x, s, z, 0, s, s, s);
      [[0, 2.7, 0, 1.45], [0.85, 2.25, 0.35, 1.02], [-0.72, 2.35, -0.45, 1.08]].forEach(([ox, oy, oz, r], k) => copa(i * 3 + k, x + ox * s, oy * s, z + oz * s, c * 6, r * s, r * s * 0.9, r * s, p[k]));
      if (Math.hypot(x, z) < raio) this.rolos.push({ x, z, r: 0.35 * s });
    });
    const flor = this.varios(new T.SphereGeometry(0.17, 8, 6), this.lam('#ffffff', { emissive: '#444444' }), flo.length), moita = this.varios(new T.IcosahedronGeometry(0.36, 1), this.lam('#ffffff'), flo.length);
    flo.forEach(([x, z, s, c], i) => { moita(i, x, 0.16 * s, z, c * 6, s * 1.3, s * 0.8, s * 1.3, c > 0.5 ? '#23a184' : '#1b8a76'); flor(i, x + 0.1, 0.45 * s, z, 0, s, s, s, ['#ffd772', '#ff8fa0', '#8be6f5', '#f4f1ff'][Math.floor(c * 4)]); });
  }

  private fazHorizonte() {
    const T = this.T, rnd = sorteio(99), R = this.planta.raio, N = 120;
    const t = this.tela(128, 256, (c, w, h) => { c.fillStyle = '#5a5a78'; c.fillRect(0, 0, w, h); for (let y = 8; y < h - 8; y += 16) for (let x = 7; x < w - 8; x += 15) { const k = rnd(); c.fillStyle = k < 0.42 ? '#3c3c58' : k < 0.7 ? '#ffe0a0' : k < 0.86 ? '#ffb0b8' : '#b5f2ff'; c.fillRect(x, y, 9, 10); } });
    const g = new T.BoxGeometry(1, 1, 1), u = g.attributes.uv; for (let i = 8; i < 12; i++) u.setXY(i, 0.01, 0.01); // teto sem janelas
    const predio = this.varios(g, this.luz('#ffffff', { map: t }), N), topo = this.varios(new T.BoxGeometry(1, 1, 1), this.luz('#ffffff'), N);
    for (let i = 0; i < N; i++) { const a = i / N * 6.2832 + rnd() * 0.03, fora = [this.planta.vila, ...this.planta.zonas]; let d = R + 36 + (i % 3) * 17 + rnd() * 9; while (fora.some(v => Math.hypot(Math.sin(a) * d - v.x, Math.cos(a) * d - v.z) < v.r + 16)) d += 6; const h = 14 + rnd() * 26 + (i % 3) * 10, w = 8 + rnd() * 6, x = Math.sin(a) * d, z = Math.cos(a) * d; predio(i, x, h / 2, z, a, w, h, w, ['#8a78ff', '#b46ad8', '#5f7bea', '#e0708f', '#4aa7c4'][i % 5]); topo(i, x, h + 0.25, z, a, w * 1.03, 0.5, w * 1.03, ['#e9b75f', '#ff7f8e', '#5ad2e6'][i % 3]); }
    // dirigível
    const z = new T.Group(); this.cena.add(z); this.add(new T.SphereGeometry(4, 30, 20), this.lam('#e9b75f', { emissive: '#e9b75f', emissiveIntensity: 0.25 }), 0, 0, 0, z).scale.set(2.3, 1, 1); this.add(caixa(T, 4, 1.1, 1.5, 0.35), this.lam('#5ad2e6'), 0, -4.3, 0, z);
    for (const r of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const b = new T.Group(); b.rotation.x = r; z.add(b); this.add(caixa(T, 2.6, 2.4, 0.3, 0.12), this.lam('#ff7f8e'), -7.6, 2.4, 0, b); }
    const fx = this.tela(1024, 200, (c, w, h) => { c.fillStyle = '#171c24'; c.fillRect(0, 0, w, h); desenhaMarca(c, 30, 5, 190); c.fillStyle = '#fff'; c.font = '800 124px "Bricolage Grotesque", sans-serif'; c.textBaseline = 'middle'; c.fillText('miolim city', 245, h / 2 - 4); });
    for (const s of [-1, 1]) { const p = this.add(new T.PlaneGeometry(11, 2.15), this.luz('#ffffff', { map: fx, fog: false }), 0, 0, s * 4.12, z); if (s < 0) p.rotation.y = Math.PI; }
    this.anima.push(t2 => { const a = t2 * 0.028; z.position.set(Math.sin(a) * 52, 25 + Math.sin(t2 * 0.4) * 1.2, Math.cos(a) * 52); z.rotation.y = a; });
  }

  /** Brilhos de lâmpadas e letreiros: um só desenho com todos. */
  private fazHalos() {
    const T = this.T, n = this.halos.length, p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n), k = new T.Color();
    this.halos.forEach((h, i) => { p.set([h.x, h.y, h.z], i * 3); k.set(h.cor); c.set([k.r, k.g, k.b], i * 3); s[i] = h.t; });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('cor', new T.BufferAttribute(c, 3)); g.setAttribute('t', new T.BufferAttribute(s, 1));
    const m = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { alt: { value: 700 }, luz: { value: 1 } },
      vertexShader: 'attribute vec3 cor; attribute float t; varying vec3 v; varying float f; uniform float alt; void main(){ v = cor; vec4 q = modelViewMatrix * vec4(position, 1.0); f = smoothstep(150.0, 40.0, -q.z) * smoothstep(1.0, 5.0, -q.z); gl_PointSize = min(420.0, t * alt / -q.z); gl_Position = projectionMatrix * q; }',
      fragmentShader: 'uniform float luz; varying vec3 v; varying float f; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.4); gl_FragColor = vec4(v * a * f * 0.62 * luz, 1.0); }',
    });
    const pts = new T.Points(g, m); pts.frustumCulled = false; this.cena.add(pts);
    this.anima.push(() => { m.uniforms.alt.value = this.r.domElement.height * 0.9; m.uniforms.luz.value = 0.3 + 0.7 * this.ceu.lampadas; });
  }

  /** Imóveis da pessoa: a placa deles deixa de mostrar o preço. */
  moradias(tem: ImovelId[]) { this.placas(tem); }

  /** Controle do admin: patinetes, confete e estande em destaque (o céu vem por tempoDaCidade). */
  configurar(c: CidadeConfig) {
    const T = this.T;
    this.semPatinete = !c.patinete.ativo; this.estacoes.forEach(e => e.placa(c.patinete.ativo ? pedagio(c) : null));
    if (this.semPatinete) this.montar(false);
    if (c.festa && !this.confete) {
      const n = 420, m = new T.InstancedMesh(new T.PlaneGeometry(0.15, 0.24), new T.MeshBasicMaterial({ side: T.DoubleSide }), n), o = new T.Object3D(), k = new T.Color(); m.frustumCulled = false;
      const d = Array.from({ length: n }, () => [Math.random() * 40 - 20, Math.random() * 16, Math.random() * 40 - 20, Math.random() * 6]); d.forEach((_, i) => m.setColorAt(i, k.set(['#e9b75f', '#ff7f8e', '#5ad2e6', '#8a6bff', '#6fdc8c'][i % 5]))); this.cena.add(m);
      this.confete = { m, passo: (t: number, dt: number) => { d.forEach((p, i) => { p[1] -= dt * (1.3 + (i % 5) * 0.2); if (p[1] < 0) p[1] = 16; const w = (v: number, e: number) => ((v - e + 1e4 * 40 + 20) % 40) - 20 + e; o.position.set(w(p[0], this.eu.x) + Math.sin(t + p[3]) * 0.6, p[1], w(p[2], this.eu.z)); o.rotation.set(t * 2 + p[3], t * 1.4 + p[3], 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; } };
    } else if (!c.festa && this.confete) { this.cena.remove(this.confete.m); this.confete.m.geometry.dispose(); this.confete.m.material.dispose(); this.confete = null; }
    if (c.destaque !== this.destaque) {
      this.destaque = c.destaque;
      if (this.feixe) { this.cena.remove(this.feixe); this.feixe.geometry.dispose(); this.feixe.material.dispose(); this.feixe = null; }
      const e = this.planta.estandes.find(x => x.jogo.id === c.destaque);
      if (e) this.feixe = this.add(new T.CylinderGeometry(2.6, 2.2, 70, 30, 1, true), new T.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false }), e.x, 35, e.z);
    }
  }

  /* ================= Eventos ================= */
  /** Salas da rua "Eventos", na ordem recebida. Refaz só o que mudou; sem nenhum evento, fica uma sala "Em breve"
      (ou, com `semDados`, o aviso de que os eventos não puderam ser lidos). */
  eventos(lista: SalaCidade[], semDados = false) {
    const l: (SalaCidade | null)[] = lista.length ? lista.slice(0, SALAS) : [null];
    let mexeu = false;
    for (let i = 0; i < SALAS; i++) {
      const s = i < l.length ? l[i] : undefined, k = s === undefined ? '' : s ? [s.id, s.nome, s.jogo.id, s.estado].join('|') : semDados ? 'semdados' : 'vazia', atual = this.salas[i];
      if ((atual?.k || '') !== k) {
        if (atual) this.desfaz(atual.g);
        this.salas[i] = s === undefined ? null : this.fazSala(i, k, s);
        mexeu = true;
      }
      const sala = this.salas[i], tela = JSON.stringify(s && [s.quando, s.rotulo, s.carregou, s.linhas]);
      if (sala && sala.tela !== tela) { sala.tela = tela; sala.dados = s || null; this.pintaTela(sala); }
    }
    if (!mexeu) return;
    this.blocos = this.blocosFixos.concat(...this.salas.map(s => s?.blocos || []));
    this.rolos = this.rolosFixos.concat(...this.salas.map(s => s?.rolos || []));
  }
  private desfaz(g: any) { this.cena.remove(g); g.traverse((o: any) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
  /** Texto que encolhe até 70% para caber; se ainda sobrar, corta com reticências. */
  private escreve(c: CanvasRenderingContext2D, texto: string, x: number, y: number, larg: number, f: number, peso = 800) {
    const min = f * 0.7;
    do c.font = `${peso} ${f}px "Bricolage Grotesque", sans-serif`; while (c.measureText(texto).width > larg && (f -= 2) > min);
    let t = texto; while (t.length > 1 && c.measureText(t).width > larg) t = t.replace(/…$/, '').slice(0, -1).trimEnd() + '…';
    c.fillText(t, x, y);
  }
  private fazSala(i: number, k: string, s: SalaCidade | null): Sala {
    const T = this.T, v = this.planta.salas[i], g = new T.Group(), cor = s?.jogo.cor || '#8a7fd8', blocos: Bloco[] = [], rolos: { x: number; z: number; r: number }[] = [];
    g.position.set(v.x, 0, v.z); g.rotation.y = v.ry; this.cena.add(g);
    const sen = Math.sin(v.ry), cos = Math.cos(v.ry), L = (x: number, z: number) => ({ x: v.x + x * cos + z * sen, z: v.z - x * sen + z * cos });
    const bloco = (x: number, z: number, w: number, d: number, giro = 0) => blocos.push({ ...L(x, z), w, d, s: Math.sin(v.ry + giro), c: Math.cos(v.ry + giro) });
    const peca = (geo: any, mat: any, x: number, y: number, z: number, sombra = true) => { const m = this.add(geo, mat, x, y, z, g); m.castShadow = m.receiveShadow = sombra; return m; };
    const parede = this.lam('#2f2875'), viga = this.lam('#4d43a6'), brilho = this.luz(cor);
    // piso, fundo e laterais
    peca(caixa(T, SALA_L, 0.34, SALA_P, 0.12), viga, 0, 0.17, 0);
    const tapete = peca(new T.PlaneGeometry(SALA_L - 1.4, SALA_P - 1.2), this.lam(cor, { emissive: cor, emissiveIntensity: 0.12 }), 0, 0.352, 0.1); tapete.rotation.x = -Math.PI / 2; tapete.castShadow = false;
    const marca = peca(new T.RingGeometry(1.25, 1.5, 48), this.luz('#ffffff'), 0, 0.362, 1.3, false); marca.rotation.x = -Math.PI / 2;
    peca(caixa(T, SALA_L, 5.5, 0.4, 0.14), parede, 0, 3, -SALA_P / 2 + 0.2);
    for (const l of [-1, 1]) {
      peca(caixa(T, 0.36, 3.6, 4.6, 0.14), parede, l * (SALA_L / 2 - 0.18), 2.1, -1.3); peca(new T.BoxGeometry(0.42, 0.1, 4.5), brilho, l * (SALA_L / 2 - 0.18), 3.95, -1.3, false);
      peca(caixa(T, 0.6, 5.4, 0.6, 0.16), viga, l * (SALA_L / 2 - 0.3), 2.95, SALA_P / 2 - 0.35); peca(new T.SphereGeometry(0.46, 20, 14), brilho, l * (SALA_L / 2 - 0.3), 6.95, SALA_P / 2 - 0.35, false);
      peca(caixa(T, 0.3, 0.3, SALA_P - 0.6, 0.1), viga, l * (SALA_L / 2 - 0.3), 5.6, 0);
      bloco(l * (SALA_L / 2 - 0.18), -1.3, 2.3, 0.18, Math.PI / 2); bloco(l * SALA_L / 4, -SALA_P / 2 + 0.2, SALA_L / 4, 0.25); rolos.push({ ...L(l * (SALA_L / 2 - 0.3), SALA_P / 2 - 0.35), r: 0.42 });
    }
    // letreiro
    peca(caixa(T, SALA_L, 1.5, 0.5, 0.2), this.lam('#171338'), 0, 5.85, SALA_P / 2 - 0.35);
    peca(new T.BoxGeometry(SALA_L - 0.3, 0.09, 0.56), brilho, 0, 5.08, SALA_P / 2 - 0.35, false);
    const nome = this.tela(1024, 150, (c, w, h) => { c.fillStyle = '#171338'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; this.escreve(c, s ? s.nome : k === 'semdados' ? 'Eventos não carregados' : 'Próximo evento em breve', w / 2, h / 2 + 4, w - 60, 100); });
    peca(new T.PlaneGeometry(SALA_L - 0.6, 1.36), this.luz('#ffffff', { map: nome }), 0, 5.87, SALA_P / 2 - 0.085, false);
    // telão, com o jogo e o placar
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 460;
    const tx = new T.CanvasTexture(cv); tx.anisotropy = 8;
    peca(caixa(T, SALA_L - 0.7, 4.3, 0.12, 0.05), brilho, 0, 3.25, -SALA_P / 2 + 0.42, false);
    peca(new T.PlaneGeometry(SALA_L - 0.95, 4.05), this.luz('#ffffff', { map: tx }), 0, 3.25, -SALA_P / 2 + 0.5, false);
    // pódio
    [[0, 0.62, '#e9b75f'], [-1.15, 0.44, '#5ad2e6'], [1.15, 0.28, '#ff7f8e']].forEach(([x, h, c]) => { peca(caixa(T, 1.1, h as number, 0.95, 0.08), this.lam(c as string), x as number, 0.34 + (h as number) / 2, -2.35); });
    bloco(0, -2.35, 1.7, 0.48);
    // evento ao vivo: feixe de luz visto da cidade toda
    let feixe: any = null;
    if (s?.estado === 'vivo') { feixe = peca(new T.CylinderGeometry(3.4, 2.6, 70, 30, 1, true), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false }), 0, 41, 0, false); }
    return { k, g, cv, tx, blocos, rolos, feixe, tela: '', dados: null, img: null };
  }
  private async pintaTela(sala: Sala) {
    const s = sala.dados;
    const pinta = () => {
      const c = sala.cv.getContext('2d')!, W = 1024, H = 460, M = 424;
      c.fillStyle = '#171338'; c.fillRect(0, 0, W, H); c.textBaseline = 'middle'; c.textAlign = 'left';
      if (!s) { c.textAlign = 'center'; c.fillStyle = '#fff'; this.escreve(c, sala.k === 'semdados' ? 'Sem acesso aos eventos' : 'Nenhum evento agora', W / 2, H / 2 - 28, W - 100, 72); c.fillStyle = '#c9c3ee'; this.escreve(c, sala.k === 'semdados' ? 'Veja o aviso no topo da tela' : 'Volte logo: as competições aparecem aqui', W / 2, H / 2 + 46, W - 100, 38, 600); sala.tx.needsUpdate = true; return; }
      c.fillStyle = s.jogo.fundo; c.fillRect(0, 0, M, 265); if (sala.img) c.drawImage(sala.img, 0, 0, M, 265);
      c.fillStyle = '#fff'; this.escreve(c, s.jogo.nome, 24, 312, M - 48, 46);
      c.fillStyle = s.estado === 'vivo' ? '#6fdc8c' : '#ffd27a'; this.escreve(c, s.quando, 24, 372, M - 48, 34, 700);
      c.fillStyle = '#c9c3ee'; this.escreve(c, s.rotulo, 24, 422, M - 48, 28, 600);
      const x = M + 40, dir = W - 36;
      c.fillStyle = '#fff'; this.escreve(c, s.estado === 'fim' ? 'Resultado' : 'Placar', x, 48, 400, 46);
      if (!s.linhas.length) { c.fillStyle = '#c9c3ee'; this.escreve(c, s.estado !== 'futuro' && !s.carregou ? 'O placar ainda não carregou' : s.estado === 'vivo' ? 'Ninguém venceu ainda. Seja o primeiro!' : s.estado === 'fim' ? 'Ninguém venceu neste evento' : 'O placar abre quando começar', x, 130, dir - x, 34, 600); }
      s.linhas.slice(0, 5).forEach((l, i) => {
        const y = 92 + i * 71;
        c.fillStyle = l.eu ? '#4b41a5' : '#241d55'; c.fillRect(x - 14, y, dir - x + 28, 62);
        c.fillStyle = ['#e9b75f', '#5ad2e6', '#ff7f8e'][l.posicao - 1] || '#8a7fd8'; c.fillRect(x - 14, y, 58, 62);
        c.fillStyle = '#14110a'; c.textAlign = 'center'; this.escreve(c, String(l.posicao), x + 15, y + 34, 50, 36);
        c.fillStyle = '#fff'; c.textAlign = 'right'; this.escreve(c, l.valor, dir, y + 34, 190, 34);
        c.textAlign = 'left'; this.escreve(c, l.nome, x + 62, y + 34, dir - x - 270, 34, 700);
      });
      sala.tx.needsUpdate = true;
    };
    pinta();
    if (s && !sala.img) { sala.img = await imagemDoSvg(s.jogo.svg); if (this.vivo && sala.img && this.salas.includes(sala) && sala.dados === s) pinta(); }
  }
  /** Coloca o jogador na entrada da sala, de frente para o telão. */
  irParaEvento(id: string): boolean {
    const i = this.salas.findIndex(s => s?.dados?.id === id); if (i < 0) return false;
    const v = this.planta.salas[i]; this.levantar();
    Object.assign(this.eu, { x: v.x + Math.sin(v.ry) * 1.8, z: v.z + Math.cos(v.ry) * 1.8, y: 0, vy: 0, vel: 0, ry: v.ry + Math.PI }); this.yaw = v.ry; this.pitch = 0.12; return true;
  }
  /** Onde fica cada evento, para o mapa. */
  ondeEventos() { return this.salas.flatMap((s, i) => (s?.dados ? [{ id: s.dados.id, nome: s.dados.nome, cor: s.dados.jogo.cor, estado: s.dados.estado, x: this.planta.salas[i].x, z: this.planta.salas[i].z }] : [])); }

  /* ================= Pessoas ================= */
  private fazRotulo(nome: string, eu = false) {
    const d = document.createElement('div'); d.className = 'cid-rotulo' + (eu ? ' eu' : '');
    const b = document.createElement('p'); b.className = 'cid-balao'; b.hidden = true;
    const n = document.createElement('span'); n.className = 'cid-nome'; n.textContent = nome;
    d.append(b, n); this.rotulos.append(d); return d;
  }
  entrou(uid: string, apelido: string, avatar: Avatar, p: Pose) {
    this.saiu(uid);
    const boneco = criarBoneco(this.T, avatar); this.cena.add(boneco.grupo);
    this.outros.set(uid, { lugar: null, dentro: 0, modo: MODO_NENHUM, patinete: null, mao: null, boneco, x: p[0], z: p[1], ry: p[2], y: 0, vy: 0, alvo: p, rotulo: this.fazRotulo(apelido), altura: boneco.altura });
  }
  saiu(uid: string) { const o = this.outros.get(uid); if (o) { this.vestir(o, MODO_NENHUM); o.boneco.soltar(); o.rotulo.remove(); this.outros.delete(uid); } }
  pose(uid: string, p: Pose) {
    const o = this.outros.get(uid); if (!o) return;
    if (p[4] && !o.alvo[4] && o.y <= 0) o.vy = 6.2;
    o.alvo = p; o.rotulo.classList.toggle('mic', !!p[5]);
    if (Math.hypot(p[0] - o.x, p[1] - o.z) > 12) { o.x = p[0]; o.z = p[1]; }
  }
  trocaAvatar(uid: string | null, a: Avatar) {
    const b = criarBoneco(this.T, a); this.cena.add(b.grupo);
    // O patinete e o item passam para o boneco novo.
    const passa = (velho: Boneco, pat: any, mao: any, sentado: boolean, postura: Postura | null) => { velho.segurar(null); if (pat) b.grupo.add(pat); b.segurar(mao); b.postura(sentado && !postura ? ASSENTO : 0, pat ? PRANCHA : 0); b.posar(postura); velho.soltar(); };
    if (uid === null) { passa(this.boneco, this.patinete, this.mao, !!this.sentado, this.postura); this.boneco = b; return; }
    const o = this.outros.get(uid); if (!o) { b.soltar(); return; }
    passa(o.boneco, o.patinete, o.mao, o.modo.sentado, o.modo.postura); o.boneco = b; o.altura = b.altura;
  }
  /** Aplica em outra pessoa o que ela está fazendo. */
  modo(uid: string, m: Modo) { const o = this.outros.get(uid); if (o) this.vestir(o, m); }
  private vestir(o: Remoto, m: Modo) {
    if (m.patinete !== o.modo.patinete) { if (o.patinete) { solta3D(o.patinete); o.patinete = null; } if (m.patinete) o.boneco.grupo.add((o.patinete = criarPatinete(this.T, '#5ad2e6'))); }
    if (m.item !== o.modo.item) { o.boneco.segurar(null); if (o.mao) solta3D(o.mao); o.mao = m.item ? criarItem(this.T, m.item) : null; o.boneco.segurar(o.mao); }
    if (m.sentado !== o.modo.sentado || m.patinete !== o.modo.patinete || m.postura !== o.modo.postura) { o.boneco.postura(m.sentado && !m.postura ? ASSENTO : 0, m.patinete ? PRANCHA : 0); o.boneco.posar(m.postura); }
    if (m.sentado !== o.modo.sentado) { o.lugar = null; o.dentro = 0; }
    o.modo = m;
  }
  /** Lugar vivo (brinquedo ou aparelho) em que outra pessoa está, achado pelo ponto que ela envia. */
  private lugarDe(o: Remoto) {
    if (!o.modo.sentado) return null;
    const perto = (l: Lugar) => Math.abs(o.alvo[0] - l.x) < 0.2 && Math.abs(o.alvo[1] - l.z) < 0.2;
    if (!o.lugar || !perto(o.lugar)) { const l = this.vivos.find(perto) || null; if (l !== o.lugar) { o.lugar = l; o.dentro = 0; } }
    return o.lugar;
  }
  /** Item na sua mão (null = nada). */
  segurar(id: ItemId | null) {
    if (id === this.item) return;
    this.boneco.segurar(null); if (this.mao) solta3D(this.mao);
    this.item = id; this.mao = id ? criarItem(this.T, id) : null; this.boneco.segurar(this.mao);
  }
  private ajeita() { this.boneco.postura(this.sentado && !this.postura ? ASSENTO : 0, this.patinete ? PRANCHA : 0); this.boneco.posar(this.postura); this.ev.modo({ sentado: !!this.sentado, patinete: !!this.patinete, postura: this.postura, atividade: this.sentado?.atividade || null, brinquedo: this.sentado?.brinquedo?.nome || null }); }
  /** Muda a postura de quem está num lugar de yoga ou de descanso. */
  posar(p: Postura) { if (!this.sentado?.postura || p === this.postura) return; this.postura = p; this.ajeita(); }
  /** Sobe no patinete ou desce dele (ele volta sozinho para a estação). */
  montar(on: boolean) {
    if (on === !!this.patinete || (on && this.semPatinete)) return;
    if (on) { this.levantar(); this.boneco.grupo.add((this.patinete = criarPatinete(this.T))); } else { solta3D(this.patinete); this.patinete = null; }
    this.ajeita();
  }
  private ocupado(l: Lugar) { for (const o of this.outros.values()) if (o.modo.sentado && Math.hypot(o.alvo[0] - l.x, o.alvo[1] - l.z) < 0.4) return true; return false; }
  /** Assento mais próximo ao alcance; prefere um livre. */
  private lugarPerto() {
    let m: Lugar | null = null, n = 1.55, cheio: Lugar | null = null;
    for (const l of this.lugares) {
      const b = l.brinquedo; let d = b ? Math.hypot(b.porta.x - this.eu.x, b.porta.z - this.eu.z) * 1.55 / b.alcance : Math.min(Math.hypot(l.x - this.eu.x, l.z - this.eu.z), Math.hypot(l.sx - this.eu.x, l.sz - this.eu.z));
      if (b && d < 1.55) d += b.mov(this.relogio, 0).y * 1e-4; // no mesmo brinquedo, o lugar mais baixo agora (a cabine que está embaixo)
      if (d < n) { if (this.ocupado(l)) cheio = l; else { n = d; m = l; } }
    }
    return { livre: m as Lugar | null, cheio };
  }
  /** Senta no lugar livre mais próximo. */
  sentar(): boolean {
    const l = this.lugarPerto().livre; if (!l || this.sentado || this.patinete || this.eu.y > 0 || l.brinquedo?.espera?.(this.relogio)) return false;
    this.dentro = 0;
    this.sentado = l; this.postura = l.postura || null;
    if (l.brinquedo) { this.yaw = l.brinquedo.mov(this.relogio, 0).ry + Math.PI + (l.postura ? Math.PI : 0); this.pitch = 0.22; }
    else if (l.postura) { this.yaw = l.ry + 0.55; this.pitch = l.postura === 'deitar' ? 0.62 : 0.24; } // de frente, para ver o próprio avatar
    Object.assign(this.eu, { x: l.x, z: l.z, ry: l.ry, vel: 0, vy: 0, y: 0 }); this.ajeita(); return true;
  }
  levantar() { const l = this.sentado; if (!l) return; this.sentado = null; this.postura = null; this.eu.x = l.sx; this.eu.z = l.sz; this.ajeita(); }
  gesto(uid: string | null, g: Gesto) { (uid === null ? this.boneco : this.outros.get(uid)?.boneco)?.gesto(g); }
  /** Balão de fala sobre a cabeça (null = você). */
  fala(uid: string | null, texto: string) {
    const r = uid === null ? this.meuRotulo : this.outros.get(uid)?.rotulo; if (!r) return;
    const b = r.firstElementChild as HTMLElement; b.textContent = texto; b.hidden = false; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    clearTimeout(Number(r.dataset.t)); r.dataset.t = String(setTimeout(() => (b.hidden = true), 4500 + texto.length * 45));
  }
  micMeu(on: boolean) { this.meuRotulo.classList.toggle('mic', on); }

  /* ================= Movimento ================= */
  irParaPraca() { this.levantar(); const a = Math.random() * 1.2 - 0.6; Object.assign(this.eu, { x: Math.sin(a) * 15, z: Math.cos(a) * 15, y: 0, vy: 0, vel: 0, ry: a + Math.PI }); this.yaw = a; this.pitch = 0.2; }
  /** Coloca o jogador na frente do estande, com a câmera olhando para ele. */
  irPara(id: string): boolean {
    const e = this.planta.estandes.find(x => x.jogo.id === id); if (!e) return false;
    this.levantar();
    Object.assign(this.eu, { x: e.px, z: e.pz, y: 0, vy: 0, vel: 0, ry: e.ry }); this.yaw = e.ry; this.pitch = 0.16; return true;
  }
  /** Entrada de um jardim, de frente para ele. */
  irParaJardim(i: number) { const j = this.planta.jardins[i]; if (!j) return; this.levantar(); Object.assign(this.eu, { x: j.px, z: j.pz, y: 0, vy: 0, vel: 0, ry: j.ry + Math.PI }); this.yaw = j.ry; this.pitch = 0.22; }
  /** Vila de convivência (onde todos chegam, cada um num ponto da entrada), ou o balcão de uma loja. */
  irParaVila(loja?: LojaId) {
    this.levantar(); const l = this.planta.lojas.find(x => x.loja.id === loja), v = this.planta.vila;
    if (l) { Object.assign(this.eu, { x: l.px, z: l.pz, y: 0, vy: 0, vel: 0, ry: l.ry + Math.PI }); this.yaw = l.ry; this.pitch = 0.12; }
    else { const a = v.ry + Math.random() * 0.5 - 0.25, d = 16 + Math.random() * 6; Object.assign(this.eu, { x: v.x + Math.sin(a) * d, z: v.z + Math.cos(a) * d, y: 0, vy: 0, vel: 0, ry: v.ry + Math.PI }); this.yaw = v.ry; this.pitch = 0.2; }
  }
  /** Entrada do shopping, da academia, do parquinho ou do parque, olhando para dentro. */
  irParaZona(id: ZonaId) { const v = this.planta.zonas.find(x => x.id === id); if (!v) return; this.levantar(); Object.assign(this.eu, { x: v.px, z: v.pz, y: 0, vy: 0, vel: 0, ry: v.ry + Math.PI }); this.yaw = v.ry; this.pitch = 0.16; }
  private paraPonto(l: { px: number; pz: number; ry: number }) { this.levantar(); Object.assign(this.eu, { x: l.px, z: l.pz, y: 0, vy: 0, vel: 0, ry: l.ry + Math.PI }); this.yaw = l.ry; this.pitch = 0.16; }
  /** Porta de um imóvel do bairro. */
  irParaImovel(id: ImovelId) { const i = this.planta.imoveis.find(x => x.imovel.id === id); if (i) this.paraPonto(i); }
  /** Caixa eletrônico (sem índice, o mais perto). */
  irParaCaixa(i?: number) { const d = (c: Caixa) => Math.hypot(c.px - this.eu.x, c.pz - this.eu.z), l = this.planta.caixas, c = i === undefined ? [...l].sort((a, b) => d(a) - d(b))[0] : l[i]; if (c) this.paraPonto(c); }
  /** Joystick na tela: -1 a 1 em cada eixo (y para cima = frente). */
  toque(x: number, y: number) { this.joy.x = x; this.joy.y = y; }
  pular() { if (this.sentado) { if (!this.sentado.brinquedo) this.levantar(); return; } if (this.eu.y <= 0) { this.eu.vy = 6.2; this.ev.som('jump'); } }
  correr(v: boolean) { this.correndo = v; }
  soltaTeclas() { this.teclas.clear(); this.joy.x = this.joy.y = 0; }

  private controles() {
    const cv: HTMLCanvasElement = this.r.domElement, liga = (alvo: any, t: string, f: any, o?: any) => { alvo.addEventListener(t, f, o); this.soltar.push(() => alvo.removeEventListener(t, f, o)); };
    const digitando = (e: KeyboardEvent) => !!(e.target as HTMLElement)?.closest?.('input,textarea,select,dialog');
    const anda = /^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/;
    liga(window, 'keydown', (e: KeyboardEvent) => {
      if (digitando(e) || this.pausado || e.ctrlKey || e.metaKey || e.altKey) return;
      if (anda.test(e.code)) { this.teclas.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); }
      else if (e.code === 'Space' && !(e.target as HTMLElement)?.closest?.('button,a')) { e.preventDefault(); if (!e.repeat) this.pular(); }
    });
    liga(window, 'keyup', (e: KeyboardEvent) => this.teclas.delete(e.code));
    liga(window, 'blur', () => this.soltaTeclas());
    const dedos = new Map<number, [number, number]>(); let pinca = 0;
    liga(cv, 'pointerdown', (e: PointerEvent) => { (document.activeElement as HTMLElement)?.blur?.(); dedos.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ } pinca = 0; });
    liga(cv, 'pointermove', (e: PointerEvent) => {
      const a = dedos.get(e.pointerId); if (!a) return;
      const dx = e.clientX - a[0], dy = e.clientY - a[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
      if (dedos.size === 1) { const k = e.pointerType === 'touch' ? 0.0062 : 0.0046; this.yaw -= dx * k; this.pitch = Math.max(-0.12, Math.min(1.25, this.pitch + dy * k)); this.arrastou = this.tempo; }
      else { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinca) this.mudaZoom(pinca / d); pinca = d; }
    });
    const fim = (e: PointerEvent) => { dedos.delete(e.pointerId); pinca = 0; };
    liga(cv, 'pointerup', fim); liga(cv, 'pointercancel', fim);
    liga(cv, 'wheel', (e: WheelEvent) => { e.preventDefault(); this.mudaZoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
    const ro = new ResizeObserver(() => this.medir()); ro.observe(this.el); this.soltar.push(() => ro.disconnect());
  }
  private mudaZoom(k: number) { this.zoom = Math.max(2.6, Math.min(15, this.zoom * k)); }
  private medir() { const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 68 : 58; if (this.embaixo && w < h && w <= 760) this.cam.setViewOffset(w, h, 0, h * 0.2, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); }
  private embaixo = false;
  /** Há uma tela na metade de baixo (celular em pé, .cid-ativ em cidade.css): o avatar sobe para continuar à vista. */
  telaEmbaixo(v: boolean) { if (v !== this.embaixo) { this.embaixo = v; this.medir(); } }

  private colide() {
    const p = this.eu, R = 0.42;
    for (const c of this.rolos) { const dx = p.x - c.x, dz = p.z - c.z, m = c.r + R, d2 = dx * dx + dz * dz; if (d2 < m * m) { const d = Math.sqrt(d2) || 0.001; p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
    for (const b of this.blocos) {
      const dx = p.x - b.x, dz = p.z - b.z, longe = Math.max(6, b.w + b.d + R); if (Math.abs(dx) > longe || Math.abs(dz) > longe) continue;
      const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, qx = Math.max(-b.w, Math.min(b.w, lx)), qz = Math.max(-b.d, Math.min(b.d, lz)); let ex = lx - qx, ez = lz - qz; const d = Math.hypot(ex, ez);
      if (d >= R) continue;
      if (d > 1e-4) { ex *= R / d; ez *= R / d; } else if (b.w - Math.abs(lx) < b.d - Math.abs(lz)) { ex = Math.sign(lx) * (b.w + R) - qx; ez = 0; } else { ez = Math.sign(lz) * (b.d + R) - qz; ex = 0; }
      const nx = qx + ex, nz = qz + ez; p.x = b.x + nx * b.c + nz * b.s; p.z = b.z - nx * b.s + nz * b.c;
    }
    // Limite: o calçadão, a vila e os lugares grandes, que se encostam nas entradas. Fora de todos, volta para a borda mais próxima.
    let a = this.areas[0], sobra = Infinity; for (const q of this.areas) { const s = Math.hypot(p.x - q.x, p.z - q.z) - q.r; if (s < sobra) { sobra = s; a = q; } }
    if (sobra > 0) { const k = a.r / (a.r + sobra); p.x = a.x + (p.x - a.x) * k; p.z = a.z + (p.z - a.z) * k; }
  }
  /** A câmera encosta em paredes e colunas em vez de atravessá-las. */
  private livreAte(tx: number, tz: number, dx: number, dz: number, dist: number) {
    for (let d = 1; d <= dist; d += 0.35) { const x = tx + dx * d, z = tz + dz * d; for (const b of this.blocos) { if (b.w < 2) continue; const ex = x - b.x, ez = z - b.z; if (Math.abs(ex * b.c - ez * b.s) < b.w + 0.25 && Math.abs(ex * b.s + ez * b.c) < b.d + 0.35) return Math.max(1.4, d - 0.5); } }
    return dist;
  }

  /** Um passo do mundo (o teste automático chama direto). */
  passoDe(agora: number, desenha = true) {
    const bruto = (agora - this.antes) / 1000; this.antes = agora;
    const dt = Math.min(0.05, Math.max(0, bruto)), p = this.eu; this.tempo += dt; this.relogio = this.inicio + agora / 1000;
    // Aparelho lento: baixa a resolução aos poucos.
    if (desenha && !document.hidden) { this.lentos = bruto > 0.03 && bruto < 0.5 ? this.lentos + 1 : Math.max(0, this.lentos - 1); if (this.lentos > 90 && this.pr > 0.75) { this.lentos = 0; this.pr = Math.max(0.75, this.pr * 0.82); this.r.setPixelRatio(this.pr); this.medir(); } }
    const k = this.teclas, t = (a: string, b: string) => (k.has(a) || k.has(b) ? 1 : 0);
    let mx = t('KeyD', 'ArrowRight') - t('KeyA', 'ArrowLeft') + this.joy.x, my = t('KeyW', 'ArrowUp') - t('KeyS', 'ArrowDown') + this.joy.y;
    if (this.pausado) mx = my = 0;
    const forca = Math.min(1, Math.hypot(mx, my)), corre = this.correndo || k.has('ShiftLeft') || k.has('ShiftRight');
    if (this.sentado && !this.sentado.brinquedo && forca > 0.3) this.levantar();
    if (this.sentado) { this.dentro += dt; if (this.sentado.brinquedo?.dura && this.dentro > this.sentado.brinquedo.dura) this.levantar(); }
    for (const l of this.vivos) l.dentro = -1;
    if (this.sentado?.dentro !== undefined) this.sentado.dentro = this.dentro;
    const pat = !!this.patinete, anda = this.sentado ? 0 : forca;
    p.vel += (anda * (pat ? (corre ? 16 : 12) : corre ? 9.6 : 5.4) - p.vel) * Math.min(1, dt * (pat ? (anda ? 1.8 : 3) : 10)); if (p.vel < 0.05) p.vel = 0;
    if (anda > 0.05) {
      const a = this.yaw + Math.PI - Math.atan2(mx, my); let d = a - p.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); p.ry += d * Math.min(1, dt * (pat ? 6 : 12));
      if (this.tempo - this.arrastou > 1.2) this.yaw -= mx * dt * 0.75; // a câmera acompanha as curvas
      this.passo -= dt * p.vel; if (!pat && this.passo < 0 && p.y <= 0) { this.passo = 2.1; this.ev.som('step', 0.3); }
    }
    if (p.vel) { p.x += Math.sin(p.ry) * p.vel * dt; p.z += Math.cos(p.ry) * p.vel * dt; }
    if (p.vy || p.y > 0) { p.vy -= 17 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; } }
    if (!this.sentado) this.colide();
    if (pat) this.patinete.userData.rodas.forEach((r: any) => (r.rotation.x += p.vel * dt / 0.115));
    // No brinquedo, o boneco e a câmera vão com ele; `eu` fica no ponto do lugar, que é o que a rede leva.
    const mov: Mov | null = this.sentado?.brinquedo?.mov(this.relogio, this.dentro) || null, onde = mov || p;
    const b = this.boneco; b.grupo.position.set(onde.x, mov ? mov.y : p.y + this.piso(p.x, p.z), onde.z); b.grupo.rotation.set(mov?.incl || 0, onde.ry, 0, 'YXZ'); b.animar(dt, p.vel, p.y > 0);
    if (mov && this.sentado!.brinquedo!.segue && this.tempo - this.arrastou > 1.2) { const d = mov.ry + Math.PI - this.yaw; this.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 2.4); }
    this.ev.mover(p.x, p.z, p.ry, p.vel, p.y > 0);

    this.outros.forEach((o, uid) => {
      const [ax, az, ar, v] = o.alvo, s = Math.min(1, dt * 11); o.x += (ax - o.x) * s; o.z += (az - o.z) * s; let d = ar - o.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); o.ry += d * s;
      if (o.vy || o.y > 0) { o.vy -= 17 * dt; o.y += o.vy * dt; if (o.y <= 0) { o.y = 0; o.vy = 0; } }
      const lv = this.lugarDe(o); if (lv) { o.dentro += dt; lv.dentro = o.dentro; }
      const mv = lv?.brinquedo?.mov(this.relogio, o.dentro) || null; o.vista = mv;
      o.boneco.grupo.position.set(mv ? mv.x : o.x, mv ? mv.y : o.y + this.piso(o.x, o.z), mv ? mv.z : o.z); o.boneco.grupo.rotation.set(mv?.incl || 0, mv ? mv.ry : o.ry, 0, 'YXZ'); o.boneco.animar(dt, Math.max(0, Math.min(16, v)), o.y > 0);
      if (o.patinete) o.patinete.userData.rodas.forEach((r: any) => (r.rotation.x += v * dt / 0.115));
      this.ev.distancia(uid, Math.hypot(o.x - p.x, o.z - p.z));
    });

    let perto: Estande | null = null, m = 2.7; for (const e of this.planta.estandes) { const d = Math.hypot(e.px - p.x, e.pz - p.z); if (d < m) { m = d; perto = e; } }
    if (perto !== this.perto) { this.perto = perto; this.ev.perto(perto); }
    let acao: Acao | null = null;
    if (!this.sentado) {
      for (const l of this.planta.lojas) if (Math.hypot(l.px - p.x, l.pz - p.z) < 2) acao = { tipo: 'loja', loja: l.loja.id };
      if (!acao) for (const i of this.planta.imoveis) if (Math.hypot(i.px - p.x, i.pz - p.z) < 2) acao = { tipo: 'imovel', imovel: i.imovel.id };
      if (!acao) for (const c of this.planta.caixas) if (Math.hypot(c.px - p.x, c.pz - p.z) < 1.6) acao = { tipo: 'caixa' };
      if (!acao && !pat && !this.semPatinete) for (const e of this.planta.estacoes) if (Math.hypot(e.px - p.x, e.pz - p.z) < 2) acao = { tipo: 'estacao' };
      if (!acao && !pat) { const l = this.lugarPerto(); if (l.livre || l.cheio) acao = { tipo: 'sentar', ocupado: !l.livre, atividade: (l.livre || l.cheio)!.atividade, brinquedo: (l.livre || l.cheio)!.brinquedo?.acao, nome: (l.livre || l.cheio)!.brinquedo?.nome, espera: l.livre?.brinquedo?.espera?.(this.relogio) || 0 }; }
    }
    const k2 = JSON.stringify(acao); if (k2 !== this.acaoK) { this.acaoK = k2; this.ev.acao(acao); }
    let sala: string | null = null; this.salas.forEach((s, i) => { const v = this.planta.salas[i]; if (s?.dados && Math.hypot(v.x - p.x, v.z - p.z) < 5) sala = s.dados.id; if (s?.feixe) s.feixe.material.opacity = 0.14 + Math.sin(this.tempo * 1.8) * 0.05; });
    if (sala !== this.salaPerto) { this.salaPerto = sala; this.ev.sala(sala); }

    const cp = Math.cos(this.pitch), dx = Math.sin(this.yaw), dz = Math.cos(this.yaw), ty = (mov ? mov.y : p.y * 0.6) + 1.65, alvo = mov ? this.zoom : this.livreAte(p.x, p.z, dx * cp, dz * cp, this.zoom), cx = onde.x, cz = onde.z;
    this.distCam += (alvo - this.distCam) * Math.min(1, dt * (alvo < this.distCam ? 16 : 5));
    this.cam.position.set(cx + dx * cp * this.distCam, Math.max(0.35, ty + Math.sin(this.pitch) * this.distCam), cz + dz * cp * this.distCam); this.cam.lookAt(cx, ty, cz);
    this.frente.position.copy(this.cam.position); this.frente.target.position.set(cx, ty - 0.65, cz);
    this.sol.target.position.set(cx, 0, cz); const luz = this.ceu.direcao; this.sol.position.set(cx + luz.x * 71, luz.y * 71, cz + luz.z * 71);
    this.ceu.passo(this.tempo, dt); this.anima.forEach(f => f(this.tempo, dt)); this.confete?.passo(this.tempo, dt);
    if (this.feixe) this.feixe.material.opacity = 0.17 + Math.sin(this.tempo * 2) * 0.05;
    if (!desenha) return;
    this.r.render(this.cena, this.cam);
    const alt = (s: boolean, m: boolean, q: Postura | null) => (q ? -nivelDe(q) : s ? -0.24 : m ? PRANCHA : 0);
    this.poeRotulo(this.meuRotulo, cx, (mov ? mov.y : p.y) + b.altura + alt(!!this.sentado, pat, this.postura), cz); this.outros.forEach(o => this.poeRotulo(o.rotulo, o.vista?.x ?? o.x, (o.vista?.y ?? o.y) + o.altura + alt(o.modo.sentado, o.modo.patinete, o.modo.postura), o.vista?.z ?? o.z));
  }
  /** Degrau da base dos estandes. */
  private piso(x: number, z: number) {
    for (const e of this.planta.estandes) { const dx = x - e.x, dz = z - e.z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue; const s = Math.sin(e.ry), c = Math.cos(e.ry); if (Math.abs(dx * c - dz * s) < BASE_L / 2 && Math.abs(dx * s + dz * c) < BASE_P / 2) return 0.34; }
    for (let i = 0; i < SALAS; i++) { const e = this.planta.salas[i], dx = x - e.x, dz = z - e.z; if (!this.salas[i] || Math.hypot(dx, dz) > 7) continue; const s = Math.sin(e.ry), c = Math.cos(e.ry); if (Math.abs(dx * c - dz * s) < SALA_L / 2 && Math.abs(dx * s + dz * c) < SALA_P / 2) return 0.36; }
    return 0.06;
  }
  private v: any = null;
  private poeRotulo(el: HTMLElement, x: number, y: number, z: number) {
    const v = this.v || (this.v = new this.T.Vector3()); v.set(x, y, z); const d = v.distanceTo(this.cam.position); v.project(this.cam);
    const some = v.z > 1 || d > 45; if (some) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
    el.style.display = ''; const e = Math.max(0.62, Math.min(1, 9 / d));
    el.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * this.el.clientWidth).toFixed(1)}px,${((1 - v.y) / 2 * this.el.clientHeight).toFixed(1)}px) scale(${e.toFixed(3)})`; el.style.zIndex = String(1000 - Math.round(d * 10));
  }

  fim() {
    this.vivo = false; cancelAnimationFrame(this.quadro); this.segurar(null); this.soltar.forEach(f => f());
    [...this.outros.keys()].forEach(u => this.saiu(u)); this.boneco.soltar(); this.meuRotulo.remove();
    this.cena.traverse((o: any) => { if (o.material?.map) o.material.map.dispose(); o.material?.dispose?.(); });
    this.r.dispose(); this.r.forceContextLoss?.(); this.r.domElement.remove();
  }
}

/** Arte SVG do catálogo → imagem desenhável no canvas (null se o navegador recusar). */
export function imagemDoSvg(svg: string): Promise<HTMLImageElement | null> {
  return new Promise(ok => {
    const d = document.createElement('div'); d.innerHTML = svg;
    const s = d.querySelector('svg'); if (!s) { ok(null); return; }
    s.setAttribute('width', '640'); s.setAttribute('height', '400'); s.setAttribute('preserveAspectRatio', 'xMidYMid slice'); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null);
    // capa em imagem (lib/art.js): dentro de um SVG em data-URI ela não carregaria
    const capa = s.querySelector('image')?.getAttribute('href'); if (capa?.startsWith('/capas/')) { i.src = capa; return; }
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s));
  });
}

/** Vitrine giratória do editor de avatar. */
export class Vitrine {
  private r: any; private cena: any; private cam: any; private b: Boneco | null = null; private giro = 0.35; private vivo = true; private antes = 0; private ro: ResizeObserver; private perto = 0; private alvoPerto = 0;
  constructor(private T: T3, private el: HTMLElement) {
    const r = (this.r = new T.WebGLRenderer({ antialias: true, alpha: true })); r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; el.prepend(r.domElement);
    this.cena = new T.Scene(); this.cam = new T.PerspectiveCamera(30, 1, 0.1, 50);
    this.cena.add(new T.HemisphereLight('#ffffff', '#c79ad0', 0.8)); const l = new T.DirectionalLight('#fff0d8', 0.42); l.position.set(1.6, 3.2, 5); l.castShadow = true; l.shadow.camera.left = l.shadow.camera.bottom = -2.5; l.shadow.camera.right = l.shadow.camera.top = 2.5; l.shadow.bias = -0.001; l.shadow.normalBias = 0.02; this.cena.add(l);
    const c1 = new T.DirectionalLight('#ff7f8e', 0.4); c1.position.set(-4, 2, -2); const c2 = new T.DirectionalLight('#5ad2e6', 0.4); c2.position.set(4, 2, -3); this.cena.add(c1, c2);
    const base = new T.Mesh(new T.CylinderGeometry(0.95, 1.05, 0.14, 60), new T.MeshLambertMaterial({ color: '#4b41a5' })); base.position.y = -0.08; base.receiveShadow = true; this.cena.add(base);
    const an = new T.Mesh(new T.TorusGeometry(0.98, 0.025, 10, 70), new T.MeshBasicMaterial({ color: '#e9b75f' })); an.rotation.x = Math.PI / 2; an.position.y = -0.01; this.cena.add(an);
    let x = 0, on = false; const cv = r.domElement; cv.onpointerdown = (e: PointerEvent) => { on = true; x = e.clientX; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = (e: PointerEvent) => { if (on) { this.giro += (e.clientX - x) * 0.012; x = e.clientX; } }; cv.onpointerup = cv.onpointercancel = () => (on = false);
    this.ro = new ResizeObserver(() => this.medir()); this.ro.observe(el); this.medir();
    const roda = () => { if (!this.vivo) return; requestAnimationFrame(roda); const t = performance.now(), dt = Math.min(0.05, (t - this.antes) / 1000); this.antes = t; if (this.b) { this.b.animar(dt, 0, false); this.b.grupo.rotation.y = this.giro; } this.perto += (this.alvoPerto - this.perto) * Math.min(1, dt * 6); const k = this.perto; this.cam.position.set(0, 1.35 + k * 0.3, 6.1 - k * 3.3); this.cam.lookAt(0, 1.06 + k * 0.52, 0); r.render(this.cena, this.cam); };
    roda();
  }
  private medir() { const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  mostrar(a: Avatar) { this.b?.soltar(); this.b = criarBoneco(this.T, a); this.cena.add(this.b.grupo); }
  /** Aproxima do rosto ao editar cabelo, olhos e boca. */
  foco(rosto: boolean) { this.alvoPerto = rosto ? 1 : 0; }
  gesto(g: Gesto) { this.b?.gesto(g); }
  fim() { this.vivo = false; this.ro.disconnect(); this.b?.soltar(); this.r.dispose(); this.r.forceContextLoss?.(); this.r.domElement.remove(); }
}
