import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { SLOGAN } from '@/lib/marca';
import './globals.css';

export const metadata: Metadata = {
  title: `Miolim: ${SLOGAN.completo} Jogos grátis no navegador`,
  description: 'Miolim: abriu, divertiu! Tabuleiro, cartas e ação num só lugar. Jogue contra a IA ou divida a tela com alguém, sem instalar nada.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-touch-icon.png',
  },
  manifest: '/manifest.webmanifest',
  // Verificação do site no AdSense (o script de anúncios só carrega pelo shared/anuncios.js, com anúncios ligados)
  other: { 'google-adsense-account': 'ca-pub-8099133137390581' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0b0d11',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        {/* Fontes por <link> (e não next/font) porque as artes SVG referenciam "Bricolage Grotesque" pelo nome */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Manrope:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap"
        />
      </head>
      <body>
        {children}
        {/* Mesmos sons e armazenamento usados pelos jogos */}
        <Script src="/shared/salao.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
