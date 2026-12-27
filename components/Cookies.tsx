'use client';

import { useCookies } from '@/lib/cookies';

/** Aviso de cookies do dashboard: só com anúncios ligados no painel e enquanto o jogador não escolheu. */
export function AvisoCookies({ ativo }: { ativo: boolean }) {
  const [escolha, escolher] = useCookies();
  // No app nativo não há AdSense, então não há o que perguntar.
  if (!ativo || escolha !== null || (window as unknown as { Capacitor?: unknown }).Capacitor) return null;
  return (
    <section className="cookies" aria-label="Aviso de cookies">
      <p>
        Usamos cookies do Google para mostrar anúncios não personalizados, que mantêm os jogos gratuitos. Se recusar, tudo continua funcionando.{' '}
        <a href="privacidade#cookies">Saiba mais</a>
      </p>
      <div className="cookies-acoes">
        <button type="button" className="btn ghost" onClick={() => escolher('recusado')}>
          Recusar
        </button>
        <button type="button" className="btn ghost" onClick={() => escolher('aceito')}>
          Aceitar
        </button>
      </div>
    </section>
  );
}

/** Mudar a escolha a qualquer momento (página de privacidade). */
export function PreferenciaCookies() {
  const [escolha, escolher] = useCookies();
  return (
    <div className="cookies-acoes" role="group" aria-label="Cookies de publicidade">
      <button type="button" className="btn ghost" aria-pressed={escolha === 'recusado'} disabled={escolha === 'recusado'} onClick={() => escolher('recusado')}>
        {escolha === 'recusado' ? 'Recusados' : 'Recusar cookies de publicidade'}
      </button>
      <button type="button" className="btn ghost" aria-pressed={escolha === 'aceito'} disabled={escolha === 'aceito'} onClick={() => escolher('aceito')}>
        {escolha === 'aceito' ? 'Aceitos' : 'Aceitar cookies de publicidade'}
      </button>
    </div>
  );
}
