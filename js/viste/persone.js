// Persone: elenco, nuovi account, reset password, line manager.
// Per l'admin anche ruolo, negozio, senior store manager, disattivazione e cancellazione.
// Il percorso di ogni persona (obiettivi, check-in, Hansei) è nella pagina "Il mio team".
import { sb, funzione, messaggioErrore } from "../supabase.js";
import { $, esc, avviso, finestra, chiudiFinestra, mentre, nomeCompleto } from "../ui.js";
import { stato, nomeNegozio } from "../app.js";
import { scaricaTutto } from "./persona.js";

const RUOLI = { team: "Team", manager: "Manager", admin: "Admin" };

let persone = [];
let manager = [];
let filtroNegozio = "";

const io = () => stato.profilo;
const sonoAdmin = () => io().ruolo === "admin";
const vedoPiuNegozi = () => sonoAdmin() || io().vede_tutti_i_negozi;
const puoResettare = (p) => sonoAdmin() || p.ruolo === "team";

async function carica() {
  const [r1, r2] = await Promise.all([
    sb.from("profiles").select("*").neq("id", io().id).order("nome").order("cognome"),
    sb.rpc("elenco_manager"),
  ]);
  if (r1.error) throw r1.error;
  persone = r1.data || [];
  manager = r2.data || [];
}

export async function vistaPersone(app) {
  await carica();
  disegna(app);
}

function disegna(app) {
  const elenco = persone.filter((p) => !filtroNegozio || p.negozio_id === filtroNegozio);
  app.innerHTML = `
    <section>
      ${sonoAdmin() ? "" : '<p><a href="#/team">← Il mio team</a></p>'}
      <div class="riga">
        <h1>${sonoAdmin() ? "Persone" : "Account e password"}</h1>
        <span class="spazio"></span>
        <button type="button" class="pulsante giallo" data-a="nuovo">+ Nuovo account</button>
      </div>
      ${stato.negozi.length > 1 && persone.some((p) => p.negozio_id !== io().negozio_id) ? `
        <label for="filtro-negozio">Negozio</label>
        <select id="filtro-negozio" class="corto">
          <option value="">Tutti</option>
          ${stato.negozi.map((n) => `<option value="${esc(n.id)}" ${n.id === filtroNegozio ? "selected" : ""}>${esc(n.nome)}</option>`).join("")}
        </select>` : ""}
      <p class="nota-grigia">${elenco.length} ${elenco.length === 1 ? "persona" : "persone"}</p>
      <div class="elenco">
        ${elenco.length ? elenco.map(schedaPersona).join("") : '<p class="vuoto">Nessuna persona ancora. Crea il primo account.</p>'}
      </div>
    </section>`;

  $("#filtro-negozio", app)?.addEventListener("change", (e) => {
    filtroNegozio = e.target.value;
    disegna(app);
  });
  app.onclick = (e) => azione(e, app);
  app.onchange = (e) => cambio(e, app);
}

function opzioniManager(selezionato, escludi) {
  return '<option value="">Nessuno</option>' + manager
    .filter((m) => m.id !== escludi)
    .map((m) => `<option value="${m.id}" ${m.id === selezionato ? "selected" : ""}>${esc(nomeCompleto(m))}${
      m.negozio_id !== io().negozio_id || vedoPiuNegozi() ? " · " + esc(nomeNegozio(m.negozio_id)) : ""}</option>`)
    .join("");
}

