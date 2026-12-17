// Guida: una scheda per argomento, ognuna leggibile in pochi secondi.
// I testi seguono docs/contenuti.md. Comportamenti, valori e scala vengono da contenuti.js,
// gli stessi usati nelle schede.
import { esc } from "../ui.js";
import { COMPORTAMENTI, VALORI, SCALA, TEST, CATEGORIE, REGOLA_OBIETTIVO } from "../contenuti.js";
import { oggiGanbaru, MESI_CHECKIN, MESI_HANSEI } from "../date.js";

const MESI = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto",
  "Settembre", "Ottobre", "Novembre", "Dicembre"];

function momentoDelMese(mese) {
  if ((mese - 1) % 3 === 0) {
    const n = (mese - 1) / 3 + 1;
    return `Kick-off Kaizen 90 · ciclo ${n} (${MESI[mese - 1].slice(0, 3).toLowerCase()} – ${MESI[mese + 1].slice(0, 3).toLowerCase()})`;
  }
  if (MESI_HANSEI.includes(mese)) return `Calibrazione dei manager e Hansei Review (cicli ${mese === 6 ? "1 e 2" : "3 e 4"})`;
  if (MESI_CHECKIN.includes(mese)) return "Check-in";
  return "";
}

const SCHEDE = [
  {
    k: "momenti", t: "I momenti",
    html: () => `
      <dl class="dati colonna">
        <dt>Check-in mensile</dt><dd>Febbraio, marzo, maggio, agosto, settembre, novembre. Comportamenti, valori e Kaizen 90.</dd>
        <dt>Kaizen 90</dt><dd>Kick-off a gennaio, aprile, luglio, ottobre. Gli obiettivi del trimestre.</dd>
        <dt>Hansei Review</dt><dd>Giugno e dicembre. Il semestre: comportamenti, valori, job description e Kaizen 90.</dd>
        <dt>Coffee Talk</dt><dd>Ogni 6 settimane, tutto l'anno. Come sta andando, senza valutazioni.</dd>
      </dl>
      <p class="nota-grigia">Check-in, Kaizen 90 e Hansei Review si fanno sempre con il proprio line manager, che ti fa da coach.</p>`,
  },
  {
    k: "checkin", t: "Check-in",
    html: () => `
      <p>Nei mesi senza kick-off né Hansei Review, nelle prime due settimane del mese.</p>
      <ul class="semplice">
        <li><b>Comportamenti e valori:</b> cosa hai fatto sul piano vendita e con il team, con un esempio concreto.</li>
        <li><b>Checklist dell'ascolto:</b> la media del mese.</li>
        <li><b>Kaizen 90:</b> a che punto sono i tuoi obiettivi (in linea, a rischio, raggiunto).</li>
      </ul>
      <p class="nota-grigia">I numeri sono del negozio (budget, UPT, ATV) e servono solo come verifica: dicono se i comportamenti stanno funzionando.</p>
      <p><b>Parli prima tu.</b> Il check-in parte dalla tua visione del mese: puoi prepararla qui sul sito, dalla home.</p>`,
  },
  {
    k: "kaizen", t: "Kaizen 90",
    html: () => `
      <p>Kaizen vuol dire cambiare in meglio, a piccoli passi. Ogni trimestre ti dai fino a 5 obiettivi, insieme al manager.</p>
      <h3>Due categorie</h3>
      <ul class="semplice">
        <li><b>${CATEGORIE.personal.lungo}:</b> ${esc(CATEGORIE.personal.f)}</li>
        <li><b>${CATEGORIE.business.lungo}:</b> ${esc(CATEGORIE.business.f)}</li>
      </ul>
      <p><b>${esc(REGOLA_OBIETTIVO)}</b></p>
      <h3>Regole</h3>
      <ul class="semplice">
        <li>Massimo 5 obiettivi, almeno 1 per categoria.</li>
        <li>Raggiungibili e verificabili.</li>
        <li>Si cambiano una sola volta, a metà ciclo, e solo per cause esterne.</li>
      </ul>
      <h3>Il ciclo</h3>
      <ol class="semplice">
        <li><b>Bozza:</b> scrivi i tuoi obiettivi sul sito.</li>
        <li><b>Kick-off:</b> con il manager li rendete verificabili e li approvate.</li>
        <li><b>Durante:</b> a ogni check-in guardate a che punto sono.</li>
        <li><b>Chiusura:</b> ogni obiettivo è raggiunto, parziale o non raggiunto.</li>
      </ol>
      <h3>Il test prima di approvare</h3>
      <p>«Tra 90 giorni possiamo dire sì o no, senza discutere?»</p>
      <ul class="semplice">${TEST.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      <h3>Vago o verificabile?</h3>
      <dl class="dati colonna">
        <dt>Vago</dt><dd>Migliorare sul prodotto</dd>
        <dt>Verificabile</dt><dd>Supero il quiz prodotto FW26 con almeno 9 su 10 entro il 31 marzo</dd>
      </dl>
      <dl class="dati colonna">
        <dt>Vago</dt><dd>Proporre di più</dd>
        <dt>Verificabile</dt><dd>Propongo sempre un complemento quando chiudo una vendita: il manager lo vede in 8 vendite su 10 osservate, entro il 31 marzo</dd>
      </dl>
      <dl class="dati colonna">
        <dt>Vago</dt><dd>Accogliere meglio</dd>
        <dt>Verificabile</dt><dd>Apro ogni vendita con il P.I.C.: il manager lo osserva una volta a settimana, entro il 31 marzo</dd>
      </dl>
      <p class="nota-grigia">Il KPI del negozio è l'obiettivo di tutti. Esempio: il negozio vuole portare l'UPT a 1,40, e il tuo obiettivo è proporre sempre un complemento.</p>
      <details>
        <summary>Esempio di scheda a 8 campi</summary>
        <dl class="dati colonna">
          <dt>1 · Obiettivo</dt><dd>Tengo 3 formazioni di 15 minuti al brief sui nuovi arrivi APAC</dd>
          <dt>2 · Perché</dt><dd>Il negozio cresce sull'APAC e io imparo a spiegare il prodotto</dd>
          <dt>3 · Indicatore</dt><dd>Da 0 a 3 formazioni</dd>
          <dt>4 · Prova</dt><dd>Calendario dei brief e materiale preparato</dd>
          <dt>5 · Scadenza</dt><dd>31 marzo</dd>
          <dt>6 · Tappe</dt><dd>Prima formazione a gennaio, seconda a febbraio</dd>
          <dt>7 · Supporto</dt><dd>Un'ora a settimana fuori dal piano per prepararle</dd>
          <dt>8 · Valore</dt><dd>Ownership</dd>
        </dl>
      </details>`,
  },
  {
    k: "hansei", t: "Hansei Review",
    html: () => `
      <p>Hansei vuol dire riflettere su se stessi per capire dove andare. A giugno e a dicembre si guarda il semestre, con il proprio line manager.</p>
      <h3>Lo spirito</h3>
      <ul class="semplice">
        <li>Punti di forza e aree di opportunità.</li>
        <li>Ogni area di opportunità ha un'azione e il supporto del manager.</li>
        <li>Il risultato è una conseguenza dei comportamenti: i numeri del negozio servono solo come verifica.</li>
        <li>Nessuna sorpresa: tutto è già emerso nei check-in.</li>
        <li>Parli prima tu, partendo dalla tua autovalutazione.</li>
      </ul>
      <h3>Prima della review</h3>
      <ul class="semplice">
        <li><b>Tu</b> compili l'autovalutazione sul sito, dal mese prima: comportamenti, valori e il tuo ruolo. Poi rispondi a tre domande: di cosa sono orgoglioso, dove voglio crescere, cosa mi serve.</li>
        <li><b>Il manager</b> raccoglie esempi concreti di comportamenti del semestre e il punto di vista degli altri manager.</li>
        <li><b>Calibrazione:</b> i manager allineano i voti, così ogni livello vale lo stesso per tutti.</li>
      </ul>
      <h3>La review in 4 parti</h3>
      <ol class="semplice">
        <li><b>Bilancio:</b> i due Kaizen 90 e i comportamenti che li hanno resi possibili. Solo fatti.</li>
        <li><b>Comportamenti:</b> voto da 1 a 5, ognuno con un esempio.</li>
        <li><b>Valori:</b> voto da 1 a 5, ognuno con un esempio.</li>
        <li><b>Sviluppo:</b> due punti di forza, aree di opportunità con azione e supporto, direzione di crescita, spunti per il prossimo Kaizen 90.</li>
      </ol>
      <p class="nota-grigia">Si valuta anche quanto interpreti la tua job description e la media della checklist dell'ascolto. Voti e note del manager li vedi quando li condivide.</p>`,
  },
  {
    k: "scala", t: "La scala da 1 a 5",
    html: () => `
      <dl class="dati scala">
        ${SCALA.map(([liv, sig], i) => `<dt>${i + 1} · ${esc(liv)}</dt><dd>${esc(sig)}</dd>`).join("")}
      </dl>
      <p><b>Il 3 vuol dire «fai bene il tuo lavoro».</b> Ogni voto ha un esempio e, dove c'è margine, un'azione per salire di livello.</p>`,
  },
  {
    k: "valori", t: "Comportamenti e valori",
    html: () => `
      <h3>I cinque comportamenti</h3>
      <dl class="dati colonna">${COMPORTAMENTI.map((x) => `<dt>${esc(x.t)}</dt><dd>${esc(x.f)}</dd>`).join("")}</dl>
      <h3>I sei valori, sul piano vendita</h3>
      <dl class="dati colonna">${VALORI.map((x) => `<dt>${esc(x.t)}</dt><dd>${esc(x.f)}</dd>`).join("")}</dl>`,
  },
  {
    k: "anno", t: "Il nostro anno",
    html: () => {
      const oggi = oggiGanbaru();
      return `
        <p>Si parte a gennaio 2027 con il primo kick-off.</p>
        <ol class="anno">
          ${MESI.map((m, i) => `<li ${i + 1 === oggi.mese ? 'class="ora" aria-current="date"' : ""}><b>${m}</b><span>${esc(momentoDelMese(i + 1))}</span></li>`).join("")}
        </ol>
        <ul class="semplice">
          <li>A inizio trimestre, al team meeting, il management presenta le priorità.</li>
          <li>Il Coffee Talk va avanti tutto l'anno, ogni 6 settimane.</li>
          <li>Nei periodi più intensi (Natale, saldi, settimane della moda) i momenti si spostano nelle fasce più tranquille.</li>
        </ul>`;
    },
  },
  {
    k: "chi", t: "Chi fa cosa",
    html: () => `
      <div class="griglia due-col">
        <div>
          <h3>Tu</h3>
          <ul class="semplice">
            <li>Proponi i tuoi obiettivi Kaizen 90.</li>
            <li>Arrivi a ogni check-in con lo stato aggiornato.</li>
            <li>Compili l'autovalutazione prima della Hansei Review.</li>
          </ul>
        </div>
        <div>
          <h3>Il tuo manager, il tuo coach</h3>
          <ul class="semplice">
            <li>Ti aiuta a trasformare gli obiettivi in comportamenti che si vedono.</li>
            <li>Ti osserva sul piano e ti dà tempo e strumenti per crescere.</li>
            <li>Segue le tappe e chiude ogni ciclo con te.</li>
          </ul>
        </div>
      </div>`,
  },
  {
    k: "coffee", t: "Coffee Talk",
    html: () => `
      <p>Un caffè per raccontare come sta andando e condividere le tue idee. Ci si confronta, non si valuta: niente KPI, schede o voti.</p>
      <p>Ogni 6 settimane, tutto l'anno, da lunedì a mercoledì, durante il turno.</p>
      <h3>Tre regole</h3>
      <ul class="semplice">
        <li>Si parla liberamente.</li>
        <li>Resta tra noi.</li>
        <li>Non è un obbligo.</li>
      </ul>
      <p class="nota-grigia">Il Coffee Talk non si registra nel sito.</p>`,
  },
];

