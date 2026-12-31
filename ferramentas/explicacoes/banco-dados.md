# Bancos de dados e SQL

## sql-consultas

### A ideia

Você escreve o `SELECT` primeiro, mas o banco começa pelo `FROM`. Ele junta as tabelas, tira linhas, agrupa, tira grupos e só no fim escolhe as colunas. Quem guarda essa ordem acerta quase tudo sobre `WHERE`, `HAVING` e apelidos.

### Um exemplo para acompanhar

Os clientes são 1 Ana, 2 Beto e 3 Caio. Os pedidos:

| id | id_cliente | status | valor |
|---|---|---|---|
| 10 | 1 (Ana) | pago | 100 |
| 11 | 1 (Ana) | aberto | 50 |
| 12 | 2 (Beto) | aberto | NULL |

Caio nunca comprou, e o pedido de Beto está sem valor. Guarde esses dois: eles causam as pegadinhas.

### 1. A ordem em que o banco trabalha

```sql
SELECT id_cliente,
       SUM(valor) AS total
FROM pedido
WHERE status = 'aberto'
GROUP BY id_cliente
HAVING SUM(valor) > 40;
```

| Passo | O que faz | O que sobra |
|---|---|---|
| `FROM` | pega a tabela | 3 linhas |
| `WHERE` | tira **linhas**, uma a uma | pedidos 11 e 12 |
| `GROUP BY` | junta as linhas de cada cliente | 2 grupos: Ana e Beto |
| `HAVING` | tira **grupos** | só Ana, que soma 50 |
| `SELECT` | calcula e dá nome às colunas | 1 linha: 1 e 50 |

Duas consequências que caem em prova:

- `WHERE SUM(valor) > 40` dá erro: na hora do `WHERE` ainda não existe grupo para somar.
- O apelido `total` não vale no `WHERE`, porque nasce depois, no `SELECT`. No `ORDER BY` vale, porque ele vem por último.

### 2. `NULL` quer dizer "não sei"

`NULL` não é zero nem vazio: é um valor **desconhecido**. Comparar com o desconhecido dá "não sei", e o `WHERE` só deixa passar o que é **verdadeiro**.

| Comparação | Resultado | Passa no `WHERE`? |
|---|---|---|
| `100 = 100` | verdadeiro | sim |
| `100 = 50` | falso | não |
| `100 = NULL` | não sei | não |
| `NULL = NULL` | não sei | não |
| `NULL IS NULL` | verdadeiro | sim |

Por isso `WHERE valor = NULL` não dá erro, mas não devolve **nenhuma linha**. O certo é `WHERE valor IS NULL`, que traz o pedido 12.

O mesmo acontece no `NOT IN`. `3 NOT IN (1, NULL)` pergunta: 3 é diferente de 1 **e** diferente de "não sei"? A segunda parte nunca se confirma, e nada passa. Se a lista pode ter nulo, use `NOT EXISTS`.

Nas contas, o nulo é pulado:

- `COUNT(*)` conta linhas: 3. `COUNT(valor)` conta só as preenchidas: 2.
- `AVG(valor)` divide por 2, não por 3: dá 75.

### 3. Junções: quem fica de fora?

Antes de escolher a junção, pergunte: quero ver quem **não** tem par?

| Cliente com pedido | Linhas | E Caio, que não comprou? |
|---|---|---|
| `INNER JOIN` | 3 | some |
| `LEFT JOIN` | 4 | aparece, com `NULL` nas colunas do pedido |
| `CROSS JOIN` | 9 (3 × 3) | aparece combinado com todos |

Ana aparece duas vezes, porque tem dois pedidos: a junção repete a linha para cada par encontrado.

**A armadilha do filtro.** Quero todos os clientes e, quando houver, os pedidos pagos:

```sql
-- errado: só sobra Ana
FROM cliente c
LEFT JOIN pedido p
  ON p.id_cliente = c.id
WHERE p.status = 'pago'

-- certo: ficam os três
FROM cliente c
LEFT JOIN pedido p
  ON p.id_cliente = c.id
  AND p.status = 'pago'
```

