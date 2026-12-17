// I miei obiettivi Kaizen 90: la bozza si scrive qui e si invia al manager.
// Dopo l'approvazione gli obiettivi si possono solo leggere.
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

// Cosa manca prima di inviare al manager
function controlli() {
  const avvisi = [];
  for (const c of ["personal", "business"]) {
    if (!obiettivi.some((g) => g.categoria === c)) avvisi.push(`Manca almeno un obiettivo ${CATEGORIE[c].t.toLowerCase()}.`);
  }
  const incompleti = obiettivi.filter((g) => modificabile(g) && (!g.obiettivo.trim() || !g.indicatore.trim() || !g.scadenza));
  if (incompleti.length) {
    avvisi.push(`${incompleti.length === 1 ? "Un obiettivo non ha" : incompleti.length + " obiettivi non hanno"} ancora obiettivo, indicatore o scadenza.`);
  }
  return avvisi;
}

function disegna(app, cicli) {
  const bozze = obiettivi.filter((g) => g.stato === "bozza");
  const avvisi = controlli();
  const pieno = obiettivi.length >= MAX;

  app.innerHTML = `
    <section>
      <p class="riga"><a href="#/">← Il mio Ganbaru</a><span class="spazio"></span><a href="#/guida/kaizen">Come funziona?</a></p>
      <h1>I miei obiettivi</h1>
      ${cicli.length > 1 ? `
        <div class="schede-ciclo" role="tablist">
          ${cicli.map((c, i) => `<button type="button" role="tab" data-ciclo="${i}"
            aria-selected="${stessoMese(c, cicloScelto)}">${esc(etichettaCiclo(c))}</button>`).join("")}
        </div>` : `<p class="occhiello">${esc(etichettaCiclo(cicloScelto))}</p>`}

      <details class="scheda aiuto">
        <summary>Come si scrive un buon obiettivo</summary>
        <p>Fino a ${MAX} obiettivi, almeno uno per categoria.</p>
        <p><b>${CATEGORIE.personal.lungo}</b> · ${esc(CATEGORIE.personal.f)}</p>
        <p><b>${CATEGORIE.business.lungo}</b> · ${esc(CATEGORIE.business.f)}</p>
        <p>${esc(REGOLA_OBIETTIVO)}</p>
        <p class="nota-grigia">Esempio: il negozio vuole portare l'UPT a 1,40 → «Propongo sempre un complemento quando chiudo una vendita: il manager lo vede in 8 vendite su 10 osservate».</p>
        <p><b>Il test:</b> «Tra 90 giorni possiamo dire sì o no, senza discutere?»</p>
        <p class="nota-grigia">Porta la bozza al kick-off: lì con il manager la rendete verificabile e la approvate.</p>
      </details>

      ${obiettivi.length ? obiettivi.map(schedaObiettivo).join("")
        : '<p class="vuoto">Nessun obiettivo ancora. Inizia da quello che ti sta più a cuore.</p>'}

      <div class="riga">
        <button type="button" class="pulsante" data-a="nuovo" data-cat="personal" ${pieno ? "disabled" : ""}>+ Personal</button>
        <button type="button" class="pulsante" data-a="nuovo" data-cat="business" ${pieno ? "disabled" : ""}>+ Business</button>
        <span class="nota-grigia">${obiettivi.length}/${MAX}</span>
      </div>

      ${avvisi.length && obiettivi.length ? `<div class="riquadro-avviso">${avvisi.map(esc).join("<br>")}</div>` : ""}
      ${bozze.length ? `
        <div class="scheda invio">
          <p>Quando la bozza è pronta, inviala al tuo manager. Potrai ancora correggerla finché non la approva.</p>
          <button type="button" class="pulsante giallo largo" data-a="invia">Invia al manager</button>
        </div>`
        : obiettivi.some((g) => g.stato === "da_rivedere") ? '<div class="riquadro-info">Obiettivi inviati al manager. Li rivedete insieme al kick-off.</div>' : ""}
    </section>`;

  app.onclick = (e) => azione(e, app, cicli);
}

function schedaObiettivo(g) {
  return `
    <article class="scheda">
      <div class="riga">${etichettaCategoria(g.categoria)}${etichettaStato(g)}</div>
      <h2 class="titolo-obiettivo">${esc(g.obiettivo || "Nuovo obiettivo")}</h2>
      <p class="nota-grigia">${g.indicatore ? esc(g.indicatore) + " · " : ""}entro ${esc(dataBreve(g.scadenza))}</p>
      ${g.nota_manager && modificabile(g) ? `<div class="riquadro-info"><b>Nota del manager:</b> <span class="a-capo">${esc(g.nota_manager)}</span></div>` : ""}
      <details>
        <summary>Tutta la scheda</summary>
        ${dettaglioObiettivo(g)}
      </details>
      ${modificabile(g) ? `
        <div class="riga">
          <button type="button" class="pulsante piccolo" data-a="modifica" data-id="${g.id}">Modifica</button>
          <button type="button" class="pulsante piccolo pericolo" data-a="elimina" data-id="${g.id}">Elimina</button>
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
    if (!confirm("Eliminare questo obiettivo dalla bozza?")) return;
    const { error } = await sb.from("goals").delete().eq("id", g.id);
    if (error) return avviso(messaggioErrore(error), "errore");
    avviso("Obiettivo eliminato");
    await carica();
    return disegna(app, cicli);
  }
  if (b.dataset.a === "invia") {
    const avvisi = controlli();
    if (avvisi.length) return avviso("Prima di inviare: " + avvisi[0], "errore");
    await mentre(b, async () => {
      const { error } = await sb.from("goals").update({ stato: "da_rivedere" })
        .eq("person_id", stato.profilo.id).eq("ciclo", aData(cicloScelto)).eq("stato", "bozza");
      if (error) return avviso(messaggioErrore(error), "errore");
      avviso("Inviati al manager");
      await carica();
      disegna(app, cicli);
    });
  }
}

// Modulo con gli 8 campi della scheda
function modulo(app, cicli, g) {
  moduloObiettivo(g, {
    titolo: g.id ? "Modifica obiettivo" : "Nuovo obiettivo",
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
