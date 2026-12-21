// Small touches that make the pages feel alive: numbers that count up, chart tooltips,
// the year strip that explains each month, keyboard arrows for the guided tour.
const MESI = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const fermo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function attivaVivo(radice = document) {
  contaNumeri(radice);
  suggerimenti(radice);
  anno(radice);
}

// Tiles: the number counts up from zero
function contaNumeri(radice) {
  if (fermo()) return;
  for (const el of radice.querySelectorAll(".tessera-valore")) {
    const nodo = el.firstChild;
    if (!nodo || nodo.nodeType !== 3) continue;
    const testo = nodo.textContent.trim();
    if (!/^\d+([.,]\d+)?$/.test(testo)) continue;
    const fine = Number(testo.replace(",", "."));
    const decimali = (testo.split(/[.,]/)[1] || "").length;
    const inizio = performance.now();
    const passo = (t) => {
      const k = Math.min(1, (t - inizio) / 700);
      const v = fine * (1 - Math.pow(1 - k, 3));
      nodo.textContent = v.toFixed(decimali);
      if (k < 1) requestAnimationFrame(passo);
    };
    nodo.textContent = (0).toFixed(decimali);
    requestAnimationFrame(passo);
  }
}

// Line charts: a tooltip on every point
let tip;
function suggerimenti(radice) {
  for (const svg of radice.querySelectorAll(".grafico svg")) {
    svg.addEventListener("pointerover", (e) => {
      const c = e.target.closest("circle");
      if (!c) return;
      const t = c.querySelector("title");
      if (!tip) {
        tip = document.createElement("div");
        tip.className = "suggerimento";
        document.body.append(tip);
      }
      if (t && !c.dataset.testo) { c.dataset.testo = t.textContent; t.remove(); }
      tip.textContent = c.dataset.testo || "";
      const r = c.getBoundingClientRect();
      tip.style.left = `${r.left + r.width / 2 + scrollX}px`;
      tip.style.top = `${r.top + scrollY - 10}px`;
      tip.classList.add("visibile");
      c.classList.add("acceso");
    });
    svg.addEventListener("pointerout", (e) => {
      const c = e.target.closest("circle");
      if (!c) return;
      tip?.classList.remove("visibile");
      c.classList.remove("acceso");
    });
  }
}

// The year strip: tap a month to read what happens in it
function anno(radice) {
  for (const lista of radice.querySelectorAll(".anno-strip")) {
    const info = lista.nextElementSibling;
    lista.addEventListener("click", (e) => {
      const b = e.target.closest("[data-mese-anno]");
      if (!b || !info) return;
      const m = Number(b.dataset.meseAnno);
      lista.querySelectorAll("li").forEach((li) => li.classList.toggle("scelto", li.contains(b)));
      info.innerHTML = spiega(m);
    });
    info?.addEventListener("click", (e) => {
      const v = e.target.closest("[data-vai-mese]");
      if (!v) return;
      const sel = document.getElementById("mese-demo");
      if (!sel) return;
      sel.value = v.dataset.vaiMese;
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
}

function spiega(m) {
  const kickoff = (m - 1) % 3 === 0;
  const hansei = m === 6 || m === 12;
  const fineTrimestre = m % 3 === 0;
  const [tipo, testo] = kickoff
    ? ["Kaizen 90 kick-off", "The quarter starts. The team member proposes up to five goals, written as behaviours you can see; the line manager reviews them and they agree them together."]
    : hansei
      ? ["Hansei Review", "The team member self-assesses first. Then the line manager runs the review on behaviours, values and role, and shares it: strengths, areas of opportunity and a growth direction."]
      : ["Check-in", "Thirty minutes, four topics. The team member prepares and speaks first; the line manager adds the listening checklist, what they saw on the floor and the next steps."];
  const chiude = fineTrimestre ? '<p class="nota-grigia">End of the quarter: the Kaizen 90 goals are closed with their outcome.</p>' : "";
  const demo = document.getElementById("mese-demo") && document.body.classList.contains("in-demo") && m >= 10
    ? `<button type="button" class="pulsante piccolo" data-vai-mese="${m}">Go to ${MESI[m - 1]} in the demo</button>` : "";
  return `<div class="anno-spiega"><p><b>${MESI[m - 1]} · ${tipo}</b>${testo}</p>${chiude}${demo}</div>`;
}
