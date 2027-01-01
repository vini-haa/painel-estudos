# Governança e segurança de dados

## qualidade-metadados | Qualidade de dados, metadados e linhagem
**Dimensões da qualidade**

| Dimensão | Pergunta |
|---|---|
| **Exatidão** (acurácia) | bate com o mundo real? |
| **Completude** | falta valor ou registro? |
| **Consistência** | é igual em todos os sistemas? |
| **Validade** | segue o formato e a regra? |
| **Unicidade** | há registro repetido? |
| **Integridade** | as referências existem? |
| **Atualidade**, tempestividade | é recente e chega a tempo? |

Pegadinha: um CPF no formato certo é **válido**, mas pode não ser **exato**.

**Ciclo**: perfilar (*profiling*), definir regras, medir, corrigir a **causa-raiz**, de preferência na **origem**, e monitorar. Qualidade é **adequação ao uso**, não perfeição.

**Metadados** (dado sobre o dado)
- **De negócio**: definição, regra, dono. **Técnicos**: tipo, tabela, esquema. **Operacionais**: hora da carga, volume, erros.
- **Glossário** traz termos do negócio; **dicionário**, tabelas e colunas; **catálogo** é o inventário para **achar** e entender os dados.
- **Linhagem**: de onde veio, por onde passou, onde é usado. Serve para análise de impacto e auditoria. **Proveniência** foca a origem.

**Dados mestres** (MDM): entidades centrais que vários sistemas usam (cliente, produto); busca-se a versão única, o *golden record*. **De referência**: listas de códigos (UF, moeda). **Transacionais**: eventos (venda).
**Estruturado**: tabela. **Semiestruturado**: JSON, XML. **Não estruturado**: texto, imagem, áudio.
**Dados abertos**: completos, primários, atuais, acessíveis, **processáveis por máquina**, sem exigir cadastro, em formato não proprietário e com licença livre.

## dama-papeis | Governança, DAMA-DMBOK e papéis
**Governança** decide: autoridade, políticas, papéis e controle sobre os dados. **Gestão** executa. Governança de dados não é projeto de TI: é do negócio, com apoio da TI.

**DAMA-DMBOK (2ª edição)**: roda de **11 áreas**, com a **governança no centro**. As outras dez: arquitetura; modelagem e desenho; armazenamento e operações; segurança; integração e interoperabilidade; documentos e conteúdo; dados mestres e de referência; data warehouse e BI; metadados; qualidade.

| Papel | O que faz |
|---|---|
| **Data owner** (dono) | área de **negócio**; responde pelo dado, aprova acesso e regra |
| **Data steward** (curador) | cuida do dia a dia: definição, qualidade, uso correto |
| **Custodiante** | **TI**: guarda, protege, faz cópia de segurança |
| **Usuário** | usa conforme a política |
| **CDO** | dirige a estratégia de dados |
| **Comitê** ou conselho | decide conflitos e prioridades |

**Modelos de operação**: **centralizado** (um time decide: padrão forte, mas gargalo), **descentralizado** (cada área: ágil, mas inconsistente), **federado** (regras comuns, execução nas áreas).
**Política** diz o que e por quê; **padrão** é regra obrigatória; **procedimento** é o passo a passo.
**Maturidade**: 0 ausente, 1 inicial, 2 repetível, 3 definido, 4 gerenciado, 5 otimizado.
**Ciclo de vida**: planejar, obter, guardar, usar, compartilhar, reter e **descartar**. Dado sem uso e sem obrigação de guarda é risco.
**Produto de dados**: conjunto com dono, contrato, documentação e qualidade prometida.
**Risco de modelo**: inventário, documentação, validação por quem **não** construiu, monitoramento.

## seguranca-informacao | Segurança da informação e controle de acesso
**Pilares**: **confidencialidade** (só quem pode vê), **integridade** (não foi alterado), **disponibilidade** (está acessível). Somam-se **autenticidade** (é de quem diz ser) e **não repúdio** (o autor não pode negar).

