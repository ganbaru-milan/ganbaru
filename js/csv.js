// Export CSV per Excel: separatore punto e virgola, numeri con la virgola.
// L'export del team contiene solo i dati che chi è collegato può vedere
// (lo decidono le regole del database). L'export completo di una persona
// è solo per l'admin e passa da una funzione del database che lo registra.
import { sb } from "./supabase.js";
import { nomeCompleto } from "./ui.js";
import { COMPORTAMENTI, VALORI, CATEGORIE, AVANZAMENTO, ESITO, mediaVoti } from "./contenuti.js";
import { oggiData } from "./date.js";
import { nomeNegozio } from "./app.js";

const STATI = { bozza: "Bozza", da_rivedere: "Da rivedere", approvato: "Approvato" };
const RUOLI = { team: "Team", manager: "Manager", admin: "Admin" };
const sn = (b) => (b ? "Sì" : "No");
const arrotonda = (n) => (n == null ? null : Math.round(n * 10) / 10);
const VOCI = [...COMPORTAMENTI.map((x) => ["comportamenti", x]), ...VALORI.map((x) => ["valori", x])];
const voto = (voti, g, k) => voti?.[g]?.[k]?.v ?? "";

// Le colonne di ogni tipo di dato: [intestazione, valore]
const COLONNE = {
  obiettivi: [
    ["Ciclo", (g) => g.ciclo], ["Categoria", (g) => CATEGORIE[g.categoria]?.t], ["Obiettivo", (g) => g.obiettivo],
    ["Perché", (g) => g.perche], ["Indicatore", (g) => g.indicatore], ["Prova", (g) => g.prova], ["Scadenza", (g) => g.scadenza],
    ["Tappe", (g) => g.tappe], ["Supporto", (g) => g.supporto], ["Valore", (g) => g.valore], ["Stato", (g) => STATI[g.stato]],
    ["Avanzamento", (g) => AVANZAMENTO[g.avanzamento] || ""], ["Esito", (g) => ESITO[g.esito] || ""],
    ["Nota sull'esito", (g) => g.nota_esito], ["Nota del manager", (g) => g.nota_manager],
    ["Modificato a metà ciclo", (g) => sn(g.modificato_meta_ciclo)],
  ],
  preparazioni: [
    ["Mese", (p) => p.mese], ["Visione del mese", (p) => p.visione], ["Budget %", (p) => p.budget_pct], ["UPT", (p) => p.upt],
    ["ATV", (p) => p.atv], ["Attitude", (p) => p.attitude],
    ["Stato degli obiettivi", (p) => Object.values(p.stati_obiettivi || {}).map((s) => AVANZAMENTO[s] || s).join(", ")],
    ["Di cosa ha bisogno", (p) => p.bisogno], ["Inviata", (p) => sn(p.inviata)],
  ],
  checkin: [
    ["Mese", (c) => c.mese], ["Data", (c) => c.data], ["Budget %", (c) => c.budget_pct], ["UPT", (c) => c.upt], ["ATV", (c) => c.atv],
    ["Checklist ascolto", (c) => c.ascolto_media], ["Attitude", (c) => c.attitude], ["Note", (c) => c.note],
    ["Prossimi passi", (c) => c.prossimi_passi], ["Fatto", (c) => sn(c.fatto)], ["Condiviso", (c) => sn(c.condiviso)],
  ],
  autovalutazioni: [
    ["Periodo", (a) => a.periodo], ["Media", (a) => arrotonda(mediaVoti(a.voti))],
    ...VOCI.map(([g, x]) => [x.t, (a) => voto(a.voti, g, x.k)]),
    ["Di cosa è orgoglioso", (a) => a.orgoglio], ["Dove vuole crescere", (a) => a.crescita], ["Cosa gli serve", (a) => a.bisogno],
    ["Inviata", (a) => sn(a.inviata)],
  ],
  hansei: [
    ["Periodo", (h) => h.periodo], ["Data", (h) => h.data], ["Media", (h) => arrotonda(mediaVoti(h.voti))],
    ...VOCI.map(([g, x]) => [x.t, (h) => voto(h.voti, g, x.k)]),
    ["Job description", (h) => h.voti?.job_description?.v ?? ""], ["Bilancio", (h) => h.bilancio],
    ["Punto di forza 1", (h) => h.forza_1], ["Punto di forza 2", (h) => h.forza_2],
    ["Aree di opportunità", (h) => (h.opportunita || []).filter((o) => o?.area)
      .map((o) => [o.area, o.azione, o.supporto].filter(Boolean).join(" · ")).join(" | ")],
    ["Direzione di crescita", (h) => h.direzione], ["Spunti per il prossimo Kaizen 90", (h) => h.spunti],
    ["Fatta", (h) => sn(h.fatta)], ["Condivisa", (h) => sn(h.condivisa)],
  ],
};

// Tabelle e ordine per l'export del team
const TABELLE = {
  obiettivi: ["goals", "ciclo"], preparazioni: ["checkin_preparazioni", "mese"], checkin: ["checkins", "mese"],
  autovalutazioni: ["hansei_autovalutazioni", "periodo"], hansei: ["hansei", "periodo"],
};
export const TIPI = {
  obiettivi: "Obiettivi Kaizen 90", preparazioni: "Preparazioni dei check-in", checkin: "Check-in",
  autovalutazioni: "Autovalutazioni Hansei", hansei: "Hansei Review",
};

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

// Export del team. persone: profili da includere (id, nome, cognome)
export async function esporta(tipo, persone) {
  const ids = persone.map((p) => p.id);
  if (!ids.length || !TABELLE[tipo]) return 0;
  const [tabella, ordine] = TABELLE[tipo];
  const { data, error } = await sb.from(tabella).select("*").in("person_id", ids).order(ordine);
  if (error) throw error;
  const nome = (id) => nomeCompleto(persone.find((p) => p.id === id));
  scarica(`Ganbaru_${tipo}_${oggiData()}.csv`, [
    ["Persona", ...COLONNE[tipo].map(([t]) => t)],
    ...data.map((r) => [nome(r.person_id), ...COLONNE[tipo].map(([, f]) => f(r))]),
  ]);
  return data.length;
}

// Tutti i dati di una persona in un solo file, una sezione dopo l'altra (solo admin)
export async function esportaPersona(id) {
  const { data, error } = await sb.rpc("esporta_persona", { persona: id });
  if (error) throw error;
  const p = data.profilo;
  const righe = [
    ["GANBARU · DATI DI UNA PERSONA"], ["Scaricato il", oggiData()], [],
    ["PROFILO"],
    ["Nome", p.nome], ["Cognome", p.cognome], ["Nome utente", p.username], ["Reparto", p.reparto],
    ["Negozio", nomeNegozio(p.negozio_id) || p.negozio_id], ["Ruolo", RUOLI[p.ruolo]], ["Account attivo", sn(p.attivo)], ["Creato il", String(p.creato_il).slice(0, 10)],
  ];
  for (const [tipo, chiave] of [["obiettivi", "obiettivi"], ["preparazioni", "preparazioni"], ["checkin", "checkin"],
    ["autovalutazioni", "autovalutazioni"], ["hansei", "hansei"]]) {
    const elenco = data[chiave] || [];
    righe.push([], [TIPI[tipo].toUpperCase()]);
    if (!elenco.length) {
      righe.push(["Nessun dato"]);
      continue;
    }
    righe.push(COLONNE[tipo].map(([t]) => t), ...elenco.map((r) => COLONNE[tipo].map(([, f]) => f(r))));
  }
  scarica(`Ganbaru_${p.username}_${oggiData()}.csv`, righe);
}
