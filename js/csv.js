// Export CSV per Excel: separatore punto e virgola, numeri con la virgola.
// Contiene solo i dati che chi è collegato può vedere (lo decidono le regole del database).
import { sb } from "./supabase.js";
import { nomeCompleto } from "./ui.js";
import { COMPORTAMENTI, VALORI, CATEGORIE, AVANZAMENTO, ESITO, mediaVoti } from "./contenuti.js";
import { oggiData } from "./date.js";

const STATI = { bozza: "Bozza", da_rivedere: "Da rivedere", approvato: "Approvato" };

function cella(v) {
  if (v == null) return "";
  let t = typeof v === "number" ? String(v).replace(".", ",") : String(v);
  // Excel non deve leggere una cella come formula
  if (/^[=+@\t\r]/.test(t) || /^-[^\d]/.test(t)) t = "'" + t;
  return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

function scarica(nome, righe) {
  const testo = "﻿" + righe.map((r) => r.map(cella).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([testo], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: nome });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const sn = (b) => (b ? "Sì" : "No");
const arrotonda = (n) => (n == null ? null : Math.round(n * 10) / 10);

// persone: elenco dei profili da includere (id, nome, cognome)
export async function esporta(tipo, persone) {
  const ids = persone.map((p) => p.id);
  const nome = (id) => nomeCompleto(persone.find((p) => p.id === id));
  const giorno = oggiData();
  if (!ids.length) return 0;

  if (tipo === "obiettivi") {
    const { data, error } = await sb.from("goals").select("*").in("person_id", ids).order("ciclo").order("creato_il");
    if (error) throw error;
    scarica(`Ganbaru_obiettivi_${giorno}.csv`, [
      ["Persona", "Ciclo", "Categoria", "Obiettivo", "Perché", "Indicatore", "Prova", "Scadenza", "Tappe", "Supporto",
        "Valore", "Stato", "Avanzamento", "Esito", "Nota sull'esito", "Modificato a metà ciclo"],
      ...data.map((g) => [nome(g.person_id), g.ciclo, CATEGORIE[g.categoria]?.t, g.obiettivo, g.perche, g.indicatore, g.prova,
        g.scadenza, g.tappe, g.supporto, g.valore, STATI[g.stato], AVANZAMENTO[g.avanzamento] || "", ESITO[g.esito] || "",
        g.nota_esito, sn(g.modificato_meta_ciclo)]),
    ]);
    return data.length;
  }

  if (tipo === "checkin") {
    const { data, error } = await sb.from("checkins").select("*").in("person_id", ids).order("mese");
    if (error) throw error;
    scarica(`Ganbaru_checkin_${giorno}.csv`, [
      ["Persona", "Mese", "Data", "Budget %", "UPT", "ATV", "Checklist ascolto", "Attitude", "Note", "Prossimi passi", "Fatto", "Condiviso"],
      ...data.map((c) => [nome(c.person_id), c.mese, c.data, c.budget_pct, c.upt, c.atv, c.ascolto_media, c.attitude,
        c.note, c.prossimi_passi, sn(c.fatto), sn(c.condiviso)]),
    ]);
    return data.length;
  }

  if (tipo === "hansei") {
    const { data, error } = await sb.from("hansei").select("*").in("person_id", ids).order("periodo");
    if (error) throw error;
    const voci = [...COMPORTAMENTI.map((x) => ["comportamenti", x]), ...VALORI.map((x) => ["valori", x])];
    scarica(`Ganbaru_hansei_${giorno}.csv`, [
      ["Persona", "Periodo", "Data", "Media", ...voci.map(([, x]) => x.t), "Job description", "Bilancio", "Punto di forza 1",
        "Punto di forza 2", "Aree di opportunità", "Direzione di crescita", "Spunti per il prossimo Kaizen 90", "Fatta", "Condivisa"],
      ...data.map((h) => [nome(h.person_id), h.periodo, h.data, arrotonda(mediaVoti(h.voti)),
        ...voci.map(([g, x]) => h.voti?.[g]?.[x.k]?.v ?? ""), h.voti?.job_description?.v ?? "", h.bilancio, h.forza_1, h.forza_2,
        (h.opportunita || []).filter((o) => o?.area).map((o) => [o.area, o.azione, o.supporto].filter(Boolean).join(" · ")).join(" | "),
        h.direzione, h.spunti, sn(h.fatta), sn(h.condivisa)]),
    ]);
    return data.length;
  }
  return 0;
}
