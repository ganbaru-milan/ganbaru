// My Kaizen 90 goals: the draft is written here and sent to the line manager.
// Once approved, goals are read only.
import { sb, messaggioErrore } from "../supabase.js";
import { esc, avviso, mentre } from "../ui.js";
import { etichettaCiclo, cicliScrivibili, aData, stessoMese } from "../date.js";
import { CATEGORIE, REGOLA_OBIETTIVO } from "../contenuti.js";
import { etichettaCategoria, etichettaStato, dataBreve } from "../componenti.js";
import { moduloObiettivo, dettaglioObiettivo } from "../modulo-obiettivo.js";
import { stato } from "../app.js";

const MAX = 5;
let cicloScelto = null;
let obiettivi = [];

const modificabile = (g) => g.stato === "bozza" || g.stato === "da_rivedere";

async function carica() {
  const { data, error } = await sb.from("goals").select("*")
    .eq("person_id", stato.profilo.id).eq("ciclo", aData(cicloScelto)).order("creato_il");
  if (error) throw error;
  obiettivi = data;
}

export async function vistaObiettivi(app) {
  const cicli = cicliScrivibili();
  if (!cicloScelto || !cicli.some((c) => stessoMese(c, cicloScelto))) cicloScelto = cicli[0];
  await carica();
  disegna(app, cicli);
}

// What is missing before sending to the line manager
function controlli() {
  const avvisi = [];
  for (const c of ["personal", "business"]) {
    if (!obiettivi.some((g) => g.categoria === c)) avvisi.push(`At least one ${CATEGORIE[c].t.toLowerCase()} goal is missing.`);
  }
  const incompleti = obiettivi.filter((g) => modificabile(g) && (!g.obiettivo.trim() || !g.indicatore.trim() || !g.scadenza));
  if (incompleti.length) {
    avvisi.push(`${incompleti.length === 1 ? "One goal is" : incompleti.length + " goals are"} still missing the goal, indicator or deadline.`);
  }
  return avvisi;
}

function disegna(app, cicli) {
  const bozze = obiettivi.filter((g) => g.stato === "bozza");
  const avvisi = controlli();
  const pieno = obiettivi.length >= MAX;

  app.innerHTML = `
    <section>
      <p class="riga"><a href="#/">← My Ganbaru</a><span class="spazio"></span><a href="#/guida/kaizen">How does it work?</a></p>
      <h1>My goals</h1>
      ${cicli.length > 1 ? `
        <div class="schede-ciclo" role="tablist">
          ${cicli.map((c, i) => `<button type="button" role="tab" data-ciclo="${i}"
            aria-selected="${stessoMese(c, cicloScelto)}">${esc(etichettaCiclo(c))}</button>`).join("")}
        </div>` : `<p class="occhiello">${esc(etichettaCiclo(cicloScelto))}</p>`}

      <details class="scheda aiuto">
        <summary>How to write a good goal</summary>
        <p>Up to ${MAX} goals, at least one per category.</p>
        <p><b>${CATEGORIE.personal.lungo}</b> · ${esc(CATEGORIE.personal.f)}</p>
        <p><b>${CATEGORIE.business.lungo}</b> · ${esc(CATEGORIE.business.f)}</p>
        <p>${esc(REGOLA_OBIETTIVO)}</p>
        <p class="nota-grigia">Example: the store wants to bring UPT to 1.40 → «I suggest an add-on, like socks or shoe care, in every sale: my line manager sees it in 8 out of 10 observed sales».</p>
        <p><b>The test:</b> «In 90 days, can we say yes or no without arguing?»</p>
        <p class="nota-grigia">Bring the draft to the kick-off: there, with your line manager, you make it verifiable and agree it.</p>
      </details>

      ${obiettivi.length ? obiettivi.map(schedaObiettivo).join("")
        : '<p class="vuoto">No goals yet. Start with the one that matters most to you.</p>'}

      <div class="riga">
        <button type="button" class="pulsante" data-a="nuovo" data-cat="personal" ${pieno ? "disabled" : ""}>+ Personal</button>
        <button type="button" class="pulsante" data-a="nuovo" data-cat="business" ${pieno ? "disabled" : ""}>+ Business</button>
        <span class="nota-grigia">${obiettivi.length}/${MAX}</span>
      </div>

      ${avvisi.length && obiettivi.length ? `<div class="riquadro-avviso">${avvisi.map(esc).join("<br>")}</div>` : ""}
      ${bozze.length ? `
        <div class="scheda invio">
          <p>When the draft is ready, send it to your line manager. You can still edit it until it is approved.</p>
          <button type="button" class="pulsante giallo largo" data-a="invia">Send to line manager</button>
        </div>`
        : obiettivi.some((g) => g.stato === "da_rivedere") ? '<div class="riquadro-info">Goals sent to your line manager. You will review them together at the kick-off.</div>' : ""}
    </section>`;

  app.onclick = (e) => azione(e, app, cicli);
}

