'use client';

import type { CSSProperties } from 'react';
import { BONUS_SEQ, ITENS, JOGOS_DIA, LOJAS, MISSOES_DIA, MOEDAS_DIA, MOEDAS_JOGO, MOEDAS_MISSAO, MOEDAS_TODAS, MORDIDAS, fmtMoedas, pedagioPago, sequencia, valorMissao, type Carteira, type ItemId, type LojaId } from '@/lib/cidade/convivencia';
import { atividade as ativ, type AtividadeId } from '@/lib/cidade/jardins';
import { imovel, noCofre } from '@/lib/cidade/moradia';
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
      {acao?.tipo === 'caixa' && <button className="cid-b cheio" onClick={onAgir}>Usar o caixa eletrônico <kbd className="kbd">E</kbd></button>}
      {acao?.tipo === 'imovel' && <button className="cid-b cheio" onClick={onAgir}>{carteira.imoveis[acao.imovel] ? 'Entrar' : 'À venda'}: {imovel(acao.imovel).nome} <kbd className="kbd">E</kbd></button>}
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
          const unico = ITENS[i].unico, tem = unico ? carteira.celular : carteira.mao === i, meu = carteira.raros.includes(i), falta = !meu && carteira.saldo < ITENS[i].preco;
          return (
            <li key={i}>
              <span><b>{ITENS[i].nome}</b><small>{tem ? (unico ? 'Já é seu' : 'Na sua mão') : meu ? 'Já é seu' : fmtMoedas(ITENS[i].preco) + (ITENS[i].raro ? ' · raridade' : '')}</small></span>
              <button className="cid-b cheio" disabled={falta || tem} onClick={() => onComprar(i)}>{tem && unico ? 'Comprado' : meu ? 'Usar' : falta && !tem ? 'Faltam miocoins' : 'Comprar'}</button>
            </li>
          );
        })}
      </ul>
      <p className="cid-nota">{l.id === 'celulares' ? 'Com o celular você salva contatos, manda mensagens, liga para quem estiver em qualquer lugar da cidade e usa os apps de jogos, eventos, lojas e mapa. Compra uma vez e fica com você.' : carteira.mao ? `Comprar outra coisa troca o que está na sua mão (${ITENS[carteira.mao].nome}).${ITENS[carteira.mao].raro ? ' A raridade continua sua.' : ''}` : l.tipo === 'lanchonete' ? `Cada lanche dá para ${MORDIDAS} vezes. Sente em uma mesa e aproveite.` : 'O que você comprar fica na sua mão e todos veem.'}</p>
    </aside>
  );
}

/** Missões de hoje e como receber por elas (Cidade.tsx monta). */
export type Hoje = { missoes: { id: string; nome: string; feito: number; meta: number; paga: boolean }[]; onMissao: (id: string) => void; onSequencia: () => void };
type PropsMoedas = { hoje: Hoje; onRaro: (id: ItemId) => void; carteira: Carteira; patinetes: boolean; preco: number; onVila: () => void; onCaixa: () => void };
export function PainelMoedas({ onFechar, ...p }: PropsMoedas & { onFechar: () => void }) {
  return (
    <aside className="cid-gaveta" aria-label="Seus miocoins">
      <div className="cid-gaveta-topo"><h2>Seus miocoins</h2><span className="cid-saldo"><Moeda /> {p.carteira.saldo}</span><button className="cid-b" onClick={onFechar} aria-label="Fechar"><CloseIcon size={16} /></button></div>
      <Missoes {...p} /><Raros {...p} />
      <section className="cid-missoes"><h3>Ganhar e gastar</h3><CorpoMoedas {...p} /></section>
    </aside>
  );
}
function Missoes({ hoje, carteira }: { hoje: Hoje; carteira: Carteira }) {
  const s = sequencia(carteira), pagas = carteira.pagas.length;
  return (
    <section className="cid-missoes" aria-label="Missões de hoje">
      <h3>Missões de hoje <small>{pagas} de {MISSOES_DIA} recebidas</small></h3>
      <ul className="cid-gente">
        {hoje.missoes.map(m => {
          const pronta = m.feito >= m.meta;
          return (
            <li key={m.id} className={m.paga ? 'paga' : ''}>
              <span><b>{m.nome}</b>{m.meta > 1 && !m.paga && <small>{m.feito} de {m.meta}</small>}</span>
              {m.paga ? <small>Recebido</small> : pronta && pagas < MISSOES_DIA ? <button className="cid-b cheio" onClick={() => hoje.onMissao(m.id)}>Receber {valorMissao(carteira)}</button> : <span className="cid-saldo"><Moeda /> {MOEDAS_MISSAO}</span>}
            </li>
          );
        })}
      </ul>
      <p className="cid-nota">{pagas >= MISSOES_DIA ? 'Tudo pronto por hoje. Amanhã tem missões novas.' : `Receba as três e ganhe mais ${fmtMoedas(MOEDAS_TODAS)}. As missões mudam todo dia.`}</p>
      <h3>Sequência de dias</h3>
      <ol className="cid-dias">{BONUS_SEQ.map((v, i) => <li key={i} className={i + 1 < s.n || (i + 1 === s.n && s.recebido) ? 'ok' : i + 1 === s.n ? 'hoje' : ''} aria-current={i + 1 === s.n ? 'step' : undefined}><small>Dia {i + 1}</small><b>{v}</b></li>)}</ol>
      {s.recebido ? <p className="cid-nota">Bônus de hoje recebido. Se faltar um dia, a sequência espera por você.</p> : <button className="cid-b cheio cid-ficha-larga" onClick={hoje.onSequencia}>Receber {fmtMoedas(BONUS_SEQ[s.n - 1])} do dia {s.n}</button>}
    </section>
  );
}

/** Raridades compradas: dá para pôr na mão em qualquer lugar da cidade. */
function Raros({ carteira, onRaro }: { carteira: Carteira; onRaro: (id: ItemId) => void }) {
  if (!carteira.raros.length) return null;
  return (
    <section className="cid-missoes" aria-label="Suas raridades">
      <h3>Suas raridades</h3>
      <ul className="cid-gente">{carteira.raros.map(i => <li key={i}><span><b>{ITENS[i].nome}</b></span><button className="cid-b" disabled={carteira.mao === i} onClick={() => onRaro(i)}>{carteira.mao === i ? 'Na sua mão' : 'Usar'}</button></li>)}</ul>
    </section>
  );
}

/** Como ganhar e gastar: na gaveta e no app Carteira do celular. */
function CorpoMoedas({ carteira, patinetes, preco, onVila, onCaixa }: PropsMoedas) {
  return (
    <>
      <ul className="cid-gente">
        <li><span><b>No banco</b><small>{fmtMoedas(carteira.banco)}</small></span><button className="cid-b" onClick={onCaixa}>Ir ao caixa</button></li>
        {Object.keys(carteira.imoveis).length > 0 && <li><span><b>Nos cofres de casa</b><small>{fmtMoedas(noCofre(carteira))}</small></span></li>}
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
          <ul className="cid-gente"><li><span><b>{item.nome}</b></span><span className="cid-gente-b">{item.come && <button className="cid-b cheio" onClick={onUsar}>{item.come}</button>}<button className="cid-b" onClick={onLargar}>{item.raro ? 'Guardar' : 'Descartar'}</button></span></li></ul></>
      )}
      <Missoes {...p} /><Raros {...p} />
      <h3>Ganhar e gastar</h3>
      <CorpoMoedas {...p} />
    </>
  );
}