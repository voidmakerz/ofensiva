-- Fase 1: perfis, grupos e membros.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 40),
  -- Caminho no bucket avatares: {id}/{uuid}.jpg (mesmo formato de fotoPathValido no app).
  foto_path text check (
    foto_path is null
    or (
      starts_with(foto_path, id::text || '/')
      and substr(foto_path, char_length(id::text) + 2)
        ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'
    )
  ),
  modalidade text not null check (modalidade in ('musculacao', 'boxe', 'outra')),
  criado_em timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 40),
  codigo_convite text not null unique,
  criado_por uuid not null references auth.users (id),
  criado_em timestamptz not null default now()
);

create table public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id),
  user_id uuid not null references auth.users (id),
  papel text not null check (papel in ('admin', 'membro')),
  entrou_em timestamptz not null default now(),
  saiu_em timestamptz
);

-- v1: um grupo ativo por pessoa.
create unique index group_members_um_ativo_por_usuario
  on public.group_members (user_id) where saiu_em is null;
create index group_members_group_id_idx on public.group_members (group_id);

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;

-- Privilégios de tabela: escrita nos grupos só pelas funções.
revoke all on public.profiles, public.groups, public.group_members from anon;
revoke all on public.groups, public.group_members from authenticated;
revoke all on public.profiles from authenticated;
grant select on public.groups, public.group_members to authenticated;
grant select on public.profiles to authenticated;
-- Grants por coluna: criado_em fica de fora. O update inclui id porque o upsert do PostgREST
-- faz "set id = excluded.id"; a RLS (using/with check id = auth.uid()) impede trocar o id.
grant insert (id, nome, modalidade, foto_path) on public.profiles to authenticated;
grant update (id, nome, modalidade, foto_path) on public.profiles to authenticated;

-- Grupo ativo do usuário logado. Security definer para evitar recursão de RLS.
create function public.meu_grupo_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select gm.group_id
  from public.group_members gm
  where gm.user_id = (select auth.uid()) and gm.saiu_em is null
  limit 1;
$$;

revoke execute on function public.meu_grupo_id() from public, anon;
grant execute on function public.meu_grupo_id() to authenticated;

-- Políticas
create policy profiles_select on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or id in (
      select gm.user_id from public.group_members gm
      where gm.group_id = (select public.meu_grupo_id()) and gm.saiu_em is null
    )
  );
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy groups_select on public.groups for select to authenticated
  using (id = (select public.meu_grupo_id()));

create policy group_members_select on public.group_members for select to authenticated
  using (group_id = (select public.meu_grupo_id()));

-- Código de convite: 6 caracteres de um alfabeto sem ambiguidades (31 símbolos).
create function public.gerar_codigo_convite()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  alfabeto constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  codigo text;
  b int;
begin
  loop
    codigo := '';
    while char_length(codigo) < 6 loop
      b := get_byte(extensions.gen_random_bytes(1), 0);
      -- descarta bytes >= 248 (31 * 8) para não enviesar o sorteio
      if b < 248 then
        codigo := codigo || substr(alfabeto, (b % 31) + 1, 1);
      end if;
    end loop;
    exit when not exists (select 1 from public.groups g where g.codigo_convite = codigo);
  end loop;
  return codigo;
end;
$$;

revoke execute on function public.gerar_codigo_convite() from public, anon, authenticated;

-- Valida sessão e perfil; devolve o uid.
create function public.exigir_perfil()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'nao_autenticado';
  end if;
  if not exists (select 1 from public.profiles p where p.id = uid) then
    raise exception 'perfil_incompleto';
  end if;
  return uid;
end;
$$;

revoke execute on function public.exigir_perfil() from public, anon, authenticated;

create function public.criar_grupo(p_nome text)
returns public.groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  nome_limpo text := btrim(coalesce(p_nome, ''));
  novo public.groups;
begin
  if char_length(nome_limpo) not between 1 and 40 then
    raise exception 'nome_invalido';
  end if;
  if exists (select 1 from public.group_members gm where gm.user_id = uid and gm.saiu_em is null) then
    raise exception 'ja_tem_grupo';
  end if;

  insert into public.groups (nome, codigo_convite, criado_por)
  values (nome_limpo, public.gerar_codigo_convite(), uid)
  returning * into novo;

  insert into public.group_members (group_id, user_id, papel)
  values (novo.id, uid, 'admin');

  return novo;
exception
  when unique_violation then
    raise exception 'ja_tem_grupo';
end;
$$;

