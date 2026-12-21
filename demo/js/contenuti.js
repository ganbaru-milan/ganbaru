// Fixed Ganbaru content (English demo)

export const COMPORTAMENTI = [
  { k: "risultati", t: "Results", f: "«I rely on them when I want to achieve outstanding results.»" },
  { k: "cliente", t: "Customer", f: "«I rely on them to give the customer our brand experience.»" },
  { k: "team", t: "Team", f: "«I rely on them to help the people working next to them grow.»" },
  { k: "energia", t: "Energy", f: "«I rely on them because they bring positive energy, whatever the day.»" },
  { k: "proattivita", t: "Proactivity", f: "«I rely on them because they step up without waiting to be asked.»" },
];

export const VALORI = [
  { k: "ownership", t: "Ownership", f: "Finishes what they start without being asked. Proposes solutions." },
  { k: "respect", t: "Respect", f: "Treats customers and colleagues with the same care. Respects product, standards and spaces." },
  { k: "teamwork", t: "Teamwork", f: "Helps colleagues at peak times. Shares information and customers." },
  { k: "integrity", t: "Integrity", f: "Tells the product story honestly. Follows the procedures even when nobody is watching." },
  { k: "courage", t: "Courage", f: "Asks for and gives feedback. Volunteers for new things. Stays calm when it gets difficult." },
  { k: "innovation", t: "Innovation", f: "Proposes ideas on selling, visual or processes. Tries new ways to tell the product story." },
];

// The role: how fully the person embodies their job description (separate score, outside the average)
export const JD = { k: "job_description", t: "Job description", f: "How fully they embody their role, every day." };
export const JD_MIA = { k: "job_description", t: "My role", f: "How fully I embody my job description, every day." };

// The 1 to 5 scale
export const SCALA = [
  ["Starting", "Is starting to develop it."],
  ["Growing", "Shows it in some situations."],
  ["Solid", "Shows it consistently: the standard of the role."],
  ["Distinctive", "Often goes beyond the standard."],
  ["Reference", "An example for the whole team."],
];

// A goal is a behaviour: KPIs belong to the store and are only a check
export const REGOLA_OBIETTIVO = "A goal is a behaviour you can see. KPIs belong to the store: your goal is the behaviour that makes them grow, never a personal number.";

// The test before approving a goal
export const TEST = ["Is it clear?", "Can it be verified?", "Does it have a date?", "Does it depend on me?", "Does it ask for real effort?"];

// The Kaizen 90 card: [field, label, hint, type]
export const CAMPI_OBIETTIVO = [
  ["obiettivo", "1 · Goal", "What you want to achieve, in one sentence", "area"],
  ["perche", "2 · Why", "Why it matters to you and to the store", "area"],
  ["indicatore", "3 · Indicator", "How we can see you do it: e.g. from 0 to 3 trainings, 8 sales out of 10 observed", "testo"],
  ["prova", "4 · Evidence", "How we show it is done", "testo"],
  ["scadenza", "5 · Deadline", "", "data"],
  ["tappe", "6 · Milestones", "The steps along the way", "area"],
  ["supporto", "7 · Support", "What you need from your line manager", "testo"],
  ["valore", "8 · Value", "", "valore"],
];

export const CATEGORIE = {
  personal: { t: "Personal", lungo: "Personal development", f: "Who you want to become: product, customer relationship, languages, new responsibilities." },
  business: { t: "Business", lungo: "Business development", f: "What you bring to the store through your behaviours: customer, team, projects, processes. At least one linked to the store's priorities or KPIs of the quarter." },
};

export const AVANZAMENTO = { in_linea: "On track", a_rischio: "At risk", raggiunto: "Achieved" };
export const ESITO = { raggiunto: "Achieved", parziale: "Partly achieved", non_raggiunto: "Not achieved" };

// The status of a goal in words, with the colour of its label
export function statoObiettivo(g) {
  if (g.esito) return { t: "Closed · " + ESITO[g.esito], c: g.esito === "raggiunto" ? "ok" : "attenzione" };
  if (g.stato === "approvato" && g.avanzamento) {
    return { t: AVANZAMENTO[g.avanzamento], c: g.avanzamento === "a_rischio" ? "attenzione" : "ok" };
  }
  if (g.stato === "approvato") return { t: "Approved", c: "ok" };
  if (g.stato === "da_rivedere") return { t: "Sent to line manager", c: "gialla" };
  return { t: "Draft", c: "" };
}

// Average of the scores (behaviours and values) of a scores object { comportamenti: {k:{v}}, valori: {...} }
export function mediaVoti(voti) {
  const v = [
    ...COMPORTAMENTI.map((x) => voti?.comportamenti?.[x.k]?.v),
    ...VALORI.map((x) => voti?.valori?.[x.k]?.v),
  ].filter((n) => Number(n) >= 1);
  return v.length ? v.reduce((s, n) => s + Number(n), 0) / v.length : null;
}

export const numero = (n, decimali = 1) =>
  n == null || n === "" ? "–" : Number(n).toLocaleString("en-GB", { maximumFractionDigits: decimali });
