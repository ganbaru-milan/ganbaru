// My team: the month's summary and the people the line manager coaches.
// Line managers are not listed: they do not have a Ganbaru journey of their own.
import { sb, messaggioErrore } from "../supabase.js";
import { esc, avviso, finestra, mentre, nomeCompleto } from "../ui.js";
import {
  oggiGanbaru, prossimoCheckin, prossimaHansei, cicloKaizen, etichettaCiclo, etichettaMese, aData, cicliScrivibili,
} from "../date.js";
import { etichetta } from "../componenti.js";
import { mediaVoti, numero } from "../contenuti.js";
import { stato, nomeNegozio } from "../app.js";
import { esporta, TIPI } from "../csv.js";

const filtro = { negozio: "", chi: "", disattivati: false };

export async function vistaTeam(app) {
  const io = stato.profilo;
  const admin = io.ruolo === "admin";
  const oggi = oggiGanbaru();
  const ciclo = cicloKaizen(oggi);
  const mese = prossimoCheckin(oggi);
  const periodo = prossimaHansei(oggi);
  const cicli = [...new Set([aData(ciclo), ...cicliScrivibili().map(aData)])];

  const [pr, g, c, pp, h, a] = await Promise.all([
    sb.from("profiles").select("id, nome, cognome, reparto, negozio_id, ruolo, line_manager_id, attivo")
      .neq("id", io.id).eq("ruolo", "team").order("nome").order("cognome"),
    sb.from("goals").select("person_id, ciclo, stato").in("ciclo", cicli),
    sb.from("checkins").select("person_id, fatto, condiviso").eq("mese", aData(mese)),
    sb.from("checkin_preparazioni").select("person_id").eq("mese", aData(mese)),
    sb.from("hansei").select("person_id, periodo, voti, fatta").order("periodo", { ascending: false }),
    sb.from("hansei_autovalutazioni").select("person_id").eq("periodo", aData(periodo)),
  ]);
  for (const r of [pr, g, c, pp, h, a]) if (r.error) throw r.error;

  const tutti = pr.data.filter((p) => p.attivo || (admin && filtro.disattivati));
  const quantiDisattivati = pr.data.filter((p) => !p.attivo).length;
  const ids = new Set(tutti.map((p) => p.id));
  const di = (lista, id) => lista.filter((x) => x.person_id === id && ids.has(x.person_id));

  const righe = tutti.map((p) => {
    const obiettivi = di(g.data, p.id);
    const delCiclo = obiettivi.filter((x) => x.ciclo === aData(ciclo));
    const ck = di(c.data, p.id)[0];
    const prep = di(pp.data, p.id).length > 0;
    const ultima = di(h.data, p.id).find((x) => x.fatta);
    const daRivedere = obiettivi.filter((x) => x.stato === "da_rivedere").length;
    return {
      p, daRivedere, prep,
      approvati: delCiclo.filter((x) => x.stato === "approvato").length,
      totali: delCiclo.length,
      checkinFatto: !!ck?.fatto,
      autoInviata: di(a.data, p.id).length > 0,
      hanseiFatta: di(h.data, p.id).some((x) => x.periodo === aData(periodo) && x.fatta),
      media: ultima ? mediaVoti(ultima.voti) : null,
      aspetta: daRivedere > 0 || (prep && !ck?.fatto),
    };
  });

  const disegna = () => {
    const elenco = righe
      .filter((r) => !filtro.negozio || r.p.negozio_id === filtro.negozio)
      .filter((r) => filtro.chi !== "miei" || r.p.line_manager_id === io.id)
      .sort((x, y) => Number(y.aspetta) - Number(x.aspetta));
    const n = elenco.length;
    const conta = (f) => elenco.filter(f).length;
    const negozi = [...new Set(righe.map((r) => r.p.negozio_id))];
    const seguoAlcuni = righe.some((r) => r.p.line_manager_id === io.id) && righe.some((r) => r.p.line_manager_id !== io.id);

    app.innerHTML = `
      <section>
        <div class="riga">
          <h1>${admin ? "Team" : "My team"}</h1>
          <span class="spazio"></span>
          ${admin ? '<a class="pulsante piccolo giallo" href="#/calibrazione">Calibration</a>' : ""}
          <button type="button" class="pulsante piccolo" data-a="export">Download CSV</button>
        </div>
        <p class="occhiello">${esc(etichettaCiclo(ciclo))}</p>

        ${admin && quantiDisattivati ? `
          <label class="spunta"><input type="checkbox" data-f="disattivati" ${filtro.disattivati ? "checked" : ""}>
            Also show deactivated accounts (${quantiDisattivati})</label>` : ""}
        ${negozi.length > 1 || seguoAlcuni ? `
          <div class="riga filtri">
            ${negozi.length > 1 ? `
              <div><label for="f-negozio">Store</label>
              <select id="f-negozio" class="corto" data-f="negozio">
                <option value="">All</option>
                ${negozi.map((id) => `<option value="${esc(id)}" ${filtro.negozio === id ? "selected" : ""}>${esc(nomeNegozio(id))}</option>`).join("")}
              </select></div>` : ""}
            ${seguoAlcuni ? `
              <div><label for="f-chi">People</label>
              <select id="f-chi" class="corto" data-f="chi">
                <option value="">Everyone</option>
                <option value="miei" ${filtro.chi === "miei" ? "selected" : ""}>Only the people I coach</option>
              </select></div>` : ""}
          </div>` : ""}

        ${n ? `
          <dl class="numeri riepilogo">
            <div><dt>Check-ins · ${esc(etichettaMese(mese))}</dt><dd>${conta((r) => r.checkinFatto)} of ${n}</dd></div>
            <div><dt>Goals to review</dt><dd>${elenco.reduce((s, r) => s + r.daRivedere, 0)}</dd></div>
            <div><dt>Without approved goals</dt><dd>${conta((r) => !r.approvati)}</dd></div>
            <div><dt>Hansei · ${esc(etichettaMese(periodo))}</dt><dd>${conta((r) => r.hanseiFatta)} of ${n}</dd>
              <dd class="nota-grigia">${conta((r) => r.autoInviata)} self-assessments</dd></div>
          </dl>` : ""}

        <div class="elenco">
          ${n ? elenco.map(schedaRiga).join("") : '<p class="vuoto">No one to coach yet.</p>'}
        </div>
      </section>`;
  };

  const schedaRiga = (r) => `
    <a class="scheda persona riga-team" href="#/team/${r.p.id}">
      <div class="riga">
        <h2>${esc(nomeCompleto(r.p))}</h2>
        ${r.p.attivo ? "" : etichetta("Deactivated")}
        ${r.aspetta ? etichetta("Waiting for you", "gialla") : ""}
      </div>
      <p class="nota-grigia">${esc(nomeNegozio(r.p.negozio_id))}${r.p.reparto ? " · " + esc(r.p.reparto) : ""}</p>
      <div class="riga">
        ${r.checkinFatto ? etichetta("Check-in done", "ok") : r.prep ? etichetta("Check-in prepared", "gialla") : etichetta("Check-in to do")}
        ${etichetta(`Goals ${r.approvati}/${r.totali}`, r.totali && r.approvati === r.totali ? "ok" : "")}
        ${r.daRivedere ? etichetta(`${r.daRivedere} to review`, "gialla") : ""}
        ${r.media != null ? etichetta(`Hansei ${numero(r.media)}`) : ""}
      </div>
    </a>`;

  disegna();
  app.onchange = (e) => {
    const f = e.target.dataset.f;
    if (!f) return;
    if (f === "disattivati") {
      filtro.disattivati = e.target.checked;
      return vistaTeam(app);
    }
    filtro[f] = e.target.value;
    disegna();
  };
  app.onclick = (e) => {
    if (e.target.closest('[data-a="export"]')) finestraExport(righe.map((r) => r.p));
  };
}

function finestraExport(persone) {
  const box = finestra(`
    <h2>Download the data</h2>
    <p>CSV file for Excel, with the data of the ${persone.length} people in the list.
      Preparations and self-assessments are included only once the person has sent them.</p>
    <div class="riquadro-avviso">In real use these are personal data: in this demo all data is fictional.</div>
    <div class="griglia-pulsanti">
      ${Object.entries(TIPI).map(([k, t]) => `<button type="button" class="pulsante" data-tipo="${k}">${t}</button>`).join("")}
    </div>
    <div class="riga fine"><button type="button" class="pulsante vuoto" data-chiudi>Close</button></div>`);
  box.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-tipo]");
    if (!b) return;
    await mentre(b, async () => {
      try {
        const quante = await esporta(b.dataset.tipo, persone);
        avviso(quante ? `File downloaded: ${quante} rows` : "No data to download yet");
      } catch (err) {
        avviso(messaggioErrore(err), "errore");
      }
    });
  });
}
