import type { ReactElement } from 'react';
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
export const StarIcon = ({ size, filled }: P & { filled?: boolean }) => (
  <svg {...base(size)}><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill={filled ? 'currentColor' : 'none'} /></svg>
);
export const LockIcon = ({ size }: P) => (
  <svg {...base(size)}><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>
);
export const MegaphoneIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M3.5 10v4a1.5 1.5 0 0 0 1.5 1.5h2L13 19V5L7 8.5H5A1.5 1.5 0 0 0 3.5 10zM7 15.5l1.2 4M17 9a4 4 0 0 1 0 6M19.5 6.5a7.5 7.5 0 0 1 0 11" /></svg>
);
export const ChartIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M4 4v16h16" /><path d="M8 16v-4M12 16V8M16 16v-6M20 16V6" /></svg>
);
export const ChevronIcon =({ size, dir = 'up' }: P & { dir?: 'up' | 'down' | 'left' }) => (
  <svg {...base(size)} strokeWidth={2.4}><path d={dir === 'up' ? 'm6 15 6-6 6 6' : dir === 'left' ? 'm15 6-6 6 6 6' : 'm6 9 6 6 6-6'} /></svg>
);
/** Frasco de laboratório: testadores e jogos em teste. */
export const FlaskIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M9.5 3.5h5M10 3.5v5.2L4.6 18a1.8 1.8 0 0 0 1.6 2.5h11.6a1.8 1.8 0 0 0 1.6-2.5L14 8.7V3.5" /><path d="M7.2 14.5h9.6" /></svg>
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

export const QuizIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M4 5.5h16v10H10l-4.5 4v-4H4z" /><path d="M10 8.8a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6.9v.3M12 13.4v.1" /></svg>
);
export const PuzzleIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M5 8h3.5a2 2 0 1 1 4 0H16v3.5a2 2 0 1 1 0 4V19H5z" /></svg>
);
export const JoystickIcon = ({ size }: P) => (
  <svg {...base(size)}><rect x="3.5" y="14" width="17" height="6.5" rx="2" /><path d="M12 14V8.5M16.5 17.2h.1" /><circle cx="12" cy="6" r="2.5" /></svg>
);
export const FlagIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M5 21V4M5 4.5h13l-2.5 4 2.5 4H5" /></svg>
);
export const SwordsIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M4 4l11 11M12.5 17.5l5-5M15 15l5 5M20 4 9 15M6.5 12.5l5 5M9 15l-5 5" /></svg>
);
export const CrosshairIcon = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="7.5" /><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5" /></svg>
);
export const BallIcon = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="8.5" /><path d="m12 8.5 3.2 2.3-1.2 3.7h-4l-1.2-3.7zM12 3.5v5M15.2 10.8l4.6-1.6M14 14.5l2.8 3.9M10 14.5l-2.8 3.9M8.8 10.8 4.2 9.2" /></svg>
);
export const SproutIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M12 21v-9M12 12C12 7.5 9 5 4.5 5c0 4.5 3 7 7.5 7zM12 14.5c0-3.8 2.5-6 6.5-6 0 3.8-2.5 6-6.5 6z" /></svg>
);
export const CampfireIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M4 20.5 20 16.5M4 16.5l16 4M12 14c-2 0-3.3-1.3-3.3-3 0-2.3 2.3-3.3 3.3-6.5 1 3.2 3.3 4.2 3.3 6.5 0 1.7-1.3 3-3.3 3z" /></svg>
);

export const DressIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M9 3h6l-1 4 4 4-2 1 3 9H5l3-9-2-1 4-4z" /><path d="M10 7h4" /></svg>
);

const CATEGORY_ICONS: Record<CategoryId, (p: P) => ReactElement> = {
  tabuleiro: BoardIcon,
  cartas: CardsIcon,
  palavras: QuizIcon,
  'quebra-cabeca': PuzzleIcon,
  arcade: JoystickIcon,
  corrida: FlagIcon,
  luta: SwordsIcon,
  tiro: CrosshairIcon,
  esporte: BallIcon,
  simulacao: SproutIcon,
  'mundo-aberto': GlobeIcon,
  sobrevivencia: CampfireIcon,
  moda: DressIcon,
};

export function CategoryIcon({ id, size }: P & { id: CategoryId }) {
  const Icon = CATEGORY_ICONS[id] ?? BoltIcon;
  return <Icon size={size} />;
}
