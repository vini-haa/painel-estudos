// Calibragem da Cebraspe e semáforo dos mínimos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calibrar, chanceDeGanhar, faltam, veredito } from '../js/regras/risco.js';
import { chances, corDa, luzDaDiscursiva, normal } from '../js/regras/chance.js';

const ler = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8')), anpd = ler('conteudo/concursos/anpd-2027.json'), bacen = ler('conteudo/concursos/bacen-2027.json'), taxonomia = ler('conteudo/taxonomia.json');
const perto = (a, b, e = 5e-4) => assert.ok(Math.abs(a - b) < e, `${a} devia ser ${b}`);
// sorteio com semente: o mesmo resultado em toda máquina
const dado = (s = 7) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

test('risco: a chance de ganhar bate com a conta feita por fora', () => {
  assert.equal(chanceDeGanhar(0, 0), .5); perto(chanceDeGanhar(10, 20), .5);
  perto(chanceDeGanhar(14, 20), .9534); perto(chanceDeGanhar(13, 20), .8950); perto(chanceDeGanhar(25, 40), .9369); perto(chanceDeGanhar(36, 60), .9349);
  for (const [k, n] of [[3, 9], [14, 20], [31, 50]]) perto(chanceDeGanhar(k, n) + chanceDeGanhar(n - k, n), 1);   // acertar k é o espelho de errar k
  assert.ok(chanceDeGanhar(2400, 3000) > .999 && chanceDeGanhar(600, 3000) < .001);   // muita resposta não estoura a conta
});
test('risco: só aconselha com 90% de segurança', () => {
  assert.equal(veredito(13, 20), 'cedo'); assert.equal(veredito(14, 20), 'marque'); assert.equal(veredito(6, 20), 'branco'); assert.equal(veredito(7, 20), 'cedo');
  assert.equal(veredito(24, 40), 'tanto'); assert.equal(veredito(25, 40), 'marque'); assert.equal(veredito(0, 0), 'cedo'); assert.equal(veredito(7, 7), 'cedo'); assert.equal(veredito(7, 8), 'marque'); assert.equal(veredito(1, 8), 'branco');
});
test('risco: diz quantas respostas faltam, e nunca promete além do limite', () => {
  assert.equal(faltam(14, 20), 0); assert.equal(faltam(10, 20), 20); assert.equal(faltam(20, 40), 0);
  for (let n = 0; n <= 60; n++) for (let k = 0; k <= n; k++) { const f = faltam(k, n); assert.ok(f >= 0 && n + f <= Math.max(40, n), `${k} de ${n}: ${f}`); if (veredito(k, n) !== 'cedo') assert.equal(f, 0); else assert.ok(f > 0); }
});
test('risco: junta a dúvida respondida e o palpite do branco, por grupo de matérias', () => {
  const r = (n, x) => Array.from({ length: n }, () => ({ disciplina: 'estatistica', correta: true, nivel: 1, palpite: null, ...x }));
  const c = calibrar([...r(30), ...r(4, { correta: false }), ...r(10, { nivel: 2 }), ...r(5, { nivel: 2, correta: false }), ...r(6, { correta: null, nivel: null, palpite: true }), ...r(2, { correta: null, nivel: null, palpite: false }), ...r(3, { correta: null, nivel: null }), ...r(9, { nivel: null }), ...r(3, { disciplina: 'portugues', nivel: 2, correta: false })], anpd.grupos_de_risco);
  assert.deepEqual([c.niveis[0].n, c.niveis[0].certas], [34, 30]); assert.deepEqual([c.niveis[1].n, c.niveis[1].certas], [18, 10]); assert.equal(c.niveis[2].n, 0);   // 9 sem nível ficam de fora
  assert.deepEqual([c.brancos.total, c.brancos.n, c.brancos.certas, c.brancos.saldo], [11, 8, 6, 4]);
  const e = c.grupos.find(g => g.nome === 'Estatística e IA'), p = c.grupos.find(g => g.nome === 'Português'); assert.deepEqual([e.n, e.certas], [23, 16]); assert.deepEqual([p.n, p.certas], [3, 0]); assert.equal(c.duvida.n, 26);
});
test('risco: os grupos cobrem toda a prova da ANPD, sem repetir disciplina', () => {
  const ds = anpd.grupos_de_risco.flatMap(g => g.disciplinas); assert.equal(new Set(ds).size, ds.length); for (const d of ds) assert.ok(taxonomia.disciplinas.some(x => x.id === d), d);
  for (const t of anpd.partes.flatMap(p => p.grupos.flatMap(g => g.topicos))) assert.ok(ds.includes(t.split('/')[0]), t);
});

const HOJE = '2027-02-28', em = dia => dia + 'T12:00:00-03:00';
/** n respostas em cada grupo do edital, com a taxa de acerto dada (função do grupo) e sorteio `r`. */
const responder = (c, n, p, r, dia = HOJE) => c.partes.flatMap(x => x.grupos).flatMap((g, i) => { const t = g.topicos[0], topico = t.endsWith('/*') ? t.slice(0, -1) + taxonomia.disciplinas.find(d => d.id === t.split('/')[0]).topicos[0].id : t, q = typeof p === 'function' ? p(i) : p; return Array.from({ length: n }, () => ({ formato: c.formato, topico, correta: r() < q, respondida_em: em(dia) })); });

