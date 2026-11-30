/* ================================================================== *
 *  Sietse, Run Coach · lekker lopen, twee keer per week
 *  16 weken vanaf ma 30 nov 2026 t/m zo 21 mrt 2027. Geen race, wel twee testjes.
 *  2 trainingen per week, de dagen kiest Sietse zelf. Sturing op tijd en gevoel (RPE).
 *  Gebouwd op de hoofdapp van Kim. Alles lokaal in de browser.
 * ================================================================== */

const CONFIG = {
  unit:       "min",
  zonePaceSuffix: "",
  footEmoji:  "🏃‍♂️",
  mottos: [
    "Zet 'm op, strijder!",
    "Lekker begonnen, Sietse!",
    "Je zit er weer lekker in, strijder.",
    "Halverwege, knap volgehouden! ⚡",
    "Fitter dan ooit, strijder!",
    "Blok af! Wat een strijder 🏅",
  ],
  appName:    "Lekker lopen",
  runner:     "Sietse",
  goal:       "Twee keer per week, fit en sterk",
  startDate:  new Date(2026, 10, 30),
  storeKey:   "sietse-lopen.log.v1",
  coachName:  "Coach Bart",
  coachHandle:"@bartlopen",
  coachPhoto: "coach.jpg",
  athleteWord:"strijder",
  catchphrase:"Train op tijd, niet op ego 💪",
};

const RUNNER = CONFIG.runner;
const GOAL = CONFIG.goal;
const START_DATE = CONFIG.startDate;
const STORE_KEY = CONFIG.storeKey;
const TOTAL_WEEKS = 16;
const UNIT = CONFIG.unit === "min" ? "min" : "km";
const UNIT_LABEL = UNIT;
const nlNum = (v) => String(v).replace(".", ",");
const ZONE_SUFFIX = CONFIG.zonePaceSuffix ?? "/km";
const COACH_INITIAL = (CONFIG.coachName.replace(/^coach\s+/i, "")[0] || "C").toUpperCase();

/* Tijd en gevoel zijn leidend, de tempo's zijn alleen een indicatie. */
const ZONES = [
  { key: "duur",     name: "Rustig",          pace: "± 5:45–6:15/km", info: "RPE 3-4 · praten gaat makkelijk" },
  { key: "lang",     name: "Lange duurloop",  pace: "± 5:50–6:20/km", info: "RPE 3-4 · tijd op je benen" },
  { key: "tempo",    name: "Steady",          pace: "± 5:10–5:30/km", info: "RPE 5-6 · lekker doorlopen, korte zinnen" },
  { key: "interval", name: "Vlot",            pace: "± 4:40–4:55/km", info: "RPE 7 · snel maar soepel, nooit sprinten" },
];
const zoneByKey = Object.fromEntries(ZONES.map((z) => [z.key, z]));

const COACH = {
  duur: [
    "Kun je nog praten? Dan zit je precies goed.",
    "Rustig is geen luie training, hier word je fit van.",
    "Ontspannen schouders, rustige adem. Lekker bezig, Sietse.",
    "Op tijd, niet op ego. Vandaag telt het gevoel.",
  ],
  lang: [
    "Rustiger starten dan je wil, de rest gaat vanzelf.",
    "Niet op je horloge kijken, gewoon lekker doorlopen.",
    "Elke minuut vandaag maakt je sterker voor de volgende keer.",
    "Langer dan een uur? Neem wat te drinken mee.",
  ],
  tempo: [
    "Steady is lekker doorlopen, niet knallen.",
    "Je houdt de baas over je adem, dan zit je goed.",
    "Eerst rustig, dan pas doorpakken. Zo hoort het.",
    "Hier word je sterker van, strijder.",
  ],
  interval: [
    "Vlot maar soepel. Nooit sprinten.",
    "Elk blokje even snel, ook de laatste.",
    "Tussendoor echt rustig, dat hoort erbij.",
    "Kort en fris, daar word je snel van.",
  ],
};
const coachLine = (zone) => {
  const arr = COACH[zone] || COACH.duur;
  return arr[Math.floor(Math.random() * arr.length)];
};

const DONE = [
  "💪 Sterk gedaan, Sietse!",
  "🔥 Weer eentje afgevinkt.",
  "🌊 Lekker bezig, strijder.",
  "✅ Weer een stap fitter.",
  "🌟 Knap volgehouden!",
  "🏅 Zo bouw je het op, strijder.",
];

const WHY = {
  duur:     "Rustige minuten bouwen je basis: een sterker hart, meer uithoudingsvermogen en pezen en knieën die rustig mee kunnen groeien. Je wordt er fit van zonder dat het je sloopt.",
  lang:     "De lange duurloop is de belangrijkste training van je week. Je lijf leert langer doorgaan en je hoofd leert dat het kan. Met twee keer per week lopen is dit de training die je het liefst nooit overslaat.",
  tempo:    "Steady lopen leert je lichaam een hoger tempo langer vol te houden. Daardoor voelt je gewone rustige tempo straks een stuk makkelijker.",
  interval: "Korte vlotte blokjes verbeteren je conditie en je looppas. Kort genoeg om fris te blijven, lang genoeg om er sneller van te worden.",
};

/* --- Helpers: twee trainingen per week, Sietse kiest zelf de dagen --- */
const KIND_BY_ZONE = { duur: "Rustig", lang: "Lange duurloop", tempo: "Steady", interval: "Vlot" };
const d1 = (o) => ({ day: "d1", dayLabel: "Training 1 · kort en pittig", kind: KIND_BY_ZONE[o.zone], ...o });
const d2 = (o) => ({ day: "d2", dayLabel: "Training 2 · lekker lang",    kind: KIND_BY_ZONE[o.zone], ...o });

