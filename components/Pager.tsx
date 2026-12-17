'use client';

import { ArrowIcon } from './Icons';

/** Números de página com reticências: 1 … 4 5 6 … 12. */
export function pageList(page: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | '…')[] = [1];
  const from = Math.max(2, page - 1);
  const to = Math.min(total - 1, page + 1);
  if (from > 2) out.push('…');
  for (let p = from; p <= to; p++) out.push(p);
  if (to < total - 1) out.push('…');
  out.push(total);
  return out;
}

type Props = {
  page: number;
  /** Quantidade de itens e itens por página. */
  total: number;
  size: number;
  onGo: (p: number) => void;
  label: string;
  /** Nome dos itens no "1–10 de 23 jogos". */
  unidade?: string;
};

/** Paginação padrão (classes `.pager` de globals.css). Não renderiza nada com uma página só. */
export function Pager({ page, total, size, onGo, label, unidade = 'jogos' }: Props) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  return (
    <nav className="pager" aria-label={label}>
      <button className="pager-btn prev" onClick={() => onGo(page - 1)} disabled={page === 1} aria-label="Página anterior">
        <ArrowIcon size={15} /> <span>Anterior</span>
      </button>
      <div className="pager-nums">
        {pageList(page, pages).map((p, i) =>
          p === '…' ? (
            <span key={`e${i}`} className="pager-gap" aria-hidden>…</span>
          ) : (
            <button key={p} className="pager-num" aria-current={p === page ? 'page' : undefined} aria-label={`Página ${p}`} onClick={() => onGo(p)}>
              {p}
            </button>
          ),
        )}
      </div>
      <span className="pager-info">
        {(page - 1) * size + 1}–{Math.min(page * size, total)} de {total} {unidade}
      </span>
      <button className="pager-btn next" onClick={() => onGo(page + 1)} disabled={page === pages} aria-label="Próxima página">
        <span>Próxima</span> <ArrowIcon size={15} />
      </button>
    </nav>
  );
}
