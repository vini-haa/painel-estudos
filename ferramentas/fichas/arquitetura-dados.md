# Arquitetura e engenharia de dados

## dw-datamart | Data warehouse, data mart, OLTP e OLAP
**Data warehouse** (Inmon): orientado a **assunto**, **integrado**, **não volátil** (só carrega e lê, não apaga) e **variável no tempo** (guarda histórico datado). Serve para analisar, não para operar.

| | OLTP | OLAP |
|---|---|---|
| Uso | operação do dia | análise e decisão |
| Operações | muitas, curtas, com escrita | poucas, longas, leitura |
| Modelo | normalizado | dimensional |
| Dados | atuais | históricos |

**Data mart**: recorte do DW para uma área. **Inmon** (de cima para baixo): primeiro o DW normalizado, depois os *marts*. **Kimball** (de baixo para cima): *marts* dimensionais ligados por dimensões **conformadas**.
**ODS**: dados integrados recentes, para uso operacional. **Staging**: área de passagem.
**MOLAP** guarda em cubo (rápido), **ROLAP** consulta tabelas (escala), **HOLAP** mistura.

## lake-mesh | Data lake, lakehouse e data mesh
- **Data lake**: guarda dado **bruto**, de qualquer formato, barato. **Esquema na leitura** (*schema-on-read*). Sem catálogo e governança vira *data swamp*.
- **Data warehouse**: dado tratado e estruturado. **Esquema na escrita** (*schema-on-write*).
- **Lakehouse**: armazenamento de lake com recursos de DW: transação **ACID**, controle de esquema, versões. Exemplos: Delta Lake, Iceberg, Hudi.
- **Camadas**: bronze (bruto), prata (limpo), ouro (pronto para o negócio).

**Data mesh** não é tecnologia, é **organização**. Quatro princípios: dono é o **domínio** de negócio; **dado como produto**; **plataforma de autosserviço**; **governança federada** e automatizada. É o contrário de um time central que cuida de tudo.
**Data fabric**: camada de integração com metadados ativos e automação sobre fontes diversas.

## big-data | Big Data, Hadoop e Spark
**Vs**: volume, velocidade, variedade; depois veracidade e valor.

**Hadoop**: **HDFS** guarda (blocos de 128 MB, 3 cópias; *NameNode* guarda metadados, *DataNode* guarda blocos; muitos arquivos pequenos sobrecarregam o *NameNode*; o *Secondary NameNode* não é backup dele), **YARN** distribui recursos, **MapReduce** processa em disco (*map*, *shuffle*, *reduce*). **Hive**: SQL sobre o Hadoop. **HBase**: família de colunas sobre o HDFS. **Sqoop**: troca dados entre relacional e Hadoop. **Flume**: logs.

**Spark**: processa **em memória**, bem mais rápido que MapReduce em tarefas repetidas.
- **RDD**: coleção distribuída, **imutável**, refeita pela linhagem se um nó cai. **DataFrame**: com esquema e otimizador (Catalyst); prefira.
- **Avaliação preguiçosa**: *transformação* (`map`, `filter`, `groupBy`) só monta o plano; *ação* (`count`, `collect`, `write`) executa.
- **Transformação estreita** não move dados; **larga** (`groupBy`, `join`) causa **shuffle**, que é o gargalo.
- `reduceByKey` agrega antes do *shuffle* e é melhor que `groupByKey`. `cache()` guarda o que será reutilizado. `broadcast` manda a tabela pequena para todos os nós.
- *Driver* coordena; *executors* executam. **Structured Streaming** trata fluxo em microlotes.

## integracao-etl | ETL, ELT, CDC e orquestração (Airflow)
**ETL**: transforma **antes** de carregar. **ELT**: carrega bruto e transforma **dentro** do destino, comum em nuvem.

**Carga**: completa ou **incremental**. **CDC** (captura de alterações) envia só o que mudou; pela leitura do **log** do banco pesa menos na origem que por gatilho ou data de atualização, e pega exclusões.
**Upsert/MERGE**: atualiza se existe, insere se não.
**Idempotência**: rodar duas vezes dá o mesmo resultado. É o que permite repetir uma tarefa que falhou.

