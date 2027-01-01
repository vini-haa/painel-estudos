# Bancos de dados e SQL

## sql-consultas | SQL: consultas, junções e agregação
**Ordem em que o banco executa**: `FROM`, `JOIN`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `DISTINCT`, `ORDER BY`, `LIMIT`. Por isso o apelido criado no `SELECT` não vale no `WHERE`.

- **`WHERE` filtra linhas; `HAVING` filtra grupos.** Função de agregação não entra no `WHERE`.
- Toda coluna do `SELECT` fora de agregação precisa estar no `GROUP BY`.
- **Junções**: `INNER` só o que casa; `LEFT` mantém todas da esquerda, com `NULL` onde não casou; `FULL` mantém dos dois lados; `CROSS` combina tudo ($m\times n$).
- Filtro da tabela da direita no `WHERE` transforma o `LEFT JOIN` em `INNER`. Para manter, ponha no `ON`.

**NULL** não é zero nem vazio
- `= NULL` nunca é verdadeiro: use `IS NULL`.
- `COUNT(*)` conta linhas; `COUNT(coluna)` **ignora nulos**. `SUM` e `AVG` também ignoram.
- `NOT IN` com um `NULL` na lista não devolve **nenhuma** linha. Prefira `NOT EXISTS`.

`UNION` elimina repetidas; `UNION ALL` mantém e é mais rápido. `LIKE 'a%'`: `%` é qualquer sequência, `_` é um caractere. `BETWEEN` inclui os dois extremos.

## sql-avancado | SQL: janelas, CTEs e subconsultas
**Função de janela** calcula sobre um conjunto de linhas **sem juntá-las**, ao contrário do `GROUP BY`.

```sql
SELECT nome, depto, salario,
  RANK() OVER (
    PARTITION BY depto
    ORDER BY salario DESC
  ) AS pos,
  AVG(salario) OVER (
    PARTITION BY depto
  ) AS media
FROM funcionario;
```

| Função | Notas 10, 10, 9 |
|---|---|
| `ROW_NUMBER()` | 1, 2, 3 |
| `RANK()` | 1, 1, **3** |
| `DENSE_RANK()` | 1, 1, **2** |

- `LAG` olha a linha anterior; `LEAD`, a seguinte.
- Com `ORDER BY` dentro do `OVER`, `SUM` vira **acumulado**.
- Não se filtra janela no `WHERE`: envolva em CTE ou subconsulta.

**CTE** (`WITH nome AS (...)`) dá nome a uma consulta e melhora a leitura. `WITH RECURSIVE` percorre hierarquias: âncora + `UNION ALL` + parte recursiva.

**Subconsulta**: escalar (um valor), de lista (`IN`), **correlacionada** (usa coluna da consulta de fora e roda, em tese, para cada linha). `EXISTS` só pergunta se há alguma linha.

## sql-ddl-dml | SQL: criação, alteração e permissões
| Grupo | Comandos |
|---|---|
| **DDL** (estrutura) | `CREATE`, `ALTER`, `DROP`, `TRUNCATE` |
| **DML** (dados) | `INSERT`, `UPDATE`, `DELETE`, `MERGE` |
| **DQL** | `SELECT` |
| **DCL** (permissão) | `GRANT`, `REVOKE` |
| **TCL** (transação) | `COMMIT`, `ROLLBACK`, `SAVEPOINT` |

- `DELETE` apaga linhas, aceita `WHERE` e dispara gatilho; `TRUNCATE` (DDL) esvazia a tabela de uma vez, sem `WHERE`, mantendo a estrutura; `DROP` remove a tabela.
- `UPDATE` ou `DELETE` **sem `WHERE`** atinge tudo. `UPDATE` com subconsulta que não acha linha grava **`NULL`**.

**Restrições**: `PRIMARY KEY` (única e não nula, uma por tabela), `UNIQUE` (pode haver várias e aceita `NULL`), `FOREIGN KEY`, `CHECK`, `NOT NULL`, `DEFAULT`.
**Chave estrangeira**: `ON DELETE CASCADE` apaga os filhos; `SET NULL` anula; `RESTRICT`/`NO ACTION` impede.

**View** guarda a **consulta**, não os dados; **view materializada** guarda o resultado e precisa ser atualizada. **Procedimento** executa ações; **função** devolve valor; **gatilho** (*trigger*) dispara com o evento.
`GRANT SELECT ON t TO u WITH GRANT OPTION` deixa repassar a permissão.

## modelagem-relacional | Modelagem relacional e normalização
**Níveis**: conceitual (entidades e relacionamentos, sem tecnologia), lógico (tabelas e chaves), físico (tipos, índices, SGBD).

**Do ER para tabelas**
- **1:N**: a chave do lado 1 vai como estrangeira para o lado **N**.
- **N:N**: vira **tabela associativa**, com a chave formada pelas duas.
- **1:1**: a chave vai para um dos lados, de preferência o de participação total.
- **Atributo multivalorado** vira tabela. **Entidade fraca** depende da forte: a chave dela inclui a da forte.

