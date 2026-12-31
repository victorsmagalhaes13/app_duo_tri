'use client';

import { useState } from 'react';
import { GAMES, fold } from '@/lib/games';
import { ITENS, LOJAS, type LojaId } from '@/lib/cidade/convivencia';
import { NOME_FORMATO, dataHora, formatoDoJogo, jogoDoEvento, type EstadoEvento, type Evento, type Placar } from '@/lib/cidade/eventos';
import { ZONAS } from '@/lib/cidade/lugares';
import { IMOVEIS, type ImovelId, type Imoveis } from '@/lib/cidade/moradia';
import type { Mundo } from '@/lib/cidade/mundo';
import { GameArt } from './GameArt';
import { SearchIcon } from './Icons';

/* Miolim City — apps do celular que falam da cidade: jogos, eventos e lojas. O aparelho, a tela inicial e os apps de conversa ficam em CidadeCelular.tsx. */

export function AppJogos({ mundo, destaque, onIr }: { mundo: Mundo; destaque: string; onIr: (id: string) => void }) {
  const [busca, setBusca] = useState('');
  const { estandes, ruas } = mundo.planta, q = fold(busca);
  const achados = estandes.flatMap(e => { const g = GAMES.find(x => x.id === e.jogo.id); return g && (!q || fold(g.name).includes(q)) ? [{ g, rua: e.rua }] : []; });
  const linha = ({ g }: (typeof achados)[number]) => (
    <li key={g.id}><button onClick={() => onIr(g.id)}><GameArt game={g} className="cid-app-capa" /><span><b>{g.name}</b><small>{g.players}</small></span></button></li>
  );
  const dest = !q && achados.find(x => x.g.id === destaque);
  return (
    <>
      <label className="cid-busca"><SearchIcon size={16} /><input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar jogo" aria-label="Buscar jogo na cidade" /></label>
      <p className="cid-nota">Toque em um jogo para ir até o estande dele.</p>
      {dest && <><h3>Em destaque</h3><ul className="cid-app-lista">{linha(dest)}</ul></>}
      {ruas.map(r => { const l = achados.filter(x => x.rua === r.id); return l.length > 0 && <section key={r.id}><h3>{r.nome}</h3><ul className="cid-app-lista">{l.map(linha)}</ul></section>; })}
      {!achados.length && <p>Nenhum jogo com esse nome na cidade.</p>}
    </>
  );
}

export function AppEventos({ eventos, placares, semDados, onIr, onVer }: {
  eventos: { e: Evento; estado: EstadoEvento }[]; placares: Record<string, Placar>; semDados: boolean; onIr: (id: string) => void; onVer: (id: string) => void;
}) {
  if (!eventos.length) return <p>{semDados ? 'Não foi possível carregar os eventos agora.' : 'Nenhum evento marcado. Quando a equipe criar um, ele aparece aqui.'}</p>;
  return (
    <ul className="cid-app-eventos">
      {eventos.map(({ e, estado }) => {
        const g = jogoDoEvento(e), p = placares[e.id];
        return g && (
          <li key={e.id}>
            <span className={'cid-app-sit ' + estado}>{estado === 'vivo' ? `Ao vivo até ${dataHora(e.fim)}` : estado === 'futuro' ? `Começa ${dataHora(e.inicio)}` : 'Encerrado'}</span>
            <b>{e.nome}</b>
            <small>{g.name}, {NOME_FORMATO[formatoDoJogo(e.jogo) || 'duelo'].toLowerCase()}{e.premio && `. Prêmio: ${e.premio}`}</small>
            {estado === 'vivo' && !!p?.esperando && <small>{p.esperando === 1 ? '1 pessoa esperando adversário' : `${p.esperando} pessoas esperando adversário`}</small>}
            <div className="cid-ficha-b"><button className="cid-b cheio" onClick={() => onIr(e.id)}>Ir para a sala</button><button className="cid-b" onClick={() => onVer(e.id)}>{estado === 'fim' ? 'Resultado' : 'Detalhes'}</button></div>
          </li>
        );
      })}
    </ul>
  );
}

export function AppLojas({ onIr, meus, onImovel }: { onIr: (id: LojaId) => void; meus: Imoveis; onImovel: (id: ImovelId) => void }) {
  return (
    <>
      <p className="cid-nota">As compras são feitas no balcão. Toque em um lugar para ir até lá.</p>
      {[{ id: undefined, nome: 'Convivência' }, ...ZONAS.filter(z => LOJAS.some(l => l.onde === z.id))].map(z => (
        <section key={z.nome}><h3>{z.nome}</h3>
          <ul className="cid-app-lista">
            {LOJAS.filter(l => l.onde === z.id).map(l => (
              <li key={l.id}><button onClick={() => onIr(l.id)}><i style={{ background: l.cor }} aria-hidden="true" /><span><b>{l.nome}</b><small>{l.itens.length ? l.itens.map(i => `${ITENS[i].nome} ${ITENS[i].preco}`).join(', ') : l.aba === 'cabelo' ? 'Mude o cabelo do avatar' : l.aba === 'extras' ? 'Óculos, chapéus e outros acessórios' : 'Troque o visual do avatar'}</small></span></button></li>
            ))}
          </ul>
        </section>
      ))}
      <section><h3>Bairro Miolim</h3>
        <ul className="cid-app-lista">{IMOVEIS.map(i => <li key={i.id}><button onClick={() => onImovel(i.id)}><i style={{ background: i.cor }} aria-hidden="true" /><span><b>{i.nome}</b><small>{meus[i.id] ? 'Seu imóvel' : `${i.preco} miocoins, ${i.espacos} espaços e cofre de ${i.cofre}`}</small></span></button></li>)}</ul>
      </section>
    </>
  );
}
