// Pezzi di interfaccia usati in più pagine
import { esc } from "./ui.js";
import { SCALA, COMPORTAMENTI, VALORI, CATEGORIE, AVANZAMENTO, statoObiettivo, mediaVoti, numero } from "./contenuti.js";
import { meseBreve, daData } from "./date.js";

export const etichetta = (testo, classe = "") => `<span class="etichetta ${classe}">${esc(testo)}</span>`;

export const etichettaCategoria = (c) => etichetta(CATEGORIE[c]?.t || c, c === "business" ? "gialla" : "");

export function etichettaStato(g) {
  const s = statoObiettivo(g);
  return etichetta(s.t, s.c);
}

// Data "2027-03-31" → "31 mar 2027"
export const dataBreve = (d) =>
  d ? new Date(d + "T12:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" }) : "–";

// Voto da 1 a 5 con pulsanti grandi; sotto, il significato del voto scelto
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
    <p class="significato" data-significato="${esc(nome)}">${v ? significato(v) : "Scegli da 1 a 5"}</p>`;
}
export const significato = (v) => `${v} · ${SCALA[v - 1][0]}: ${SCALA[v - 1][1]}`;

// Aggiorna il significato quando si sceglie un voto
export function attivaVoti(radice) {
  radice.addEventListener("change", (e) => {
    const t = e.target;
    if (t.type !== "radio") return;
    const p = radice.querySelector(`[data-significato="${CSS.escape(t.name)}"]`);
    if (p) p.textContent = significato(Number(t.value));
  });
}

// Andamento di un obiettivo nei check-in del manager: "feb · In linea → mar · A rischio".
// checkin: check-in della persona (la persona vede solo quelli condivisi). prima: solo i mesi precedenti a questo.
export function andamento(g, checkin, prima = null) {
  const passi = checkin
    .filter((c) => c.stati_obiettivi?.[g.id] && (!prima || c.mese < prima))
    .sort((a, b) => (a.mese < b.mese ? -1 : 1))
    .map((c) => {
      const s = c.stati_obiettivi[g.id];
      const classe = s === "a_rischio" ? "attenzione" : "ok";
      return `<span class="passo"><span class="nota-grigia">${esc(meseBreve(daData(c.mese)).split(" ")[0])}</span> <span class="etichetta ${classe}">${esc(AVANZAMENTO[s] || s)}</span></span>`;
    });
  return passi.length ? `<p class="andamento" aria-label="Andamento nei check-in">${passi.join('<span aria-hidden="true" class="freccia">→</span>')}</p>` : "";
}

// Mini scheda di un obiettivo (home e storico)
export function obiettivoBreve(g, checkin = []) {
  return `
    <div class="obiettivo">
      <div class="riga">${etichettaCategoria(g.categoria)}${etichettaStato(g)}</div>
      <p class="titolo-obiettivo">${esc(g.obiettivo || "Obiettivo senza titolo")}</p>
      <p class="nota-grigia">${g.indicatore ? esc(g.indicatore) + " · " : ""}entro ${esc(dataBreve(g.scadenza))}</p>
      ${andamento(g, checkin)}
      ${g.nota_esito ? `<p class="nota-grigia">${esc(g.nota_esito)}</p>` : ""}
    </div>`;
}

// I numeri del negozio in un mese: solo come verifica, mai come obiettivo personale
export function numeriNegozio(n) {
  if (!n || (n.budget_pct == null && n.upt == null && n.atv == null)) return "";
  return `
    <dl class="numeri tre-numeri">
      <div><dt>Budget</dt><dd>${n.budget_pct != null ? numero(n.budget_pct) + "%" : "–"}</dd></div>
      <div><dt>UPT</dt><dd>${numero(n.upt, 2)}</dd></div>
      <div><dt>ATV</dt><dd>${n.atv != null ? numero(n.atv, 0) + " €" : "–"}</dd></div>
    </dl>`;
}

// Check-in condiviso dal manager. numeri: i numeri del negozio di quel mese, se ci sono
export function checkinCondiviso(c, obiettivi = [], numeri = null) {
  const stati = Object.entries(c.stati_obiettivi || {})
    .map(([id, s]) => [obiettivi.find((g) => g.id === id), s]).filter(([g]) => g);
  const delNegozio = numeriNegozio(numeri);
  return `
    <dl class="numeri">
      <div><dt>Checklist dell'ascolto</dt><dd>${numero(c.ascolto_media)}</dd></div>
    </dl>
    ${c.attitude ? `<h3>Comportamenti e valori</h3><p class="a-capo">${esc(c.attitude)}</p>` : ""}
    ${c.prossimi_passi ? `<h3>Prossimi passi</h3><p class="a-capo">${esc(c.prossimi_passi)}</p>` : ""}
    ${c.note || stati.length || delNegozio ? `
      <details><summary>Tutto il check-in</summary>
        ${stati.length ? `<h3>Kaizen 90</h3><ul class="semplice">${stati.map(([g, s]) =>
          `<li>${esc(g.obiettivo)}: <b>${esc(AVANZAMENTO[s] || s)}</b></li>`).join("")}</ul>` : ""}
        ${c.note ? `<h3>Note</h3><p class="a-capo">${esc(c.note)}</p>` : ""}
        ${delNegozio ? `<h3>I numeri del negozio</h3><p class="nota-grigia">Sono una verifica: dicono se i comportamenti stanno funzionando.</p>${delNegozio}` : ""}
      </details>` : ""}`;
}

// Hansei Review condivisa dal manager
export function hanseiCondivisa(h) {
  const voti = h.voti || {};
  const riga = (gruppo, x) => {
    const v = voti[gruppo]?.[x.k];
    return `<li><b>${esc(x.t)}</b>: ${v?.v ? `${v.v} · ${esc(SCALA[v.v - 1][0])}` : "–"}${v?.es ? `<br><span class="nota-grigia">${esc(v.es)}</span>` : ""}</li>`;
  };
  const opp = (h.opportunita || []).filter((o) => o?.area);
  const media = mediaVoti(voti);
  return `
    ${media != null ? `<p class="grande">Media ${numero(media)}</p>` : ""}
    ${h.forza_1 || h.forza_2 ? `<h3>Punti di forza</h3><ul class="semplice">${[h.forza_1, h.forza_2].filter(Boolean).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
    ${opp.length ? `<h3>Aree di opportunità</h3><ul class="semplice">${opp.map((o) =>
      `<li><b>${esc(o.area)}</b>${o.azione ? `<br>Azione: ${esc(o.azione)}` : ""}${o.supporto ? `<br>Supporto del manager: ${esc(o.supporto)}` : ""}</li>`).join("")}</ul>` : ""}
    ${h.direzione ? `<h3>Direzione di crescita</h3><p class="a-capo">${esc(h.direzione)}</p>` : ""}
    <details><summary>Tutti i voti e il bilancio</summary>
      ${h.bilancio ? `<h3>Bilancio</h3><p class="a-capo">${esc(h.bilancio)}</p>` : ""}
      <h3>Comportamenti</h3><ul class="semplice">${COMPORTAMENTI.map((x) => riga("comportamenti", x)).join("")}</ul>
      <h3>Valori</h3><ul class="semplice">${VALORI.map((x) => riga("valori", x)).join("")}</ul>
      ${voti.job_description?.v ? `<h3>Job description</h3><p>${voti.job_description.v} · ${esc(SCALA[voti.job_description.v - 1][0])}${voti.job_description.es ? ` · ${esc(voti.job_description.es)}` : ""}</p>` : ""}
      ${h.spunti ? `<h3>Spunti per il prossimo Kaizen 90</h3><p class="a-capo">${esc(h.spunti)}</p>` : ""}
    </details>`;
}

// Numero scritto con la virgola → numero, oppure null se vuoto. NaN se non valido.
export function leggiNumero(testo) {
  const t = String(testo ?? "").trim().replace(/\s|%|€/g, "").replace(",", ".");
  return t === "" ? null : Number(t);
}
