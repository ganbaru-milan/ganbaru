// A person's page, line manager side: Kaizen 90, check-in and Hansei Review.
// What the team member wrote appears next to the line manager's fields.
import { sb, messaggioErrore } from "../supabase.js";
import { $, esc, avviso, finestra, chiudiFinestra, mentre, nomeCompleto } from "../ui.js";
import {
  oggiGanbaru, cicloKaizen, cicliScrivibili, prossimoCheckin, prossimaHansei, cicliDellaHansei,
  cicliFinoA, checkinFinoA, hanseiFinoA, etichettaCiclo, etichettaMese, meseBreve, aData, sposta, oggiData,
} from "../date.js";
import { COMPORTAMENTI, VALORI, SCALA, AVANZAMENTO, ESITO, JD, mediaVoti, numero } from "../contenuti.js";
import { etichettaCategoria, etichettaStato, dataBreve, sceltaVoto, attivaVoti, leggiNumero, andamento } from "../componenti.js";
import { moduloObiettivo, dettaglioObiettivo } from "../modulo-obiettivo.js";
import { stato, nomeNegozio } from "../app.js";
import { esportaPersona } from "../csv.js";

const SEZIONI = { kaizen: "Kaizen 90", checkin: "Check-in", hansei: "Hansei Review" };
const MAX = 5;

// Where we were (reset when another person is opened)
const sel = { id: null, sezione: "kaizen", ciclo: null, mese: null, periodo: null };
let persona = null;

// For the guided demo: the next opening of the page starts from this section
export function apriPersona(id, sezione = "kaizen") {
  Object.assign(sel, { id, sezione, ciclo: null, mese: null, periodo: null });
}

export async function vistaPersona(app, id) {
  if (sel.id !== id) Object.assign(sel, { id, sezione: "kaizen", ciclo: null, mese: null, periodo: null });
  const { data, error } = await sb.from("profiles").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data || data.id === stato.profilo.id || data.ruolo !== "team") {
    app.innerHTML = `<section><p><a href="#/team">← My team</a></p><div class="vuoto">${data && data.ruolo === "manager"
      ? "Line managers do not have a Ganbaru journey: they coach the team." : "Person not found."}</div></section>`;
    return;
  }
  persona = data;
  const { data: manager } = await sb.rpc("elenco_manager");
  const lm = (manager || []).find((m) => m.id === persona.line_manager_id);

  app.innerHTML = `
    <section>
      <p><a href="#/team">← My team</a></p>
      <h1>${esc(nomeCompleto(persona))}</h1>
      <p class="nota-grigia">${esc(nomeNegozio(persona.negozio_id))}${persona.reparto ? " · " + esc(persona.reparto) : ""}
        · Line manager: ${lm ? esc(nomeCompleto(lm)) : "to be assigned"}${persona.attivo ? "" : " · account deactivated"}</p>
      ${stato.profilo.ruolo === "admin" ? '<p><button type="button" class="pulsante piccolo" data-a="esporta-tutto">Download all data</button></p>' : ""}
      <div class="schede-ciclo" role="tablist" aria-label="Sections">
        ${Object.entries(SEZIONI).map(([k, t]) => `<button type="button" role="tab" data-sezione="${k}" aria-selected="${sel.sezione === k}">${t}</button>`).join("")}
      </div>
      <div id="sezione"></div>
    </section>`;

  app.onclick = async (e) => {
    const x = e.target.closest('[data-a="esporta-tutto"]');
    if (x) return scaricaTutto(x, persona.id);
    const b = e.target.closest("[data-sezione]");
    if (!b) return;
    sel.sezione = b.dataset.sezione;
    app.querySelectorAll("[data-sezione]").forEach((x) => x.setAttribute("aria-selected", x === b));
    await mostraSezione(app);
  };
  await mostraSezione(app);
}

// Full export for the admin
export async function scaricaTutto(pulsante, id) {
  await mentre(pulsante, async () => {
    try {
      await esportaPersona(id);
      avviso("File downloaded");
    } catch (err) {
      avviso(messaggioErrore(err), "errore");
    }
  });
}

async function mostraSezione(app) {
  const box = $("#sezione", app);
  box.innerHTML = '<p class="nota-grigia">Loading…</p>';
  box.onclick = box.onchange = box.onsubmit = null;
  try {
    if (sel.sezione === "kaizen") await sezioneKaizen(box);
    else if (sel.sezione === "checkin") await sezioneCheckin(box);
    else await sezioneHansei(box);
  } catch (err) {
    console.error(err);
    box.innerHTML = `<div class="riquadro-avviso" role="alert">${esc(messaggioErrore(err))}</div>`;
  }
}

