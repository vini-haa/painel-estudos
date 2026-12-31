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