function schedaPersona(p) {
  return `
    <article class="scheda persona ${p.attivo ? "" : "spenta"}">
      <div class="riga">
        <h2>${esc(nomeCompleto(p))}</h2>
        <span class="etichetta">${RUOLI[p.ruolo]}</span>
        ${p.vede_tutti_i_negozi ? '<span class="etichetta gialla">Entrambi i negozi</span>' : ""}
        ${p.attivo ? "" : '<span class="etichetta">Disattivato</span>'}
      </div>
      <p class="nota-grigia">${esc(p.username)} · ${esc(nomeNegozio(p.negozio_id))}${p.reparto ? " · " + esc(p.reparto) : ""}</p>
      ${p.ruolo === "admin" ? '<p class="nota-grigia">Account per gestire il sito, senza percorso personale.</p>' : `
      <label for="lm-${p.id}">Line manager</label>
      <select id="lm-${p.id}" data-lm="${p.id}">${opzioniManager(p.line_manager_id, p.id)}</select>`}
      <div class="riga">
        ${p.ruolo !== "admin" && p.attivo ? `<a class="pulsante piccolo" href="#/team/${p.id}">Percorso</a>` : ""}
        ${puoResettare(p) && p.attivo ? `<button type="button" class="pulsante piccolo" data-a="reset" data-id="${p.id}">Nuova password</button>` : ""}
        ${sonoAdmin() ? `<button type="button" class="pulsante piccolo" data-a="gestisci" data-id="${p.id}">${p.ruolo !== "admin" ? "Ruolo e accesso" : p.attivo ? "Disattiva" : "Riattiva"}</button>` : ""}
        ${sonoAdmin() ? `<button type="button" class="pulsante piccolo pericolo" data-a="cancella" data-id="${p.id}">Cancella dati</button>` : ""}
      </div>
    </article>`;
}

async function cambio(e, app) {
  const id = e.target.dataset.lm;
  if (!id) return;
  const { error } = await sb.from("profiles").update({ line_manager_id: e.target.value || null }).eq("id", id);
  if (error) {
    avviso(messaggioErrore(error), "errore");
  } else {
    avviso("Line manager aggiornato");
  }
  await carica();
  disegna(app);
}

async function azione(e, app) {
  const b = e.target.closest("[data-a]");
  if (!b) return;
  const p = persone.find((x) => x.id === b.dataset.id);
  if (b.dataset.a === "nuovo") return nuovoAccount(app);
  if (b.dataset.a === "reset") return resetPassword(p, b);
  if (b.dataset.a === "gestisci") return gestisci(p, app);
  if (b.dataset.a === "cancella") return cancella(p, app);
}

// Suggerisce un nome utente: nome.cognome senza accenti e spazi
const suggerisci = (nome, cognome) =>
  [nome, cognome].map((s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, ""))
    .filter(Boolean).join(".");

