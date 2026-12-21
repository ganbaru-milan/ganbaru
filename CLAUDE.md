# Ganbaru · sito per il people development di Onitsuka Tiger Milano Piazza Liberty

Leggi questo file all'inizio di ogni sessione.

Il progetto lo gestisce Alessandro Fasoli (Store Supervisor, People & Development). Non è uno sviluppatore. Con lui:
- parla in italiano semplice;
- prima di scrivere codice proponi un piano e aspetta il suo ok;
- chiedi conferma prima delle scelte importanti;
- digli sempre cosa deve fare lui (account, chiavi, impostazioni), un passo alla volta.

## Mappa del repository
| Percorso | Cosa contiene |
|---|---|
| `CLAUDE.md` | Questo file: obiettivo, regole, scelte tecniche |
| `docs/contenuti.md` | Tutti i contenuti di Ganbaru: momenti, regole, comportamenti, valori, scala, calendario, testi della guida |
| `docs/requisiti.md` | Ruoli, permessi, account, schermate per team, manager e admin |
| `docs/modello-dati.md` | Proposta di tabelle e regole di accesso (Row Level Security) |
| `docs/decisioni-aperte.md` | Domande da fare ad Alessandro prima di costruire |
| `docs/test-accettazione.md` | Cosa verificare prima di dire che è finito |
| `index.html`, `css/`, `js/` | Il sito vero (GitHub Pages). `js/config.js` ha l'URL e la chiave pubblica di Supabase |
| `supabase/migrations/` | Tabelle e regole di accesso del database |
| `supabase/functions/` | Funzioni protette: crea-utente, reset-password, gestisci-ruolo, cancella-persona |
| `assets/` | Logo Ganbaru e font (Gasoek One, Barlow, licenza OFL) |

