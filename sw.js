// Service worker: app offline e envio da fila em segundo plano (onde o navegador permite).
importScripts('sw-lista.js', 'js/dados/base.js', 'js/dados/nuvem.js');

const CACHE = 'painel-' + self.VERSAO;           // muda sempre que algum arquivo muda
const LISTA = new Map(self.LISTA);               // caminho -> hash
const url = c => new URL(c, self.registration.scope).href;
const resumo = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12);   // igual a ferramentas/indexar.mjs

self.addEventListener('install', ev => ev.waitUntil((async () => {
  const novo = await caches.open(CACHE);
  const antigos = await Promise.all((await caches.keys()).filter(k => k.startsWith('painel-') && k !== CACHE).map(k => caches.open(k)));
  // o que não mudou é copiado da versão anterior; só o resto é baixado
  const guardar = async ([caminho, hash]) => {
    for (const c of antigos) { const r = await c.match(url(caminho)); if (r && r.headers.get('x-hash') === hash) return novo.put(url(caminho), r); }
    const r = await fetch(url(caminho), { cache: 'reload' }); if (!r.ok) throw new Error(caminho + ' ' + r.status);
    const corpo = await r.arrayBuffer();
    // logo após uma publicação o servidor pode entregar o arquivo antigo: melhor parar e tentar na próxima do que guardar errado
    if (await resumo(corpo) !== hash) throw new Error(caminho + ': o conteúdo não confere com sw-lista.js');
    const cab = new Headers(r.headers); cab.set('x-hash', hash);
    return novo.put(url(caminho), new Response(corpo, { status: 200, headers: cab }));
  };
  const fila = [...LISTA]; await Promise.all([...Array(6)].map(async () => { while (fila.length) await guardar(fila.pop()); }));
})()));

self.addEventListener('activate', ev => ev.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('painel-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message', ev => { if (ev.data === 'assumir') self.skipWaiting(); });

self.addEventListener('fetch', ev => {
  const r = ev.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const base = new URL(self.registration.scope).pathname;
  if (!u.pathname.startsWith(base) || u.pathname.startsWith(base + 'acervo/')) return; // questões: o app guarda por conta própria
  const caminho = r.mode === 'navigate' ? 'index.html' : u.pathname.slice(base.length) || 'index.html';
  if (!LISTA.has(caminho)) return;
  ev.respondWith(caches.open(CACHE).then(c => c.match(url(caminho))).then(x => x || fetch(r)));
});

// Chrome, Edge e Android: a conexão voltou, mesmo com o app fechado
self.addEventListener('sync', ev => {
  if (ev.tag !== 'enviar-fila') return;
  ev.waitUntil((async () => {
    let enviadas = 0; try { enviadas = await self.Nuvem.enviarFila(); } catch (e) { if (e instanceof self.Nuvem.SemLogin) return; throw e; }
    if (enviadas) for (const c of await self.clients.matchAll()) c.postMessage('fila-enviada');   // sem nada enviado, o aviso só faria o app sincronizar outra vez, sem fim
  })());
});
