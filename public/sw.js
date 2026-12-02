/* Duotri — service worker: funciona offline no navegador.
   Rede primeiro (nunca mostra versão velha quando há internet); sem rede, usa a última cópia.
   Cada página/arquivo aberto online fica disponível offline. Só arquivos do próprio site. */
const CACHE = 'duotri-v1';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './shared/salao.css', './shared/salao.js', './shared/efeitos.js', './shared/config.js', './shared/conta.js', './shared/vendor/supabase.js', './shared/cartas.js', './icon.svg']).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/_next/webpack-hmr')) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && res.type === 'basic'){
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then(r => r || (req.mode === 'navigate' ? caches.match('./') : undefined)).then(r => r || Response.error()))
  );
});
