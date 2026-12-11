-- Fase 5: excluir a própria conta (LGPD). O app chama preparar_exclusao_conta(), remove as fotos
-- do Storage e apaga o usuário pelo Auth (auth.admin.deleteUser). Os dados da pessoa saem em
-- cascata; o grupo continua para os outros (sem o criador, se era ela).

alter table public.groups alter column criado_por drop not null;
alter table public.groups drop constraint groups_criado_por_fkey,
  add constraint groups_criado_por_fkey foreign key (criado_por) references auth.users (id) on delete set null;

alter table public.group_members drop constraint group_members_user_id_fkey,
  add constraint group_members_user_id_fkey foreign key (user_id) references auth.users (id) on delete cascade;

alter table public.checkins drop constraint checkins_user_id_fkey,
  add constraint checkins_user_id_fkey foreign key (user_id) references auth.users (id) on delete cascade;

alter table public.reacoes drop constraint reacoes_user_id_fkey,
  add constraint reacoes_user_id_fkey foreign key (user_id) references auth.users (id) on delete cascade;

-- Confere a regra do admin (a mesma de sair_do_grupo) e devolve as fotos da pessoa.
-- Não apaga nada: quem apaga é o Auth, depois que o app removeu as fotos.
create function public.preparar_exclusao_conta()
returns table (bucket text, caminho text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  eu public.group_members;
begin
  if uid is null then
    raise exception 'nao_autenticado';
  end if;

  select * into eu from public.group_members gm
  where gm.user_id = uid and gm.saiu_em is null;
  if found and eu.papel = 'admin' and exists (
    select 1 from public.group_members gm
    where gm.group_id = eu.group_id and gm.saiu_em is null and gm.user_id <> uid
  ) then
    raise exception 'transfira_admin';
  end if;

  return query
    select 'checkins'::text, c.foto_path from public.checkins c where c.user_id = uid
    union all
    select 'avatares'::text, p.foto_path from public.profiles p where p.id = uid and p.foto_path is not null;
end;
$$;

revoke execute on function public.preparar_exclusao_conta() from public, anon;
grant execute on function public.preparar_exclusao_conta() to authenticated;
