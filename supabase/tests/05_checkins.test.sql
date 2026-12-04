begin;
select plan(38);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@teste.local'),
  ('cccccccc-0000-0000-0000-000000000003', 'c@teste.local'),
  ('eeeeeeee-0000-0000-0000-000000000005', 'e@teste.local'),
  ('ffffffff-0000-0000-0000-000000000006', 'f@teste.local');

insert into public.profiles (id, nome, modalidade) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Ana', 'musculacao'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Bruno', 'boxe'),
  ('cccccccc-0000-0000-0000-000000000003', 'Carla', 'outra'),
  ('eeeeeeee-0000-0000-0000-000000000005', 'Edu', 'outra'),
  ('ffffffff-0000-0000-0000-000000000006', 'Fabi', 'outra');

select is((select public from storage.buckets where id = 'checkins'), false, 'bucket checkins é privado');

-- A e B no grupo G1; C e E no grupo G2; F sem grupo
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.g1', (select id::text from public.criar_grupo('G1')), false);
select set_config('t.cod1', (select codigo_convite from public.groups where id = current_setting('t.g1')::uuid), false);
select public.definir_rotina('{1,3,5}');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.cod1'));
select public.definir_rotina('{2,4}');
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select set_config('t.g2', (select id::text from public.criar_grupo('G2')), false);
select set_config('t.cod2', (select codigo_convite from public.groups where id = current_setting('t.g2')::uuid), false);
select public.definir_rotina('{1,2}');
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-0000-0000-0000-000000000005","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.cod2'));

-- Uploads simulados (cada um na própria pasta {grupo}/{usuario}/)
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  format($$insert into storage.objects (bucket_id, name, owner_id) values ('checkins', %L, 'aaaaaaaa-0000-0000-0000-000000000001')$$,
    current_setting('t.g1') || '/aaaaaaaa-0000-0000-0000-000000000001/11111111-1111-1111-1111-111111111111.jpg'),
  'A envia na própria pasta');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  format($$insert into storage.objects (bucket_id, name, owner_id) values ('checkins', %L, 'bbbbbbbb-0000-0000-0000-000000000002')$$,
    current_setting('t.g1') || '/bbbbbbbb-0000-0000-0000-000000000002/22222222-2222-2222-2222-222222222222.jpg'),
  'B envia na própria pasta');
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  format($$insert into storage.objects (bucket_id, name, owner_id) values ('checkins', %L, 'cccccccc-0000-0000-0000-000000000003')$$,
    current_setting('t.g2') || '/cccccccc-0000-0000-0000-000000000003/33333333-3333-3333-3333-333333333333.jpg'),
  'C envia na própria pasta do G2');
select throws_ok(
  format($$insert into storage.objects (bucket_id, name, owner_id) values ('checkins', %L, 'cccccccc-0000-0000-0000-000000000003')$$,
    current_setting('t.g1') || '/cccccccc-0000-0000-0000-000000000003/44444444-4444-4444-4444-444444444444.jpg'),
  '42501', null, 'C não envia na pasta do G1');

-- A: check-in com comentário aparado
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.ck_a', (select id::text from public.fazer_checkin('boxe', '  treino bom  ',
  current_setting('t.g1') || '/aaaaaaaa-0000-0000-0000-000000000001/11111111-1111-1111-1111-111111111111.jpg', false)), false);
select is((select data_local from public.checkins where id = current_setting('t.ck_a')::uuid), public.hoje_sp(), 'check-in grava data_local = hoje_sp()');
select is((select comentario from public.checkins where id = current_setting('t.ck_a')::uuid), 'treino bom', 'comentário é aparado');
select throws_ok(
  format($$select public.fazer_checkin('boxe', null, %L, false)$$,
    current_setting('t.g1') || '/aaaaaaaa-0000-0000-0000-000000000001/11111111-1111-1111-1111-111111111111.jpg'),
  'P0001', 'ja_fez_checkin', 'segundo check-in no mesmo dia é recusado');

