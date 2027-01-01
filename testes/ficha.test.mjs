// Ficha em dois níveis: leitura do arquivo, limites do que fica à vista, etiquetas e a prova de cada pegadinha.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { conferirFicha, eFichaNova, LIMITES, palavras, partesDaFicha } from '../ferramentas/ficha.mjs';
import { conferirProva } from '../ferramentas/conferir-ficha.mjs';
import { carregarContexto, validarFicha } from '../ferramentas/validar.mjs';

const PASTA = new URL('../ferramentas/explicacoes/', import.meta.url), catalogo = JSON.parse(readFileSync(new URL('../conteudo/catalogo.json', import.meta.url), 'utf8'));
const MODELO = `### Ideia central

Pergunte: quem decide?

### Pegadinhas

#### Cebraspe

- Operador **não** decide.
- Encarregado é canal.

#### FGV

- Controlador **decide**.

### Regra de bolso

- [Regra] Quem decide é o controlador (art. 5º, VI).

### Entenda do zero

#### Exemplo {exemplo}

Ana tem uma loja.

#### Quem é quem {papeis}

[Regra] Ana decide, e a loja de entregas executa.

- [Exceção] O empregado não é operador.

### Comparativo rápido

| Quem | Faz |
|---|---|
| Ana | decide |

### Teste-se

?> Quem decide? :: Ana, porque a loja é dela.

### Na lei

- lgpd/art-5-vi | Controlador
- lgpd/art-5-vii | Operador
`;
const ler = t => partesDaFicha(t), erros = t => conferirFicha(ler(t)).join(' | '), troca = (a, b) => { assert.ok(MODELO.includes(a), a); return MODELO.replace(a, b); };

