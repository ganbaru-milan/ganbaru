// CSV export for Excel (English demo: fictional data only).
import { sb } from "./supabase.js";
import { nomeCompleto } from "./ui.js";
import { COMPORTAMENTI, VALORI, CATEGORIE, AVANZAMENTO, ESITO, mediaVoti } from "./contenuti.js";
import { oggiData } from "./date.js";
import { nomeNegozio } from "./app.js";

const STATI = { bozza: "Draft", da_rivedere: "To review", approvato: "Approved" };
const RUOLI = { team: "Team", manager: "Manager", admin: "Admin" };
const sn = (b) => (b ? "Yes" : "No");
const arrotonda = (n) => (n == null ? null : Math.round(n * 10) / 10);
const VOCI = [...COMPORTAMENTI.map((x) => ["comportamenti", x]), ...VALORI.map((x) => ["valori", x])];
const voto = (voti, g, k) => voti?.[g]?.[k]?.v ?? "";

// The columns of each data type: [header, value]
const COLONNE = {
  obiettivi: [
    ["Cycle", (g) => g.ciclo], ["Category", (g) => CATEGORIE[g.categoria]?.t], ["Goal", (g) => g.obiettivo],
    ["Why", (g) => g.perche], ["Indicator", (g) => g.indicatore], ["Evidence", (g) => g.prova], ["Deadline", (g) => g.scadenza],
    ["Milestones", (g) => g.tappe], ["Support", (g) => g.supporto], ["Value", (g) => g.valore], ["Status", (g) => STATI[g.stato]],
    ["Progress", (g) => AVANZAMENTO[g.avanzamento] || ""], ["Outcome", (g) => ESITO[g.esito] || ""],
    ["Outcome note", (g) => g.nota_esito], ["Line manager note", (g) => g.nota_manager],
    ["Changed mid-cycle", (g) => sn(g.modificato_meta_ciclo)],
  ],
  preparazioni: [
    ["Month", (p) => p.mese], ["View of the month", (p) => p.visione], ["Behaviours and values", (p) => p.attitude],
    ["Goal status", (p) => Object.values(p.stati_obiettivi || {}).map((s) => AVANZAMENTO[s] || s).join(", ")],
    ["What they need", (p) => p.bisogno], ["Sent", (p) => sn(p.inviata)],
  ],
  checkin: [
    ["Month", (c) => c.mese], ["Date", (c) => c.data],
    ["Listening checklist", (c) => c.ascolto_media], ["Behaviours and values", (c) => c.attitude], ["Notes", (c) => c.note],
    ["Next steps", (c) => c.prossimi_passi], ["Done", (c) => sn(c.fatto)], ["Shared", (c) => sn(c.condiviso)],
  ],
  autovalutazioni: [
    ["Period", (a) => a.periodo], ["Average", (a) => arrotonda(mediaVoti(a.voti))],
    ...VOCI.map(([g, x]) => [x.t, (a) => voto(a.voti, g, x.k)]),
    ["Job description", (a) => a.voti?.job_description?.v ?? ""],
    ["Proud of", (a) => a.orgoglio], ["Wants to grow in", (a) => a.crescita], ["Needs", (a) => a.bisogno],
    ["Sent", (a) => sn(a.inviata)],
  ],
  hansei: [
    ["Period", (h) => h.periodo], ["Date", (h) => h.data], ["Average", (h) => arrotonda(mediaVoti(h.voti))],
    ...VOCI.map(([g, x]) => [x.t, (h) => voto(h.voti, g, x.k)]),
    ["Job description", (h) => h.voti?.job_description?.v ?? ""], ["Summary", (h) => h.bilancio],
    ["Strength 1", (h) => h.forza_1], ["Strength 2", (h) => h.forza_2],
    ["Areas of opportunity", (h) => (h.opportunita || []).filter((o) => o?.area)
      .map((o) => [o.area, o.azione, o.supporto].filter(Boolean).join(" · ")).join(" | ")],
    ["Growth direction", (h) => h.direzione], ["Ideas for the next Kaizen 90", (h) => h.spunti],
    ["Done", (h) => sn(h.fatta)], ["Shared", (h) => sn(h.condivisa)],
  ],
};

// Tables and order for the team export
const TABELLE = {
  obiettivi: ["goals", "ciclo"], preparazioni: ["checkin_preparazioni", "mese"], checkin: ["checkins", "mese"],
  autovalutazioni: ["hansei_autovalutazioni", "periodo"], hansei: ["hansei", "periodo"],
};
export const TIPI = {
  obiettivi: "Kaizen 90 goals", preparazioni: "Check-in preparations", checkin: "Check-ins",
  autovalutazioni: "Hansei self-assessments", hansei: "Hansei Reviews",
};

function cella(v) {
  if (v == null) return "";
  let t = String(v);
  // Excel must not read a cell as a formula
  if (/^[=+@\t\r]/.test(t) || /^-[^\d]/.test(t)) t = "'" + t;
  return /[,"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

function scarica(nome, righe) {
  const testo = "﻿" + righe.map((r) => r.map(cella).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([testo], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: nome });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Team export. persone: profiles to include
export async function esporta(tipo, persone) {
  const ids = persone.map((p) => p.id);
  if (!ids.length || !TABELLE[tipo]) return 0;
  const [tabella, ordine] = TABELLE[tipo];
  const { data, error } = await sb.from(tabella).select("*").in("person_id", ids).order(ordine);
  if (error) throw error;
  const nome = (id) => nomeCompleto(persone.find((p) => p.id === id));
  scarica(`Ganbaru_${tipo}_${oggiData()}.csv`, [
    ["Person", ...COLONNE[tipo].map(([t]) => t)],
    ...data.map((r) => [nome(r.person_id), ...COLONNE[tipo].map(([, f]) => f(r))]),
  ]);
  return data.length;
}

// All of one person's data in one file (admin only)
export async function esportaPersona(id) {
  const { data, error } = await sb.rpc("esporta_persona", { persona: id });
  if (error) throw error;
  const p = data.profilo;
  const righe = [
    ["GANBARU · PERSONAL DATA"], ["Downloaded on", oggiData()], [],
    ["PROFILE"],
    ["First name", p.nome], ["Last name", p.cognome], ["Username", p.username], ["Department", p.reparto],
    ["Store", nomeNegozio(p.negozio_id) || p.negozio_id], ["Role", RUOLI[p.ruolo]], ["Active account", sn(p.attivo)], ["Created on", String(p.creato_il).slice(0, 10)],
  ];
  for (const [tipo, chiave] of [["obiettivi", "obiettivi"], ["preparazioni", "preparazioni"], ["checkin", "checkin"],
    ["autovalutazioni", "autovalutazioni"], ["hansei", "hansei"]]) {
    const elenco = data[chiave] || [];
    righe.push([], [TIPI[tipo].toUpperCase()]);
    if (!elenco.length) {
      righe.push(["No data"]);
      continue;
    }
    righe.push(COLONNE[tipo].map(([t]) => t), ...elenco.map((r) => COLONNE[tipo].map(([, f]) => f(r))));
  }
  scarica(`Ganbaru_${p.username}_${oggiData()}.csv`, righe);
}
