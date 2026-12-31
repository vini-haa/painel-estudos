// Consulta rápida ao texto das leis e fichas do app, com as âncoras usadas em "refs".
// node ferramentas/ver-lei.mjs                        lista as normas
// node ferramentas/ver-lei.mjs lgpd art-7 art-11      mostra os artigos inteiros
// node ferramentas/ver-lei.mjs lgpd "legítimo interesse"   procura nas palavras da norma (sem ligar para acento)
// node ferramentas/ver-lei.mjs tudo "prazo recursal"  procura em todas
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), LEIS = join(RAIZ, 'conteudo/leis'), FICHAS = join(RAIZ, 'conteudo/fichas');
const ler = id => JSON.parse(readFileSync(id.startsWith('ficha-') ? join(FICHAS, id.slice(6) + '.json') : join(LEIS, id + '.json'), 'utf8'));
const plano = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const linha = i => `${i.ancora}  ${i.rotulo || ''} ${String(i.texto || '').replace(/\s+/g, ' ')}`.trim();
const [doc, ...termos] = process.argv.slice(2);

if (!doc) {
  for (const f of readdirSync(LEIS)) { const d = ler(f.replace('.json', '')); console.log(`${d.id.padEnd(9)} ${d.titulo}: ${d.sobre || ''}`); }
} else if (doc === 'tudo') {
  const palavras = termos.map(plano).join(' ').split(' ').filter(Boolean);
  for (const f of readdirSync(LEIS)) for (const i of ler(f.replace('.json', '')).itens) if (palavras.every(p => plano(i.texto).includes(p))) console.log(`${f.replace('.json', '')}#${linha(i).slice(0, 320)}`);
} else {
  const d = ler(doc);
  for (const t of termos.length ? termos : ['']) {
    const achou = /^(art|anexo|cap)-/.test(t) ? d.itens.filter(i => i.ancora === t || i.ancora.startsWith(t + '-')) : d.itens.filter(i => plano(t).split(' ').filter(Boolean).every(p => plano(i.texto).includes(p)));
    console.log(achou.length ? achou.slice(0, 60).map(linha).join('\n') : `nada para "${t}" em ${doc}`);
  }
}
