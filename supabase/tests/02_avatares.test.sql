begin;
select plan(8);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@teste.local'),
  ('cccccccc-0000-0000-0000-000000000003', 'c@teste.local');

insert into public.profiles (id, nome, modalidade) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Ana', 'musculacao'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Bruno', 'boxe'),
  ('cccccccc-0000-0000-0000-000000000003', 'Carla', 'outra');

select is((select public from storage.buckets where id = 'avatares'), false, 'bucket avatares é privado');

-- A cria o grupo e B entra
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.codigo', (select codigo_convite from public.criar_grupo('Galera')), false);
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok($$select public.entrar_no_grupo(current_setting('t.codigo'))$$, 'B entra no grupo');

-- A envia na própria pasta
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values ('avatares', 'aaaaaaaa-0000-0000-0000-000000000001/x.jpg', 'aaaaaaaa-0000-0000-0000-000000000001')$$,
  'A envia na própria pasta');
select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values ('avatares', 'bbbbbbbb-0000-0000-0000-000000000002/x.jpg', 'aaaaaaaa-0000-0000-0000-000000000001')$$,
  '42501', null, 'A não envia na pasta de B');
select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values ('avatares', 'x.jpg', 'aaaaaaaa-0000-0000-0000-000000000001')$$,
  '42501', null, 'A não envia na raiz');
select is((select count(*) from storage.objects where bucket_id = 'avatares'), 1::bigint, 'A lê o próprio arquivo');

-- B (mesmo grupo) lê (exclusão direta em storage.objects é bloqueada por trigger; delete é testado via API)
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is((select count(*) from storage.objects where name = 'aaaaaaaa-0000-0000-0000-000000000001/x.jpg'), 1::bigint, 'B (mesmo grupo) lê o arquivo de A');

-- C (fora) não vê
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select is((select count(*) from storage.objects where name = 'aaaaaaaa-0000-0000-0000-000000000001/x.jpg'), 0::bigint, 'C (fora do grupo) não lê');


select * from finish();
rollback;
