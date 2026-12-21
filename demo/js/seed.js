// The demo's fictional data: one store, one line manager and six team members.
// Nothing here refers to real people. The demo year is 2027 (October to December).

const COMPORTAMENTI = ["risultati", "cliente", "team", "energia", "proattivita"];
const VALORI = ["ownership", "respect", "teamwork", "integrity", "courage", "innovation"];

// scores: 5 behaviours, then 6 values, then (if present) the job description
export function voti(lista, esempi = {}) {
  const v = { comportamenti: {}, valori: {} };
  let i = 0;
  for (const k of COMPORTAMENTI) v.comportamenti[k] = { v: lista[i++], es: esempi[k] ?? "" };
  for (const k of VALORI) v.valori[k] = { v: lista[i++], es: esempi[k] ?? "" };
  if (lista.length > i) v.job_description = { v: lista[i], es: esempi.job_description ?? "" };
  return v;
}

const T = "2027-01-01T09:00:00.000Z";
const persona = (id, username, nome, cognome, ruolo = "team") => ({
  id, username, nome, cognome, reparto: ruolo === "team" ? "Sales floor" : "",
  negozio_id: "demo", ruolo, vede_tutti_i_negozi: false,
  line_manager_id: ruolo === "team" ? "p-laura" : null,
  attivo: true, deve_cambiare_password: false, creato_il: T, aggiornato_il: T,
});

const goal = (id, person_id, ciclo, categoria, obiettivo, altro = {}) => ({
  id, person_id, ciclo, categoria, obiettivo, perche: "", indicatore: "", prova: "", scadenza: null, tappe: "", supporto: "",
  valore: "", test: [true, true, true, true, true], stato: "approvato", avanzamento: null, esito: null, nota_esito: "",
  nota_manager: "", modificato_meta_ciclo: false, creato_il: ciclo + "T09:00:00.000Z", aggiornato_il: T, ...altro,
});

// Luca's starting drafts: the guided demo begins from here
export function bozzeLuca() {
  const comune = { person_id: "p-luca", ciclo: "2027-10-01", stato: "bozza", scadenza: "2027-12-31", test: [true, true, true, true, true] };
  return {
    goals: [
      goal("g-luca-1", "p-luca", "2027-10-01", "personal", "I learn to present the new collection in a second language", {
        ...comune, perche: "Many customers are tourists and I want to look after them on my own, without asking for help.",
        indicatore: "From 2 to 6 models presented in English", prova: "Practice with my line manager at the Friday brief.",
        tappe: "October: 2 models. November: 4. December: 6.", supporto: "Ten minutes of practice a week with my line manager.", valore: "Courage" }),
      goal("g-luca-2", "p-luca", "2027-10-01", "business", "I suggest an add-on, like socks or shoe care, in every sale", {
        ...comune, perche: "The customer leaves with everything they need. The store wants to bring UPT to 1.40 and I do my part.",
        indicatore: "8 out of 10 observed sales", prova: "My line manager observes me on the floor once a week.",
        tappe: "October: socks with every pair of shoes. November: shoe care too. December: bags and accessories.",
        supporto: "A role play at the Monday brief.", valore: "Ownership" }),
    ],
    preparazione: {
      id: "cp-luca-nov", person_id: "p-luca", mese: "2027-11-01", inviata: false,
      visione: "October went well overall. With tourists I feel much more confident: I presented my first two models in English without asking a colleague for help. Where I fell short: when the store is busy I rush to the till and forget the add-on. On the last two Saturdays I suggested socks or shoe care in only a few sales, so my business goal is behind where I want it to be.",
      attitude: "Teamwork: on the two busiest Saturdays I took the waiting customers so my colleagues could close their sales. Looking back, I could also have asked for help sooner when I got stuck looking for a size in the stockroom.",
      bisogno: "Ten minutes of language practice before the weekends, and a quick reminder at the brief on busy days to keep the add-on in mind. I would also like my line manager to watch one of my sales at peak time and tell me what I could do differently.",
      stati_obiettivi: { "g-luca-1": "in_linea", "g-luca-2": "a_rischio" },
      budget_pct: null, upt: null, atv: null, creato_il: T, aggiornato_il: T,
    },
    autovalutazione: {
      id: "ha-luca-dec", person_id: "p-luca", periodo: "2027-12-01", inviata: false,
      voti: voti([3, 4, 4, 4, 3, 4, 4, 4, 4, 3, 3, 3], {
        risultati: "My personal goal is done, but the add-on goal is only halfway: 6 out of 10 sales, not the 8 I set myself.",
        cliente: "I now welcome and serve international customers on my own, from the first question to the till.",
        team: "On busy Saturdays I take the waiting customers so my colleagues can close their sales.",
        energia: "I stay positive on long days, even if I tend to slow down at the end of the shift.",
        proattivita: "I wait to be told on stockroom tasks. I could step in earlier without being asked.",
        ownership: "I prepared the six models in English in my own time and asked for feedback on each one.",
        respect: "I give every customer the same attention, whether they buy or not.",
        teamwork: "I share with my shift what works with international customers.",
        integrity: "I follow the till and returns procedures even when there is a queue.",
        courage: "I still hesitate to suggest something extra when a customer seems in a hurry.",
        innovation: "I have not proposed new ideas yet. I would like to try a small add-on display near the till.",
        job_description: "I cover the basics of my role well. I still need support on stock and deliveries.",
      }),
      orgoglio: "Going from needing a colleague with every tourist to looking after international customers on my own. I presented all six models in English, as planned.",
      crescita: "The add-on: I reached 6 out of 10 sales, not 8. When the store is busy I focus on speed and forget it. I also want to be more proactive on stockroom tasks instead of waiting to be asked.",
      bisogno: "A short role play at the brief before the weekends, and feedback from my line manager right after a busy-hour sale, while it is still fresh.",
      creato_il: T, aggiornato_il: T,
    },
  };
}

