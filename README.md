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
4. Inéditas vão em `acervo/ineditas/fonte/*.txt`; rode `node ferramentas/montar-ineditas.mjs`.
5. Segundo par de olhos: outra pessoa (ou agente) responde às cegas e depois confere os comentários, seguindo `ferramentas/guia-auditoria.md`.
6. `node ferramentas/reservar-simulados.mjs --gravar` tranca questões novas para os simulados do cronograma e mantém as que já estavam. Rode antes de começar a usar o lote: escolher de novo (`--refazer=<simulado>`) pode trancar questão já respondida.
7. `node ferramentas/montar-banco.mjs` monta tudo e falha se houver referência quebrada. Na abertura seguinte, o painel deste computador manda para a conta só o que mudou. Sem conta, o arquivo `acervo/lotes/questoes.json` pode ser importado em Ajustes, em qualquer aparelho.

Questão com dúvida no gabarito fica com `situacao: "conferir"` e não entra em sorteio. Correções feitas à mão, por questão, ficam em `acervo/bruto/ajustes.json`.

## Mudar textos

- Fichas: o resumo de cada assunto fica em `ferramentas/fichas/*.md` e a explicação passo a passo, em `ferramentas/explicacoes/*.md`, com o mesmo `## assunto`. Rode `node ferramentas/montar-fichas.mjs`. Na explicação, `?> pergunta :: resposta` vira um "Teste-se" com a resposta escondida.
- Leis: `python -I ferramentas/importar-lei.py <pasta com os originais>`. A data da conferência fica em `ferramentas/leis.json`.
- Cronograma: edite o plano em `ferramentas/gerar-cronograma.mjs` e rode o arquivo. Ele avisa se algum tópico do edital ficar sem dia.
- Outro concurso: um arquivo novo em `conteudo/concursos/`, com formato, pesos e mínimos, e as disciplinas que faltarem na taxonomia.

**Depois de qualquer mudança no app**, rode `node ferramentas/indexar.mjs` antes do commit: é ele que faz os aparelhos receberem a versão nova. O GitHub Pages publica a cada push na `main`; alguns minutos depois, `node testes/navegador/publicado.mjs` confere o que está no ar.

## Testes

```
node --test testes/*.test.mjs        regras de nota, revisão e sorteio
python -I acervo/ineditas/conferir.py  questões inéditas de SQL e de conta, por execução
node testes/cobertura.mjs            em que blocos do cronograma faltam questões
node testes/navegador/fluxos.mjs     uso real no Chrome (precisa de: npm i --no-save playwright-core)
node testes/navegador/varredura.mjs  todas as questões, fichas e simulados em tela de celular
node testes/navegador/leituras.mjs   do erro até a explicação, na ficha e na lei
node testes/navegador/sincronia.mjs  dois aparelhos trocando dados (ligue antes o nuvem-de-teste.mjs; o que instalar está no topo dele)
node testes/navegador/publicado.mjs  o site no ar, visto por um celular novo
```

Os testes nunca falam com o Supabase de verdade, menos o `publicado.mjs`, que só tenta um login errado.

As bibliotecas em `lib/` são de terceiros; as licenças estão em `lib/LICENCAS.txt`.
