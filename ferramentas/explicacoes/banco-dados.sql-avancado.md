### Ideia central

Pergunte: quantas linhas saem, e quando cada parte é calculada? A janela mantém as linhas. O `GROUP BY` as junta.

### Pegadinhas

#### Cebraspe

- `EXISTS` **não** duplica linhas. O JOIN **pode**.

#### FGV

- O maior é quem **não tem** outro maior.
- **Todos**: NOT EXISTS dentro de NOT EXISTS.
- Subconsulta sem linha vira **NULL**.

### Regra de bolso

- [Regra] Janela calcula e **mantém** as linhas. `RANK` pula após empate (1, 1, 3). `DENSE_RANK` não pula (1, 1, 2).
- [Regra] Não se filtra a janela no `WHERE`: envolva em CTE ou subconsulta.
- [Regra] A CTE vive só na instrução em que foi escrita.

### Entenda do zero

#### Exemplo {exemplo}

A tabela `func` aparece em todos os exemplos. O salário está em mil reais, e Ana não tem chefe.

| nome | depto | salario | chefe |
|---|---|---|---|
| Ana | TI | 10 | NULL |
| Bia | TI | 10 | Ana |
| Caio | TI | 7 | Bia |
| Davi | RH | 8 | Ana |
| Eva | RH | 6 | Davi |

O `GROUP BY` é uma ata por departamento: uma linha por grupo. A janela deixa cada pessoa no lugar e põe o dado do grupo ao lado.

#### Janela: calcular sem juntar {janela}

A **função de janela** calcula sobre um grupo e devolve uma linha por linha de entrada. O `PARTITION BY` define o grupo.

```sql
SELECT nome, depto,
  AVG(salario) OVER
    (PARTITION BY depto) AS m
FROM func;
```

Saem cinco linhas: média 9 no TI e 7 no RH. Com `GROUP BY depto`, sairiam duas.

Com `ORDER BY` dentro do `OVER`, a soma vira **acumulada**:

```sql
SELECT nome, depto,
  SUM(salario) OVER
    (PARTITION BY depto
     ORDER BY nome) AS acum
FROM func;
```

No TI, a soma vai 10, 20 e 27. Se duas linhas empatam na ordem, as duas mostram o mesmo total.

`LAG(salario)` traz o valor da linha anterior. `LEAD`, o da seguinte. No TI por nome, `salario - LAG(salario)` dá NULL, 0 e -3.

[Regra] A janela é calculada **depois** do `WHERE`. Não dá para filtrá-la ali.

#### Ranking e empate {ranking}

As três funções numeram as linhas pela ordem do `OVER`:

```sql
OVER (PARTITION BY depto
      ORDER BY salario DESC)
```

No TI, Ana e Bia empatam com 10. Caio tem 7:

| nome | ROW_NUMBER | RANK | DENSE_RANK |
|---|---|---|---|
| Ana | 1 | 1 | 1 |
| Bia | 2 | 1 | 1 |
| Caio | 3 | 3 | 2 |

`ROW_NUMBER` numera sem repetir. No empate, qualquer uma pode ficar na frente: Bia poderia ser a 1. Para decidir, ponha outra coluna no `ORDER BY`.

Para pegar o maior de cada depto, com os empatados, filtre a janela por fora:

```sql
WITH r AS (
  SELECT nome, depto,
    RANK() OVER (
      PARTITION BY depto
      ORDER BY salario DESC
    ) AS pos
  FROM func)
SELECT nome, depto
FROM r
WHERE pos = 1;
```

Saem Ana, Bia e Davi. Com `ROW_NUMBER`, só uma do TI.

#### CTE: dar nome a uma consulta {cte}

A **CTE** (`WITH nome AS (...)`) dá nome a um resultado para usar logo abaixo. Quem ganha acima da média do depto:

```sql
WITH m AS (
  SELECT depto,
    AVG(salario) AS med
  FROM func
  GROUP BY depto)
SELECT f.nome
FROM func f
JOIN m ON m.depto = f.depto
WHERE f.salario > m.med;
```

Saem Ana, Bia e Davi. Acabou a instrução, a CTE some: outra consulta que cite `m` dá erro.

A CTE **recursiva** percorre hierarquias. A âncora acha o topo. A parte recursiva, ligada por `UNION ALL` (em alguns bancos, também `UNION`), repete sobre a rodada anterior até não achar nada:

```sql
WITH RECURSIVE arv AS (
  SELECT nome, 1 AS nivel
  FROM func
  WHERE chefe IS NULL
  UNION ALL
  SELECT f.nome, a.nivel + 1
  FROM func f
  JOIN arv a
    ON f.chefe = a.nome)
SELECT * FROM arv;
```

Ana fica no nível 1, Bia e Davi no 2, Caio e Eva no 3. SQL Server e Oracle escrevem só `WITH`, sem `RECURSIVE`.

#### Subconsulta: um SELECT dentro de outro {subconsulta}

A **escalar** devolve um valor: `salario > (SELECT AVG(salario) FROM func)`. Com média 8,2, passam Ana e Bia.

