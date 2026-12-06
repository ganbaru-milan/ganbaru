-- =====================================================================
-- Ganbaru · Chi vede chi tra manager, e più account admin
-- =====================================================================
-- Un manager gestisce:
--   * le persone del TEAM del proprio negozio
--     (di entrambi i negozi se ha vede_tutti_i_negozi);
--   * le persone di cui è line manager, anche se sono manager
--     o lavorano nell'altro negozio.
-- Non vede i colleghi manager né il proprio line manager.
-- Gli account admin servono solo a gestire il sito: non hanno un percorso
-- personale e non possono fare da line manager.
-- =====================================================================

create or replace function public.puo_gestire_da(chi uuid, persona uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles c
    join public.profiles p on p.id = persona
    where c.id = chi
      and c.attivo
      and chi <> persona
      and (
        c.ruolo = 'admin'
        or (
          c.ruolo = 'manager'
          and p.ruolo <> 'admin'
          and (
            p.line_manager_id = c.id
            or (
              p.ruolo = 'team'
              and (c.vede_tutti_i_negozi or p.negozio_id = c.negozio_id)
            )
          )
        )
      )
  );
$$;

-- Il line manager deve essere un manager (non un admin) con account attivo
create or replace function private.controlla_line_manager()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.line_manager_id is not null
     and (tg_op = 'INSERT' or new.line_manager_id is distinct from old.line_manager_id)
     and not exists (
       select 1 from public.profiles
       where id = new.line_manager_id and attivo and ruolo = 'manager'
     ) then
    raise exception 'Il line manager deve essere un manager con account attivo';
  end if;
  return new;
end;
$$;

-- Elenco dei manager che possono fare da line manager
create or replace function public.elenco_manager()
returns table (id uuid, nome text, cognome text, negozio_id text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.nome, p.cognome, p.negozio_id
  from public.profiles p
  where p.attivo
    and p.ruolo = 'manager'
    and private.sono_attivo()
  order by p.nome, p.cognome;
$$;

revoke all on function public.puo_gestire_da(uuid, uuid) from public, anon, authenticated;
grant execute on function public.puo_gestire_da(uuid, uuid) to service_role;
revoke all on function public.elenco_manager() from public, anon;
grant execute on function public.elenco_manager() to authenticated;
