### Ideia central

Olhe três coisas nos dados: **centro**, **dispersão** e **forma**. A média sente os extremos. A mediana, quase nada.

### Pegadinhas

#### Cebraspe

- Extremo puxa a **média**, não a mediana.
- Assimetria **costuma** separar média e mediana.
- Todo escore Z tem média **zero**.

#### FGV

- O bigode para no **último dado**, não na cerca.
- A linha da caixa é a **mediana**.
- Para comparar grupos, use o **CV**.

### Fórmulas

| Medida | Conta |
|---|---|
| **Variância** da amostra | $s^2=\dfrac{\sum (x_i-\bar{x})^2}{n-1}$ |
| **CV**, sem unidade | $CV=\dfrac{s}{\bar{x}}$ |
| **Cercas** do boxplot | $Q_1-1{,}5\,AIQ$ e $Q_3+1{,}5\,AIQ$ |

- [Regra] Somar um valor fixo não muda o desvio. Dobrar tudo dobra o desvio e **quadruplica** a variância.

### Entenda do zero

#### Exemplo {exemplo}

Cinco entregas de uma lanchonete, em minutos: **10, 10, 13, 18 e 24**. Este conjunto responde a tudo o que vem a seguir.

Pense na média como o ponto em que uma gangorra fica em equilíbrio. Uma criança que se senta bem na ponta desloca esse ponto. A mediana só conta quantas crianças há de cada lado, e não onde elas estão.

#### Tipos de variável {variaveis}

- **Nominal**: categoria sem ordem, como o bairro.
- **Ordinal**: categoria com ordem, como ruim, boa e ótima.
- **Discreta**: contagem, como o número de entregas.
- **Contínua**: medida que aceita frações, como o tempo.

#### Onde fica o centro {centro}

- **Média**: $\frac{10+10+13+18+24}{5}=15$ minutos.
- **Mediana**: o valor do meio, com os dados **em ordem**. Aqui, 13.
- **Moda**: o que mais se repete. Aqui, 10. Sem repetição, não há moda.

[Regra] Com quantidade **par**, a mediana é a média dos dois do meio.

[Regra] Em tabela por faixas, ela está na primeira faixa em que a frequência acumulada chega a 50%.

[Pegadinha] Se a última entrega levar 74 minutos em vez de 24, a média salta de 15 para 25. A mediana continua em 13.

#### Quanto se espalha {dispersao}

A **amplitude** é o maior menos o menor: $24-10=14$. Ela só olha as pontas.

Os desvios até a média são -5, -5, -2, 3 e 9. Somados, dão sempre **zero**. Por isso se usam os quadrados, que aqui somam 144:

- **Variância da amostra**: divide por $n-1$. Fica $\frac{144}{4}=36$.
- **Variância da população**: divide por $n$. Fica $\frac{144}{5}=28{,}8$.
- **Desvio-padrão**: a raiz da variância. Fica $\sqrt{36}=6$ minutos, de volta à unidade dos dados.

[Regra] Para comparar tempo com preço, ou grupos de médias bem diferentes, use o **coeficiente de variação**: $\frac{6}{15}=0{,}4$, ou 40%.

[Regra] A média deixa a soma dos **quadrados** dos desvios no mínimo. A mediana faz isso com a soma dos **módulos**.

#### Que forma tem {forma}

Aqui, moda (10) < mediana (13) < média (15). O tempo alto puxa a média e forma uma cauda à direita: **assimetria positiva**. Na negativa, a média fica abaixo da mediana.

[Regra] Em dado simétrico, média e mediana são iguais.

[Regra] Com assimetria moderada, vale a relação de Pearson: $Mo \approx 3\,Md-2\,\bar{x}$.

#### Somar e multiplicar {escala}

Somar 10 a todos empurra os dados juntos: o centro sobe 10, e a distância entre eles não muda.

Dobrar todos afasta uns dos outros: o desvio vai de 6 para 12, e a variância, de 36 para 144.

[Regra] O **escore Z** junta as duas contas: $Z=\frac{x-\bar{x}}{s}$. O resultado tem sempre média zero e desvio 1.

#### Quartis e boxplot {boxplot}

Os **quartis** cortam os dados em quatro partes com a **mesma quantidade** de dados, e não com a mesma largura. Num mês com 100 entregas, $Q_1=10$, mediana 14 e $Q_3=20$.

- A **caixa** vai de $Q_1$ a $Q_3$ e guarda os 50% do meio.
- A **AIQ** é a largura dela: $20-10=10$.
- As **cercas** ficam em $10-15=-5$ e $20+15=35$.

[Pegadinha] Se os maiores tempos são 33 e 42, o bigode para em **33**, o último dado dentro da cerca. O 42 vira ponto isolado.

[Pegadinha] O boxplot comum **não mostra a média** nem o tamanho da amostra.

### Comparativo rápido

| | Média | Mediana | Moda |
|---|---|---|---|
| Com extremo | **muda** | quase nada | não muda |
| Cauda à direita | a maior | no meio | a menor |
| Pode não existir | não | não | **sim** |

| | Somar 10 | Dobrar |
|---|---|---|
| Média | mais 10 | dobra |
| Desvio | **igual** | dobra |
| Variância | **igual** | quadruplica |
| CV | diminui | **igual** |

### Teste-se

?> Todos os salários de um setor sobem R$ 300. O que muda na média e no desvio-padrão? :: A média sobe R$ 300, e o desvio não muda. Somar um valor fixo desloca tudo junto, sem alterar as distâncias.
?> Um conjunto tem $Q_1 = 30$, $Q_3 = 50$ e maiores valores 76 e 84. Onde para o bigode superior? :: Em 76. Com $AIQ = 20$, a cerca superior é 80. O 76 é o maior dado dentro dela, e o 84 vira ponto isolado.
?> Duas turmas têm desvio-padrão 2, com médias 4 e 8. Qual varia mais em termos relativos? :: A de média 4. Seu CV é 50% ($\frac{2}{4}$), contra 25% ($\frac{2}{8}$) da outra.
