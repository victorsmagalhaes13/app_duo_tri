import type { Metadata } from 'next';
import Cidade from '@/components/Cidade';
import './cidade.css';

// Em desenvolvimento: só admins e testadores entram (lib/cidade/config.ts), e a página não aparece em buscas.
export const metadata: Metadata = { title: 'Miolim', robots: { index: false, follow: false } };

export default function Page() {
  return <Cidade />;
}
