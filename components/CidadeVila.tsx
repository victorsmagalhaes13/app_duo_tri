'use client';

import type { CSSProperties } from 'react';
import { ITENS, JOGOS_DIA, LOJAS, MOEDAS_DIA, MOEDAS_JOGO, MORDIDAS, fmtMoedas, type Carteira, type ItemId, type LojaId } from '@/lib/cidade/convivencia';
import type { Acao } from '@/lib/cidade/mundo';
import { CloseIcon } from './Icons';

/* Miolim City — telas da convivência: barra do que dá para fazer aqui, cardápio das lojas e lanchonetes e a carteira de moedas. */

export const Moeda = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#e9b75f" /><circle cx="10" cy="10" r="6.4" fill="none" stroke="#8a5f18" strokeWidth="1.6" /><path d="M10 6.6 13 12H7z" fill="#8a5f18" /></svg>
);
const nomeLoja = (id: LojaId) => LOJAS.find(l => l.id === id)!;
export const custo = (n: number) => (n ? fmtMoedas(n) : 'gratuito');

export function BarraAcao({ acao, sentado, patinete, carteira, preco, onAgir, onPatinete, onUsar, onLargar }: {
  acao: Acao | null; sentado: boolean; patinete: boolean; carteira: Carteira; preco: number; onAgir: () => void; onPatinete: () => void; onUsar: () => void; onLargar: () => void;
}) {
  const item = carteira.mao && ITENS[carteira.mao];
  if (!acao && !sentado && !patinete && !item) return null;
  return (
    <section className="cid-acao" aria-label="O que dá para fazer aqui">
      {sentado && <button className="cid-b cheio" onClick={onAgir}>Levantar <kbd className="kbd">E</kbd></button>}
      {acao?.tipo === 'sentar' && (acao.ocupado ? <span className="cid-acao-txt">Lugar ocupado</span> : <button className="cid-b cheio" onClick={onAgir}>Sentar <kbd className="kbd">E</kbd></button>)}
      {acao?.tipo === 'loja' && <button className="cid-b cheio" onClick={onAgir}>{nomeLoja(acao.loja).itens.length ? 'Comprar' : 'Trocar o visual'}: {nomeLoja(acao.loja).nome} <kbd className="kbd">E</kbd></button>}
      {acao?.tipo === 'estacao' && <button className="cid-b cheio" onClick={onAgir}>Pegar patinete: {custo(preco)} <kbd className="kbd">E</kbd></button>}
      {patinete && <button className="cid-b" onClick={onPatinete}>Descer do patinete <kbd className="kbd">F</kbd></button>}
      {item?.come && <button className="cid-b" onClick={onUsar}>{item.come}: {item.nome} <kbd className="kbd">Q</kbd></button>}
      {item && <button className="cid-b" onClick={onLargar}>{item.come ? 'Jogar fora' : `Guardar: ${item.nome}`}</button>}
    </section>
  );
}

export function PainelLoja({ id, carteira, onComprar, onFechar }: { id: LojaId; carteira: Carteira; onComprar: (i: ItemId) => void; onFechar: () => void }) {
  const l = nomeLoja(id);
  return (
    <aside className="cid-gaveta cid-loja" style={{ '--accent': l.cor } as CSSProperties} aria-label={l.nome}>
      <div className="cid-gaveta-topo"><h2>{l.nome}</h2><span className="cid-saldo"><Moeda /> {carteira.saldo}</span><button className="cid-b" onClick={onFechar} aria-label="Fechar"><CloseIcon size={16} /></button></div>
      <ul className="cid-gente">
        {l.itens.map(i => (
          <li key={i}>
            <span><b>{ITENS[i].nome}</b><small>{carteira.mao === i ? 'Na sua mão' : fmtMoedas(ITENS[i].preco)}</small></span>
            <button className="cid-b cheio" disabled={carteira.saldo < ITENS[i].preco || carteira.mao === i} onClick={() => onComprar(i)}>{carteira.saldo < ITENS[i].preco && carteira.mao !== i ? 'Faltam moedas' : 'Comprar'}</button>
          </li>
        ))}
      </ul>
      <p className="cid-nota">{carteira.mao ? `Comprar outra coisa troca o que está na sua mão (${ITENS[carteira.mao].nome}).` : l.tipo === 'lanchonete' ? `Cada lanche dá para ${MORDIDAS} vezes. Sente em uma mesa e aproveite.` : 'O que você comprar fica na sua mão e todos veem.'}</p>
    </aside>
  );
}

export function PainelMoedas({ carteira, patinetes, preco, onVila, onFechar }: { carteira: Carteira; patinetes: boolean; preco: number; onVila: () => void; onFechar: () => void }) {
  return (
    <aside className="cid-gaveta" aria-label="Suas moedas">
      <div className="cid-gaveta-topo"><h2>Suas moedas</h2><span className="cid-saldo"><Moeda /> {carteira.saldo}</span><button className="cid-b" onClick={onFechar} aria-label="Fechar"><CloseIcon size={16} /></button></div>
      <ul className="cid-gente">
        <li><span><b>Visita do dia</b><small>{fmtMoedas(MOEDAS_DIA)} por dia em que você vem à cidade</small></span></li>
        <li><span><b>Jogar em um estande</b><small>{fmtMoedas(MOEDAS_JOGO)} por jogo aberto. Hoje: {carteira.jogos} de {JOGOS_DIA}</small></span></li>
        <li><span><b>Patinete elétrico</b><small>{!patinetes ? 'Fora de serviço agora' : preco ? `Pedágio de ${fmtMoedas(preco)} cada vez que você pega um` : 'Gratuito agora'}</small></span></li>
      </ul>
      <button className="cid-b grande cheio cid-sala-ir" onClick={onVila}>Ir para a convivência</button>
      <p className="cid-nota">As moedas só existem na Miolim City. Não são vendidas e não valem dinheiro.</p>
    </aside>
  );
}