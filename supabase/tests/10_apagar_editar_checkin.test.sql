begin;
select plan(17);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@teste.local');

insert into public.profiles (id, nome, modalidade) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Ana', 'musculacao'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Bruno', 'boxe');

-- A e B no mesmo grupo, com rotina
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.g1', (select id::text from public.criar_grupo('G1')), false);
select set_config('t.cod1', (select codigo_convite from public.groups where id = current_setting('t.g1')::uuid), false);
select public.definir_rotina('{1,3,5}');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.cod1'));
select public.definir_rotina('{2,4}');

-- A envia 3 fotos e faz o check-in de hoje com a primeira
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.pasta', current_setting('t.g1') || '/aaaaaaaa-0000-0000-0000-000000000001/', false);
insert into storage.objects (bucket_id, name, owner_id) values
  ('checkins', current_setting('t.pasta') || '11111111-1111-1111-1111-111111111111.jpg', 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('checkins', current_setting('t.pasta') || '22222222-2222-2222-2222-222222222222.jpg', 'aaaaaaaa-0000-0000-0000-000000000001'),
  ('checkins', current_setting('t.pasta') || '33333333-3333-3333-3333-333333333333.jpg', 'aaaaaaaa-0000-0000-0000-000000000001');
select set_config('t.ck1', (select id::text from public.fazer_checkin('boxe', 'primeiro',
  current_setting('t.pasta') || '11111111-1111-1111-1111-111111111111.jpg', false)), false);

-- Editar
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok(
  format($$select public.editar_checkin(%L, 'boxe', 'x', false)$$, current_setting('t.ck1')),
  'P0001', 'checkin_invalido', 'B não edita o check-in de A');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is(
  (select row(modalidade, comentario, minimo)::text
     from public.editar_checkin(current_setting('t.ck1')::uuid, 'musculacao', '  novo texto  ', true)),
  '(musculacao,"novo texto",t)', 'A edita modalidade, comentário (aparado) e treino mínimo');
select is(
  (select comentario from public.editar_checkin(current_setting('t.ck1')::uuid, 'musculacao', '   ', true)),
  null, 'comentário em branco vira vazio');
select throws_ok(
  format($$select public.editar_checkin(%L, 'natacao', null, false)$$, current_setting('t.ck1')),
  'P0001', 'modalidade_invalida', 'modalidade inválida é recusada');
select throws_ok(
  format($$select public.editar_checkin(%L, 'boxe', %L, false)$$, current_setting('t.ck1'), repeat('a', 281)),
  'P0001', 'comentario_invalido', 'comentário acima de 280 é recusado');
select is(
  (select foto_path from public.checkins where id = current_setting('t.ck1')::uuid),
  current_setting('t.pasta') || '11111111-1111-1111-1111-111111111111.jpg', 'a foto não muda ao editar');

-- Apagar sem contestação: libera refazer hoje
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok(
  format($$select public.apagar_checkin(%L)$$, current_setting('t.ck1')),
  'P0001', 'checkin_invalido', 'B não apaga o check-in de A');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is(
  public.apagar_checkin(current_setting('t.ck1')::uuid),
  current_setting('t.pasta') || '11111111-1111-1111-1111-111111111111.jpg', 'A apaga e recebe o caminho da foto para remover');
select is(
  (select count(*)::int from public.checkins where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  0, 'o check-in some');
select throws_ok(
  format($$select public.apagar_checkin(%L)$$, current_setting('t.ck1')),
  'P0001', 'checkin_invalido', 'apagar de novo não acha o check-in');
select set_config('t.ck2', (select id::text from public.fazer_checkin('boxe', null,
  current_setting('t.pasta') || '22222222-2222-2222-2222-222222222222.jpg', false)), false);
select isnt(current_setting('t.ck2'), '', 'sem contestação, A refaz o check-in no mesmo dia');

-- Apagar com contestação: o dia fica bloqueado
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select public.alternar_reacao(current_setting('t.ck2')::uuid, '🔥');
select public.contestar(current_setting('t.ck2')::uuid);
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  format($$select public.apagar_checkin(%L)$$, current_setting('t.ck2')),
  'A apaga o check-in contestado');
select throws_ok(
  format($$select public.fazer_checkin('boxe', null, %L, false)$$,
    current_setting('t.pasta') || '33333333-3333-3333-3333-333333333333.jpg'),
  'P0001', 'dia_bloqueado', 'depois de apagar um contestado, não refaz no mesmo dia');

-- A tabela de dias bloqueados não é lida nem escrita diretamente
select throws_ok(
  $$select * from public.dias_sem_novo_checkin$$,
  '42501', null, 'tabela de dias bloqueados fechada para o app');

reset role;
select is(
  (select count(*)::int from public.contestacoes where checkin_id = current_setting('t.ck2')::uuid)
    + (select count(*)::int from public.reacoes where checkin_id = current_setting('t.ck2')::uuid),
  0, 'contestações e reações saem junto com o check-in');
select is(
  has_function_privilege('anon', 'public.apagar_checkin(uuid)', 'execute'),
  false, 'anon não apaga check-in');
select is(
  has_function_privilege('anon', 'public.editar_checkin(uuid, text, text, boolean)', 'execute'),
  false, 'anon não edita check-in');

select * from finish();
rollback;
