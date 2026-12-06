-- =====================================================================
-- Ganbaru · Fase 1 · Funzioni di controllo in uno schema privato
-- =====================================================================
-- Le funzioni usate dalle regole RLS non devono essere chiamabili dal sito
-- (per esempio checkin_fatto direbbe se il check-in di un altro è fatto).
-- Lo schema "private" non è esposto dall'API di Supabase.
-- Le regole RLS continuano a funzionare: puntano alle funzioni, non al nome.
-- Restano pubbliche solo elenco_manager() e password_cambiata(), che il sito usa,
-- e puo_gestire_da(), che può chiamare solo il ruolo di servizio.
-- =====================================================================

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

alter function public.puo_gestire(uuid)         set schema private;
alter function public.sono_attivo()             set schema private;
alter function public.e_admin()                 set schema private;
alter function public.checkin_fatto(uuid, date) set schema private;
alter function public.hansei_fatta(uuid, date)  set schema private;
alter function public.tocca_aggiornato_il()     set schema private;
alter function public.controlla_line_manager()  set schema private;
alter function public.regole_goals()            set schema private;

-- Dentro le funzioni i nomi sono scritti per intero: vanno aggiornati
create or replace function private.puo_gestire(persona uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.puo_gestire_da((select auth.uid()), persona);
$$;

create or replace function public.elenco_manager()
returns table (id uuid, nome text, cognome text, negozio_id text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.nome, p.cognome, p.negozio_id
  from public.profiles p
  where p.attivo
    and p.ruolo in ('manager', 'admin')
    and private.sono_attivo()
  order by p.nome, p.cognome;
$$;

create or replace function private.regole_goals()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  gestore boolean := private.puo_gestire(new.person_id);
  admin   boolean := private.e_admin();
begin
  if tg_op = 'UPDATE' then
    if new.person_id <> old.person_id or new.ciclo <> old.ciclo then
      raise exception 'Persona e ciclo di un obiettivo non si possono cambiare';
    end if;
  end if;

  -- La persona stessa (non il manager): solo bozze, niente campi del manager.
  -- auth.uid() è vuoto quando lavora il sistema (funzioni o pannello Supabase).
  if not gestore and (select auth.uid()) is not null then
    if new.stato not in ('bozza', 'da_rivedere') then
      raise exception 'Solo il manager può approvare un obiettivo';
    end if;
    if tg_op = 'INSERT' then
      new.avanzamento := null;
      new.esito := null;
      new.nota_esito := '';
      new.modificato_meta_ciclo := false;
      new.modificato_il := null;
      new.modificato_da := null;
    else
      new.avanzamento := old.avanzamento;
      new.esito := old.esito;
      new.nota_esito := old.nota_esito;
      new.modificato_meta_ciclo := old.modificato_meta_ciclo;
      new.modificato_il := old.modificato_il;
      new.modificato_da := old.modificato_da;
    end if;
  end if;

  -- Massimo 5 obiettivi per persona e ciclo
  if tg_op = 'INSERT' and (
       select count(*) from public.goals
       where person_id = new.person_id and ciclo = new.ciclo
     ) >= 5 then
    raise exception 'Massimo 5 obiettivi per ciclo';
  end if;

  if tg_op = 'UPDATE' and old.stato = 'approvato' then
    -- Un obiettivo approvato non torna in bozza (salvo l'admin)
    if new.stato <> 'approvato' and not admin then
      raise exception 'Un obiettivo approvato non torna in bozza';
    end if;
    -- Modifica a metà ciclo: una volta sola, e resta registrata
    if new.stato = 'approvato' and (
         new.categoria, new.obiettivo, new.perche, new.indicatore, new.prova,
         new.scadenza, new.tappe, new.supporto, new.valore
       ) is distinct from (
         old.categoria, old.obiettivo, old.perche, old.indicatore, old.prova,
         old.scadenza, old.tappe, old.supporto, old.valore
       ) then
      if old.modificato_meta_ciclo and not admin then
        raise exception 'Questo obiettivo è già stato modificato una volta a metà ciclo';
      end if;
      new.modificato_meta_ciclo := true;
      new.modificato_il := now();
      new.modificato_da := (select auth.uid());
    end if;
  end if;

  new.aggiornato_il := now();
  return new;
end;
$$;

revoke all on all functions in schema private from public, anon;
grant execute on function private.puo_gestire(uuid)         to authenticated;
grant execute on function private.sono_attivo()             to authenticated;
grant execute on function private.e_admin()                 to authenticated;
grant execute on function private.checkin_fatto(uuid, date) to authenticated;
grant execute on function private.hansei_fatta(uuid, date)  to authenticated;
