// Ganbaru dates and cycles (English demo: the site always simulates a month in 2027).
// Calendario:
//  - Kaizen 90 segue i trimestri: kick-off a gennaio, aprile, luglio, ottobre;
//  - Hansei Review a giugno e dicembre;
//  - check-in negli altri mesi: febbraio, marzo, maggio, agosto, settembre, novembre.

const MESI = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MESI_LUNGHI = ["January", "February", "March", "April", "May", "June", "July", "August",
  "September", "October", "November", "December"];

export const MESI_CHECKIN = [2, 3, 5, 8, 9, 11];
export const MESI_HANSEI = [6, 12];

// Modalità dimostrazione: solo per gli account che iniziano con "demo."
// il sito fa finta di essere in un mese diverso, per mostrare Ganbaru già in corso.
// Non cambia niente per gli account veri.
// Il mese cambia con i passi della demo (ottobre, novembre o dicembre 2027).
export const MESE_DEMO = { anno: 2027, mese: 11, giorno: 10 };
let demo = false;
// mese: il mese da simulare, oppure null per tornare alla data vera
export const impostaMeseDemo = (mese) => {
  demo = mese != null;
  if (demo) MESE_DEMO.mese = mese;
};
export const inDemo = () => demo;

// Anno e mese di oggi a Roma: { anno: 2027, mese: 1 }
export function oggiRoma() {
  if (demo) return { anno: MESE_DEMO.anno, mese: MESE_DEMO.mese };
  const parti = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "numeric" })
    .formatToParts(new Date());
  return {
    anno: Number(parti.find((p) => p.type === "year").value),
    mese: Number(parti.find((p) => p.type === "month").value),
  };
}

// Sposta un mese di n mesi (anche negativi)
export function sposta({ anno, mese }, n) {
  const t = anno * 12 + (mese - 1) + n;
  return { anno: Math.floor(t / 12), mese: (t % 12) + 1 };
}

// Ciclo Kaizen 90 di un mese: il trimestre che lo contiene
export function cicloKaizen({ anno, mese } = oggiRoma()) {
  return { anno, mese: Math.floor((mese - 1) / 3) * 3 + 1 };
}

export function etichettaCiclo(c = cicloKaizen()) {
  const fine = sposta(c, 2);
  return `Kaizen 90 · ${MESI[c.mese - 1]} – ${MESI[fine.mese - 1]} ${fine.anno}`;
}

// Prossima Hansei Review (o quella del mese in corso): giugno o dicembre
export function prossimaHansei({ anno, mese } = oggiRoma()) {
  return { anno, mese: mese <= 6 ? 6 : 12 };
}

// I due cicli chiusi da una Hansei: giugno → gennaio e aprile; dicembre → luglio e ottobre
export const cicliDellaHansei = (h) => [sposta(h, -5), sposta(h, -2)];

// Prossimo mese di check-in (o quello in corso)
export function prossimoCheckin(da = oggiRoma()) {
  let m = da;
  while (!MESI_CHECKIN.includes(m.mese)) m = sposta(m, 1);
  return m;
}

export const etichettaMese = ({ anno, mese }) => `${MESI_LUNGHI[mese - 1]} ${anno}`;
export const meseBreve = ({ anno, mese }) => `${MESI[mese - 1]} ${anno}`;

// Per il database: { anno: 2027, mese: 1 } → "2027-01-01" e viceversa
export const aData = ({ anno, mese }) => `${anno}-${String(mese).padStart(2, "0")}-01`;
export const daData = (s) => ({ anno: Number(s.slice(0, 4)), mese: Number(s.slice(5, 7)) });
export const stessoMese = (a, b) => a.anno === b.anno && a.mese === b.mese;

// Ganbaru parte a gennaio 2027: prima di allora si lavora sul primo ciclo
export const AVVIO = { anno: 2027, mese: 1 };
const prima = (a, b) => a.anno * 12 + a.mese < b.anno * 12 + b.mese;
export const primaDi = prima;

// Il "mese di Ganbaru": oggi, oppure gennaio 2027 se non siamo ancora partiti
export function oggiGanbaru() {
  const o = oggiRoma();
  return prima(o, AVVIO) ? AVVIO : o;
}

// Cicli in cui la persona può scrivere obiettivi:
// il ciclo in corso e, nell'ultimo mese, anche quello successivo
export function cicliScrivibili() {
  const o = oggiRoma();
  if (prima(o, AVVIO)) return [AVVIO];
  const c = cicloKaizen(o);
  return o.mese === c.mese + 2 ? [c, sposta(c, 3)] : [c];
}

// Un momento (check-in o Hansei) si prepara nel suo mese e nel mese prima
export function preparabile(momento) {
  const o = oggiRoma();
  return stessoMese(o, momento) || stessoMese(sposta(o, 1), momento);
}

// Elenco dei mesi da AVVIO fino a "fino" (compreso), dal più recente, che rispettano "filtro"
function mesiFinoA(fino, filtro) {
  const out = [];
  for (let m = fino; !prima(m, AVVIO); m = sposta(m, -1)) if (filtro(m)) out.push(m);
  return out;
}
export const cicliFinoA = (fino) => mesiFinoA(fino, (m) => (m.mese - 1) % 3 === 0);
export const checkinFinoA = (fino) => mesiFinoA(fino, (m) => MESI_CHECKIN.includes(m.mese));
export const hanseiFinoA = (fino) => mesiFinoA(fino, (m) => MESI_HANSEI.includes(m.mese));

// Oggi come data "2027-02-14", a Roma
export const oggiData = () => demo
  ? `${MESE_DEMO.anno}-${String(MESE_DEMO.mese).padStart(2, "0")}-${String(MESE_DEMO.giorno).padStart(2, "0")}`
  : new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