test('semáforo: a curva normal está certa', () => { perto(normal(0), .5); perto(normal(1.2816), .9); perto(normal(-1.96), .025); perto(normal(3), .99865); });
test('semáforo: cores nos limites', () => assert.deepEqual([null, 0, .5999, .6, .8999, .9, 1].map(corDa), ['cinza', 'vermelho', 'vermelho', 'amarelo', 'amarelo', 'verde', 'verde']));
test('semáforo: sem dado não há cor nem nota; com pouco, continua cinza', () => {
  const v = chances(anpd, [], HOJE); assert.equal(v.nota, null); assert.ok(v.partes.every(p => p.cor === 'cinza' && p.nota === null)); assert.equal(v.total.cor, 'cinza');
  const so = chances(anpd, Array.from({ length: 50 }, () => ({ formato: 'CE', topico: 'portugues/coesao', correta: true, respondida_em: em(HOJE) })), HOJE); assert.equal(so.partes[0].cor, 'cinza'); perto(so.partes[0].cobertura, 12 / 50); assert.equal(so.total.cor, 'cinza');
  assert.equal(chances(anpd, responder(bacen, 30, 1, dado()), HOJE).nota, null);   // A–E não mede prova de Certo ou Errado
});
test('semáforo: nota estimada perto da verdadeira e mínimos de cada banca', () => {
  const exato = (c, p) => responder(c, 100, 0, () => 1).map((t, i) => ({ ...t, correta: i % 100 < Math.round(100 * p) }));
  const a = chances(anpd, exato(anpd, .8), HOJE), b = chances(bacen, exato(bacen, .7), HOJE);
  perto(a.nota, 72, .5); perto(a.partes[0].nota, 30, .3); perto(b.nota, 63, .5); assert.equal(b.total, null); assert.ok(a.partes.every(p => p.cor === 'verde') && a.total.cor === 'verde' && b.partes.every(p => p.cor === 'verde'));
  const ruim = chances(anpd, exato(anpd, .55), HOJE); assert.ok(ruim.partes.every(p => p.cor === 'vermelho')); perto(ruim.nota, 12, .5);
  const branco = chances(anpd, responder(anpd, 40, 1, dado()).map((t, i) => ({ ...t, correta: i % 2 ? null : true })), HOJE); perto(branco.nota, 60, 1);   // branco vale zero, não menos um
});
test('semáforo: mais acerto nunca baixa a chance, e a resposta nova pesa mais que a velha', () => {
  let antes = -1; for (const p of [.5, .6, .7, .8, .9]) { const c = chances(anpd, responder(anpd, 40, 0, () => 1).map((t, i) => ({ ...t, correta: i % 40 < 40 * p })), HOJE).partes[1].chance; assert.ok(c >= antes, `${p}: ${c}`); antes = c; }
  const velhas = responder(anpd, 20, 0, () => 1, '2026-12-30'), novas = responder(anpd, 20, 1, () => 0); assert.ok(chances(anpd, [...velhas, ...novas], HOJE).nota > 20); assert.ok(chances(anpd, [...velhas.map(t => ({ ...t, correta: true })), ...novas.map(t => ({ ...t, correta: false }))], HOJE).nota < -20);
});
test('semáforo: aponta o grupo que puxa para baixo', () => { const s = chances(anpd, responder(anpd, 40, i => i === 8 ? .2 : .85, dado()), HOJE); assert.equal(s.partes[1].puxou.nome, 'Economia'); assert.equal(chances(anpd, responder(anpd, 400, .8, () => .5), HOJE).partes[1].puxou, null); });
test('semáforo: aluno simulado. Verde quase nunca engana, e quem está seguro aparece verde', () => {
  const r = dado(2027), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const verdes = (c, media) => { let n = 0; for (let k = 0; k < 400; k++) { const ps = c.partes.flatMap(p => p.grupos).map(() => Math.min(.97, Math.max(.3, media + .1 * gauss()))), s = chances(c, responder(c, c.formato === 'CE' ? 35 : 20, i => ps[i], r), HOJE); if ([...s.partes, s.total].filter(Boolean).every(p => p.cor === 'verde')) n++; } return n / 400; };
  const limite = verdes(anpd, .65), folga = verdes(anpd, .82), limiteB = verdes(bacen, .52), folgaB = verdes(bacen, .72);   // 65% na ANPD e 52% no BACEN: perto de meio a meio de passar
  assert.ok(limite <= .05, `verde falso na ANPD: ${limite}`); assert.ok(limiteB <= .05, `verde falso no BACEN: ${limiteB}`); assert.ok(folga >= .85, `seguro na ANPD: ${folga}`); assert.ok(folgaB >= .85, `seguro no BACEN: ${folgaB}`);
});
test('semáforo: discursiva pelos dois últimos textos', () => {
  assert.deepEqual(luzDaDiscursiva(bacen.discursiva, [15]), { cor: 'cinza', notas: [15], faltam: 1 }); assert.equal(luzDaDiscursiva(bacen.discursiva, [4, 12, 13]).cor, 'verde'); assert.equal(luzDaDiscursiva(bacen.discursiva, [18, 10]).cor, 'amarelo'); assert.equal(luzDaDiscursiva(bacen.discursiva, [18, 9.5]).cor, 'vermelho');
  assert.equal(luzDaDiscursiva(anpd.discursiva, [14, 10]).cor, 'verde'); assert.equal(luzDaDiscursiva(anpd.discursiva, [15, 5]).cor, 'amarelo'); assert.equal(luzDaDiscursiva(anpd.discursiva, [12, 7]).cor, 'vermelho');
});
