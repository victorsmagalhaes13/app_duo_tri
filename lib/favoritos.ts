'use client';

/* Jogos favoritos do jogador logado (até MAX_FAVORITOS), escolhidos no /perfil e mostrados no dashboard
   acima das categorias. Ficam em Salao.store 'favoritos' (lista de ids, na ordem escolhida); o conta.js
   sincroniza com a conta (o mais recente vence). */

import { useCallback, useEffect, useState } from 'react';
import { GAMES } from './games';
import { salao, storeGet, storeSet } from './store';

export const MAX_FAVORITOS = 6;
const KEY = 'favoritos';
const EVT = 'duotri:favoritos';

export function lerFavoritos(): string[] {
  const v = storeGet<unknown>(KEY, []);
  if (!Array.isArray(v)) return [];
  const ids = v.filter((id): id is string => typeof id === 'string' && GAMES.some(g => g.id === id));
  return Array.from(new Set(ids)).slice(0, MAX_FAVORITOS);
}

function gravar(ids: string[]) {
  const lista = ids.slice(0, MAX_FAVORITOS);
  // Pelo Salao.store: o conta.js marca a hora da mudança e agenda a sincronização.
  const store = salao()?.store;
  if (store) store.set(KEY, lista);
  else storeSet(KEY, lista);
  window.dispatchEvent(new CustomEvent(EVT));
}

export type Favoritos = {
  ids: string[];
  cheio: boolean;
  tem: (id: string) => boolean;
  /** Marca/desmarca; devolve false se a lista já está cheia. */
  alternar: (id: string) => boolean;
  remover: (id: string) => void;
  /** Move o favorito uma posição para a esquerda (-1) ou direita (1). */
  mover: (id: string, dir: -1 | 1) => void;
};

export function useFavoritos(): Favoritos {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    const ler = () => setIds(lerFavoritos());
    ler();
    window.addEventListener(EVT, ler);
    window.addEventListener('duotri:dados', ler); // veio da nuvem
    window.addEventListener('pageshow', ler);
    window.addEventListener('storage', ler); // outra aba
    return () => {
      window.removeEventListener(EVT, ler);
      window.removeEventListener('duotri:dados', ler);
      window.removeEventListener('pageshow', ler);
      window.removeEventListener('storage', ler);
    };
  }, []);

  const alternar = useCallback((id: string) => {
    const atual = lerFavoritos();
    if (atual.includes(id)) {
      gravar(atual.filter(x => x !== id));
      return true;
    }
    if (atual.length >= MAX_FAVORITOS) return false;
    gravar([...atual, id]);
    return true;
  }, []);

  const remover = useCallback((id: string) => gravar(lerFavoritos().filter(x => x !== id)), []);

  const mover = useCallback((id: string, dir: -1 | 1) => {
    const l = lerFavoritos();
    const i = l.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    gravar(l);
  }, []);

  return { ids, cheio: ids.length >= MAX_FAVORITOS, tem: id => ids.includes(id), alternar, remover, mover };
}
