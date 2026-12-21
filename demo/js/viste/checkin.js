// Prepare the monthly check-in: the team member writes their view of the month, the behaviours
// and values they put into practice and where their goals stand, then sends it to the line manager.
import { sb, messaggioErrore } from "../supabase.js";
import { $, esc, avviso, mentre } from "../ui.js";
import { etichettaMese, prossimoCheckin, oggiGanbaru, preparabile, aData, cicloKaizen, sposta } from "../date.js";
import { AVANZAMENTO } from "../contenuti.js";
import { andamento } from "../componenti.js";
import { stato } from "../app.js";

export async function vistaCheckin(app) {
  const mese = prossimoCheckin(oggiGanbaru());
  if (!preparabile(mese)) {
    app.innerHTML = `
      <section class="stretto">
        <p class="riga"><a href="#/">← My Ganbaru</a><span class="spazio"></span><a href="#/guida/checkin">How does it work?</a></p>
        <h1>Check-in</h1>
        <p>The next check-in is in <b>${esc(etichettaMese(mese))}</b>. You can prepare it from ${esc(etichettaMese(sposta(mese, -1)))}.</p>
      </section>`;
    return;
  }

  const id = stato.profilo.id;
  const ciclo = cicloKaizen(mese);
  const [p, g, c] = await Promise.all([
    sb.from("checkin_preparazioni").select("*").eq("person_id", id).eq("mese", aData(mese)).maybeSingle(),
    sb.from("goals").select("id, obiettivo, categoria, stato, avanzamento").eq("person_id", id)
      .eq("ciclo", aData(ciclo)).eq("stato", "approvato").order("creato_il"),
    sb.from("checkins").select("mese, stati_obiettivi").eq("person_id", id)
      .gte("mese", aData(ciclo)).lt("mese", aData(mese)),
  ]);
  for (const r of [p, g, c]) if (r.error) throw r.error;
  const precedenti = c.data;
  const prep = p.data || {};
  const obiettivi = g.data;
  const stati = p.data ? prep.stati_obiettivi || {} : Object.fromEntries(g.data.filter((o) => o.avanzamento).map((o) => [o.id, o.avanzamento]));

  app.innerHTML = `
    <section class="stretto">
      <p class="riga"><a href="#/">← My Ganbaru</a><span class="spazio"></span><a href="#/guida/checkin">How does it work?</a></p>
      <p class="occhiello">Check-in · ${esc(etichettaMese(mese))}</p>
      <h1>Prepare the check-in</h1>
      <p>You speak first: the check-in starts from your view of the month.</p>
      ${prep.inviata ? '<div class="riquadro-info">Sent to your line manager. You can still edit it until the check-in is done.</div>' : ""}
      <form id="form-checkin" novalidate>
        <label for="c-visione">My view of the month</label>
        <textarea id="c-visione" name="visione" rows="4" placeholder="How the month went for you: what worked, what you want to change">${esc(prep.visione || "")}</textarea>

        <label for="c-attitude">Behaviours and values</label>
        <p class="nota-grigia">Think about the five behaviours, the six values and your role.</p>
        <textarea id="c-attitude" name="attitude" rows="3" placeholder="A behaviour or a value you put into practice this month, with an example">${esc(prep.attitude || "")}</textarea>

        <h2 class="sezione">Kaizen 90</h2>
        ${obiettivi.length ? obiettivi.map((o) => `
          <label for="s-${o.id}">${esc(o.obiettivo)}</label>
          <select id="s-${o.id}" name="stato-${o.id}">
            <option value="">Where are you?</option>
            ${Object.entries(AVANZAMENTO).map(([k, t]) => `<option value="${k}" ${stati[o.id] === k ? "selected" : ""}>${t}</option>`).join("")}
          </select>
          ${andamento(o, precedenti)}`).join("")
          : '<p class="nota-grigia">No approved goals in this cycle.</p>'}

        <label for="c-bisogno">What I need</label>
        <textarea id="c-bisogno" name="bisogno" rows="3" placeholder="Support, time, training…">${esc(prep.bisogno || "")}</textarea>

        <p id="c-errore" class="errore" role="alert" hidden></p>
        <div class="riga fine">
          <button type="submit" class="pulsante" name="azione" value="salva">Save</button>
          <button type="submit" class="pulsante giallo" name="azione" value="invia">${prep.inviata ? "Save and send again" : "Send to line manager"}</button>
        </div>
      </form>
    </section>`;

  const form = $("#form-checkin", app);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const pulsante = e.submitter || form.querySelector('[value="invia"]');
    const invia = pulsante.value === "invia";
    const errore = $("#c-errore", app);
    errore.hidden = true;
    const f = new FormData(form);
    const statiNuovi = {};
    for (const o of obiettivi) if (f.get("stato-" + o.id)) statiNuovi[o.id] = f.get("stato-" + o.id);
    const riga = {
      person_id: id,
      mese: aData(mese),
      visione: f.get("visione").trim(),
      attitude: f.get("attitude").trim(),
      bisogno: f.get("bisogno").trim(),
      stati_obiettivi: statiNuovi,
      inviata: invia || !!prep.inviata,
    };
    await mentre(pulsante, async () => {
      const { error } = await sb.from("checkin_preparazioni").upsert(riga, { onConflict: "person_id,mese" });
      if (error) {
        errore.textContent = /row-level security/i.test(error.message)
          ? "This month's check-in is already done: the preparation can no longer be changed."
          : messaggioErrore(error);
        errore.hidden = false;
        return;
      }
      avviso(invia ? "Sent to your line manager" : "Saved");
      if (invia) location.hash = "#/";
      else prep.inviata = riga.inviata;
    });
  });
}
