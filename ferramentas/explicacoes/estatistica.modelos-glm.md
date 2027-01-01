### A ideia

A regressão linear prevê valores contínuos, como faturamento. Para respostas "sim ou não", uma reta pode devolver números negativos ou acima de 1. A **regressão logística** resolve isso e entrega sempre uma probabilidade entre 0 e 1.

Ela integra os **modelos lineares generalizados (GLM)**, que também tratam contagens. Já os **dados em painel** acompanham as mesmas unidades no tempo para controlar fatores não observados.

### Um exemplo para acompanhar

Uma cooperativa acompanha duas lojas por dois anos, anotando dívida, atraso e alertas:

| Loja | Ano | Dívida | Atraso | Alertas |
|---|---|---|---|---|
| Norte | 2024 | 1 | sim | 3 |
| Norte | 2025 | 2 | sim | 6 |
| Sul | 2024 | 0 | não | 0 |
| Sul | 2025 | 1 | não | 1 |

Com dívida 1, Norte atrasou e Sul não: cada loja tem uma gestão que a tabela não mostra.

### 1. Como a logística prevê e classifica

Para prever se a loja atrasa (1) ou não (0), use **regressão logística**, voltada a resposta **categórica** (em geral binária). Para resposta contínua, como o faturamento, vale a regressão linear.

A **função sigmoide** comprime a soma linear entre 0 e 1: $p = \frac{1}{1 + e^{-(b_0 + b_1 x)}}$. Os coeficientes saem por **máxima verossimilhança**, não por mínimos quadrados.

Se $b_0 + b_1 x = \ln(4)$, temos $e^{-\ln(4)} = 0{,}25$ e $p = \frac{1}{1 + 0{,}25} = 0{,}8$. Acima do corte padrão de 0,5, o modelo prevê classe 1.

Atenção ao sinal do expoente: se a fórmula for $p(x) = \frac{1}{1 + e^{x}}$, $x = \ln(4)$ dá $p = \frac{1}{1 + 4} = 0{,}2$. Abaixo de 0,5, cai na classe 0.

### 2. Chance, razão de chances e intervalo

Com $p = 0{,}8$, a **chance** é $c = \frac{p}{1 - p} = \frac{0{,}8}{0{,}2} = 4$. A logística modela o **logit**, logaritmo natural da chance: $\ln\frac{p}{1 - p} = b_0 + b_1 x$.

Cada ponto a mais na dívida **multiplica** a chance por $e^{b_1}$, a **razão de chances**:

- $b_1 > 0$: razão acima de 1, chance sobe.
- $b_1 = 0$: razão 1, sem associação.
- $b_1 < 0$: razão abaixo de 1, chance cai.

Para o intervalo da razão de chances, exponencie o intervalo de $b_1$, com erro padrão $s_1$: $e^{b_1 \pm z \cdot s_1}$. Use $z = 1{,}64$ (ou 1,645) para 90% e $z = 1{,}96$ para 95%.

Com $b_1 = 0{,}5$ e $s_1 = 0{,}1$, o intervalo de 90% vai de $e^{0{,}336}$ a $e^{0{,}664}$, acima de 1. Se contiver 1, não há efeito significativo. Não use a inversa do logit (que dá probabilidades) nem $b_0$.

### 3. GLM: um molde para várias respostas

Todo **GLM** tem três peças: distribuição da resposta, preditor linear e **função de ligação** (conecta a média ao preditor):

| Resposta da loja | Distribuição | Ligação |
|---|---|---|
| Faturamento (contínuo) | Normal | identidade |
| Atrasou? (sim ou não) | Binomial | logit |
| Alertas (contagem) | Poisson | log |

A distribuição integra a **família exponencial**, cujo suporte (valores possíveis) não depende do parâmetro: **normal, Bernoulli, binomial, Poisson e geométrica**. A uniforme em $(0, \theta)$ fica fora.

A Poisson exige variância igual à média. Nos alertas, a média é 2,5 e a variância amostral é 7: há **sobredispersão**.

Troque pela **binomial negativa** (mistura **gama-Poisson**). Em contagem com teto, como acertos em 10 tentativas, o par é a **beta-binomial**. Beta e gama sozinhas são contínuas e não servem para contagem.

### 4. Dados em painel: as mesmas lojas no tempo

Um corte transversal olha várias lojas numa data. Os **dados em painel** acompanham **as mesmas lojas no tempo**, controlando fatores **não observados** fixos, como a gestão. Isso não altera valores críticos de testes.

| Modelo | Gestão e variáveis |
|---|---|
| **Efeitos fixos** | podem se correlacionar |
| **Efeitos aleatórios** | não se correlacionam |

Efeitos aleatórios são mais eficientes, se essa suposição valer. Efeitos fixos controlam a gestão, mas não estimam a cidade da loja, pois ela não muda. No **teste de Hausman**, **rejeitar** a hipótese nula indica **efeitos fixos**.

### O que a banca troca

| É errado dizer que… | Na verdade |
|---|---|
| logística serve para resposta quantitativa contínua | modela resposta categórica, em geral binária |
| a inversa do logit dá o intervalo da razão de chances | dá probabilidades, use $e^{b_1 \pm z \cdot s_1}$ |
| toda distribuição está na família exponencial | a uniforme em $(0, \theta)$ fica fora |
| a Poisson aceita variância maior que a média | impõe variância igual à média |
| a vantagem do painel é gerar valores críticos na normal padrão | é acompanhar as mesmas unidades no tempo e controlar fatores não observados |
| rejeitar Hausman indica efeitos aleatórios | rejeitar indica efeitos fixos |

### Teste-se

?> Um classificador usa $p(x) = \frac{1}{1 + e^{x}}$ e corte 0,5. Como classifica um caso com $x = \ln(9)$? :: Classe 0. A conta dá $p = \frac{1}{1 + 9} = 0{,}1$, abaixo de 0,5.
?> Numa contagem mensal, a variância é o triplo da média. Por que a Poisson falha e o que usar? :: Ela exige variância igual à média, mas há sobredispersão. Troque pela binomial negativa (gama-Poisson).
?> Num painel, o teste de Hausman rejeitou a hipótese nula. Qual modelo usar e o que ocorre com a cidade da loja? :: Use efeitos fixos, pois há correlação com o efeito não observado. A cidade não é estimada, por não mudar no tempo.
