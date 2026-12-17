// Crea un account: utente di accesso + profilo, con password temporanea.
// Chi può: manager e admin.
//   - Un manager crea solo account "team", nel proprio negozio
//     (il senior store manager può scegliere il negozio).
//   - L'admin può creare anche account "manager" e altri account "admin".
//     Un account admin serve solo a gestire il sito: niente line manager.
//   - Il line manager si assegna solo alle persone del team: i manager
//     fanno da coach e non hanno un percorso Ganbaru.
// La password temporanea si mostra una volta sola, a chi ha creato l'account.

import {
  chiamante, clientAdmin, DOMINIO_UTENTI, leggiCorpo, passwordTemporanea,
  Problema, registra, risposta, servi, testo,
} from "../_shared/comune.ts";

servi(async (req) => {
  const admin = clientAdmin();
  const io = await chiamante(req, admin);
  if (io.ruolo !== "manager" && io.ruolo !== "admin") {
    throw new Problema("Solo manager e admin possono creare account", 403);
  }
  const corpo = await leggiCorpo(req);

  const nome = testo(corpo.nome, 60);
  const cognome = testo(corpo.cognome, 60);
  const reparto = testo(corpo.reparto, 40);
  const username = testo(corpo.username, 40).toLowerCase();
  if (!nome) throw new Problema("Scrivi il nome");
  if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(username)) {
    throw new Problema("Nome utente non valido: almeno 3 caratteri tra lettere minuscole, numeri, punto e trattino");
  }

  // Ruolo
  const ruolo = corpo.ruolo === "manager" || corpo.ruolo === "admin" ? corpo.ruolo : "team";
  if (ruolo !== "team" && io.ruolo !== "admin") {
    throw new Problema("Solo l'admin può creare un manager o un admin", 403);
  }

  // Negozio
  let negozio = testo(corpo.negozio_id, 40) || io.negozio_id;
  if (io.ruolo === "manager" && !io.vede_tutti_i_negozi) negozio = io.negozio_id;
  const { data: neg } = await admin.from("negozi").select("id").eq("id", negozio).maybeSingle();
  if (!neg) throw new Problema("Negozio non valido");

  // Line manager: di base chi crea l'account, se è un manager.
  // Solo le persone del team hanno un line manager.
  let lineManager: string | null = testo(corpo.line_manager_id, 40) || (io.ruolo === "manager" ? io.id : null);
  if (ruolo !== "team") lineManager = null;
  if (lineManager) {
    const { data: lm } = await admin
      .from("profiles").select("id").eq("id", lineManager)
      .eq("attivo", true).eq("ruolo", "manager").maybeSingle();
    if (!lm) throw new Problema("Il line manager scelto non è un manager attivo");
  }

  // Nome utente libero?
  const { data: esiste } = await admin.from("profiles").select("id").eq("username", username).maybeSingle();
  if (esiste) throw new Problema("Questo nome utente è già usato: scegline un altro");

  const password = passwordTemporanea();
  const { data: creato, error: errUtente } = await admin.auth.admin.createUser({
    email: `${username}@${DOMINIO_UTENTI}`,
    password,
    email_confirm: true,
  });
  if (errUtente || !creato.user) {
    console.error(errUtente);
    throw new Problema("Non sono riuscito a creare l'account. Riprova.", 500);
  }

  const { error: errProfilo } = await admin.from("profiles").insert({
    id: creato.user.id,
    username, nome, cognome, reparto,
    negozio_id: negozio,
    ruolo,
    line_manager_id: lineManager,
    deve_cambiare_password: true,
  });
  if (errProfilo) {
    // Se il profilo non si salva, tolgo anche l'utente: niente account a metà
    await admin.auth.admin.deleteUser(creato.user.id);
    console.error(errProfilo);
    throw new Problema("Non sono riuscito a salvare il profilo. Riprova.", 500);
  }

  await registra(admin, io.id, "crea_utente", creato.user.id, { ruolo, negozio });
  return risposta({ id: creato.user.id, username, password });
});
