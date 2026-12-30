/* Miolim City — controle do mundo (documento plataforma/cidade no Firestore, editado na aba "Miolim City" do painel admin)
   e quem pode entrar. Em desenvolvimento: só admins e testadores (as regras em firebase/firestore.rules barram os demais). */

import { useEffect, useState } from 'react';
import { estaLogado, useConta } from '@/components/Conta';
import type { ContaAPI, ContaState } from '@/lib/store';
import { LOCAIS, LOCAL_PADRAO } from './clima';
import { validaEventos, type Eventos } from './eventos';

/** real = hora e clima do `local` (clima.ts); os outros fixam o céu. */
export type Periodo = 'real' | 'dia' | 'por-do-sol' | 'noite';
export const PERIODOS: [Periodo, string][] = [['real', 'Hora e clima reais'], ['dia', 'Sempre dia'], ['por-do-sol', 'Sempre entardecer'], ['noite', 'Sempre noite']];

/** Fim de cada punição em ms (0 = nenhuma). expulso: não entra; mudo: ninguém recebe o chat nem a voz dele. */
export type Punicao = { expulso: number; mudo: number; apelido: string };
/** Fim de uma punição permanente (31/12/9999): segue sendo uma hora em ms, como as regras do Firestore conferem. */
export const PERMANENTE = 253_402_214_400_000;

export type CidadeConfig = {
  /** Cidade aberta. Fechada, só admins entram. */
  ativa: boolean;
  /** equipe = admins e testadores; admins = só admins. */
  acesso: 'equipe' | 'admins';
  chat: boolean;
  voz: boolean;
  /** Distância (m) em que o chat e a voz chegam. */
  alcance: number;
  /** Pessoas por sala; passou disso, abre outra. */
  maxSala: number;
  periodo: Periodo;
  /** Lugar cuja hora e cujo clima a cidade segue (id em LOCAIS, clima.ts). */
  local: string;
  /** Chuva de confete. */
  festa: boolean;
  /** Recado do admin mostrado no topo da tela de todos. */
  aviso: string;
  /** Jogo com feixe de luz no estande ('' = nenhum). */
  destaque: string;
  /** Patinetes elétricos: `ativo` = nas estações; `cobrar` = pedágio de `preco` moedas da cidade, uma vez por dia (desligado = gratuito). */
  patinete: { ativo: boolean; cobrar: boolean; preco: number };
  /** Jogos sem estande na cidade (continuam no dashboard). */
  ocultos: string[];
  moderacao: Record<string, Punicao>;
  /** Salas de competição (lib/cidade/eventos.ts). */
  eventos: Eventos;
};

export const CIDADE_PADRAO: CidadeConfig = {
  ativa: true, acesso: 'equipe', chat: true, voz: true, alcance: 12, maxSala: 12, periodo: 'real', local: LOCAL_PADRAO, festa: false, aviso: '', destaque: '', patinete: { ativo: true, cobrar: false, preco: 5 }, ocultos: [], moderacao: {}, eventos: {},
};
export const LIMITES = { alcance: [6, 30], maxSala: [2, 16], preco: [1, 50] } as const;
export const CIDADE_DOC = 'plataforma/cidade';

export function validaCidade(v: unknown): CidadeConfig {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, d = CIDADE_PADRAO;
  const num = (x: unknown, [a, b]: readonly [number, number], p: number) => (Number.isFinite(Number(x)) && x != null ? Math.max(a, Math.min(b, Math.round(Number(x)))) : p);
  const pat = (o.patinete && typeof o.patinete === 'object' ? o.patinete : {}) as Record<string, unknown>;
  const moderacao: Record<string, Punicao> = {};
  if (o.moderacao && typeof o.moderacao === 'object')
    for (const [uid, x] of Object.entries(o.moderacao as Record<string, Partial<Punicao> | null>))
      if (x) moderacao[uid] = { expulso: Number(x.expulso) || 0, mudo: Number(x.mudo) || 0, apelido: String(x.apelido || '').slice(0, 24) };
  return {
    ativa: o.ativa !== false,
    acesso: o.acesso === 'admins' ? 'admins' : 'equipe',
    chat: o.chat !== false,
    voz: o.voz !== false,
    alcance: num(o.alcance, LIMITES.alcance, d.alcance),
    maxSala: num(o.maxSala, LIMITES.maxSala, d.maxSala),
    // 'entardecer' era o padrão gravado antes de a cidade seguir um lugar real: cai no 'real'.
    periodo: PERIODOS.some(p => p[0] === o.periodo) ? (o.periodo as Periodo) : d.periodo,
    local: LOCAIS.some(l => l.id === o.local) ? String(o.local) : d.local,
    festa: o.festa === true,
    aviso: typeof o.aviso === 'string' ? o.aviso.slice(0, 200) : '',
    destaque: typeof o.destaque === 'string' ? o.destaque : '',
    patinete: { ativo: pat.ativo !== false, cobrar: pat.cobrar === true, preco: num(pat.preco, LIMITES.preco, d.patinete.preco) },
    ocultos: Array.isArray(o.ocultos) ? o.ocultos.map(String) : [],
    moderacao,
    eventos: validaEventos(o.eventos),
  };
}

/** Volta à cidade: o jogo aberto por um estande fica marcado na aba e o salao.js troca o "voltar" do jogo (sessionStorage). */
export const VOLTA = 'duotri-cidade';

/** Painel admin logado neste navegador (marca de lib/plataforma.ts, 12 h). */
function previaAdmin() {
  try {
    return Number(localStorage.getItem('duotri-admin-previa')) > Date.now();
  } catch {
    return false;
  }
}

/** carregando; nao = não existe para esta pessoa; previa = entra sozinho (sem conta da equipe conectada ou sem internet);
 *  online = conta de admin ou testador conferida no servidor. */
export type Acesso = 'carregando' | 'nao' | 'previa' | 'online';

export function useAcessoCidade(): { acesso: Acesso; admin: boolean; api: ContaAPI | null; conta: ContaState | null } {
  const [api, conta] = useConta();
  const [desistiu, setDesistiu] = useState(false);
  const [previa, setPrevia] = useState(false);
  useEffect(() => {
    setPrevia(previaAdmin());
    // Sem resposta do servidor: decide com o que há no aparelho.
    const t = setTimeout(() => setDesistiu(true), 10_000);
    return () => clearTimeout(t);
  }, []);

  const teste = conta?.teste, admin = !!teste?.admin;
  let acesso: Acesso;
  if (estaLogado(conta) && teste && (admin || teste.status === 'aprovado')) acesso = 'online';
  else if (!desistiu && (!conta || conta.status === 'iniciando' || (estaLogado(conta) && !teste && conta.online))) acesso = 'carregando';
  else if (previa || (estaLogado(conta) && !teste && !!api?.testes?.ativo())) acesso = 'previa';
  else acesso = 'nao';
  if (conta?.ban) acesso = 'nao';
  return { acesso, admin: admin || previa, api, conta };
}
