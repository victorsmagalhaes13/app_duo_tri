'use client';

import type { CSSProperties } from 'react';
import { ITENS, JOGOS_DIA, LOJAS, MOEDAS_DIA, MOEDAS_JOGO, MORDIDAS, fmtMoedas, pedagioPago, type Carteira, type ItemId, type LojaId } from '@/lib/cidade/convivencia';
import { atividade as ativ, type AtividadeId } from '@/lib/cidade/jardins';
import type { Acao } from '@/lib/cidade/mundo';
import { CloseIcon } from './Icons';

/* Miolim City — telas da convivência: barra do que dá para fazer aqui, cardápio das lojas e lanchonetes e a carteira de moedas. */

export const Moeda = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#e9b75f" /><circle cx="10" cy="10" r="6.4" fill="none" stroke="#8a5f18" strokeWidth="1.6" /><path d="M10 6.6 13 12H7z" fill="#8a5f18" /></svg>
);
const nomeLoja = (id: LojaId) => LOJAS.find(l => l.id === id)!;
export const custo = (n: number) => (n ? fmtMoedas(n) : 'gratuito');

export function BarraAcao({ acao, sentado, brinquedo, atividade, patinete, carteira, preco, onAgir, onAtividade, onPatinete, onUsar, onLargar }: {
  acao: Acao | null; sentado: boolean; brinquedo: string | null; atividade: AtividadeId | null; onAtividade: () => void; patinete: boolean; carteira: Carteira; preco: number; onAgir: () => void; onPatinete: () => void; onUsar: () => void; onLargar: () => void;
}) {
  const item = !atividade && carteira.mao && ITENS[carteira.mao];
  if (!acao && !sentado && !patinete && !item) return null;
  return (
    <section className="cid-acao" aria-label="O que dá para fazer aqui">
      {atividade && <button className="cid-b" onClick={onAtividade}>Abrir: {ativ(atividade).nome}</button>}
      {sentado && <button className="cid-b cheio" onClick={onAgir}>{brinquedo ? `Sair: ${brinquedo}` : 'Levantar'} <kbd className="kbd">E</kbd></button>}
      {acao?.tipo === 'sentar' && (acao.ocupado ? <span className="cid-acao-txt">Lugar ocupado</span> : acao.espera ? <span className="cid-acao-txt">{acao.nome}: próxima entrada em {acao.espera} s</span> : <button className="cid-b cheio" onClick={onAgir}>{acao.brinquedo || (acao.atividade ? ativ(acao.atividade).acao : 'Sentar')} <kbd className="kbd">E</kbd></button>)}
      {acao?.tipo === 'loja' && <button className="cid-b cheio" onClick={onAgir}>{nomeLoja(acao.loja).itens.length ? 'Comprar' : 'Trocar o visual'}: {nomeLoja(acao.loja).nome} <kbd className="kbd">E</kbd></button>}
      {acao?.tipo === 'estacao' && <button className="cid-b cheio" onClick={onAgir}>Pegar patinete: {preco && pedagioPago(carteira) ? 'pedágio pago' : custo(preco)} <kbd className="kbd">E</kbd></button>}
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
        {l.itens.map(i => {
          const unico = ITENS[i].unico, tem = unico ? carteira.celular : carteira.mao === i, falta = carteira.saldo < ITENS[i].preco;
          return (
            <li key={i}>
              <span><b>{ITENS[i].nome}</b><small>{tem ? (unico ? 'Já é seu' : 'Na sua mão') : fmtMoedas(ITENS[i].preco)}</small></span>
              <button className="cid-b cheio" disabled={falta || tem} onClick={() => onComprar(i)}>{tem && unico ? 'Comprado' : falta && !tem ? 'Faltam miocoins' : 'Comprar'}</button>
            </li>
          );
        })}
      </ul>
      <p className="cid-nota">{l.id === 'celulares' ? 'Com o celular você salva contatos, manda mensagens, liga para quem estiver em qualquer lugar da cidade e usa os apps de jogos, eventos, lojas e mapa. Compra uma vez e fica com você.' : carteira.mao ? `Comprar outra coisa troca o que está na sua mão (${ITENS[carteira.mao].nome}).` : l.tipo === 'lanchonete' ? `Cada lanche dá para ${MORDIDAS} vezes. Sente em uma mesa e aproveite.` : 'O que você comprar fica na sua mão e todos veem.'}</p>
    </aside>
  );
}

type PropsMoedas = { carteira: Carteira; patinetes: boolean; preco: number; onVila: () => void };
export function PainelMoedas({ onFechar, ...p }: PropsMoedas & { onFechar: () => void }) {
  return (
    <aside className="cid-gaveta" aria-label="Seus miocoins">
      <div className="cid-gaveta-topo"><h2>Seus miocoins</h2><span className="cid-saldo"><Moeda /> {p.carteira.saldo}</span><button className="cid-b" onClick={onFechar} aria-label="Fechar"><CloseIcon size={16} /></button></div>
      <CorpoMoedas {...p} />
    </aside>
  );
}
/** Como ganhar e gastar: na gaveta e no app Carteira do celular. */
function CorpoMoedas({ carteira, patinetes, preco, onVila }: PropsMoedas) {
  return (
    <>
      <ul className="cid-gente">
        <li><span><b>Visita do dia</b><small>{fmtMoedas(MOEDAS_DIA)} por dia em que você vem à cidade</small></span></li>
        <li><span><b>Jogar em um estande</b><small>{fmtMoedas(MOEDAS_JOGO)} por jogo aberto. Hoje: {carteira.jogos} de {JOGOS_DIA}</small></span></li>
        <li><span><b>Patinete elétrico</b><small>{!patinetes ? 'Fora de serviço agora' : preco ? (pedagioPago(carteira) ? 'Pedágio de hoje pago' : `Pedágio de ${fmtMoedas(preco)}, uma vez por dia`) : 'Gratuito agora'}</small></span></li>
      </ul>
      <button className="cid-b grande cheio cid-sala-ir" onClick={onVila}>Ir para a convivência</button>
      <p className="cid-nota">Os miocoins só existem na Miolim City. Não são vendidos e não valem dinheiro.</p>
    </>
  );
}

/** App Carteira do celular: saldo, o que está na mão e como ganhar mais. */
export function AppCarteira({ onUsar, onLargar, ...p }: PropsMoedas & { onUsar: () => void; onLargar: () => void }) {
  const item = p.carteira.mao && ITENS[p.carteira.mao];
  return (
    <>
      <p className="cid-app-saldo"><Moeda size={30} /><b>{p.carteira.saldo}</b> {p.carteira.saldo === 1 ? 'miocoin' : 'miocoins'}</p>
      {item && (
        <><h3>Na sua mão</h3>
          <ul className="cid-gente"><li><span><b>{item.nome}</b></span><span className="cid-gente-b">{item.come && <button className="cid-b cheio" onClick={onUsar}>{item.come}</button>}<button className="cid-b" onClick={onLargar}>Descartar</button></span></li></ul></>
      )}
      <h3>Ganhar e gastar</h3>
      <CorpoMoedas {...p} />
    </>
  );
}