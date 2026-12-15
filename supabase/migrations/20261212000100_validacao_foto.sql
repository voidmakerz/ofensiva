-- Fase 6: validação da foto do check-in.
-- O celular lê pistas do arquivo original (de onde veio, data do EXIF, falta de dados da câmera,
-- marca de IA) e manda junto com o check-in. Foto suspeita só conta depois que 1 colega valida
-- (regra de checkinConta, no módulo de regras). Quem está sozinho no grupo não depende disso.
-- As pistas vêm do aparelho: são ajuda para o grupo, não prova. A contestação continua igual.

alter table public.checkins
  add column foto_origem text check (foto_origem in ('camera', 'galeria')),
  add column foto_data date,
  add column foto_sem_dados boolean not null default false,
  add column foto_marca_ia boolean not null default false,
  add column validacoes smallint not null default 0,
  add column suspeito boolean generated always as (
    foto_marca_ia or foto_sem_dados or coalesce(foto_data <> data_local, false)
  ) stored,
  -- O que as regras de ofensiva e pontos usam. Coluna gerada não pode citar outra gerada:
  -- a expressão de "suspeito" se repete aqui.
  add column conta boolean generated always as (
    not anulado and (
      not (foto_marca_ia or foto_sem_dados or coalesce(foto_data <> data_local, false))
      or validacoes > 0
      or base_contestacao = 0
    )
  ) stored;

-- O contador de validações começa em 0 mesmo se alguém tentar inserir outro valor.
create or replace function public.base_contestacao_do_checkin()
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
  new.validacoes := 0;
  return new;
end;
$$;

create table public.validacoes (
  checkin_id uuid not null references public.checkins (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (checkin_id, user_id)
);

alter table public.validacoes enable row level security;
revoke all on public.validacoes from anon, authenticated;
grant select on public.validacoes to authenticated;

-- Cada pessoa vê só as próprias validações (para saber se já validou); o grupo vê o total.
create policy validacoes_select on public.validacoes for select to authenticated
  using (user_id = (select auth.uid()));

-- fazer_checkin ganha as pistas da foto. Os novos parâmetros têm padrão: o app antigo, aberto
-- durante a publicação, continua funcionando (sem pistas, o check-in não fica suspeito).
drop function public.fazer_checkin(text, text, text, boolean);

create function public.fazer_checkin(
  p_modalidade text,
  p_comentario text,
  p_foto_path text,
  p_minimo boolean,
  p_foto_origem text default null,
  p_foto_data date default null,
  p_foto_sem_dados boolean default false,
  p_foto_marca_ia boolean default false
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

  if p_foto_origem is not null and p_foto_origem not in ('camera', 'galeria') then
    raise exception 'foto_invalida';
  end if;

  begin
    insert into public.checkins (
      user_id, group_id, data_local, modalidade, comentario, foto_path, minimo,
      foto_origem, foto_data, foto_sem_dados, foto_marca_ia
    )
    values (
      uid, gid, hoje, p_modalidade, coment, p_foto_path, coalesce(p_minimo, false),
      p_foto_origem, p_foto_data, coalesce(p_foto_sem_dados, false), coalesce(p_foto_marca_ia, false)
    )
    returning * into resultado;
  exception when unique_violation then
    raise exception 'ja_fez_checkin';
  end;

  return resultado;
end;
$$;

revoke execute on function public.fazer_checkin(text, text, text, boolean, text, date, boolean, boolean)
  from public, anon;
grant execute on function public.fazer_checkin(text, text, text, boolean, text, date, boolean, boolean)
  to authenticated;

-- Valida em até 48h, uma vez, sem ser o autor, sem ter contestado, e só quem já era do grupo na
-- hora do check-in e continua nele. Mesmas regras e mesmo sigilo da contestação.
create function public.validar_checkin(p_checkin_id uuid)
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
    raise exception 'validar_proprio';
  end if;
  if now() > c.criado_em + interval '48 hours' then
    raise exception 'validar_prazo_encerrado';
  end if;
  if not exists (
    select 1 from public.group_members gm
    where gm.group_id = c.group_id and gm.user_id = uid
      and gm.saiu_em is null and gm.entrou_em <= c.criado_em
  ) then
    raise exception 'nao_pode_validar';
  end if;
  if exists (select 1 from public.contestacoes ct where ct.checkin_id = c.id and ct.user_id = uid) then
    raise exception 'ja_contestou';
  end if;

  insert into public.validacoes (checkin_id, user_id) values (p_checkin_id, uid)
  on conflict do nothing;
  if not found then
    raise exception 'ja_validou';
  end if;
  update public.checkins set validacoes = validacoes + 1 where id = p_checkin_id;
end;
$$;

revoke execute on function public.validar_checkin(uuid) from public, anon;
grant execute on function public.validar_checkin(uuid) to authenticated;

-- Quem validou não contesta o mesmo check-in (e vice-versa, acima).
create or replace function public.contestar(p_checkin_id uuid)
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
  if exists (select 1 from public.validacoes v where v.checkin_id = c.id and v.user_id = uid) then
    raise exception 'ja_validou';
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

-- O grupo lê as pistas, o total de validações e se o check-in conta. O total de contestações
-- continua escondido.
grant select (
  foto_origem, foto_data, foto_sem_dados, foto_marca_ia, validacoes, suspeito, conta
) on public.checkins to authenticated;
