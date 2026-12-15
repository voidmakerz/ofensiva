-- Ajustes da revisão da validação da foto.
-- 1. A data do EXIF é a hora do celular (sem fuso): treino às 23h50 postado depois da meia-noite
--    ou foto tirada em viagem não deve virar suspeita. Tolera 1 dia de diferença.
-- 2. Check-in já contestado (anulado) não recebe validação.

alter table public.checkins drop column conta;
alter table public.checkins drop column suspeito;

alter table public.checkins
  add column suspeito boolean generated always as (
    foto_marca_ia or foto_sem_dados or coalesce(abs(foto_data - data_local) > 1, false)
  ) stored,
  add column conta boolean generated always as (
    not anulado and (
      not (foto_marca_ia or foto_sem_dados or coalesce(abs(foto_data - data_local) > 1, false))
      or validacoes > 0
      or base_contestacao = 0
    )
  ) stored;

grant select (suspeito, conta) on public.checkins to authenticated;

create or replace function public.validar_checkin(p_checkin_id uuid)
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
  if c.anulado then
    raise exception 'checkin_anulado';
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
