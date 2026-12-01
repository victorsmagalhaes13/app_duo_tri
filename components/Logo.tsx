/** Marca Duotri: círculo, triângulo e quadrado — as três mesas (tabuleiro, cartas, ação). */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="logo-mark">
      <rect x="1" y="1" width="38" height="38" rx="11" fill="#171c24" stroke="#2a323e" />
      <circle cx="14.5" cy="15" r="6.5" fill="#e9b75f" />
      <path d="M26 8.5 L33 20.5 H19Z" fill="#ff7f8e" style={{ mixBlendMode: 'screen' }} />
      <rect x="16" y="20.5" width="13" height="13" rx="3" fill="#5ad2e6" style={{ mixBlendMode: 'screen' }} />
    </svg>
  );
}

export function Logo() {
  return (
    <a href="./" className="logo" aria-label="Duotri — início">
      <LogoMark />
      <span className="wordmark">
        duo<b>tri</b>
      </span>
    </a>
  );
}
