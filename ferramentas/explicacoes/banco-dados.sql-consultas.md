### Ideia central

O banco começa pelo `FROM` e só no fim chega ao `SELECT`. Diante da questão, pergunte: neste passo, o que já existe?

### Pegadinhas

#### Cebraspe

- Se a prova cita DQL, o `SELECT` é **DQL**.
- `WHERE` é **opcional** num `SELECT`.
- `GROUP BY` funciona **sem** agregação.

#### FGV

- Filtro sobre média ou soma: **HAVING**.
- `INNER JOIN` **descarta** quem não tem par.

### Regra de bolso

- [Regra] Ordem: `FROM`, `JOIN`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `DISTINCT`, `ORDER BY`, `LIMIT`.
- [Regra] `WHERE` filtra **linhas**. `HAVING` filtra **grupos**.
- [Regra] Comparar com `NULL` dá "não sei". Use `IS NULL`.

### Entenda do zero

#### Exemplo {exemplo}

Os clientes são 1 Ana, 2 Beto e 3 Caio. Os pedidos:

| id | id_cliente | status | valor |
|---|---|---|---|
| 10 | 1 (Ana) | pago | 100 |
| 11 | 1 (Ana) | aberto | 50 |
| 12 | 2 (Beto) | aberto | NULL |

Caio nunca comprou, e o pedido de Beto está sem valor. Guarde esses dois: eles causam as pegadinhas.

Pense numa cozinha. O cozinheiro pega os ingredientes, descarta os estragados, separa por panela, descarta as panelas ruins e só no fim dá nome ao prato. O banco faz a mesma ordem.

#### O mínimo de uma consulta {basico}

Basta o `SELECT` (as colunas) e o `FROM` (a tabela). O `WHERE` é opcional.

Quando a prova separa as linguagens, o `SELECT` é a **DQL** (consulta). `INSERT`, `UPDATE` e `DELETE` são DML. Alguns autores põem o `SELECT` na DML, então veja que divisão a questão adota.

Dois filtros de texto e de faixa:

- `LIKE 'A%'`: o `%` vale qualquer sequência. Acha Ana. `LIKE '_eto'`: o `_` vale um caractere. Acha Beto.
- `BETWEEN 50 AND 100` **inclui** os dois extremos: pega os pedidos 10 (100) e 11 (50).

#### A ordem em que o banco trabalha {ordem}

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

Beto soma `NULL`, e `NULL > 40` dá "não sei": o grupo dele sai.

Duas consequências que caem em prova:

- `WHERE SUM(valor) > 40` dá erro: na hora do `WHERE` ainda não existe grupo para somar.
- No SQL padrão, o apelido `total` não vale no `WHERE`, porque nasce depois, no `SELECT`. No `ORDER BY` vale, porque ele vem depois do `SELECT`.

#### Agrupar e somar {agregacao}

As funções de **agregação** resumem várias linhas em um valor: `SUM`, `AVG`, `MAX`, `MIN` e `COUNT`. O `GROUP BY` forma os grupos, e a função roda em cada um.

```sql
SELECT id_cliente,
       COUNT(*)
FROM pedido
GROUP BY id_cliente;
```

O resultado é 1 com 2 pedidos e 2 com 1 pedido.

[Regra] Toda coluna do `SELECT` fora de agregação precisa estar no `GROUP BY`. Alguns bancos dispensam as que dependem da chave primária agrupada.

[Pegadinha] O `GROUP BY` funciona **sem** função de agregação: lista os valores distintos. Também não depende de `ORDER BY`, que só ordena.

Para filtrar, pergunte sobre o quê. "Só pedidos abertos" fala de linha: `WHERE`. "Só clientes que somam mais de 40 reais" fala de grupo: `HAVING`. Para comparar com a média geral, o `HAVING` aceita até uma subconsulta: `HAVING SUM(valor) > (SELECT AVG(valor) FROM pedido)`. Aqui, só Ana passa: 150 contra 75.

#### NULL é o desconhecido {nulos}

`NULL` não é zero nem vazio: é um valor **desconhecido**. Comparar com o desconhecido dá "não sei", e o `WHERE` só deixa passar o que é **verdadeiro**.

