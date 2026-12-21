// Interface pieces used on several pages
import { esc } from "./ui.js";
import { SCALA, COMPORTAMENTI, VALORI, CATEGORIE, AVANZAMENTO, statoObiettivo, mediaVoti, numero } from "./contenuti.js";
import { meseBreve, daData } from "./date.js";

export const etichetta = (testo, classe = "") => `<span class="etichetta ${classe}">${esc(testo)}</span>`;

export const etichettaCategoria = (c) => etichetta(CATEGORIE[c]?.t || c, c === "business" ? "gialla" : "");

export function etichettaStato(g) {
  const s = statoObiettivo(g);
  return etichetta(s.t, s.c);
}

// Date "2027-03-31" → "31 Mar 2027"
export const dataBreve = (d) =>
  d ? new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "–";

// Score from 1 to 5 with large buttons; below, the meaning of the chosen score
export function sceltaVoto(nome, valore, etichettaAccessibile) {
  const v = Number(valore) || 0;
  return `
    <div class="voto" role="radiogroup" aria-label="${esc(etichettaAccessibile)}">
      ${[1, 2, 3, 4, 5].map((n) => `
        <label title="${n} · ${esc(SCALA[n - 1][0])}">
          <input type="radio" name="${esc(nome)}" value="${n}" ${v === n ? "checked" : ""}>
          <span>${n}</span>
        </label>`).join("")}
    </div>
    <p class="significato" data-significato="${esc(nome)}">${v ? significato(v) : "Choose from 1 to 5"}</p>`;
}
export const significato = (v) => `${v} · ${SCALA[v - 1][0]}: ${SCALA[v - 1][1]}`;

// Updates the meaning when a score is chosen
export function attivaVoti(radice) {
  radice.addEventListener("change", (e) => {
    const t = e.target;
    if (t.type !== "radio") return;
    const p = radice.querySelector(`[data-significato="${CSS.escape(t.name)}"]`);
    if (p) p.textContent = significato(Number(t.value));
  });
}

// Progress of a goal in the check-ins: "Feb · On track → Mar · At risk".
export function andamento(g, checkin, prima = null) {
  const passi = checkin
    .filter((c) => c.stati_obiettivi?.[g.id] && (!prima || c.mese < prima))
    .sort((a, b) => (a.mese < b.mese ? -1 : 1))
    .map((c) => {
      const s = c.stati_obiettivi[g.id];
      const classe = s === "a_rischio" ? "attenzione" : "ok";
      return `<span class="passo"><span class="nota-grigia">${esc(meseBreve(daData(c.mese)).split(" ")[0])}</span> <span class="etichetta ${classe}">${esc(AVANZAMENTO[s] || s)}</span></span>`;
    });
  return passi.length ? `<p class="andamento" aria-label="Progress in the check-ins">${passi.join('<span aria-hidden="true" class="freccia">→</span>')}</p>` : "";
}

// Small goal card (home and history)
export function obiettivoBreve(g, checkin = []) {
  return `
    <div class="obiettivo">
      <div class="riga">${etichettaCategoria(g.categoria)}${etichettaStato(g)}</div>
      <p class="titolo-obiettivo">${esc(g.obiettivo || "Untitled goal")}</p>
      <p class="nota-grigia">${g.indicatore ? esc(g.indicatore) + " · " : ""}by ${esc(dataBreve(g.scadenza))}</p>
      ${andamento(g, checkin)}
      ${g.nota_esito ? `<p class="nota-grigia">${esc(g.nota_esito)}</p>` : ""}
    </div>`;
}

// The store's numbers in a month: only as a check, never as a personal goal
export function numeriNegozio(n) {
  if (!n || (n.budget_pct == null && n.upt == null && n.atv == null)) return "";
  return `
    <dl class="numeri tre-numeri">
      <div><dt>Budget</dt><dd>${n.budget_pct != null ? numero(n.budget_pct) + "%" : "–"}</dd></div>
      <div><dt>UPT</dt><dd>${numero(n.upt, 2)}</dd></div>
      <div><dt>ATV</dt><dd>${n.atv != null ? numero(n.atv, 0) + " €" : "–"}</dd></div>
    </dl>`;
}

