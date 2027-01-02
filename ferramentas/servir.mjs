// Servidor local do painel, só para este computador (127.0.0.1). Uso: node ferramentas/servir.mjs [porta]
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { dirname, join, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), PORTA = +(process.argv[2] || 8321);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.pdf': 'application/pdf' };
const PROIBIDO = /(^|[\\/])\.|^(node_modules|ferramentas)([\\/]|$)|^acervo[\\/](?!banco[\\/])/;

const servidor = createServer((req, res) => {
  let p; try { p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[\\/]+/, '') || 'index.html'; } catch { p = '?'; }   // endereço com % solto não pode derrubar o painel
  const arq = join(RAIZ, p);
  let info; try { info = statSync(arq); } catch { /* não existe */ }
  if (!['GET', 'HEAD'].includes(req.method) || !arq.startsWith(RAIZ + sep) || PROIBIDO.test(p) || !info?.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('não encontrado'); }
  res.writeHead(200, { 'Content-Type': TIPOS[extname(arq).toLowerCase()] || 'application/octet-stream', 'Content-Length': info.size, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  if (req.method === 'HEAD') return res.end();
  createReadStream(arq).pipe(res);
});
servidor.on('error', e => { if (e.code === 'EADDRINUSE') { console.log(`O painel já está aberto em http://localhost:${PORTA}/`); process.exit(0); } throw e; });
servidor.listen(PORTA, '127.0.0.1', () => console.log(`Painel em http://localhost:${PORTA}/  (feche esta janela para desligar)`));
