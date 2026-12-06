// Date e cicli di Ganbaru, sempre con il fuso orario di Roma

const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const MESI_LUNGHI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto",
  "settembre", "ottobre", "novembre", "dicembre"];

// Anno e mese di oggi a Roma: { anno: 2026, mese: 12 }
export function oggiRoma() {
  const parti = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "numeric" })
    .formatToParts(new Date());
  return {
    anno: Number(parti.find((p) => p.type === "year").value),
    mese: Number(parti.find((p) => p.type === "month").value),
  };
}

// Ciclo Kaizen 90 di un mese: i cicli iniziano a novembre, febbraio, maggio e agosto
export function cicloKaizen({ anno, mese } = oggiRoma()) {
  const inizi = [11, 8, 5, 2];
  let a = anno;
  let m = inizi.find((x) => mese >= x);
  if (!m) { m = 11; a = anno - 1; }
  return { anno: a, mese: m };
}

export function etichettaCiclo(c = cicloKaizen()) {
  const fine = new Date(c.anno, c.mese - 1 + 2, 1);
  return `Kaizen 90 · ${MESI[c.mese - 1]} ${c.anno} – ${MESI[fine.getMonth()]} ${fine.getFullYear()}`;
}

// Prossima Hansei Review: febbraio o agosto
export function prossimaHansei({ anno, mese } = oggiRoma()) {
  if (mese <= 2) return { anno, mese: 2 };
  if (mese <= 8) return { anno, mese: 8 };
  return { anno: anno + 1, mese: 2 };
}

export const etichettaMese = ({ anno, mese }) => `${MESI_LUNGHI[mese - 1]} ${anno}`;
