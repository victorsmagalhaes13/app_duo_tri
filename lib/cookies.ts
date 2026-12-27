import { useCallback, useEffect, useState } from 'react';

/* Escolha do jogador sobre os cookies de publicidade. Também lida pelo public/shared/anuncios.js, que só baixa o
   script do Google com "aceito". Fora do prefixo "salao:", então vale só neste navegador. */
const CHAVE = 'duotri-cookies';
const EVENTO = 'duotri:cookies';

export type EscolhaCookies = 'aceito' | 'recusado' | null;

function ler(): EscolhaCookies {
  try {
    const v = localStorage.getItem(CHAVE);
    return v === 'aceito' || v === 'recusado' ? v : null;
  } catch {
    return null;
  }
}

/** [escolha, escolher]; undefined = ainda não lida (antes de montar). */
export function useCookies(): [EscolhaCookies | undefined, (e: 'aceito' | 'recusado') => void] {
  const [escolha, setEscolha] = useState<EscolhaCookies | undefined>(undefined);
  useEffect(() => {
    const atualizar = () => setEscolha(ler());
    atualizar();
    window.addEventListener(EVENTO, atualizar);
    window.addEventListener('storage', atualizar);
    return () => {
      window.removeEventListener(EVENTO, atualizar);
      window.removeEventListener('storage', atualizar);
    };
  }, []);
  const escolher = useCallback((e: 'aceito' | 'recusado') => {
    const antes = ler();
    try {
      localStorage.setItem(CHAVE, e);
    } catch {
      /* sem armazenamento: continua sem anúncios */
    }
    window.dispatchEvent(new Event(EVENTO));
    // O script do Google já carregado não sai da página: recarrega sem ele.
    if (antes === 'aceito' && e === 'recusado') window.location.reload();
  }, []);
  return [escolha, escolher];
}