**Chaves**: superchave (identifica), **candidata** (superchave mínima), primária (a escolhida), estrangeira (aponta para a chave de outra tabela ou da própria, pode ser nula e repetir), substituta (*surrogate*, artificial).
**Integridade**: de entidade (chave primária não nula); **referencial** (o valor da estrangeira existe na outra tabela ou é nulo).

**Normalização**: cada forma exige a anterior
- **1FN**: valores atômicos, sem grupos repetidos.
- **2FN**: nenhum atributo **não chave** depende de **parte** da chave. Só pode falhar com chave composta.
- **3FN**: nenhum atributo não chave depende de **outro não chave** (sem dependência transitiva).
- **FNBC**: todo determinante é chave candidata. **4FN**: sem dependência multivalorada.

Normalizar evita redundância e anomalias de inserção, alteração e exclusão. **Desnormalizar** é aceitar redundância para ler mais rápido.

## transacoes-indices | Transações, índices e planos de execução
**ACID**: **atomicidade** (tudo ou nada), **consistência** (respeita as regras), **isolamento** (uma não atrapalha a outra), **durabilidade** (confirmou, fica).

| Isolamento | Leitura suja | Não repetível | Fantasma |
|---|---|---|---|
| Read uncommitted | pode | pode | pode |
| Read committed | não | pode | pode |
| Repeatable read | não | não | pode |
| Serializable | não | não | não |

**Leitura suja**: ver dado não confirmado. **Não repetível**: a mesma linha muda entre duas leituras. **Fantasma**: aparecem linhas novas.
**Bloqueios**: compartilhado (leitura) convive com compartilhado; exclusivo (escrita) não convive com nada. **Deadlock**: uma espera a outra; o banco cancela uma. **Bloqueio em duas fases**: adquire tudo antes de liberar; garante seriabilidade, mas não evita *deadlock*. **MVCC**: guarda versões, e leitura não trava escrita. **WAL/log**: grava o log antes do dado, para recuperar.

**Índices** aceleram leitura e **atrasam escrita**; ocupam espaço.
- **B-tree**: igualdade, faixa e ordenação. **Hash**: só igualdade. **Bitmap**: poucos valores distintos, comum em DW.
- Índice composto `(a, b)` serve para `a` e para `a` com `b`, **não** só para `b`.
- **Clusterizado** define a ordem física: um por tabela.
- Função na coluna (`WHERE UPPER(nome) = …`) ou `LIKE '%x'` costuma impedir o uso.

**Particionamento** divide a tabela (por faixa, lista ou hash) e permite ler só o necessário. **Plano** (`EXPLAIN`): *seq scan* lê tudo; *index scan* usa índice; junções por *nested loop*, *hash* ou *merge*. Tabela pequena ou filtro que traz quase tudo: ler tudo é melhor.

## nosql | Bancos NoSQL
| Tipo | Guarda | Exemplo |
|---|---|---|
| **Chave-valor** | valor opaco por chave | Redis, DynamoDB |
| **Documento** | JSON ou BSON, estrutura flexível | MongoDB |
| **Família de colunas** | linhas com colunas variáveis | Cassandra, HBase |
| **Grafo** | nós e relações | Neo4j |
| **Séries temporais** | medições no tempo | InfluxDB |

**CAP**: numa falha de rede (partição), o sistema distribuído escolhe entre **consistência** e **disponibilidade**. Não dá para ter as três garantias ao mesmo tempo.
**BASE**: disponibilidade básica, estado flexível, **consistência eventual**. É o contraponto do ACID.

- Escala **horizontal** (mais máquinas) por *sharding*; **replicação** faz cópias.
- "NoSQL" é "não só SQL": vários têm linguagem de consulta, e alguns têm transação ACID (o MongoDB, por exemplo).
- Esquema flexível não é falta de modelagem: modela-se pela **consulta**, muitas vezes repetindo dados.
- **Colunar analítico** (Redshift, ClickHouse, Parquet) guarda por coluna para somar rápido; é diferente de família de colunas.

## modelagem-dimensional | Modelagem dimensional
**Fato**: evento medido, com **medidas** numéricas e chaves das dimensões. **Dimensão**: contexto (quem, quando, onde), com textos e hierarquias.

- **Estrela**: dimensões **desnormalizadas** em volta do fato; menos junções, consulta mais simples.
- **Floco de neve**: dimensões **normalizadas** em mais tabelas; menos redundância, mais junções.
- **Constelação**: vários fatos que compartilham dimensões (**conformadas**).

**Grão** é o que cada linha do fato representa: defina primeiro. Não misture grãos na mesma tabela.

**Medidas**: **aditiva** (soma em tudo: venda), **semiaditiva** (não soma no tempo: saldo, estoque), **não aditiva** (não soma: percentual, preço unitário).
**Fato** pode ser de transação, de retrato periódico (*snapshot*) ou acumulado; **sem fato** (*factless*) só registra a ocorrência.

**Dimensão que muda devagar (SCD)**: tipo 1 **sobrescreve**; tipo 2 cria **nova linha** com vigência e guarda história; tipo 3 cria **coluna** com o valor anterior.
**Degenerada**: número da nota, dentro do fato. **Chave substituta** no DW permite o tipo 2. **OLAP**: *drill down* (detalha), *roll up* (agrega), *slice* (fixa uma dimensão), *dice* (recorta várias), *pivot* (gira).
