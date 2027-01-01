// Assuntos do dia: agrupamento, cor do histórico, resumo de cada assunto e sorteio que não deixa assunto de fora.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { faixaDoAssunto, reunirAssuntos } from '../js/regras/assuntos.js';
import { sortear } from '../js/regras/blocos.js';

const ler = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8')), taxonomia = ler('conteudo/taxonomia.json'), cronograma = ler('conteudo/cronograma/bacen-anpd-2027.json'), catalogo = ler('conteudo/catalogo.json');
const topicos = taxonomia.disciplinas.flatMap(d => d.topicos.map(t => ({ ...t, id: `${d.id}/${t.id}`, d: d.id, t: t.id })));
const questoes = (...pares) => pares.flatMap(([topico, n, feitas = 0]) => Array.from({ length: n }, (_, i) => ({ topico, feita: i < feitas })));

test('assuntos: a cor segue a porcentagem que aparece na tela', () => {
  const faixas = [[0, 0, 'novo'], [1, 1, 'cedo'], [4, 4, 'cedo'], [5, 3, 'meio'], [10, 7, 'sim'], [10, 5, 'meio'], [10, 4, 'nao'], [23, 16, 'sim'], [99, 49, 'nao'], [200, 139, 'sim'], [200, 138, 'meio']];   // 16/23 = 69,6%, que a tela mostra como 70%
  for (const [n, certas, f] of faixas) assert.equal(faixaDoAssunto({ n, certas }), f, `${certas} de ${n}`);
});
test('assuntos: blocos comuns viram uma lista só, na ordem do dia, e o assunto repetido soma', () => {
  const r = reunirAssuntos([{ id: 'a', topicos: ['x', 'y'], questoes: questoes(['x', 4, 1], ['y', 2]), qtd: 6 }, { id: 'b', topicos: ['z', 'x'], questoes: questoes(['z', 3, 3], ['x', 5, 2]), qtd: 8 }]);
  assert.deepEqual(r, { normais: [{ topico: 'x', feitas: 3, total: 9 }, { topico: 'y', feitas: 0, total: 2 }, { topico: 'z', feitas: 3, total: 3 }], mistos: [] });
});
test('assuntos: assunto sem questão no sorteio não aparece; sem o banco, aparece sem a conta', () => {
  assert.deepEqual(reunirAssuntos([{ id: 'a', topicos: ['x', 'y'], questoes: questoes(['y', 3]), qtd: 3 }]).normais, [{ topico: 'y', feitas: 0, total: 3 }]);
  assert.deepEqual(reunirAssuntos([{ id: 'a', topicos: ['x', 'y'], questoes: null, qtd: 6 }, { id: 'b', topicos: ['z'], questoes: null, qtd: 10 }]).normais, [{ topico: 'x', feitas: 0, total: null }, { topico: 'y', feitas: 0, total: null }, { topico: 'z', feitas: 0, total: 10 }]);
});
test('assuntos: bloco misto mostra os quatro que mais pesam e guarda os outros', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'], peso = { a: 1, b: 5, c: 2, d: 5, e: 3, f: 1, g: 4 }, bloco = { id: 'm', topicos: ids, questoes: questoes(...ids.map(t => [t, 1])), qtd: 7 };
  const [m] = reunirAssuntos([bloco], (b, t) => peso[t]).mistos; assert.deepEqual(m.principais.map(x => x.topico), ['b', 'd', 'g', 'e']); assert.deepEqual(m.outros.map(x => x.topico), ['c', 'a', 'f']); assert.deepEqual([m.assuntos, m.questoes], [7, 7]);
  // um só de sobra entra junto; assunto que já está num bloco comum não se repete
  assert.equal(reunirAssuntos([{ ...bloco, topicos: ids.slice(0, 5), questoes: questoes(...ids.slice(0, 5).map(t => [t, 1])) }]).mistos[0].principais.length, 5);
  const junto = reunirAssuntos([bloco, { id: 'n', topicos: ['b'], questoes: questoes(['b', 6]), qtd: 6 }], (b, t) => peso[t]); assert.deepEqual(junto.normais, [{ topico: 'b', feitas: 0, total: 7 }]); assert.ok(![...junto.mistos[0].principais, ...junto.mistos[0].outros].some(x => x.topico === 'b'));
});
test('assuntos: o mesmo assunto em dois blocos mistos do dia fica num cartão só, com a conta somada', () => {
  const r = reunirAssuntos([{ id: 'f1', topicos: ['a', 'b'], naOrdem: true, questoes: questoes(['a', 2, 1], ['b', 2]), qtd: 4 }, { id: 'f2', topicos: ['b', 'c'], naOrdem: true, questoes: questoes(['b', 3, 3], ['c', 1]), qtd: 4 }]);
  assert.deepEqual(r.mistos.map(m => m.principais), [[{ topico: 'a', feitas: 1, total: 2 }, { topico: 'b', feitas: 3, total: 5 }], [{ topico: 'c', feitas: 0, total: 1 }]]);
});
test('assuntos: "Seus pontos fracos" mantém a ordem em que veio', () => {
  const ids = ['a', 'b', 'c'], [m] = reunirAssuntos([{ id: 'f', topicos: ids, naOrdem: true, questoes: questoes(...ids.map(t => [t, 2])), qtd: 6 }], (b, t) => t.charCodeAt(0)).mistos; assert.deepEqual(m.principais.map(x => x.topico), ids);
});
test('assuntos: cada um dos assuntos tem um foco curto e onde ler', () => {
  const vistos = new Set(); for (const t of topicos) {
    assert.ok(t.foco?.length >= 25 && t.foco.length <= 90, `${t.id}: ${t.foco?.length} caracteres`); assert.match(t.foco, /^[\p{Lu}k].*[^.]\.$/u, t.id); assert.ok(!/[*`$<>]|\s{2}/.test(t.foco), t.id); assert.ok(!vistos.has(t.foco), t.id); vistos.add(t.foco);
    assert.ok(catalogo.documentos.find(x => x.id === 'ficha-' + t.d)?.partes?.[t.t] || t.leitura, `${t.id} sem ficha e sem lei`);
  }
});

const banco = (...pares) => pares.flatMap(([topico, n, apoio, formato = 'CE']) => Array.from({ length: n }, (_, i) => ({ id: `${topico}-${formato}-${apoio || 's'}${i}`, topico, formato, situacao: 'ok', apoio: apoio || null })));
test('sorteio: questões do mesmo texto não tiram a vez dos outros assuntos', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'], qs = banco(['a', 8, 'T1'], ['b', 6, 'T1'], ['c', 5, 'T2'], ['d', 3], ['e', 3]), sai = qtd => sortear({ id: 'diag', topicos: ids, formato: 'CE', qtd }, qs, new Map()).map(id => qs.find(q => q.id === id));
  assert.deepEqual([...new Set(sai(5).map(q => q.topico))].sort(), ids); assert.deepEqual([...new Set(sai(7).map(q => q.topico))].sort(), ids); for (const n of [5, 7, 12, 25]) { const l = sai(n); assert.equal(l.length, n); assert.equal(new Set(l.map(q => q.id)).size, n); }
});
test('sorteio: quando sobra vaga, as do mesmo texto continuam juntas', () => {
  const qs = banco(['a', 6, 'T1'], ['a', 20], ['b', 20]), l = sortear({ id: 'x1', topicos: ['a', 'b'], formato: 'CE', qtd: 12 }, qs.filter(q => q.topico === 'b' || q.apoio), new Map()); assert.equal(l.filter(id => id.includes('T1')).length, 6); const onde = l.map((id, i) => id.includes('T1') ? i : -1).filter(i => i >= 0); assert.equal(onde.at(-1) - onde[0], 5);
});
test('sorteio: se não cabe um de cada, começa pelos assuntos menos respondidos', () => {
  const ids = ['a', 'b', 'c', 'd'], qs = banco(...ids.map(t => [t, 5])), feita = new Map(['a', 'b'].map(t => [`${t}-CE-s0`, { correta: true, respondida_em: '2027-01-01' }]));
  assert.deepEqual(new Set(sortear({ id: 'p2', topicos: ids, formato: 'CE', qtd: 2 }, qs, feita).map(id => id[0])), new Set(['c', 'd']));
});
test('cronograma: todo diagnóstico tem assuntos da taxonomia, com foco', () => { const mistos = Object.values(cronograma.dias).flat().filter(b => b.topicos?.length >= 5); assert.ok(mistos.length >= 4); for (const t of mistos.flatMap(b => b.topicos)) assert.ok(topicos.find(x => x.id === t)?.foco, t); });
