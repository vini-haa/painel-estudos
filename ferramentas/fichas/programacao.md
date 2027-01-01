# Programação

## algoritmos | Lógica, algoritmos e estruturas de dados
**Complexidade** ($O$ é limite superior e vale para qualquer caso; do mais rápido ao mais lento): $O(1) < O(\log n) < O(n) < O(n\log n) < O(n^2) < O(2^n)$. $f(n)=O(g(n))$ quer dizer: existem $c$ e $n_0$ com $|f(n)|\le c\,g(n)$ para todo $n\ge n_0$. Constantes e termos menores somem.

| Estrutura | Acesso | Busca | Inserção |
|---|---|---|---|
| Vetor | $O(1)$ | $O(n)$ | $O(n)$ no meio |
| Lista encadeada | $O(n)$ | $O(n)$ | $O(1)$ com o ponteiro |
| Tabela hash | – | $O(1)$ médio, $O(n)$ pior | $O(1)$ médio |
| Árvore balanceada | – | $O(\log n)$ | $O(\log n)$ |

**Pilha** é LIFO (último a entrar sai primeiro); **fila** é FIFO.
**Busca binária** exige lista **ordenada**.
**Ordenação**: *bubble, insertion, selection* são $O(n^2)$; *merge* é $O(n\log n)$ sempre e usa memória extra; *quick* é $O(n\log n)$ em média e $O(n^2)$ no pior caso; *heap* é $O(n\log n)$ sem memória extra.
**Hash**: duas chaves na mesma posição é **colisão** (encadeamento ou endereçamento aberto).

## python | Python: linguagem
- **Mutáveis**: lista, dicionário, conjunto. **Imutáveis**: número, texto, tupla. `b = a` não copia a lista: os dois nomes apontam para a mesma. Copie com `a[:]` ou `a.copy()` (cópia rasa: listas internas continuam compartilhadas; use `copy.deepcopy`).
- **Fatiamento** `s[início:fim:passo]`: o fim **não** entra. `s[-1]` é o último; `s[::-1]` inverte.
- `==` compara valor; `is` compara identidade. `/` divide com decimal; `//` arredonda para baixo (`-7 // 2` dá `-4`); `%` é o resto; `**` é potência.
- São falsos: `0`, `''`, `[]`, `{}`, `None`. `or` devolve o primeiro verdadeiro; `and`, o primeiro falso (se nenhum decide, o último).

```python
quadrados = [x**2 for x in range(5) if x % 2 == 0]   # [0, 4, 16]
d = {'a': 1}; d.get('b', 0)                          # 0, sem erro
```

- **Função**: `*args` vira tupla, `**kwargs` vira dicionário. Valor padrão mutável (`def f(x, l=[])`) é criado **uma vez** e guarda o que foi posto antes.
- **Gerador** (`yield` ou `(x for x in …)`) produz um item por vez e gasta pouca memória.
- `try / except / else / finally`: *else* roda se **não** houve erro; *finally*, sempre.
- `with open(...)` fecha o arquivo mesmo com erro.
- A indentação faz parte da sintaxe.

## python-dados | Python para dados (NumPy, pandas, scikit-learn)
**NumPy**: `array` tem um só tipo; operações são elemento a elemento. `*` multiplica posição a posição; `@` ou `dot` é produto de matrizes. `axis=0` percorre as linhas (resultado **por coluna**); `axis=1`, por linha. *Broadcasting* estende dimensões de tamanho 1.

**pandas**
- `loc` usa **rótulo** (o fim entra); `iloc` usa **posição** (o fim não entra).
- Filtro: `df[(df.a > 1) & (df.b == 'x')]`, com `&`, `|`, `~` e **parênteses**.
- `read_csv` trata a primeira linha como cabeçalho; sem cabeçalho, `header=None`. Separador: `sep=';'`.
- `merge` faz **inner join** por padrão (`how='left'`, `'outer'`…). `concat` empilha. `groupby('g')['v'].mean()` agrega.
- Ausentes: `isna()`, `dropna()`, `fillna(0)`. Médias ignoram `NaN`.
- `describe()` resume; `info()` mostra tipos e nulos; `value_counts()` conta.
- Quase tudo devolve um **novo** DataFrame: é preciso atribuir.

**scikit-learn**: `fit` aprende, `predict` prevê, `transform` transforma. **Ajuste o pré-processamento só no treino** (`fit_transform` no treino, `transform` no teste); o contrário é vazamento. `Pipeline` garante isso. `train_test_split(..., stratify=y)` mantém a proporção das classes.
**SciPy**: testes e otimização. **statsmodels**: regressão com tabela de coeficientes e p-valores.

