// Demo entrance: the disclaimer on opening, then the landing page with the two sides and the guided tour
import { $ } from "../ui.js";
import { entraNellaDemo } from "../demo.js";
import { annoGanbaru } from "../grafici.js";
import { attivaVivo } from "../vivo.js";

const VISTO = "ganbaru.en.disclaimer";

export function vistaAccesso(app) {
  app.innerHTML = `
    <section class="ingresso">
      <header class="eroe">
        <div class="eroe-testo">
          <p class="occhiello">People growth framework for store teams</p>
          <h1>Ganbaru</h1>
          <p class="motto">Give your best, every month.</p>
          <p class="sottotitolo">Behaviours you can see, a monthly conversation, and a review with no surprises. One simple flow that helps managers coach their team and keeps a history of everyone's growth.</p>
          <div class="riga eroe-azioni">
            <button type="button" class="pulsante giallo" data-entra="tour">Take the guided tour</button>
            <a class="pulsante vuoto" href="#lati">Explore freely</a>
          </div>
          <p class="nota-grigia">Guided tour: 12 steps, about 10 minutes. You can leave it and come back at any time.</p>
        </div>
        <img class="eroe-sigillo" src="assets/logo-ganbaru-en.png" alt="The Ganbaru seal" width="300" height="300">
      </header>

      <h2 class="titolo-sezione">Three moments, one flow</h2>
      <div class="momenti">
        <article class="momento">
          <img src="assets/badge-k90.png" alt="" width="120" height="120">
          <div><p class="occhiello">Every quarter</p><h3>Kaizen 90</h3>
          <p>Up to five goals per quarter, written as behaviours you can see. The team member proposes, the line manager agrees them at the kick-off.</p></div>
        </article>
        <article class="momento">
          <img src="assets/badge-checkin.png" alt="" width="120" height="120">
          <div><p class="occhiello">Every month</p><h3>Check-in</h3>
          <p>Thirty minutes, four topics. The team member prepares and speaks first; the line manager adds the listening checklist and the next steps.</p></div>
        </article>
        <article class="momento">
          <img src="assets/badge-hansei.png" alt="" width="120" height="120">
          <div><p class="occhiello">June and December</p><h3>Hansei Review</h3>
          <p>Self-assessment first, then the review on behaviours, values and role. Strengths, areas of opportunity and a growth direction.</p></div>
        </article>
      </div>

      <article class="scheda anno-ingresso">
        <div class="riga"><h2>The Ganbaru year</h2><span class="spazio"></span><span class="nota-grigia">The demo runs from October to December 2027</span></div>
        ${annoGanbaru(10)}
      </article>

      <h2 class="titolo-sezione" id="lati">Two sides, one framework</h2>
      <div class="lati">
        <article class="lato-card lm">
          <p class="lato-etichetta">Line Manager</p>
          <h3>Coach the team</h3>
          <ul>
            <li>A dashboard with what needs doing this month</li>
            <li>Review and approve Kaizen 90 goals</li>
            <li>Run check-ins and Hansei Reviews, and share them</li>
            <li>See the team's growth over time</li>
          </ul>
          <p class="chi"><span class="avatar">L</span><span>You are <b>Laura Conti</b><small>Line manager and coach of six people</small></span></p>
          <button type="button" class="pulsante giallo largo" data-entra="manager">Enter as Line Manager</button>
        </article>
        <article class="lato-card tm">
          <p class="lato-etichetta">Team Member</p>
          <h3>Own your growth</h3>
          <ul>
            <li>My journey: the year, my goals, my latest review</li>
            <li>Draft Kaizen 90 goals and send them</li>
            <li>Prepare each check-in before the meeting</li>
            <li>Self-assess before the Hansei Review</li>
          </ul>
          <p class="chi"><span class="avatar">T</span><span>Choose who you are<small>Luca joined in September, Giulia in January</small></span></p>
          <label for="chi-ingresso" class="visivo-nascosto">Team member</label>
          <select id="chi-ingresso">
            <option value="demo.luca">Luca Moretti · new joiner, first Kaizen 90</option>
            <option value="demo.giulia">Giulia Ferri · a full year of history</option>
            <option value="demo.sara">Sara Lindqvist</option>
            <option value="demo.marco">Marco Riva</option>
            <option value="demo.aisha">Aisha Bello</option>
            <option value="demo.tom">Tom Becker</option>
          </select>
          <button type="button" class="pulsante largo" data-entra="team">Enter as Team Member</button>
        </article>
      </div>

      <div class="principi">
        <div><b>Behaviours, not numbers</b><span>Goals are behaviours you can see. KPIs belong to the store and only confirm the behaviours are working.</span></div>
        <div><b>The team member speaks first</b><span>Every conversation starts from the person's own preparation and reflection.</span></div>
        <div><b>No surprises</b><span>Scores and notes reach the team member only when the line manager shares them.</span></div>
      </div>

      <footer class="crediti">
        <p>Demo · all people, stores and data are fictional. What you do stays in this browser.</p>
        <p>Designed and developed by Alessandro Fasoli, with the support and collaboration of Raffaele Delle Donne.</p>
        <button type="button" class="link" data-a="disclaimer">Read the disclaimer again</button>
      </footer>
    </section>`;

  app.onclick = (e) => {
    const b = e.target.closest("[data-entra]");
    if (b) {
      const tipo = b.dataset.entra;
      if (tipo === "team") localStorage.setItem("ganbaru.en.tm", $("#chi-ingresso", app).value);
      return entraNellaDemo({ tour: tipo === "tour", lato: tipo === "team" ? "team" : "manager" });
    }
    if (e.target.closest('[data-a="disclaimer"]')) disclaimer();
  };
  attivaVivo(app);
  if (!sessionStorage.getItem(VISTO)) disclaimer();
}

// The disclaimer shown when the site opens (text approved by Alessandro)
function disclaimer() {
  const f = document.createElement("div");
  f.className = "finestra disclaimer-finestra";
  f.innerHTML = `
    <div class="box accesso disclaimer" role="dialog" aria-modal="true" aria-labelledby="titolo-disclaimer">
      <img src="assets/logo-ganbaru-en.png" alt="" width="112" height="112">
      <h1 id="titolo-disclaimer">Ganbaru · Demo</h1>
      <div class="testo-disclaimer">
        <p>This is a demo of Ganbaru, a people growth framework for store teams.</p>
        <p>All people, stores and data are fictional. The site contains no real employee information and no reference to any company system.</p>
        <p class="nota-grigia">Designed and developed by Alessandro Fasoli, with the support and collaboration of Raffaele Delle Donne.</p>
      </div>
      <button type="button" class="pulsante giallo largo" data-a="inizia">Start the demo</button>
    </div>`;
  document.body.append(f);
  const b = $('[data-a="inizia"]', f);
  b.addEventListener("click", () => {
    sessionStorage.setItem(VISTO, "1");
    f.remove();
  });
  b.focus();
}

// Not used in the demo: passwords are not part of it
export function vistaCambioPassword() {
  location.hash = "#/";
}
