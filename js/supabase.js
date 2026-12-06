// Collegamento a Supabase. La libreria arriva da CDN con versione fissata.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";
import { SUPABASE_URL, SUPABASE_CHIAVE_PUBBLICA, DOMINIO_UTENTI } from "./config.js";

export const configurato = !SUPABASE_CHIAVE_PUBBLICA.startsWith("DA_");

export const sb = createClient(SUPABASE_URL, configurato ? SUPABASE_CHIAVE_PUBBLICA : "x", {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: "ganbaru.sessione" },
});

export const emailDaUsername = (u) => `${String(u).trim().toLowerCase()}@${DOMINIO_UTENTI}`;

// Chiama una funzione protetta e restituisce i dati, oppure lancia un Error
// con un messaggio comprensibile.
export async function funzione(nome, corpo) {
  const { data, error } = await sb.functions.invoke(nome, { body: corpo });
  if (!error) return data;
  let messaggio = "Qualcosa non ha funzionato. Riprova tra poco.";
  try {
    const dettaglio = await error.context.json();
    if (dettaglio?.errore) messaggio = dettaglio.errore;
  } catch (_) {
    if (error.name === "FunctionsFetchError") messaggio = "Connessione assente. Controlla la rete e riprova.";
  }
  throw new Error(messaggio);
}

// Traduce gli errori del database in frasi chiare
export function messaggioErrore(error) {
  const m = String(error?.message || error || "");
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return "Connessione assente. Controlla la rete e riprova.";
  if (/row-level security|permission denied/i.test(m)) return "Non hai il permesso per questa operazione.";
  if (/JWT|session/i.test(m)) return "Sessione scaduta: entra di nuovo.";
  // I messaggi scritti da noi nel database sono già in italiano
  if (/[àèéìòù]|Massimo|Solo |Non |Il line manager|Questo obiettivo/.test(m)) return m;
  return "Qualcosa non ha funzionato. Riprova tra poco.";
}
