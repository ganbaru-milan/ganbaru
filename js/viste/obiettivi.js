// I miei obiettivi Kaizen 90: la bozza si scrive qui e si invia al manager.
// Dopo l'approvazione gli obiettivi si possono solo leggere.
import { sb, messaggioErrore } from "../supabase.js";
import { $, esc, avviso, finestra, chiudiFinestra, mentre } from "../ui.js";
import { etichettaCiclo, cicliScrivibili, aData, stessoMese } from "../date.js";
import { CAMPI_OBIETTIVO, CATEGORIE, TEST, VALORI } from "../contenuti.js";
import { etichettaCategoria, etichettaStato, dataBreve } from "../componenti.js";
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
      <p><a href="#/">← Il mio Ganbaru</a></p>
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
        <p><b>Il test:</b> «Tra 90 giorni possiamo dire sì o no, senza discutere?»</p>
        <p class="nota-grigia">Porta la bozza al kick-off: lì con il manager la rendete misurabile e la approvate.</p>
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
  const test = Array.isArray(g.test) ? g.test : [];
  return `
    <article class="scheda">
      <div class="riga">${etichettaCategoria(g.categoria)}${etichettaStato(g)}</div>
      <h2 class="titolo-obiettivo">${esc(g.obiettivo || "Nuovo obiettivo")}</h2>
      <p class="nota-grigia">${g.indicatore ? esc(g.indicatore) + " · " : ""}entro ${esc(dataBreve(g.scadenza))}</p>
      <details>
        <summary>Tutta la scheda</summary>
        <dl class="dati colonna">
          ${CAMPI_OBIETTIVO.slice(1).map(([k, t]) => `<dt>${esc(t)}</dt><dd>${esc(k === "scadenza" ? dataBreve(g[k]) : g[k] || "–")}</dd>`).join("")}
          <dt>Il test</dt><dd>${TEST.map((t, i) => `${test[i] ? "✓" : "○"} ${esc(t)}`).join("<br>")}</dd>
        </dl>
        ${g.modificato_meta_ciclo ? '<p class="nota-grigia">Modificato una volta a metà ciclo.</p>' : ""}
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
  const nuovo = !g.id;
  const test = Array.isArray(g.test) ? g.test : [];
  const campo = ([k, t, suggerimento, tipo]) => {
    const id = "o-" + k;
    if (tipo === "area") return `<label for="${id}">${t}</label><textarea id="${id}" name="${k}" rows="2" placeholder="${esc(suggerimento)}">${esc(g[k] || "")}</textarea>`;
    if (tipo === "data") return `<label for="${id}">${t}</label><input id="${id}" name="${k}" type="date" value="${esc(g[k] || "")}">`;
    if (tipo === "valore") {
      return `<label for="${id}">${t}</label><select id="${id}" name="${k}"><option value="">Scegli il valore che allena…</option>${VALORI.map((v) =>
        `<option ${g[k] === v.t ? "selected" : ""}>${v.t}</option>`).join("")}</select>`;
    }
    return `<label for="${id}">${t}</label><input id="${id}" name="${k}" placeholder="${esc(suggerimento)}" value="${esc(g[k] || "")}">`;
  };

  const box = finestra(`
    <h2>${nuovo ? "Nuovo obiettivo" : "Modifica obiettivo"}</h2>
    <form id="form-obiettivo" novalidate>
      <label for="o-categoria">Categoria</label>
      <select id="o-categoria" name="categoria">
        ${Object.entries(CATEGORIE).map(([k, c]) => `<option value="${k}" ${g.categoria === k ? "selected" : ""}>${c.lungo}</option>`).join("")}
      </select>
      ${CAMPI_OBIETTIVO.map(campo).join("")}
      <fieldset class="test">
        <legend>Il test: tra 90 giorni possiamo dire sì o no, senza discutere?</legend>
        ${TEST.map((t, i) => `<label class="spunta"><input type="checkbox" name="test${i}" ${test[i] ? "checked" : ""}>${esc(t)}</label>`).join("")}
      </fieldset>
      <p id="o-errore" class="errore" role="alert" hidden></p>
      <div class="riga fine">
        <button type="button" class="pulsante vuoto" data-chiudi>Annulla</button>
        <button type="submit" class="pulsante giallo">Salva</button>
      </div>
    </form>`);

  const form = $("#form-obiettivo", box);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errore = $("#o-errore", box);
    errore.hidden = true;
    const f = new FormData(form);
    const dati = {
      categoria: f.get("categoria"),
      obiettivo: f.get("obiettivo").trim(),
      perche: f.get("perche").trim(),
      indicatore: f.get("indicatore").trim(),
      prova: f.get("prova").trim(),
      scadenza: f.get("scadenza") || null,
      tappe: f.get("tappe").trim(),
      supporto: f.get("supporto").trim(),
      valore: f.get("valore"),
      test: TEST.map((_, i) => f.get("test" + i) === "on"),
    };
    if (!dati.obiettivo) {
      errore.textContent = "Scrivi almeno l'obiettivo. Il resto puoi completarlo dopo.";
      errore.hidden = false;
      return;
    }
    await mentre(form.querySelector('[type="submit"]'), async () => {
      const { error } = nuovo
        ? await sb.from("goals").insert({ ...dati, person_id: stato.profilo.id, ciclo: aData(cicloScelto), stato: "bozza" })
        : await sb.from("goals").update(dati).eq("id", g.id);
      if (error) {
        errore.textContent = messaggioErrore(error);
        errore.hidden = false;
        return;
      }
      chiudiFinestra();
      avviso("Obiettivo salvato");
      await carica();
      disegna(app, cicli);
    });
  });
}
