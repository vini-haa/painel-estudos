-- Painel de Estudos: arquivos privados (banco de provas e seus PDFs)
-- Rode depois do 1-tabelas.sql. Pode rodar de novo sem perder nada.
-- Cada pessoa só acessa a pasta com o próprio id: <seu id>/banco/... e <seu id>/pdf/...

insert into storage.buckets (id, name, public)
values ('acervo', 'acervo', false)
on conflict (id) do nothing;

drop policy if exists "acervo: dono le" on storage.objects;
create policy "acervo: dono le" on storage.objects for select to authenticated
  using (bucket_id = 'acervo' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "acervo: dono envia" on storage.objects;
create policy "acervo: dono envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'acervo' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "acervo: dono troca" on storage.objects;
create policy "acervo: dono troca" on storage.objects for update to authenticated
  using (bucket_id = 'acervo' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'acervo' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "acervo: dono apaga" on storage.objects;
create policy "acervo: dono apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'acervo' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Conferência: deve aparecer 1 linha com publico = false e politicas = 4
select b.id as pasta, b.public as publico,
       (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'acervo:%') as politicas
from storage.buckets b where b.id = 'acervo';
