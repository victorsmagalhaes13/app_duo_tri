/* Miolim City — contato entre duas pessoas: quem aceitou conversar com quem, bloqueios e denúncias.
   Contato: vale por canal (chat e voz) e só depois que o outro aceita; quem conduz é a rede.ts, direto entre os navegadores.
   Fica na sessão da aba, para continuar valendo na volta de um jogo.
   Bloqueio: por canal, salvo em `cidade:bloqueios` do Salao.store (vai junto com a conta). A pessoa bloqueada não é avisada.
   Denúncia: cidade_denuncias/{alvo}_{de}_{tipo}; só a equipe e quem denunciou leem (aba "Miolim City" do painel admin). */

export type Canais = { chat: boolean; voz: boolean };
export type Bloqueio = Canais & { apelido: string };
export type Bloqueios = Record<string, Bloqueio>;

export const CHAVE_BLOQUEIOS = 'cidade:bloqueios';
const MAX_BLOQUEIOS = 300;

export function validaBloqueios(v: unknown): Bloqueios {
  const l = Object.entries((v && typeof v === 'object' ? v : {}) as Record<string, Partial<Bloqueio> | null>)
    .filter(([, b]) => b && (b.chat || b.voz))
    .map(([uid, b]) => [uid, { chat: !!b!.chat, voz: !!b!.voz, apelido: String(b!.apelido || 'Jogador').slice(0, 24) }] as const);
  return Object.fromEntries(l.slice(-MAX_BLOQUEIOS));
}

/** "chat e voz", "chat", "voz" ou ''. */
export const nomeCanais = (c: Canais) => (c.chat && c.voz ? 'chat e voz' : c.chat ? 'chat' : c.voz ? 'voz' : '');

/* ---------- Contatos aceitos, na sessão da aba ---------- */
const SESSAO = 'duotri-cidade-contatos';
export function lerContatos(uid: string): Record<string, Canais> {
  try {
    const v = JSON.parse(sessionStorage.getItem(SESSAO) || 'null');
    return v && v.uid === uid && v.contatos && typeof v.contatos === 'object' ? v.contatos : {};
  } catch {
    return {};
  }
}
/** Sem contatos = apaga. */
export function gravarContatos(uid: string, contatos: Record<string, Canais> | null) {
  try {
    if (contatos) sessionStorage.setItem(SESSAO, JSON.stringify({ uid, contatos }));
    else sessionStorage.removeItem(SESSAO);
  } catch { /* sem sessionStorage: vale até sair da cidade */ }
}

/* ---------- Denúncias ---------- */
/** Os ids se repetem nas regras (firebase/firestore.rules). */
export const TIPOS_DENUNCIA = [
  ['ofensa', 'Ofensa ou xingamento'],
  ['odio', 'Discriminação ou discurso de ódio'],
  ['assedio', 'Assédio ou conteúdo sexual'],
  ['ameaca', 'Ameaça ou intimidação'],
  ['menor', 'Risco a criança ou adolescente'],
  ['dados', 'Pediu ou expôs dados pessoais'],
  ['golpe', 'Golpe, spam ou propaganda'],
  ['apelido', 'Apelido impróprio'],
  ['outro', 'Outro motivo'],
] as const;
export type TipoDenuncia = (typeof TIPOS_DENUNCIA)[number][0];
export const nomeDenuncia = (t: string) => TIPOS_DENUNCIA.find(x => x[0] === t)?.[1] || 'Outro motivo';
export const MAX_DETALHE = 500, MIN_DETALHE_OUTRO = 5;
export const DENUNCIAS = 'cidade_denuncias';

type Nuvem = { escrita: (c: string, d: object, o?: { agora?: string[] }) => unknown; gravar: (e: unknown[], tk?: string) => Promise<unknown> };

/** Envia a denúncia. A mesma pessoa pelo mesmo motivo: a nova substitui a anterior e volta para "aberta". */
export async function denunciar(n: Nuvem, tk: string, de: { uid: string; apelido: string }, alvo: { uid: string; apelido: string }, tipo: TipoDenuncia, detalhe: string) {
  await n.gravar([n.escrita(`${DENUNCIAS}/${alvo.uid}_${de.uid}_${tipo}`, {
    alvo: alvo.uid, apelidoAlvo: alvo.apelido.slice(0, 24), de: de.uid, apelidoDe: de.apelido.slice(0, 24), tipo, detalhe: detalhe.trim().slice(0, MAX_DETALHE), status: 'aberta',
  }, { agora: ['criado'] })], tk);
}