const nome = () => esc(persona.nome);
const scelta = (id, etichettaTesto, opzioni, attuale) => `
  <label for="${id}">${etichettaTesto}</label>
  <select id="${id}" class="corto" data-scelta>
    ${opzioni.map((m) => `<option value="${aData(m.v)}" ${aData(m.v) === aData(attuale) ? "selected" : ""}>${esc(m.t)}</option>`).join("")}
  </select>`;
const daChiave = (s) => ({ anno: Number(s.slice(0, 4)), mese: Number(s.slice(5, 7)) });

// ---------------------------------------------------------------------
// Kaizen 90
// ---------------------------------------------------------------------
async function sezioneKaizen(box) {
  const scrivibili = cicliScrivibili();
  const ultimo = scrivibili[scrivibili.length - 1];
  const cicli = cicliFinoA(ultimo);
  if (!sel.ciclo) sel.ciclo = cicloKaizen(oggiGanbaru());

  const { data: obiettivi, error } = await sb.from("goals").select("*")
    .eq("person_id", persona.id).eq("ciclo", aData(sel.ciclo)).order("creato_il");
  if (error) throw error;

  const daRivedere = obiettivi.filter((g) => g.stato === "da_rivedere");
  const manca = ["personal", "business"].filter((c) => !obiettivi.some((g) => g.categoria === c));

  box.innerHTML = `
    ${scelta("s-ciclo", "Cycle", cicli.map((c) => ({ v: c, t: etichettaCiclo(c) })), sel.ciclo)}
    ${daRivedere.length ? `
      <div class="riquadro-info riga">
        <span>${daRivedere.length === 1 ? "1 goal to review" : `${daRivedere.length} goals to review`}. Review them together at the kick-off.</span>
        ${daRivedere.length > 1 ? '<button type="button" class="pulsante piccolo giallo" data-a="approva-tutti">Approve all</button>' : ""}
      </div>` : ""}
    ${obiettivi.length && manca.length ? `<div class="riquadro-avviso">At least one ${manca.join(" and ")} goal is missing.</div>` : ""}
    ${obiettivi.length ? obiettivi.map(schedaObiettivo).join("")
      : `<p class="vuoto">${nome()} has no goals in this cycle yet.</p>`}
    ${obiettivi.length < MAX ? `<p><button type="button" class="pulsante" data-a="nuovo">+ Add a goal</button></p>` : ""}`;

  const ricarica = () => sezioneKaizen(box);
  box.onchange = async (e) => {
    if (e.target.matches("[data-scelta]")) {
      sel.ciclo = daChiave(e.target.value);
      return ricarica();
    }
    if (e.target.matches("[data-avanzamento]")) {
      const { error } = await sb.from("goals").update({ avanzamento: e.target.value || null }).eq("id", e.target.dataset.avanzamento);
      if (error) return avviso(messaggioErrore(error), "errore");
      avviso("Status updated");
      return ricarica();
    }
  };
  box.onclick = async (e) => {
    const b = e.target.closest("[data-a]");
    if (!b) return;
    const g = obiettivi.find((x) => x.id === b.dataset.id);
    const aggiorna = async (dati, messaggio, filtro = (q) => q.eq("id", g.id)) => {
      await mentre(b, async () => {
        const { error } = await filtro(sb.from("goals").update(dati));
        if (error) return avviso(messaggioErrore(error), "errore");
        await ricarica();
        avviso(messaggio);
      });
    };
    switch (b.dataset.a) {
      case "approva":
        return aggiorna({ stato: "approvato", nota_manager: "" }, "Goal approved");
      case "approva-tutti":
        return aggiorna({ stato: "approvato", nota_manager: "" }, "Goals approved",
          (q) => q.eq("person_id", persona.id).eq("ciclo", aData(sel.ciclo)).eq("stato", "da_rivedere"));
      case "rimanda":
        return rimanda(g, ricarica);
      case "esito":
        return chiudiConEsito(g, ricarica);
      case "elimina":
        if (!confirm("Delete this goal?")) return;
        return mentre(b, async () => {
          const { error } = await sb.from("goals").delete().eq("id", g.id);
          if (error) return avviso(messaggioErrore(error), "errore");
          avviso("Goal deleted");
          await ricarica();
        });
      case "modifica":
      case "meta-ciclo":
        return moduloObiettivo(g, {
          titolo: b.dataset.a === "meta-ciclo" ? "Mid-cycle change" : "Edit goal",
          avvertenza: b.dataset.a === "meta-ciclo"
            ? "An approved goal can be changed only once in the cycle. The change stays on record."
            : "",
          salva: async (dati) => {
            const { error } = await sb.from("goals").update(dati).eq("id", g.id);
            if (!error) await ricarica();
            return error;
          },
        });
      case "nuovo":
        return moduloObiettivo({ categoria: obiettivi.some((x) => x.categoria === "business") ? "personal" : "business", test: [] }, {
          titolo: "New goal",
          salva: async (dati) => {
            const { error } = await sb.from("goals").insert({ ...dati, person_id: persona.id, ciclo: aData(sel.ciclo), stato: "da_rivedere" });
            if (!error) await ricarica();
            return error;
          },
        });
    }
  };
}

