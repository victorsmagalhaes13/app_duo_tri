import type { Metadata } from 'next';
import Perfil from '@/components/Perfil';

export const metadata: Metadata = {
  title: 'Meu perfil — Miolim',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Perfil />;
}
