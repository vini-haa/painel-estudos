# Aprendizado de máquina e IA

## fundamentos | Tipos de aprendizado e preparação dos dados
- **Supervisionado**: há rótulo (entrada e saída desejada). **Classificação** prevê categoria; **regressão**, número.
- **Não supervisionado**: sem rótulo. Agrupamento, associação, redução de dimensão.
- **Semissupervisionado**: poucos rótulos e muitos dados sem rótulo. **Autossupervisionado**: o rótulo sai do próprio dado (prever a próxima palavra).
- **Por reforço**: agente age, recebe recompensa e aprende uma política. Dilema: **explorar** o novo ou **aproveitar** o conhecido.

**Divisão**: treino (aprende), **validação** (escolhe hiperparâmetros), **teste** (uma vez, no fim). Classes raras: divisão **estratificada**. Dados no tempo: corte por data.

**Vazamento** (*data leakage*): informação do teste ou do futuro entra no treino. Acontece ao padronizar, imputar, selecionar atributos ou balancear **antes** de dividir. Sintoma: resultado bom demais.

**Atributos**: *seleção* escolhe entre os que existem (filtro, *wrapper*, embutida como L1); *extração* cria novos (PCA). **Maldição da dimensionalidade**: com muitas variáveis, os pontos ficam distantes e o modelo precisa de muito mais dado.
**Parâmetro** é aprendido (pesos); **hiperparâmetro** é escolhido antes ($k$, profundidade, taxa de aprendizado).

## supervisionado | Modelos supervisionados
| Modelo | Ideia | Cuidado |
|---|---|---|
| **Regressão logística** | probabilidade de classe | é classificação, apesar do nome |
| **k-NN** | vota com os $k$ vizinhos | sem treino, previsão lenta; exige escala |
| **Naive Bayes** | Bayes com atributos **independentes** entre si, dada a classe | bom em texto |
| **SVM** | hiperplano de **margem máxima**; *kernel* para não linear | escala; vetores de suporte definem a fronteira |
| **Árvore** | divide por entropia ou Gini | fácil de explicar; sobreajusta; **pode-se podar** |

**Entropia**: 0 se o nó é puro; máxima com classes iguais (1 com duas). **Ganho de informação** é a queda da entropia. ID3 usa ganho (que favorece atributos com muitos valores, como CPF) e só categorias; **C4.5** usa razão de ganho e aceita contínuos; CART usa Gini e é binária.

**Conjuntos (ensembles)**
- **Bagging**: modelos em **paralelo**, em amostras *bootstrap* (sorteio **com reposição**); reduz **variância**. **Random forest**: bagging de árvores, com sorteio de atributos em cada divisão.
- **Boosting**: modelos em **sequência**, cada um corrige o anterior; reduz **viés**. AdaBoost aumenta o peso dos errados; *gradient boosting* ajusta o resíduo. **XGBoost** e **LightGBM** (cresce por folha) são versões rápidas e regularizadas.
- **Stacking**: um modelo aprende a combinar os outros.

**Regularização**: **L1 (Lasso)** zera coeficientes e seleciona; **L2 (Ridge)** encolhe sem zerar; *elastic net* junta.

## metricas-validacao | Métricas, validação e sobreajuste
| | Previsto positivo | Previsto negativo |
|---|---|---|
| **Real positivo** | VP | FN |
| **Real negativo** | FP | VN |

- **Acurácia** $\frac{VP+VN}{total}$: engana com classe rara.
- **Precisão** $\frac{VP}{VP+FP}$: dos que apontei, quantos eram. **Revocação** (sensibilidade) $\frac{VP}{VP+FN}$: dos que eram, quantos achei.
- **Especificidade** $\frac{VN}{VN+FP}$. **F1** $=\frac{2PR}{P+R}$, média **harmônica**.
- Doença ou fraude que não pode passar: priorize **revocação**. Alarme falso caro (spam): **precisão**. Subir o limiar tende a subir a precisão e descer a revocação.
- **ROC**: sensibilidade × (1 − especificidade). **AUC** 0,5 é acaso; 1 é perfeito. Classe muito rara: prefira **precisão-revocação**.

**Regressão**: **MAE** (média dos erros absolutos), **RMSE** (pune erro grande), $R^2$, MAPE (problema com zeros).

