// Profile (demo): who you are viewing the site as, and exit
import { esc, nomeCompleto } from "../ui.js";
import { stato, esci } from "../app.js";

export function vistaProfilo(app) {
  const p = stato.profilo;
  app.innerHTML = `
    <section class="stretto">
      <h1>Profile</h1>
      <div class="scheda">
        <dl class="dati">
          <dt>Name</dt><dd>${esc(nomeCompleto(p))}</dd>
          <dt>Role</dt><dd>${p.ruolo === "manager" ? "Line manager (coach)" : "Team member"}</dd>
        </dl>
        <p class="nota-grigia">In the real site everyone signs in with their own username and password.
          In this demo you switch person from the bar at the bottom.</p>
        <div class="riga">
          <button type="button" class="pulsante vuoto" data-a="esci">Exit the demo</button>
        </div>
      </div>
    </section>`;
  app.querySelector('[data-a="esci"]').addEventListener("click", esci);
}
