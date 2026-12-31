// Confere os arquivos acervo/bruto/<prova>.parteN.json contra o caderno e o gabarito oficial.
// Uso: node ferramentas/conferir-bruto.mjs <prova> [<prova> ...]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const BRUTO = join(RAIZ, 'acervo/bruto');
const taxonomia = JSON.parse(readFileSync(join(RAIZ, 'conteudo/taxonomia.json'), 'utf8'));
const TOPICOS = new Set(taxonomia.disciplinas.flatMap(d => d.topicos.map(t => `${d.id}/${t.id}`)));

const palavras = s => (s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/-\s*\n\s*/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
const temEspecial = s => /\$|```|^\s*\|/m.test(s || '');

export function carregar(prova) {
  const partes = readdirSync(BRUTO).filter(f => f.startsWith(prova + '.parte') && f.endsWith('.json')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const apoios = {}, questoes = [];
  partes.forEach((f, i) => {
    const d = JSON.parse(readFileSync(join(BRUTO, f), 'utf8'));
    for (const [k, v] of Object.entries(d.apoios || {})) apoios[`p${i + 1}-${k}`] = v;
    for (const q of d.questoes) questoes.push({ ...q, apoio: q.apoio ? `p${i + 1}-${q.apoio}` : null, _arquivo: f });
  });
  return { partes, apoios, questoes };
}

function conferir(prova) {
  const erros = [], avisos = [];
  const gab = JSON.parse(readFileSync(join(BRUTO, prova + '.gabarito.json'), 'utf8'));
  const bruto = readFileSync(join(BRUTO, prova + '.txt'), 'utf8');
  const formato = /FORMATO CE/.test(bruto) ? 'CE' : 'AE';
  // hífen no fim da linha pode ser da palavra (pós-processamento) ou só da quebra: aceita os dois
  const fonte = palavras(bruto).join(" ") + " # " + palavras(bruto.replace(/-\s*\n/g, "- ")).join(" ");
  const { partes, apoios, questoes } = carregar(prova);
  if (!partes.length) return { erros: ['nenhum arquivo .parteN.json'], avisos, resumo: '' };

  const fiel = (txt, onde) => {
    const p = palavras(txt); if (p.length < 4) return;
    let ok = 0, total = 0;
    for (let i = 0; i + 4 <= p.length; i++) { total++; if (fonte.includes(p.slice(i, i + 4).join(' '))) ok++; }
    const taxa = ok / total;
    if (taxa < 0.9) (temEspecial(txt) ? avisos : erros).push(`${onde}: só ${(taxa * 100).toFixed(0)}% do texto bate com o caderno${temEspecial(txt) ? ' (tem fórmula, código ou tabela: confira no PDF)' : ''}`);
  };

  const vistos = new Set(), usados = new Set(), porTopico = {};
  for (const q of questoes) {
    const id = `questão ${q.n}`;
    if (!(q.n in gab)) { erros.push(`${id}: número não existe no gabarito`); continue; }
    if (vistos.has(q.n)) erros.push(`${id}: repetida`);
    vistos.add(q.n);
    if (gab[q.n] === 'ANULADA') { erros.push(`${id}: foi anulada, tire do arquivo`); continue; }
    if (q.util === false) { if (!q.fora) erros.push(`${id}: util=false sem "fora"`); continue; }
    if (!TOPICOS.has(q.topico)) erros.push(`${id}: tópico inexistente "${q.topico}"`);
    porTopico[q.topico] = (porTopico[q.topico] || 0) + 1;
    if (!q.enunciado || q.enunciado.length < 12) erros.push(`${id}: enunciado vazio ou curto`);
    if (!q.comentario || q.comentario.length < 30) erros.push(`${id}: comentário vazio ou curto`);
    if (q.comentario && q.comentario.length > 700) avisos.push(`${id}: comentário longo (${q.comentario.length} caracteres)`);
    if (formato === 'CE') {
      if (q.alternativas) erros.push(`${id}: C/E não tem alternativas`);
      if (!q.comando || !/julgue|assertiva|item/i.test(q.comando)) erros.push(`${id}: falta o comando "julgue…"`);
      if (/julgue (o|os) (pr[óo]xim|ite|segu)/i.test(q.enunciado)) erros.push(`${id}: o comando do grupo seguinte ficou grudado no enunciado`);
      fiel(q.comando, `${id} comando`);
    } else {
      if (!Array.isArray(q.alternativas) || q.alternativas.length !== 5 || q.alternativas.some(a => !String(a).trim())) erros.push(`${id}: precisa de 5 alternativas`);
      else q.alternativas.forEach((a, i) => { if (/^\s*\(?[A-E]\)/.test(a)) erros.push(`${id}: tire a letra da alternativa ${'ABCDE'[i]}`); fiel(a, `${id} alternativa ${'ABCDE'[i]}`); });
    }
    fiel(q.enunciado, `${id} enunciado`);
    if (q.apoio) { usados.add(q.apoio); if (!apoios[q.apoio]) erros.push(`${id}: apoio "${q.apoio}" não existe no mesmo arquivo`); }
    for (const r of q.refs || []) if (!r.doc || !/^(art|anexo|cap)-[a-z0-9-]+$/.test(r.ancora || '')) erros.push(`${id}: ref malformada ${JSON.stringify(r)}`);
    if (![1, 2, 3].includes(q.nivel)) erros.push(`${id}: nivel deve ser 1, 2 ou 3`);
    if (!['ok', 'desatualizada'].includes(q.situacao)) erros.push(`${id}: situacao inválida`);
    if (q.conferir) avisos.push(`${id}: CONFERIR: ${q.conferir}`);
    const tudo = [q.enunciado, ...(q.alternativas || []), q.comando || '', apoios[q.apoio] || ''].join(' ');
    if (/[-�ഀ-෿܀-ݿ]/.test(tudo)) erros.push(`${id}: símbolo estragado pela extração`);
  }
  for (const [k, v] of Object.entries(apoios)) { if (!usados.has(k)) avisos.push(`apoio ${k} não é usado`); fiel(v, `apoio ${k}`); }
  const faltam = Object.keys(gab).map(Number).filter(n => gab[n] !== 'ANULADA' && !vistos.has(n));
  if (faltam.length) erros.push(`faltam as questões ${faltam.join(', ')}`);
  const uteis = questoes.filter(q => q.util !== false).length;
  return { erros, avisos, resumo: `${prova}: ${uteis} úteis, ${questoes.length - uteis} fora, ${Object.values(gab).filter(g => g === 'ANULADA').length} anuladas`, porTopico };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').pop())) {
  let ruim = 0;
  for (const p of process.argv.slice(2)) {
    if (!existsSync(join(BRUTO, p + '.gabarito.json'))) { console.log(`${p}: prova desconhecida`); ruim++; continue; }
    const r = conferir(p);
    console.log(r.resumo);
    if (r.porTopico) console.log('  tópicos: ' + Object.entries(r.porTopico).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${n}`).join(', '));
    r.erros.forEach(e => console.log('  ERRO  ' + e));
    r.avisos.forEach(a => console.log('  aviso ' + a));
    ruim += r.erros.length;
    console.log(r.erros.length ? `  ${r.erros.length} erro(s) para corrigir` : '  sem erros');
  }
  process.exit(ruim ? 1 : 0);
}