const PLAN = [
  /* ---------- Fase 1 · Lekker erin ---------- */
  { week: 1, dates: "30 nov–6 dec", phase: "Fase 1 · Lekker erin", note: "Je loopt al makkelijk 8 km, dus we beginnen daar. Rustig is wel echt rustig: zo bouw je zonder gedoe verder.", sessions: [
    d1({ zone: "duur", min: 40, title: "40 min met versnellingen", goal: "Lekker beginnen", why: "Een rustige start van je nieuwe blok. De versnellingen op het eind maken je benen alvast wakker voor de pittigere trainingen die komen.", blocks: [
      "35 min rustig, RPE 3-4",
      "Daarna 4× 20 sec soepel versnellen, met 1 min rustig joggen ertussen",
      "Soepel betekent: snel, maar ontspannen. Nooit sprinten",
    ] }),
    d2({ zone: "lang", min: 50, title: "50 min rustig", goal: "Je vertrouwde 8 km, nu op tijd", blocks: [
      "50 min rustig, RPE 3-4",
      "Kun je nog praten? Dan zit je goed",
      "Vlak parcours, dat is fijn voor je knie",
    ] }),
  ]},
  { week: 2, dates: "7–13 dec", phase: "Fase 1 · Lekker erin", note: "Eerste vlotte blokjes en een lange loop van 55 minuten.", sessions: [
    d1({ zone: "interval", min: 40, title: "6× 1 minuut vlot", goal: "Snelheid wakker maken", blocks: [
      "15 min rustig inlopen",
      "6× 1 min vlot (RPE 7), met 1 min rustig joggen ertussen",
      "Rustig uitlopen tot 40 min",
    ] }),
    d2({ zone: "lang", min: 55, title: "55 min rustig", goal: "Iets langer, net zo rustig", blocks: ["55 min rustig, RPE 3-4", "Tweede helft niet sneller dan de eerste"] }),
  ]},
  { week: 3, dates: "14–20 dec", phase: "Fase 1 · Lekker erin", note: "Je eerste steady blok en een vol uur in het weekend.", sessions: [
    d1({ zone: "tempo", min: 40, title: "Opbouwloop: 10 min steady", goal: "Rustig starten, steady eindigen", blocks: [
      "25 min rustig",
      "10 min steady (RPE 5-6): lekker doorlopen",
      "5 min rustig uitlopen",
    ] }),
    d2({ zone: "lang", min: 60, title: "Een uur rustig", goal: "Een vol uur op je benen", blocks: ["60 min rustig, RPE 3-4", "Neem wat te drinken mee als je dat fijn vindt"] }),
  ]},
  { week: 4, dates: "21–27 dec", phase: "Fase 1 · Lekker erin", recovery: true, note: "Kerstweek en rustweek tegelijk. Lekker lopen, niks moet. Je wordt sterker als je lijf kan herstellen.", sessions: [
    d1({ zone: "duur", min: 35, title: "Kerstloopje: 35 min", goal: "Ontspannen de feestdagen in", blocks: ["35 min rustig", "Gewoon genieten, geen horloge nodig"] }),
    d2({ zone: "lang", min: 50, title: "50 min rustig", goal: "Rustweek", blocks: ["50 min rustig, RPE 3", "Na de kerstdagen voelt dit extra lekker"] }),
  ]},

  /* ---------- Fase 2 · Sterker worden ---------- */
  { week: 5, dates: "28 dec–3 jan", phase: "Fase 2 · Sterker worden", note: "Nieuw jaar, nieuwe stap: iets langere vlotte blokken.", sessions: [
    d1({ zone: "interval", min: 45, title: "5× 2 minuten vlot", goal: "Vlot langer volhouden", blocks: [
      "15 min rustig inlopen",
      "5× 2 min vlot (RPE 7), met 1,5 min rustig joggen ertussen",
      "Rustig uitlopen tot 45 min",
    ] }),
    d2({ zone: "lang", min: 60, title: "Nieuwjaarsloop: een uur", goal: "Het jaar goed beginnen", blocks: ["60 min rustig, RPE 3-4", "Rustig is echt rustig, ook als je benen fris zijn"] }),
  ]},
  { week: 6, dates: "4–10 jan", phase: "Fase 2 · Sterker worden", note: "Twee steady blokken door de week, in het weekend 65 minuten.", sessions: [
    d1({ zone: "tempo", min: 45, title: "2× 10 min steady", goal: "Steady in twee stukken", blocks: [
      "15 min rustig inlopen",
      "2× 10 min steady (RPE 5-6), met 3 min rustig ertussen",
      "Rustig uitlopen tot 45 min",
    ] }),
    d2({ zone: "lang", min: 65, title: "65 min rustig", goal: "Ruim een uur", blocks: ["65 min rustig, RPE 3-4", "Drinken mee"] }),
  ]},
  { week: 7, dates: "11–17 jan", phase: "Fase 2 · Sterker worden", note: "Heuveltjes: krachttraining op je loopschoenen. Omhoog is goed voor je knie, omlaag rustig.", sessions: [
    d1({ zone: "interval", min: 45, title: "8× 45 sec heuvel op", goal: "Sterke benen, sterke knie", why: "Heuvel op lopen maakt je benen sterker zonder de klappen van snel lopen op de vlakte. Omlaag jog of wandel je rustig, dan heeft je knie er geen last van. Geen heuvel in de buurt? Een brug of viaduct werkt ook.", blocks: [
      "15 min rustig inlopen naar een heuvel of brug",
      "8× 45 sec stevig omhoog (RPE 7), omlaag rustig joggen of wandelen",
      "Korte pasjes, armen mee",
      "Rustig uitlopen tot 45 min",
    ] }),
    d2({ zone: "lang", min: 70, title: "70 min rustig", goal: "Net iets langer", blocks: ["70 min rustig, RPE 3-4", "Drinken mee", "Na een uur iets kleins eten mag"] }),
  ]},
  { week: 8, dates: "18–24 jan", phase: "Fase 2 · Sterker worden", recovery: true, tuneup: true, tuneupTag: "Test", raceLabel: "⏱️ Testmoment", raceSub: "20 minuten test · kijk waar je staat", note: "Rustweek met een testje. Geen race, gewoon kijken waar je staat. In week 16 doe je hem nog een keer.", sessions: [
    d1({ zone: "lang", min: 50, title: "50 min rustig", goal: "Rustweek", blocks: ["50 min rustig, RPE 3", "Fris blijven voor je testje"] }),
    d2({ zone: "tempo", kind: "Testloop", min: 40, title: "Testje: 20 minuten", goal: "Hoe ver kom je in 20 minuten?", countdown: "testje van 20 minuten", why: "Een eerlijke meting, geen wedstrijd. Je loopt 20 minuten zo ver als je kunt, op een tempo dat je vol kunt houden. Noteer hoeveel kilometer het werd. In week 16 doe je precies hetzelfde, en dan zie je zwart op wit hoeveel fitter je bent geworden.", blocks: [
      "12 min rustig inlopen met 3 korte versnellingen",
      "20 min zo ver als je kunt, gelijkmatig (RPE 7-8)",
      "Kies een vlak rondje, dan kun je het in week 16 eerlijk vergelijken",
      "8 min rustig uitlopen",
      "Vul bij afstand de kilometers van de 20 minuten in",
    ] }),
  ]},

  /* ---------- Fase 3 · Meer variatie ---------- */
  { week: 9, dates: "25–31 jan", phase: "Fase 3 · Meer variatie", note: "Het steady stuk wordt langer. Je merkt dat je meer aankunt.", sessions: [
    d1({ zone: "tempo", min: 45, title: "Opbouwloop: 15 min steady", goal: "Langer doorpakken", blocks: ["25 min rustig", "15 min steady (RPE 5-6)", "5 min rustig uitlopen"] }),
    d2({ zone: "lang", min: 70, title: "70 min rustig", goal: "Lekker lang", blocks: ["70 min rustig, RPE 3-4", "Drinken mee"] }),
  ]},
  { week: 10, dates: "1–7 feb", phase: "Fase 3 · Meer variatie", note: "Langere vlotte blokken en een lange loop van 75 minuten.", sessions: [
    d1({ zone: "interval", min: 50, title: "4× 3 minuten vlot", goal: "Vlot en sterk", blocks: [
      "15 min rustig inlopen",
      "4× 3 min vlot (RPE 7), met 2 min rustig joggen ertussen",
      "Rustig uitlopen tot 50 min",
    ] }),
    d2({ zone: "lang", min: 75, title: "75 min rustig", goal: "Vijf kwartier", blocks: ["75 min rustig, RPE 3-4", "Drinken mee", "Na een uur iets kleins eten"] }),
  ]},
  { week: 11, dates: "8–14 feb", phase: "Fase 3 · Meer variatie", note: "Twee langere steady blokken, in het weekend 80 minuten.", sessions: [
    d1({ zone: "tempo", min: 50, title: "2× 12 min steady", goal: "Steady in twee stukken", blocks: ["15 min rustig inlopen", "2× 12 min steady (RPE 5-6), met 3 min rustig ertussen", "Rustig uitlopen tot 50 min"] }),
    d2({ zone: "lang", min: 80, title: "80 min rustig", goal: "Weer een stap langer", blocks: ["80 min rustig, RPE 3-4", "Drinken mee, na een uur iets kleins eten", "Rustig blijven, ook als het lekker gaat"] }),
  ]},
  { week: 12, dates: "15–21 feb", phase: "Fase 3 · Meer variatie", recovery: true, note: "Rustweek. Minder lopen, net zo veel winst. Je lijf zet het werk van de afgelopen weken nu om in conditie.", sessions: [
    d1({ zone: "duur", min: 40, title: "40 min met versnellingen", goal: "Fris blijven", blocks: ["35 min rustig", "4× 20 sec soepel versnellen, met 1 min rustig ertussen"] }),
    d2({ zone: "lang", min: 60, title: "Een uur rustig", goal: "Rustweek", blocks: ["60 min rustig, RPE 3"] }),
  ]},

  /* ---------- Fase 4 · Fit en klaar voor meer ---------- */
  { week: 13, dates: "22–28 feb", phase: "Fase 4 · Fit en klaar voor meer", note: "Je langste loop van het blok: 85 minuten. Door de week een piramide.", sessions: [
    d1({ zone: "interval", min: 45, title: "Piramide: 1-2-3-2-1 vlot", goal: "Op en af de trap", blocks: [
      "12 min rustig inlopen",
      "1, 2, 3, 2 en 1 min vlot (RPE 7), met steeds 1,5 min rustig ertussen",
      "Rustig uitlopen tot 45 min",
    ] }),
    d2({ zone: "lang", min: 85, title: "🌟 Je langste loop: 85 min", goal: "De piek van je blok", blocks: ["85 min rustig, RPE 3-4", "Drinken mee, na een uur iets kleins eten", "Rustig starten: dit gaat over volhouden, niet over snelheid"] }),
  ]},
  { week: 14, dates: "1–7 mrt", phase: "Fase 4 · Fit en klaar voor meer", note: "20 minuten steady aan één stuk, en een lange loop met een sterk einde.", sessions: [
    d1({ zone: "tempo", min: 45, title: "20 min steady aan één stuk", goal: "Laten zien wat je kunt", blocks: ["15 min rustig inlopen", "20 min steady (RPE 5-6), gelijkmatig", "10 min rustig uitlopen"] }),
    d2({ zone: "lang", min: 75, title: "75 min met steady eind", goal: "Sterk eindigen", blocks: ["65 min rustig", "Laatste 10 min steady (RPE 5-6)", "Drinken mee"] }),
  ]},
  { week: 15, dates: "8–14 mrt", phase: "Fase 4 · Fit en klaar voor meer", note: "Iets minder, zodat je fris aan je hertest begint.", sessions: [
    d1({ zone: "interval", min: 45, title: "6× 2 minuten vlot", goal: "Snel en fris", blocks: ["15 min rustig inlopen", "6× 2 min vlot (RPE 7), met 1,5 min rustig joggen ertussen", "Rustig uitlopen tot 45 min", "Vergelijk met week 5: voelt het lichter?"] }),
    d2({ zone: "lang", min: 60, title: "Een uur rustig", goal: "Lekker lopen", blocks: ["60 min rustig, RPE 3-4"] }),
  ]},
  { week: 16, dates: "15–21 mrt", phase: "Fase 4 · Fit en klaar voor meer", finish: true, raceLabel: "🎉 Finale", raceSub: "Hertest en lekker genieten", note: "De laatste week. Eerst je hertest, dan genieten. Kijk eens hoe ver je bent gekomen.", sessions: [
    d1({ zone: "tempo", kind: "Testloop", min: 40, title: "⏱️ Hertest: 20 minuten", goal: "Hoeveel verder kom je nu?", why: "Precies hetzelfde als in week 8: 20 minuten zo ver als je kunt. Loop hetzelfde rondje als toen. Kom je verder dan in januari? Dan heb je het zwart op wit: je bent fitter geworden.", blocks: [
      "12 min rustig inlopen met 3 korte versnellingen",
      "20 min zo ver als je kunt, gelijkmatig (RPE 7-8)",
      "Zelfde rondje als in week 8",
      "8 min rustig uitlopen",
      "Vul bij afstand de kilometers van de 20 minuten in",
    ] }),
    d2({ zone: "lang", min: 75, title: "🎉 Finale: lekker genieten", goal: "75 minuten lopen, puur voor de lol", countdown: "finale", why: "Geen tempo, geen horloge, geen doel. Lekker lopen op je favoriete route en terugdenken aan die eerste 50 minuten in november. Daarna kijken we samen wat je volgende stap wordt.", blocks: [
      "75 min rustig op je mooiste route",
      "Horloge mag thuisblijven",
      "Stuur me na afloop even hoe het ging! 🎉",
    ] }),
  ]},
];

