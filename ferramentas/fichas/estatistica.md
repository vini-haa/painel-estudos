# Estatística

## descritiva | Estatística descritiva
**Variáveis**: qualitativa nominal (cor), ordinal (escolaridade); quantitativa discreta (contagem), contínua (medida).

- **Média**: usa todos os valores e é puxada por extremos. **Mediana**: valor central, resistente. **Moda**: mais frequente; pode não existir ou haver várias.
- **Assimetria à direita** (cauda longa em valores altos): moda < mediana < média. À esquerda, o contrário.
- **Variância amostral**: $s^2=\frac{\sum (x_i-\bar x)^2}{n-1}$; populacional divide por $n$. Desvio-padrão é a raiz e volta à unidade dos dados.
- **Coeficiente de variação**: $CV=\frac{s}{\bar x}$. Sem unidade: compara dispersão de coisas diferentes.

**Somar** uma constante muda média, mediana e moda, mas **não** muda variância nem desvio. **Multiplicar** por $k$ multiplica a média por $k$, o desvio por $|k|$ e a variância por $k^2$.

**Boxplot**: caixa de $Q_1$ a $Q_3$ (50% centrais), linha na mediana. $AIQ=Q_3-Q_1$. Limites: $Q_1-1{,}5\,AIQ$ e $Q_3+1{,}5\,AIQ$. O bigode para no **último dado dentro do limite**; o que passa é ponto isolado. O boxplot **não mostra a média** nem o tamanho da amostra.

A soma dos desvios em torno da média é sempre zero. A média minimiza a soma dos **quadrados** dos desvios; a mediana, a soma dos **módulos**.

## probabilidade | Probabilidade e teorema de Bayes
- $P(A\cup B)=P(A)+P(B)-P(A\cap B)$. **Mutuamente exclusivos**: $P(A\cap B)=0$.
- **Condicional**: $P(A|B)=\frac{P(A\cap B)}{P(B)}$.
- **Independentes**: $P(A\cap B)=P(A)P(B)$, ou $P(A|B)=P(A)$.

**Não confunda**: eventos exclusivos com probabilidade positiva **nunca** são independentes (se um ocorre, o outro não pode). Se A e B são independentes, os complementares também são.

**Probabilidade total e Bayes**
$$P(B|+)=\frac{P(+|B)P(B)}{P(+|B)P(B)+P(+|\bar B)P(\bar B)}$$
Atalho: imagine 1.000 pessoas. Doença em 1%, teste acerta 90% dos doentes e dá 5% de falso positivo: 10 doentes geram 9 positivos; 990 sadios geram 49,5. $P(\text{doente}|+)=\frac{9}{58{,}5}\approx 15\%$. Com evento raro, a maioria dos positivos é falsa.

$P(A|B)$ e $P(B|A)$ são coisas diferentes: trocar uma pela outra é a pegadinha clássica.

## distribuicoes | Variáveis aleatórias e distribuições
**Esperança**: $E(aX+b)=aE(X)+b$, e $E(X+Y)=E(X)+E(Y)$ **sempre**. **Variância**: $Var(aX+b)=a^2Var(X)$; $Var(X\pm Y)=Var(X)+Var(Y)\pm 2Cov(X,Y)$. Independentes: as variâncias **somam**, mesmo na diferença. $Var(X)=E(X^2)-[E(X)]^2$.

| Distribuição | Quando | Média | Variância |
|---|---|---|---|
| Bernoulli | um sim ou não | $p$ | $p(1-p)$ |
| Binomial | sucessos em $n$ tentativas | $np$ | $np(1-p)$ |
| Geométrica | tentativas até o 1º sucesso | $1/p$ | $(1-p)/p^2$ |
| Poisson | eventos num intervalo | $\lambda$ | $\lambda$ |
| Uniforme $(a,b)$ | tudo igualmente provável | $\frac{a+b}{2}$ | $\frac{(b-a)^2}{12}$ |
| Exponencial | tempo entre eventos | $1/\lambda$ | $1/\lambda^2$ |

**Binomial**: $P(X=k)=\binom nk p^k(1-p)^{n-k}$, tentativas independentes com o mesmo $p$; sem reposição vira hipergeométrica.\n**Normal**: simétrica, média = mediana = moda. Padronize: $Z=\frac{X-\mu}{\sigma}$. Entre ±1, ±2 e ±3 desvios: 68%, 95% e 99,7%.
**t de Student**: parecida com a normal, cauda mais pesada; com muitos graus de liberdade vira normal. **Qui-quadrado**: soma dos quadrados de $k$ normais padrão independentes ($k$ = graus de liberdade); média $k$, variância $2k$; só valores positivos.