-- Sem grupo / sem rotina
select set_config('request.jwt.claims', '{"sub":"ffffffff-0000-0000-0000-000000000006","role":"authenticated"}', true);
select throws_ok(
  $$select public.fazer_checkin('boxe', null, 'x/y/11111111-1111-1111-1111-111111111111.jpg', false)$$,
  'P0001', 'sem_grupo', 'sem grupo');
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-0000-0000-0000-000000000005","role":"authenticated"}', true);
select throws_ok(
  format($$select public.fazer_checkin('boxe', null, %L, false)$$,
    current_setting('t.g2') || '/eeeeeeee-0000-0000-0000-000000000005/55555555-5555-5555-5555-555555555555.jpg'),
  'P0001', 'sem_rotina', 'sem rotina');

-- B: validações
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok(
  format($$select public.fazer_checkin('boxe', null, %L, false)$$,
    current_setting('t.g1') || '/aaaaaaaa-0000-0000-0000-000000000001/11111111-1111-1111-1111-111111111111.jpg'),
  'P0001', 'foto_invalida', 'foto na pasta de outra pessoa');
select throws_ok(
  format($$select public.fazer_checkin('boxe', null, %L, false)$$,
    current_setting('t.g2') || '/cccccccc-0000-0000-0000-000000000003/33333333-3333-3333-3333-333333333333.jpg'),
  'P0001', 'foto_invalida', 'foto de outro grupo');
select throws_ok(
  format($$select public.fazer_checkin('boxe', null, %L, false)$$,
    current_setting('t.g1') || '/bbbbbbbb-0000-0000-0000-000000000002/22222222-2222-2222-2222-222222222222'),
  'P0001', 'foto_invalida', 'caminho sem .jpg');
select throws_ok(
  format($$select public.fazer_checkin('boxe', null, %L, false)$$,
    current_setting('t.g1') || '/bbbbbbbb-0000-0000-0000-000000000002/99999999-9999-9999-9999-999999999999.jpg'),
  'P0001', 'foto_invalida', 'arquivo não enviado');
select throws_ok(
  format($$select public.fazer_checkin('corrida', null, %L, false)$$,
    current_setting('t.g1') || '/bbbbbbbb-0000-0000-0000-000000000002/22222222-2222-2222-2222-222222222222.jpg'),
  'P0001', 'modalidade_invalida', 'modalidade fora da lista');
select throws_ok(
  format($$select public.fazer_checkin('boxe', %L, %L, false)$$, repeat('x', 281),
    current_setting('t.g1') || '/bbbbbbbb-0000-0000-0000-000000000002/22222222-2222-2222-2222-222222222222.jpg'),
  'P0001', 'comentario_invalido', 'comentário com 281 caracteres');
select set_config('t.ck_b', (select id::text from public.fazer_checkin('musculacao', '   ',
  current_setting('t.g1') || '/bbbbbbbb-0000-0000-0000-000000000002/22222222-2222-2222-2222-222222222222.jpg', true)), false);
select is((select comentario from public.checkins where id = current_setting('t.ck_b')::uuid), null, 'comentário em branco vira null');

-- Visibilidade
select is((select count(*) from public.checkins where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 1::bigint, 'B vê o check-in de A');
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select is((select count(*) from public.checkins), 0::bigint, 'C não vê check-ins do G1');
select is((select count(*) from storage.objects where bucket_id = 'checkins' and name like current_setting('t.g1') || '/%'), 0::bigint, 'C não vê fotos do G1');

-- Reações
select throws_ok(
  format($$select public.alternar_reacao(%L, '🔥')$$, current_setting('t.ck_a')),
  'P0001', 'checkin_invalido', 'C não reage a check-in de outro grupo');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is(public.alternar_reacao(current_setting('t.ck_a')::uuid, '🔥'), true, 'B reage: adiciona');
select is((select count(*) from public.reacoes), 1::bigint, 'B vê a reação');
select is(public.alternar_reacao(current_setting('t.ck_a')::uuid, '🔥'), false, 'B reage de novo: remove');
select is((select count(*) from public.reacoes where checkin_id = current_setting('t.ck_a')::uuid and user_id = 'bbbbbbbb-0000-0000-0000-000000000002'), 0::bigint, 'a reação de B some depois de remover');
select is(public.alternar_reacao(current_setting('t.ck_a')::uuid, '🔥'), true, 'B reage de novo em sequência: adiciona');
select is((select count(*) from public.reacoes where checkin_id = current_setting('t.ck_a')::uuid and user_id = 'bbbbbbbb-0000-0000-0000-000000000002'), 1::bigint, 'a sequência de alternâncias deixa uma só reação');
select throws_ok(
  format($$select public.alternar_reacao(%L, '😀')$$, current_setting('t.ck_a')),
  'P0001', 'emoji_invalido', 'emoji fora da lista');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  format($$select public.alternar_reacao(%L, '🔥')$$, current_setting('t.ck_a')),
  'P0001', 'checkin_proprio', 'A não reage ao próprio check-in');