function schedaObiettivo(g) {
  const aperto = g.stato !== "approvato";
  let azioni = "";
  if (aperto) {
    azioni = `
      <button type="button" class="pulsante piccolo giallo" data-a="approva" data-id="${g.id}">Approve</button>
      ${g.stato === "da_rivedere" ? `<button type="button" class="pulsante piccolo" data-a="rimanda" data-id="${g.id}">Send back with a note</button>` : ""}
      <button type="button" class="pulsante piccolo" data-a="modifica" data-id="${g.id}">Edit</button>
      <button type="button" class="pulsante piccolo pericolo" data-a="elimina" data-id="${g.id}">Delete</button>`;
  } else if (!g.esito) {
    azioni = `
      <div class="larga-riga">
        <label for="av-${g.id}" class="piccola">Where it stands</label>
        <select id="av-${g.id}" class="corto" data-avanzamento="${g.id}">
          <option value="">Approved, to update</option>
          ${Object.entries(AVANZAMENTO).map(([k, t]) => `<option value="${k}" ${g.avanzamento === k ? "selected" : ""}>${t}</option>`).join("")}
        </select>
      </div>
      <button type="button" class="pulsante piccolo giallo" data-a="esito" data-id="${g.id}">Close with outcome</button>
      ${g.modificato_meta_ciclo ? "" : `<button type="button" class="pulsante piccolo" data-a="meta-ciclo" data-id="${g.id}">Mid-cycle change</button>`}`;
  } else {
    azioni = `<button type="button" class="pulsante piccolo" data-a="esito" data-id="${g.id}">Change outcome</button>`;
  }
  return `
    <article class="scheda">
      <div class="riga">${etichettaCategoria(g.categoria)}${etichettaStato(g)}</div>
      <h2 class="titolo-obiettivo">${esc(g.obiettivo || "Untitled goal")}</h2>
      <p class="nota-grigia">${g.indicatore ? esc(g.indicatore) + " · " : ""}by ${esc(dataBreve(g.scadenza))}</p>
      ${g.nota_esito ? `<p class="a-capo">${esc(g.nota_esito)}</p>` : ""}
      ${g.nota_manager && aperto ? `<p class="nota-grigia">Your note: ${esc(g.nota_manager)}</p>` : ""}
      <details><summary>The full card</summary>${dettaglioObiettivo(g)}</details>
      <div class="riga azioni">${azioni}</div>
    </article>`;
}

function rimanda(g, ricarica) {
  const box = finestra(`
    <h2>Send back to draft</h2>
    <p>${nome()} will see your note and can edit the goal.</p>
    <form id="form-rimanda" novalidate>
      <label for="r-nota">What to change</label>
      <textarea id="r-nota" name="nota" rows="3" maxlength="1000" placeholder="E.g. write a behaviour we can see: what you do, how often, by when?"></textarea>
      <div class="riga fine">
        <button type="button" class="pulsante vuoto" data-chiudi>Cancel</button>
        <button type="submit" class="pulsante giallo">Send back</button>
      </div>
    </form>`);
  const form = $("#form-rimanda", box);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    await mentre(form.querySelector('[type="submit"]'), async () => {
      const { error } = await sb.from("goals").update({ stato: "bozza", nota_manager: form.nota.value.trim() }).eq("id", g.id);
      if (error) return avviso(messaggioErrore(error), "errore");
      chiudiFinestra();
      await ricarica();
      avviso("Sent back to draft");
    });
  });
}

