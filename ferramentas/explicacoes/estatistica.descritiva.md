### A ideia

A estatística descritiva resume muitos dados em poucos números: centro, dispersão e formato. Uma medida sozinha engana, pois grupos bem diferentes podem ter a mesma média.

Não misture média e mediana. A média sente extremos. A mediana olha só a posição central.

### Um exemplo para acompanhar

Cinco entregas de uma lanchonete numa noite:

| Entrega | Bairro | Avaliação | Tempo (min) |
|---|---|---|---|
| 1 | Centro | ótima | 10 |
| 2 | Centro | boa | 10 |
| 3 | Norte | boa | 13 |
| 4 | Sul | regular | 18 |
| 5 | Sul | ruim | 24 |

Os tipos de variável estão aí:

- **Qualitativa nominal**: sem ordem (bairro).
- **Qualitativa ordinal**: com ordem (avaliação).
- **Quantitativa discreta**: contagem (número de entregas).
- **Quantitativa contínua**: medição, aceita frações (tempo).

### 1. Onde os dados se concentram

Os tempos ordenados são 10, 10, 13, 18 e 24 minutos:

- **Média** ($\bar{x}$): soma e divide pela quantidade. Aqui, $\frac{10 + 10 + 13 + 18 + 24}{5} = 15$ minutos.
- **Mediana**: valor central da lista ordenada (o terceiro: 13 minutos).
- **Moda**: valor mais frequente (10 minutos). Sem repetição, não há moda.

Com quantidade **par**, a mediana é a média dos dois centrais. Em tabela por faixas, ela fica na primeira faixa em que a frequência acumulada atinge 50%.

A média é **puxada por extremos**. Se a entrega 5 atrasar de 24 para 74 minutos, a média salta para 25. A mediana segue em 13: é **resistente**.

### 2. O quanto os dados se espalham

A **amplitude** subtrai o menor valor do maior: 14 minutos (24 menos 10). Ela olha só as pontas.

Os desvios em relação à média 15 são -5, -5, -2, 3 e 9, e sempre somam **zero**. A média minimiza a soma dos quadrados desses desvios. A mediana minimiza a soma dos módulos.

Os quadrados (25, 25, 4, 9 e 81) somam 144. A **variância** divide essa soma:

- **Amostral** ($s^2$): divide por $n - 1$, dando $s^2 = \frac{144}{4} = 36$.
- **Populacional** ($\sigma^2$): divide por $n$, dando $\sigma^2 = \frac{144}{5} = 28{,}8$.

A raiz volta à unidade original e dá o **desvio-padrão**: $s = \sqrt{36} = 6$ minutos. Com dados todos iguais, ele vale zero.

Um desvio maior nem sempre indica mais dispersão. Para comparar tempo e preço, ou grupos de médias bem diferentes, use o **coeficiente de variação** (CV), sem unidade: $CV = \frac{s}{\bar{x}} = \frac{6}{15} = 0{,}4$, ou 40%.

### 3. Assimetria e mudanças de escala

Nas entregas, **moda (10) < mediana (13) < média (15)**. O tempo alto puxa a média e cria cauda à direita: **assimetria positiva**. Na negativa (à esquerda), a média fica abaixo da mediana.

Em dados simétricos, como valores igualmente espaçados, média e mediana coincidem. Com assimetria moderada, vale a relação de Pearson: $Mo \approx 3\,Md - 2\,\bar{x}$ (aqui, $3 \times 13 - 2 \times 15 = 9$).

Ao alterar todos os dados:

| | Somar 10 | Multiplicar por $k$ |
|---|---|---|
| Média, mediana e moda | sobem 10 | multiplicam por $k$ |
| Desvio-padrão | **não muda** | multiplica por $k$, sem o sinal |
| Variância | **não muda** | multiplica por $k^2$ |

Somar 10 desloca tudo junto, sem mudar as distâncias. Dobrar os tempos dobra a média (30) e o desvio (12), mas **quadruplica** a variância (de 36 para 144).

Essa regra explica o **escore Z** (*Z-score*): $Z = \frac{x - \bar{x}}{s}$. Toda série padronizada tem **média zero** e **desvio-padrão 1**.

### 4. Quantis e boxplot

**Quantis** dividem os dados ordenados em partes com a **mesma quantidade** de registros. Os **quartis** fazem quatro fatias de 25%: $Q_1$, mediana ($Q_2$) e $Q_3$.

Com 100 entregas no mês, o **boxplot** (diagrama de caixa) vai de $Q_1 = 10$ a $Q_3 = 20$ minutos. A caixa cobre os **50% centrais**, e o traço interno marca a **mediana** (14).

A largura da caixa é a **amplitude interquartílica** (AIQ): $Q_3 - Q_1 = 10$, diferente da amplitude total.

As cercas definem **valores atípicos** (*outliers*):

- Inferior: $Q_1 - 1{,}5 \times AIQ = -5$ minutos.
- Superior: $Q_3 + 1{,}5 \times AIQ = 35$ minutos.

Os **bigodes** param no **último dado** dentro da cerca, nunca na cerca. Com maiores tempos de 33 e 42 minutos, o bigode para em **33**, e **42** vira ponto isolado.

O boxplot tradicional **não mostra a média** nem o tamanho da amostra.

### O que a banca troca

| É errado dizer que… | Na verdade |
|---|---|
| a mediana muda muito com extremos | quem muda é a média |
| assimetria à direita puxa a média para baixo | puxa a média para cima |
| somar 10 aumenta a variância em 100 | somar constante não muda a variância |
| variância amostral divide por $n$ | divide por $n - 1$ |
| desvio maior é sempre mais dispersão | com unidades ou médias diferentes, compare pelo CV |
| no boxplot, a linha na caixa é a média | ela marca a mediana |
| o bigode vai até a cerca de 1,5 AIQ | para no último dado dentro dela |

### Teste-se

?> Todos os salários de um setor sobem R$ 300. O que muda na média e no desvio-padrão? :: A média sobe R$ 300, e o desvio não muda. Somar um valor fixo desloca tudo junto sem alterar as distâncias.
?> Um conjunto tem $Q_1 = 30$, $Q_3 = 50$ e maiores valores 76 e 84. Onde para o bigode superior? :: Em 76. Com $AIQ = 20$, a cerca superior é 80, então 76 é o maior dado dentro dela e 84 vira ponto isolado.
?> Duas turmas têm desvio-padrão 2, com médias 4 e 8. Qual varia mais em termos relativos? :: A de média 4. Seu CV é 50% ($\frac{2}{4}$), contra 25% ($\frac{2}{8}$) da outra.
