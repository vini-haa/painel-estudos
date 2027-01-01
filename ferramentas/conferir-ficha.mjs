// Confere a ficha de um assunto e o arquivo de prova dela (ferramentas/guia-ficha.md).
// Uso: node ferramentas/conferir-ficha.mjs <disciplina>/<assunto> [outros…]   Sem assunto: todas as que já estão no formato novo.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { eFichaNova, palavras, partesDaFicha } from './ficha.mjs';
import { carregarContexto, explicacoes, questoes, trechosPrivados, validarFicha } from './validar.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
export const arquivoDeProva = assunto => join(RAIZ, 'acervo/fichas', assunto.replace('/', '.') + '.json');

/** O arquivo de prova bate com a ficha e com o banco? f: partesDaFicha; p: o arquivo; qs: as questões do assunto. */
export function conferirProva(f, p, qs) {
  const e = [], por = new Map(qs.map(q => [q.id, q])), codigos = new Set([...f.zero.map(z => z.trecho), 'topo']);
  for (const b of f.pegadinhas) {
    const l = p.pegadinhas?.[b.banca] || []; if (l.length !== b.itens.length) e.push(`${b.banca}: ${b.itens.length} pegadinhas na ficha e ${l.length} no arquivo de prova`);
    l.forEach((ids, i) => { if (!ids.length) e.push(`${b.banca}, pegadinha ${i + 1}: sem questão que a prove`); for (const id of ids) { const q = por.get(id); if (!q) e.push(`${b.banca}, pegadinha ${i + 1}: ${id} não é deste assunto`); else if (q.origem !== 'prova') e.push(`${b.banca}, pegadinha ${i + 1}: ${id} não é questão de prova`); else if ((q.formato === 'CE') !== (b.banca === 'Cebraspe')) e.push(`${b.banca}, pegadinha ${i + 1}: ${id} é da outra banca`); } });
  }
  for (const b of Object.keys(p.pegadinhas || {})) if (p.pegadinhas[b].length && !f.pegadinhas.some(x => x.banca === b)) e.push(`${b}: está no arquivo de prova e não está na ficha`);
  for (const q of qs) if (!(q.id in (p.trechos || {}))) e.push(`${q.id}: sem trecho`); else if (!codigos.has(p.trechos[q.id])) e.push(`${q.id}: trecho "${p.trechos[q.id]}" não existe na ficha`);
  for (const id of Object.keys(p.trechos || {})) if (!por.has(id)) e.push(`${id}: está nos trechos e não é deste assunto`);
  return e;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pedidos = process.argv.slice(2), ctx = { ...carregarContexto(), privados: trechosPrivados() }, banco = questoes() || [], todas = explicacoes().filter(x => pedidos.length ? pedidos.includes(x.assunto) : eFichaNova(x.texto)); let ruins = 0;
  for (const a of pedidos) if (!todas.some(x => x.assunto === a)) { console.log(`${a}: falta ferramentas/explicacoes/${a.replace('/', '.')}.md`); ruins++; }
  for (const { assunto, texto } of todas) {
    const f = partesDaFicha(texto), e = eFichaNova(texto) ? validarFicha(assunto, texto, ctx).map(x => `${x.regra}: ${x.msg}`) : ['ainda no formato antigo'], qs = banco.filter(q => q.topico === assunto); let p = null;
    if (!existsSync(arquivoDeProva(assunto))) e.push('falta o arquivo de prova em acervo/fichas'); else { try { p = JSON.parse(readFileSync(arquivoDeProva(assunto), 'utf8')); e.push(...conferirProva(f, p, qs)); } catch (x) { e.push('arquivo de prova ilegível: ' + x.message); } }
    const topo = palavras([f.ideia, ...f.pegadinhas.flatMap(b => b.itens), f.caixa.texto].join('\n')), noTopo = p ? qs.filter(q => p.trechos?.[q.id] === 'topo').length : 0;
    console.log(`${e.length ? 'FALTA ' : 'pronta'} ${assunto}: topo ${topo} palavras, explicação ${palavras(f.zero.map(z => z.texto).join('\n'))}, ${f.zero.length} partes, ${qs.length - noTopo} de ${qs.length} questões com trecho${qs.length && noTopo / qs.length > .1 ? ' (mais de 10% no topo: falta uma parte?)' : ''}`); for (const x of e) console.log('   - ' + x); if (e.length) ruins++;
  }
  process.exit(ruins ? 1 : 0);
}