## Cosa costruire, in breve
Un sito con account dove ognuno vede solo quello che lo riguarda:
- **Team:** home "Il mio Ganbaru" con la panoramica del proprio percorso, più una guida breve in una pagina separata. Ganbaru è solo per il team.
- **Manager:** è il coach. Gestisce il team del suo negozio e chi segue come line manager, crea gli account del team e resetta le password. Non ha un Ganbaru proprio (i manager sono valutati su un'altra piattaforma): entra direttamente su "Il mio team".
- **Admin (Alessandro e un altro manager):** gestione completa, con un account separato da quello personale.

I dettagli sono in `docs/requisiti.md`.

## Scelte tecniche
- **Frontend:** statico su GitHub Pages. Il repository è pubblico.
- **Backend:** Supabase.
  - Auth per i login.
  - Postgres con Row Level Security attiva su **ogni** tabella.
  - Edge Functions per le operazioni che richiedono la service role key: creare utenti, resettare password, disattivare account.
- **Chiavi:**
  - Nel frontend va solo la chiave pubblica (anon / publishable).
  - La service role key va solo nei secrets delle Edge Functions, mai nel repository.
- **Regione:** il progetto Supabase va in una regione UE.
- **Login:** con nome utente e password, perché molti nel team non hanno una mail aziendale. Se Supabase Auth richiede un'email, usa un indirizzo interno derivato dal nome utente e non mostrarlo mai all'utente.
- **Codice:** semplice e mantenibile da chi non è sviluppatore. Niente build complesse se non servono: va bene HTML, CSS e JavaScript con i moduli ES e la libreria supabase-js caricata da CDN con versione fissata.
- **Interfaccia:** mobile first. La maggior parte del team usa il telefono.

## Stato attuale
- Progetto Supabase già creato: nome `ganbaru`, ref `wprdvgxvvyearzpnxcmq`, URL `https://wprdvgxvvyearzpnxcmq.supabase.co`, regione eu-central-2, piano Free. "Enable RLS on new tables automatically" è attivo.
- Repository: `ganbaru-milan/ganbaru` (pubblico; prima si chiamava `Alessandro-Fasoli/ganbaru`). Sito: `https://ganbaru-milan.github.io/ganbaru/`.
- Fase 1 (account e permessi) installata su Supabase e provata: tabelle, regole di accesso, funzioni protette, accesso, cambio password e pagina Persone.
- Registrazione libera chiusa in Supabase Auth, password minima 8 caratteri.
- Account di Alessandro: `admin.alessandro` (admin, gestione del sito) e `alessandro.fasoli` (personale, manager e coach, vede entrambi i negozi). Esistono account di prova `prova.*`, da cancellare dopo le prove.
- Regole tra manager e admin multipli: migrazione `20261207000000_manager_e_admin.sql`.
- Fase 2 (home del team: obiettivi, preparazione del check-in, autovalutazione Hansei) installata e provata. Calendario: Kaizen 90 per trimestri, Hansei a giugno e dicembre, si parte a gennaio 2027 (migrazione `20261207000100_calendario_trimestri.sql`).
- Fase 3 (lato manager) installata e provata: pagina "Il mio team" con riepilogo ed elenco, scheda persona (Kaizen 90, check-in, Hansei Review con condivisione), export CSV. Migrazione `20261208000000_fase3_manager.sql`.
- Pubblicazione: dopo le prove si pubblica direttamente su `main` (ok di Alessandro).
- Fase 4 (guida) pubblicata: pagina "Guida" con una scheda per argomento, testi in `js/viste/guida.js`. Il prototipo è stato tolto (resta nella storia del repository).
- Fase 5 (admin) pubblicata: calibrazione delle Hansei (solo admin), export completo di una persona con la funzione `esporta_persona` (migrazione `20261209000000_fase5_admin.sql`), account disattivati visibili all'admin.
- Da fare: creare il secondo admin quando Alessandro lo indica; cancellare gli account `prova.*` dopo le sue prove.
- **Manager coach e comportamenti, non numeri** (dicembre 2026, migrazione `20261217000000_manager_coach.sql`):
  - i manager non hanno più un percorso Ganbaru e il line manager vale solo tra manager e team;
  - il database rifiuta percorsi per chi non è nel team;
  - gli obiettivi sono comportamenti che si vedono;
  - i KPI (budget, UPT, ATV) sono del negozio, nella tabella `numeri_negozio`, e il manager li scrive nel check-in sotto "Verifica";
  - dettagli in `docs/decisioni-aperte.md`, punti 23 e 24. La vecchia nota sull'admin che compila i percorsi dei manager è chiusa.
- **Account dimostrativi:** negozio `demo` con account `demo.*` e persone inventate. Laura (`demo.manager`) è la coach del team e non ha un percorso suo. Gli account che iniziano con `demo.` vedono il sito in un mese simulato tra ottobre e dicembre 2027 (`MESE_DEMO` in `js/date.js`) e una barra gialla (`js/demo.js`).
  - La barra permette di passare tra Laura (`demo.manager`), Luca (`demo.luca`) e Giulia (`demo.giulia`) senza password, tramite la funzione protetta `demo`, che accetta solo account `demo.*` del negozio `demo`.
  - Barra su una riga in basso, richiudibile. Percorso guidato di 7 passi da ottobre a dicembre 2027 (la visita libera è a ottobre). "Ricomincia la demo" riporta Luca alle bozze già compilate; le bozze del manager (check-in, Hansei ed esiti) si preparano quando si arriva a quel passo.
  - Dopo la demo vanno cancellati: account `demo.*`, negozio `demo`, funzione `demo` su Supabase e in `supabase/functions/demo`, `js/demo.js` e il suo collegamento in `js/app.js`.
- **Demo in inglese per EMEA** (dicembre 2026): cartella `demo/`, all'indirizzo `https://ganbaru-milan.github.io/ganbaru/demo/`.
  - Copia del sito tradotta in inglese, senza Supabase: i dati sono inventati (`demo/js/seed.js`) e restano nel browser di chi la apre (`demo/js/supabase.js` imita il client Supabase). Niente login: all'apertura c'è il disclaimer, poi una pagina d'ingresso con i due lati (Line Manager e Team Member) e il tour guidato.
  - Nel sito: barra laterale su computer con il cambio di lato, la scelta della persona, il mese della demo (ottobre, novembre, dicembre 2027), "Restart the demo" ed "Exit the demo". Dashboard del line manager in `demo/js/viste/dashboard.js`, grafici in `demo/js/grafici.js`, tour di 12 passi in `demo/js/demo.js`.
  - Nessun riferimento esplicito all'azienda o ai negozi; Ganbaru è presentato come framework. Il sito vero e i suoi dati non vengono toccati.
  - Se cambia il sito vero, la demo non si aggiorna da sola: va aggiornata a mano.
- **In sospeso:** mail di promemoria ai manager (vedi `docs/decisioni-aperte.md`, punto 22).
- Le risposte alle decisioni sono in `docs/decisioni-aperte.md`.

## Regole che non cambiano
- **Linguaggio:** mai "errori". Si parla di "punti di forza" e "aree di opportunità".
- **Coffee Talk:** non si registra nel sito.
- **Hansei Review:** il team vede note e voti del manager solo quando il manager li segna come condivisi.
- **Ganbaru è per il team, il manager è il coach.** I manager non hanno un percorso proprio.
- **Comportamenti, non numeri.** Gli obiettivi sono comportamenti che si vedono. I KPI sono del negozio e compaiono solo come verifica, mai come obiettivo personale.

## Stile grafico
- **Colori:** sfondo nero, giallo Onitsuka `#FCCD0C`, bianco. Niente sfondi bianchi a schermo.
- **Caratteri:** Gasoek One per i titoli, Barlow per il testo. I file sono in `assets/fonts`.
- **Logo:** il sigillo Ganbaru, `assets/logo-ganbaru.png`.
- **Testi:** in italiano, frasi brevi e concrete, senza tono da storytelling.

## Repository pubblico: cosa non mettere
Nel codice, nei file e nei commit non vanno:
- nomi, email o dati delle persone del team;
- documenti interni;
- chiavi segrete.

Team e manager si inseriscono dal sito dopo il login e stanno solo nel database. Prima di ogni commit controlla di non aver incluso file `.env`, backup o CSV.

## Prima di dire che è finito
- Segui `docs/test-accettazione.md`.
- Spiega ad Alessandro cosa è cambiato, cosa deve fare lui e come pubblicare.

## Dati personali
Check-in e review sono dati personali dei dipendenti.
- Tieni solo i dati necessari.
- Prevedi l'export e la cancellazione dei dati per singola persona.
- Prima di inserire dati veri, ricorda ad Alessandro di avere l'ok di HR o IT.