function schedaObiettivo(g) {
  return `
    <article class="scheda">
      <div class="riga">${etichettaCategoria(g.categoria)}${etichettaStato(g)}</div>
      <h2 class="titolo-obiettivo">${esc(g.obiettivo || "New goal")}</h2>
      <p class="nota-grigia">${g.indicatore ? esc(g.indicatore) + " · " : ""}by ${esc(dataBreve(g.scadenza))}</p>
      ${g.nota_manager && modificabile(g) ? `<div class="riquadro-info"><b>Line manager note:</b> <span class="a-capo">${esc(g.nota_manager)}</span></div>` : ""}
      <details>
        <summary>The full card</summary>
        ${dettaglioObiettivo(g)}
      </details>
      ${modificabile(g) ? `
        <div class="riga">
          <button type="button" class="pulsante piccolo" data-a="modifica" data-id="${g.id}">Edit</button>
          <button type="button" class="pulsante piccolo pericolo" data-a="elimina" data-id="${g.id}">Delete</button>
        </div>` : ""}
    </article>`;
}

async function azione(e, app, cicli) {
  const b = e.target.closest("[data-a], [data-ciclo]");
  if (!b) return;
  if (b.dataset.ciclo) {
    cicloScelto = cicli[Number(b.dataset.ciclo)];
    await carica();
    return disegna(app, cicli);
  }
  const g = obiettivi.find((x) => x.id === b.dataset.id);
  if (b.dataset.a === "nuovo") return modulo(app, cicli, { categoria: b.dataset.cat, test: [] });
  if (b.dataset.a === "modifica") return modulo(app, cicli, g);
  if (b.dataset.a === "elimina") {
    if (!confirm("Delete this goal from the draft?")) return;
    const { error } = await sb.from("goals").delete().eq("id", g.id);
    if (error) return avviso(messaggioErrore(error), "errore");
    avviso("Goal deleted");
    await carica();
    return disegna(app, cicli);
  }
  if (b.dataset.a === "invia") {
    const avvisi = controlli();
    if (avvisi.length) return avviso("Before sending: " + avvisi[0], "errore");
    await mentre(b, async () => {
      const { error } = await sb.from("goals").update({ stato: "da_rivedere" })
        .eq("person_id", stato.profilo.id).eq("ciclo", aData(cicloScelto)).eq("stato", "bozza");
      if (error) return avviso(messaggioErrore(error), "errore");
      avviso("Sent to your line manager");
      await carica();
      disegna(app, cicli);
    });
  }
}

// Form with the 8 fields of the card
function modulo(app, cicli, g) {
  moduloObiettivo(g, {
    titolo: g.id ? "Edit goal" : "New goal",
    salva: async (dati) => {
      const { error } = g.id
        ? await sb.from("goals").update(dati).eq("id", g.id)
        : await sb.from("goals").insert({ ...dati, person_id: stato.profilo.id, ciclo: aData(cicloScelto), stato: "bozza" });
      if (!error) {
        await carica();
        disegna(app, cicli);
      }
      return error;
    },
  });
}
