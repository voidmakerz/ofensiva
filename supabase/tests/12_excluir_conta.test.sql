begin;
select plan(9);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@teste.local');

insert into public.profiles (id, nome, modalidade, foto_path) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Ana', 'musculacao', null),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Bruno', 'boxe',
   'bbbbbbbb-0000-0000-0000-000000000002/55555555-5555-5555-5555-555555555555.jpg');

-- A cria o grupo (admin), B entra; os dois com rotina
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.g1', (select id::text from public.criar_grupo('G1')), false);
select set_config('t.cod1', (select codigo_convite from public.groups where id = current_setting('t.g1')::uuid), false);
select public.definir_rotina('{1,3,5}');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.cod1'));
select public.definir_rotina('{2,4}');

-- Check-ins de A e de B; A reage ao de B e B reage ao de A
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
insert into storage.objects (bucket_id, name, owner_id) values
  ('checkins', current_setting('t.g1') || '/aaaaaaaa-0000-0000-0000-000000000001/11111111-1111-1111-1111-111111111111.jpg', 'aaaaaaaa-0000-0000-0000-000000000001');
select set_config('t.ck_a', (select id::text from public.fazer_checkin('boxe', null,
  current_setting('t.g1') || '/aaaaaaaa-0000-0000-0000-000000000001/11111111-1111-1111-1111-111111111111.jpg', false)), false);
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
insert into storage.objects (bucket_id, name, owner_id) values
  ('checkins', current_setting('t.g1') || '/bbbbbbbb-0000-0000-0000-000000000002/22222222-2222-2222-2222-222222222222.jpg', 'bbbbbbbb-0000-0000-0000-000000000002');
select set_config('t.ck_b', (select id::text from public.fazer_checkin('boxe', null,
  current_setting('t.g1') || '/bbbbbbbb-0000-0000-0000-000000000002/22222222-2222-2222-2222-222222222222.jpg', false)), false);
select public.alternar_reacao(current_setting('t.ck_a')::uuid, '🔥');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select public.alternar_reacao(current_setting('t.ck_b')::uuid, '💪');

-- Admin com outras pessoas no grupo precisa passar o cargo antes
select throws_ok($$select public.preparar_exclusao_conta()$$, 'P0001', 'transfira_admin', 'admin com membros não exclui a conta');

-- B devolve as fotos dele: a do check-in e o avatar
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is(
  (select array_agg(bucket || ':' || caminho order by bucket, caminho) from public.preparar_exclusao_conta()),
  array[
    'avatares:bbbbbbbb-0000-0000-0000-000000000002/55555555-5555-5555-5555-555555555555.jpg',
    'checkins:' || current_setting('t.g1') || '/bbbbbbbb-0000-0000-0000-000000000002/22222222-2222-2222-2222-222222222222.jpg'
  ],
  'B recebe a lista das próprias fotos para remover');

reset role;
select is(has_function_privilege('anon', 'public.preparar_exclusao_conta()', 'execute'), false, 'anon não chama');

-- O Auth apaga o usuário: tudo de B sai junto, e A continua com os próprios dados
delete from auth.users where id = 'bbbbbbbb-0000-0000-0000-000000000002';
select is((select count(*)::int from public.profiles where id = 'bbbbbbbb-0000-0000-0000-000000000002'), 0, 'perfil de B apagado');
select is((select count(*)::int from public.checkins where user_id = 'bbbbbbbb-0000-0000-0000-000000000002'), 0, 'check-ins de B apagados');
select is((select count(*)::int from public.group_members where user_id = 'bbbbbbbb-0000-0000-0000-000000000002'), 0, 'participação de B apagada');
select is((select count(*)::int from public.reacoes where user_id = 'bbbbbbbb-0000-0000-0000-000000000002'), 0, 'reações de B apagadas');
select is((select count(*)::int from public.checkins where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 1, 'check-in de A continua');

-- Quem criou o grupo também pode sair: o grupo fica sem criador
delete from auth.users where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select is((select criado_por from public.groups where id = current_setting('t.g1')::uuid), null, 'grupo fica sem criador');

select * from finish();
rollback;
