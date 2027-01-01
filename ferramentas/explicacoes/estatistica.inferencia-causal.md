### A ideia

Inferência causal mede se uma ação provocou uma mudança. Ela compara o que aconteceu com o **contrafactual**: o que teria ocorrido sem a ação.

Como ninguém vê os dois mundos ao mesmo tempo, precisamos de um grupo de comparação válido. Ver um número mudar logo após uma medida mostra associação, não causa.

### Um exemplo para acompanhar

Uma franquia deu mentoria gratuita de vendas para 20 lojas em Vila Alta. As vendas médias subiram de 50 para 70 por semana, uma alta de 40%.

Em Vila Baixa, cidade parecida sem mentoria, 20 lojas passaram de 45 para 55 no mesmo mês.

| Cidade | Antes | Depois |
|---|---|---|
| Vila Alta (com mentoria) | 50 | 70 |
| Vila Baixa (sem mentoria) | 45 | 55 |

Olhar só o antes e o depois de Vila Alta não prova causa, mesmo com medição inicial (linha de base). O salto de 40% pode vir da época do ano (sazonalidade), de tendência geral ou de choques externos. Também pode ser **regressão à média**: um mês fraco que voltou ao normal.

Comparar só o depois entre as duas cidades (70 contra 55) também engana, porque Vila Alta já vendia mais antes.

### 1. Sortear quem entra: experimento e teste A/B

No **experimento aleatorizado**, você sorteia quais das 40 lojas entram na mentoria (tratamento) e quais ficam de fora (controle). O sorteio deixa os grupos **parecidos em média**, até no que não se mede, como a disposição do dono.

Por isso, a diferença entre as médias finais estima o efeito médio do tratamento (**ATE**). Na internet, esse sorteio vira **teste A/B**: defina métrica, amostra e prazo **antes**. Espiar cedo e parar ao ver resultado positivo aumenta o erro tipo I (falso positivo).

### 2. Sem sorteio: diferenças em diferenças e outros métodos

Sem sorteio, montamos o contrafactual com dados observados. Em **diferenças em diferenças (DiD)**, subtraímos a mudança do controle da mudança do tratado:

- Vila Alta ganhou 20 vendas: $70 - 50 = 20$.
- Vila Baixa ganhou 10 vendas: $55 - 45 = 10$.
- Efeito estimado: $(70 - 50) - (55 - 45) = 10$ vendas por semana.

O DiD exige **tendências paralelas**: sem a mentoria, os grupos teriam seguido ritmos parecidos. Comparar os meses anteriores dá uma pista, mas não prova. Ele também vale para **adoção escalonada**, quando grupos entram em datas diferentes.

Outros desenhos sem sorteio:

| Método | Como compara | O que exige |
|---|---|---|
| **Regressão descontínua** | perto de um corte | sem manipulação |
| **Escore de propensão** | pares de chance igual | só fatores **medidos** |
| **Controle sintético** | mistura controles | bom ajuste prévio |
| **Variável instrumental** | empurrão externo | afeta só via ação |

A **regressão descontínua (RDD)** estima um efeito **local**, só perto do limite de entrada. Já o **escore de propensão** (chance estimada de entrar) **não** corrige fatores não medidos.

### 3. O que distorce a estimativa

Sem sorteio, quatro armadilhas quebram a comparação:

- **Seleção**: quem entra já era diferente. Donos mais motivados venderiam mais mesmo sem mentoria.
- **Confundimento**: causa comum do tratamento e do resultado. Uma feira atraiu lojas à mentoria e elevou vendas, então você precisa controlar por ela.
- **Mediador**: está no caminho do efeito. Se a mentoria melhora a vitrine, controlar a vitrine apaga parte do impacto.
- **Colisor**: efeito comum do tratamento e do resultado. Controlar por ele **cria** viés.

### 4. Ler o resultado e escolher o método

Suponha que o DiD estime alta de 1 venda, mas **estatisticamente indistinta de zero**. Isso indica falta de evidência estatística ali e naquele período. **Não** prova ineficácia em todo lugar, nem que a mentoria piorou as vendas.

**Validade interna** pergunta se o efeito é causal ali. **Validade externa** pergunta se ele vale em outros lugares.

A pergunta também define o método:

- "A mentoria aumentou as vendas?" pede método **causal** quantitativo (experimento, DiD ou RDD).
- "Por que donos não participam?" busca barreiras e percepções, o que pede pesquisa **qualitativa** (entrevistas ou grupos focais).
- Pesquisa de satisfação mede opinião, não impacto causal.

### O que a banca troca

| É errado dizer que… | Na verdade |
|---|---|
| queda grande no antes e depois prova causa | sem contrafactual, é só correlação |
| ajustar sazonalidade dispensa grupo de controle | sobram tendência, choques e seleção |
| efeito indistinto de zero prova ineficácia geral | só falta evidência naquele contexto |
| efeito indistinto de zero indica piora | pode ser zero ou efeito pequeno |
| pesquisa de satisfação mede impacto causal | mede opinião, sem contrafactual |
| experimento ou RDD descobrem barreiras | barreiras pedem pesquisa qualitativa |
| escore de propensão corrige fator não medido | só equilibra variáveis observadas |

### Teste-se

?> Após instalar câmeras num parque, os furtos caíram 45% em um ano. Isso prova causa? :: Não. Antes e depois no mesmo lugar não cria contrafactual: tendências, choques ou regressão à média podem explicar a queda.
?> Num estudo DiD, o tratado foi de 20 a 32 e o controle de 15 a 21. Qual é o efeito estimado? :: 6. O tratado variou 12 e o controle variou 6. A diferença é 6, assumindo tendências paralelas.
?> Um DiD achou efeito estatisticamente indistinto de zero. O programa piora o problema? :: Não. Isso mostra falta de evidência estatística naquele contexto, não efeito negativo nem ineficácia geral.
?> Para entender por que moradores evitam a coleta seletiva, devo usar regressão descontínua? :: Não. Barreiras e percepções pedem pesquisa qualitativa, como entrevistas ou grupos focais.
