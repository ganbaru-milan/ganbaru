// Il mio Ganbaru · versione di base (Fase 1).
// Nella Fase 2 qui arrivano obiettivi, check-in, Hansei e storico.
import { sb } from "../supabase.js";
import { esc, nomeCompleto } from "../ui.js";
import { etichettaCiclo, etichettaMese, prossimaHansei } from "../date.js";
import { stato, nomeNegozio } from "../app.js";

export async function vistaHome(app) {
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
