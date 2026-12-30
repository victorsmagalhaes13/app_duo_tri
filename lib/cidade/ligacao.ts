/* Miolim City — ligação de voz pelo celular. É uma conexão WebRTC só dos dois, separada da sala: funciona a qualquer distância e entre
   salas diferentes, e não depende de contato aceito por perto. O Firestore só leva os recados (cidade_sinais/{para}_{de}_l, lidos por
   rede.ts): "ligar" com o convite, "atende" com a resposta e "desliga" com o motivo. A voz não passa pelo servidor nem é gravada.
   Uma ligação por vez; quem já está em uma responde "ocupado". */

import type { Alvo } from './celular';
import { abrirMic, juntar } from './rede';

export type TipoLigacao = 'ligar' | 'atende' | 'desliga';
export type SinalLigacao = { de: string; nome: string; tipo: TipoLigacao; o: string; sdp: string; num: string };
export type EstadoLigacao = 'chamando' | 'tocando' | 'conectando' | 'falando';
/** desde = quando começou o estado atual (Date.now()). */
export type Chamada = { com: Alvo; estado: EstadoLigacao; desde: number; mudo: boolean };

type Rede = {
  sinalLigacao: (para: string, tipo: TipoLigacao, o: string, sdp: string, nome: string, numeros?: { num: string; numPara: string }) => Promise<void>;
  presente: (uid: string) => Promise<boolean>;
  pressa: boolean;
};
type Eventos = {
  mudou: (c: Chamada | null) => void;
  /** Acabou (ou não deu): recado para mostrar a quem está nesta ponta. */
  aviso: (texto: string) => void;
  /** Você ligou e a pessoa não atendeu: registrar como ligação perdida. */
  perdida: (com: Alvo) => void;
};

/** Tocar: quem liga espera TOCA_MS; quem recebe para um pouco depois, para não sumir antes do aviso de quem ligou. */
const TOCA_MS = 40_000, CONECTA_MS = 20_000, SEM_SINAL_MS = 12_000;
const nada = () => {};
const codigo = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');

export class Ligacao {
  private c: Chamada | null = null;
  private o = '';
  private oferta = '';
  private pc: RTCPeerConnection | null = null;
  private canal: RTCDataChannel | null = null;
  private mic: MediaStream | null = null;
  private audio: HTMLAudioElement | null = null;
  private prazo: ReturnType<typeof setTimeout> | null = null;
  private queda: ReturnType<typeof setTimeout> | null = null;
  private atendendo = false;

  constructor(private rede: Rede, private eu: () => Alvo | null, private ice: RTCIceServer[], private ev: Eventos) {}

  get chamada() { return this.c; }

  private muda(p: Partial<Chamada>) {
    if (!this.c) return;
    this.c = { ...this.c, ...p, ...(p.estado && p.estado !== this.c.estado ? { desde: Date.now() } : {}) };
    this.rede.pressa = this.c.estado === 'chamando' || this.c.estado === 'conectando';
    this.ev.mudou(this.c);
  }
  private espera(ms: number, f: () => void) { if (this.prazo) clearTimeout(this.prazo); this.prazo = setTimeout(f, ms); }

  /** Liga para a pessoa. Lança um erro com o motivo quando não dá para começar. */
  async ligar(com: Alvo) {
    const eu = this.eu();
    if (this.c) throw new Error('Você já está em uma ligação.');
    if (!eu) throw new Error('Seu número do passaporte ainda não foi gerado.');
    if (!('RTCPeerConnection' in window)) throw new Error('Este navegador não permite ligações.');
    const o = (this.o = codigo());
    this.c = { com, estado: 'chamando', desde: Date.now(), mudo: false };
    this.rede.pressa = true;
    this.ev.mudou(this.c);
    const ainda = () => this.o === o && !!this.c;
    try {
      const mic = await abrirMic();
      if (!ainda()) { mic.getTracks().forEach(t => t.stop()); return; }
      this.mic = mic;
      const aqui = await this.rede.presente(com.uid);
      if (!ainda()) return;
      if (!aqui) { this.limpa(); this.ev.perdida(com); this.ev.aviso(`${com.nome} não está na cidade. Ficou o aviso da sua ligação.`); return; }
      const pc = this.novaConexao();
      await pc.setLocalDescription(await pc.createOffer());
      const sdp = await juntar(pc);
      if (!ainda()) return;
      await this.rede.sinalLigacao(com.uid, 'ligar', o, sdp, eu.nome, { num: eu.numero, numPara: com.numero });
      if (!ainda()) { this.rede.sinalLigacao(com.uid, 'desliga', o, '', eu.nome).catch(nada); return; } // desistiu durante o envio
      this.espera(TOCA_MS, () => { this.avisaFim('nao'); this.limpa(); this.ev.perdida(com); this.ev.aviso(`${com.nome} não atendeu.`); });
    } catch (e) {
      if (ainda()) { this.limpa(); throw e; }
    }
  }

  async atender() {
    const c = this.c, o = this.o, eu = this.eu();
    if (!c || c.estado !== 'tocando' || this.atendendo) return;
    if (!eu) throw new Error('Seu número do passaporte ainda não foi gerado.');
    this.atendendo = true;
    const ainda = () => this.o === o && !!this.c;
    try {
      const mic = this.mic || await abrirMic();
      if (!ainda()) { mic.getTracks().forEach(t => t.stop()); return; }
      this.mic = mic;
      this.muda({ estado: 'conectando' });
      this.espera(CONECTA_MS, () => this.cai('A rede não permitiu completar a ligação.'));
      const pc = this.novaConexao();
      await pc.setRemoteDescription({ type: 'offer', sdp: this.oferta });
      await pc.setLocalDescription(await pc.createAnswer());
      const sdp = await juntar(pc);
      if (ainda()) await this.rede.sinalLigacao(c.com.uid, 'atende', o, sdp, eu.nome);
    } catch (e) {
      // Sem microfone: continua tocando, para a pessoa liberar e tentar de novo.
      if (ainda()) { if (this.c!.estado === 'tocando') throw e; this.cai('Não foi possível completar a ligação.'); }
    } finally { this.atendendo = false; }
  }

