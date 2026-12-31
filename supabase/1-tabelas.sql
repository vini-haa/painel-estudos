-- Painel de Estudos: tabelas do Supabase
-- Cole tudo no SQL Editor e clique em Run. Pode rodar de novo sem perder dados.
-- Só guarda o que VOCÊ produz (respostas, erros, textos). Questões e PDFs ficam na pasta privada
-- criada pelo 2-arquivos.sql; leis e fichas ficam no repositório.

-- 1. Sessões: um bloco do dia, um simulado, uma revisão ou treino livre
create table if not exists public.sessoes (
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id            uuid not null,
  tipo          text not null check (tipo in ('bloco', 'simulado', 'revisao', 'livre')),
  concurso      text not null,                 -- 'bacen-2027', 'anpd-2027', 'comum'
  formato       text not null check (formato in ('CE', 'AE', 'misto')),
  bloco_id      text,                          -- bloco do cronograma, ex.: 's01-seg-1'
  questoes      text[] not null default '{}',  -- ids sorteados, na ordem
  iniciada_em   timestamptz not null,
  encerrada_em  timestamptz,
  atualizado_em timestamptz not null,
  recebido_em   timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

-- 2. Tentativas: cada resposta dada. Só entra, nunca muda.
create table if not exists public.tentativas (
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id            uuid not null,
  sessao_id     uuid,
  questao_id    text not null,
  concurso      text not null,
  formato       text not null check (formato in ('CE', 'AE')),
  resposta      text check (resposta in ('A', 'B', 'C', 'D', 'E')),  -- nulo = em branco
  correta       boolean,                                             -- nulo = em branco
  chute         boolean not null default false,
  tempo_seg     integer check (tempo_seg >= 0),
  respondida_em timestamptz not null,
  recebido_em   timestamptz not null default clock_timestamp(),
  primary key (user_id, id),
  check ((resposta is null) = (correta is null)),
  check (formato = 'AE' or resposta is null or resposta in ('C', 'E'))
);

-- 3. Caderno de erros: o que você escreve sobre cada erro
create table if not exists public.erros (
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id            text not null,                 -- id da questão, ou 'manual-<uuid>'
  questao_id    text,
  disciplina    text not null,
  topico        text,
  motivo        text,
  anotacao      text,
  regra         text,                          -- a regra certa, nas suas palavras
  criado_em     timestamptz not null,
  excluido      boolean not null default false,
  atualizado_em timestamptz not null,
  recebido_em   timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

-- 4. Revisões de erro: só entra. Datas, etapa e reincidência são calculadas a partir daqui.
create table if not exists public.revisoes (
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id            uuid not null,
  erro_id       text not null,
  tentativa_id  uuid,
  acertou       boolean not null,
  feita_em      timestamptz not null,
  recebido_em   timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

-- 5. Discursivas
create table if not exists public.discursivas (
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id            uuid not null,
  tema_id       text not null,
  concurso      text not null,
  tipo          text not null check (tipo in ('redacao', 'situacao_problema', 'questao')),
  meio          text not null default 'digitado' check (meio in ('digitado', 'papel')),
  texto         text,
  linhas        smallint check (linhas between 0 and 60),
  limite_linhas smallint not null,
  tempo_seg     integer check (tempo_seg >= 0),
  nota_conteudo numeric(4, 2) check (nota_conteudo between 0 and 20),
  erros_lingua  smallint check (erros_lingua >= 0),
  checklist     jsonb not null default '{}',
  iniciada_em   timestamptz not null,
  encerrada_em  timestamptz,
  excluido      boolean not null default false,
  atualizado_em timestamptz not null,
  recebido_em   timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

-- 6. Ajustes: horas por dia, motivos de erro, caracteres por linha, tema
create table if not exists public.ajustes (
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id            text not null default 'geral',
  dados         jsonb not null default '{}',
  atualizado_em timestamptz not null,
  recebido_em   timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

-- Hora de chegada sempre do servidor: é o marcador que cada aparelho usa para buscar novidades
create or replace function public.marcar_chegada() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.recebido_em := clock_timestamp();
  return new;
end $$;

-- Nas tabelas editáveis vale a edição mais recente. Um aparelho que ficou offline
-- com uma versão antiga não sobrescreve a nova.
create or replace function public.manter_mais_recente() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.atualizado_em < old.atualizado_em then
    return null;
  end if;
  return new;
end $$;

-- Segurança: cada pessoa só enxerga e grava as próprias linhas
do $$
declare
  t text;
  editavel boolean;
begin
  foreach t in array array['sessoes', 'tentativas', 'erros', 'revisoes', 'discursivas', 'ajustes'] loop
    editavel := t not in ('tentativas', 'revisoes');

    execute format('create index if not exists %I on public.%I (user_id, recebido_em)', t || '_chegada', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select, insert on table public.%I to authenticated', t);

    execute format('drop policy if exists "dono le" on public.%I', t);
    execute format('create policy "dono le" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('drop policy if exists "dono insere" on public.%I', t);
    execute format('create policy "dono insere" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);

    execute format('drop trigger if exists b_chegada on public.%I', t);
    execute format('create trigger b_chegada before insert or update on public.%I for each row execute function public.marcar_chegada()', t);

    if editavel then
      execute format('grant update on table public.%I to authenticated', t);
      execute format('drop policy if exists "dono altera" on public.%I', t);
      execute format('create policy "dono altera" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
      execute format('drop trigger if exists a_mais_recente on public.%I', t);
      execute format('create trigger a_mais_recente before update on public.%I for each row execute function public.manter_mais_recente()', t);
    end if;
  end loop;
end $$;

-- Conferência: devem aparecer 6 linhas, todas com rls = true
select relname as tabela, relrowsecurity as rls
from pg_class
where relnamespace = 'public'::regnamespace
  and relname in ('sessoes', 'tentativas', 'erros', 'revisoes', 'discursivas', 'ajustes')
order by 1;