**Airflow**: descreve o fluxo como **DAG** (grafo dirigido **sem ciclos**), em Python. **Operator** define a tarefa; **sensor** espera algo; **scheduler** agenda; **executor** roda. *Backfill* processa datas passadas. O Airflow **orquestra**; quem processa é o Spark, o banco etc.

**Observabilidade**: *logs*, métricas e rastreamento. Vigie volume, atraso, esquema e qualidade.
**Formatos**: **Parquet** e ORC são colunares, comprimidos, bons para análise; **Avro** é por linha, com esquema, bom para troca; CSV e JSON são texto.

## streaming | Mensageria e streaming (Kafka)
**Fila**: cada mensagem vai para **um** consumidor. **Publicar e assinar** (*pub/sub*): a mensagem vai para um **tópico** e todos os assinantes recebem. Vantagem das duas: quem produz não depende de quem consome.

**Kafka** é um registro (*log*) distribuído em que só se acrescenta.
- O **produtor** grava em um **tópico**, dividido em **partições**. **Broker** é o servidor; vários formam o *cluster*.
- A **ordem** só é garantida **dentro da partição**. Mesma **chave**, mesma partição.
- O **consumidor** lê no seu ritmo e guarda a posição (**offset**). Ler **não apaga**: a mensagem fica pelo tempo de **retenção** e pode ser relida.
- **Grupo de consumidores**: cada partição é lida por **um** membro do grupo. Com mais consumidores que partições, alguém fica parado. Grupos diferentes recebem tudo.
- **Réplicas**: uma é líder, as outras seguem. O ZooKeeper coordenava; as versões novas usam **KRaft**.
- **Connect** liga bancos e arquivos; **Streams** processa; *Schema Registry* controla o formato.

**Garantia de entrega**: *no máximo uma vez* (pode perder), *pelo menos uma vez* (pode duplicar: trate com **idempotência**), *exatamente uma vez* (mais cara).

**Lote** processa um conjunto fechado, com mais atraso. **Fluxo** processa evento a evento ou em microlotes.
- **Janelas**: fixa (*tumbling*, sem sobreposição), deslizante (*sliding*, com sobreposição), por sessão (fecha após um tempo sem eventos). **Tempo do evento** é quando ocorreu; **do processamento**, quando chegou. *Watermark* diz até quando esperar os atrasados.
- **Lambda**: camada de lote mais camada rápida (código em dobro). **Kappa**: só fluxo; para refazer, relê o *log*.

**RabbitMQ** é fila com roteamento e apaga depois da confirmação; **Kafka** guarda e deixa reler. **Backpressure**: aviso para o produtor reduzir o ritmo.

## nuvem | Computação em nuvem
**Características** (NIST): autosserviço, acesso pela rede, recursos compartilhados, **elasticidade** e serviço medido.

| Modelo | Você cuida de | Exemplo |
|---|---|---|
| **IaaS** | sistema, dados, aplicação | máquina virtual |
| **PaaS** | dados e aplicação | plataforma de deploy, banco gerenciado |
| **SaaS** | uso e dados | e-mail, Power BI |
| **FaaS** (*serverless*) | só a função | Lambda |

**Implantação**: pública, privada, **híbrida** (combina as duas), comunitária. **Multicloud**: mais de um provedor.
**Responsabilidade compartilhada**: o provedor cuida da segurança **da** nuvem; o cliente, da segurança **na** nuvem (dados, acessos, configuração).

**Escalar na vertical** é máquina maior; **na horizontal**, mais máquinas. **Elasticidade** ajusta sozinho, para mais e para menos. **Alta disponibilidade**: zonas diferentes; **recuperação de desastre**: regiões diferentes (**RPO**: quanto dado posso perder; **RTO**: em quanto tempo volto).
**Armazenamento**: objeto (S3, barato, para lake), bloco (disco de máquina), arquivo (compartilhado).