**Sobreajuste** (*overfitting*): vai bem no treino e mal no teste; **alta variância**. Remédios: mais dados, modelo mais simples, regularização, *early stopping*, *dropout*. **Subajuste**: mal nos dois; **alto viés**. Remédios: modelo mais rico, mais atributos, mais treino.
**Validação cruzada** *k-fold*: cada parte serve uma vez de teste; a nota é a média. *Leave-one-out*: $k=n$. No tempo, a validação só anda para frente.
**Desbalanceamento**: pesos por classe, subamostrar, sobreamostrar (**SMOTE** cria exemplos sintéticos), **só no treino**.

## nao-supervisionado | Agrupamento, associação, PCA e mineração
- **k-means**: escolhe $k$, associa ao centro mais próximo, recalcula a média, repete. Sensível a escala, a extremos e ao início; grupos **redondos**. Escolha de $k$: cotovelo ou **silhueta** (−1 a 1, maior é melhor).
- **Hierárquico**: não precisa de $k$; gera **dendrograma**. Aglomerativo junta de baixo para cima. Ligação **simples** usa a menor distância entre grupos (forma correntes); **completa**, a maior; **média**; **Ward** minimiza a variância interna.
- **DBSCAN**: por **densidade** (*eps* e mínimo de pontos); acha formas irregulares, não precisa de $k$ e marca **ruído**.

**Regras de associação** (Apriori), do tipo "se A, então B"
- **Suporte**: fração das transações com A e B. **Confiança**: $P(B|A)$ (não é simétrica). **Lift**: $\frac{P(B|A)}{P(B)}$; 1 é independência, acima de 1 é associação positiva.
- Apriori: se um conjunto é raro, todo conjunto maior que o contém também é.

**PCA**: cria componentes **não correlacionados**, em ordem de **variância** explicada. Padronize antes. É redução por extração, não por seleção, e não usa o rótulo. **t-SNE** e UMAP servem para ver.
**Anomalia**: *Isolation Forest*, LOF, distância. **KDD**: seleção, limpeza, transformação, **mineração** e interpretação; a mineração é uma das etapas.

## redes-neurais | Redes neurais e aprendizado profundo
**Neurônio**: soma ponderada + viés, passada por uma **ativação** não linear. Sem ela, várias camadas equivalem a uma só. O **perceptron** simples só resolve problema linearmente separável (não resolve XOR).

| Ativação | Saída | Uso |
|---|---|---|
| Sigmoide | 0 a 1 | saída binária; satura |
| Tanh | −1 a 1 | centrada em zero |
| **ReLU** | $\max(0,x)$ | camadas ocultas; pode "morrer" |
| **Softmax** | probabilidades que somam 1 | saída multiclasse (uma só classe por exemplo); multirrótulo usa sigmoide |

**Treino**: *forward* calcula a saída, a **perda** mede o erro (entropia cruzada em classificação, quadrático médio em regressão), a **retropropagação** calcula os gradientes pela regra da cadeia e o **otimizador** (SGD, Adam) ajusta os pesos. **Época**: passada completa nos dados; *batch*: exemplos por ajuste.
- Taxa de aprendizado alta diverge; baixa demora. **Gradiente que some**: camadas iniciais não aprendem; ReLU, normalização e conexões residuais ajudam.
- **Dropout** desliga neurônios ao acaso **só no treino**. *Early stopping* para quando a validação piora.

**Arquiteturas**: **CNN** (imagem: convolução acha padrões locais com pesos compartilhados, *pooling* reduz); **RNN** (sequência; esquece o que ficou longe); **LSTM** e GRU (portas que controlam a memória); **autoencoder** (comprime e reconstrói); **GAN** (gerador contra discriminador); **Transformer** (atenção, em paralelo).
**Transferência de aprendizado**: aproveita rede treinada e ajusta o fim. **PyTorch**: tensores, *autograd* e grafo dinâmico.

## pln-llm | Linguagem natural, embeddings e LLMs
**Preparação**: tokenização (divide), *stopwords* (palavras vazias), **stemming** (corta o fim, pode não dar palavra: *corr*), **lematização** (forma de dicionário: *correr*), POS-tagging (classe gramatical), **NER** (nomes de pessoa, lugar, órgão).

**Representação**
- **Bag of words**: conta palavras e **perde a ordem**. *N-gramas* recuperam um pouco.
- **TF-IDF**: alto quando a palavra é frequente **no documento** e rara **na coleção**.
- **Embeddings**: vetores densos em que sentidos próximos ficam próximos. *Word2vec* e GloVe dão **um** vetor por palavra; **BERT** dá vetor **conforme o contexto**. Semelhança por **cosseno** (ângulo, não tamanho).

