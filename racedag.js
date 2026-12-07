/* ================================================================== *
 *  Racedag-plan · bartlopen Run Coach
 *  Voor elke wedstrijd, tijdrit of finale in kilometers:
 *  - voorspelde eindtijd (Riegel, op basis van je snelste training)
 *  - doeltijd (uit het schema, zelf aan te passen)
 *  - tempoplan per km of per 5 km (vlak, of rustig starten)
 *  - eet- en drinkschema dat meeschaalt met hoe lang je onderweg bent
 *  - paklijst om af te vinken
 *  Op het beginscherm verschijnt het plan vanaf 3 weken voor de volgende
 *  wedstrijd. Alles per loper bewaard (ook in duo-apps).
 *  Hetzelfde bestand in elke app; haakt in op openDetail en renderAll.
 * ================================================================== */
(() => {
  if (typeof PLAN === "undefined" || typeof openDetail !== "function" || typeof renderAll !== "function") return;
  if (typeof UNIT !== "undefined" && UNIT !== "km") return;

  const byId = (x) => document.getElementById(x);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const getal = (v) => parseFloat(String(v ?? "").replace(",", ".")) || 0;
  const nl = (n, d = 1) => String(Math.round(n * 10 ** d) / 10 ** d).replace(".", ",");
  const wie = () => (typeof wieBenIk === "function" && wieBenIk()) || "";
  const OPSLAG = () => `${STORE_KEY}.racedag`;
  const VOORAF = 21; /* dagen voor de wedstrijd dat de kaart op het beginscherm komt */

  /* ----- Tijd ---------------------------------------------------------- */
  function klok(sec, altijdUur) {
    sec = Math.max(0, Math.round(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h || altijdUur ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
  }
  const tempo = (secPerKm) => `${Math.floor(secPerKm / 60)}:${String(Math.round(secPerKm % 60)).padStart(2, "0")}`;
  function tijdVan(t) {
    if (typeof parseTime === "function") return parseTime(t) || 0;
    const d = String(t || "").split(":").map(Number);
    return d.length === 3 ? d[0] * 3600 + d[1] * 60 + d[2] : d.length === 2 ? d[0] * 60 + d[1] : 0;
  }

  /* ----- Wedstrijden in het schema ------------------------------------- */
  function afstandVan(s) {
    const t = `${s.title || ""}`.toLowerCase();
    if (/kwart marathon/.test(t)) return 10.55;
    if (/halve marathon|halve afstand/.test(t)) return 21.1;
    if (/marathon/.test(t)) return 42.195;
    const m = /(\d+(?:[.,]\d+)?)\s*km/.exec(t);
    if (m) return getal(m[1]);
    return getal(s.km);
  }
  function datumVan(w, s) {
    if (typeof dateAtDay !== "function" || typeof DAY_OFFSET === "undefined") return null;
    const d = dateAtDay((w.week - 1) * 7 + (DAY_OFFSET[s.day] ?? 6));
    d.setHours(0, 0, 0, 0);
    return d;
  }
  let _ev = null;
  function evenementen() {
    if (_ev) return _ev;
    _ev = [];
    PLAN.forEach((w) => {
      if (!(w.race || w.tuneup || w.finish)) return;
      const s = w.sessions[w.sessions.length - 1];
      const km = afstandVan(s);
      if (!km || km < 3) return;
      _ev.push({ w, s, id: sid(w.week, s.day), km, datum: datumVan(w, s), hoofd: !!w.race });
    });
    const laatste = _ev[_ev.length - 1];
    if (laatste && !_ev.some((e) => e.hoofd)) laatste.hoofd = true;
    return _ev;
  }
  const evVan = (week, day) => evenementen().find((e) => e.w.week === week && e.s.day === day) || null;
  const naam = (e) => String(e.s.title || "").replace(/^[^\p{L}\d]+/u, "").trim();
  function dagenTot(e) {
    if (!e.datum) return null;
    const vandaag = new Date(); vandaag.setHours(0, 0, 0, 0);
    return Math.round((e.datum - vandaag) / 864e5);
  }
  function volgende() {
    return evenementen().find((e) => {
      const d = dagenTot(e);
      return d != null && d >= 0 && !(log[e.id] || {}).done;
    }) || null;
  }

  /* Doeltijd uit de tekst: "onder het uur", "richttijd 2:15", "onder de 46:00", "in 60 min" */
  function doelUitTekst(tekst, km) {
    const re = /(?:onder|richttijd|rond|in|binnen)\s+(?:de\s+)?(?:(het uur)|(\d+)\s*uur|(\d{1,2}):(\d{2})(?::(\d{2}))?|(\d+)\s*min)/gi;
    let m;
    while ((m = re.exec(tekst || ""))) {
      const kans = [];
      if (m[1]) kans.push(3600);
      else if (m[2]) kans.push(+m[2] * 3600);
      else if (m[6]) kans.push(+m[6] * 60);
      else if (m[5] != null) kans.push(+m[3] * 3600 + +m[4] * 60 + +m[5]);
      else { kans.push(+m[3] * 3600 + +m[4] * 60); kans.push(+m[3] * 60 + +m[4]); }
      const goed = kans.find((t) => t / km >= 180 && t / km <= 780);
      if (goed) return goed;
    }
    /* Doel als tempo: "25 km op 4:30-5:00 per km" → het midden van die band */
    const p = /(\d):(\d\d)(?:\s*[-–]\s*(\d):(\d\d))?\s*(?:\/|per)\s*km/i.exec(tekst || "");
    if (p) {
      const a = +p[1] * 60 + +p[2], b = p[3] ? +p[3] * 60 + +p[4] : a;
      const t = Math.round((((a + b) / 2) * km) / 60) * 60;
      if (t / km >= 180 && t / km <= 780) return t;
    }
    return 0;
  }
  function doelUitSchema(e) {
    const eigen = doelUitTekst(`${e.s.goal || ""} ${e.s.title || ""}`, e.km);
    if (eigen) return eigen;
    if (!e.hoofd) return 0;
    const p = typeof GOAL_PERSOON !== "undefined" && GOAL_PERSOON ? GOAL_PERSOON[wie()] : "";
    return doelUitTekst(`${p || ""} ${typeof GOAL !== "undefined" ? GOAL : ""}`, e.km);
  }

  /* ----- Voorspelling (Riegel: T2 = T1 × (D2 / D1)^1,06) ---------------- */
  function voorspel(km) {
    let best = null;
    PLAN.forEach((w) => w.sessions.forEach((s) => {
      const x = log[sid(w.week, s.day)];
      if (!x || !x.done) return;
      const d = getal(x.distance), t = tijdVan(x.time);
      if (d < 3 || !t || t / d < 150 || t / d > 900) return;
      const v = t * Math.pow(km / d, 1.06);
      if (!best || v < best.tijd) best = { tijd: v, d, t, week: w.week, titel: s.title };
    }));
    return best;
  }

  /* ----- Opslag per loper ---------------------------------------------- */
  function lees() { try { return JSON.parse(localStorage.getItem(OPSLAG()) || "{}"); } catch { return {}; } }
  function schrijf(x) { try { localStorage.setItem(OPSLAG(), JSON.stringify(x)); } catch {} }
  function doelVan(e) {
    const st = lees();
    if (st.doel && st.doel[e.id]) return { sec: st.doel[e.id], bron: "eigen" };
    const s = doelUitSchema(e);
    if (s) return { sec: s, bron: "schema" };
    const v = voorspel(e.km);
    if (v) return { sec: Math.ceil(v.tijd / 60) * 60, bron: "voorspelling" };
    return { sec: 0, bron: "" };
  }

  /* ----- Tempoplan ----------------------------------------------------- */
  function punten(km) {
    const p = [];
    if (km <= 12) for (let i = 1; i < km - 0.05; i++) p.push(i);
    else {
      for (let i = 5; i < km - 0.05; i += 5) p.push(i);
      if (km > 40) p.splice(p.findIndex((x) => x > 21.1), 0, 21.1);
    }
    p.push(km);
    return p;
  }
  /* "rustig": eerste helft 1,5% langzamer, tweede helft sneller, zelfde eindtijd. */
  function splits(km, doel, strategie) {
    const gem = doel / km, f = strategie === "rustig" ? 0.015 : 0;
    const p1 = gem * (1 + f), p2 = gem * (1 - f);
    const tijdOp = (x) => (x <= km / 2 ? x * p1 : (km / 2) * p1 + (x - km / 2) * p2);
    let vorig = 0;
    return punten(km).map((x) => {
      const t = tijdOp(x), stuk = x - vorig, pp = (t - tijdOp(vorig)) / stuk;
      vorig = x;
      return { x, t, pp };
    });
  }

  /* ----- Eten en drinken ----------------------------------------------- */
  function eetschema(doel, km) {
    const lang = doel > 90 * 60, gels = doel > 75 * 60;
    const voor = [
      ["🍝", lang ? "De 2 dagen ervoor" : "Avond ervoor", lang ? "Wat extra rijst, pasta, brood of aardappels bij elke maaltijd. Niks nieuws proberen." : "Gewoon eten wat je kent, met rijst, pasta of aardappels. Niks nieuws proberen."],
      ["🥣", "2,5 tot 3 uur voor de start", "Ontbijt dat je kent: brood met jam of honing, havermout of een banaan. Een glas water erbij."],
      ["💧", "1 uur voor de start", "Laatste slokjes water. Een banaan of een koekje mag nog."],
    ];
    if (gels) voor.push(["⚡", "Vlak voor de start", "Eerste gel, met een slokje water. Alleen een gel die je in training getest hebt."]);
    const tijdens = [];
    if (doel < 50 * 60) tijdens.push(["💧", "Onderweg", "Je hebt niks nodig. Bij een drinkpost een slokje als je dorst hebt."]);
    else if (!gels) tijdens.push(["💧", "Onderweg", "Bij de drinkpost een paar slokjes water. Een gel is niet nodig."]);
    else {
      tijdens.push(["💧", "Elke drinkpost", "Een paar slokjes, ook als je nog geen dorst hebt."]);
      for (let t = 35 * 60; t < doel - 15 * 60; t += 35 * 60) {
        tijdens.push(["⚡", `Na ${klok(t, true).replace(/:00$/, "")}`, `Gel, rond km ${nl((t / doel) * km, 0)}. Neem hem bij een drinkpost als het kan.`]);
      }
    }
    const na = [["🥤", "Na de finish", "Drinken, iets zouts en binnen een uur eten. Chocolademelk en een broodje zijn top."]];
    return { voor, tijdens, na };
  }

  /* ----- Paklijst ------------------------------------------------------ */
  function paklijst(doel) {
    const l = [
      "Startnummer en 4 spelden (of een racebelt)",
      "Chip, als die los zit",
      "Schoenen die je al kent",
      "Sokken die niet schuren",
      "Kleding voor het weer van morgen",
      "Horloge opgeladen",
    ];
    if (doel > 60 * 60) l.push("Vaseline of pleisters tegen schuren");
    if (doel > 75 * 60) l.push(`Gels: ${Math.max(1, Math.floor((doel - 15 * 60) / (35 * 60)) + 1)} stuks, plus 1 reserve`);
    l.push("Oude trui of vuilniszak voor bij de start", "Droge kleding en een handdoek voor na de finish", "Drinken en iets te eten voor na de finish", "Reis geregeld: OV, parkeren of wie je brengt", "Wekker gezet");
    return l;
  }

  /* ----- Het venster --------------------------------------------------- */
  let huidig = null;
  function sluit() {
    const wrap = byId("rdVenster");
    if (!wrap || wrap.classList.contains("is-weg")) return;
    wrap.classList.add("is-weg");
    document.documentElement.classList.remove("rd-open");
    setTimeout(() => wrap.remove(), 260);
    huidig = null;
  }
  function open(week, day) {
    const e = evVan(week, day);
    if (!e) return;
    huidig = { e, strategie: "vlak" };
    let wrap = byId("rdVenster");
    if (wrap) wrap.remove();
    wrap = document.createElement("div");
    wrap.id = "rdVenster";
    wrap.className = "rd-wrap";
    wrap.innerHTML = `<div class="rd-backdrop"></div><div class="rd-sheet" role="dialog" aria-modal="true" aria-label="Racedag-plan"></div>`;
    document.body.appendChild(wrap);
    document.documentElement.classList.add("rd-open");
    wrap.querySelector(".rd-backdrop").addEventListener("click", sluit);
    koppel(wrap.querySelector(".rd-sheet"));
    teken();
  }
  const opEsc = (ev) => { if (ev.key === "Escape" && byId("rdVenster")) sluit(); };
  document.addEventListener("keydown", opEsc);

  function tijdVelden(sec, metUur) {
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.round(sec % 60);
    const veld = (k, v, max, lab) => `<label class="rd-veld"><input type="number" inputmode="numeric" min="0" max="${max}" data-tijd="${k}" value="${sec ? (k === "h" ? v : String(v).padStart(2, "0")) : ""}" placeholder="${k === "h" ? "0" : "00"}" aria-label="${lab}"><small>${lab}</small></label>`;
    return `<div class="rd-tijd">${metUur ? `${veld("h", h, 9, "uur")}<b>:</b>` : ""}${veld("m", metUur ? m : h * 60 + m, metUur ? 59 : 599, "min")}<b>:</b>${veld("s", s, 59, "sec")}</div>`;
  }

  function teken() {
    const sheet = document.querySelector("#rdVenster .rd-sheet");
    if (!sheet || !huidig) return;
    const { e } = huidig;
    const doel = doelVan(e), v = voorspel(e.km);
    const dagen = dagenTot(e);
    const metUur = e.km >= 15 || doel.sec >= 3600;
    const datum = e.datum ? e.datum.toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" }) : "";
    const st = lees(), afgevinkt = new Set((st.pak && st.pak[e.id]) || []);
    const lijst = paklijst(doel.sec || (v ? v.tijd : e.km * 400));
    const eten = eetschema(doel.sec || (v ? v.tijd : e.km * 400), e.km);
    const tel = dagen == null ? "" : dagen > 1 ? `nog ${dagen} dagen` : dagen === 1 ? "morgen!" : dagen === 0 ? "vandaag!" : "gelopen";

    let vTekst = `<p class="rd-leeg">Vul bij je trainingen afstand en tijd in, dan reken ik je eindtijd uit.</p>`;
    if (v) {
      const verschil = doel.sec ? v.tijd - doel.sec : 0;
      const oordeel = !doel.sec ? "" : verschil <= 0 ? `<span class="rd-tag is-goed">🎯 Op schema voor je doel</span>`
        : verschil < doel.sec * 0.03 ? `<span class="rd-tag">Bijna! Nog ${klok(verschil)} eraf</span>`
        : `<span class="rd-tag">Nog ${klok(verschil)} te gaan${dagen > 13 ? `, en nog ${Math.round(dagen / 7)} weken om te groeien` : ""}</span>`;
      vTekst = `<div class="rd-groot">${klok(v.tijd)}</div>
        <p class="rd-klein">Op basis van je snelste loop: ${nl(v.d)} km in ${klok(v.t)} (week ${v.week}). Rustige loopjes tellen ook mee, dus na een tijdrit of snelle training wordt dit scherper.</p>${oordeel}`;
    }

    const sp = doel.sec ? splits(e.km, doel.sec, huidig.strategie) : [];
    sheet.innerHTML = `
      <span class="rd-handle" aria-hidden="true"></span>
      <div class="rd-kop">
        <div><p class="rd-kicker">🏁 Racedag-plan${wie() ? ` · ${esc(wie())}` : ""}</p>
          <h3>${esc(naam(e))}</h3>
          <p class="rd-sub">${nl(e.km, 2)} km${datum ? ` · ${esc(datum)}` : ""}${tel ? ` · <b>${tel}</b>` : ""}</p></div>
        <button type="button" class="rd-x" data-rd="sluit" aria-label="Sluiten">×</button>
      </div>

      <section class="rd-blok">
        <h4>🔮 Voorspelde eindtijd</h4>
        ${vTekst}
      </section>

      <section class="rd-blok">
        <h4>🎯 Jouw doeltijd</h4>
        ${tijdVelden(doel.sec, metUur)}
        <p class="rd-klein">${doel.bron === "schema" ? "Uit je schema. Pas hem gerust aan." : doel.bron === "voorspelling" ? "Op basis van je voorspelling. Pas hem gerust aan." : doel.bron === "eigen" ? `Zelf ingesteld. <button type="button" class="rd-link" data-rd="herstel">Terug naar het schema</button>` : "Vul een doeltijd in, dan maak ik je tempoplan."}</p>
      </section>

      ${doel.sec ? `<section class="rd-blok">
        <h4>⏱️ Tempoplan <span class="rd-gem">${tempo(doel.sec / e.km)} /km</span></h4>
        <div class="rd-keuze" role="group" aria-label="Strategie">
          <button type="button" data-rd="vlak" class="${huidig.strategie === "vlak" ? "is-aan" : ""}">Vlak</button>
          <button type="button" data-rd="rustig" class="${huidig.strategie === "rustig" ? "is-aan" : ""}">Rustig starten</button>
        </div>
        <p class="rd-klein">${huidig.strategie === "vlak" ? "Elke kilometer even snel. Het makkelijkst om vol te houden." : "De eerste helft iets rustiger, de tweede helft iets sneller. Zo hou je over voor het einde."}</p>
        <table class="rd-tabel"><thead><tr><th>Bij</th><th>Tijd</th><th>Tempo</th></tr></thead><tbody>
          ${sp.map((r, i) => `<tr${i === sp.length - 1 ? ' class="is-finish"' : ""}><td>${i === sp.length - 1 ? "🏁 Finish" : Math.abs(r.x - 21.1) < 0.01 ? "Halve" : `${nl(r.x, 1)} km`}</td><td>${klok(r.t)}</td><td>${tempo(r.pp)}</td></tr>`).join("")}
        </tbody></table>
        <p class="rd-klein">Tip: kijk bij elk bord naar de tijd, niet bij elke stap naar je horloge.</p>
      </section>` : ""}

      <section class="rd-blok">
        <h4>🍌 Eten en drinken</h4>
        <ul class="rd-eten">
          ${[...eten.voor, ...eten.tijdens, ...eten.na].map(([ico, wanneer, wat]) => `<li><span class="rd-ico">${ico}</span><span><b>${esc(wanneer)}</b><br>${esc(wat)}</span></li>`).join("")}
        </ul>
      </section>

      <section class="rd-blok">
        <h4>🎒 Paklijst <span class="rd-gem">${[...afgevinkt].filter((i) => i < lijst.length).length}/${lijst.length}</span></h4>
        <ul class="rd-pak">
          ${lijst.map((t, i) => `<li><label><input type="checkbox" data-pak="${i}"${afgevinkt.has(i) ? " checked" : ""}><span>${esc(t)}</span></label></li>`).join("")}
        </ul>
        ${afgevinkt.size ? `<button type="button" class="rd-link" data-rd="leeg">Alles weer uitvinken</button>` : ""}
      </section>

      <button type="button" class="btn-primary rd-klaar" data-rd="sluit">Top, ik ben er klaar voor 💪</button>`;
  }

  function koppel(sheet) {
    sheet.addEventListener("click", (ev) => {
      const k = ev.target.closest("[data-rd]");
      if (!k || !huidig) return;
      const a = k.dataset.rd, { e } = huidig;
      if (a === "sluit") return sluit();
      if (a === "vlak" || a === "rustig") { huidig.strategie = a; teken(); return; }
      const st = lees();
      if (a === "herstel") { if (st.doel) delete st.doel[e.id]; schrijf(st); teken(); }
      if (a === "leeg") { if (st.pak) delete st.pak[e.id]; schrijf(st); teken(); }
    });
    sheet.addEventListener("change", (ev) => {
      if (!huidig) return;
      const { e } = huidig, st = lees();
      if (ev.target.matches("[data-pak]")) {
        st.pak = st.pak || {};
        const set = new Set(st.pak[e.id] || []), i = +ev.target.dataset.pak;
        if (ev.target.checked) set.add(i); else set.delete(i);
        st.pak[e.id] = [...set];
        schrijf(st);
        const tel = sheet.querySelectorAll("[data-pak]:checked").length, alle = sheet.querySelectorAll("[data-pak]").length;
        const g = ev.target.closest(".rd-blok").querySelector(".rd-gem");
        if (g) g.textContent = `${tel}/${alle}`;
        if (tel === alle && typeof toast === "function") toast("Alles ingepakt! 🎒");
        return;
      }
      if (ev.target.matches("[data-tijd]")) {
        const val = (k) => { const x = sheet.querySelector(`[data-tijd="${k}"]`); return x ? Math.max(0, parseInt(x.value, 10) || 0) : 0; };
        const sec = val("h") * 3600 + val("m") * 60 + Math.min(59, val("s"));
        st.doel = st.doel || {};
        if (sec && sec / e.km >= 150 && sec / e.km <= 900) st.doel[e.id] = sec;
        else if (!sec) delete st.doel[e.id];
        else { if (typeof toast === "function") toast("Die tijd klopt niet helemaal, check 'm even"); return; }
        schrijf(st);
        teken();
      }
    });
  }

  /* ----- Kaart in de training ------------------------------------------ */
  function kaartInDetail(week, day) {
    const e = evVan(week, day);
    const body = byId("detailBody");
    if (!e || !body || byId("rdKaart")) return;
    const anker = body.querySelector(".coach-bubble") || body.querySelector(".detail-hero");
    if (!anker) return;
    const sec = document.createElement("section");
    sec.id = "rdKaart";
    sec.className = "detail-block rd-kaart";
    sec.innerHTML = `
      <div class="rd-kaart-top"><span class="rd-kaart-ico" aria-hidden="true">🏁</span>
        <div><h4>Racedag-plan</h4><p>Jouw voorspelde tijd, tempo per ${e.km <= 12 ? "km" : "5 km"}, eten en drinken en een paklijst.</p></div></div>
      <button type="button" class="rd-kaart-knop">Open je racedag-plan</button>`;
    sec.querySelector("button").addEventListener("click", () => open(week, day));
    anker.after(sec);
  }

  /* ----- Kaart op het beginscherm (laatste 3 weken) --------------------- */
  function renderThuis() {
    const oud = byId("rdThuis");
    const e = volgende(), d = e ? dagenTot(e) : null;
    if (!e || d == null || d > VOORAF) { if (oud) oud.remove(); return; }
    const anker = byId("nextUp");
    if (!anker) return;
    const el = oud || document.createElement("button");
    el.type = "button";
    el.id = "rdThuis";
    el.className = "rd-thuis";
    const st = lees(), lijst = paklijst(doelVan(e).sec || e.km * 400), pak = ((st.pak && st.pak[e.id]) || []).length;
    el.innerHTML = `<span class="rd-thuis-ico" aria-hidden="true">🏁</span>
      <span class="rd-thuis-tekst"><small>${d === 0 ? "Vandaag is het zover!" : d === 1 ? "Morgen is het zover!" : `Nog ${d} dagen`}</small>
        <b>${esc(naam(e))}</b><span>Racedag-plan · paklijst ${Math.min(pak, lijst.length)}/${lijst.length}</span></span>
      <span class="rd-thuis-pijl" aria-hidden="true">›</span>`;
    el.onclick = () => open(e.w.week, e.s.day);
    if (!oud) anker.parentNode.insertBefore(el, anker);
  }

  /* ----- Inhaken ------------------------------------------------------- */
  const origineelAlles = renderAll;
  renderAll = function () { const r = origineelAlles.apply(this, arguments); try { renderThuis(); } catch (err) { console.error(err); } return r; };
  const origineelDetail = openDetail;
  openDetail = function (week, day) {
    const r = origineelDetail.apply(this, arguments);
    try { kaartInDetail(week, day); } catch (err) { console.error(err); }
    return r;
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { try { renderThuis(); } catch {} });
  else { try { renderThuis(); } catch {} }

  window.bartlopenRacedag = { open, evenementen, voorspel, doelVan, splits, doelUitTekst };
})();
