import type { Metadata } from 'next';
import PainelAdmin from '@/components/PainelAdmin';

export const metadata: Metadata = {
  title: 'Painel admin — Duotri',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PainelAdmin />;
}
