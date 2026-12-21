// Ganbaru demo: the Line Manager / Team Member switch, the demo month and the guided tour.
// Everything is fictional and stays in this browser.
import { sb, entraCome, azzeraDemo, tabella } from "./supabase.js";
import { esc, avviso } from "./ui.js";
import { impostaMeseDemo } from "./date.js";
import { apriPersona } from "./viste/persona.js";
import { voti } from "./seed.js";
import { attivaVivo } from "./vivo.js";

const K = { passo: "ganbaru.en.passo", mese: "ganbaru.en.mese", tm: "ganbaru.en.tm", ridotto: "ganbaru.en.ridotto" };
const MESI = { 10: "October 2027", 11: "November 2027", 12: "December 2027" };
const LM = "demo.manager";

// The guided tour. Each step: who you are, which page, which month,
// what you see, what to try, why it matters, and the element to highlight.
export const PASSI = [
  { chi: LM, pagina: "dashboard", mese: 10, lato: "Line Manager", titolo: "The Line Manager's dashboard",
    vedi: "This is Laura's dashboard. As Line Manager she has no Ganbaru journey of her own: she is the team's coach. The tiles give the month at a glance, and «To do this month» lists the actions that need her.",
    fai: "Look at the list: Sara has sent her goals for the October kick-off, so Laura needs to review them.",
    perche: "One place to follow the whole team, month after month, without spreadsheets or scattered notes.",
    target: "#da-fare" },
  { chi: LM, pagina: "dashboard", mese: 10, lato: "Line Manager", titolo: "How the team is growing",
    vedi: "Below the list, the charts read the whole team at once: where each Kaizen 90 goal stands, the listening checklist average at every check-in, and the latest Hansei Review person by person.",
    fai: "Hover over a point of the listening checklist line to read the month and the value.",
    perche: "The listening checklist gives a history for each person, for the store and, across stores, for a whole area.",
    target: ".grafico" },
  { chi: LM, pagina: "team", mese: 10, lato: "Line Manager", titolo: "My team",
    vedi: "Every team member with their status this month: check-in, Kaizen 90 goals and latest Hansei Review. Whoever needs an action is marked «Waiting for you» and comes first.",
    fai: "Any card opens that person's full journey. The tour will take you to Luca's in a moment.",
    perche: "Nothing gets lost: the line manager always knows who needs attention and why.",
    target: ".elenco" },
  { chi: "demo.giulia", pagina: "", mese: 10, lato: "Team Member", titolo: "Giulia's journey, well under way",
    vedi: "Now we switch to the Team Member side. Giulia joined in January: her year shows every moment done (✓), her listening checklist month by month, and her latest Hansei Review next to her own self-assessment.",
    fai: "Scroll down to «History»: three closed quarters and the June review shared by her line manager.",
    perche: "Growth becomes visible. Every team member sees their own path, not just a number.",
    target: ".anno-strip" },
  { chi: "demo.luca", pagina: "obiettivi", mese: 10, lato: "Team Member", titolo: "Luca drafts his Kaizen 90",
    vedi: "Luca joined in September and is preparing his first Kaizen 90. Two goals are already drafted, one Personal and one Business. Each goal is a behaviour you can see, with an indicator, a deadline and the value it builds.",
    fai: "Open «The full card» to see every field and the test, then tap «Send to line manager».",
    perche: "The team member proposes their own goals: ownership of their growth starts here.",
    target: '[data-a="invia"]' },
  { chi: LM, pagina: ":luca/kaizen", mese: 10, lato: "Line Manager", titolo: "Laura approves at the kick-off",
    vedi: "Back on Laura's side, on Luca's page. His goals arrive here for the kick-off conversation, where they agree them together.",
    fai: "Tap «Approve all». You can also try «Send back with a note»: Luca sees the note and edits his goal.",
    perche: "Goals are made verifiable before the quarter starts. The test: «In 90 days, can we say yes or no without arguing?»",
    target: '[data-a="approva-tutti"], [data-a="approva"]' },
  { chi: "demo.luca", pagina: "checkin", mese: 11, lato: "Team Member", titolo: "November: Luca prepares his check-in",
    vedi: "It is now November, a check-in month. Before meeting Laura, Luca prepares: his view of the month, a behaviour or value he put into practice, and where each goal stands.",
    fai: "Tap «Send to line manager».",
    perche: "In every check-in the team member speaks first. Thirty minutes, four topics, every month.",
    target: '#form-checkin [value="invia"]' },
  { chi: LM, pagina: ":luca/checkin", mese: 11, lato: "Line Manager", prepara: "checkin", titolo: "Laura runs the check-in",
    vedi: "Laura sees Luca's preparation next to her own check-in. She adds the listening checklist average, what she saw on the floor and the next steps. Under «Check» are the store's numbers: they belong to the store, never to the person.",
    fai: "Tick «Check-in done» and «Share with Luca», then tap «Save the check-in». Luca will see it on his side.",
    perche: "Behaviours first: KPIs only confirm whether the behaviours are working.",
    target: '#form-mio-checkin [type="submit"]' },
  { chi: "demo.luca", pagina: "hansei", mese: 12, lato: "Team Member", titolo: "December: Luca's self-assessment",
    vedi: "December is a Hansei Review month. Luca scores himself from 1 to 5 on the five behaviours, the six values and his role, each with a concrete example. A 3 means «I do my job well».",
    fai: "Scroll through the form and tap «Send to line manager».",
    perche: "The review starts from the person's own reflection. Hansei means reflecting on yourself to understand where to go.",
    target: '#form-hansei [value="invia"]' },
  { chi: LM, pagina: ":luca/hansei", mese: 12, lato: "Line Manager", prepara: "hansei", titolo: "Laura runs the Hansei Review",
    vedi: "Next to every score Laura sees Luca's self-assessment. The semester summary shows the Kaizen 90 outcomes and the listening checklist average. At the bottom: strengths, areas of opportunity with action and support, and the growth direction.",
    fai: "Tick «Review done» and «Share with Luca», then tap «Save the review».",
    perche: "No surprises: everything has already come up in the check-ins. The review is a conversation, not an exam.",
    target: '#form-mia-hansei [type="submit"]' },
  { chi: "demo.luca", pagina: "", mese: 12, lato: "Team Member", titolo: "Luca sees his review",
    vedi: "Back on Luca's side. His review now appears in «My latest Hansei Review», with Laura's scores next to his own, and in his History together with the shared check-in and his closed goals.",
    fai: "Scroll down to the History and open the Hansei Review to read Laura's strengths and areas of opportunity.",
    perche: "Team members see scores and notes only once the line manager shares them.",
    target: ".barre-voti" },
  { chi: LM, pagina: "guida", mese: 12, lato: "Line Manager", titolo: "Now explore freely",
    vedi: "The Guide explains every moment of the framework in a few lines. From here you can explore on your own: switch between Line Manager and Team Member, choose any team member, change the demo month and try every action.",
    fai: "Tap «Finish the tour» to explore freely, or «Restart the demo» on the left to start again from clean data.",
    perche: "Everything you do stays in your browser and uses fictional data.",
    target: "" },
];

