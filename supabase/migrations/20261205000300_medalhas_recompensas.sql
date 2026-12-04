-- Fase 4: medalhas automáticas e recompensas individuais (seção 4.8).
-- Quem grava medalhas e libera recompensas é o servidor, com a chave secreta (service_role):
-- a pessoa só lê as próprias linhas e não consegue se dar uma medalha (D4).

create table public.medalhas (
  user_id uuid not null references auth.users (id) on delete cascade,
  codigo text not null check (codigo in (
    'primeiro_checkin', 'ofensiva_2', 'ofensiva_4', 'ofensiva_8', 'ofensiva_12', 'ofensiva_26', 'ofensiva_52'
  )),
  liberada_em timestamptz not null default now(),
  primary key (user_id, codigo)
);

alter table public.medalhas enable row level security;
revoke all on public.medalhas from anon, authenticated;
grant select on public.medalhas to authenticated;

create policy medalhas_select on public.medalhas for select to authenticated
  using (user_id = (select auth.uid()));

create table public.recompensas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  descricao text not null check (char_length(descricao) between 1 and 80),
  semanas smallint not null check (semanas between 1 and 520),
  criado_em timestamptz not null default now(),
  liberada_em timestamptz,
  cumprida_em timestamptz
);

create index recompensas_user_id on public.recompensas (user_id);

alter table public.recompensas enable row level security;
revoke all on public.recompensas from anon, authenticated;
grant select on public.recompensas to authenticated;

-- Só a dona ou o dono vê as próprias recompensas.
create policy recompensas_select on public.recompensas for select to authenticated
  using (user_id = (select auth.uid()));

-- Gatilho: ofensiva individual de N semanas. Quem libera é o servidor (D5).
-- No máximo 50 por pessoa.
create function public.criar_recompensa(p_descricao text, p_semanas smallint)
returns public.recompensas
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  texto text := btrim(coalesce(p_descricao, ''));
  resultado public.recompensas;
begin
  if char_length(texto) not between 1 and 80 or p_semanas is null or p_semanas not between 1 and 520 then
    raise exception 'recompensa_invalida';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('recompensas:' || uid::text, 0));
  if (select count(*) from public.recompensas r where r.user_id = uid) >= 50 then
    raise exception 'limite_recompensas';
  end if;
  insert into public.recompensas (user_id, descricao, semanas)
  values (uid, texto, p_semanas)
  returning * into resultado;
  return resultado;
end;
$$;

create function public.apagar_recompensa(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
begin
  delete from public.recompensas r where r.id = p_id and r.user_id = uid;
  if not found then
    raise exception 'recompensa_invalida';
  end if;
end;
$$;

create function public.cumprir_recompensa(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  r public.recompensas;
begin
  select * into r from public.recompensas where id = p_id and user_id = uid for update;
  if not found then
    raise exception 'recompensa_invalida';
  end if;
  if r.liberada_em is null then
    raise exception 'recompensa_nao_liberada';
  end if;
  if r.cumprida_em is not null then
    raise exception 'ja_cumprida';
  end if;
  update public.recompensas set cumprida_em = now() where id = p_id;
end;
$$;

revoke execute on function public.criar_recompensa(text, smallint) from public, anon;
grant execute on function public.criar_recompensa(text, smallint) to authenticated;
revoke execute on function public.apagar_recompensa(uuid) from public, anon;
grant execute on function public.apagar_recompensa(uuid) to authenticated;
revoke execute on function public.cumprir_recompensa(uuid) from public, anon;
grant execute on function public.cumprir_recompensa(uuid) to authenticated;
