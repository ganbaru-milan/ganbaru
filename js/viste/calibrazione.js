// Calibrazione (solo admin): tutte le Hansei Review di un periodo affiancate,
// per allineare i voti tra manager prima di giugno e dicembre.
// I voti si correggono nella scheda della persona: qui si guardano soltanto.
import { sb } from "../supabase.js";
import { esc, nomeCompleto } from "../ui.js";
import { oggiGanbaru, prossimaHansei, hanseiFinoA, etichettaMese, aData } from "../date.js";
import { COMPORTAMENTI, VALORI, SCALA, mediaVoti, numero } from "../contenuti.js";
import { stato, nomeNegozio } from "../app.js";

const VOCI = [
  ...COMPORTAMENTI.map((x) => ({ ...x, g: "comportamenti" })),
  ...VALORI.map((x) => ({ ...x, g: "valori" })),
  { k: "job_description", t: "Job description", g: "jd" },
];
const BREVE = {
  risultati: "Ris", cliente: "Cli", team: "Team", energia: "Ene", proattivita: "Pro", ownership: "Own", respect: "Res",
  teamwork: "TW", integrity: "Int", courage: "Cou", innovation: "Inn", job_description: "JD",
};
const sel = { periodo: null, negozio: "" };

const votoDi = (voti, x) => Number(x.g === "jd" ? voti?.job_description?.v : voti?.[x.g]?.[x.k]?.v) || null;
const media = (n) => (n.length ? n.reduce((s, v) => s + v, 0) / n.length : null);