create function public.entrar_no_grupo(p_codigo text)
returns public.groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  codigo text := upper(regexp_replace(coalesce(p_codigo, ''), '[-\s]', '', 'g'));
  grupo public.groups;
begin
  if exists (select 1 from public.group_members gm where gm.user_id = uid and gm.saiu_em is null) then
    raise exception 'ja_tem_grupo';
  end if;

  -- trava o grupo para serializar com sair_do_grupo
  select * into grupo from public.groups g where g.codigo_convite = codigo for update;
  if not found then
    raise exception 'codigo_invalido';
  end if;
  -- grupo sem membros ativos está morto: o código antigo não vale mais
  if not exists (
    select 1 from public.group_members gm
    where gm.group_id = grupo.id and gm.saiu_em is null
  ) then
    raise exception 'codigo_invalido';
  end if;

  insert into public.group_members (group_id, user_id, papel)
  values (grupo.id, uid, 'membro');

  return grupo;
exception
  when unique_violation then
    raise exception 'ja_tem_grupo';
end;
$$;

create function public.sair_do_grupo()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  eu public.group_members;
  gid uuid;
begin
  select gm.group_id into gid from public.group_members gm
  where gm.user_id = uid and gm.saiu_em is null;
  if not found then
    raise exception 'sem_grupo';
  end if;

  -- trava o grupo (mesma ordem de entrar_no_grupo) e relê a própria linha
  perform 1 from public.groups g where g.id = gid for update;
  select * into eu from public.group_members gm
  where gm.user_id = uid and gm.saiu_em is null
  for update;
  if not found then
    raise exception 'sem_grupo';
  end if;

  if eu.papel = 'admin' and exists (
    select 1 from public.group_members gm
    where gm.group_id = eu.group_id and gm.saiu_em is null and gm.user_id <> uid
  ) then
    raise exception 'transfira_admin';
  end if;

  update public.group_members set saiu_em = now() where id = eu.id;
end;
$$;

create function public.remover_membro(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  eu public.group_members;
  alvo public.group_members;
begin
  -- trava a própria linha (como transferir_admin) para não correr com uma transferência
  select * into eu from public.group_members gm
  where gm.user_id = uid and gm.saiu_em is null
  for update;
  if not found then
    raise exception 'sem_grupo';
  end if;
  if eu.papel <> 'admin' then
    raise exception 'nao_admin';
  end if;

  select * into alvo from public.group_members gm
  where gm.user_id = p_user_id and gm.group_id = eu.group_id and gm.saiu_em is null
  for update;
  if not found or p_user_id = uid then
    raise exception 'membro_invalido';
  end if;

  update public.group_members set saiu_em = now() where id = alvo.id;
end;
$$;

create function public.transferir_admin(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  eu public.group_members;
  alvo public.group_members;
begin
  select * into eu from public.group_members gm
  where gm.user_id = uid and gm.saiu_em is null
  for update;
  if not found then
    raise exception 'sem_grupo';
  end if;
  if eu.papel <> 'admin' then
    raise exception 'nao_admin';
  end if;

  select * into alvo from public.group_members gm
  where gm.user_id = p_user_id and gm.group_id = eu.group_id and gm.saiu_em is null
  for update;
  if not found or p_user_id = uid then
    raise exception 'membro_invalido';
  end if;

  update public.group_members set papel = 'membro' where id = eu.id;
  update public.group_members set papel = 'admin' where id = alvo.id;
end;
$$;

create function public.gerar_novo_codigo()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  eu public.group_members;
  novo text;
begin
  -- trava a própria linha para só gerar código enquanto ainda for admin
  select * into eu from public.group_members gm
  where gm.user_id = uid and gm.saiu_em is null
  for update;
  if not found then
    raise exception 'sem_grupo';
  end if;
  if eu.papel <> 'admin' then
    raise exception 'nao_admin';
  end if;

  novo := public.gerar_codigo_convite();
  update public.groups set codigo_convite = novo where id = eu.group_id;
  return novo;
end;
$$;

revoke execute on function
  public.criar_grupo(text), public.entrar_no_grupo(text), public.sair_do_grupo(),
  public.remover_membro(uuid), public.transferir_admin(uuid), public.gerar_novo_codigo()
  from public, anon;
grant execute on function
  public.criar_grupo(text), public.entrar_no_grupo(text), public.sair_do_grupo(),
  public.remover_membro(uuid), public.transferir_admin(uuid), public.gerar_novo_codigo()
  to authenticated;
