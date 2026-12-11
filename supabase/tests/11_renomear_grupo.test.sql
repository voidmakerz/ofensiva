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

-- A cria o grupo (admin) e B entra (membro); C não tem grupo
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.g1', (select id::text from public.criar_grupo('Galera')), false);
select set_config('t.cod1', (select codigo_convite from public.groups where id = current_setting('t.g1')::uuid), false);
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.cod1'));

select throws_ok($$select public.renomear_grupo('Nome do Bruno')$$, 'P0001', 'nao_admin', 'membro não renomeia');

select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select throws_ok($$select public.renomear_grupo('Sem grupo')$$, 'P0001', 'sem_grupo', 'quem não tem grupo não renomeia');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is(public.renomear_grupo('  Ofensiva da Firma  '), 'Ofensiva da Firma', 'admin renomeia e o nome é aparado');
select is(
  (select nome from public.groups where id = current_setting('t.g1')::uuid),
  'Ofensiva da Firma', 'o nome novo fica salvo');
select throws_ok($$select public.renomear_grupo('   ')$$, 'P0001', 'nome_invalido', 'nome em branco é recusado');
select throws_ok(format($$select public.renomear_grupo(%L)$$, repeat('a', 41)), 'P0001', 'nome_invalido', 'nome acima de 40 é recusado');
select throws_ok($$select public.renomear_grupo(null)$$, 'P0001', 'nome_invalido', 'nome nulo é recusado');

reset role;
select is(has_function_privilege('anon', 'public.renomear_grupo(text)', 'execute'), false, 'anon não renomeia');

select * from finish();
rollback;
