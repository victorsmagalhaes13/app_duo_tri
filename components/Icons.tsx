import type { CategoryId } from '@/lib/games';

type P = { size?: number };
const base = (size = 18) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true,
});

export const SearchIcon = ({ size }: P) => (
  <svg {...base(size)}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);
export const CloseIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M18 6 6 18M6 6l12 12" /></svg>
);
export const ArrowIcon = ({ size }: P) => (
  <svg {...base(size)} strokeWidth={2.4}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const PlayIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M7 4.5v15l12-7.5z" fill="currentColor" /></svg>
);
export const GridIcon = ({ size }: P) => (
  <svg {...base(size)}><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></svg>
);
export const ClockIcon = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
);
export const TrophyIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4" /></svg>
);
export const FlameIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.4-5.4 3.6-8.3.4 1.9 1.4 3 2.6 3.6C12 7 13 4.6 15 3c-.2 2.8 1 4.6 2.3 6.4 1.1 1.5 1.7 3 1.7 5 0 3.8-3 6.6-7 6.6z" /><path d="M12 21c-1.7 0-2.9-1.2-2.9-2.8 0-1.8 1.6-2.7 2.3-4.4 1.6 1.2 3.5 2.4 3.5 4.4 0 1.6-1.2 2.8-2.9 2.8z" /></svg>
);
export const SparkIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7z" fill="currentColor" /><path d="M19 15.5c.2 1.5 1 2.3 2.5 2.5-1.5.2-2.3 1-2.5 2.5-.2-1.5-1-2.3-2.5-2.5 1.5-.2 2.3-1 2.5-2.5z" /></svg>
);
export const UsersIcon =({ size }: P) => (
  <svg {...base(size)}><circle cx="9" cy="8.5" r="3.5" /><path d="M3 19.5a6 6 0 0 1 12 0M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14a6 6 0 0 1 3 5.5" /></svg>
);
export const SoundIcon = ({ on, size }: P & { on: boolean }) => (
  <svg {...base(size)}>
    <path d="M11 5 6 9H2v6h4l5 4z" />
    {on ? <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /> : <path d="m16 9 5 6M21 9l-5 6" />}
  </svg>
);

export const BoardIcon = ({ size }: P) => (
  <svg {...base(size)}><rect x="3.5" y="3.5" width="17" height="17" rx="2.5" /><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17" /></svg>
);
export const CardsIcon = ({ size }: P) => (
  <svg {...base(size)}><rect x="8" y="3.5" width="11" height="15" rx="2" transform="rotate(12 13.5 11)" /><rect x="4" y="5.5" width="11" height="15" rx="2" /><path d="M9.5 11.2c-1-1.3-2.8-.4-2 1 .5.8 2 2 2 2s1.5-1.2 2-2c.8-1.4-1-2.3-2-1z" fill="currentColor" stroke="none" /></svg>
);
export const BoltIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M13 2.5 4.5 13.5H12l-1 8 8.5-11H12z" /></svg>
);

export const GlobeIcon = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.2 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.2-3.5-8.5s1.1-6.1 3.5-8.5z" /></svg>
);

export function CategoryIcon({ id, size }: P & { id: CategoryId }) {
  if (id === 'tabuleiro') return <BoardIcon size={size} />;
  if (id === 'cartas') return <CardsIcon size={size} />;
  if (id === 'mundo-aberto') return <GlobeIcon size={size} />;
  return <BoltIcon size={size} />;
}
