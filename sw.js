// Lista · network-first com cache de reserva + lembretes
const CACHE = 'lista-shell-v15', V = '15';
const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
const SHELL = ['./', './index.html', './nucleo.js?v=' + V, './dados.js?v=' + V, './cena.js?v=' + V, './app.js?v=' + V, './manifest.webmanifest', './icone-v2.svg', ...['pessoal', 'profissional', 'casa', 'tudo'].flatMap(v => ['./avatar-' + v + '.webp?v=9', './cena-' + v + '.webp?v=9'])];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(async c => { await c.addAll(SHELL); await c.add(LIB).catch(() => {}); }).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lista-shell-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), lib = e.request.url === LIB;
  if (e.request.method !== 'GET' || !(lib || (u.origin === location.origin && u.pathname.startsWith(new URL('./', self.registration.scope).pathname)))) return;
  e.respondWith((lib ? fetch(LIB) : fetch(e.request, { cache: 'no-cache' })).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request.url.split('#')[0], c)); } return r; })
    .catch(async () => (await caches.match(e.request.url.split('#')[0])) || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch {} e.waitUntil(self.registration.showNotification(d.title || 'Lista', { body: d.body || '', icon: 'icone-v2.svg', tag: d.id || 'lista', data: { task: d.task || '' }, vibrate: [120, 60, 120] })); });
self.addEventListener('notificationclick', e => { e.notification.close(); const t = e.notification.data?.task, url = new URL('./index.html' + (t ? '#t/' + encodeURIComponent(t) : '#hoje'), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async cs => { const c = cs.find(x => x.url.startsWith(self.registration.scope)); if (c) { await c.focus(); c.postMessage({ abrir: t || '' }); } else await self.clients.openWindow(url); })); });
