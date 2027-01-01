### Ideia central

A chance muda quando você sabe algo. Pergunte: qual é o **universo** agora? Ele é o evento que vem depois da barra.

### Pegadinhas

#### Cebraspe

- Esperança e variância saem das **marginais**.
- Condicional divide pela **marginal** da condição.
- Covariância: E(XY) **menos** E(X)E(Y).

#### FGV

- Bayes divide pelo **total** dos caminhos.
- Taxa total: **pondere** cada grupo.
- **Chance** (odds): casos sobre **não** casos.

### Fórmulas

| Medida | Conta |
|---|---|
| **União** | $P(A\cup B)=P(A)+P(B)-P(A\cap B)$ |
| **Condicional** | ${P(A\mid B)}=\dfrac{P(A\cap B)}{P(B)}$ |
| **Bayes** | ${P(A\mid B)}=\dfrac{P(B\mid A)\,P(A)}{P(B)}$ |

- [Regra] **Independentes**: $P(A\cap B)=P(A)\,P(B)$. Exclusivos com chance positiva **nunca** são.

### Entenda do zero

#### Exemplo {exemplo}

Uma fábrica testa 1.000 garrafas térmicas. Só 40 têm defeito, e 960 estão boas. A máquina rejeita 80% das defeituosas e, por engano, 5% das boas:

| Garrafa | Rejeitada | Aprovada | Total |
|---|---|---|---|
| Defeito | 32 | 8 | 40 |
| Boa | 48 | 912 | 960 |
| Total | 80 | 920 | 1.000 |

Chame o defeito de D e a rejeição de R. Ao acaso, $P(D)=0{,}04$ e $P(R)=0{,}08$.

#### União: somar sem contar duas vezes {uniao}

Qual a chance de defeito **ou** rejeição? Somar 40 e 80 conta duas vezes as 32 garrafas que têm os dois. Subtraia a **interseção**: $0{,}04+0{,}08-0{,}032=0{,}088$.

Some direto só eventos **mutuamente exclusivos**, que não ocorrem juntos. Nenhuma garrafa é boa e defeituosa ao mesmo tempo.

O **complementar** é o que sobra: $P(\bar R)=1-0{,}08=0{,}92$. Em "pelo menos um", calcule o contrário e tire de 1. Com duas garrafas sorteadas com reposição, nenhuma rejeitada dá $0{,}92\times0{,}92=0{,}8464$. Pelo menos uma rejeitada dá $0{,}1536$.

#### Condicional: quando você já sabe algo {condicional}

**Condicional** é a chance de um evento sabendo que outro ocorreu. Na tabela, você corta e fica só com o grupo conhecido:

- Dado defeito (linha de 40): ${P(R\mid D)}=\frac{32}{40}=0{,}80$.
- Dado rejeitada (coluna de 80): ${P(D\mid R)}=\frac{32}{80}=0{,}40$.

[Pegadinha] As duas diferem. O evento depois da barra é o denominador e define o universo.

#### Independentes ou exclusivos? {independencia}

**Independentes**: um não muda a chance do outro, ${P(A\mid B)}=P(A)$. Isso equivale a $P(A\cap B)=P(A)\,P(B)$.

Defeito e rejeição não são. Multiplicando, $0{,}04\times0{,}08=0{,}0032$, mas a interseção é 0,032. Saber da rejeição eleva o defeito de 4% para 40%.

Se A e B são independentes, os complementares também. Observações de uma amostra aleatória simples são independentes, e a correlação entre elas é zero.

[Pegadinha] Exclusivos com chance positiva **nunca** são independentes. Se a garrafa está boa, a chance de defeito zera: $0\neq P(A)\,P(B)$.

Com reposição, os sorteios são independentes. Sem reposição, cada retirada muda a seguinte.

#### Bayes: inverter a pergunta {bayes}

Na prova, você só recebe taxas: 4% de defeito, 80% de rejeição nas defeituosas e 5% nas boas.

Primeiro some os dois caminhos da rejeição, cada um **ponderado** pelo seu grupo. É a **probabilidade total**: $P(R)=0{,}80\times0{,}04+0{,}05\times0{,}96=0{,}08$.

Depois o **Bayes** divide o caminho desejado pelo total: $\frac{0{,}032}{0{,}08}=0{,}40$. Um atalho seguro é imaginar 1.000 itens e montar a tabela.

