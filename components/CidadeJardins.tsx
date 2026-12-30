'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { sfx } from '@/lib/store';
import type { Postura } from '@/lib/cidade/avatar';
import { AULA, CARTOES, CHARADAS, FOCOS, LEITURAS, RESPIRA, atividade, type AtividadeId } from '@/lib/cidade/jardins';
import { DESCANSO, MINUTOS, REPETICOES, SERIES, TREINOS, type Treino as TipoTreino } from '@/lib/cidade/lugares';
import { CloseIcon } from './Icons';

/* Miolim City — telas dos jardins de atividades (conteúdo em lib/cidade/jardins.ts) e do treino na academia (lib/cidade/lugares.ts). A tela existe enquanto a pessoa está no lugar:
   fechada, só se esconde, e a aula ou o relógio continuam. Nada aqui é guardado nem rende miocoins. */

const relogio = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function embaralha<X>(l: X[]): X[] {
  const a = [...l];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Contagem regressiva pelo relógio do aparelho: continua certa com a aba escondida. */
function useContagem(aoFim: () => void) {
  const [resta, setResta] = useState(0), [anda, setAnda] = useState(false), fim = useRef(0), acaba = useRef(aoFim);
  acaba.current = aoFim;
  useEffect(() => {
    if (!anda) return;
    const i = setInterval(() => {
      const r = Math.max(0, Math.ceil((fim.current - Date.now()) / 1000));
      setResta(r);
      if (!r) { setAnda(false); acaba.current(); }
    }, 250);
    return () => clearInterval(i);
  }, [anda]);
  const comeca = useCallback((s: number) => { fim.current = Date.now() + s * 1000; setResta(s); setAnda(true); }, []);
  const para = useCallback(() => setAnda(false), []);
  return { resta, anda, comeca, para };
}

export function PainelAtividade({ id, aberto, onPostura, onLevantar, onFechar }: { id: AtividadeId; aberto: boolean; onPostura: (p: Postura) => void; onLevantar: () => void; onFechar: () => void }) {
  const a = atividade(id), treino = TREINOS.find(t => t.id === id);
  return (
    <aside className="cid-gaveta cid-ativ" style={{ '--accent': a.cor } as CSSProperties} aria-label={a.nome} hidden={!aberto}>
      <div className="cid-gaveta-topo"><h2>{a.nome}</h2><button className="cid-b" onClick={onFechar} aria-label="Fechar"><CloseIcon size={16} /></button></div>
      {id === 'yoga' && <Yoga onPostura={onPostura} />}
      {id === 'relaxar' && <Relaxar />}
      {id === 'leitura' && <Leitura />}
      {id === 'estudo' && <Estudo />}
      {id === 'desafios' && <Desafios />}
      {treino && (treino.reps ? <Series t={treino} reps={treino.reps} /> : <Cardio t={treino} />)}
      <button className="cid-b cid-ativ-sai" onClick={onLevantar}>Levantar <kbd className="kbd">E</kbd></button>
    </aside>
  );
}

function Yoga({ onPostura }: { onPostura: (p: Postura) => void }) {
  const [i, setI] = useState(0), [fase, setFase] = useState<'antes' | 'aula' | 'fim'>('antes');
  const passo = AULA[i], ultimo = i === AULA.length - 1;
  const c = useContagem(() => { if (ultimo) { setFase('fim'); sfx('score'); } else vai(i + 1, true); });
  const vai = (n: number, anda: boolean) => {
    setI(n); onPostura(AULA[n].postura); sfx('chip');
    if (anda) c.comeca(AULA[n].s); else c.para();
  };
  if (fase === 'antes') return (
    <>
      <p>Uma aula curta, com {AULA.length} posições. Seu avatar faz cada uma, e você pode acompanhar aí do outro lado da tela.</p>
      <p className="cid-nota">Se for fazer junto, vá só até onde for confortável e pare se sentir dor.</p>
      <button className="cid-b grande cheio" onClick={() => { setFase('aula'); vai(0, true); }}>Começar a aula</button>
    </>
  );
  if (fase === 'fim') return (
    <>
      <p className="cid-ativ-fala">Aula concluída. Fique deitado o tempo que quiser.</p>
      <button className="cid-b grande cheio" onClick={() => { setFase('aula'); vai(0, true); }}>Fazer de novo</button>
    </>
  );
  return (
    <>
      <p className="cid-ativ-passo">Posição {i + 1} de {AULA.length}</p>
      <div aria-live="polite"><h3>{passo.nome}</h3><p>{passo.dica}</p></div>
      <p className="cid-ativ-tempo" role="timer">{relogio(c.anda ? c.resta : passo.s)}</p>
      <progress max={passo.s} value={c.anda ? passo.s - c.resta : 0} aria-label="Tempo nesta posição" />
      <div className="cid-ficha-b">
        <button className="cid-b" disabled={!i} onClick={() => vai(i - 1, c.anda)}>Anterior</button>
        <button className="cid-b" onClick={() => (c.anda ? c.para() : c.comeca(passo.s))}>{c.anda ? 'Ficar nesta' : 'Contar o tempo'}</button>
        <button className="cid-b cheio" onClick={() => (ultimo ? (c.para(), setFase('fim')) : vai(i + 1, c.anda))}>{ultimo ? 'Terminar' : 'Próxima'}</button>
      </div>
    </>
  );
}

/** Aparelho por tempo: esteira, bicicleta e boxe. */
function Cardio({ t }: { t: TipoTreino }) {
  const [min, setMin] = useState(MINUTOS[0]), [feito, setFeito] = useState<number | null>(null), total = min * 60;
  const c = useContagem(() => { setFeito(total); sfx('score'); });
  const rende = (s: number) => { const v = Math.round(s * t.ritmo!); return t.unidade === 'm' && v >= 1000 ? `${(v / 1000).toFixed(1).replace('.', ',')} km` : `${v} ${t.unidade}`; };
  if (c.anda) return (
    <>
      <p>{t.dica}</p>
      <p className="cid-ativ-tempo" role="timer">{relogio(c.resta)}</p>
      <progress max={total} value={total - c.resta} aria-label="Tempo de treino" />
      <p className="cid-ativ-passo">{rende(total - c.resta)}</p>
      <button className="cid-b" onClick={() => { setFeito(total - c.resta); c.para(); }}>Parar</button>
    </>
  );
  return (
    <>
      <p>{feito === null ? 'Escolha o tempo e acompanhe o ritmo do seu avatar.' : `Treino feito: ${rende(feito)} em ${relogio(feito)}. Beba água e respire.`}</p>
      <div className="cid-ativ-op" role="group" aria-label="Duração">{MINUTOS.map(m => <button key={m} className="cid-b" aria-pressed={m === min} onClick={() => { setMin(m); sfx('tick'); }}>{m} min</button>)}</div>
      <button className="cid-b grande cheio" onClick={() => { c.comeca(total); sfx('chip'); }}>{feito === null ? 'Começar' : 'Treinar de novo'}</button>
    </>
  );
}

/** Aparelho por repetições: séries com descanso entre elas. */
function Series({ t, reps }: { t: TipoTreino; reps: number }) {
  const [n, setN] = useState(REPETICOES[0]), [serie, setSerie] = useState(0), [fase, setFase] = useState<'antes' | 'serie' | 'descanso' | 'fim'>('antes');
  const c = useContagem(() => {
    if (fase === 'descanso') return comeca(serie + 1);
    sfx('score');
    if (serie >= SERIES) setFase('fim'); else { setFase('descanso'); c.comeca(DESCANSO); }
  });
  const comeca = (s: number) => { setSerie(s); setFase('serie'); c.comeca(n * reps); sfx('chip'); };
  if (fase === 'serie') return (
    <>
      <p>{t.dica}</p>
      <p className="cid-ativ-passo">Série {serie} de {SERIES}</p>
      <p className="cid-ativ-tempo" role="timer">{Math.min(n, Math.floor((n * reps - c.resta) / reps))} / {n}</p>
      <progress max={n * reps} value={n * reps - c.resta} aria-label="Repetições desta série" />
      <button className="cid-b" onClick={() => { c.para(); setFase('antes'); }}>Parar</button>
    </>
  );
  if (fase === 'descanso') return (
    <>
      <p className="cid-ativ-passo">Descanso antes da série {serie + 1} de {SERIES}</p>
      <p className="cid-ativ-tempo" role="timer">{relogio(c.resta)}</p>
      <button className="cid-b cheio" onClick={() => comeca(serie + 1)}>Começar agora</button>
    </>
  );
  return (
    <>
      <p>{fase === 'fim' ? `Treino completo: ${SERIES} séries de ${n}.` : `São ${SERIES} séries, com ${DESCANSO} segundos de descanso entre elas.`}</p>
      <div className="cid-ativ-op" role="group" aria-label="Repetições por série">{REPETICOES.map(r => <button key={r} className="cid-b" aria-pressed={r === n} onClick={() => { setN(r); sfx('tick'); }}>{r}</button>)}</div>
      <button className="cid-b grande cheio" onClick={() => comeca(1)}>{fase === 'fim' ? 'Treinar de novo' : 'Começar'}</button>
    </>
  );
}

const CICLO = RESPIRA.reduce((s, r) => s + r.s, 0);
function Relaxar() {
  const [min, setMin] = useState(1), [fim, setFim] = useState(false), total = min * 60;
  const c = useContagem(() => { setFim(true); sfx('score'); });
  let t = (total - c.resta) % CICLO, k = 0;
  while (t >= RESPIRA[k].s) t -= RESPIRA[k++].s;
  const fase = RESPIRA[k];
  return (
    <>
      <div className={'cid-respira' + (c.anda && fase.cheio ? ' cheio' : '')} style={{ '--s': `${c.anda ? fase.s : 1}s` } as CSSProperties}>
        <i aria-hidden="true" />
        <p aria-live="polite">{c.anda ? fase.nome : fim ? 'Pronto' : 'Respire'}</p>
      </div>
      {c.anda ? (
        <><p className="cid-ativ-passo">Faltam {relogio(c.resta)}</p><button className="cid-b" onClick={c.para}>Parar</button></>
      ) : (
        <>
          <p>{fim ? 'Continue deitado e aproveite o céu da cidade.' : `Acompanhe o círculo: ${RESPIRA.map(r => `${r.nome.toLowerCase()} por ${r.s} segundos`).join(', ')}.`}</p>
          <div className="cid-ativ-op" role="group" aria-label="Duração">{[1, 3, 5].map(m => <button key={m} className="cid-b" aria-pressed={m === min} onClick={() => { setMin(m); sfx('tick'); }}>{m} min</button>)}</div>
          <button className="cid-b grande cheio" onClick={() => { setFim(false); c.comeca(total); sfx('chip'); }}>{fim ? 'Respirar de novo' : 'Começar'}</button>
        </>
      )}
    </>
  );
}

function Leitura() {
  const [id, setId] = useState<string | null>(null), [p, setP] = useState(0), l = LEITURAS.find(x => x.id === id);
  const vira = (n: number) => { setP(n); sfx('card'); };
  if (!l) return (
    <>
      <p>Pegue um livro da estante.</p>
      <ul className="cid-app-lista">{LEITURAS.map((x, i) => <li key={x.id}><button onClick={() => { setId(x.id); vira(0); }}><i style={{ background: ['#ff7f8e', '#5ad2e6', '#e9b75f', '#6fdc8c'][i % 4] }} aria-hidden="true" /><span><b>{x.titulo}</b><small>{x.origem}</small></span></button></li>)}</ul>
    </>
  );
  const ultima = p === l.paginas.length - 1;
  return (
    <>
      <article className="cid-livro" key={p}><h3>{l.titulo}</h3>{l.paginas[p].split('\n\n').map((t, i) => <p key={i}>{t}</p>)}</article>
      <p className="cid-ativ-passo">Página {p + 1} de {l.paginas.length}</p>
      <div className="cid-ficha-b">
        <button className="cid-b" onClick={() => (p ? vira(p - 1) : setId(null))}>{p ? 'Voltar' : 'Estante'}</button>
        <button className="cid-b cheio" onClick={() => (ultima ? (setId(null), sfx('card')) : vira(p + 1))}>{ultima ? 'Guardar o livro' : 'Virar a página'}</button>
      </div>
    </>
  );
}

function Abas<X extends string>({ l, v, onMuda }: { l: [X, string][]; v: X; onMuda: (x: X) => void }) {
  return <div className="cid-abas" role="tablist">{l.map(([x, nome]) => <button key={x} role="tab" aria-selected={x === v} onClick={() => { onMuda(x); sfx('tick'); }}>{nome}</button>)}</div>;
}

function Estudo() {
  const [aba, setAba] = useState<'cartoes' | 'foco'>('cartoes'), [min, setMin] = useState(FOCOS[1]), [fim, setFim] = useState(false);
  const c = useContagem(() => { setFim(true); sfx('score'); });
  return (
    <>
      <Abas<'cartoes' | 'foco'> l={[['cartoes', 'Cartões'], ['foco', c.anda ? `Foco ${relogio(c.resta)}` : 'Foco']]} v={aba} onMuda={setAba} />
      <div hidden={aba !== 'cartoes'} className="cid-ativ-parte"><Cartoes /></div>
      <div hidden={aba !== 'foco'} className="cid-ativ-parte">
        {c.anda ? (
          <><p className="cid-ativ-tempo" role="timer">{relogio(c.resta)}</p><p>Bom estudo. Pode fechar esta tela: o relógio continua. Se você levantar, ele para.</p><button className="cid-b" onClick={c.para}>Parar</button></>
        ) : (
          <>
            <p>{fim ? 'Tempo cumprido. Descanse um pouco antes da próxima.' : 'Estude o que precisar, aí do seu lado. O jardim marca o tempo.'}</p>
            <div className="cid-ativ-op" role="group" aria-label="Duração">{FOCOS.map(m => <button key={m} className="cid-b" aria-pressed={m === min} onClick={() => { setMin(m); sfx('tick'); }}>{m} min</button>)}</div>
            <button className="cid-b grande cheio" onClick={() => { setFim(false); c.comeca(min * 60); sfx('chip'); }}>Começar</button>
          </>
        )}
      </div>
    </>
  );
}
function Cartoes() {
  const [id, setId] = useState<string | null>(null), [pilha, setPilha] = useState<[string, string][]>([]), [ve, setVe] = useState(false);
  const abre = (x: (typeof CARTOES)[number]) => { setId(x.id); setPilha(embaralha(x.itens)); setVe(false); sfx('card'); };
  const assunto = CARTOES.find(x => x.id === id);
  if (!assunto) return <><p>Escolha um assunto. Leia a pergunta, pense e veja a resposta.</p><div className="cid-ativ-grade">{CARTOES.map(x => <button key={x.id} className="cid-b" onClick={() => abre(x)}>{x.nome}</button>)}</div></>;
  if (!pilha.length) return <><p className="cid-ativ-fala">Você passou por todos os cartões de {assunto.nome}.</p><div className="cid-ficha-b"><button className="cid-b" onClick={() => setId(null)}>Outro assunto</button><button className="cid-b cheio" onClick={() => abre(assunto)}>De novo</button></div></>;
  // "Rever" devolve o cartão para o fim da pilha.
  const passa = (rever: boolean) => { setPilha(l => (rever ? [...l.slice(1), l[0]] : l.slice(1))); setVe(false); sfx('card'); };
  return (
    <>
      <p className="cid-ativ-passo">{assunto.nome}: {pilha.length === 1 ? 'último cartão' : `faltam ${pilha.length} cartões`}</p>
      <div className="cid-cartao" aria-live="polite"><b>{pilha[0][0]}</b>{ve && <p>{pilha[0][1]}</p>}</div>
      {ve ? <div className="cid-ficha-b"><button className="cid-b" onClick={() => passa(true)}>Rever depois</button><button className="cid-b cheio" onClick={() => passa(false)}>Já sei</button></div>
        : <div className="cid-ficha-b"><button className="cid-b" onClick={() => setId(null)}>Assuntos</button><button className="cid-b cheio" onClick={() => { setVe(true); sfx('flip'); }}>Ver resposta</button></div>}
    </>
  );
}

function Desafios() {
  const [aba, setAba] = useState<'charada' | 'sequencia' | 'conta'>('charada');
  return (
    <>
      <Abas<'charada' | 'sequencia' | 'conta'> l={[['charada', 'Charada'], ['sequencia', 'Sequência'], ['conta', 'Conta']]} v={aba} onMuda={setAba} />
      <div className="cid-ativ-parte">{aba === 'charada' ? <Charada /> : aba === 'sequencia' ? <Sequencia /> : <Conta />}</div>
      <p className="cid-nota">Só pela diversão: os desafios não rendem miocoins.</p>
    </>
  );
}

function Opcoes({ l, certa, escolha, onEscolhe }: { l: string[]; certa: string; escolha: string | null; onEscolhe: (o: string) => void }) {
  return <div className="cid-ativ-resp">{l.map(o => <button key={o} className={'cid-b' + (escolha !== null && o === certa ? ' certa' : escolha === o ? ' errada' : '')} disabled={escolha !== null} onClick={() => { onEscolhe(o); sfx(o === certa ? 'score' : 'error'); }}>{o}</button>)}</div>;
}
function Charada() {
  const [fila, setFila] = useState(() => embaralha(CHARADAS)), [ops, setOps] = useState(() => embaralha([...fila[0].o])), [escolha, setEscolha] = useState<string | null>(null), c = fila[0];
  const outra = () => { const n = [...fila.slice(1), fila[0]]; setFila(n); setOps(embaralha([...n[0].o])); setEscolha(null); sfx('card'); };
  return (
    <>
      <h3>{c.p}</h3>
      <Opcoes l={ops} certa={c.o[0]} escolha={escolha} onEscolhe={setEscolha} />
      {escolha !== null && <p role="status"><b>{escolha === c.o[0] ? 'Isso mesmo.' : `Era: ${c.o[0]}.`}</b> {c.r}</p>}
      <button className="cid-b" onClick={outra}>{escolha === null ? 'Pular' : 'Outra charada'}</button>
    </>
  );
}

const novaConta = (n: number) => {
  const r = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1)), m = 10 + Math.min(8, n) * 6, tipo = r(0, 2);
  const [x, y] = tipo === 2 ? [r(3, 6 + Math.min(6, n)), r(3, 9)] : [r(m / 2, m), r(4, m / 2)], v = tipo === 0 ? x + y : tipo === 1 ? x - y : x * y;
  const erros = embaralha([v + 1, v - 1, v + 10, v + 2, v - 2].filter(e => e >= 0 && e !== v)).slice(0, 2);
  return { p: `${x} ${['+', '−', '×'][tipo]} ${y}`, v: String(v), l: embaralha([v, ...erros].map(String)) };
};
function Conta() {
  const [n, setN] = useState(0), [c, setC] = useState(() => novaConta(0)), [escolha, setEscolha] = useState<string | null>(null);
  const segue = () => { const k = escolha === c.v ? n + 1 : 0; setN(k); setC(novaConta(k)); setEscolha(null); };
  return (
    <>
      <p className="cid-ativ-passo">{n ? `${n} ${n === 1 ? 'acerto seguido' : 'acertos seguidos'}` : 'Quantas você acerta seguidas, de cabeça?'}</p>
      <p className="cid-ativ-tempo">{c.p}</p>
      <Opcoes l={c.l} certa={c.v} escolha={escolha} onEscolhe={setEscolha} />
      {escolha !== null && <button className="cid-b cheio" onClick={segue}>{escolha === c.v ? 'Próxima conta' : 'Recomeçar'}</button>}
    </>
  );
}

