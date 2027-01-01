# Guia: explicação passo a passo

> Formato anterior. Assunto novo ou reescrito segue `guia-ficha.md` (ficha em dois níveis). Este guia vale para corrigir os que ainda não mudaram.

Quem lê acabou de errar uma questão e abriu a explicação no celular. É uma pessoa inteligente que ainda não estudou o assunto. Ela tem uns cinco minutos e quer duas coisas: entender e não errar de novo.

## O que entregar

Um arquivo por assunto, com estas seções, nesta ordem:

1. `### A ideia`: de 2 a 5 frases com o centro do assunto em palavras comuns e o motivo de ele ser assim. Se há uma confusão clássica, resolva aqui.
2. `### Um exemplo para acompanhar`: uma situação pequena e concreta (pessoas, números, uma tabela curta) que volta no resto do texto. Em assunto abstrato, use uma analogia do dia a dia e diga até onde ela vale.
3. De 3 a 5 seções `### 1. …`, `### 2. …`: do simples ao difícil. Cada uma responde a uma pergunta que o leitor faria e usa o exemplo. Mostre a conta, a consulta ou o artigo.
4. `### O que a banca troca`: tabela com o cabeçalho exato `| É errado dizer que… | Na verdade |` e de 4 a 8 linhas. São as pegadinhas reais do assunto, escritas com as suas palavras.
5. `### Teste-se`: de 3 a 5 linhas `?> pergunta? :: resposta.` A pergunta pede raciocínio, não memória. A resposta diz o porquê em uma ou duas frases.
6. `### Resumo para revisar`: **só quando o material disser que o assunto não tem ficha**. De 4 a 8 itens `- `, para reler na véspera.

Os arquivos em `modelos/` já foram aprovados. Imite o tom, o tamanho e o nível de detalhe deles.

## Conteúdo

- **Comece pelas questões do material.** Liste para você mesmo o que elas cobram e escolha os 4 a 6 pontos que mais aparecem: eles são o texto. O que caiu uma vez só vira uma linha da tabela de pegadinhas ou fica de fora. Clareza vale mais que cobertura.
- **Explique antes de dar a regra.** Primeiro o que acontece no exemplo e por quê; depois o nome, a fórmula ou o artigo.
- **Não copie as questões.** O site é público, e o texto das provas não pode ir para lá. Crie exemplos, nomes e números próprios. Sequência de 12 palavras igual à de uma questão reprova o arquivo.
- **Lei: só o que está no texto fornecido.** Cite o artigo de cada regra. Não complete de memória, não cite artigo que não abriu. Reproduza a letra da lei apenas em trechos curtos, entre aspas, quando a palavra exata decide a questão ("sempre que possível", "poderá").
- **Conta e código: refaça.** Todo número tem de fechar com o exemplo, e todo código tem de dar o resultado que você mostra. Use código só quando a prova cobra código.
- **Quando autores divergem,** diga o que as questões do material adotam.
- **Não tem certeza? Não escreva.** Deixe fora e registre a dúvida na sua resposta final.
- Não cite curso, professor, apostila, nem diga que o texto foi feito por IA.

## Linguagem

- Frases curtas, na voz ativa, uma ideia por frase. Nenhuma passa de 30 palavras; mire em 15. Pode falar com "você".
- Um parágrafo ou item de lista trata de um ponto só, em até três frases e 55 palavras. Precisa de mais? Abra outro parágrafo. Não empilhe regras com ponto e vírgula.
- Explique cada termo técnico na primeira vez. Sigla também.
- Diga o que a coisa é antes de dizer o que ela não é.
- **Negrito** só na palavra que decide a questão.
- Corte enchimento: "é importante ressaltar", "vale lembrar", "em suma", "nesse sentido", "crucial", "vamos lá". Sem emoji e sem exclamação de entusiasmo.

## Forma (o validador reprova o que fugir disto)

- Total de 450 a 1000 palavras. Mire em 700 a 900.
- Títulos só com `###`, com uma linha em branco depois.
- Listas só com `- `. Sem lista numerada, HTML, imagem, link externo ou linha divisória.
- Todo parágrafo, item e resposta termina com `.`, `!`, `?` ou `)`. Antes de lista, tabela ou código, pode terminar com `:`.
- Tabela com 2 ou 3 colunas. De 4 a 5, só se cada célula for um número ou uma palavra curta: a tela tem 360 px, e tabela que pede rolagem lateral reprova. Se não couber, troque linhas por colunas.
- Código em bloco ` ```sql `, ` ```python ` ou ` ```r `, com linhas de até 31 caracteres: é o que cabe na tela de 360 px.
- Número solto vai em texto comum: 75 pedidos, 40%, 28,8. Fórmula em KaTeX, entre `$…$`, só em conta com símbolo ou fração: `$s^2 = \frac{144}{4} = 36$`. Decimal dentro da fórmula: `0{,}05`. Valor em reais: `R$ 50`.
- O arquivo começa direto em `### A ideia`, sem título geral e sem comentário seu.

## Revisão (segunda passada, com olhos frescos)

Leia como quem não sabe o assunto e corrija no próprio arquivo:

1. Responda às questões do material usando **só** a explicação. Se você erraria várias do mesmo ponto, ele falta: inclua e corte outra coisa. Não aumente o texto para cobrir o que caiu uma vez só.
2. Abra cada artigo citado e confirme que ele diz aquilo. Confira também o que o texto afirma sem citar.
3. Refaça cada conta e siga cada código à mão, linha por linha.
4. Teste cada linha de "O que a banca troca": o lado esquerdo é mesmo falso? O direito é mesmo verdadeiro, sem exceção que o derrube?
5. Responda ao "Teste-se" sem olhar a resposta. Se a pergunta aceitar duas respostas, reescreva.
6. Corte o que não ajuda a acertar questão. Troque palavra difícil por simples. Parágrafo que precisou ser lido duas vezes está ruim: divida ou reescreva.
7. Confira a forma, item por item.
