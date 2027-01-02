# Checklist de revisão antes de publicar

Vale para **todo lote novo**: questões, comentários, fichas, explicações ou mudança no app. Quem roda é o Claude, com o Antigravity (`agy`) na leitura de aluno. Nada vai para o GitHub Pages sem os itens **obrigatórios** passarem e sem o dono do projeto ver o resumo.

Regras da rodada:

- Auditoria não altera arquivo. Só se corrige o que um **revisor separado** confirmou com prova.
- Todo teste novo roda também na versão **de antes**: se não falhar lá, não enxerga o defeito. Em 01/01/2027, um detector passou nos dois lados e escondia um conserto que não funcionava.
- Todo problema traz evidência: `arquivo:linha`, `id` da questão, ou tela + viewport + passos.
- Gravidade: **Crítico** (ensina errado, perde resposta, não deixa usar), **Médio** (atrapalha de verdade), **Estético** (acabamento).
- No máximo **2 rodadas** de correção e reteste. O que sobrar vira pendência.
- Texto de prova é privado. Não entra em arquivo público: fichas, explicações, testes, guias ou commits.

## 1. Automáticas (obrigatórias)

Na raiz do projeto, com o painel aberto em `http://localhost:8321`. As do navegador precisam de `npm i --no-save playwright-core`.

| Comando | O que prova | Passa quando |
|---|---|---|
| `node ferramentas/validar.mjs --rigor` | comentário e explicação sem corte, genérico, contradição com o gabarito ou artigo inexistente; todos com leitura independente | `sem erros` |
| `node ferramentas/indexar.mjs --conferir` | lista do modo offline em dia | `em dia` |
| `node --test testes/*.test.mjs` | nota, revisão, sorteio, citação em bloco, validador | `fail 0` |
| `node testes/navegador/todas.mjs` | todas as questões na tela, em 360 e 1366 px: nada estoura, × fora do texto, sem marca sobrando | 0 falha |
| `node testes/navegador/questao.mjs` | bloco de citação, riscar, destaques, menu, ficha, teclado, celular | 0 falha |
| `node testes/navegador/fluxos.mjs` | bloco do dia, revisão, simulado, discursiva, backup | 0 falha |
| `node testes/navegador/varredura.mjs` | fórmulas, fichas e simulados trancados | 0 falha |
| `node testes/navegador/leituras.mjs` | do erro até a explicação, na ficha e na lei | 0 falha |
| `node testes/navegador/ficha.mjs` | ficha em dois níveis: cabe na tela, índice, trecho que cada questão cobra, artigos, contraste, teclado e sem internet | 0 falha |
| `node testes/navegador/treino.mjs` | barra com contagem, limpar riscos, tempo por questão, acertos frágeis e a conta do domingo | 0 falha |
| `node testes/navegador/discursiva.mjs` | discursiva guiada nas três etapas, e os dois jeitos de escrever que já existiam | 0 falha |
| `node testes/navegador/sem-perda.mjs` | discursiva: o que se digita não some com duas janelas, recarga, aparelho sem espaço ou digitação contínua; a nota é a mesma em todo lugar | 0 falha |
| `node testes/navegador/defeitos.mjs` | os defeitos da rodada de 01/01/2027, um por um | 0 falha |
| `node testes/navegador/risco.mjs` | certeza, palpite do em branco, entrega do simulado e painel "marcar ou deixar em branco?" | 0 falha |
| `node testes/navegador/semaforo.mjs` | mini-simulado da semana, resumo de domingo e semáforo | 0 falha |
| `node testes/navegador/assuntos.mjs` | Assuntos do dia: data da régua, diagnóstico, Ficha e Questões, progresso, cores, erros pendentes, de 320 a 440 px e no computador | 0 falha |
| `node testes/navegador/temporada.mjs` | o cronograma inteiro feito dia a dia por um aluno fictício (uns 8 minutos): bloco sem questão, prova incompleta, conta estranha na tela | 0 falha |
| `node testes/navegador/sincronia.mjs` | dois aparelhos trocando dados, com a nuvem de teste: respostas, certezas, discursiva aberta nos dois, acertos frágeis | 0 falha |
| `node testes/navegador/dois-aparelhos.mjs utc` | computador e celular na mesma conta: tela parada, celular sem sinal, rede lenta, servidor fora do ar, relógio errado, mesmo bloco nos dois | 0 falha |
| `node testes/navegador/atualizacao.mjs <cópia do banco antigo>` | ensaio da publicação: aparelhos na versão do ar recebem a nova e as questões corrigidas, sem perder resposta | 0 falha |