## r-tidyverse | R e tidyverse
**Base**: atribuição com `<-`; índices começam em **1**; `c()` cria vetor (um só tipo: misturar número e texto vira texto). `x[-1]` **tira** o primeiro. `NA` contamina a conta: use `na.rm = TRUE`. Teste com `is.na(x)`; `x == NA` dá `NA`. `factor` guarda categoria.
Estruturas: vetor, matriz (um tipo), **lista** (tipos variados), **data.frame** (colunas de tipos diferentes).

**dplyr**

| Verbo | Faz |
|---|---|
| `filter()` | escolhe **linhas** |
| `select()` | escolhe **colunas** (`starts_with`, `ends_with`, `contains`) |
| `mutate()` | cria ou altera colunas |
| `arrange()` | ordena (`desc()`) |
| `group_by()` + `summarise()` | agrega por grupo |
| `left_join()`, `inner_join()` | junta tabelas |

```r
vendas |>
  filter(ano == 2026) |>
  group_by(uf) |>
  summarise(total = sum(valor, na.rm = TRUE)) |>
  arrange(desc(total))
```
`%>%` e `|>` passam o resultado como primeiro argumento.

**tidyr**: `pivot_longer()` empilha colunas; `pivot_wider()` espalha. **readr**: `read_csv()`. **purrr**: `map()` aplica função a cada elemento.
**ggplot2**: `ggplot(df, aes(x, y)) + geom_point()`. As camadas somam com `+`, não com `|>`. `geom_bar()` conta; `geom_col()` usa o valor dado; `facet_wrap()` divide em painéis. Cor **fixa** vai fora do `aes()`.
**data.table**: `DT[i, j, by]` = filtra, calcula, agrupa.

## r-modelagem | R para modelagem (tidymodels, forecast, survival)
**Base**: `lm(y ~ x1 + x2, data)` regressão; `glm(..., family = binomial)` logística; `summary()` mostra coeficientes; `predict()` prevê. Na fórmula, `y ~ .` usa todas as colunas, `x1:x2` é interação e `x1*x2` inclui os efeitos e a interação.

**tidymodels**

| Pacote | Papel |
|---|---|
| `rsample` | divide os dados: `initial_split()`, `vfold_cv()` |
| `recipes` | pré-processamento: `recipe()`, `step_normalize()`, `step_dummy()` |
| `parsnip` | modelo com sintaxe única: `linear_reg()`, `rand_forest()`, `set_engine()` |
| `workflows` | junta receita e modelo |
| `tune` | ajusta hiperparâmetros: `tune_grid()` |
| `yardstick` | métricas: `rmse()`, `roc_auc()`, `accuracy()` |

**caret** é o antecessor: `train()` e `trainControl()`. **mlr3** é outra família.
**forecast**: `auto.arima()` escolhe o ARIMA, `forecast()` projeta. **survival**: `Surv(tempo, evento)`, `survfit()` (Kaplan-Meier), `coxph()` (Cox).
**neuralnet**: `act.fct` aceita `"logistic"` (padrão) ou `"tanh"`; `linear.output = TRUE` para regressão.
**Shiny**: `ui` (tela) e `server` (cálculo); `reactive()` recalcula quando a entrada muda.

## git-testes-entrega | Git, testes, CI/CD, Docker e Kubernetes
**Git**: `git add` leva a mudança para a preparação (*staging*), `git commit` grava no repositório local e `git push` envia ao remoto. `fetch` só baixa; **`pull` = fetch + merge**. `merge` preserva a história com commit de junção; `rebase` reaplica os commits em linha reta e **reescreve** a história (não use em branch compartilhada). `revert` cria um commit que desfaz; `reset` move o ponteiro (`--soft` mantém as mudanças na preparação, `--mixed` só no diretório, `--hard` as apaga).

**Testes**: unitário (uma função), integração (partes juntas), regressão (o que funcionava continua), aceitação (o que o usuário pediu). A pirâmide tem **muitos** unitários e poucos de ponta a ponta.

**CI/CD**: *integração contínua* junta e testa a cada mudança; *entrega contínua* deixa pronto para publicar, com aprovação manual; *implantação contínua* publica sozinha.

**Docker**: **imagem** é o modelo, só leitura, em camadas; **contêiner** é a imagem em execução. Compartilha o **núcleo do sistema** com o hospedeiro: mais leve que máquina virtual, que tem sistema próprio. **Volume** guarda dados fora do contêiner. O `Dockerfile` descreve a imagem.
**Kubernetes** orquestra: **Pod** é a menor unidade (um ou mais contêineres); **Deployment** cuida de réplicas e atualização; **Service** dá endereço fixo.
