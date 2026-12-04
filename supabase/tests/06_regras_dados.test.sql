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

set local role authenticated;

-- A cria o grupo e define a rotina; B entra, define a rotina e depois sai.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.codigo', (select codigo_convite from public.criar_grupo('Galera')), false);
select public.definir_rotina('{1,2,3}');

select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.codigo'));
select public.definir_rotina('{1,3}');
select public.sair_do_grupo();

-- C tem outro grupo.
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select set_config('t.codigo_c', (select codigo_convite from public.criar_grupo('Outro')), false);
select public.definir_rotina('{2,4}');

-- B entra no grupo de C e, depois, muda a rotina (inserida direto: definir_rotina no mesmo dia só substitui).
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.codigo_c'));
reset role;
insert into public.rotinas (user_id, dias, vale_a_partir_de)
  values ('bbbbbbbb-0000-0000-0000-000000000002', '{5,6}', public.hoje_sp() + 7);
set local role authenticated;

-- A: lê a rotina e a saída de quem saiu; não lê a de outro grupo.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is(
  (select array_agg(dias::text) from public.rotinas where user_id = 'bbbbbbbb-0000-0000-0000-000000000002'),
  array['{1,3}'], 'o grupo lê só a rotina que o ex-membro tinha até sair, não as de depois');
select is(
  (select count(*) from public.rotinas where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  1::bigint, 'a pessoa lê a própria rotina');
select isnt(
  (select saiu_em from public.group_members where user_id = 'bbbbbbbb-0000-0000-0000-000000000002'),
  null, 'o grupo vê quando o ex-membro saiu');
select is(
  (select count(*) from public.rotinas where user_id = 'cccccccc-0000-0000-0000-000000000003'),
  0::bigint, 'quem é de outro grupo continua invisível');

-- C: lê a rotina do novo colega B (as duas), mas não a de A.
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select is(
  (select count(*) from public.rotinas where user_id = 'bbbbbbbb-0000-0000-0000-000000000002'),
  2::bigint, 'o grupo atual lê todas as rotinas do membro ativo');
select is(
  (select count(*) from public.rotinas where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  0::bigint, 'outro grupo não lê rotinas alheias');

-- B, que saiu de A, não lê mais a rotina de A.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is(
  (select count(*) from public.rotinas where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  0::bigint, 'quem saiu não lê mais as rotinas do grupo antigo');

-- Anônimo não lê nada.
reset role;
set local role anon;
select throws_ok('select count(*) from public.rotinas', '42501', null, 'anônimo não lê rotinas');

select * from finish();
rollback;