**Transformer**: a **autoatenção** pondera cada palavra pelas outras (consulta, chave e valor); vários **cabeçalhos** olham relações diferentes; a **codificação posicional** informa a ordem. **BERT**: só codificador, lê dos dois lados, bom para classificar. **GPT**: só decodificador, prevê a próxima, bom para gerar.

**LLM**: passa por pré-treino autossupervisionado (prevê a próxima palavra), ajuste por instruções e alinhamento com preferência humana (**RLHF**). **Fine-tuning** muda pesos; **LoRA** ajusta poucos parâmetros. *Prompt* não muda peso. **Temperatura** alta varia mais. **Alucinação**: texto convincente e falso. **Janela de contexto**: limite de *tokens* por vez.
**Tarefas de documento inteiro**: spam, sentimento, tema. Não confunda com tarefas por palavra (POS, NER).

## rag-agentes | RAG, prompts, agentes e segurança
**RAG** busca trechos em uma base e os entrega ao modelo junto com a pergunta. Atualiza o conhecimento **sem treinar** e permite citar a fonte. **Reduz**, mas não elimina, a alucinação.

**Etapas**: dividir em pedaços (*chunking*), gerar **embeddings**, guardar em banco vetorial, **recuperar** os mais parecidos (cosseno), **reordenar** (*reranking*) e gerar com base nos trechos (*grounding*).
- Pedaço grande traz ruído; pequeno perde contexto; a sobreposição evita cortar a ideia.
- **Busca híbrida**: palavra (BM25) mais sentido (vetor). Índice aproximado (HNSW) troca um pouco de precisão por rapidez.
- **Avalie em duas partes**: a recuperação (*precision@k*, *recall@k*) e a resposta (fidelidade aos trechos, relevância).

| Quero | Uso |
|---|---|
| fato novo ou interno, com fonte | RAG |
| estilo, formato, tarefa específica | *fine-tuning* |
| ajuste rápido e barato | *prompt* |

**Prompt**: **zero-shot** não traz exemplo; **few-shot** traz alguns, e o modelo aprende no contexto **sem mudar pesos**; **cadeia de raciocínio** pede passos; **saída estruturada** pede JSON com esquema. Diga papel, tarefa, contexto, formato e critério.

**Agente**: modelo que **planeja, usa ferramentas e observa o resultado**, em ciclo. **Memória** curta é o contexto; longa é uma base externa. **Multiagente**: papéis divididos e um orquestrador; custa mais e espalha erro.

**Segurança**
- **Injeção de prompt**: **direta** (o usuário manda ignorar as regras) ou **indireta** (a ordem vem escondida em página, e-mail ou documento). Conteúdo externo é **dado**, não ordem.
- **Proteções**: privilégio mínimo para as ferramentas, confirmação humana antes de ação sensível, filtro de entrada e saída (*guardrails*), registro de tudo, ambiente isolado.
- **Vazamento**: não ponha segredo no *prompt*; na busca, respeite a permissão de quem pergunta.

**Avaliar respostas**: conjunto de referência, pessoas e modelo como juiz (que tende a preferir resposta **longa** e a **primeira** da lista). *Benchmark* perde valor se vazou para o treino.
**Multimodal**: texto, imagem, áudio. **Difusão**: treina para **tirar ruído** e gera partindo de ruído puro.

## mlops-explicabilidade | MLOps, drift e explicabilidade
**MLOps** leva o modelo à produção e o mantém: versiona **código, dados e modelo**, automatiza treino e testes, publica e **monitora**.
- **MLflow**: registra experimentos (parâmetros, métricas, artefatos), empacota e tem registro de modelos.
- *Pipeline* encadeia preparação, treino, avaliação e publicação; reproduz o processo.
- **Implantação**: em lote ou em tempo real. *Canário* libera para poucos; *sombra* roda junto sem afetar; *A/B* compara.

**Drift**
- **De dados**: muda a distribuição das **entradas**, $P(X)$. **De conceito**: muda a relação entre entrada e saída, $P(Y|X)$ (a fraude mudou de jeito). Resposta: vigiar, investigar e retreinar.

**Explicabilidade**: modelo **interpretável** se explica sozinho (regressão, árvore pequena); **caixa-preta** precisa de método posterior.
- **SHAP**: contribuição de cada atributo para **uma** previsão, com base em valores de Shapley; a média dos valores absolutos entre previsões dá a visão global. **LIME**: modelo simples em volta do caso.
- **Importância por permutação**: embaralha a coluna e mede a perda. Importância **não é causa**.

**Justiça**: compare taxas de erro entre grupos. Tirar a variável sensível não basta: outra pode substituí-la (CEP por renda).
