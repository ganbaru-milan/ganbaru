// Guide: one card per topic, each readable in a few seconds (English demo).
// Behaviours, values and scale come from contenuti.js, the same ones used in the forms.
import { esc } from "../ui.js";
import { COMPORTAMENTI, VALORI, SCALA, TEST, CATEGORIE, REGOLA_OBIETTIVO } from "../contenuti.js";
import { oggiGanbaru, MESI_CHECKIN, MESI_HANSEI } from "../date.js";

const MESI = ["January", "February", "March", "April", "May", "June", "July", "August",
  "September", "October", "November", "December"];

function momentoDelMese(mese) {
  if ((mese - 1) % 3 === 0) {
    const n = (mese - 1) / 3 + 1;
    return `Kaizen 90 kick-off · cycle ${n} (${MESI[mese - 1].slice(0, 3)} – ${MESI[mese + 1].slice(0, 3)})`;
  }
  if (MESI_HANSEI.includes(mese)) return `Line manager calibration and Hansei Review (cycles ${mese === 6 ? "1 and 2" : "3 and 4"})`;
  if (MESI_CHECKIN.includes(mese)) return "Check-in";
  return "";
}

const SCHEDE = [
  {
    k: "momenti", t: "The moments",
    html: () => `
      <dl class="dati colonna">
        <dt>Monthly check-in</dt><dd>February, March, May, August, September, November. Behaviours, values and Kaizen 90.</dd>
        <dt>Kaizen 90</dt><dd>Kick-off in January, April, July, October. The goals of the quarter.</dd>
        <dt>Hansei Review</dt><dd>June and December. The semester: behaviours, values, job description and Kaizen 90.</dd>
        <dt>Coffee Talk</dt><dd>Every 6 weeks, all year round. How things are going, with no evaluation.</dd>
      </dl>
      <p class="nota-grigia">Check-in, Kaizen 90 and Hansei Review always happen with your line manager, who acts as your coach.</p>`,
  },
  {
    k: "checkin", t: "Check-in",
    html: () => `
      <p>In the months without a kick-off or a Hansei Review, in the first two weeks of the month.</p>
      <ul class="semplice">
        <li><b>Behaviours and values:</b> what you did on the floor and with the team, with a concrete example.</li>
        <li><b>Listening checklist:</b> the average of the month.</li>
        <li><b>Kaizen 90:</b> where your goals stand (on track, at risk, achieved).</li>
      </ul>
      <p class="nota-grigia">The numbers belong to the store (budget, UPT, ATV) and are only a check: they tell us whether the behaviours are working.</p>
      <p><b>You speak first.</b> The check-in starts from your view of the month: you can prepare it here on the site, from your home page.</p>`,
  },
  {
    k: "kaizen", t: "Kaizen 90",
    html: () => `
      <p>Kaizen means change for the better, step by step. Every quarter you set up to 5 goals, together with your line manager.</p>
      <h3>Two categories</h3>
      <ul class="semplice">
        <li><b>${CATEGORIE.personal.lungo}:</b> ${esc(CATEGORIE.personal.f)}</li>
        <li><b>${CATEGORIE.business.lungo}:</b> ${esc(CATEGORIE.business.f)}</li>
      </ul>
      <p><b>${esc(REGOLA_OBIETTIVO)}</b></p>
      <h3>Rules</h3>
      <ul class="semplice">
        <li>Maximum 5 goals, at least 1 per category.</li>
        <li>Achievable and verifiable.</li>
        <li>A goal can be changed only once, halfway through, and only for external reasons.</li>
      </ul>
      <h3>The cycle</h3>
      <ol class="semplice">
        <li><b>Draft:</b> you write your goals on the site.</li>
        <li><b>Kick-off:</b> with your line manager you make them verifiable and agree them.</li>
        <li><b>During:</b> at every check-in you look at where they stand.</li>
        <li><b>Closing:</b> each goal is achieved, partly achieved or not achieved.</li>
      </ol>
      <h3>The test before approving</h3>
      <p>«In 90 days, can we say yes or no without arguing?»</p>
      <ul class="semplice">${TEST.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      <h3>Vague or verifiable?</h3>
      <dl class="dati colonna">
        <dt>Vague</dt><dd>Get better on product</dd>
        <dt>Verifiable</dt><dd>I pass the new collection product quiz with at least 9 out of 10 by 31 March</dd>
      </dl>
      <dl class="dati colonna">
        <dt>Vague</dt><dd>Suggest more</dd>
        <dt>Verifiable</dt><dd>I suggest an add-on, like socks or shoe care, in every sale: my line manager sees it in 8 out of 10 observed sales, by 31 March</dd>
      </dl>
      <dl class="dati colonna">
        <dt>Vague</dt><dd>Welcome customers better</dd>
        <dt>Verifiable</dt><dd>I open every sale with a story about the product: my line manager observes it once a week, by 31 March</dd>
      </dl>
      <p class="nota-grigia">The store's KPI is everyone's goal. Example: the store wants to bring UPT to 1.40, and your goal is to suggest an add-on, like socks or shoe care, in every sale.</p>
      <details>
        <summary>Example of an 8-field card</summary>
        <dl class="dati colonna">
          <dt>1 · Goal</dt><dd>I run 3 fifteen-minute trainings at the morning brief on the new arrivals</dd>
          <dt>2 · Why</dt><dd>The store is growing on apparel and accessories, and I learn to explain the product</dd>
          <dt>3 · Indicator</dt><dd>From 0 to 3 trainings</dd>
          <dt>4 · Evidence</dt><dd>Brief calendar and the material prepared</dd>
          <dt>5 · Deadline</dt><dd>31 March</dd>
          <dt>6 · Milestones</dt><dd>First training in January, second in February</dd>
          <dt>7 · Support</dt><dd>One hour a week off the floor to prepare them</dd>
          <dt>8 · Value</dt><dd>Ownership</dd>
        </dl>
      </details>`,
  },
  {
    k: "hansei", t: "Hansei Review",
    html: () => `
      <p>Hansei means reflecting on yourself to understand where to go next. In June and December you look back at the semester, with your line manager.</p>
      <h3>The spirit</h3>
      <ul class="semplice">
        <li>Strengths and areas of opportunity.</li>
        <li>Every area of opportunity has an action and the line manager's support.</li>
        <li>The result is a consequence of behaviours: the store's numbers are only a check.</li>
        <li>No surprises: everything has already come up in the check-ins.</li>
        <li>You speak first, starting from your self-assessment.</li>
      </ul>
      <h3>Before the review</h3>
      <ul class="semplice">
        <li><b>You</b> complete the self-assessment on the site, from the month before: behaviours, values and your role. Then you answer three questions: what I am proud of, where I want to grow, what I need.</li>
        <li><b>Your line manager</b> gathers concrete examples of behaviours from the semester and the views of the other managers.</li>
        <li><b>Calibration:</b> line managers align their scores, so every level means the same for everyone.</li>
      </ul>
      <h3>The review in 4 parts</h3>
      <ol class="semplice">
        <li><b>Summary:</b> the two Kaizen 90 cycles and the behaviours that made them possible. Only facts.</li>
        <li><b>Behaviours:</b> a score from 1 to 5, each with an example.</li>
        <li><b>Values:</b> a score from 1 to 5, each with an example.</li>
        <li><b>Development:</b> two strengths, areas of opportunity with action and support, growth direction, ideas for the next Kaizen 90.</li>
      </ol>
      <p class="nota-grigia">We also look at how fully you embody your job description and at the average of the listening checklist. You see your line manager's scores and notes once they share them.</p>`,
  },
  {
    k: "scala", t: "The 1 to 5 scale",
    html: () => `
      <dl class="dati scala">
        ${SCALA.map(([liv, sig], i) => `<dt>${i + 1} · ${esc(liv)}</dt><dd>${esc(sig)}</dd>`).join("")}
      </dl>
      <p><b>A 3 means «you do your job well».</b> Every score comes with an example and, where there is room, an action to move up.</p>`,
  },
  {
    k: "valori", t: "Behaviours and values",
    html: () => `
      <h3>The five behaviours</h3>
      <dl class="dati colonna">${COMPORTAMENTI.map((x) => `<dt>${esc(x.t)}</dt><dd>${esc(x.f)}</dd>`).join("")}</dl>
      <h3>The six values, on the floor</h3>
      <dl class="dati colonna">${VALORI.map((x) => `<dt>${esc(x.t)}</dt><dd>${esc(x.f)}</dd>`).join("")}</dl>`,
  },
  {
    k: "anno", t: "Our year",
    html: () => {
      const oggi = oggiGanbaru();
      return `
        <p>The year starts in January with the first kick-off.</p>
        <ol class="anno">
          ${MESI.map((m, i) => `<li ${i + 1 === oggi.mese ? 'class="ora" aria-current="date"' : ""}><b>${m}</b><span>${esc(momentoDelMese(i + 1))}</span></li>`).join("")}
        </ol>
        <ul class="semplice">
          <li>At the start of each quarter, at the team meeting, store management shares the priorities.</li>
          <li>Coffee Talk goes on all year round, every 6 weeks.</li>
          <li>In the busiest periods (Christmas, sales, fashion weeks) the moments move to quieter weeks.</li>
        </ul>`;
    },
  },
  {
    k: "chi", t: "Who does what",
    html: () => `
      <div class="griglia due-col">
        <div>
          <h3>You</h3>
          <ul class="semplice">
            <li>Propose your Kaizen 90 goals.</li>
            <li>Come to every check-in with an updated status.</li>
            <li>Complete the self-assessment before the Hansei Review.</li>
          </ul>
        </div>
        <div>
          <h3>Your line manager, your coach</h3>
          <ul class="semplice">
            <li>Helps you turn goals into behaviours we can see.</li>
            <li>Observes you on the floor and gives you time and tools to grow.</li>
            <li>Follows the milestones and closes each cycle with you.</li>
          </ul>
        </div>
      </div>`,
  },
  {
    k: "coffee", t: "Coffee Talk",
    html: () => `
      <p>A coffee to talk about how things are going and share your ideas. It is a conversation, not an evaluation: no KPIs, forms or scores.</p>
      <p>Every 6 weeks, all year round, during the shift.</p>
      <h3>Three rules</h3>
      <ul class="semplice">
        <li>We talk freely.</li>
        <li>It stays between us.</li>
        <li>It is not compulsory.</li>
      </ul>
      <p class="nota-grigia">Coffee Talk is not recorded on the site.</p>`,
  },
];

