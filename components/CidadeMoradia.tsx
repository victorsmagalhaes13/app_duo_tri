'use client';

import { useState, type CSSProperties } from 'react';
import type { Avatar } from '@/lib/cidade/avatar';
import { ITENS, MORDIDAS, fmtMoedas, type Carteira } from '@/lib/cidade/convivencia';
import { CAMPOS_ACESSORIO, guardavel, imovel, maxDeposito, maxGuardar, maxPegar, maxSaque, nomeAcessorio, ocupados, temEspaco, type CampoAcessorio, type ImovelId } from '@/lib/cidade/moradia';
import { Moeda } from './CidadeVila';
import { CloseIcon } from './Icons';

/* Miolim City — telas da moradia: o caixa eletrônico (conta no banco) e o imóvel, à venda ou já da pessoa (cofre, itens e acessórios).
   As contas ficam em lib/cidade/moradia.ts; aqui só se escolhe o valor. */

type Operacao = { nome: string; max: number; /** Por que não dá, quando max = 0. */ vazio: string; fazer: (n: number) => boolean };
/** Escolhe entre pôr e tirar, e quanto. */
function Mover({ rotulo, ops }: { rotulo: string; ops: [Operacao, Operacao] }) {
  const [qual, setQual] = useState(0), [texto, setTexto] = useState('');
  const op = ops[qual], n = Number(texto) || 0, passa = n > op.max;
  return (
    <form className="cid-mover" aria-label={rotulo} onSubmit={e => { e.preventDefault(); if (n > 0 && !passa && op.fazer(n)) setTexto(''); }}>
      <div className="cid-chips" role="group" aria-label="Operação">{ops.map((o, i) => <button type="button" key={o.nome} aria-pressed={qual === i} onClick={() => { setQual(i); setTexto(''); }}>{o.nome}</button>)}</div>
      {op.max > 0 ? (
        <>
          <label>Quantos miocoins
            <input inputMode="numeric" autoComplete="off" maxLength={6} value={texto} placeholder={`Até ${op.max}`} aria-invalid={passa} onChange={e => setTexto(e.target.value.replace(/\D/g, ''))} />
          </label>
          <div className="cid-mover-atalhos">{[10, 50, 100].filter(v => v < op.max).map(v => <button type="button" key={v} className="cid-b" onClick={() => setTexto(String(v))}>{v}</button>)}<button type="button" className="cid-b" onClick={() => setTexto(String(op.max))}>Tudo ({op.max})</button></div>
          {passa && <p role="alert" className="cid-mover-erro">O máximo agora é {op.max}.</p>}
          <button className="cid-b grande cheio" disabled={!n || passa}>{op.nome}{n > 0 && !passa ? ` ${fmtMoedas(n)}` : ''}</button>
        </>
      ) : <p className="cid-nota">{op.vazio}</p>}
    </form>
  );
}

export function PainelCaixa({ carteira, onDepositar, onSacar, onFechar }: { carteira: Carteira; onDepositar: (n: number) => boolean; onSacar: (n: number) => boolean; onFechar: () => void }) {
  return (
    <aside className="cid-gaveta cid-loja" style={{ '--accent': '#6fdc8c' } as CSSProperties} aria-label="Caixa eletrônico">
      <div className="cid-gaveta-topo"><h2>Caixa eletrônico</h2><button className="cid-b" onClick={onFechar} aria-label="Fechar"><CloseIcon size={16} /></button></div>
      <dl className="cid-contas" aria-live="polite">
        <div><dt>No banco</dt><dd><Moeda size={20} /> {carteira.banco}</dd></div>
        <div><dt>Com você</dt><dd><Moeda size={20} /> {carteira.saldo}</dd></div>
      </dl>
      <Mover rotulo="Depositar ou sacar" ops={[
        { nome: 'Depositar', max: maxDeposito(carteira), vazio: carteira.saldo ? 'Sua conta chegou ao limite do banco.' : 'Você não tem miocoins para depositar.', fazer: onDepositar },
        { nome: 'Sacar', max: maxSaque(carteira), vazio: carteira.banco ? 'Você já está com o máximo que dá para carregar.' : 'Sua conta está vazia.', fazer: onSacar },
      ]} />
      <p className="cid-nota">A conta é a mesma em todos os caixas da cidade e não tem taxa.</p>
    </aside>
  );
}