const INFO = [
  { icon: "📱", title: "Zo werkt je app", items: [
    "Tik op een training: je ziet precies wat je doet en waarom.",
    "Klaar? Vul je tijd en eventueel je afstand in en vink hem af. Zo zie je je voortgang groeien.",
    "Kan een week niet? Schuif alles een week op met de knop bij het schema, of zet een vakantie in je planning.",
  ]},
  { icon: "🗓️", title: "Zo werkt je week", items: [
    "Je loopt twee keer per week. Welke dagen kies je zelf.",
    "Training 1 is kort en pittig: vlotte blokken, heuvels of steady. Training 2 is lekker lang en rustig, van 50 naar 85 minuten, met stapjes van 5 minuten.",
    "Laat minstens één dag zitten tussen je twee trainingen.",
    "Mis je er een? Niet inhalen, gewoon verder met de volgende.",
    "Elke vierde week is een rustweek (week 4, 8 en 12). Dan word je sterker.",
  ]},
  { icon: "👟", title: "Goede hardloopschoenen", items: [
    "Dit is de belangrijkste aankoop als hardloper. Op gewone sportschoenen vangen je knieën, schenen en voeten elke stap zelf op.",
    "Juist met jouw knie maakt het verschil: goede demping en steun nemen een flink deel van de klap weg.",
    "Ga naar een echte hardloopwinkel en vraag om een loopanalyse. Ze kijken hoe je voet neerkomt en laten je een paar modellen proberen.",
    "Reken op zo'n 100 tot 150 euro. Kies op gevoel, niet op kleur: hij moet meteen lekker zitten.",
    "Neem ze een halve maat ruimer dan je gewone schoenen, met een duimbreedte ruimte voor je tenen.",
    "Loop de eerste twee weken je kortere trainingen erop, daarna kun je ze overal voor gebruiken.",
    "Na 600 tot 800 km is de demping op, ook als ze er nog goed uitzien.",
  ]},
  { icon: "⏱️", title: "Lopen op tijd en gevoel", items: [
    "Je trainingen staan in minuten, niet in kilometers. Zo hoef je niet op je tempo te letten en loop je nooit te hard.",
    "De tempo's bij de zones zijn alleen een indicatie. Je gevoel is leidend.",
    "Wind, kou of een drukke dag? Dan loop je gewoon wat langzamer bij hetzelfde gevoel. Dat is precies goed.",
  ]},
  { icon: "🌡️", title: "Wat betekent RPE?", items: [
    "RPE zegt hoe zwaar iets mag voelen, op een schaal van 1 tot 10. 1 is op de bank zitten, 10 is alles geven.",
    "RPE 3-4, rustig en lang: je voelt dat je loopt, maar hele zinnen lukken nog.",
    "RPE 5-6, steady: lekker doorlopen, korte zinnen gaan nog.",
    "RPE 7, vlot: het kost moeite, er komen nog maar een paar woorden uit.",
    "RPE 7-8, je testje: zo hard als je 20 minuten gelijkmatig volhoudt.",
  ]},
  { icon: "🎯", title: "Je twee testjes", items: [
    "In week 8 en week 16 loop je 20 minuten zo ver als je kunt. Geen wedstrijd, gewoon een meting.",
    "Loop beide keren hetzelfde vlakke rondje en vul de kilometers van die 20 minuten in.",
    "Zo zie je zwart op wit hoeveel fitter je bent geworden. Kom je verder in week 16? Dan krijg je een badge. 😉",
  ]},
  { icon: "🏁", title: "Zin in een race?", items: [
    "Het hoeft niet, maar het kan altijd. Na dit blok ben je klaar voor een snelle 10 km, en met een paar weken extra zelfs een halve marathon.",
    "Een idee: de 10 km van Rotterdam op zondag 11 april 2027. Die valt drie weken na je finale, dat past precies.",
    "Zie je een leuke loop? Zet hem in je planning als oefenwedstrijd en stuur me een berichtje. Dan maak ik je schema er passend voor.",
  ]},
  { icon: "🦵", title: "Je knie", items: [
    "Loop zo veel mogelijk op vlakke, zachte paden. Lange harde afdalingen zijn het zwaarst voor je knie.",
    "Begin elke training met een paar minuten heel rustig, dan krijgt je knie de tijd om op te warmen.",
    "Zeurt je knie tijdens het lopen? Wandel even. Gaat het niet weg, dan stop je voor vandaag.",
    "Stekende pijn of een knie die de volgende ochtend dik of stijf is: een paar dagen rust en laat het me weten.",
    "Twee keer per week 10 minuten kracht helpt je knie enorm: squats, lunges, kuitheffen en een plank.",
  ]},
  { icon: "🌙", title: "Lopen in de winter", items: [
    "Je schema loopt door de donkere maanden. Reflectie of een lampje is geen luxe.",
    "Trek een laag minder aan dan je denkt. Na 10 minuten heb je het warm.",
    "Muts en handschoenen maken een groot verschil.",
    "Glad? Loop rustig op een veilige route, of schuif je training een dag.",
  ]},
  { icon: "😴", title: "Herstel en slaap", items: [
    "Je wordt sterker tussen je trainingen, niet tijdens.",
    "Goed slapen doet meer dan een extra kilometer.",
    "Drukke week? Maak training 1 korter. Je lange loop probeer je te houden.",
    "Ziek of koorts: niet lopen. Daarna rustig de draad weer oppakken.",
  ]},
];

const BADGES = [
  { id: "first",   icon: "👟", name: "Begonnen",          desc: "1 training afgevinkt",          test: (s) => s.done >= 1 },
  { id: "week",    icon: "✅", name: "Week compleet",     desc: "Een hele week afgerond",        test: (s) => s.fullWeeks >= 1 },
  { id: "uur",     icon: "⏰", name: "Vijf kwartier",     desc: "75 minuten in één training",    test: (s) => s.maxTime >= 75 * 60 },
  { id: "tijdrit", icon: "⏱️", name: "Getest",            desc: "Je eerste testje gelopen",      test: (s) => s.tijdritDone },
  { id: "streak",  icon: "🔥", name: "Op dreef",          desc: "Reeks van 8 trainingen",        test: (s) => s.streak >= 8 },
  { id: "half",    icon: "⚡", name: "Halverwege",        desc: "50% van je schema",             test: (s) => s.done >= s.total / 2 },
  { id: "tachtig", icon: "🌟", name: "85 minuten",        desc: "Je langste loop gedaan",        test: (s) => s.maxTime >= 85 * 60 },
  { id: "km100",   icon: "🚀", name: "200 km",            desc: "200 km totaal gelopen",         test: (s) => s.km >= 200 },
  { id: "beter",   icon: "📈", name: "Fitter geworden",   desc: "Verder gekomen bij je hertest", test: (s) => s.beter },
  { id: "finale",  icon: "🏅", name: "Blok af",           desc: "Je finale gelopen",             test: (s) => s.raceDone },
];

/* ================================================================== *
 *  State
 * ================================================================== */
const LEGACY_KEYS = CONFIG.legacyKeys || [];

function leesSleutel(k) {
  try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === "object" ? v : null; }
  catch { return null; }
}
function aantalSessies(o) { return o ? Object.keys(o).filter((k) => /^w\d+-/.test(k)).length : 0; }
function samenvoegen(hoofd, extra) { return { ...extra, ...hoofd }; }

/* Voortgang laden. Staat er iets onder een oudere opslagsleutel, dan nemen we
   dat over, zodat niemand zijn afgevinkte trainingen kwijtraakt. */
function loadLog() {
  let uit = leesSleutel(STORE_KEY) || {};
  const eigen = aantalSessies(uit);
  LEGACY_KEYS.forEach((k) => {
    const oud = leesSleutel(k);
    if (aantalSessies(oud)) uit = samenvoegen(uit, oud);
  });
  if (aantalSessies(uit) > eigen) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(uit)); } catch {}
  }
  return uit;
}
function saveLog() {
  log.__saved = Date.now();
  try { localStorage.setItem(STORE_KEY, JSON.stringify(log)); } catch {}
  idbZet(log);
  renderLaatstOpgeslagen();
}

/* ----- Tweede back-up in IndexedDB ---------------------------------- *
 *  localStorage kan door de browser worden opgeruimd. Elke opslag gaat
 *  daarom ook naar IndexedDB; bij opstarten halen we terug wat vollediger is.
 * -------------------------------------------------------------------- */
const IDB_NAAM = "bartlopen-runcoach", IDB_STORE = "logs";
function idbOpen() {
  return new Promise((ok, nee) => {
    if (!window.indexedDB) return nee(new Error("geen indexedDB"));
    const r = indexedDB.open(IDB_NAAM, 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(IDB_STORE)) r.result.createObjectStore(IDB_STORE);
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => nee(r.error);
  });
}
async function idbZet(data) {
  try {
    const db = await idbOpen();
    await new Promise((ok, nee) => {
      const t = db.transaction(IDB_STORE, "readwrite");
      t.objectStore(IDB_STORE).put(JSON.parse(JSON.stringify(data)), STORE_KEY);
      t.oncomplete = ok; t.onerror = () => nee(t.error);
    });
  } catch {}
}
async function idbHaal() {
  try {
    const db = await idbOpen();
    return await new Promise((ok, nee) => {
      const t = db.transaction(IDB_STORE, "readonly");
      const q = t.objectStore(IDB_STORE).get(STORE_KEY);
      q.onsuccess = () => ok(q.result || null);
      q.onerror = () => nee(q.error);
    });
  } catch { return null; }
}
function herstelUitBackup() {
  return idbHaal().then((kopie) => {
    if (!kopie) { idbZet(log); return false; }
    if (aantalSessies(kopie) > aantalSessies(log)) {
      log = samenvoegen(log, kopie);
      saveLog(); renderAll();
      toast("Je voortgang is teruggehaald 🔄");
      return true;
    }
    idbZet(log);
    return false;
  }).catch(() => false);
}
function renderLaatstOpgeslagen() {
  const el = document.getElementById("lastSaved");
  if (!el) return;
  const t = log.__saved;
  if (!t) { el.textContent = ""; return; }
  const d = new Date(t), pad = (n) => String(n).padStart(2, "0");
  el.textContent = `Laatst opgeslagen: ${d.getDate()}-${pad(d.getMonth() + 1)} om ${pad(d.getHours())}:${pad(d.getMinutes())} · ${aantalSessies(log)} trainingen ingevuld`;
}
let log = loadLog();

