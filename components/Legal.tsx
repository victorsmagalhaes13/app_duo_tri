import type { ReactNode } from 'react';
import { LEGAL } from '@/lib/legal';
import { ArrowIcon } from './Icons';
import { Logo } from './Logo';

/** Links do rodapé (relativos, como o resto do site). */
export function LinksLegais() {
  return (
    <nav className="legal-links" aria-label="Privacidade e termos">
      <a href="privacidade">Privacidade</a>
      <a href="termos">Termos de Uso</a>
      <a href="privacidade#cookies">Cookies</a>
    </nav>
  );
}

export const Responsavel = () => (LEGAL.responsavel ? <b>{LEGAL.responsavel}</b> : <mark>nome do responsável a preencher</mark>);
export const Contato = () => (LEGAL.email ? <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> : <mark>e-mail de contato a preencher</mark>);

/** Moldura das páginas /privacidade e /termos. */
export function PaginaLegal({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="shell">
      <header className="nav">
        <Logo />
        <div className="nav-actions">
          <a className="pill-btn perfil-voltar" href="./">
            <ArrowIcon size={14} />
            <span>Todos os jogos</span>
          </a>
        </div>
      </header>
      <main className="legal">
        <h1>{titulo}</h1>
        <p>Última atualização: {LEGAL.atualizado}</p>
        {children}
      </main>
      <footer className="foot">
        <LinksLegais />
      </footer>
    </div>
  );
}
