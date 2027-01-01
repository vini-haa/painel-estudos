### Ideia central

Antes de contar, pergunte: a ordem importa? Dois grupos se sobrepõem? Dá para contar o que **não** serve e subtrair do total?

### Pegadinhas

#### FGV

- Sem ordem é **combinação**, não arranjo.
- No **ou**, subtraia o que conta duas vezes.
- **Pelo menos um**: 1 menos nenhum.

### Fórmulas

| Medida | Conta |
|---|---|
| **Arranjo** | $\dfrac{n!}{(n-p)!}$ |
| **Combinação** | $\dbinom{n}{p}=\dfrac{n!}{p!\,(n-p)!}$ |
| **Repetidos** | $\dfrac{n!}{a!\,b!}$ |
| **União** | $A+B-(A\cap B)$ |

- [Regra] Peças juntas viram **um bloco**, que conta como uma peça. Multiplique pela ordem **interna**, salvo peças iguais ou ordem já fixada.

### Entenda do zero

#### Exemplo {exemplo}

Cinco amigos, Ana, Bia, Caio, Davi e Eva, vão a uma lanchonete com 3 lanches e 2 sucos. Eles formam fila, escolhem comissões e sorteiam prêmios. Este grupo guia o resto.

Pense em montar um prato: você escolhe uma coisa por vez. Contar é descobrir quantos pratos diferentes existem.

#### Etapas que se multiplicam {multiplicativo}

Um combo leva 1 lanche **e** 1 suco: $3 \cdot 2 = 6$ combos. Cada lanche combina com os 2 sucos.

Se a pessoa escolhe 1 lanche **ou** 1 suco, e nunca os dois, são $3 + 2 = 5$ opções.

[Regra] Etapas seguidas multiplicam. Casos separados, que não se sobrepõem, somam.

Uma senha de 3 dígitos com repetição tem $10 \cdot 10 \cdot 10 = 1000$ formas. Sem repetir, $10 \cdot 9 \cdot 8 = 720$, pois cada escolha tira uma opção.

#### Filas, anagramas e mesas {permutacao}

Os 5 amigos em fila: $5 \cdot 4 \cdot 3 \cdot 2 \cdot 1 = 120$, ou $5!$.

**Anagrama** é cada ordem possível das letras de uma palavra. Com letras repetidas, divida pelo fatorial de cada repetição. BANANA tem 3 letras A e 2 letras N: $\frac{6!}{3!\,2!}=60$ anagramas.

**Juntos**: Ana e Bia lado a lado formam um bloco. Com os outros três, são 4 peças: $4! = 24$. O bloco tem 2 ordens internas: $24 \cdot 2 = 48$.

**Não juntos**: total menos juntos, $120 - 48 = 72$.

[Pegadinha] Não há ordem interna para multiplicar se as peças são **iguais**, como SS, ou se a ordem já vem fixada, como "Ana logo antes de Bia".

**Lugar vazio** conta como mais uma peça. Ana, Bia e Caio ocupam uma fila de 4 cadeiras, com Ana e Bia juntas. São 3 peças (o bloco, Caio e a cadeira vazia): $3! \cdot 2 = 12$.

**Ao lado de um e longe do outro**: liste as filas. Com três amigos, Ana fica ao lado só de Bia em 2 das 6 filas (Ana-Bia-Caio e Caio-Bia-Ana), com chance $\frac{1}{3}$.

**Posição numa lista**: com os algarismos 1, 2, 3 e 4, cada algarismo inicial abre um bloco de $3! = 6$ números. Em ordem crescente, o 20º número começa por 4 (19º ao 24º) e é 4132.

**Mesa redonda**: girar todo mundo não muda a disposição. Os 5 amigos dão $\frac{120}{5}=24$, ou $(5-1)!$. Com lugares vazios, conte as ocupações e divida pelo número de lugares.

#### Escolher: a ordem importa? {ordem}

Escolha 3 dos 5 amigos.

- Para presidente, vice e tesoureiro, a ordem importa: $5 \cdot 4 \cdot 3 = 60$, que é o **arranjo**.
- Para um grupo de 3, a ordem não importa. Cada grupo foi contado $3! = 6$ vezes, então $\frac{60}{6}=10$, a **combinação**.

[Regra] Senha, fila e pódio têm ordem. Comissão, grupo, cartela e aposta não têm.

Escolher quem fica de **fora** dá o mesmo resultado: $\binom{5}{3}=\binom{5}{2}=10$.

**Pares**: 5 pontos formam $\binom{5}{2}=10$ segmentos. Um sexto ponto liga-se aos 5 antigos: $10 + 5 = 15 = \binom{6}{2}$. Se cada segmento vale a soma dos seus dois pontos, cada ponto aparece em 4 segmentos. Valores 1, 2, 3, 4 e 5 (soma 15) dão $4 \cdot 15 = 60$.

**Escolher as jogadas**: em 5 lançamentos, os jeitos de ter exatamente 2 caras são $\binom{5}{2}=10$. Dividir os 5 amigos em um time de 3 e um de 2 também dá 10.

#### Dois conjuntos que se cruzam {conjuntos}

De 1 a 30, quantos números são múltiplos de 2 **ou** de 3? Há 15 de 2 e 10 de 3, mas os 5 múltiplos de 6 entraram nas duas contas: $15 + 10 - 5 = 20$.

