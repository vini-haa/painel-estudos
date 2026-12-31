// ferramentas/fichas/<disciplina>.md -> conteudo/fichas/<disciplina>.json
// Cada tópico começa com "## ancora | Título", e a âncora é o id do tópico na taxonomia.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), DE = join(RAIZ, 'ferramentas/fichas'), PARA = join(RAIZ, 'conteudo/fichas');
const tax = JSON.parse(readFileSync(join(RAIZ, 'conteudo/taxonomia.json'), 'utf8'));
mkdirSync(PARA, { recursive: true });
let n = 0; const erros = [];
for (const f of readdirSync(DE).filter(f => f.endsWith('.md'))) {
  const id = f.slice(0, -3), d = tax.disciplinas.find(x => x.id === id), txt = readFileSync(join(DE, f), 'utf8').replace(/\r/g, '');
  if (!d) { erros.push(`${f}: disciplina não existe na taxonomia`); continue; }
  const [cab, ...partes] = txt.split(/^## /m);
  const itens = partes.map(p => { const [, ancora, rotulo] = p.match(/^(\S+) \| (.+)$/m) || []; return { ancora, rotulo, texto: p.slice(p.indexOf('\n') + 1).trim() }; });
  for (const i of itens) {
    if (!d.topicos.some(t => t.id === i.ancora)) erros.push(`${f}: tópico "${i.ancora}" não existe`);
    if ((i.texto.match(/```/g) || []).length % 2) erros.push(`${f} ${i.ancora}: bloco de código sem fechar`);
    if ((i.texto.replace(/```[\s\S]*?```/g, '').replace(/(^|[^A-Za-z])(R|US)[$] /g, '').match(/\$/g) || []).length % 2) erros.push(`${f} ${i.ancora}: fórmula sem fechar`);
  }
  writeFileSync(join(PARA, id + '.json'), JSON.stringify({ id: 'ficha-' + id, titulo: cab.match(/^# (.+)$/m)[1], itens })); n += itens.length;
}
if (erros.length) { console.log(erros.map(e => 'ERRO  ' + e).join('\n')); process.exit(1); }
const falta = tax.disciplinas.flatMap(d => d.topicos.filter(t => !t.leitura).map(t => [d.id, t.id])).filter(([d, t]) => { try { return !JSON.parse(readFileSync(join(PARA, d + '.json'), 'utf8')).itens.some(i => i.ancora === t); } catch { return true; } });
console.log(`${n} fichas. Ainda sem ficha: ${falta.map(x => x.join('/')).join(', ') || 'nenhuma'}`);