// Check-in shared by the line manager
export function checkinCondiviso(c, obiettivi = [], numeri = null) {
  const stati = Object.entries(c.stati_obiettivi || {})
    .map(([id, s]) => [obiettivi.find((g) => g.id === id), s]).filter(([g]) => g);
  const delNegozio = numeriNegozio(numeri);
  return `
    <dl class="numeri">
      <div><dt>Listening checklist</dt><dd>${numero(c.ascolto_media)}</dd></div>
    </dl>
    ${c.attitude ? `<h3>Behaviours and values</h3><p class="a-capo">${esc(c.attitude)}</p>` : ""}
    ${c.prossimi_passi ? `<h3>Next steps</h3><p class="a-capo">${esc(c.prossimi_passi)}</p>` : ""}
    ${c.note || stati.length || delNegozio ? `
      <details><summary>The full check-in</summary>
        ${stati.length ? `<h3>Kaizen 90</h3><ul class="semplice">${stati.map(([g, s]) =>
          `<li>${esc(g.obiettivo)}: <b>${esc(AVANZAMENTO[s] || s)}</b></li>`).join("")}</ul>` : ""}
        ${c.note ? `<h3>Note</h3><p class="a-capo">${esc(c.note)}</p>` : ""}
        ${delNegozio ? `<h3>The store's numbers</h3><p class="nota-grigia">They are a check: they tell us whether the behaviours are working.</p>${delNegozio}` : ""}
      </details>` : ""}`;
}

// Hansei Review shared by the line manager
export function hanseiCondivisa(h) {
  const voti = h.voti || {};
  const riga = (gruppo, x) => {
    const v = voti[gruppo]?.[x.k];
    return `<li><b>${esc(x.t)}</b>: ${v?.v ? `${v.v} · ${esc(SCALA[v.v - 1][0])}` : "–"}${v?.es ? `<br><span class="nota-grigia">${esc(v.es)}</span>` : ""}</li>`;
  };
  const opp = (h.opportunita || []).filter((o) => o?.area);
  const media = mediaVoti(voti);
  return `
    ${media != null ? `<p class="grande">Average ${numero(media)}</p>` : ""}
    ${h.forza_1 || h.forza_2 ? `<h3>Strengths</h3><ul class="semplice">${[h.forza_1, h.forza_2].filter(Boolean).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
    ${opp.length ? `<h3>Areas of opportunity</h3><ul class="semplice">${opp.map((o) =>
      `<li><b>${esc(o.area)}</b>${o.azione ? `<br>Action: ${esc(o.azione)}` : ""}${o.supporto ? `<br>Line manager support: ${esc(o.supporto)}` : ""}</li>`).join("")}</ul>` : ""}
    ${h.direzione ? `<h3>Growth direction</h3><p class="a-capo">${esc(h.direzione)}</p>` : ""}
    <details><summary>All scores and the summary</summary>
      ${h.bilancio ? `<h3>Summary</h3><p class="a-capo">${esc(h.bilancio)}</p>` : ""}
      <h3>Behaviours</h3><ul class="semplice">${COMPORTAMENTI.map((x) => riga("comportamenti", x)).join("")}</ul>
      <h3>Values</h3><ul class="semplice">${VALORI.map((x) => riga("valori", x)).join("")}</ul>
      ${voti.job_description?.v ? `<h3>Job description</h3><p>${voti.job_description.v} · ${esc(SCALA[voti.job_description.v - 1][0])}${voti.job_description.es ? ` · ${esc(voti.job_description.es)}` : ""}</p>` : ""}
      ${h.spunti ? `<h3>Ideas for the next Kaizen 90</h3><p class="a-capo">${esc(h.spunti)}</p>` : ""}
    </details>`;
}

// Typed number → number, or null if empty. NaN if not valid.
export function leggiNumero(testo) {
  const t = String(testo ?? "").trim().replace(/\s|%|€/g, "").replace(",", ".");
  return t === "" ? null : Number(t);
}
