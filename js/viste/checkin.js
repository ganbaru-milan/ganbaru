// Prepara il check-in del mese: la persona scrive la sua visione, i comportamenti e i valori
// che ha messo in pratica e a che punto sono i suoi obiettivi, poi la invia al manager.
// Si può correggere finché il check-in non è fatto. Niente numeri personali: i KPI sono del negozio.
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
        <p class="riga"><a href="#/">← Il mio Ganbaru</a><span class="spazio"></span><a href="#/guida/checkin">Come funziona?</a></p>
        <h1>Check-in</h1>
        <p>Il prossimo check-in è a <b>${esc(etichettaMese(mese))}</b>. Potrai prepararlo da ${esc(etichettaMese(sposta(mese, -1)))}.</p>
      </section>`;
    return;
  }

  const id = stato.profilo.id;
  const ciclo = cicloKaizen(mese);
  const [p, g, c] = await Promise.all([
    sb.from("checkin_preparazioni").select("*").eq("person_id", id).eq("mese", aData(mese)).maybeSingle(),
    sb.from("goals").select("id, obiettivo, categoria, stato, avanzamento").eq("person_id", id)
      .eq("ciclo", aData(ciclo)).eq("stato", "approvato").order("creato_il"),
    // i check-in condivisi dello stesso ciclo, per l'andamento
    sb.from("checkins").select("mese, stati_obiettivi").eq("person_id", id)
      .gte("mese", aData(ciclo)).lt("mese", aData(mese)),
  ]);
  for (const r of [p, g, c]) if (r.error) throw r.error;
  const precedenti = c.data;
  const prep = p.data || {};
  const obiettivi = g.data;
  // Se non l'ha ancora preparato, lo stato parte dall'ultimo check-in
  const stati = p.data ? prep.stati_obiettivi || {} : Object.fromEntries(g.data.filter((o) => o.avanzamento).map((o) => [o.id, o.avanzamento]));

  app.innerHTML = `
    <section class="stretto">
      <p class="riga"><a href="#/">← Il mio Ganbaru</a><span class="spazio"></span><a href="#/guida/checkin">Come funziona?</a></p>
      <p class="occhiello">Check-in · ${esc(etichettaMese(mese))}</p>
      <h1>Prepara il check-in</h1>
      <p>Parli prima tu: il check-in parte dalla tua visione del mese.</p>
      ${prep.inviata ? '<div class="riquadro-info">Inviato al manager. Puoi ancora correggerlo finché il check-in non è fatto.</div>' : ""}
      <form id="form-checkin" novalidate>
        <label for="c-visione">La mia visione del mese</label>
        <textarea id="c-visione" name="visione" rows="4" placeholder="Com'è andato il mese per te: cosa ha funzionato, cosa vuoi cambiare">${esc(prep.visione || "")}</textarea>

        <label for="c-attitude">Comportamenti e valori</label>
        <p class="nota-grigia">Pensa ai cinque comportamenti, ai sei valori e al tuo ruolo.</p>
        <textarea id="c-attitude" name="attitude" rows="3" placeholder="Un comportamento o un valore che hai messo in pratica questo mese, con un esempio">${esc(prep.attitude || "")}</textarea>

        <h2 class="sezione">Kaizen 90</h2>
        ${obiettivi.length ? obiettivi.map((o) => `
          <label for="s-${o.id}">${esc(o.obiettivo)}</label>
          <select id="s-${o.id}" name="stato-${o.id}">
            <option value="">A che punto sei?</option>
            ${Object.entries(AVANZAMENTO).map(([k, t]) => `<option value="${k}" ${stati[o.id] === k ? "selected" : ""}>${t}</option>`).join("")}
          </select>
          ${andamento(o, precedenti)}`).join("")
          : '<p class="nota-grigia">Nessun obiettivo approvato in questo ciclo.</p>'}

        <label for="c-bisogno">Di cosa ho bisogno</label>
        <textarea id="c-bisogno" name="bisogno" rows="3" placeholder="Supporto, tempo, formazione…">${esc(prep.bisogno || "")}</textarea>

        <p id="c-errore" class="errore" role="alert" hidden></p>
        <div class="riga fine">
          <button type="submit" class="pulsante" name="azione" value="salva">Salva</button>
          <button type="submit" class="pulsante giallo" name="azione" value="invia">${prep.inviata ? "Salva e invia di nuovo" : "Invia al manager"}</button>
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
          ? "Il check-in di questo mese è già fatto: la preparazione non si può più cambiare."
          : messaggioErrore(error);
        errore.hidden = false;
        return;
      }
      avviso(invia ? "Inviato al manager" : "Salvato");
      if (invia) location.hash = "#/";
      else prep.inviata = riga.inviata;
    });
  });
}
