-- =====================================================================
-- Ganbaru · Fase 5 · Admin: export completo dei dati di una persona
-- =====================================================================
-- Serve quando una persona chiede i suoi dati, o prima di cancellarli.
-- Comprende anche le bozze che la persona non ha inviato (preparazioni
-- del check-in e autovalutazioni), che normalmente nessuno vede.
-- Solo un admin può chiamarla, e ogni export resta nel registro.
-- =====================================================================

create or replace function public.esporta_persona(persona uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  risultato jsonb;
begin
  if not private.e_admin() then
    raise exception 'Solo un admin può scaricare tutti i dati di una persona';
  end if;
  if not exists (select 1 from public.profiles where id = persona) then
    raise exception 'Persona non trovata';
  end if;

  select jsonb_build_object(
    'profilo', (select to_jsonb(p) from public.profiles p where p.id = persona),
    'obiettivi', coalesce((select jsonb_agg(to_jsonb(g) order by g.ciclo, g.creato_il)
                           from public.goals g where g.person_id = persona), '[]'::jsonb),
    'preparazioni', coalesce((select jsonb_agg(to_jsonb(x) order by x.mese)
                              from public.checkin_preparazioni x where x.person_id = persona), '[]'::jsonb),
    'checkin', coalesce((select jsonb_agg(to_jsonb(c) order by c.mese)
                         from public.checkins c where c.person_id = persona), '[]'::jsonb),
    'autovalutazioni', coalesce((select jsonb_agg(to_jsonb(a) order by a.periodo)
                                 from public.hansei_autovalutazioni a where a.person_id = persona), '[]'::jsonb),
    'hansei', coalesce((select jsonb_agg(to_jsonb(h) order by h.periodo)
                        from public.hansei h where h.person_id = persona), '[]'::jsonb)
  ) into risultato;

  insert into public.audit_log (chi, azione, su_chi)
  values ((select auth.uid()), 'esporta-dati', persona);

  return risultato;
end;
$$;

revoke all on function public.esporta_persona(uuid) from public, anon;
grant execute on function public.esporta_persona(uuid) to authenticated;
