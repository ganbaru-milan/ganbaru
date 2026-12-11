// Ganbaru · barra della dimostrazione.
// Compare solo per gli account che iniziano con "demo.": permette di passare
// da un account demo all'altro senza password e di seguire il percorso passo per passo.
// Non cambia niente per gli account veri. Da togliere insieme agli account demo.
import { sb, funzione } from "./supabase.js";
import { esc, avviso } from "./ui.js";
import { impostaMeseDemo, etichettaMese, MESE_DEMO } from "./date.js";
import { apriPersona } from "./viste/persona.js";

const MESE_LIBERO = 11; // fuori dal percorso il sito simula novembre 2027
const CHIAVE = "ganbaru.demo.passo";

const ACCOUNT = [
  ["demo.manager", "Laura", "manager"],
  ["demo.luca", "Luca", "team"],
  ["demo.giulia", "Giulia", "team"],
];
const nomeDi = (u) => ACCOUNT.find((a) => a[0] === u)?.[1] || u;

// I passi del percorso. "pagina" con ":luca" apre la scheda di Luca vista dal manager.
export const PASSI = [
  { mese: 11, chi: "demo.manager", pagina: "team", titolo: "Laura apre il suo team",
    fare: "Il riepilogo dice cosa c'è da fare questo mese. Chi aspetta Laura ha l'etichetta «Ti aspetta»." },
  { mese: 11, chi: "demo.giulia", pagina: "", titolo: "Giulia: un percorso già avanti",
    fare: "Kaizen 90 in corso con l'andamento, l'ultimo check-in condiviso e, in fondo, lo storico con la Hansei di giugno." },
  { mese: 10, chi: "demo.luca", pagina: "obiettivi", titolo: "Luca scrive i suoi Kaizen 90",
    fare: "Aggiungi un obiettivo Personal e uno Business, poi tocca «Invia al manager»." },
  { mese: 10, chi: "demo.manager", pagina: ":luca/kaizen", titolo: "Laura approva gli obiettivi di Luca",
    fare: "Tocca «Approva tutti». Puoi anche mostrare «Rimanda con una nota»: Luca vede la nota e corregge." },
  { mese: 11, chi: "demo.luca", pagina: "checkin", titolo: "Luca prepara il check-in",
    fare: "Scrive come sta andando, i suoi numeri e a che punto è ogni obiettivo. Poi «Invia al manager»." },
  { mese: 11, chi: "demo.manager", pagina: ":luca/checkin", titolo: "Laura fa il check-in con Luca",
    fare: "Accanto vede cosa ha preparato Luca. Compila, spunta fatto e condiviso, poi «Salva il check-in»." },
  { mese: 11, chi: "demo.luca", pagina: "hansei", titolo: "Luca fa l'autovalutazione Hansei",
    fare: "Si dà un voto per ogni comportamento e valore, con un esempio. Poi «Invia al manager»." },
  { mese: 12, chi: "demo.manager", pagina: ":luca/kaizen", titolo: "Laura chiude il trimestre",
    fare: "Fine ciclo: per ogni obiettivo tocca «Chiudi con esito» e scegli raggiunto, parziale o non raggiunto." },
  { mese: 12, chi: "demo.manager", pagina: ":luca/hansei", titolo: "Laura fa la Hansei Review",
    fare: "Accanto a ogni voto vede l'autovalutazione di Luca. Compila i 12 voti, punti di forza e aree di opportunità, spunta fatta e condivisa, poi «Salva la review»." },
  { mese: 12, chi: "demo.luca", pagina: "", titolo: "Luca vede la review condivisa",
    fare: "In fondo alla home, nello storico, Luca trova la Hansei Review che Laura ha condiviso." },
];

const MESI = { 10: "Ottobre", 11: "Novembre", 12: "Dicembre" };

const leggiPasso = () => {
  const n = Number(localStorage.getItem(CHIAVE));
  return Number.isInteger(n) && n >= 0 && n <= PASSI.length ? n : 0;
};
const salvaPasso = (n) => localStorage.setItem(CHIAVE, String(n));
const meseDelPasso = (n) => (n ? PASSI[n - 1].mese : MESE_LIBERO);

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
  let mini = document.getElementById("mini-demo");
  document.body.classList.toggle("con-demo", attiva);
  if (!attiva) {
    barra?.remove();
    mini?.remove();
    return;
  }
  if (!barra) {
    barra = document.createElement("div");
    barra.id = "barra-demo";
    barra.className = "barra-demo";
    barra.addEventListener("click", clic);
    document.body.prepend(barra);
    // Riga piccola sempre visibile in basso: a che punto sono, anche quando si scorre la pagina
    mini = document.createElement("div");
    mini.id = "mini-demo";
    mini.className = "mini-demo";
    mini.addEventListener("click", clic);
    document.body.append(mini);
  }
  disegna(barra);
  disegnaMini(mini);
}

