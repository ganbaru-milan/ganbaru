-- =====================================================================
-- Ganbaru · Fase 1 · Tabelle e regole di accesso (Row Level Security)
-- =====================================================================
-- Chi vede cosa:
--   * ognuno vede i propri dati;
--   * un manager vede e compila le persone del proprio negozio
--     e quelle dell'altro negozio di cui è line manager;
--   * il senior store manager (vede_tutti_i_negozi) vede entrambi i negozi;
--   * l'admin vede tutto.
-- Nessuno gestisce i propri dati "da manager": il proprio check-in
-- e la propria Hansei li compila il proprio line manager.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Negozi
-- ---------------------------------------------------------------------
create table public.negozi (
  id   text primary key,
  nome text not null unique
);

insert into public.negozi (id, nome) values
  ('piazza-liberty', 'Piazza Liberty'),
  ('corso-como', 'Corso Como');

-- ---------------------------------------------------------------------
-- Persone (una riga per account)
-- ---------------------------------------------------------------------
create table public.profiles (
  id                     uuid primary key references auth.users (id) on delete cascade,
  username               text not null unique
                           check (username ~ '^[a-z0-9][a-z0-9._-]{2,39}$'),
  nome                   text not null check (length(btrim(nome)) between 1 and 60),
  cognome                text not null default '' check (length(cognome) <= 60),
  reparto                text not null default '' check (length(reparto) <= 40),
  negozio_id             text not null references public.negozi (id),
  ruolo                  text not null default 'team'
                           check (ruolo in ('team', 'manager', 'admin')),
  vede_tutti_i_negozi    boolean not null default false,
  line_manager_id        uuid references public.profiles (id) on delete set null,
  attivo                 boolean not null default true,
  deve_cambiare_password boolean not null default true,
  creato_il              timestamptz not null default now(),
  aggiornato_il          timestamptz not null default now(),
  check (line_manager_id is null or line_manager_id <> id)
);
create index profiles_negozio_idx on public.profiles (negozio_id);
create index profiles_line_manager_idx on public.profiles (line_manager_id);

-- ---------------------------------------------------------------------
-- Funzioni di controllo dei permessi
-- (security definer: leggono i profili senza passare dalle regole RLS,
--  così non si creano giri a vuoto tra regole e tabelle)
-- ---------------------------------------------------------------------

-- "chi" può gestire i dati di "persona"?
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
            c.vede_tutti_i_negozi
            or p.negozio_id = c.negozio_id
            or p.line_manager_id = c.id
          )
        )
      )
  );
$$;

-- L'utente collegato può gestire "persona"?
create or replace function public.puo_gestire(persona uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.puo_gestire_da((select auth.uid()), persona);
$$;

-- L'utente collegato ha un account attivo?
create or replace function public.sono_attivo()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and attivo
  );
$$;

-- L'utente collegato è admin?
create or replace function public.e_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and attivo and ruolo = 'admin'
  );
$$;

-- Aggiorna la colonna aggiornato_il a ogni modifica
create or replace function public.tocca_aggiornato_il()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.aggiornato_il := now();
  return new;
end;
$$;

-- Il line manager deve essere un manager o l'admin, con account attivo
create or replace function public.controlla_line_manager()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.line_manager_id is not null
     and (tg_op = 'INSERT' or new.line_manager_id is distinct from old.line_manager_id)
     and not exists (
       select 1 from public.profiles
       where id = new.line_manager_id and attivo and ruolo in ('manager', 'admin')
     ) then
    raise exception 'Il line manager deve essere un manager con account attivo';
  end if;
  return new;
end;
$$;

create trigger profiles_line_manager
  before insert or update on public.profiles
  for each row execute function public.controlla_line_manager();
create trigger profiles_aggiornato
  before update on public.profiles
  for each row execute function public.tocca_aggiornato_il();

