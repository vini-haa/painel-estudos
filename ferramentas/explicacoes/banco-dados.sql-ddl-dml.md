### Ideia central

Pergunte primeiro: o comando mexe na **estrutura**, nos **dados** ou na **permissão**? Depois: ele apaga linhas, todas as linhas ou a própria tabela?

### Pegadinhas

#### Cebraspe

- DDL mexe na **estrutura**. DML, nos dados.
- Tabela sai com **DROP TABLE**, não DELETE.
- Gatilho também pode reagir a **DDL**.

#### FGV

- Auditoria automática: **gatilho**, não procedure.
- Gatilho de DELETE: só **OLD** tem dados.
- CHECK só barra o **falso**. NULL passa.

### Regra de bolso

- [Regra] **DDL** mexe na estrutura. **DML** mexe nos dados. **DCL** dá e tira permissão.
- [Regra] `DELETE` apaga linhas. `TRUNCATE` esvazia a tabela. `DROP` a remove.
- [Pegadinha] `DELETE` ou `UPDATE` **sem** `WHERE` atinge todas as linhas.

### Entenda do zero

#### Exemplo {exemplo}

Uma escola guarda duas tabelas. Em `turma`, as turmas 1 (A) e 2 (B). Em `aluno`, três linhas:

| id | nome | nota | id_turma |
|---|---|---|---|
| 1 | Lia | 8 | 1 |
| 2 | Rui | 6 | 1 |
| 3 | Teo | 9 | 2 |

Pense numa planilha dentro de uma pasta. Apagar uma linha é riscar um aluno. Esvaziar é limpar a planilha inteira, com as colunas no lugar. Jogar fora é tirar a planilha da pasta.

#### DDL, DML, DCL: quem mexe em quê {grupos}

O SQL é **declarativo**: você diz o que quer, e o banco decide como fazer. Os comandos se dividem por aquilo em que mexem:

| Grupo | Alvo | Comandos |
|---|---|---|
| **DDL** | estrutura | `CREATE`, `ALTER`, `DROP`, `TRUNCATE` |
| **DML** | dados | `INSERT`, `UPDATE`, `DELETE`, `MERGE` |
| **DQL** | consulta | `SELECT` |
| **DCL** | permissão | `GRANT`, `REVOKE` |
| **TCL** | transação | `COMMIT`, `ROLLBACK`, `SAVEPOINT` |

Uma **transação** é um conjunto de comandos que vale inteiro ou não vale. O `COMMIT` confirma tudo, e o `ROLLBACK` desfaz.

A DDL cria tabelas, visões, procedimentos e chaves. O banco anota isso no catálogo, que guarda os **metadados** (dados sobre a estrutura). Por isso a DDL inclui ou altera metadados.

```sql
CREATE TABLE turma (
  id INT PRIMARY KEY,
  nome VARCHAR(10) NOT NULL
);
```

[Pegadinha] Alguns autores põem o `SELECT` na DML. Veja que divisão a questão usa: se ela cita a DQL, o `SELECT` é DQL.

#### Apagar: três níveis {apagar}

```sql
DELETE FROM aluno
WHERE id = 3;
```

Esse `DELETE` tira só Teo. Sobram Lia e Rui. O `DELETE` é DML e aceita `WHERE`.

```sql
DELETE FROM aluno;
```

Sem `WHERE`, a mesma instrução apaga as três linhas. A tabela continua existindo.

```sql
TRUNCATE TABLE aluno;
```

O `TRUNCATE` é DDL. Esvazia a tabela de uma vez, **sem** `WHERE`, e mantém a estrutura.

```sql
DROP TABLE aluno;
```

O `DROP` remove a tabela inteira: dados, colunas, índices e gatilhos (rotinas automáticas) dela.

[Pegadinha] `DELETE TABLE` não existe. Tirar a tabela é `DROP TABLE`.

#### Alterar a tabela {alterar}

Mudar a estrutura é com `ALTER TABLE`, que é DDL. Para acrescentar uma coluna:

```sql
ALTER TABLE aluno
  ADD email VARCHAR(50);
```

As três linhas ganham `email` vazio (`NULL`). A palavra `COLUMN` depois de `ADD` é opcional no PostgreSQL e no MySQL. SQL Server e Oracle não usam essa palavra. `MODIFY` não é comando: aparece só dentro do `ALTER TABLE`, em alguns bancos.

Se a coluna for obrigatória, dê um valor padrão:

```sql
ALTER TABLE aluno
  ADD situacao VARCHAR(10)
  DEFAULT 'ativo' NOT NULL;
```

