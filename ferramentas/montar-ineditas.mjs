// acervo/ineditas/fonte/*.txt -> acervo/ineditas/*.json
// Formato:  ! comando do grupo (C/E)      "!" sozinho = daqui em diante sem comando (A–E)
//           @ disciplina/topico GABARITO doc#ancora[,doc#ancora]|- nivel
//           enunciado...   a) ... e) ...   > comentário
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PASTA = join(dirname(fileURLToPath(import.meta.url)), '../acervo/ineditas');
let total = 0; const erros = [], letras = {};
for (const f of readdirSync(join(PASTA, 'fonte')).filter(f => f.endsWith('.txt'))) {
  const base = f.slice(0, -4), questoes = []; let comando = null, q = null, parte = null, n = 0;
  const fechar = () => {
    if (!q) return;
    q.enunciado = q.enunciado.trim(); q.comentario = q.comentario.trim();
    if (q.alternativas) q.alternativas = q.alternativas.map(a => a.trim());
    const ae = !!q.alternativas; q.formato = ae ? 'AE' : 'CE'; if (ae) q.comando = null; else if (!q.comando) erros.push(`${q.id}: C/E sem comando`);
    if (ae && q.alternativas.length !== 5) erros.push(`${q.id}: ${q.alternativas.length} alternativas`);
    if (!(ae ? 'ABCDE' : 'CE').includes(q.gabarito)) erros.push(`${q.id}: gabarito ${q.gabarito}`);
    if (q.enunciado.length < 20 || q.comentario.length < 30) erros.push(`${q.id}: texto curto`);
    (letras[q.formato] ||= {})[q.gabarito] = (letras[q.formato][q.gabarito] || 0) + 1; questoes.push(q); q = null;
  };
  let cerca = false;
  for (const l of readFileSync(join(PASTA, 'fonte', f), 'utf8').replace(/\r/g, '').split('\n')) {
    if (!cerca && l.startsWith('!')) { fechar(); comando = l.slice(1).trim() || null; continue; }
    if (!cerca && l.startsWith('@ ')) {
      fechar(); const [topico, gabarito, refs, nivel] = l.slice(2).trim().split(/\s+/);
      q = { id: `in-${base}-${String(++n).padStart(3, '0')}`, topico, gabarito, nivel: +nivel, refs: refs === '-' ? [] : refs.split(',').map(r => ({ doc: r.split('#')[0], ancora: r.split('#')[1] })), comando, apoio: null, enunciado: '', alternativas: null, comentario: '' };
      parte = 'enunciado'; continue;
    }
    if (!q) { if (l.trim()) erros.push(`${f}: linha solta "${l.slice(0, 40)}"`); continue; }
    let t = l, m;
    if (!cerca && l.startsWith('> ')) { parte = 'comentario'; t = l.slice(2); }
    else if (!cerca && parte !== 'comentario' && (m = l.match(/^([a-e])\) ?(.*)$/)) && (q.alternativas?.length || 0) === 'abcde'.indexOf(m[1])) { (q.alternativas ||= []).push(''); parte = 'alternativa'; t = m[2]; }
    if ((t.match(/```/g) || []).length % 2) cerca = !cerca;
    if (parte === 'alternativa') q.alternativas[q.alternativas.length - 1] += t + '\n'; else q[parte] += t + '\n';
  }
  fechar(); writeFileSync(join(PASTA, base + '.json'), JSON.stringify({ questoes }, null, 1)); total += questoes.length;
}
console.log(`${total} inéditas | gabaritos: ${Object.entries(letras).map(([k, v]) => `${k} ${Object.entries(v).sort().map(x => x.join(' ')).join(', ')}`).join(' | ')}`);
if (erros.length) { console.log(erros.map(e => 'ERRO  ' + e).join('\n')); process.exit(1); }
