// Leitura independente: alguém (outra pessoa ou IA) lê a questão e o comentário SEM ver o gabarito e diz que resposta o comentário defende.
// O validador compara com o gabarito oficial. Diferença é contradição; "?" quer dizer que o comentário não explica.
//   node ferramentas/leitura-independente.mjs preparar [mil caracteres por lote]   só o que nunca foi lido ou mudou -> acervo/validacao/entrada-NN.txt
//   node ferramentas/leitura-independente.mjs juntar                               acervo/validacao/saida-NN.json ({"id": "C"}) -> vereditos.json
// Quem lê segue ferramentas/guia-leitura.md.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { questoes, marcaDaQuestao } from './validar.mjs';

const PASTA = join(dirname(fileURLToPath(import.meta.url)), '../acervo/validacao'), ARQ = join(PASTA, 'vereditos.json'); mkdirSync(PASTA, { recursive: true });
const vereditos = existsSync(ARQ) ? JSON.parse(readFileSync(ARQ, 'utf8')) : {}, qs = questoes(), [modo, mil = '140'] = process.argv.slice(2);
const doModo = re => readdirSync(PASTA).filter(f => re.test(f));

if (modo === 'preparar') {
  doModo(/^(entrada|saida)-\d+\.(txt|json)$/).forEach(f => rmSync(join(PASTA, f)));
  const falta = qs.filter(q => vereditos[q.id]?.marca !== marcaDaQuestao(q)).sort((a, b) => a.formato.localeCompare(b.formato) || a.id.localeCompare(b.id));
  const lotes = [[]]; let n = 0;
  for (const q of falta) {
    const t = `#${q.id}\n${q.formato === 'CE' ? 'ITEM (C ou E)' : 'QUESTÃO (A a E)'}: ${[q.comando, q.enunciado].filter(Boolean).join('\n')}${q.alternativas ? '\n' + q.alternativas.map((a, i) => 'ABCDE'[i] + ') ' + a).join('\n') : ''}\nCOMENTÁRIO: ${q.comentario}\n`;
    if (n + t.length > +mil * 1000 && lotes.at(-1).length) { lotes.push([]); n = 0; } lotes.at(-1).push(t); n += t.length;
  }
  if (falta.length) lotes.forEach((l, i) => { writeFileSync(join(PASTA, `entrada-${String(i + 1).padStart(2, '0')}.txt`), l.join('\n')); console.log(`entrada-${String(i + 1).padStart(2, '0')}.txt: ${l.length} questões, ${(l.join('\n').length / 1000).toFixed(0)} mil caracteres`); });
  console.log(`${falta.length} para ler; ${qs.length - falta.length} já lidas`);
} else if (modo === 'juntar') {
  const porId = new Map(qs.map(q => [q.id, q])); let n = 0; const ruins = [];
  for (const f of doModo(/^saida-\d+\.json$/)) {
    const pedidas = new Set([...readFileSync(join(PASTA, f.replace('saida', 'entrada').replace('.json', '.txt')), 'utf8').matchAll(/^#(\S+)$/gm)].map(m => m[1])), veio = JSON.parse(readFileSync(join(PASTA, f), 'utf8'));
    for (const [id, r] of Object.entries(veio)) { const q = porId.get(id), [, l, defeito] = String(r).trim().toUpperCase().match(/^([A-E?])(!?)$/) || []; if (!q || !pedidas.has(id) || !l || !(q.formato === 'CE' ? 'CE?' : 'ABCDE?').includes(l)) { ruins.push(`${f}: ${id} = ${r}`); continue; } vereditos[id] = { leitura: l, marca: marcaDaQuestao(q), ...(defeito ? { defeito: true } : {}) }; pedidas.delete(id); n++; }
    if (pedidas.size) ruins.push(`${f}: faltaram ${pedidas.size} (${[...pedidas].slice(0, 5).join(', ')}…)`);
  }
  for (const id of Object.keys(vereditos)) if (!porId.has(id)) delete vereditos[id];
  writeFileSync(ARQ, JSON.stringify(vereditos)); const lidas = qs.filter(q => vereditos[q.id]?.marca === marcaDaQuestao(q));
  console.log(`${n} leituras guardadas; ${lidas.length} de ${qs.length} em dia; iguais ao gabarito: ${lidas.filter(q => vereditos[q.id].leitura === q.gabarito).length}; diferentes: ${lidas.filter(q => vereditos[q.id].leitura !== q.gabarito && vereditos[q.id].leitura !== '?').length}; "?": ${lidas.filter(q => vereditos[q.id].leitura === '?').length}`);
  if (ruins.length) console.log('conferir:\n  ' + ruins.join('\n  '));
} else console.log('Uso: preparar [mil caracteres por lote] | juntar');
