-- =====================================================================
-- Ganbaru · Fase 3 · Lato manager
-- =====================================================================
-- Gli obiettivi hanno una nota del manager: la scrive quando rimanda
-- una bozza alla persona, perché la corregga. La persona la legge
-- ma non la può cambiare.
-- =====================================================================

alter table public.goals
  add column nota_manager text not null default '' check (length(nota_manager) <= 1000);

-- Stesse regole di prima, più la nota del manager tra i campi
-- che la persona non può toccare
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
      new.nota_manager := '';
      new.modificato_meta_ciclo := false;
      new.modificato_il := null;
      new.modificato_da := null;
    else
      new.avanzamento := old.avanzamento;
      new.esito := old.esito;
      new.nota_esito := old.nota_esito;
      new.nota_manager := old.nota_manager;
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
