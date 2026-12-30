/* Miolim — service worker: funciona offline no navegador.
   Rede primeiro (nunca mostra versão velha quando há internet); sem rede, usa a última cópia.
   Cada página/arquivo aberto online fica disponível offline. Só arquivos do próprio site. */
const CACHE = 'duotri-v1';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './shared/salao.css', './shared/salao.js', './shared/efeitos.js', './shared/config.js', './shared/nuvem.js', './shared/conta.js', './shared/vendor/firebase-app-compat.js', './shared/vendor/firebase-auth-compat.js', './shared/cartas.js', './shared/teclas.js', './shared/anuncios.js', './shared/acesso.js','./shared/palavras.js', './shared/palavras.css', './shared/testes.js', './shared/evento.js', './shared/visual3d.js', './shared/pintura.js', './icon.svg', './favicon.ico']).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

/* No Vercel, /dama/dama.html redireciona para /dama/dama (vercel.json), e é esse endereço que fica na cópia. */
function semHtml(req, url){
  if (req.mode !== 'navigate' || !url.pathname.endsWith('.html')) return undefined;
  return caches.match(url.origin + url.pathname.slice(0, -5), { ignoreSearch: true });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/_next/webpack-hmr')) return;
  if (url.searchParams.has('acesso')) return; // teste de bloqueador (shared/acesso.js): sempre rede, nunca cópia
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && res.type === 'basic' && !res.redirected){
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then(r => r || semHtml(req, url)).then(r => r || (req.mode === 'navigate' ? caches.match('./') : undefined)).then(r => r || Response.error()))
  );
});
