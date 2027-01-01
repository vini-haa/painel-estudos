// node --test testes/   (os exemplos são inventados: este repositório é público e não leva trecho de prova)
import test from 'node:test';
import assert from 'node:assert/strict';
import { separarCitacoes } from '../js/regras/citacao.js';
import { formatar } from '../js/texto.js';

/** 'C' = citação, 'F' = linha da fonte (dentro do bloco), '.' = fora do bloco. */
const mapa = (...ps) => separarCitacoes(ps).map(x => x.fonte ? 'F' : x.citado ? 'C' : '.').join('');

test('citação: parágrafo todo entre aspas, com ou sem autor', () => {
  assert.equal(mapa('“Estudar um pouco todo dia vale mais do que estudar muito na véspera.”', 'A ideia central é:'), 'C.');
  assert.equal(mapa('“Quem tem pressa erra duas vezes.” (Ditado)', 'O sentido é:'), 'C.');
  assert.equal(mapa('“Devagar” e “sempre” são advérbios de sentido diferente nesta frase', 'O primeiro indica:'), '..');   // a aspa fecha no meio: não é citação
});

test('citação: apresentação e frase no mesmo parágrafo se separam', () => {
  assert.equal(mapa('Um professor costumava dizer: “Quem revisa os próprios erros aprende duas vezes, e quem foge deles erra de novo.”', 'Esse conselho indica que'), '.C.');
  assert.equal(mapa('O verbete “revisão” diz: “ato de ler de novo, com calma, o que já foi escrito por si ou por outra pessoa.”', 'O verbete:'), '.C.');
  const [a, b] = separarCitacoes(['Ela respondeu: “Só quero saber se o resultado sai antes do fim do mês, mais nada.”', 'Isso mostra']); assert.deepEqual([a.de, b.de], [0, 0]);
});

test('citação: aspas que atravessam parágrafos, versos e fonte', () => {
  assert.equal(mapa('Leia o trecho a seguir.', '“Cheguei cedo e encontrei a porta fechada.', 'Esperei na calçada até alguém abrir.”', 'Ana Souza. Cadernos. 1998.', 'Sobre o trecho, é correto afirmar que'), '.CCF.');
  assert.equal(mapa('O rio desce devagar\nleva folhas e recados\nquem espera na ponte\nsó escuta os barcos', 'Nos versos, o rio representa'), 'C.');
  assert.equal(mapa('O rio desce devagar\nleva folhas e recados\nquem espera na ponte\nsó escuta os barcos', 'O número de linhas é'), '..');   // sem falar em verso, linha curta não basta
});

test('texto-base: o que vem depois de "Leia o texto a seguir", até a fonte ou a pergunta', () => {
  assert.equal(mapa('Leia o texto a seguir.', 'A cidade cresceu sem plano e sem água.', 'Cada bolo custa R$ 20 na feira do bairro.', 'Disponível em: jornal.exemplo. Acesso em: 2 jan. 2026.', 'O prefeito nega.', 'De acordo com o texto, a cidade'), '.CCF..');
  assert.equal(mapa('A cidade cresceu sem plano.', 'E sem água.', '(Adaptado de Jornal do Bairro)', 'O texto critica'), 'CCF.');
  assert.equal(mapa('Observe as duas frases a seguir.', '1. Ele saiu cedo.\n2. Cedo ele saiu.', 'A diferença entre elas é'), '.C.');
  assert.equal(mapa('A chuva cai, e a rua alaga.', 'Nessa frase, a conjunção indica'), 'C.');
});

test('citação: lista, fórmula, código e enunciado comum ficam como estão', () => {
  assert.equal(mapa('Analise as afirmativas a seguir.', 'I. A chave primária não aceita nulo.\nII. A chave estrangeira pode repetir.', 'Está correto o que se afirma em'), '...');
  assert.equal(mapa('Considere a afirmação a seguir:', '$p \\to q$', 'A negação é'), '...');
  assert.equal(mapa('Considere o trecho a seguir.', '¤', 'A saída é'), '...');
  assert.equal(mapa('Uma empresa vende dois produtos.', 'Nesse período, o lucro subiu 10%.', 'O lucro final é'), '...');
  assert.equal(mapa('“Só um parágrafo, que já é a própria pergunta da questão.”'), '.');
});

test('formatar: bloco só quando pedido, marca ">" sempre, e o texto não muda', () => {
  const t = 'Leia a frase a seguir.\n\n“Quem lê com calma acerta mais, mesmo quando o tempo é curto.”\n\nO sentido é:', so = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  assert.ok(!/blockquote/.test(formatar(t).s)); const b = formatar(t, { citar: true }).s;
  assert.match(b, /^<p>Leia a frase a seguir\.<\/p><blockquote class="citacao"><p>“Quem .*”<\/p><\/blockquote><p>O sentido é:<\/p>$/); assert.equal(so(b), so(formatar(t).s));
  assert.equal(formatar('> um\n> dois\n\nfim').s, '<blockquote class="citacao"><p>um<br>dois</p></blockquote><p>fim</p>');
  assert.match(formatar('Veja:\n\n```sql\nselect 1\n```\n\nA saída é', { citar: true }).s, /^<p>Veja:<\/p><pre class="codigo".*<\/pre><p>A saída é<\/p>$/s);
});

test('formatar: negrito, sublinhado e itálico dentro do enunciado e da citação', () => {
  assert.equal(formatar('o conectivo **de** e o termo __que__').s, '<p>o conectivo <strong>de</strong> e o termo <u>que</u></p>');
  assert.match(formatar('“A moça __de modo que__ sorriu para todos na sala.”\n\nA expressão indica', { citar: true }).s, /<blockquote class="citacao"><p>“A moça <u>de modo que<\/u> sorriu/);
});
