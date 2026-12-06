// Piccoli strumenti per l'interfaccia

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Rende sicuro un testo prima di metterlo nell'HTML
export const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Messaggio breve in basso (salvataggi, errori)
export function avviso(testo, tipo = "ok") {
  const d = document.createElement("div");
  d.className = "avviso " + tipo;
  d.setAttribute("role", tipo === "errore" ? "alert" : "status");
  d.textContent = testo;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), tipo === "errore" ? 5000 : 2600);
}

// Finestra sopra la pagina. Restituisce l'elemento della finestra.
export function finestra(html) {
  chiudiFinestra();
  const fondo = document.createElement("div");
  fondo.className = "finestra";
  fondo.id = "finestra";
  fondo.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`;
  fondo.addEventListener("click", (e) => {
    if (e.target === fondo || e.target.closest("[data-chiudi]")) chiudiFinestra();
  });
  document.body.appendChild(fondo);
  const primo = fondo.querySelector("input, select, textarea, button");
  if (primo) primo.focus();
  return fondo.firstElementChild;
}
export function chiudiFinestra() {
  document.getElementById("finestra")?.remove();
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") chiudiFinestra();
});

// Disattiva un pulsante mentre lavora, poi lo riattiva
export async function mentre(pulsante, lavoro) {
  const testo = pulsante.textContent;
  pulsante.disabled = true;
  pulsante.textContent = "Attendi…";
  try {
    return await lavoro();
  } finally {
    pulsante.disabled = false;
    pulsante.textContent = testo;
  }
}

export const nomeCompleto = (p) => [p?.nome, p?.cognome].filter(Boolean).join(" ");
