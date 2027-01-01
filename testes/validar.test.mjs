// O validador reprova o que deve e aceita o que está certo. Uso: node --test testes/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carregarContexto, citacoes, contradiz, cortado, marcaDaQuestao, validarComentario, validarExplicacao } from '../ferramentas/validar.mjs';

const novo = () => ({ ...carregarContexto(), vereditos: {}, conferidos: {}, repetidos: new Map() });
const q = (comentario, x = {}) => ({ id: 'teste-1', formato: 'CE', gabarito: 'E', topico: 'protecao-de-dados/lgpd-bases-legais', enunciado: 'O consentimento é sempre exigido.', alternativas: null, refs: [], situacao: 'ok', comentario, ...x });
const regras = (questao, ctx = novo()) => [...new Set(validarComentario(questao, ctx).map(e => e.regra))].join();
const BOM = 'O consentimento é uma das dez hipóteses do art. 7º, e outra base pode dispensá-lo.';

test('a) texto cortado ou sem pontuação final', () => {
  for (const t of ['Sensores, logs e cliques. O "exclusiva" torna o.', 'Sua supressão não gera erro gramatical, e.', 'O certo é usar IS NULL', 'Vale por escrito ou por outro meio (art. 8º.', 'O prazo **sempre conta da ciência.', 'O certo é `IS NULL.', 'O valor de pi é 3,1415...', 'A regra vale para. Depois muda.', 'O nome certo é “estrela.', 'A lista inclui:']) assert.notDeepEqual(cortado(t), [], t);
  for (const t of ['Não basta somar: é preciso ver a ordem de cada um.', 'O intervalo [0, 1) não inclui o 1, e (0, 1] não inclui o zero.', 'Custa R$ 5.000,00 por mês, e não R$ 4.000,00.', 'O certo é usar `IS NULL`.', 'A média amostral é $\\bar x$.', 'O modelo serve a outro caso, não a este.', 'É a regra da lei (art. 7º, § 6º)', 'Pode? Não pode!', 'O “de que” é regido por “dizer de”.']) assert.deepEqual(cortado(t), [], t);
});

test('b) curto, genérico ou repetido', () => {
  assert.match(regras(q('Item errado.')), /curto/); assert.match(regras(q('Gabarito: E.')), /curto.*generico|generico/); assert.match(regras(q('A alternativa correta é a letra B.')), /generico/); assert.match(regras(q('O item está errado conforme o texto da lei.')), /generico/);
  const ctx = novo(); assert.equal(regras(q(BOM), ctx), ''); assert.match(regras(q(BOM, { id: 'teste-2', enunciado: 'Outro enunciado.' }), ctx), /generico/);
  const lido = q(BOM), c2 = novo(); c2.vereditos = { 'teste-1': { leitura: '?', marca: marcaDaQuestao(lido) } }; assert.match(regras(lido, c2), /generico/, 'quem leu não soube a resposta'); c2.vereditos['teste-1'] = { leitura: 'E', marca: marcaDaQuestao(lido), defeito: true }; c2.repetidos = new Map(); assert.equal(regras(lido, c2), 'cortado', 'quem leu avisou de frase sem sentido');
});

test('c) contradição com o gabarito', () => {
  assert.match(regras(q('O item está certo: o consentimento é exigido em todo tratamento.')), /contradicao/); assert.match(regras(q('O "sempre" torna o item errado, porque há outras nove bases.', { gabarito: 'C' })), /contradicao/); assert.equal(regras(q('O "sempre" torna o item errado, porque há outras nove bases.')), '');
  const ae = (comentario, gabarito, x) => contradiz({ ...q(comentario), formato: 'AE', gabarito, enunciado: 'Assinale a correta.', alternativas: ['a', 'b', 'c', 'd', 'e'], ...x }, null).length;
  assert.equal(ae('A resposta é a C, porque o grão define a linha da fato.', 'B'), 1); assert.equal(ae('A resposta é a C, porque o grão define a linha da fato.', 'C'), 0); assert.equal(ae('A alternativa B está errada, porque inverte fato e dimensão.', 'B'), 1); assert.equal(ae('A alternativa B está errada, porque inverte fato e dimensão.', 'D'), 0);
  const itens = { enunciado: 'Analise:\nI. um.\nII. dois.\nIII. três.\nEstá correto o que se afirma em', alternativas: ['I, apenas.', 'II, apenas.', 'I e II, apenas.', 'II e III, apenas.', 'I, II e III.'] };
  assert.equal(ae('I é falsa, porque inverte. II e III são verdadeiras.', 'D', itens), 0); assert.equal(ae('I é falsa, porque inverte. II e III são verdadeiras.', 'C', itens), 1);
  assert.equal(ae('A alternativa B é a errada: troca os conceitos.', 'B', { enunciado: 'Assinale a alternativa incorreta.' }), 0, 'quando a questão pede a incorreta');
  const lido = q(BOM), ctx = novo(); ctx.vereditos = { 'teste-1': { leitura: 'C', marca: marcaDaQuestao(lido) } }; assert.match(regras(lido, ctx), /contradicao/, 'a leitura independente discorda');
  assert.equal(regras(q(BOM + ' Mudou depois da leitura.'), ctx), '', 'leitura de um comentário antigo não vale'); ctx.conferidos = { 'teste-1': [{ regra: 'contradicao', marca: marcaDaQuestao(lido) }] }; ctx.repetidos = new Map(); assert.equal(regras(lido, ctx), '', 'falso alarme já conferido');
});