Aqui, 60% das rejeitadas estão boas (48 de 80): em evento raro, falsos alertas pesam.

**Duas etapas**: uma urna tem 20% de bolas vermelhas, e outra tem 80%. Você escolhe uma urna ao acaso e tira uma vermelha. A chance de ser a segunda urna sobe de 50% para $\frac{0{,}5\times0{,}8}{0{,}5\times0{,}2+0{,}5\times0{,}8}=0{,}8$.

Só então pondere a próxima retirada. Se a bola voltou para a urna, outra vermelha tem chance de $0{,}2\times0{,}2+0{,}8\times0{,}8=0{,}68$.

Para achar a taxa inicial p, monte a mesma fração. Se metade das rejeitadas tem defeito, $0{,}80p=0{,}05(1-p)$, e p fica perto de 5,9%.

#### Tabela conjunta: média, variância e covariância {conjunta}

Seja X igual a 1 se há defeito, e Y igual a 1 se há rejeição. A tabela **conjunta** dá cada par:

| | Y=0 | Y=1 | Total |
|---|---|---|---|
| X=0 | 0,912 | 0,048 | 0,96 |
| X=1 | 0,008 | 0,032 | 0,04 |
| Total | 0,92 | 0,08 | 1 |

Os totais são as **marginais**. Delas saem a esperança, que soma valor vezes chance, e a variância. Aqui $E[X]=0{,}04$. Como X só vale 0 ou 1, $E[X^2]=0{,}04$. Logo a variância é $0{,}04-0{,}0016=0{,}0384$.

Só o par (1, 1) pesa em $E[XY]=0{,}032$. A covariância é $0{,}032-0{,}04\times0{,}08=0{,}0288$, positiva: defeito e rejeição andam juntos.

#### Contagem, odds e repetição {contagem}

Probabilidade é casos favoráveis sobre possíveis. Em 5 garrafas, os pares distintos são $\binom{5}{2}=10$. Um par específico tem chance de 1 em 10.

Se a pergunta é sobre a soma, **liste** os favoráveis. Com dois números diferentes de 1 a 6, só 4 e 6 ou 5 e 6 somam mais de 9: são 2 de $\binom{6}{2}=15$ pares.

**Chance** também tem um sentido técnico, a *odds*: casos divididos pelos **não** casos. A rejeição tem odds de $\frac{80}{920}\approx0{,}087$ e probabilidade de $\frac{80}{1.000}=0{,}08$.

Em 4 sorteios com reposição, cada garrafa tem chance 0,08 de ser rejeitada. Para ter menos de duas rejeitadas, some "nenhuma" e "exatamente uma". Esta pode sair em qualquer um dos 4 sorteios, e daí vem o fator 4: $0{,}92^4+4\times0{,}08\times0{,}92^3\approx0{,}7164+0{,}2492\approx0{,}966$.

### Comparativo rápido

| | Exclusivos | Independentes |
|---|---|---|
| Se um ocorre | o outro **não** pode | a chance do outro **não muda** |
| Interseção | 0 | $P(A)\,P(B)$ |

| | ${P(R\mid D)}$ | ${P(D\mid R)}$ |
|---|---|---|
| Universo | 40 defeituosas | 80 rejeitadas |
| Valor | 80% | 40% |

### Teste-se

?> Se $P(A)=0{,}6$, $P(B)=0{,}5$ e $P(A\cup B)=0{,}8$, A e B são independentes? :: Sim. Pela união, $P(A\cap B)=0{,}6+0{,}5-0{,}8=0{,}3$, igual a $P(A)\,P(B)=0{,}3$.
?> Uma loja vende 70% online (10% atrasam) e 30% por telefone (20% atrasam). A taxa total de atraso é 15%? :: Não, é 13%. Os grupos pesam diferente, então pondera-se: $0{,}70\times0{,}10+0{,}30\times0{,}20=0{,}13$.
?> Em 1.000 exames, 2% têm um problema raro. O teste detecta todos os doentes e dá 5% de falso positivo nos saudáveis. Quem testa positivo provavelmente tem o problema? :: Não, a chance fica perto de 29%. São 20 positivos verdadeiros contra 49 falsos (5% de 980), dando $\frac{20}{69}\approx29\%$.
