/* ================================================================== *
 *  Gevoel-check · bartlopen Run Coach
 *  Na elke training drie korte vragen, zoals Garmin en Strava dat doen:
 *  hoe zwaar voelde het (1-10), hoe voelde jij je, en ergens last van?
 *  Daarmee: direct een reactie van de coach, een seintje als het te
 *  zwaar wordt of iets blijft opspelen, en een overzicht op het begin-
 *  scherm. Alles staat in de log van de loper, dus ook in de back-up.
 *  Hetzelfde bestand in elke app; de kleuren komen uit de app zelf.
 * ================================================================== */
(() => {
  if (typeof PLAN === "undefined" || typeof openDetail !== "function" || typeof renderAll !== "function") return;

  const ZWAARTE = [null,
    ["Heel licht", "bijna wandelen"],
    ["Heel licht", "los en makkelijk"],
    ["Licht", "praten gaat makkelijk"],
    ["Rustig", "praten lukt nog prima"],
    ["Stevig", "praten in korte zinnen"],
    ["Pittig", "praten wordt lastig"],
    ["Zwaar", "nog maar een paar woorden"],
    ["Heel zwaar", "diep moeten gaan"],
    ["Bijna alles", "op het randje"],
    ["Alles gegeven", "echt maximaal"],
  ];
  const GEVOEL = [null, ["😣", "Slecht"], ["😕", "Matig"], ["🙂", "Oké"], ["😊", "Goed"], ["🤩", "Top"]];
  const LAST = ["Kuit", "Scheen", "Knie", "Achilles", "Voet", "Heup", "Rug", "Anders"];
  const LAST_WOORD = { Kuit: "kuit", Scheen: "scheen", Knie: "knie", Achilles: "achillespees", Voet: "voet", Heup: "heup", Rug: "rug" };
  const FALLBACK = { herstel: [1, 2], duur: [3, 4], lang: [3, 4], opbouw: [3, 4], doel: [5, 6], tempo: [6, 7], interval: [7, 8], tienkm: [5, 7] };
  const OUD_GEVOEL = { 1: 2, 2: 3, 3: 5, 4: 7, 5: 9 };

  const kleur = (r) => (r <= 2 ? "#6fe3c1" : r <= 4 ? "#a6e36f" : r <= 6 ? "#ffd84d" : r <= 8 ? "#ff9a4d" : "#ff5a6e");
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const kies = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const byId = (x) => document.getElementById(x);

  /* ----- Schema-hulpjes --------------------------------------------- */
  function alleSessies() {
    const uit = [];
    PLAN.forEach((w) => w.sessions.forEach((s, i) => uit.push({ w, s, i, id: sid(w.week, s.day) })));
    return uit;
  }
  function zoek(week, day) {
    const w = PLAN.find((x) => x.week === week);
    const s = w && w.sessions.find((x) => x.day === day);
    return s ? { w, s, id: sid(week, day) } : null;
  }
  const isWedstrijd = (w, s) => !!((w.race || w.tuneup) && !w.finish && s.day === w.sessions[w.sessions.length - 1].day);
  function gepland(w, s) {
    if (isWedstrijd(w, s)) return [7, 10];
    const z = zoneByKey[s.zone];
    const m = /RPE\s*(\d+)(?:\s*[-–]\s*(\d+))?/i.exec((z && z.info) || "");
    if (m) return [+m[1], +(m[2] || m[1])];
    return FALLBACK[s.zone] || [3, 5];
  }
  const rpeVan = (e) => (e && (e.rpe || OUD_GEVOEL[parseInt(e.feel, 10)])) || 0;
  const heeftPijn = (e) => !!(e && Array.isArray(e.pijn) && e.pijn.some((p) => p !== "Nergens"));
  const pijnDelen = (e) => (heeftPijn(e) ? e.pijn.filter((p) => p !== "Nergens") : []);
  const gecheckt = (e) => !!(e && (rpeVan(e) || e.mood || heeftPijn(e)));
  const slotNaam = (s) => (/^d\d+$/.test(s.day) ? `Training ${s.day.slice(1)}` : s.dayLabel);
  const slotKort = (s) => (/^d\d+$/.test(s.day) ? `T${s.day.slice(1)}` : s.dayLabel.slice(0, 2).toLowerCase());
  function pijnTekst(delen) {
    const w = delen.map((d) => LAST_WOORD[d]).filter(Boolean);
    if (!w.length) return "";
    return w.length === 1 ? w[0] : `${w.slice(0, -1).join(", ")} en ${w[w.length - 1]}`;
  }
  function oordeel(e, w, s) {
    const r = rpeVan(e);
    if (!r) return null;
    if (isWedstrijd(w, s)) return "wedstrijd";
    const [lo, hi] = gepland(w, s);
    if (r >= hi + 2) return "zwaarder";
    if (lo >= 5 && r <= lo - 2) return "lichter";
    return "goed";
  }

  /* ----- Reactie van de coach ----------------------------------------- */
  function reactie(e, w, s) {
    const o = oordeel(e, w, s), [lo] = gepland(w, s), zinnen = [];
    if (o === "goed") zinnen.push(kies(["👌 Precies zoals bedoeld. Zo bouw je het op.", "👌 Mooi gedoseerd, precies goed.", "👌 Dat is het goede gevoel. Lekker bezig!"]));
    if (o === "zwaarder") zinnen.push(lo <= 4
      ? "Dit voelde zwaarder dan bedoeld. Volgende keer echt rustiger starten, en kijk ook even naar je slaap en eten."
      : "Pittig! Hou het tempo beheerst en herstel goed tussen de blokken. Zwaar mag, sloopwerk niet.");
    if (o === "lichter") zinnen.push("Dat ging soepel! Een mooi teken dat je fitter wordt. 💪");
    if (o === "wedstrijd") zinnen.push("🏅 Wat een prestatie. Geniet ervan, en neem de komende dagen echt rust.");
    if (e.mood && e.mood <= 2) zinnen.push("Niet je dag? Dat mag. Morgen weer een nieuwe.");
    else if (e.mood === 5 && o !== "zwaarder") zinnen.push("En je voelde je top, zo hoort het! 🤩");
    const delen = pijnDelen(e);
    if (delen.length) zinnen.push(pijnTekst(delen)
      ? `Let even op je ${pijnTekst(delen)}. Morgen nog last? Laat het me weten.`
      : "Let even op waar je last van hebt. Morgen nog last? Laat het me weten.");
    if (!zinnen.length) zinnen.push("Dank je, genoteerd! Zo kan ik goed meekijken. 💬");
    return zinnen.join(" ");
  }

  /* ----- De drie vragen (in het venster én in de training) ----------- */
  function vragen(e, w, s, metNotitie) {
    const [lo, hi] = gepland(w, s), r = e.rpe || 0, pijn = Array.isArray(e.pijn) ? e.pijn : [];
    const plan = isWedstrijd(w, s) ? "wedstrijd: alles mag" : `bedoeld: ${lo === hi ? lo : `${lo}–${hi}`}`;
    return `
      <div class="gv-q">
        <div class="gv-q-head"><span>Hoe zwaar voelde het?</span><span class="gv-plan">${plan}</span></div>
        <div class="gv-scale" role="radiogroup" aria-label="Zwaarte van 1 tot 10">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<button type="button" class="gv-dot${n >= lo && n <= hi && !isWedstrijd(w, s) ? " in-plan" : ""}${n === r ? " is-on" : ""}" data-rpe="${n}" style="--c:${kleur(n)}" role="radio" aria-checked="${n === r}" aria-label="${n}, ${ZWAARTE[n][0]}">${n}</button>`).join("")}
        </div>
        <div class="gv-ends"><span>heel licht</span><span>alles gegeven</span></div>
        <p class="gv-uitleg">${r ? `<b style="color:${kleur(r)}">${r} · ${ZWAARTE[r][0]}</b> ${ZWAARTE[r][1]}` : "Tik een cijfer aan"}</p>
      </div>
      <div class="gv-q">
        <div class="gv-q-head"><span>Hoe voelde jij je?</span></div>
        <div class="gv-moods" role="radiogroup" aria-label="Hoe voelde jij je">
          ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="gv-mood${e.mood === n ? " is-on" : ""}" data-mood="${n}" role="radio" aria-checked="${e.mood === n}"><span>${GEVOEL[n][0]}</span><small>${GEVOEL[n][1]}</small></button>`).join("")}
        </div>
      </div>
      <div class="gv-q">
        <div class="gv-q-head"><span>Ergens last van?</span><span class="gv-opt">mag je overslaan</span></div>
        <div class="gv-chips">
          ${["Nergens", ...LAST].map((p) => `<button type="button" class="gv-chip${p === "Nergens" ? " is-geen" : ""}${pijn.includes(p) ? " is-on" : ""}" data-pijn="${p}" aria-pressed="${pijn.includes(p)}">${p === "Nergens" ? "👍 Nergens" : p}</button>`).join("")}
        </div>
      </div>
      ${metNotitie ? `<label class="gv-q gv-note">
        <span class="gv-q-head"><span>Nog iets kwijt?</span><span class="gv-opt">optioneel</span></span>
        <textarea rows="2" maxlength="300" placeholder="Bijvoorbeeld: zware benen, lekker weer, nieuwe schoenen…">${esc(e.note)}</textarea>
      </label>` : ""}`;
  }

  /* Maakt de knoppen levend. onChange krijgt de nieuwe stand. */
  function koppel(root, start, onChange) {
    const st = { rpe: start.rpe || 0, mood: start.mood || 0, pijn: Array.isArray(start.pijn) ? [...start.pijn] : [] };
    root.addEventListener("click", (ev) => {
      const dot = ev.target.closest(".gv-dot"), mood = ev.target.closest(".gv-mood"), chip = ev.target.closest(".gv-chip");
      if (!dot && !mood && !chip) return;
      if (dot) {
        st.rpe = +dot.dataset.rpe;
        root.querySelectorAll(".gv-dot").forEach((b) => { const on = b === dot; b.classList.toggle("is-on", on); b.setAttribute("aria-checked", String(on)); });
        const u = root.querySelector(".gv-uitleg");
        if (u) u.innerHTML = `<b style="color:${kleur(st.rpe)}">${st.rpe} · ${ZWAARTE[st.rpe][0]}</b> ${ZWAARTE[st.rpe][1]}`;
      }
      if (mood) {
        st.mood = +mood.dataset.mood;
        root.querySelectorAll(".gv-mood").forEach((b) => { const on = b === mood; b.classList.toggle("is-on", on); b.setAttribute("aria-checked", String(on)); });
      }
      if (chip) {
        const p = chip.dataset.pijn;
        if (p === "Nergens") st.pijn = st.pijn.includes("Nergens") ? [] : ["Nergens"];
        else {
          st.pijn = st.pijn.filter((x) => x !== "Nergens");
          st.pijn = st.pijn.includes(p) ? st.pijn.filter((x) => x !== p) : [...st.pijn, p];
        }
        root.querySelectorAll(".gv-chip").forEach((b) => { const on = st.pijn.includes(b.dataset.pijn); b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
      }
      onChange({ ...st, pijn: [...st.pijn] });
    });
    return st;
  }

  /* Bewaren in de log van de loper, met het oude gevoel-veld erbij. */
  function bewaar(id, st, notitie) {
    const e = { ...(log[id] || {}) };
    if (st.rpe) e.rpe = st.rpe; else delete e.rpe;
    if (st.mood) e.mood = st.mood; else delete e.mood;
    if (st.pijn && st.pijn.length) e.pijn = st.pijn; else delete e.pijn;
    if (notitie !== undefined) e.note = notitie;
    e.gevoelOp = Date.now();
    const sel = byId("fFeel");
    if (st.rpe) {
      const n = st.rpe <= 2 ? 1 : st.rpe <= 4 ? 2 : st.rpe <= 6 ? 3 : st.rpe <= 8 ? 4 : 5;
      const opt = sel ? [...sel.options].find((o) => o.value.startsWith(`${n} `)) : null;
      e.feel = opt ? opt.value : e.feel;
    }
    log[id] = e;
    saveLog();
    return e;
  }

  /* ----- In de training: het blok "Hoe ging het?" -------------------- */
  let huidig = null;
  function verrijkDetail(week, day) {
    const gev = zoek(week, day), body = byId("detailBody");
    if (!gev || !body) return;
    huidig = gev;
    const { w, s, id } = gev, e = log[id] || {};
    const sel = byId("fFeel");
    if (sel && sel.closest("label")) sel.closest("label").classList.add("gv-verstopt");
    const anker = (sel && sel.closest(".detail-block")) || body.querySelector(".detail-actions");
    if (!anker) return;
    const sec = document.createElement("section");
    sec.className = "detail-block gv-block";
    sec.innerHTML = `<h4>Hoe ging het? <span class="gv-saved" aria-live="polite"></span></h4>${vragen(e, w, s, false)}
      <div class="gv-fb"${gecheckt(e) ? "" : " hidden"}><span class="gv-fb-ava">💬</span><p>${gecheckt(e) ? esc(reactie(e, w, s)) : ""}</p></div>`;
    anker.parentNode.insertBefore(sec, anker);
    let t;
    koppel(sec, e, (st) => {
      const nieuw = bewaar(id, st);
      if (sel && nieuw.feel) sel.value = nieuw.feel;
      const fb = sec.querySelector(".gv-fb");
      fb.hidden = false;
      fb.querySelector("p").textContent = reactie(nieuw, w, s);
      const ok = sec.querySelector(".gv-saved");
      ok.textContent = "✓ bewaard";
      ok.classList.add("is-on");
      clearTimeout(t);
      t = setTimeout(() => ok.classList.remove("is-on"), 1600);
    });
  }

  /* Afgevinkt zonder gevoel-check? Dan vraagt de app het meteen. */
  document.addEventListener("click", (ev) => {
    if (!ev.target.closest("#toggleDone") || !huidig) return;
    const { w, s, id } = huidig, was = !!(log[id] && log[id].done);
    setTimeout(() => {
      const e = log[id] || {};
      if (!was && e.done && !e.rpe && !e.mood) setTimeout(() => openVenster(w, s, id), 700);
    }, 0);
  }, true);

  /* ----- Het venster na het afvinken ---------------------------------- */
  function sluitVenster(wrap) {
    if (!wrap || wrap.classList.contains("is-weg")) return;
    wrap.classList.add("is-weg");
    document.documentElement.classList.remove("gv-open");
    setTimeout(() => wrap.remove(), 260);
  }
  function openVenster(w, s, id) {
    const oud = byId("gvVenster");
    if (oud) oud.remove();
    const e = log[id] || {};
    const wrap = document.createElement("div");
    wrap.id = "gvVenster";
    wrap.className = "gv-wrap";
    wrap.innerHTML = `
      <div class="gv-backdrop"></div>
      <div class="gv-sheet" role="dialog" aria-modal="true" aria-labelledby="gvTitel">
        <span class="gv-handle" aria-hidden="true"></span>
        <div class="gv-stap">
          <p class="gv-kicker">Week ${w.week} · ${esc(slotNaam(s))}</p>
          <h3 id="gvTitel">Hoe ging het? 💬</h3>
          <p class="gv-sub">${esc(s.title)} · drie tikjes, dan kan je coach meekijken.</p>
          ${vragen(e, w, s, true)}
          <div class="gv-acties">
            <button type="button" class="btn-ghost gv-later">Later</button>
            <button type="button" class="btn-primary gv-bewaar" disabled>Opslaan</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    document.documentElement.classList.add("gv-open");
    const knop = wrap.querySelector(".gv-bewaar");
    const st = koppel(wrap.querySelector(".gv-stap"), e, (nu) => {
      Object.assign(st, nu);
      knop.disabled = !(st.rpe || st.mood);
    });
    knop.disabled = !(st.rpe || st.mood);
    wrap.querySelector(".gv-backdrop").addEventListener("click", () => sluitVenster(wrap));
    wrap.querySelector(".gv-later").addEventListener("click", () => sluitVenster(wrap));
    const opEsc = (ev) => { if (ev.key === "Escape") { sluitVenster(wrap); document.removeEventListener("keydown", opEsc); } };
    document.addEventListener("keydown", opEsc);
    knop.addEventListener("click", () => {
      const nieuw = bewaar(id, st, wrap.querySelector(".gv-note textarea").value.trim());
      const foto = (typeof CONFIG !== "undefined" && CONFIG.coachPhoto) || "coach.jpg";
      const naam = (typeof CONFIG !== "undefined" && CONFIG.coachName) || "Coach Bart";
      const init = typeof COACH_INITIAL !== "undefined" ? COACH_INITIAL : "B";
      const r = rpeVan(nieuw);
      wrap.querySelector(".gv-stap").innerHTML = `
        <div class="gv-antwoord">
          <div class="gv-samen">
            ${r ? `<span class="gv-pil" style="--c:${kleur(r)}">${r}/10 · ${ZWAARTE[r][0]}</span>` : ""}
            ${nieuw.mood ? `<span class="gv-pil">${GEVOEL[nieuw.mood][0]} ${GEVOEL[nieuw.mood][1]}</span>` : ""}
            ${heeftPijn(nieuw) ? `<span class="gv-pil is-pijn">🩹 ${esc(pijnDelen(nieuw).join(", "))}</span>` : ""}
          </div>
          <div class="coach-bubble gv-coach">
            <div class="coach-ava"><img src="${esc(foto)}" alt="${esc(naam)}" onerror="this.style.display='none'"><span>${esc(init)}</span></div>
            <div class="coach-text"><strong>${esc(naam)}</strong><p>${esc(reactie(nieuw, w, s))}</p></div>
          </div>
          <button type="button" class="btn-primary gv-klaar">Top, dank je! 👍</button>
        </div>`;
      wrap.querySelector(".gv-klaar").addEventListener("click", () => sluitVenster(wrap));
      renderAll();
    });
  }

  /* ----- Beginscherm: seintje van de coach ----------------------------- */
  const GEZIEN_KEY = () => `${STORE_KEY}.gevoel-gezien`;
  function seintje() {
    const laatste = alleSessies().filter((x) => log[x.id] && log[x.id].done && gecheckt(log[x.id])).slice(-3);
    if (!laatste.length) return null;
    const telling = {};
    laatste.forEach((x) => pijnDelen(log[x.id]).forEach((p) => { telling[p] = (telling[p] || 0) + 1; }));
    const deel = Object.keys(telling).sort((a, b) => telling[b] - telling[a])[0];
    const nuGeenLast = (log[laatste[laatste.length - 1].id].pijn || []).includes("Nergens");
    if (deel && telling[deel] >= 2 && !nuGeenLast) {
      const met = laatste.filter((x) => pijnDelen(log[x.id]).includes(deel));
      return { type: "pijn", deel, n: telling[deel], sessies: laatste, sleutel: `pijn:${deel}:${met.map((x) => x.id).join(",")}` };
    }
    const twee = laatste.slice(-2);
    const zwaar = (x) => oordeel(log[x.id], x.w, x.s) === "zwaarder" || (log[x.id].mood && log[x.id].mood <= 2);
    if (twee.length === 2 && twee.every(zwaar)) return { type: "zwaar", sessies: twee, sleutel: `zwaar:${twee.map((x) => x.id).join(",")}` };
    return null;
  }
  function berichtVoorCoach(sig) {
    const kop = sig.type === "pijn"
      ? (LAST_WOORD[sig.deel] ? `mijn ${LAST_WOORD[sig.deel]} speelt op, in ${sig.n} van mijn laatste trainingen.` : `er speelt iets op, in ${sig.n} van mijn laatste trainingen.`)
      : "mijn laatste twee trainingen voelden zwaarder dan bedoeld.";
    const regels = sig.sessies.map(({ w, s, id }) => {
      const e = log[id], r = rpeVan(e), d = pijnDelen(e);
      const bits = [r ? `zwaarte ${r}/10` : "", e.mood ? `gevoel ${GEVOEL[e.mood][0]}` : "", d.length ? `last van ${d.join(", ").toLowerCase()}` : ""].filter(Boolean);
      return `• Week ${w.week}, ${s.title}: ${bits.join(", ")}${e.note ? ` ("${e.note}")` : ""}`;
    });
    return `Hoi Bart! Even een seintje uit mijn hardloopapp: ${kop}\n\n${regels.join("\n")}`;
  }
  function renderSeintje() {
    const anker = byId("nextUp");
    let el = byId("gvSeintje");
    const sig = seintje();
    let gezien = "";
    try { gezien = localStorage.getItem(GEZIEN_KEY()) || ""; } catch {}
    if (!anker || !sig || gezien === sig.sleutel) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement("section");
      el.id = "gvSeintje";
      anker.parentNode.insertBefore(el, anker);
      el.addEventListener("click", (ev) => {
        if (!ev.target.closest(".gv-s-ok")) return;
        try { localStorage.setItem(GEZIEN_KEY(), el.dataset.sleutel); } catch {}
        el.classList.add("is-weg");
        setTimeout(() => el.remove(), 280);
      });
    }
    el.className = `gv-seintje is-${sig.type}`;
    el.dataset.sleutel = sig.sleutel;
    const titel = sig.type === "pijn"
      ? (LAST_WOORD[sig.deel] ? `Je ${LAST_WOORD[sig.deel]} speelt vaker op` : "Er speelt vaker iets op")
      : "Je laatste trainingen voelden zwaar";
    const tekst = sig.type === "pijn"
      ? `Dat zag ik ${sig.n === sig.sessies.length ? `in je laatste ${sig.n} trainingen` : `in ${sig.n} van je laatste ${sig.sessies.length} trainingen`}. Neem een extra rustdag en loop de volgende korter en rustiger. Zakt het niet? Laat het me weten.`
      : "Twee keer achter elkaar zwaarder dan bedoeld. Neem een extra rustdag of loop de volgende heel rustig. Slaap, eten en drukte tellen ook mee.";
    el.innerHTML = `
      <span class="gv-s-icoon" aria-hidden="true">${sig.type === "pijn" ? "🩹" : "🫶"}</span>
      <div class="gv-s-kop"><span class="gv-s-kicker">Seintje van je coach</span><strong>${titel}</strong></div>
      <p class="gv-s-tekst">${tekst}</p>
      <div class="gv-s-acties">
        ${typeof wieBenIk === "function" && wieBenIk() === "Bart" ? "" : `<a class="gv-s-wa" href="https://wa.me/?text=${encodeURIComponent(berichtVoorCoach(sig))}" target="_blank" rel="noopener">💬 Stuur Bart een berichtje</a>`}
        <button type="button" class="gv-s-ok">Gezien</button>
      </div>`;
  }

  /* ----- Beginscherm: "Zo voelde het" ---------------------------------- */
  function renderPaneel() {
    const anker = byId("wrKaart") || byId("consistencyStrip") || document.querySelector(".stats-grid");
    if (!anker) return;
    let sec = byId("gvPaneel");
    if (!sec) {
      sec = document.createElement("section");
      sec.id = "gvPaneel";
      sec.className = "panel gv-paneel";
      sec.addEventListener("click", (ev) => {
        const kol = ev.target.closest(".gv-kol");
        if (kol) openDetail(+kol.dataset.week, kol.dataset.day);
      });
    }
    if (sec.previousElementSibling !== anker) anker.parentNode.insertBefore(sec, anker.nextSibling);
    const lijst = alleSessies().filter((x) => log[x.id] && log[x.id].done && gecheckt(log[x.id])).slice(-8);
    /* Leeg? Dan neemt de uitleg van het weekrapport het over (één uitlegkaart i.p.v. twee). */
    sec.classList.toggle("is-leeg-paneel", !lijst.length);
    if (!lijst.length) {
      sec.innerHTML = `
        <h3 class="panel-head">Zo voelde het <span class="panel-sub">nieuw</span></h3>
        <div class="gv-leeg">
          <div class="gv-leeg-bars" aria-hidden="true">${[3, 4, 6, 3, 7, 4].map((r, i) => `<i style="height:${r * 10}%;--c:${kleur(r)};--i:${i}"></i>`).join("")}</div>
          <p><strong>Hoe ging het? 💬</strong>Vink je een training af, dan vraag ik in drie tikjes hoe zwaar het voelde en hoe jij je voelde. Hier zie je dan of het klopt met het plan.</p>
        </div>`;
      return;
    }
    const rpes = lijst.map((x) => rpeVan(log[x.id])).filter(Boolean);
    const gem = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : 0;
    const metOordeel = lijst.filter((x) => oordeel(log[x.id], x.w, x.s));
    const goed = metOordeel.filter((x) => ["goed", "lichter", "wedstrijd"].includes(oordeel(log[x.id], x.w, x.s))).length;
    const moods = lijst.map((x) => log[x.id].mood).filter(Boolean);
    const vaakst = moods.length ? Math.round(moods.reduce((a, b) => a + b, 0) / moods.length) : 0;
    const laatste3 = lijst.slice(-3);
    const lof = laatste3.length === 3 && laatste3.every((x) => oordeel(log[x.id], x.w, x.s) === "goed");
    sec.innerHTML = `
      <h3 class="panel-head">Zo voelde het <span class="panel-sub">laatste ${lijst.length === 1 ? "training" : `${lijst.length} trainingen`}</span></h3>
      <div class="gv-kaart">
        ${lijst.map(({ w, s, id }, i) => {
          const e = log[id], r = rpeVan(e), [lo, hi] = gepland(w, s);
          return `<button type="button" class="gv-kol" data-week="${w.week}" data-day="${s.day}" style="--i:${i}" aria-label="Week ${w.week}, ${esc(s.title)}${r ? `, zwaarte ${r}` : ""}">
            <span class="gv-emo">${e.mood ? GEVOEL[e.mood][0] : "·"}</span>
            <span class="gv-baan">
              ${isWedstrijd(w, s) ? "" : `<span class="gv-band" style="bottom:${(lo - 1) * 10}%;height:${(hi - lo + 1) * 10}%"></span>`}
              ${r ? `<span class="gv-staaf" style="height:${r * 10}%;--c:${kleur(r)}"><b>${r}</b></span>` : ""}
              ${heeftPijn(e) ? `<span class="gv-pijnstip" title="Last van ${esc(pijnDelen(e).join(", "))}">🩹</span>` : ""}
            </span>
            <span class="gv-lbl">W${w.week}<small>${esc(slotKort(s))}</small></span>
          </button>`;
        }).join("")}
        ${Array.from({ length: 8 - lijst.length }, () => `<span class="gv-kol is-leeg" aria-hidden="true"><span class="gv-emo"></span><span class="gv-baan"></span><span class="gv-lbl">&nbsp;<small>&nbsp;</small></span></span>`).join("")}
      </div>
      <div class="gv-cijfers">
        <div><strong style="color:${gem ? kleur(Math.round(gem)) : "inherit"}">${gem ? gem.toFixed(1).replace(".", ",") : "–"}</strong><span>gem. zwaarte</span></div>
        <div><strong>${metOordeel.length ? `${goed}/${metOordeel.length}` : "–"}</strong><span>volgens plan</span></div>
        <div><strong>${vaakst ? GEVOEL[vaakst][0] : "–"}</strong><span>${vaakst ? `gevoel: ${GEVOEL[vaakst][1].toLowerCase()}` : "gevoel"}</span></div>
      </div>
      ${lof ? `<p class="gv-lof">👌 Je laatste drie trainingen voelden precies zoals bedoeld. Zo doe je dat!</p>` : ""}
      <p class="gv-legenda"><span class="gv-legenda-band"></span>zo zwaar hoorde het te voelen · tik op een training</p>`;
  }

  /* ----- Schema: klein gevoel-labeltje bij elke training --------------- */
  function markeerSessies() {
    document.querySelectorAll(".session[data-week][data-day]").forEach((b) => {
      const gev = zoek(+b.dataset.week, b.dataset.day);
      const e = gev && log[gev.id];
      const body = b.querySelector(".session-body");
      if (!body || !gecheckt(e) || body.querySelector(".gv-mini")) return;
      const r = rpeVan(e), d = pijnDelen(e);
      const stuk = [];
      if (e.mood) stuk.push(GEVOEL[e.mood][0]);
      if (r) stuk.push(`<i style="background:${kleur(r)}"></i>zwaarte ${r}`);
      if (d.length) stuk.push(`🩹 ${esc(d.join(", ").toLowerCase())}`);
      body.insertAdjacentHTML("beforeend", `<span class="gv-mini">${stuk.join(" ")}</span>`);
    });
  }

  function renderGevoel() {
    try { renderSeintje(); } catch (err) { console.error(err); }
    try { renderPaneel(); } catch (err) { console.error(err); }
    try { markeerSessies(); } catch (err) { console.error(err); }
  }

  /* ----- Inhaken op de app --------------------------------------------- */
  const origineelAlles = renderAll;
  renderAll = function () { const r = origineelAlles.apply(this, arguments); renderGevoel(); return r; };
  const origineelDetail = openDetail;
  openDetail = function (week, day) {
    const r = origineelDetail.apply(this, arguments);
    try { verrijkDetail(week, day); } catch (err) { console.error(err); }
    return r;
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", renderGevoel);
  else renderGevoel();
})();