-- Elenco dei manager (nome e negozio), per mostrare il line manager
-- e per scegliere a chi assegnare una persona.
create or replace function public.elenco_manager()
returns table (id uuid, nome text, cognome text, negozio_id text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.nome, p.cognome, p.negozio_id
  from public.profiles p
  where p.attivo
    and p.ruolo in ('manager', 'admin')
    and public.sono_attivo()
  order by p.nome, p.cognome;
$$;

-- Dopo il cambio password: toglie l'obbligo di cambiarla
create or replace function public.password_cambiata()
returns void
language sql security definer set search_path = ''
as $$
  update public.profiles
  set deve_cambiare_password = false
  where id = (select auth.uid());
$$;

-- ---------------------------------------------------------------------
-- Kaizen 90 · obiettivi
-- ---------------------------------------------------------------------
create table public.goals (
  id                    uuid primary key default gen_random_uuid(),
  person_id             uuid not null references public.profiles (id) on delete cascade,
  ciclo                 date not null
                          check (extract(day from ciclo) = 1
                                 and extract(month from ciclo) in (2, 5, 8, 11)),
  categoria             text not null check (categoria in ('personal', 'business')),
  obiettivo             text not null default '' check (length(obiettivo) <= 500),
  perche                text not null default '' check (length(perche) <= 1000),
  indicatore            text not null default '' check (length(indicatore) <= 300),
  prova                 text not null default '' check (length(prova) <= 500),
  scadenza              date,
  tappe                 text not null default '' check (length(tappe) <= 1000),
  supporto              text not null default '' check (length(supporto) <= 500),
  valore                text not null default ''
                          check (valore in ('', 'Ownership', 'Respect', 'Teamwork',
                                            'Integrity', 'Courage', 'Innovation')),
  test                  jsonb not null default '[false,false,false,false,false]',
  stato                 text not null default 'bozza'
                          check (stato in ('bozza', 'da_rivedere', 'approvato')),
  avanzamento           text check (avanzamento in ('in_linea', 'a_rischio', 'raggiunto')),
  esito                 text check (esito in ('raggiunto', 'parziale', 'non_raggiunto')),
  nota_esito            text not null default '' check (length(nota_esito) <= 1000),
  modificato_meta_ciclo boolean not null default false,
  modificato_il         timestamptz,
  modificato_da         uuid references public.profiles (id) on delete set null,
  creato_il             timestamptz not null default now(),
  aggiornato_il         timestamptz not null default now()
);
create index goals_persona_ciclo_idx on public.goals (person_id, ciclo);

-- Regole degli obiettivi che la RLS da sola non può controllare
create or replace function public.regole_goals()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  gestore boolean := public.puo_gestire(new.person_id);
  admin   boolean := public.e_admin();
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

create trigger goals_regole
  before insert or update on public.goals
  for each row execute function public.regole_goals();

-- ---------------------------------------------------------------------
-- Check-in · la preparazione della persona
-- (tabella separata: la persona scrive solo qui)
-- ---------------------------------------------------------------------
create table public.checkin_preparazioni (
  id              uuid primary key default gen_random_uuid(),
  person_id       uuid not null references public.profiles (id) on delete cascade,
  mese            date not null check (extract(day from mese) = 1),
  visione         text not null default '' check (length(visione) <= 2000),
  budget_pct      numeric(6, 1),
  upt             numeric(5, 2),
  atv             numeric(8, 2),
  attitude        text not null default '' check (length(attitude) <= 2000),
  stati_obiettivi jsonb not null default '{}',
  bisogno         text not null default '' check (length(bisogno) <= 2000),
  inviata         boolean not null default false,
  creato_il       timestamptz not null default now(),
  aggiornato_il   timestamptz not null default now(),
  unique (person_id, mese)
);
create trigger checkin_preparazioni_aggiornato
  before update on public.checkin_preparazioni
  for each row execute function public.tocca_aggiornato_il();

-- ---------------------------------------------------------------------
-- Check-in · la parte del manager
-- ---------------------------------------------------------------------
create table public.checkins (
  id              uuid primary key default gen_random_uuid(),
  person_id       uuid not null references public.profiles (id) on delete cascade,
  mese            date not null check (extract(day from mese) = 1),
  manager_id      uuid references public.profiles (id) on delete set null
                    default auth.uid(),
  data            date,
  budget_pct      numeric(6, 1),
  upt             numeric(5, 2),
  atv             numeric(8, 2),
  ascolto_media   numeric(4, 2),
  attitude        text not null default '' check (length(attitude) <= 2000),
  stati_obiettivi jsonb not null default '{}',
  note            text not null default '' check (length(note) <= 3000),
  prossimi_passi  text not null default '' check (length(prossimi_passi) <= 2000),
  fatto           boolean not null default false,
  condiviso       boolean not null default false,
  creato_il       timestamptz not null default now(),
  aggiornato_il   timestamptz not null default now(),
  unique (person_id, mese)
);
create trigger checkins_aggiornato
  before update on public.checkins
  for each row execute function public.tocca_aggiornato_il();

-- Il check-in di quel mese è già fatto? (la persona non può più cambiare la preparazione)
create or replace function public.checkin_fatto(persona uuid, m date)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.checkins
    where person_id = persona and mese = m and fatto
  );
