// Small charts drawn with SVG and HTML, in the site's colours. No external libraries.
import { esc } from "./ui.js";
import { MESI_CHECKIN, MESI_HANSEI } from "./date.js";

const fmt = (n, d = 1) => Number(n).toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });

// Line chart. serie: [{ nome, punti: [{ x: "Feb", y: 4.1 }], tenue }]. All series share the same x labels.
export function graficoLinea(serie, { min = 1, max = 5, titolo = "" } = {}) {
  const etichette = [...new Set(serie.flatMap((s) => s.punti.map((p) => p.x)))];
  if (!etichette.length) return `<p class="nota-grigia">No data yet.</p>`;
  const W = 640, H = 230, sx = 44, dx = 18, sy = 16, gy = 34;
  const x = (i) => sx + (etichette.length === 1 ? (W - sx - dx) / 2 : (i * (W - sx - dx)) / (etichette.length - 1));
  const y = (v) => sy + (1 - (v - min) / (max - min)) * (H - sy - gy);
  const tacche = [];
  for (let v = min; v <= max + 1e-9; v += (max - min) / 4) tacche.push(v);
  const gid = "g" + Math.random().toString(36).slice(2, 8);
  const linee = serie.map((s) => {
    const pts = s.punti.map((p) => [x(etichette.indexOf(p.x)), y(p.y), p]);
    const classe = s.tenue ? "serie tenue" : "serie";
    const area = !s.tenue && pts.length > 1
      ? `<polygon class="area" fill="url(#${gid})" points="${pts[0][0]},${H - gy} ${pts.map(([a, b]) => `${a},${b}`).join(" ")} ${pts[pts.length - 1][0]},${H - gy}"></polygon>` : "";
    return `${area}
      <polyline class="${classe}" pathLength="1" points="${pts.map(([a, b]) => `${a},${b}`).join(" ")}"></polyline>
      ${pts.map(([a, b, p]) => `<circle class="${classe}" cx="${a}" cy="${b}" r="${s.tenue ? 3.5 : 5}"><title>${esc(s.nome)} · ${esc(p.x)}: ${fmt(p.y)}</title></circle>
        ${s.tenue ? "" : `<text class="valore" x="${a}" y="${b - 11}" text-anchor="middle">${fmt(p.y)}</text>`}`).join("")}`;
  }).join("");
  return `
    <figure class="grafico">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titolo)}">
        <defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#FCCD0C" stop-opacity=".22"/><stop offset="1" stop-color="#FCCD0C" stop-opacity="0"/></linearGradient></defs>
        ${tacche.map((v) => `<line class="griglia-g" x1="${sx}" x2="${W - dx}" y1="${y(v)}" y2="${y(v)}"></line>
          <text class="asse" x="${sx - 10}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join("")}
        ${etichette.map((e, i) => `<text class="asse" x="${x(i)}" y="${H - 10}" text-anchor="middle">${esc(e)}</text>`).join("")}
        ${linee}
      </svg>
      ${serie.length > 1 ? `<figcaption class="legenda">${serie.map((s) => `<span class="${s.tenue ? "tenue" : ""}"><i></i>${esc(s.nome)}</span>`).join("")}</figcaption>` : ""}
    </figure>`;
}

// Horizontal bars on a 1 to 5 scale. righe: [{ etichetta, valore, confronto }]
export function barreVoti(righe, { nomi = ["Line manager", "Self-assessment"] } = {}) {
  const pct = (v) => Math.max(0, Math.min(100, ((v - 0) / 5) * 100));
  const conConfronto = righe.some((r) => r.confronto != null);
  return `
    <div class="barre-voti">
      ${righe.map((r) => `
        <div class="barra-riga ${r.apri ? "cliccabile" : ""}" ${r.apri ? `data-apri="${esc(r.apri)}" data-sez="hansei" role="link" tabindex="0" title="Open ${esc(r.etichetta)}'s Hansei Review"` : ""}>
          <span class="barra-nome">${esc(r.etichetta)}</span>
          <span class="barra-piste">
            <span class="pista"><span class="pieno" style="width:${pct(r.valore || 0)}%"></span></span>
            ${conConfronto ? `<span class="pista sottile"><span class="pieno tenue" style="width:${pct(r.confronto || 0)}%"></span></span>` : ""}
          </span>
          <b class="barra-valore">${r.valore ? r.valore : "–"}</b>
        </div>`).join("")}
      ${conConfronto ? `<p class="legenda"><span><i></i>${esc(nomi[0])}</span><span class="tenue"><i></i>${esc(nomi[1])}</span></p>` : ""}
    </div>`;
}

// Stacked bars. righe: [{ etichetta, parti: [{ n, classe }] }]; legenda: [[classe, testo]]
export function barreImpilate(righe, legenda) {
  return `
    <div class="impilate">
      ${righe.map((r) => {
        const tot = r.parti.reduce((s, p) => s + p.n, 0);
        return `
          <div class="impilata-riga ${r.apri ? "cliccabile" : ""}" ${r.apri ? `data-apri="${esc(r.apri)}" data-sez="kaizen" role="link" tabindex="0" title="Open ${esc(r.etichetta)}'s goals"` : ""}>
            <span class="barra-nome">${esc(r.etichetta)}</span>
            <span class="impilata">${tot ? r.parti.filter((p) => p.n).map((p) =>
              `<span class="pezzo ${p.classe}" style="flex:${p.n}" title="${p.n}">${p.n}</span>`).join("") : '<span class="pezzo vuoto-p">No goals</span>'}</span>
          </div>`;
      }).join("")}
      <p class="legenda">${legenda.map(([c, t]) => `<span class="${c}"><i></i>${esc(t)}</span>`).join("")}</p>
    </div>`;
}

// The year at a glance: one cell per month, with the moment and its state
// stati: { [mese]: "fatto" | "ora" | "" }
const MESI = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function annoGanbaru(meseOra, stati = {}) {
  const momento = (m) => ((m - 1) % 3 === 0 ? "Kick-off" : MESI_HANSEI.includes(m) ? "Hansei" : MESI_CHECKIN.includes(m) ? "Check-in" : "");
  return `
    <ol class="anno-strip" aria-label="The Ganbaru year">
      ${MESI.map((nome, i) => {
        const m = i + 1;
        const tipo = (m - 1) % 3 === 0 ? "kickoff" : MESI_HANSEI.includes(m) ? "hansei" : "checkin";
        const st = m === meseOra ? "ora" : stati[m] || (m < meseOra ? "passato" : "");
        return `<li class="${tipo} ${st}" ${m === meseOra ? 'aria-current="date"' : ""}><button type="button" data-mese-anno="${m}">
          <b>${nome}</b><span>${momento(m)}</span>${st === "fatto" ? '<i aria-label="done">✓</i>' : ""}</button></li>`;
      }).join("")}
    </ol>
    <div class="anno-info" aria-live="polite"><p class="nota-grigia">Tap a month to see what happens in it.</p></div>`;
}

// A big number with a label (dashboard tile)
export const tessera = (valore, etichetta, nota = "", classe = "", link = "") => {
  const dentro = `<span class="tessera-valore">${valore}</span><span class="tessera-nome">${esc(etichetta)}</span>${nota ? `<span class="tessera-nota">${esc(nota)}</span>` : ""}`;
  return link ? `<a class="tessera ${classe}" href="${esc(link)}">${dentro}<i class="tessera-vai" aria-hidden="true">›</i></a>` : `<div class="tessera ${classe}">${dentro}</div>`;
};