export const SEZIONI_GUIDA = SCHEDE.map((s) => s.k);

export async function vistaGuida(app, aperta) {
  app.innerHTML = `
    <section class="stretto guida">
      <p class="occhiello">Ganbaru · 頑張る</p>
      <h1>Guida</h1>
      <p class="sottotitolo">Dare il meglio di sé, insieme.</p>
      <p>Ganbaru è il percorso di ogni persona del team, mese dopo mese. Il manager è il suo coach.</p>
      <p><b>Il risultato è una conseguenza dei comportamenti.</b> Al centro ci sono come lavori, i sei valori e il tuo ruolo.</p>
      <ul class="tre-perche">
        <li><b>Direzione</b><span>Sai dove stai andando, oltre al lavoro di tutti i giorni.</span></li>
        <li><b>Ownership</b><span>Gli obiettivi li proponi tu: la tua crescita è nelle tue mani.</span></li>
        <li><b>Crescita visibile</b><span>I progressi si vedono nei comportamenti, mese dopo mese.</span></li>
      </ul>
      ${SCHEDE.map((s) => `
        <details class="scheda" id="guida-${s.k}" ${s.k === aperta ? "open" : ""}>
          <summary><h2>${esc(s.t)}</h2></summary>
          ${s.html()}
        </details>`).join("")}
      <p class="chiusura">Ogni mese un passo, ogni tre mesi un traguardo, ogni sei mesi uno sguardo indietro per andare avanti.</p>
    </section>`;

  if (aperta) {
    const el = app.querySelector(`#guida-${CSS.escape(aperta)}`);
    // dopo lo scroll in cima che fa la navigazione
    if (el) setTimeout(() => el.scrollIntoView({ block: "start" }), 0);
  }
}