$$;

-- ---------------------------------------------------------------------
-- Hansei Review · l'autovalutazione della persona
-- ---------------------------------------------------------------------
create table public.hansei_autovalutazioni (
  id            uuid primary key default gen_random_uuid(),
  person_id     uuid not null references public.profiles (id) on delete cascade,
  periodo       date not null
                  check (extract(day from periodo) = 1
                         and extract(month from periodo) in (2, 8)),
  voti          jsonb not null default '{}',
  orgoglio      text not null default '' check (length(orgoglio) <= 2000),
  crescita      text not null default '' check (length(crescita) <= 2000),
  bisogno       text not null default '' check (length(bisogno) <= 2000),
  inviata       boolean not null default false,
  creato_il     timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  unique (person_id, periodo)
);
create trigger hansei_autovalutazioni_aggiornato
  before update on public.hansei_autovalutazioni
  for each row execute function public.tocca_aggiornato_il();

-- ---------------------------------------------------------------------
-- Hansei Review · la parte del manager
-- ---------------------------------------------------------------------
create table public.hansei (
  id            uuid primary key default gen_random_uuid(),
  person_id     uuid not null references public.profiles (id) on delete cascade,
  periodo       date not null
                  check (extract(day from periodo) = 1
                         and extract(month from periodo) in (2, 8)),
  manager_id    uuid references public.profiles (id) on delete set null
                  default auth.uid(),
  data          date,
  bilancio      text not null default '' check (length(bilancio) <= 3000),
  voti          jsonb not null default '{}',
  forza_1       text not null default '' check (length(forza_1) <= 500),
  forza_2       text not null default '' check (length(forza_2) <= 500),
  opportunita   jsonb not null default '[]',
  direzione     text not null default '' check (length(direzione) <= 2000),
  spunti        text not null default '' check (length(spunti) <= 2000),
  fatta         boolean not null default false,
  condivisa     boolean not null default false,
  creato_il     timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  unique (person_id, periodo)
);
create trigger hansei_aggiornato
  before update on public.hansei
  for each row execute function public.tocca_aggiornato_il();

-- La Hansei di quel periodo è già fatta? (la persona non può più cambiare l'autovalutazione)
create or replace function public.hansei_fatta(persona uuid, p date)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.hansei
    where person_id = persona and periodo = p and fatta
  );
$$;

-- ---------------------------------------------------------------------
-- Registro delle operazioni sugli account (senza nomi: solo id)
-- ---------------------------------------------------------------------
create table public.audit_log (
  id       bigint generated always as identity primary key,
  chi      uuid,
  azione   text not null,
  su_chi   uuid,
  dettagli jsonb not null default '{}',
  quando   timestamptz not null default now()
);

-- =====================================================================
-- Permessi di base: niente agli utenti anonimi, poi regole RLS
-- =====================================================================
alter table public.negozi                 enable row level security;
alter table public.profiles               enable row level security;
alter table public.goals                  enable row level security;
alter table public.checkin_preparazioni   enable row level security;
alter table public.checkins               enable row level security;
alter table public.hansei_autovalutazioni enable row level security;
alter table public.hansei                 enable row level security;
alter table public.audit_log              enable row level security;

revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon, public;

grant execute on function public.puo_gestire(uuid)          to authenticated;
grant execute on function public.sono_attivo()              to authenticated;
grant execute on function public.e_admin()                  to authenticated;
grant execute on function public.elenco_manager()           to authenticated;
grant execute on function public.password_cambiata()        to authenticated;
grant execute on function public.checkin_fatto(uuid, date)  to authenticated;
grant execute on function public.hansei_fatta(uuid, date)   to authenticated;
grant execute on function public.puo_gestire_da(uuid, uuid) to service_role;
revoke execute on function public.puo_gestire_da(uuid, uuid) from authenticated;

-- Negozi: tutti gli utenti collegati li leggono
create policy negozi_lettura on public.negozi
  for select to authenticated using (true);
revoke insert, update, delete on public.negozi from authenticated;

-- Persone: si legge il proprio profilo e quelli che si gestiscono.
-- Gli account si creano solo con le funzioni protette.
-- Il manager può cambiare solo nome, cognome, reparto e line manager.
create policy profili_lettura on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.puo_gestire(id));
create policy profili_modifica on public.profiles
  for update to authenticated
  using (public.puo_gestire(id))
  with check (public.puo_gestire(id));
revoke insert, update, delete on public.profiles from authenticated;
grant update (nome, cognome, reparto, line_manager_id) on public.profiles to authenticated;

