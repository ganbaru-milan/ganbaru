// Home: "My Ganbaru", the team member's overview. The line manager is the coach and starts on "My team".
import { sb } from "../supabase.js";
import { esc, nomeCompleto } from "../ui.js";
import {
  etichettaCiclo, etichettaMese, meseBreve, prossimaHansei, prossimoCheckin, cicloKaizen, oggiGanbaru,
  oggiRoma, primaDi, AVVIO, aData, daData, sposta, preparabile, cicliScrivibili, stessoMese,
} from "../date.js";
import { etichetta, obiettivoBreve, checkinCondiviso, hanseiCondivisa } from "../componenti.js";
import { mediaVoti, numero, COMPORTAMENTI, VALORI } from "../contenuti.js";
import { graficoLinea, barreVoti, annoGanbaru, tessera } from "../grafici.js";
import { stato, nomeNegozio } from "../app.js";

export async function vistaHome(app) {
  if (stato.profilo.ruolo === "admin") return homeAdmin(app);
  return homePersona(app);
}

// All the data of the signed-in person
export async function caricaMieiDati() {
  const id = stato.profilo.id;
  const [g, p, c, a, h, m, n] = await Promise.all([
    sb.from("goals").select("*").eq("person_id", id).order("ciclo").order("creato_il"),
    sb.from("checkin_preparazioni").select("*").eq("person_id", id),
    sb.from("checkins").select("*").eq("person_id", id).order("mese", { ascending: false }),
    sb.from("hansei_autovalutazioni").select("*").eq("person_id", id),
    sb.from("hansei").select("*").eq("person_id", id).order("periodo", { ascending: false }),
    sb.rpc("elenco_manager"),
    sb.from("numeri_negozio").select("*").eq("negozio_id", stato.profilo.negozio_id),
  ]);
  for (const r of [g, p, c, a, h]) if (r.error) throw r.error;
  return {
    obiettivi: g.data, preparazioni: p.data, checkin: c.data,
    autovalutazioni: a.data, hansei: h.data, manager: m.data || [],
    numeri: n.error ? [] : n.data || [],
  };
}

async function homePersona(app) {
  const p = stato.profilo;
  const d = await caricaMieiDati();
  const oggi = oggiGanbaru();
  const nonPartito = primaDi(oggiRoma(), AVVIO);
  const ciclo = cicloKaizen(oggi);
  const lm = d.manager.find((m) => m.id === p.line_manager_id);

  app.innerHTML = `
    <section>
      <p class="occhiello">${esc(etichettaCiclo(ciclo))}</p>
      <h1>Hi ${esc(p.nome)}</h1>
      <p class="nota-grigia">${esc(nomeNegozio(p.negozio_id))}${p.reparto ? " · " + esc(p.reparto) : ""} · Line manager and coach: ${lm ? esc(nomeCompleto(lm)) : "to be assigned"}</p>
      ${percorso(d, oggi, ciclo)}
      ${nonPartito ? `<div class="riquadro-info">Ganbaru starts in January with the first kick-off. In the meantime you can draft your goals.</div>` : ""}
      <div class="griglia">
        ${schedaObiettivi(d, ciclo)}
        ${schedaCheckin(d, oggi)}
        ${schedaHansei(d, oggi)}
        ${schedaUltimoCheckin(d)}
      </div>
      ${storico(d, ciclo)}
    </section>`;
}

