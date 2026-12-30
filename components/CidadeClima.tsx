'use client';

import { useEffect, useMemo, useState } from 'react';
import { RENOVA_CLIMA, TEMPOS, ceuDe, climaEm, climaGuardado, diaEm, horaEm, lerClima, localDe, nascerEPor, sol, turno, type Ceu, type HoraClima, type Local, type Tempo } from '@/lib/cidade/clima';
import type { Periodo } from '@/lib/cidade/config';
import { CloseIcon } from './Icons';

/* Miolim City — hora e clima do lugar que a cidade segue, na tela: relógio do topo, painel e app Clima do celular. Contas e leitura em lib/cidade/clima.ts. */

const TENTA_MS = 5 * 60_000;

export type Clima = { /** Minuto de agora (ms). */ t: number; atual: HoraClima | null; horas: HoraClima[]; ceu: Ceu; periodo: Periodo; local: Local };

/** Hora e clima de agora. `agora` = relógio do servidor; muda a cada minuto. */
export function useClima(agora: () => number, periodo: Periodo, localId: string, pronto: boolean): Clima {
  const local = localDe(localId);
  const [t, setT] = useState(() => Math.floor(agora() / 60_000) * 60_000);
  const [lida, setLida] = useState(() => climaGuardado(local));
  useEffect(() => {
    const i = setInterval(() => setT(Math.floor(agora() / 60_000) * 60_000), 1000);
    return () => clearInterval(i);
  }, [agora]);
  useEffect(() => {
    if (!pronto) return; // o controle do admin ainda não chegou: o lugar pode ser outro
    let vivo = true, i = 0;
    setLida(climaGuardado(local));
    const volta = async () => {
      let ms = (climaGuardado(local)?.lido || 0) + RENOVA_CLIMA - Date.now();
      // Aba escondida não consulta; confere de novo daqui a pouco.
      if (ms <= 0 || ms > RENOVA_CLIMA) {
        ms = TENTA_MS;
        if (!document.hidden) try { const c = await lerClima(local); if (vivo) setLida(c); ms = RENOVA_CLIMA; } catch { /* sem internet ou fonte fora do ar: vale a previsão guardada */ }
      }
      if (vivo) i = window.setTimeout(volta, ms + Math.random() * 30_000);
    };
    volta();
    return () => { vivo = false; clearTimeout(i); };
  }, [local, pronto]);
  // Trocou de lugar: a previsão do anterior não vale enquanto a nova não chega.
  return useMemo(() => { const horas = lida?.local === local.id ? lida.horas : [], atual = climaEm(horas, t); return { t, atual, horas, periodo, local, ceu: ceuDe(local, periodo, t, atual) }; }, [t, lida, periodo, local]);
}

/** Barulho da chuva enquanto chove na cidade e o som está ligado. */
export function useSomDaChuva(chuva: number, ligado: boolean) {
  useEffect(() => {
    if (!chuva || !ligado) return;
    const audio = () => (window as unknown as { Salao?: { audio?: () => AudioContext | null } }).Salao?.audio?.() || null;
    let para: (() => void) | null = null;
    // O navegador só libera o som depois do primeiro toque ou tecla.
    const tenta = () => {
      const c = audio();
      if (para || !c || c.state !== 'running') return;
      const buf = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = buf.getChannelData(0);
      for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = buf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 1100 + chuva * 900;
      g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(0.02 + chuva * 0.045, c.currentTime + 3);
      s.connect(f).connect(g).connect(c.destination); s.start();
      para = () => { s.stop(); g.disconnect(); };
    };
    tenta();
    const i = setInterval(tenta, 1000);
    return () => { clearInterval(i); para?.(); };
  }, [chuva, ligado]);
}

