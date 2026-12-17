# Decisioni aperte

Chiedi queste cose ad Alessandro prima di costruire le parti che ne dipendono. Quando ti risponde, scrivi la risposta qui sotto e togli la domanda dall'elenco.

(Nessuna domanda aperta al momento.)

## Risposte
Date: 6 dicembre 2026.

1. **Visibilità dei manager** (aggiornata il 17 dicembre 2026):
   - un manager vede e compila i dati di tutte le persone **del team** del proprio negozio, più le persone del team di cui è line manager, anche se lavorano nell'altro negozio;
   - **non** vede i colleghi manager. Il line manager vale solo tra manager e team (vedi punto 23).
2. **Assegnazione del line manager:** la possono cambiare l'admin e anche i manager (nel proprio negozio).
3. **Cosa vede la persona del check-in:** quando il manager lo condivide, la persona vede **tutto**: checklist dell'ascolto, comportamenti e valori, stato degli obiettivi, note e prossimi passi, più i numeri del negozio di quel mese (vedi punto 24).
4. **Calibrazione:** non serve nella prima versione. Va pronta **entro maggio 2027**, prima della prima Hansei Review di giugno.
5. **Notifiche:** nessuna per ora. Basta la home, che mostra cosa c'è da fare.
6. **Più negozi:** il sito serve **da subito a due negozi**, Piazza Liberty e Corso Como.
   - Ogni persona ha il campo "negozio".
   - Ogni manager vede il team del proprio negozio, più le persone di cui è line manager (vedi punto 1).
   - Eccezione: chi ha l'opzione "vede entrambi i negozi" vede il team di tutti e due. Ce l'hanno il **senior store manager** e l'account personale di Alessandro, che lavora in entrambi i negozi. Restano manager, non admin.
7. **Dati di prova:** nessuna importazione dal prototipo. Si parte da zero.
8. **Indirizzo del sito:** Alessandro ha rinominato il suo account GitHub. Nuovo nome: `ganbaru-milan`. Il repository è `ganbaru-milan/ganbaru` e il link sarà `ganbaru-milan.github.io/ganbaru`. Niente organizzazione.
9. **Coffee Talk:** nella guida non si scrive con chi si fa (togliere "con Alessandro").
10. **Piano Supabase:** si resta sul piano Free. Se il progetto va in pausa dopo 7 giorni senza uso, Alessandro lo riattiva dal pannello.
11. **Manager e account:** i manager creano account del team e generano nuove password solo per le persone del team. Gli account dei manager li gestiscono gli admin.
12. **Admin:** possono esserci più admin: Alessandro e un altro manager, da indicare. Un account admin serve **solo** a gestire il sito: non ha un percorso personale e non fa da line manager. Chi è admin ha anche un account personale da manager, con cui fa da coach al suo team.
13. ~~I manager hanno il loro Ganbaru~~: superata dal punto 23 (17 dicembre 2026).
14. **Calendario corretto** (7 dicembre 2026). Il calendario della presentazione era sbagliato. Quello giusto:
    - **Kaizen 90:** segue i trimestri dell'anno solare, con kick-off a gennaio, aprile, luglio e ottobre;
    - **Hansei Review:** a giugno (chiude i cicli 1 e 2) e a dicembre (chiude i cicli 3 e 4), sempre preceduta dalla calibrazione dei manager;
    - **check-in:** a febbraio, marzo, maggio, agosto, settembre e novembre;
    - **partenza:** gennaio 2027, senza pilot.
15. **Autovalutazione Hansei:** si apre il mese prima della review, cioè a maggio e a novembre.
16. **Bozza degli obiettivi del ciclo nuovo:** si può scrivere dall'ultimo mese del ciclo prima, per esempio a dicembre per gennaio, così arriva pronta al kick-off.
17. **Rilascio al team:** il team entra nel sito quando è pronta anche la Fase 3, il lato manager.
18. **Guida:** senza le durate dei momenti. Il prototipo è stato tolto dal sito.
19. **Calibrazione:** la vede solo l'admin, che la mostra nella riunione dei manager.
20. **Secondo admin:** ancora da decidere.
21. **Permessi dell'admin sui manager:** chiusa il 17 dicembre 2026. I manager non hanno più un percorso Ganbaru (punto 23), quindi non c'è niente da compilare per loro.
22. **Mail ai manager (in sospeso):** promemoria per scadenze di check-in, kick-off e Hansei. Idea discussa: funzione giornaliera su Supabase e invio con un servizio gratuito (es. Brevo), mail del manager nel Profilo, nessun voto o nota nella mail. Da decidere: quali avvisi, quanto dettaglio, mittente, destinatari.
23. **Ganbaru solo per il team** (17 dicembre 2026). Onitsuka Tiger valuta i manager su un'altra piattaforma aziendale.
    - I manager non hanno più un percorso Ganbaru: niente home personale, obiettivi, check-in o autovalutazione. Quando entrano vanno su "Il mio team".
    - Il manager è il coach del suo team: fa Kaizen 90, check-in, Hansei Review, condivisione, export, account e password.
    - Il line manager si assegna solo alle persone del team. I legami tra manager sono stati tolti.
    - Il database lo garantisce: obiettivi, check-in, autovalutazioni e Hansei si scrivono solo per persone del team.
    - Nessun manager vero aveva dati di percorso: non è stato cancellato niente.
24. **Comportamenti, non numeri** (17 dicembre 2026). Si valutano attitude, comportamenti e quanto ognuno incarna i valori: il risultato è una conseguenza dei comportamenti.
    - Un obiettivo Kaizen 90 è un comportamento che si vede (es. «Propongo sempre un complemento quando chiudo una vendita»), mai un numero personale.
    - I KPI (budget, UPT, ATV) sono **del negozio**: sono l'obiettivo di tutti e servono come verifica. Il manager li scrive una volta al mese nel check-in, sotto "Verifica", e valgono per tutto il negozio (tabella `numeri_negozio`).
    - La persona non scrive più numeri nella preparazione del check-in. I numeri personali già salvati restano nel database ma il sito non li mostra. Non compaiono neanche nei CSV.
    - Check-in e Hansei mettono al centro comportamenti, i sei valori, la job description e la checklist dell'ascolto. Anche l'autovalutazione ha il voto sul proprio ruolo (job description).
