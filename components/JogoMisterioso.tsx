'use client';

import { useEffect, useState } from 'react';
import { proximoLancamento } from '@/lib/plataforma';

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const pad2 = (n: number) => String(n).padStart(2, '0');

/** Faixa "Jogo misterioso": contagem regressiva até o próximo dia de lançamento (quinta às 10h; quinta feriado → quarta,
 *  `proximoLancamento` em lib/plataforma.ts). Não revela qual jogo vem: só a hora. Ao zerar, já passa para a semana seguinte. */
export function JogoMisterioso() {
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => {
    setAgora(Date.now());
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  // Depende do relógio do visitante: só depois de montar (o site é estático).
  if (agora === null) return null;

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
