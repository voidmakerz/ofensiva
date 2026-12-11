-- Fase 5: o admin muda o nome do grupo (mesmas regras de criar_grupo: 1 a 40 caracteres, aparado).

create function public.renomear_grupo(p_nome text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.exigir_perfil();
  eu public.group_members;
  nome_limpo text := btrim(coalesce(p_nome, ''));
begin
  -- trava a própria linha para só renomear enquanto ainda for admin
  select * into eu from public.group_members gm
  where gm.user_id = uid and gm.saiu_em is null
  for update;
  if not found then
    raise exception 'sem_grupo';
  end if;
  if eu.papel <> 'admin' then
    raise exception 'nao_admin';
  end if;

  if char_length(nome_limpo) not between 1 and 40 then
    raise exception 'nome_invalido';
  end if;

  update public.groups set nome = nome_limpo where id = eu.group_id;
  return nome_limpo;
end;
$$;

revoke execute on function public.renomear_grupo(text) from public, anon;
grant execute on function public.renomear_grupo(text) to authenticated;
