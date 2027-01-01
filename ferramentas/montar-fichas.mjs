// ferramentas/fichas/<disciplina>.md (resumo) + ferramentas/explicacoes/<disciplina>.<assunto>.md (explicação) -> conteudo/fichas/<disciplina>.json
// No resumo, cada assunto começa com "## ancora | Título", e a âncora é o id do assunto na taxonomia.
// Assunto de lei não tem ficha de resumo: ele sai do "### Resumo para revisar", no fim da explicação.
// Nada é gravado se a validação (ferramentas/validar.mjs) achar erro nas explicações.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { eFichaNova, partesDaFicha } from './ficha.mjs';
import { carregarContexto, explicacoes, partesDaExplicacao, trechosPrivados, validarLeitura } from './validar.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), DE = join(RAIZ, 'ferramentas/fichas'), PARA = join(RAIZ, 'conteudo/fichas');
const tax = JSON.parse(readFileSync(join(RAIZ, 'conteudo/taxonomia.json'), 'utf8')), ctx = { ...carregarContexto(), privados: trechosPrivados() };
mkdirSync(PARA, { recursive: true });
let n = 0, exp = 0; const erros = [], saida = [], feitas = new Map();
/** Quantas questões de prova cada banca tem no assunto (só nesta máquina: o banco é privado). */
const bancas = {}; for (const a of existsSync(join(RAIZ, 'acervo/banco/indice.json')) ? JSON.parse(readFileSync(join(RAIZ, 'acervo/banco/indice.json'), 'utf8')).arquivos : []) for (const q of JSON.parse(readFileSync(join(RAIZ, 'acervo/banco', a.caminho), 'utf8')).questoes) if (q.origem === 'prova') { const k = q.topico + (q.formato === 'CE' ? '|Cebraspe' : '|FGV'); bancas[k] = (bancas[k] || 0) + 1; }
for (const x of explicacoes()) {
  validarLeitura(x.assunto, x.texto, ctx).forEach(e => erros.push(`${x.arquivo}: ${e.regra}: ${e.msg}`));
  if (eFichaNova(x.texto)) { const nova = partesDaFicha(x.texto); for (const b of nova.pegadinhas) b.n = bancas[x.assunto + '|' + b.banca] || 0; feitas.set(x.assunto, { nova, resumo: partesDaExplicacao(x.texto).resumo }); continue; }
  feitas.set(x.assunto, partesDaExplicacao(x.texto)); }
for (const f of readdirSync(DE).filter(f => f.endsWith('.md'))) if (!tax.disciplinas.some(d => d.id === f.slice(0, -3))) erros.push(`${f}: disciplina não existe na taxonomia`);
for (const d of tax.disciplinas) {
  const arq = join(DE, d.id + '.md'), [cab, ...partes] = existsSync(arq) ? readFileSync(arq, 'utf8').replace(/\r/g, '').split(/^## /m) : ['# ' + d.nome];
  const itens = partes.map(p => { const [, ancora, rotulo] = p.match(/^(\S+) \| (.+)$/m) || []; return { ancora, rotulo, texto: p.slice(p.indexOf('\n') + 1).trim() }; });
  for (const i of itens) if (!d.topicos.some(t => t.id === i.ancora)) erros.push(`${d.id}.md: assunto "${i.ancora}" não existe`);
  for (const t of d.topicos) { const e = feitas.get(`${d.id}/${t.id}`); if (e?.resumo && !itens.some(i => i.ancora === t.id)) itens.push({ ancora: t.id, rotulo: t.nome, texto: e.resumo }); }
  const ordem = d.topicos.map(t => t.id); itens.sort((a, b) => ordem.indexOf(a.ancora) - ordem.indexOf(b.ancora)); if (!itens.length) continue;
  for (const i of itens) {
    const e = feitas.get(`${d.id}/${i.ancora}`); if (e?.nova) { i.nova = e.nova; exp++; } else if (e) { i.explica = e.explica; exp++; }
    const tudo = i.texto + '\n\n' + (i.explica || '') + (i.nova ? [i.nova.ideia, i.nova.caixa.texto, ...i.nova.zero.map(z => z.texto), i.nova.comparativo, i.nova.teste].join('\n\n') : '');
    if ((tudo.match(/```/g) || []).length % 2) erros.push(`${d.id} ${i.ancora}: bloco de código sem fechar`);
    if ((tudo.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '').replace(/(^|[^A-Za-z])(R|US)[$] /g, '').match(/\$/g) || []).length % 2) erros.push(`${d.id} ${i.ancora}: fórmula sem fechar`);
    if (/\\n/.test(tudo.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '').replace(/\$\$[\s\S]*?\$\$/g, '').replace(/\$[^$\n]+\$/g, ''))) erros.push(`${d.id} ${i.ancora}: "\\n" escrito por extenso no lugar da quebra de linha`);
  }
  saida.push([d.id, JSON.stringify({ id: 'ficha-' + d.id, titulo: cab.match(/^# (.+)$/m)[1], itens })]); n += itens.length;
}
if (erros.length) { console.log(erros.map(e => 'ERRO  ' + e).join('\n')); console.log(`${erros.length} erro(s): nada foi gravado`); process.exit(1); }
for (const [id, t] of saida) writeFileSync(join(PARA, id + '.json'), t);
const falta = tax.disciplinas.flatMap(d => d.topicos.filter(t => !t.leitura).map(t => [d.id, t.id])).filter(([d, t]) => !JSON.parse(saida.find(x => x[0] === d)?.[1] || '{"itens":[]}').itens.some(i => i.ancora === t));
console.log(`${n} fichas, ${exp} com explicação passo a passo. Ainda sem ficha: ${falta.map(x => x.join('/')).join(', ') || 'nenhuma'}`);