test('d) artigo ou link que não existe', () => {
  for (const t of ['A regra está no art. 99 da LGPD e vale para todos.', 'São onze bases, e a última está no art. 7º, XI, da lei.', 'A lei trata disso no art. 8º, § 9º, com detalhe.', 'Veja o texto em #/ler/lgpd/art-99 para conferir.', 'O dever está em l8112#art-400 e alcança todos.', 'A Lei 8.112 cuida disso no art. 300 do texto.', 'Vale o que dizem os arts. 7º e 88 da LGPD.', 'O tema está em #art-120 e não muda.']) assert.match(regras(q(t)), /referencia/, t);
  for (const t of [BOM, 'A base é a do art. 7º, II, e a do art. 11, II, "a", para dado sensível.', 'A competência é privativa da União, pela Constituição. É o que diz o art. 22, XXX, do texto.', 'A LGPD trata dos agentes nos arts. 37 a 45, e da ANPD no art. 55-A.', 'O servidor responde pelo art. 117, IX, da Lei 8.112/1990.', 'Veja o texto em #/ler/lgpd/art-7 para conferir.', 'O prazo do art. 205 do Código Civil é de dez anos.']) assert.equal(regras(q(t)), '', t);
  assert.match(regras(q(BOM, { refs: [{ doc: 'lgpd', ancora: 'art-70' }] })), /referencia/);
  assert.deepEqual(citacoes('Lei 8.112, art. 46; e art. 7º, §§ 3º e 4º, da LGPD.', []).map(c => c.docs[0] + ' ' + c.art + ' ' + c.partes.map(p => p[1]).join('.')), ['l8112 46 ', 'lgpd 7 3.4']);
  assert.deepEqual(citacoes('Pela LGT (art. 61), o serviço adicional não é de telecomunicações.', ['l13848']), [], 'lei que não está no app não vira a do assunto');
});

test('e) forma da explicação', () => {
  const enche = Array(24).fill('A regra vale para quem trata dados e precisa de uma base antes de começar o uso de qualquer informação da pessoa.').join('\n\n');
  const boa = `### A ideia\n\n${enche}\n\n### Um exemplo para acompanhar\n\nUma loja pede o endereço para entregar a compra.\n\n### O que a banca troca\n\n| É errado dizer que… | Na verdade |\n|---|---|\n| só vale por escrito | vale outro meio |\n| a base é uma só | são dez |\n| a revogação apaga tudo | vale dali em diante |\n| dado público é livre | os princípios continuam |\n\n### Teste-se\n\n?> A loja pode usar o endereço para propaganda? :: Não com a base do contrato, que só cobre a entrega.\n?> Quem prova o consentimento? :: O controlador, porque o ônus da prova é dele (art. 8º, § 2º).\n?> A revogação é cara? :: Não: ela é gratuita e facilitada, a qualquer momento.\n\n### Resumo para revisar\n\n- São dez bases.\n- Basta uma.\n- O controlador prova.\n- A revogação é gratuita.\n`;
  const v = (t, ctx = novo()) => validarExplicacao('protecao-de-dados/lgpd-bases-legais', t, ctx).map(e => e.regra + ': ' + e.msg); assert.deepEqual(v(boa), []);
  const reprova = (de, para, re) => assert.match(v(boa.replace(de, para)).join('\n'), re, String(re));
  reprova('### Teste-se', '### Perguntas', /falta a seção "### Teste-se"/); reprova('### Um exemplo para acompanhar', '### Na loja', /exemplo/); reprova('| a base é uma só | são dez |\n', '', /3 pegadinhas/); reprova('?> Quem prova o consentimento? :: O controlador, porque o ônus da prova é dele (art. 8º, § 2º).\n', '', /2 perguntas/);
  reprova('para entregar a compra.', 'para entregar a compra', /sem pontuação/); reprova('(art. 8º, § 2º)', '(art. 80, § 2º)', /não existe/); reprova('Uma loja', '1. Uma loja', /numerada/); reprova('Uma loja', 'É importante ressaltar que uma loja', /enchimento/); reprova('Uma loja', '<b>Uma</b> loja', /HTML/); reprova('### Resumo para revisar\n\n- São dez bases.\n- Basta uma.\n- O controlador prova.\n- A revogação é gratuita.\n', '', /falta a seção final/); reprova(enche, 'Curta demais.', /mínimo é 450/); reprova('Uma loja', '```sql\nSELECT coluna_um, coluna_dois, coluna_tres FROM tabela_grande;\n```\n\nUma loja', /linha de código/);
  reprova('Uma loja pede', 'Uma loja que vende pela internet para todo o país e que guarda o cadastro de cada cliente desde a primeira compra feita no site, inclusive quando a pessoa desiste no meio do caminho, pede', /frase com \d+ palavras/); reprova('Uma loja', 'São $10$, $20$, $30$ e $40$ casos. Uma loja', /números soltos/); reprova('Uma loja', 'O dado entra na loja. '.repeat(12) + 'Uma loja', /parágrafo com \d+ palavras/);
  const ctx = novo(); ctx.privados = new Map([['uma loja pede o endereço para entregar a compra o que a', 'fgv-x-001']]); assert.match(v(boa, ctx).join(), /copia/);
});
