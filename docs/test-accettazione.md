# Test di accettazione

Prima di dire che il lavoro è finito, verifica tutto con tre account di prova: admin, manager e team. Al termine cancella gli account di prova o segnali chiaramente come tali. Non usare nomi reali del team.

## Account e accesso
- [ ] L'admin crea un manager. Il manager entra con la password temporanea e il sito gli chiede subito di cambiarla.
- [ ] Il manager crea una persona del team, che entra e cambia la password.
- [ ] Il manager resetta la password della persona: la vecchia non funziona più, la nuova temporanea sì.
- [ ] Il manager non riesce a creare altri manager né admin, nemmeno chiamando direttamente la funzione.
- [ ] Un account disattivato non riesce più a entrare.
- [ ] Il pulsante Esci funziona.

## Privacy (la parte più importante)
- [ ] Una persona del team non vede in nessuna schermata i dati di un'altra persona.
- [ ] Chiamando direttamente l'API di Supabase con il token della persona, non riesce a leggere dati di altri, né i campi del manager non condivisi.
- [ ] Un manager non vede le persone che non gli sono assegnate (se questa è la decisione presa).
- [ ] Nessuna chiave segreta è presente nel repository né nel codice servito dal sito.

## Flussi lato team
- [ ] La home "Il mio Ganbaru" mostra il ciclo in corso, gli obiettivi, il prossimo check-in e la prossima Hansei.
- [ ] La persona crea fino a 5 obiettivi: il sesto è bloccato, e compare un avviso se manca una categoria.
- [ ] La persona invia gli obiettivi al manager e non li può più modificare dopo l'approvazione.
- [ ] La persona prepara il check-in del mese e il manager lo vede.
- [ ] La persona compila l'autovalutazione Hansei e il manager la vede accanto ai suoi voti.
- [ ] Note e voti del manager compaiono alla persona solo dopo "Condividi".

## Flussi lato manager e admin
- [ ] La panoramica del mese conta correttamente i check-in fatti e gli obiettivi da rivedere.
- [ ] Il manager approva un obiettivo, ne aggiorna lo stato da un check-in e lo chiude con un esito.
- [ ] La modifica a metà ciclo si può fare una volta sola.
- [ ] La Hansei Review calcola la media e il bilancio dei due Kaizen 90.
- [ ] I CSV si aprono in Excel con le colonne giuste e le lettere accentate corrette.
- [ ] L'admin vede tutte le persone e può cancellare i dati di una persona dopo una conferma.

## Qualità
- [ ] Il sito funziona su un telefono di 360-390 px di larghezza, senza scroll orizzontale.
- [ ] Funziona su Safari iOS e Chrome Android.
- [ ] Non ci sono errori nella console del browser.
- [ ] Ogni salvataggio mostra un messaggio chiaro, e gli errori di rete mostrano un messaggio comprensibile.
- [ ] La guida è più corta di quella del prototipo e si legge bene su telefono.
