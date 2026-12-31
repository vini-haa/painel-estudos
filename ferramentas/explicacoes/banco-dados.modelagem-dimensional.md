### A ideia

O sistema da loja grava uma venda por vez e não pode repetir dado: usa o modelo **relacional**, normalizado. O relatório soma milhões de vendas e quer juntar poucas tabelas: usa o modelo **dimensional**. **Estrela** e **floco de neve** são dois desenhos do modelo dimensional.

A confusão é comum porque a estrela costuma ficar guardada num banco relacional, com tabelas e chaves. O banco é relacional; a técnica de modelagem é dimensional.

### Um exemplo para acompanhar

A pergunta de uma rede de padarias: quanto vendi **por** produto, **por** loja e **por** mês?

- O que aconteceu e se mede é o **fato**: a venda, com quantidade e valor.
- O que vem depois de "por" é **dimensão**: produto, loja e tempo.

`fato_venda`

| id_data | id_loja | id_produto | qtd | valor |
|---|---|---|---|---|
| 5 | 1 | 7 | 30 | 45,00 |
| 5 | 2 | 7 | 12 | 18,00 |

`dim_loja`

| id_loja | nome | cidade | uf |
|---|---|---|---|
| 1 | Centro | Olinda | PE |
| 2 | Praia | Recife | PE |

A tabela fato quase só tem **números e chaves**, e cresce sem parar. A dimensão quase só tem **texto**, e muda pouco. A chave estrangeira mora na **fato** e aponta para a chave da dimensão.

**Grão** é o que uma linha da fato representa. Aqui: um produto, numa loja, num dia. Decida isso antes de tudo: se o grão fosse o mês, ninguém conseguiria mais ver o dia.

### 1. Estrela ou floco de neve?

Em `dim_loja`, a UF se repete em cada loja. Se você aceita a repetição, é **estrela**, e a dimensão está **desnormalizada**.

Se separa cidade e UF em outras tabelas, é **floco de neve**, e a dimensão está **normalizada**: as pontas se ramificam.

| | Estrela | Floco de neve |
|---|---|---|
| Tabelas por dimensão | uma | várias |
| Repetição | mais | menos |
| Junções | menos | mais |
| Vantagem | leitura mais rápida, em geral | menos espaço |

Quando várias fatos dividem as mesmas dimensões, o conjunto se chama **constelação**.

### 2. Posso somar esta medida?

| Medida | Exemplo | Soma? |
|---|---|---|
| **Aditiva** | valor da venda | em todas as dimensões |
| **Semiaditiva** | estoque, saldo | entre lojas, sim; entre dias, **não** |
| **Não aditiva** | percentual, preço unitário | não |

100 pães em estoque ontem e 100 hoje não são 200. E 80% com 90% não dá 170%: guarde as duas partes da conta e divida só no relatório.

### 3. E quando a dimensão muda? (SCD)

A loja Centro trocou de gerente: saiu Rita, entrou Davi.

| Tipo | O que faz | O que sobra do passado |
|---|---|---|
| **1** | escreve Davi por cima | nada |
| **2** | cria **linha nova**, com início e fim | tudo |
| **3** | cria **coluna** "gerente anterior" | só o último valor |

No tipo 2 a mesma loja passa a ter duas linhas. Por isso a dimensão usa uma **chave substituta**, um número sem significado: o código da loja, sozinho, se repetiria.

### 4. As operações do cubo (OLAP)

| Operação | O que você faz |
|---|---|
| *drill down* | detalha: do ano para o mês |
| *roll up* | resume: do mês para o ano |
| *slice* | fixa **um** valor de **uma** dimensão: só 2027 |
| *dice* | recorta **duas ou mais** dimensões: 2026 e 2027, nas lojas 1 e 2 |
| *pivot* | troca linhas por colunas |

### 5. Nomes que aparecem nas alternativas

- **Fato sem medida** (*factless*): só registra que aconteceu, como a presença numa aula.
- **Dimensão degenerada**: um código que fica na própria fato, como o número do cupom.
- **Dimensão conformada**: a mesma, usada por várias fatos.
- **Dimensão com papéis** (*role-playing*): a mesma tabela de datas serve de "data do pedido" e de "data da entrega".
- **Tabela ponte** (*bridge*): liga um fato a vários valores da dimensão, como uma conta bancária com dois titulares.

### O que a banca troca

| É errado dizer que… | Na verdade |
|---|---|
| estrela e floco são modelos relacionais | são dimensionais |
| a fato guarda descrições, e a dimensão, números | é o contrário |
| na estrela as dimensões são normalizadas | isso é o floco |
| as dimensões são sempre as maiores tabelas | em geral a maior é a fato |
| toda fato precisa de uma medida | existe fato sem medida |
| a chave estrangeira fica na dimensão | fica na fato |

### Teste-se

?> "Consultas por médico, por clínica e por dia": qual é o fato e quais são as dimensões? :: O fato é a consulta, medida pela contagem. As dimensões são médico, clínica e tempo: o que vem depois de "por".
?> O saldo era 500 na segunda e 500 na terça. Posso somar? :: No tempo, não: saldo é semiaditivo. No mesmo dia, entre contas diferentes, pode.
?> Um cliente mudou de cidade, e o relatório do ano passado precisa mostrar a cidade antiga. Qual tipo de SCD? :: Tipo 2: linha nova, com vigência. O tipo 1 reescreveria o passado.
