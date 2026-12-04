begin;
select plan(31);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@teste.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@teste.local'),
  ('cccccccc-0000-0000-0000-000000000003', 'c@teste.local'),
  ('eeeeeeee-0000-0000-0000-000000000005', 'e@teste.local');
insert into public.profiles (id, nome, modalidade)
select id, 'P' || left(id::text, 1), 'outra' from auth.users where email like '_@teste.local';

select ok((select relrowsecurity from pg_class where oid = 'public.pedidos_forca'::regclass), 'RLS em pedidos_forca');
select ok((select relrowsecurity from pg_class where oid = 'public.respostas_forca'::regclass), 'RLS em respostas_forca');
select ok((select relrowsecurity from pg_class where oid = 'public.push_inscricoes'::regclass), 'RLS em push_inscricoes');

set local role authenticated;
-- E ainda sem grupo.
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-0000-0000-0000-000000000005","role":"authenticated"}', true);
select throws_ok($$select public.pedir_forca()$$, 'sem_grupo', 'sem grupo não pede força');

-- A cria o grupo; B e C entram. E cria outro.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.codigo', (select codigo_convite from public.criar_grupo('Galera')), false);
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.codigo'));
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.codigo'));
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-0000-0000-0000-000000000005","role":"authenticated"}', true);
select set_config('t.codigo2', (select codigo_convite from public.criar_grupo('Outro')), false);

-- A pede força: 24h, um ativo por vez.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select set_config('t.pedido', (select id::text from public.pedir_forca()), false);
select is(
  (select expira_em - criado_em from public.pedidos_forca where id = current_setting('t.pedido')::uuid),
  interval '24 hours', 'o pedido vale 24h');
select throws_ok($$select public.pedir_forca()$$, 'ja_pediu_forca', 'um pedido ativo por pessoa');
select throws_ok(
  $$insert into public.pedidos_forca (user_id, group_id) values ('aaaaaaaa-0000-0000-0000-000000000001', public.meu_grupo_id())$$,
  '42501', null, 'insert direto em pedidos_forca é negado');
select throws_ok(
  format('select public.responder_forca(%L, %L)', current_setting('t.pedido'), 'Vai!'),
  'proprio_pedido', 'quem pediu não responde ao próprio pedido');

-- B responde.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is((select count(*) from public.pedidos_forca), 1::bigint, 'o grupo vê o pedido');
select throws_ok(
  format('select public.responder_forca(%L, %L)', current_setting('t.pedido'), '   '),
  'resposta_invalida', 'resposta vazia');
select throws_ok(
  format('select public.responder_forca(%L, %L)', current_setting('t.pedido'), repeat('x', 141)),
  'resposta_invalida', 'resposta com mais de 140 caracteres');
select lives_ok(
  format('select public.responder_forca(%L, %L)', current_setting('t.pedido'), '  Bora, você consegue!  '),
  'B responde');
select is((select texto from public.respostas_forca), 'Bora, você consegue!', 'a resposta fica sem espaços nas pontas');
select lives_ok(format('select public.responder_forca(%L, %L)', current_setting('t.pedido'), 'Força!'), 'segunda resposta');
select lives_ok(format('select public.responder_forca(%L, %L)', current_setting('t.pedido'), 'Tamo junto'), 'terceira resposta');
select throws_ok(
  format('select public.responder_forca(%L, %L)', current_setting('t.pedido'), 'Mais uma'),
  'limite_respostas', 'no máximo 3 respostas por pessoa em cada pedido');
select throws_ok(
  $$insert into public.respostas_forca (pedido_id, user_id, texto) values (gen_random_uuid(), 'bbbbbbbb-0000-0000-0000-000000000002', 'x')$$,
  '42501', null, 'insert direto em respostas_forca é negado');

-- E, de outro grupo, não vê nem responde.
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-0000-0000-0000-000000000005","role":"authenticated"}', true);
select is((select count(*) from public.pedidos_forca) + (select count(*) from public.respostas_forca), 0::bigint, 'outro grupo não vê pedidos nem respostas');
select throws_ok(
  format('select public.responder_forca(%L, %L)', current_setting('t.pedido'), 'Oi'),
  'pedido_invalido', 'outro grupo não responde');

-- Pedido expirado: não aceita resposta e libera um novo pedido.
reset role;
update public.pedidos_forca set criado_em = now() - interval '25 hours', expira_em = now() - interval '1 hour';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select throws_ok(
  format('select public.responder_forca(%L, %L)', current_setting('t.pedido'), 'Oi'),
  'pedido_expirado', 'pedido expirado não aceita resposta');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok($$select public.pedir_forca()$$, 'depois de expirar, pode pedir de novo');

-- Quem saiu do grupo não recebe mais respostas (cada resposta vira um push para a pessoa).
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select set_config('t.pedido_b', (select id::text from public.pedir_forca()), false);
select public.sair_do_grupo();
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select throws_ok(
  format('select public.responder_forca(%L, %L)', current_setting('t.pedido_b'), 'Oi'),
  'pedido_invalido', 'não responde ao pedido de quem saiu do grupo');
-- No grupo novo, o pedido antigo não impede um novo.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select public.entrar_no_grupo(current_setting('t.codigo2'));
select lives_ok($$select public.pedir_forca()$$, 'quem trocou de grupo pede força no grupo novo');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);

-- Inscrições de push: cada pessoa só vê e grava as próprias.
select throws_ok(
  $$select public.salvar_inscricao_push('http://inseguro.example/x', 'chave', 'auth')$$,
  'inscricao_invalida', 'endpoint precisa ser https');
select lives_ok(
  $$select public.salvar_inscricao_push('https://fcm.googleapis.com/fcm/send/abc', 'chave-a', 'auth-a')$$,
  'A salva a inscrição');
select lives_ok(
  $$select public.salvar_inscricao_push('https://fcm.googleapis.com/fcm/send/abc', 'chave-a2', 'auth-a2')$$,
  'salvar de novo atualiza as chaves');
select is((select p256dh from public.push_inscricoes), 'chave-a2', 'uma linha, com as chaves novas');
select throws_ok(
  $$insert into public.push_inscricoes (user_id, endpoint, p256dh, auth) values ('aaaaaaaa-0000-0000-0000-000000000001', 'https://x', 'k', 'a')$$,
  '42501', null, 'insert direto em push_inscricoes é negado');

-- Quem só conhece o endereço, com outras chaves, não toma a inscrição.
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true);
select throws_ok(
  $$select public.salvar_inscricao_push('https://fcm.googleapis.com/fcm/send/abc', 'chave-c', 'auth-c')$$,
  'inscricao_invalida', 'outra conta com chaves diferentes não toma a inscrição');

-- O mesmo navegador (mesmas chaves) entra com outra conta: a inscrição passa para B.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$select public.salvar_inscricao_push('https://fcm.googleapis.com/fcm/send/abc', 'chave-a2', 'auth-a2')$$,
  'o mesmo navegador com outra conta muda de dona');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is((select count(*) from public.push_inscricoes), 0::bigint, 'A não vê mais a inscrição que passou para B');

select * from finish();
rollback;