export const SEZIONI_GUIDA = SCHEDE.map((s) => s.k);

export async function vistaGuida(app, aperta) {
  app.innerHTML = `
    <section class="stretto guida">
      <p class="occhiello">Ganbaru · 頑張る</p>
      <h1>Guide</h1>
      <p class="sottotitolo">Giving our best, together.</p>
      <p>Ganbaru is a people growth framework: the journey of every team member, month after month. The line manager is their coach.</p>
      <p><b>The result is a consequence of behaviours.</b> At the centre are how you work, the six values and your role.</p>
      <ul class="tre-perche">
        <li><b>Direction</b><span>You know where you are heading, beyond the day-to-day.</span></li>
        <li><b>Ownership</b><span>You propose your own goals: your growth is in your hands.</span></li>
        <li><b>Visible growth</b><span>Progress shows in your behaviours, month after month.</span></li>
      </ul>
      ${SCHEDE.map((s) => `
        <details class="scheda" id="guida-${s.k}" ${s.k === aperta ? "open" : ""}>
          <summary><h2>${esc(s.t)}</h2></summary>
          ${s.html()}
        </details>`).join("")}
      <p class="chiusura">Every month a step, every three months a milestone, every six months a look back to move forward.</p>
    </section>`;

  if (aperta) {
    const el = app.querySelector(`#guida-${CSS.escape(aperta)}`);
    if (el) setTimeout(() => el.scrollIntoView({ block: "start" }), 0);
  }
}
