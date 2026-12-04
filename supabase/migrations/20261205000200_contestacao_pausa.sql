-- Fase 4: contestação de check-in (seção 4.3) e pausa semanal (seção 4.5).

-- ===== Contestação =====

-- base_contestacao: outros membros ativos no momento do check-in (sem o autor).
-- contestacoes: quantas pessoas contestaram. Fica escondida do grupo (grant por coluna, abaixo):
-- o número que sobe na hora em que alguém contesta ajudaria a descobrir quem foi.
-- anulado: contestacoes * 2 > base_contestacao (mesma regra de checkinValido, no módulo de regras).
alter table public.checkins
  add column base_contestacao smallint not null default 0,
  add column contestacoes smallint not null default 0,
  add column anulado boolean not null default false;

create function public.base_contestacao_do_checkin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.base_contestacao := (
    select count(*) from public.group_members gm
    where gm.group_id = new.group_id
      and gm.user_id <> new.user_id
      and gm.entrou_em <= new.criado_em
      and (gm.saiu_em is null or gm.saiu_em > new.criado_em)
  );
  new.contestacoes := 0;
  new.anulado := false;
  return new;
end;
$$;

revoke execute on function public.base_contestacao_do_checkin() from public, anon, authenticated;

create trigger checkins_base_contestacao
  before insert on public.checkins
  for each row execute function public.base_contestacao_do_checkin();

-- Check-ins que já existem.
update public.checkins c set base_contestacao = (
  select count(*) from public.group_members gm
  where gm.group_id = c.group_id
    and gm.user_id <> c.user_id
    and gm.entrou_em <= c.criado_em
    and (gm.saiu_em is null or gm.saiu_em > c.criado_em)
);

create table public.contestacoes (
  checkin_id uuid not null references public.checkins (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (checkin_id, user_id)
);

alter table public.contestacoes enable row level security;
revoke all on public.contestacoes from anon, authenticated;
grant select on public.contestacoes to authenticated;

-- Cada pessoa vê só as próprias contestações: o grupo vê o total (checkins.contestacoes),
-- nunca quem contestou.
create policy contestacoes_select on public.contestacoes for select to authenticated
  using (user_id = (select auth.uid()));

-- Contesta em até 48h, uma vez, sem ser o autor, e só quem já era do grupo na hora
-- do check-in e continua nele. Quem não é do grupo recebe checkin_invalido em qualquer
-- caso: não descobre se o check-in existe, de quem é nem quando foi feito.
create function public.contestar(p_checkin_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  c public.checkins;
begin
  select * into c from public.checkins where id = p_checkin_id for update;
  if not found or c.group_id is distinct from public.meu_grupo_id() then
    raise exception 'checkin_invalido';
  end if;
  if c.user_id = uid then
    raise exception 'proprio_checkin';
  end if;
  if now() > c.criado_em + interval '48 hours' then
    raise exception 'prazo_encerrado';
  end if;
  if not exists (
    select 1 from public.group_members gm
    where gm.group_id = c.group_id and gm.user_id = uid
      and gm.saiu_em is null and gm.entrou_em <= c.criado_em
  ) then
    raise exception 'nao_pode_contestar';
  end if;

  insert into public.contestacoes (checkin_id, user_id) values (p_checkin_id, uid)
  on conflict do nothing;
  if not found then
    raise exception 'ja_contestou';
  end if;
  update public.checkins
  set contestacoes = contestacoes + 1,
      anulado = base_contestacao > 0 and (contestacoes + 1) * 2 > base_contestacao
  where id = p_checkin_id;
end;
$$;

revoke execute on function public.contestar(uuid) from public, anon;
grant execute on function public.contestar(uuid) to authenticated;

-- O grupo lê o check-in sem a coluna contestacoes (só "anulado").
revoke select on public.checkins from authenticated;
grant select (
  id, user_id, group_id, criado_em, data_local, modalidade, comentario, foto_path, minimo,
  base_contestacao, anulado
) on public.checkins to authenticated;

-- ===== Pausa =====

create table public.pausas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  semana date not null check (extract(isodow from semana) = 1), -- segunda-feira
  criado_em timestamptz not null default now(),
  cancelada_em timestamptz
);

create unique index pausas_uma_ativa_por_semana on public.pausas (user_id, semana)
  where cancelada_em is null;

alter table public.pausas enable row level security;
revoke all on public.pausas from anon, authenticated;
grant select on public.pausas to authenticated;

-- As minhas e as ativas do meu grupo (a ofensiva do grupo depende delas). De ex-membros,
-- só as semanas até a saída e feitas antes dela.
create policy pausas_select on public.pausas for select to authenticated
  using (
    user_id = (select auth.uid())
    or (
      cancelada_em is null
      and exists (
        select 1 from public.group_members gm
        where gm.user_id = pausas.user_id
          and gm.group_id = (select public.meu_grupo_id())
          and (
            gm.saiu_em is null
            or (pausas.semana <= public.hoje_sp(gm.saiu_em) and pausas.criado_em <= gm.saiu_em)
          )
      )
    )
  );

-- Semana atual ou futura (até 52 semanas à frente), ainda não pausada, no máximo 4 pausas
-- ativas por ano (conta o ano do domingo da semana). Sem motivo e sem aprovação.
create function public.pausar(p_semana date)
returns public.pausas
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  resultado public.pausas;
begin
  if p_semana is null or extract(isodow from p_semana) <> 1
     or p_semana > date_trunc('week', public.hoje_sp())::date + 364 then
    raise exception 'semana_invalida';
  end if;
  if p_semana < date_trunc('week', public.hoje_sp())::date then
    raise exception 'semana_passada';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('pausas:' || uid::text, 0));

  if exists (
    select 1 from public.pausas p
    where p.user_id = uid and p.semana = p_semana and p.cancelada_em is null
  ) then
    raise exception 'ja_pausada';
  end if;
  if (
    select count(*) from public.pausas p
    where p.user_id = uid and p.cancelada_em is null
      and extract(year from p.semana + 6) = extract(year from p_semana + 6)
  ) >= 4 then
    raise exception 'limite_pausas';
  end if;

  insert into public.pausas (user_id, semana) values (uid, p_semana) returning * into resultado;
  return resultado;
end;
$$;

-- Cancela enquanto a semana não terminou (domingo inclusive).
create function public.cancelar_pausa(p_semana date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
begin
  update public.pausas p set cancelada_em = now()
  where p.user_id = uid and p.semana = p_semana and p.cancelada_em is null
    and p.semana + 6 >= public.hoje_sp();
  if not found then
    raise exception 'nao_pode_cancelar';
  end if;
end;
$$;

revoke execute on function public.pausar(date) from public, anon;
grant execute on function public.pausar(date) to authenticated;
revoke execute on function public.cancelar_pausa(date) from public, anon;
grant execute on function public.cancelar_pausa(date) to authenticated;

-- ===== Participações =====

-- A pessoa sempre vê as próprias linhas, de qualquer grupo: semanas sem grupo
-- contam como pausadas no cálculo individual.
drop policy group_members_select on public.group_members;
create policy group_members_select on public.group_members for select to authenticated
  using (
    group_id = (select public.meu_grupo_id())
    or user_id = (select auth.uid())
  );
