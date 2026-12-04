begin;
select plan(23);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@teste.local');
insert into public.profiles (id, nome, modalidade) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Ana', 'outra'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Bruno', 'outra');

select ok((select relrowsecurity from pg_class where oid = 'public.medalhas'::regclass), 'RLS em medalhas');
select ok((select relrowsecurity from pg_class where oid = 'public.recompensas'::regclass), 'RLS em recompensas');
select ok(not has_function_privilege('anon', 'public.criar_recompensa(text, smallint)', 'execute'), 'anon não cria recompensa');

-- O servidor (chave secreta = service_role) grava medalhas e liberações.
set local role service_role;
select lives_ok(
  $$insert into public.medalhas (user_id, codigo) values ('aaaaaaaa-0000-0000-0000-000000000001', 'primeiro_checkin'), ('bbbbbbbb-0000-0000-0000-000000000002', 'ofensiva_2')$$,
  'o servidor grava medalhas');
select throws_ok(
  $$insert into public.medalhas (user_id, codigo) values ('aaaaaaaa-0000-0000-0000-000000000001', 'ofensiva_3')$$,
  '23514', null, 'só os códigos de medalha do documento');
reset role;

-- A pessoa só lê as próprias medalhas e não grava.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is((select count(*) from public.medalhas), 1::bigint, 'A vê só a própria medalha');
select throws_ok(
  $$insert into public.medalhas (user_id, codigo) values ('aaaaaaaa-0000-0000-0000-000000000001', 'ofensiva_52')$$,
  '42501', null, 'a pessoa não grava medalha');

-- Recompensas: criar com validação.
select throws_ok($$select public.criar_recompensa('', 8::smallint)$$, 'recompensa_invalida', 'descrição vazia');
select throws_ok($$select public.criar_recompensa(repeat('x', 81), 8::smallint)$$, 'recompensa_invalida', 'descrição longa');
select throws_ok($$select public.criar_recompensa('Tênis', 0::smallint)$$, 'recompensa_invalida', 'zero semanas');
select throws_ok($$select public.criar_recompensa('Tênis', 521::smallint)$$, 'recompensa_invalida', 'semanas demais');
select set_config('t.r1', (select id::text from public.criar_recompensa('  Tênis novo  ', 8::smallint)), false);
select is((select descricao from public.recompensas where id = current_setting('t.r1')::uuid), 'Tênis novo', 'cria com a descrição sem espaços nas pontas');
select throws_ok(
  format('select public.cumprir_recompensa(%L)', current_setting('t.r1')),
  'recompensa_nao_liberada', 'não marca como cumprida antes de liberar');
select throws_ok(
  format('update public.recompensas set liberada_em = now() where id = %L', current_setting('t.r1')),
  '42501', null, 'a pessoa não libera a própria recompensa');

-- B não vê nem mexe nas recompensas de A.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is((select count(*) from public.recompensas), 0::bigint, 'B não vê as recompensas de A');
select throws_ok(
  format('select public.apagar_recompensa(%L)', current_setting('t.r1')),
  'recompensa_invalida', 'B não apaga a recompensa de A');
select throws_ok(
  format('select public.cumprir_recompensa(%L)', current_setting('t.r1')),
  'recompensa_invalida', 'B não marca a recompensa de A');

-- O servidor libera; A marca como cumprida uma vez.
reset role;
set local role service_role;
update public.recompensas set liberada_em = now() where id = current_setting('t.r1')::uuid;
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(format('select public.cumprir_recompensa(%L)', current_setting('t.r1')), 'A marca como cumprida');
select isnt((select cumprida_em from public.recompensas where id = current_setting('t.r1')::uuid), null, 'cumprida_em preenchido');
select throws_ok(
  format('select public.cumprir_recompensa(%L)', current_setting('t.r1')),
  'ja_cumprida', 'não marca duas vezes');

-- Apagar.
select lives_ok(format('select public.apagar_recompensa(%L)', current_setting('t.r1')), 'A apaga a própria recompensa');
select is((select count(*) from public.recompensas), 0::bigint, 'a recompensa sumiu');

-- No máximo 50 por pessoa.
reset role;
insert into public.recompensas (user_id, descricao, semanas)
select 'aaaaaaaa-0000-0000-0000-000000000001', 'R' || n, 4 from generate_series(1, 50) n;
set local role authenticated;
select throws_ok($$select public.criar_recompensa('Mais uma', 4::smallint)$$, 'limite_recompensas', 'no máximo 50 recompensas');

select * from finish();
rollback;