-- Remoção de B: perde a visão de A, mantém a própria; A continua vendo B
select public.remover_membro('bbbbbbbb-0000-0000-0000-000000000002');
select is((select count(*) from public.checkins where user_id = 'bbbbbbbb-0000-0000-0000-000000000002'), 1::bigint, 'A continua vendo o check-in de B');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is((select count(*) from public.checkins where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 0::bigint, 'B removido não vê mais A');
select is((select count(*) from public.checkins where user_id = 'bbbbbbbb-0000-0000-0000-000000000002'), 1::bigint, 'B removido vê o próprio check-in');

-- Escrita direta é negada
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  format($$insert into public.checkins (user_id, group_id, data_local, modalidade, foto_path) values ('aaaaaaaa-0000-0000-0000-000000000001', %L, '2020-01-01', 'boxe', 'x')$$, current_setting('t.g1')::uuid),
  '42501', null, 'insert direto em checkins negado');
select throws_ok(
  format($$insert into public.reacoes (checkin_id, user_id, emoji) values (%L, 'aaaaaaaa-0000-0000-0000-000000000001', '🔥')$$, current_setting('t.ck_b')),
  '42501', null, 'insert direto em reacoes negado');

-- Limpeza de fotos: foto referenciada por check-in não some; a não referenciada da própria pasta some
set local storage.allow_delete_query = 'true';
select lives_ok(
  format($$insert into storage.objects (bucket_id, name, owner_id) values ('checkins', %L, 'aaaaaaaa-0000-0000-0000-000000000001')$$,
    current_setting('t.g1') || '/aaaaaaaa-0000-0000-0000-000000000001/66666666-6666-6666-6666-666666666666.jpg'),
  'A envia uma foto que não vira check-in');
delete from storage.objects where bucket_id = 'checkins' and name in (
  current_setting('t.g1') || '/aaaaaaaa-0000-0000-0000-000000000001/11111111-1111-1111-1111-111111111111.jpg',
  current_setting('t.g1') || '/aaaaaaaa-0000-0000-0000-000000000001/66666666-6666-6666-6666-666666666666.jpg');
select is((select count(*) from storage.objects where bucket_id = 'checkins'
  and name = current_setting('t.g1') || '/aaaaaaaa-0000-0000-0000-000000000001/11111111-1111-1111-1111-111111111111.jpg'), 1::bigint, 'foto referenciada por check-in não é apagada');
select is((select count(*) from storage.objects where bucket_id = 'checkins'
  and name = current_setting('t.g1') || '/aaaaaaaa-0000-0000-0000-000000000001/66666666-6666-6666-6666-666666666666.jpg'), 0::bigint, 'foto não referenciada da própria pasta é apagada');

-- Uma foto não serve para dois check-ins
reset role;
select throws_ok(
  format($$insert into public.checkins (user_id, group_id, data_local, modalidade, foto_path) values ('aaaaaaaa-0000-0000-0000-000000000001', %L, '2020-01-01', 'boxe', %L)$$,
    current_setting('t.g1')::uuid,
    current_setting('t.g1') || '/aaaaaaaa-0000-0000-0000-000000000001/11111111-1111-1111-1111-111111111111.jpg'),
  '23505', null, 'mesma foto em dois check-ins é recusada');

select * from finish();
rollback;