function nuovoAccount(app) {
  const box = finestra(`
    <h2>Nuovo account</h2>
    <form id="form-nuovo" novalidate>
      <div class="griglia due">
        <div><label for="n-nome">Nome</label><input id="n-nome" name="nome" required autocomplete="off"></div>
        <div><label for="n-cognome">Cognome</label><input id="n-cognome" name="cognome" autocomplete="off"></div>
      </div>
      <label for="n-reparto">Reparto</label>
      <input id="n-reparto" name="reparto" list="reparti" placeholder="es. Vendita, Stockroom" autocomplete="off">
      <datalist id="reparti"><option>Vendita</option><option>Stockroom</option></datalist>
      <label for="n-username">Nome utente</label>
      <input id="n-username" name="username" required autocapitalize="none" spellcheck="false" autocomplete="off">
      <p class="nota-grigia">La persona lo userà per entrare. Minuscole, numeri e punto.</p>
      ${vedoPiuNegozi() ? `
        <label for="n-negozio">Negozio</label>
        <select id="n-negozio" name="negozio_id">${stato.negozi.map((n) =>
          `<option value="${esc(n.id)}" ${n.id === io().negozio_id ? "selected" : ""}>${esc(n.nome)}</option>`).join("")}</select>` : ""}
      ${sonoAdmin() ? `
        <label for="n-ruolo">Ruolo</label>
        <select id="n-ruolo" name="ruolo">
          <option value="team">Team</option>
          <option value="manager">Manager</option>
          <option value="admin">Admin · solo per gestire il sito</option>
        </select>` : ""}
      <div id="n-blocco-lm">
        <label for="n-lm">Line manager</label>
        <select id="n-lm" name="line_manager_id">${opzioniManager(io().ruolo === "manager" ? io().id : null)}</select>
      </div>
      <p id="n-errore" class="errore" role="alert" hidden></p>
      <div class="riga fine">
        <button type="button" class="pulsante vuoto" data-chiudi>Annulla</button>
        <button type="submit" class="pulsante giallo">Crea account</button>
      </div>
    </form>`);

  const form = $("#form-nuovo", box);
  let toccato = false;
  form.username.addEventListener("input", () => { toccato = true; });
  const aggiorna = () => {
    if (!toccato) form.username.value = suggerisci(form.nome.value, form.cognome.value);
  };
  form.nome.addEventListener("input", aggiorna);
  // Un account admin non ha line manager.
  // Un nuovo manager risponde di solito al senior store manager:
  // il manager che vede entrambi i negozi e non ha a sua volta un line manager.
  const senior = persone.find((x) => x.ruolo === "manager" && x.attivo && x.vede_tutti_i_negozi && !x.line_manager_id);
  let lmToccato = false;
  form.line_manager_id.addEventListener("change", () => { lmToccato = true; });
  form.ruolo?.addEventListener("change", () => {
    $("#n-blocco-lm", box).hidden = form.ruolo.value === "admin";
    if (!lmToccato && senior) form.line_manager_id.value = form.ruolo.value === "manager" ? senior.id : "";
  });
  form.cognome.addEventListener("input", aggiorna);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errore = $("#n-errore", box);
    errore.hidden = true;
    const dati = Object.fromEntries(new FormData(form));
    if (dati.ruolo === "admin") delete dati.line_manager_id;
    if (dati.ruolo === "admin" && !confirm("Creare un account admin? Potrà gestire tutto il sito e vedere i dati di tutti.")) return;
    if (!dati.nome.trim()) {
      errore.textContent = "Scrivi il nome.";
      errore.hidden = false;
      return;
    }
    await mentre(form.querySelector('[type="submit"]'), async () => {
      try {
        const r = await funzione("crea-utente", dati);
        await carica();
        disegna(app);
        mostraCredenziali(`${dati.nome} ${dati.cognome}`.trim(), r.username, r.password, true);
      } catch (err) {
        errore.textContent = err.message;
        errore.hidden = false;
      }
    });
  });
}

function mostraCredenziali(nome, username, password, nuovo) {
  finestra(`
    <h2>${nuovo ? "Account creato" : "Nuova password"}</h2>
    <p>Comunica questi dati a <b>${esc(nome)}</b> di persona. La password si vede solo adesso.</p>
    <dl class="dati credenziali">
      <dt>Nome utente</dt><dd><code>${esc(username)}</code></dd>
      <dt>Password temporanea</dt><dd><code>${esc(password)}</code></dd>
    </dl>
    <p class="nota-grigia">Al primo accesso il sito chiederà di sceglierne una nuova.</p>
    <div class="riga fine"><button type="button" class="pulsante giallo" data-chiudi>Fatto</button></div>`);
}

async function resetPassword(p, pulsante) {
  if (!confirm(`Generare una nuova password per ${nomeCompleto(p)}? Quella attuale smetterà di funzionare.`)) return;
  await mentre(pulsante, async () => {
    try {
      const r = await funzione("reset-password", { persona_id: p.id });
      mostraCredenziali(nomeCompleto(p), r.username, r.password, false);
    } catch (err) {
      avviso(err.message, "errore");
    }
  });
}

