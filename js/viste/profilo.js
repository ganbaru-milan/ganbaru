// Profilo: cambio password ed esci
import { esc, nomeCompleto } from "../ui.js";
import { stato, esci } from "../app.js";
import { vistaCambioPassword } from "./accesso.js";

export function vistaProfilo(app) {
  const p = stato.profilo;
  app.innerHTML = `
    <section class="stretto">
      <h1>Profilo</h1>
      <div class="scheda">
        <dl class="dati">
          <dt>Nome</dt><dd>${esc(nomeCompleto(p))}</dd>
          <dt>Nome utente</dt><dd>${esc(p.username)}</dd>
        </dl>
        <div class="riga">
          <button type="button" class="pulsante" data-a="password">Cambia password</button>
          <button type="button" class="pulsante vuoto" data-a="esci">Esci</button>
        </div>
      </div>
    </section>`;
  app.querySelector('[data-a="password"]').addEventListener("click", () =>
    vistaCambioPassword(app, { dopo: () => vistaProfilo(app) }));
  app.querySelector('[data-a="esci"]').addEventListener("click", esci);
}
