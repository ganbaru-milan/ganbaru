// Hansei self-assessment: the team member scores behaviours, values and role from 1 to 5,
// with an example, and answers three questions.
import { sb, messaggioErrore } from "../supabase.js";
import { $, esc, avviso, mentre } from "../ui.js";
import { etichettaMese, prossimaHansei, oggiGanbaru, preparabile, aData, sposta } from "../date.js";
import { COMPORTAMENTI, VALORI, JD_MIA } from "../contenuti.js";
import { sceltaVoto, attivaVoti } from "../componenti.js";
import { stato } from "../app.js";

export async function vistaHansei(app) {
  const periodo = prossimaHansei(oggiGanbaru());
  if (!preparabile(periodo)) {
    app.innerHTML = `
      <section class="stretto">
        <p class="riga"><a href="#/">← My Ganbaru</a><span class="spazio"></span><a href="#/guida/hansei">How does it work?</a></p>
        <h1>Hansei Review</h1>
        <p>The next Hansei Review is in <b>${esc(etichettaMese(periodo))}</b>.
          The self-assessment opens in ${esc(etichettaMese(sposta(periodo, -1)))}.</p>
      </section>`;
    return;
  }

  const id = stato.profilo.id;
  const { data, error } = await sb.from("hansei_autovalutazioni").select("*")
    .eq("person_id", id).eq("periodo", aData(periodo)).maybeSingle();
  if (error) throw error;
  const auto = data || {};
  const voti = auto.voti || {};

  const dato = (gruppo, x) => (gruppo === "ruolo" ? voti.job_description : voti[gruppo]?.[x.k]);
  const blocco = (gruppo, elenco) => elenco.map((x) => `
    <div class="voce">
      <h3>${esc(x.t)}</h3>
      <p class="nota-grigia">${esc(x.f)}</p>
      ${sceltaVoto(`${gruppo}.${x.k}`, dato(gruppo, x)?.v, x.t)}
      <label for="es-${gruppo}-${x.k}" class="piccola">A concrete example</label>
      <textarea id="es-${gruppo}-${x.k}" name="es.${gruppo}.${x.k}" rows="1" class="esempio">${esc(dato(gruppo, x)?.es || "")}</textarea>
    </div>`).join("");

  app.innerHTML = `
    <section class="stretto">
      <p class="riga"><a href="#/">← My Ganbaru</a><span class="spazio"></span><a href="#/guida/hansei">How does it work?</a></p>
      <p class="occhiello">Hansei Review · ${esc(etichettaMese(periodo))}</p>
      <h1>My self-assessment</h1>
      <p>You speak first: the self-assessment is the starting point of the review.
        A 3 means «I do my job well».</p>
      ${auto.inviata ? '<div class="riquadro-info">Sent to your line manager. You can still edit it until the review is done.</div>' : ""}
      <form id="form-hansei" novalidate>
        <h2 class="sezione">The five behaviours</h2>
        ${blocco("comportamenti", COMPORTAMENTI)}
        <h2 class="sezione">The six values</h2>
        ${blocco("valori", VALORI)}
        <h2 class="sezione">My role</h2>
        ${blocco("ruolo", [JD_MIA])}
        <h2 class="sezione">Three questions</h2>
        <label for="h-orgoglio">What I am proud of</label>
        <textarea id="h-orgoglio" name="orgoglio" rows="3">${esc(auto.orgoglio || "")}</textarea>
        <label for="h-crescita">Where I want to grow</label>
        <textarea id="h-crescita" name="crescita" rows="3">${esc(auto.crescita || "")}</textarea>
        <label for="h-bisogno">What I need</label>
        <textarea id="h-bisogno" name="bisogno" rows="3">${esc(auto.bisogno || "")}</textarea>
        <p id="h-errore" class="errore" role="alert" hidden></p>
        <div class="riga fine">
          <button type="submit" class="pulsante" name="azione" value="salva">Save</button>
          <button type="submit" class="pulsante giallo" name="azione" value="invia">${auto.inviata ? "Save and send again" : "Send to line manager"}</button>
        </div>
      </form>
    </section>`;

  const form = $("#form-hansei", app);
  attivaVoti(form);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const pulsante = e.submitter || form.querySelector('[value="invia"]');
    const invia = pulsante.value === "invia";
    const errore = $("#h-errore", app);
    errore.hidden = true;
    const f = new FormData(form);
    const nuoviVoti = { comportamenti: {}, valori: {} };
    let mancanti = 0;
    for (const [gruppo, elenco] of [["comportamenti", COMPORTAMENTI], ["valori", VALORI], ["ruolo", [JD_MIA]]]) {
      for (const x of elenco) {
        const v = Number(f.get(`${gruppo}.${x.k}`)) || null;
        const es = (f.get(`es.${gruppo}.${x.k}`) || "").trim();
        if (!v) mancanti++;
        if (!v && !es) continue;
        if (gruppo === "ruolo") nuoviVoti.job_description = { v, es };
        else nuoviVoti[gruppo][x.k] = { v, es };
      }
    }
    if (invia && mancanti) {
      errore.textContent = `Before sending, score everything: ${mancanti === 1 ? "1 is" : `${mancanti} are`} still missing.`;
      errore.hidden = false;
      return;
    }
    const riga = {
      person_id: id,
      periodo: aData(periodo),
      voti: nuoviVoti,
      orgoglio: f.get("orgoglio").trim(),
      crescita: f.get("crescita").trim(),
      bisogno: f.get("bisogno").trim(),
      inviata: invia || !!auto.inviata,
    };
    await mentre(pulsante, async () => {
      const { error } = await sb.from("hansei_autovalutazioni").upsert(riga, { onConflict: "person_id,periodo" });
      if (error) {
        errore.textContent = /row-level security/i.test(error.message)
          ? "The review is already done: the self-assessment can no longer be changed."
          : messaggioErrore(error);
        errore.hidden = false;
        return;
      }
      avviso(invia ? "Sent to your line manager" : "Saved");
      if (invia) location.hash = "#/";
      else auto.inviata = riga.inviata;
    });
  });
}
