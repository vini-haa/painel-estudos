// Junta o material de um assunto para escrever a ficha (ferramentas/guia-ficha.md): questões, explicação e resumo que já existem e artigos da lei.
// Uso: node ferramentas/preparar-ficha.mjs <disciplina>/<assunto> [outros…]   -> acervo/fichas/oficina/<disciplina>.<assunto>.json (privado)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { questoes } from './validar.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), ler = p => readFileSync(join(RAIZ, p), 'utf8').replace(/\r/g, ''), json = p => JSON.parse(ler(p)), ha = p => existsSync(join(RAIZ, p));
const tax = json('conteudo/taxonomia.json'), banco = questoes(), apoios = {};
for (const a of json('acervo/banco/indice.json').arquivos) Object.assign(apoios, json('acervo/banco/' + a.caminho).apoios || {});
mkdirSync(join(RAIZ, 'acervo/fichas/oficina'), { recursive: true });

for (const assunto of process.argv.slice(2)) {
  const [d, t] = assunto.split('/'), disc = tax.disciplinas.find(x => x.id === d), top = disc?.topicos.find(x => x.id === t); if (!top) { console.log(`${assunto}: não existe na taxonomia`); process.exitCode = 1; continue; }
  const qs = banco.filter(q => q.topico === assunto), exp = `ferramentas/explicacoes/${d}.${t}.md`, res = `ferramentas/fichas/${d}.md`, resumo = ha(res) ? ler(res).split(/^## /m).find(p => p.startsWith(t + ' |'))?.split('\n').slice(1).join('\n').trim() : null;
  // artigos do nome do assunto ("arts. 7º a 10") e os citados pelas questões
  const lei = []; if (top.leitura && !top.leitura.doc.startsWith('ficha-')) {
    const faixa = top.nome.match(/arts?\. (\d+)º?(?: a (\d+))?/), docs = new Map([[top.leitura.doc, new Set(faixa ? Array.from({ length: +(faixa[2] || faixa[1]) - +faixa[1] + 1 }, (_, i) => String(+faixa[1] + i)) : [])]]);
    for (const q of qs) for (const r of q.refs || []) { const m = r.ancora.match(/^art-(\d+(?:-[a-z](?=-|$))?)/); if (m && !r.doc.startsWith('ficha-')) { if (!docs.has(r.doc)) docs.set(r.doc, new Set()); docs.get(r.doc).add(m[1]); } }
    for (const [doc, arts] of docs) lei.push({ doc, artigos: json(`conteudo/leis/${doc}.json`).itens.filter(i => i.tipo !== 'titulo' && !i.revogado && [...arts].some(a => i.ancora === 'art-' + a || i.ancora.startsWith(`art-${a}-`))).map(i => [i.ancora, i.rotulo, i.texto].join(' | ')) });
  }
  const saida = {
    assunto, nome: top.nome, disciplina: disc.nome, foco: top.foco, temResumo: !!resumo, resumoAtual: resumo, explicacaoAtual: ha(exp) ? ler(exp) : null, lei,
    questoes: qs.map(q => ({ id: q.id, banca: q.formato === 'CE' ? 'Cebraspe' : 'FGV', origem: q.origem, ...(q.apoio && apoios[q.apoio] ? { apoio: apoios[q.apoio].slice(0, 700) } : {}), comando: q.comando || undefined, enunciado: q.enunciado, alternativas: q.alternativas || undefined, gabarito: q.gabarito, comentario: q.comentario, refs: q.refs?.length ? q.refs.map(r => `${r.doc}/${r.ancora}`) : undefined })),
  };
  const para = `acervo/fichas/oficina/${d}.${t}.json`; writeFileSync(join(RAIZ, para), JSON.stringify(saida, null, 1));
  const c = b => qs.filter(q => q.origem === 'prova' && (q.formato === 'CE') === (b === 'CE')).length; console.log(`${para}: ${qs.length} questões (prova: Cebraspe ${c('CE')}, FGV ${c('AE')}), ${saida.explicacaoAtual ? 'com' : 'sem'} explicação, ${resumo ? 'com' : 'sem'} resumo${lei.length ? `, ${lei.reduce((s, l) => s + l.artigos.length, 0)} itens de lei` : ''}, ${Math.round(JSON.stringify(saida).length / 1000)} KB`);
}
