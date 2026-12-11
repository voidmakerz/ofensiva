-- Fase 5: o autor edita ou apaga o próprio check-in.
-- Apagar remove a linha (reações e contestações vão junto, por cascade), então feed, regras e
-- ranking deixam de contá-lo sem mudança nenhuma. A foto é removida pelo app via Storage API.
-- Regra da seção 4.2: um check-in contestado não libera um novo no mesmo dia. Ao apagar um
-- check-in que tinha contestação, o dia dele fica bloqueado aqui.

create table public.dias_sem_novo_checkin (
  user_id uuid not null references auth.users (id) on delete cascade,
  data_local date not null,
  criado_em timestamptz not null default now(),
  primary key (user_id, data_local)
);

alter table public.dias_sem_novo_checkin enable row level security;
-- Só as funções leem e escrevem.
revoke all on public.dias_sem_novo_checkin from anon, authenticated;

create or replace function public.fazer_checkin(
  p_modalidade text,
  p_comentario text,
  p_foto_path text,
  p_minimo boolean
)
returns public.checkins
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  gid uuid := public.meu_grupo_id();
  hoje date := public.hoje_sp();
  coment text;
  prefixo text;
  resultado public.checkins;
begin
  if gid is null then
    raise exception 'sem_grupo';
  end if;

  if not exists (
    select 1 from public.rotinas r where r.user_id = uid and r.vale_a_partir_de <= hoje
  ) then
    raise exception 'sem_rotina';
  end if;

  if exists (
    select 1 from public.dias_sem_novo_checkin d where d.user_id = uid and d.data_local = hoje
  ) then
    raise exception 'dia_bloqueado';
  end if;

  if p_modalidade is null or p_modalidade not in ('musculacao', 'boxe', 'outra') then
    raise exception 'modalidade_invalida';
  end if;

  coment := nullif(btrim(p_comentario), '');
  if coment is not null and char_length(coment) > 280 then
    raise exception 'comentario_invalido';
  end if;

  prefixo := gid::text || '/' || uid::text || '/';
  if p_foto_path is null
    or not starts_with(p_foto_path, prefixo)
    or substr(p_foto_path, char_length(prefixo) + 1)
      !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'
    or not exists (
      select 1 from storage.objects o where o.bucket_id = 'checkins' and o.name = p_foto_path
    )
  then
    raise exception 'foto_invalida';
  end if;

  begin
    insert into public.checkins (user_id, group_id, data_local, modalidade, comentario, foto_path, minimo)
    values (uid, gid, hoje, p_modalidade, coment, p_foto_path, coalesce(p_minimo, false))
    returning * into resultado;
  exception when unique_violation then
    raise exception 'ja_fez_checkin';
  end;

  return resultado;
end;
$$;

-- Edita o que não muda a contagem: modalidade, comentário e treino mínimo. A foto não muda.
create function public.editar_checkin(
  p_checkin_id uuid,
  p_modalidade text,
  p_comentario text,
  p_minimo boolean
)
returns public.checkins
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  coment text;
  resultado public.checkins;
begin
  if p_modalidade is null or p_modalidade not in ('musculacao', 'boxe', 'outra') then
    raise exception 'modalidade_invalida';
  end if;

  coment := nullif(btrim(p_comentario), '');
  if coment is not null and char_length(coment) > 280 then
    raise exception 'comentario_invalido';
  end if;

  update public.checkins c
  set modalidade = p_modalidade, comentario = coment, minimo = coalesce(p_minimo, false)
  where c.id = p_checkin_id and c.user_id = uid
  returning * into resultado;

  if not found then
    raise exception 'checkin_invalido';
  end if;
  return resultado;
end;
$$;

-- Apaga o próprio check-in e devolve o caminho da foto, para o app removê-la do Storage.
create function public.apagar_checkin(p_checkin_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  c public.checkins;
begin
  select * into c from public.checkins ch
  where ch.id = p_checkin_id and ch.user_id = uid
  for update;
  if not found then
    raise exception 'checkin_invalido';
  end if;

  -- O contador e o anulado ficam no check-in mesmo se a conta de quem contestou for excluída.
  if c.contestacoes > 0 or c.anulado or exists (select 1 from public.contestacoes ct where ct.checkin_id = c.id) then
    insert into public.dias_sem_novo_checkin (user_id, data_local)
    values (uid, c.data_local)
    on conflict do nothing;
  end if;

  delete from public.checkins ch where ch.id = c.id;
  return c.foto_path;
end;
$$;

revoke execute on function public.editar_checkin(uuid, text, text, boolean) from public, anon;
grant execute on function public.editar_checkin(uuid, text, text, boolean) to authenticated;
revoke execute on function public.apagar_checkin(uuid) from public, anon;
grant execute on function public.apagar_checkin(uuid) to authenticated;
