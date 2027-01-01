### A ideia

Decidir com método depende do que você conhece sobre o futuro. Com recursos certos e limitados, você **otimiza** para achar o melhor plano. Com acaso, você mede o **risco** ou **simula** cenários.

Não confunda **risco** (probabilidades conhecidas) com **incerteza** (sem probabilidades). Simular também não é otimizar: a simulação mostra resultados possíveis, sem escolher sozinha o melhor plano.

### Um exemplo para acompanhar

Lúcia vai abrir uma cafeteria e escolhe entre **loja grande** e **quiosque**. O lucro anual, em mil reais, depende da demanda:

| Plano | Demanda alta | Demanda baixa |
|---|---|---|
| Loja grande | 120 | −30 |
| Quiosque | 50 | 20 |

Aberta a loja, ela decide quantos bolos e cafés fazer e gerencia uma fila num caixa único.

### 1. Risco ou incerteza: como escolher?

Com 60% de chance de demanda alta e 40% de baixa, Lúcia decide **sob risco**. O **valor esperado** (VE) pondera cada ganho pela probabilidade:

- Loja grande: $VE = 0{,}6 \times 120 + 0{,}4 \times (-30) = 60$ (R$ 60 mil).
- Quiosque: $VE = 0{,}6 \times 50 + 0{,}4 \times 20 = 38$ (R$ 38 mil).

Quem tem **aversão ao risco** aceita um valor certo **menor** que o VE. Com previsão sem erro, Lúcia ganharia $0{,}6 \times 120 + 0{,}4 \times 20 = 80$. A diferença de R$ 20 mil é o **valor da informação perfeita**, teto para pagar pelo estudo.

Sem probabilidades, a decisão é **sob incerteza**:

| Critério | Regra | Escolha |
|---|---|---|
| **Maximin** | maior dos piores | quiosque (20) |
| **Maximax** | maior dos melhores | loja grande (120) |
| **Laplace** | média simples | loja grande (45) |
| **Savage** | menor arrependimento máximo | loja grande (50) |

Em Savage, mede-se quanto se deixou de ganhar: até 70 no quiosque e 50 na loja.

### 2. Otimização: recursos limitados

Com forno e leite limitados, Lúcia combina bolos e cafés para maximizar o lucro. Quando objetivo e restrições são **lineares**, sem potências nem produtos entre variáveis, temos **programação linear**. Se existe um ótimo, ao menos um fica num **vértice** da região viável.

- **Preço-sombra**: ganho por unidade extra de recurso. Se o leite **sobra**, o preço-sombra é **zero**.
- **Programação inteira**: quando exige inteiros, **arredondar** um resultado quebrado não garante o ótimo.

### 3. Simulação de Monte Carlo e números pseudoaleatórios

Vendas e custos variam todo dia. A **simulação de Monte Carlo** sorteia entradas milhares de vezes e mostra a distribuição dos lucros. Ela mede o **risco**, mas sozinha **não otimiza**.

Computadores geram sequências de números **pseudoaleatórios**: valores determinísticos que imitam o acaso. Um gerador simples e muito usado é o **método congruencial multiplicativo** (MCM).

Ele parte de uma semente (x0). Cada termo vem do anterior, de forma **recursiva**: $x_n = a \cdot x_{n-1} \bmod m$, em que $a$ e $m$ são constantes e "mod" é o resto da divisão por $m$. Dividindo cada $x_n$ por $m$, obtêm-se valores **uniformes** entre 0 e 1.

### 4. Quanto posso perder? VaR e Expected Shortfall

O **Value at Risk** (VaR) estima a **perda máxima** esperada de um ativo ou carteira, num prazo e confiança definidos. Um VaR mensal de R$ 10 mil a 95% diz que a perda não passa disso em 95% dos meses.

Dois limites do VaR caem muito:

- **Gravidade**: não mede o tamanho das perdas além do teto. A média dessas perdas extremas é o **Expected Shortfall** (ES).
- **Frequência**: não conta quantas vezes o teto será rompido, o que se confere depois com dados reais (*backtesting*).

### 5. Filas de atendimento: o modelo M/M/1

Na cafeteria há **um** caixa, fila sem limite e ordem de chegada (FIFO, primeiro a entrar, primeiro a sair). Chegadas seguem **Poisson**, e atendimentos seguem a **exponencial**. Essa é a fila **M/M/1**.

Suponha 15 chegadas por hora ($\lambda = 15$) e 3 minutos por atendimento. Ponha tudo na **mesma unidade**: em 60 minutos, o caixa faz $\mu = \frac{60}{3} = 20$ atendimentos por hora.

| Medida | Fórmula | Exemplo |
|---|---|---|
| Utilização (ocupação) | $\rho = \frac{\lambda}{\mu}$ | $\frac{15}{20} = 0{,}75$ |
| Clientes no local | $L = \frac{\rho}{1 - \rho}$ | $\frac{0{,}75}{0{,}25} = 3$ |
| Tempo total | $W = \frac{L}{\lambda}$ | $\frac{3}{15} = 0{,}2$ h (12 min) |
| Só atendimento | $\frac{1}{\mu}$ | $\frac{1}{20}$ h (3 min) |

A fila só estabiliza com taxa de utilização **abaixo de 1**. Nunca confunda tempo **no sistema** (espera mais caixa) com tempo **de atendimento** ($\frac{1}{\mu}$). Se o enunciado dá as chegadas e a média de clientes no local, ache a utilização, depois a taxa de atendimento e inverta.

### O que a banca troca

| É errado dizer que… | Na verdade |
|---|---|
| risco e incerteza são iguais | no risco há probabilidades, na incerteza não |
| Monte Carlo acha o plano ótimo | mostra a distribuição dos resultados, sem otimizar |
| o MCM gera números realmente aleatórios | gera sequência **pseudoaleatória** |
| o VaR mede gravidade ou frequência das perdas | estima só o teto de perda no prazo e confiança |
| na fila M/M/1, divide-se taxa por hora por tempo em minutos | as taxas exigem a **mesma unidade** |
| clientes no local divididos por chegadas dá o atendimento | dá o tempo **total**, com espera |
| recurso sobrando tem preço-sombra positivo | quando sobra, o preço-sombra é **zero** |

### Teste-se

?> Num posto M/M/1, chegam 6 pessoas por hora e o atendimento dura 5 minutos. Qual é a utilização? :: 0,5 (50%). Em 60 minutos cabem 12 atendimentos de 5 minutos, e 6 dividido por 12 dá 0,5.
?> Num caixa M/M/1, chegam 10 clientes por hora e há, em média, 1 no local. Quanto dura só o atendimento? :: 3 minutos. De $L = \frac{\rho}{1 - \rho} = 1$, sai utilização de 0,5 e taxa de 20 por hora, ou 3 minutos sem espera.
?> Um fundo tem VaR diário de R$ 50 mil a 99%. No pior 1% dos dias, pode perder R$ 200 mil? :: Sim. O VaR limita só 99% dos dias e não mede a gravidade além do teto, papel do Expected Shortfall.
