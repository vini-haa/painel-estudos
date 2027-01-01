### Ideia central

Pergunte: a questão pede **negação** ou **equivalência**? O se-então só é falso em um caso: primeira parte V e segunda F.

### Pegadinhas

#### FGV

- A contrapositiva equivale. Recíproca **não**.
- A negação de "todo" é **algum não**.
- Negar e/ou vira o **outro** conectivo.

### Regra de bolso

- [Regra] "Se P, então Q" equivale a "se não Q, então não P" e a "não P ou Q".
- [Regra] A negação de "se P, então Q" é "P e não Q". É o único caso em que ele é falso.
- [Regra] Negar **e** dá **ou**, e negar **ou** dá **e**, sempre negando cada parte.

### Entenda do zero

#### Exemplo {exemplo}

Lia promete: "Se eu estudo, então passo na prova." Chame de **P** a frase "Lia estuda" e de **Q** a frase "Lia passa". Este par guia o resto.

Pense numa promessa. Ela só é **quebrada** em um caso: Lia estuda e não passa. Se Lia não estuda, a promessa nada disse, e ninguém pode chamá-la de mentirosa.

#### Conectivos e tabelas-verdade {conectivos}

**Proposição** é uma frase declarativa que é verdadeira (V) ou falsa (F). Pergunta, ordem e exclamação não são. Frase aberta, como "ele é fiscal", também não.

Os **conectivos** juntam proposições. Veja o valor de cada um, linha por linha:

| P Q | e | ou | se | sse |
|---|---|---|---|---|
| V V | V | V | V | V |
| V F | F | V | F | F |
| F V | F | V | V | F |
| F F | F | F | V | V |

As colunas **se** e **sse** são "se P, então Q" e "P se e somente se Q".

[Regra] O **e** só é V quando as duas são V. O **ou** só é F quando as duas são F. O **sse** é V quando as duas têm o **mesmo** valor.

Na tradução, "pelo menos um" vira **ou**, "ambos" e "mas" viram **e**, e "nem P nem Q" vira "não P e não Q". Em "pelo menos um sensor detecta e a manutenção está desligada", agrupe: (P ou Q) e não R.

#### O se-então {condicional}

Quatro casos para Lia:

- Estuda e passa: a promessa vale, **V**.
- Estuda e não passa: a promessa quebra, **F**.
- Não estuda e passa: **V**.
- Não estuda e não passa: **V**.

[Regra] Duas frases têm o mesmo valor nas quatro linhas: a **contrapositiva**, "se Lia não passa, então não estudou", e a frase "Lia não estuda ou passa".

[Pegadinha] A **recíproca**, "se Lia passa, então estudou", e a **inversa**, "se Lia não estuda, então não passa", **não** equivalem. Se Lia passa sem estudar, a promessa segue V, mas a recíproca vira F.

"P é suficiente para Q" e "Q é necessário para P" dizem "se P, então Q". "P somente se Q" e "Q, se P" também. A condição **suficiente** é a parte do "se", e a **necessária** é a parte do "então".

Se a frase passa a ser dita em outro dia, acerte antes as palavras de tempo: o "ontem" dito na terça é o "anteontem" dito na quarta.

#### Como negar {negacao}

Negar é escrever uma frase que seja F quando a original é V, e V quando ela é F. Com Lia:

- "Lia estuda **e** passa" vira "Lia não estuda **ou** não passa".
- "Lia estuda **ou** trabalha" vira "Lia não estuda **e** não trabalha", isto é, "nem estuda nem trabalha".
- "Se Lia estuda, então passa" vira "Lia estuda **e não** passa".
- "Lia estuda se e somente se passa" vira "ou Lia estuda, ou passa", só um dos dois.

[Regra] Com números, a negação de "maior que 6" é "menor **ou igual** a 6", porque o 6 não é maior que 6. Em contagem inteira, a negação de "no máximo 3" é "pelo menos 4".

#### Todo, algum e nenhum {quantificadores}

Tome a turma de Lia, com ao menos um aluno. As três negações são:

