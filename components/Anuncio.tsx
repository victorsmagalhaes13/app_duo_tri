'use client';

import { useEffect, useRef, useState } from 'react';
import { useCookies } from '@/lib/cookies';
import { anunciosConfig, type Anuncios, type AnunciosConfig } from '@/lib/plataforma';

/* Faixa de anúncio do AdSense no dashboard. Só aparece com anúncios e banners ligados no /painel_admin e o
   ID do bloco (anuncios.banner) em public/shared/config.js. O script do Google é carregado pelo
   public/shared/anuncios.js; aqui só fica o <ins> do bloco. Sem anúncio para mostrar, a faixa some. */
export function Anuncio({ anuncios, posicao }: { anuncios: Anuncios; posicao: string }) {
  const [cfg, setCfg] = useState<AnunciosConfig | null>(null);
  const [cookies] = useCookies();
  const ins = useRef<HTMLModElement>(null);
  const enviado = useRef(false);

  useEffect(() => {
    // dentro do app nativo (Capacitor) o AdSense não pode rodar
    if ((window as unknown as { Capacitor?: unknown }).Capacitor || !anuncios.ativo) return;
    // o config.js chega depois (carregado pelo salao.js): tenta por alguns segundos
    let n = 0;
    const tenta = () => {
      const c = anunciosConfig();
      if (c) setCfg(c);
      else if (++n < 40) id = window.setTimeout(tenta, 150);
    };
    let id = window.setTimeout(tenta, 0);
    return () => window.clearTimeout(id);
  }, [anuncios.ativo]);

  const mostra = !!cfg?.banner && anuncios.ativo && anuncios.banners && cookies === 'aceito';

  useEffect(() => {
    if (!mostra || enviado.current || !ins.current) return;
    enviado.current = true;
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      (w.adsbygoogle = w.adsbygoogle || []).push({});
    } catch {
      /* bloqueador de anúncios */
    }
  }, [mostra]);

  if (!mostra || !cfg) return null;
  const teste = cfg.teste || /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
  return (
    <aside className="anuncio" aria-label="Publicidade" data-posicao={posicao}>
      <span className="anuncio-rotulo">Publicidade</span>
      <ins
        ref={ins}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={cfg.adsense}
        data-ad-slot={cfg.banner}
        data-ad-format="auto"
        data-full-width-responsive="true"
        {...(teste ? { 'data-adtest': 'on' } : {})}
      />
    </aside>
  );
}