**Poisson**: $P(X=k)=\frac{e^{-\lambda}\lambda^k}{k!}$. Mudou o intervalo, mude o $\lambda$ na mesma proporção. **Exponencial não tem memória**. Em variável contínua, $P(X=a)=0$; logo $P(X\le a)=P(X<a)$, e a densidade $f(x)$ pode passar de 1.

## estimacao | Amostragem, estimação e intervalos de confiança
**Amostragem**: aleatória simples; **estratificada** (sorteia dentro de cada grupo homogêneo); **por conglomerados** (sorteia grupos inteiros, heterogêneos por dentro); sistemática (a cada $k$). Conveniência e cotas não são probabilísticas.

**Estimador**: **não viciado** se $E(\hat\theta)=\theta$; **consistente** se se aproxima do parâmetro quando $n$ cresce; **eficiente** se tem a menor variância entre os não viciados. $EQM=Var+\text{viés}^2$.

**Teorema central do limite**: a **média amostral** tende à normal com $n$ grande, seja qual for a distribuição dos dados (com variância finita). Não são os dados que ficam normais. Erro-padrão: $\frac{\sigma}{\sqrt n}$.

**Intervalo para a média**: $\bar x \pm z\frac{\sigma}{\sqrt n}$; sem $\sigma$, use $s$ e a t com $n-1$ graus. **Proporção**: $\hat p \pm z\sqrt{\frac{\hat p(1-\hat p)}{n}}$. Valores: 90% → 1,645; 95% → 1,96; 99% → 2,576.
**Tamanho da amostra**: $n=\left(\frac{z\sigma}{E}\right)^2$. Para **metade** da margem, **quatro vezes** a amostra. Para proporção: $n=z^2p(1-p)/E^2$ ($E$ = margem de erro). Sem informação sobre $p$, use 0,5. Arredonde $n$ para cima.

**Interpretação**: 95% é a proporção de intervalos que conteriam o parâmetro se a amostragem se repetisse. O parâmetro é fixo; dizer "95% de chance de $\mu$ estar neste intervalo" é o erro cobrado. Mais confiança, intervalo **mais largo**.

## testes-hipoteses | Testes de hipóteses
$H_0$ é a afirmação de "nada mudou" e contém a igualdade. O teste **rejeita** ou **não rejeita** $H_0$; nunca prova que ela é verdadeira.

| | $H_0$ verdadeira | $H_0$ falsa |
|---|---|---|
| Rejeita | **Erro tipo I** ($\alpha$) | acerto (**poder**, $1-\beta$) |
| Não rejeita | acerto | **Erro tipo II** ($\beta$) |

- **p-valor**: probabilidade, **supondo $H_0$ verdadeira**, de um resultado tão ou mais extremo que o observado. **Não** é a probabilidade de $H_0$ ser verdadeira.
- Rejeita se $p \le \alpha$. Rejeitou a 1%, rejeita a 5%; o contrário não vale.
- Baixar $\alpha$ aumenta $\beta$. Para reduzir os dois, aumente $n$. O poder cresce com $n$, com o efeito e com $\alpha$.
- **Significância estatística não é relevância**: com amostra enorme, diferença minúscula fica significativa.

**Qual teste**: média com $\sigma$ conhecido, **z**; desconhecido, **t** ($t=\frac{\bar x-\mu_0}{s/\sqrt n}$); proporção, z; mesma pessoa antes e depois, **t pareado**; três ou mais médias, **ANOVA** (F); frequências em tabela, **qui-quadrado** com $(l-1)(c-1)$ graus.
**Não paramétricos**: Mann-Whitney (2 grupos), Wilcoxon (pareado), Kruskal-Wallis (3 ou mais). **Shapiro-Wilk** testa normalidade: $H_0$ é "os dados são normais".

Bilateral divide $\alpha$ nas duas caudas (5%: $z=\pm1{,}96$); unilateral usa uma cauda ($1{,}645$). Teste bilateral a 5% e intervalo de 95% concordam: se $\mu_0$ está fora do intervalo, rejeita.

## correlacao-regressao | Correlação, regressão linear e ANOVA
**Correlação de Pearson**: $-1\le r\le 1$, mede relação **linear**. $r=0$ não quer dizer independência (pode haver curva). Não muda com troca de unidade. **Spearman** usa postos e pega relação monótona. Correlação não prova causa.