As três primeiras também rodam sozinhas antes de cada `git push` (`ferramentas/ganchos/pre-push`).

As três últimas precisam da nuvem de teste recém-ligada (instruções no topo de `testes/navegador/nuvem-de-teste.mjs`). Antes de mexer no banco, guarde uma cópia da pasta `acervo/banco`: é ela que o ensaio compara. Se a nuvem de teste não abrir a porta 54321, sobrou um processo da vez anterior na 55432: encerre só ele (o PostgreSQL da máquina fica na 5432). Nenhuma delas usa o Supabase de verdade. Teste nenhum pode depender do dia em que roda: em feriado ou folga a tela Hoje não tem bloco, então o sinal de app pronto é a faixa da semana (`.semana`).

Ferramenta nova se faz numa cópia da pasta, para não quebrar o painel que está em uso: `git worktree add <pasta> -b <nome>`, com o `acervo/` copiado, `node ferramentas/servir.mjs 8330` e os testes com `PAINEL=http://localhost:8330/` na frente.

## 2. Lote de questões

- [ ] **PDF da prova.** `python -I ferramentas/conferir-com-pdf.py <começo dos ids> <prova.pdf>`: lista destaque perdido, marca na palavra errada e campo que pode ter sido cortado. Olhar caso a caso; código, tabela e linha de coluna dão alarme falso.
- [ ] **Termo analisado** em negrito (`**palavra**`), **palavra de comando** também ("incorreta", "não", "exceto"), sublinhado da prova em `__palavra__`, estrangeirismo em `*itálico*`.
- [ ] Destaque que só aparece na alternativa certa é vício da prova: não copiar, porque entrega a resposta.
- [ ] Nome do Python com sublinhado duplo (`__init__`) sempre entre crases.
- [ ] Título de seção da prova fora do comando. Fonte do texto e pergunta em parágrafos próprios.
- [ ] Figura citada tem descrição em texto, ou o comentário avisa que ela não é necessária.
- [ ] **Leitura independente** de tudo o que é novo ou mudou: `node ferramentas/leitura-independente.mjs preparar`, leitura por quem não viu o gabarito (`ferramentas/guia-leitura.md`), `juntar`. Divergência se resolve antes de publicar.
- [ ] **Amostra lida de verdade**: 1 em cada 10, no mínimo 30. Pergunta única: quem errou descobre, só por este comentário, o que decide a questão? Comentário que só repete o item é reescrito.
- [ ] "Ler agora" abre o artigo que o comentário cita. Lei que não está no app é citada pelo nome e número.
- [ ] Lei mudou depois da prova? O enunciado fica como está, e o **comentário** avisa.

### Questões inéditas

- [ ] Ordem: escrita pelo `ferramentas/guia-ineditas.md` → `node ferramentas/conferir-ineditas.mjs <arquivo> --pedido=C,E,…` → revisor separado que tenta derrubar cada uma → **conferência final do Claude com a norma aberta** → `agy` resolve **sem ver o gabarito** → leitura independente dos comentários.
- [ ] O que mudou na conferência final volta para o `agy` resolver de novo, agora com as normas inteiras abertas, e não só o trecho do lote.
- [ ] O acerto às cegas não basta. Em 01/01/2027, as 151 bateram com o gabarito já na primeira versão, e mesmo assim 53 mudaram de texto: enunciado que se acerta só pela forma, cópia da lei, repetição de outra questão e uma contagem de votos com duas leituras.
- [ ] Norma nova entra primeiro no app (`leis.json`, `importar-lei.py`). Questão que cita norma ausente do app publicado não pode subir antes dele.

