# Plano: "Perguntar à IA" sem sair do app

Situação: **planejado, não construído**. Hoje o botão leva a questão pronta para Claude, ChatGPT ou Gemini. A ideia é a resposta aparecer numa gaveta do próprio app, com a chave guardada no servidor e a resposta reaproveitada.

## Como funciona

1. A pessoa responde à questão e toca em **Explicar com IA**. A gaveta de leitura abre, a mesma que hoje mostra a lei e a ficha.
2. O app procura a resposta no aparelho. Se já existe, mostra na hora, até sem internet.
3. Senão, chama a função `explicar` no Supabase, com o login da pessoa.
4. A função procura no banco (tabela `respostas_ia`). Se alguém do projeto já pediu a mesma coisa, devolve sem gastar.
5. Senão, a função chama a IA com a chave secreta e repassa o texto conforme ele é escrito. No fim, guarda no banco, e o app guarda no aparelho.

O navegador nunca vê a chave: ela existe só nos *secrets* do Supabase. O GitHub também não.

## O que vai para a IA

Enunciado, alternativas, gabarito oficial, resposta marcada, o comentário que já existe e a explicação do assunto. Não vão nome, e-mail nem histórico. O comentário e a explicação servem de base e reduzem invenção.

O pedido fixa as regras: explicar do zero em até 400 palavras, dizer que palavra decide o item (ou por que cada alternativa cai), não contrariar o gabarito em silêncio (se ele parecer errado, dizer) e não citar artigo que não esteja no material.

A resposta aparece com o aviso "Escrita por IA, pode errar. Vale o gabarito oficial" e um botão **Isto está errado**, que apaga a resposta guardada e marca a questão para conferência.

## Cache: uma vez por questão

- **Chave do cache:** hash de enunciado + alternativas + gabarito + comentário + resposta marcada + versão do pedido + modelo, calculado **na função**. Se a questão ou o comentário mudar, a resposta velha deixa de valer sozinha. Como o hash sai do próprio conteúdo, ninguém consegue trocar a resposta de outra questão.
- **Item de Certo ou Errado:** no máximo 3 respostas por questão (marcou certo, errado ou deixou em branco). De A a E: até 6.
- **Pergunta livre** ("mas e se fosse…?"): sem cache, com limite por dia.
- O cache de prompt do provedor não compensa aqui: o texto fixo é curto e os pedidos são espaçados.

```sql
-- supabase/3-ia.sql (a escrever na construção)
create table public.respostas_ia (
  chave text primary key, questao_id text not null, modelo text not null, texto text not null,
  criada_em timestamptz not null default now(), criada_por uuid references auth.users (id) on delete set null
);
create table public.uso_ia (user_id uuid not null references auth.users (id) on delete cascade, dia date not null default current_date, pedidos int not null default 0, primary key (user_id, dia));
-- RLS nas duas: quem está logado lê respostas_ia e o próprio uso; só a função grava
```

## Proteção

- **Fechar o cadastro é obrigatório antes de ligar.** Com "Allow new users to sign up" aberto, um estranho cria conta e gasta os seus créditos.
- A função exige login: `verify_jwt` ligado (é o padrão) e conferência do usuário dentro dela.
- Limite por pessoa e por dia (sugestão: 40 explicações e 10 perguntas livres), contado em `uso_ia`.
- Teto de gasto mensal no site do provedor. É a última barreira, se tudo o mais falhar.
- Tamanho máximo do pedido, e só as origens do app: `https://vini-haa.github.io` e `http://localhost:8321`.
- A chave da IA é colada pela pessoa dona do projeto no painel do Supabase. Nunca em conversa, arquivo ou repositório.

## Limites do Supabase grátis

150 segundos por pedido, 2 segundos de processamento (esperar a IA não conta) e 256 MB. Uma explicação leva de 10 a 30 segundos, então cabe com folga.

## Quanto custa

Estimativa por explicação nova: cerca de 3.300 tokens de entrada e 1.500 de saída. A repetida custa zero.

| Modelo | Por explicação | 450 até a prova (30 por semana) |
|---|---|---|
| Claude Opus 5.6 | US$ 0,043 | US$ 19 |
| Claude Sonnet 5.6 | US$ 0,022 | US$ 10 |
| Claude Haiku 5.5 | US$ 0,001 | US$ 0,50 |
| Gemini Carbon | US$ 0,043 | US$ 19 |
| Gemini 3.5 Flash-Lite | US$ 0,005 | US$ 2, ou zero na faixa gratuita |

Preços oficiais consultados em 31/12/2026. Na faixa gratuita do Gemini, o Google usa o conteúdo para melhorar os produtos dele. Planos Claude Max, Ultra e Team incluem créditos mensais de API. A API do Claude não tem faixa gratuita, e a compra mínima é de US$ 5.

O modelo fica numa configuração da função, então dá para trocar sem publicar o app de novo. Antes de escolher, vale um teste com 20 questões em que a pessoa errou, comparando dois modelos às cegas.

## Etapas

1. Pessoa dona do projeto: fechar o cadastro, escolher o provedor, criar a chave, definir o teto de gasto e colar a chave em Edge Functions > Secrets.
2. Escrever `supabase/3-ia.sql` e a função `supabase/functions/explicar/`, com testes numa IA de mentira (cache, limite, login vencido, queda no meio do texto).
3. Gaveta no app: texto chegando aos poucos, cancelar, tentar de novo, mostrar a guardada sem internet. O botão atual, que leva para outro app, continua como alternativa.
4. Publicar a função pelo editor do painel do Supabase ou pela linha de comando. O editor não guarda versões, por isso o código oficial é o deste repositório.
5. Teste das 20 questões, escolha do modelo e publicação do app.

## Decisões que faltam

- Provedor e modelo.
- Limite por dia.
- Se a explicação considera a resposta marcada (melhor, até 6 versões por questão) ou é uma só por questão (mais barata).