**Autenticação** confirma quem é; **autorização** diz o que pode; **auditoria** registra. Fatores: algo que **sabe** (senha), **tem** (token) ou **é** (biometria). Dois do mesmo tipo **não** são múltiplos fatores.
**Acesso**: **RBAC** por papel; **ABAC** por atributos e contexto; MAC por rótulo imposto; DAC pelo dono. **Privilégio mínimo** e **segregação de funções**. **Zero Trust**: nunca confiar pela rede, sempre verificar.

**Criptografia**
- **Simétrica** (AES): uma chave, rápida; o problema é entregar a chave. **Assimétrica** (RSA, ECC): cifra com a **pública** do destinatário e só ele abre com a privada.
- **Assinatura digital**: assina com a **privada** do autor; confere com a pública. Dá autenticidade, integridade e não repúdio, **não** sigilo.
- **Hash** (SHA-256): resumo de tamanho fixo, **sem volta**. MD5 e SHA-1 estão quebrados. Senha se guarda com hash lento e *salt*.

**Privacidade técnica**: **anonimizar** é tirar a ligação com a pessoa sem volta razoável; **pseudonimizar** troca o identificador e guarda a chave à parte (**continua** dado pessoal); **mascarar** esconde parte; **tokenizar** troca por um código sem valor fora do cofre. **Privacidade desde a concepção** (*by design*): proteção prevista já no projeto. **Por padrão** (*by default*): a opção mais protetiva já vem ligada.

**Ameaças**: *phishing* (engana), *ransomware* (sequestra dados), *worm* (se espalha sozinho), *trojan* (disfarça), DDoS (derruba), *SQL injection* (comando malicioso em campo de entrada; evita-se com parâmetros), XSS (*script* malicioso em página web).
**Risco** = ameaça que explora **vulnerabilidade** e causa impacto. Trate: mitigar, transferir, aceitar ou evitar.
**ISO 27001**: requisitos do sistema de gestão, **certificável**. **ISO 27002**: guia dos controles, em quatro temas desde 2022: organizacionais, de pessoas, físicos e tecnológicos.
**Backup**: completo; incremental (desde o último de qualquer tipo); diferencial (desde o último **completo**). Regra 3-2-1: 3 cópias, 2 mídias, 1 fora do local.

## ia-responsavel | Ética e IA responsável
**Princípios**: justiça e não discriminação, transparência, **explicabilidade**, robustez, segurança, privacidade, **supervisão humana** e prestação de contas.

**De onde vem o viés**
- **Histórico**: o dado repete injustiça passada. **De amostra**: grupo pouco representado. **De medida**: o alvo é um substituto ruim (prisão no lugar de crime). **De uso**: modelo aplicado a outro público. **De automação**: a pessoa aceita a sugestão sem pensar.
- Tirar a variável sensível **não basta**: outra ocupa o lugar dela (**proxy**), como o CEP.

**Medidas de justiça** (podem ser **incompatíveis** entre si)
- **Paridade demográfica**: mesma taxa de aprovação. **Igualdade de oportunidade**: mesma taxa de verdadeiros positivos. **Chances iguais**: mesmas taxas de verdadeiros e falsos positivos. **Calibração**: a nota quer dizer o mesmo em todos os grupos.

**Mitigar**: antes (reamostrar, repesar), durante (penalizar no treino), depois (ajustar o limiar). Sempre medir **por grupo**, porque a média esconde.

**Gestão de risco**
- **Avaliação de impacto algorítmico**: antes de usar e revista depois; traz finalidade, afetados, riscos, controles e alternativas.
- **NIST AI RMF**: governar, mapear, medir, gerenciar. **ISO/IEC 42001**: sistema de gestão de IA, certificável. **AI Act** europeu: por **risco** (inaceitável, alto, limitado, mínimo).
- *Model card* documenta o modelo; *datasheet*, os dados. *Red teaming* é o teste de quem tenta quebrar.

**Supervisão humana**: aprovar cada decisão (*in the loop*) ou vigiar e poder parar (*on the loop*). Só vale com tempo, informação e poder para discordar.
**LGPD, art. 20**: o titular pode pedir **revisão** de decisão tomada **só** por tratamento automatizado. A lei não diz que a revisão tem de ser feita por pessoa.
**Interpretável** se entende sozinho; **explicado** precisa de método depois. Explicação não prova que a decisão é justa.