- "Todo aluno estuda" vira "**algum** aluno **não** estuda".
- "Algum aluno estuda" vira "**nenhum** aluno estuda".
- "Nenhum aluno estuda" vira "**algum** aluno estuda".

"Algum" quer dizer "pelo menos um", e "nem todo" quer dizer "algum não".

Ditado esconde um "todo". "Quem canta seus males espanta" é "todo aquele que canta espanta seus males". A negação é "alguém canta e **não** espanta seus males".

[Pegadinha] "Todo" e "nenhum" são extremos opostos, e podem ser **ambos falsos**: basta metade da turma estudar. Por isso um não é a negação do outro.

Com dois predicados, nega-se como no "e": "todo aluno estuda e trabalha" vira "algum aluno não estuda ou não trabalha".

Num se-então, a contrapositiva **troca** as partes de lugar e nega as duas. "Se todos gostam, então algum ganha" vira "se nenhum ganha, então algum não gosta".

#### Achar os valores {valores}

Muitas questões dão uma frase como V ou F e pedem o que se conclui. Só vale a conclusão que se mantém em **todos** os casos possíveis.

- **Se-então falso**: P é V e Q é F. Em "se Lia estuda, então Lia passa ou Ana viaja" falsa, Lia estuda e o **ou** é F. Logo Lia não passa e Ana não viaja.
- **Ou falso**: as duas partes são F.
- **E falso**: só garante que pelo menos uma é F. Em "Rui sai e Eva fica" falsa há três casos. "Se Rui sai, Eva não fica" vale nos três.
- **Frase verdadeira**: teste cada hipótese e descarte a que dá contradição. Em "se Rui sai ou Eva fica, então Eva não fica", supor que Eva fica dá consequente F com antecedente V. Logo Eva não fica, e Rui fica indeterminado.

Com várias frases, comece pela que fixa mais valores.

#### Premissas e conclusão {argumentos}

Um argumento é **válido** quando, se as premissas forem V, a conclusão tem de ser V. Não importa se as premissas são reais.

**Cadeia**: "se chove, a rua molha" e "se a rua molha, o carro suja" dão "se o carro não suja, então não choveu". A contrapositiva de cada elo entra na conta.

O "todo" também entra na cadeia, porque "todo A é B" é "se é A, então é B". Com "todo novato faz o curso" e "quem faz o curso recebe crachá", quem não tem crachá não é novato.

[Pegadinha] Se a rua **não** molhou, não choveu. Se a rua molhou, **nada** se conclui: pode ter sido um caminhão-pipa.

**Todo e nenhum**: "todo A é C" e "todo B é C" não ligam A a B, pois os dois só ficam dentro de C. Já "todo A é C" e "nenhum B é C" dão "nenhum A é B".

Na dúvida, procure um caso com premissas V e conclusão F. Se existir, o argumento é inválido.

**Condicional e inversa juntas**: "se Lia estuda, passa" e "se Lia não estuda, não passa" formam um "se e somente se". Então "Lia estuda e não passa" nunca ocorre. Se um terceiro dado diz "se Rui vem, então Lia estuda e não passa", Rui não vem.

### Comparativo rápido

Partindo de "Se Lia estuda, então passa":

| Frase | Equivale? |
|---|---|
| Se não passa, não estuda | **sim** |
| Não estuda ou passa | **sim** |
| Se passa, estuda | não |
| Se não estuda, não passa | não |

| Frase | Negação | Equivalente |
|---|---|---|
| Se P, Q | P e não Q | Se não Q, não P |
| P ou Q | não P e não Q | Se não P, Q |
| Todo A é B | Algum A não é B | Nenhum A é não B |

### Teste-se

?> "Se a luz acende, o alarme toca" é V e o alarme não tocou. O que se conclui sobre a luz? :: Ela não acendeu. Negar o consequente nega o antecedente, pela contrapositiva.
?> Qual é a negação de "toda sala tem projetor e quadro"? :: "Alguma sala não tem projetor ou não tem quadro." O todo vira algum não, e o **e** vira **ou**.
?> "Se Rui corre, então Rui emagrece ou dorme bem" é F. Rui corre? :: Sim. O se-então só é F com antecedente V e consequente F, e Rui também não emagrece nem dorme bem.
