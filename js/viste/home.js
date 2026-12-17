// Home.
//  - Team: "Il mio Ganbaru", la panoramica del proprio percorso.
//  - Admin: pagina di gestione del sito.
//  - Il manager non ha un percorso suo (fa da coach): app.js lo porta direttamente su "Il mio team".
import { sb } from "../supabase.js";
import { esc, nomeCompleto } from "../ui.js";
import {
  etichettaCiclo, etichettaMese, meseBreve, prossimaHansei, prossimoCheckin, cicloKaizen, oggiGanbaru,
  oggiRoma, primaDi, AVVIO, aData, daData, sposta, preparabile, cicliScrivibili, stessoMese,
} from "../date.js";
import { etichetta, obiettivoBreve, checkinCondiviso, hanseiCondivisa } from "../componenti.js";
import { mediaVoti, numero } from "../contenuti.js";
import { stato, nomeNegozio } from "../app.js";

export async function vistaHome(app) {
  if (stato.profilo.ruolo === "admin") return homeAdmin(app);
  return homePersona(app);
}

// Tutti i dati della persona collegata: le regole del database mostrano solo i suoi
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
    // se la tabella non c'è ancora (o non si legge), il check-in si vede lo stesso, senza numeri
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
      <h1>Ciao ${esc(p.nome)}</h1>
      <p class="nota-grigia">${esc(nomeNegozio(p.negozio_id))}${p.reparto ? " · " + esc(p.reparto) : ""} · Line manager: ${lm ? esc(nomeCompleto(lm)) : "da assegnare"}</p>
      ${nonPartito ? `<div class="riquadro-info">Ganbaru parte a gennaio 2027 con il primo kick-off. Intanto puoi preparare la bozza dei tuoi obiettivi.</div>` : ""}
      <div class="griglia">
        ${schedaObiettivi(d, ciclo)}
        ${schedaCheckin(d, oggi)}
        ${schedaHansei(d, oggi)}
        ${schedaUltimoCheckin(d)}
      </div>
      ${storico(d, ciclo)}
    </section>`;
}

function schedaObiettivi(d, ciclo) {
  const chiave = aData(ciclo);
  const miei = d.obiettivi.filter((g) => g.ciclo === chiave);
  const manca = ["personal", "business"].filter((c) => !miei.some((g) => g.categoria === c));
  const prossimo = cicliScrivibili().find((c) => !stessoMese(c, ciclo));
  return `
    <article class="scheda larga">
      <div class="riga"><h2>I miei obiettivi</h2><span class="spazio"></span><span class="nota-grigia">${miei.length}/5</span></div>
      ${miei.length ? `<div class="obiettivi">${miei.map((g) => obiettivoBreve(g, d.checkin)).join("")}</div>`
        : '<p class="vuoto">Nessun obiettivo ancora. Inizia da quello che ti sta più a cuore.</p>'}
      ${miei.length && manca.length ? `<div class="riquadro-avviso">Manca almeno un obiettivo ${manca.join(" e ")}.</div>` : ""}
      ${prossimo ? `<p class="nota-grigia">Puoi già preparare la bozza per ${esc(etichettaCiclo(prossimo))}.</p>` : ""}
      <p><a class="pulsante giallo" href="#/obiettivi">${miei.some((g) => g.stato !== "approvato") || !miei.length ? "Scrivi i miei obiettivi" : "Apri i miei obiettivi"}</a></p>
    </article>`;
}

function schedaCheckin(d, oggi) {
  const mese = prossimoCheckin(oggi);
  const chiave = aData(mese);
  const prep = d.preparazioni.find((x) => x.mese === chiave);
  const fatto = d.checkin.find((x) => x.mese === chiave && x.fatto);
  const st = fatto ? etichetta("Fatto", "ok") : prep?.inviata ? etichetta("Preparato", "gialla") : etichetta("Da preparare");
  const apribile = preparabile(mese) && !fatto;
  return `
    <article class="scheda">
      <h2>Check-in</h2>
      <p class="grande">${esc(etichettaMese(mese))}</p>
      <p>${st}</p>
      ${apribile ? `<p><a class="pulsante" href="#/checkin">${prep ? "Riprendi" : "Prepara"}</a></p>`
        : fatto ? "" : `<p class="nota-grigia">Potrai prepararlo da ${esc(etichettaMese(sposta(mese, -1)))}.</p>`}
    </article>`;
}

function schedaHansei(d, oggi) {
  const periodo = prossimaHansei(oggi);
  const chiave = aData(periodo);
  const auto = d.autovalutazioni.find((x) => x.periodo === chiave);
  const fatta = d.hansei.find((x) => x.periodo === chiave && x.fatta);
  const st = fatta ? etichetta("Fatta", "ok") : auto?.inviata ? etichetta("Autovalutazione inviata", "gialla")
    : auto ? etichetta("Autovalutazione in bozza") : etichetta("Da compilare");
  const apribile = preparabile(periodo) && !fatta;
  return `
    <article class="scheda">
      <h2>Hansei Review</h2>
      <p class="grande">${esc(etichettaMese(periodo))}</p>
      <p>${st}</p>
      ${apribile ? `<p><a class="pulsante" href="#/hansei">${auto ? "Riprendi" : "Compila"}</a></p>`
        : fatta ? "" : `<p class="nota-grigia">L'autovalutazione si apre a ${esc(etichettaMese(sposta(periodo, -1)))}.</p>`}
    </article>`;
}

function schedaUltimoCheckin(d) {
  const c = d.checkin[0]; // il più recente condiviso
  if (!c) return "";
  return `
    <article class="scheda larga">
      <h2>Ultimo check-in · ${esc(etichettaMese(daData(c.mese)))}</h2>
      ${checkinCondiviso(c, d.obiettivi, d.numeri.find((x) => x.mese === c.mese))}
    </article>`;
}

function storico(d, ciclo) {
  const chiave = aData(ciclo);
  const passati = [...new Set(d.obiettivi.filter((g) => g.ciclo < chiave).map((g) => g.ciclo))].reverse();
  const altriCheckin = d.checkin.slice(1);
  if (!passati.length && !d.hansei.length && !altriCheckin.length) return "";
  return `
    <h2 class="sezione">Storico</h2>
    ${d.hansei.map((h) => `
      <details class="scheda">
        <summary><b>Hansei Review · ${esc(etichettaMese(daData(h.periodo)))}</b>
          ${mediaVoti(h.voti) != null ? ` · media ${numero(mediaVoti(h.voti))}` : ""}</summary>
        ${hanseiCondivisa(h)}
      </details>`).join("")}
    ${passati.map((k) => {
      const gs = d.obiettivi.filter((g) => g.ciclo === k);
      return `
        <details class="scheda">
          <summary><b>${esc(etichettaCiclo(daData(k)))}</b> · ${gs.filter((g) => g.esito === "raggiunto").length}/${gs.length} raggiunti</summary>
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
      <p class="occhiello">Gestione del sito</p>
      <h1>Ciao ${esc(stato.profilo.nome)}</h1>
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
      ${senzaLm ? `<div class="riquadro-avviso">${senzaLm} ${senzaLm === 1 ? "persona senza" : "persone senza"} line manager.</div>` : ""}
      <p class="riga" style="margin-top:16px"><a class="pulsante giallo" href="#/persone">Vai alle persone</a>
        <a class="pulsante" href="#/team">Percorsi del team</a>
        <a class="pulsante" href="#/calibrazione">Calibrazione</a></p>
      <p class="nota-grigia">Questo account serve solo a gestire il sito. Ganbaru è il percorso delle persone del team: i manager sono i loro coach.</p>
    </section>`;
}
