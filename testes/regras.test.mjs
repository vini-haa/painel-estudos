// node --test testes/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { domingoSeguinte, somaDias, segundaDe, diasEntre } from '../js/regras/datas.js';
import { contar, pontuar, projetar, parteDoTopico, partesDaProva, notaDiscursiva, pesoDoTopico } from '../js/regras/pontuacao.js';
import { situacaoDoErro, filaDeRevisao } from '../js/regras/revisao.js';
import { sortear, ajustarQuantidade, agruparApoio } from '../js/regras/blocos.js';

const ler = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const anpd = ler('conteudo/concursos/anpd-2027.json'), bacen = ler('conteudo/concursos/bacen-2027.json');
const taxonomia = ler('conteudo/taxonomia.json');
const provas = [{ id: 'bacen-2027', data: '2027-04-11' }, { id: 'anpd-2027', data: '2027-04-18' }];
const inicioReta = '2027-04-05';
const rep = (n, r) => Array.from({ length: n }, () => ({ ...r }));
const as = (dia, hora = '12:00') => new Date(`${dia}T${hora}:00`).toISOString();

test('datas: domingo seguinte é sempre depois, mesmo se hoje é domingo', () => {
  assert.equal(domingoSeguinte('2027-01-04'), '2027-01-10'); // segunda
  assert.equal(domingoSeguinte('2027-01-09'), '2027-01-10'); // sábado
  assert.equal(domingoSeguinte('2027-01-10'), '2027-01-17'); // domingo
  assert.equal(segundaDe('2027-01-10'), '2027-01-04');
  assert.equal(somaDias('2027-02-28', 1), '2027-03-01');
  assert.equal(diasEntre('2026-12-30', '2027-04-11'), 102);
});

test('Cebraspe: errado anula certo e branco não muda a nota', () => {
  const c = contar([...rep(12, { correta: true }), ...rep(5, { correta: false }), ...rep(3, { correta: null })]);
  assert.deepEqual([c.itens, c.liquido, c.taxa, c.taxaBranco], [20, 7, 0.6, 0.15]);
});

test('ANPD: mínimos do edital (10 básicos, 21 específicos, 36 no total)', () => {
  const prova = (b, be, e, ee) => [
    ...rep(b, { parte: 'basicos', correta: true }), ...rep(be, { parte: 'basicos', correta: false }), ...rep(50 - b - be, { parte: 'basicos', correta: null }),
    ...rep(e, { parte: 'especificos', correta: true }), ...rep(ee, { parte: 'especificos', correta: false }), ...rep(70 - e - ee, { parte: 'especificos', correta: null })];
  let r = pontuar(anpd, prova(20, 10, 40, 14)); // 10 + 26 = 36
  assert.equal(r.total, 36); assert.ok(r.passou);
  r = pontuar(anpd, prova(20, 10, 38, 17)); // 10 + 21 = 31: passa nas partes, cai no total
  assert.ok(r.partes.every(p => p.passou)); assert.ok(!r.passou);
  r = pontuar(anpd, prova(19, 10, 60, 5)); // básicos 9
  assert.ok(!r.partes[0].passou); assert.ok(!r.passou);
});

test('BACEN: errar não desconta; mínimos 15 e 30', () => {
  const r = pontuar(bacen, [...rep(15, { parte: 'gerais', correta: true }), ...rep(15, { parte: 'gerais', correta: false }),
    ...rep(30, { parte: 'especificos', correta: true }), ...rep(30, { parte: 'especificos', correta: false })]);
  assert.equal(r.total, 45); assert.ok(r.passou);
});

test('simulado menor usa mínimo proporcional', () => {
  const r = pontuar(bacen, [...rep(5, { parte: 'gerais', correta: true }), ...rep(5, { parte: 'gerais', correta: false })]);
  assert.equal(r.partes[0].minimo, 5); assert.ok(r.partes[0].passou);
});

test('projeção ignora grupo com pouca amostra e avisa a cobertura', () => {
  const t = [...rep(20, { formato: 'AE', topico: 'portugues/coesao', correta: true }), ...rep(3, { formato: 'AE', topico: 'ingles/interpretacao-textos', correta: false }),
    ...rep(20, { formato: 'CE', topico: 'portugues/coesao', correta: false })];
  const p = projetar(bacen, t);
  assert.equal(p.partes[0].nota, 30); assert.ok(Math.abs(p.partes[0].cobertura - 1 / 3) < 1e-9);
  assert.equal(p.partes[1].nota, null); assert.equal(p.total, null);
});

test('concursos: itens dos grupos somam a prova e todos os tópicos existem', () => {
  const topicos = taxonomia.disciplinas.flatMap(d => d.topicos.map(t => `${d.id}/${t.id}`));
  for (const c of [anpd, bacen]) for (const p of c.partes) {
    assert.equal(p.grupos.reduce((s, g) => s + g.itens, 0), p.itens, `${c.id} ${p.id}`);
    for (const g of p.grupos) for (const t of g.topicos) assert.ok(t.endsWith('/*') ? topicos.some(x => x.startsWith(t.slice(0, -1))) : topicos.includes(t), `${c.id}: ${t}`);
  }
  const semProva = topicos.filter(t => !parteDoTopico(anpd, t) && !parteDoTopico(bacen, t));
  assert.deepEqual(semProva, []);
});

