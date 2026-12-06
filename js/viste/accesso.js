// Accesso con nome utente e password, e cambio password
import { sb, emailDaUsername, messaggioErrore } from "../supabase.js";
import { $, avviso, mentre } from "../ui.js";
import { avvia, caricaProfilo } from "../app.js";

export function vistaAccesso(app) {
  app.innerHTML = `
    <section class="accesso">
      <img src="assets/logo-ganbaru.png" alt="" width="136" height="136">
      <h1>Ganbaru</h1>
      <p class="sottotitolo">Dare il meglio di sé, insieme</p>
      <form id="form-accesso" class="scheda" novalidate>
        <label for="username">Nome utente</label>
        <input id="username" name="username" autocomplete="username" autocapitalize="none"
               autocorrect="off" spellcheck="false" required>
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required>
        <p id="errore-accesso" class="errore" role="alert" hidden></p>
        <button class="pulsante giallo largo" type="submit">Entra</button>
      </form>
      <p class="nota-grigia">Password dimenticata? Chiedi al tuo manager di generarne una nuova.</p>
    </section>`;

  const form = $("#form-accesso");
  const errore = $("#errore-accesso");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errore.hidden = true;
    const username = form.username.value.trim();
    const password = form.password.value;
    if (!username || !password) {
      errore.textContent = "Scrivi nome utente e password.";
      errore.hidden = false;
      return;
    }
    await mentre(form.querySelector("button"), async () => {
      const { error } = await sb.auth.signInWithPassword({ email: emailDaUsername(username), password });
      if (error) {
        errore.textContent = /banned/i.test(error.message)
          ? "Questo account non è attivo. Parla con il tuo manager."
          : /invalid/i.test(error.message)
          ? "Nome utente o password non corretti."
          : messaggioErrore(error);
        errore.hidden = false;
        return;
      }
      await avvia();
    });
  });
  $("#username").focus();
}

// obbligatorio = true al primo accesso o dopo un reset
export function vistaCambioPassword(app, { obbligatorio = false, dopo } = {}) {
  app.innerHTML = `
    <section class="stretto">
      <h1>${obbligatorio ? "Scegli la tua password" : "Cambia password"}</h1>
      ${obbligatorio ? '<p>Stai usando una password temporanea. Scegline una nuova, che sai solo tu.</p>' : ""}
      <form id="form-password" class="scheda" novalidate>
        <label for="nuova">Nuova password</label>
        <input id="nuova" type="password" autocomplete="new-password" minlength="8" required>
        <p class="nota-grigia">Almeno 8 caratteri.</p>
        <label for="ripeti">Ripeti la nuova password</label>
        <input id="ripeti" type="password" autocomplete="new-password" minlength="8" required>
        <p id="errore-password" class="errore" role="alert" hidden></p>
        <button class="pulsante giallo largo" type="submit">Salva la password</button>
      </form>
      ${obbligatorio ? '<p><button type="button" class="pulsante vuoto" data-esci>Esci</button></p>' : ""}
    </section>`;

  const form = $("#form-password");
  const errore = $("#errore-password");
  const mostraErrore = (t) => { errore.textContent = t; errore.hidden = false; };
  app.querySelector("[data-esci]")?.addEventListener("click", async () => {
    await sb.auth.signOut({ scope: "local" });
    await avvia();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errore.hidden = true;
    const nuova = $("#nuova").value;
    if (nuova.length < 8) return mostraErrore("La password deve avere almeno 8 caratteri.");
    if (nuova !== $("#ripeti").value) return mostraErrore("Le due password non sono uguali.");
    await mentre(form.querySelector("button"), async () => {
      const { error } = await sb.auth.updateUser({ password: nuova });
      if (error) {
        return mostraErrore(
          /different|same/i.test(error.message) ? "Scegli una password diversa da quella di prima."
          : /weak|short|characters/i.test(error.message) ? "Password troppo semplice: allungala o aggiungi numeri."
          : messaggioErrore(error),
        );
      }
      const { error: e2 } = await sb.rpc("password_cambiata");
      if (e2) return mostraErrore(messaggioErrore(e2));
      await caricaProfilo();
      avviso("Password salvata");
      if (dopo) return dopo();
      location.hash = "#/";
      await avvia();
    });
  });
  $("#nuova").focus();
}