-- Obiettivi
create policy goals_lettura on public.goals
  for select to authenticated
  using (person_id = (select auth.uid()) or public.puo_gestire(person_id));
create policy goals_inserimento on public.goals
  for insert to authenticated
  with check (
    (person_id = (select auth.uid()) and public.sono_attivo()
       and stato in ('bozza', 'da_rivedere'))
    or public.puo_gestire(person_id)
  );
create policy goals_modifica on public.goals
  for update to authenticated
  using (
    (person_id = (select auth.uid()) and public.sono_attivo()
       and stato in ('bozza', 'da_rivedere'))
    or public.puo_gestire(person_id)
  )
  with check (
    (person_id = (select auth.uid()) and stato in ('bozza', 'da_rivedere'))
    or public.puo_gestire(person_id)
  );
create policy goals_cancellazione on public.goals
  for delete to authenticated
  using (
    (person_id = (select auth.uid()) and public.sono_attivo()
       and stato in ('bozza', 'da_rivedere'))
    or public.puo_gestire(person_id)
  );

-- Preparazione del check-in: la scrive la persona finché il check-in non è fatto.
-- Il manager la vede quando la persona la invia.
create policy prep_lettura on public.checkin_preparazioni
  for select to authenticated
  using (person_id = (select auth.uid())
         or (inviata and public.puo_gestire(person_id)));
create policy prep_inserimento on public.checkin_preparazioni
  for insert to authenticated
  with check (person_id = (select auth.uid()) and public.sono_attivo()
              and not public.checkin_fatto(person_id, mese));
create policy prep_modifica on public.checkin_preparazioni
  for update to authenticated
  using (person_id = (select auth.uid()) and public.sono_attivo()
         and not public.checkin_fatto(person_id, mese))
  with check (person_id = (select auth.uid())
              and not public.checkin_fatto(person_id, mese));
create policy prep_cancellazione on public.checkin_preparazioni
  for delete to authenticated
  using (person_id = (select auth.uid())
         and not public.checkin_fatto(person_id, mese));

-- Check-in del manager: la persona lo vede solo quando è condiviso
create policy checkins_lettura on public.checkins
  for select to authenticated
  using ((person_id = (select auth.uid()) and condiviso)
         or public.puo_gestire(person_id));
create policy checkins_inserimento on public.checkins
  for insert to authenticated with check (public.puo_gestire(person_id));
create policy checkins_modifica on public.checkins
  for update to authenticated
  using (public.puo_gestire(person_id)) with check (public.puo_gestire(person_id));
create policy checkins_cancellazione on public.checkins
  for delete to authenticated using (public.puo_gestire(person_id));

-- Autovalutazione Hansei: la scrive la persona finché la review non è fatta.
-- Il manager la vede quando la persona la invia.
create policy auto_lettura on public.hansei_autovalutazioni
  for select to authenticated
  using (person_id = (select auth.uid())
         or (inviata and public.puo_gestire(person_id)));
create policy auto_inserimento on public.hansei_autovalutazioni
  for insert to authenticated
  with check (person_id = (select auth.uid()) and public.sono_attivo()
              and not public.hansei_fatta(person_id, periodo));
create policy auto_modifica on public.hansei_autovalutazioni
  for update to authenticated
  using (person_id = (select auth.uid()) and public.sono_attivo()
         and not public.hansei_fatta(person_id, periodo))
  with check (person_id = (select auth.uid())
              and not public.hansei_fatta(person_id, periodo));
create policy auto_cancellazione on public.hansei_autovalutazioni
  for delete to authenticated
  using (person_id = (select auth.uid())
         and not public.hansei_fatta(person_id, periodo));

-- Hansei del manager: la persona la vede solo quando è condivisa
create policy hansei_lettura on public.hansei
  for select to authenticated
  using ((person_id = (select auth.uid()) and condivisa)
         or public.puo_gestire(person_id));
create policy hansei_inserimento on public.hansei
  for insert to authenticated with check (public.puo_gestire(person_id));
create policy hansei_modifica on public.hansei
  for update to authenticated
  using (public.puo_gestire(person_id)) with check (public.puo_gestire(person_id));
create policy hansei_cancellazione on public.hansei
  for delete to authenticated using (public.puo_gestire(person_id));

-- Registro: lo legge solo l'admin; lo scrivono solo le funzioni protette
create policy audit_lettura on public.audit_log
  for select to authenticated using (public.e_admin());
revoke insert, update, delete on public.audit_log from authenticated;
