// Demo database: everything lives in this browser, with fictional people.
// It imitates the small part of the Supabase client that the site uses,
// so the pages work exactly as in the real site, without a server or passwords.
import { datiIniziali } from "./seed.js";

const CHIAVE_DB = "ganbaru.en.db";
const CHIAVE_UTENTE = "ganbaru.en.utente";

// Every time the site is opened (or reloaded) the demo starts from zero:
// fresh data, nobody signed in, no tour step, the entrance page and the disclaimer.
try {
  for (const k of Object.keys(localStorage)) if (k.startsWith("ganbaru.en.")) localStorage.removeItem(k);
  sessionStorage.removeItem("ganbaru.en.disclaimer");
} catch (_) { /* storage blocked: the demo works in memory */ }
history.replaceState(null, "", location.pathname);

export const configurato = true;
export const emailDaUsername = (u) => u;

let db = leggi();
function leggi() {
  try {
    const d = JSON.parse(localStorage.getItem(CHIAVE_DB));
    if (d && d.versione === datiIniziali().versione) return d;
  } catch (_) { /* fresh start */ }
  return datiIniziali();
}
function scrivi() {
  try { localStorage.setItem(CHIAVE_DB, JSON.stringify(db)); } catch (_) { /* private mode: keeps working in memory */ }
}
export function azzeraDemo() {
  db = datiIniziali();
  scrivi();
}
export const tabella = (nome) => (db[nome] ||= []);
const copia = (x) => JSON.parse(JSON.stringify(x));
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "id-" + Math.random().toString(36).slice(2));
const adesso = () => new Date().toISOString();

// Who is "signed in" in the demo
let utente = localStorage.getItem(CHIAVE_UTENTE);
const ascoltatori = [];
export function entraCome(username) {
  const p = tabella("profiles").find((x) => x.username === username);
  utente = p ? p.id : null;
  if (utente) localStorage.setItem(CHIAVE_UTENTE, utente);
  else localStorage.removeItem(CHIAVE_UTENTE);
}
const errore = (message) => ({ message });

// Default values and rules of each table (as the real database does)
const UNICI = { checkin_preparazioni: ["person_id", "mese"], checkins: ["person_id", "mese"],
  hansei_autovalutazioni: ["person_id", "periodo"], hansei: ["person_id", "periodo"], numeri_negozio: ["negozio_id", "mese"] };

function nuovaRiga(nome, r) {
  const base = { id: uuid(), creato_il: adesso(), aggiornato_il: adesso() };
  if (nome === "goals") {
    Object.assign(base, { categoria: "personal", obiettivo: "", perche: "", indicatore: "", prova: "", scadenza: null, tappe: "",
      supporto: "", valore: "", test: [false, false, false, false, false], stato: "bozza", avanzamento: null, esito: null,
      nota_esito: "", nota_manager: "", modificato_meta_ciclo: false });
  }
  if (nome === "checkins" || nome === "hansei") base.manager_id = utente;
  return { ...base, ...copia(r) };
}

function regole(nome, nuova, vecchia) {
  if (nome !== "goals") return null;
  if (!vecchia) {
    const quanti = tabella("goals").filter((g) => g.person_id === nuova.person_id && g.ciclo === nuova.ciclo).length;
    if (quanti >= 5) return errore("Maximum 5 goals per cycle");
    return null;
  }
  if (vecchia.stato === "approvato" && nuova.stato !== "approvato") return errore("An approved goal cannot go back to draft");
  if (vecchia.stato === "approvato" && ["categoria", "obiettivo", "perche", "indicatore", "prova", "scadenza", "tappe", "supporto", "valore"]
    .some((k) => JSON.stringify(nuova[k]) !== JSON.stringify(vecchia[k]))) {
    if (vecchia.modificato_meta_ciclo) return errore("This goal has already been changed once halfway through the cycle");
    nuova.modificato_meta_ciclo = true;
  }
  return null;
}

const profilo = () => tabella("profiles").find((p) => p.id === utente) || null;

// What each person can see, as in the real site's access rules:
// the line manager sees preparations and self-assessments only once they are sent;
// the team member sees check-ins and reviews only once the line manager shares them.
function visibile(nome, r) {
  const io = profilo();
  if (!io) return false;
  if (io.ruolo === "manager") {
    if (nome === "checkin_preparazioni" || nome === "hansei_autovalutazioni") return r.inviata;
    return true;
  }
  if ("person_id" in r && r.person_id !== io.id) return false;
  if (nome === "checkins") return r.condiviso;
  if (nome === "hansei") return r.condivisa;
  if (nome === "profiles") return r.id === io.id;
  return true;
}

