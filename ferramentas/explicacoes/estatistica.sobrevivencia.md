### A ideia

A análise de sobrevivência mede o **tempo até um evento**, como inadimplência, saída de cliente ou falha de peça. O desafio é que muitos casos terminam sem o evento, o que se chama **censura**.

Por causa dela, média comum e regressão linear distorcem o resultado. O evento não precisa ser ruim: pode ser uma cura.

### Um exemplo para acompanhar

Um banco acompanha 5 empréstimos por 12 meses até o primeiro atraso grave:

| Cliente | Mês | O que houve |
|---|---|---|
| Ana | 2 | atrasou |
| Beto | 4 | atrasou |
| Caio | 5 | quitou antes |
| Duda | 9 | atrasou |
| Eva | 12 | sem atraso no fim |

De Caio e Eva, só sabemos que resistiram **pelo menos** até essas datas.

### 1. Censura: por que não excluir Caio e Eva?

Caio e Eva são casos de **censura à direita**, o tipo mais comum. Ela ocorre quando o estudo acaba ou o cliente sai antes do evento.

Se você apagar os censurados, sobram Ana, Beto e Duda, com média de 5 meses. Essa conta ignora os 12 meses de Eva e **subestima** o tempo real.

Tratar censura como atraso causa o mesmo erro. A análise aproveita o tempo parcial desses casos, mas exige **censura não informativa**: sair não pode depender do risco de atrasar.

### 2. Sobrevivência e risco

A **função de sobrevivência** $S(t) = P(T > t)$ dá a chance de o tempo $T$ até o evento passar de $t$. Ela começa em 1 no instante zero e nunca sobe.

A **função de risco** (*hazard*) $h(t)$ mede a taxa instantânea do evento em $t$, para quem chegou até lá sem falhar. Ela é uma **taxa**, não uma probabilidade, por isso **pode passar de 1**.

As duas se ligam pelo **risco acumulado** $H(t)$, que soma as taxas até $t$: $S(t) = e^{-H(t)}$. Quanto maior o risco acumulado, menor a sobrevivência.

### 3. Kaplan-Meier e o teste log-rank

Para estimar $S(t)$ direto dos dados, sem escolher uma distribuição pronta, usa-se o estimador **não paramétrico** de **Kaplan-Meier**.

Em cada instante $t_i$ com evento, contamos os eventos ($d_i$) e o grupo em risco ($n_i$), isto é, quem ainda não teve o evento nem saiu. Depois multiplicamos quem escapou: $\hat{S}(t) = \prod_{t_i \le t}\left(1 - \frac{d_i}{n_i}\right)$. No exemplo:

| Mês | Conta | $\hat{S}(t)$ |
|---|---|---|
| 2 | $1 \times \frac{4}{5}$ | 0,80 |
| 4 | $0{,}80 \times \frac{3}{4}$ | 0,60 |
| 5 (censura) | não muda | 0,60 |
| 9 | $0{,}60 \times \frac{1}{2}$ | 0,30 |
| 12 (censura) | não muda | 0,30 |

A curva forma **degraus** e só desce quando há **evento**. A censura de Caio no mês 5 não muda $\hat{S}(t)$, mas reduz $n_i$ de 3 para 2 no mês 9. Se censura e evento empatam no mesmo mês, o censurado ainda conta em $n_i$.

Para comparar grupos, como empréstimos com e sem garantia, usa-se o teste **log-rank**. A hipótese nula ($H_0$) diz que as curvas são iguais ao longo do tempo.

### 4. Regressão de Cox

Para medir o efeito de fatores como renda e juros sobre o risco, usa-se o **modelo de Cox**: $h(t \mid x) = h_0(t)\,e^{\beta x}$.

Ele é **semiparamétrico**: deixa livre o risco de base $h_0(t)$, sem exigir distribuição para o tempo, e estima apenas os parâmetros $\beta$.

A leitura usa a **razão de riscos** (*hazard ratio*, HR): quanto o risco se multiplica a cada unidade a mais de $x$. Ela é dada por $HR = e^{\beta}$:

- $HR = 1$: a variável não altera o risco.
- $HR > 1$: aumenta o risco. Um HR de 1,5 indica risco **50% maior**, e não tempo 50% menor.
- $HR < 1$: efeito protetor. Um HR de 0,70 reduz o risco em 30%.

A hipótese central é a de **riscos proporcionais**: o HR fica **constante** no tempo. Confere-se isso com os **resíduos de Schoenfeld**.

### 5. Modelos paramétricos

Os modelos **paramétricos** escolhem uma distribuição fixa para o tempo até o evento. Os dois principais variam no formato do risco $h(t)$:

- **Exponencial**: risco **constante** no tempo. A chance instantânea de atrasar no mês 10 é igual à do mês 1.
- **Weibull**: o **parâmetro de forma** dita o risco. Maior que 1, ele **cresce**, como no desgaste; menor que 1, **cai**; igual a 1, fica constante, e o modelo vira o exponencial.

### O que a banca troca

| É errado dizer que… | Na verdade |
|---|---|
| excluir censurados à direita não altera a estimativa | subestima o tempo até o evento |
| a função de risco fica sempre entre 0 e 1 | é uma taxa e pode passar de 1 |
| a curva de Kaplan-Meier cai na censura | só desce nos instantes com evento |
| o modelo de Cox é paramétrico | é semiparamétrico e deixa $h_0(t)$ livre |
| HR de 1,5 reduz o tempo médio em 50% | indica risco instantâneo 50% maior |
| o modelo exponencial aceita risco crescente | tem risco constante no tempo |

### Teste-se

?> No mês 7, há 5 em risco e $\hat{S}(6) = 0{,}80$. Um sai sem atrasar no mês 7, e outro atrasa no mês 8. Qual é $\hat{S}(8)$? :: 0,60. A censura reduz o grupo em risco para 4 sem derrubar a curva, e no mês 8 temos $0{,}80 \times \frac{3}{4}$.
?> No modelo de Cox, "renda alta" tem HR de 0,70. O risco aumenta ou diminui, e em quanto? :: Diminui em 30%. Como o HR está abaixo de 1, o fator reduz o risco instantâneo.
?> Numa carteira, quem está prestes a atrasar encerra a conta antes. Qual suposição foi violada? :: A censura não informativa. A saída depende do risco do evento, o que enviesa a curva.
?> O risco de atraso é alto no início e cai depois. O modelo exponencial serve? :: Não, pois o exponencial exige risco constante. O modelo Weibull serve por aceitar risco decrescente.