const sid = (week, day) => `w${week}-${day}`;
const flatSessions = PLAN.flatMap((w) => w.sessions.map((s) => ({ ...s, week: w.week })));
const totalSessions = flatSessions.length;
const LAST_SESSION = flatSessions[flatSessions.length - 1];
/* Vaste ankers, zodat behaalde badges niet verschuiven als er weken bijkomen. */
const TIJDRIT_SESSION = { week: 8, day: "d2" };  /* testje: 20 minuten, eind januari */
const HERTEST_SESSION = { week: 16, day: "d1" }; /* hertest: 20 minuten, maart */
const MARATHON_SESSION = { week: 16, day: "d2" }; /* de finale: een uur genieten */
/* Laatste dag waarop een training nog op tijd is: doordeweeks t/m vrijdag, weekend t/m zondag. */
const DAY_OFFSET = { ma: 0, di: 1, wo: 2, do: 3, vr: 4, za: 5, zo: 6, d1: 3, d2: 6 };

const escapeHtml = (value = "") => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#039;");

function dateAtDay(dayIndex) {
  const date = new Date(schedStartMs());
  date.setDate(date.getDate() + dayIndex);
  date.setHours(12, 0, 0, 0);
  return date;
}

function sessionDate(week, day) {
  return dateAtDay((week - 1) * 7 + (DAY_OFFSET[day] ?? 0));
}

function isoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function planningEntries() {
  return Array.isArray(log.__planning) ? log.__planning : [];
}

function planningForWeek(week) {
  const start = isoDate(dateAtDay((week - 1) * 7));
  const end = isoDate(dateAtDay((week - 1) * 7 + 6));
  return planningEntries().filter((entry) => entry.start <= end && (entry.end || entry.start) >= start);
}

function parseTime(str) {
  if (!str) return null;
  const parts = String(str).split(":").map((p) => parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n))) return null;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] * 60;
}

function durationParts(str) {
  const total = parseTime(str) || 0;
  return { minutes: Math.floor(total / 60), seconds: total % 60 };
}

function durationValue(minutes, seconds) {
  const m = Math.max(0, parseInt(minutes, 10) || 0);
  const s = Math.min(59, Math.max(0, parseInt(seconds, 10) || 0));
  return `${m}:${String(s).padStart(2, "0")}`;
}
function paceSeconds(distance, timeStr) {
  const d = parseFloat(String(distance).replace(",", "."));
  const sec = parseTime(timeStr);
  if (!d || !sec) return null;
  return sec / d;
}
function fmtPace(perKm) {
  if (!perKm) return null;
  const m = Math.floor(perKm / 60);
  const s = Math.round(perKm % 60);
  return `${m}:${String(s).padStart(2, "0")} /km`;
}

/* Afgeleide statistieken uit de log */
function computeStats() {
  let done = 0, km = 0, maxDist = 0, maxTime = 0, bestPace = 0, secs = 0, raceDone = false;
  flatSessions.forEach((s) => {
    const e = log[sid(s.week, s.day)];
    if (!e || !e.done) return;
    done++;
    const d = parseFloat(String(e.distance || "").replace(",", ".")) || 0;
    km += d;
    if (d > maxDist) maxDist = d;
    const t = parseTime(e.time) || 0;
    secs += t;
    if (t > maxTime) maxTime = t;
    const p = paceSeconds(e.distance, e.time);
    if (p && (bestPace === 0 || p < bestPace)) bestPace = p;
    if (s.week === MARATHON_SESSION.week && s.day === MARATHON_SESSION.day) {
      raceDone = true;
    }
  });
  let streak = 0, run = 0;
  flatSessions.forEach((s) => {
    const e = log[sid(s.week, s.day)];
    if (e && e.done) { run++; streak = Math.max(streak, run); } else run = 0;
  });
  let fullWeeks = 0;
  PLAN.forEach((w) => {
    if (w.sessions.every((s) => log[sid(w.week, s.day)]?.done)) fullWeeks++;
  });
  const klaar = (a) => !!log[sid(a.week, a.day)]?.done;
  const tijdritDone = klaar(TIJDRIT_SESSION);
  /* Fitter geworden: bij de hertest verder gekomen dan bij het eerste testje. */
  const afstand = (a) => parseFloat(String(log[sid(a.week, a.day)]?.distance || "").replace(",", ".")) || 0;
  const beter = klaar(TIJDRIT_SESSION) && klaar(HERTEST_SESSION) && afstand(HERTEST_SESSION) > afstand(TIJDRIT_SESSION) && afstand(TIJDRIT_SESSION) > 0;
  return { done, total: totalSessions, km, maxDist, maxTime, bestPace, secs, raceDone, tijdritDone, beter, streak, fullWeeks };
}

function currentWeek() {
  const diff = Math.floor((Date.now() - schedStartMs()) / (7 * 864e5));
  /* Uit PLAN afleiden, niet uit TOTAL_WEEKS: anders blijft de huidige week
     hangen op de oude laatste week zodra er weken bijkomen. */
  return Math.min(PLAN[PLAN.length - 1].week, Math.max(1, diff + 1));
}

/* ================================================================== *
 *  Rendering
 * ================================================================== */
const $ = (id) => document.getElementById(id);

