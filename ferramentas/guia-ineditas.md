# Guia: questões inéditas

Para assunto do edital sem questão de prova no banco. Quem responde é uma pessoa que já leu a explicação do assunto e quer saber se entendeu. A questão boa separa quem entendeu a regra de quem só reconhece as palavras.

## Fonte

- Use **só** o texto de lei do material. Abra o artigo antes de escrever sobre ele. Nada de memória, notícia, doutrina ou resolução que não está lá.
- Cada questão nasce de um dispositivo. Anote a âncora dele (`l15211#art-35-par-5`).
- Não copie questão de prova nem apostila. Os exemplos do material servem só para você sentir o estilo.
- Não repita a cena nem a pergunta do "Teste-se" da explicação. A mesma regra por outro ângulo pode.

## Certo ou Errado (Cebraspe, ANPD)

- Uma afirmação só, em terceira pessoa, no tom seco da banca. De 15 a 45 palavras; com caso concreto, até 70.
- **Uma ideia por item.** Se metade for verdadeira e metade falsa, a falsa tem de ser o centro do item.
- Siga a sequência de gabaritos que veio no pedido.
- No item errado, tem de dar para apontar **a palavra ou o trecho trocado**, e o resto é verdadeiro. Varie a troca:
  - quem decide, aplica, nomeia ou é ouvido;
  - dever por faculdade, proibição por permissão;
  - alcance: caso que a regra inclui ou exclui;
  - exceção ou condição esquecida;
  - efeito, ordem dos passos, conceito vizinho;
  - prazo, número ou quórum (no máximo um em cada quatro itens).
- O erro tem de ser **plausível** para quem estudou por cima. Nada de absurdo, órgão inventado ou "não" enfiado na frase.
- O item certo não é cópia da lei: reescreva com outras palavras ou aplique a um caso. Ele não pode ser mais comprido nem mais cauteloso que os errados.
- "Sempre", "nunca", "apenas", "exclusivamente" e "em qualquer hipótese" entregam a resposta. Use só quando a lei usa, e em itens certos também.
- Não cite número de artigo no item. Não escreva "é correto afirmar", "conforme a lei" nem pergunta.
- Um terço dos itens traz caso concreto: uma ou duas frases de situação, com nomes fictícios de empresas e pessoas, e depois a afirmação. O caso precisa ser necessário para responder.
- Sem dupla negação. Sem item que dependa de opinião ou de interpretação discutida.
- Votos, datas e prazos do caso só podem ter uma leitura. "Dois votaram com o Relator" são dois votos ou três? Escreva "houve dois votos favoráveis".
- O caso diz o que faz a norma valer: "rede social de acesso provável por adolescentes", e não só "rede social".
- Sem negrito no item: ele mostra onde está a troca.

## De A a E (FGV, BACEN)

- Situação curta e uma pergunta direta. Cinco alternativas do mesmo tipo e com tamanho parecido. Só uma serve.
- Cada alternativa errada nasce de **um engano real**, que você consegue nomear: esqueceu de tirar o censurado do grupo em risco, leu razão de riscos como tempo, trocou a hipótese nula.
- Números em ordem crescente. Escolha os valores errados de modo que a certa caia na letra pedida.
- Nada de "todas as anteriores" ou "nenhuma das anteriores".
- Nenhuma alternativa se contradiz nem repete, sozinha, um número dado no enunciado.
- Conta: refaça duas vezes e deixe os passos no comentário. Os números têm de ser possíveis de fazer à mão.
- Código em R só se a pergunta for sobre a saída ou o que a função faz. Linhas de até 44 caracteres.

## Comentário

- De uma a três frases, até 60 palavras. Escrito para quem errou.
- Diga **o que decide** a questão e cite o artigo: `(Lei nº 15.211/2025, art. 35, § 5º)`, `(Decreto nº 12.880/2026, art. 25, § 4º)`, `(LGPD, art. 55-D, § 1º)`, `(Regimento da ANPD, art. 34)`.
- Item errado: diga como seria o certo. Item certo: diga por que se sustenta e, se ajudar, o que o deixaria errado.
- Quem lê só o comentário tem de conseguir dizer o gabarito. Não escreva "item certo", "item errado" nem "gabarito".
- De A a E: explique a certa e a errada mais tentadora.
- Frase inteira, com ponto final. Nada de "vale lembrar" ou "é importante".

## Nível

1: a regra direta. 2: a regra contra a vizinha, ou com exceção. 3: duas regras juntas, ou um caso que engana. Uns 30% de nível 1, 50% de nível 2 e 20% de nível 3.

## Formato do arquivo

```
! Comando do grupo, terminado com "julgue o item a seguir."
@ protecao-de-dados/anpd E lgpd#art-55-d-par-1 2
Texto do item, em uma linha só.
> Comentário, em uma linha só.

@ protecao-de-dados/anpd C r36-2026#art-34 1
Texto do item.
> Comentário.
```

- A linha `@` tem quatro partes: assunto, gabarito, âncora (ou duas, com vírgula e sem espaço) e nível. A âncora tem de existir no material, exatamente como está lá.
- A linha `!` vale até a próxima `!`. De A a E, escreva `!` sozinho no começo, e as alternativas em linhas `a) …` até `e) …`, antes do comentário.
- De A a E, o termo que a pergunta analisa vai em `**negrito**` no enunciado, nunca em parte das alternativas. Fórmula entre `$…$`. Nada de outro Markdown.

## Antes de entregar, questão por questão

1. Abra o artigo de novo. O gabarito se sustenta **palavra por palavra**? Outro artigo do material o derruba?
2. Alguém que sabe a matéria poderia defender a outra resposta? Se sim, reescreva.
3. Dá para acertar sem saber, só pela forma? Se sim, reescreva.
4. O comentário leva ao gabarito que está na linha `@`?
5. Duas questões cobram a mesma coisa do mesmo jeito? Troque uma.