| Comparação | Resultado | Passa no `WHERE`? |
|---|---|---|
| `100 = 100` | verdadeiro | sim |
| `100 = 50` | falso | não |
| `100 = NULL` | não sei | não |
| `NULL = NULL` | não sei | não |
| `NULL IS NULL` | verdadeiro | sim |

Por isso `WHERE valor = NULL` não dá erro, mas não devolve **nenhuma linha**. O certo é `WHERE valor IS NULL`, que traz o pedido 12.

O mesmo acontece no `NOT IN`. `3 NOT IN (1, NULL)` pergunta: 3 é diferente de 1 **e** diferente de "não sei"? A segunda parte nunca se confirma, e nada passa.

Se a lista pode ter nulo, use `NOT EXISTS (consulta)`. Ele é verdadeiro quando a consulta não acha nenhuma linha, e o nulo não atrapalha.

Nas contas, o nulo é pulado:

- `COUNT(*)` conta linhas: 3. `COUNT(valor)` conta só as preenchidas: 2.
- `AVG(valor)` divide por 2, não por 3: dá 75.

#### Junções: quem fica de fora? {juncoes}

Antes de escolher a junção, pergunte: quero ver quem **não** tem par?

| Junção de cliente e pedido | Linhas | E Caio, que não comprou? |
|---|---|---|
| `INNER JOIN` | 3 | some |
| `LEFT JOIN` | 4 | aparece, com `NULL` nas colunas do pedido |
| `CROSS JOIN` | 9 (3 × 3) | aparece combinado com todos |

Ana aparece duas vezes, porque tem dois pedidos: a junção repete a linha para cada par encontrado. Em outro exemplo, se o mesmo valor aparece duas vezes em cada tabela, o `INNER JOIN` por ele devolve 2 × 2 = 4 linhas.

O `FULL JOIN` mantém os dois lados. O padrão ANSI tem mais que `INNER`, `LEFT`, `RIGHT` e `CROSS`: inclui `FULL` (e `NATURAL`).

Para achar quem nunca comprou, faça `LEFT JOIN` e filtre `WHERE p.id IS NULL`. Aqui, sobra Caio.

Se a mesma tabela entra duas vezes, dê um apelido a cada uma. Coluna com o mesmo nome nas duas leva o prefixo do apelido, senão fica ambígua.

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

No primeiro, Caio chega ao `WHERE` com `status` nulo. Comparar nulo com `'pago'` dá "não sei", e ele sai. O `LEFT JOIN` virou `INNER`.

#### Empilhar resultados com UNION {empilhar}

`UNION` põe um resultado embaixo do outro e **tira as linhas repetidas**. `UNION ALL` mantém tudo e é mais rápido, porque não precisa comparar. As duas consultas precisam ter o mesmo número de colunas, de tipos compatíveis.

### Comparativo rápido

| É errado dizer que… | Na verdade |
|---|---|
| `HAVING` filtra linhas antes de agrupar | quem faz isso é o `WHERE` |
| `COUNT(coluna)` conta todas as linhas | pula os nulos |
| `LEFT JOIN` descarta quem não tem par | mantém, com `NULL` |
| `GROUP BY` só funciona com agregação | sem ela, lista os distintos |
| ler uma tabela exige `WHERE` | bastam `SELECT` e `FROM` |
| `UNION ALL` tira repetidas | quem tira é o `UNION` |

### Teste-se

?> Uma tabela tem 10 linhas, e em 4 delas a nota é nula. Quanto dá `COUNT(*) - COUNT(nota)`? :: 4. O primeiro conta as 10 linhas; o segundo, as 6 preenchidas. A diferença é o número de nulos.
?> Por que `SELECT valor * 2 AS dobro FROM pedido WHERE dobro > 100` falha no SQL padrão? :: O `WHERE` roda antes do `SELECT`, então o apelido ainda não existe. Repita a conta: `WHERE valor * 2 > 100`.
?> Quero os clientes que nunca compraram. Como faço? :: `LEFT JOIN` de cliente com pedido e `WHERE p.id IS NULL`. Também serve `NOT EXISTS`.
