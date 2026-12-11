// Solo per la dimostrazione: funziona esclusivamente con gli account "demo." del negozio "demo".
// - "entra": passa a un altro account demo senza password (per mostrare manager e team);
// - "ricomincia": svuota il percorso di demo.luca, la persona usata per la demo dal vivo.
// Da cancellare insieme agli account demo dopo la dimostrazione.

import { chiamante, clientAdmin, DOMINIO_UTENTI, leggiCorpo, Problema, registra, risposta, servi, testo } from "../_shared/comune.ts";

const NEGOZIO_DEMO = "demo";
const ACCOUNT = ["demo.manager", "demo.luca", "demo.giulia"];
const DAL_VIVO = "demo.luca";

servi(async (req) => {
  const admin = clientAdmin();
  const io = await chiamante(req, admin);
  if (!io.username.startsWith("demo.") || io.negozio_id !== NEGOZIO_DEMO) {
    throw new Problema("Solo per gli account dimostrativi", 403);
  }
  const corpo = await leggiCorpo(req);
  const azione = testo(corpo.azione, 20);

  if (azione === "entra") {
    const username = testo(corpo.username, 40);
    if (!ACCOUNT.includes(username)) throw new Problema("Account non disponibile per la demo", 403);
    const { data: p } = await admin.from("profiles").select("id, attivo, negozio_id").eq("username", username).maybeSingle();
    if (!p || !p.attivo || p.negozio_id !== NEGOZIO_DEMO) throw new Problema("Account non disponibile per la demo", 404);
    const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: `${username}@${DOMINIO_UTENTI}` });
    if (error || !data?.properties?.hashed_token) {
      console.error(error);
      throw new Problema("Non sono riuscito a cambiare account. Riprova.", 500);
    }
    return risposta({ token_hash: data.properties.hashed_token });
  }

  if (azione === "ricomincia") {
    const { data: p } = await admin.from("profiles").select("id, negozio_id").eq("username", DAL_VIVO).maybeSingle();
    if (!p || p.negozio_id !== NEGOZIO_DEMO) throw new Problema("Persona della demo non trovata", 404);
    for (const tabella of ["hansei", "hansei_autovalutazioni", "checkins", "checkin_preparazioni", "goals"]) {
      const { error } = await admin.from(tabella).delete().eq("person_id", p.id);
      if (error) {
        console.error(error);
        throw new Problema("Non sono riuscito a ripulire la demo. Riprova.", 500);
      }
    }
    await registra(admin, io.id, "demo-ricomincia", p.id);
    return risposta({ ok: true });
  }

  throw new Problema("Richiesta non valida");
});
