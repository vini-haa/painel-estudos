# Decisão e gestão pública

## decisao-analitica | Decisão sob incerteza, otimização e simulação
**Análise descritiva** (o que houve), **diagnóstica** (por quê), **preditiva** (o que deve ocorrer), **prescritiva** (o que fazer).

**Estruturar o problema**: objetivo, alternativas, critérios, restrições, premissas e incertezas. Decompor em partes que não se repetem e, juntas, cobrem tudo.

**Certeza**: resultado conhecido. **Risco**: probabilidades conhecidas. **Incerteza**: sem probabilidades.

**Sob risco**: valor esperado $VE=\sum p_i v_i$. Quem é avesso ao risco aceita **menos** que o VE para ter certeza. **Valor da informação perfeita**: VE com a informação menos o melhor VE sem ela; é o teto do que vale pagar por um estudo.

**Sob incerteza**, com estes ganhos:

| | Cenário bom | Cenário ruim |
|---|---|---|
| A | 100 | −20 |
| B | 40 | 30 |

- **Maximin** (pessimista): o maior dos piores, **B**. **Maximax** (otimista): o maior dos melhores, **A**.
- **Laplace** (médias com pesos iguais): A dá 40, B dá 35, **A**.
- **Savage** (menor arrependimento máximo): A perde até 50, B perde até 60, **A**.
- **Hurwicz**: pondera o melhor e o pior por um grau de otimismo.

**Programação linear**: objetivo e restrições **lineares**. O ótimo, se existe, está em um **vértice** da região viável. **Preço-sombra**: quanto o objetivo melhora com mais uma unidade do recurso; é **zero** se sobra recurso. Na **inteira**, arredondar a solução contínua não garante o ótimo.
**Simulação de Monte Carlo**: sorteia as entradas muitas vezes e observa a distribuição da saída. Mostra o risco; sozinha, **não otimiza**.
**Sensibilidade** muda uma premissa por vez; **cenários** mudam várias juntas, com história coerente.
**Multicritério**: **AHP** compara em pares e testa a coerência (razão até 0,10); **TOPSIS** busca o mais perto do ideal e longe do pior; **ELECTRE** e **PROMETHEE** usam superação.
**Árvore de decisão**: quadrado é escolha, círculo é acaso; resolve-se de trás para a frente.

## politicas-publicas | Políticas públicas, indicadores e valor público
**Ciclo**: agenda, formulação, decisão, implementação, monitoramento e avaliação. Na prática as fases se misturam.
- **Agenda** (Kingdon): problema, solução e política se encontram em uma **janela de oportunidade**.
- **Implementação** de cima para baixo segue o plano; de baixo para cima parte de quem executa. **Burocracia de nível de rua** (Lipsky): quem atende o público tem poder de decisão na ponta.

**Modelo lógico**: insumos, atividades, **produtos**, **resultados**, **impacto**. Produto é a entrega (vacina aplicada); resultado é a mudança (menos casos).

| | Pergunta | Exemplo |
|---|---|---|
| **Eficiência** | usou bem os recursos? | custo por vacina |
| **Eficácia** | atingiu a meta? | 95% vacinados |
| **Efetividade** | mudou a realidade? | a doença caiu |
| **Economicidade** | pagou o menor custo com qualidade? | preço da compra |

**Monitorar** é contínuo. **Avaliar** julga em um momento: **ex ante** (antes), de processo, de resultado, **de impacto** (com contrafactual). **Custo-benefício** põe tudo em dinheiro; **custo-efetividade** mede custo por resultado.
**Bom indicador**: válido (mede o que diz), confiável, sensível, simples, disponível a tempo e comparável. Quando a medida vira meta, as pessoas mudam o comportamento para bater o número (lei de Goodhart).

**Valor público** (Moore): **valor** para a sociedade, **legitimidade e apoio**, **capacidade** de operar. Os três precisam se sustentar.
**Governança pública** (Decreto 9.203/2017): mecanismos de **liderança, estratégia e controle**. Princípios: capacidade de resposta, integridade, confiabilidade, melhoria regulatória, prestação de contas e responsabilidade, transparência.
**Governo digital** (Lei 14.129/2021): serviço digital e simples, dados reaproveitados entre órgãos, **não pedir** ao cidadão o que o governo já tem.
**Planejamento e orçamento**: **PPA** (4 anos), **LDO** (metas e prioridades que orientam a LOA do ano seguinte), **LOA** (orçamento do ano).
**Gestão de riscos**: identificar, analisar (probabilidade e impacto), tratar, monitorar. **Três linhas**: quem executa, quem orienta e supervisiona, auditoria interna.

## projetos-processos | Projetos, processos e planejamento
**Projeto** é temporário e entrega algo único. **Processo** é contínuo e repetitivo. **Programa** reúne projetos ligados; **portfólio** reúne tudo o que a organização decide fazer pela estratégia.

**PMBOK**: grupos de processos: iniciação, planejamento, execução, monitoramento e controle, encerramento. **Termo de abertura** autoriza; **EAP** (WBS) divide o **escopo** em entregas; **caminho crítico** é a sequência mais longa: atraso nele atrasa tudo, folga zero. Restrições: escopo, prazo, custo, qualidade. A 7ª edição passou a **princípios** e domínios de desempenho.
**Valor agregado** (VA; CR = custo real; VP = valor planejado): variação de custo é $VA-CR$ e de prazo é $VA-VP$; negativo é custo acima ou atraso. $IDC=\frac{VA}{CR}$ e $IDP=\frac{VA}{VP}$: abaixo de 1 é ruim.

**Ágil**: **Scrum** tem papéis (*Product Owner*, *Scrum Master*, *Developers*), eventos (*sprint* de até 1 mês, planejamento, diária de 15 min, revisão, retrospectiva) e artefatos (*backlog* do produto, da *sprint*, incremento). O PO ordena o *backlog*. **Kanban**: quadro, fluxo puxado e **limite de trabalho em andamento**; não exige *sprint*.

**Processos (BPM)**: modela o **atual** (*as is*), redesenha o **futuro** (*to be*), implanta e mede. **BPMN**: evento é círculo, atividade é retângulo, decisão (*gateway*) é losango; raia mostra o responsável.

**Planejamento**: **estratégico** (longo prazo, organização toda), **tático** (área), **operacional** (tarefa). **SWOT**: forças e fraquezas são **internas**; oportunidades e ameaças, **externas**. **BSC**: financeira, clientes, processos internos, aprendizado e crescimento. **OKR**: objetivo e resultados-chave. **PDCA**: planejar, fazer, checar, agir.
**ITIL**: gestão de serviços de TI. **Incidente** é a interrupção (restaurar logo); **problema** é a causa.
