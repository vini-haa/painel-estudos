### A ideia

Modelar em R funciona em duas camadas. O R base ajusta modelos clássicos com fórmulas, enquanto pacotes especializados organizam fluxos maiores.

O `tidymodels` é um conjunto de pacotes que padroniza preparo, treino e avaliação, e não um algoritmo isolado. Já `forecast`, `survival` e `neuralnet` cuidam de séries no tempo, sobrevivência e redes neurais.

### Um exemplo para acompanhar

Uma cooperativa de crédito acompanha quatro empréstimos para prever **atraso** (0 ou 1) e o tempo em `meses` até quitar (`quitou` vale 1 se quitou, 0 se não):

| cliente | renda | atraso | meses | quitou |
|---|---|---|---|---|
| Ana | 4 | 0 | 12 | 1 |
| Beto | 2 | 1 | 6 | 1 |
| Caio | 5 | 0 | 10 | 0 |
| Duda | 3 | 1 | 8 | 1 |

A `renda` está em milhares de reais, e Caio chegou ao mês 10 ainda sem quitar. A cooperativa também guarda os atrasos mensais há três anos.

### 1. Fórmulas e modelos no R base

A **fórmula** põe o alvo à esquerda do `~` e as variáveis explicativas à direita:

```r
m1 <- lm(meses ~ renda,
         data = dados)
m2 <- glm(atraso ~ renda,
          data = dados,
          family = binomial)
summary(m2)
predict(m2, novos,
        type = "response")
```

`lm()` ajusta regressão linear (saída numérica), e `glm(..., family = binomial)` ajusta regressão logística (saída binária). `summary()` mostra os coeficientes, e `predict()` prevê novos casos. Na logística, `type = "response"` devolve a **probabilidade**; sem ele, sai o logito (logaritmo da chance).

| Fórmula | O que entra |
|---|---|
| `y ~ .` | **todas** as outras colunas |
| `x1:x2` | **só** a interação |
| `x1*x2` | efeitos individuais **e** interação (`x1 + x2 + x1:x2`) |

**Interação** significa que o efeito de uma variável muda conforme a outra.

### 2. O fluxo do `tidymodels`

O `tidymodels` divide o fluxo em pacotes com papéis fixos:

| Pacote | Papel e funções |
|---|---|
| `rsample` | divide dados: `initial_split()`, `vfold_cv()` |
| `recipes` | prepara dados: `recipe()`, `step_normalize()`, `step_dummy()` |
| `parsnip` | define modelo: `rand_forest()`, `set_engine()` |
| `workflows` | junta receita e modelo |
| `tune` | ajusta hiperparâmetros: `tune_grid()` |
| `yardstick` | mede erro: `rmse()`, `roc_auc()`, `accuracy()` |

O `parsnip` separa o modelo do **motor** (`set_engine()`). O `tune` testa **hiperparâmetros** (ajustes definidos antes do treino).

Na **validação cruzada** (testes repetidos em partes dos dados), o `workflows` refaz a receita em cada dobra. Isso evita **vazamento de dados** (o teste contaminar o treino).

O `caret` é o antecessor (`train()` e `trainControl()`), e `mlr3` é outra família de modelagem.

### 3. Séries temporais (`forecast`) e sobrevivência (`survival`)

Os atrasos mensais formam uma **série temporal** (dados ordenados no tempo). No pacote `forecast`, `auto.arima()` escolhe o modelo **ARIMA** (usa valores e erros passados com diferenciação), e `forecast()` projeta os meses seguintes.

O tempo até quitar o empréstimo pede **análise de sobrevivência** (`survival`). Caio chegou ao mês 10 sem quitar: isso é **censura** (o acompanhamento acabou antes do evento), e não um dado descartável.

```r
y <- Surv(dados$meses,
          dados$quitou)
km <- survfit(y ~ 1)
cox <- coxph(y ~ renda,
             data = dados)
```

