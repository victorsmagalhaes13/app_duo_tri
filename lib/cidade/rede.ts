/* Miolim City — multijogador. Os navegadores conversam direto entre si (WebRTC, malha de até `maxSala` pessoas):
   posição num canal rápido sem reenvio, chat/gestos num canal garantido e a voz numa trilha de áudio.
   O Firestore só apresenta uns aos outros:
     cidade_presentes/{uid}      quem está na cidade: { apelido, sala, s (sessão), visto }
     cidade_sinais/{para}_{de}   convite ou resposta de conexão, apagado por quem recebe
     cidade_sinais/{para}_{de}_l  ligação pelo celular (ligacao.ts): ligar, atende ou desliga
   Chat e voz só saem do aparelho para quem está perto e aceitou o contato naquele canal (pedir → responder), e só são
   recebidos nas mesmas condições: cada lado confere por conta própria. Gestos e posição não dependem de contato. Nada da conversa passa pelo servidor nem é guardado.
   O controle do admin (plataforma/cidade) é relido a cada RELER_MS por todos: expulsos e silenciados são barrados por
   cada um dos outros, não só pelo aparelho do próprio punido. */

import { validaAvatar, gestoOk, posturaOk, type Avatar, type Gesto } from './avatar';
import { CIDADE_DOC, CIDADE_PADRAO, PERMANENTE, validaCidade, type CidadeConfig } from './config';
import { MODO_NENHUM, itemOk, type Modo } from './convivencia';
import { gravarContatos, lerContatos, type Bloqueios, type Canais } from './contato';
import type { SinalLigacao, TipoLigacao } from './ligacao';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Nuvem = {
  ativo: boolean;
  ler: (c: string, tk?: string) => Promise<Record<string, unknown> | null>;
  escrita: (c: string, d: object, o?: { mesclar?: boolean; agora?: string[] }) => unknown;
  apagar: (c: string) => unknown;
  gravar: (e: unknown[], tk?: string) => Promise<any[][]>;
  consultar: (pai: string, q: object, tk?: string) => Promise<{ id: string; dados: Record<string, any> }[]>;
};

/** x, z, direção, velocidade, pulo (0/1), microfone (0/1) */
export type Pose = [x: number, z: number, ry: number, vel: number, ar: number, mic: number];
export type Pessoa = {
  uid: string; apelido: string; estado: 'conectando' | 'ligado' | 'falhou'; perto: boolean;
  /** A mais próxima de você (só uma, e só se estiver perto). */
  foco: boolean;
  /** Canais em que vocês dois aceitaram conversar. */
  contato: Canais;
  /** Canais que ainda dá para pedir a ela agora. */
  pedivel: Canais;
  /** Você pediu e ela ainda não respondeu. */
  pedi: boolean;
  /** Ela pediu e espera a sua resposta: os canais que você pode aceitar. */
  pediu: Canais | null;
  /** Ela não aceitou há pouco: espere para pedir de novo. */
  espera: boolean;
};
export type AvisoContato = 'pediu' | 'aceitou' | 'recusou' | 'semResposta' | 'acabou';
export type EstadoRede = 'entrando' | 'online' | 'fora';

export type Eventos = {
  entrou: (uid: string, apelido: string, avatar: Avatar, pose: Pose) => void;
  saiu: (uid: string, jogo: string | null) => void;
  pose: (uid: string, p: Pose) => void;
  avatar: (uid: string, a: Avatar) => void;
  fala: (uid: string, apelido: string, texto: string) => void;
  gesto: (uid: string, g: Gesto) => void;
  /** Sentou, levantou, pegou ou largou o patinete ou um item. */
  modo: (uid: string, m: Modo) => void;
  pessoas: (l: Pessoa[]) => void;
  estado: (e: EstadoRede, motivo?: string) => void;
  config: (c: CidadeConfig) => void;
  /** Novidade num contato; `c` = os canais de que se trata. */
  contato: (uid: string, apelido: string, o: AvisoContato, c: Canais) => void;
  /** Microfone desligado pelo sistema, pelo admin ou por erro. */
  micCaiu: () => void;
  /** Chegou um recado de ligação pelo celular. */
  ligacao: (s: SinalLigacao) => void;
  /** Está saindo da cidade: hora de desligar o celular. */
  saindo: () => void;
};

type Par = {
  uid: string; apelido: string; estado: Pessoa['estado']; pc: RTCPeerConnection | null; rapido: RTCDataChannel | null; certo: RTCDataChannel | null;
  envio: RTCRtpSender | null; audio: HTMLAudioElement | null; oferta: string; ofertei: boolean; conhecido: boolean; tentativas: number;
  prazo: number; dist: number; perto: boolean; falas: number[];
};
/** Contato com uma pessoa. Sobrevive à queda da conexão; os horários são de Date.now() (0 = nada). */
type Laco = Canais & { pedi: number; quer: Canais; pediu: Canais | null; pediuAte: number; espera: number; ignora: number };