## 3. Fichas e explicações

- [ ] Ordem: `agy` escreve → validador → outra conversa revisa → **conferência final do Claude**.
- [ ] Na conferência final: cada artigo citado aberto em `conteudo/leis`, cada conta refeita, cada código seguido à mão, cada linha de "O que a banca troca" testada dos dois lados.
- [ ] O texto cobre **todas** as normas do assunto, inclusive as mais novas. Em 01/01/2027, a explicação do Marco Civil tinha ignorado o Decreto 12.975/2026 e passou por duas revisões assim.
- [ ] Nome atual dos órgãos: ANPD é **Agência** Nacional de Proteção de Dados.
- [ ] Regra com exceção não vira regra absoluta ("sempre", "nunca", "não tem").
- [ ] **Leitura de aluno** (`agy`): o que trava quem não sabe o assunto, onde falta exemplo ou a pegadinha clássica. Limite de achados por arquivo e trecho citado palavra por palavra. Na primeira rodada, metade caiu na revisão, inclusive três marcados como críticos: sempre conferir.
- [ ] **Ficha em dois níveis**: `node ferramentas/conferir-ficha.mjs` diz "pronta" em todas. Ele acusa o que não cabe na tela, etiqueta no meio da frase, pegadinha sem questão que a prove e questão sem trecho.
- [ ] Cada pegadinha é verdadeira **lida sozinha**, e a regra não contradiz o jeito como a própria banca usa a palavra. Em 01/01/2027, a ficha dizia que assistir, no sentido de ajudar, não tem preposição, e a própria FGV usa o verbo com preposição nesse sentido.
- [ ] Assuntos vizinhos dizem a mesma coisa (Coesão e Sintaxe sobre "mas também").
- [ ] O que muda depois da revisão volta para um leitor independente, só com as frases mudadas.
- [ ] Resumo é denso de propósito, para a véspera. A explicação do zero fica em `ferramentas/explicacoes/`.
- [ ] `node ferramentas/montar-fichas.mjs`, depois `node ferramentas/indexar.mjs`.
- [ ] Ficha mudada por script se confere **na tela**, não só no arquivo. Em 01/01/2027, uma troca deixou a marca de quebra de linha escrita no meio do texto e passou por todos os testes. O `montar-fichas.mjs` agora acusa.

## 4. Visuais (olhar as capturas, não só o resultado do teste)

Telas: questão C/E, questão A–E, pós-erro, ficha aberta, lei aberta, Hoje, Questões, Erros, Simulado.
Tamanhos: 1366×768, 1000×768, 390×844, 360×740, 320×568 e 844×390 (deitado). Temas claro e escuro.

- [ ] Citação, poema e texto de apoio em bloco; a pergunta fica fora dele.
- [ ] Responder apagado sem escolha e forte com escolha.
- [ ] Alternativa riscada se distingue da escolhida, da certa e da errada.
- [ ] Ficha no mínimo (260 px) e no máximo (55%), com o menu aberto e recolhido: nada coberto.
- [ ] No celular, a área fixa de baixo não esconde os motivos do erro nem o botão Próxima.
- [ ] Nada cortado, sobreposto ou pulando ao responder, riscar ou abrir a ficha.
- [ ] Texto de apoio longo: o título fica preso no topo, e fechar dali mostra a pergunta. Depois do erro em A–E, a alternativa certa aparece inteira junto do gabarito.

## 5. QA de uso (à mão ou por script)

