// Autovalutazione Hansei: la persona si dà un voto da 1 a 5 su comportamenti, valori e ruolo,
// con un esempio, e risponde a tre domande. Si apre il mese prima della review
// e si può correggere finché la review non è fatta.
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
        <p class="riga"><a href="#/">← Il mio Ganbaru</a><span class="spazio"></span><a href="#/guida/hansei">Come funziona?</a></p>
        <h1>Hansei Review</h1>
        <p>La prossima Hansei Review è a <b>${esc(etichettaMese(periodo))}</b>.
          L'autovalutazione si apre a ${esc(etichettaMese(sposta(periodo, -1)))}.</p>
      </section>`;
    return;
  }

  const id = stato.profilo.id;
  const { data, error } = await sb.from("hansei_autovalutazioni").select("*")
    .eq("person_id", id).eq("periodo", aData(periodo)).maybeSingle();
  if (error) throw error;
  const auto = data || {};
  const voti = auto.voti || {};

  // "ruolo" è il voto sulla job description: si salva in voti.job_description
  const dato = (gruppo, x) => (gruppo === "ruolo" ? voti.job_description : voti[gruppo]?.[x.k]);
  const blocco = (gruppo, elenco) => elenco.map((x) => `
    <div class="voce">
      <h3>${esc(x.t)}</h3>
      <p class="nota-grigia">${esc(x.f)}</p>
      ${sceltaVoto(`${gruppo}.${x.k}`, dato(gruppo, x)?.v, x.t)}
      <label for="es-${gruppo}-${x.k}" class="piccola">Un esempio concreto</label>
      <input id="es-${gruppo}-${x.k}" name="es.${gruppo}.${x.k}" value="${esc(dato(gruppo, x)?.es || "")}">
    </div>`).join("");

  app.innerHTML = `
    <section class="stretto">
      <p class="riga"><a href="#/">← Il mio Ganbaru</a><span class="spazio"></span><a href="#/guida/hansei">Come funziona?</a></p>
      <p class="occhiello">Hansei Review · ${esc(etichettaMese(periodo))}</p>
      <h1>La mia autovalutazione</h1>
      <p>Parli prima tu: l'autovalutazione è il punto di partenza della review.
        Il 3 vuol dire «faccio bene il mio lavoro».</p>
      ${auto.inviata ? '<div class="riquadro-info">Inviata al manager. Puoi ancora correggerla finché la review non è fatta.</div>' : ""}
      <form id="form-hansei" novalidate>
        <h2 class="sezione">I cinque comportamenti</h2>
        ${blocco("comportamenti", COMPORTAMENTI)}
        <h2 class="sezione">I sei valori</h2>
        ${blocco("valori", VALORI)}
        <h2 class="sezione">Il mio ruolo</h2>
        ${blocco("ruolo", [JD_MIA])}
        <h2 class="sezione">Tre domande</h2>
        <label for="h-orgoglio">Di cosa sono orgoglioso</label>
        <textarea id="h-orgoglio" name="orgoglio" rows="3">${esc(auto.orgoglio || "")}</textarea>
        <label for="h-crescita">Dove voglio crescere</label>
        <textarea id="h-crescita" name="crescita" rows="3">${esc(auto.crescita || "")}</textarea>
        <label for="h-bisogno">Cosa mi serve</label>
        <textarea id="h-bisogno" name="bisogno" rows="3">${esc(auto.bisogno || "")}</textarea>
        <p id="h-errore" class="errore" role="alert" hidden></p>
        <div class="riga fine">
          <button type="submit" class="pulsante" name="azione" value="salva">Salva</button>
          <button type="submit" class="pulsante giallo" name="azione" value="invia">${auto.inviata ? "Salva e invia di nuovo" : "Invia al manager"}</button>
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
      errore.textContent = `Prima di inviare dai un voto a tutto: ne ${mancanti === 1 ? "manca 1" : `mancano ${mancanti}`}.`;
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
          ? "La review è già fatta: l'autovalutazione non si può più cambiare."
          : messaggioErrore(error);
        errore.hidden = false;
        return;
      }
      avviso(invia ? "Inviata al manager" : "Salvata");
      if (invia) location.hash = "#/";
      else auto.inviata = riga.inviata;
    });
  });
}
