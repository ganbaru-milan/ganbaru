// Ganbaru demo · start-up and navigation
import { sb, messaggioErrore } from "./supabase.js";
import { $, esc, avviso } from "./ui.js";
import { vistaAccesso, disclaimer } from "./viste/accesso.js";
import { vistaHome } from "./viste/home.js";
import { vistaProfilo } from "./viste/profilo.js";
import { vistaObiettivi } from "./viste/obiettivi.js";
import { vistaCheckin } from "./viste/checkin.js";
import { vistaHansei } from "./viste/hansei.js";
import { vistaTeam } from "./viste/team.js";
import { vistaPersona } from "./viste/persona.js";
import { vistaGuida } from "./viste/guida.js";
import { vistaDashboard } from "./viste/dashboard.js";
import { segnaDemo, dopoPagina } from "./demo.js";

// What we know about the person viewing the site
export const stato = { profilo: null, negozi: [] };

const app = $("#app");
const menu = $("#menu");

const PAGINE = {
  "": { titolo: "My Ganbaru", vista: vistaHome },
  obiettivi: { titolo: "My goals", vista: vistaObiettivi, solo: ["team"] },
  checkin: { titolo: "Prepare the check-in", vista: vistaCheckin, solo: ["team"] },
  hansei: { titolo: "Hansei self-assessment", vista: vistaHansei, solo: ["team"] },
  dashboard: { titolo: "Dashboard", vista: vistaDashboard, solo: ["manager"] },
  team: { titolo: "My team", vista: (app, id) => (id ? vistaPersona(app, id) : vistaTeam(app)), solo: ["manager", "admin"] },
  guida: { titolo: "Guide", vista: vistaGuida },
  profilo: { titolo: "Profile", vista: vistaProfilo },
};

const gestisce = () => ["manager", "admin"].includes(stato.profilo?.ruolo);
// The line manager has no Ganbaru journey of their own: they coach, and start from the team
const casa = () => (stato.profilo?.ruolo === "manager" ? "dashboard" : "");

// Small line icons for the menu
const ICONE = {
  dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.6c2.8-.2 5 1.4 5.5 4.4"/>',
  goal: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  ck: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  hansei: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z"/>',
  guida: '<path d="M4 4.5h6a2 2 0 0 1 2 2V20a2 2 0 0 0-2-2H4z"/><path d="M20 4.5h-6a2 2 0 0 0-2 2V20a2 2 0 0 1 2-2h6z"/>',
};
const icona = (k) => `<svg class="icona" viewBox="0 0 24 24" aria-hidden="true">${ICONE[k]}</svg>`;

function disegnaMenu() {
  if (!stato.profilo || stato.profilo.deve_cambiare_password) {
    menu.hidden = true;
    return;
  }
  const pagina = location.hash.replace(/^#\/?/, "").split("/")[0];
  const attuale = pagina === "profilo" ? "" : pagina;
  const voci = gestisce()
    ? [["dashboard", "Dashboard", "dash"], ["team", "My team", "team"], ["guida", "Guide", "guida"]]
    : [["", "My journey", "dash"], ["obiettivi", "My goals", "goal"], ["checkin", "Check-in", "ck"], ["hansei", "Hansei Review", "hansei"], ["guida", "Guide", "guida"]];
  menu.hidden = false;
  menu.innerHTML = voci
    .map(([k, t, i]) => `<a href="#/${k}" ${k === attuale ? 'aria-current="page"' : ""}>${icona(i)}${t}</a>`)
    .join("");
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

// Reads the profile and the stores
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
    history.replaceState(null, "", "#/" + casa());
    return mostra();
  }
  disegnaMenu();
  document.title = `${pagina.titolo} · Ganbaru`;
  $("#negozio").textContent = nomeNegozio(stato.profilo.negozio_id);
  app.innerHTML = '<p class="nota-grigia">Loading…</p>';
  app.onclick = app.onchange = app.onkeydown = null;
  try {
    await pagina.vista(app, parametro);
  } catch (err) {
    console.error(err);
    app.innerHTML = `<div class="riquadro-avviso" role="alert">${esc(messaggioErrore(err))}</div>`;
  }
  scrollTo(0, 0);
  app.focus({ preventScroll: true });
  dopoPagina();
}

export async function avvia() {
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
    avviso("This account is not active.", "errore");
    return vistaAccesso(app);
  }
  return mostra();
}

addEventListener("hashchange", () => {
  if (stato.profilo && !stato.profilo.deve_cambiare_password) mostra();
});

// Leaving the demo goes back to the entrance
sb.auth.onAuthStateChange((evento) => {
  if (evento === "SIGNED_OUT" && stato.profilo) {
    stato.profilo = null;
    avvia();
  }
});

// The disclaimer appears every time the site is opened, wherever you land
avvia().finally(disclaimer);