  /** Recusa, desiste ou desliga, conforme o momento. */
  desligar() {
    const c = this.c;
    if (!c) return;
    this.avisaFim(c.estado === 'tocando' ? 'recusou' : '');
    this.limpa();
  }
  private avisaFim(motivo: string) {
    if (this.canal?.readyState === 'open') { try { this.canal.send('fim'); } catch { /* fechando */ } }
    else if (this.c) this.rede.sinalLigacao(this.c.com.uid, 'desliga', this.o, motivo, this.eu()?.nome || 'Jogador').catch(nada);
  }
  private cai(texto: string) { this.avisaFim(''); this.limpa(); this.ev.aviso(texto); }

  alternaMudo() {
    if (!this.c) return;
    const mudo = !this.c.mudo;
    this.mic?.getAudioTracks().forEach(t => (t.enabled = !mudo));
    this.muda({ mudo });
  }

  /** Recado de outra pessoa. `pode` = você tem celular e ela não está bloqueada. */
  recebe(s: SinalLigacao, pode: boolean, nome: string) {
    const c = this.c, dela = c?.com.uid === s.de;
    if (s.tipo === 'ligar') {
      if (!pode) return; // para quem liga, só não atende
      if (c && !dela) { this.rede.sinalLigacao(s.de, 'desliga', s.o, 'ocupado', this.eu()?.nome || 'Jogador').catch(nada); return; }
      const cruzou = c?.estado === 'chamando';
      // Os dois ligaram ao mesmo tempo: vale a ligação de quem tem o menor uid, e o outro lado já atende.
      if (cruzou && (this.eu()?.uid || '') < s.de) return;
      const mic = cruzou ? this.mic : null;
      if (c) { if (cruzou) this.mic = null; this.limpa(); }
      this.mic = mic;
      this.o = s.o; this.oferta = s.sdp;
      this.c = { com: { uid: s.de, nome, numero: s.num }, estado: 'tocando', desde: Date.now(), mudo: false };
      this.ev.mudou(this.c);
      this.espera(TOCA_MS + 8000, () => this.limpa());
      if (cruzou) this.atender().catch(nada);
      return;
    }
    if (!c || !dela || s.o !== this.o) return;
    if (s.tipo === 'atende') {
      if (c.estado !== 'chamando' || this.pc?.signalingState !== 'have-local-offer') return;
      this.muda({ estado: 'conectando' });
      this.espera(CONECTA_MS, () => this.cai('A rede não permitiu completar a ligação.'));
      this.pc.setRemoteDescription({ type: 'answer', sdp: s.sdp }).catch(() => this.cai('Não foi possível completar a ligação.'));
    } else {
      this.limpa();
      this.ev.aviso(s.sdp === 'recusou' ? `${nome} não pode atender agora.` : s.sdp === 'ocupado' ? `${nome} está em outra ligação.` : c.estado === 'tocando' ? `${nome} desistiu da ligação.` : 'A ligação acabou.');
    }
  }

  private novaConexao() {
    const pc = (this.pc = new RTCPeerConnection({ iceServers: this.ice }));
    this.mic?.getAudioTracks().forEach(t => {
      pc.addTrack(t, this.mic!);
      t.onended = () => { if (this.pc === pc) this.cai('Seu microfone foi desligado e a ligação acabou.'); };
    });
    const canal = (this.canal = pc.createDataChannel('ligacao', { negotiated: true, id: 0 }));
    const acabou = () => { if (this.pc === pc) { this.limpa(); this.ev.aviso('A ligação acabou.'); } };
    canal.onopen = () => { if (this.pc !== pc) return; if (this.prazo) clearTimeout(this.prazo); this.muda({ estado: 'falando' }); };
    canal.onmessage = e => { if (e.data === 'fim') acabou(); };
    canal.onclose = acabou;
    pc.ontrack = e => {
      const a = this.audio || (this.audio = new Audio());
      a.autoplay = true; a.srcObject = new MediaStream([e.track]); a.play().catch(nada);
    };
    pc.onconnectionstatechange = () => {
      if (this.pc !== pc) return;
      const s = pc.connectionState;
      if (s !== 'disconnected' && this.queda) { clearTimeout(this.queda); this.queda = null; }
      if (s === 'failed') this.cai(this.c?.estado === 'falando' ? 'A ligação caiu.' : 'A rede não permitiu completar a ligação.');
      else if (s === 'disconnected' && !this.queda) this.queda = setTimeout(() => { if (this.pc === pc) this.cai('A ligação caiu.'); }, SEM_SINAL_MS);
    };
    return pc;
  }

  private limpa() {
    const { pc, canal, mic, audio } = this;
    if (this.prazo) clearTimeout(this.prazo);
    if (this.queda) clearTimeout(this.queda);
    this.prazo = this.queda = null; this.pc = null; this.canal = null; this.mic = null; this.audio = null; this.o = ''; this.oferta = ''; this.c = null;
    this.rede.pressa = false;
    mic?.getTracks().forEach(t => { t.onended = null; t.stop(); });
    if (audio) { audio.pause(); audio.srcObject = null; }
    if (canal) canal.onopen = canal.onmessage = canal.onclose = null;
    if (pc) { pc.ontrack = pc.onconnectionstatechange = null; setTimeout(() => pc.close(), 200); } // dá tempo de o "fim" sair
    this.ev.mudou(null);
  }
}
