begin;
select plan(20);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@teste.local'),
  ('cccccccc-0000-0000-0000-000000000003', 'c@teste.local'),
  ('dddddddd-0000-0000-0000-000000000004', 'd@teste.local');

-- D fica sem perfil
insert into public.profiles (id, nome, modalidade) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Ana', 'musculacao'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Bruno', 'boxe'),
  ('cccccccc-0000-0000-0000-000000000003', 'Carla', 'outra');

-- Fuso: 02:59:59 UTC ainda é o dia anterior em São Paulo (UTC-3)
select is(public.hoje_sp('2026-12-07 02:59:59+00'), '2026-12-06'::date, 'hoje_sp: 02:59:59 UTC ainda é domingo');
select is(public.hoje_sp('2026-12-07 03:00:00+00'), '2026-12-07'::date, 'hoje_sp: 03:00:00 UTC já é segunda');

-- A cria o grupo e B entra; C fica de fora
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.codigo', (select codigo_convite from public.criar_grupo('Galera')), false);
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.codigo'));

-- Primeira rotina: ordena, remove repetidos e vale hoje
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is((select dias from public.definir_rotina('{4,2,3,3}')), '{2,3,4}'::smallint[], 'primeira rotina: dias ordenados e sem repetição');
select is(
  (select vale_a_partir_de from public.rotinas where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  public.hoje_sp(), 'primeira rotina vale hoje');

-- Correção no mesmo dia: sobrescreve
select public.definir_rotina('{1,3,5}');
select is((select count(*) from public.rotinas), 1::bigint, 'mudança no mesmo dia mantém 1 linha');
select is((select dias from public.rotinas), '{1,3,5}'::smallint[], 'mudança no mesmo dia troca os dias');
select is((select vale_a_partir_de from public.rotinas), public.hoje_sp(), 'mudança no mesmo dia continua valendo hoje');

-- Rotina antiga simulada (update como superusuário)
reset role;
update public.rotinas set vale_a_partir_de = public.hoje_sp() - 7
  where user_id = 'aaaaaaaa-0000-0000-0000-000000000001';
set local role authenticated;

select public.definir_rotina('{2,4}');
select is((select count(*) from public.rotinas), 2::bigint, 'rotina antiga: mudança cria linha pendente');
select ok(
  (select extract(isodow from vale_a_partir_de) = 1 and vale_a_partir_de > public.hoje_sp()
   from public.rotinas where dias = '{2,4}'),
  'pendente vale a partir da próxima segunda');

-- Nova mudança sobrescreve a pendente
select public.definir_rotina('{2,4,6}');
select is((select count(*) from public.rotinas), 2::bigint, 'nova mudança mantém 2 linhas');
select is(
  (select dias from public.rotinas where vale_a_partir_de > public.hoje_sp()),
  '{2,4,6}'::smallint[], 'a pendente foi sobrescrita');

-- Voltar para a vigente apaga a pendente
select public.definir_rotina('{1,3,5}');
select is((select count(*) from public.rotinas), 1::bigint, 'voltar para a vigente apaga a pendente');

-- Validação
select throws_ok($$select public.definir_rotina('{1}')$$, 'P0001', 'rotina_invalida', '1 dia é inválido');
select throws_ok($$select public.definir_rotina('{1,2,3,4,5,6,7}')$$, 'P0001', 'rotina_invalida', '7 dias é inválido');
select throws_ok($$select public.definir_rotina('{}')$$, 'P0001', 'rotina_invalida', 'lista vazia é inválida');
select throws_ok($$select public.definir_rotina('{0,2}')$$, 'P0001', 'rotina_invalida', 'dia 0 é inválido');

-- Sem perfil
select set_config('request.jwt.claims', '{"sub":"dddddddd-0000-0000-0000-000000000004","role":"authenticated"}', true);
select throws_ok($$select public.definir_rotina('{1,3}')$$, 'P0001', 'perfil_incompleto', 'sem perfil não define rotina');

-- Leitura
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is((select count(*) from public.rotinas), 1::bigint, 'B (mesmo grupo) lê a rotina de A');
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select is((select count(*) from public.rotinas), 0::bigint, 'C (fora do grupo) não lê');

-- Escrita direta negada
select throws_ok(
  $$insert into public.rotinas (user_id, dias, vale_a_partir_de) values ('cccccccc-0000-0000-0000-000000000003', '{1,3}', current_date)$$,
  '42501', null, 'insert direto em rotinas é negado');

select * from finish();
rollback;
