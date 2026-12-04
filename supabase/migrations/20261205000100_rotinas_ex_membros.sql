-- O grupo também lê a rotina de quem já saiu dele: a ofensiva do grupo é recalculada desde
-- o início e precisa da meta do ex-membro nas semanas em que ele participou.
-- Do ex-membro, só as rotinas que já valiam até o dia da saída: as que ele definir depois
-- (por exemplo, em outro grupo) não são da conta do grupo antigo.
-- (group_members_select já mostra ao grupo as linhas de quem saiu, com saiu_em.)
drop policy rotinas_select on public.rotinas;

create policy rotinas_select on public.rotinas for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.group_members gm
      where gm.user_id = rotinas.user_id
        and gm.group_id = (select public.meu_grupo_id())
        and (gm.saiu_em is null or rotinas.vale_a_partir_de <= public.hoje_sp(gm.saiu_em))
    )
  );
