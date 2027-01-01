### A ideia

Um **LLM** (grande modelo de linguagem) sabe só o que viu no treino e pode inventar fatos quando falta informação. Para usar dados atuais e agir com controle, juntamos busca externa (**RAG**), instruções (**prompt**), ferramentas (**agente**) e **segurança**.

Muita gente acha que o RAG muda o modelo por dentro. Ele não retreina nada: apenas entrega os trechos certos junto com a pergunta.

### Um exemplo para acompanhar

Uma administradora de condomínios cria um assistente com 80 convenções e 200 atas. Um síndico pergunta: "Posso multar por barulho às 21h?" O modelo nunca leu a ata do prédio e chutaria a regra.

### 1. Como o RAG busca antes de responder

**RAG** (Geração Aumentada por Recuperação) busca trechos relevantes numa base externa e os cola no contexto do LLM. O modelo responde apoiado neles, o que **reduz** a **alucinação** (inventar fatos falsos), sem eliminá-la.

O fluxo tem quatro passos:

- **Fatiar** (*chunking*): dividir as atas em pedaços. Pedaço grande traz ruído, e pequeno perde contexto. A **sobreposição** evita cortar uma regra ao meio.
- **Vetorizar**: gerar um **embedding** (vetor numérico de sentido) para cada pedaço.
- **Buscar**: guardar vetores num **banco vetorial** (*vector database*) e recuperar os mais parecidos por **similaridade semântica**.
- **Gerar**: enviar pergunta e trechos ao LLM, que redige a resposta.

O LLM sozinho não acessa bases externas: depende dessa busca. E o banco vetorial só localiza trechos, não gera texto.

O jeito de fatiar e indexar afeta direto a resposta. Para escolher entre RAG, ajuste e prompt, use a tabela:

| O que você quer | Técnica |
|---|---|
| fato novo ou interno, com fonte | RAG |
| estilo, formato ou tarefa fixa | *fine-tuning* |
| ajuste rápido, sem treino | *prompt* |

*Fine-tuning* (ajuste fino) altera os pesos do modelo com treino. O RAG deixa os pesos intactos.

### 2. Como guiar o modelo com prompts

**Prompt** é o conjunto de instruções em linguagem natural que guia o modelo para prever a resposta. Não exige código, mas ordem, idioma e clareza mudam o resultado.

Em tarefa factual, pedido vago gera chute. Instruções explícitas, exemplos e tarefa delimitada aumentam a precisão.

Para classificar reclamações de moradores, veja quatro técnicas cobradas:

| Técnica | Como funciona |
|---|---|
| **Zero-shot** | pede direto, **sem exemplos** nem treino |
| **Few-shot** | traz poucos exemplos no próprio prompt |
| **Chain-of-Thought (CoT)** | pede o raciocínio em passos |
| **Zero-shot CoT** | pede passos, sem dar exemplos |

No *few-shot*, o modelo segue o padrão no contexto, **sem alterar pesos**. O *Chain-of-Thought* (cadeia de pensamento) ajuda quando há várias regras, como horário e aviso prévio.

### 3. Quando o modelo vira agente

Um **agente** de IA percebe o ambiente, decide e age com **autonomia** para cumprir uma meta. Autonomia é controlar as próprias ações sem comando humano constante. Já **aprendizado** é acumular conhecimento útil.

Ele não precisa ter consciência nem atuar só em ambiente totalmente observável (informação completa) e determinístico (sem acaso).

Para reservar o salão, o agente planeja passos, consulta a agenda com uma ferramenta e observa o retorno. O contexto é a memória curta, e a base externa é a longa.

As provas cobram quatro tipos clássicos:

| Tipo | Como decide |
|---|---|
| **Reativo simples** | age só pelo que vê agora, **sem histórico** |
| **Baseado em modelo** | guarda estado interno do passado |
| **Baseado em objetivos** | olha o estado atual rumo à meta |
| **Baseado em utilidade** | dá **valor numérico** às opções e escolhe o maior |

O agente baseado em utilidade resolve metas conflitantes, pesando rapidez e custo num número só.

### 4. Onde o sistema pode vazar ou ser enganado

Alinhar o modelo a preferências humanas ajuda, mas não elimina viés, **jailbreak** (burlar travas) nem **injeção de prompt** (*prompt injection*).

A injeção ocorre de duas formas:

- **Direta**: o usuário manda ignorar as regras e expor dados de vizinhos.
- **Indireta**: a ordem vem escondida numa ata recuperada pelo RAG.

Trate todo conteúdo externo como **dado**, nunca como ordem.

O RAG **exige indexar** as atas no banco vetorial, inclusive arquivos sigilosos. Por isso não reduz vazamentos sozinho: sem controle de acesso na busca e gestão do ciclo de vida no índice, o sistema expõe dados.

Em agentes, dê **privilégio mínimo** às ferramentas, peça **confirmação humana** em ações sensíveis (como multar) e use filtros (*guardrails*) com auditoria.

### O que a banca troca

| É errado dizer que… | Na verdade |
|---|---|
| RAG retreina o modelo ou altera seus pesos | só busca trechos e os cola no prompt |
| o banco vetorial gera o texto da resposta | ele só busca trechos por similaridade |
| o LLM sozinho consulta bases externas no RAG | depende de integração com a busca |
| *zero-shot* exige exemplos ou treino prévio | executa a tarefa sem exemplos |
| autonomia do agente é acumular conhecimento | isso é aprendizado, não autonomia |
| o agente reativo simples guarda histórico | age só pela percepção atual |
| RAG reduz sozinho o risco de vazar sigilo | indexar dados exige controle de acesso |

### Teste-se

?> Um síndico coloca três exemplos de multas no prompt antes de avaliar um caso novo. Qual técnica é essa, e ela muda os pesos? :: *Few-shot*. Os pesos não mudam: o modelo só segue o padrão no contexto.
?> O assistente com RAG respondeu usando a ata sigilosa de outro prédio. O que falhou? :: Faltou controle de acesso na busca vetorial. Como atas sigilosas ficam indexadas, o sistema precisa filtrar pelo usuário.
?> Um agente escolhe entre entregar em 1 hora (R$ 40) ou 3 horas (R$ 10). Qual tipo clássico resolve esse conflito? :: O baseado em utilidade. Ele dá um valor numérico a cada opção e escolhe o maior.