const leggiPasso = () => {
  const i = Number(localStorage.getItem(K.passo));
  return Number.isInteger(i) && i >= 0 && i <= PASSI.length ? i : 0;
};
const salvaPasso = (i) => localStorage.setItem(K.passo, String(i));
const leggiMese = () => ([10, 11, 12].includes(Number(localStorage.getItem(K.mese))) ? Number(localStorage.getItem(K.mese)) : 10);
const salvaMese = (m) => { localStorage.setItem(K.mese, String(m)); impostaMeseDemo(m); };
const teamMember = () => localStorage.getItem(K.tm) || "demo.luca";

let profilo = null;
let ricarica = null;
let occupato = false;

// From the entrance page: fresh data, then the tour or a free visit on one side
export async function entraNellaDemo({ lato = "manager", tour = false } = {}) {
  azzeraDemo();
  localStorage.setItem(K.ridotto, "0");
  if (lato !== "team") localStorage.removeItem(K.tm);
  if (tour) {
    salvaPasso(1);
    salvaMese(PASSI[0].mese);
    entraCome(PASSI[0].chi);
    history.replaceState(null, "", "#/" + PASSI[0].pagina);
  } else {
    salvaPasso(0);
    salvaMese(10);
    entraCome(lato === "manager" ? LM : teamMember());
    history.replaceState(null, "", "#/");
  }
  const { avvia } = await import("./app.js");
  await avvia();
}