export async function vistaCalibrazione(app) {
  const periodi = hanseiFinoA(prossimaHansei(oggiGanbaru()));
  if (!sel.periodo) sel.periodo = periodi[0];
  const chiave = aData(sel.periodo);

  const [pr, h, a] = await Promise.all([
    sb.from("profiles").select("id, nome, cognome, negozio_id, ruolo, line_manager_id, attivo").order("nome").order("cognome"),
    sb.from("hansei").select("person_id, manager_id, voti, fatta, condivisa").eq("periodo", chiave),
    sb.from("hansei_autovalutazioni").select("person_id, voti").eq("periodo", chiave).eq("inviata", true),
  ]);
  for (const r of [pr, h, a]) if (r.error) throw r.error;
  const profili = new Map(pr.data.map((p) => [p.id, p]));
  const nome = (id) => (profili.has(id) ? nomeCompleto(profili.get(id)) : "–");

  // Le persone del periodo: chi ha una review, più le persone attive che non l'hanno ancora
  const conReview = new Set(h.data.map((x) => x.person_id));
  const persone = pr.data.filter((p) => p.ruolo !== "admin" && (conReview.has(p.id) || p.attivo))
    .filter((p) => !sel.negozio || p.negozio_id === sel.negozio);
  const righe = persone.filter((p) => conReview.has(p.id)).map((p) => {
    const r = h.data.find((x) => x.person_id === p.id);
    const auto = a.data.find((x) => x.person_id === p.id);
    return { p, r, manager: r.manager_id || p.line_manager_id, media: mediaVoti(r.voti), auto: auto ? mediaVoti(auto.voti) : null };
  }).sort((x, y) => (y.media ?? 0) - (x.media ?? 0));
  const senza = persone.filter((p) => !conReview.has(p.id));

  // Medie per voce: di tutti e di ogni manager
  const mediaVoce = (lista, x) => media(lista.map((r) => votoDi(r.r.voti, x)).filter(Boolean));
  const tutti = VOCI.map((x) => mediaVoce(righe, x));
  const manager = [...new Set(righe.map((r) => r.manager))].map((id) => {
    const sue = righe.filter((r) => r.manager === id);
    return { id, n: sue.length, voci: VOCI.map((x) => mediaVoce(sue, x)), media: media(sue.map((r) => r.media).filter((v) => v != null)) };
  });
  const mediaTutti = media(righe.map((r) => r.media).filter((v) => v != null));

  const classeVoto = (v) => (!v ? "" : v <= 2 ? "basso" : v >= 4 ? "alto" : "");
  // Un manager si scosta se la sua media su una voce è lontana almeno mezzo punto da quella di tutti
  const scarto = (v, rif) => (v != null && rif != null && Math.abs(v - rif) >= 0.5 ? (v > rif ? "scosta su" : "scosta giu") : "");
  const intestazione = `<tr><th scope="col">Persona</th>${VOCI.map((x) => `<th scope="col" title="${esc(x.t)}"><abbr title="${esc(x.t)}">${BREVE[x.k]}</abbr></th>`).join("")}
    <th scope="col">Media</th><th scope="col" title="Media dell'autovalutazione">Auto</th></tr>`;

  app.innerHTML = `
    <section>
      <p><a href="#/team">← Team</a></p>
      <h1>Calibrazione</h1>
      <p>Le Hansei Review del periodo, affiancate. Servono ad allineare i voti, così ogni livello vale lo stesso per tutti.
        I voti si correggono nella scheda della persona.</p>
      <div class="riga filtri">
        <div><label for="c-periodo">Hansei Review</label>
          <select id="c-periodo" class="corto" data-f="periodo">
            ${periodi.map((m) => `<option value="${aData(m)}" ${aData(m) === chiave ? "selected" : ""}>${esc(etichettaMese(m))}</option>`).join("")}
          </select></div>
        <div><label for="c-negozio">Negozio</label>
          <select id="c-negozio" class="corto" data-f="negozio">
            <option value="">Tutti</option>
            ${stato.negozi.map((n) => `<option value="${esc(n.id)}" ${sel.negozio === n.id ? "selected" : ""}>${esc(n.nome)}</option>`).join("")}
          </select></div>
      </div>

      <dl class="numeri riepilogo">
        <div><dt>Review compilate</dt><dd>${righe.length} su ${persone.length}</dd></div>
        <div><dt>Fatte</dt><dd>${righe.filter((r) => r.r.fatta).length}</dd></div>
        <div><dt>Condivise</dt><dd>${righe.filter((r) => r.r.condivisa).length}</dd></div>
        <div><dt>Media di tutti</dt><dd>${numero(mediaTutti)}</dd></div>
      </dl>

      ${righe.length ? `
        <h2 class="sezione">Persone</h2>
        <p class="nota-grigia">Dalla media più alta. I voti da 1 a 2 sono in arancione, da 4 a 5 in giallo.
          ${VOCI.map((x) => `${BREVE[x.k]} = ${esc(x.t)}`).join(" · ")}</p>
        <div class="tabella-scorre" tabindex="0" role="region" aria-label="Voti delle persone">
          <table class="calibra">
            <thead>${intestazione}</thead>
            <tbody>
              ${righe.map((r) => `
                <tr>
                  <th scope="row"><a href="#/team/${r.p.id}">${esc(nomeCompleto(r.p))}</a>
                    <small>${esc(nome(r.manager))} · ${esc(nomeNegozio(r.p.negozio_id))} · ${r.r.condivisa ? "condivisa" : r.r.fatta ? "fatta" : "in bozza"}</small></th>
                  ${VOCI.map((x) => { const v = votoDi(r.r.voti, x); return `<td class="${classeVoto(v)}" title="${v ? esc(`${x.t}: ${v} · ${SCALA[v - 1][0]}`) : ""}">${v || "–"}</td>`; }).join("")}
                  <td class="media">${numero(r.media)}</td>
                  <td>${numero(r.auto)}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>

        <h2 class="sezione">Media per manager</h2>
        <p class="nota-grigia">Le medie lontane almeno mezzo punto da quella di tutti sono segnate: ↑ più alta, ↓ più bassa.</p>
        <div class="tabella-scorre" tabindex="0" role="region" aria-label="Media per manager">
          <table class="calibra">
            <thead>${intestazione.replace("Persona", "Manager").replace(/<th scope="col" title="Media dell'autovalutazione">Auto<\/th>/, '<th scope="col">Review</th>')}</thead>
            <tbody>
              ${manager.map((m) => `
                <tr>
                  <th scope="row">${esc(nome(m.id))}</th>
                  ${m.voci.map((v, i) => `<td class="${scarto(v, tutti[i])}">${numero(v)}</td>`).join("")}
                  <td class="media ${scarto(m.media, mediaTutti)}">${numero(m.media)}</td>
                  <td>${m.n}</td>
                </tr>`).join("")}
              <tr class="totale">
                <th scope="row">Tutti</th>
                ${tutti.map((v) => `<td>${numero(v)}</td>`).join("")}
                <td class="media">${numero(mediaTutti)}</td>
                <td>${righe.length}</td>
              </tr>
            </tbody>
          </table>
        </div>` : `<p class="vuoto">Nessuna Hansei Review compilata per ${esc(etichettaMese(sel.periodo))}.</p>`}

      ${senza.length ? `
        <h2 class="sezione">Senza review</h2>
        <p>${senza.map((p) => `<a href="#/team/${p.id}">${esc(nomeCompleto(p))}</a>`).join(" · ")}</p>` : ""}
    </section>`;

  app.onchange = (e) => {
    const f = e.target.dataset.f;
    if (!f) return;
    sel[f] = f === "periodo" ? { anno: Number(e.target.value.slice(0, 4)), mese: Number(e.target.value.slice(5, 7)) } : e.target.value;
    vistaCalibrazione(app);
  };
}
