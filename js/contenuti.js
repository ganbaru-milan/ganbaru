// Contenuti fissi di Ganbaru (fonte: docs/contenuti.md)

export const COMPORTAMENTI = [
  { k: "risultati", t: "Risultati", f: "«Mi affido a lui/lei quando voglio ottenere risultati straordinari.»" },
  { k: "cliente", t: "Cliente", f: "«Mi affido a lui/lei per far vivere al cliente l'esperienza Onitsuka Tiger.»" },
  { k: "team", t: "Team", f: "«Mi affido a lui/lei per far crescere chi lavora al suo fianco.»" },
  { k: "energia", t: "Energia", f: "«Mi affido a lui/lei perché porta energia positiva, in qualsiasi giornata.»" },
  { k: "proattivita", t: "Proattività", f: "«Mi affido a lui/lei perché si mette in gioco senza aspettare che glielo si chieda.»" },
];

export const VALORI = [
  { k: "ownership", t: "Ownership", f: "Porta a termine quello che inizia senza che glielo si chieda. Propone soluzioni." },
  { k: "respect", t: "Respect", f: "Tratta clienti e colleghi con la stessa cura. Rispetta prodotto, standard e spazi." },
  { k: "teamwork", t: "Teamwork", f: "Aiuta i colleghi nei momenti di picco. Condivide informazioni e clienti." },
  { k: "integrity", t: "Integrity", f: "Racconta il prodotto con sincerità. Rispetta le procedure anche quando nessuno guarda." },
  { k: "courage", t: "Courage", f: "Chiede e dà feedback. Si propone per cose nuove. Affronta con calma le situazioni difficili." },
  { k: "innovation", t: "Innovation", f: "Propone idee su vendita, visual o processi. Prova modi nuovi di raccontare il prodotto." },
];

// Il ruolo: quanto la persona interpreta la sua job description (voto a parte, fuori dalla media)
export const JD = { k: "job_description", t: "Job description", f: "Quanto interpreta il suo ruolo, ogni giorno." };
export const JD_MIA = { k: "job_description", t: "Il mio ruolo", f: "Quanto interpreto la mia job description, ogni giorno." };

// La scala da 1 a 5
export const SCALA = [
  ["In avvio", "Sta iniziando a svilupparlo."],
  ["In crescita", "Lo dimostra in alcune situazioni."],
  ["Solido", "Lo dimostra con costanza: è lo standard del ruolo."],
  ["Distintivo", "Va spesso oltre lo standard."],
  ["Di riferimento", "È un esempio per tutto il team."],
];

// Un obiettivo è un comportamento: i KPI sono del negozio e servono come verifica
export const REGOLA_OBIETTIVO = "Un obiettivo è un comportamento che si vede. I KPI sono del negozio: il tuo obiettivo è il comportamento che li fa crescere, mai un numero personale.";

// Il test prima di approvare un obiettivo
export const TEST = ["Si capisce?", "Si può verificare?", "Ha una data?", "Dipende da me?", "Mi chiede uno sforzo vero?"];

// La scheda Kaizen 90: [campo, etichetta, suggerimento, tipo]
export const CAMPI_OBIETTIVO = [
  ["obiettivo", "1 · Obiettivo", "Cosa vuoi ottenere, in una frase", "area"],
  ["perche", "2 · Perché", "Perché è importante per te e per il negozio", "area"],
  ["indicatore", "3 · Indicatore", "Come si vede che lo fai: es. da 0 a 3 formazioni, 8 vendite su 10 osservate", "testo"],
  ["prova", "4 · Prova", "Come si dimostra che è fatto", "testo"],
  ["scadenza", "5 · Scadenza", "", "data"],
  ["tappe", "6 · Tappe", "I passi intermedi", "area"],
  ["supporto", "7 · Supporto", "Cosa ti serve dal manager", "testo"],
  ["valore", "8 · Valore", "", "valore"],
];

export const CATEGORIE = {
  personal: { t: "Personal", lungo: "Personal development", f: "Chi vuoi diventare: prodotto, relazione con il cliente, lingue, nuove responsabilità." },
  business: { t: "Business", lungo: "Business development", f: "Cosa porti al negozio con i tuoi comportamenti: cliente, team, progetti, processi. Almeno uno legato alle priorità o ai KPI del negozio del trimestre." },
};

export const AVANZAMENTO = { in_linea: "In linea", a_rischio: "A rischio", raggiunto: "Raggiunto" };
export const ESITO = { raggiunto: "Raggiunto", parziale: "Parziale", non_raggiunto: "Non raggiunto" };

// Stato di un obiettivo in parole, con il colore dell'etichetta
export function statoObiettivo(g) {
  if (g.esito) return { t: "Chiuso · " + ESITO[g.esito], c: g.esito === "raggiunto" ? "ok" : "attenzione" };
  if (g.stato === "approvato" && g.avanzamento) {
    return { t: AVANZAMENTO[g.avanzamento], c: g.avanzamento === "a_rischio" ? "attenzione" : "ok" };
  }
  if (g.stato === "approvato") return { t: "Approvato", c: "ok" };
  if (g.stato === "da_rivedere") return { t: "Inviato al manager", c: "gialla" };
  return { t: "Bozza", c: "" };
}

// Media dei voti (comportamenti e valori) di un oggetto voti { comportamenti: {k:{v}}, valori: {...} }
export function mediaVoti(voti) {
  const v = [
    ...COMPORTAMENTI.map((x) => voti?.comportamenti?.[x.k]?.v),
    ...VALORI.map((x) => voti?.valori?.[x.k]?.v),
  ].filter((n) => Number(n) >= 1);
  return v.length ? v.reduce((s, n) => s + Number(n), 0) / v.length : null;
}

export const numero = (n, decimali = 1) =>
  n == null || n === "" ? "–" : Number(n).toLocaleString("it-IT", { maximumFractionDigits: decimali });
