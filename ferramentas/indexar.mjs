// Gera sw-lista.js (arquivos do modo offline, com hash) e conteudo/catalogo.json. Rode antes de publicar.
// Uso: node ferramentas/indexar.mjs [--conferir]   (--conferir só avisa se estiver desatualizado)
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = p => readFileSync(join(RAIZ, p));
const json = p => JSON.parse(ler(p));

const leis = json('ferramentas/leis.json');
const documentos = Object.keys(leis).filter(id => existsSync(join(RAIZ, `conteudo/leis/${id}.json`))).map(id => ({ id, tipo: 'lei', sigla: leis[id].sigla, titulo: leis[id].titulo, sobre: leis[id].sobre, com_letra: json(`conteudo/leis/${id}.json`).itens.filter(i => i.tipo === 'artigo' && /-[A-Z]+$/.test(i.rotulo)).map(i => i.ancora) }));
const ordem = json('conteudo/taxonomia.json').disciplinas.map(d => d.id);
for (const id of ordem) {
  const p = `conteudo/fichas/${id}.json`; if (!existsSync(join(RAIZ, p))) continue;
  const f = json(p), novas = Object.fromEntries(f.itens.filter(i => i.nova).map(i => [i.ancora, Object.fromEntries(i.nova.zero.map(z => [z.trecho, z.titulo]))]));   // fichas em dois níveis, com o nome de cada trecho
  documentos.push({ id: 'ficha-' + id, tipo: 'ficha', sigla: f.titulo, partes: Object.fromEntries(f.itens.map(i => [i.ancora, i.rotulo])), explicadas: f.itens.filter(i => i.explica || i.nova).map(i => i.ancora), ...(Object.keys(novas).length ? { novas } : {}) });
}
const catalogo = JSON.stringify({ documentos }, null, 1);

const FORA = /^(acervo|docs|ferramentas|testes|supabase|node_modules|postgrest|dados-pg|\.git|\.github)(\/|$)|^(sw\.js|sw-lista\.js|README\.md|package.*\.json|\.gitignore|\.gitattributes|\.nojekyll|abrir-painel\.cmd|lib\/LICENCAS\.txt)$/;
const arquivos = [];
(function andar(d) { for (const n of readdirSync(join(RAIZ, d)).sort()) { const p = d ? `${d}/${n}` : n; if (FORA.test(p)) continue; statSync(join(RAIZ, p)).isDirectory() ? andar(p) : arquivos.push(p); } })('');
const hash = b => createHash('sha256').update(b).digest('hex').slice(0, 12);
if (!arquivos.includes('conteudo/catalogo.json')) arquivos.push('conteudo/catalogo.json');
const lista = arquivos.map(p => [p, hash(p === 'conteudo/catalogo.json' ? catalogo : ler(p))]);
const versao = hash(JSON.stringify(lista) + hash(ler('sw.js')));
const texto = `// Gerado por ferramentas/indexar.mjs\nself.VERSAO = '${versao}';\nself.LISTA = ${JSON.stringify(lista)};\n`;

const igual = existsSync(join(RAIZ, 'sw-lista.js')) && ler('sw-lista.js').toString() === texto;
if (process.argv.includes('--conferir')) { console.log(igual ? 'sw-lista.js em dia' : 'sw-lista.js desatualizado: rode node ferramentas/indexar.mjs'); process.exit(igual ? 0 : 1); }
writeFileSync(join(RAIZ, 'conteudo/catalogo.json'), catalogo);
writeFileSync(join(RAIZ, 'sw-lista.js'), texto);
const mb = arquivos.reduce((s, p) => s + (existsSync(join(RAIZ, p)) ? statSync(join(RAIZ, p)).size : 0), 0) / 1048576;
console.log(`versão ${versao}: ${lista.length} arquivos, ${mb.toFixed(1)} MB${igual ? ' (sem mudança)' : ''}`);
