'use client';

import { useEffect, useState } from 'react';
import type { Avaliacao, ContaAPI } from './store';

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