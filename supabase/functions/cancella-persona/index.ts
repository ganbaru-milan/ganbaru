// Cancella una persona e tutti i suoi dati (diritto all'oblio).
// Chi può: solo l'admin, e non su se stesso.
// Per conferma bisogna riscrivere il nome utente della persona.
// Si cancellano: account, profilo, obiettivi, check-in, Hansei (a cascata).
// Nel registro resta solo "persona cancellata", senza nome.

import {
  chiamante, clientAdmin, leggiCorpo, Problema, profilo,
  registra, risposta, servi, testo,
} from "../_shared/comune.ts";

servi(async (req) => {
  const admin = clientAdmin();
  const io = await chiamante(req, admin);
  if (io.ruolo !== "admin") throw new Problema("Solo l'admin può cancellare i dati di una persona", 403);

  const corpo = await leggiCorpo(req);
  const persona = await profilo(admin, testo(corpo.persona_id, 40));
  if (!persona) throw new Problema("Persona non trovata", 404);
  if (persona.id === io.id) throw new Problema("Non puoi cancellare il tuo account");
  if (testo(corpo.conferma, 40).toLowerCase() !== persona.username) {
    throw new Problema("Per confermare scrivi esattamente il nome utente della persona");
  }

  const { error } = await admin.auth.admin.deleteUser(persona.id);
  if (error) {
    console.error(error);
    throw new Problema("Non sono riuscito a cancellare la persona. Riprova.", 500);
  }

  await registra(admin, io.id, "cancella_persona", persona.id);
  return risposta({ ok: true });
});
