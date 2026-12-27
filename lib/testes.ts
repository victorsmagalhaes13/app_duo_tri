'use client';

import { useEffect, useState } from 'react';
import { GAMES, type Game } from './games';
import { faseDe, type Plataforma } from './plataforma';
import type { Avaliacao, ContaAPI, PedidoTeste } from './store';

/** O que o testador pode avaliar agora: jogos em homologação + os já lançados com pedido aprovado pelo admin. */
export function jogosParaTestar(p: Plataforma, pedidos: PedidoTeste[] | undefined, now = Date.now()): Game[] {
  const aprovados = new Set((pedidos || []).filter(x => x.status === 'aprovado').map(x => x.jogo));
  return GAMES.filter(g => {
    const fase = faseDe(g.id, p, now);
    return fase === 'implantacao' || (fase === 'lancado' && aprovados.has(g.id) && !p.desativados.includes(g.id));
  });
}

/** As avaliações do testador logado para os jogos dados (ids separados por vírgula; vazio = não lê nada).
    Avaliação sem `liberado` = teste fechado para ele até o admin reativar. */
export function useMinhasAvaliacoes(api: ContaAPI | null, ids: string) {
  const [minhas, setMinhas] = useState<Record<string, Avaliacao | null>>({});
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const testes = api?.testes;
    if (!testes || !ids) return;
    let vivo = true;
    const ler = () =>
      Promise.all(ids.split(',').map(id => testes.avaliacao(id).then(a => [id, a] as const)))
        .then(lista => {
          if (!vivo) return;
          setMinhas(Object.fromEntries(lista));
          setErro(null);
        })
        .catch(e => vivo && setErro((e as Error).message));
    ler();
    // Voltou de um jogo (avaliou lá): lê de novo.
    const voltar = () => {
      if (document.visibilityState === 'visible') ler();
    };
    window.addEventListener('pageshow', voltar);
    document.addEventListener('visibilitychange', voltar);
    return () => {
      vivo = false;
      window.removeEventListener('pageshow', voltar);
      document.removeEventListener('visibilitychange', voltar);
    };
  }, [api, ids]);

  return { minhas, erro };
}