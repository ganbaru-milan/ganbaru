// Line Manager dashboard: what needs doing this month, how the team is growing, the year at a glance.
import { sb } from "../supabase.js";
import { esc, nomeCompleto } from "../ui.js";
import {
  oggiGanbaru, prossimoCheckin, prossimaHansei, cicloKaizen, etichettaCiclo, etichettaMese, aData, daData, meseBreve, stessoMese,
} from "../date.js";
import { mediaVoti, numero } from "../contenuti.js";
import { graficoLinea, barreImpilate, barreVoti, annoGanbaru, tessera } from "../grafici.js";
import { stato } from "../app.js";
import { apriPersona } from "./persona.js";

export async function vistaDashboard(app) {
  const io = stato.profilo;
  const oggi = oggiGanbaru();
  const ciclo = cicloKaizen(oggi);
  const meseCk = prossimoCheckin(oggi);
  const periodo = prossimaHansei(oggi);

  const [pr, g, c, pp, h, a] = await Promise.all([
    sb.from("profiles").select("*").eq("ruolo", "team").order("nome"),
    sb.from("goals").select("*"),
    sb.from("checkins").select("*").order("mese"),
    sb.from("checkin_preparazioni").select("*"),
    sb.from("hansei").select("*"),
    sb.from("hansei_autovalutazioni").select("*"),
  ]);
  const team = pr.data.filter((p) => p.attivo);
  const di = (lista, id) => lista.filter((x) => x.person_id === id);
  const kCiclo = aData(ciclo);
  const kCk = aData(meseCk);
  const kH = aData(periodo);

  // Tiles
  const daRivedere = g.data.filter((x) => x.stato === "da_rivedere").length;
  const ckFatti = team.filter((p) => di(c.data, p.id).some((x) => x.mese === kCk && x.fatto)).length;
  const autoRicevute = team.filter((p) => di(a.data, p.id).some((x) => x.periodo === kH)).length;
  const hFatte = team.filter((p) => di(h.data, p.id).some((x) => x.periodo === kH && x.fatta)).length;
  const conObiettivi = team.filter((p) => di(g.data, p.id).some((x) => x.ciclo === kCiclo && x.stato === "approvato")).length;

  // To do this month
  const cose = [];
  for (const p of team) {
    const n = esc(p.nome);
    const inviati = di(g.data, p.id).filter((x) => x.stato === "da_rivedere").length;
    if (inviati) cose.push({ p, sez: "kaizen", t: `Review ${n}'s Kaizen 90 goals`, d: `${inviati} goal${inviati > 1 ? "s" : ""} sent for the kick-off`, urgente: true });
    const prep = di(pp.data, p.id).find((x) => x.mese === kCk);
    const ck = di(c.data, p.id).find((x) => x.mese === kCk);
    if (prep && !ck?.fatto && (stessoMese(oggi, meseCk))) cose.push({ p, sez: "checkin", t: `Run ${n}'s check-in`, d: "Preparation received: they speak first", urgente: true });
    const auto = di(a.data, p.id).find((x) => x.periodo === kH);
    const hr = di(h.data, p.id).find((x) => x.periodo === kH);
    if (auto && !hr?.fatta) cose.push({ p, sez: "hansei", t: `Run ${n}'s Hansei Review`, d: "Self-assessment received", urgente: true });
    if (!di(g.data, p.id).some((x) => x.ciclo === kCiclo) && oggi.mese === ciclo.mese) cose.push({ p, sez: "kaizen", t: `Agree ${n}'s goals`, d: "No goals yet for this cycle" });
    else if (!inviati && di(g.data, p.id).some((x) => x.ciclo === kCiclo && x.stato === "bozza")) cose.push({ p, sez: "kaizen", t: `${n} is drafting their goals`, d: "Nothing to do yet: you will see them once they are sent" });
    if (stessoMese(oggi, meseCk) && !ck?.fatto && !prep) cose.push({ p, sez: "checkin", t: `Check-in with ${n}`, d: "Waiting for their preparation" });
  }
  cose.sort((x, y) => Number(!!y.urgente) - Number(!!x.urgente));

  // Listening checklist: team average month by month
  const mesi = [...new Set(c.data.filter((x) => x.fatto && x.ascolto_media != null).map((x) => x.mese))].sort();
  const media = (lista) => lista.reduce((s, n) => s + n, 0) / lista.length;
  const puntiTeam = mesi.map((m) => ({ x: meseBreve(daData(m)).split(" ")[0], y: media(c.data.filter((x) => x.mese === m && x.fatto && x.ascolto_media != null).map((x) => Number(x.ascolto_media))) }));
  const ultimaMedia = puntiTeam.length ? puntiTeam[puntiTeam.length - 1].y : null;

  // Kaizen 90 of this cycle, person by person
  const righeKaizen = team.map((p) => {
    const gs = di(g.data, p.id).filter((x) => x.ciclo === kCiclo);
    const conta = (f) => gs.filter(f).length;
    return { etichetta: p.nome, apri: p.id, parti: [
      { n: conta((x) => x.esito === "raggiunto" || x.avanzamento === "raggiunto"), classe: "p-ok" },
      { n: conta((x) => x.stato === "approvato" && !x.esito && x.avanzamento !== "raggiunto" && x.avanzamento !== "a_rischio"), classe: "p-linea" },
      { n: conta((x) => x.stato === "approvato" && !x.esito && x.avanzamento === "a_rischio"), classe: "p-rischio" },
      { n: conta((x) => x.esito && x.esito !== "raggiunto"), classe: "p-parziale" },
      { n: conta((x) => x.stato === "da_rivedere"), classe: "p-rivedere" },
      { n: conta((x) => x.stato === "bozza"), classe: "p-bozza" },
    ] };
  });

  // Last shared Hansei Review: average per person
  const righeHansei = team.map((p) => {
    const ultima = di(h.data, p.id).filter((x) => x.fatta).sort((x, y) => (x.periodo < y.periodo ? 1 : -1))[0];
    const m = ultima ? mediaVoti(ultima.voti) : null;
    return { etichetta: p.nome, apri: p.id, valore: m != null ? Number(numero(m)) : null };
  });

  app.innerHTML = `
    <section class="cruscotto">
      <header class="intestazione">
        <div>
          <p class="occhiello">Line Manager · ${esc(etichettaMese(oggi))}</p>
          <h1>Good morning, ${esc(io.nome)}</h1>
          <p class="sottotitolo">You coach ${team.length} team members. Here is what Ganbaru asks of you this month.</p>
        </div>
        <span class="momento-mese">${esc(etichettaCiclo(ciclo))}</span>
      </header>

      <div class="tessere">
        ${tessera(daRivedere, "Goals to review", "Sent for the kick-off", daRivedere ? "accesa" : "", "#/team")}
        ${tessera(`${ckFatti}<small>/${team.length}</small>`, `Check-ins · ${meseBreve(meseCk)}`, "Done this month", "", "#/team")}
        ${tessera(`${conObiettivi}<small>/${team.length}</small>`, "Approved Kaizen 90", etichettaCiclo(ciclo).replace("Kaizen 90 · ", ""), "", "#/team")}
        ${tessera(ultimaMedia != null ? numero(ultimaMedia) : "–", "Listening checklist", "Team average, latest check-ins", "", "#ascolto")}
        ${tessera(`${autoRicevute}<small>/${team.length}</small>`, `Self-assessments · ${meseBreve(periodo)}`, `${hFatte} reviews done`, "", "#/team")}
      </div>

      <div class="due-colonne">
        <article class="scheda" id="da-fare">
          <h2>To do this month</h2>
          ${cose.length ? `<ul class="cose">${cose.map((x) => `
            <li class="${x.urgente ? "urgente" : ""}"><a href="#/team/${x.p.id}" data-apri="${x.p.id}" data-sez="${x.sez}">
              <span class="avatar">${esc(x.p.nome[0])}</span>
              <span><b>${x.t}</b><small>${esc(x.d)}</small></span><i aria-hidden="true">›</i></a></li>`).join("")}</ul>`
            : '<p class="vuoto">You are all caught up for this month.</p>'}
        </article>
        <article class="scheda">
          <h2>Kaizen 90 · this cycle</h2>
          <p class="nota-grigia">Goal by goal, where each team member stands. Click a row to open that person.</p>
          ${barreImpilate(righeKaizen, [["p-ok", "Achieved"], ["p-linea", "On track"], ["p-rischio", "At risk"], ["p-parziale", "Partly / not achieved"], ["p-rivedere", "To review"], ["p-bozza", "Draft"]])}
        </article>
      </div>

      <div class="due-colonne">
        <article class="scheda" id="ascolto">
          <h2>Listening checklist</h2>
          <p class="nota-grigia">Team average at every check-in. It shows how well we listen to customers on the floor.</p>
          ${graficoLinea([{ nome: "Team average", punti: puntiTeam }], { min: 3, max: 5, titolo: "Listening checklist, team average" })}
        </article>
        <article class="scheda">
          <h2>Latest Hansei Review</h2>
          <p class="nota-grigia">Average of behaviours and values, 1 to 5. A 3 is the standard of the role (the line on each bar).</p>
          ${barreVoti(righeHansei)}
        </article>
      </div>

      <article class="scheda">
        <div class="riga"><h2>The Ganbaru year</h2><span class="spazio"></span><a href="#/guida/anno">How the year works</a></div>
        ${annoGanbaru(oggi.mese)}
      </article>

      <p><a class="pulsante giallo" href="#/team">Open my team</a></p>
    </section>`;

  const apri = (a) => {
    apriPersona(a.dataset.apri, a.dataset.sez);
    if (a.tagName !== "A") location.hash = `#/team/${a.dataset.apri}`;
  };
  app.onclick = (e) => {
    const t = e.target.closest('a[href="#ascolto"]');
    if (t) { e.preventDefault(); return document.getElementById("ascolto").scrollIntoView({ behavior: "smooth", block: "center" }); }
    const a = e.target.closest("[data-apri]");
    if (a) apri(a);
  };
  app.onkeydown = (e) => {
    const a = e.target.closest?.("[data-apri]");
    if (a && a.tagName !== "A" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); apri(a); }
  };
}
