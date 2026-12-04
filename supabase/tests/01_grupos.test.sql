begin;
select plan(48);

-- Usuários: A, B, C com perfil; D sem perfil.
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@teste.local'),
  ('cccccccc-0000-0000-0000-000000000003', 'c@teste.local'),
  ('dddddddd-0000-0000-0000-000000000004', 'd@teste.local');

insert into public.profiles (id, nome, modalidade) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Ana', 'musculacao'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Bruno', 'boxe'),
  ('cccccccc-0000-0000-0000-000000000003', 'Carla', 'outra');

-- Estrutura e privilégios
select has_table('public', 'profiles', 'profiles existe');
select has_table('public', 'groups', 'groups existe');
select has_table('public', 'group_members', 'group_members existe');
select ok((select relrowsecurity from pg_class where oid = 'public.profiles'::regclass), 'RLS em profiles');
select ok((select relrowsecurity from pg_class where oid = 'public.groups'::regclass), 'RLS em groups');
select ok((select relrowsecurity from pg_class where oid = 'public.group_members'::regclass), 'RLS em group_members');
select ok(not has_function_privilege('anon', 'public.criar_grupo(text)', 'execute'), 'anon não executa criar_grupo');
select ok(has_function_privilege('authenticated', 'public.criar_grupo(text)', 'execute'), 'authenticated executa criar_grupo');

-- Sem sessão
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok($$select public.criar_grupo('X')$$, 'P0001', 'nao_autenticado', 'sem sessão: nao_autenticado');

-- D sem perfil
select set_config('request.jwt.claims', '{"sub":"dddddddd-0000-0000-0000-000000000004","role":"authenticated"}', true);
select throws_ok($$select public.criar_grupo('Galera')$$, 'P0001', 'perfil_incompleto', 'sem perfil: perfil_incompleto');

-- A cria grupo
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok($$select public.criar_grupo('')$$, 'P0001', 'nome_invalido', 'nome vazio: nome_invalido');
select throws_ok($$select public.criar_grupo(repeat('x', 41))$$, 'P0001', 'nome_invalido', 'nome longo: nome_invalido');
select set_config('t.codigo', (select codigo_convite from public.criar_grupo('Galera')), false);
select matches(current_setting('t.codigo'), '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$', 'código com 6 chars do alfabeto');
select is((select papel from public.group_members where user_id = 'aaaaaaaa-0000-0000-0000-000000000001' and saiu_em is null), 'admin', 'A é admin');
select is(public.meu_grupo_id(), (select id from public.groups where codigo_convite = current_setting('t.codigo')), 'meu_grupo_id de A');
select throws_ok($$select public.criar_grupo('Outro')$$, 'P0001', 'ja_tem_grupo', 'A criar segundo grupo: ja_tem_grupo');

-- B entra com código bagunçado
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok($$select public.entrar_no_grupo('ZZZZZZ')$$, 'P0001', 'codigo_invalido', 'código inexistente: codigo_invalido');
select lives_ok(
  $$select public.entrar_no_grupo(' ' || substr(lower(current_setting('t.codigo')), 1, 3) || '-' || substr(lower(current_setting('t.codigo')), 4) || ' ')$$,
  'B entra com código em minúsculas, traço e espaços');
