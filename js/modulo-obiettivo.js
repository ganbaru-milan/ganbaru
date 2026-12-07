// Scheda Kaizen 90 a 8 campi, usata dalla persona (la sua bozza)
// e dal manager (revisione, modifica a metà ciclo).
import { $, esc, avviso, finestra, chiudiFinestra, mentre } from "./ui.js";
import { messaggioErrore } from "./supabase.js";
import { CAMPI_OBIETTIVO, CATEGORIE, TEST, VALORI } from "./contenuti.js";
import { dataBreve } from "./componenti.js";

// Tutta la scheda in sola lettura
export function dettaglioObiettivo(g) {
  const test = Array.isArray(g.test) ? g.test : [];
  return `
    <dl class="dati colonna">
      ${CAMPI_OBIETTIVO.slice(1).map(([k, t]) => `<dt>${esc(t)}</dt><dd class="a-capo">${esc(k === "scadenza" ? dataBreve(g[k]) : g[k] || "–")}</dd>`).join("")}
      <dt>Il test</dt><dd>${TEST.map((t, i) => `${test[i] ? "✓" : "○"} ${esc(t)}`).join("<br>")}</dd>
    </dl>
    ${g.modificato_meta_ciclo ? '<p class="nota-grigia">Modificato una volta a metà ciclo.</p>' : ""}`;
}

// Apre il modulo. "salva" riceve i dati e restituisce l'errore di Supabase, se c'è.
export function moduloObiettivo(g, { titolo, avvertenza = "", salva }) {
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
    <h2>${esc(titolo)}</h2>
    ${avvertenza ? `<div class="riquadro-avviso">${esc(avvertenza)}</div>` : ""}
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
      errore.textContent = "Scrivi almeno l'obiettivo. Il resto si può completare dopo.";
      errore.hidden = false;
      return;
    }
    await mentre(form.querySelector('[type="submit"]'), async () => {
      const error = await salva(dati);
      if (error) {
        errore.textContent = messaggioErrore(error);
        errore.hidden = false;
        return;
      }
      chiudiFinestra();
      avviso("Obiettivo salvato");
    });
  });
}
