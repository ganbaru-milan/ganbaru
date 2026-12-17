-- =====================================================================
-- Ganbaru · Il manager è il coach: il percorso è solo per il team
-- =====================================================================
-- Da dicembre 2026 i manager non hanno più un percorso Ganbaru personale:
-- vengono valutati su un'altra piattaforma aziendale.
--   * Un manager gestisce solo persone del TEAM: quelle del proprio negozio
--     (di entrambi se ha vede_tutti_i_negozi) e quelle di cui è line manager.
--   * Il line manager si assegna solo alle persone del team.
--   * Obiettivi, check-in, autovalutazioni e Hansei si scrivono solo per
--     persone del team. I dati già scritti restano leggibili all'admin.
-- =====================================================================

-- La persona ha un percorso Ganbaru? (solo chi è nel team)
create or replace function private.ha_percorso(persona uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = persona and ruolo = 'team');
$$;
revoke all on function private.ha_percorso(uuid) from public, anon;
grant execute on function private.ha_percorso(uuid) to authenticated;

-- Chi gestisce chi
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
          and p.ruolo = 'team'
          and (
            p.line_manager_id = c.id
            or c.vede_tutti_i_negozi
            or p.negozio_id = c.negozio_id
          )
        )
      )
  );
$$;

-- Il line manager: solo per le persone del team, e deve essere un manager attivo
create or replace function private.controlla_line_manager()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.line_manager_id is not null
     and (tg_op = 'INSERT'
          or new.line_manager_id is distinct from old.line_manager_id
          or new.ruolo is distinct from old.ruolo) then
    if new.ruolo <> 'team' then
      raise exception 'Il line manager si assegna solo alle persone del team';
    end if;
    if not exists (
      select 1 from public.profiles
      where id = new.line_manager_id and attivo and ruolo = 'manager'
    ) then
      raise exception 'Il line manager deve essere un manager con account attivo';
    end if;
  end if;
  return new;
end;
$$;

-- I legami tra manager non servono più
update public.profiles
set line_manager_id = null
where ruolo <> 'team' and line_manager_id is not null;

-- Scrivere un percorso: solo per persone del team
alter policy goals_inserimento on public.goals
  with check (
    private.ha_percorso(person_id) and (
      (person_id = (select auth.uid()) and private.sono_attivo()
         and stato in ('bozza', 'da_rivedere'))
      or private.puo_gestire(person_id)
    )
  );
alter policy goals_modifica on public.goals
  with check (
    private.ha_percorso(person_id) and (
      (person_id = (select auth.uid()) and stato in ('bozza', 'da_rivedere'))
      or private.puo_gestire(person_id)
    )
  );

alter policy prep_inserimento on public.checkin_preparazioni
  with check (person_id = (select auth.uid()) and private.sono_attivo()
              and private.ha_percorso(person_id)
              and not private.checkin_fatto(person_id, mese));
alter policy prep_modifica on public.checkin_preparazioni
  with check (person_id = (select auth.uid())
              and private.ha_percorso(person_id)
              and not private.checkin_fatto(person_id, mese));

alter policy auto_inserimento on public.hansei_autovalutazioni
  with check (person_id = (select auth.uid()) and private.sono_attivo()
              and private.ha_percorso(person_id)
              and not private.hansei_fatta(person_id, periodo));
alter policy auto_modifica on public.hansei_autovalutazioni
  with check (person_id = (select auth.uid())
              and private.ha_percorso(person_id)
              and not private.hansei_fatta(person_id, periodo));

alter policy checkins_inserimento on public.checkins
  with check (private.puo_gestire(person_id) and private.ha_percorso(person_id));
alter policy checkins_modifica on public.checkins
  with check (private.puo_gestire(person_id) and private.ha_percorso(person_id));

alter policy hansei_inserimento on public.hansei
  with check (private.puo_gestire(person_id) and private.ha_percorso(person_id));
alter policy hansei_modifica on public.hansei
  with check (private.puo_gestire(person_id) and private.ha_percorso(person_id));

-- =====================================================================
-- I numeri del negozio
-- =====================================================================
-- I KPI (budget, UPT, ATV) sono del negozio, non della persona: servono
-- come verifica, per capire se i comportamenti funzionano.
-- Il manager li scrive una volta al mese; li legge chi lavora in quel negozio.
-- Le colonne budget_pct, upt e atv di checkins e checkin_preparazioni
-- restano per lo storico, ma il sito non le chiede più.

create table public.numeri_negozio (
  negozio_id text not null references public.negozi(id) on delete cascade,
  mese date not null check (extract(day from mese) = 1),
  budget_pct numeric(6,1) check (budget_pct between 0 and 999),
  upt numeric(5,2) check (upt between 0 and 99),
  atv numeric(8,2) check (atv between 0 and 99999),
  aggiornato_da uuid references public.profiles(id) on delete set null,
  aggiornato_il timestamptz not null default now(),
  primary key (negozio_id, mese)
);
alter table public.numeri_negozio enable row level security;

-- Chi lavora nel negozio (o lo segue) può leggerne i numeri; il manager e l'admin li scrivono
create or replace function private.vedo_negozio(negozio text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles c
    where c.id = (select auth.uid()) and c.attivo
      and (c.ruolo = 'admin' or c.vede_tutti_i_negozi or c.negozio_id = negozio)
  );
$$;
create or replace function private.scrivo_numeri(negozio text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles c
    where c.id = (select auth.uid()) and c.attivo
      and (c.ruolo = 'admin'
           or (c.ruolo = 'manager' and (c.vede_tutti_i_negozi or c.negozio_id = negozio)))
  );
$$;
revoke all on function private.vedo_negozio(text), private.scrivo_numeri(text) from public, anon;
grant execute on function private.vedo_negozio(text), private.scrivo_numeri(text) to authenticated;

create policy numeri_lettura on public.numeri_negozio
  for select to authenticated using (private.vedo_negozio(negozio_id));
create policy numeri_inserimento on public.numeri_negozio
  for insert to authenticated with check (private.scrivo_numeri(negozio_id));
create policy numeri_modifica on public.numeri_negozio
  for update to authenticated
  using (private.scrivo_numeri(negozio_id)) with check (private.scrivo_numeri(negozio_id));
grant select, insert, update on public.numeri_negozio to authenticated;
-- Le funzioni protette (ruolo di servizio) servono per la demo, l'export e la cancellazione
grant all on public.numeri_negozio to service_role;

-- Chi ha scritto i numeri e quando: li mette il database, non il sito
create or replace function private.firma_numeri()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.aggiornato_da := coalesce((select auth.uid()), new.aggiornato_da);
  new.aggiornato_il := now();
  return new;
end;
$$;
create trigger numeri_negozio_firma
  before insert or update on public.numeri_negozio
  for each row execute function private.firma_numeri();