const NUVEM = 'M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 11.1 3.5 3.5 0 0 0 7 18z', ALTA = 'M7 14h10a3.6 3.6 0 0 0 .6-7.15A5.6 5.6 0 0 0 6.6 7.7 3.2 3.2 0 0 0 7 14z';
const SOL = 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4', LUA = 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.500 10.500z';
const DESENHO: Record<Exclude<Tempo, 'limpo' | 'poucas'>, string> = {
  parcial: NUVEM, nublado: NUVEM, neblina: ALTA + 'M4 18h16M7 21.500h10', garoa: ALTA + 'M9 18v1.500M15 18v1.500', chuva: ALTA + 'M8 17.500l-1 3.500M12.500 17.500l-1 3.500M17 17.500l-1 3.500', chuvaForte: ALTA + 'M8 17.500l-1.500 4.500M12.500 17.500l-1.500 4.500M17 17.500l-1.500 4.500', temporal: ALTA + 'M12.500 15.500l-2.500 3.500h4l-2.500 3.500',
};
function Icone({ tempo, l, t, size = 18 }: { tempo: Tempo; l: Local; t: number; size?: number }) {
  const d = tempo === 'limpo' || tempo === 'poucas' ? (sol(l, t).altura > -0.8 ? SOL : LUA) : DESENHO[tempo];
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
}

const graus = (h: HoraClima) => Math.round(h.temp) + '°';
/** "27°, Poucas nuvens" ('' = sem previsão). */
export const resumoClima = (c: Clima) => (c.atual ? `${graus(c.atual)}, ${TEMPOS[c.atual.tempo].nome}` : '');

export function BotaoClima({ c, aberto, onAbrir }: { c: Clima; aberto: boolean; onAbrir: () => void }) {
  const r = resumoClima(c);
  return (
    <button className="cid-b cid-clima" onClick={onAbrir} aria-expanded={aberto} title={`Hora e clima de ${c.local.nome}`} aria-label={`Hora e clima de ${c.local.nome}: ${horaEm(c.local, c.t)}${r && ', ' + r}`}>
      <Icone tempo={c.atual?.tempo || 'limpo'} l={c.local} t={c.t} /><b>{horaEm(c.local, c.t)}</b>{c.atual && <span>{graus(c.atual)}</span>}
    </button>
  );
}

export function PainelClima({ c, onFechar }: { c: Clima; onFechar: () => void }) {
  return (
    <aside className="cid-gaveta" aria-label="Hora e clima">
      <div className="cid-gaveta-topo"><h2>Hora e clima</h2><button className="cid-b" onClick={onFechar} aria-label="Fechar"><CloseIcon size={16} /></button></div>
      <CorpoClima c={c} />
    </aside>
  );
}

/** Conteúdo do painel e do app Clima. */
export function CorpoClima({ c }: { c: Clima }) {
  const { t, atual, horas, local: l } = c, { nascer, por } = nascerEPor(l, t), dia = diaEm(l, t), depois = horas.filter(h => h.em > t).slice(0, 5);
  return (
    <div className="cid-ceu">
      <p className="cid-ceu-hora"><time>{horaEm(l, t)}</time><span><b>{turno(l, t)}</b>{dia[0].toUpperCase() + dia.slice(1)}</span></p>
      {atual ? (
        <p className="cid-ceu-agora"><Icone tempo={atual.tempo} l={l} t={t} size={38} /><b>{graus(atual)}</b><span>{TEMPOS[atual.tempo].nome}</span></p>
      ) : <p>O clima não carregou. A hora e o sol continuam certos; tentamos de novo em alguns minutos.</p>}
      <dl>
        {atual && <><div><dt>Umidade</dt><dd>{Math.round(atual.umidade)}%</dd></div><div><dt>Vento</dt><dd>{Math.round(atual.vento)} km/h</dd></div></>}
        <div><dt>Nascer do sol</dt><dd>{horaEm(l, nascer)}</dd></div><div><dt>Pôr do sol</dt><dd>{horaEm(l, por)}</dd></div>
      </dl>
      {atual && depois.length > 0 && <><h3>Próximas horas</h3><ul>{depois.map(h => <li key={h.em} title={TEMPOS[h.tempo].nome}><small>{horaEm(l, h.em)}</small><Icone tempo={h.tempo} l={l} t={h.em} size={22} /><span className="cid-so-leitor">{TEMPOS[h.tempo].nome}</span><b>{graus(h)}</b></li>)}</ul></>}
      {c.periodo !== 'real' && <p>A equipe fixou o céu da cidade, então ele não acompanha esta hora agora.</p>}
      <p className="cid-nota">Hora e clima de {l.nome}, {l.pais}. Previsão do <a href="https://www.met.no/en" target="_blank" rel="noopener noreferrer">MET Norway</a> (<a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>).</p>
    </div>
  );
}