function gestisci(p, app) {
  if (p.ruolo === "admin") return gestisciAdmin(p, app);
  const box = finestra(`
    <h2>${esc(nomeCompleto(p))}</h2>
    <form id="form-ruolo" novalidate>
      <label for="g-ruolo">Ruolo</label>
      <select id="g-ruolo" name="ruolo">
        <option value="team" ${p.ruolo === "team" ? "selected" : ""}>Team</option>
        <option value="manager" ${p.ruolo === "manager" ? "selected" : ""}>Manager</option>
      </select>
      <label for="g-negozio">Negozio</label>
      <select id="g-negozio" name="negozio_id">${stato.negozi.map((n) =>
        `<option value="${esc(n.id)}" ${n.id === p.negozio_id ? "selected" : ""}>${esc(n.nome)}</option>`).join("")}</select>
      <label class="spunta"><input type="checkbox" name="vede_tutti_i_negozi" ${p.vede_tutti_i_negozi ? "checked" : ""}>
        Vede il team di entrambi i negozi (es. senior store manager)</label>
      <label class="spunta"><input type="checkbox" name="attivo" ${p.attivo ? "checked" : ""}>
        Account attivo (se lo togli, la persona non può più entrare)</label>
      <p id="g-errore" class="errore" role="alert" hidden></p>
      <div class="riga fine">
        <button type="button" class="pulsante vuoto" data-chiudi>Annulla</button>
        <button type="submit" class="pulsante giallo">Salva</button>
      </div>
    </form>`);

  const form = $("#form-ruolo", box);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const corpo = {
      persona_id: p.id,
      ruolo: form.ruolo.value,
      negozio_id: form.negozio_id.value,
      vede_tutti_i_negozi: form.vede_tutti_i_negozi.checked && form.ruolo.value === "manager",
    };
    if (form.attivo.checked !== p.attivo) {
      if (!form.attivo.checked && !confirm(`Disattivare l'account di ${nomeCompleto(p)}? Non potrà più entrare. I suoi dati restano.`)) return;
      corpo.attivo = form.attivo.checked;
    }
    await mentre(form.querySelector('[type="submit"]'), async () => {
      try {
        await funzione("gestisci-ruolo", corpo);
        chiudiFinestra();
        avviso("Modifiche salvate");
        await carica();
        disegna(app);
      } catch (err) {
        const errore = $("#g-errore", box);
        errore.textContent = err.message;
        errore.hidden = false;
      }
    });
  });
}

// Di un altro account admin si può solo cambiare lo stato
async function gestisciAdmin(p, app) {
  const attiva = !p.attivo;
  if (!confirm(attiva ? `Riattivare l'account admin ${p.username}?`
    : `Disattivare l'account admin ${p.username}? Non potrà più entrare.`)) return;
  try {
    await funzione("gestisci-ruolo", { persona_id: p.id, attivo: attiva });
    avviso(attiva ? "Account riattivato" : "Account disattivato");
    await carica();
    disegna(app);
  } catch (err) {
    avviso(err.message, "errore");
  }
}

function cancella(p, app) {
  const box = finestra(`
    <h2>Cancella i dati di ${esc(nomeCompleto(p))}</h2>
    <p>Si cancellano l'account e <b>tutti</b> i suoi dati: obiettivi, check-in, Hansei Review. Non si può annullare.</p>
    ${p.ruolo !== "admin" ? `<p>Se servono, prima scarica i suoi dati:</p>
    <p><button type="button" class="pulsante piccolo" data-scarica>Scarica tutti i dati</button></p>` : ""}
    <form id="form-cancella" novalidate>
      <label for="c-conferma">Per confermare scrivi il nome utente: <code>${esc(p.username)}</code></label>
      <input id="c-conferma" name="conferma" autocapitalize="none" spellcheck="false" autocomplete="off">
      <p id="c-errore" class="errore" role="alert" hidden></p>
      <div class="riga fine">
        <button type="button" class="pulsante vuoto" data-chiudi>Annulla</button>
        <button type="submit" class="pulsante pericolo">Cancella per sempre</button>
      </div>
    </form>`);
  box.querySelector("[data-scarica]")?.addEventListener("click", (e) => scaricaTutto(e.currentTarget, p.id));
  const form = $("#form-cancella", box);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    await mentre(form.querySelector('[type="submit"]'), async () => {
      try {
        await funzione("cancella-persona", { persona_id: p.id, conferma: form.conferma.value });
        chiudiFinestra();
        avviso("Dati cancellati");
        await carica();
        disegna(app);
      } catch (err) {
        const errore = $("#c-errore", box);
        errore.textContent = err.message;
        errore.hidden = false;
      }
    });
  });
}