function animateCount(el, to, suffix = "") {
  const dur = 700, t0 = performance.now();
  const dec = to % 1 !== 0;
  function step(t) {
    const k = Math.min(1, (t - t0) / dur);
    const v = to * (1 - Math.pow(1 - k, 3));
    el.textContent = (dec ? v.toFixed(1).replace(".", ",") : Math.round(v)) + suffix;
    if (k < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function renderHero(stats) {
  $("runnerName").textContent = RUNNER;
  $("goalText").textContent = GOAL;
  const pct = Math.round((stats.done / stats.total) * 100);
  $("ringPct").textContent = `${pct}%`;
  const r = 52, c = 2 * Math.PI * r;
  const fg = $("ringFg");
  fg.style.strokeDasharray = c;
  fg.style.strokeDashoffset = c;
  requestAnimationFrame(() => { fg.style.strokeDashoffset = c * (1 - pct / 100); });
  const mottos = CONFIG.mottos || ["Zet 'm op, strijder!", "Lekker bezig, strijder!", "Je bouwt 'm rustig op, strijder.", "Halverwege, knap volgehouden! ⚡", "Bijna race-klaar, strijder!", "Finisher! Wat een prestatie, strijder. 🏅"];
  $("heroMotto").textContent =
    stats.raceDone ? mottos[5] : pct >= 80 ? mottos[4] : pct >= 50 ? mottos[3] : pct >= 20 ? mottos[2] : pct > 0 ? mottos[1] : mottos[0];
  renderCountdown();
  renderSubgoal();
}

function raceTarget() {
  /* Het eerstvolgende doel dat nog moet komen. Gelopen = datum voorbij óf afgevinkt.
     Via dateAtDay rekenen, niet met milliseconden: dat schuift bij de zomertijd. */
  const vandaag = new Date().setHours(0, 0, 0, 0);
  const datumVan = (w) => {
    const d = w.sessions[w.sessions.length - 1].day;
    /* Flexibele dag: het doel kan de hele week, dus pas na zondag is het voorbij. */
    return dateAtDay((w.week - 1) * 7 + (/^d\d+$/.test(d) ? 6 : (DAY_OFFSET[d] ?? 6))).setHours(0, 0, 0, 0);
  };
  const doelen = PLAN.filter((w) => w.race || w.finish || w.tuneup);
  const gelopen = (w) => {
    const d = w.sessions[w.sessions.length - 1].day;
    return datumVan(w) < vandaag || !!log[sid(w.week, d)]?.done;
  };
  const volgende = doelen.find((w) => !gelopen(w));
  const rw = volgende || doelen[doelen.length - 1] || PLAN[PLAN.length - 1];
  const rs = rw.sessions[rw.sessions.length - 1];
  return { rw, rs, date: new Date(datumVan(rw)), allesGelopen: !volgende };
}

function raceInfo() {
  const { rs, date, allesGelopen } = raceTarget();
  const days = Math.round((new Date(date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
  return { days: allesGelopen ? -1 : days, name: rs.countdown || rs.title.replace(/^[^\p{L}\d]+/u, "").trim() };
}

const NL_DAG = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
const NL_MAAND = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
function renderSubgoal() {
  const el = document.querySelector(".hero-subgoal");
  if (!el) return;
  const { rw, rs, date, allesGelopen } = raceTarget();
  const d = new Date(date);
  const voorbij = allesGelopen || new Date(date).setHours(12, 0, 0, 0) < new Date().setHours(0, 0, 0, 0);
  const soort = rw.race ? "🏁 Doelrace" : rw.finish ? "🎉 Mijlpaal" : "🎯 Tussendoel";
  /* Flexibele trainingen hebben geen vaste dag: dan noemen we de week. */
  const ma = dateAtDay((rw.week - 1) * 7);
  const wanneer = /^d\d+$/.test(rs.day)
    ? `week van ${ma.getDate()} ${NL_MAAND[ma.getMonth()]}`
    : `${NL_DAG[d.getDay()]} ${d.getDate()} ${NL_MAAND[d.getMonth()]}`;
  const kop = `${voorbij ? "🎉 Gelopen" : soort} · ${wanneer}`;
  el.innerHTML = `<span>${kop}</span><strong>${rw.raceSub || rs.title.replace(/^[^\p{L}\d]+/u, "").trim()}</strong>`;
}

function renderCountdown() {
  const motto = $("heroMotto");
  if (!motto) return;
  let el = $("raceCountdown");
  if (!el) {
    el = document.createElement("p");
    el.id = "raceCountdown";
    el.className = "hero-countdown";
    motto.after(el);
  }
  const { days, name } = raceInfo();
  /* Flexibele dagen: de training kan elke dag van die week, dus tellen we in weken. */
  const { rw: doelWeek, rs: doelSessie } = raceTarget();
  if (/^d\d+$/.test(doelSessie.day) && days >= 0) {
    const over = doelWeek.week - (Math.floor((Date.now() - schedStartMs()) / (7 * 864e5)) + 1);
    el.textContent =
      over <= 0 ? `🔥 deze week: ${name}!` :
      over === 1 ? `🗓️ volgende week: ${name}` :
      `🗓️ nog ${over} weken tot je ${name}`;
    return;
  }
  const wks = Math.round(days / 7), mon = Math.round(days / 30);
  el.textContent =
    days > 180 ? `🗓️ jouw grote doel: over ~${mon} maanden, ${name}` :
    days > 14 ? `🗓️ nog ${wks} weken tot je ${name}` :
    days > 1 ? `🗓️ nog ${days} dagen tot je ${name}` :
    days === 1 ? `🗓️ morgen is het zover: ${name}!` :
    days === 0 ? `🔥 vandaag is het zover: ${name}!` :
    `🎉 ${name} volbracht, chapeau!`;
}

function renderStats(stats) {
  animateCount($("statDone"), stats.done);
  animateCount($("statKm"), Math.round(stats.km * 10) / 10, " km");
  animateCount($("statStreak"), stats.streak);
  const cw = currentWeek();
  const wk = PLAN.find((w) => w.week === cw);
  const wkDone = wk.sessions.filter((s) => log[sid(cw, s.day)]?.done).length;
  $("statWeek").textContent = `${wkDone}/${wk.sessions.length}`;
}

function renderNextUp() {
  const cw = currentWeek();
  const next =
    flatSessions.find((s) => s.week >= cw && !log[sid(s.week, s.day)]?.done) ||
    flatSessions.find((s) => !log[sid(s.week, s.day)]?.done);
  const box = $("nextUp");
  if (!next) {
    box.innerHTML = `<div class="nextup-card done"><span class="nextup-eyebrow">🏅 Schema compleet</span><strong>Alles afgevinkt, chapeau, ${RUNNER}!</strong></div>`;
    return;
  }
  const z = zoneByKey[next.zone];
  box.innerHTML = `
    <button class="nextup-card zone-${next.zone}" data-week="${next.week}" data-day="${next.day}">
      <span class="nextup-eyebrow">Volgende training · week ${next.week} · ${next.dayLabel}</span>
      <strong>${next.title}</strong>
      <span class="nextup-meta">${nlNum(next[UNIT])} ${UNIT_LABEL} · ${z.name}</span>
      <span class="nextup-go">Openen ›</span>
    </button>`;
  box.querySelector(".nextup-card").addEventListener("click", () => openDetail(next.week, next.day));
}

const PLANNING_META = {
  race: {
    icon: "🏁", label: "Tussentijdse race",
    advice: "Laat deze race je lange training vervangen. Houd de training ervoor rustig en plan daarna minimaal één hersteldag.",
  },
  vacation: {
    icon: "🌴", label: "Vakantie",
    advice: "Gemiste trainingen hoef je niet in te halen. Pak bij thuiskomst de eerstvolgende rustige training op.",
  },
  rest: {
    icon: "🩹", label: "Rust / blessure",
    advice: "Herstel gaat voor het schema. Hervat pas pijnvrij en bouw de eerste week extra rustig op.",
  },
};

function formatPlanDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00`);
  return date.toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" });
}

function renderPlanning() {
  const list = $("planningList");
  if (!list) return;
  const entries = [...planningEntries()].sort((a, b) => a.start.localeCompare(b.start));
  if (!entries.length) {
    list.innerHTML = `<div class="planning-empty"><span>🗓️</span><p>Nog niets gepland. Voeg een vakantie of oefenwedstrijd toe zodra je die weet.</p></div>`;
    return;
  }
  list.innerHTML = entries.map((entry) => {
    const meta = PLANNING_META[entry.type] || PLANNING_META.rest;
    const period = entry.end && entry.end !== entry.start
      ? `${formatPlanDate(entry.start)} – ${formatPlanDate(entry.end)}`
      : formatPlanDate(entry.start);
    return `<article class="planning-item plan-${entry.type}">
      <span class="planning-icon">${meta.icon}</span>
      <div class="planning-copy">
        <span class="planning-type">${meta.label} · ${period}</span>
        <strong>${escapeHtml(entry.title)}</strong>
        ${entry.note ? `<p>${escapeHtml(entry.note)}</p>` : ""}
        <p class="planning-advice"><b>Coachadvies:</b> ${meta.advice}</p>
      </div>
      <button class="planning-remove" type="button" data-plan-id="${escapeHtml(entry.id)}" aria-label="${escapeHtml(entry.title)} verwijderen">×</button>
    </article>`;
  }).join("");
  list.querySelectorAll(".planning-remove").forEach((button) => {
    button.addEventListener("click", () => {
      log.__planning = planningEntries().filter((entry) => entry.id !== button.dataset.planId);
      saveLog();
      renderAll();
      toast("Uit je planning verwijderd");
    });
  });
}

function renderZones() {
  $("zonesList").innerHTML = ZONES.map((z) => `
    <div class="zone-row zone-${z.key}">
      <span class="zone-dot"></span>
      <div class="zone-main"><strong>${z.name}</strong><span>${z.info}</span></div>
      <span class="zone-pace">${z.pace}${ZONE_SUFFIX ? `<small>${ZONE_SUFFIX}</small>` : ""}</span>
    </div>`).join("");
}

function renderChart() {
  const volumeSub = document.querySelector("#volumeChart")?.closest(".panel")?.querySelector(".panel-sub");
  if (volumeSub) volumeSub.textContent = `${(typeof UNIT !== "undefined" ? UNIT : "min") === "min" ? "minuten" : "kilometers"} · gepland · gedaan`;
  const cwBar = currentWeek();
  const max = Math.max(...PLAN.map((w) => w.sessions.reduce((n, s) => n + s[UNIT], 0)));
  $("volumeChart").innerHTML = PLAN.map((w) => {
    const planned = w.sessions.reduce((n, s) => n + s[UNIT], 0);
    const doneMin = w.sessions.reduce((n, s) => n + (log[sid(w.week, s.day)]?.done ? s[UNIT] : 0), 0);
    const h = Math.round((planned / max) * 100);
    const fill = planned ? Math.round((doneMin / planned) * 100) : 0;
    const cls = ((w.race || w.tuneup || w.finish) ? "is-race" : w.recovery ? "is-rest" : "") + (w.week === cwBar ? " is-now" : "");
    return `
      <div class="bar ${cls}" title="Week ${w.week}: ${nlNum(Math.round(planned * 10) / 10)} ${UNIT_LABEL} gepland">
        <div class="bar-track" style="height:${h}%">
          <div class="bar-fill" style="height:${fill}%"></div>
        </div>
        <span class="bar-x">${w.week}</span>
      </div>`;
  }).join("");
}

function tagOf(w) {
  if (w.finish) return `<span class="week-tag tag-race">Finale</span>`;
  if (w.race) return `<span class="week-tag tag-race">Raceweek</span>`;
  if (w.tuneup) return `<span class="week-tag tag-tuneup">${w.tuneupTag || "Wedstrijd"}</span>`;
  if (w.recovery) return `<span class="week-tag tag-rest">Herstel</span>`;
  if (w.taper) return `<span class="week-tag tag-taper">Taper</span>`;
  return "";
}

function renderWeeks() {
  const cw = currentWeek();
  const todayIso = isoDate(new Date());
  let html = "", lastPhase = "";
  PLAN.forEach((w, i) => {
    if (w.phase !== lastPhase) { html += `<h4 class="sub-phase reveal">${w.phase}</h4>`; lastPhase = w.phase; }
    const sess = w.sessions.map((s) => {
      const e = log[sid(w.week, s.day)] || {};
      const z = zoneByKey[s.zone];
      const pace = fmtPace(paceSeconds(e.distance, e.time));
      const bits = [];
      if (e.distance) bits.push(`${e.distance} km`);
      if (pace) bits.push(pace);
      if (e.hr) bits.push(`${e.hr} bpm`);
      const logged = bits.length ? `<span class="session-logged">📊 ${bits.join(" · ")}</span>` : "";
      const lastDay = w.sessions[w.sessions.length - 1].day;
      const isRaceSession = (w.race || w.tuneup || w.finish) && s.day === lastDay;
      const isToday = !/^d\d+$/.test(s.day) && isoDate(sessionDate(w.week, s.day)) === todayIso;
      const raceKicker = isRaceSession
        ? `<span class="session-race-kicker">${w.raceLabel || (w.race ? "🏅 Doelrace" : w.tuneup ? "🏁 Wedstrijd" : "🏁 Finale")}</span>`
        : "";
      const isFlexibleSlot = /^d\d+$/.test(s.day);
      const badgeLabel = isFlexibleSlot ? s.day.slice(1) : s.dayLabel.slice(0, 2);
      return `
        <button class="session zone-${s.zone} ${isRaceSession ? "is-race-session" : ""} ${e.done ? "is-done" : ""} ${isToday ? "is-today" : ""}" data-week="${w.week}" data-day="${s.day}">
          <span class="session-day ${isFlexibleSlot ? "is-slot" : ""}" title="${s.dayLabel}">${isRaceSession ? "<small>🏁</small>" : ""}${badgeLabel}</span>
          <span class="session-body">
            ${raceKicker}
            <span class="session-title">${s.title}${isToday ? ' <span class="today-badge">Vandaag</span>' : ""}</span>
            <span class="session-meta">${nlNum(s[UNIT])} ${UNIT_LABEL} · ${s.kind}</span>
            ${logged}
          </span>
          <span class="session-check">${e.done ? "✓" : ""}</span>
        </button>`;
    }).join("");
    const weekPlans = planningForWeek(w.week);
    const planStrip = weekPlans.length ? `<div class="week-planning">${weekPlans.map((entry) => {
      const meta = PLANNING_META[entry.type] || PLANNING_META.rest;
      return `<span>${meta.icon} ${escapeHtml(entry.title)}</span>`;
    }).join("")}</div>` : "";
    html += `
      <article class="week-card reveal ${w.tuneup ? "is-tuneup-week" : ""} ${w.race ? "is-goal-race-week" : ""} ${w.week === cw ? "is-current" : ""} ${w.week < cw ? (w.sessions.every((x) => log[sid(w.week, x.day)]?.done) ? "is-complete" : "is-missed") : ""}" style="--i:${i % 4}">
        <header class="week-head">
          <div><span class="week-no">Week ${w.week}</span><span class="week-dates">${weekDateLabel(w)}</span></div>
          ${w.week === cw ? `<span class="week-tag tag-now">Nu</span>` : w.week < cw ? (w.sessions.every((x) => log[sid(w.week, x.day)]?.done) ? `<span class="week-tag tag-done">✓ af</span>` : `<span class="week-tag tag-missed">gemist</span>`) : tagOf(w)}
        </header>
        ${planStrip}
        ${w.note ? `<p class="week-note">${w.note}</p>` : ""}
        <div class="session-list">${sess}</div>
      </article>`;
  });
  $("weeksList").innerHTML = html;
  /* Koppen altijd kloppend met het schema */
  const schemaKop = [...document.querySelectorAll(".phase-head")].find((e) => /Het schema/.test(e.textContent));
  if (schemaKop) schemaKop.textContent = `Het schema · ${PLAN.length} weken`;
  $("weeksList").querySelectorAll(".session").forEach((b) =>
    b.addEventListener("click", () => openDetail(+b.dataset.week, b.dataset.day)));
  observeReveals();
}

function renderBadges(stats) {
  $("badgeGrid").innerHTML = BADGES.map((b) => {
    const got = b.test(stats);
    return `
      <div class="badge ${got ? "got" : "locked"}" title="${b.desc}">
        <span class="badge-icon">${got ? b.icon : "🔒"}</span>
        <strong>${b.name}</strong>
        <span class="badge-desc">${b.desc}</span>
      </div>`;
  }).join("");
}

function renderInfo() {
  /* Open kaarten blijven open als de lijst opnieuw wordt getekend. */
  const open = new Set([...document.querySelectorAll("#infoList details[open]")].map((d) => d.dataset.i));
  const eerste = !document.querySelector("#infoList details");
  $("infoList").innerHTML = INFO.map((c, i) => `
    <details class="info-card" data-i="${i}" ${(eerste && i === 0) || open.has(String(i)) ? "open" : ""}>
      <summary><span class="info-icon">${c.icon}</span><span class="info-title">${c.title}</span></summary>
      <ul>${c.items.map((t) => `<li>${t}</li>`).join("")}</ul>
    </details>`).join("");
}

/* ----- Snelknop: gelijk naar je trainingen ------------------------------ */
function renderNaarTrainingen() {
  const hero = document.querySelector("#listView .hero");
  if (!hero) return;
  let btn = document.getElementById("naarTrainingen");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "naarTrainingen";
    btn.type = "button";
    btn.className = "naar-trainingen";
    btn.addEventListener("click", naarTrainingen);
    hero.insertAdjacentElement("afterend", btn);
  }
  const cw = currentWeek();
  const laatste = PLAN[PLAN.length - 1].week;
  const volgende = flatSessions.find((s) => s.week >= cw && !log[sid(s.week, s.day)]?.done);
  const sub = volgende
    ? `Week ${cw} van ${laatste} · volgende: ${volgende.title.replace(/^[^\p{L}\d]+/u, "").trim()}`
    : `Week ${cw} van ${laatste} · bekijk je schema`;
  const emoji = (typeof CONFIG !== "undefined" && CONFIG.footEmoji) || "🏃";
  btn.setAttribute("aria-label", `Gelijk naar je trainingen. ${sub}`);
  btn.innerHTML = `<span class="nt-icoon" aria-hidden="true">${emoji}</span>` +
    `<span class="nt-tekst"><strong>Gelijk naar je trainingen</strong><small>${escapeHtml(sub)}</small></span>` +
    `<span class="nt-pijl" aria-hidden="true">↓</span>`;
}
function naarTrainingen() {
  const doel = document.querySelector(".week-card.is-current") || document.querySelector(".weeks");
  if (!doel) return;
  doel.classList.add("in");
  const bar = document.querySelector(".topbar");
  const y = doel.getBoundingClientRect().top + window.scrollY - (bar ? bar.offsetHeight : 0) - 8;
  window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
}

function addJumpButton() {
  const head = document.querySelector(".weeks .phase-head");
  if (!head || document.getElementById("jumpNow")) return;
  const btn = document.createElement("button");
  btn.id = "jumpNow";
  btn.type = "button";
  btn.className = "jump-now";
  btn.textContent = "Naar deze week ↓";
  btn.addEventListener("click", () =>
    document.querySelector(".week-card.is-current")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  head.insertAdjacentElement("afterend", btn);
}

/* ----- Extra's: begroeting, records, consistentie ------------------- */
function greetingWord() {
  const h = new Date().getHours();
  return h < 6 ? "Goedenacht" : h < 12 ? "Goedemorgen" : h < 18 ? "Goedemiddag" : "Goedenavond";
}
function renderGreeting() {
  const copy = document.querySelector(".hero-copy");
  if (!copy) return;
  let el = document.getElementById("heroGreeting");
  if (!el) {
    el = document.createElement("p");
    el.id = "heroGreeting";
    el.className = "hero-greeting";
    copy.insertBefore(el, copy.firstChild);
  }
  el.textContent = `${greetingWord()}, ${RUNNER.split(" ")[0]} 👋`;
}
function renderRecords(stats) {
  const anchor = document.querySelector(".weeks");
  if (!anchor) return;
  let sec = document.getElementById("recordsPanel");
  if (!sec) {
    sec = document.createElement("section");
    sec.id = "recordsPanel";
    sec.className = "panel reveal";
    anchor.parentNode.insertBefore(sec, anchor);
  }
  const pace = fmtPace(stats.bestPace);
  const longest = UNIT === "min"
    ? (stats.maxTime ? `${Math.round(stats.maxTime / 60)} min` : "–")
    : (stats.maxDist ? `${nlNum(stats.maxDist)} km` : "–");
  const totaalMin = stats.secs ? `${Math.round(stats.secs / 60)} min` : "–";
  const rows = UNIT === "min"
    ? [
        stats.bestPace ? ["⚡ Snelste tempo", pace] : ["✅ Trainingen gedaan", String(stats.done)],
        ["⏱️ Langste loop", longest],
        ["📊 Totaal gelopen", totaalMin],
        ["🔥 Langste reeks", String(stats.streak)],
      ]
    : [
        ["⚡ Snelste tempo", pace || "–"],
        ["🏔️ Verste loop", longest],
        ["📊 Totaal gelopen", `${nlNum(Math.round(stats.km * 10) / 10)} km`],
        ["🔥 Langste reeks", String(stats.streak)],
      ];
  sec.innerHTML = `<h3 class="panel-head">Jouw records</h3>
    <div class="records">${rows.map(([l, v]) =>
      `<div class="record"><span class="record-val">${v}</span><span class="record-label">${l}</span></div>`).join("")}</div>`;
}
function renderConsistency() {
  const grid = document.querySelector(".stats-grid");
  if (!grid) return;
  let sec = document.getElementById("consistencyStrip");
  if (!sec) {
    sec = document.createElement("section");
    sec.id = "consistencyStrip";
    sec.className = "panel consistency-panel reveal";
    grid.parentNode.insertBefore(sec, grid.nextSibling);
  }
  const todayIso = isoDate(new Date());
  const cw = currentWeek();
  let done = 0, total = 0;
  const cols = PLAN.map((w) => {
    const cells = w.sessions.map((s) => {
      const e = log[sid(w.week, s.day)] || {};
      const dIso = isoDate(sessionDate(w.week, s.day));
      total++;
      if (e.done) done++;
      const flex = /^d\d+$/.test(s.day);
      const voorbij = flex ? w.week < cw : dIso < todayIso;
      const cls = e.done ? "is-done" : voorbij ? "is-missed" : "is-todo";
      return `<span class="ccell ${cls}${!flex && dIso === todayIso ? " is-today" : ""}" title="Week ${w.week} \u00b7 ${s.dayLabel}"></span>`;
    }).join("");
    return `<div class="cweek${w.week === cw ? " is-current" : ""}"><div class="ccells">${cells}</div><span class="cweek-no">${w.week}</span></div>`;
  }).join("");
  const pct = total ? Math.round((done / total) * 100) : 0;
  sec.innerHTML = `
    <h3 class="panel-head">Consistentie <span class="panel-sub">elk blokje is een training</span></h3>
    <div class="cweeks">${cols}</div>
    <div class="cons-foot">
      <div class="cons-legend"><span><i class="ck ck-done"></i>afgerond</span><span><i class="ck ck-missed"></i>gemist</span><span><i class="ck ck-todo"></i>komt nog</span></div>
      <span class="cons-score"><strong>${done}/${total}</strong> gedaan \u00b7 ${pct}%</span>
    </div>`;
}

/* ----- Schema opschuiven (drukke week) ------------------------------ */
const NL_MND = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
function weekOffset() { return (log && log.__weekOffset) || 0; }
function schedStartMs() { return START_DATE.getTime() + weekOffset() * 7 * 864e5; }
function weekDateLabel(w) {
  if (!weekOffset()) return w.dates;
  const mon = dateAtDay((w.week - 1) * 7), sun = dateAtDay((w.week - 1) * 7 + 6);
  return `${mon.getDate()} ${NL_MND[mon.getMonth()]}–${sun.getDate()} ${NL_MND[sun.getMonth()]}`;
}
function renderShiftControl() {
  const head = document.querySelector(".weeks .phase-head");
  if (!head) return;
  let el = document.getElementById("shiftControl");
  if (!el) {
    el = document.createElement("div");
    el.id = "shiftControl";
    el.className = "shift-control reveal";
    head.insertAdjacentElement("afterend", el);
  }
  const off = weekOffset();
  const wk = (n) => `${n} week${n > 1 ? "en" : ""}`;
  el.innerHTML = off > 0
    ? `<div class="shift-copy"><strong>Schema ${wk(off)} opgeschoven</strong><span>Je hele schema loopt nu ${wk(off)} langer. Niks staat op gemist.</span></div><div class="shift-btns"><button id="shiftMore" type="button">Nog een week</button><button id="shiftReset" type="button" class="ghost">Ongedaan maken</button></div>`
    : `<div class="shift-copy"><strong>Drukke week gehad?</strong><span>Schuif je hele schema een week op, dan raak je niks kwijt.</span></div><div class="shift-btns"><button id="shiftMore" type="button">Schuif 1 week op ↦</button></div>`;
  el.querySelector("#shiftMore").addEventListener("click", () => {
    if (!confirm("Je hele schema een week opschuiven?\n\nAlle trainingen schuiven mee. Je kunt dit altijd terugzetten.")) return;
    log.__weekOffset = weekOffset() + 1; saveLog(); renderAll();
    toast("Schema een week opgeschoven 📅");
  });
  const rs = el.querySelector("#shiftReset");
  if (rs) rs.addEventListener("click", () => {
    log.__weekOffset = 0; saveLog(); renderAll();
    toast("Opschuiven ongedaan gemaakt");
  });

  /* Duidelijke melding bovenaan: een per ongeluk verschoven schema moet je
     meteen zien, niet pas als je ver naar beneden scrollt. */
  const hero = document.querySelector(".hero");
  let notice = document.getElementById("shiftNotice");
  if (off > 0 && hero) {
    if (!notice) {
      notice = document.createElement("div");
      notice.id = "shiftNotice";
      notice.className = "shift-notice";
      hero.insertAdjacentElement("afterend", notice);
    }
    notice.innerHTML = `<div class="shift-copy"><strong>\u{1F4C5} Je schema staat ${wk(off)} opgeschoven</strong><span>Daardoor sta je ${wk(off)} eerder in je schema dan de kalender. Klopt dat niet? Zet het gewoon terug.</span></div><div class="shift-btns"><button id="noticeReset" type="button">Zet terug</button></div>`;
    notice.querySelector("#noticeReset").addEventListener("click", () => {
      log.__weekOffset = 0; saveLog(); renderAll();
      toast("Schema teruggezet \u{1F4C5}");
    });
  } else if (notice) {
    notice.remove();
  }
}

function renderAll() {
  const stats = computeStats();
  renderHero(stats);
  renderNaarTrainingen();
  renderStats(stats);
  renderGreeting();
  renderConsistency();
  renderNextUp();
  renderPlanning();
  renderChart();
  renderZones();
  renderWeeks();
  addJumpButton();
  renderShiftControl();
  renderBadges(stats);
  renderRecords(stats);
  renderInfo();
  observeReveals();
}

/* ----- Detailweergave ------------------------------------------------ */
function openDetail(week, day) {
  const w = PLAN.find((x) => x.week === week);
  const s = w.sessions.find((x) => x.day === day);
  /* Alleen de wedstrijd zelf is een wedstrijd, niet de andere trainingen in die week. */
  const isRaceDetail = (w.race || w.tuneup || w.finish) && s.day === w.sessions[w.sessions.length - 1].day;
  const id = sid(week, day);
  const e = log[id] || {};
  const z = zoneByKey[s.zone];
  const enteredTime = durationParts(e.time);

  $("detailTitle").textContent = `Week ${week} · ${s.dayLabel}`;
  $("detailBody").innerHTML = `
    <div class="detail-hero zone-${s.zone}">
      <span class="detail-kind">${s.kind} · ${nlNum(s[UNIT])} ${UNIT_LABEL}</span>
      <h2>${s.title}</h2>
      <p class="detail-goal">${s.goal}</p>
      <span class="detail-zone">${z.name} · ${z.info}</span>
    </div>

    <div class="coach-bubble">
      <div class="coach-ava">
        <img src="${CONFIG.coachPhoto}" alt="${CONFIG.coachName}" onerror="this.style.display='none'">
        <span>${COACH_INITIAL}</span>
      </div>
      <div class="coach-text">
        <strong>${CONFIG.coachName} <span class="coach-handle">${CONFIG.coachHandle}</span></strong>
        <p>${coachLine(s.zone)}</p>
      </div>
    </div>

    <section class="detail-block why">
      <h4>${isRaceDetail ? (s.kind === "Testloop" ? "Waarom deze testloop" : w.finish ? "Waarom deze mijlpaal" : "Waarom deze wedstrijd") : "Waarom deze training"}</h4>
      <p>${s.why || WHY[s.zone] || ""}</p>
    </section>

    <section class="detail-block">
      <h4>Opbouw</h4>
      <ol class="block-list">${s.blocks.map((b) => `<li>${b}</li>`).join("")}</ol>
    </section>

    <section class="detail-block">
      <h4>${isRaceDetail ? (s.kind === "Testloop" ? "Invullen na je testloop" : w.finish ? "Invullen na je mijlpaal" : "Invullen na de wedstrijd") : "Invullen na de training"}</h4>
      <div class="form-grid">
        <label>Afstand (km)
          <input id="fDistance" type="text" inputmode="decimal" placeholder="bv. 6,2" value="${escapeHtml(e.distance ?? "")}">
        </label>
        <label>Tijd
          <span class="duration-input">
            <input id="fTimeMinutes" type="number" inputmode="numeric" min="0" max="999" placeholder="36" value="${enteredTime.minutes || ""}" aria-label="Minuten">
            <span>min</span>
            <input id="fTimeSeconds" type="number" inputmode="numeric" min="0" max="59" placeholder="30" value="${enteredTime.seconds || ""}" aria-label="Seconden">
            <span>sec</span>
          </span>
        </label>
        <label class="full">Gemiddeld tempo
          <output id="fPace" class="pace-out">${fmtPace(paceSeconds(e.distance, e.time)) || "–"}</output>
        </label>
        <label>Hartslag (bpm)
          <input id="fHr" type="number" inputmode="numeric" placeholder="bv. 152" value="${escapeHtml(e.hr ?? "")}">
        </label>
        <label>Gevoel / zwaarte
          <select id="fFeel">
            ${["", "1 · heel licht", "2 · licht", "3 · prima", "4 · pittig", "5 · zwaar"]
              .map((o) => `<option value="${o}" ${String(e.feel ?? "") === o ? "selected" : ""}>${o || "Kies…"}</option>`).join("")}
          </select>
        </label>
        <label class="full">Notitie
          <textarea id="fNote" rows="2" placeholder="Hoe ging het?">${escapeHtml(e.note ?? "")}</textarea>
        </label>
      </div>
    </section>

    <div class="detail-actions">
      <button id="toggleDone" class="btn-primary ${e.done ? "is-done" : ""}">${e.done ? "✓ Gedaan" : "Markeer als gedaan"}</button>
      <button id="saveSession" class="btn-ghost">Opslaan</button>
    </div>`;

  const readTime = () => {
    if (!$("fTimeMinutes").value && !$("fTimeSeconds").value) return "";
    return durationValue($("fTimeMinutes").value, $("fTimeSeconds").value);
  };
  const recalc = () => ($("fPace").textContent = fmtPace(paceSeconds($("fDistance").value, readTime())) || "–");
  $("fDistance").addEventListener("input", recalc);
  $("fTimeMinutes").addEventListener("input", recalc);
  $("fTimeSeconds").addEventListener("input", () => {
    if (+$("fTimeSeconds").value > 59) $("fTimeSeconds").value = "59";
    recalc();
  });

  const collect = () => ({
    ...log[id],
    distance: $("fDistance").value.trim(),
    time: readTime(),
    hr: $("fHr").value.trim(),
    feel: $("fFeel").value,
    note: $("fNote").value.trim(),
  });

  $("saveSession").addEventListener("click", () => {
    log[id] = collect(); saveLog();
    toast("Opgeslagen 💾");
    closeDetail();
  });
  $("toggleDone").addEventListener("click", () => {
    const cur = collect();
    cur.done = !cur.done;
    log[id] = cur; saveLog();
    if (cur.done) {
      celebrate();
      toast(!isRaceDetail
        ? DONE[Math.floor(Math.random() * DONE.length)]
        : s.kind === "Testloop"
          ? "⏱️ Genoteerd! Coach Bart kijkt mee."
          : "🎉 Finale gelopen! Wat een strijder, Sietse!");
    }
    closeDetail();
  });

  showView("detail");
}

function closeDetail() { renderAll(); showView("list"); }

function showView(name) {
  const list = $("listView"), detail = $("detailView"), back = $("backButton");
  if (name === "detail") {
    list.classList.add("hidden");
    detail.classList.remove("hidden");
    requestAnimationFrame(() => detail.classList.add("is-in"));
    back.classList.remove("hidden");
    window.scrollTo(0, 0);
  } else {
    detail.classList.remove("is-in");
    back.classList.add("hidden");
    setTimeout(() => {
      detail.classList.add("hidden");
      list.classList.remove("hidden");
      window.scrollTo(0, 0);
    }, 280);
  }
}

/* ----- Invliegende beelden -------------------------------------------- */
let io, initialRevealDone = false;
function observeReveals() {
  // Na de eerste keer: nieuw getekende blokken meteen tonen (geen her-animatie bij navigeren)
  if (initialRevealDone) {
    document.querySelectorAll(".reveal:not(.in)").forEach((el) => el.classList.add("in"));
    return;
  }
  io = io || new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".reveal:not(.in)").forEach((el) => io.observe(el));
}

/* ----- Toast ----------------------------------------------------------- */
let toastT;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 2200);
}

/* ----- Confetti --------------------------------------------------------- */
function celebrate() {
  const cv = $("confetti");
  const ctx = cv.getContext("2d");
  cv.width = innerWidth; cv.height = innerHeight;
  const cs = getComputedStyle(document.documentElement);
  const colors = ["--volt", "--flame", "--pastel-blue", "--violet"]
    .map((v) => cs.getPropertyValue(v).trim()).filter(Boolean).concat("#ffffff");
  const parts = Array.from({ length: 140 }, () => ({
    x: innerWidth / 2, y: innerHeight / 3,
    vx: (Math.random() - 0.5) * 14, vy: Math.random() * -16 - 4,
    s: Math.random() * 7 + 4, c: colors[(Math.random() * colors.length) | 0],
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
  }));
  let frame = 0;
  (function loop() {
    frame++;
    ctx.clearRect(0, 0, cv.width, cv.height);
    parts.forEach((p) => {
      p.vy += 0.45; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
      ctx.restore();
    });
    if (frame < 120) requestAnimationFrame(loop);
    else ctx.clearRect(0, 0, cv.width, cv.height);
  })();
}

/* ================================================================== *
 *  Init
 * ================================================================== */
/* Branding uit CONFIG zetten (zodat templaten makkelijk is) */
document.title = `${CONFIG.appName}, ${CONFIG.coachHandle}`;
if ($("appName")) $("appName").textContent = CONFIG.appName;
if ($("brandHandle")) $("brandHandle").textContent = CONFIG.coachHandle;
if ($("footCredit")) {
  $("footCredit").innerHTML =
    `<span class="catch">${CONFIG.catchphrase}</span>` +
    `Coaching door ${CONFIG.coachName} · TikTok <strong>${CONFIG.coachHandle}</strong> ${CONFIG.footEmoji || "🏃\u200d♀️"}`;
}

function setPlanningForm(open) {
  const form = $("planningForm");
  const toggle = $("togglePlanningForm");
  form.classList.toggle("hidden", !open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? "× Sluiten" : "＋ Toevoegen";
  if (open && !$("planStart").value) $("planStart").value = isoDate(new Date());
}

$("togglePlanningForm").addEventListener("click", () => {
  setPlanningForm($("planningForm").classList.contains("hidden"));
});
$("cancelPlanning").addEventListener("click", () => setPlanningForm(false));
$("planningForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const start = $("planStart").value;
  const end = $("planEnd").value || start;
  if (end < start) {
    toast("De einddatum ligt vóór de startdatum");
    return;
  }
  const entry = {
    id: `plan-${Date.now()}`,
    type: $("planType").value,
    title: $("planTitle").value.trim(),
    start,
    end,
    note: $("planNote").value.trim(),
  };
  log.__planning = [...planningEntries(), entry];
  saveLog();
  $("planningForm").reset();
  setPlanningForm(false);
  renderAll();
  toast("Toegevoegd aan je schema 🗓️");
});

$("backButton").addEventListener("click", closeDetail);
$("resetButton").addEventListener("click", () => {
  if (confirm("Alle ingevulde voortgang wissen?")) { log = {}; saveLog(); renderAll(); toast("Voortgang gewist"); }
});

/* ----- Back-up: exporteren / importeren ------------------------------- */
function downloadJSON(filename, obj) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }));
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function downloadText(filename, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function icsEscape(value) {
  return String(value || "")
    .replaceAll("\\", "\\\\")
    .replaceAll(/\r?\n/g, "\\n")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;");
}

function icsDay(value) {
  const date = typeof value === "string" ? new Date(`${value}T12:00:00`) : value;
  return isoDate(date).replaceAll("-", "");
}

function addDays(value, amount) {
  const date = typeof value === "string" ? new Date(`${value}T12:00:00`) : new Date(value);
  date.setDate(date.getDate() + amount);
  return date;
}

function calendarFile() {
  const stamp = new Date().toISOString().replaceAll(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "PRODID:-//bartlopen//Run Coach//NL",
    `X-WR-CALNAME:${icsEscape(CONFIG.appName)} · ${icsEscape(RUNNER)}`,
  ];
  flatSessions.forEach((session) => {
    const date = sessionDate(session.week, session.day);
    const z = zoneByKey[session.zone];
    lines.push(
      "BEGIN:VEVENT",
      `UID:${sid(session.week, session.day)}-${icsDay(date)}@bartlopen.nl`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDay(date)}`,
      `DTEND;VALUE=DATE:${icsDay(addDays(date, 1))}`,
      `SUMMARY:${icsEscape(`${CONFIG.footEmoji || "🏃\u200d♀️"} ${session.title}`)}`,
      `DESCRIPTION:${icsEscape(`${nlNum(session[UNIT])} ${UNIT_LABEL} · ${z.name}\n${session.goal}\n\n${session.blocks.join("\n")}`)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  });
  planningEntries().forEach((entry) => {
    const meta = PLANNING_META[entry.type] || PLANNING_META.rest;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${icsEscape(entry.id)}@bartlopen.nl`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDay(entry.start)}`,
      `DTEND;VALUE=DATE:${icsDay(addDays(entry.end || entry.start, 1))}`,
      `SUMMARY:${icsEscape(`${meta.icon} ${entry.title}`)}`,
      `DESCRIPTION:${icsEscape(`${entry.note ? `${entry.note}\n\n` : ""}Coachadvies: ${meta.advice}`)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  });
  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}
$("exportBtn").addEventListener("click", () => {
  downloadJSON(`${CONFIG.appName.replace(/\s+/g, "-")}-voortgang.json`, {
    app: "bartlopen-runcoach", storeKey: STORE_KEY, runner: RUNNER,
    exportedAt: new Date().toISOString(), log,
  });
  toast("Back-up opgeslagen ⬇︎");
});
$("importBtn").addEventListener("click", () => $("importFile").click());
$("importFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      const incoming = data && data.log ? data.log : data;
      if (!incoming || typeof incoming !== "object") throw new Error("ongeldig");
      log = { ...log, ...incoming };
      saveLog(); renderAll();
      toast("Back-up geladen ⬆︎, welkom terug!");
    } catch {
      toast("Kon dit bestand niet lezen");
    }
    e.target.value = "";
  };
  reader.readAsText(file);
});