**Regressão simples**: $\hat y=b_0+b_1x$, com $b_1=\frac{Cov(x,y)}{Var(x)}=r\frac{s_y}{s_x}$ e $b_0=\bar y-b_1\bar x$. A reta sempre passa por $(\bar x,\bar y)$. Mínimos quadrados minimizam a soma dos quadrados dos **resíduos** ($y-\hat y$), e os resíduos somam zero.

**$R^2$**: parte da variação de $y$ explicada pelo modelo; na simples, $R^2=r^2$. **Nunca diminui** quando se incluem variáveis: use o $R^2$ **ajustado**.

**Pressupostos**: linearidade, erros independentes, variância constante (**homocedasticidade**), erros normais (para os testes). A normalidade é dos **erros**, não das variáveis.
- **Heterocedasticidade**: coeficientes continuam sem viés, mas os erros-padrão ficam errados.
- **Multicolinearidade** (explicativas muito correlacionadas): coeficientes sem viés, mas com variância inflada (VIF, fator de inflação da variância, > 10 é sinal). Se for perfeita, não há solução única.

**ANOVA**: $F=\frac{QM_{entre}}{QM_{dentro}}$, com $k-1$ e $n-k$ graus. $H_0$: todas as médias são iguais. Rejeitar diz que **ao menos uma** difere; qual, só com comparações múltiplas (Tukey).

## modelos-glm | Regressão logística, GLM e dados em painel
**Logística**: resposta sim ou não. Modela o log da chance: $\ln\frac{p}{1-p}=b_0+b_1x$. **Chance** é $\frac{p}{1-p}$: com $p=0{,}8$, chance 4.
- $e^{b_1}$ é a **razão de chances** para uma unidade a mais de $x$ (não é razão de probabilidades). $b_1>0$: chance sobe. $b_1=0$: razão 1, sem associação.
- Intervalo para a razão: exponencie os limites, $e^{b_1\pm z\,s_1}$ (90%: 1,645; 95%: 1,96). Se contém 1, não é significativa.
- Estimada por **máxima verossimilhança**, não por mínimos quadrados.

**GLM** tem três partes: distribuição da resposta, preditor linear e **função de ligação**. Normal com identidade (regressão comum), binomial com logit, **Poisson com log** (contagens). Se a variância passa da média, há sobredispersão: use binomial negativa.

**Painel** (as mesmas unidades ao longo do tempo)
- **Efeitos fixos**: controla tudo que é constante em cada unidade, mesmo não observado; não estima variável que não muda no tempo.
- **Efeitos aleatórios**: supõe que o efeito da unidade **não** se correlaciona com as variáveis; mais eficiente se for verdade.
- **Teste de Hausman**: rejeitar indica efeitos fixos.

## series-temporais | Séries temporais e ARIMA
**Componentes**: tendência, sazonalidade (período fixo), ciclo (sem período fixo) e ruído. **Aditivo** se a oscilação tem tamanho constante; **multiplicativo** se cresce com o nível.

**Estacionária** (sentido fraco): média e variância constantes e autocovariância que depende só da defasagem. **Diferenciar** ($y_t-y_{t-1}$) tira tendência; diferença sazonal tira sazonalidade. **Dickey-Fuller**: $H_0$ é ter raiz unitária, ou seja, **não** estacionária.

**ARIMA(p, d, q)**: $p$ termos autorregressivos (valores passados), $d$ diferenças, $q$ médias móveis (erros passados). SARIMA acrescenta a parte sazonal.

| | FAC (ACF) | FACP (PACF) |
|---|---|---|
| AR(p) | decai | **corta** em $p$ |
| MA(q) | **corta** em $q$ | decai |
| ARMA | decai | decai |

Resíduos de um bom modelo são **ruído branco**: sem autocorrelação (Ljung-Box: $H_0$ é ausência de autocorrelação; p alto é bom). **Passeio aleatório** não é estacionário; a primeira diferença dele é.

A **ordem do tempo importa**: nada de embaralhar para validar. Treine no passado e teste no futuro (validação em janela).

## sobrevivencia | Análise de sobrevivência
Estuda o **tempo até um evento** (inadimplência, saída do cliente, falha).

**Censura**: só se conhece parte do tempo. **À direita**, a mais comum: o estudo acabou ou a pessoa saiu antes do evento. Jogar fora os censurados **subestima** o tempo. Supõe-se que a censura não depende do risco (**não informativa**).

