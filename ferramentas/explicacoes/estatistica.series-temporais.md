### A ideia

Em uma série temporal, o valor de hoje depende do passado. Por isso, a **ordem** no tempo importa: nem uma amostra gigante permite embaralhar os dados.

Modelos **ARIMA** usam esse passado para prever e trabalham com uma série **estacionária**. Ela oscila em torno da mesma média, com a mesma dispersão, sem ficar "parada". Se a série não for assim, o modelo tira diferenças antes.

### Um exemplo para acompanhar

Uma pousada anota quantas diárias vende por mês. As vendas crescem, saltam no verão e variam ao acaso:

| Mês | Diárias | Diferença |
|---|---|---|
| 1 | 100 | — |
| 2 | 110 | 10 |
| 3 | 122 | 12 |
| 4 | 132 | 10 |

A subida contínua é **tendência**, e a diferença ($y_t - y_{t-1}$) já gira perto de 11. O salto no verão é **sazonalidade**, e a oscilação irregular é o **ruído**.

### 1. Estacionariedade e cointegração

Uma série é **estacionária** quando média, variância e autocorrelação ficam constantes no tempo. Para prever uma série instável, você a transforma até estabilizar, projeta nela e **inverte** a transformação. Na pousada, diferença prevista de 11 soma-se a 132 e dá 143.

O teste **Dickey-Fuller** aumentado (ADF) verifica a estacionariedade. Sua hipótese nula ($H_0$) diz que há **raiz unitária**, ou seja, a série **não** é estacionária.

Séries estabilizadas com uma diferença são I(1). Duas séries I(1) são **cointegradas** quando os resíduos da regressão entre elas são estacionários. Se o ADF nos resíduos **não** rejeitar $H_0$, há raiz unitária e não há cointegração.

### 2. ARIMA(p, d, q) e SARIMA

Cada letra de **ARIMA** (autorregressivo integrado de médias móveis) nomeia uma parte:

- **AR(p)** (autorregressivo): usa p valores passados da série, como $y_{t-1}$.
- **I(d)** (integrado): número de diferenças. Com $d = 0$, já é estacionária. Com $d \ge 1$, modela séries não estacionárias não explosivas.
- **MA(q)** (média móvel): usa q **erros** passados ($\varepsilon_{t-1}$), sendo $\varepsilon_t$ **ruído branco** (média zero, variância constante $\sigma^2$ e sem autocorrelação).

Isso difere da **média móvel simples** de dois pontos, que tira a média dos dois últimos valores: de 122 e 132, projeta 127.

A diferença simples tira tendência, mas **não** elimina sazonalidade. Para tendência e sazonalidade, use **SARIMA** (ARIMA sazonal) ou análise de intervenção quando houver choques pontuais.

### 3. Estabilidade e variância

Um AR(1) ($y_t = \varphi_1 y_{t-1} + \varepsilon_t$) é **estacionário** só se $|\varphi_1| < 1$. Com $\varphi_1 = 1$ ou $\varphi_1 = -1$, há raiz unitária e a variância cresce no tempo.

Na parte MA, a exigência análoga é a **invertibilidade** (poder escrever o erro a partir da série). No MA(1), ela pede $|\theta_1| < 1$.

No AR(2) $y_t = \varphi_1 y_{t-1} + \varphi_2 y_{t-2} + \varepsilon_t$, a estacionariedade exige:

- $\varphi_1 + \varphi_2 < 1$.
- $\varphi_2 - \varphi_1 < 1$.
- $|\varphi_2| < 1$.

Com $\varphi_1 = 0{,}6$ e $\varphi_2 = -0{,}2$, a soma dá 0,4, a diferença dá -0,8 e o módulo é 0,2: é estacionário. A invertibilidade de um MA(2) ($y_t = \varepsilon_t - \theta_1 \varepsilon_{t-1} - \theta_2 \varepsilon_{t-2}$) usa as mesmas três condições, com $\theta$ no lugar de $\varphi$.

