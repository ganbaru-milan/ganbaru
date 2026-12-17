// Ganbaru · barra della dimostrazione.
// Compare solo per gli account che iniziano con "demo.": permette di passare
// da un account demo all'altro senza password e di seguire il percorso passo per passo.
// Non cambia niente per gli account veri. Da togliere insieme agli account demo.
import { sb, funzione } from "./supabase.js";
import { esc, avviso } from "./ui.js";
import { impostaMeseDemo, etichettaMese, MESE_DEMO } from "./date.js";
import { apriPersona } from "./viste/persona.js";

const MESE_LIBERO = 10; // fuori dal percorso il sito simula ottobre 2027
const CHIAVE = "ganbaru.demo.passo";
const CHIAVE_CHIUSA = "ganbaru.demo.chiusa";

const ACCOUNT = [["demo.manager", "Laura"], ["demo.luca", "Luca"], ["demo.giulia", "Giulia"]];

// Le schermate del percorso, in ordine di mese. "n" è il numero del passo (alcuni passi hanno due schermate).
// "pagina" con ":luca" apre la scheda di Luca vista dal manager; "prepara" chiede le bozze del manager.
export const PASSI = [
  { n: 1, mese: 10, chi: "demo.manager", pagina: "team", titolo: "Laura vede il suo team",
    fare: "Laura è la coach del team: entra direttamente qui. Il riepilogo dice cosa c'è da fare questo mese. Sara ha inviato i suoi obiettivi: ha l'etichetta «Ti aspetta»." },
  { n: 2, mese: 10, chi: "demo.giulia", pagina: "", titolo: "Giulia, un percorso già avanti",
    fare: "Kaizen 90 in corso, l'ultimo check-in condiviso e, in fondo, lo storico: tre trimestri chiusi e la Hansei di giugno." },
  { n: 3, mese: 10, chi: "demo.luca", pagina: "obiettivi", titolo: "Luca invia i suoi Kaizen 90",
    fare: "I due obiettivi sono già scritti in bozza: sono comportamenti che si vedono, non numeri. Aprine uno per mostrarlo, poi tocca «Invia al manager»." },
  { n: 4, mese: 10, chi: "demo.manager", pagina: ":luca/kaizen", titolo: "Laura approva gli obiettivi",
    fare: "Tocca «Approva tutti». Puoi anche mostrare «Rimanda con una nota»: Luca vede la nota e corregge." },
  { n: 5, mese: 11, chi: "demo.luca", pagina: "checkin", titolo: "Check-in · Luca prepara",
    fare: "La preparazione è già in bozza: visione del mese, comportamenti e valori, a che punto è ogni obiettivo. Tocca «Invia al manager»." },
  { n: 5, mese: 11, chi: "demo.manager", pagina: ":luca/checkin", prepara: "checkin", titolo: "Check-in · Laura lo fa e lo condivide",
    fare: "Accanto c'è la preparazione di Luca, il check-in è già in bozza. In fondo, in «Verifica», ci sono i numeri del negozio. Spunta «Condividi con Luca» e tocca «Salva il check-in»." },
  { n: 6, mese: 12, chi: "demo.luca", pagina: "hansei", titolo: "Hansei · Luca invia l'autovalutazione",
    fare: "Voti ed esempi sono già in bozza. Scorri e tocca «Invia al manager»." },
  { n: 6, mese: 12, chi: "demo.manager", pagina: ":luca/hansei", prepara: "hansei", titolo: "Hansei · Laura fa la review",
    fare: "Accanto a ogni voto c'è l'autovalutazione di Luca, il bilancio dei Kaizen 90 è già pieno. Spunta «Review fatta» e «Condividi con Luca», poi «Salva la review»." },
  { n: 7, mese: 12, chi: "demo.luca", pagina: "", titolo: "Luca vede la review",
    fare: "In fondo alla home, nello storico, c'è la Hansei Review che Laura ha condiviso." },
];
const TOTALE = PASSI[PASSI.length - 1].n;
const MESI = { 10: "Ottobre", 11: "Novembre", 12: "Dicembre" };

// i = schermata del percorso (1…9), 0 = visita libera
const leggiPasso = () => {
  const i = Number(localStorage.getItem(CHIAVE));
  return Number.isInteger(i) && i >= 0 && i <= PASSI.length ? i : 0;
};
const salvaPasso = (i) => localStorage.setItem(CHIAVE, String(i));
const meseDelPasso = (i) => (i ? PASSI[i - 1].mese : MESE_LIBERO);
const chiusa = () => localStorage.getItem(CHIAVE_CHIUSA) === "1";

let profilo = null;
let ricarica = null;
let occupato = false;

// Chiamata a ogni caricamento del profilo. Disegna o toglie la barra.
export function segnaDemo(p, ricaricaSito) {
  const attiva = !!p?.username?.startsWith("demo.");
  profilo = p;
  ricarica = ricaricaSito;
  impostaMeseDemo(attiva ? meseDelPasso(leggiPasso()) : null);
  let barra = document.getElementById("barra-demo");
  if (!attiva) {
    document.body.classList.remove("con-demo");
    barra?.remove();
    return;
  }
  if (!barra) {
    barra = document.createElement("div");
    barra.id = "barra-demo";
    barra.className = "barra-demo";
    barra.addEventListener("click", clic);
    document.body.append(barra);
  }
  disegna(barra);
}

