// Strumenti comuni alle funzioni protette di Ganbaru.
// Le funzioni girano su Supabase e sono le uniche a usare la service role key,
// che Supabase mette a disposizione da sola: non è scritta da nessuna parte nel codice.

import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";

// Dominio interno per gli indirizzi email derivati dal nome utente.
// ".invalid" è riservato: non esiste e non riceve mai mail. Non si mostra mai all'utente.
export const DOMINIO_UTENTI = "utenti.ganbaru.invalid";

export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function risposta(corpo: unknown, stato = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status: stato,
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8" },
  });
}

// Errore con un messaggio comprensibile da mostrare nel sito
export class Problema extends Error {
  constructor(public messaggio: string, public stato = 400) {
    super(messaggio);
  }
}

export type Profilo = {
  id: string;
  username: string;
  nome: string;
  cognome: string;
  negozio_id: string;
  ruolo: "team" | "manager" | "admin";
  vede_tutti_i_negozi: boolean;
  line_manager_id: string | null;
  attivo: boolean;
};

export function clientAdmin(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL");
  const chiave = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !chiave) throw new Problema("Configurazione del server incompleta", 500);
  return createClient(url, chiave, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Chi sta chiamando? Il ruolo si legge sempre dal database.
export async function chiamante(req: Request, admin: SupabaseClient): Promise<Profilo> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) throw new Problema("Accesso richiesto", 401);
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new Problema("Sessione scaduta: entra di nuovo", 401);
  const p = await profilo(admin, data.user.id);
  if (!p || !p.attivo) throw new Problema("Account non attivo", 403);
  return p;
}

export async function profilo(admin: SupabaseClient, id: string): Promise<Profilo | null> {
  const { data, error } = await admin
    .from("profiles")
    .select("id, username, nome, cognome, negozio_id, ruolo, vede_tutti_i_negozi, line_manager_id, attivo")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Problema("Errore nel leggere il profilo", 500);
  return data as Profilo | null;
}

// Stessa regola usata dal database (funzione puo_gestire_da)
export async function puoGestire(admin: SupabaseClient, chi: string, persona: string): Promise<boolean> {
  const { data, error } = await admin.rpc("puo_gestire_da", { chi, persona });
  if (error) throw new Problema("Errore nel controllo dei permessi", 500);
  return data === true;
}

// Password temporanea: 10 caratteri facili da leggere e dettare (niente 0/O, 1/l/I)
export function passwordTemporanea(): string {
  const alfabeto = "abcdefghjkmnpqrstuvwxyz23456789";
  const byte = new Uint32Array(10);
  crypto.getRandomValues(byte);
  const c = Array.from(byte, (n) => alfabeto[n % alfabeto.length]).join("");
  return c.slice(0, 5) + "-" + c.slice(5);
}

export async function registra(
  admin: SupabaseClient,
  chi: string,
  azione: string,
  suChi: string | null,
  dettagli: Record<string, unknown> = {},
) {
  await admin.from("audit_log").insert({ chi, azione, su_chi: suChi, dettagli });
}

export async function leggiCorpo(req: Request): Promise<Record<string, unknown>> {
  try {
    const c = await req.json();
    if (c && typeof c === "object") return c as Record<string, unknown>;
  } catch (_) { /* corpo vuoto o non valido */ }
  throw new Problema("Richiesta non valida");
}

// Avvolge una funzione: gestisce CORS, metodo ed errori
export function servi(gestore: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (req.method !== "POST") return risposta({ errore: "Metodo non consentito" }, 405);
    try {
      return await gestore(req);
    } catch (e) {
      if (e instanceof Problema) return risposta({ errore: e.messaggio }, e.stato);
      console.error(e);
      return risposta({ errore: "Qualcosa non ha funzionato. Riprova tra poco." }, 500);
    }
  });
}

export const testo = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";