const BATIDA_MS = 40_000, SUMIU_MS = 100_000, LISTA_MS = 60_000, RELER_MS = 25_000, PRAZO_MS = 15_000;
/** Tempo para responder um pedido de contato, e para pedir de novo a quem não aceitou. */
const PEDIDO_MS = 30_000, RECUSA_MS = 60_000;
export const MAX_FALA = 140;
const nada = () => {};
const algum = (c: Canais) => c.chat || c.voz;
const e2 = (a: Canais, b: Canais): Canais => ({ chat: a.chat && b.chat, voz: a.voz && b.voz });
const canais = (m: any): Canais => ({ chat: m?.c === 1, voz: m?.v === 1 });
const nums = (c: Canais) => ({ c: c.chat ? 1 : 0, v: c.voz ? 1 : 0 });
const modoDe = (m: any): Modo => ({ sentado: m?.s === 1, patinete: m?.p === 1 && m?.s !== 1, postura: m?.s === 1 && posturaOk(m?.a) ? m.a : null, item: itemOk(m?.i) });
const modoEm = (m: Modo) => ({ s: m.sentado ? 1 : 0, p: m.patinete ? 1 : 0, a: m.postura || '', i: m.item || '' });
const limpo = (s: unknown, n: number) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n);
const codigo = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 16);
const poseOk = (p: any): p is Pose => Array.isArray(p) && p.length === 6 && p.every(x => typeof x === 'number' && Number.isFinite(x)) && Math.abs(p[0]) < 1000 && Math.abs(p[1]) < 1000;

/** Espera os endereços de conexão (ou 2,5 s) para mandar tudo num recado só. */
export function juntar(pc: RTCPeerConnection) {
  return new Promise<string>(ok => {
    const fim = () => { clearTimeout(t); pc.removeEventListener('icegatheringstatechange', ver); ok(pc.localDescription?.sdp || ''); };
    const ver = () => { if (pc.iceGatheringState === 'complete') fim(); };
    const t = setTimeout(fim, 2500);
    pc.addEventListener('icegatheringstatechange', ver); ver();
  });
}
/** Abre o microfone, ou explica por que não deu. */
export async function abrirMic(): Promise<MediaStream> {
  try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (e: any) { throw new Error(e?.name === 'NotFoundError' ? 'Nenhum microfone encontrado.' : 'Libere o microfone para este site nas permissões do navegador.'); }
}

export class Rede {
  config: CidadeConfig = CIDADE_PADRAO;
  private s = codigo();
  private pares = new Map<string, Par>();
  private sala = 0;
  /** Ligação em andamento de conexão: os recados são lidos mais depressa. */
  pressa = false;
  desvio = 0; // relógio do servidor - relógio daqui
  private vivo = false;
  private relogios: ReturnType<typeof setTimeout>[] = [];
  private mic: MediaStreamTrack | null = null;
  private pose: Pose = [0, 0, 0, 0, 0, 0];
  private ultimaPose = '';
  private ultimoEnvio = 0;
  private lendo = false;
  private lacos = new Map<string, Laco>();
  private foco = '';
  private meuModo: Modo = MODO_NENHUM;
  private envioModo: ReturnType<typeof setTimeout> | null = null;

  constructor(private n: Nuvem, private token: () => Promise<string>, private eu: { uid: string; apelido: string; avatar: Avatar; admin: boolean }, private ice: RTCIceServer[], private bloqueios: Bloqueios, private ev: Eventos) {
    for (const [uid, c] of Object.entries(lerContatos(eu.uid))) Object.assign(this.laco(uid), e2({ chat: c.chat === true, voz: c.voz === true }, this.livre(uid)));
  }

  /** Hora do servidor. */
  agora = () => Date.now() + this.desvio;

  /** Lê o controle do admin. Sem documento ainda, vale o padrão. */
  static async lerConfig(n: Nuvem, tk: string) {
    return validaCidade(await n.ler(CIDADE_DOC, tk));
  }

  /** Por que esta pessoa não pode ficar (null = pode). */
  private barrado(c: CidadeConfig): string | null {
    if (this.eu.admin) return null;
    if (!c.ativa) return 'A cidade está fechada no momento.';
    if (c.acesso === 'admins') return 'A cidade está aberta só para a equipe agora.';
    const p = c.moderacao[this.eu.uid];
    if (p && p.expulso >= PERMANENTE) return 'Você foi banido permanentemente da cidade.';
    if (p && p.expulso > this.agora()) return 'Você foi retirado da cidade até ' + new Date(p.expulso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) + '.';
    return null;
  }