// My journey at a glance: tiles, the year, my listening checklist and my latest review
function percorso(d, oggi, ciclo) {
  const k = aData(ciclo);
  const miei = d.obiettivi.filter((g) => g.ciclo === k);
  const raggiunti = d.obiettivi.filter((g) => g.esito === "raggiunto").length;
  const chiusi = d.obiettivi.filter((g) => g.esito).length;
  const ck = [...d.checkin].filter((c) => c.ascolto_media != null).sort((a, b) => (a.mese < b.mese ? -1 : 1));
  const punti = ck.map((c) => ({ x: meseBreve(daData(c.mese)).split(" ")[0], y: Number(c.ascolto_media) }));
  const ultima = d.hansei[0];
  const auto = ultima && d.autovalutazioni.find((a) => a.periodo === ultima.periodo);
  const stati = {};
  for (const c of d.checkin) if (c.fatto) stati[daData(c.mese).mese] = "fatto";
  for (const h of d.hansei) if (h.fatta) stati[daData(h.periodo).mese] = "fatto";
  for (const g of d.obiettivi) if (g.stato === "approvato") stati[daData(g.ciclo).mese] = "fatto";
  const righe = ultima ? [...COMPORTAMENTI.map((x) => ["comportamenti", x]), ...VALORI.map((x) => ["valori", x])].map(([gr, x]) => ({
    etichetta: x.t, valore: ultima.voti?.[gr]?.[x.k]?.v, confronto: auto?.voti?.[gr]?.[x.k]?.v })) : [];
  return `
    <div class="tessere">
      ${tessera(`${miei.filter((g) => g.stato === "approvato").length}<small>/${miei.length || 0}</small>`, "Goals approved", etichettaCiclo(ciclo).replace("Kaizen 90 · ", ""), "", "#/obiettivi")}
      ${tessera(`${raggiunti}<small>/${chiusi}</small>`, "Goals achieved", "All closed cycles", "", "#/obiettivi")}
      ${tessera(d.checkin.length, "Check-ins shared", "By your line manager", "", "#/checkin")}
      ${tessera(ultima ? numero(mediaVoti(ultima.voti)) : "–", "Latest Hansei", ultima ? etichettaMese(daData(ultima.periodo)) : "Not yet")}
    </div>
    <article class="scheda">
      <div class="riga"><h2>My Ganbaru year</h2><span class="spazio"></span><a href="#/guida/anno">How the year works</a></div>
      ${annoGanbaru(oggi.mese, stati)}
    </article>
    ${punti.length || ultima ? `
      <div class="due-colonne">
        ${punti.length ? `<article class="scheda"><h2>My listening checklist</h2>
          <p class="nota-grigia">The average your line manager shares at every check-in.</p>
          ${graficoLinea([{ nome: "My average", punti }], { min: 3, max: 5, titolo: "My listening checklist" })}</article>` : ""}
        ${ultima ? `<article class="scheda"><h2>My latest Hansei Review</h2>
          <p class="nota-grigia">${esc(etichettaMese(daData(ultima.periodo)))}: my line manager's scores next to my self-assessment.</p>
          ${barreVoti(righe)}</article>` : ""}
      </div>` : ""}`;
}

function schedaObiettivi(d, ciclo) {
  const chiave = aData(ciclo);
  const miei = d.obiettivi.filter((g) => g.ciclo === chiave);
  const manca = ["personal", "business"].filter((c) => !miei.some((g) => g.categoria === c));
  const prossimo = cicliScrivibili().find((c) => !stessoMese(c, ciclo));
  return `
    <article class="scheda larga">
      <div class="riga"><h2>My goals</h2><span class="spazio"></span><span class="nota-grigia">${miei.length}/5</span></div>
      ${miei.length ? `<div class="obiettivi">${miei.map((g) => obiettivoBreve(g, d.checkin)).join("")}</div>`
        : '<p class="vuoto">No goals yet. Start with the one that matters most to you.</p>'}
      ${miei.length && manca.length ? `<div class="riquadro-avviso">At least one ${manca.join(" and ")} goal is missing.</div>` : ""}
      ${prossimo ? `<p class="nota-grigia">You can already draft your goals for ${esc(etichettaCiclo(prossimo))}.</p>` : ""}
      <p><a class="pulsante giallo" href="#/obiettivi">${miei.some((g) => g.stato !== "approvato") || !miei.length ? "Write my goals" : "Open my goals"}</a></p>
    </article>`;
}

function schedaCheckin(d, oggi) {
  const mese = prossimoCheckin(oggi);
  const chiave = aData(mese);
  const prep = d.preparazioni.find((x) => x.mese === chiave);
  const fatto = d.checkin.find((x) => x.mese === chiave && x.fatto);
  const st = fatto ? etichetta("Done", "ok") : prep?.inviata ? etichetta("Prepared", "gialla") : etichetta("To prepare");
  const apribile = preparabile(mese) && !fatto;
  return `
    <article class="scheda">
      <h2>Check-in</h2>
      <p class="grande">${esc(etichettaMese(mese))}</p>
      <p>${st}</p>
      ${apribile ? `<p><a class="pulsante" href="#/checkin">${prep ? "Continue" : "Prepare"}</a></p>`
        : fatto ? "" : `<p class="nota-grigia">You can prepare it from ${esc(etichettaMese(sposta(mese, -1)))}.</p>`}
    </article>`;
}