- `Surv(tempo, evento)` junta duração e evento sem perder os censurados.
- `survfit()` estima a curva de **Kaplan-Meier** (chance de seguir sem o evento).
- `coxph()` ajusta o **modelo de Cox**, medindo como a `renda` altera o risco.

### 4. Redes neurais com `neuralnet`

O pacote `neuralnet` usa a mesma fórmula do R base. Cada neurônio aplica uma **função de ativação** à soma das entradas:

```r
rede <- neuralnet(
  atraso ~ renda, data = dados,
  hidden = 3,
  linear.output = FALSE
)
```

- `act.fct` escolhe a ativação. Só há **duas** prontas por nome: `"logistic"` (sigmoide, entre 0 e 1) e `"tanh"` (tangente hiperbólica, entre -1 e 1).
- Se `act.fct` for omitido, o **padrão** é `"logistic"`. **ReLU** (*Rectified Linear Unit*, zera negativos), *softplus* e *softmax* exigem função própria.
- `linear.output`: use `TRUE` (padrão) em **regressão** e `FALSE` em **classificação** (aplica a ativação na saída).

### 5. Álgebra matricial e `svd()` no R

A **SVD** (decomposição em valores singulares) escreve uma matriz como $B = U D V^T$. A matriz D guarda os **valores singulares** (pesos de cada direção). Já U e V são **ortogonais**: colunas de tamanho 1 e perpendiculares.

No R, `svd()` devolve `$u`, `$d` e `$v`:

```r
B <- matrix(c(3, 0, 4, 0),
            nrow = 2)
res <- svd(B)
V <- res$v
M <- V %*% t(V)
cat(M[1, 1], "--", M[2, 2])
```

A saída é **`1 -- 1`**, e não os valores singulares (`5` e `0`):

- `%*%` faz **multiplicação matricial**. Já `*` multiplica elemento por elemento.
- `t(V)` calcula a **transposta** (troca linhas por colunas). Como `V` é **ortogonal** e quadrada, `V %*% t(V)` dá a **matriz identidade** (1 na diagonal e 0 fora).

### O que a banca troca

| É errado dizer que… | Na verdade |
|---|---|
| `x1*x2` inclui só a interação | inclui `x1`, `x2` e `x1:x2` |
| `neuralnet` usa ReLU como padrão | o padrão de `act.fct` é `"logistic"` |
| `neuralnet` traz ReLU e *softmax* prontas | só traz `"logistic"` e `"tanh"` |
| `V %*% t(V)` devolve valores singulares | para `V` quadrada, devolve a identidade |
| no R, `*` faz multiplicação matricial | quem faz isso é `%*%` |
| `survival` descarta dados censurados | `Surv()` mantém o tempo até a censura |

### Teste-se

?> Você ajusta `glm(atraso ~ renda * meses, data = dados, family = binomial)`. Quantos termos explicativos entram além do intercepto? :: Três: `renda`, `meses` e `renda:meses`. O operador `*` expande os efeitos individuais somados à interação.
?> Você chama `neuralnet(atraso ~ renda, data = dados, linear.output = FALSE)` sem informar `act.fct`. Qual ativação atua nos neurônios? :: A logística (sigmoide). Sem `act.fct`, o pacote aplica `"logistic"` por padrão, e `linear.output = FALSE` a mantém na saída.
?> Uma matriz quadrada 3 por 3 passa por `res <- svd(X)`. Qual é a soma da diagonal de `res$v %*% t(res$v)`? :: 3. Como `res$v` é ortogonal e quadrada, o produto pela transposta dá a identidade 3 por 3, com três valores 1 na diagonal.
?> Caio chegou ao mês 10 sem quitar (`quitou = 0`). Por que manter a linha dele em `survfit()`? :: Porque ele é um dado censurado, não um erro. Ele já provou que o contrato durou ao menos 10 meses, e `Surv()` usa essa informação.
