begin;
select plan(27);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@teste.local'),
  ('cccccccc-0000-0000-0000-000000000003', 'c@teste.local'),
  ('dddddddd-0000-0000-0000-000000000004', 'd@teste.local'),
  ('eeeeeeee-0000-0000-0000-000000000005', 'e@teste.local');

insert into public.profiles (id, nome, modalidade)
select id, 'P' || left(id::text, 1), 'outra' from auth.users
where email like '_@teste.local';

set local role authenticated;

-- A cria o grupo; B e C entram. E treina sozinho em outro grupo.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.g', (select id::text from public.criar_grupo('Galera')), false);
select set_config('t.codigo', (select codigo_convite from public.groups where id = current_setting('t.g')::uuid), false);
select public.definir_rotina('{1,3,5}');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.codigo'));
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.codigo'));
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-0000-0000-0000-000000000005","role":"authenticated"}', true);
select set_config('t.ge', (select id::text from public.criar_grupo('Sozinho')), false);

-- fazer_checkin grava as pistas que o celular mandou.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  format($$insert into storage.objects (bucket_id, name, owner_id) values ('checkins', %L, 'aaaaaaaa-0000-0000-0000-000000000001')$$,
    current_setting('t.g') || '/aaaaaaaa-0000-0000-0000-000000000001/11111111-1111-1111-1111-111111111111.jpg'),
  'A envia a foto');
select throws_ok(
  format($$select public.fazer_checkin('boxe', null, %L, false, 'internet', null, false, false)$$,
    current_setting('t.g') || '/aaaaaaaa-0000-0000-0000-000000000001/11111111-1111-1111-1111-111111111111.jpg'),
  'foto_invalida', 'origem desconhecida é recusada');
select set_config('t.c1', (select id::text from public.fazer_checkin('boxe', null,
  current_setting('t.g') || '/aaaaaaaa-0000-0000-0000-000000000001/11111111-1111-1111-1111-111111111111.jpg',
  false, 'galeria', null, true, false)), false);
select is(
  (select row(foto_origem, foto_sem_dados, suspeito, conta, validacoes)::text
   from public.checkins where id = current_setting('t.c1')::uuid),
  row('galeria', true, true, false, 0)::text,
  'foto da galeria sem dados fica suspeita e ainda não conta');

-- Check-ins de apoio (inseridos direto).
reset role;
insert into public.checkins (id, user_id, group_id, criado_em, data_local, modalidade, foto_path, foto_data)
values ('22222222-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', current_setting('t.g')::uuid,
        now() - interval '49 hours', public.hoje_sp() - 2, 'outra', 'x/a2.jpg', public.hoje_sp() - 9);
insert into public.checkins (id, user_id, group_id, data_local, modalidade, foto_path, foto_origem, foto_data)
values ('33333333-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', current_setting('t.g')::uuid,
        public.hoje_sp() - 1, 'outra', 'x/a3.jpg', 'camera', public.hoje_sp() - 1);
insert into public.checkins (id, user_id, group_id, data_local, modalidade, foto_path, foto_marca_ia, validacoes)
values ('44444444-0000-0000-0000-000000000004', 'eeeeeeee-0000-0000-0000-000000000005', current_setting('t.ge')::uuid,
        public.hoje_sp(), 'outra', 'x/e4.jpg', true, 5);

-- B e C entraram "agora": no check-in de 49h atrás a base sairia 0. Simula que já eram do grupo.
update public.checkins set base_contestacao = 2 where id = '22222222-0000-0000-0000-000000000002';
select is(
  (select row(suspeito, conta)::text from public.checkins where id = '22222222-0000-0000-0000-000000000002'),
  row(true, false)::text, 'foto de outro dia fica suspeita');
select is(
  (select row(suspeito, conta)::text from public.checkins where id = '33333333-0000-0000-0000-000000000003'),
  row(false, true)::text, 'foto tirada na hora conta direto');
select is(
  (select validacoes from public.checkins where id = '44444444-0000-0000-0000-000000000004'),
  0::smallint, 'o contador de validações sempre começa em 0');
select is(
  (select row(suspeito, conta)::text from public.checkins where id = '44444444-0000-0000-0000-000000000004'),
  row(true, true)::text, 'quem está sozinho no grupo não depende de validação');