$("calendarBtn").addEventListener("click", () => {
  downloadText(`${CONFIG.appName.replace(/\s+/g, "-")}-schema.ics`, calendarFile(), "text/calendar;charset=utf-8");
  toast("Agenda-bestand staat klaar 🗓️");
});

$("pdfBtn").addEventListener("click", () => {
  document.body.classList.add("print-schema");
  const cleanup = () => document.body.classList.remove("print-schema");
  window.addEventListener("afterprint", cleanup, { once: true });
  window.print();
  setTimeout(cleanup, 1500);
});

/* Alles tekenen */
renderAll();
renderLaatstOpgeslagen();
herstelUitBackup();
/* Na de intro-animatie geen her-fade meer; failsafe die alles zeker toont */
setTimeout(() => { initialRevealDone = true; }, 900);
setTimeout(() => document.querySelectorAll(".reveal:not(.in)").forEach((el) => el.classList.add("in")), 1600);

/* Intro-splash netjes weg laten faden (tikken slaat 'm over) */
(function () {
  const splash = $("splash");
  if (!splash) return;
  const hide = () => splash.classList.add("gone");
  setTimeout(hide, 1100);
  splash.addEventListener("click", hide);
  setTimeout(() => splash.remove(), 1700);
})();

/* Service worker voor offline gebruik (alleen op http/https, niet via file://) */
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  /* Auto-verversen: nieuwe versie neemt over -> pagina herlaadt zichzelf een keer */
  const hadController = !!navigator.serviceWorker.controller;
  let autoReloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || autoReloaded) return;
    autoReloaded = true;
    window.location.reload();
  });
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

/* Vraag de browser om je voortgang echt te bewaren. Zonder dit mag een
   browser opgeslagen gegevens opruimen als er ruimte nodig is, en dan ben
   je je afgevinkte trainingen kwijt. */
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persisted()
    .then((al) => (al ? true : navigator.storage.persist()))
    .catch(() => {});
}
