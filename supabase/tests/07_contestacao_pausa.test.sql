begin;
select plan(31);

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

-- A cria o grupo; B e C entram. E tem outro grupo.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.codigo', (select codigo_convite from public.criar_grupo('Galera')), false);
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.codigo'));
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.codigo'));
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-0000-0000-0000-000000000005","role":"authenticated"}', true);
select set_config('t.codigo_e', (select codigo_convite from public.criar_grupo('Outro')), false);

-- Check-ins de A (inseridos direto: fazer_checkin exige a foto no Storage).
reset role;
insert into public.checkins (id, user_id, group_id, data_local, modalidade, foto_path)
select '11111111-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', gm.group_id,
       public.hoje_sp(), 'outra', 'x/a1.jpg'
from public.group_members gm where gm.user_id = 'aaaaaaaa-0000-0000-0000-000000000001';
insert into public.checkins (id, user_id, group_id, criado_em, data_local, modalidade, foto_path)
select '11111111-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', gm.group_id,
       now() - interval '49 hours', public.hoje_sp() - 2, 'outra', 'x/a2.jpg'
from public.group_members gm where gm.user_id = 'aaaaaaaa-0000-0000-0000-000000000001';

-- Base da contestação: os outros membros ativos na hora do check-in.
select is(
  (select base_contestacao from public.checkins where id = '11111111-0000-0000-0000-000000000001'),
  2::smallint, 'base_contestacao conta os outros membros ativos no check-in');

-- D entra depois do check-in (now() é o mesmo na transação: empurra a entrada 1 segundo).
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"dddddddd-0000-0000-0000-000000000004","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.codigo'));
reset role;
update public.group_members set entrou_em = now() + interval '1 second'
  where user_id = 'dddddddd-0000-0000-0000-000000000004';
set local role authenticated;
select throws_ok(
  $$select public.contestar('11111111-0000-0000-0000-000000000001')$$,
  'nao_pode_contestar', 'quem entrou depois do check-in não contesta');

-- O autor não contesta o próprio.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$select public.contestar('11111111-0000-0000-0000-000000000001')$$,
  'proprio_checkin', 'o autor não contesta o próprio check-in');

-- B contesta uma vez.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok($$select public.contestar('11111111-0000-0000-0000-000000000001')$$, 'B contesta');
select is(
  (select anulado from public.checkins where id = '11111111-0000-0000-0000-000000000001'),
  false, '1 de 2 contestou: ainda vale');
select throws_ok(
  $$select contestacoes from public.checkins$$,
  '42501', null, 'o grupo não lê o contador de contestações');
select throws_ok(
  $$select public.contestar('11111111-0000-0000-0000-000000000001')$$,
  'ja_contestou', 'cada pessoa contesta uma vez');
select throws_ok(
  $$select public.contestar('11111111-0000-0000-0000-000000000002')$$,
  'prazo_encerrado', 'depois de 48h não dá para contestar');
select throws_ok(
  $$select public.contestar('99999999-0000-0000-0000-000000000009')$$,
  'checkin_invalido', 'check-in inexistente');
select is((select count(*) from public.contestacoes), 1::bigint, 'B vê a própria contestação');

-- C também contesta: 2 de 2, o check-in deixa de valer.
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok($$select public.contestar('11111111-0000-0000-0000-000000000001')$$, 'C contesta');
select is(
  (select anulado from public.checkins where id = '11111111-0000-0000-0000-000000000001'),
  true, 'mais da metade contestou: anulado');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);

-- Quem contestou não é exposto: o autor não vê as linhas de contestação.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is((select count(*) from public.contestacoes), 0::bigint, 'o autor não vê quem contestou');
select throws_ok(
  $$insert into public.contestacoes (checkin_id, user_id) values ('11111111-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001')$$,
  '42501', null, 'insert direto em contestacoes é negado');
select throws_ok(
  $$update public.checkins set contestacoes = 0$$,
  '42501', null, 'ninguém zera o contador direto');

-- E (outro grupo) não contesta.
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-0000-0000-0000-000000000005","role":"authenticated"}', true);
select throws_ok(
  $$select public.contestar('11111111-0000-0000-0000-000000000001')$$,
  'checkin_invalido', 'quem é de outro grupo não descobre nada do check-in');