- [ ] Só com o teclado: C, E, B, A–E, 1–5, Shift+letra, Enter, L, Esc, M, Tab. Com a ficha em foco, as teclas da questão não agem.
- [ ] Mouse e teclado misturados: riscar com clique e responder com Enter; abrir a ficha com clique, fechar e seguir com Enter.
- [ ] Alternar C/E e A–E na mesma sessão: riscadas, chute e botões não passam de uma para a outra.
- [ ] Questão mais longa do banco, maior texto de apoio, tabela, código e fórmula largos.
- [ ] Abrir e fechar ficha e menu em sequência, girar o celular, redimensionar a janela.
- [ ] **Campo com teclado numérico** (`inputmode="numeric"`): no iPhone ele não tem Enter, e o OK só tira o foco do campo. Precisa de `data-muda` ou de um botão à vista, e artigo com letra precisa de outro caminho. O Chrome imitando o celular não mostra isso: o campo Artigo passou em todos os testes e, em 01/01/2027, não fazia nada no aparelho de verdade.
- [ ] **Gaveta da leitura em 320, 360, 390 e 430 px, com lei de nome comprido**: o texto cabe e o botão de fechar aparece. No iPhone não há tecla Esc: sem o botão, a pessoa fica presa. O `leituras.mjs` abre todos os textos.
- [ ] **Dois campos seguidos**: preencher um e passar direto para o outro, com Tab e com toque. Se guardar o primeiro refaz a tela inteira, o segundo perde o foco e o que se digita some. Atualizar só o pedaço que mudou.
- [ ] **Dois aparelhos na mesma tela**: escrever num, continuar no outro e sair do primeiro. Vale o último texto. Nada que corre sozinho (relógio) pode contar como edição.
- [ ] **Tela parada num aparelho, edição no outro**: escrever no computador e deixar a janela à vista, continuar no celular, voltar ao computador e digitar. Ficam os dois textos. Repetir com o celular sem sinal e com rede lenta. Até 01/01/2027, o texto do outro aparelho sumia.
- [ ] **Duas janelas do mesmo navegador** dividem o banco, mas não a memória: o que uma grava tem de chegar à outra.
- [ ] **App fechado em qualquer ponto** de gravar, enviar e receber: reabrir e conferir que o texto volta uma vez só. Testar também sem espaço, e com o espaço e a internet voltando juntos.
- [ ] **Rede de verdade, e não só a local**: pôr 100 ms em cada pedido e contar os pedidos por minuto com o app parado, depois de trocar de aba e voltar. O certo é zero. Na nuvem de teste tudo responde na hora, e um laço de sincronização passou despercebido até 02/01/2027.
- [ ] **Chegou algo do outro aparelho com um campo em uso**: o que se digita não some, em nenhuma tela.
- [ ] **Segundo toque colado no primeiro**, em todo botão que confirma (Entregar, Apagar tudo) e no que troca de função no mesmo lugar (Responder vira Próxima). Testar com 60 e 250 ms, no toque e com Enter.
- [ ] **Aparelho sem espaço e conexão com o banco derrubada** no meio de um bloco: o app avisa, não trava e grava depois.
- [ ] **Navegador novo** em tudo o que rola até um lugar: a letra que chega depois muda a altura do texto. Na segunda abertura o defeito some, e por isso passou despercebido.
- [ ] **Digitar enquanto grava**: com a gravação lenta, a última letra não some. O `discursiva.mjs` atrasa a gravação de propósito.
- [ ] Aviso que só aparece em certo caso fica escondido nos outros. O atributo `hidden` perdia para o `display` da classe, e o "passou de 20 linhas" aparecia até na folha vazia. Agora há uma regra geral no CSS.
- [ ] **Sem internet**: recarregar, responder, errar, abrir ficha e lei, fechar e reabrir. Nada se perde, e a fila sobe quando a rede volta.
- [ ] Atualização: o `atualizacao.mjs` cobre o Chrome. No iPhone, o dono do projeto confirma depois de publicar: aviso "Há uma versão nova do app", Atualizar, e as respostas continuam lá.

## 6. Publicar

1. Resumo para o dono do projeto: o que foi encontrado, corrigido e retestado (passou ou falhou) e o que depende dele.
2. Com o sim dele: `git push`. Questões sobem para a nuvem quando o painel deste computador é aberto com login.
3. Alguns minutos depois: `node testes/navegador/publicado.mjs`.
4. Anotar a rodada abaixo.

## Rodadas

