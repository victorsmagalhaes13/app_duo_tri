'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { UserIcon } from './Conta';

// Só neste navegador. Sem o prefixo "salao:", que é o que a sincronização com o banco lê.
// Mesma chave em public/shared/salao.js (cabeçalho dos jogos).
const CHAVE = 'duotri-apelido';
const MAX = 24;

function ler(): string {
  try {
    return (localStorage.getItem(CHAVE) || '').trim().slice(0, MAX);
  } catch {
    return '';
  }
}

/** Entrada como convidado: pede um apelido na primeira visita e o exibe no topo. */
export function ApelidoButton() {
  const [apelido, setApelido] = useState('');
  const [nome, setNome] = useState('');
  const dlg = useRef<HTMLDialogElement>(null);
  const salvou = useRef(false);

  useEffect(() => {
    const salvo = ler();
    setApelido(salvo);
    if (!salvo && !dlg.current?.open) dlg.current?.showModal();
  }, []);

  const abrir = () => {
    setNome(apelido);
    dlg.current?.showModal();
  };

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    const n = nome.trim().slice(0, MAX);
    if (n.length < 2) return;
    try {
      localStorage.setItem(CHAVE, n);
    } catch {
      /* armazenamento indisponível: vale só até fechar a página */
    }
    salvou.current = true;
    setApelido(n);
    dlg.current?.close();
  };

  return (
    <>
      <button className="pill-btn conta-btn apelido-btn" onClick={abrir} title="Trocar apelido">
        <UserIcon />
        <span>{apelido || 'Convidado'}</span>
      </button>
      <dialog
        ref={dlg}
        className="conta"
        aria-labelledby="apelido-titulo"
        onCancel={e => {
          if (!apelido) e.preventDefault();
        }}
        onClose={() => {
          // O navegador pode forçar o fechamento com Esc: sem apelido, o modal volta.
          if (!apelido && !salvou.current) dlg.current?.showModal();
        }}
        onClick={e => {
          if (e.target === dlg.current && apelido) dlg.current.close();
        }}
      >
        <div className="conta-body">
          <div className="conta-head">
            <h2 id="apelido-titulo">{apelido ? 'Trocar apelido' : 'Como quer ser chamado?'}</h2>
          </div>
          <div className="conta-sec">
            <p className="conta-lead">Você entra como convidado. O apelido fica só neste navegador.</p>
            <form className="conta-form" onSubmit={salvar}>
              <label className="conta-label" htmlFor="apelido-convidado">Apelido</label>
              <input
                id="apelido-convidado"
                autoFocus
                autoComplete="off"
                required
                minLength={2}
                maxLength={MAX}
                placeholder="Seu apelido"
                value={nome}
                onChange={e => setNome(e.target.value)}
              />
              <button className="btn primary" disabled={nome.trim().length < 2}>
                {apelido ? 'Salvar' : 'Entrar'}
              </button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}