function chiudiConEsito(g, ricarica) {
  const box = finestra(`
    <h2>Goal outcome</h2>
    <p class="nota-grigia">${esc(g.obiettivo)}</p>
    <form id="form-esito" novalidate>
      <fieldset class="test">
        <legend>How did it go?</legend>
        ${Object.entries(ESITO).map(([k, t]) => `<label class="spunta"><input type="radio" name="esito" value="${k}" ${g.esito === k ? "checked" : ""}>${t}</label>`).join("")}
      </fieldset>
      <label for="e-nota">Outcome note</label>
      <textarea id="e-nota" name="nota" rows="3" maxlength="1000" placeholder="What worked, what to bring into the next cycle">${esc(g.nota_esito || "")}</textarea>
      <p id="e-errore" class="errore" role="alert" hidden></p>
      <div class="riga fine">
        <button type="button" class="pulsante vuoto" data-chiudi>Cancel</button>
        <button type="submit" class="pulsante giallo">Save the outcome</button>
      </div>
    </form>`);
  const form = $("#form-esito", box);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const esito = new FormData(form).get("esito");
    if (!esito) {
      $("#e-errore", box).textContent = "Choose an outcome.";
      $("#e-errore", box).hidden = false;
      return;
    }
    await mentre(form.querySelector('[type="submit"]'), async () => {
      const { error } = await sb.from("goals").update({ esito, nota_esito: form.nota.value.trim() }).eq("id", g.id);
      if (error) return avviso(messaggioErrore(error), "errore");
      chiudiFinestra();
      await ricarica();
      avviso("Outcome saved");
    });
  });
}