  async entrar() {
    this.vivo = true;
    this.ev.estado('entrando');
    const { uid } = this.eu;
    try {
      const tk = await this.token();
      this.config = await Rede.lerConfig(this.n, tk);
      if (!this.vivo) return;
      this.ev.config(this.config);
      const nao = this.barrado(this.config);
      if (nao) { this.encerrar(nao); return; }
      if (!('RTCPeerConnection' in window)) { this.encerrar('Este navegador não permite conversar com outros jogadores.'); return; }
      await this.limparSinais(tk);
      await this.bater(1, tk);
      const todos = await this.listar(tk);
      // Sala mais cheia que ainda tem vaga, para as pessoas se encontrarem.
      const conta = new Map<number, number>();
      todos.forEach(p => conta.set(p.sala, (conta.get(p.sala) || 0) + 1));
      let sala = 0;
      for (const [k, v] of conta) if (v < this.config.maxSala && (!sala || v > conta.get(sala)!)) sala = k;
      if (!sala) for (sala = 1; conta.has(sala); ) sala++;
      if (sala !== 1) await this.bater(sala, tk);
      this.sala = sala;
      if (!this.vivo) { this.sairDoBanco(); return; }
      this.ev.estado('online');
      todos.filter(p => p.sala === sala).forEach(p => this.ofertar(p.uid, p.apelido));
      this.ciclo(() => this.lerSinais(), () => (this.pressa ? 1200 : document.hidden ? 15_000 : [...this.pares.values()].some(p => p.estado === 'conectando') ? 1200 : 5000));
      this.ciclo(async () => { await this.bater(this.sala, await this.token()); }, () => BATIDA_MS);
      this.ciclo(() => this.conferir(), () => LISTA_MS);
      this.ciclo(() => this.relerConfig(), () => RELER_MS);
      this.ciclo(async () => this.vigiar(), () => 1000);
    } catch (e: any) {
      if (!this.vivo) return;
      this.encerrar(e?.code === 'PERMISSION_DENIED'
        ? 'O servidor recusou a entrada. Se você é da equipe, publique as regras de firebase/firestore.rules.'
        : 'Não foi possível conectar com os outros jogadores.');
    }
  }

  private ciclo(f: () => Promise<unknown>, ms: () => number) {
    const i = this.relogios.length;
    this.relogios.push(0 as any);
    const roda = () => {
      this.relogios[i] = setTimeout(async () => {
        if (!this.vivo) return;
        try { await f(); } catch { /* sem internet agora: tenta na próxima volta */ }
        if (this.vivo) roda();
      }, ms());
    };
    roda();
  }

