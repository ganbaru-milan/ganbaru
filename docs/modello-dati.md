# Modello dati (proposta)

Questa è una proposta di partenza: adattala se trovi una soluzione più semplice, ma spiega ad Alessandro cosa cambi.

## Tabelle
| Tabella | Campi principali | Note |
|---|---|---|
| `profiles` | id (= auth.users.id), username, nome, cognome, reparto, ruolo (`team`/`manager`/`admin`), line_manager_id, attivo, deve_cambiare_password, creato_il | Una riga per persona |
| `goals` | id, person_id, ciclo (data di inizio, es. 2026-11-01), categoria (`personal`/`business`), obiettivo, perche, indicatore, prova, scadenza, tappe, supporto, valore, test (jsonb, 5 booleani), stato (`bozza`/`da_rivedere`/`approvato`), avanzamento (`in_linea`/`a_rischio`/`raggiunto`), esito (`raggiunto`/`parziale`/`non_raggiunto`), nota_esito, modificato_meta_ciclo (bool), aggiornato_il | Massimo 5 per persona e ciclo |
| `checkins` | id, person_id, mese (primo giorno del mese), manager_id, data, budget_pct, upt, atv, ascolto_media, attitude, note, stati_obiettivi (jsonb), preparazione (jsonb: visione, attitude, bisogno, numeri, stati), fatto (bool), condiviso (bool), aggiornato_il | Uno per persona e mese |
| `hansei` | id, person_id, periodo (es. 2027-02-01), manager_id, data, bilancio, voti (jsonb: comportamenti e valori con voto ed esempio, job description), forza_1, forza_2, opportunita (jsonb, fino a 3 con area, azione, supporto), direzione, spunti, autovalutazione (jsonb: voti, esempi, tre domande), autovalutazione_inviata (bool), fatta (bool), condivisa (bool), aggiornato_il | Una per persona e periodo |
| `audit_log` | id, chi, azione, su_chi, quando | Facoltativa: chi ha creato account, resettato password, cancellato dati |

## Regole di accesso (Row Level Security)
- **`profiles`:**
  - ognuno legge il proprio profilo;
  - il manager legge e modifica i profili di cui è line manager;
  - l'admin legge e modifica tutto.
- **`goals`:**
  - la persona legge i propri obiettivi e inserisce o modifica solo quelli in `bozza` o `da_rivedere`;
  - il manager legge e modifica quelli delle sue persone;
  - l'admin legge e modifica tutto.
- **`checkins`:**
  - la persona scrive solo il campo `preparazione` del proprio check-in;
  - la persona legge i campi del manager solo se `condiviso = true`;
  - manager e admin leggono e scrivono come sopra.
- **`hansei`:**
  - la persona scrive solo `autovalutazione` e `autovalutazione_inviata`, finché `fatta = false`;
  - la persona legge voti e note del manager solo se `condivisa = true`;
  - manager e admin leggono e scrivono come sopra.
- **Campi riservati:** se la RLS da sola non basta per nascondere i campi del manager alla persona, usa viste o funzioni dedicate che restituiscono solo i campi permessi.
- **Ruolo:** il ruolo si legge sempre dal database, non da quello che dice il browser.

## Edge Functions (con service role key)
| Funzione | Chi può chiamarla | Cosa fa |
|---|---|---|
| `crea-utente` | Manager, admin | Crea l'utente Auth e il profilo, genera una password temporanea e imposta `deve_cambiare_password = true`. Un manager può creare solo profili `team` con sé stesso come line manager. |
| `reset-password` | Manager (solo per le sue persone), admin | Genera una nuova password temporanea e imposta `deve_cambiare_password = true`. |
| `gestisci-ruolo` | Solo admin | Cambia il ruolo, disattiva o riattiva un account. |
| `cancella-persona` | Solo admin | Cancella i dati di una persona (diritto all'oblio), dopo una conferma. |

Ogni funzione verifica il chiamante leggendo il suo ruolo dal database prima di agire.

## Calcoli
- **Ciclo Kaizen:** si ricava da una data; i cicli iniziano a novembre, febbraio, maggio e agosto.
- **Prossima Hansei Review:** febbraio o agosto. Quella di febbraio copre i cicli di agosto e novembre, quella di agosto i cicli di febbraio e maggio.
- **Media Hansei:** media dei voti presenti su comportamenti e valori.