No primeiro, Caio chega ao `WHERE` com `status` nulo. Comparar nulo com 'pago' dá "não sei", e ele sai. É a regra do `NULL` de novo: o `LEFT JOIN` virou `INNER`.

### 4. Empilhar resultados

`UNION` põe um resultado embaixo do outro e **tira as linhas repetidas**. `UNION ALL` mantém tudo e é mais rápido, porque não precisa comparar. As duas consultas precisam ter o mesmo número de colunas, de tipos compatíveis.

### O que a banca troca

| É errado dizer que… | Na verdade |
|---|---|
| `HAVING` filtra linhas antes de agrupar | quem faz isso é o `WHERE` |
| `COUNT(coluna)` conta todas as linhas | pula os nulos |
| `LEFT JOIN` descarta quem não tem par | mantém, com `NULL` |
| `GROUP BY` só funciona com função de agregação | sem ela, lista os valores distintos |
| para ler uma tabela é preciso ter `WHERE` | bastam `SELECT` e `FROM` |

### Teste-se

?> Uma tabela tem 10 linhas, e em 4 delas a nota é nula. Quanto dá `COUNT(*) - COUNT(nota)`? :: 4. O primeiro conta as 10 linhas; o segundo, as 6 preenchidas. A diferença é o número de nulos.
?> Por que `SELECT valor * 2 AS dobro FROM pedido WHERE dobro > 100` falha no SQL padrão? :: O `WHERE` roda antes do `SELECT`, então o apelido ainda não existe. Repita a conta: `WHERE valor * 2 > 100`.
?> Quero os clientes que nunca compraram. Como faço? :: `LEFT JOIN` de cliente com pedido e `WHERE p.id IS NULL`. Também serve `NOT EXISTS`.

## modelagem-dimensional

### A ideia

O sistema da loja grava uma venda por vez e não pode repetir dado: usa o modelo **relacional**, normalizado. O relatório soma milhões de vendas e quer juntar poucas tabelas: usa o modelo **dimensional**. **Estrela** e **floco de neve** são dois desenhos do modelo dimensional.

A confusão é comum porque a estrela costuma ficar guardada num banco relacional, com tabelas e chaves. O banco é relacional; a técnica de modelagem é dimensional.

### Um exemplo para acompanhar

Uma rede de padarias pergunta: "quanto vendi **por** produto, **por** loja e **por** mês?"

- O que aconteceu e se mede é o **fato**: a venda, com quantidade e valor.
- O que vem depois de "por" é **dimensão**: produto, loja e tempo.

`fato_venda`

| id_data | id_loja | id_produto | qtd | valor |
|---|---|---|---|---|
| 20270105 | 1 | 7 | 30 | 45,00 |
| 20270105 | 2 | 7 | 12 | 18,00 |

`dim_loja`

| id_loja | nome | cidade | uf |
|---|---|---|---|
| 1 | Centro | Olinda | PE |
| 2 | Praia | Recife | PE |

A tabela fato quase só tem **números e chaves**, e cresce sem parar. A dimensão quase só tem **texto**, e muda pouco. A chave estrangeira mora na **fato** e aponta para a chave da dimensão.

**Grão** é o que uma linha da fato representa. Aqui: um produto, numa loja, num dia. Decida isso antes de tudo: se o grão fosse o mês, ninguém conseguiria mais ver o dia.

### 1. Estrela ou floco de neve?

Em `dim_loja`, a UF se repete em cada loja. Se você aceita a repetição, é **estrela**. Se separa cidade e UF em outras tabelas, é **floco de neve**: as pontas se ramificam.

| | Estrela | Floco de neve |
|---|---|---|
| Dimensões | desnormalizadas | normalizadas |
| Tabelas em cada uma | uma | várias |
| Repetição | mais | menos |
| Junções | menos | mais |
| Ganha em | leitura mais rápida, em geral | espaço |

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
