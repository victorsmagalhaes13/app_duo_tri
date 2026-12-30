/* Acesso ao mesmo localStorage que os jogos usam (prefixo "salao:", ver public/shared/salao.js). */

const PREFIX = 'salao:';

export function storeGet<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(PREFIX + key);
    return v == null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}

export function storeSet(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* armazenamento indisponível (aba privada etc.) */
  }
}

export type ContaStatus = 'desligado' | 'iniciando' | 'ok' | 'sincronizando' | 'offline' | 'erro';

export type ContaState = {
  enabled: boolean;
  status: ContaStatus;
  user: {
    id: string;
    email: string | null;
    anonimo: boolean;
    nome: string | null;
    /** Como entrou: conta Google ou link no e-mail. */
    provedor?: 'google' | 'email' | null;
    /** Criação da conta e último login (ms). */
    criado?: number | null;
    ultimoLogin?: number | null;
  } | null;
  /** Apelido da conta (o do ranking). */
  apelido: string | null;
  /** Sem login: apelido do convidado neste navegador (fora do ranking). */
  convidado?: string | null;
  /** Conta banida pelo admin: motivo e fim em ms (0 = permanente). */
  ban?: { motivo: string; ate: number; desde: string | null } | null;
  /** Número do passaporte (8 algarismos); null = ainda não tem; undefined = ainda não lido. */
  passaporte?: string | null;
  ultimaSync: number | null;
  erro: string | null;
  pendentes: number;
  online: boolean;
  /** Programa de testadores (null enquanto não foi lido do servidor). */
  teste?: TesteState | null;
};

export type TesteStatus = 'nenhum' | 'pendente' | 'aprovado' | 'recusado';
export type TesteState = {
  status: TesteStatus;
  inscricao: { motivo?: string; aparelhos?: string; status?: string; criado?: string; atualizado?: string } | null;
  /** Recado do admin ao recusar ou encerrar o acesso. */
  resposta: string | null;
  desde: string | null;
  /** Pedidos para avaliar jogos específicos (ausente em cópia local antiga). */
  pedidos?: PedidoTeste[];
  /** A conta do site também é de admin (admins/{uid}). */
  admin?: boolean;
};
/** pendente → aprovado (pode avaliar) → concluido (avaliou), ou recusado. */
export type PedidoStatus = 'pendente' | 'aprovado' | 'recusado' | 'concluido';
export type PedidoTeste = { jogo: string; status: PedidoStatus; motivo?: string; resposta?: string; criado?: string; atualizado?: string };
export type Voto = 'aprovar' | 'ajustes' | 'reprovar';
export type Avaliacao = {
  jogo: string;
  apelido?: string;
  nota: number;
  voto: Voto;
  funcionou?: string;
  problemas?: string;
  temas?: string[];
  aparelho?: string;
  tela?: string;
  atualizado?: string;
  /** O admin reativou o teste: o testador pode jogar e avaliar de novo. Sem isso, avaliado = travado. */
  liberado?: boolean;
};

/** Testadores (public/shared/conta.js, Salao.conta.testes). */
export type TestesAPI = {
  estado: () => TesteState | null;
  atualizar: () => Promise<void>;
  ativo: () => boolean;
  inscrever: (d: { motivo: string; aparelhos: string }) => Promise<void>;
  cancelar: () => Promise<void>;
  avaliacao: (jogo: string) => Promise<Avaliacao | null>;
  /** Pede ao admin para avaliar um jogo específico, mesmo já lançado. */
  pedir: (jogo: string, motivo: string) => Promise<void>;
  cancelarPedido: (jogo: string) => Promise<void>;
};

export type RankingRow = { posicao: number; apelido: string; valor: number; eu: boolean };
export type Posicao = { key: string; posicao: number; total: number; valor: number };

/** Conta e sincronização (public/shared/conta.js), carregada depois do salao.js. */
export type ContaAPI = {
  state: () => ContaState;
  onChange: (fn: (s: ContaState) => void) => () => void;
  sync: () => Promise<boolean>;
  /** Envia o link de entrada por e-mail (Firebase Auth); ao abri-lo, conta.js conclui o login. */
  enviarLink: (email: string) => Promise<void>;
  /** Login com Google disponível (falso no app nativo, onde o Google bloqueia login no WebView). */
  google?: boolean;
  /** Entra com a conta Google; o progresso do aparelho vai junto. false = cancelado ou redirecionando. */
  entrarGoogle?: () => Promise<boolean>;
  /** Token da conta logada (Miolim City). */
  token?: () => Promise<string>;
  sair: () => Promise<void>;
  /** Exclui a conta e os dados dela na nuvem. Erro com code 'reentrar' = precisa de um link novo no e-mail antes. */
  excluir?: (o: { chaves: string[]; jogos: string[]; aparelho: boolean }) => Promise<void>;
  definirApelido: (nome: string) => Promise<void>;
  /** Jogar sem conta: apelido só neste navegador, fora do ranking. */
  definirConvidado?: (nome: string) => void;
  ranking: (key: string, limite?: number) => Promise<RankingRow[]>;
  /** Sua posição em cada placar das chaves dadas em que você já pontuou. */
  posicoes?: (keys: string[]) => Promise<Posicao[]>;
  testes?: TestesAPI;
  /** Número da conta, usado no celular da Miolim City. gerar = cria ou troca (o antigo deixa de funcionar). */
  passaporte?: { atualizar: () => Promise<void>; gerar: () => Promise<string> };
};

type SalaoAPI = {
  sfx: (kind: string, strength?: number) => void;
  setSound: (on: boolean) => void;
  isSoundOn: () => boolean;
  /** Mesmo localStorage de storeGet/storeSet; gravar por ele avisa o conta.js (hora da mudança + sincronização). */
  store?: { get: <T>(key: string, fallback: T) => T; set: (key: string, value: unknown) => void };
  conta?: ContaAPI;
  /** Contador geral da plataforma (null até a resposta do servidor chegar). */
  visitas?: Visitas | null;
};

export type Visitas = { total: number; visitantes: number };

/** API de som carregada via /shared/salao.js (pode ainda não estar disponível). */
export function salao(): SalaoAPI | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { Salao?: SalaoAPI }).Salao;
}

export function sfx(kind: string) {
  salao()?.sfx(kind);
}