// ---------------------------------------------------------------------
// Check-in
// ---------------------------------------------------------------------
async function sezioneCheckin(box) {
  const oggi = oggiGanbaru();
  const mesi = checkinFinoA(prossimoCheckin(oggi));
  if (!sel.mese) sel.mese = mesi[0];
  const chiave = aData(sel.mese);

  const ciclo = cicloKaizen(sel.mese);
  const [p, c, g, pr, nn] = await Promise.all([
    sb.from("checkin_preparazioni").select("*").eq("person_id", persona.id).eq("mese", chiave).maybeSingle(),
    sb.from("checkins").select("*").eq("person_id", persona.id).eq("mese", chiave).maybeSingle(),
    sb.from("goals").select("id, obiettivo, avanzamento, esito").eq("person_id", persona.id)
      .eq("ciclo", aData(ciclo)).eq("stato", "approvato").order("creato_il"),
    sb.from("checkins").select("mese, stati_obiettivi").eq("person_id", persona.id).gte("mese", aData(ciclo)).lt("mese", chiave),
    sb.from("numeri_negozio").select("*").eq("negozio_id", persona.negozio_id).eq("mese", chiave).maybeSingle(),
  ]);
  for (const r of [p, c, g, pr]) if (r.error) throw r.error;
  const negozio = nn.error ? null : nn.data || {};
  const prep = p.data;
  const ck = c.data || {};
  const nuovo = !c.data;
  const obiettivi = g.data;
  const val = (n) => (n == null ? "" : String(n));
  const statoDi = (o) => ck.stati_obiettivi?.[o.id] || (nuovo ? prep?.stati_obiettivi?.[o.id] : "") || o.avanzamento || "";

  box.innerHTML = `
    ${scelta("s-mese", "Month", mesi.map((m) => ({ v: m, t: etichettaMese(m) })), sel.mese)}
    <div class="affianca">
      <article class="scheda persona-scrive">
        <h2>${nome()}'s preparation</h2>
        ${prep ? preparazione(prep, obiettivi) : `<p class="nota-grigia">${nome()} has not sent it yet.</p>`}
      </article>
      <form id="form-mio-checkin" class="scheda" novalidate>
        <h2>The check-in</h2>
        <label for="m-ascolto">Listening checklist (average)</label>
        <input id="m-ascolto" class="corto" name="ascolto_media" inputmode="decimal" placeholder="e.g. 4.2" value="${esc(val(ck.ascolto_media))}">
        <label for="m-attitude">Behaviours and values</label>
        <textarea id="m-attitude" name="attitude" rows="3" placeholder="What you saw on the floor: behaviours, values and job description, with an example">${esc(ck.attitude || "")}</textarea>
        <h3>${esc(etichettaCiclo(cicloKaizen(sel.mese)))}</h3>
        ${obiettivi.length ? obiettivi.map((o) => `
          <label for="ms-${o.id}">${esc(o.obiettivo)}</label>
          <select id="ms-${o.id}" name="stato-${o.id}" ${o.esito ? "disabled" : ""}>
            <option value="">Where does it stand?</option>
            ${Object.entries(AVANZAMENTO).map(([k, t]) => `<option value="${k}" ${statoDi(o) === k ? "selected" : ""}>${t}</option>`).join("")}
          </select>
          ${andamento(o, pr.data)}`).join("") : '<p class="nota-grigia">No approved goals in this cycle.</p>'}
        <label for="m-note">Notes</label>
        <textarea id="m-note" name="note" rows="3" placeholder="Strengths and areas of opportunity of the month">${esc(ck.note || "")}</textarea>
        <label for="m-passi">Next steps</label>
        <textarea id="m-passi" name="prossimi_passi" rows="3" placeholder="What the person does, by when, with what support">${esc(ck.prossimi_passi || "")}</textarea>
        ${negozio ? `
          <details class="verifica">
            <summary>Check: the store's numbers in ${esc(etichettaMese(sel.mese))}</summary>
            <p class="nota-grigia">KPIs belong to the store, not to the person: they tell us whether the behaviours are working.
              They apply to the whole ${esc(nomeNegozio(persona.negozio_id))}: if you change them here, they change for everyone. Optional.</p>
            <div class="griglia tre">
              <div><label for="m-budget">Store budget (%)</label>
                <input id="m-budget" name="budget_pct" inputmode="decimal" placeholder="e.g. 102" value="${esc(val(negozio.budget_pct))}"></div>
              <div><label for="m-upt">Store UPT</label>
                <input id="m-upt" name="upt" inputmode="decimal" placeholder="e.g. 1.32" value="${esc(val(negozio.upt))}"></div>
              <div><label for="m-atv">Store ATV (€)</label>
                <input id="m-atv" name="atv" inputmode="decimal" placeholder="e.g. 225" value="${esc(val(negozio.atv))}"></div>
            </div>
          </details>` : ""}
        <fieldset class="test">
          <legend>Status</legend>
          <label class="spunta"><input type="checkbox" name="fatto" ${ck.fatto ? "checked" : ""}>Check-in done${ck.data ? ` on ${esc(dataBreve(ck.data))}` : ""}</label>
          <label class="spunta"><input type="checkbox" name="condiviso" ${ck.condiviso ? "checked" : ""}>Share with ${nome()}</label>
        </fieldset>
        <p class="nota-grigia">${nome()} sees the check-in only once you share it. Once it is done, the preparation can no longer be changed.</p>
        <p id="m-errore" class="errore" role="alert" hidden></p>
        <button type="submit" class="pulsante giallo largo">Save the check-in</button>
      </form>
    </div>`;

  box.onchange = (e) => {
    if (e.target.matches("[data-scelta]")) {
      sel.mese = daChiave(e.target.value);
      sezioneCheckin(box);
    }
    if (e.target.name === "condiviso" && e.target.checked) box.querySelector('[name="fatto"]').checked = true;
  };

  const form = $("#form-mio-checkin", box);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errore = $("#m-errore", box);
    errore.hidden = true;
    const f = new FormData(form);
    const ascolto = leggiNumero(f.get("ascolto_media"));
    const numeri = negozio ? {
      budget_pct: leggiNumero(f.get("budget_pct")), upt: leggiNumero(f.get("upt")), atv: leggiNumero(f.get("atv")),
    } : {};
    if ([ascolto, ...Object.values(numeri)].some((n) => Number.isNaN(n) || (n != null && n < 0))) {
      errore.textContent = "Use digits only in the numbers (e.g. 4.2).";
      errore.hidden = false;
      return;
    }
    if (ascolto != null && ascolto > 99) {
      errore.textContent = "The listening checklist average must be a small number, e.g. 4.2.";
      errore.hidden = false;
      return;
    }
    if ((numeri.budget_pct ?? 0) > 999 || (numeri.upt ?? 0) > 99 || (numeri.atv ?? 0) > 99999) {
      errore.textContent = "Check the store's numbers: one is too large.";
      errore.hidden = false;
      return;
    }
    const cambiaNegozio = negozio && ["budget_pct", "upt", "atv"]
      .some((k) => (numeri[k] ?? null) !== (negozio[k] == null ? null : Number(negozio[k])));
    const stati = {};
    for (const o of obiettivi) if (!o.esito && f.get("stato-" + o.id)) stati[o.id] = f.get("stato-" + o.id);
    const condiviso = f.get("condiviso") === "on";
    const fatto = condiviso || f.get("fatto") === "on";
    const riga = {
      person_id: persona.id,
      mese: chiave,
      ascolto_media: ascolto,
      attitude: f.get("attitude").trim(),
      note: f.get("note").trim(),
      prossimi_passi: f.get("prossimi_passi").trim(),
      stati_obiettivi: stati,
      fatto,
      condiviso,
      data: fatto ? ck.data || oggiData() : ck.data || null,
    };
    await mentre(form.querySelector('[type="submit"]'), async () => {
      const { error } = await sb.from("checkins").upsert(riga, { onConflict: "person_id,mese" });
      if (error) {
        errore.textContent = messaggioErrore(error);
        errore.hidden = false;
        return;
      }
      if (cambiaNegozio) {
        const { error: e2 } = await sb.from("numeri_negozio")
          .upsert({ negozio_id: persona.negozio_id, mese: chiave, ...numeri }, { onConflict: "negozio_id,mese" });
        if (e2) avviso("Check-in saved, but not the store's numbers: " + messaggioErrore(e2), "errore");
      }
      const cambiati = obiettivi.filter((o) => stati[o.id] && stati[o.id] !== o.avanzamento);
      const esiti = await Promise.all(cambiati.map((o) => sb.from("goals").update({ avanzamento: stati[o.id] }).eq("id", o.id)));
      if (esiti.some((r) => r.error)) avviso("Check-in saved, but a goal status did not update", "errore");
      else avviso(condiviso ? `Check-in saved and shared with ${persona.nome}` : "Check-in saved");
      await sezioneCheckin(box);
    });
  });
}

