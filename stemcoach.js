/* ================================================================== *
 *  Stemcoach · bartlopen Run Coach
 *  Leest de opbouw van een training ("6× 2 min rustig joggen, met 1,5 min
 *  wandelen ertussen") en loodst je er met stem en piepjes doorheen.
 *  Tijdblokken lopen vanzelf af; afstandsblokken (400 m, 1 km) sluit je af
 *  met de Klaar-knop. Scherm blijft aan (Wake Lock). Knoppen tijdens het
 *  lopen werken met even vasthouden, zodat je zak niet meedoet.
 *  Hetzelfde bestand in elke app; haakt in op openDetail.
 * ================================================================== */
(() => {
  if (typeof PLAN === "undefined" || typeof openDetail !== "function") return;

  const byId = (x) => document.getElementById(x);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const getal = (x) => parseFloat(String(x).replace(",", "."));

  /* ----- Trainingstekst → stappen ------------------------------------ */
  const NUM = "(\\d+(?:[.,]\\d+)?)";
  const EENH = "(seconden|sec|minuten|minuut|min|km|m)";
  const RE_REEKS = new RegExp(`^(\\d+)\\s*[×x]\\s*${NUM}\\s*${EENH}(?![a-z])\\s*(.*)$`, "i");
  const RE_PAUZE = new RegExp(`^(?:\\d+\\s*[×x]\\s*)?${NUM}\\s*${EENH}(?![a-z])\\s*(.*?)\\s*(?:ertussen|tussen de)`, "i");
  const RE_ENKEL = new RegExp(`^${NUM}\\s*${EENH}(?![a-z])\\s*(.*)$`, "i");

  function maat(n, e) {
    e = e.toLowerCase();
    if (e.startsWith("sec")) return { sec: Math.round(n) };
    if (e.startsWith("min")) return { sec: Math.round(n * 60) };
    if (e === "km") return { m: Math.round(n * 1000) };
    return { m: Math.round(n) };
  }
  function tempoVan(t) {
    const m = /(\d:\d\d)(?:\s*[-–]\s*(\d:\d\d))?\s*\/\s*km/.exec(t);
    return m ? (m[2] ? `${m[1]}–${m[2]}` : m[1]) : "";
  }
  const tempoSec = (p) => {
    if (!p) return 0;
    const xs = p.split("–").map((x) => { const [a, b] = x.split(":"); return +a * 60 + +b; });
    return xs.reduce((a, b) => a + b, 0) / xs.length;
  };
  const HARD = /zo ver als je kunt|tijdrit|vlot|stevig|snel|(?<![a-z])tempo|marathontempo|wedstrijdtempo|doeltempo|racetempo|omhoog|gevoel\b|steady|versnel|sprint/;
  /* tempoTelt: bij een reeks ("6× 1 km op 5:00/km") is een tempo hard; bij een duurloop met tempo niet. */
  function soortVan(desc, tempoTelt) {
    const t = desc.toLowerCase();
    const zonderWandel = t.replace(/\w*wandel\w*/g, "");
    if (/wandel/.test(t) && !/jog|hardlo|lopen|loop/.test(zonderWandel)) return "wandel";
    /* "12 min inlopen met 3 korte versnellingen" is inlopen; de versnellingen komen erachteraan. */
    const kern = t.split(/\smet\s/)[0];
    if (/inlo|in\s*lopen|uitlo/.test(kern) && !/versnel/.test(kern)) return "loop";
    if (HARD.test(t.replace(/rustig\w*/g, ""))) return "hard";
    if (tempoTelt && tempoVan(t) && !/rustig|herstel|langzamer|makkelijk/.test(t)) return "hard";
    return "loop";
  }
  function naamVan(soort, desc) {
    const t = desc.toLowerCase();
    if (soort === "wandel") return /uitwandel/.test(t) ? "Uitwandelen" : /inwandel|opwarm|warm te|op te warmen/.test(t) ? "Inwandelen" : "Wandelen";
    if (soort === "loop" && /inlo|in\s*lopen/.test(t)) return "Inlopen";
    if (soort === "loop" && /uitlo/.test(t)) return "Uitlopen";
    if (/versnel/.test(t)) return "Versnellen";
    if (/omhoog|heuvel|brug/.test(t)) return "Heuvel op";
    if (soort === "hard") {
      if (/zo ver als je kunt|tijdrit/.test(t)) return "Tijdrit";
      if (/stevig/.test(t)) return "Stevig";
      if (/marathontempo/.test(t)) return "Marathontempo";
      if (/wedstrijdtempo|doeltempo|racegevoel|racetempo/.test(t)) return "Wedstrijdtempo";
      if (/10 km-gevoel/.test(t)) return "10 km-gevoel";
      if (/steady/.test(t)) return "Steady";
      if (/vlot/.test(t)) return "Vlot";
      return "Tempo";
    }
    if (/inlo|in\s*lopen/.test(t)) return "Inlopen";
    if (/uitlo/.test(t)) return "Uitlopen";
    if (/herstel|dribbel/.test(t)) return "Rustig joggen";
    /* "Lopen" kan ook wandelen betekenen; zeg dus wat je echt doet. */
    if (/hardlo/.test(t)) return "Hardlopen";
    if (/jog/.test(t)) return "Joggen";
    return "Rustig lopen";
  }
  const schoon = (t) => t.replace(/\(.*?\)/g, "").split(/[,;]|\smet\s/)[0].trim();

  function pauzeUit(rest) {
    const t = rest.toLowerCase();
    let m = new RegExp(`wandel\\s+${NUM}\\s*${EENH}(?![a-z])\\s+tussen`, "i").exec(rest);
    if (m) return { ...maat(getal(m[1]), m[2]), soort: "wandel", naam: "Wandelen" };
    m = new RegExp(`met\\s+(?:ruim\\s+)?${NUM}\\s*${EENH}(?![a-z])\\s*([^,;()]*?)\\s*(?:ertussen|tussen)`, "i").exec(rest);
    if (m) {
      const wandel = /wandel/.test(m[3]) && !/jog/.test(m[3]);
      return { ...maat(getal(m[1]), m[2]), soort: wandel ? "wandel" : "rust", naam: wandel ? "Wandelen" : "Rustig joggen" };
    }
    if (/met ruim (\w+ )?wandel/.test(t)) return { sec: 90, soort: "wandel", naam: "Wandelen" };
    if (/met ruim (\w+ )?jog/.test(t)) return { sec: 90, soort: "rust", naam: "Rustig joggen" };
    if (/omlaag|naar beneden|terug/.test(t)) return { handmatig: true, soort: "rust", naam: "Rustig terug" };
    return null;
  }

  function regelUit(r0) {
    let r = String(r0).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().replace(/^(daarna|na afloop|dan)\s+/i, "");
    const delen = r.split(/,\s*daarna\s+/i);
    if (delen.length > 1) return delen.flatMap(regelUit);
    r = r.split(/\s(?:\+|plus)\s/)[0];
    if (/totaal|betekent/i.test(r)) return [];
    /* "2×2 min rustig tussen de blokken" is een pauze bij de vorige reeks, geen eigen reeks. */
    let m = !/\smet\s|;/.test(r) && RE_PAUZE.exec(r);
    if (!m) m = null;
    const pauzeRegel = m;
    m = !pauzeRegel && RE_REEKS.exec(r);
    if (m && +m[1] >= 2 && +m[1] <= 30) {
      const rest = m[4] || "";
      const werkTekst = rest.split(/\smet\s|;/)[0];
      const werk = maat(getal(m[2]), m[3]);
      let soort = soortVan(werkTekst, true);
      let naam = naamVan(soort, werkTekst);
      /* Korte stukjes zonder tempo ("4×100 m soepel") zijn versnellingen. */
      if (soort === "loop" && ((werk.m && werk.m <= 200) || (werk.sec && werk.sec <= 30))) { soort = "hard"; naam = "Versnellen"; }
      return [{ reeks: true, n: +m[1], werk: { ...werk, soort, naam, tempo: tempoVan(werkTekst) }, pauze: pauzeUit(rest) }];
    }
    m = pauzeRegel;
    if (m) {
      const wandel = /wandel/.test(m[3].toLowerCase()) && !/dribbel|jog/.test(m[3].toLowerCase());
      return [{ losPauze: { ...maat(getal(m[1]), m[2]), soort: wandel ? "wandel" : "rust", naam: wandel ? "Wandelen" : "Rustig joggen" } }];
    }
    m = RE_ENKEL.exec(r);
    if (m) {
      const rest = m[3] || "";
      const soort = soortVan(rest, false);
      return [{ enkel: { ...maat(getal(m[1]), m[2]), soort, naam: naamVan(soort, rest), tempo: tempoVan(rest) } }];
    }
    /* "Rustig uitlopen tot 7 km": geen vaste maat, je sluit zelf af. */
    m = /^(?:rustig\s+|even\s+)?(uit|in)lopen\b\s*(.*)$/i.exec(r);
    if (m) {
      const tot = /tot\s+(\d+(?:[.,]\d+)?\s*(?:km|min))/i.exec(m[2] || "");
      return [{ enkel: { soort: "loop", naam: m[1].toLowerCase() === "uit" ? "Uitlopen" : "Inlopen", handmatig: true, tot: tot ? tot[1] : "" } }];
    }
    return [];
  }

  /* Geeft de stappen van een training, of null als er geen blokken in zitten. */
  function stappenVan(s) {
    const items = (s.blocks || []).flatMap(regelUit);
    items.forEach((it, i) => {
      if (it.losPauze) { const vorige = items.slice(0, i).reverse().find((x) => x.reeks); if (vorige && !vorige.pauze) vorige.pauze = it.losPauze; }
    });
    /* Zonder reeks alleen als er minstens twee getimede loopstukken zijn (piramide, 12 + 6 min). */
    const losseLoop = items.filter((x) => x.enkel && x.enkel.soort !== "wandel" && x.enkel.sec).length;
    if (!items.some((x) => x.reeks) && losseLoop < 2) return null;
    const stappen = [];
    items.forEach((it) => {
      if (it.enkel) stappen.push({ ...it.enkel });
      if (!it.reeks) return;
      const kort = (it.werk.sec && it.werk.sec <= 45) || (it.werk.m && it.werk.m <= 200);
      const pauze = it.pauze || (kort ? { sec: 60, soort: "rust", naam: "Rustig joggen" } : { sec: 120, soort: "rust", naam: "Rustig joggen" });
      for (let i = 1; i <= it.n; i++) {
        stappen.push({ ...it.werk, blok: i, van: it.n });
        if (i < it.n) stappen.push({ ...pauze, pauze: true, blok: i, van: it.n });
      }
    });
    stappen.forEach((st) => { st.handmatig = st.handmatig || !st.sec; });
    return stappen;
  }
  const schatSec = (st) => st.sec || (st.m ? (st.m / 1000) * (tempoSec(st.tempo) || (st.soort === "hard" ? 340 : st.soort === "wandel" ? 660 : 420)) : st.pauze ? 60 : 480);

  /* ----- Formatteren ------------------------------------------------- */
  const klok = (sec) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60; return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`; };
  const kortDuur = (st) => st.sec ? (st.sec < 60 ? `${st.sec} sec` : st.sec % 60 ? `${String(st.sec / 60).replace(".", ",")} min` : `${st.sec / 60} min`) : st.m >= 1000 ? `${String(st.m / 1000).replace(".", ",")} km` : st.m ? `${st.m} m` : st.tot ? `tot ${st.tot.replace(".", ",")}` : st.naam === "Rustig terug" ? "tot je beneden bent" : "zo lang als je wilt";
  function zegDuur(st) {
    if (st.sec) {
      const s = st.sec;
      if (s < 60) return `${s} seconden`;
      if (s === 90) return "anderhalve minuut";
      if (s % 60 === 0) return s === 60 ? "1 minuut" : `${s / 60} minuten`;
      if (s % 60 === 30) return `${Math.floor(s / 60)} en een halve minuut`;
      return `${Math.floor(s / 60)} minuten en ${s % 60} seconden`;
    }
    if (st.m) return st.m >= 1000 ? `${String(st.m / 1000).replace(".", ",")} kilometer` : `${st.m} meter`;
    if (st.tot) return `tot ${st.tot.replace("km", "kilometer").replace("min", "minuten")}`;
    return "";
  }
  const zegKlok = (x) => x.replace(/(\d+):(\d\d)/, (_, a, b) => (b === "00" ? a : `${a} ${b}`));
  const zegTempo = (p) => {
    if (!p) return "";
    const [a, b] = p.split("–");
    return b ? ` Tussen ${zegKlok(a)} en ${zegKlok(b)} per kilometer.` : ` Op ${zegKlok(a)} per kilometer.`;
  };

  /* ----- Geluid: stem, piepjes, trillen ------------------------------ */
  const INST_KEY = "bartlopen.stemcoach";
  let inst = { stem: true, piep: true };
  try { inst = { ...inst, ...JSON.parse(localStorage.getItem(INST_KEY) || "{}") }; } catch {}
  const bewaarInst = () => { try { localStorage.setItem(INST_KEY, JSON.stringify(inst)); } catch {} };

  let ctx = null;
  function geluidAan() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = "transient";
    } catch {}
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
    } catch { ctx = null; }
  }
  function piep(freq = 880, duur = 0.13, vol = 0.28) {
    if (!inst.piep || !ctx) return;
    try {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = "sine"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + duur + 0.02);
    } catch {}
  }
  const wisselPiep = () => { piep(988, 0.12); setTimeout(() => piep(1319, 0.32, 0.32), 140); };
  const tril = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };

  let stemNl = null;
  /* Mooiste stem eerst: verbeterde/premium/natuurlijke stemmen, dan Google, dan de rest. */
  function stemScore(v) {
    let p = /^nl[-_]NL/i.test(v.lang) ? 20 : 8;
    if (/premium|enhanced|verbeterd|natural|neural|online/i.test(v.name)) p += 50;
    if (/google/i.test(v.name)) p += 30;
    if (/claire|fenna|colette|maarten|lotte/i.test(v.name)) p += 10;
    if (v.localService) p += 2;
    return p;
  }
  function nlStemmen() {
    try {
      return speechSynthesis.getVoices().filter((x) => /^nl/i.test(x.lang)).sort((a, b) => stemScore(b) - stemScore(a));
    } catch { return []; }
  }
  function zoekStem() {
    const v = nlStemmen();
    stemNl = v.find((x) => x.voiceURI === inst.stemId) || v[0] || null;
    return stemNl;
  }
  const stemLabel = (v) => `${v.name.replace(/\s*\((?:Nederlands|Dutch)[^)]*\)/i, "")}${/^nl[-_]BE/i.test(v.lang) ? " · Vlaams" : ""}`;
  const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if ("speechSynthesis" in window) {
    zoekStem();
    try { speechSynthesis.addEventListener("voiceschanged", () => { zoekStem(); if (S && S.fase === "voor") teken(); }); } catch {}
  }
  function zeg(tekst, wachtrij = false) {
    if (!inst.stem || !("speechSynthesis" in window) || !tekst) return;
    try {
      if (!stemNl) zoekStem();
      if (!stemNl) return;
      if (!wachtrij) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(tekst);
      u.voice = stemNl; u.lang = stemNl.lang; u.rate = 0.96; u.pitch = 1;
      speechSynthesis.speak(u);
    } catch {}
  }

  /* ----- Scherm aan houden ------------------------------------------- */
  let slot = null;
  async function schermAan() {
    try { if ("wakeLock" in navigator && !slot) { slot = await navigator.wakeLock.request("screen"); slot.addEventListener("release", () => { slot = null; }); } } catch { slot = null; }
  }
  const schermVrij = () => { try { slot && slot.release(); } catch {} slot = null; };

  /* ----- Toestand ---------------------------------------------------- */
  let S = null; /* { s, week, day, stappen, idx, fase, stapStart, pauzeVanaf, totaalStart, totaalPauze, flags } */
  let tik = null;
  const nu = () => performance.now();
  const verstreken = () => (S.pauzeVanaf ?? nu()) - S.stapStart;
  const totaal = () => ((S.eindTijd ?? S.pauzeVanaf ?? nu()) - S.totaalStart - S.totaalPauze) / 1000;
  const stap = () => S.stappen[S.idx];

  /* Kort en duidelijk: eerst wat je doet, dan hoe lang. Wat je al weet, zeggen we niet nog eens. */
  function aankondiging(st) {
    const duur = zegDuur(st);
    let t = "";
    if (st.pauze) {
      /* Eerste pauze met duur, daarna alleen nog het woord. */
      t = st.blok === 1 && duur ? `${st.naam}, ${duur}.` : `${st.naam}.`;
    } else if (st.van) {
      if (st.blok === 1) t = `Blok 1 van ${st.van}. ${st.naam}, ${duur}.${zegTempo(st.tempo)}`;
      else if (st.blok === st.van) t = `Laatste blok. ${st.naam}.`;
      else t = `Blok ${st.blok}. ${st.naam}.`;
    } else {
      t = `${st.naam}${duur ? `, ${duur}` : ""}.${zegTempo(st.tempo)}`;
    }
    if (st.handmatig && !S.knopUitgelegd && !(st.pauze && st.blok > 1)) { S.knopUitgelegd = true; t += " Houd Klaar vast als je er bent."; }
    return t;
  }

  function naarStap(i, stil) {
    S.idx = i;
    S.flags = {};
    if (i >= S.stappen.length) return klaar();
    if (!stil) {
      wisselPiep(); tril([90, 60, 90]);
      setTimeout(() => S && S.idx === i && zeg(aankondiging(stap())), 450);
    }
    teken();
  }

  function volgende() {
    if (!S || S.fase !== "loop") return;
    S.stapStart = S.pauzeVanaf ?? nu();
    naarStap(S.idx + 1);
  }

  function loop() {
    if (!S || S.fase !== "loop") return;
    if (S.pauzeVanaf == null) {
      /* Inhalen na een hapering (scherm even uit): sla verlopen tijdblokken stil over. */
      let gesprongen = false;
      while (stap() && stap().sec && verstreken() >= stap().sec * 1000) {
        S.stapStart += stap().sec * 1000;
        if (S.idx + 1 >= S.stappen.length) { S.idx += 1; return klaar(); }
        S.idx += 1; S.flags = {}; gesprongen = true;
      }
      if (gesprongen) { naarStap(S.idx); return; }
      const st = stap();
      if (st.sec) {
        const rest = st.sec - verstreken() / 1000;
        const sec = Math.ceil(rest);
        if (sec <= 3 && sec >= 1 && !S.flags["p" + sec]) { S.flags["p" + sec] = 1; piep(880, 0.11); }
        if (st.sec >= 600 && rest <= st.sec / 2 && !S.flags.half) { S.flags.half = 1; zeg("Halverwege."); }
        if (st.sec >= 300 && rest <= 60 && rest > 50 && !S.flags.min) { S.flags.min = 1; zeg("Nog één minuut."); }
      }
    }
    tekenTijd();
  }

  function klaar() {
    S.fase = "klaar";
    S.eindTijd = nu();
    clearInterval(tik); tik = null;
    piep(1047, 0.15); setTimeout(() => piep(1319, 0.15), 170); setTimeout(() => piep(1568, 0.4, 0.32), 340);
    tril([120, 80, 120, 80, 240]);
    zeg("Klaar. Goed gedaan!");
    schermVrij();
    teken();
  }

  /* ----- Openen en sluiten ------------------------------------------- */
  function open(week, day) {
    const w = PLAN.find((x) => x.week === week);
    const s = w && w.sessions.find((x) => x.day === day);
    const stappen = s && stappenVan(s);
    if (!stappen) return;
    S = { s, week, day, stappen, idx: 0, fase: "voor", flags: {}, totaalPauze: 0 };
    let el = byId("stVenster");
    if (!el) {
      el = document.createElement("div");
      el.id = "stVenster";
      el.className = "st";
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-modal", "true");
      el.setAttribute("aria-label", "Stemcoach");
      document.body.appendChild(el);
      koppel(el);
    }
    el.classList.remove("is-weg");
    document.documentElement.classList.add("st-open");
    zoekStem();
    teken();
  }
  function sluit() {
    clearInterval(tik); tik = null;
    try { speechSynthesis.cancel(); } catch {}
    schermVrij();
    const el = byId("stVenster");
    if (el) { el.classList.add("is-weg"); setTimeout(() => { if (el.classList.contains("is-weg")) el.remove(); }, 260); }
    document.documentElement.classList.remove("st-open");
    S = null;
  }

  function start() {
    geluidAan();
    /* iOS: stem en geluid moeten in de tik zelf beginnen. */
    zeg("Daar gaan we.");
    schermAan();
    S.fase = "aftel";
    teken();
    let n = 3;
    const tel = () => {
      if (!S || S.fase !== "aftel") return;
      const el = byId("stAftel");
      if (n > 0) { if (el) el.textContent = n; piep(660, 0.14); n -= 1; setTimeout(tel, 1000); return; }
      S.fase = "loop";
      S.totaalStart = S.stapStart = nu();
      naarStap(0);
      tik = setInterval(loop, 200);
    };
    setTimeout(tel, 900);
  }
  function pauzeWissel() {
    if (!S || S.fase !== "loop") return;
    if (S.pauzeVanaf == null) { S.pauzeVanaf = nu(); zeg("Pauze."); piep(523, 0.2); }
    else { const d = nu() - S.pauzeVanaf; S.stapStart += d; S.totaalPauze += d; S.pauzeVanaf = null; geluidAan(); zeg("Verder."); }
    teken();
  }
  function afvinken() {
    const sec = Math.round(totaal());
    const s = S;
    sluit();
    const mi = byId("fTimeMinutes"), se = byId("fTimeSeconds"), knop = byId("toggleDone");
    if (mi && se && !mi.value && !se.value) {
      mi.value = Math.floor(sec / 60); se.value = sec % 60;
      mi.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (knop && !knop.classList.contains("is-done")) knop.click();
    else if (byId("saveSession")) byId("saveSession").click();
    return s;
  }

  /* ----- Vasthouden om te tikken (tegen tikken in je zak) ------------ */
  function koppel(el) {
    let houd = null;
    const actie = (k) => {
      const a = k.dataset.st;
      if (a === "start") start();
      else if (a === "sluit") sluit();
      else if (a === "pauze") pauzeWissel();
      else if (a === "volgende" || a === "klaar") volgende();
      else if (a === "stop") { if (S && S.fase === "loop") { S.eindTijd = nu(); clearInterval(tik); tik = null; S.fase = "klaar"; S.gestopt = true; try { speechSynthesis.cancel(); } catch {} schermVrij(); teken(); } }
      else if (a === "afvinken") afvinken();
      else if (a === "proef") { geluidAan(); zeg("Blok 1 van 6. Hardlopen, 2 minuten."); }
      else if (a === "stem" || a === "piep") { inst[a] = !inst[a]; bewaarInst(); if (a === "stem" && inst.stem) { geluidAan(); zeg("De stem staat aan."); } if (a === "piep" && inst.piep) { geluidAan(); wisselPiep(); } teken(); }
    };
    const stopHoud = () => { if (houd) { clearTimeout(houd.t); houd.k.classList.remove("is-houden"); houd = null; } };
    el.addEventListener("pointerdown", (ev) => {
      const k = ev.target.closest("[data-houd]");
      if (!k) return;
      stopHoud();
      k.classList.add("is-houden");
      houd = { k, t: setTimeout(() => { k.classList.remove("is-houden"); houd = null; tril(40); actie(k); }, +k.dataset.houd || 550) };
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((t) => el.addEventListener(t, stopHoud));
    el.addEventListener("change", (ev) => {
      if (!ev.target.matches("[data-stemkeuze]")) return;
      inst.stemId = ev.target.value; bewaarInst(); zoekStem();
      geluidAan(); zeg("Hoi! Zo klink ik.");
    });
    el.addEventListener("contextmenu", (ev) => { if (ev.target.closest("[data-houd]")) ev.preventDefault(); });
    el.addEventListener("click", (ev) => {
      const k = ev.target.closest("[data-st]");
      if (!k) return;
      /* Vasthoud-knoppen reageren alleen op een toetsenbord-klik direct. */
      if (k.hasAttribute("data-houd") && ev.detail !== 0) return;
      actie(k);
    });
  }

  /* ----- Tekenen ----------------------------------------------------- */
  const groepen = (stappen) => {
    const uit = [];
    stappen.forEach((st) => {
      if (st.pauze) return;
      const laatste = uit[uit.length - 1];
      if (st.van && laatste && laatste.reeks && st.blok > 1) return;
      if (st.van) {
        const p = stappen.find((x) => x.pauze && x.van === st.van && x.blok === st.blok);
        uit.push({ reeks: true, st, p });
      } else uit.push({ st });
    });
    return uit;
  };
  const segmenten = (stappen, huidig) => {
    const tot = stappen.reduce((a, x) => a + schatSec(x), 0);
    return `<div class="st-seg" aria-hidden="true">${stappen.map((x, i) => `<i class="s-${x.soort}${i < huidig ? " is-af" : ""}${i === huidig ? " is-nu" : ""}" style="flex:${Math.max(0.6, (schatSec(x) / tot) * 100)}"></i>`).join("")}</div>`;
  };

  function teken() {
    const el = byId("stVenster");
    if (!el || !S) return;
    const { s } = S;
    const totSchat = S.stappen.reduce((a, x) => a + schatSec(x), 0);
    el.dataset.fase = S.fase;
    if (S.fase === "voor") {
      el.dataset.soort = "voor";
      const geenStem = !stemNl && "speechSynthesis" in window;
      el.innerHTML = `
        <div class="st-top"><span class="st-kicker">🎧 Stemcoach</span><button type="button" class="st-x" data-st="sluit" aria-label="Sluiten">×</button></div>
        <div class="st-voor">
          <h2>${esc(s.title)}</h2>
          <p class="st-meta">±${Math.round(totSchat / 60)} min · ${((n) => n ? `${n} blokken` : `${S.stappen.filter((x) => !x.van && x.soort !== "wandel").length} loopstukken`)(S.stappen.filter((x) => !x.pauze && x.van).length)}</p>
          ${segmenten(S.stappen, -1)}
          <ol class="st-lijst">${groepen(S.stappen).map((g) => g.reeks
            ? `<li><span class="st-dot s-${g.st.soort}"></span><span><b>${g.st.van}× ${esc(kortDuur(g.st))} ${esc(g.st.naam.toLowerCase())}</b>${g.st.tempo ? ` <small>${esc(g.st.tempo)} /km</small>` : ""}${g.p ? `<br><small>met ${esc(kortDuur(g.p))} ${esc(g.p.naam.toLowerCase())} ertussen</small>` : ""}</span></li>`
            : `<li><span class="st-dot s-${g.st.soort}"></span><span><b>${g.st.sec || g.st.m ? `${esc(kortDuur(g.st))} ${esc(g.st.naam.toLowerCase())}` : `${esc(g.st.naam)} ${esc(kortDuur(g.st))}`}</b>${g.st.tempo ? ` <small>${esc(g.st.tempo)} /km</small>` : ""}</span></li>`).join("")}</ol>
          <div class="st-keuzes">
            <button type="button" class="st-keuze ${inst.stem ? "is-aan" : ""}" data-st="stem" aria-pressed="${inst.stem}">🗣️ Stem</button>
            <button type="button" class="st-keuze ${inst.piep ? "is-aan" : ""}" data-st="piep" aria-pressed="${inst.piep}">🔔 Piepjes</button>
          </div>
          ${inst.stem && stemNl ? (() => {
            const lijst = nlStemmen();
            return `<div class="st-stem">
              ${lijst.length > 1
                ? `<label class="st-stem-kies"><span>Stem</span><select data-stemkeuze>${lijst.map((v) => `<option value="${esc(v.voiceURI)}"${v === stemNl ? " selected" : ""}>${esc(stemLabel(v))}</option>`).join("")}</select></label>`
                : `<span class="st-stem-kies"><span>Stem</span><b>${esc(stemLabel(stemNl))}</b></span>`}
              <button type="button" class="st-proef" data-st="proef">▶ Luister</button>
            </div>
            ${isIos && !lijst.some((v) => /premium|enhanced|verbeterd/i.test(v.name)) ? `<p class="st-tip st-tip-stem">Mooiere stem? Op je iPhone: Instellingen › Toegankelijkheid › Gesproken materiaal › Stemmen › Nederlands. Download daar Claire of Xander (verbeterd).</p>` : ""}`;
          })() : ""}
          <p class="st-tip">${geenStem ? "Geen Nederlandse stem gevonden op dit toestel, je hoort de piepjes. " : ""}Geluid aan en niet op stil. Je scherm blijft aan; tijdens het lopen houd je een knop even vast.</p>
          <button type="button" class="st-start" data-st="start">Start</button>
        </div>`;
      return;
    }
    if (S.fase === "aftel") {
      el.dataset.soort = (S.stappen[0] || {}).soort || "loop";
      el.innerHTML = `
        <div class="st-top"><span class="st-kicker">🎧 Stemcoach</span></div>
        <div class="st-aftel-wrap"><p>Daar gaan we</p><b id="stAftel" class="st-aftel">3</b><p class="st-eerst">Eerst: ${esc(S.stappen[0].naam.toLowerCase())}, ${esc(kortDuur(S.stappen[0]))}</p></div>`;
      return;
    }
    if (S.fase === "klaar") {
      el.dataset.soort = "klaar";
      const af = S.stappen.filter((x, i) => i < S.idx && !x.pauze).length;
      el.innerHTML = `
        <div class="st-top"><span class="st-kicker">🎧 Stemcoach</span><button type="button" class="st-x" data-st="sluit" aria-label="Sluiten">×</button></div>
        <div class="st-klaar">
          <div class="st-medaille" aria-hidden="true">${S.gestopt ? "👏" : "🎉"}</div>
          <h2>${S.gestopt ? "Gestopt, ook goed!" : "Klaar, top gedaan!"}</h2>
          <p class="st-meta">${klok(totaal())} onderweg${S.gestopt ? ` · ${af} van ${S.stappen.filter((x) => !x.pauze).length} delen` : ""}</p>
          ${segmenten(S.stappen, S.idx)}
          <button type="button" class="st-start" data-st="afvinken">✓ Afvinken en tijd invullen</button>
          <button type="button" class="st-zacht" data-st="sluit">Nog niet, sluiten</button>
        </div>`;
      return;
    }
    const st = stap();
    const volg = S.stappen[S.idx + 1];
    el.dataset.soort = st.soort;
    el.innerHTML = `
      <div class="st-top"><span class="st-kicker">🎧 ${esc(s.title)}</span>
        <button type="button" class="st-x st-x-houd" data-st="stop" data-houd="900" aria-label="Stoppen (vasthouden)">■</button></div>
      <div class="st-loop">
        <p class="st-blok">${st.pauze ? `Na blok ${st.blok} van ${st.van}` : st.van ? (st.blok === st.van ? `Laatste blok · ${st.blok} van ${st.van}` : `Blok ${st.blok} van ${st.van}`) : "&nbsp;"}</p>
        <h2 class="st-naam">${esc(st.naam)}</h2>
        <p class="st-sub">${st.tempo ? `${st.m ? `${esc(kortDuur(st))} · ` : ""}${esc(st.tempo)} /km` : esc(kortDuur(st))}</p>
        <div class="st-klok" id="stKlok">${st.sec ? klok(st.sec) : "0:00"}</div>
        ${st.sec ? `<div class="st-balk"><i id="stBalk"></i></div>` : `<p class="st-uitleg">${st.m ? `Loop ${esc(kortDuur(st))}${st.tempo ? ` op ${esc(st.tempo)} /km` : ""}. De klok telt mee.` : st.naam === "Rustig terug" ? "Rustig terug. De klok telt mee." : `${esc(st.naam)} ${esc(kortDuur(st))}. Houd klaar vast als je zover bent.`}</p>`}
        <p class="st-hierna">${volg ? `Hierna: <b>${esc(volg.naam)}</b> · ${esc(kortDuur(volg))}` : "Hierna: <b>klaar!</b> 🎉"}</p>
      </div>
      <div class="st-onder">
        ${segmenten(S.stappen, S.idx)}
        <p class="st-totaal"><span id="stTotaal">${klok(totaal())}</span> onderweg${S.pauzeVanaf != null ? " · <b>pauze</b>" : ""}</p>
        <div class="st-knoppen">
          ${st.handmatig
            ? `<button type="button" class="st-groot" data-st="klaar" data-houd="450"><span>✓ Klaar</span><small>vasthouden</small></button>`
            : ""}
          <div class="st-rij">
            <button type="button" class="st-knop" data-st="pauze" data-houd="550"><span>${S.pauzeVanaf != null ? "▶ Verder" : "❚❚ Pauze"}</span><small>vasthouden</small></button>
            ${st.handmatig ? "" : `<button type="button" class="st-knop" data-st="volgende" data-houd="550"><span>⏭ Volgende</span><small>vasthouden</small></button>`}
          </div>
        </div>
      </div>`;
    tekenTijd();
  }
  function tekenTijd() {
    if (!S || S.fase !== "loop") return;
    const st = stap(), k = byId("stKlok"), b = byId("stBalk"), t = byId("stTotaal");
    const e = verstreken() / 1000;
    if (k) k.textContent = st.sec ? klok(Math.ceil(st.sec - e)) : klok(e);
    if (b && st.sec) b.style.transform = `scaleX(${Math.min(1, e / st.sec)})`;
    if (t) t.textContent = klok(totaal());
  }

  /* Terug in beeld: scherm weer aan houden en direct bijwerken. */
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && S && S.fase === "loop") { schermAan(); geluidAan(); loop(); }
  });

  /* ----- Kaart in de training ---------------------------------------- */
  function kaartInDetail(week, day) {
    const w = PLAN.find((x) => x.week === week);
    const s = w && w.sessions.find((x) => x.day === day);
    if (!s) return;
    const isWedstrijd = (w.race || w.tuneup || w.finish) && s.day === w.sessions[w.sessions.length - 1].day;
    if (isWedstrijd) return;
    const stappen = stappenVan(s);
    if (!stappen) return;
    const lijst = document.querySelector("#detailBody .block-list");
    const blok = lijst && lijst.closest("section");
    if (!blok || byId("stKaart")) return;
    const tot = stappen.reduce((a, x) => a + schatSec(x), 0);
    const sec = document.createElement("section");
    sec.id = "stKaart";
    sec.className = "detail-block st-kaart";
    sec.innerHTML = `
      <div class="st-kaart-top">
        <span class="st-ico" aria-hidden="true">🎧</span>
        <div><h4>Stemcoach</h4><p>Ik tel je blokken af en zeg wanneer je wisselt. Telefoon mee, geluid aan.</p></div>
      </div>
      ${segmenten(stappen, -1)}
      <button type="button" class="st-kaart-knop">Start stemcoach <span>±${Math.round(tot / 60)} min</span></button>`;
    sec.querySelector(".st-kaart-knop").addEventListener("click", () => open(week, day));
    blok.after(sec);
  }

  const origineelDetail = openDetail;
  openDetail = function (week, day) {
    const r = origineelDetail.apply(this, arguments);
    try { kaartInDetail(week, day); } catch (err) { console.error(err); }
    return r;
  };

  /* Voor testen en voor andere onderdelen. */
  window.bartlopenStemcoach = { stappenVan, regelUit, open };
})();