- **Sobrevivência** $S(t)=P(T>t)$: começa em 1 e nunca sobe.
- **Risco** (*hazard*) $h(t)$: taxa do evento no instante $t$ para quem chegou até lá. É taxa, **não probabilidade**: pode passar de 1.
- Ligação: $S(t)=e^{-H(t)}$, com $H(t)$ o risco acumulado.

**Kaplan-Meier** (não paramétrico): $\hat{S}(t)=\prod_{t_i\le t}\left(1-\frac{d_i}{n_i}\right)$, com $d_i$ eventos e $n_i$ pessoas em risco. É curva em **degraus**: só cai quando há evento. O censurado apenas sai de $n_i$ depois.
Exemplo: 10 em risco e 1 evento, 0,9. Depois, 8 em risco e 2 eventos: $0{,}9\times\frac{6}{8}=0{,}675$.
**Log-rank** compara as curvas de grupos; $H_0$: curvas iguais.

**Cox** (semiparamétrico): $h(t|x)=h_0(t)\,e^{\beta x}$, sem supor forma para $h_0(t)$.
- **Razão de riscos** $HR=e^{\beta}$: acima de 1 aumenta o risco. HR de 1,5 é risco 50% maior, **não** tempo 50% menor.
- Hipótese central: **riscos proporcionais**, ou seja, HR constante no tempo. Confere-se com os resíduos de Schoenfeld.

**Paramétricos**: exponencial (risco constante) e Weibull (risco que cresce ou cai). No R: `Surv(tempo, evento)`, `survfit`, `coxph`.

## inferencia-causal | Inferência causal e experimentos
**Associação não é causa.** O efeito compara o que houve com o **contrafactual**, que nunca se vê. **ATE**: efeito médio em todos; **ATT**: nos tratados.

**Experimento aleatorizado**: o sorteio deixa os grupos **parecidos em média**, até no que não se mede. Por isso a diferença de médias estima o efeito.
**Teste A/B**: defina métrica, tamanho e duração **antes**. Espiar e parar quando fica significativo aumenta o erro tipo I. Muitas métricas pedem correção (Bonferroni).

**Ameaças**: **confundimento** (causa comum: controle), **seleção**, **causalidade reversa**, **colisor** (efeito comum: controlar **cria** viés), **mediador** (controlar apaga parte do efeito).

| Método | Ideia | Hipótese central |
|---|---|---|
| **Escore de propensão** | compara quem tinha a mesma chance de ser tratado | só há confundimento **observado** |
| **Diferenças em diferenças** | mudança do tratado menos mudança do controle | **tendências paralelas** |
| **Regressão descontínua** | compara quem ficou logo acima e logo abaixo do corte | ninguém manipula a posição |
| **Controle sintético** | combina vários controles para imitar um tratado | bom ajuste antes da intervenção |
| **Variável instrumental** | usa algo que só afeta o resultado pelo tratamento | relevância e exclusão |

Exemplo de diferenças em diferenças: o tratado foi de 10 a 18, o controle de 9 a 12. Efeito: $(18-10)-(12-9)=5$.

- Regressão descontínua estima efeito **local**, perto do corte. **Nítida**: o corte define o tratamento. **Difusa**: só muda a chance.
- O pareamento **não** resolve o que não foi medido. O escore é uma probabilidade, estimada em geral por logística.
- **Validade interna**: o efeito é causal aqui. **Externa**: vale em outro lugar.

## reamostragem-extremos | Reamostragem e valores extremos
**Bootstrap**: sorteia **com reposição** amostras do mesmo tamanho $n$ e recalcula a estatística. A dispersão dos resultados estima o erro-padrão e dá intervalos. Serve quando não há fórmula. Não cria informação: amostra ruim continua ruim.
**Jackknife**: deixa **uma** observação de fora por vez.
**Validação cruzada**: reparte os dados para medir **previsão**, não incerteza de estimativa.
**Teste de permutação**: embaralha os rótulos dos grupos para simular $H_0$.

Cada amostra bootstrap contém, em média, 63,2% das observações; as que sobram (36,8%) são as *out-of-bag* da floresta aleatória.

**Valores extremos**
- **Máximos por bloco** (maior de cada ano): distribuição **GEV**, que reúne Gumbel (cauda leve), **Fréchet** (cauda pesada, comum em finanças) e Weibull (limite superior).
- **Excessos acima de um limiar** (POT): distribuição **generalizada de Pareto (GPD)**.
- **Escolha do limiar**: baixo demais dá **viés** (entra dado que não é extremo); alto demais dá **variância** (sobram poucos dados). O gráfico da média dos excessos ajuda: procure onde fica linear.