[Regra] $n(A \cup B) = n(A) + n(B) - n(A \cap B)$. O **ou** inclui quem está nos dois.

Se o intervalo não começa em 1, subtraia o que ficou para trás. De 101 a 200, os múltiplos de 7 são os 28 até 200 menos os 14 até 100: 14.

Vale também para restrições na fila. Ana não pode ser a primeira e Eva não pode ser a última. Total: 120. Ana primeira: $4! = 24$. Eva última: 24. As duas juntas: $3! = 6$. Resultado: $120 - 24 - 24 + 6 = 78$.

Com anagramas, vale o mesmo: começar por uma letra **ou** terminar em outra soma os dois casos e tira o que cumpre os dois. Ao fixar uma letra, refaça a conta com as que sobram: BANANA começando por B dá $\frac{5!}{3!\,2!}=10$.

#### Probabilidade {probabilidade}

Quando todos os resultados têm a mesma chance, a probabilidade é favoráveis sobre possíveis. Sorteie 2 dos 5 amigos: há $\binom{5}{2}=10$ pares. Ana e Bia saem juntas em 1 deles, com chance $\frac{1}{10}$.

[Regra] O **e** multiplica, com a segunda chance já ajustada pela primeira. O **ou** soma, se os casos não se sobrepõem.

**Pelo menos um**: prefira o complementar. Uma moeda com chance $\frac{1}{4}$ de cara, em 3 lançamentos: nenhuma cara é $\left(\frac{3}{4}\right)^3=\frac{27}{64}$. Pelo menos uma é $1-\frac{27}{64}=\frac{37}{64}$.

**Sem reposição**, o total cai a cada retirada. Numa urna com 3 bolas vermelhas e 2 azuis, duas vermelhas saem com $\frac{3}{5}\cdot\frac{2}{4}=\frac{3}{10}$. Com reposição seria $\frac{3}{5}\cdot\frac{3}{5}=\frac{9}{25}$.

**Mesma cor em duas urnas**: some as cores, cada uma um produto. Urna X com 2 vermelhas e 3 azuis, urna Y com 1 vermelha e 4 azuis: $\frac{2}{5}\cdot\frac{1}{5}+\frac{3}{5}\cdot\frac{4}{5}=\frac{14}{25}$.

**Caminhos**: se o primeiro passo muda o que vem depois, multiplique ao longo de cada caminho e some os caminhos que dão o resultado.

Numa escada, você sobe 1 ou 2 degraus por vez, com a mesma chance. Pisa no 2º degrau indo direto ($\frac{1}{2}$) ou de um em um ($\frac{1}{4}$): $\frac{3}{4}$. Para o 3º, some metade da chance do 2º e metade da do 1º: $\frac{3}{8}+\frac{1}{4}=\frac{5}{8}$.

**Incógnita**: numa urna com 6 bolas vermelhas, 4 azuis e $v$ verdes, a chance de verde é $\frac{v}{10+v}$. Se for $\frac{1}{3}$, então $3v = 10 + v$ e $v = 5$. As verdes entram no total.

**Jogo honesto**: o ganho esperado é zero. Ganhar R$ 10 com chance $\frac{1}{6}$ e pagar $x$ com chance $\frac{5}{6}$ pede $10 \cdot \frac{1}{6} = x \cdot \frac{5}{6}$, logo $x = 2$.

#### Independentes e exclusivos {eventos}

No dado, $A$ é o resultado par e $B$ é o resultado ímpar. São **exclusivos**: não saem juntos, e $P(A \cap B)=0$. Como $\frac{1}{2}\cdot\frac{1}{2}\neq 0$, não são independentes.

Agora $C$ é o resultado maior que 4, ou seja, 5 ou 6. Só o 6 é par e maior que 4, então $P(A \cap C)=\frac{1}{6}=\frac{1}{2}\cdot\frac{1}{3}$. São **independentes**.

[Regra] Independência é $P(A \cap B)=P(A)\,P(B)$. Condicional é $P(A|B)=\frac{P(A \cap B)}{P(B)}$, com $P(B)>0$. O complementar, $P(A^c)=1-P(A)$, vale para **qualquer** evento.

### Comparativo rápido

| | Arranjo | Combinação |
|---|---|---|
| A ordem importa? | sim | **não** |
| Exemplo | pódio | comissão |
| Dos 5 amigos, 3 | 60 | 10 |

| Eventos | $P(A \cap B)$ |
|---|---|
| Exclusivos | 0 |
| Independentes | $P(A)\,P(B)$ |
| Os dois, com chances positivas | **impossível** |

### Teste-se

?> Uma fila de 6 pessoas tem Davi e Eva lado a lado. De quantas formas? :: $5! \cdot 2 = 240$. O par vira 1 bloco com os outros 4, e o bloco troca de ordem por dentro.
?> Em 4 lançamentos de um dado, qual é a chance de sair 6 ao menos uma vez? :: $1-\left(\frac{5}{6}\right)^4=1-\frac{625}{1296}=\frac{671}{1296}$. É mais fácil contar o contrário: nenhum 6.
?> De 1 a 100, quantos números são múltiplos de 4 ou de 10? :: 25 de 4, 10 de 10 e 5 de 20, o mínimo múltiplo comum. Então $25+10-5=30$.
