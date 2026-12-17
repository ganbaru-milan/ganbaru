# Test di accettazione

Prima di dire che il lavoro è finito, verifica tutto con tre account di prova: admin, manager e team. Al termine cancella gli account di prova o segnali chiaramente come tali. Non usare nomi reali del team.

## Account e accesso
- [x] L'admin crea un manager. Il manager entra con la password temporanea e il sito gli chiede subito di cambiarla.
- [x] Il manager crea una persona del team, che entra e cambia la password.
- [x] Il manager resetta la password della persona: la vecchia non funziona più, la nuova temporanea sì.
- [x] Il manager non riesce a creare altri manager né admin, nemmeno chiamando direttamente la funzione.
- [x] Un account disattivato non riesce più a entrare.
- [x] Il pulsante Esci funziona.

## Privacy (la parte più importante)
- [x] Una persona del team non vede in nessuna schermata i dati di un'altra persona.
- [x] Chiamando direttamente l'API di Supabase con il token della persona, non riesce a leggere dati di altri, né i campi del manager non condivisi.
- [x] Un manager non vede le persone che non gli sono assegnate (se questa è la decisione presa).
- [x] Nessuna chiave segreta è presente nel repository né nel codice servito dal sito.

## Flussi lato team
- [x] La home "Il mio Ganbaru" mostra il ciclo in corso, gli obiettivi, il prossimo check-in e la prossima Hansei.
- [x] La persona crea fino a 5 obiettivi: il sesto è bloccato, e compare un avviso se manca una categoria.
- [x] La persona invia gli obiettivi al manager e non li può più modificare dopo l'approvazione.
- [x] La persona prepara il check-in del mese e il manager lo vede.
- [x] La persona compila l'autovalutazione Hansei e il manager la vede accanto ai suoi voti.
- [x] Note e voti del manager compaiono alla persona solo dopo "Condividi".

## Flussi lato manager e admin
- [x] La panoramica del mese conta correttamente i check-in fatti e gli obiettivi da rivedere.
- [x] Il manager approva un obiettivo, ne aggiorna lo stato da un check-in e lo chiude con un esito.
- [x] La modifica a metà ciclo si può fare una volta sola.
- [x] La Hansei Review calcola la media e il bilancio dei due Kaizen 90.
- [ ] **Da provare con Excel:** I CSV si aprono in Excel con le colonne giuste e le lettere accentate corrette.
- [x] L'admin vede tutte le persone e può cancellare i dati di una persona dopo una conferma.

## Manager coach e comportamenti (dicembre 2026)
- [x] Il manager entra e va direttamente su "Il mio team": nel menu non c'è Home, e le pagine del proprio percorso lo riportano al team.
- [x] Nell'elenco del team, nella calibrazione e nella pagina Persone del manager non compaiono altri manager.
- [x] Il database rifiuta obiettivi, preparazioni, autovalutazioni, check-in e Hansei per un manager, anche chiamando l'API direttamente.
- [x] Il line manager si assegna solo a persone del team.
- [x] Il manager scrive i numeri del negozio nel check-in ("Verifica"); la persona li vede in fondo al check-in condiviso, solo per il suo negozio.
- [x] La preparazione del check-in non chiede numeri; l'autovalutazione ha anche il voto sul ruolo.
- [x] Nessun testo di guida, esempi o aiuti propone un KPI personale come obiettivo.
- [x] La demo a 7 passi funziona, con Laura come coach.

## Qualità
- [x] Il sito funziona su un telefono di 360-390 px di larghezza, senza scroll orizzontale.
- [ ] **Da provare sui telefoni veri:** Funziona su Safari iOS e Chrome Android.
- [x] Non ci sono errori nella console del browser.
- [x] Ogni salvataggio mostra un messaggio chiaro, e gli errori di rete mostrano un messaggio comprensibile.
- [x] La guida è più corta di quella del prototipo e si legge bene su telefono.

## Esito (dicembre 2026)
- Le voci con [x] sono state verificate con gli account di prova: prove automatiche sulle regole del database (55), prove sulle funzioni protette e sul database vero, prove nel browser a 360-375 px per ogni fase.
- Manager coach e comportamenti (17 dicembre 2026): 20 prove sulle regole nuove e 55 sulla privacy, prove nel browser con manager, team e admin, e la demo completa a 7 passi a 390 e 1280 px.
- Restano da fare a mano, da Alessandro:
  - aprire i CSV con Excel e controllare le lettere accentate;
  - provare il sito su un iPhone (Safari) e su un Android (Chrome);
  - cancellare gli account di prova `prova.*` quando le prove sono finite.
