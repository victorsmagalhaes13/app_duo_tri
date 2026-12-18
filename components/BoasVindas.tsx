'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Game } from '@/lib/games';
import { sfx } from '@/lib/store';
import { GameArt } from './GameArt';
import { ArrowIcon, CloseIcon, SparkIcon } from './Icons';

/** Dia em que o aviso foi mostrado. Fora do prefixo "salao:", então não sobe para a nuvem. */
const CHAVE = 'duotri-boasvindas';
/** Segundos até o aviso fechar sozinho. */
const FECHA_EM = 10;

function hoje(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/**
 * Aviso de boas-vindas ao entrar no dashboard: jogos gratuitos + convite a voltar para ver as novidades.
 * Aparece no máximo uma vez por dia neste navegador.
 */
export function BoasVindas({ novidades, total, pronto }: { novidades: Game[]; total: number; pronto: boolean }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    if (!pronto) return;
    let visto: string | null = null;
    try {
      visto = localStorage.getItem(CHAVE);
    } catch {
      /* armazenamento indisponível: mostra mesmo assim */
    }
    if (visto === hoje()) return;
    try {
      localStorage.setItem(CHAVE, hoje());
    } catch {
      /* aba privada etc. */
    }
    setAberto(true);
    dlg.current?.showModal();
  }, [pronto]);

  const fechar = () => dlg.current?.close();

  // Fecha sozinho depois de FECHA_EM segundos, se o jogador não apertar "Começar a jogar".
  const [resta, setResta] = useState(FECHA_EM);
  useEffect(() => {
    if (!aberto) return;
    setResta(FECHA_EM);
    const t = window.setInterval(() => {
      setResta(s => {
        if (s <= 1) {
          window.clearInterval(t);
          dlg.current?.close();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [aberto]);

  const verNovidade = (g: Game) => {
    sfx('tick');
    window.location.href = g.href;
  };

  const lista = novidades.slice(0, 3);

  return (
    <dialog
      ref={dlg}
      className="conta boas-vindas"
      onClose={() => setAberto(false)}
      onClick={e => {
        if (e.target === dlg.current) fechar();
      }}
      aria-labelledby="bv-titulo"
    >
      {aberto && (
        <div className="conta-body">
          <div className="conta-head">
            <span className="bv-selo">100% grátis</span>
            <button className="icon-x" onClick={fechar} aria-label="Fechar">
              <CloseIcon size={16} />
            </button>
          </div>

          <div className="bv-copy">
            <h2 id="bv-titulo">Bem-vindo ao Miolim!</h2>
            <p>
              Todos os {total} jogos são <b>gratuitos</b>: sem cadastro obrigatório, sem instalar nada e sem pagar. É só escolher e jogar.
            </p>
            <p className="bv-novo">
              <SparkIcon size={15} /> Toda semana chegam jogos novos. Volte sempre para conferir as novidades!
            </p>
          </div>

          {lista.length > 0 && (
            <div className="conta-sec">
              <h3>Novidades da semana</h3>
              <div className="bv-lista">
                {lista.map(g => (
                  <button key={g.id} className="bv-jogo" onClick={() => verNovidade(g)} style={{ '--accent': g.accent } as CSSProperties}>
                    <GameArt game={g} className="bv-art" />
                    <span>
                      <strong>{g.name}</strong>
                      <small>{g.tag}</small>
                    </span>
                    <ArrowIcon size={15} />
                  </button>
                ))}
              </div>
            </div>
          )}

          <button className="btn primary wide" onClick={fechar} autoFocus>
            Começar a jogar <span aria-hidden="true">({resta}s)</span>
          </button>        </div>
      )}
    </dialog>
  );
}
