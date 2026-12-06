-- =====================================================================
-- Ganbaru · Fase 1 · Permessi espliciti sulle tabelle
-- =====================================================================
-- I progetti Supabase recenti non danno permessi automatici sulle tabelle.
-- Qui si danno solo quelli necessari; poi decidono le regole RLS.
-- TRUNCATE, TRIGGER e REFERENCES non servono a nessuno: si tolgono.
-- =====================================================================

grant usage on schema public to authenticated, service_role;

revoke truncate, trigger, references on all tables in schema public from anon, authenticated, service_role;
revoke all on all tables in schema public from anon;

-- Funzioni protette (Edge Functions): lavorano con service_role
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Utenti collegati: le regole RLS decidono quali righe
grant select on public.negozi to authenticated;
grant select on public.profiles to authenticated;
grant update (nome, cognome, reparto, line_manager_id) on public.profiles to authenticated;
grant select, insert, update, delete on public.goals to authenticated;
grant select, insert, update, delete on public.checkin_preparazioni to authenticated;
grant select, insert, update, delete on public.checkins to authenticated;
grant select, insert, update, delete on public.hansei_autovalutazioni to authenticated;
grant select, insert, update, delete on public.hansei to authenticated;
grant select on public.audit_log to authenticated;