export type AcoesCasa = { comprar: () => void; guardarMoedas: (n: number) => boolean; pegarMoedas: (n: number) => boolean; guardarItem: () => void; pegarItem: (n: number) => void; guardarAcessorio: (c: CampoAcessorio) => void; usarAcessorio: (n: number) => void };
export function PainelImovel({ id, carteira, avatar, acoes, onFechar }: { id: ImovelId; carteira: Carteira; avatar: Avatar; acoes: AcoesCasa; onFechar: () => void }) {
  const i = imovel(id), casa = carteira.imoveis[id], falta = i.preco - carteira.saldo - carteira.banco, mao = carteira.mao, usando = CAMPOS_ACESSORIO.filter(c => avatar[c] !== 'nada');
  const cabe = !!casa && temEspaco(id, casa);
  return (
    <aside className="cid-gaveta cid-loja" style={{ '--accent': i.cor } as CSSProperties} aria-label={i.nome}>
      <div className="cid-gaveta-topo"><h2>{i.nome}</h2><span className="cid-saldo"><Moeda /> {carteira.saldo}</span><button className="cid-b" onClick={onFechar} aria-label="Fechar"><CloseIcon size={16} /></button></div>
      {!casa ? (
        <>
          <p className="cid-imovel-desc">{i.desc}</p>
          <dl className="cid-contas">
            <div><dt>Espaço para guardar</dt><dd>{i.espacos}</dd></div>
            <div><dt>Limite do cofre</dt><dd><Moeda size={20} /> {i.cofre}</dd></div>
          </dl>
          <button className="cid-b grande cheio cid-ficha-larga" disabled={falta > 0} onClick={acoes.comprar}>{falta > 0 ? `Faltam ${fmtMoedas(falta)}` : `Comprar por ${fmtMoedas(i.preco)}`}</button>
          <p className="cid-nota">{falta > 0 ? `Custa ${fmtMoedas(i.preco)}. ` : ''}Compra uma vez e {i.tipo === 'casa' ? 'a casa' : 'o prédio'} fica com você. O pagamento usa o que está com você e, se faltar, a conta do banco.</p>
        </>
      ) : (
        <>
          <section className="cid-missoes" aria-label="Cofre">
            <h3>Cofre <small>{casa.cofre} de {i.cofre}</small></h3>
            <Mover rotulo="Guardar ou pegar miocoins do cofre" ops={[
              { nome: 'Guardar', max: maxGuardar(carteira, id), vazio: casa.cofre >= i.cofre ? 'O cofre está cheio. O resto só cabe no banco: use um caixa eletrônico.' : 'Você não tem miocoins para guardar.', fazer: acoes.guardarMoedas },
              { nome: 'Pegar', max: maxPegar(carteira, id), vazio: casa.cofre ? 'Você já está com o máximo que dá para carregar.' : 'O cofre está vazio.', fazer: acoes.pegarMoedas },
            ]} />
          </section>
          <section className="cid-missoes" aria-label="Itens guardados">
            <h3>Itens <small>{ocupados(casa)} de {i.espacos} espaços usados</small></h3>
            {mao && guardavel(mao) && <button className="cid-b cheio cid-ficha-larga cid-guardar" disabled={!cabe} onClick={acoes.guardarItem}>{cabe ? `Guardar: ${ITENS[mao].nome}` : 'Sem espaço para guardar mais'}</button>}
            {casa.itens.length > 0 ? (
              <ul className="cid-gente">{casa.itens.map((x, n) => <li key={n}><span><b>{ITENS[x.id].nome}</b>{x.usos > 0 && <small>Resta {MORDIDAS - x.usos} de {MORDIDAS}</small>}</span><button className="cid-b" onClick={() => acoes.pegarItem(n)}>Pegar</button></li>)}</ul>
            ) : !(mao && guardavel(mao)) && <p className="cid-nota">Venha com um item na mão para guardar aqui.</p>}
            {mao && ITENS[mao].raro && <p className="cid-nota">{ITENS[mao].nome} é uma raridade: não ocupa espaço e fica sempre em Seus miocoins.</p>}
          </section>
          <section className="cid-missoes" aria-label="Acessórios guardados">
            <h3>Acessórios</h3>
            {usando.length + casa.acessorios.length > 0 ? (
              <ul className="cid-gente">
                {usando.map(c => <li key={c}><span><b>{nomeAcessorio({ campo: c, id: avatar[c] })}</b><small>Você está usando</small></span><button className="cid-b cheio" disabled={!cabe} onClick={() => acoes.guardarAcessorio(c)}>Guardar</button></li>)}
                {casa.acessorios.map((x, n) => <li key={n}><span><b><i className="cid-cor" style={{ background: x.cor }} aria-hidden="true" />{nomeAcessorio(x)}</b></span><button className="cid-b" onClick={() => acoes.usarAcessorio(n)}>Usar</button></li>)}
              </ul>
            ) : <p className="cid-nota">Use um chapéu, óculos ou algo nas costas para guardar aqui.</p>}
          </section>
        </>
      )}
    </aside>
  );
}