A **correlacionada** usa uma coluna da consulta de fora e, em tese, roda uma vez por linha. Aqui, o salário do chefe de cada pessoa:

```sql
SELECT nome,
  (SELECT x.salario
   FROM func x
   WHERE x.nome = f.chefe
  ) AS sal_chefe
FROM func f;
```

Saem cinco linhas, pois a subconsulta só calcula. Ana não tem chefe, então ela não acha linha e devolve **NULL**.

[Pegadinha] Num `UPDATE` com `SET coluna = (subconsulta)` sem `WHERE`, quem não acha linha **recebe NULL**. O valor antigo se perde.

#### EXISTS: há alguma linha? {existe}

O `EXISTS` só pergunta se a subconsulta devolve algo. Quem chefia alguém:

```sql
SELECT nome FROM func f
WHERE EXISTS (
  SELECT 1 FROM func s
  WHERE s.chefe = f.nome);
```

Saem Ana, Bia e Davi. Ana tem dois subordinados e aparece uma vez. Um JOIN a repetiria.

O maior de cada depto, sem janela, é quem **não tem** colega maior:

```sql
SELECT nome FROM func f
WHERE NOT EXISTS (
  SELECT 1 FROM func x
  WHERE x.depto = f.depto
    AND x.salario > f.salario);
```

Saem Ana, Bia e Davi. Trocando para `EXISTS`, saem Caio e Eva: todos, menos os maiores de cada depto.

Sem janela, a posição é 1 mais o número de colegas com salário maior. Contar os colegas com salário maior **ou igual** também dá a posição, porque a própria linha entra, mas só quando não há empate. `SUM(1)` conta linhas, como `COUNT(*)`.

[Pegadinha] Se a subconsulta olha a mesma tabela e compara com `=`, cada linha acha a si mesma. Sem nulos, o `EXISTS` vale para todas, e um `DELETE` com ele apaga a tabela inteira.

`EXISTS (...) AND EXISTS (...)` exige os dois lados. Um `OR` dentro de um só `EXISTS` aceita qualquer um deles.

`NOT EXISTS (...) OR NOT EXISTS (...)` pega quem falta em **pelo menos um** lado. Com os papéis de chefiar e ter chefe, saem Ana, Caio e Eva. Bia e Davi têm os dois.

#### Todos e o que falta {todos}

Duas tabelas pequenas entram. `proj` tem P1 e P2. `aloc` liga pessoa a projeto: Ana em P1 e P2, Bia em P1, Davi em P1 e P2, Eva em P2. Caio não tem linha.

Quem falta? Gere **todos** os pares e tire os que existem:

```sql
SELECT f.nome, p.cod
FROM func f CROSS JOIN proj p
WHERE NOT EXISTS (
  SELECT 1 FROM aloc a
  WHERE a.nome = f.nome
    AND a.cod = p.cod);
```

Saem Bia com P2, Caio com P1 e P2, e Eva com P1. Partir só de `aloc` nunca acha o que falta.

Quem está em **todos** os projetos é quem não tem par faltando. É a divisão relacional:

```sql
SELECT f.nome FROM func f
WHERE NOT EXISTS (
  SELECT 1 FROM proj p
  WHERE NOT EXISTS (
    SELECT 1 FROM aloc a
    WHERE a.nome = f.nome
      AND a.cod = p.cod));
```

Saem Ana e Davi.

O `EXCEPT` (`MINUS`, no Oracle) faz o mesmo de outro jeito. `A EXCEPT B` devolve o que está em A e não está em B:

```sql
SELECT f.nome FROM func f
WHERE NOT EXISTS (
  SELECT cod FROM proj
  EXCEPT
  SELECT cod FROM aloc a
  WHERE a.nome = f.nome);
```

São todos os projetos, menos os da pessoa. Se não sobra nenhum, ela está em todos: Ana e Davi de novo.

[Pegadinha] Contar linhas com `COUNT(*) = (SELECT COUNT(*) FROM proj)` erra se a mesma pessoa repetir um projeto.

### Comparativo rápido

| | GROUP BY | Janela |
|---|---|---|
| Linhas que saem | uma por grupo | todas |
| Dado da linha | perde | mantém |
| Filtro do cálculo | `HAVING` | por fora, em CTE |

| | EXISTS | JOIN |
|---|---|---|
| Duplica linhas | **não** | sim, se houver várias |
| Traz colunas da outra tabela | não | sim |

### Teste-se

?> `SUM(salario) OVER (PARTITION BY depto)` devolve quantas linhas, e que valor para Eva? :: Cinco linhas, e Eva traz 14, a soma do RH (8 + 6). Sem `ORDER BY` no `OVER`, a soma não é acumulada.
?> Queremos o maior de cada depto, com os empates. `ROW_NUMBER` serve? :: Não. Ele dá uma posição só a cada pessoa e mostraria apenas Ana ou Bia no TI. `RANK` dá 1 às duas.
?> O `NOT EXISTS` traz `x.depto = f.depto AND x.salario < f.salario`. Quem sai? :: Caio e Eva, os menores do depto. Ninguém do mesmo depto ganha menos que eles.
