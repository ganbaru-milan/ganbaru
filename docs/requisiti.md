# Requisiti

## Ruoli e permessi
| Azione | Team | Manager | Admin |
|---|---|---|---|
| Vedere la guida | ✓ | ✓ | ✓ |
| Vedere i propri dati (obiettivi, check-in condivisi, review condivise) | ✓ | ✓ | ✓ |
| Proporre o modificare i propri obiettivi in bozza | ✓ | — | — |
| Preparare il proprio check-in e l'autovalutazione Hansei | ✓ | — | — |
| Vedere e compilare i dati delle persone (team del proprio negozio e chi segue come line manager) | — | ✓ | ✓ (tutte) |
| Approvare obiettivi, chiuderli con esito | — | ✓ | ✓ |
| Creare account del team | — | ✓ | ✓ |
| Resettare la password di una persona del team | — | ✓ | ✓ |
| Assegnare il line manager a una persona | — | ✓ (persone che vede) | ✓ |
| Creare, promuovere, disattivare manager; creare altri admin | — | — | ✓ |
| Disattivare account, cancellare i dati di una persona | — | — | ✓ |
| Modificare contenuti e impostazioni (es. testi della guida, cicli) | — | — | ✓ |
| Export CSV | — | ✓ (le sue persone) | ✓ (tutto) |

Gli admin sono Alessandro e un altro manager. Un account admin serve solo a gestire il sito: chi è admin usa un secondo account, personale, per il proprio Ganbaru. Un manager è anche una persona del team: ha un line manager e il suo Ganbaru.

## Account
- **Login:** nome utente e password.
- **Creazione:** il manager crea l'account con nome, cognome, reparto (es. Vendita, Stockroom) e line manager. Il sistema genera una password temporanea, che il manager comunica alla persona.
- **Primo accesso:** la persona deve scegliere una nuova password.
- **Reset:** il manager genera una nuova password temporanea. Anche dopo il reset, la persona deve cambiarla al primo accesso.
- **Disattivazione:** un account disattivato non può più accedere, ma il suo storico resta all'admin.
- **Sessione:** resta aperta sul telefono personale, con un pulsante "Esci" sempre visibile.

## Schermate lato team

### 1. Il mio Ganbaru (home)
Tutto deve stare in poche schermate su telefono.
- **Benvenuto:** saluto con il nome e il ciclo Kaizen 90 in corso (es. "Kaizen 90 · gen – mar 2027").
- **I miei obiettivi:** una card per obiettivo con categoria, titolo, indicatore, scadenza e stato (bozza / approvato / in linea / a rischio / raggiunto), più l'andamento mese per mese nei check-in condivisi (es. feb · In linea → mar · A rischio). Avviso se manca un obiettivo personal o business.
- **Prossimo check-in:** mese, stato ("da preparare" / "preparato" / "fatto") e pulsante "Prepara".
- **Ultimo check-in:** sintesi condivisa dal manager (numeri e prossimi passi).
- **Prossima Hansei Review:** mese, stato dell'autovalutazione e pulsante "Compila".
- **Storico:** cicli passati con gli esiti e review condivise.

### 2. I miei obiettivi
- Scheda a 8 campi, con un massimo di 5 obiettivi e almeno 1 per categoria.
- Il valore si sceglie dalla lista dei sei.
- Il test a 5 domande si spunta per ogni obiettivo.
- La persona può modificare solo le bozze. Gli obiettivi approvati sono in sola lettura, salvo la modifica unica a metà ciclo, che fa il manager.
- Pulsante "Invia al manager": la bozza diventa "da rivedere" per il manager.

### 3. Prepara il check-in
Nei mesi di check-in (febbraio, marzo, maggio, agosto, settembre, novembre) la persona compila:
- la visione del mese;
- budget personale (%), UPT, ATV;
- l'attitude;
- lo stato di ogni obiettivo, che parte da quello dell'ultimo check-in, con l'andamento dei mesi prima;
- di cosa ha bisogno.

### 4. Autovalutazione Hansei
- **Voti:** 5 comportamenti e 6 valori da 1 a 5, ognuno con un esempio.
- **Tre domande:** di cosa sono orgoglioso, dove voglio crescere, cosa mi serve.
- **Invio:** una volta inviata la vede il manager. La persona può correggerla fino a quando la review non è fatta.

### 5. Guida
Pagina separata e breve. Una scheda per argomento, ognuna leggibile in pochi secondi su telefono:
- i momenti;
- check-in;
- Kaizen 90 (con il test e l'esempio di scheda);
- Hansei Review;
- la scala;
- comportamenti e valori;
- il nostro anno;
- chi fa cosa;
- Coffee Talk.

I contenuti sono in `contenuti.md`. Deve essere più corta e ordinata della guida del primo prototipo, senza le durate dei momenti.

### 6. Profilo
Cambia password ed esci.

## Schermate lato manager

### 1. Panoramica del mese
- **Riepilogo:** check-in fatti su totale, obiettivi da rivedere, persone senza obiettivi approvati, prossima Hansei Review.
- **Elenco persone:** per ognuna, stato del check-in del mese, obiettivi del ciclo (approvati su totale) e media dell'ultima Hansei.

### 2. Scheda persona
- **Kaizen 90 per ciclo** (navigazione tra cicli):
  - approva, modifica, aggiorna lo stato e chiudi con esito;
  - la modifica a metà ciclo è consentita una sola volta e va registrata.
- **Check-in:**
  - la preparazione della persona compare accanto ai campi del manager;
  - il manager compila performance, media della checklist dell'ascolto, attitude, stato degli obiettivi, note e prossimi passi;
  - interruttore "Condividi con la persona".
- **Hansei Review:**
  - l'autovalutazione compare accanto ai voti del manager;
  - il bilancio dei due Kaizen 90 e la media della checklist dell'ascolto del semestre si calcolano da soli;
  - il manager compila comportamenti, valori e job description (1-5 con esempio), 2 punti di forza, fino a 3 aree di opportunità con azione e supporto, direzione di crescita e spunti per il prossimo Kaizen 90;
  - interruttore "Condividi con la persona".

### 3. Il mio team
Elenco delle persone, crea account, reset password e assegnazione del line manager (vedi decisioni aperte).

### 4. Export
CSV con separatore punto e virgola per check-in, obiettivi e Hansei delle persone visibili.

## Schermate lato admin
Tutto quello del manager, su tutte le persone, più:
- **Gestione utenti:** ruoli (team / manager), disattivazione e cancellazione dei dati di una persona.
- **Calibrazione:** la vista di tutte le Hansei di un periodo affiancate, con la media per manager, per allineare i voti. Solo per gli admin: la si mostra nella riunione dei manager.
- **Export completo di una persona:** un file con tutti i suoi dati, anche le bozze non inviate. Ogni export resta nel registro. Si propone anche prima di cancellare i dati.
- **Account disattivati:** l'admin può vederli nel Team con il loro storico.
- **Nome dei negozi e testi della guida:** cambiano di rado, si modificano nel codice su richiesta.
- **Export completo.**

## Requisiti generali
- **Interfaccia:** in italiano.
- **Accessibilità:** testi leggibili su telefono, pulsanti grandi (almeno 44 px), contrasto alto e navigazione da tastiera.
- **Conferme:** chiedere conferma prima di eliminare e mostrare un messaggio chiaro dopo ogni salvataggio.
- **Date:** fuso orario Europa/Roma.