| Data | Lote | Achados → confirmados | Corrigidos | Pendentes |
|---|---|---|---|---|
| 01/01/2027 | 18 explicações, telas de questão, banco e fichas | 153 → 86, mais 2 achados no QA: 0 crítico, 17 médios, 71 estéticos | 87, todos retestados. Os três últimos (largura máxima da ficha, título do texto de apoio preso e alternativa certa junto do gabarito) entraram depois do sim do dono do projeto | 1, mantido como está por decisão dele: estrangeirismos da prova em letra comum |
| 01/01/2027 | Calibragem de risco, mini-simulado, semáforo, Regimento da ANPD e 151 inéditas (ANPD 56, ECA Digital 78, sobrevivência 17) | Questões: 48 pareceres do revisor, mais os da conferência final. Código: 9 da revisão independente, 0 crítico, 4 médios e 5 leves | 53 questões reescritas e resolvidas às cegas de novo; 8 do código, mais a proteção contra toque duplo no meio do simulado, todos com teste próprio | 1, raro e sem efeito na nota: se os dois aparelhos responderem à mesma questão da mesma sessão, vale a certeza do que sincronizar por último |
| 01/01/2027 | Assuntos do dia na tela Hoje, e o sorteio do diagnóstico | 6 da revisão independente (0 crítico, 2 médios, 4 leves), 1 da temporada simulada e 1 defeito antigo que a seção deixou à vista: o diagnóstico de 20 assuntos cobrava só 4 | todos, cada um com teste próprio | nenhum |
| 01/01/2027 | Campos de número: Artigo das leis, página do PDF, horas de estudo e nota da discursiva | 1 confirmado pelo dono do projeto no iPhone (o OK do teclado não levava ao artigo) e 4 achados atrás dele: o mesmo no PDF, o teclado numérico não digita 55-J, o segundo campo seguido perdia o que se digitava, e sair da tela logo depois da nota mostrava um erro falso | todos, com 28 testes novos em `leituras.mjs` e `fluxos.mjs` | confirmar no iPhone depois de publicar |
| 01/01/2027 | Ficha em dois níveis (17 assuntos), acertos frágeis, resumo de domingo, ritmo, limpar riscos e discursiva guiada | Textos: 103 na leitura independente das 15 fichas novas (2 erros, 46 médios, 55 leves) e mais 23 na segunda leitura, só das frases mudadas (5 médios, 18 leves). Código: 4 leves da revisão independente. Testes e telas: 3 defeitos antigos, já no ar, todos na discursiva (última letra que sumia se digitada durante a gravação, tela esquecida aberta gravando por cima do outro aparelho e aviso de excesso na folha vazia), e os do próprio lote | os confirmados; os de código têm teste próprio | em Contagem, dois casos que caíram uma vez cada ficaram fora da ficha (giros em círculo e bolas em caixas com restrição); confirmar no iPhone depois de publicar |
| 01/01/2027 | Gaveta da leitura no celular | 1, crítico e antigo, achado ao desenhar a ficha nova: em 390 px, 20 das 21 leis abriam mais largas que a tela, com o texto cortado e o botão de fechar do lado de fora | corrigido, com 4 testes novos em `leituras.mjs` | confirmar no iPhone depois de publicar |
| 02/01/2027 | Rodada geral no lote da ficha em dois níveis, antes de publicar: 7 frentes técnicas, 5 personas, 5 revisores separados e três voltas de conserto e reteste (limite dado pelo dono do projeto) | 104 julgados → 62 confirmados, mais os que os retestes acharam, a maioria nos próprios consertos. No total, 82: 6 críticos, 38 médios, 38 estéticos. Três críticos já estavam no ar: a discursiva aberta em duas telas perdia o texto de uma delas. Também no ar, no Chrome: sincronização sem parar depois de trocar de aba | os 82, retestados. Os de código entraram em `juntar.test.mjs`, `sem-perda.mjs`, `defeitos.mjs`, `dois-aparelhos.mjs`, `sincronia.mjs` e `atualizacao.mjs` | 9: 15 blocos do cronograma com menos questões que o previsto; motivo e regra do mesmo erro mudados nos dois aparelhos sem internet (vale a última linha, e a outra mudança se perde); cinco casos raros em que juntar a discursiva repete uma frase ou traz de volta a que foi apagada, sem perder texto; clique demorado ao sair de um campo; motivo de erro com uma palavra gigante |