test('simulado: tópico que cai nas duas partes é contado pela posição', () => {
  const q = (topico, parte) => ({ topico, parte });
  const lista = [q('portugues/coesao'), q('regulacao/agencias'), q('protecao-de-dados/lgpd-direitos'), q('estatistica/descritiva'), q('economia/microeconomia'), q('regulacao/agencias'), q('regulacao/teorias')];
  assert.deepEqual(partesDaProva(anpd, lista), ['basicos', 'basicos', 'basicos', 'especificos', 'especificos', 'especificos', 'especificos']);
  assert.deepEqual(partesDaProva(anpd, [q('ingles/interpretacao-textos', 'basicos'), q('ingles/interpretacao-textos'), undefined]), ['basicos', null, null]);
});

test('discursiva da ANPD desconta 4 × erros ÷ linhas; BACEN não', () => {
  assert.equal(notaDiscursiva(anpd, { nota_conteudo: 15, erros_lingua: 5, linhas: 20 }), 14);
  assert.equal(notaDiscursiva(anpd, { nota_conteudo: 0.5, erros_lingua: 10, linhas: 10 }), 0);
  assert.equal(notaDiscursiva(bacen, { nota_conteudo: 15, erros_lingua: 5, linhas: 30 }), 15);
});

test('revisão: domingo seguinte, depois mais 7 dias, depois dominado', () => {
  const e = { id: 'q', criado_em: as('2027-01-06') };
  assert.deepEqual(situacaoDoErro(e, [], { provas, inicioReta }), { etapa: 1, data: '2027-01-10', reincidencias: 0 });
  const r1 = { acertou: true, feita_em: as('2027-01-10') };
  assert.equal(situacaoDoErro(e, [r1], { provas, inicioReta }).data, '2027-01-17');
  assert.equal(situacaoDoErro(e, [r1, { acertou: true, feita_em: as('2027-01-17') }], { provas, inicioReta }).etapa, 0);
});

test('revisão: errou de novo volta para a etapa 1 e conta reincidência', () => {
  const e = { id: 'q', criado_em: as('2027-01-06') };
  const s = situacaoDoErro(e, [{ acertou: true, feita_em: as('2027-01-10') }, { acertou: false, feita_em: as('2027-01-18') }], { provas, inicioReta });
  assert.deepEqual(s, { etapa: 1, data: '2027-01-24', reincidencias: 1 });
});

test('revisão nunca vence na véspera nem no dia de prova', () => {
  for (let i = 0; i < 30; i++) {
    const dia = somaDias('2027-03-22', i);
    for (const revs of [[], [{ acertou: true, feita_em: as(dia) }]]) {
      const s = situacaoDoErro({ id: 'q', criado_em: as(somaDias(dia, -7)) }, revs.length ? revs : [], { provas, inicioReta });
      const n = situacaoDoErro({ id: 'q', criado_em: as(dia) }, [], { provas, inicioReta });
      for (const d of [s.data, n.data]) assert.ok(!['2027-04-10', '2027-04-11', '2027-04-17', '2027-04-18'].includes(d), `${dia} caiu em ${d}`);
    }
  }
  assert.equal(situacaoDoErro({ id: 'q', criado_em: as('2027-04-06') }, [], { provas, inicioReta }).data, '2027-04-08'); // reta final: 2 dias
});

test('fila: limite do dia, prioridade por peso e reincidência, sem assunto que não cai mais', () => {
  const erros = Array.from({ length: 80 }, (_, i) => ({ id: 'q' + String(i).padStart(2, '0'), criado_em: as('2027-01-05'), t: i }));
  const dom = filaDeRevisao(erros, new Map(), '2027-01-10', { provas, inicioReta, peso: e => e.t === 79 ? 0 : e.t + 1 });
  assert.equal(dom.hoje.length, 50); assert.equal(dom.depois.length, 29); assert.equal(dom.hoje[0].erro.t, 78);
  const feitas = new Map(dom.hoje.map(x => [x.erro.id, [{ acertou: true, feita_em: as('2027-01-10') }]]));
  assert.equal(filaDeRevisao(erros, feitas, '2027-01-10', { provas, inicioReta, peso: e => e.t === 79 ? 0 : e.t + 1 }).hoje.length, 0);
  assert.equal(filaDeRevisao(erros, feitas, '2027-01-11', { provas, inicioReta, peso: e => e.t === 79 ? 0 : e.t + 1 }).hoje.length, 25);
});

