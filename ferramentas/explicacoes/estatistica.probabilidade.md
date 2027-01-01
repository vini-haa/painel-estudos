### A ideia

Probabilidade mede a chance de um evento, de 0 (impossível) a 1 (certo). Essa chance muda com informação nova, porque o grupo de casos possíveis encolhe.

A confusão clássica é inverter a condição. A chance de o teste rejeitar uma peça com defeito difere da chance de uma peça rejeitada ter defeito. O teorema de Bayes faz essa inversão.

### Um exemplo para acompanhar

Uma fábrica testa 1.000 garrafas térmicas contra vazamento. Só 40 têm defeito (4%), e 960 estão boas (96%). A máquina rejeita 80% das defeituosas e, por engano, 5% das boas:

| Garrafa | Rejeitada | Aprovada | Total |
|---|---|---|---|
| Defeito | 32 | 8 | 40 |
| Boa | 48 | 912 | 960 |
| Total | 80 | 920 | 1.000 |

Guarde duas letras: D é defeito, e R é rejeição. Ao acaso, a chance de defeito é 4%, e a de rejeição é 8%.

### 1. Como somar chances sem contar duas vezes?

Qual a chance de a garrafa ter defeito **ou** ser rejeitada? Somar 40 com 80 dá 120 e conta duas vezes as 32 garrafas que têm os dois.

Subtraia a **interseção** (os dois juntos): sobram 88 garrafas (8,8%). A fórmula da **união** é $P(D \cup R) = P(D) + P(R) - P(D \cap R)$. No exemplo, $0{,}04 + 0{,}08 - 0{,}032 = 0{,}088$.

Só some direto em eventos **mutuamente exclusivos**, impossíveis juntos. Nenhuma garrafa é boa e defeituosa ao mesmo tempo: $P(D \cap \bar{D}) = 0$.

O **complementar** é o que sobra de um evento, marcado com barra: $P(\bar{R}) = 1 - P(R) = 0{,}92$. Quando a prova pede "pelo menos um", calcule o contrário e tire de 1.

Em dois sorteios com reposição, a chance de nenhuma rejeição é $0{,}92 \times 0{,}92 = 0{,}8464$. A de **pelo menos uma** é $1 - 0{,}8464 = 0{,}1536$ (15,36%).

### 2. O que muda quando você já sabe algo?

**Probabilidade condicional** é a chance de um evento sabendo que outro já ocorreu. Escrevemos $P(A \mid B)$ e lemos "probabilidade de A dado B".

Na prática, você **corta a tabela** e fica só com o grupo conhecido:

- **Dado que tem defeito**, qual a chance de rejeição? Na linha de defeito (40): $P(R \mid D) = \frac{32}{40} = 0{,}80$ (80%).
- **Dado que foi rejeitada**, qual a chance de defeito? Na coluna de rejeitadas (80): $P(D \mid R) = \frac{32}{80} = 0{,}40$ (40%).

Com probabilidades, divida a interseção pelo evento dado: $P(D \mid R) = \frac{P(D \cap R)}{P(R)} = \frac{0{,}032}{0{,}08} = 0{,}40$.

Note o contraste: $P(R \mid D)$ deu 80%, mas $P(D \mid R)$ deu 40%. O evento após a barra define o denominador e muda o universo.

### 3. Independentes ou mutuamente exclusivos?

Dois eventos são **independentes** quando um não altera a chance do outro: $P(A \mid B) = P(A)$. Isso equivale a multiplicar: $P(A \cap B) = P(A) \cdot P(B)$.

Na fábrica, defeito e rejeição **não** são independentes. A rejeição eleva a chance de defeito de 4% para 40%. Na conta, $P(D) \cdot P(R) = 0{,}0032$ difere de $P(D \cap R) = 0{,}032$.

Se dois eventos são independentes, seus complementares também são. Quando a cor da tampa não afeta o defeito, não afeta a chance de a garrafa estar boa.

Já eventos mutuamente exclusivos com chance positiva **nunca** são independentes. Se a garrafa está boa, a chance de defeito zera. Como um impede o outro, $P(A \cap B) = 0$ nunca iguala $P(A) \cdot P(B) > 0$.

Em sorteios, **com reposição** mantém o lote igual e gera eventos independentes. **Sem reposição**, cada retirada muda as chances da próxima.

### 4. Como inverter a pergunta com o teorema de Bayes?

Na prova, você recebe só as taxas: 4% de defeito, 80% de rejeição nas defeituosas e 5% nas boas.

Primeiro some os dois caminhos de rejeição, **ponderados** pelo peso de cada grupo. Essa é a **lei da probabilidade total**: $P(R) = 0{,}80 \times 0{,}04 + 0{,}05 \times 0{,}96 = 0{,}08$.

Depois, o **teorema de Bayes** divide o caminho desejado pelo total: $P(D \mid R) = \frac{P(R \mid D)P(D)}{P(R)} = \frac{0{,}032}{0{,}08} = 0{,}40$. Um atalho seguro é imaginar 1.000 itens e montar a tabela.

Repare: 60% das rejeitadas estão **boas** (48 de 80). Em evento raro, um erro pequeno no grupo grande gera mais falsos alertas do que acertos.

Se a banca pedir a taxa inicial p a partir do resultado final, monte a mesma fração. Para metade das rejeitadas ter defeito, os grupos empatam: $0{,}80p = 0{,}05(1 - p)$, cerca de 5,9%.

### O que a banca troca

| É errado dizer que… | Na verdade |
|---|---|
| eventos mutuamente exclusivos são independentes | com chance positiva, nunca são: um impede o outro |
| $P(A \mid B)$ é sempre igual a $P(B \mid A)$ | em geral diferem, porque muda o universo |
| $P(A \cup B)$ é sempre $P(A) + P(B)$ | se podem ocorrer juntos, subtraia $P(A \cap B)$ |
| na fórmula de $P(A \mid B)$, o denominador é $P(A)$ | o denominador é $P(B)$, o evento dado |
| a taxa total é sempre a média simples dos grupos | pondere cada taxa pela fatia do grupo |
| positivo em teste de 90% quase garante o defeito | em evento raro, falsos alertas podem ser maioria |
| chance (*odds*) e probabilidade são iguais | probabilidade divide pelo total, e chance pelos desfavoráveis |

### Teste-se

?> Se $P(A) = 0{,}6$, $P(B) = 0{,}5$ e $P(A \cup B) = 0{,}8$, A e B são independentes? :: Sim. Pela união, $P(A \cap B) = 0{,}6 + 0{,}5 - 0{,}8 = 0{,}3$, igual a $P(A) \cdot P(B) = 0{,}3$.
?> Uma loja vende 70% online (10% atrasam) e 30% por telefone (20% atrasam). A taxa total de atraso é 15%? :: Não, é 13%. Os grupos têm pesos diferentes, então ponderamos: $0{,}70 \times 0{,}10 + 0{,}30 \times 0{,}20 = 0{,}13$.
?> Em 1.000 exames, 2% têm um problema raro. O teste detecta todos os doentes e dá 5% de falso positivo nos saudáveis. Quem testa positivo provavelmente tem o problema? :: Não, a chance fica perto de 29%. São 20 positivos verdadeiros contra 49 falsos (5% de 980), dando $\frac{20}{69} \approx 29\%$.
