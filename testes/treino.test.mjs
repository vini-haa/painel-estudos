// Acertos frágeis, ritmo de prova e quantos itens cada assunto vale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deDecorar, filaFragil, LIMITE_MIN, situacaoFragil } from '../js/regras/frageis.js';
import { minSeg, RITMO, ritmoDe } from '../js/regras/ritmo.js';
import { combina, itensDoTopico } from '../js/regras/pontuacao.js';

const ler = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8')), provas = ['anpd', 'bacen'].map(x => ler(`conteudo/concursos/${x}-2027.json`)), topicos = ler('conteudo/taxonomia.json').disciplinas.flatMap(d => d.topicos.map(t => `${d.id}/${t.id}`));
/** "certo em dúvida no dia 4": r(4, true, 2). Meio-dia, para o fuso não mudar o dia. */
const r = (dia, correta, nivel = 1) => ({ correta, nivel, respondida_em: `2027-01-${String(dia).padStart(2, '0')}T15:00:00.000Z` });
const item = (id, x = {}) => ({ q: { id, formato: 'CE' }, data: '2027-01-10', peso: 2, decorar: false, ...x });

test('frágeis: volta em 3, 7 e 15 dias enquanto o acerto for sem certeza', () => {
  assert.deepEqual(situacaoFragil([r(4, true, 2)]), { vezes: 1, data: '2027-01-07' }); assert.deepEqual(situacaoFragil([r(4, true, 3)]), { vezes: 1, data: '2027-01-07' });
  assert.deepEqual(situacaoFragil([r(4, true, 2), r(7, true, 3)]), { vezes: 2, data: '2027-01-14' }); assert.deepEqual(situacaoFragil([r(4, true, 2), r(7, true, 2), r(14, true, 2)]), { vezes: 3, data: '2027-01-29' });
  assert.equal(situacaoFragil([r(1, true, 2), r(2, true, 2), r(3, true, 2), r(10, true, 2)]).data, '2027-01-25', 'da quarta em diante continua em 15 dias');
});
test('frágeis: sai da fila quando acerta com certeza, e o erro vai para o caderno', () => {
  assert.equal(situacaoFragil([r(4, true, 2), r(7, true, 1)]), null); assert.equal(situacaoFragil([r(4, true, 2), r(7, false, 2)]), null); assert.equal(situacaoFragil([r(4, null, null)]), null); assert.equal(situacaoFragil([r(4, true, null)]), null, 'resposta antiga, sem nível guardado');
  assert.deepEqual(situacaoFragil([r(4, true, 2), r(7, false, 1), r(9, true, 2)]), { vezes: 1, data: '2027-01-12' }, 'depois de errar, a conta recomeça');
});
test('frágeis: cabe em cinco minutos, e o que pesa mais, é de decorar ou está atrasado vai na frente', () => {
  const f = filaFragil(Array.from({ length: 12 }, (_, i) => item('q' + String(i).padStart(2, '0'))), '2027-01-10'); assert.deepEqual([f.hoje.length, f.minutos, f.sobram, f.futuros], [5, 5, 7, 0]);
  const ae = filaFragil(Array.from({ length: 6 }, (_, i) => item('a' + i, { q: { id: 'a' + i, formato: 'AE' } })), '2027-01-10'); assert.equal(ae.hoje.length, 3); assert.equal(ae.minutos, 5); assert.ok(LIMITE_MIN === 5);
  const ordem = l => filaFragil(l, '2027-01-10').hoje.map(x => x.q.id).join(); assert.equal(ordem([item('a-leve', { peso: 1 }), item('b-pesa', { peso: 4 })]), 'b-pesa,a-leve'); assert.equal(ordem([item('comum'), item('z-decorar', { decorar: true })]), 'z-decorar,comum'); assert.equal(ordem([item('a-hoje'), item('b-atrasada', { data: '2027-01-02' })]), 'b-atrasada,a-hoje');   // empate sairia em ordem alfabética: os nomes vão ao contrário
  assert.deepEqual(filaFragil([item('depois', { data: '2027-01-11' })], '2027-01-10'), { hoje: [], minutos: 1, sobram: 0, futuros: 1 });
});
test('frágeis: prazo, artigo da LGPD ou do Regimento e fórmula são de decorar', () => {
  const q = (x = {}) => ({ topico: 'portugues/coesao', comentario: 'O pronome retoma o nome anterior.', refs: [], ...x });
  assert.equal(deDecorar(q()), false); assert.equal(deDecorar(q({ refs: [{ doc: 'lgpd', ancora: 'art-7' }] })), true); assert.equal(deDecorar(q({ refs: [{ doc: 'r36-2026', ancora: 'art-3' }] })), true); assert.equal(deDecorar(q({ refs: [{ doc: 'l8112', ancora: 'art-3' }] })), false);
  for (const c of ['O prazo é de 15 dias.', 'São três meses para recorrer.', 'Em 2 (dois) anos, prescreve.', 'A comunicação sai em 72 horas.']) assert.equal(deDecorar(q({ comentario: c })), true, c); for (const c of ['Há 15 questões.', 'No dia a dia, é comum.', 'Meses depois, mudou.']) assert.equal(deDecorar(q({ comentario: c })), false, c);
  assert.equal(deDecorar(q({ topico: 'estatistica/descritiva' })), true); assert.equal(deDecorar(q({ topico: 'programacao/r-base' })), true); assert.equal(deDecorar(q({ topico: 'programacao/python' })), false); assert.equal(deDecorar({ topico: 'portugues/coesao' }), false, 'questão sem comentário nem referência');
});
test('ritmo: a referência é a da prova, e a média ignora pausa e resposta sem tempo', () => {
  assert.deepEqual(RITMO, { AE: 200, CE: 110 }); assert.deepEqual([minSeg(RITMO.AE), minSeg(RITMO.CE), minSeg(45), minSeg(60), minSeg(605)], ['3min20', '1min50', '45 s', '1min00', '10min05']);
  assert.deepEqual(ritmoDe([{ formato: 'CE', tempo_seg: 60 }, { formato: 'CE', tempo_seg: 90 }, { formato: 'CE', tempo_seg: 0 }, { formato: 'CE', tempo_seg: null }]), [{ formato: 'CE', n: 2, media: 75, prova: 110 }]);
  assert.deepEqual(ritmoDe([{ formato: 'AE', tempo_seg: 1800 }, { formato: 'CE', tempo_seg: 30 }]).map(x => [x.formato, x.media]), [['AE', 600], ['CE', 30]], 'mais de 10 minutos conta como 10'); assert.deepEqual(ritmoDe([]), []);
});
test('peso: os itens de cada grupo do edital se dividem pelos assuntos dele, sem sobrar nem faltar', () => {
  for (const c of provas) for (const g of c.partes.flatMap(p => p.grupos)) { const so = { partes: [{ grupos: [g] }] }, soma = topicos.filter(t => combina(t, g.topicos)).reduce((s, t) => s + itensDoTopico(so, t, topicos), 0); assert.ok(Math.abs(soma - g.itens) < 1e-9, `${c.nome}, ${g.nome}: ${soma} de ${g.itens}`); }
  for (const c of provas) { const total = c.partes.flatMap(p => p.grupos).reduce((s, g) => s + g.itens, 0), soma = topicos.reduce((s, t) => s + itensDoTopico(c, t, topicos), 0); assert.ok(Math.abs(total - soma) < 1e-6, `${c.nome}: ${soma} de ${total}`); }
});