-- D entra depois do check-in.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"dddddddd-0000-0000-0000-000000000004","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.codigo'));
reset role;
update public.group_members set entrou_em = now() + interval '1 second'
  where user_id = 'dddddddd-0000-0000-0000-000000000004';
set local role authenticated;
select throws_ok(
  format($$select public.validar_checkin(%L)$$, current_setting('t.c1')),
  'nao_pode_validar', 'quem entrou depois do check-in não valida');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  format($$select public.validar_checkin(%L)$$, current_setting('t.c1')),
  'validar_proprio', 'o autor não valida o próprio check-in');

select set_config('request.jwt.claims', '{"sub":"eeeeeeee-0000-0000-0000-000000000005","role":"authenticated"}', true);
select throws_ok(
  format($$select public.validar_checkin(%L)$$, current_setting('t.c1')),
  'checkin_invalido', 'quem é de outro grupo não valida (nem descobre que existe)');

-- B valida.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(format($$select public.validar_checkin(%L)$$, current_setting('t.c1')), 'B valida');
select is(
  (select row(validacoes, conta)::text from public.checkins where id = current_setting('t.c1')::uuid),
  row(1, true)::text, '1 validação: a foto suspeita passa a contar');
select throws_ok(
  format($$select public.validar_checkin(%L)$$, current_setting('t.c1')),
  'ja_validou', 'cada pessoa valida uma vez');
select throws_ok(
  format($$select public.contestar(%L)$$, current_setting('t.c1')),
  'ja_validou', 'quem validou não contesta');
select throws_ok(
  $$select public.validar_checkin('22222222-0000-0000-0000-000000000002')$$,
  'validar_prazo_encerrado', 'depois de 48h não dá para validar');
select throws_ok(
  $$select public.validar_checkin('99999999-0000-0000-0000-000000000009')$$,
  'checkin_invalido', 'check-in inexistente');
select is((select count(*) from public.validacoes), 1::bigint, 'B vê a própria validação');
select is(
  (select row(foto_origem, foto_data, foto_sem_dados, foto_marca_ia, suspeito, conta)::text
   from public.checkins where id = '33333333-0000-0000-0000-000000000003'),
  row('camera', public.hoje_sp() - 1, false, false, false, true)::text,
  'o grupo lê as pistas e se o check-in conta');
select throws_ok(
  format($$insert into public.validacoes (checkin_id, user_id) values (%L, 'bbbbbbbb-0000-0000-0000-000000000002')$$,
    current_setting('t.c1')),
  '42501', null, 'ninguém grava validação direto na tabela');
select throws_ok(
  format($$update public.checkins set validacoes = 9 where id = %L$$, current_setting('t.c1')),
  '42501', null, 'ninguém mexe no contador direto');

-- C contesta e depois não pode validar.
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select is((select count(*) from public.validacoes), 0::bigint, 'C não vê a validação de B');
select lives_ok(format($$select public.contestar(%L)$$, current_setting('t.c1')), 'C contesta');
select throws_ok(
  format($$select public.validar_checkin(%L)$$, current_setting('t.c1')),
  'ja_contestou', 'quem contestou não valida');

-- B e C contestariam juntos: contestado não conta, mesmo validado.
reset role;
update public.checkins set anulado = true where id = current_setting('t.c1')::uuid;
select is(
  (select conta from public.checkins where id = current_setting('t.c1')::uuid),
  false, 'contestado não conta, mesmo validado');

select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
set local role authenticated;
select throws_ok(
  format($$select public.validar_checkin(%L)$$, current_setting('t.c1')),
  'checkin_anulado', 'check-in contestado não recebe validação');
reset role;

-- Foto de ontem (treino à noite postado depois da meia-noite) não é suspeita.
update public.checkins set foto_data = data_local - 1 where id = '33333333-0000-0000-0000-000000000003';
select is(
  (select suspeito from public.checkins where id = '33333333-0000-0000-0000-000000000003'),
  false, '1 dia de diferença na data da foto é tolerado');

-- Apagar o check-in leva as validações junto.
delete from public.checkins where id = current_setting('t.c1')::uuid;
select is(
  (select count(*) from public.validacoes where checkin_id = current_setting('t.c1')::uuid),
  0::bigint, 'apagar o check-in apaga as validações');

select * from finish();
rollback;