-- Pausas.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.segunda', date_trunc('week', public.hoje_sp())::date::text, false);
select lives_ok(
  format('select public.pausar(%L)', current_setting('t.segunda')), 'pausa a semana atual');
select throws_ok(
  format('select public.pausar(%L)', current_setting('t.segunda')), 'ja_pausada', 'não pausa a mesma semana duas vezes');
select throws_ok(
  format('select public.pausar(%L)', (current_setting('t.segunda')::date + 1)::text), 'semana_invalida', 'a semana começa na segunda');
select throws_ok(
  format('select public.pausar(%L)', (current_setting('t.segunda')::date - 7)::text), 'semana_passada', 'não pausa semana passada');

select throws_ok(
  format('select public.pausar(%L)', (current_setting('t.segunda')::date + 371)::text),
  'semana_invalida', 'no máximo 52 semanas à frente');

-- Limite anual pelo ano do domingo, com B: 4 pausas ativas no ano da próxima semana.
select set_config('t.proxima', (current_setting('t.segunda')::date + 7)::text, false);
reset role;
insert into public.pausas (user_id, semana)
select 'bbbbbbbb-0000-0000-0000-000000000002', s::date
from generate_series(
  date_trunc('week', make_date(extract(year from current_setting('t.proxima')::date + 6)::int, 1, 8)),
  date_trunc('week', make_date(extract(year from current_setting('t.proxima')::date + 6)::int, 12, 20)),
  interval '7 days') s
where s::date <> current_setting('t.proxima')::date
limit 4;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok(
  format('select public.pausar(%L)', current_setting('t.proxima')), 'limite_pausas', 'no máximo 4 pausas por ano');
reset role;
update public.pausas set cancelada_em = now()
where id = (select id from public.pausas where user_id = 'bbbbbbbb-0000-0000-0000-000000000002' limit 1);
set local role authenticated;
select lives_ok(
  format('select public.pausar(%L)', current_setting('t.proxima')), 'pausa cancelada não conta no limite');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);

-- Cancelar: só enquanto a semana não acabou.
select lives_ok(
  format('select public.cancelar_pausa(%L)', current_setting('t.segunda')), 'cancela a pausa da semana atual');
select lives_ok(
  format('select public.pausar(%L)', current_setting('t.segunda')), 'depois de cancelar, pode pausar de novo');
reset role;
insert into public.pausas (user_id, semana)
values ('aaaaaaaa-0000-0000-0000-000000000001', current_setting('t.segunda')::date - 14);
set local role authenticated;
select throws_ok(
  format('select public.cancelar_pausa(%L)', (current_setting('t.segunda')::date - 14)::text),
  'nao_pode_cancelar', 'não cancela pausa de semana que já acabou');
select throws_ok(
  $$insert into public.pausas (user_id, semana) values ('aaaaaaaa-0000-0000-0000-000000000001', '2031-01-06')$$,
  '42501', null, 'insert direto em pausas é negado');

-- Leitura: o grupo vê as pausas; outro grupo não.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select ok((select count(*) from public.pausas where user_id = 'aaaaaaaa-0000-0000-0000-000000000001') > 0, 'o grupo vê as pausas');
select is(
  (select count(*) from public.pausas where user_id = 'aaaaaaaa-0000-0000-0000-000000000001' and cancelada_em is not null),
  0::bigint, 'o grupo não vê as pausas canceladas');
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-0000-0000-0000-000000000005","role":"authenticated"}', true);
select is((select count(*) from public.pausas), 0::bigint, 'outro grupo não vê as pausas');

-- Quem saiu e entrou em outro grupo continua vendo as próprias linhas de group_members.
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select public.sair_do_grupo();
select public.entrar_no_grupo(current_setting('t.codigo_e'));
select is(
  (select count(*) from public.group_members where user_id = 'cccccccc-0000-0000-0000-000000000003'),
  2::bigint, 'a pessoa vê as próprias participações em qualquer grupo');

select * from finish();
rollback;