Lia, Rui e Teo recebem `'ativo'`: o `DEFAULT` dá o valor das linhas que já existem.

#### Chaves e restrições {chaves}

Uma **restrição** é uma regra que o banco vigia em cada gravação.

| Restrição | O que garante |
|---|---|
| `PRIMARY KEY` | valor único e não nulo; só uma por tabela |
| `UNIQUE` | valor único; várias por tabela; aceita `NULL` na maioria dos bancos |
| `FOREIGN KEY` | aponta para a chave de outra tabela |
| `CHECK` | uma condição sobre a coluna |
| `NOT NULL` | proíbe vazio |
| `DEFAULT` | valor usado quando a coluna é omitida |

A chave primária pode ter várias colunas, mas continua sendo uma só.

[Regra] O `CHECK` só recusa a linha quando a condição é **falsa**. Com `CHECK (nota >= 0)`, a nota -1 é recusada. A nota `NULL` dá "não sei", e a linha entra.

[Regra] No `INSERT` que **omite** a coluna, vale o `DEFAULT`. Se você escreve `NULL`, grava `NULL`.

A chave estrangeira impede a linha órfã. Em `aluno`, `id_turma` aponta para `turma(id)`. E se a turma 1, de Lia e Rui, for apagada? Depende da opção `ON DELETE`:

- `CASCADE`: apaga Lia e Rui também.
- `SET NULL`: mantém os dois, com `id_turma` nulo.
- `RESTRICT` ou `NO ACTION`: impede a exclusão da turma.

#### Permissões {permissao}

`GRANT` e `REVOKE` são **DCL**, e não DML.

```sql
GRANT SELECT ON aluno
  TO maria;
```

Maria passa a consultar `aluno`. Para tirar:

```sql
REVOKE SELECT ON aluno
  FROM maria;
```

Com `WITH GRANT OPTION` no fim do `GRANT`, Maria também pode repassar essa permissão a outras pessoas.

#### Gatilhos e rotinas {gatilhos}

**Gatilho** (*trigger*) é um trecho de código que dispara sozinho quando um evento acontece. Um uso comum é a auditoria: cada mudança grava usuário, data e operação em outra tabela.

Dentro dele, na maioria dos bancos, duas variáveis mostram a linha:

- `OLD`: a linha antes da mudança. Existe no `UPDATE` e no `DELETE`.
- `NEW`: a linha depois. Existe no `INSERT` e no `UPDATE`.

Num gatilho de `DELETE`, só o `OLD` tem dados: a linha que vai sair. No SQL Server, o papel de `OLD` e `NEW` é das tabelas `deleted` e `inserted`.

[Pegadinha] O gatilho não é só de DML. Vários bancos têm gatilho de DDL (`CREATE`, `ALTER`, `DROP`).

**Procedimento** executa ações. **Função** devolve um valor. Os dois só rodam quando alguém os **chama**.

#### Visões e tabelas temporárias {visoes}

A **visão** guarda uma consulta, não os dados. Criar é DDL:

```sql
CREATE VIEW v_aprovado AS
SELECT * FROM aluno
WHERE nota >= 7;
```

Ao consultar `v_aprovado`, o banco refaz a consulta e mostra Lia e Teo. A visão **materializada** guarda o resultado e precisa ser atualizada.

No Oracle, a tabela temporária global tem estrutura permanente. Os dados são **privados da sessão**, a conexão de quem os inseriu, e nunca passam do fim dela.

Com `ON COMMIT DELETE ROWS`, que é o padrão, eles somem já no `COMMIT`. Com `ON COMMIT PRESERVE ROWS`, ficam até a sessão terminar.

### Comparativo rápido

| | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| Grupo | DML | DDL | DDL |
| Aceita WHERE | sim | não | não |
| A tabela depois | fica | fica, vazia | some |

| | PRIMARY KEY | UNIQUE |
|---|---|---|
| Por tabela | uma | várias |
| Aceita NULL | não | sim, na maioria |

### Teste-se

?> Qual comando esvazia `aluno`, mantém as colunas e não aceita `WHERE`? :: `TRUNCATE TABLE aluno`. O `DROP` também não aceita `WHERE`, mas remove a tabela.
?> A turma 1 é apagada, e a chave estrangeira tem `ON DELETE SET NULL`. O que acontece com Lia e Rui? :: Continuam na tabela, com `id_turma` nulo. Só o `CASCADE` os apagaria.
?> A tabela tem `CHECK (nota >= 0)`. Entra um aluno com nota `NULL`? :: Entra. O `CHECK` só recusa quando a condição é falsa, e com `NULL` ela é desconhecida.