test('ficha: separa as partes, os códigos dos trechos e os artigos', () => {
  assert.ok(eFichaNova(MODELO)); assert.ok(!eFichaNova('#### Ideia\n\nTexto.')); const f = ler(MODELO);
  assert.deepEqual(f.pegadinhas, [{ banca: 'Cebraspe', itens: ['Operador **não** decide.', 'Encarregado é canal.'] }, { banca: 'FGV', itens: ['Controlador **decide**.'] }]);
  assert.deepEqual(f.zero.map(z => [z.trecho, z.titulo]), [['exemplo', 'Exemplo'], ['papeis', 'Quem é quem']]); assert.equal(f.caixa.titulo, 'Regra de bolso');
  assert.deepEqual(f.lei, [{ doc: 'lgpd', ancora: 'art-5-vi', rotulo: 'Controlador' }, { doc: 'lgpd', ancora: 'art-5-vii', rotulo: 'Operador' }]); assert.match(f.comparativo, /Ana/); assert.match(f.teste, /^\?> /); assert.equal(erros(MODELO), '');
  assert.deepEqual(ler(MODELO.replaceAll('\n', '\r\n')), f);   // arquivo salvo no Windows dá no mesmo
});
test('ficha: o que fica à vista tem limite', () => {
  assert.match(erros(troca('Pergunte: quem decide?', 'palavra '.repeat(LIMITES.ideia + 1))), /Ideia central com 29 palavras/); assert.equal(erros(troca('Pergunte: quem decide?', 'palavra '.repeat(LIMITES.ideia))), '');
  assert.match(erros(troca('Encarregado é canal.', 'x'.repeat(LIMITES.pegadinha + 1))), /pegadinha com 49 letras/); assert.equal(erros(troca('Encarregado é canal.', `**${'x'.repeat(LIMITES.pegadinha)}**`)), '', 'a marcação de negrito não conta');
  assert.match(erros(troca('- Encarregado é canal.', '- Um.\n- Dois.\n- Três.')), /Cebraspe: 4 pegadinhas/); assert.match(erros(troca('#### FGV', '#### FCC')), /banca desconhecida: FCC/); assert.match(erros(troca('- [Regra] Quem decide é o controlador (art. 5º, VI).', '- ' + 'palavra '.repeat(130))), /o topo tem \d+ palavras/);
});
test('ficha: começa pelo exemplo, e cada trecho tem o seu código', () => {
  assert.match(erros(troca('#### Exemplo {exemplo}', '#### Antes de tudo {exemplo}')), /começa pelo Exemplo/); assert.match(erros(troca('{papeis}', '')), /sem o código do trecho/); assert.match(erros(troca('{papeis}', '{exemplo}')), /código de trecho repetido/);
  assert.match(erros(troca('### Teste-se', '### Outra coisa')), /falta o Teste-se/); assert.match(erros(troca('### Regra de bolso', '### Regra')), /falta a caixa/);
});
test('ficha: etiqueta só conhecida, e só no começo do item ou do parágrafo', () => {
  assert.match(erros(troca('[Exceção]', '[Atenção]')), /etiqueta desconhecida: \[Atenção\]/); assert.match(erros(troca('Ana tem uma loja.', 'Ana tem uma loja. [Pegadinha] E não é operadora.')), /etiqueta no meio da frase/);
  assert.match(erros(troca('[Regra] Ana decide, e a', '[Regra] Ana decide. [Prazo] E a')), /etiqueta no meio da frase/); assert.match(erros(troca('| Ana | decide |', '| Ana | [Regra] decide |')), /etiqueta no meio da frase/);
});
test('ficha: caractere invisível no meio do texto não passa', () => {
  const ctx = { ...carregarContexto(), privados: null }, alvo = 'protecao-de-dados/lgpd-conceitos', texto = readFileSync(new URL('protecao-de-dados.lgpd-conceitos.md', PASTA), 'utf8'), acusa = t => validarFicha(alvo, t, ctx).map(x => x.msg).join(' | ');
  assert.equal(acusa(texto), ''); assert.match(acusa(texto.replace('### Comparativo rápido', 'A chance é $' + String.fromCharCode(12) + 'rac{1}{3}$.\n\n### Comparativo rápido')), /caractere invisível no texto/);   // "\\frac" com a barra perdida no caminho
});
test('ficha: a contagem é a do que a pessoa lê', () => {
  assert.equal(palavras('O **dado** é `NULL`.'), 4); assert.equal(palavras('A conta é $\\frac{a+b}{2} = 3$ hoje.'), 5); assert.equal(palavras('| A | B |\n|---|---|\n| um | dois |'), 4); assert.equal(palavras('- item: [Regra] vale.'), 3);
});
test('ficha: a prova aponta para questões de verdade da banca certa, e toda questão tem trecho', () => {
  const qs = [{ id: 'c1', formato: 'CE', origem: 'prova' }, { id: 'c2', formato: 'CE', origem: 'inedita' }, { id: 'f1', formato: 'AE', origem: 'prova' }], f = ler(troca('- Encarregado é canal.\n', '')), bom = { pegadinhas: { Cebraspe: [['c1']], FGV: [['f1']] }, trechos: { c1: 'papeis', c2: 'topo', f1: 'exemplo' } }, com = x => conferirProva(f, { ...bom, ...x }, qs).join(' | ');
  assert.equal(com({}), ''); assert.match(com({ pegadinhas: { Cebraspe: [['c2']], FGV: [['f1']] } }), /c2 não é questão de prova/); assert.match(com({ pegadinhas: { Cebraspe: [['f1']], FGV: [['f1']] } }), /f1 é da outra banca/); assert.match(com({ pegadinhas: { Cebraspe: [[]], FGV: [['f1']] } }), /sem questão que a prove/);
  assert.match(com({ pegadinhas: { Cebraspe: [['zz']], FGV: [['f1']] } }), /zz não é deste assunto/); assert.match(com({ pegadinhas: { FGV: [['f1']] } }), /1 pegadinhas na ficha e 0 no arquivo/); assert.match(com({ trechos: { c1: 'papeis', f1: 'exemplo' } }), /c2: sem trecho/); assert.match(com({ trechos: { ...bom.trechos, c1: 'outro' } }), /trecho "outro" não existe/); assert.match(com({ trechos: { ...bom.trechos, velha: 'topo' } }), /velha: está nos trechos/);
});
test('fichas publicadas: todas dentro do formato, e o catálogo conhece cada trecho', () => {
  let n = 0;
  for (const arq of readdirSync(PASTA)) {
    const t = readFileSync(new URL(arq, PASTA), 'utf8'); if (!eFichaNova(t)) continue; n++; const [d, a] = arq.slice(0, -3).split('.'), f = ler(t); assert.deepEqual(conferirFicha(f), [], arq);
    assert.deepEqual(catalogo.documentos.find(x => x.id === 'ficha-' + d)?.novas?.[a], Object.fromEntries(f.zero.map(z => [z.trecho, z.titulo])), `${arq}: rode montar-fichas e indexar`);
  }
  assert.ok(n >= 17, `${n} fichas em dois níveis`);
});
