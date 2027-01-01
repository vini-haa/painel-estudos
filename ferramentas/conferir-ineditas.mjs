// Confere um lote de questões inéditas antes da revisão humana. Regras de escrita: ferramentas/guia-ineditas.md.
//   node ferramentas/conferir-ineditas.mjs <lote.txt> [<outro.txt>…] [--pedido=C,E,E,…]
// Erro reprova (sai com 1). Aviso é para reler: pode estar certo.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lerFonte } from './montar-ineditas.mjs';
import { carregarContexto, palavras, trechosPrivados, validarComentario } from './validar.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), arquivos = process.argv.slice(2).filter(a => !a.startsWith('--')), pedido = process.argv.find(a => a.startsWith('--pedido='))?.slice(9).split(',');
if (!arquivos.length) { console.log('Uso: node ferramentas/conferir-ineditas.mjs <lote.txt> [--pedido=C,E,…]'); process.exit(1); }
const ctx = carregarContexto(), privados = trechosPrivados() || new Map(), leis = new Map(readdirSync(join(RAIZ, 'conteudo/leis')).map(f => [f.slice(0, -5), new Map(JSON.parse(readFileSync(join(RAIZ, 'conteudo/leis', f))).itens.map(i => [i.ancora, i.texto]))]));
const ENTREGA = /(?<!\p{L})(sempre|nunca|jamais|apenas|somente|só|exclusivamente|unicamente|em qualquer hipótese|em nenhuma hipótese|toda e qualquer|qualquer que seja|independentemente de qualquer)(?!\p{L})/iu;
const conta = t => t.replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length, doze = t => { const w = t.toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim().split(' '); return w.slice(0, Math.max(0, w.length - 11)).map((_, i) => w.slice(i, i + 12).join(' ')); };
const parecidas = (a, b) => { const x = new Set(a), y = new Set(b), i = [...x].filter(p => y.has(p)).length; return i / (x.size + y.size - i || 1); };

const erros = [], avisos = [], todas = [];
for (const arq of arquivos) {
  const { questoes, erros: forma } = lerFonte(readFileSync(arq, 'utf8'), basename(arq, '.txt')); erros.push(...forma);
  if (pedido) { const veio = questoes.map(q => q.gabarito); if (veio.join() !== pedido.join()) erros.push(`gabaritos fora do pedido: veio ${veio.join()}; era ${pedido.join()}`); }
  for (const q of questoes) {
    const e = m => erros.push(`${q.id}: ${m}`), a = m => avisos.push(`${q.id}: ${m}`), np = conta(q.enunciado); todas.push(q);
    if (!ctx.topicos.has(q.topico)) e(`assunto ${q.topico} não existe`); if (![1, 2, 3].includes(q.nivel)) e('nível tem de ser 1, 2 ou 3');
    const doTexto = q.refs.map(r => leis.get(r.doc)?.get(r.ancora) || '').join(' ');
    for (const r of q.refs) if (!leis.get(r.doc)?.has(r.ancora)) e(`âncora que não existe: ${r.doc}#${r.ancora}`);
    if (!q.refs.length && ctx.topicos.get(q.topico)?.leitura) e('falta a âncora do artigo');
    if (/\bart(?:igo|\.)?\s*\d/i.test(q.enunciado)) e('o enunciado cita número de artigo');
    if (/\b(?:é correto afirmar|é incorreto afirmar|conforme a lei|de acordo com a lei)\b/i.test(q.enunciado)) e('frase proibida no enunciado');
    if (q.formato === 'CE') {
      if (/\?/.test(q.enunciado)) e('item de Certo ou Errado não é pergunta'); if (!/\.$/.test(q.enunciado)) e('o item não termina com ponto'); if (np < 12 || np > 75) e(`item com ${np} palavras (de 15 a 45; com caso, até 70)`);
      const m = q.enunciado.match(ENTREGA); if (m && !ENTREGA.test(doTexto)) a(`"${m[0]}" pode entregar a resposta (gabarito ${q.gabarito}), e a lei não usa`);
      const nomes = doTexto && parecidas(palavras(q.enunciado), palavras(doTexto)); if (q.gabarito === 'C' && nomes > .8) a('item certo é quase cópia da lei');
    } else {
      const t = q.alternativas.map(conta), num = q.alternativas.map(x => x.replace(/\$|\\,|\{|\}|%|;|\.$/g, '').trim()).map(x => /^-?\d+(?:,\d+)?$/.test(x) ? +x.replace(',', '.') : NaN);
      if (new Set(q.alternativas.map(x => x.toLowerCase())).size < 5) e('alternativas repetidas'); if (Math.max(...t) > 12 && Math.max(...t) > 2.2 * Math.min(...t)) a(`alternativas de tamanho muito diferente (${t.join(', ')} palavras)`);
      if (num.every(x => !Number.isNaN(x)) && num.some((x, i) => i && x <= num[i - 1])) e('números fora de ordem crescente'); const certa = t['ABCDE'.indexOf(q.gabarito)]; if (certa > 12 && certa > 1.5 * (t.reduce((s, x) => s + x, 0) - certa) / 4) a('a certa é bem mais comprida que as outras');
    }
    const nc = conta(q.comentario); if (nc > 70) e(`comentário com ${nc} palavras (até 60)`); if (/\bitem (?:est[áa] )?(?:certo|errado|correto|incorreto)\b|\bgabarito\b/i.test(q.comentario)) e('o comentário diz "item certo", "item errado" ou "gabarito"');
    for (const x of validarComentario({ ...q, situacao: 'ok' }, ctx)) e(`comentário: ${x.regra}: ${x.msg}`);
    const copia = [q.enunciado, ...(q.alternativas || [])].flatMap(doze).find(c => privados.has(c)); if (copia) e(`12 palavras iguais às da questão ${privados.get(copia)}: "${copia}"`);
  }
}
for (let i = 0; i < todas.length; i++) for (let k = i + 1; k < todas.length; k++) { const s = parecidas(palavras(todas[i].enunciado), palavras(todas[k].enunciado)); if (s > .55) avisos.push(`${todas[i].id} e ${todas[k].id} são muito parecidas (${Math.round(s * 100)}%)`); }
const media = g => { const l = todas.filter(q => q.formato === 'CE' && q.gabarito === g).map(q => conta(q.enunciado)); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0; }, mc = media('C'), me = media('E');
if (mc && me && Math.max(mc, me) > 1.25 * Math.min(mc, me)) avisos.push(`os itens ${mc > me ? 'certos' : 'errados'} são mais compridos (${mc.toFixed(0)} palavras contra ${Math.min(mc, me).toFixed(0)}): o tamanho entrega a resposta`);
const por = (k, l = todas) => Object.entries(l.reduce((o, q) => ({ ...o, [q[k]]: (o[q[k]] || 0) + 1 }), {})).sort().map(x => x.join(': ')).join(', ');
console.log(`${todas.length} questões | gabarito ${por('gabarito')} | nível ${por('nivel')}`); avisos.forEach(x => console.log('aviso ' + x)); erros.forEach(x => console.log('ERRO  ' + x));
console.log(erros.length ? `\n${erros.length} erro(s)` : '\nsem erros'); process.exit(erros.length ? 1 : 0);