class Domanda {
  constructor(nome) {
    this.nome = nome;
    this.filtri = [];
    this.ordini = [];
    this.azione = "select";
    this.dati = null;
    this.uno = false;
    this.restituisci = false;
  }
  select() { if (this.azione !== "select") this.restituisci = true; return this; }
  eq(c, v) { this.filtri.push((r) => r[c] === v); return this; }
  neq(c, v) { this.filtri.push((r) => r[c] !== v); return this; }
  in(c, l) { this.filtri.push((r) => l.includes(r[c])); return this; }
  gte(c, v) { this.filtri.push((r) => r[c] >= v); return this; }
  gt(c, v) { this.filtri.push((r) => r[c] > v); return this; }
  lte(c, v) { this.filtri.push((r) => r[c] <= v); return this; }
  lt(c, v) { this.filtri.push((r) => r[c] < v); return this; }
  order(c, o = {}) { this.ordini.push([c, o.ascending !== false]); return this; }
  limit() { return this; }
  maybeSingle() { this.uno = true; return this; }
  single() { this.uno = true; return this; }
  insert(d) { this.azione = "insert"; this.dati = d; return this; }
  update(d) { this.azione = "update"; this.dati = d; return this; }
  upsert(d) { this.azione = "upsert"; this.dati = d; return this; }
  delete() { this.azione = "delete"; return this; }

  esegui() {
    const t = tabella(this.nome);
    const passa = (r) => this.filtri.every((f) => f(r));
    let risultato = [];
    if (this.azione === "select") {
      risultato = t.filter(passa).filter((r) => visibile(this.nome, r));
      for (const [c, su] of [...this.ordini].reverse()) {
        risultato.sort((a, b) => (a[c] === b[c] ? 0 : (a[c] ?? "") < (b[c] ?? "") ? (su ? -1 : 1) : (su ? 1 : -1)));
      }
    } else if (this.azione === "insert" || this.azione === "upsert") {
      for (const r of [].concat(this.dati)) {
        const chiavi = UNICI[this.nome];
        const esiste = this.azione === "upsert" && chiavi && t.find((x) => chiavi.every((k) => x[k] === r[k]));
        if (esiste) {
          const nuova = { ...esiste, ...copia(r), aggiornato_il: adesso() };
          t[t.indexOf(esiste)] = nuova;
          risultato.push(nuova);
        } else {
          const nuova = nuovaRiga(this.nome, r);
          const e = regole(this.nome, nuova, null);
          if (e) return { data: null, error: e };
          t.push(nuova);
          risultato.push(nuova);
        }
      }
      scrivi();
    } else if (this.azione === "update") {
      for (let i = 0; i < t.length; i++) {
        if (!passa(t[i])) continue;
        const nuova = { ...t[i], ...copia(this.dati), aggiornato_il: adesso() };
        const e = regole(this.nome, nuova, t[i]);
        if (e) return { data: null, error: e };
        t[i] = nuova;
        risultato.push(nuova);
      }
      scrivi();
    } else if (this.azione === "delete") {
      risultato = t.filter(passa);
      db[this.nome] = t.filter((r) => !passa(r));
      scrivi();
    }
    if (this.azione !== "select" && !this.restituisci) return { data: null, error: null };
    const dati = copia(risultato);
    return { data: this.uno ? dati[0] ?? null : dati, error: null };
  }
  then(ok, ko) {
    return Promise.resolve().then(() => this.esegui()).then(ok, ko);
  }
}


export const sb = {
  from: (nome) => new Domanda(nome),
  async rpc(nome, args = {}) {
    if (nome === "elenco_manager") {
      return { data: copia(tabella("profiles").filter((p) => p.attivo && p.ruolo === "manager")
        .map(({ id, nome, cognome, negozio_id }) => ({ id, nome, cognome, negozio_id }))), error: null };
    }
    if (nome === "esporta_persona") {
      const id = args.persona;
      const di = (t) => copia(tabella(t).filter((r) => r.person_id === id));
      return { data: { profilo: copia(tabella("profiles").find((p) => p.id === id)), obiettivi: di("goals"),
        preparazioni: di("checkin_preparazioni"), checkin: di("checkins"), autovalutazioni: di("hansei_autovalutazioni"), hansei: di("hansei") }, error: null };
    }
    return { data: null, error: null };
  },
  functions: {
    async invoke() {
      return { data: null, error: errore("Not available in the demo") };
    },
  },
  auth: {
    async getSession() { return { data: { session: profilo() ? { user: { id: utente } } : null } }; },
    async getUser() { return { data: { user: profilo() ? { id: utente } : null } }; },
    async signOut() {
      utente = null;
      localStorage.removeItem(CHIAVE_UTENTE);
      ascoltatori.forEach((f) => f("SIGNED_OUT"));
      return { error: null };
    },
    async updateUser() { return { error: null }; },
    onAuthStateChange(f) { ascoltatori.push(f); },
  },
};

export async function funzione() {
  throw new Error("Not available in the demo");
}

export function messaggioErrore(error) {
  return String(error?.message || error || "Something went wrong. Please try again.");
}
