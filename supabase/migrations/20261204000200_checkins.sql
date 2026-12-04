-- Fase 2: check-ins com foto (um por dia) e reações.

create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id),
  group_id uuid not null references public.groups (id),
  criado_em timestamptz not null default now(),
  data_local date not null,
  modalidade text not null check (modalidade in ('musculacao', 'boxe', 'outra')),
  comentario text check (comentario is null or char_length(comentario) between 1 and 280),
  -- Caminho no bucket checkins: {group_id}/{user_id}/{uuid}.jpg (validado em fazer_checkin).
  foto_path text not null unique,
  minimo boolean not null default false,
  unique (user_id, data_local)
);

create index checkins_grupo_criado_idx on public.checkins (group_id, criado_em desc);

create table public.reacoes (
  checkin_id uuid not null references public.checkins (id) on delete cascade,
  user_id uuid not null references auth.users (id),
  emoji text not null check (emoji in ('🔥', '💪', '👏', '🥊', '❤️')),
  criado_em timestamptz not null default now(),
  primary key (checkin_id, user_id, emoji)
);

alter table public.checkins enable row level security;
alter table public.reacoes enable row level security;

-- Escrita só pelas funções.
revoke all on public.checkins, public.reacoes from anon, authenticated;
grant select on public.checkins, public.reacoes to authenticated;

-- Check-ins do meu grupo ativo e os meus (mesmo depois de sair do grupo).
create policy checkins_select on public.checkins for select to authenticated
  using (
    group_id = (select public.meu_grupo_id())
    or user_id = (select auth.uid())
  );

-- Reação visível quando o check-in é visível (a RLS de checkins vale na subquery).
create policy reacoes_select on public.reacoes for select to authenticated
  using (
    exists (select 1 from public.checkins c where c.id = reacoes.checkin_id)
  );

-- Bucket privado de fotos. Caminho: {group_id}/{user_id}/{uuid}.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('checkins', 'checkins', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

create policy checkins_obj_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'checkins'
    and (storage.foldername(name))[1] = (select public.meu_grupo_id())::text
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

create policy checkins_obj_select on storage.objects for select to authenticated
  using (
    bucket_id = 'checkins'
    and (
      (storage.foldername(name))[1] = (select public.meu_grupo_id())::text
      or (storage.foldername(name))[2] = (select auth.uid())::text
    )
  );

-- Limpa a foto de um envio que falhou: só na própria pasta e se nenhum check-in a usa.
create policy checkins_obj_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'checkins'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and not exists (select 1 from public.checkins c where c.foto_path = objects.name)
  );

create function public.fazer_checkin(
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

revoke execute on function public.fazer_checkin(text, text, text, boolean) from public, anon;
grant execute on function public.fazer_checkin(text, text, text, boolean) to authenticated;

-- Adiciona a reação; se já existe, remove. Devolve true se adicionou.
create function public.alternar_reacao(p_checkin_id uuid, p_emoji text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  dono uuid;
begin
  select c.user_id into dono
  from public.checkins c
  where c.id = p_checkin_id and c.group_id = public.meu_grupo_id();
  if not found then
    raise exception 'checkin_invalido';
  end if;
  if dono = uid then
    raise exception 'checkin_proprio';
  end if;
  if p_emoji is null or p_emoji not in ('🔥', '💪', '👏', '🥊', '❤️') then
    raise exception 'emoji_invalido';
  end if;

  delete from public.reacoes r
  where r.checkin_id = p_checkin_id and r.user_id = uid and r.emoji = p_emoji;
  if found then
    return false;
  end if;

  -- on conflict: toque duplo concorrente não vira erro 23505 (a reação já está ligada).
  insert into public.reacoes (checkin_id, user_id, emoji) values (p_checkin_id, uid, p_emoji)
  on conflict do nothing;
  return true;
end;
$$;

revoke execute on function public.alternar_reacao(uuid, text) from public, anon;
grant execute on function public.alternar_reacao(uuid, text) to authenticated;
