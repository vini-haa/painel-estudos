// ferramentas/fichas/<disciplina>.md -> conteudo/fichas/<disciplina>.json
// Cada tópico começa com "## ancora | Título", e a âncora é o id do tópico na taxonomia.
// A explicação passo a passo do tópico, quando existe, está em ferramentas/explicacoes/<disciplina>.md, em "## ancora".
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), DE = join(RAIZ, 'ferramentas/fichas'), PARA = join(RAIZ, 'conteudo/fichas');
const tax = JSON.parse(readFileSync(join(RAIZ, 'conteudo/taxonomia.json'), 'utf8'));
mkdirSync(PARA, { recursive: true });
let n = 0, exp = 0; const erros = [];
for (const f of readdirSync(DE).filter(f => f.endsWith('.md'))) {
  const id = f.slice(0, -3), d = tax.disciplinas.find(x => x.id === id), txt = readFileSync(join(DE, f), 'utf8').replace(/\r/g, '');
  if (!d) { erros.push(`${f}: disciplina não existe na taxonomia`); continue; }
  const [cab, ...partes] = txt.split(/^## /m), arqExp = join(RAIZ, 'ferramentas/explicacoes', f), explicacoes = new Map(existsSync(arqExp) ? readFileSync(arqExp, 'utf8').replace(/\r/g, '').split(/^## /m).slice(1).map(p => [p.slice(0, p.indexOf('\n')).trim(), p.slice(p.indexOf('\n') + 1).trim()]) : []);
  const itens = partes.map(p => { const [, ancora, rotulo] = p.match(/^(\S+) \| (.+)$/m) || []; return { ancora, rotulo, texto: p.slice(p.indexOf('\n') + 1).trim() }; });
  for (const i of itens) {
    if (!d.topicos.some(t => t.id === i.ancora)) erros.push(`${f}: tópico "${i.ancora}" não existe`);
    if (explicacoes.has(i.ancora)) { i.explica = explicacoes.get(i.ancora); explicacoes.delete(i.ancora); }
    for (const l of (i.explica || '').split('\n')) if (l.startsWith('?>') && !/^\?> .+ :: .+$/.test(l)) erros.push(`${f} ${i.ancora}: pergunta sem resposta: ${l.slice(0, 60)}`);
    if ((i.explica || '').split('\n').some((l, k, t) => /^### /.test(l) && t[k + 1]?.trim())) erros.push(`${f} ${i.ancora}: falta linha em branco depois de um título da explicação`);
    const tudo = i.texto + '\n\n' + (i.explica || '');
    if ((tudo.match(/```/g) || []).length % 2) erros.push(`${f} ${i.ancora}: bloco de código sem fechar`);
    if ((tudo.replace(/```[\s\S]*?```/g, '').replace(/(^|[^A-Za-z])(R|US)[$] /g, '').match(/\$/g) || []).length % 2) erros.push(`${f} ${i.ancora}: fórmula sem fechar`);
  }
  for (const a of explicacoes.keys()) erros.push(`${f}: explicação de "${a}" sem ficha`);
  exp += itens.filter(i => i.explica).length;
  writeFileSync(join(PARA, id + '.json'), JSON.stringify({ id: 'ficha-' + id, titulo: cab.match(/^# (.+)$/m)[1], itens })); n += itens.length;
}
if (erros.length) { console.log(erros.map(e => 'ERRO  ' + e).join('\n')); process.exit(1); }
const falta = tax.disciplinas.flatMap(d => d.topicos.filter(t => !t.leitura).map(t => [d.id, t.id])).filter(([d, t]) => { try { return !JSON.parse(readFileSync(join(PARA, d + '.json'), 'utf8')).itens.some(i => i.ancora === t); } catch { return true; } });
console.log(`${n} fichas, ${exp} com explicação passo a passo. Ainda sem ficha: ${falta.map(x => x.join('/')).join(', ') || 'nenhuma'}`);