export function datiIniziali() {
  const L = bozzeLuca();
  const gs = [];
  const ck = [];
  const prep = [];
  const autoAltri = [];
  const hanseiAltri = [];

  // ---- Giulia: a journey already well under way ----
  const G = "p-giulia";
  gs.push(
    goal("g-gi-11", G, "2027-01-01", "personal", "I learn the heritage story of our three icon models and tell it to customers", {
      indicatore: "3 models told with confidence", scadenza: "2027-03-31", valore: "Respect", esito: "raggiunto",
      nota_esito: "All three stories told naturally on the floor, observed twice." }),
    goal("g-gi-12", G, "2027-01-01", "business", "I welcome every customer within 30 seconds of entering my area", {
      indicatore: "9 out of 10 observed welcomes", scadenza: "2027-03-31", valore: "Teamwork", esito: "raggiunto",
      nota_esito: "Consistent welcome, even on busy afternoons." }),
    goal("g-gi-21", G, "2027-04-01", "personal", "I run two 15-minute product trainings at the morning brief", {
      indicatore: "From 0 to 2 trainings", scadenza: "2027-06-30", valore: "Ownership", esito: "raggiunto",
      nota_esito: "Two clear trainings on the summer arrivals, the team used them the same week." }),
    goal("g-gi-22", G, "2027-04-01", "business", "I suggest an add-on, like socks or shoe care, in every sale", {
      indicatore: "8 out of 10 observed sales", scadenza: "2027-06-30", valore: "Ownership", esito: "parziale",
      nota_esito: "6 out of 10: good progress, to be consolidated at peak times." }),
    goal("g-gi-31", G, "2027-07-01", "personal", "I coach our new joiner through the fitting service", {
      indicatore: "New joiner autonomous on fittings", scadenza: "2027-09-30", valore: "Teamwork", esito: "raggiunto",
      nota_esito: "Fully autonomous after five weeks." }),
    goal("g-gi-32", G, "2027-07-01", "business", "I keep my area to visual standard at every shift change", {
      indicatore: "Area checked at every shift change", scadenza: "2027-09-30", valore: "Integrity", esito: "raggiunto",
      nota_esito: "Area always ready for the next shift." }),
    goal("g-gi-41", G, "2027-10-01", "personal", "I prepare to open the store on my own", {
      perche: "I want to take on more responsibility in the store.", indicatore: "3 openings led with my line manager observing",
      prova: "Opening checklist signed off by my line manager.", scadenza: "2027-12-31",
      tappe: "October: opening checklist. November: 2 openings observed. December: 1 opening on my own.",
      supporto: "Shadowing two openings with my line manager.", valore: "Ownership", avanzamento: "in_linea" }),
    goal("g-gi-42", G, "2027-10-01", "business", "I collect feedback after every fitting and share 3 insights at the monthly team meeting", {
      perche: "What customers tell us helps the whole team sell better.", indicatore: "3 insights shared each month",
      prova: "Insights presented at the team meeting.", scadenza: "2027-12-31",
      tappe: "One insight per week, shared at the end of the month.", supporto: "Five minutes at the team meeting.",
      valore: "Innovation", avanzamento: "in_linea" }),
  );
  const checkinGiulia = [
    ["2027-02-01", 4.0, { "g-gi-11": "in_linea", "g-gi-12": "in_linea" }, "Respect: she listens before suggesting. Teamwork: she covers the fitting area when it gets busy.", "Strength: a warm, natural welcome. Area of opportunity: telling the product story with more confidence.", "Practise the heritage story of one model a week with a colleague."],
    ["2027-03-01", 4.2, { "g-gi-11": "raggiunto", "g-gi-12": "in_linea" }, "Courage: she now tells the heritage story to every interested customer.", "Strength: product storytelling. Area of opportunity: keeping the welcome consistent on busy afternoons.", "Close the first Kaizen 90 strongly and draft the next goals."],
    ["2027-05-01", 4.1, { "g-gi-21": "in_linea", "g-gi-22": "a_rischio" }, "Ownership: she prepared her first brief training without being asked.", "Strength: preparation. Area of opportunity: suggesting add-ons when the store is busy.", "A short role play on add-ons at the Monday brief."],
    ["2027-08-01", 4.4, { "g-gi-31": "in_linea", "g-gi-32": "in_linea" }, "Teamwork: she is patient and clear with the new joiner. Integrity: her area is always to standard.", "Strength: coaching others. Area of opportunity: delegating some tasks to the new joiner.", "Let the new joiner lead two fittings a day with her nearby."],
    ["2027-09-01", 4.3, { "g-gi-31": "raggiunto", "g-gi-32": "in_linea" }, "Energy: she keeps the team positive through the busy September weekends.", "Strength: positive energy. Area of opportunity: sharing what customers tell her with the team.", "Think about a business goal on customer feedback for October."],
  ];
  const prepGiulia = {
    "2027-02-01": ["A good start to the year: my welcome is warm and customers notice it. Where I am not there yet: when a customer asks about the history of a model I give short answers, because I am not sure of the details.", "Teamwork: I covered the fitting area on Saturday while two colleagues were on break.", "Time to study the heritage story of one model a week, and someone to practise it with."],
    "2027-03-01": ["I now tell the story of all three icon models and customers stay longer. On busy afternoons my welcome slips: sometimes customers wait more than a minute before I greet them, especially when I am at the fitting area.", "Courage: I told the heritage story to a group of eight tourists, even though I was nervous.", "Help to organise the floor on busy afternoons, so the entrance is never left uncovered."],
    "2027-05-01": ["My first training at the brief went well and the team used it the same day. The add-on is my weak point: I suggest it when the store is quiet, but at peak times I skip it to keep the queue moving. I am at about 5 out of 10, below the 8 I set myself.", "Ownership: I prepared the brief training at home without being asked.", "A role play on add-ons with a colleague, and a check from my line manager at peak time."],
    "2027-08-01": ["Coaching the new joiner is going well: she now handles most fittings. I notice that I tend to do things myself instead of letting her try, because it is faster. I need to step back more.", "Teamwork: I used the quiet hours to show the new joiner how to measure feet and suggest sizes.", "To agree with my line manager which tasks I can hand over to the new joiner."],
    "2027-09-01": ["A busy month with good energy in the team. Customers tell me a lot during fittings, but I keep it to myself, so it gets lost. I would like to turn it into something useful for the team.", "Energy: I kept the mood positive on the busy September weekends, even on double shifts.", "Five minutes at the team meeting to share what customers tell us."],
  };
  for (const [mese, ascolto, stati, attitude, note, passi] of checkinGiulia) {
    ck.push({ id: "c-gi-" + mese, person_id: G, mese, manager_id: "p-laura", data: mese.slice(0, 8) + "10", ascolto_media: ascolto,
      attitude, stati_obiettivi: stati, note, prossimi_passi: passi, fatto: true, condiviso: true,
      budget_pct: null, upt: null, atv: null, creato_il: T, aggiornato_il: T });
    prep.push({ id: "cp-gi-" + mese, person_id: G, mese, inviata: true, stati_obiettivi: stati,
      visione: prepGiulia[mese][0], attitude: prepGiulia[mese][1],
      bisogno: prepGiulia[mese][2], budget_pct: null, upt: null, atv: null, creato_il: T, aggiornato_il: T });
  }
  const autoGiulia = {
    id: "ha-gi-jun", person_id: G, periodo: "2027-06-01", inviata: true,
    voti: voti([4, 4, 3, 4, 3, 4, 4, 4, 4, 3, 3, 4], {
      risultati: "Three goals achieved out of four. The add-on stopped at 6 out of 10.",
      cliente: "I tell the heritage story to every interested customer.",
      team: "I ran two trainings, but I could share more of what I learn day to day.",
      energia: "I bring energy to the floor, also on long weekends.",
      proattivita: "I take the initiative on training, much less on the add-on at peak times.",
      ownership: "I prepared both trainings on my own.",
      respect: "The same care for every customer, also when the store is full.",
      teamwork: "I cover the fitting area whenever colleagues need it.",
      integrity: "My area is always to standard.",
      courage: "I still find it hard to suggest an add-on to a customer in a hurry.",
      innovation: "Few new ideas so far. I want to propose something on customer feedback.",
      job_description: "I cover my role fully and help others with theirs.",
    }),
    orgoglio: "The two trainings I ran for the team: they used them the same week. And telling the heritage story with confidence, which in January I could not do.",
    crescita: "The add-on at peak times: I stopped at 6 out of 10. I also take too much on myself instead of asking for help when the store is busy.",
    bisogno: "Feedback right after a sale, when it is still fresh, and a short role play on add-ons before the summer weekends.", creato_il: T, aggiornato_il: T,
  };
  const hanseiGiulia = {
    id: "h-gi-jun", person_id: G, periodo: "2027-06-01", manager_id: "p-laura", data: "2027-06-18",
    voti: voti([4, 4, 4, 4, 3, 4, 4, 4, 4, 4, 3, 4], { cliente: "Tells the heritage story naturally, customers stay longer", team: "Ran two brief trainings for the team" }),
    bilancio: "A strong first semester: three goals achieved and one partly achieved. Her preparation and her courage with customers made them possible.",
    forza_1: "Product storytelling", forza_2: "Preparation and ownership",
    opportunita: [{ area: "Proactivity", azione: "Suggest an add-on even when the store is busy", supporto: "A 10-minute role play at the brief" }],
    direzione: "Grow towards more responsibility in the store, starting from the people around her.",
    spunti: "A personal goal on coaching new joiners, a business goal on the visual standard of her area.",
    fatta: true, condivisa: true, creato_il: T, aggiornato_il: T,
  };

  // ---- The rest of the team in October ----
  gs.push(
    goal("g-sa-1", "p-sara", "2027-10-01", "personal", "I learn the care and materials of the leather collection", {
      stato: "da_rivedere", perche: "Customers often ask how to look after their shoes.", indicatore: "From 0 to 5 materials explained with confidence",
      prova: "A short product quiz with my line manager.", scadenza: "2027-12-15", tappe: "One material every two weeks.",
      supporto: "Ten minutes with my line manager on the floor.", valore: "Respect" }),
    goal("g-sa-2", "p-sara", "2027-10-01", "business", "I offer the fitting service to every customer trying on shoes", {
      stato: "da_rivedere", perche: "A good fitting is the start of a good experience.", indicatore: "9 out of 10 observed customers",
      prova: "My line manager observes me once a week.", scadenza: "2027-12-31", tappe: "October: 6 out of 10. November: 8. December: 9.",
      supporto: "A fitting refresher at the brief.", valore: "Teamwork" }),
    goal("g-ma-1", "p-marco", "2027-10-01", "personal", "I learn to manage the stockroom delivery on my own", { indicatore: "2 deliveries managed alone", scadenza: "2027-12-31", valore: "Ownership", avanzamento: "in_linea" }),
    goal("g-ma-2", "p-marco", "2027-10-01", "business", "I check sizes in the stockroom before telling a customer a product is sold out", { indicatore: "10 out of 10 observed requests", scadenza: "2027-12-31", valore: "Integrity", avanzamento: "in_linea" }),
    goal("g-ai-1", "p-aisha", "2027-10-01", "personal", "I present the new arrivals at one morning brief a month", { stato: "bozza", indicatore: "3 briefs in the quarter", scadenza: "2027-12-31", valore: "Courage" }),
    goal("g-to-1", "p-tom", "2027-10-01", "personal", "I improve my product knowledge on the accessories range", { indicatore: "Product quiz at least 9 out of 10", scadenza: "2027-12-15", valore: "Respect", avanzamento: "a_rischio" }),
    goal("g-to-2", "p-tom", "2027-10-01", "business", "I welcome every customer with a smile and an open question", { indicatore: "8 out of 10 observed welcomes", scadenza: "2027-12-31", valore: "Respect", avanzamento: "in_linea" }),
  );

  // ---- History for the rest of the team: Q3 goals, check-ins and the June review ----
  const MESI_STORIA = ["2027-02-01", "2027-03-01", "2027-05-01", "2027-08-01", "2027-09-01"];
  const storie = [
    { id: "p-sara", ascolto: [3.6, 3.8, 3.9, 4.0, 4.2], h: [4, 5, 4, 4, 3, 4, 5, 4, 4, 3, 3, 4],
      q3: [["personal", "I learn the size guide of every footwear line by heart", "raggiunto"], ["business", "I keep the fitting area tidy at every shift change", "raggiunto"]],
      forza: ["Customer warmth", "Care for the product"], opp: ["Courage", "Volunteer to present at the morning brief", "Two short practice runs with the line manager"],
      att: "Respect: she takes time with every customer, even when the store is busy.",
      io: ["Knowing the size guide of every footwear line by heart: customers trust my advice on fit.", "I avoid speaking in front of the team: I said I would present at the brief and I postponed it twice. I also spend a long time with one customer and sometimes others are left waiting.", "Two short practice runs before I present at the brief.",
        { cliente: "I take time with every customer to find the right fit.", courage: "I postponed presenting at the brief twice." }] },
    { id: "p-marco", ascolto: [3.4, 3.5, 3.7, 3.6, 3.9], h: [3, 3, 4, 4, 4, 4, 3, 4, 4, 3, 3, 4],
      q3: [["personal", "I learn the stockroom system for deliveries", "raggiunto"], ["business", "I find any size in the stockroom in under two minutes", "parziale"]],
      forza: ["Reliability", "Team spirit"], opp: ["Customer", "Tell the story behind the product, not only the size", "Product refresher at the brief"],
      att: "Teamwork: he is always the first to help in the stockroom when a delivery arrives.",
      io: ["Running the stockroom deliveries: the team always knows where everything is.", "On the floor I answer on sizes and stock, but I rarely tell the story behind the product. My size search is still around three minutes, not two.", "A product refresher at the brief and a colleague to shadow on the floor.",
        { team: "The first to help in the stockroom when a delivery arrives.", cliente: "Correct answers on sizes, less on the product story." }] },
    { id: "p-aisha", ascolto: [3.9, 4.1, 4.0, 4.2, 4.3], h: [4, 4, 4, 5, 4, 4, 4, 4, 4, 4, 5, 4],
      q3: [["personal", "I learn to style complete looks with apparel and accessories", "raggiunto"], ["business", "I suggest a complete look to every customer buying apparel", "raggiunto"]],
      forza: ["Styling", "Positive energy"], opp: ["Results", "Close more sales with an add-on", "Role play at the Monday brief"],
      att: "Innovation: she proposed a new way to display the accessories wall.",
      io: ["Styling complete looks: some customers come back and ask for me.", "I build great looks but I do not always close the sale: customers leave saying they will think about it, and I do not offer a smaller add-on instead.", "A role play on closing the sale at the Monday brief.",
        { innovation: "I proposed a new layout for the accessories wall.", risultati: "Good looks proposed, not always closed." }] },
    { id: "p-tom", ascolto: [3.3, 3.4, 3.6, 3.5, 3.7], h: [3, 3, 3, 4, 3, 3, 3, 3, 4, 3, 3, 3],
      q3: [["personal", "I learn the care instructions of the leather range", "parziale"], ["business", "I welcome every customer within 30 seconds", "raggiunto"]],
      forza: ["Calm under pressure", "Integrity"], opp: ["Proactivity", "Step up for new tasks without waiting to be asked", "One new responsibility a month, agreed together"],
      att: "Integrity: he follows every procedure, even on the busiest days.",
      io: ["Staying calm and following every procedure, even on the busiest days.", "I do what I am asked, and I do it well, but I wait to be asked. My leather care knowledge is still partial: I stopped halfway on my goal.", "One new responsibility a month, agreed with my line manager, so I get used to stepping up.",
        { integrity: "I follow every procedure, even on the busiest days.", proattivita: "I wait to be asked before taking on new tasks." }] },
  ];
  for (const s of storie) {
    s.q3.forEach(([cat, testo, esito], i) => gs.push(goal(`g-${s.id}-3${i}`, s.id, "2027-07-01", cat, testo, {
      scadenza: "2027-09-30", valore: ["Ownership", "Teamwork"][i], esito,
      nota_esito: esito === "raggiunto" ? "Achieved and visible on the floor." : "Good progress, to be consolidated in the next cycle." })));
    MESI_STORIA.forEach((mese, k) => {
      const stati = mese >= "2027-07-01" ? Object.fromEntries(s.q3.map((_, i) => [`g-${s.id}-3${i}`, k === 4 && i === 0 ? "raggiunto" : "in_linea"])) : {};
      ck.push({ id: `c-${s.id}-${mese}`, person_id: s.id, mese, manager_id: "p-laura", data: mese.slice(0, 8) + "12", ascolto_media: s.ascolto[k],
        attitude: s.att, stati_obiettivi: stati, note: `Strength: ${s.forza[0].toLowerCase()}. Area of opportunity: ${s.opp[0].toLowerCase()}.`,
        prossimi_passi: s.opp[1] + ".", fatto: true, condiviso: true, budget_pct: null, upt: null, atv: null, creato_il: T, aggiornato_il: T });
    });
    autoAltri.push({ id: `ha-${s.id}-jun`, person_id: s.id, periodo: "2027-06-01", inviata: true, voti: voti(s.h.map((v) => Math.max(1, v - (v > 3 ? 1 : 0))), s.io[3]),
      orgoglio: s.io[0], crescita: s.io[1], bisogno: s.io[2], creato_il: T, aggiornato_il: T });
    hanseiAltri.push({ id: `h-${s.id}-jun`, person_id: s.id, periodo: "2027-06-01", manager_id: "p-laura", data: "2027-06-20", voti: voti(s.h),
      bilancio: "A solid semester, built on consistent behaviours on the floor.", forza_1: s.forza[0], forza_2: s.forza[1],
      opportunita: [{ area: s.opp[0], azione: s.opp[1], supporto: s.opp[2] }], direzione: "Keep growing with the team, one quarter at a time.",
      spunti: "A business goal linked to the next quarter's store priorities.", fatta: true, condivisa: true, creato_il: T, aggiornato_il: T });
  }

  const numeri = [
    ["2027-02-01", 97, 1.28, 212], ["2027-03-01", 101, 1.31, 218], ["2027-05-01", 103, 1.33, 221],
    ["2027-08-01", 99, 1.30, 215], ["2027-09-01", 104, 1.35, 226],
  ].map(([mese, budget_pct, upt, atv]) => ({ negozio_id: "demo", mese, budget_pct, upt, atv, aggiornato_il: T }));

  return {
    versione: "4",
    negozi: [{ id: "demo", nome: "Demo Store" }],
    profiles: [
      persona("p-laura", "demo.manager", "Laura", "Conti", "manager"),
      { ...persona("p-luca", "demo.luca", "Luca", "Moretti"), creato_il: "2027-09-06T09:00:00.000Z" },
      persona("p-giulia", "demo.giulia", "Giulia", "Ferri"),
      persona("p-sara", "demo.sara", "Sara", "Lindqvist"),
      persona("p-marco", "demo.marco", "Marco", "Riva"),
      persona("p-aisha", "demo.aisha", "Aisha", "Bello"),
      persona("p-tom", "demo.tom", "Tom", "Becker"),
    ],
    goals: [...gs, ...L.goals],
    checkins: ck,
    checkin_preparazioni: [...prep, L.preparazione],
    hansei_autovalutazioni: [autoGiulia, ...autoAltri, L.autovalutazione],
    hansei: [hanseiGiulia, ...hanseiAltri],
    numeri_negozio: numeri,
  };
}