A fórmula da variância só vale no modelo **estacionário**. No AR(1), $\operatorname{Var}(y_t) = \frac{\sigma^2}{1 - \varphi_1^2}$. Com $\varphi_1 = -1$, não se aplica.

No ARMA(1,1) $y_t = \varphi_0 + \varphi_1 y_{t-1} + \varepsilon_t + \theta \varepsilon_{t-1}$, vale $\operatorname{Var}(y_t) = \sigma^2 \frac{1 + 2\varphi_1\theta + \theta^2}{1 - \varphi_1^2}$. Se o termo for $-\theta \varepsilon_{t-1}$, o sinal de $2\varphi_1\theta$ vira menos. A fórmula também exige $|\varphi_1| < 1$.

Com $\sigma^2 = 1$, $\varphi_1 = 0{,}6$ e $\theta = 0{,}2$, dá $\frac{1 + 2 \cdot 0{,}6 \cdot 0{,}2 + 0{,}2^2}{1 - 0{,}6^2} = \frac{1{,}28}{0{,}64} = 2$.

### 4. Autocorrelação e Box-Jenkins

A **autocorrelação** mede a relação linear da série com seus atrasos (*lags*). A **FAC** (função de autocorrelação, ou ACF) mostra o efeito total, e a **FACP** (autocorrelação parcial, ou PACF), o efeito direto.

Na pousada, a tendência faz a FAC positiva cair devagar, e a sazonalidade anual cria picos **maiores** nos múltiplos de 12. Na série estacionária, FAC e FACP apontam o modelo:

| Modelo | FAC | FACP |
|---|---|---|
| AR(p) | decai | **corta** em p |
| MA(q) | **corta** em q | decai |
| ARMA | decai | decai |

Se a FACP só tem barra no atraso 1, é AR(1): no atraso 4 a FAC vale $\varphi_1^4$ e **não** zera.

O ciclo iterativo de **Box-Jenkins** tem três etapas:

- **Identificação**: escolhe a versão (sazonal ou não) e as ordens via FAC e FACP.
- **Estimação**: calcula parâmetros AR, MA e variância do erro.
- **Verificação**: testa se os resíduos são **ruído branco**.

Resíduo ainda autocorrelacionado mostra que faltam termos AR ou MA. Já a **heterocedasticidade** (variância variável nos resíduos) prejudica eficiência e intervalos de previsão.

### O que a banca troca

| É errado dizer que… | Na verdade |
|---|---|
| com amostra grande, a ordem temporal não importa | a ordem é essencial em qualquer amostra |
| a diferença simples elimina a sazonalidade | ela tira a tendência, não a sazonalidade |
| na sazonalidade, a FAC é menor nos atrasos sazonais | ela é **maior**, nos múltiplos do período |
| heterocedasticidade nos resíduos não preocupa no ARIMA | compromete eficiência e intervalos de previsão |
| não rejeitar $H_0$ no ADF prova estacionariedade | $H_0$ é raiz unitária, logo precisa **rejeitar** $H_0$ |
| o ciclo Box-Jenkins começa pela estimação | a ordem é identificação, estimação e verificação |

### Teste-se

?> Uma série segue $y_t = -y_{t-1} + \varepsilon_t$, com ruído branco de variância 1. Vale usar $\frac{\sigma^2}{1 - \varphi_1^2}$? :: Não. Como $\varphi_1 = -1$, há raiz unitária: a série não é estacionária e sua variância cresce com o tempo.
?> O teste ADF nos resíduos da regressão entre duas séries I(1) não rejeitou $H_0$. Elas são cointegradas? :: Não. Não rejeitar $H_0$ indica raiz unitária nos resíduos, mas cointegração exige resíduos estacionários.
?> A FACP de uma série estacionária tem barra só no atraso 1. Que modelo ela sugere, e a FAC zera no atraso 4? :: Sugere um AR(1), e a FAC não zera no atraso 4. Nele, ela vale $\varphi_1^4$ e não se anula.
