# BI e visualização

## analise-exploratoria | Análise exploratória e preparação de dados
Primeiro **entenda**, depois trate: tipos, faixas, distribuição, ausentes, repetidos, extremos e relações.

**Ausentes**
- **MCAR**: ao acaso total; excluir não vicia. **MAR**: depende de outra variável observada; dá para imputar com ela. **MNAR**: depende do próprio valor que falta (renda alta que não responde); é o caso difícil.
- Média ou mediana é simples, mas **reduz a variância**. Em série no tempo, use o **último valor observado** ou interpolação. **Imputação múltipla** e **EM** preservam a incerteza.

**Extremos**: detecte abaixo de $Q_1-1{,}5\,AIQ$, acima de $Q_3+1{,}5\,AIQ$ ou por $|z|>3$. Extremo **não é sinônimo de erro**: investigue antes de tirar.

**Escalas**
- **Normalização min-max**: $\frac{x-\min}{\max-\min}$, entre 0 e 1; sensível a extremos.
- **Padronização** (*z-score*): $\frac{x-\bar x}{s}$, média 0 e desvio 1. Não torna os dados normais.
- Necessária em k-NN, k-means, SVM, PCA e redes; **árvores não precisam**.

**Categorias**: *one-hot* cria uma coluna por valor (sem ordem); ordinal quando há ordem. **Discretizar** é virar faixa.
**CRISP-DM**: entendimento do negócio, dos dados, preparação, modelagem, avaliação e implantação, com idas e voltas. A preparação costuma ser a fase mais longa.

## visualizacao | Visualização de dados
| Pergunta | Gráfico |
|---|---|
| Evolução no tempo | linha |
| Comparar categorias | barras (eixo **a partir do zero**) |
| Relação entre duas variáveis | dispersão |
| Distribuição | histograma, boxplot, densidade |
| Parte do todo | barra empilhada; pizza só com poucas fatias |
| Três variáveis | bolhas |
| Matriz de valores | mapa de calor |

- **Histograma** não é gráfico de barras: mostra variável contínua em faixas, sem espaço entre as colunas.
- **Boxplot** mostra mediana, quartis e extremos; não mostra média nem se há dois picos.
- **Percepção** (Cleveland e McGill): comparamos melhor **posição** e comprimento, e pior ângulo, área e cor.
- **Tufte**: mais dado e menos enfeite (*data-ink*); evite 3D e efeito desnecessário.
- **Pré-atentivos**: cor, tamanho e posição saltam aos olhos antes da leitura. Use em **um** destaque.
- **Cor**: sequencial para quantidade, divergente para acima e abaixo de um centro, categórica para grupos. Não dependa só de cor.
- Eixo cortado, escala dupla e intervalo escolhido a dedo distorcem.

## indicadores-paineis | BI, indicadores e painéis
**BI** transforma dado em informação para decidir: das fontes ao ETL, ao DW e, por fim, a OLAP e painéis.

**Análises**: **descritiva** (o que houve), **diagnóstica** (por quê), **preditiva** (o que deve haver), **prescritiva** (o que fazer).

**Indicador**: **eficiência** (recursos usados por resultado), **eficácia** (meta atingida), **efetividade** (mudança na realidade), **economicidade** (custo sem perder qualidade). **KPI** é o indicador ligado a objetivo estratégico. Bom indicador é específico, mensurável, atingível, relevante e com prazo (**SMART**).
*Leading* antecipa o resultado; *lagging* confirma depois.

**Painéis**
- **Operacional**: tempo quase real, para agir agora. **Tático**: acompanha área e meta. **Estratégico**: poucos números para a direção.
- *Drill down* desce o nível; *drill through* abre o detalhe em outra página; *slicer* filtra.
- **Self-service BI**: o usuário monta a própria análise; exige dado governado, senão cada um chega a um número.

**Storytelling**: contexto, conflito e conclusão; o título diz a mensagem. Para executivos: conclusão primeiro, com risco e limitação declarados.

## power-bi | Power BI e DAX
**Peças**: Power Query (trata, linguagem **M**), modelo (relações, **DAX**), relatório (várias páginas) e **dashboard** (uma página, só no serviço, com blocos fixados).

**Importar** guarda os dados no modelo (rápido); **DirectQuery** consulta a fonte a cada interação (atual, mais lento).

**Coluna calculada**: linha a linha, gravada na atualização. **Medida**: calculada na hora, conforme os filtros. Regra: para somar ou dividir totais, **medida**.

```
Total = SUM(Vendas[Valor])
Total SP = CALCULATE([Total], Lojas[UF] = "SP")
% do Total = DIVIDE([Total], CALCULATE([Total], ALL(Lojas)))
Ano anterior = CALCULATE([Total], SAMEPERIODLASTYEAR(Calendario[Data]))
```
- **`CALCULATE`** muda o contexto de filtro: é a função mais cobrada. **`ALL`** remove filtros (até de *slicers*); **`ALLSELECTED`** respeita os filtros externos. **`DIVIDE`** evita erro na divisão por zero.
- **`SUMX`** percorre linha a linha e soma a expressão; `SUM` soma a coluna. **`RELATED`** busca do lado 1.
- **Relações**: 1 para muitos, filtro da dimensão para o fato; só **uma ativa** entre duas tabelas (`USERELATIONSHIP` usa a inativa).
- Modele em **estrela** e tenha **tabela de datas** marcada. **RLS** limita as linhas por usuário.