// Called every time the profile loads: draws the switch, the demo tools and the tour
export function segnaDemo(p, ricaricaSito) {
  profilo = p;
  ricarica = ricaricaSito;
  impostaMeseDemo(leggiMese());
  document.body.classList.toggle("in-demo", !!p);
  const vista = document.getElementById("vista");
  const strumenti = document.getElementById("strumenti");
  const tour = document.getElementById("tour");
  if (!p) {
    vista.hidden = strumenti.hidden = tour.hidden = true;
    document.body.classList.remove("con-tour", "lato-lm", "lato-tm");
    return;
  }
  document.body.classList.toggle("lato-lm", p.ruolo === "manager");
  document.body.classList.toggle("lato-tm", p.ruolo !== "manager");
  disegnaVista(vista);
  disegnaStrumenti(strumenti);
  const box = strumenti.closest("details");
  if (box && !box.dataset.pronto) {
    box.open = matchMedia("(min-width: 1024px)").matches;
    box.dataset.pronto = "1";
  }
  disegnaTour(tour);
}

function disegnaVista(vista) {
  const lm = profilo.ruolo === "manager";
  const persone = tabella("profiles").filter((x) => x.ruolo === "team" && x.attivo);
  vista.hidden = false;
  vista.innerHTML = `
    <p class="vista-titolo">View as</p>
    <div class="interruttore" role="group" aria-label="View as">
      <button type="button" data-lato="manager" aria-pressed="${lm}">Line Manager</button>
      <button type="button" data-lato="team" aria-pressed="${!lm}">Team Member</button>
    </div>
    ${lm ? `<p class="chi-fisso"><span class="avatar">L</span><span>Laura Conti<small>Coach of ${persone.length} people</small></span></p>`
      : `<label class="chi-label" for="chi-tm">Team member</label>
         <select id="chi-tm" data-chi>${persone.map((x) => `<option value="${esc(x.username)}" ${x.id === profilo.id ? "selected" : ""}>${esc(x.nome)} ${esc(x.cognome)}</option>`).join("")}</select>`}`;
  vista.onclick = (e) => {
    const b = e.target.closest("[data-lato]");
    if (!b || b.getAttribute("aria-pressed") === "true") return;
    esegui(async () => {
      await cambiaAccount(b.dataset.lato === "manager" ? LM : teamMember(), "");
      avviso(b.dataset.lato === "manager" ? "Now viewing as Line Manager · Laura" : `Now viewing as Team Member · ${profilo.nome}`);
    });
  };
  vista.onchange = (e) => {
    if (!e.target.matches("[data-chi]")) return;
    localStorage.setItem(K.tm, e.target.value);
    esegui(() => cambiaAccount(e.target.value, location.hash.replace(/^#\/?/, "").split("/")[0]));
  };
}

function disegnaStrumenti(strumenti) {
  const i = leggiPasso();
  strumenti.hidden = false;
  strumenti.innerHTML = `
    <label for="mese-demo">Demo month</label>
    <select id="mese-demo" data-mese>
      ${Object.entries(MESI).map(([m, t]) => `<option value="${m}" ${Number(m) === leggiMese() ? "selected" : ""}>${t}</option>`).join("")}
    </select>
    <p class="nota-mese">October: Kaizen 90 kick-off<br>November: check-in<br>December: Hansei Review</p>
    <div class="azioni-demo">
      <button type="button" class="pulsante piccolo ${i ? "" : "contorno"}" data-demo="tour">${i ? `Tour: step ${i} of ${PASSI.length}` : "Guided tour"}</button>
      <button type="button" class="pulsante piccolo" data-demo="ricomincia">Restart the demo</button>
      <button type="button" class="pulsante piccolo vuoto" data-demo="esci">Exit the demo</button>
    </div>`;
  strumenti.onchange = (e) => {
    if (!e.target.matches("[data-mese]")) return;
    salvaMese(Number(e.target.value));
    esegui(() => ricarica());
  };
  strumenti.onclick = (e) => {
    const b = e.target.closest("[data-demo]");
    if (!b) return;
    if (b.dataset.demo === "tour") return esegui(() => vaiAlPasso(leggiPasso() || 1));
    if (b.dataset.demo === "ricomincia") {
      if (!confirm("Restart the demo? All data goes back to the start.")) return;
      return esegui(async () => {
        azzeraDemo();
        localStorage.setItem(K.ridotto, "0");
        if (leggiPasso()) await vaiAlPasso(1);
        else { salvaMese(10); await cambiaAccount(profilo.ruolo === "manager" ? LM : teamMember(), ""); }
        avviso("Demo restarted with fresh data");
      });
    }
    if (b.dataset.demo === "esci") return esegui(async () => {
      salvaPasso(0);
      const { esci } = await import("./app.js");
      await esci();
    });
  };
}

function disegnaTour(tour) {
  const i = leggiPasso();
  if (!i) {
    tour.hidden = true;
    document.body.classList.remove("con-tour");
    return;
  }
  const p = PASSI[i - 1];
  const ridotto = localStorage.getItem(K.ridotto) === "1";
  tour.hidden = false;
  document.body.classList.add("con-tour");
  tour.classList.toggle("ridotto", ridotto);
  tour.innerHTML = `
    <div class="tour-testa">
      <span class="tour-passo">Guided tour · ${i} of ${PASSI.length}</span>
      <span class="tour-lato ${p.lato === "Line Manager" ? "lm" : "tm"}">${p.lato} · ${esc(MESI[p.mese])}</span>
      <button type="button" class="tour-icona" data-t="riduci" aria-label="${ridotto ? "Expand the tour" : "Minimise the tour"}" title="${ridotto ? "Expand" : "Minimise"}">${ridotto ? "▴" : "▾"}</button>
    </div>
    <div class="tour-barra"><span style="width:${(i / PASSI.length) * 100}%"></span></div>
    <h2>${esc(p.titolo)}</h2>
    <div class="tour-corpo">
      <p class="tour-vedi"><b>What you see</b>${esc(p.vedi)}</p>
      <p class="tour-fai"><b>Try it</b>${esc(p.fai)}</p>
      <p class="tour-perche"><b>Why it matters</b>${esc(p.perche)}</p>
    </div>
    <p class="tour-tasti">Tip: use the ← → keys to move through the tour.</p>
    <div class="tour-piede">
      <button type="button" class="pulsante piccolo" data-t="indietro" ${i === 1 ? "disabled" : ""}>‹ Back</button>
      <button type="button" class="pulsante piccolo vuoto" data-t="fine">${i === PASSI.length ? "Finish the tour" : "Exit tour"}</button>
      ${i < PASSI.length ? '<button type="button" class="pulsante piccolo giallo" data-t="avanti">Next ›</button>' : ""}
    </div>`;
  tour.onclick = (e) => {
    const b = e.target.closest("[data-t]");
    if (!b) return;
    if (b.dataset.t === "riduci") {
      localStorage.setItem(K.ridotto, ridotto ? "0" : "1");
      return disegnaTour(tour);
    }
    if (b.dataset.t === "fine") return esegui(async () => { salvaPasso(0); await ricarica(); });
    if (b.dataset.t === "avanti") return esegui(() => vaiAlPasso(i + 1));
    if (b.dataset.t === "indietro") return esegui(() => vaiAlPasso(i - 1));
  };
}

// After every page: highlight the element the tour step talks about
export function dopoPagina() {
  // Text boxes grow with their text, so longer answers are read in full
  document.querySelectorAll("#app textarea").forEach((t) => {
    const adatta = () => { t.style.height = "auto"; t.style.height = t.scrollHeight + 4 + "px"; };
    adatta();
    t.addEventListener("input", adatta);
  });
  attivaVivo(document.getElementById("app"));
  document.querySelectorAll(".tour-target").forEach((x) => x.classList.remove("tour-target"));
  const i = leggiPasso();
  if (!i) return;
  const p = PASSI[i - 1];
  if (!p.target) return;
  const el = document.querySelector(p.target);
  if (!el) return;
  el.classList.add("tour-target");
  if (i > 1) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
}

// Keyboard: arrows move through the tour (not while typing)
addEventListener("keydown", (e) => {
  const i = leggiPasso();
  if (!i || !profilo || e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
  if (e.key === "ArrowRight" && i < PASSI.length) { e.preventDefault(); esegui(() => vaiAlPasso(i + 1)); }
  if (e.key === "ArrowLeft" && i > 1) { e.preventDefault(); esegui(() => vaiAlPasso(i - 1)); }
});

async function esegui(lavoro) {
  if (occupato) return;
  occupato = true;
  document.body.classList.add("occupato");
  try {
    await lavoro();
  } catch (err) {
    console.error(err);
    avviso(err.message || "Something went wrong. Please try again.", "errore");
  } finally {
    occupato = false;
    document.body.classList.remove("occupato");
  }
}

async function vaiAlPasso(i) {
  salvaPasso(i);
  if (!i) return ricarica();
  const passo = PASSI[i - 1];
  salvaMese(passo.mese);
  if (passo.prepara) await prepara(passo.prepara);
  if (passo.chi !== LM) localStorage.setItem(K.tm, passo.chi);
  await cambiaAccount(passo.chi, passo.pagina);
}

// Switches person (if needed) and opens the page
async function cambiaAccount(username, pagina) {
  if (profilo?.username !== username) entraCome(username);
  if (pagina.startsWith(":luca")) {
    apriPersona("p-luca", pagina.split("/")[1]);
    pagina = "team/p-luca";
  }
  if (["dashboard", "team"].includes(pagina) && username !== LM) pagina = "";
  if (["", "obiettivi", "checkin", "hansei"].includes(pagina) && username === LM && !pagina.startsWith("team")) pagina = "dashboard";
  history.replaceState(null, "", `#/${pagina}`);
  await ricarica();
}

// The line manager's drafts: prepared when the tour reaches that point
async function prepara(cosa) {
  const L = "p-luca";
  if (cosa === "checkin") {
    if (tabella("checkins").some((c) => c.person_id === L && c.mese === "2027-11-01")) return;
    const p = tabella("checkin_preparazioni").find((x) => x.person_id === L && x.mese === "2027-11-01");
    await sb.from("checkins").insert({
      person_id: L, mese: "2027-11-01", manager_id: "p-laura", fatto: false, condiviso: false, data: null,
      ascolto_media: 4.1, stati_obiettivi: p?.stati_obiettivi ?? {},
      attitude: "Courage: he steps forward on his own with international customers. Teamwork: at peak times he takes the waiting customers.",
      note: "Strength: welcoming the customer. Area of opportunity: suggesting add-ons, like socks or shoe care, when the store is busy.",
      prossimi_passi: "Suggest an add-on in every sale, even when the store is busy; learn to present two new models in English by the end of the month.",
    });
    if (!tabella("numeri_negozio").some((n) => n.negozio_id === "demo" && n.mese === "2027-11-01")) {
      await sb.from("numeri_negozio").insert({ negozio_id: "demo", mese: "2027-11-01", budget_pct: 102, upt: 1.32, atv: 224 });
    }
    return;
  }
  if (cosa === "hansei") {
    for (const g of tabella("goals").filter((x) => x.person_id === L && x.ciclo === "2027-10-01" && x.stato === "approvato" && !x.esito)) {
      const raggiunto = g.categoria === "personal";
      await sb.from("goals").update({
        esito: raggiunto ? "raggiunto" : "parziale", avanzamento: null,
        nota_esito: raggiunto ? "Six models presented in English, with confidence." : "Add-on suggested in 6 out of 10 observed sales: good progress, still to become a habit when the store is busy.",
      }).eq("id", g.id);
    }
    if (tabella("hansei").some((h) => h.person_id === L && h.periodo === "2027-12-01")) return;
    await sb.from("hansei").insert({
      person_id: L, periodo: "2027-12-01", manager_id: "p-laura", fatta: false, condivisa: false, data: null,
      voti: voti([4, 4, 4, 4, 3, 4, 4, 4, 4, 4, 3, 4], { cliente: "Looks after international customers from welcome to till" }),
      bilancio: "A solid first quarter: one goal achieved and one partly achieved. His courage with international customers made the first one possible.",
      forza_1: "Welcoming the customer", forza_2: "Helpfulness with colleagues",
      opportunita: [{ area: "Proactivity", azione: "Suggest an add-on even when the store is busy", supporto: "A 10-minute role play at the brief" }],
      direzione: "Grow in the customer relationship and in product knowledge.",
      spunti: "Open every sale with a story about the product, as a business goal for the next cycle.",
    });
  }
}
