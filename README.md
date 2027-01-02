# Painel de Estudos

App de questões, revisão de erros e leitura para o BACEN (Auditor, Inteligência de Dados, FGV, 11/04/2027) e a ANPD (Dados e Regulação, Cebraspe, 18/04/2027). Funciona no celular e no computador, com ou sem internet.

## Abrir

- **No computador que tem a pasta `acervo/`:** dois cliques em `abrir-painel.cmd` (precisa do Node). O endereço é `http://localhost:8321/`. Depois da primeira abertura dá para instalar pelo menu do Chrome ou do Edge e usar mesmo com o servidor desligado.
- **No celular e em qualquer outro aparelho:** <https://vini-haa.github.io/painel-estudos/>. No iPhone, abra no Safari, use Compartilhar, Adicionar à Tela de Início, e só entre na conta depois, pelo ícone: o app instalado não enxerga o que ficou no Safari.

Em cada aparelho, entre em Ajustes com o mesmo e-mail e senha. Respostas, erros, revisões, textos e PDFs passam de um para o outro. As questões sobem do computador sozinhas, e os outros aparelhos as recebem ao abrir.

## O que fica onde

| Pasta | Conteúdo | Vai para o repositório? |
|---|---|---|
| `js/`, `css/`, `index.html`, `sw.js` | o app, em JavaScript puro, sem etapa de build | sim |
| `conteudo/` | taxonomia, concursos, cronograma, leis, fichas e temas de discursiva | sim |
| `supabase/` | scripts do banco e do espaço privado | sim |
| `ferramentas/`, `testes/` | montagem do conteúdo e verificações | sim |
| `acervo/` | provas originais e banco de questões | **não**: fica neste computador e no espaço privado do Supabase |

Respostas, erros e textos ficam no aparelho e, com login, nas tabelas do Supabase. As regras de `supabase/1-tabelas.sql` garantem que cada conta só veja o que é seu.

## Supabase

1. No SQL Editor, rode `supabase/1-tabelas.sql` e depois `supabase/2-arquivos.sql`.
2. Em Authentication, crie o seu usuário (e-mail e senha) e desligue "Allow new users to sign up". Para outra pessoa, crie outro usuário: cada conta tem o próprio histórico. As questões também são por conta: entre uma vez com a dela numa janela anônima do computador que tem a pasta `acervo/`, e elas sobem.
3. Ponha a Project URL e a Publishable key em `config.js`. As duas são públicas por natureza; a senha do banco e a chave `sb_secret_` nunca entram aqui.

O plano grátis pausa o projeto depois de cerca de uma semana sem uso. Os dados continuam lá, e dá para reativá-lo no site do Supabase por até 1 ano; o que for feito nesse meio-tempo fica guardado no aparelho e sobe depois.

## Acrescentar questões

1. Inclua a prova em `ferramentas/provas.json` e rode `python -I ferramentas/preparar-prova.py <id>`: baixa prova e gabarito definitivo das bancas e junta os dois.
2. Classifique e comente seguindo `ferramentas/guia-questoes.md`. `node ferramentas/conferir-bruto.mjs <id>` compara o texto com o caderno.
3. Questões soltas de várias provas (C/E da Cebraspe, A–E da FGV): entrada (texto e gabarito) em `acervo/avulsos/entrada/<lote>.json` e `.txt`, saída em `acervo/avulsos/saida/`. O guia é `ferramentas/guia-avulsas.md`; `node ferramentas/conferir-avulsas.mjs <lote>` confere, e `node ferramentas/ver-lei.mjs lgpd art-7` mostra a lei com as âncoras. Em `acervo/pesquisa/` há o que foi varrido das duas bancas, com gabarito oficial, para escolher mais (inclusive para outros concursos): 18 mil itens de 78 concursos da Cebraspe e 9 mil questões de 61 concursos da FGV.
4. Inéditas: siga `ferramentas/guia-ineditas.md` e confira com `node ferramentas/conferir-ineditas.mjs <arquivo>`. Elas vão em `acervo/ineditas/fonte/*.txt`; rode `node ferramentas/montar-ineditas.mjs`. O número da questão é a posição no arquivo: as novas entram sempre no fim.
5. Segundo par de olhos: outra pessoa (ou agente) responde às cegas e depois confere os comentários, seguindo `ferramentas/guia-auditoria.md`.
6. `node ferramentas/reservar-simulados.mjs --gravar` tranca questões novas para os simulados do cronograma e mantém as que já estavam. Rode antes de começar a usar o lote: escolher de novo (`--refazer=<simulado>`) pode trancar questão já respondida.
7. `node ferramentas/montar-banco.mjs` monta tudo e não grava nada se o validador achar erro (veja abaixo). Na abertura seguinte, o painel deste computador manda para a conta só o que mudou. Sem conta, o arquivo `acervo/lotes/questoes.json` pode ser importado em Ajustes, em qualquer aparelho.

