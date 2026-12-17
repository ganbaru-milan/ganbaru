// Ganbaru · avvio del sito e navigazione tra le pagine
import { sb, configurato, messaggioErrore } from "./supabase.js";
import { $, esc, avviso } from "./ui.js";
import { vistaAccesso, vistaCambioPassword } from "./viste/accesso.js";
import { vistaHome } from "./viste/home.js";
import { vistaPersone } from "./viste/persone.js";
import { vistaProfilo } from "./viste/profilo.js";
import { vistaObiettivi } from "./viste/obiettivi.js";
import { vistaCheckin } from "./viste/checkin.js";
import { vistaHansei } from "./viste/hansei.js";
import { vistaTeam } from "./viste/team.js";
import { vistaPersona } from "./viste/persona.js";
import { vistaGuida } from "./viste/guida.js";
import { vistaCalibrazione } from "./viste/calibrazione.js";
import { segnaDemo } from "./demo.js";

// Quello che sappiamo dell'utente collegato
export const stato = { profilo: null, negozi: [] };

const app = $("#app");
const menu = $("#menu");

const PAGINE = {
  "": { titolo: "Il mio Ganbaru", vista: vistaHome },
  obiettivi: { titolo: "I miei obiettivi", vista: vistaObiettivi, solo: ["team"] },
  checkin: { titolo: "Prepara il check-in", vista: vistaCheckin, solo: ["team"] },
  hansei: { titolo: "Autovalutazione Hansei", vista: vistaHansei, solo: ["team"] },
  team: { titolo: "Il mio team", vista: (app, id) => (id ? vistaPersona(app, id) : vistaTeam(app)), solo: ["manager", "admin"] },
  persone: { titolo: "Persone", vista: vistaPersone, solo: ["manager", "admin"] },
  calibrazione: { titolo: "Calibrazione", vista: vistaCalibrazione, solo: ["admin"] },
  guida: { titolo: "Guida", vista: vistaGuida },
  profilo: { titolo: "Profilo", vista: vistaProfilo },
};

const gestisce = () => ["manager", "admin"].includes(stato.profilo?.ruolo);
// Il manager non ha un percorso Ganbaru suo: fa da coach, la sua pagina di partenza è il team
const casa = () => (stato.profilo?.ruolo === "manager" ? "team" : "");

function disegnaMenu() {
  if (!stato.profilo || stato.profilo.deve_cambiare_password) {
    menu.hidden = true;
    return;
  }
  const pagina = location.hash.replace(/^#\/?/, "").split("/")[0];
  const admin = stato.profilo.ruolo === "admin";
  // Le pagine del proprio percorso stanno sotto "Home"; per il manager "Persone" sta sotto "Team"
  const attuale = ["obiettivi", "checkin", "hansei"].includes(pagina) ? ""
    : (pagina === "persone" && !admin) || pagina === "calibrazione" ? "team" : pagina;
  const voci = [
    ...(casa() === "" ? [["", "Home"]] : []),
    ...(gestisce() ? [["team", "Team"]] : []),
    ...(admin ? [["persone", "Persone"]] : []),
    ["guida", "Guida"], ["profilo", "Profilo"],
  ];
  menu.hidden = false;
  menu.innerHTML = voci
    .map(([k, t]) => `<a href="#/${k}" ${k === attuale ? 'aria-current="page"' : ""}>${t}</a>`)
    .join("") + `<button type="button" class="esci" data-esci>Esci</button>`;
}

menu.addEventListener("click", async (e) => {
  if (e.target.closest("[data-esci]")) await esci();
});

export async function esci() {
  await sb.auth.signOut({ scope: "local" });
  stato.profilo = null;
  location.hash = "#/";
  await avvia();
}

// Legge il proprio profilo e i negozi
export async function caricaProfilo() {
  const { data: utente } = await sb.auth.getUser();
  if (!utente?.user) return null;
  const [{ data: p, error }, { data: negozi }] = await Promise.all([
    sb.from("profiles").select("*").eq("id", utente.user.id).maybeSingle(),
    sb.from("negozi").select("id, nome").order("nome"),
  ]);
  if (error) throw error;
  stato.profilo = p;
  stato.negozi = negozi || [];
  segnaDemo(p, avvia);
  return p;
}

export const nomeNegozio = (id) => stato.negozi.find((n) => n.id === id)?.nome || "";

async function mostra() {
  const [chiave, parametro] = location.hash.replace(/^#\/?/, "").split("/");
  const pagina = PAGINE[chiave] || PAGINE[""];
  if (pagina === PAGINE[""] && casa() !== "" || pagina.solo && !pagina.solo.includes(stato.profilo.ruolo)) {
    // Pagina non prevista per questo ruolo: si va alla pagina di partenza, senza lasciare traccia nella cronologia
    history.replaceState(null, "", "#/" + casa());
    return mostra();
  }
  disegnaMenu();
  document.title = `${pagina.titolo} · Ganbaru`;
  $("#negozio").textContent = nomeNegozio(stato.profilo.negozio_id);
  app.innerHTML = '<p class="nota-grigia">Caricamento…</p>';
  app.onclick = app.onchange = null;
  try {
    await pagina.vista(app, parametro);
  } catch (err) {
    console.error(err);
    app.innerHTML = `<div class="riquadro-avviso" role="alert">${esc(messaggioErrore(err))}</div>`;
  }
  scrollTo(0, 0);
  app.focus({ preventScroll: true });
}

export async function avvia() {
  if (!configurato) {
    app.innerHTML = '<div class="riquadro-avviso">Il sito non è ancora collegato al database.</div>';
    return;
  }
  const { data } = await sb.auth.getSession();
  if (!data.session) {
    stato.profilo = null;
    segnaDemo(null, avvia);
    disegnaMenu();
    $("#negozio").textContent = "";
    return vistaAccesso(app);
  }
  let p;
  try {
    p = await caricaProfilo();
  } catch (err) {
    app.innerHTML = `<div class="riquadro-avviso" role="alert">${esc(messaggioErrore(err))}</div>`;
    return;
  }
  if (!p || !p.attivo) {
    await sb.auth.signOut({ scope: "local" });
    stato.profilo = null;
    disegnaMenu();
    avviso("Questo account non è attivo. Parla con il tuo manager.", "errore");
    return vistaAccesso(app);
  }
  if (p.deve_cambiare_password) {
    disegnaMenu();
    $("#negozio").textContent = nomeNegozio(p.negozio_id);
    return vistaCambioPassword(app, { obbligatorio: true });
  }
  return mostra();
}

addEventListener("hashchange", () => {
  if (stato.profilo && !stato.profilo.deve_cambiare_password) mostra();
});

// Se la sessione scade o si esce da un'altra scheda, si torna all'accesso
sb.auth.onAuthStateChange((evento) => {
  if (evento === "SIGNED_OUT" && stato.profilo) {
    stato.profilo = null;
    avvia();
  }
});

avvia();
