begin;
select plan(11);

-- A já tem perfil; E ainda não.
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@teste.local'),
  ('eeeeeeee-0000-0000-0000-000000000005', 'e@teste.local');

insert into public.profiles (id, nome, modalidade) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Ana', 'musculacao'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Bruno', 'boxe');

set local role authenticated;

-- E cria o próprio perfil
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-0000-0000-0000-000000000005","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.profiles (id, nome, modalidade, criado_em) values ('eeeeeeee-0000-0000-0000-000000000005', 'Eva', 'boxe', '2000-01-01')$$,
  '42501', null, 'insert com criado_em negado');
select throws_ok(
  $$insert into public.profiles (id, nome, modalidade, foto_path) values ('eeeeeeee-0000-0000-0000-000000000005', 'Eva', 'boxe', 'aaaaaaaa-0000-0000-0000-000000000001/0b1c2d3e-0000-4000-8000-000000000001.jpg')$$,
  '23514', null, 'insert com foto na pasta de outro negado');
select lives_ok(
  $$insert into public.profiles (id, nome, modalidade, foto_path) values ('eeeeeeee-0000-0000-0000-000000000005', 'Eva', 'boxe', 'eeeeeeee-0000-0000-0000-000000000005/0b1c2d3e-0000-4000-8000-000000000001.jpg')$$,
  'insert com foto na própria pasta');

-- A altera o próprio perfil
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$update public.profiles set criado_em = '2000-01-01' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '42501', null, 'update de criado_em negado');
select throws_ok(
  $$update public.profiles set foto_path = 'bbbbbbbb-0000-0000-0000-000000000002/0b1c2d3e-0000-4000-8000-000000000001.jpg' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '23514', null, 'foto na pasta de outro negada');
select throws_ok(
  $$update public.profiles set foto_path = 'aaaaaaaa-0000-0000-0000-000000000001/../bbbbbbbb-0000-0000-0000-000000000002/0b1c2d3e-0000-4000-8000-000000000001.jpg' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '23514', null, 'foto com subpasta negada');
select throws_ok(
  $$update public.profiles set foto_path = 'aaaaaaaa-0000-0000-0000-000000000001/foto.png' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '23514', null, 'foto fora do formato {id}/{uuid}.jpg negada');
select lives_ok(
  $$update public.profiles set foto_path = 'aaaaaaaa-0000-0000-0000-000000000001/0b1c2d3e-0000-4000-8000-000000000001.jpg' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'foto na própria pasta aceita');
select lives_ok(
  $$update public.profiles set foto_path = null where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'remover a foto aceito');

-- Upsert no formato do PostgREST (on conflict do update com as colunas enviadas)
select lives_ok(
  $$insert into public.profiles (id, nome, modalidade, foto_path)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 'Ana Paula', 'boxe', 'aaaaaaaa-0000-0000-0000-000000000001/0b1c2d3e-0000-4000-8000-000000000002.jpg')
    on conflict (id) do update set
      id = excluded.id, nome = excluded.nome, modalidade = excluded.modalidade, foto_path = excluded.foto_path$$,
  'upsert do próprio perfil aceito');
select is(
  (select nome || '|' || modalidade from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  'Ana Paula|boxe', 'upsert gravou nome e modalidade');

select * from finish();
rollback;
