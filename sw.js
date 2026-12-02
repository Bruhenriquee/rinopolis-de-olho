/* Rinópolis de Olho: permite instalar o site no celular e abrir sem sinal.
   - A página: busca a nova na internet; se a rede travar por mais de 4 s ou cair, mostra a guardada.
   - Arquivos com ?v=... (app.js, app.css, bibliotecas...): o nome muda quando o arquivo muda, então o guardado vale pra sempre.
   - Fontes e ícones: usa o guardado e atualiza por trás.
   Só guarda respostas que deram certo. Não guarda nada do banco de dados (outro endereço), só os arquivos do próprio site. */
const CACHE = 'rdo-v6';
const BASE = ['./', './icone-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function guardar(chave, resposta){
  if (!resposta || !resposta.ok || resposta.type === 'opaque') return;
  const c = await caches.open(CACHE);
  const u = new URL(typeof chave === 'string' ? chave : chave.url);
  /* versão nova de um arquivo: apaga as velhas do mesmo arquivo */
  if (u.searchParams.has('v')) for (const k of await c.keys()) { const ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) c.delete(k); }
  await c.put(chave, resposta);
}
const comPrazo = (p, ms) => Promise.race([p, new Promise((_, nao) => setTimeout(() => nao(new Error('demorou')), ms))]);

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;

  if (req.mode === 'navigate') {   /* a página: guardada numa chave só (sem ?fbclid=... e afins) */
    const rede = fetch(req);
    e.waitUntil(rede.then(r => guardar('./', r.clone())).catch(() => {}));
    e.respondWith(comPrazo(rede, 4000).catch(() => caches.match('./').then(r => r || rede)));
    return;
  }
  if (u.searchParams.has('v')) {   /* arquivo com versão no nome */
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(n => { e.waitUntil(guardar(req, n.clone())); return n; })));
    return;
  }
  /* o resto (fontes, ícones, manifest): guardado na hora, atualizado por trás */
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(guardado => {
    const rede = fetch(req).then(n => { e.waitUntil(guardar(new Request(u.origin + u.pathname), n.clone())); return n; });
    if (guardado) { e.waitUntil(rede.catch(() => {})); return guardado; }
    return rede;
  }));
});

/* aviso no celular (consertaram, prefeitura respondeu): chega mesmo com o site fechado */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) {}
  e.waitUntil(self.registration.showNotification(d.titulo || 'Rinópolis de Olho', {
    body: d.texto || 'Tem novidade numa placa que você acompanha.', icon: './icone-192.png', badge: './icone-aviso.png',   /* badge: ícone pequeno da barra do Android, só branco sobre transparente */
    tag: d.tag, renotify: !!d.tag, data: {url: d.url || './'}   /* renotify: o aviso novo da mesma placa toca de novo, em vez de trocar o antigo em silêncio */
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data.url, self.registration.scope).href;
  e.waitUntil(clients.matchAll({type: 'window', includeUncontrolled: true}).then(abertos => {
    const aba = abertos.find(c => c.url.startsWith(self.registration.scope));
    return aba ? aba.navigate(url).then(c => c && c.focus()) : clients.openWindow(url);
  }));
});
