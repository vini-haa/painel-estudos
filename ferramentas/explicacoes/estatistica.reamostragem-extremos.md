### A ideia

A estatística clássica usa fórmulas prontas e costuma supor dados parecidos com a curva Normal. Quando falta fórmula ou surgem eventos raros e gigantes, entram a **reamostragem** e os **valores extremos**.

A reamostragem cria novas amostras a partir dos próprios dados para medir incerteza ou testar modelos. Ela não inventa informação: amostra ruim continua ruim.

### Um exemplo para acompanhar

Uma transportadora anotou 5 reparos no mês, em milhares de reais: 1, 3, 5, 7 e 34. Quase todo reparo custa pouco, mas um motor fundido dispara o gasto, sem teto.

A **mediana** é 5 (R$ 5 mil), mas a **média** sobe para 10 por causa do 34. Queremos medir a incerteza dessa mediana e o risco de prejuízos extremos.

### 1. Bootstrap: reamostrar com reposição

O **erro-padrão** mede quanto uma estimativa varia entre amostras. Para a média há fórmula pronta, mas para a mediana falta fórmula simples.

O **bootstrap** sorteia **com reposição** várias amostras do mesmo tamanho original e recalcula a mediana em cada uma. Na prática, o computador faz milhares de réplicas. Veja 5 delas:

| Sorteio | Fora | Mediana |
|---|---|---|
| 1, 3, 3, 7, 7 | 5, 34 | 3 |
| 1, 1, 3, 7, 34 | 5 | 3 |
| 1, 5, 5, 7, 7 | 3, 34 | 5 |
| 5, 7, 7, 34, 34 | 1, 3 | 7 |
| 3, 7, 7, 34, 34 | 1, 5 | 7 |

No bootstrap, o erro-padrão é o **desvio-padrão amostral** das medianas sorteadas. A média delas é 5, e os desvios ao quadrado somam $4 + 4 + 0 + 4 + 4 = 16$.

Dividindo por 4 (réplicas menos 1), a variância é $s^2 = \frac{16}{4} = 4$. Tirando a **raiz**, o erro-padrão vale $\sqrt{4} = 2$. As réplicas também geram intervalos de confiança sem exigir Normalidade.

Na coluna "Fora", alguns registros não entram no sorteio. Em amostras grandes, entram em média **63,2%** dos dados distintos e sobram **36,8%**.

Em florestas aleatórias, os sorteados viram **treino**. Os não sorteados, chamados *out-of-bag* (fora da sacola), viram **teste**.

### 2. Jackknife, validação cruzada e permutação

Nem toda reamostragem usa reposição nem mede a mesma coisa:

| Método | Como faz | Para que serve |
|---|---|---|
| **Bootstrap** | sorteia **com reposição** | erro-padrão, intervalos e treino/teste |
| **Jackknife** | tira **um** dado por vez | erro-padrão e viés |
| **Validação cruzada** | divide **sem reposição** | erro de **previsão** |
| **Permutação** | embaralha rótulos | testar hipótese nula ($H_0$) |

Para avaliar **previsão**, os cortes usuais não usam reposição:

- *Holdout*: divide os dados uma vez em treino e teste.
- *K-fold*: divide em *k* blocos e alterna qual bloco testa.
- *Leave-one-out*: caso limite do *k-fold*, com **um** dado no teste.

### 3. Por que extremos quebram a curva Normal

Nos 5 reparos, o 34 puxou a média (10) bem acima da mediana (5). Em valores positivos sem teto, muitos eventos são pequenos e poucos são gigantes.

Isso cria cauda longa à direita: a distribuição é **assimétrica positiva** e costuma ter **cauda pesada**. Usar a curva Normal nesses casos subestima perdas grandes.

### 4. Como modelar extremos: GEV e GPD

Com vários anos da frota, há duas formas de modelar só os grandes prejuízos. A primeira usa **máximos por bloco**: guarda só o maior reparo de cada ano.

Esses máximos seguem a **GEV** (Distribuição Generalizada de Valores Extremos):

- **Gumbel**: cauda leve.
- **Fréchet**: cauda **pesada**, comum em finanças.
- **Weibull**: **limite superior** finito.

A segunda usa **excessos acima de um limiar**, sigla **POT** (*Peaks Over Threshold*). Pega todo reparo acima de R$ 20 mil e mede quanto passou. Esses excessos seguem a **GPD** (Distribuição Generalizada de Pareto).

Na GPD, o limiar troca **viés** por **variância**:

- **Baixo demais**: entram dados comuns, gerando **viés**.
- **Alto demais**: sobram poucos dados, gerando **variância** alta.

No **gráfico da média dos excessos**, o bom limiar começa onde a curva fica **linear**.

### O que a banca troca

| É errado dizer que… | Na verdade |
|---|---|
| o bootstrap sorteia sem reposição | sorteia **com reposição**, no mesmo tamanho |
| o bootstrap corrige amostra enviesada | não cria informação: o defeito continua |
| o erro-padrão no bootstrap é a variância | é o **desvio-padrão** (tire a raiz) |
| *holdout* e *k-fold* usam reposição | eles dividem **sem reposição** |
| perdas positivas sem teto com extremos altos são simétricas | são **assimétricas positivas** (cauda à direita) |
| limiar baixo na GPD aumenta a variância | gera **viés**, pois mistura dados comuns |

### Teste-se

?> Cinco réplicas bootstrap deram as médias 8, 10, 10, 10 e 12. Qual é o erro-padrão estimado? :: $\sqrt{2}$ (cerca de 1,41). A variância amostral das réplicas é $s^2 = \frac{8}{4} = 2$, e falta tirar a raiz.
?> Com 1.000 clientes, um modelo treina em 1.000 sorteios com reposição e testa nos restantes. Qual é o método e quantos vão ao teste? :: Bootstrap, com cerca de 368 clientes no teste. No sorteio com reposição em amostras grandes, cerca de 36,8% ficam fora (*out-of-bag*).
?> Fraudes diárias são sempre positivas, sem teto e com raros golpes milionários. A curva Normal serve aqui? :: Não. A distribuição é assimétrica positiva, com cauda à direita, e a Normal subestimaria esses golpes.
