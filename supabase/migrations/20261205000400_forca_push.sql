-- Fase 4: "Tô desanimado" (seção 4.9) e inscrições de push.

-- ===== Pedidos de força =====

create table public.pedidos_forca (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '24 hours'
);

create index pedidos_forca_grupo on public.pedidos_forca (group_id, expira_em);
create index pedidos_forca_user on public.pedidos_forca (user_id, expira_em);

alter table public.pedidos_forca enable row level security;
revoke all on public.pedidos_forca from anon, authenticated;
grant select on public.pedidos_forca to authenticated;

-- O grupo atual vê os pedidos feitos nele.
create policy pedidos_forca_select on public.pedidos_forca for select to authenticated
  using (group_id = (select public.meu_grupo_id()));

-- Fica 24h no topo da tela inicial dos colegas. No máximo 1 ativo por pessoa em cada grupo
-- (o de um grupo antigo some da tela de lá e não impede pedir no grupo novo).
create function public.pedir_forca()
returns public.pedidos_forca
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  grupo uuid := public.meu_grupo_id();
  resultado public.pedidos_forca;
begin
  if grupo is null then
    raise exception 'sem_grupo';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('forca:' || uid::text, 0));
  if exists (
    select 1 from public.pedidos_forca p where p.user_id = uid and p.group_id = grupo and p.expira_em > now()
  ) then
    raise exception 'ja_pediu_forca';
  end if;
  insert into public.pedidos_forca (user_id, group_id) values (uid, grupo) returning * into resultado;
  return resultado;
end;
$$;

-- ===== Respostas =====

create table public.respostas_forca (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pedidos_forca (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 140),
  criado_em timestamptz not null default now()
);

create index respostas_forca_pedido on public.respostas_forca (pedido_id, criado_em);

alter table public.respostas_forca enable row level security;
revoke all on public.respostas_forca from anon, authenticated;
grant select on public.respostas_forca to authenticated;

create policy respostas_forca_select on public.respostas_forca for select to authenticated
  using (
    exists (
      select 1 from public.pedidos_forca p
      where p.id = respostas_forca.pedido_id and p.group_id = (select public.meu_grupo_id())
    )
  );

-- Mensagem curta (até 140) de um colega do grupo, enquanto o pedido está ativo.
-- No máximo 3 por pessoa em cada pedido: cada resposta gera um push para quem pediu.
-- Quem pediu e já saiu do grupo não recebe mais nada: sair corta o contato.
create function public.responder_forca(p_pedido_id uuid, p_texto text)
returns public.respostas_forca
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  p public.pedidos_forca;
  texto text := btrim(coalesce(p_texto, ''));
  resultado public.respostas_forca;
begin
  select * into p from public.pedidos_forca where id = p_pedido_id;
  if not found
     or p.group_id is distinct from public.meu_grupo_id()
     or not exists (
       select 1 from public.group_members gm
       where gm.user_id = p.user_id and gm.group_id = p.group_id and gm.saiu_em is null
     ) then
    raise exception 'pedido_invalido';
  end if;
  if p.user_id = uid then
    raise exception 'proprio_pedido';
  end if;
  if p.expira_em <= now() then
    raise exception 'pedido_expirado';
  end if;
  if char_length(texto) not between 1 and 140 then
    raise exception 'resposta_invalida';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('resposta:' || uid::text || p_pedido_id::text, 0));
  if (select count(*) from public.respostas_forca r where r.pedido_id = p_pedido_id and r.user_id = uid) >= 3 then
    raise exception 'limite_respostas';
  end if;
  insert into public.respostas_forca (pedido_id, user_id, texto)
  values (p_pedido_id, uid, texto)
  returning * into resultado;
  return resultado;
end;
$$;

revoke execute on function public.pedir_forca() from public, anon;
grant execute on function public.pedir_forca() to authenticated;
revoke execute on function public.responder_forca(uuid, text) from public, anon;
grant execute on function public.responder_forca(uuid, text) to authenticated;

-- ===== Inscrições de push =====

-- Só endereços dos serviços de push dos navegadores: o servidor faz POST para o endpoint,
-- então um endereço qualquer viraria uma porta para o servidor chamar outros sites.
create function public.endpoint_push_valido(p_endpoint text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_endpoint is not null
    and char_length(p_endpoint) <= 1000
    and p_endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/';
$$;

create table public.push_inscricoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique check (public.endpoint_push_valido(endpoint)),
  p256dh text not null check (char_length(p256dh) between 1 and 200),
  auth text not null check (char_length(auth) between 1 and 100),
  criado_em timestamptz not null default now()
);

create index push_inscricoes_user on public.push_inscricoes (user_id, criado_em);

alter table public.push_inscricoes enable row level security;
revoke all on public.push_inscricoes from anon, authenticated;
grant select on public.push_inscricoes to authenticated;

create policy push_inscricoes_select on public.push_inscricoes for select to authenticated
  using (user_id = (select auth.uid()));

-- Salva ou atualiza a inscrição deste navegador. Se outra conta usava o mesmo navegador
-- (mesmo endereço e mesmas chaves), a inscrição passa para quem está logado agora.
-- Só o endereço, com outras chaves, não basta para tomar a inscrição de alguém.
-- Guarda no máximo 10 por pessoa.
create function public.salvar_inscricao_push(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  gravadas integer;
begin
  if not public.endpoint_push_valido(p_endpoint)
     or char_length(coalesce(p_p256dh, '')) not between 1 and 200
     or char_length(coalesce(p_auth, '')) not between 1 and 100 then
    raise exception 'inscricao_invalida';
  end if;
  insert into public.push_inscricoes (user_id, endpoint, p256dh, auth)
  values (uid, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, criado_em = now()
    where public.push_inscricoes.user_id = excluded.user_id
       or (public.push_inscricoes.p256dh = excluded.p256dh and public.push_inscricoes.auth = excluded.auth);
  get diagnostics gravadas = row_count;
  if gravadas = 0 then
    raise exception 'inscricao_invalida';
  end if;
  delete from public.push_inscricoes i
  where i.user_id = uid
    and i.id not in (
      select i2.id from public.push_inscricoes i2 where i2.user_id = uid order by i2.criado_em desc limit 10
    );
end;
$$;

create function public.remover_inscricao_push(p_endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
begin
  delete from public.push_inscricoes i where i.user_id = uid and i.endpoint = p_endpoint;
end;
$$;

revoke execute on function public.salvar_inscricao_push(text, text, text) from public, anon;
grant execute on function public.salvar_inscricao_push(text, text, text) to authenticated;
revoke execute on function public.remover_inscricao_push(text) from public, anon;
grant execute on function public.remover_inscricao_push(text) to authenticated;
