import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

/** @type {(phase: string) => import('next').NextConfig} */
export default function nextConfig(phase) {
  return {
    // Site 100% estático: o dashboard é gerado em /out e os jogos (public/) são copiados junto.
    output: 'export',
    images: { unoptimized: true },
    // `next dev` e `next build` usam pastas separadas: rodar o build com o dev ligado
    // sobrescrevia o .next do servidor e o dashboard passava a responder 500.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
  };
}