  /* ---------- Firestore ---------- */
  private async bater(sala: number, tk: string) {
    const r = await this.n.gravar([this.n.escrita('cidade_presentes/' + this.eu.uid, { apelido: this.eu.apelido, sala, s: this.s }, { agora: ['visto'] })], tk);
    const t = Date.parse(String(r?.[0]?.[0] || ''));
    if (t) this.desvio = t - Date.now();
  }
  private async listar(tk: string) {
    const l = await this.n.consultar('', {
      from: [{ collectionId: 'cidade_presentes' }], limit: 200,
      where: { fieldFilter: { field: { fieldPath: 'visto' }, op: 'GREATER_THAN', value: { timestampValue: new Date(this.agora() - SUMIU_MS).toISOString() } } },
    }, tk);
    const meu = l.find(x => x.id === this.eu.uid);
    // A mesma conta entrou em outra aba ou aparelho: fica a mais nova.
    if (this.sala && meu && meu.dados.s !== this.s) this.encerrar('Sua conta entrou na cidade em outra janela.', false);
    return l.filter(x => x.id !== this.eu.uid && !this.expulso(x.id)).map(x => ({ uid: x.id, apelido: limpo(x.dados.apelido, 24) || 'Jogador', sala: Number(x.dados.sala) || 1 }));
  }
  private filtro = (campo: string) => ({
    from: [{ collectionId: 'cidade_sinais' }], limit: 60, where: { fieldFilter: { field: { fieldPath: campo }, op: 'EQUAL', value: { stringValue: this.eu.uid } } },
  });
  private async limparSinais(tk: string) {
    const l = (await Promise.all(['de', 'para'].map(c => this.n.consultar('', this.filtro(c), tk)))).flat();
    if (l.length) await this.n.gravar([...new Set(l.map(x => x.id))].map(id => this.n.apagar('cidade_sinais/' + id)), tk).catch(nada);
  }
  private async sinal(par: Par, tipo: 'oferta' | 'resposta', sdp: string) {
    await this.n.gravar([this.n.escrita(`cidade_sinais/${par.uid}_${this.eu.uid}`, { para: par.uid, de: this.eu.uid, apelido: this.eu.apelido, tipo, o: par.oferta, sdp }, { agora: ['criado'] })], await this.token());
  }
  /** Recado de ligação. Vale entre salas diferentes: não depende da conexão da sala. */
  async sinalLigacao(para: string, tipo: TipoLigacao, o: string, sdp: string, nome: string, numeros?: { num: string; numPara: string }) {
    await this.n.gravar([this.n.escrita(`cidade_sinais/${para}_${this.eu.uid}_l`, { para, de: this.eu.uid, apelido: nome, tipo, o, sdp, ...numeros }, { agora: ['criado'] })], await this.token());
  }
  /** A pessoa está na cidade agora (em qualquer sala). */
  async presente(uid: string) {
    const p = await this.n.ler('cidade_presentes/' + uid, await this.token());
    return !!p && this.agora() - Date.parse(String(p.visto)) < SUMIU_MS;
  }
  private async lerSinais() {
    if (this.lendo) return;
    this.lendo = true;
    try {
      const tk = await this.token(), l = await this.n.consultar('', this.filtro('para'), tk);
      if (!l.length) return;
      await this.n.gravar(l.map(x => this.n.apagar('cidade_sinais/' + x.id)), tk).catch(nada);
      for (const { dados: d } of l) {
        const de = String(d.de || '');
        if (!this.vivo || !de || this.expulso(de) || this.agora() - Date.parse(String(d.criado)) > 45_000) continue;
        if (d.tipo === 'ligar' || d.tipo === 'atende' || d.tipo === 'desliga') this.ev.ligacao({ de, nome: limpo(d.apelido, 24) || 'Jogador', tipo: d.tipo, o: String(d.o), sdp: String(d.sdp), num: String(d.num || '') });
        else if (d.tipo === 'oferta') this.responder(de, limpo(d.apelido, 24) || 'Jogador', String(d.o), String(d.sdp)).catch(nada);
        else {
          const p = this.pares.get(de);
          if (p?.pc && p.ofertei && p.oferta === d.o && p.pc.signalingState === 'have-local-offer') p.pc.setRemoteDescription({ type: 'answer', sdp: String(d.sdp) }).catch(() => this.falhou(p));
        }
      }
    } finally { this.lendo = false; }
  }
  private async conferir() {
    const l = await this.listar(await this.token());
    if (!this.vivo) return;
    const aqui = new Set(l.filter(p => p.sala === this.sala).map(p => p.uid));
    for (const p of l) {
      if (p.sala !== this.sala) continue;
      const par = this.pares.get(p.uid);
      if (!par) this.ofertar(p.uid, p.apelido);
      else if (par.estado === 'falhou' && par.tentativas < 3) this.ofertar(p.uid, p.apelido);
    }
    for (const par of [...this.pares.values()]) if (par.estado === 'falhou' && !aqui.has(par.uid)) this.remover(par, null);
  }
  private async relerConfig() {
    this.config = await Rede.lerConfig(this.n, await this.token());
    if (!this.vivo) return;
    const nao = this.barrado(this.config);
    if (nao) { this.encerrar(nao); return; }
    if (this.mic && (!this.config.voz || this.mudo(this.eu.uid))) { this.desligarMic(); this.ev.micCaiu(); }
    for (const p of [...this.pares.values()]) if (this.expulso(p.uid)) this.remover(p, null);
    this.pares.forEach(p => this.ajustarVoz(p));
    this.ev.config(this.config);
  }
  private expulso = (uid: string) => (this.config.moderacao[uid]?.expulso || 0) > this.agora();
  mudo = (uid: string) => (this.config.moderacao[uid]?.mudo || 0) > this.agora();

