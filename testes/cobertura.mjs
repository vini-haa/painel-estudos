// Simula o sorteio real, dia a dia, e diz em que blocos o banco ainda não alcança.
// Uso: node testes/cobertura.mjs [até AAAA-MM-DD] [--resumo]   (--resumo: só o total e o que falta por tópico)
import { readFileSync } from 'node:fs';
import { sortear } from '../js/regras/blocos.js';
const ler = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const qs = ler('acervo/banco/indice.json').arquivos.flatMap(a => ler('acervo/banco/' + a.caminho).questoes), c = ler('conteudo/cronograma/bacen-anpd-2027.json');
const resumo = process.argv.includes('--resumo'), ate = process.argv.slice(2).find(x => /^\d{4}-/.test(x)) || '2027-01-17', vistas = new Map(), t = { CE: [0, 0], AE: [0, 0] }, falta = {};
for (const [d, bs] of Object.entries(c.dias).sort()) {
  if (d > ate) break;
  for (const b of bs) {
    if (b.tipo !== 'questoes' || b.adaptativo) continue;
    const l = sortear(b, qs, vistas), n = l.filter(id => !vistas.has(id)).length; t[b.formato][0] += b.qtd; t[b.formato][1] += n;
    if (n < b.qtd) { const k = b.formato + ' ' + b.topicos.map(x => x.split('/')[1]).join('+'); falta[k] = (falta[k] || 0) + b.qtd - n; if (!resumo) console.log(`${d} ${b.id} ${b.formato} ${b.topicos.map(x => x.split('/')[1]).join('+').slice(0, 70)}: ${n} novas de ${b.qtd}`); }
    l.forEach(id => vistas.set(id, { correta: true, respondida_em: d }));
  }
}
if (resumo) console.log(Object.entries(falta).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}: faltam ${n}`).join('\n'));
const pct = ([a, b]) => `${b} de ${a} (${Math.round(b / a * 100)}%)`, soma = [t.CE[0] + t.AE[0], t.CE[1] + t.AE[1]];
console.log(`até ${ate}: ${soma[1]} questões novas para ${soma[0]} previstas (${Math.round(soma[1] / soma[0] * 100)}%) | C/E ${pct(t.CE)} | A–E ${pct(t.AE)}`);
