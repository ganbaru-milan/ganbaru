// Cambia ruolo, negozio, opzione "senior store manager" o stato di un account.
// Chi può: solo l'admin, e non su se stesso.
// Un account disattivato non può più entrare; il suo storico resta.

import {
  chiamante, clientAdmin, leggiCorpo, Problema, profilo,
  registra, risposta, servi, testo,
} from "../_shared/comune.ts";

const PER_SEMPRE = "876000h"; // circa 100 anni

servi(async (req) => {
  const admin = clientAdmin();
  const io = await chiamante(req, admin);
  if (io.ruolo !== "admin") throw new Problema("Solo l'admin può fare questa operazione", 403);

  const corpo = await leggiCorpo(req);
  const persona = await profilo(admin, testo(corpo.persona_id, 40));
  if (!persona) throw new Problema("Persona non trovata", 404);
  if (persona.id === io.id) throw new Problema("Non puoi cambiare il tuo stesso account da qui");
  if (persona.ruolo === "admin") throw new Problema("L'account admin non si modifica da qui");

  const modifiche: Record<string, unknown> = {};

  if (corpo.ruolo !== undefined) {
    if (corpo.ruolo !== "team" && corpo.ruolo !== "manager") throw new Problema("Ruolo non valido");
    modifiche.ruolo = corpo.ruolo;
    if (corpo.ruolo === "team") modifiche.vede_tutti_i_negozi = false;
  }
  if (corpo.negozio_id !== undefined) {
    const { data: neg } = await admin.from("negozi").select("id").eq("id", testo(corpo.negozio_id, 40)).maybeSingle();
    if (!neg) throw new Problema("Negozio non valido");
    modifiche.negozio_id = neg.id;
  }
  if (corpo.vede_tutti_i_negozi !== undefined) {
    const ruoloFinale = (modifiche.ruolo as string | undefined) ?? persona.ruolo;
    if (corpo.vede_tutti_i_negozi === true && ruoloFinale !== "manager") {
      throw new Problema("Solo un manager può vedere tutti i negozi");
    }
    modifiche.vede_tutti_i_negozi = corpo.vede_tutti_i_negozi === true;
  }
  if (corpo.attivo !== undefined) {
    const attivo = corpo.attivo === true;
    const { error } = await admin.auth.admin.updateUserById(persona.id, {
      ban_duration: attivo ? "none" : PER_SEMPRE,
    });
    if (error) {
      console.error(error);
      throw new Problema("Non sono riuscito a cambiare lo stato dell'account", 500);
    }
    modifiche.attivo = attivo;
  }

  if (Object.keys(modifiche).length === 0) throw new Problema("Nessuna modifica richiesta");

  const { error } = await admin.from("profiles").update(modifiche).eq("id", persona.id);
  if (error) {
    console.error(error);
    throw new Problema("Non sono riuscito a salvare le modifiche", 500);
  }

  await registra(admin, io.id, "gestisci_ruolo", persona.id, modifiche);
  return risposta({ ok: true, modifiche });
});
