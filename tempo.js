/* ================================================================== *
 *  Meegroeiende tempo's · bartlopen Run Coach
 *  Na een tijdrit, testloop of wedstrijd rekent de app je vormscore uit
 *  (VDOT, methode Jack Daniels) en schuift elk tempo in het schema mee
 *  naar je huidige vorm. Het doeltempo blijft staan: dat is het doel.
 *  Maximaal 8% per keer, en met één schakelaar uit te zetten.
 *  De aanpassing gebeurt in PLAN en ZONES zelf, dus tempozones,
 *  trainingen, stemcoach en PDF lopen vanzelf mee.
 *  Hetzelfde bestand in elke app; haakt in op renderAll en openDetail.
 * ================================================================== */
(() => {
  if (typeof PLAN === "undefined" || typeof ZONES === "undefined" || typeof renderAll !== "function" || typeof openDetail !== "function") return;

  const PACE = /(\d):([0-5]\d)/g;
  const metTempo = ZONES.filter((z) => /\d:[0-5]\d/.test(z.pace || ""));
  if (metTempo.length < 2) return;

  const byId = (x) => document.getElementById(x);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const getal = (v) => parseFloat(String(v ?? "").replace(",", ".")) || 0;
  const nl = (n, d = 1) => String(Math.round(n * 10 ** d) / 10 ** d).replace(".", ",");
  const wie = () => (typeof wieBenIk === "function" && wieBenIk()) || "";
  const OPSLAG = () => `${STORE_KEY}.tempo`;
  const MAX = 0.08;

  /* ----- Daniels ------------------------------------------------------- */
  const vo2 = (v) => -4.6 + 0.182258 * v + 0.000104 * v * v; /* v in m/min */
  const pct = (min) => 0.8 + 0.1894393 * Math.exp(-0.012778 * min) + 0.2989558 * Math.exp(-0.1932605 * min);
  const vdotVan = (km, sec) => vo2((km * 1000) / (sec / 60)) / pct(sec / 60);
  const vUit = (x) => (-0.182258 + Math.sqrt(0.182258 ** 2 + 4 * 0.000104 * (x + 4.6))) / (2 * 0.000104);
  function raceTijd(vdot, km) {
    let lo = km * 100, hi = km * 1200;
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (vdotVan(km, mid) > vdot) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }

  /* ----- Tijd en tempo ------------------------------------------------- */
  function klok(sec) {
    sec = Math.max(0, Math.round(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
  }
  const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;
  const tijdVan = (t) => (typeof parseTime === "function" ? parseTime(t) : 0) || 0;
  const pacesIn = (t) => [...String(t || "").matchAll(PACE)].map((m) => +m[1] * 60 + +m[2]);
  const midden = (t) => { const p = pacesIn(t); return p.length ? p.reduce((a, b) => a + b, 0) / p.length : 0; };

  /* ----- Het schema zoals Bart het schreef (origineel bewaren) ---------- */
  const ORIG = {
    zones: ZONES.map((z) => z.pace),
    blocks: new Map(),
  };
  PLAN.forEach((w) => w.sessions.forEach((s) => { if (Array.isArray(s.blocks)) ORIG.blocks.set(s, s.blocks.slice()); }));

  const isEvent = (w, s) => !!((w.race || w.tuneup || w.finish) && s.day === w.sessions[w.sessions.length - 1].day);
  const TEST = /testloop|tijdrit|wedstrijd|doelrace|tussendoel|generale|marathon/i;
  const isTest = (w, s) => (isEvent(w, s) && !w.finish) || TEST.test(s.kind || "");
  function afstandUitTitel(s) {
    const t = String(s.title || "").toLowerCase();
    if (/kwart marathon/.test(t)) return 10.55;
    if (/halve marathon|halve afstand/.test(t)) return 21.1;
    if (/marathon/.test(t)) return 42.195;
    const m = /(\d+(?:[.,]\d+)?)\s*km/.exec(t);
    return m ? getal(m[1]) : 0;
  }
  function hoofdAfstand() {
    const w = PLAN.find((x) => x.race) || PLAN[PLAN.length - 1];
    const s = w.sessions[w.sessions.length - 1];
    return afstandUitTitel(s) || getal(s.km);
  }

  /* Welke vorm hoort bij het schema? Uit het doeltempo en de doelrace,
     anders uit het rustige tempo (rond 66% van je VO2max). */
  const doelZone = zoneByKey && zoneByKey.doel && /\d:[0-5]\d/.test(zoneByKey.doel.pace) ? zoneByKey.doel : null;
  const doelBand = doelZone ? pacesIn(ORIG.zones[ZONES.indexOf(doelZone)]) : [];
  const planVdot = (() => {
    const km = hoofdAfstand(), dm = doelZone ? midden(ORIG.zones[ZONES.indexOf(doelZone)]) : 0;
    if (dm && km >= 3) { const v = vdotVan(km, dm * km); if (v > 20 && v < 85) return v; }
    const duur = zoneByKey && zoneByKey.duur ? midden(ORIG.zones[ZONES.indexOf(zoneByKey.duur)]) : 0;
    const p = duur || midden(metTempo[0].pace);
    return vo2(60000 / p) / 0.66;
  })();

  /* ----- Opslag per loper ---------------------------------------------- */
  function lees() { try { return { aan: true, uitslagen: [], ...JSON.parse(localStorage.getItem(OPSLAG()) || "{}") }; } catch { return { aan: true, uitslagen: [] }; } }
  function schrijf(x) { try { localStorage.setItem(OPSLAG(), JSON.stringify(x)); } catch {} }

  /* ----- Metingen: tests uit het schema + losse uitslagen --------------- */
  function datumVan(w, s) {
    if (typeof dateAtDay !== "function" || typeof DAY_OFFSET === "undefined") return Date.now();
    return dateAtDay((w.week - 1) * 7 + (DAY_OFFSET[s.day] ?? 6)).getTime();
  }
  function metingen() {
    const st = lees(), uit = [], openstaand = [];
    const handmatigVoor = new Set(st.uitslagen.map((u) => u.bron).filter(Boolean));
    PLAN.forEach((w) => w.sessions.forEach((s) => {
      if (!isTest(w, s)) return;
      const id = sid(w.week, s.day), x = log[id];
      if (!x || !x.done || handmatigVoor.has(id)) return;
      const titelKm = afstandUitTitel(s), d = getal(x.distance), t = tijdVan(x.time);
      const km = d || 0;
      const bruikbaar = km >= 3 && t && (!titelKm || Math.abs(km - titelKm) <= 0.6);
      if (bruikbaar) {
        const v = vdotVan(km, t);
        if (v > 20 && v < 85) { uit.push({ id, km, sec: t, datum: datumVan(w, s), vdot: v, naam: String(s.title).replace(/^[^\p{L}\d]+/u, "").trim(), week: w.week }); return; }
      }
      openstaand.push({ id, km: titelKm || getal(s.km), naam: String(s.title).replace(/^[^\p{L}\d]+/u, "").trim(), week: w.week });
    }));
    st.uitslagen.forEach((u) => {
      const v = vdotVan(u.km, u.sec);
      if (v > 20 && v < 85) uit.push({ ...u, vdot: v, handmatig: true });
    });
    uit.sort((a, b) => a.datum - b.datum);
    return { lijst: uit, openstaand };
  }

  /* ----- Tempo's omrekenen --------------------------------------------- */
  const inDoel = (p) => doelBand.length && p >= Math.min(...doelBand) - 3 && p <= Math.max(...doelBand) + 3;
  function nieuwTempo(p, vdotNu) {
    const frac = vo2(60000 / p) / planVdot;
    let q = 60000 / vUit(frac * vdotNu);
    q = Math.min(p * (1 + MAX), Math.max(p * (1 - MAX), q));
    return Math.round(q / 5) * 5;
  }
  const omzetten = (tekst, vdotNu) => String(tekst).replace(PACE, (_, m, s) => mmss(nieuwTempo(+m * 60 + +s, vdotNu)));
  /* In een training: een tempo dat helemaal binnen je doeltempo valt, is racetempo en blijft staan. */
  const omzettenBlok = (tekst, vdotNu) => String(tekst).replace(/(\d:[0-5]\d)(\s*[-–]\s*\d:[0-5]\d)?(\s*(?:\/|per)\s*km)/g, (heel) => (pacesIn(heel).every(inDoel) ? heel : omzetten(heel, vdotNu)));

  let toegepast = null; /* vdot die nu in PLAN/ZONES staat, of null */
  function herstel() {
    ZONES.forEach((z, i) => { z.pace = ORIG.zones[i]; });
    ORIG.blocks.forEach((b, s) => { s.blocks = b.slice(); });
    toegepast = null;
  }
  function pasToe(vdotNu) {
    herstel();
    ZONES.forEach((z, i) => { if (z !== doelZone && /\d:[0-5]\d/.test(z.pace)) z.pace = omzetten(ORIG.zones[i], vdotNu); });
    PLAN.forEach((w) => w.sessions.forEach((s) => {
      if (isEvent(w, s) || isTest(w, s) || !ORIG.blocks.has(s)) return;
      s.blocks = ORIG.blocks.get(s).map((b) => (typeof b === "string" ? omzettenBlok(b, vdotNu) : b));
    }));
    toegepast = vdotNu;
  }
  /* Klopt wat er in het schema staat nog met de loper die nu kiest? */
  function sync() {
    const st = lees(), m = metingen().lijst, laatste = m[m.length - 1];
    const doel = st.aan && laatste ? laatste.vdot : null;
    if (doel === toegepast) return false;
    if (doel == null) herstel(); else pasToe(doel);
    return true;
  }

  /* ----- Toestand voor de schermen ------------------------------------- */
  function stand() {
    const st = lees(), { lijst, openstaand } = metingen();
    const laatste = lijst[lijst.length - 1] || null, vorige = lijst[lijst.length - 2] || null;
    return { st, lijst, openstaand, laatste, vorige, aan: st.aan, vdot: laatste ? laatste.vdot : null };
  }
  function zoneRijen(vdotNu) {
    return ZONES.map((z, i) => {
      const was = ORIG.zones[i];
      if (!/\d:[0-5]\d/.test(was)) return null;
      const nu = z === doelZone || !vdotNu ? was : omzetten(was, vdotNu);
      const d = vdotNu && z !== doelZone ? midden(nu) - midden(was) : 0;
      return { z, was, nu, d, doel: z === doelZone };
    }).filter(Boolean);
  }
  const RACES = [["5 km", 5], ["10 km", 10], ["Halve", 21.0975], ["Marathon", 42.195]];

  /* ----- Ring + lijntje (SVG) ------------------------------------------ */
  function ring(vdot, delta, groot) {
    const r = groot ? 64 : 40, sw = groot ? 12 : 8, c = 2 * Math.PI * r, s = (r + sw) * 2;
    const frac = vdot ? Math.max(0.04, Math.min(1, (vdot - 25) / 45)) : 0;
    const uid = `tpG${Math.random().toString(36).slice(2, 7)}`;
    return `<svg class="tp-ring${groot ? " is-groot" : ""}" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" aria-hidden="true">
      <defs><linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--tp-a)"/><stop offset=".55" stop-color="var(--tp-b)"/><stop offset="1" stop-color="var(--tp-c)"/></linearGradient></defs>
      <circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".1" stroke-width="${sw}"/>
      <circle class="tp-ring-boog" cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="url(#${uid})" stroke-width="${sw}" stroke-linecap="round"
        stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - frac)}" transform="rotate(-90 ${s / 2} ${s / 2})" style="--tp-c0:${c}"/>
      <text x="50%" y="${groot ? "47%" : "50%"}" text-anchor="middle" dominant-baseline="central" class="tp-ring-getal">${vdot ? nl(vdot) : "–"}</text>
      ${groot ? `<text x="50%" y="66%" text-anchor="middle" dominant-baseline="central" class="tp-ring-lab">vormscore</text>` : ""}
    </svg>`;
  }
  function lijntje(lijst) {
    if (lijst.length < 2) return "";
    const W = 300, H = 64, P = 8, vs = lijst.map((x) => x.vdot), lo = Math.min(...vs) - 0.6, hi = Math.max(...vs) + 0.6;
    const xy = lijst.map((x, i) => [P + (i * (W - 2 * P)) / (lijst.length - 1), H - P - ((x.vdot - lo) / (hi - lo)) * (H - 2 * P)]);
    const pad = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    const vlak = `${pad} L${xy[xy.length - 1][0].toFixed(1)},${H} L${xy[0][0].toFixed(1)},${H} Z`;
    return `<svg class="tp-lijn" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="tpVlak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--tp-b)" stop-opacity=".35"/><stop offset="1" stop-color="var(--tp-b)" stop-opacity="0"/></linearGradient></defs>
      <path d="${vlak}" fill="url(#tpVlak)"/><path d="${pad}" fill="none" stroke="var(--tp-b)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      ${xy.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === xy.length - 1 ? 4.5 : 3}" fill="${i === xy.length - 1 ? "var(--tp-a)" : "var(--bg-1)"}" stroke="var(--tp-b)" stroke-width="2" vector-effect="non-scaling-stroke"/>`).join("")}
    </svg>`;
  }
  const deltaPil = (d) => (!d || Math.abs(d) < 0.05 ? "" : `<span class="tp-delta ${d > 0 ? "is-op" : "is-neer"}">${d > 0 ? "▲" : "▼"} ${nl(Math.abs(d))}</span>`);
  const sec = (d) => (Math.abs(d) < 2.5 ? `<span class="tp-sec is-gelijk">gelijk</span>` : `<span class="tp-sec ${d < 0 ? "is-sneller" : "is-trager"}">${d < 0 ? "−" : "+"}${Math.round(Math.abs(d))} s</span>`);

  /* ----- Paneel bij de tempozones -------------------------------------- */
  function renderPaneel() {
    const lijst = byId("zonesList");
    if (!lijst) return;
    let el = byId("tpPaneel");
    if (!el) {
      el = document.createElement("div");
      el.id = "tpPaneel";
      lijst.parentNode.insertBefore(el, lijst);
      el.addEventListener("click", (ev) => {
        if (ev.target.closest("[data-tp=aan]")) return;
        if (ev.target.closest("[data-tp]") || ev.target.closest(".tp-kaart")) open();
      });
      el.addEventListener("change", (ev) => { if (ev.target.matches("[data-tp=aan]")) zetAan(ev.target.checked); });
    }
    const { laatste, vorige, aan, openstaand } = stand();
    if (!laatste) {
      const eerst = PLAN.flatMap((w) => w.sessions.filter((s) => isTest(w, s) && !(log[sid(w.week, s.day)] || {}).done).map((s) => ({ w, s })))[0];
      el.className = "tp-kaart is-leeg";
      el.innerHTML = `
        <div class="tp-leeg-ico" aria-hidden="true">⚡</div>
        <div class="tp-leeg-tekst"><b>Tempo's die meegroeien</b>
          <span>${openstaand.length ? `Vul de tijd van je ${esc(openstaand[0].naam.toLowerCase())} in, dan reken ik je tempo's opnieuw uit.` : eerst ? `Na je ${esc(String(eerst.s.title).replace(/^[^\p{L}\d]+/u, "").trim().toLowerCase())} (week ${eerst.w.week}) reken ik je tempo's opnieuw uit. Of vul nu een uitslag in.` : "Vul een uitslag van een wedstrijd of tijdrit in, dan reken ik je tempo's opnieuw uit."}</span></div>
        <button type="button" class="tp-pil-knop" data-tp="open">Uitslag invullen</button>`;
      return;
    }
    el.className = `tp-kaart${aan ? "" : " is-uit"}`;
    el.innerHTML = `
      ${ring(laatste.vdot, 0, false)}
      <div class="tp-kaart-tekst">
        <span class="tp-kicker">Jouw vorm ${deltaPil(vorige ? laatste.vdot - vorige.vdot : 0)}</span>
        <b>${nl(laatste.km)} km in ${klok(laatste.sec)}</b>
        <span>${aan ? "Je tempo's hieronder passen bij deze vorm" : "Je ziet de tempo's uit het schema"}</span>
      </div>
      <label class="tp-schakel" title="Tempo's laten meegroeien"><input type="checkbox" data-tp="aan"${aan ? " checked" : ""}><i aria-hidden="true"></i><span class="tp-sr">Tempo's laten meegroeien</span></label>`;
  }
  function zetAan(aan) {
    const st = lees(); st.aan = aan; schrijf(st);
    if (typeof toast === "function" && !byId("tpVenster")) toast(aan ? "⚡ Je tempo's groeien mee" : "Tempo's weer zoals in het schema");
    renderAll();
    if (byId("tpVenster")) teken();
  }

  /* ----- Seintje op het beginscherm ------------------------------------ */
  function renderSeintje() {
    const anker = byId("nextUp"), oud = byId("tpSeintje");
    const { st, laatste, vorige } = stand();
    const sleutel = laatste ? `${laatste.id}:${Math.round(laatste.vdot * 10)}` : "";
    if (!anker || !laatste || st.gezien === sleutel) { if (oud) oud.remove(); return; }
    const el = oud || document.createElement("button");
    el.type = "button"; el.id = "tpSeintje"; el.className = "tp-seintje";
    const d = vorige ? laatste.vdot - vorige.vdot : 0;
    const rij = zoneRijen(laatste.vdot).find((r) => r.z.key === "duur") || zoneRijen(laatste.vdot).find((r) => !r.doel);
    el.innerHTML = `${ring(laatste.vdot, 0, false)}
      <span class="tp-seintje-tekst"><small>${d > 0.05 ? "🚀 Je bent sterker geworden" : "⚡ Nieuwe meting"}</small>
        <b>Je tempo's zijn bijgewerkt</b>
        <span>${rij ? `${esc(rij.z.name)}: ${esc(rij.nu)}${typeof ZONE_SUFFIX !== "undefined" && ZONE_SUFFIX && !/km/.test(rij.nu) ? ` ${esc(ZONE_SUFFIX)}` : ""}` : `Vormscore ${nl(laatste.vdot)}`}</span></span>
      <span class="tp-seintje-pijl" aria-hidden="true">›</span>`;
    el.onclick = () => open();
    if (!oud) anker.parentNode.insertBefore(el, anker);
  }
  function markeerGezien() {
    const { st, laatste } = stand();
    if (!laatste) return;
    st.gezien = `${laatste.id}:${Math.round(laatste.vdot * 10)}`;
    schrijf(st);
    const s = byId("tpSeintje"); if (s) s.remove();
  }

  /* ----- Het venster --------------------------------------------------- */
  let invoerKm = 10;
  function sluit() {
    const wrap = byId("tpVenster");
    if (!wrap || wrap.classList.contains("is-weg")) return;
    wrap.classList.add("is-weg");
    document.documentElement.classList.remove("tp-open");
    setTimeout(() => wrap.remove(), 260);
  }
  function open(km) {
    if (km) invoerKm = km;
    let wrap = byId("tpVenster");
    if (wrap) wrap.remove();
    wrap = document.createElement("div");
    wrap.id = "tpVenster";
    wrap.className = "tp-wrap";
    wrap.innerHTML = `<div class="tp-backdrop"></div><div class="tp-sheet" role="dialog" aria-modal="true" aria-label="Jouw tempo's"></div>`;
    document.body.appendChild(wrap);
    document.documentElement.classList.add("tp-open");
    wrap.querySelector(".tp-backdrop").addEventListener("click", sluit);
    koppel(wrap.querySelector(".tp-sheet"));
    markeerGezien();
    teken();
  }
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && byId("tpVenster")) sluit(); });

  function teken() {
    const sheet = document.querySelector("#tpVenster .tp-sheet");
    if (!sheet) return;
    const { lijst, openstaand, laatste, vorige, aan, vdot } = stand();
    const rijen = zoneRijen(vdot);
    const d = vorige ? laatste.vdot - vorige.vdot : 0;
    const suffix = typeof ZONE_SUFFIX !== "undefined" ? ZONE_SUFFIX : "";
    const toonPace = (t) => `<span class="tp-p">${esc(t).replace(/^langzamer dan /, '<em>trager dan</em> ').replace(/\s*\/\s*km$/, "")}<small>/km</small></span>`;
    const KMS = [[5, "5 km"], [10, "10 km"], [15, "15 km"], [21.0975, "Halve"], [42.195, "Marathon"]];
    sheet.innerHTML = `
      <span class="tp-handle" aria-hidden="true"></span>
      <div class="tp-kop">
        <p class="tp-kicker">⚡ Tempo's die meegroeien${wie() ? ` · ${esc(wie())}` : ""}</p>
        <button type="button" class="tp-x" data-tp="sluit" aria-label="Sluiten">×</button>
      </div>

      <section class="tp-held${laatste ? "" : " is-leeg"}">
        ${ring(vdot, d, true)}
        <div class="tp-held-tekst">
          ${laatste ? `<h3>${d > 0.05 ? "Je bent sterker geworden" : d < -0.05 ? "Even een stapje terug" : "Dit is je vorm nu"} ${deltaPil(d)}</h3>
            <p>Laatste meting: <b>${nl(laatste.km)} km in ${klok(laatste.sec)}</b>${laatste.week ? ` · week ${laatste.week}` : ""}</p>
            <p class="tp-uitleg">${d < -0.05 ? "Geen zorgen: moe, ziek of warm weer telt mee. Je tempo's zakken even mee, zodat je niet te hard traint." : "Je vormscore (VDOT) komt uit de rekenmethode van Jack Daniels. Hoe hoger, hoe sneller je tempo's."}</p>`
          : `<h3>Nog geen meting</h3><p class="tp-uitleg">Loop een tijdrit of wedstrijd en vul afstand en tijd in. Dan rekent de app je vormscore uit en schuiven je tempo's mee.</p>`}
        </div>
        ${lijst.length > 1 ? `<div class="tp-verloop">
          <div class="tp-verloop-kop"><span>Vormverloop</span><span>${lijst.length} metingen</span></div>
          ${lijntje(lijst)}
          <div class="tp-verloop-voet"><span><b>${nl(lijst[0].vdot)}</b> ${new Date(lijst[0].datum).toLocaleDateString("nl-NL", { day: "numeric", month: "short" })}</span><span><b>${nl(lijst[lijst.length - 1].vdot)}</b> ${new Date(lijst[lijst.length - 1].datum).toLocaleDateString("nl-NL", { day: "numeric", month: "short" })}</span></div>
        </div>` : ""}
      </section>

      ${laatste ? `<label class="tp-groot-schakel">
        <span><b>Tempo's laten meegroeien</b><small>${aan ? "Je trainingen, tempozones en de stemcoach gebruiken je nieuwe tempo's." : "Je ziet nu de tempo's zoals ze in het schema staan."}</small></span>
        <span class="tp-schakel"><input type="checkbox" data-tp="aan"${aan ? " checked" : ""}><i aria-hidden="true"></i></span>
      </label>

      <section class="tp-blok">
        <h4>Jouw tempo's</h4>
        <div class="tp-zones">
          ${rijen.map((r) => `<div class="tp-zone zone-${esc(r.z.key)}${r.doel ? " is-doel" : ""}">
            <span class="zone-dot"></span>
            <span class="tp-zone-naam"><b>${esc(r.z.name)}</b>${r.doel ? "<small>blijft je doel</small>" : r.was !== r.nu ? `<small class="tp-was">${esc(r.was)}</small>` : "<small>zoals gepland</small>"}</span>
            <span class="tp-zone-nu">${toonPace(r.nu)}${r.doel ? "" : sec(r.d)}</span>
          </div>`).join("")}
        </div>
      </section>

      <section class="tp-blok">
        <h4>Wat je nu zou kunnen lopen</h4>
        <div class="tp-races">
          ${RACES.map(([n, km]) => `<div class="tp-race"><small>${n}</small><b>${klok(raceTijd(vdot, km))}</b><span>${mmss(raceTijd(vdot, km) / km)} /km</span></div>`).join("")}
        </div>
        <p class="tp-klein">Een schatting bij goed weer en een vlak parcours, als je er ook voor getraind hebt.</p>
      </section>` : ""}

      ${openstaand.length ? `<section class="tp-blok tp-open-tests">
        <h4>Nog in te vullen</h4>
        ${openstaand.map((o) => `<button type="button" class="tp-open-test" data-tp="vul" data-km="${o.km}" data-bron="${esc(o.id)}" data-naam="${esc(o.naam)}"><span><b>${esc(o.naam)}</b><small>Week ${o.week} · vul je tijd voor de ${nl(o.km)} km in (zonder in- en uitlopen)</small></span><i aria-hidden="true">›</i></button>`).join("")}
      </section>` : ""}

      <section class="tp-blok" id="tpInvoer">
        <h4>Uitslag invullen</h4>
        <div class="tp-chips" role="group" aria-label="Afstand">
          ${KMS.map(([km, n]) => `<button type="button" data-tp="km" data-km="${km}" class="${Math.abs(invoerKm - km) < 0.01 ? "is-aan" : ""}">${n}</button>`).join("")}
          <label class="tp-chip-anders${KMS.some(([km]) => Math.abs(invoerKm - km) < 0.01) ? "" : " is-aan"}"><input type="number" inputmode="decimal" min="3" max="50" step="0.1" data-tp="anders" placeholder="anders" value="${KMS.some(([km]) => Math.abs(invoerKm - km) < 0.01) ? "" : String(invoerKm).replace(".", ",")}"><small>km</small></label>
        </div>
        <div class="tp-tijd">
          ${[["h", "uur", 9], ["m", "min", 59], ["s", "sec", 59]].map(([k, lab, max], i) => `${i ? "<b>:</b>" : ""}<label class="tp-veld"><input type="number" inputmode="numeric" min="0" max="${max}" data-tijd="${k}" placeholder="${k === "h" ? "0" : "00"}" aria-label="${lab}"><small>${lab}</small></label>`).join("")}
        </div>
        <input type="hidden" data-tp="bron" value="">
        <button type="button" class="btn-primary tp-bewaar" data-tp="bewaar">Bereken mijn tempo's</button>
      </section>

      ${lijst.length ? `<section class="tp-blok">
        <h4>Jouw metingen</h4>
        <ul class="tp-metingen">
          ${lijst.slice().reverse().map((m, i, arr) => { const vorig = arr[i + 1]; return `<li><span class="tp-m-ring">${nl(m.vdot)}</span>
            <span class="tp-m-tekst"><b>${esc(m.naam || `${nl(m.km)} km`)}</b><small>${nl(m.km)} km in ${klok(m.sec)} · ${new Date(m.datum).toLocaleDateString("nl-NL", { day: "numeric", month: "short" })}</small></span>
            ${vorig ? deltaPil(m.vdot - vorig.vdot) : ""}
            ${m.handmatig ? `<button type="button" class="tp-weg" data-tp="weg" data-id="${esc(m.id)}" aria-label="Verwijderen">×</button>` : ""}</li>`; }).join("")}
        </ul>
      </section>` : ""}

      <button type="button" class="btn-ghost tp-sluit" data-tp="sluit">Sluiten</button>`;
  }

  function koppel(sheet) {
    sheet.addEventListener("click", (ev) => {
      const k = ev.target.closest("[data-tp]");
      if (!k) return;
      const a = k.dataset.tp;
      if (a === "sluit") return sluit();
      if (a === "km") { invoerKm = +k.dataset.km; sheet.querySelectorAll("[data-tp=km]").forEach((b) => b.classList.toggle("is-aan", b === k)); sheet.querySelector(".tp-chip-anders").classList.remove("is-aan"); sheet.querySelector("[data-tp=anders]").value = ""; return; }
      if (a === "vul") {
        invoerKm = +k.dataset.km;
        teken();
        sheet.querySelector("[data-tp=bron]").value = k.dataset.bron;
        sheet.querySelector("[data-tp=bron]").dataset.naam = k.dataset.naam || "";
        const inv = byId("tpInvoer"); inv.scrollIntoView({ behavior: "smooth", block: "start" });
        setTimeout(() => sheet.querySelector('[data-tijd="m"]').focus(), 350);
        return;
      }
      if (a === "weg") {
        const st = lees(); st.uitslagen = st.uitslagen.filter((u) => u.id !== k.dataset.id); schrijf(st);
        renderAll(); teken(); return;
      }
      if (a === "bewaar") {
        const val = (x) => Math.max(0, parseInt(sheet.querySelector(`[data-tijd="${x}"]`).value, 10) || 0);
        const t = val("h") * 3600 + val("m") * 60 + Math.min(59, val("s"));
        const km = invoerKm;
        const v = t ? vdotVan(km, t) : 0;
        if (!t || !(v > 20 && v < 85)) { if (typeof toast === "function") toast("Die tijd klopt niet helemaal, check 'm even"); return; }
        const st = lees(), bronEl = sheet.querySelector("[data-tp=bron]"), bron = bronEl.value, naam = bronEl.dataset.naam || "";
        st.uitslagen = st.uitslagen.filter((u) => !bron || u.bron !== bron);
        st.uitslagen.push({ id: `m${Date.now()}`, km, sec: t, datum: Date.now(), ...(bron ? { bron, naam } : {}) });
        st.aan = st.aan !== false;
        schrijf(st);
        markeerGezien();
        renderAll();
        teken();
        requestAnimationFrame(() => { sheet.scrollTop = 0; });
        const held = sheet.querySelector(".tp-held"); if (held) { held.classList.remove("is-nieuw"); void held.offsetWidth; held.classList.add("is-nieuw"); }
      }
    });
    sheet.addEventListener("input", (ev) => {
      if (!ev.target.matches("[data-tp=anders]")) return;
      const km = getal(ev.target.value);
      if (km >= 3) { invoerKm = km; sheet.querySelectorAll("[data-tp=km]").forEach((b) => b.classList.remove("is-aan")); ev.target.closest(".tp-chip-anders").classList.add("is-aan"); }
    });
    sheet.addEventListener("change", (ev) => { if (ev.target.matches("[data-tp=aan]")) zetAan(ev.target.checked); });
  }

  /* ----- In de training: laten zien dat het jouw tempo is --------------- */
  function chipInDetail(week, day) {
    if (toegepast == null) return;
    const w = PLAN.find((x) => x.week === week), s = w && w.sessions.find((x) => x.day === day);
    if (!s || !ORIG.blocks.has(s) || ORIG.blocks.get(s).join("|") === s.blocks.join("|")) return;
    const hero = document.querySelector("#detailBody .detail-hero");
    if (!hero || hero.querySelector(".tp-chip")) return;
    hero.insertAdjacentHTML("beforeend", `<button type="button" class="tp-chip">⚡ Tempo's op jouw vorm · ${nl(toegepast)}</button>`);
    hero.querySelector(".tp-chip").addEventListener("click", () => open());
  }

  /* ----- Inhaken ------------------------------------------------------- */
  const origineelAlles = renderAll;
  renderAll = function () {
    try { sync(); } catch (err) { console.error(err); }
    const r = origineelAlles.apply(this, arguments);
    try { renderPaneel(); renderSeintje(); } catch (err) { console.error(err); }
    return r;
  };
  const origineelDetail = openDetail;
  openDetail = function (week, day) {
    try { sync(); } catch (err) { console.error(err); }
    const r = origineelDetail.apply(this, arguments);
    try { chipInDetail(week, day); } catch (err) { console.error(err); }
    return r;
  };
  const start = () => { try { if (sync()) renderAll(); else { renderPaneel(); renderSeintje(); } } catch (err) { console.error(err); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  window.bartlopenTempo = { vdotVan, raceTijd, planVdot: () => planVdot, metingen, open, stand, zoneRijen, nieuwTempo };
})();
