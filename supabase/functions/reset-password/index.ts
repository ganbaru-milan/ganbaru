// Genera una nuova password temporanea per una persona.
// Chi può: il manager per le persone "team" che gestisce, l'admin per tutti.
// Al prossimo accesso la persona deve scegliere una password nuova.

import {
  chiamante, clientAdmin, leggiCorpo, passwordTemporanea, Problema,
  profilo, puoGestire, registra, risposta, servi, testo,
} from "../_shared/comune.ts";

servi(async (req) => {
  const admin = clientAdmin();
  const io = await chiamante(req, admin);
  const corpo = await leggiCorpo(req);
  const personaId = testo(corpo.persona_id, 40);

  const persona = personaId ? await profilo(admin, personaId) : null;
  if (!persona) throw new Problema("Persona non trovata", 404);
  if (!(await puoGestire(admin, io.id, persona.id))) {
    throw new Problema("Non puoi resettare la password di questa persona", 403);
  }
  if (io.ruolo !== "admin" && persona.ruolo !== "team") {
    throw new Problema("La password di un manager la resetta solo l'admin", 403);
  }

  const password = passwordTemporanea();
  const { error } = await admin.auth.admin.updateUserById(persona.id, { password });
  if (error) {
    console.error(error);
    throw new Problema("Non sono riuscito a cambiare la password. Riprova.", 500);
  }
  await admin.from("profiles").update({ deve_cambiare_password: true }).eq("id", persona.id);

  await registra(admin, io.id, "reset_password", persona.id);
  return risposta({ username: persona.username, password });
});
