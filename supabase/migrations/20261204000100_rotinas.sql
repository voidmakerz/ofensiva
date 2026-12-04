-- Fase 2: rotina semanal de treino.

-- Data de hoje no fuso de São Paulo (o app inteiro conta dias nesse fuso).
create function public.hoje_sp(p_agora timestamptz default now())
returns date
language sql
stable
set search_path = ''
as $$
  select (p_agora at time zone 'America/Sao_Paulo')::date;
$$;

revoke execute on function public.hoje_sp(timestamptz) from public, anon;
grant execute on function public.hoje_sp(timestamptz) to authenticated;

-- Array de dias estritamente crescente (ordenado e sem repetição).
create function public.dias_em_ordem(p_dias smallint[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select not exists (
    select 1 from generate_subscripts(p_dias, 1) i
    where i > 1 and p_dias[i] <= p_dias[i - 1]
  );
$$;

-- Só o CHECK da tabela usa este helper. Ele roda com o usuário atual, não com o dono;
-- funciona porque o único insert vem de definir_rotina (security definer).
revoke execute on function public.dias_em_ordem(smallint[]) from public, anon, authenticated;

create table public.rotinas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- dias da semana em ISO: 1 = segunda ... 7 = domingo
  dias smallint[] not null check (
    cardinality(dias) between 2 and 6
    and dias <@ '{1,2,3,4,5,6,7}'::smallint[]
    and public.dias_em_ordem(dias)
  ),
  vale_a_partir_de date not null,
  criado_em timestamptz not null default now(),
  unique (user_id, vale_a_partir_de)
);

alter table public.rotinas enable row level security;

revoke all on public.rotinas from anon, authenticated;
grant select on public.rotinas to authenticated;

-- A própria rotina e a dos colegas do grupo ativo.
create policy rotinas_select on public.rotinas for select to authenticated
  using (
    user_id = (select auth.uid())
    or user_id in (
      select gm.user_id from public.group_members gm
      where gm.group_id = (select public.meu_grupo_id()) and gm.saiu_em is null
    )
  );

-- Define a rotina. Sem rotina anterior (ou corrigindo no mesmo dia) vale hoje;
-- caso contrário, vale a partir da próxima segunda.
create function public.definir_rotina(p_dias smallint[])
returns public.rotinas
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  hoje date := public.hoje_sp();
  dias_limpos smallint[];
  alvo date;
  vigente public.rotinas;
  resultado public.rotinas;
begin
  if p_dias is null or exists (select 1 from unnest(p_dias) d where d is null or d not between 1 and 7) then
    raise exception 'rotina_invalida';
  end if;
  select array_agg(distinct d order by d) into dias_limpos from unnest(p_dias) d;
  if coalesce(cardinality(dias_limpos), 0) not between 2 and 6 then
    raise exception 'rotina_invalida';
  end if;

  -- serializa chamadas concorrentes da mesma pessoa
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));

  if not exists (
    select 1 from public.rotinas r where r.user_id = uid and r.vale_a_partir_de <> hoje
  ) then
    alvo := hoje;
  else
    alvo := hoje + (8 - extract(isodow from hoje)::int);
  end if;

  -- mudança para a próxima semana igual à rotina vigente: descarta a pendente
  if alvo > hoje then
    select * into vigente from public.rotinas r
    where r.user_id = uid and r.vale_a_partir_de <= hoje
    order by r.vale_a_partir_de desc
    limit 1;
    if found and vigente.dias = dias_limpos then
      delete from public.rotinas r where r.user_id = uid and r.vale_a_partir_de = alvo;
      return vigente;
    end if;
  end if;

  insert into public.rotinas (user_id, dias, vale_a_partir_de)
  values (uid, dias_limpos, alvo)
  on conflict (user_id, vale_a_partir_de) do update set dias = excluded.dias
  returning * into resultado;

  return resultado;
end;
$$;

revoke execute on function public.definir_rotina(smallint[]) from public, anon;
grant execute on function public.definir_rotina(smallint[]) to authenticated;