  /* ---------- Conexões ---------- */
  private novoPar(uid: string, apelido: string, oferta: string, ofertei: boolean): Par {
    const antes = this.pares.get(uid);
    if (antes) this.fechar(antes);
    const pc = new RTCPeerConnection({ iceServers: this.ice });
    const p: Par = {
      uid, apelido, pc, oferta, ofertei, estado: 'conectando', envio: null, audio: null, conhecido: antes?.conhecido || false, tentativas: (antes?.tentativas || 0) + 1,
      rapido: pc.createDataChannel('pose', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }),
      certo: pc.createDataChannel('conversa', { negotiated: true, id: 1 }),
      prazo: Date.now() + PRAZO_MS, dist: antes?.dist ?? Infinity, perto: false, falas: [],
    };
    this.pares.set(uid, p);
    p.certo!.onopen = () => { p.estado = 'ligado'; p.tentativas = 0; this.manda(p, { t: 'oi', n: this.eu.apelido, a: this.eu.avatar, p: this.pose, m: modoEm(this.meuModo), ...nums(this.laco(uid)) }); this.avisar(); };
    p.certo!.onmessage = e => { if (this.pares.get(uid) === p) this.recebe(p, e.data); };
    p.certo!.onclose = () => { if (this.pares.get(uid) === p && p.estado === 'ligado') this.remover(p, null); };
    p.rapido!.onmessage = e => {
      if (typeof e.data !== 'string' || e.data.length > 200 || !p.conhecido) return;
      let v: unknown; try { v = JSON.parse(e.data); } catch { return; }
      if (poseOk(v)) this.ev.pose(uid, v);
    };
    pc.ontrack = e => {
      const a = p.audio || (p.audio = new Audio());
      a.autoplay = true; a.srcObject = new MediaStream([e.track]);
      a.play().catch(nada); this.ajustarVoz(p);
    };
    pc.onconnectionstatechange = () => { if (this.pares.get(uid) === p && pc.connectionState === 'failed') { if (p.estado === 'ligado') this.remover(p, null); else this.falhou(p); } };
    this.avisar();
    return p;
  }
  private async ofertar(uid: string, apelido: string) {
    const p = this.novoPar(uid, apelido, codigo(), true), pc = p.pc!;
    try {
      p.envio = pc.addTransceiver('audio', { direction: 'sendrecv' }).sender;
      await pc.setLocalDescription(await pc.createOffer());
      const sdp = await juntar(pc);
      if (this.pares.get(uid) === p) await this.sinal(p, 'oferta', sdp);
    } catch { if (this.pares.get(uid) === p) this.falhou(p); }
  }
  private async responder(uid: string, apelido: string, oferta: string, sdp: string) {
    const atual = this.pares.get(uid);
    // Os dois convidaram ao mesmo tempo: vale o convite de quem tem o menor uid.
    if (atual && atual.estado === 'conectando' && atual.ofertei && this.eu.uid < uid) return;
    if (!atual && this.pares.size >= this.config.maxSala + 3) return;
    const p = this.novoPar(uid, apelido, oferta, false), pc = p.pc!;
    try {
      await pc.setRemoteDescription({ type: 'offer', sdp });
      const tr = pc.getTransceivers().find(t => t.receiver.track.kind === 'audio');
      if (tr) { tr.direction = 'sendrecv'; p.envio = tr.sender; }
      await pc.setLocalDescription(await pc.createAnswer());
      const s = await juntar(pc);
      if (this.pares.get(uid) === p) await this.sinal(p, 'resposta', s);
    } catch { if (this.pares.get(uid) === p) this.falhou(p); }
  }
  private fechar(p: Par) {
    const { pc, rapido, certo, audio } = p;
    p.pc = p.rapido = p.certo = p.envio = p.audio = null;
    if (audio) { audio.pause(); audio.srcObject = null; }
    [rapido, certo].forEach(c => { if (c) { c.onclose = c.onmessage = c.onopen = null; c.close(); } });
    if (pc) { pc.onconnectionstatechange = pc.ontrack = null; pc.close(); }
  }
  private falhou(p: Par) {
    this.fechar(p); p.estado = 'falhou'; this.largar(p.uid);
    if (p.conhecido) { p.conhecido = false; this.ev.saiu(p.uid, null); }
    this.avisar();
    // Um convite pode se perder (o outro acabou de recarregar): tenta de novo logo, sem esperar LISTA_MS.
    if (p.tentativas < 3) setTimeout(() => { if (this.vivo && this.pares.get(p.uid) === p) this.conferir().catch(nada); }, 1000 + Math.random() * 2000);
  }
  private remover(p: Par, jogo: string | null) {
    this.fechar(p); this.pares.delete(p.uid); this.largar(p.uid);
    if (p.conhecido) this.ev.saiu(p.uid, jogo);
    this.avisar();
  }
  private vigiar() {
    const t = Date.now();
    this.pares.forEach(p => { if (p.estado === 'conectando' && t > p.prazo) this.falhou(p); });
    let mudou = this.focar();
    this.lacos.forEach((l, uid) => {
      if (l.espera && t > l.espera) { l.espera = 0; mudou = true; }
      if (l.pediu && t > l.pediuAte) { l.pediu = null; mudou = true; }
      // A folga cobre a resposta dada no último segundo.
      if (l.pedi && t > l.pedi + 3000) { l.pedi = 0; mudou = true; const p = this.pares.get(uid); if (p) this.ev.contato(uid, p.apelido, 'semResposta', l.quer); }
    });
    if (mudou) this.avisar();
  }
  /** Quem está mais perto. Só troca por alguém claramente mais próximo, para o aviso não ficar pulando. */
  private focar() {
    let m: Par | null = null;
    this.pares.forEach(p => { if (p.perto && p.estado === 'ligado' && (!m || p.dist < m.dist)) m = p; });
    const novo = m as Par | null, atual = this.pares.get(this.foco);
    if (novo && atual?.perto && atual.estado === 'ligado' && atual.dist < novo.dist + 1.5) return false;
    const uid = novo?.uid || '', mudou = uid !== this.foco;
    this.foco = uid;
    return mudou;
  }
  private avisar() {
    this.ev.pessoas([...this.pares.values()].map(p => {
      const l = this.laco(p.uid);
      return {
        uid: p.uid, apelido: p.apelido, estado: p.estado, perto: p.perto, foco: p.uid === this.foco, contato: { chat: l.chat, voz: l.voz }, pedivel: this.falta(p.uid),
        pedi: !!l.pedi, pediu: l.pediu && e2(l.pediu, this.falta(p.uid)), espera: !!l.espera,
      };
    }));
  }

  /* ---------- Contato: ninguém ouve nem lê ninguém sem os dois aceitarem ---------- */
  private laco(uid: string): Laco {
    let l = this.lacos.get(uid);
    if (!l) this.lacos.set(uid, (l = { chat: false, voz: false, pedi: 0, quer: { chat: false, voz: false }, pediu: null, pediuAte: 0, espera: 0, ignora: 0 }));
    return l;
  }
  /** Canais que você não bloqueou para esta pessoa. */
  private livre(uid: string): Canais { const b = this.bloqueios[uid]; return { chat: !b?.chat, voz: !b?.voz }; }
  /** Canais abertos na cidade, não bloqueados e ainda sem contato. */
  private falta(uid: string): Canais {
    const l = this.laco(uid);
    return e2(this.livre(uid), { chat: this.config.chat && !l.chat, voz: this.config.voz && !l.voz });
  }
  /** Muda os canais aceitos e avisa a tela. */
  private acertar(uid: string, c: Canais) {
    const l = this.laco(uid), p = this.pares.get(uid);
    l.chat = c.chat; l.voz = c.voz;
    gravarContatos(this.eu.uid, Object.fromEntries([...this.lacos].filter(([, x]) => algum(x)).map(([u, x]) => [u, { chat: x.chat, voz: x.voz }])));
    if (p) this.ajustarVoz(p);
    this.avisar();
  }
  /** Conexão perdida: pedidos em aberto acabam; o que já foi aceito é conferido de novo no próximo "oi". */
  private largar(uid: string) { const l = this.lacos.get(uid); if (l) { l.pedi = 0; l.pediu = null; } }

  /** Pede contato nos canais que faltam. O outro escolhe quais aceita. */
  pedir(uid: string) {
    const p = this.pares.get(uid), l = this.laco(uid), quer = this.falta(uid);
    if (!p || p.estado !== 'ligado' || !p.perto || !algum(quer) || l.pedi || l.pediu || l.espera) return;
    l.pedi = Date.now() + PEDIDO_MS; l.quer = quer;
    this.manda(p, { t: 'pedir', ...nums(quer) });
    this.avisar();
  }
  /** Sua resposta ao pedido: os canais aceitos (nenhum = recusar). */
  responderContato(uid: string, aceita: Canais) {
    const p = this.pares.get(uid), l = this.laco(uid);
    if (!p || !l.pediu) return;
    const c = e2(aceita, e2(l.pediu, this.falta(uid)));
    l.pediu = null;
    if (!algum(c)) l.ignora = Date.now() + RECUSA_MS - 5000;
    this.manda(p, { t: 'resp', ...nums(c) });
    this.acertar(uid, { chat: l.chat || c.chat, voz: l.voz || c.voz });
  }
  /** Encerra o contato nos dois canais. */
  encerrarContato(uid: string) { this.reduzir(uid, { chat: false, voz: false }); }
  private reduzir(uid: string, fica: Canais) {
    const l = this.laco(uid), p = this.pares.get(uid), c = e2(l, fica);
    if (c.chat === l.chat && c.voz === l.voz) return;
    if (p) this.manda(p, { t: 'acordo', ...nums(c) });
    this.acertar(uid, c);
  }
  /** Bloqueou: o contato naquele canal acaba e pedidos novos nem aparecem. Desbloquear não religa: é preciso pedir de novo. */
  definirBloqueios(b: Bloqueios) {
    this.bloqueios = b;
    [...this.lacos].forEach(([uid, l]) => {
      this.reduzir(uid, this.livre(uid));
      if (l.pediu && !algum(e2(l.pediu, this.falta(uid)))) l.pediu = null;
    });
    this.avisar();
  }
  private recebeContato(p: Par, m: any) {
    const l = this.laco(p.uid), veio = canais(m);
    if (m.t === 'pedir') {
      const c = e2(veio, this.falta(p.uid));
      if (!algum(c) || l.pediu || Date.now() < l.ignora || p.dist > this.config.alcance * 1.4) return;
      const juntos = e2(c, l.quer);
      if (l.pedi && algum(juntos)) { // os dois pediram ao mesmo tempo: já é um sim dos dois
        this.manda(p, { t: 'resp', ...nums(juntos) });
        l.pedi = 0;
        this.acertar(p.uid, { chat: l.chat || juntos.chat, voz: l.voz || juntos.voz });
        this.ev.contato(p.uid, p.apelido, 'aceitou', juntos);
        return;
      }
      l.pediu = c; l.pediuAte = Date.now() + PEDIDO_MS;
      this.avisar();
      this.ev.contato(p.uid, p.apelido, 'pediu', c);
    } else if (m.t === 'resp') {
      if (l.pedi) {
        const c = e2(veio, e2(l.quer, this.falta(p.uid)));
        l.pedi = 0;
        if (!algum(c)) l.espera = Date.now() + RECUSA_MS;
        this.acertar(p.uid, { chat: l.chat || c.chat, voz: l.voz || c.voz });
        this.ev.contato(p.uid, p.apelido, algum(c) ? 'aceitou' : 'recusou', c);
      }
      // Resposta atrasada, ou canal bloqueado enquanto ela respondia: o outro lado precisa saber que não vale.
      if ((veio.chat && !l.chat) || (veio.voz && !l.voz)) this.manda(p, { t: 'acordo', ...nums(l) });
    } else {
      const fim = { chat: l.chat && !veio.chat, voz: l.voz && !veio.voz };
      if (!algum(fim)) return;
      this.acertar(p.uid, e2(l, veio));
      this.ev.contato(p.uid, p.apelido, 'acabou', fim);
    }
  }

  /* ---------- Mensagens ---------- */
  private manda(p: Par, m: object) { if (p.certo?.readyState === 'open') try { p.certo.send(JSON.stringify(m)); } catch { /* canal fechando */ } }
  private recebe(p: Par, bruto: unknown) {
    if (typeof bruto !== 'string' || bruto.length > 2000) return;
    let m: any; try { m = JSON.parse(bruto); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'oi' && poseOk(m.p)) {
      const antes = p.conhecido; p.conhecido = true;
      // Só continua o que os dois lados ainda guardam.
      this.acertar(p.uid, e2(this.laco(p.uid), canais(m)));
      if (antes) { this.ev.avatar(p.uid, validaAvatar(m.a)); this.ev.pose(p.uid, m.p); }
      else this.ev.entrou(p.uid, p.apelido, validaAvatar(m.a), m.p);
      this.ev.modo(p.uid, modoDe(m.m));
    } else if (!p.conhecido) return;
    else if (m.t === 'tchau') this.remover(p, typeof m.j === 'string' ? limpo(m.j, 40) : null);
    // Fora do freio: perder uma destas deixaria cada lado achando uma coisa.
    else if (m.t === 'resp' || m.t === 'acordo') this.recebeContato(p, m);
    // Também fora: traz sempre o estado inteiro, então repetir não acumula nada, e perder o último deixaria a pessoa errada na tela.
    else if (m.t === 'modo') this.ev.modo(p.uid, modoDe(m.m));
    else {
      // Freio: no máximo 6 mensagens a cada 5 s por pessoa.
      const t = Date.now(); p.falas = p.falas.filter(x => t - x < 5000);
      if (p.falas.length >= 6) return;
      p.falas.push(t);
      if (m.t === 'av') this.ev.avatar(p.uid, validaAvatar(m.a));
      else if (m.t === 'gesto' && gestoOk(m.g)) this.ev.gesto(p.uid, m.g);
      else if (m.t === 'pedir') this.recebeContato(p, m);
      else if (m.t === 'fala') {
        const texto = limpo(m.x, MAX_FALA);
        if (texto && this.config.chat && this.laco(p.uid).chat && !this.mudo(p.uid) && p.dist < this.config.alcance * 1.4) this.ev.fala(p.uid, p.apelido, texto);
      }
    }
  }

  /** Posição daqui; envia até 10 vezes por segundo, e 1 por segundo parado. */
  mover(x: number, z: number, ry: number, vel: number, ar: boolean) {
    const r = (v: number) => Math.round(v * 100) / 100;
    this.pose = [r(x), r(z), r(ry), r(vel), ar ? 1 : 0, this.mic ? 1 : 0];
    const t = performance.now(), s = JSON.stringify(this.pose);
    if (t - this.ultimoEnvio < (s === this.ultimaPose ? 1000 : 100)) return;
    this.ultimoEnvio = t; this.ultimaPose = s;
    this.pares.forEach(p => { if (p.rapido?.readyState === 'open' && p.rapido.bufferedAmount < 4000) try { p.rapido.send(s); } catch { /* canal fechando */ } });
  }
  /** Distância até cada pessoa (chamado pelo mundo): decide quem recebe chat e voz, e o volume dela. */
  distancia(uid: string, d: number) {
    const p = this.pares.get(uid);
    if (!p) return;
    p.dist = d;
    const perto = d < this.config.alcance + (p.perto ? 1.5 : 0);
    if (perto !== p.perto) { p.perto = perto; this.focar(); this.avisar(); }
    this.ajustarVoz(p);
  }
  private ajustarVoz(p: Par) {
    const pode = p.perto && this.laco(p.uid).voz && this.config.voz;
    const trilha = pode && !this.mudo(this.eu.uid) ? this.mic : null;
    if (p.envio && p.envio.track !== trilha) p.envio.replaceTrack(trilha).catch(nada);
    if (p.audio) {
      const ouve = pode && !this.mudo(p.uid);
      p.audio.muted = !ouve;
      p.audio.volume = ouve ? Math.max(0.05, Math.min(1, 1.15 - p.dist / this.config.alcance)) : 0;
    }
  }
  /** Envia aos que estão perto e aceitaram o chat; devolve quantos receberam (-1 = chat fechado para você). */
  falar(texto: string): number {
    if (!this.config.chat || this.mudo(this.eu.uid)) return -1;
    const x = limpo(texto, MAX_FALA);
    let n = 0;
    if (x) this.pares.forEach(p => { if (p.perto && p.estado === 'ligado' && this.laco(p.uid).chat) { this.manda(p, { t: 'fala', x }); n++; } });
    return n;
  }
  gesto(g: Gesto) { this.pares.forEach(p => this.manda(p, { t: 'gesto', g })); }
  /** O que os outros veem você fazendo. Mudanças seguidas vão juntas. */
  modo(m: Modo) {
    this.meuModo = m;
    if (!this.envioModo) this.envioModo = setTimeout(() => { this.envioModo = null; this.pares.forEach(p => this.manda(p, { t: 'modo', m: modoEm(this.meuModo) })); }, 120);
  }
  trocarAvatar(a: Avatar) { this.eu.avatar = a; this.pares.forEach(p => this.manda(p, { t: 'av', a })); }

  async ligarMic() {
    if (!this.config.voz) throw new Error('A voz está desligada na cidade.');
    if (this.mudo(this.eu.uid)) throw new Error('Você está silenciado pela equipe.');
    const st = await abrirMic();
    if (!this.vivo) { st.getTracks().forEach(t => t.stop()); return; }
    this.mic = st.getAudioTracks()[0];
    this.mic.onended = () => { this.desligarMic(); this.ev.micCaiu(); };
    this.pares.forEach(p => { p.audio?.play().catch(nada); this.ajustarVoz(p); });
  }
  desligarMic() {
    const m = this.mic; this.mic = null;
    this.pares.forEach(p => this.ajustarVoz(p));
    if (m) { m.onended = null; m.stop(); }
  }

  /* ---------- Saída ---------- */
  private async sairDoBanco() {
    try {
      const tk = await this.token();
      await this.n.gravar([this.n.apagar('cidade_presentes/' + this.eu.uid), ...[...this.pares.values()].filter(p => p.estado === 'conectando').map(p => this.n.apagar(`cidade_sinais/${p.uid}_${this.eu.uid}`))], tk);
    } catch { /* fica até SUMIU_MS */ }
  }
  private encerrar(motivo: string, apagar = true) {
    if (!this.vivo) return;
    this.sair(null, apagar);
    this.ev.estado('fora', motivo);
  }
  /** Sai da cidade. `jogo` = nome do jogo em que a pessoa entrou (os outros veem o aviso). Espera no máximo 0,8 s. */
  async sair(jogo: string | null = null, apagar = true) {
    if (!this.vivo) return;
    this.vivo = false;
    this.ev.saindo();
    this.relogios.forEach(clearTimeout);
    this.desligarMic();
    this.pares.forEach(p => this.manda(p, { t: 'tchau', j: jogo }));
    const banco = apagar ? this.sairDoBanco() : Promise.resolve();
    await Promise.race([Promise.all([banco, new Promise(ok => setTimeout(ok, 120))]), new Promise(ok => setTimeout(ok, 800))]);
    [...this.pares.values()].forEach(p => this.remover(p, null));
  }
}