function disegnaMini(mini) {
  const n = leggiPasso();
  const passo = n ? PASSI[n - 1] : null;
  mini.innerHTML = `
    <div class="dentro">
      <p><b>${passo ? `${n}/${PASSI.length}` : "Demo"}</b> ${esc(passo ? passo.titolo : "Visita libera")}</p>
      <button type="button" class="freccia-demo" data-demo="indietro" ${n ? "" : "disabled"} aria-label="Passo precedente">‹</button>
      <button type="button" class="freccia-demo" data-demo="avanti" ${n < PASSI.length ? "" : "disabled"} aria-label="${n ? "Passo successivo" : "Inizia il percorso"}">›</button>
    </div>`;
}

function disegna(barra) {
  const n = leggiPasso();
  const passo = n ? PASSI[n - 1] : null;
  barra.innerHTML = `
    <div class="dentro">
      <div class="riga-demo">
        <p class="dove-demo" aria-live="polite">
          <b>${passo ? `Passo ${n} di ${PASSI.length}` : "Demo · visita libera"}</b>
          <span>· ${esc(etichettaMese(MESE_DEMO))}</span>
        </p>
        <span class="spazio"></span>
        <button type="button" class="freccia-demo" data-demo="indietro" ${n ? "" : "disabled"} aria-label="Passo precedente">‹</button>
        <button type="button" class="freccia-demo" data-demo="avanti" ${n < PASSI.length ? "" : "disabled"} aria-label="${n ? "Passo successivo" : "Inizia il percorso"}">›</button>
      </div>
      ${passo
        ? `<p class="titolo-demo">${esc(passo.titolo)}</p><p class="fare-demo">${esc(passo.fare)}</p>`
        : `<p class="fare-demo">Account dimostrativo con persone inventate. Tocca › per seguire il percorso passo per passo.</p>`}
      <div class="riga-demo chi-demo">
        <span>Vedi come:</span>
        ${ACCOUNT.map(([u, nome, ruolo]) => `<button type="button" data-chi="${u}" aria-pressed="${profilo?.username === u}">${nome} <small>${ruolo}</small></button>`).join("")}
      </div>
      <details class="passi-demo">
        <summary>Tutti i passi</summary>
        <ol>
          ${PASSI.map((x, i) => `<li><button type="button" data-passo="${i + 1}" ${i + 1 === n ? 'aria-current="step"' : ""}>
            <small>${MESI[x.mese]} · ${nomeDi(x.chi)}</small> ${esc(x.titolo)}</button></li>`).join("")}
        </ol>
        <div class="riga-demo">
          <button type="button" class="pulsante piccolo" data-demo="libera">Visita libera</button>
          <button type="button" class="pulsante piccolo" data-demo="ricomincia">Ricomincia la demo</button>
        </div>
      </details>
    </div>`;
}

async function clic(e) {
  const b = e.target.closest("button");
  if (!b || occupato) return;
  const n = leggiPasso();
  occupato = true;
  const barre = document.querySelectorAll("#barra-demo, #mini-demo");
  barre.forEach((x) => x.classList.add("occupata"));
  try {
    if (b.dataset.chi) await cambiaAccount(b.dataset.chi, "");
    else if (b.dataset.passo) await vaiAlPasso(Number(b.dataset.passo));
    else if (b.dataset.demo === "avanti") await vaiAlPasso(Math.min(n + 1, PASSI.length));
    else if (b.dataset.demo === "indietro") await vaiAlPasso(Math.max(n - 1, 0));
    else if (b.dataset.demo === "libera") await vaiAlPasso(0);
    else if (b.dataset.demo === "ricomincia") {
      if (!confirm("Ricominciare la demo? Il percorso di Luca si svuota e si riparte dal passo 1.")) return;
      await funzione("demo", { azione: "ricomincia" });
      await vaiAlPasso(1);
      avviso("Demo ricominciata: il percorso di Luca è vuoto");
    }
  } catch (err) {
    avviso(err.message || "Qualcosa non ha funzionato. Riprova.", "errore");
  } finally {
    occupato = false;
    document.querySelectorAll("#barra-demo, #mini-demo").forEach((x) => x.classList.remove("occupata"));
  }
}

async function vaiAlPasso(n) {
  salvaPasso(n);
  impostaMeseDemo(meseDelPasso(n));
  if (!n) return cambiaAccount(profilo.username, "");
  const passo = PASSI[n - 1];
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
