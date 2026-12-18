'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { addedTime, byNewest, CATEGORIES } from '@/lib/games';
import { jogosNoSite, proximoLancamento, type Plataforma } from '@/lib/plataforma';
import { DemoJogo } from './DemoJogo';
import { ArrowIcon, SparkIcon } from './Icons';

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const pad2 = (n: number) => String(n).padStart(2, '0');
/** Por quanto tempo o jogo recém-lançado ocupa o lugar da contagem. */
const REVELADO_MS = 24 * 3_600_000;

/** Faixa "Jogo misterioso": contagem regressiva até o próximo dia de lançamento (quinta às 10h; quinta feriado → quarta,
 *  `proximoLancamento` em lib/plataforma.ts), sem revelar qual jogo vem. Nas 24h depois de um lançamento, o lugar mostra
 *  o jogo lançado, com a IA jogando ele numa telinha (`DemoJogo`, jogos com `demo: true`); passado isso, ele fica só em
 *  "Em destaque" e a contagem volta, já para a semana seguinte. */
export function JogoMisterioso({ plataforma }: { plataforma: Plataforma }) {
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => {
    setAgora(Date.now());
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Jogo lançado há menos de 24h (o mais recente). Recalcula por minuto (e na virada da hora de lançamento, pelo segundo).
  const minuto = agora === null ? null : Math.floor(agora / 60_000);
  const lancado = useMemo(() => {
    if (agora === null) return null;
    const t = agora;
    const recentes = jogosNoSite(plataforma, t).filter(g => {
      const d = addedTime(g, plataforma.lancamentos);
      return d > 0 && d <= t && t - d < REVELADO_MS;
    });
    return byNewest(recentes, plataforma.lancamentos)[0] ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plataforma, minuto, agora !== null && proximoLancamento(agora).data]);

  // Depende do relógio do visitante: só depois de montar (o site é estático).
  if (agora === null) return null;

  if (lancado) {
    const cat = CATEGORIES.find(c => c.id === lancado.cat);
    const h = Math.floor((agora - addedTime(lancado, plataforma.lancamentos)) / 3_600_000);
    return (
      <a
        className="misterio revelado"
        href={lancado.href}
        aria-label={`Lançado: ${lancado.name}. Jogar agora`}
        style={{ '--accent': lancado.accent } as CSSProperties}
      >
        <DemoJogo game={lancado} />
        <div className="misterio-texto">
          <span className="misterio-selo">
            <SparkIcon size={12} /> Mistério revelado · lançado {h < 1 ? 'agora há pouco' : `há ${h} ${h === 1 ? 'hora' : 'horas'}`}
          </span>
          <h2>{lancado.name}</h2>
          <p>{cat ? `${cat.name} · ` : ''}{lancado.desc}</p>
        </div>
        <span className="misterio-jogar">
          Jogar agora <ArrowIcon size={15} />
        </span>
      </a>
    );
  }

  const { data, feriado } = proximoLancamento(agora);
  const alvo = new Date(data);
  const falta = Math.max(0, alvo.getTime() - agora);
  const s = Math.floor(falta / 1000);
  const partes: [number, string][] = [
    [Math.floor(s / 86400), 'dias'],
    [Math.floor((s % 86400) / 3600), 'horas'],
    [Math.floor((s % 3600) / 60), 'min'],
    [s % 60, 'seg'],
  ];
  const quando = `${DIAS[alvo.getDay()]}, ${pad2(alvo.getDate())}/${pad2(alvo.getMonth() + 1)} às ${pad2(alvo.getHours())}h`;

  return (
    <section className="misterio" aria-labelledby="misterio-titulo">
      <div className="misterio-carta" aria-hidden>
        <span>?</span>
      </div>
      <div className="misterio-texto">
        <span className="misterio-selo">Em breve</span>
        <h2 id="misterio-titulo">Jogo misterioso</h2>
        <p>
          Um jogo novo chega {quando}
          {feriado && <> (antecipado por causa do feriado de {feriado})</>}. Qual será?
        </p>
      </div>
      <div className="misterio-relogio" role="timer" aria-label={`Faltam ${partes.map(([n, u]) => `${n} ${u}`).join(', ')}`}>
        {partes.map(([n, u]) => (
          <span key={u} className="misterio-unid">
            <b>{pad2(n)}</b>
            <small>{u}</small>
          </span>
        ))}
      </div>
    </section>
  );
}