Questão com dúvida no gabarito fica com `situacao: "conferir"` e não entra em sorteio. Correções feitas à mão, por questão, ficam em `acervo/bruto/ajustes.json`.

Antes de publicar qualquer lote, siga `docs/checklist-revisao.md`. Para achar negrito, sublinhado ou trecho que se perdeu na conversão: `python -I ferramentas/conferir-com-pdf.py <começo dos ids> <prova.pdf>`.

## Mudar textos

- Fichas: o resumo de cada assunto fica em `ferramentas/fichas/<disciplina>.md`.
- Foco de cada assunto, a linha que aparece em "Assuntos do dia": campo `foco` em `conteudo/taxonomia.json`. De 25 a 90 caracteres, condensado da ficha ou da lei; assunto novo precisa do seu.
- **Ficha em dois níveis**, o formato atual: um arquivo por assunto, `ferramentas/explicacoes/<disciplina>.<assunto>.md`, seguindo `ferramentas/guia-ficha.md`. Em cima fica o que se lê em 30 segundos (ideia central, pegadinhas de cada banca e a regra). O resto abre quando a pessoa pede.
  1. `node ferramentas/preparar-ficha.mjs <disciplina>/<assunto>` junta as questões, os artigos e o que já existe em `acervo/fichas/oficina/`.
  2. Junto da ficha vai `acervo/fichas/<disciplina>.<assunto>.json`, privado: as questões que provam cada pegadinha e o trecho da explicação que cada questão cobra. É ele que faz "Ler agora" abrir no ponto certo.
  3. `node ferramentas/conferir-ficha.mjs <disciplina>/<assunto>` até sair "pronta". Depois `montar-fichas`, `montar-banco` (leva o trecho para cada questão) e `indexar`.
- Explicação passo a passo, o formato anterior: continua valendo nos assuntos que ainda não mudaram (`ferramentas/guia-explicacoes.md`). Nos dois formatos, `?> pergunta :: resposta` vira um "Teste-se" com a resposta escondida, e `node ferramentas/montar-fichas.mjs` não grava nada se houver erro.
- Leis: `python -I ferramentas/importar-lei.py <pasta com os originais>`. A data da conferência fica em `ferramentas/leis.json`.
- Cronograma: edite o plano em `ferramentas/gerar-cronograma.mjs` e rode o arquivo. Ele avisa se algum tópico do edital ficar sem dia. As datas dos mini-simulados também ficam lá (`minis`).
- Outro concurso: um arquivo novo em `conteudo/concursos/`, com formato, pesos e mínimos, e as disciplinas que faltarem na taxonomia.

**Depois de qualquer mudança no app**, rode `node ferramentas/indexar.mjs` antes do commit: é ele que faz os aparelhos receberem a versão nova. O GitHub Pages publica a cada push na `main`; alguns minutos depois, `node testes/navegador/publicado.mjs` confere o que está no ar.

## Calibragem, mini-simulado e semáforo

- **Certeza e palpite**: cada resposta guarda se foi certeza, dúvida ou chute, em Certo ou Errado e, fora do simulado, também de A a E. No em branco, o app pergunta o palpite, que não vale nota (dá para desligar em Ajustes). Tudo vai em linhas `certeza:<sessão>:<aparelho>` da tabela `ajustes`, que já sincroniza.
- **Marcar ou deixar em branco?** (`js/regras/risco.js`, em Desempenho): compara o acerto em cada nível com os 50% que empatam quando o erro desconta 1 ponto. Só aconselha com pelo menos 8 respostas e 90% de segurança. As matérias são agrupadas em `grupos_de_risco`, no arquivo do concurso.
- **Mini-simulado** (`js/plano.js`): aos sábados, uma prova curta na proporção do edital, com questões ainda não vistas. Fica aberta até a sexta seguinte.
- **Semáforo** (`js/regras/chance.js`, em Desempenho): a chance de alcançar cada mínimo do edital se a prova fosse hoje. Verde a partir de 90%, amarelo a partir de 60%, cinza com poucas respostas. A resposta antiga pesa menos: metade a cada 42 dias.