test('sorteio: inéditas primeiro, alterna tópicos, repete igual nos dois aparelhos', () => {
  const q = (id, topico, x = {}) => ({ id, topico, formato: 'CE', situacao: 'ok', apoio: null, ...x });
  const banco = [...Array(10)].flatMap((_, i) => [q('a' + i, 'x/a'), q('b' + i, 'x/b')]).concat(q('r', 'x/a', { reservada: 'sim' }), q('v', 'x/a', { situacao: 'desatualizada' }), q('ae', 'x/a', { formato: 'AE' }));
  const bloco = { id: 'b1', topicos: ['x/a', 'x/b'], formato: 'CE', qtd: 8 };
  const l = sortear(bloco, banco, new Map());
  assert.equal(l.length, 8); assert.equal(l.filter(i => i[0] === 'a').length, 4);
  assert.deepEqual(l, sortear(bloco, banco, new Map())); assert.ok(!l.includes('r') && !l.includes('v') && !l.includes('ae'));
  const feitas = new Map(banco.map(x => [x.id, { correta: x.id !== 'b3', respondida_em: '2027-01-0' + (1 + (x.id.charCodeAt(1) || 0) % 9) }]));
  assert.equal(sortear(bloco, banco, feitas)[0], 'b3');
  assert.equal(new Set(sortear({ ...bloco, qtd: 50 }, banco, new Map())).size, 20);
});

test('bloco aproveita o texto de apoio já lido', () => {
  const q = (id, topico, apoio = null) => ({ id, topico, apoio, formato: 'CE', situacao: 'ok' });
  const banco = [...Array(6)].flatMap((_, i) => [q('t' + i + '-1', 'p/a', 't' + i), q('t' + i + '-2', 'p/b', 't' + i), q('t' + i + '-3', 'p/a', 't' + i), q('t' + i + '-4', 'p/c', 't' + i)]);
  const l = sortear({ id: 'b2', topicos: ['p/a', 'p/b'], formato: 'CE', qtd: 7 }, banco, new Map());
  assert.equal(l.length, 7); assert.equal(new Set(l).size, 7); assert.ok(!l.some(id => id.endsWith('-4')));
  assert.equal(new Set(l.map(id => id.slice(0, 2))).size, 3); // 3 textos para 7 questões
});

test('bloco A–E sem questão nova completa com C/E do mesmo assunto, no fim; bloco C/E não', () => {
  const q = (id, formato) => ({ id, topico: 'x/a', formato, situacao: 'ok' }), banco = [q('ae1', 'AE'), q('ae2', 'AE'), q('ce1', 'CE'), q('ce2', 'CE'), q('ce3', 'CE')];
  const l = sortear({ id: 'b3', topicos: ['x/a'], formato: 'AE', qtd: 4 }, banco, new Map());
  assert.deepEqual(l.map(id => id.slice(0, 2)), ['ae', 'ae', 'ce', 'ce']);
  const vistas = new Map([['ae1', { correta: false, respondida_em: '2027-01-01' }]]);
  assert.ok(!sortear({ id: 'b3', topicos: ['x/a'], formato: 'AE', qtd: 4 }, banco, vistas).includes('ae1')); // inédita antes de repetida
  assert.equal(sortear({ id: 'b3', topicos: ['x/a'], formato: 'CE', qtd: 5 }, banco, new Map()).length, 3);
});

test('questões do mesmo texto de apoio ficam juntas e em ordem', () => {
  const l = agruparApoio([{ id: 'p-3', apoio: 't' }, { id: 'z-1', apoio: null }, { id: 'p-1', apoio: 't' }]);
  assert.deepEqual(l.map(x => x.id), ['p-1', 'p-3', 'z-1']);
});

test('quantidade acompanha as horas do dia', () => {
  const padrao = [2.5, 2, 2, 2, 2, 2, 3.5], b = { qtd: 12 };
  assert.equal(ajustarQuantidade(b, '2027-01-04', { 1: 1 }, padrao).qtd, 6);
  assert.equal(ajustarQuantidade(b, '2027-01-04', {}, padrao).qtd, 12);
  assert.equal(ajustarQuantidade(b, '2027-01-04', { 1: 0 }, padrao).qtd, 0);
  assert.ok(pesoDoTopico(bacen, 'ingles/interpretacao-textos') > pesoDoTopico(bacen, 'etica-servidor/anticorrupcao'));
});

test('rótulo de dispositivo: parágrafo, inciso, alínea e artigo com letra', async () => {
  globalThis.self = { Base: {}, Nuvem: {} };
  const { rotuloAncora } = await import('../js/dados/conteudo.js');
  const lgpd = ler('conteudo/catalogo.json').documentos.find(d => d.id === 'lgpd');
  for (const [a, r] of [['art-3-par-1', 'art. 3º, § 1º'], ['art-5-x', 'art. 5º, X'], ['art-11-ii-f', 'art. 11, II, “f”'], ['art-55-a', 'art. 55-A'], ['art-55-i', 'art. 55-I'], ['art-52-par-1-i', 'art. 52, § 1º, I'], ['art-1-par-unico', 'art. 1º, parágrafo único'], ['anexo-xiv-a', 'XIV, “a”']]) assert.equal(rotuloAncora(lgpd, a), r);
});