function preparazione(p, obiettivi) {
  const stati = Object.entries(p.stati_obiettivi || {})
    .map(([id, s]) => [obiettivi.find((o) => o.id === id), s]).filter(([o]) => o);
  return `
    ${p.visione ? `<h3>Their view of the month</h3><p class="a-capo">${esc(p.visione)}</p>` : ""}
    ${p.attitude ? `<h3>Behaviours and values</h3><p class="a-capo">${esc(p.attitude)}</p>` : ""}
    ${stati.length ? `<h3>Kaizen 90</h3><ul class="semplice">${stati.map(([o, s]) => `<li>${esc(o.obiettivo)}: <b>${esc(AVANZAMENTO[s] || s)}</b></li>`).join("")}</ul>` : ""}
    ${p.bisogno ? `<h3>What they need</h3><p class="a-capo">${esc(p.bisogno)}</p>` : ""}`;
}

// ---------------------------------------------------------------------
// Hansei Review
// ---------------------------------------------------------------------
async function sezioneHansei(box) {
  const periodi = hanseiFinoA(prossimaHansei(oggiGanbaru()));
  if (!sel.periodo) sel.periodo = periodi[0];
  const chiave = aData(sel.periodo);
  const [c1, c2] = cicliDellaHansei(sel.periodo);

  const [a, h, g, c] = await Promise.all([
    sb.from("hansei_autovalutazioni").select("*").eq("person_id", persona.id).eq("periodo", chiave).maybeSingle(),
    sb.from("hansei").select("*").eq("person_id", persona.id).eq("periodo", chiave).maybeSingle(),
    sb.from("goals").select("ciclo, obiettivo, stato, esito").eq("person_id", persona.id).in("ciclo", [aData(c1), aData(c2)]).order("creato_il"),
    sb.from("checkins").select("mese, ascolto_media").eq("person_id", persona.id)
      .gte("mese", aData(sposta(sel.periodo, -5))).lte("mese", chiave),
  ]);
  for (const r of [a, h, g, c]) if (r.error) throw r.error;
  const auto = a.data;
  const hr = h.data || {};
  const voti = hr.voti || {};
  const ascolto = c.data.map((x) => x.ascolto_media).filter((n) => n != null).map(Number);
  const mediaAscolto = ascolto.length ? ascolto.reduce((s, n) => s + n, 0) / ascolto.length : null;
  const opp = [0, 1, 2].map((i) => hr.opportunita?.[i] || {});

  const bilancioCiclo = (ciclo) => {
    const gs = g.data.filter((x) => x.ciclo === aData(ciclo) && x.stato === "approvato");
    if (!gs.length) return `<li><b>${esc(etichettaCiclo(ciclo))}</b>: no approved goals</li>`;
    const conta = (k) => gs.filter((x) => x.esito === k).length;
    const senza = gs.filter((x) => !x.esito).length;
    return `<li><b>${esc(etichettaCiclo(ciclo))}</b>: ${gs.length} goals · ${conta("raggiunto")} achieved, ${conta("parziale")} partly,
      ${conta("non_raggiunto")} not achieved${senza ? ` · ${senza} without outcome` : ""}</li>`;
  };

  const voce = (gruppo, x) => {
    const lei = gruppo === "jd" ? auto?.voti?.job_description : auto?.voti?.[gruppo]?.[x.k];
    const mio = gruppo === "jd" ? voti.job_description : voti[gruppo]?.[x.k];
    const nomeCampo = gruppo === "jd" ? "jd" : `${gruppo}.${x.k}`;
    return `
      <div class="voce">
        <h3>${esc(x.t)}</h3>
        <p class="nota-grigia">${esc(x.f)}</p>
        ${auto?.inviata && (gruppo !== "jd" || lei) ? `<p class="sua-voce">${nome()}: ${lei?.v ? `<b>${lei.v}</b> · ${esc(SCALA[lei.v - 1][0])}` : "–"}${lei?.es ? ` · «${esc(lei.es)}»` : ""}</p>` : ""}
        ${sceltaVoto(nomeCampo, mio?.v, x.t)}
        <label for="es-${nomeCampo}" class="piccola">A concrete example</label>
        <textarea id="es-${nomeCampo}" name="es.${nomeCampo}" rows="1" class="esempio">${esc(mio?.es || "")}</textarea>
      </div>`;
  };

  box.innerHTML = `
    ${scelta("s-periodo", "Hansei Review", periodi.map((m) => ({ v: m, t: etichettaMese(m) })), sel.periodo)}
    <div class="affianca">
      <div>
        <article class="scheda">
          <h2>The semester in review</h2>
          <ul class="semplice">${bilancioCiclo(c1)}${bilancioCiclo(c2)}</ul>
          <p>Listening checklist: <b>${mediaAscolto != null ? "average " + numero(mediaAscolto) : "–"}</b>
            <span class="nota-grigia">(${ascolto.length} check-in${ascolto.length === 1 ? "" : "s"} from ${esc(meseBreve(sposta(sel.periodo, -5)))} to ${esc(meseBreve(sel.periodo))})</span></p>
        </article>
        <article class="scheda persona-scrive">
          <h2>${nome()}'s self-assessment</h2>
          ${auto?.inviata ? `
            ${mediaVoti(auto.voti) != null ? `<p class="grande">Average ${numero(mediaVoti(auto.voti))}</p>` : ""}
            <p class="nota-grigia">Their scores are next to yours, item by item.</p>
            ${auto.orgoglio ? `<h3>Proud of</h3><p class="a-capo">${esc(auto.orgoglio)}</p>` : ""}
            ${auto.crescita ? `<h3>Wants to grow in</h3><p class="a-capo">${esc(auto.crescita)}</p>` : ""}
            ${auto.bisogno ? `<h3>Needs</h3><p class="a-capo">${esc(auto.bisogno)}</p>` : ""}`
            : `<p class="nota-grigia">${nome()} has not sent it yet. It opens the month before the review.</p>`}
        </article>
      </div>
      <form id="form-mia-hansei" class="scheda" novalidate>
        <h2>The review</h2>
        <h3 class="sezione">The five behaviours</h3>
        ${COMPORTAMENTI.map((x) => voce("comportamenti", x)).join("")}
        <h3 class="sezione">The six values</h3>
        ${VALORI.map((x) => voce("valori", x)).join("")}
        <h3 class="sezione">The role</h3>
        ${voce("jd", JD)}
        <label for="h-bilancio">Kaizen 90 summary: which behaviours made them possible</label>
        <textarea id="h-bilancio" name="bilancio" rows="3">${esc(hr.bilancio || "")}</textarea>
        <h3 class="sezione">Development</h3>
        <label for="h-forza1">Strength 1</label>
        <input id="h-forza1" name="forza_1" value="${esc(hr.forza_1 || "")}">
        <label for="h-forza2">Strength 2</label>
        <input id="h-forza2" name="forza_2" value="${esc(hr.forza_2 || "")}">
        ${opp.map((o, i) => `
          <fieldset class="test">
            <legend>Area of opportunity ${i + 1}${i ? " (if needed)" : ""}</legend>
            <label for="o-area-${i}">Area</label><input id="o-area-${i}" name="area-${i}" value="${esc(o.area || "")}">
            <label for="o-azione-${i}">Action</label><input id="o-azione-${i}" name="azione-${i}" value="${esc(o.azione || "")}">
            <label for="o-supporto-${i}">Line manager support</label><input id="o-supporto-${i}" name="supporto-${i}" value="${esc(o.supporto || "")}">
          </fieldset>`).join("")}
        <label for="h-direzione">Growth direction</label>
        <textarea id="h-direzione" name="direzione" rows="3">${esc(hr.direzione || "")}</textarea>
        <label for="h-spunti">Ideas for the next Kaizen 90</label>
        <textarea id="h-spunti" name="spunti" rows="3">${esc(hr.spunti || "")}</textarea>
        <fieldset class="test">
          <legend>Status</legend>
          <label class="spunta"><input type="checkbox" name="fatta" ${hr.fatta ? "checked" : ""}>Review done${hr.data ? ` on ${esc(dataBreve(hr.data))}` : ""}</label>
          <label class="spunta"><input type="checkbox" name="condivisa" ${hr.condivisa ? "checked" : ""}>Share with ${nome()}</label>
        </fieldset>
        <p class="nota-grigia">${nome()} sees scores and notes only once you share them. Once the review is done, the self-assessment can no longer be changed.</p>
        <p id="h-errore" class="errore" role="alert" hidden></p>
        <button type="submit" class="pulsante giallo largo">Save the review</button>
      </form>
    </div>`;

  const form = $("#form-mia-hansei", box);
  attivaVoti(form);
  box.onchange = (e) => {
    if (e.target.matches("[data-scelta]")) {
      sel.periodo = daChiave(e.target.value);
      sezioneHansei(box);
    }
    if (e.target.name === "condivisa" && e.target.checked) box.querySelector('[name="fatta"]').checked = true;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errore = $("#h-errore", box);
    errore.hidden = true;
    const f = new FormData(form);
    const nuoviVoti = { comportamenti: {}, valori: {} };
    let mancanti = 0;
    const leggi = (campo) => {
      const v = Number(f.get(campo)) || null;
      const es = (f.get("es." + campo) || "").trim();
      if (!v) mancanti++;
      return v || es ? { v, es } : null;
    };
    for (const [gruppo, elenco] of [["comportamenti", COMPORTAMENTI], ["valori", VALORI]]) {
      for (const x of elenco) {
        const r = leggi(`${gruppo}.${x.k}`);
        if (r) nuoviVoti[gruppo][x.k] = r;
      }
    }
    const jd = leggi("jd");
    if (jd) nuoviVoti.job_description = jd;
    const condivisa = f.get("condivisa") === "on";
    const fatta = condivisa || f.get("fatta") === "on";
    if (fatta && mancanti) {
      errore.textContent = `Before marking the review as done, score everything: ${mancanti === 1 ? "1 score is" : `${mancanti} scores are`} missing.`;
      errore.hidden = false;
      return;
    }
    const riga = {
      person_id: persona.id,
      periodo: chiave,
      voti: nuoviVoti,
      bilancio: f.get("bilancio").trim(),
      forza_1: f.get("forza_1").trim(),
      forza_2: f.get("forza_2").trim(),
      opportunita: [0, 1, 2].map((i) => ({
        area: f.get("area-" + i).trim(), azione: f.get("azione-" + i).trim(), supporto: f.get("supporto-" + i).trim(),
      })).filter((o) => o.area || o.azione || o.supporto),
      direzione: f.get("direzione").trim(),
      spunti: f.get("spunti").trim(),
      fatta,
      condivisa,
      data: fatta ? hr.data || oggiData() : hr.data || null,
    };
    await mentre(form.querySelector('[type="submit"]'), async () => {
      const { error } = await sb.from("hansei").upsert(riga, { onConflict: "person_id,periodo" });
      if (error) {
        errore.textContent = messaggioErrore(error);
        errore.hidden = false;
        return;
      }
      avviso(condivisa ? `Review saved and shared with ${persona.nome}` : "Review saved");
      await sezioneHansei(box);
    });
  });
}