const CORES_SEQ = [['#ff7f8e', 'Rosa'], ['#5ad2e6', 'Azul'], ['#e9b75f', 'Amarelo'], ['#6fdc8c', 'Verde']];
function Sequencia() {
  const [seq, setSeq] = useState<number[]>([]), [acesa, setAcesa] = useState(-1), [mostra, setMostra] = useState(false), [feitas, setFeitas] = useState(0), [fim, setFim] = useState(false);
  // Mostra a sequência inteira a cada vez que ela cresce.
  useEffect(() => {
    if (!seq.length) return;
    const passo = Math.max(330, 620 - seq.length * 25), ts: ReturnType<typeof setTimeout>[] = [];
    setMostra(true);
    seq.forEach((c, i) => { ts.push(setTimeout(() => { setAcesa(c); sfx('chip'); }, 650 + i * passo), setTimeout(() => setAcesa(-1), 650 + i * passo + passo * 0.66)); });
    ts.push(setTimeout(() => setMostra(false), 650 + seq.length * passo));
    return () => { ts.forEach(clearTimeout); setAcesa(-1); };
  }, [seq]);
  const cresce = (l: number[]) => { setFeitas(0); setFim(false); setSeq([...l, Math.floor(Math.random() * 4)]); };
  const toca = (c: number) => {
    if (c !== seq[feitas]) { setFim(true); sfx('error'); return; }
    sfx('tick');
    if (feitas + 1 === seq.length) { sfx('score'); cresce(seq); } else setFeitas(feitas + 1);
  };
  const joga = seq.length > 0 && !fim;
  return (
    <>
      <p role="status">{!seq.length ? 'Veja a ordem em que as cores acendem e repita. A cada acerto, entra mais uma.' : fim ? `Você repetiu ${seq.length - 1} ${seq.length === 2 ? 'cor' : 'cores'}.` : mostra ? 'Observe…' : `Sua vez: ${feitas} de ${seq.length}`}</p>
      <div className="cid-seq">{CORES_SEQ.map(([cor, nome], i) => <button key={nome} aria-label={nome} className={acesa === i ? 'on' : ''} style={{ '--c': cor } as CSSProperties} disabled={!joga || mostra} onClick={() => toca(i)} />)}</div>
      {!joga && <button className="cid-b grande cheio" onClick={() => cresce([])}>{fim ? 'Tentar de novo' : 'Começar'}</button>}
    </>
  );
}