function disegna(barra) {
  const i = leggiPasso();
  const passo = i ? PASSI[i - 1] : null;
  const dove = passo ? `${passo.n}/${TOTALE}` : "Demo";
  document.body.classList.toggle("con-demo", !chiusa());
  barra.classList.toggle("chiusa", chiusa());
  if (chiusa()) {
    barra.innerHTML = `<button type="button" class="riapri-demo" data-demo="riapri" aria-label="Apri la barra della demo">Demo · ${dove}</button>`;
    return;
  }
  const freccia = (verso, attiva, etichetta, segno) =>
    `<button type="button" class="freccia-demo" data-demo="${verso}" ${attiva ? "" : "disabled"} aria-label="${etichetta}">${segno}</button>`;
  barra.innerHTML = `
    <div class="pannello-demo" id="pannello-demo" hidden>
      <p class="dove-demo"><b>${passo ? `Passo ${passo.n} di ${TOTALE}` : "Visita libera"}</b> · ${esc(etichettaMese(MESE_DEMO))}</p>
      ${passo
        ? `<p class="titolo-demo">${esc(passo.titolo)}</p><p class="fare-demo">${esc(passo.fare)}</p>`
        : `<p class="fare-demo">Account dimostrativo con persone inventate. Tocca › per seguire il percorso passo per passo.</p>`}
      <ol class="passi-demo">
        ${PASSI.map((x, k) => `<li><button type="button" data-passo="${k + 1}" ${k + 1 === i ? 'aria-current="step"' : ""}>
          <b>${x.n}</b> <span>${esc(x.titolo)}</span> <small>${MESI[x.mese]}</small></button></li>`).join("")}
      </ol>
      <div class="riga-demo">
        <button type="button" class="pulsante piccolo" data-demo="libera">Visita libera</button>
        <button type="button" class="pulsante piccolo" data-demo="ricomincia">Ricomincia la demo</button>
      </div>
    </div>
    <div class="riga-demo dentro">
      <button type="button" class="dove-mini" data-demo="pannello" aria-expanded="false" aria-controls="pannello-demo">
        <b>${dove}</b> <span>${esc(passo ? passo.titolo : "Visita libera")}</span> <i aria-hidden="true">▴</i>
      </button>
      ${freccia("indietro", i > 0, "Passo precedente", "‹")}
      ${freccia("avanti", i < PASSI.length, i ? "Passo successivo" : "Inizia il percorso", "›")}
      <span class="chi-demo" role="group" aria-label="Vedi come">
        ${ACCOUNT.map(([u, nome]) => `<button type="button" data-chi="${u}" aria-pressed="${profilo?.username === u}">${nome}</button>`).join("")}
      </span>
      <button type="button" class="chiudi-demo" data-demo="chiudi" aria-label="Chiudi la barra della demo">✕</button>
    </div>`;
}

async function clic(e) {
  const b = e.target.closest("button");
  if (!b || occupato) return;
  const barra = document.getElementById("barra-demo");
  // Azioni che non cambiano pagina
  if (b.dataset.demo === "pannello") {
    const pannello = document.getElementById("pannello-demo");
    pannello.hidden = !pannello.hidden;
    b.setAttribute("aria-expanded", String(!pannello.hidden));
    return;
  }
  if (b.dataset.demo === "chiudi" || b.dataset.demo === "riapri") {
    localStorage.setItem(CHIAVE_CHIUSA, b.dataset.demo === "chiudi" ? "1" : "0");
    return disegna(barra);
  }
  const i = leggiPasso();
  occupato = true;
  barra.classList.add("occupata");
  try {
    if (b.dataset.chi) await cambiaAccount(b.dataset.chi, "");
    else if (b.dataset.passo) await vaiAlPasso(Number(b.dataset.passo));
    else if (b.dataset.demo === "avanti") await vaiAlPasso(Math.min(i + 1, PASSI.length));
    else if (b.dataset.demo === "indietro") await vaiAlPasso(Math.max(i - 1, 0));
    else if (b.dataset.demo === "libera") await vaiAlPasso(0);
    else if (b.dataset.demo === "ricomincia") {
      if (!confirm("Ricominciare la demo? Il percorso di Luca torna alle bozze iniziali e si riparte dal passo 1.")) return;
      await funzione("demo", { azione: "ricomincia" });
      await vaiAlPasso(1);
      avviso("Demo ricominciata: Luca ha di nuovo solo le bozze");
    }
  } catch (err) {
    avviso(err.message || "Qualcosa non ha funzionato. Riprova.", "errore");
  } finally {
    occupato = false;
    document.getElementById("barra-demo")?.classList.remove("occupata");
  }
}

async function vaiAlPasso(i) {
  salvaPasso(i);
  impostaMeseDemo(meseDelPasso(i));
  if (!i) return cambiaAccount(profilo.username, "");
  const passo = PASSI[i - 1];
  if (passo.prepara) await funzione("demo", { azione: "prepara", cosa: passo.prepara });
  await cambiaAccount(passo.chi, passo.pagina);
}

// Passa all'account indicato (se serve) e apre la pagina
async function cambiaAccount(username, pagina) {
  if (profilo?.username !== username) {
    const { token_hash } = await funzione("demo", { azione: "entra", username });
    const { error } = await sb.auth.verifyOtp({ token_hash, type: "magiclink" });
    if (error) throw new Error("Non sono riuscito a cambiare account. Riprova.");
  }
  if (pagina.startsWith(":luca")) {
    const { data } = await sb.from("profiles").select("id").eq("username", "demo.luca").maybeSingle();
    if (!data) throw new Error("Luca non è nel team di questo account.");
    apriPersona(data.id, pagina.split("/")[1]);
    pagina = `team/${data.id}`;
  }
  history.replaceState(null, "", `#/${pagina}`);
  await ricarica();
}
