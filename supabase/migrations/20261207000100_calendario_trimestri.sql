-- =====================================================================
-- Ganbaru · Calendario corretto
-- =====================================================================
-- Kaizen 90 segue i trimestri dell'anno solare: i cicli iniziano
-- a gennaio, aprile, luglio e ottobre.
-- Hansei Review a giugno (cicli di gennaio e aprile)
-- e a dicembre (cicli di luglio e ottobre).
-- =====================================================================

alter table public.goals drop constraint goals_ciclo_check;
alter table public.goals add constraint goals_ciclo_check
  check (extract(day from ciclo) = 1 and extract(month from ciclo) in (1, 4, 7, 10));

alter table public.hansei_autovalutazioni drop constraint hansei_autovalutazioni_periodo_check;
alter table public.hansei_autovalutazioni add constraint hansei_autovalutazioni_periodo_check
  check (extract(day from periodo) = 1 and extract(month from periodo) in (6, 12));

alter table public.hansei drop constraint hansei_periodo_check;
alter table public.hansei add constraint hansei_periodo_check
  check (extract(day from periodo) = 1 and extract(month from periodo) in (6, 12));
