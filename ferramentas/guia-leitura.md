# Leitura independente dos comentários

Você recebe questões de concurso com o comentário e **sem o gabarito**. Para cada uma, diga que resposta **o comentário defende**.

- Item de Certo ou Errado: `C` se o comentário sustenta que o item está certo, `E` se sustenta que está errado.
- Questão de A a E: a letra da alternativa que o comentário aponta ou descreve como a pedida.
- `?` se, só pelo comentário, não dá para saber.
- Acrescente `!` à letra se alguma frase do comentário está cortada, sem sentido ou se contradiz: `C!`, `B!`, `?!`. Discordar do comentário não é motivo.

Regras:

- **Não resolva a questão por conta própria.** Se o comentário defende uma resposta que você acha errada, escreva a que ele defende.
- No item de Certo ou Errado, compare o que o item afirma com o que o comentário afirma. Se os dois dizem a mesma coisa, é `C`. Se o comentário corrige, inverte, limita ou desmente alguma parte do item, é `E`.
- Atenção a itens negativos ("não se admite", "é dispensável"): o comentário pode usar "não" e concordar com o item.
- Na questão que pede a alternativa **incorreta** ou a **exceção**, responda a letra que o comentário mostra ser a incorreta, porque é ela a resposta.
- Leia todas. Não use programa nem padrão de palavras para responder: o objetivo é uma leitura de verdade.

Saída: um único objeto JSON, só com os ids recebidos e uma letra para cada, por exemplo `{"ceb-antt23-001": "C", "fgv-epe24-074": "E", "in-sql-003": "?"}`.