## Ajudas durante o treino

- **Barra com a contagem**: certas, erradas e em branco ao lado da barra, menos no simulado, onde ela só mostra o que foi marcado.
- **Tempo por questão** (`js/regras/ritmo.js`): recolhido num ícone. No fim do bloco, a média aparece perto do tempo da prova: 3min20 no BACEN (300 minutos para 90 questões) e 1min50 na ANPD (300 minutos, menos 80 para os dois textos, para 120 itens). Com o app fora da tela, o tempo para.
- **Acertos frágeis** (`js/regras/frageis.js`): o que foi acertado em dúvida ou no chute volta em 3, 7 e 15 dias, até cinco minutos por dia, na tela Hoje. Vai na frente o que pesa mais na prova, artigo da LGPD e do Regimento, prazo e fórmula. Acertou com certeza, sai da fila; errou, vai para o caderno de erros. Nada é guardado à parte: a fila sai do histórico, e por isso é a mesma nos dois aparelhos.
- **Onde estou perdendo ponto**: aos domingos, os três assuntos que mais custaram na semana (parte sem acerto × itens que o assunto deve ter na prova), com a ficha e um treino de 10 questões. Em branco também é ponto perdido. Um erro só não põe um assunto na frente.

## Discursiva guiada

Em cada tema, três etapas: roteiro, parágrafo-chave e texto completo, com o contador de linhas e o espelho ao lado (no celular, recolhido). O que se escreve no caminho fica em `checklist._guia`, no próprio registro da discursiva, e sincroniza com ele. O tempo do relógio depois da última gravação fica só no aparelho: não é edição.

Nada do que se escreve some, nem quando a mesma discursiva está aberta em duas telas:

- **Na digitação**, cada letra vai na hora para uma cópia no aparelho (`localStorage`, `texto:<id>:<janela>`), com a versão do banco de onde a pessoa partiu. O texto é gravado na pausa ou, para quem escreve sem parar, a cada 8 segundos, e então a cópia sai. Recarregar, travar ou ficar sem espaço não apaga nada.
- **Entre telas**, cada registro leva em `checklist._v` o número da última gravação de cada tela que ele já inclui. Uma versão só toma o lugar da outra se conhece tudo o que ela tinha; senão, as duas se juntam frase a frase (`js/regras/juntar.js`), com a avaliação preservada. Parte-se da última versão que as duas conheciam (na memória e, depois de fechar o app, em `meta`, `comum:<id>`): o que um lado apagou sai, o que escreveu entra, e a frase que os dois mudaram no mesmo ponto fica nas duas formas.
- **No envio**, a discursiva só sobe por cima da versão que o aparelho já viu. Se a nuvem tem outra, o app a busca e junta antes, na mesma gravação em que ela chega; o service worker, que não sabe juntar, a deixa na fila. Nas outras tabelas continua valendo a edição mais nova da linha.
- **Na tela aberta**, quem escreveu há menos de dois minutos não muda de etapa no treino guiado, e o relógio só para se ninguém escrever ali por dez minutos.
- **Textos anteriores** do mesmo tema aparecem no fim da tela dele.

Duas janelas do mesmo navegador se avisam (`BroadcastChannel`): o que uma grava, a outra recebe como se viesse de outro aparelho.

## Assuntos do dia

Na tela Hoje, abaixo do resumo da semana, os assuntos da data escolhida na régua (`js/regras/assuntos.js` e `js/plano.js`). Antes de o bloco começar, a conta por assunto vem do mesmo sorteio que ele vai usar. A cor do histórico: verde a partir de 70% (a linha em que o app já manda ler antes de seguir), âmbar de 50% a 69%, vermelho abaixo de 50% (onde a Cebraspe deixa de dar ponto e onde fica o mínimo do BACEN). Com menos de 5 respostas não há porcentagem. Bloco com 5 assuntos ou mais mostra os 4 que mais pesam na prova e guarda os outros numa lista.

O sorteio junta no bloco as questões do mesmo texto de apoio, mas nunca à custa de um assunto que ainda não entrou: é isso que faz o diagnóstico cobrar 20 assuntos em 20 questões.

## Validação automática

`node ferramentas/validar.mjs` confere todos os comentários e explicações e sai com erro se achar:

- texto cortado ou sem pontuação final;
- comentário curto, genérico ou repetido;
- comentário que contradiz o gabarito;
- artigo, parágrafo, inciso ou link que não existe no texto da lei;
- explicação fora do formato, densa demais ou com trecho copiado de prova.

A contradição é achada por uma **leitura independente**: outra pessoa ou IA lê a questão e o comentário sem ver o gabarito e diz que resposta o comentário defende (`ferramentas/leitura-independente.mjs` e `ferramentas/guia-leitura.md`). O validador compara com o gabarito oficial. Comentário mudou, a leitura vence. Falso alarme conferido vai em `acervo/validacao/conferidos.json`.

Tudo isso roda sozinho antes de cada `git push` (`ferramentas/ganchos/pre-push`), e o push é barrado se algo falhar. Numa cópia nova do projeto, ligue com `git config core.hooksPath ferramentas/ganchos`.

## Explicações escritas pelo Antigravity

1. `node ferramentas/preparar-explicacoes.mjs` monta em `acervo/explicacoes/` a fila (assuntos com mais erro, lacunas do edital, depois a ordem do cronograma) e uma oficina com guia, modelos, leis e o material de cada assunto.
2. `node ferramentas/delegar-explicacoes.mjs --quantos=6 --revisor=<modelo>` passa a fila ao `agy`: um escreve, o validador devolve os erros, outra conversa revisa. Só o que passa vai para `ferramentas/explicacoes/`. Se a cota acabar, rode de novo: continua de onde parou. `--mostrar` só mostra os pedidos.
3. Conferência final por pessoa ou por outro modelo, `montar-fichas`, `indexar` e publicação.

O plano para a IA responder dentro do app está em `supabase/plano-ia-no-app.md`.

## Testes

```
node --test testes/*.test.mjs        regras de nota, revisão, sorteio e do validador
python -I acervo/ineditas/conferir.py  questões inéditas de SQL e de conta, por execução
node testes/cobertura.mjs            em que blocos do cronograma faltam questões
node testes/navegador/fluxos.mjs     uso real no Chrome (precisa de: npm i --no-save playwright-core)
node testes/navegador/questao.mjs    citação em bloco, riscar alternativa, menu recolhido e largura da leitura (computador e celular)
node testes/navegador/varredura.mjs  todas as questões, fichas e simulados em tela de celular
node testes/navegador/todas.mjs      cada questão do banco na tela de verdade, em celular e computador (uns 3 minutos)
node testes/navegador/leituras.mjs   do erro até a explicação, na ficha e na lei
node testes/navegador/ficha.mjs      ficha em dois níveis: cabe na tela, índice, trecho da questão, artigos, cores e sem internet
node testes/navegador/treino.mjs     barra com contagem, limpar riscos, tempo, acertos frágeis e a conta do domingo
node testes/navegador/discursiva.mjs discursiva guiada, e os dois jeitos de escrever que já existiam
node testes/navegador/sem-perda.mjs  discursiva: duas janelas, recarregar na última tecla, aparelho sem espaço, notas e textos anteriores
node testes/navegador/defeitos.mjs   os defeitos da rodada de 01/01/2027: toque duplo, backup estragado, leis, campo Artigo, código, teclado
node testes/navegador/risco.mjs      certeza, palpite e "marcar ou deixar em branco?"
node testes/navegador/semaforo.mjs   mini-simulado, resumo de domingo e semáforo
node testes/navegador/assuntos.mjs   assuntos do dia: régua, atalhos, progresso, iPhone e computador
node testes/navegador/temporada.mjs  o cronograma inteiro feito por um aluno fictício (uns 8 minutos)
node testes/navegador/sincronia.mjs  dois aparelhos trocando dados (ligue antes o nuvem-de-teste.mjs; o que instalar está no topo dele)
node testes/navegador/dois-aparelhos.mjs utc  computador e celular na mesma conta: tela parada, sem sinal, servidor fora do ar (precisa da nuvem de teste)
node testes/navegador/atualizacao.mjs ensaio da publicação: aparelhos na versão do ar recebem a desta pasta (precisa da nuvem de teste)
node testes/navegador/publicado.mjs  o site no ar, visto por um celular novo
```

Com o painel em outra porta, ponha `PAINEL=http://localhost:8330/` na frente do comando.

Os testes nunca falam com o Supabase de verdade, menos o `publicado.mjs`, que só tenta um login errado.

As bibliotecas em `lib/` são de terceiros; as licenças estão em `lib/LICENCAS.txt`.