function schedaHansei(d, oggi) {
  const periodo = prossimaHansei(oggi);
  const chiave = aData(periodo);
  const auto = d.autovalutazioni.find((x) => x.periodo === chiave);
  const fatta = d.hansei.find((x) => x.periodo === chiave && x.fatta);
  const st = fatta ? etichetta("Done", "ok") : auto?.inviata ? etichetta("Self-assessment sent", "gialla")
    : auto ? etichetta("Self-assessment in draft") : etichetta("To complete");
  const apribile = preparabile(periodo) && !fatta;
  return `
    <article class="scheda">
      <h2>Hansei Review</h2>
      <p class="grande">${esc(etichettaMese(periodo))}</p>
      <p>${st}</p>
      ${apribile ? `<p><a class="pulsante" href="#/hansei">${auto ? "Continue" : "Start"}</a></p>`
        : fatta ? "" : `<p class="nota-grigia">The self-assessment opens in ${esc(etichettaMese(sposta(periodo, -1)))}.</p>`}
    </article>`;
}

function schedaUltimoCheckin(d) {
  const c = d.checkin[0]; // the most recent shared one
  if (!c) return "";
  return `
    <article class="scheda larga">
      <h2>Latest check-in · ${esc(etichettaMese(daData(c.mese)))}</h2>
      ${checkinCondiviso(c, d.obiettivi, d.numeri.find((x) => x.mese === c.mese))}
    </article>`;
}

function storico(d, ciclo) {
  const chiave = aData(ciclo);
  const passati = [...new Set(d.obiettivi.filter((g) => g.ciclo < chiave).map((g) => g.ciclo))].reverse();
  const altriCheckin = d.checkin.slice(1);
  if (!passati.length && !d.hansei.length && !altriCheckin.length) return "";
  return `
    <h2 class="sezione">History</h2>
    ${d.hansei.map((h) => `
      <details class="scheda">
        <summary><b>Hansei Review · ${esc(etichettaMese(daData(h.periodo)))}</b>
          ${mediaVoti(h.voti) != null ? ` · average ${numero(mediaVoti(h.voti))}` : ""}</summary>
        ${hanseiCondivisa(h)}
      </details>`).join("")}
    ${passati.map((k) => {
      const gs = d.obiettivi.filter((g) => g.ciclo === k);
      return `
        <details class="scheda">
          <summary><b>${esc(etichettaCiclo(daData(k)))}</b> · ${gs.filter((g) => g.esito === "raggiunto").length}/${gs.length} achieved</summary>
          <div class="obiettivi">${gs.map((g) => obiettivoBreve(g, d.checkin)).join("")}</div>
        </details>`;
    }).join("")}
    ${altriCheckin.map((c) => `
      <details class="scheda">
        <summary><b>Check-in · ${esc(meseBreve(daData(c.mese)))}</b></summary>
        ${checkinCondiviso(c, d.obiettivi, d.numeri.find((x) => x.mese === c.mese))}
      </details>`).join("")}`;
}

async function homeAdmin(app) {
  const { data, error } = await sb.from("profiles").select("negozio_id, ruolo, attivo, line_manager_id");
  if (error) throw error;
  const attivi = data.filter((p) => p.attivo);
  const conta = (f) => attivi.filter(f).length;
  const senzaLm = conta((p) => p.ruolo === "team" && !p.line_manager_id);

  app.innerHTML = `
    <section>
      <p class="occhiello">Site management</p>
      <h1>Hi ${esc(stato.profilo.nome)}</h1>
      <div class="griglia">
        ${stato.negozi.map((n) => `
          <div class="scheda">
            <h2>${esc(n.nome)}</h2>
            <dl class="dati">
              <dt>Team</dt><dd>${conta((p) => p.negozio_id === n.id && p.ruolo === "team")}</dd>
              <dt>Manager</dt><dd>${conta((p) => p.negozio_id === n.id && p.ruolo === "manager")}</dd>
            </dl>
          </div>`).join("")}
      </div>
      ${senzaLm ? `<div class="riquadro-avviso">${senzaLm} ${senzaLm === 1 ? "person without" : "people without"} a line manager.</div>` : ""}
      <p class="riga" style="margin-top:16px"><a class="pulsante giallo" href="#/persone">Go to people</a>
        <a class="pulsante" href="#/team">Team journeys</a>
        <a class="pulsante" href="#/calibrazione">Calibration</a></p>
      <p class="nota-grigia">This account only manages the site. Ganbaru is the journey of the team members: line managers are their coaches.</p>
    </section>`;
}
