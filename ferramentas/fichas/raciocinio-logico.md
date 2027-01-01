# Raciocínio lógico

## proposicoes | Proposições, equivalências e quantificadores
Proposição é frase declarativa com valor V ou F. Pergunta, ordem e exclamação não são, nem frase aberta ("$x+2=5$", "Ele é fiscal").

| | Só é… | Negação |
|---|---|---|
| $P \land Q$ (e) | V se as duas são V | $\neg P \lor \neg Q$ |
| $P \lor Q$ (ou) | F se as duas são F | $\neg P \land \neg Q$ |
| $P \to Q$ (se, então) | F se V → F | $P \land \neg Q$ |
| $P \leftrightarrow Q$ | V se iguais | ou um, ou outro |

**Equivalências do condicional**: $P \to Q \equiv \neg Q \to \neg P$ (contrapositiva) $\equiv \neg P \lor Q$. A **negação** do *se… então* é "P **e não** Q": não leva *se*.
- *P é suficiente para Q* e *Q é necessário para P* dizem $P \to Q$. "**P somente se Q**" também é $P \to Q$.
- Recíproca ($Q \to P$) **não** equivale.

**Quantificadores**: a negação de "todo A é B" é "**algum** A **não** é B". A de "algum A é B" é "**nenhum** A é B". A de "nenhum A é B" é "algum A é B".

**Argumento válido**: se as premissas fossem verdadeiras, a conclusão seria obrigatória. Não importa se as premissas são reais.

## conjuntos-contagem | Conjuntos, contagem e probabilidade básica
**Conjuntos**: $n(A \cup B) = n(A) + n(B) - n(A \cap B)$. Com diagrama, preencha **de dentro para fora**: primeiro a interseção dos três.
- "Só A" exclui os outros; "A" inclui tudo o que está em A.

**Contagem**
- **Princípio multiplicativo**: etapas sucessivas multiplicam ("e"). Casos separados somam ("ou").
- **Permutação** de $n$: $n!$. Com repetidos, divida por $k!$ de cada repetido. Circular: $(n-1)!$.
- **Arranjo** (a ordem importa): $\frac{n!}{(n-p)!}$. **Combinação** (a ordem não importa): $\binom{n}{p}=\frac{n!}{p!\,(n-p)!}$.
- Senha, fila e pódio têm ordem. Comissão, grupo e aposta não têm.

**Probabilidade**: favoráveis ÷ possíveis, se todos são igualmente prováveis. "**Pelo menos um**" sai mais rápido pelo complementar: $1 - P(\text{nenhum})$.
Sem reposição, o total diminui a cada retirada.

## aritmetica | Aritmética, proporção, porcentagem e juros
- **Aumento e desconto sucessivos multiplicam**: +20% e depois −20% dá $1{,}2 \times 0{,}8 = 0{,}96$, queda de 4%.
- Para **voltar** ao valor antes de um aumento de 25%, divida por 1,25 (não é tirar 25%).
- **Ponto percentual** é a diferença entre taxas: de 10% para 12% são 2 pontos, ou 20% de aumento.

**Proporção**: grandezas diretas crescem juntas; inversas, uma sobe e a outra cai (mais operários, menos dias). Na regra de três composta, compare cada grandeza com a pergunta.
**Divisão proporcional** a 2, 3 e 5: some (10) e distribua por partes. Inversamente a 2 e 3: use $\frac12$ e $\frac13$.

**Juros simples**: $J = C\,i\,t$. **Compostos**: $M = C(1+i)^t$. Taxa e tempo na mesma unidade. No primeiro período, os dois dão o mesmo valor; depois, o composto passa.

**Divisibilidade**: MMC para "quando voltam a coincidir"; MDC para "maior tamanho igual para dividir".

## situacoes-logicas | Relações arbitrárias, sequências e deduções
**Associação** (quem tem o quê): monte uma tabela com pessoas nas linhas e características nas colunas. Cada "sim" gera "não" no resto da linha e da coluna. Comece pela informação que resolve algo sozinha.

**Verdades e mentiras**: suponha que um fala a verdade e siga até achar contradição. Duas frases que se contradizem têm exatamente uma verdadeira: isso já conta quantos mentem.

**Ordem e posição**: desenhe a fila ou a mesa. "Entre A e B há três pessoas" não quer dizer que A vem antes de B.

**Sequências**: teste diferença, razão, diferença das diferenças, soma dos dois anteriores e duas sequências intercaladas. Em ciclo, divida a posição pelo tamanho do ciclo e use o **resto** (resto zero é o último do ciclo).

**Pior caso** ("no mínimo quantos para garantir"): conte o máximo que pode dar errado e some 1. Com 4 cores, para garantir 2 iguais: $4 + 1 = 5$.

**Calendário**: 365 dias = 52 semanas + 1 dia. O mesmo dia do ano seguinte avança 1 dia da semana, ou 2 se passar por 29 de fevereiro.

## geometria-graficos | Geometria, plano cartesiano, gráficos e tabelas
- **Áreas**: triângulo $\frac{bh}{2}$; trapézio $\frac{(B+b)h}{2}$; círculo $\pi r^2$; equilátero $\frac{l^2\sqrt3}{4}$. **Circunferência**: $2\pi r$.
- **Pitágoras** (só em triângulo retângulo; $a$ = hipotenusa): $a^2=b^2+c^2$. Ternas: 3-4-5, 5-12-13, 8-15-17.
- **Soma dos ângulos internos** de um polígono de $n$ lados: $(n-2)\cdot 180°$; no regular, cada ângulo = essa soma $\div n$.
- **Semelhança**: se os lados aumentam $k$ vezes, a área aumenta $k^2$ e o volume, $k^3$.
- **Distância entre pontos**: $\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}$. **Inclinação** da reta: $\frac{y_2-y_1}{x_2-x_1}$. **Ponto médio**: média das coordenadas.

**Unidades**: $1\,m^2 = 10^4\,cm^2$; $1\,m^3 = 1000$ litros; $1\,L = 1\,dm^3$.

**Gráficos e tabelas**: leia título, unidade e escala antes dos números. Confira se o eixo começa em zero, se o total é 100% e se a pergunta quer **valor**, **variação** ou **variação percentual**: $\frac{\text{final}-\text{inicial}}{\text{inicial}}$.
