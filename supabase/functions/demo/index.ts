// Solo per la dimostrazione: funziona esclusivamente con gli account "demo." del negozio "demo".
// - "entra": passa a un altro account demo senza password (per mostrare manager e team);
// - "ricomincia": svuota il percorso di demo.luca e prepara le sue bozze;
// - "prepara": prepara le bozze del manager (check-in o Hansei) quando la demo arriva a quel punto.
// Persone e testi inventati. Da cancellare insieme agli account demo dopo la dimostrazione.

import { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import { chiamante, clientAdmin, DOMINIO_UTENTI, leggiCorpo, Problema, registra, risposta, servi, testo } from "../_shared/comune.ts";

const NEGOZIO_DEMO = "demo";
const ACCOUNT = ["demo.manager", "demo.luca", "demo.giulia"];
const DAL_VIVO = "demo.luca";
const CICLO = "2027-10-01";
const MESE_CHECKIN = "2027-11-01";
const PERIODO_HANSEI = "2027-12-01";

const COMPORTAMENTI = ["risultati", "cliente", "team", "energia", "proattivita"];
const VALORI = ["ownership", "respect", "teamwork", "integrity", "courage", "innovation"];

// voti: 5 comportamenti, poi 6 valori, poi (se c'è) la job description
function voti(lista: number[], esempi: Record<string, string>) {
  const v: Record<string, unknown> = { comportamenti: {}, valori: {} };
  let i = 0;
  for (const k of COMPORTAMENTI) (v.comportamenti as Record<string, unknown>)[k] = { v: lista[i++], es: esempi[k] ?? "" };
  for (const k of VALORI) (v.valori as Record<string, unknown>)[k] = { v: lista[i++], es: esempi[k] ?? "" };
  if (lista.length > i) v.job_description = { v: lista[i], es: "" };
  return v;
}

async function controlla(azione: PromiseLike<{ error: unknown }>) {
  const { error } = await azione;
  if (error) {
    console.error(error);
    throw new Problema("Non sono riuscito a preparare la demo. Riprova.", 500);
  }
}

async function luca(admin: SupabaseClient) {
  const { data: p } = await admin.from("profiles").select("id, negozio_id, line_manager_id").eq("username", DAL_VIVO).maybeSingle();
  if (!p || p.negozio_id !== NEGOZIO_DEMO) throw new Problema("Persona della demo non trovata", 404);
  return p as { id: string; line_manager_id: string | null };
}

// Svuota il percorso di Luca e prepara le sue bozze (obiettivi, check-in, autovalutazione)
async function ricomincia(admin: SupabaseClient) {
  const l = await luca(admin);
  for (const tabella of ["hansei", "hansei_autovalutazioni", "checkins", "checkin_preparazioni", "goals"]) {
    await controlla(admin.from(tabella).delete().eq("person_id", l.id));
  }
  const comune = { person_id: l.id, ciclo: CICLO, stato: "bozza", scadenza: "2027-12-31", test: [true, true, true, true, true] };
  const { data: obiettivi, error } = await admin.from("goals").insert([
    { ...comune, categoria: "personal", obiettivo: "Imparo a presentare la nuova collezione in inglese",
      perche: "Tanti clienti sono turisti e voglio seguirli da solo, senza chiedere aiuto.",
      indicatore: "Da 2 a 6 modelli presentati in inglese", prova: "Prova con la manager al brief del venerdì.",
      tappe: "Ottobre: 2 modelli. Novembre: 4. Dicembre: 6.", supporto: "Dieci minuti di prova a settimana con la manager.", valore: "Courage" },
    { ...comune, categoria: "business", obiettivo: "Propongo sempre un complemento quando chiudo una vendita",
      perche: "Il cliente esce con tutto quello che gli serve. Il negozio vuole portare l'UPT a 1,40 e io faccio la mia parte.",
      indicatore: "8 vendite su 10 osservate", prova: "Osservazione della manager sul piano, una volta a settimana.",
      tappe: "Ottobre: calze con ogni scarpa. Novembre: anche cura della scarpa. Dicembre: borse e accessori.", supporto: "Un role play al brief del lunedì.", valore: "Ownership" },
  ]).select("id");
  if (error || !obiettivi) {
    console.error(error);
    throw new Problema("Non sono riuscito a preparare la demo. Riprova.", 500);
  }
  const stati = Object.fromEntries(obiettivi.map((g: { id: string }) => [g.id, "in_linea"]));
  await controlla(admin.from("checkin_preparazioni").insert({
    person_id: l.id, mese: MESE_CHECKIN, inviata: false,
    visione: "Ottobre buono, tanti turisti. Voglio proporre il complemento anche quando c'è fila alla cassa.",
    attitude: "Teamwork: nei sabati più pieni ho preso i clienti in attesa per lasciare i colleghi liberi di chiudere.",
    bisogno: "Un po' di pratica in inglese prima dei weekend.",
    stati_obiettivi: stati,
  }));
  await controlla(admin.from("hansei_autovalutazioni").insert({
    person_id: l.id, periodo: PERIODO_HANSEI, inviata: false,
    voti: voti([3, 4, 4, 4, 3, 4, 4, 4, 4, 3, 3, 3], { cliente: "Seguo da solo i clienti stranieri", team: "Aiuto i colleghi nei sabati pieni" }),
    orgoglio: "I clienti stranieri che seguo da solo.", crescita: "Nel proporre il complemento a ogni vendita, anche nei momenti di picco.",
    bisogno: "Più momenti di prova con la manager.",
  }));
}

// Bozze del manager: si preparano solo quando la demo arriva a quel punto
async function prepara(admin: SupabaseClient, cosa: string) {
  const l = await luca(admin);
  if (cosa === "checkin") {
    const { data: c } = await admin.from("checkins").select("id").eq("person_id", l.id).eq("mese", MESE_CHECKIN).maybeSingle();
    if (c) return;
    const { data: p } = await admin.from("checkin_preparazioni").select("*").eq("person_id", l.id).eq("mese", MESE_CHECKIN).maybeSingle();
    await controlla(admin.from("checkins").insert({
      person_id: l.id, mese: MESE_CHECKIN, manager_id: l.line_manager_id, fatto: false, condiviso: false,
      ascolto_media: 4.1, stati_obiettivi: p?.stati_obiettivi ?? {},
      attitude: "Courage: si propone da solo con i clienti stranieri. Teamwork: nei picchi prende i clienti in attesa.",
      note: "Punto di forza: accoglienza del cliente. Area di opportunità: il complemento quando c'è fila alla cassa.",
      prossimi_passi: "Complemento in ogni vendita anche nei picchi; due modelli nuovi in inglese entro fine mese.",
    }));
    // I numeri del negozio di novembre, se non ci sono: servono solo come verifica
    const { data: n } = await admin.from("numeri_negozio").select("mese").eq("negozio_id", NEGOZIO_DEMO).eq("mese", MESE_CHECKIN).maybeSingle();
    if (!n) {
      await controlla(admin.from("numeri_negozio").insert({ negozio_id: NEGOZIO_DEMO, mese: MESE_CHECKIN, budget_pct: 102, upt: 1.32, atv: 224 }));
    }
    return;
  }
  if (cosa === "hansei") {
    // Fine trimestre: esiti dei Kaizen 90 approvati, se non ci sono già
    const { data: gs } = await admin.from("goals").select("id, categoria, esito").eq("person_id", l.id)
      .eq("ciclo", CICLO).eq("stato", "approvato");
    for (const g of gs ?? []) {
      if (g.esito) continue;
      const raggiunto = g.categoria === "personal";
      await controlla(admin.from("goals").update({
        esito: raggiunto ? "raggiunto" : "parziale", avanzamento: null,
        nota_esito: raggiunto ? "Sei modelli presentati in inglese, con sicurezza." : "Complemento proposto in 6 vendite su 10 osservate: buoni progressi, da consolidare nei momenti di picco.",
      }).eq("id", g.id));
    }
    const { data: h } = await admin.from("hansei").select("id").eq("person_id", l.id).eq("periodo", PERIODO_HANSEI).maybeSingle();
    if (h) return;
    await controlla(admin.from("hansei").insert({
      person_id: l.id, periodo: PERIODO_HANSEI, manager_id: l.line_manager_id, fatta: false, condivisa: false,
      voti: voti([4, 4, 4, 4, 3, 4, 4, 4, 4, 4, 3, 4], { cliente: "Segue i clienti stranieri dall'accoglienza alla cassa" }),
      bilancio: "Primo trimestre solido: un obiettivo raggiunto e uno parziale. Il coraggio con i clienti stranieri ha reso possibile il primo.",
      forza_1: "Accoglienza del cliente", forza_2: "Disponibilità con i colleghi",
      opportunita: [{ area: "Proattività", azione: "Proporre il complemento anche nei momenti di picco", supporto: "Role play di 10 minuti al brief" }],
      direzione: "Crescere nella relazione con il cliente e nella conoscenza del prodotto.",
      spunti: "Aprire ogni vendita con il P.I.C., come obiettivo business del prossimo ciclo.",
    }));
    return;
  }
  throw new Problema("Richiesta non valida");
}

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
    await ricomincia(admin);
    await registra(admin, io.id, "demo-ricomincia", null);
    return risposta({ ok: true });
  }

  if (azione === "prepara") {
    await prepara(admin, testo(corpo.cosa, 20));
    return risposta({ ok: true });
  }

  throw new Problema("Richiesta non valida");
});
