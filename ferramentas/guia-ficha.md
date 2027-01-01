# Guia: ficha em dois níveis

Quem lê está no meio de uma questão, no celular, e acabou de errar. Em 30 segundos ela precisa da regra que decide. Se não bastar, abre a explicação do zero.

Formato aprovado pelo dono do projeto em 01/01/2027. Os modelos são `ferramentas/explicacoes/protecao-de-dados.lgpd-conceitos.md` (Direito) e `ferramentas/explicacoes/estatistica.descritiva.md` (Exatas). Leia os dois antes de começar e imite o tom, o tamanho e o nível de detalhe.

## O que entregar

Dois arquivos por assunto:

1. `ferramentas/explicacoes/<disciplina>.<assunto>.md`: a ficha. É pública.
2. `acervo/fichas/<disciplina>.<assunto>.json`: a prova de cada pegadinha e o trecho de cada questão. É privado.

O material do assunto vem de `node ferramentas/preparar-ficha.mjs <disciplina>/<assunto>`, que grava `acervo/fichas/oficina/<disciplina>.<assunto>.json`: as questões, a explicação e o resumo que já existem e, em Direito, os artigos.

## A ficha

Seções nesta ordem, com uma linha em branco depois de cada título:

### Nível 1: à vista, no máximo 125 palavras somadas

- `### Ideia central`: até 28 palavras. O centro do assunto em palavras comuns. De preferência, a pergunta que a pessoa deve fazer diante da questão.
- `### Pegadinhas`, com `#### Cebraspe` e `#### FGV`: até 3 itens `- ` por banca, da mais frequente para a menos. **Cada item tem no máximo 48 letras**, porque precisa caber em uma linha do iPhone. Escreva a verdade que desarma a pegadinha, com a palavra decisiva em negrito: "Encarregado **não** decide. Só o controlador."
  - Só entra pegadinha que aparece em pelo menos uma **questão de prova** do material. Banca sem questão de prova no assunto não aparece na ficha.
  - Não repita a mesma pegadinha nas duas bancas, a não ser que as duas cobrem mesmo.
- `### Regra de bolso` ou, em conta, `### Fórmulas`: a caixa de destaque. De 2 a 4 linhas `- [Regra] …` ou `- [Exceção] …`. Em Fórmulas, uma tabela `| Medida | Conta |` e, se ajudar, uma linha `- [Regra] …`. Em Direito, cite o artigo.

### Nível 2: dobrado

- `### Entenda do zero`: de 350 a 1.000 palavras, dividido em partes `#### Título {codigo}`. Passe disso só se o assunto tiver mais de 100 questões.
  - O título da parte precisa se explicar sozinho, porque aparece no botão da questão: "Ler agora: Desistir do consentimento".
  - A primeira é sempre `#### Exemplo {exemplo}`: uma situação pequena e concreta, que volta no resto do texto, e uma analogia do dia a dia quando ajudar.
  - Depois, de 3 a 7 partes, do simples ao difícil. Cada uma responde a uma pergunta que o leitor faria. O `codigo` é uma palavra minúscula, sem acento, e é para ele que a questão aponta. Não repita código.
  - Divida pelas perguntas que as questões fazem: se 10 questões cobram a mesma coisa, ela merece uma parte só dela.
- `### Comparativo rápido`: uma ou duas tabelas pequenas com o que se confunde. De 2 a 4 colunas, célula curta. Se nada se confunde, não ponha a seção.
- `### Teste-se`: 3 linhas `?> pergunta? :: resposta.` A pergunta pede raciocínio. A resposta diz o porquê em uma ou duas frases.
- `### Na lei`: só em Direito. Uma linha por artigo: `- lgpd/art-7 | As dez bases`. De 3 a 8 linhas, na ordem em que a pessoa procuraria.
- `### Resumo para revisar`: **só quando o material disser `"temResumo": false`**. De 4 a 8 itens, para reler na véspera.

## Etiquetas

No começo de um item ou parágrafo: `[Regra]`, `[Exceção]`, `[Prazo]` ou `[Pegadinha]`. Servem para achar com os olhos, então use pouco: no máximo duas por parte, e nunca em itens seguidos de uma mesma lista. Lista de exceções leva uma etiqueta só, na frase que abre a lista.

`[Prazo]` é para número de dias, meses ou anos.

## Conteúdo

- **Comece pelas questões.** Veja o que elas cobram e o que derruba as pessoas. Isso é a ficha. O que nunca caiu fica de fora ou vira meia linha.
- **Aproveite o que já existe.** Se o material traz explicação aprovada, reorganize: mantenha os exemplos, as contas e as regras já conferidas, e troque só o que o formato pede.
- **Explique antes de dar a regra.** Primeiro o que acontece no exemplo; depois o nome, a fórmula ou o artigo.
- **Não copie as questões.** O site é público. Exemplos, nomes, números e frases são seus. Doze palavras seguidas iguais às de uma questão reprovam o arquivo.
- **Lei: só o que está no material.** Cite o artigo de cada regra. Não complete de memória.
- **Conta e código: refaça.** Todo número fecha com o exemplo, e todo código dá o resultado que você mostra.
- **Regra com exceção não vira "sempre" nem "nunca".**
- **Não tem certeza? Não escreva.** Deixe fora e conte na resposta final.
- Não cite curso, professor nem apostila, e não diga que o texto foi feito por IA.

## Linguagem

- Frase curta, na voz ativa, uma ideia por frase. Nenhuma passa de 30 palavras; mire em 12.
- Parágrafo de até 3 frases e 45 palavras. Não empilhe regras com ponto e vírgula.
- Explique cada termo técnico e cada sigla na primeira vez.
- Negrito só na palavra que decide.
- Sem enchimento ("é importante ressaltar", "em suma", "crucial", "vamos lá"), sem emoji e sem exclamação.

## Forma

- Títulos só `###` e `####`. Listas só com `- `. Sem lista numerada, HTML, imagem, link ou linha divisória.
- Parágrafo, item e resposta terminam com pontuação. Antes de lista ou tabela, pode ser `:`.
- Tabela que não cabe em 298 px reprova. Troque linha por coluna ou encurte a célula.
- Código em bloco ` ```sql `, ` ```python ` ou ` ```r `, com linhas de até 31 caracteres.
- Número solto em texto comum (75 pedidos, 28,8). Fórmula entre `$…$` só em conta com símbolo ou fração. Decimal na fórmula: `0{,}05`.

## O arquivo de prova

```json
{
  "pegadinhas": { "Cebraspe": [["id1", "id2"], ["id3"]], "FGV": [["id4"]] },
  "trechos": { "id1": "papeis", "id2": "papeis", "id5": "topo" }
}
```

- `pegadinhas`: uma lista de ids por item da ficha, **na mesma ordem**. Só ids de questão de prova daquela banca.
- `trechos`: **todas** as questões do material, cada uma com o código da parte que explica o que ela cobra. Se nenhuma parte serve, use `"topo"`. Mais de 10% em "topo" é sinal de que falta uma parte.

## Antes de entregar

Rode `node ferramentas/conferir-ficha.mjs <disciplina>/<assunto>` até sair "pronta". Depois releia como quem não sabe o assunto:

1. Só com o nível 1, dá para desarmar as pegadinhas mais comuns?
2. Responda a 10 questões do material usando só a ficha. Errou por falta de informação? Inclua.
3. Refaça cada conta e abra cada artigo citado.
4. Cada pegadinha é verdadeira sozinha, sem exceção que a derrube?
5. Assuntos vizinhos dizem a mesma coisa? O "mas também" de Coesão e o de Sintaxe têm de bater.
