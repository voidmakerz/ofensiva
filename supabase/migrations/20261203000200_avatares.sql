-- Bucket privado de fotos de perfil. Caminho: {user_id}/{uuid}.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

-- Escrita: só na própria pasta.
create policy avatares_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy avatares_update on storage.objects for update to authenticated
  using (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy avatares_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Leitura: o próprio usuário ou membros ativos do mesmo grupo ativo.
create policy avatares_select on storage.objects for select to authenticated
  using (
    bucket_id = 'avatares'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (storage.foldername(name))[1] in (
        select gm.user_id::text
        from public.group_members gm
        where gm.group_id = (select public.meu_grupo_id()) and gm.saiu_em is null
      )
    )
  );
