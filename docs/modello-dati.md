# Modello dati

Le tabelle sono in `supabase/migrations/`. Questo file le spiega in breve.

## Cosa è cambiato rispetto alla proposta iniziale
- **Negozi:** c'è la tabella `negozi` (Piazza Liberty, Corso Como) e ogni persona ha un negozio.
- **Senior store manager:** è un manager con `vede_tutti_i_negozi = true`.
- **Parte della persona separata da quella del manager:** la preparazione del check-in e l'autovalutazione Hansei sono in tabelle a parte. Così le regole di accesso sono semplici e sicure: la persona scrive solo nelle sue tabelle, e i campi del manager non le arrivano finché non sono condivisi.
- **Prossimi passi:** nel check-in sono un campo separato dalle note.
- **Solo il team ha un percorso** (dicembre 2026): i manager fanno da coach. Obiettivi, check-in, autovalutazioni e Hansei si scrivono solo per persone con ruolo `team` (funzione `ha_percorso`), e il line manager si assegna solo a loro.
- **Numeri del negozio** (dicembre 2026): budget, UPT e ATV sono del negozio, non della persona. Stanno nella tabella `numeri_negozio`. Le colonne `budget_pct`, `upt` e `atv` di check-in e preparazioni restano per lo storico, ma il sito non le usa più.

## Tabelle
| Tabella | Cosa contiene | Chi scrive |
|---|---|---|
| `negozi` | id e nome del negozio | Nessuno dal sito |
| `profiles` | Una riga per persona: username, nome, cognome, reparto, negozio, ruolo (`team`/`manager`/`admin`), `vede_tutti_i_negozi`, line manager, attivo, `deve_cambiare_password` | Le funzioni protette. Il manager cambia solo nome, cognome, reparto e line manager |
| `goals` | Obiettivi Kaizen 90: ciclo, categoria, gli 8 campi, test (5 sì/no), stato (`bozza`/`da_rivedere`/`approvato`), avanzamento, esito, modifica a metà ciclo, nota del manager quando rimanda una bozza (la persona la legge ma non la cambia) | La persona (solo bozze) e il manager |
| `checkin_preparazioni` | La preparazione della persona: visione, comportamenti e valori (colonna `attitude`), stato degli obiettivi, di cosa ha bisogno, `inviata` | Solo la persona del team, finché il check-in non è fatto |
| `checkins` | La parte del manager: checklist dell'ascolto, comportamenti e valori (colonna `attitude`), stati, note, prossimi passi, `fatto`, `condiviso` | Solo il manager |
| `numeri_negozio` | Budget %, UPT e ATV di un negozio in un mese, chi li ha scritti e quando. Solo verifica, non obiettivi | Manager del negozio e admin. Li legge chi lavora nel negozio |
| `hansei_autovalutazioni` | Voti ed esempi della persona (comportamenti, valori, job description), le tre domande, `inviata` | Solo la persona del team, finché la review non è fatta |
| `hansei` | La parte del manager: bilancio, voti, punti di forza, aree di opportunità, direzione, spunti, `fatta`, `condivisa` | Solo il manager |
| `audit_log` | Chi ha creato account, resettato password, cambiato ruoli, cancellato dati. Solo id, niente nomi | Solo le funzioni protette. Lo legge solo l'admin |

## Chi gestisce chi
Funzione `puo_gestire_da(chi, persona)`. È vera se chi ha l'account attivo, non è la persona stessa, e vale una di queste condizioni:
- è admin;
- è manager, la persona è del **team** e ha lui come line manager oppure lavora nel suo negozio (in tutti i negozi se ha `vede_tutti_i_negozi`).

Quindi un manager non vede i colleghi manager. Gli admin non fanno da line manager e nessun manager li vede.

I manager non hanno un percorso: il database rifiuta obiettivi, preparazioni, check-in, autovalutazioni e Hansei per chi non è nel team.

## Regole di accesso (Row Level Security)
- **Persone:** ognuno legge il proprio profilo e quelli che gestisce.
- **Obiettivi:**
  - la persona legge i suoi e scrive solo bozze;
  - non può approvare, né mettere esiti o stati.
- **Check-in e Hansei del manager:** la persona li vede solo se sono condivisi.
- **Preparazione e autovalutazione:** il manager le vede solo quando la persona le invia.
- **Regole controllate dal database:**
  - massimo 5 obiettivi per ciclo;
  - un obiettivo approvato non torna in bozza;
  - un obiettivo approvato si modifica una sola volta a metà ciclo, e la modifica resta registrata.
- **Ruolo:** si legge sempre dal database.

## Funzioni protette (Edge Functions, in `supabase/functions/`)
| Funzione | Chi | Cosa fa |
|---|---|---|
| `crea-utente` | Manager, admin | Crea account e profilo con password temporanea. Il manager crea solo `team` nel proprio negozio (chi vede entrambi i negozi sceglie il negozio). L'admin crea anche manager e altri admin, senza line manager. |
| `reset-password` | Manager (solo persone `team` che gestisce), admin | Nuova password temporanea, da cambiare al primo accesso |
| `gestisci-ruolo` | Admin | Ruolo (team/manager), negozio, "vede entrambi i negozi", disattiva/riattiva. Di un altro admin si cambia solo lo stato. Un manager con persone assegnate non torna team. Chi diventa manager perde il line manager. |
| `cancella-persona` | Admin | Cancella account e tutti i dati della persona. Per confermare va scritto il nome utente |

## Login
L'email interna è `nomeutente@utenti.ganbaru.invalid`. Il dominio `.invalid` non esiste e non riceve mail. Non si mostra mai all'utente.

## Calcoli
- **Ciclo Kaizen:** è il trimestre dell'anno solare. I cicli iniziano a gennaio, aprile, luglio e ottobre (campo `ciclo`: 1° giorno del trimestre).
- **Prossima Hansei Review:** giugno o dicembre (campo `periodo`: 1° giugno o 1° dicembre). Quella di giugno chiude i cicli di gennaio e aprile, quella di dicembre i cicli di luglio e ottobre.
- **Mesi dei check-in:** febbraio, marzo, maggio, agosto, settembre, novembre. Negli altri mesi c'è il kick-off o la Hansei Review.
- **Media Hansei:** media dei voti presenti su comportamenti e valori. La job description ha un voto a parte, fuori dalla media.
