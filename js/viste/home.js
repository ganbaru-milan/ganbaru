// Home.
//  - Team e manager: "Il mio Ganbaru", versione di base (Fase 1).
//    Nella Fase 2 qui arrivano obiettivi, check-in, Hansei e storico.
//  - Admin: pagina di gestione del sito (l'account admin non ha un percorso personale).
import { sb } from "../supabase.js";
import { esc, nomeCompleto } from "../ui.js";
import { etichettaCiclo, etichettaMese, prossimaHansei } from "../date.js";
import { stato, nomeNegozio } from "../app.js";

export async function vistaHome(app) {
  if (stato.profilo.ruolo === "admin") return homeAdmin(app);

  const p = stato.profilo;
  const { data: manager } = await sb.rpc("elenco_manager");
  const lm = (manager || []).find((m) => m.id === p.line_manager_id);

  app.innerHTML = `
    <section>
      <p class="occhiello">${esc(etichettaCiclo())}</p>
      <h1>Ciao ${esc(p.nome)}</h1>
      <div class="griglia">
        <div class="scheda">
          <h2>Il tuo profilo</h2>
          <dl class="dati">
            <dt>Negozio</dt><dd>${esc(nomeNegozio(p.negozio_id))}</dd>
            ${p.reparto ? `<dt>Reparto</dt><dd>${esc(p.reparto)}</dd>` : ""}
            <dt>Line manager</dt><dd>${lm ? esc(nomeCompleto(lm)) : "Da assegnare"}</dd>
          </dl>
        </div>
        <div class="scheda">
          <h2>Prossima Hansei Review</h2>
          <p class="grande">${esc(etichettaMese(prossimaHansei()))}</p>
        </div>
      </div>
      <p class="nota-grigia">Qui troverai presto i tuoi obiettivi Kaizen 90, il check-in del mese e l'autovalutazione Hansei.</p>
    </section>`;
}

async function homeAdmin(app) {
  const { data, error } = await sb.from("profiles").select("negozio_id, ruolo, attivo, line_manager_id");
  if (error) throw error;
  const attivi = data.filter((p) => p.attivo);
  const conta = (f) => attivi.filter(f).length;
  const senzaLm = conta((p) => p.ruolo !== "admin" && !p.line_manager_id);

  app.innerHTML = `
    <section>
      <p class="occhiello">Gestione del sito</p>
      <h1>Ciao ${esc(stato.profilo.nome)}</h1>
      <div class="griglia">
        ${stato.negozi.map((n) => `
          <div class="scheda">
            <h2>${esc(n.nome)}</h2>
            <dl class="dati">
              <dt>Team</dt><dd>${conta((p) => p.negozio_id === n.id && p.ruolo === "team")}</dd>
              <dt>Manager</dt><dd>${conta((p) => p.negozio_id === n.id && p.ruolo === "manager")}</dd>
            </dl>
          </div>`).join("")}
      </div>
      ${senzaLm ? `<div class="riquadro-avviso">${senzaLm} ${senzaLm === 1 ? "persona senza" : "persone senza"} line manager.</div>` : ""}
      <p style="margin-top:16px"><a class="pulsante giallo" href="#/persone">Vai alle persone</a></p>
      <p class="nota-grigia">Questo account serve solo a gestire il sito. Il tuo percorso Ganbaru è nel tuo account personale.</p>
    </section>`;
}