select is((select papel from public.group_members where user_id = 'bbbbbbbb-0000-0000-0000-000000000002' and saiu_em is null), 'membro', 'B é membro');
select throws_ok($$select public.entrar_no_grupo(current_setting('t.codigo'))$$, 'P0001', 'ja_tem_grupo', 'B entrar de novo: ja_tem_grupo');
select is((select count(*) from public.profiles where id in ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002')), 2::bigint, 'B vê perfis de A e B');

-- C fora do grupo
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select is((select count(*) from public.groups), 0::bigint, 'C não vê grupos');
select is((select count(*) from public.group_members), 0::bigint, 'C não vê membros');
select is((select count(*) from public.profiles where id in ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002')), 0::bigint, 'C não vê perfis de A e B');
select is((select count(*) from public.profiles), 1::bigint, 'C vê só o próprio perfil');
select throws_ok($$select public.remover_membro('bbbbbbbb-0000-0000-0000-000000000002')$$, 'P0001', 'sem_grupo', 'C sem grupo: sem_grupo');

-- Escrita direta negada e update alheio
select throws_ok($$insert into public.groups (nome, codigo_convite, criado_por) values ('Hack', 'ABCDEF', 'cccccccc-0000-0000-0000-000000000003')$$, '42501', null, 'insert direto em groups negado');
select throws_ok($$insert into public.group_members (group_id, user_id, papel) values (gen_random_uuid(), 'cccccccc-0000-0000-0000-000000000003', 'admin')$$, '42501', null, 'insert direto em group_members negado');
with u as (update public.profiles set nome = 'Hack' where id = 'aaaaaaaa-0000-0000-0000-000000000001' returning 1) select is(count(*), 0::bigint, 'update de perfil alheio afeta 0 linhas') from u;

-- B (membro) não remove
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok($$select public.remover_membro('aaaaaaaa-0000-0000-0000-000000000001')$$, 'P0001', 'nao_admin', 'membro remover: nao_admin');
select throws_ok($$select public.gerar_novo_codigo()$$, 'P0001', 'nao_admin', 'membro gerar código: nao_admin');

-- A remove B
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok($$select public.remover_membro('cccccccc-0000-0000-0000-000000000003')$$, 'P0001', 'membro_invalido', 'remover quem não é do grupo: membro_invalido');
select lives_ok($$select public.remover_membro('bbbbbbbb-0000-0000-0000-000000000002')$$, 'A remove B');
select isnt((select saiu_em from public.group_members where user_id = 'bbbbbbbb-0000-0000-0000-000000000002'), null, 'saiu_em preenchido');

select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
-- Desde a Fase 4, cada pessoa vê as próprias participações (semanas sem grupo contam como pausadas).
select is(
  (select count(*) from public.groups)
    + (select count(*) from public.group_members where user_id <> 'bbbbbbbb-0000-0000-0000-000000000002'),
  0::bigint, 'B removido não vê o grupo nem os outros membros');

-- B volta
select lives_ok($$select public.entrar_no_grupo(current_setting('t.codigo'))$$, 'B entra de novo');
select is((select count(*) from public.group_members where user_id = 'bbbbbbbb-0000-0000-0000-000000000002'), 2::bigint, 'B tem duas linhas (histórico + ativa)');

-- A sai com B ativo
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok($$select public.sair_do_grupo()$$, 'P0001', 'transfira_admin', 'admin sair com outros: transfira_admin');
select throws_ok($$select public.transferir_admin('cccccccc-0000-0000-0000-000000000003')$$, 'P0001', 'membro_invalido', 'transferir para fora: membro_invalido');
select lives_ok($$select public.transferir_admin('bbbbbbbb-0000-0000-0000-000000000002')$$, 'A transfere admin para B');
select is((select papel from public.group_members where user_id = 'bbbbbbbb-0000-0000-0000-000000000002' and saiu_em is null), 'admin', 'B virou admin');
select lives_ok($$select public.sair_do_grupo()$$, 'A sai após transferir');

-- B último sai sem erro
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok($$select public.sair_do_grupo()$$, 'último admin sai sem erro');

-- Novo código
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.codigo2', (select codigo_convite from public.criar_grupo('Segundo')), false);
select set_config('t.codigo3', public.gerar_novo_codigo(), false);
select isnt(current_setting('t.codigo3'), current_setting('t.codigo2'), 'código mudou');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok($$select public.entrar_no_grupo(current_setting('t.codigo2'))$$, 'P0001', 'codigo_invalido', 'código antigo inválido');

-- Grupo abandonado não aceita o código antigo
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.codigo4', (select codigo_convite from public.groups where id = public.meu_grupo_id()), false);
select lives_ok($$select public.sair_do_grupo()$$, 'A sai como último membro');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok($$select public.entrar_no_grupo(current_setting('t.codigo4'))$$, 'P0001', 'codigo_invalido', 'grupo sem membros ativos: codigo_invalido');
select is((select count(*) from public.group_members where user_id = 'bbbbbbbb-0000-0000-0000-000000000002' and saiu_em is null), 0::bigint, 'B sem vínculo ativo');

select * from finish();
rollback;
