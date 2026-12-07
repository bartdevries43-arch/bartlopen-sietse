/* ================================================================== *
 *  Schoenenteller · bartlopen Run Coach
 *  Houd per paar loopschoenen bij hoeveel km erop zitten. Elke
 *  afgevinkte training telt vanzelf mee op je vaste paar; in de training
 *  kies je eventueel een ander paar. Je ziet hoe ver de zool is en
 *  wanneer het tijd is voor een nieuw paar.
 *  Hetzelfde bestand in elke app; haakt in op renderAll en openDetail.
 * ================================================================== */
(() => {
  if (typeof PLAN === "undefined" || typeof renderAll !== "function" || typeof openDetail !== "function" || typeof sid !== "function") return;

  const byId = (x) => document.getElementById(x);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const getal = (v) => parseFloat(String(v ?? "").replace(",", ".")) || 0;
  const nl = (n, d = 1) => String(Math.round(n * 10 ** d) / 10 ** d).replace(".", ",");
  const OPSLAG = () => `${STORE_KEY}.schoenen`;
  const SCHATTEMPO = 480; /* s/km, alleen als er wel een tijd maar geen afstand is */
  const BLOKJES = 16;

  const KLEUREN = [
    ["koraal", "#ff6b5e"], ["oranje", "#ff9f43"], ["geel", "#ffd43b"], ["limoen", "#b4ef5a"], ["mint", "#3fe0b2"],
    ["blauw", "#4d9fff"], ["paars", "#9d7bff"], ["roze", "#ff6fb5"], ["wit", "#eef1f6"], ["zwart", "#3a3f4d"],
  ];
  const SOORTEN = [
    { key: "dagelijks", naam: "Dagelijks", ico: "👟", max: 700, uitleg: "voor je rustige en lange lopen" },
    { key: "snel", naam: "Snel", ico: "⚡", max: 600, uitleg: "voor tempo en intervallen" },
    { key: "wedstrijd", naam: "Wedstrijd", ico: "🏁", max: 400, uitleg: "carbonplaat, voor de grote dag" },
    { key: "trail", naam: "Trail", ico: "⛰️", max: 700, uitleg: "voor bos, duin en onverhard" },
  ];
  const soortVan = (k) => SOORTEN.find((s) => s.key === k) || SOORTEN[0];
  const MIJLPALEN = [100, 250, 500, 750, 1000];

  /* ----- Opslag ---------------------------------------------------------- */
  function lees() {
    let st = null;
    try { st = JSON.parse(localStorage.getItem(OPSLAG())); } catch {}
    st = st && typeof st === "object" ? st : {};
    st.paren = Array.isArray(st.paren) ? st.paren : [];
    st.koppel = st.koppel && typeof st.koppel === "object" ? st.koppel : {};
    st.mijl = st.mijl && typeof st.mijl === "object" ? st.mijl : {};
    if (!st.paren.some((p) => p.id === st.standaard && !p.pensioen)) st.standaard = (st.paren.find((p) => !p.pensioen) || {}).id || "";
    return st;
  }
  function schrijf(st) { try { localStorage.setItem(OPSLAG(), JSON.stringify(st)); } catch {} }

  /* ----- Rekenen --------------------------------------------------------- */
  const alleSessies = () => PLAN.flatMap((w) => w.sessions.map((s) => ({ w, s, id: sid(w.week, s.day) })));
  const datumVan = (w, s) => (typeof sessionDate === "function" ? sessionDate(w.week, s.day) : null);
  function kmVan(e) {
    const d = getal(e && e.distance);
    if (d > 0) return { km: d, geschat: false };
    const t = typeof parseTime === "function" ? parseTime(e && e.time) || 0 : 0;
    return t > 0 ? { km: t / SCHATTEMPO, geschat: true } : { km: 0, geschat: false };
  }

  /* Nieuwe afgevinkte trainingen gaan vanzelf naar je vaste paar. */
  function koppelNieuw(st) {
    if (!st.standaard) return false;
    let nieuw = false;
    alleSessies().forEach(({ id }) => {
      if (log[id] && log[id].done && !(id in st.koppel)) { st.koppel[id] = st.standaard; nieuw = true; }
    });
    return nieuw;
  }

  function telling(st) {
    const per = {};
    st.paren.forEach((p) => (per[p.id] = { km: getal(p.startKm), loop: 0, langste: 0, sec: 0, kmTijd: 0, geschat: false, recent: 0, laatste: [], eerste: null }));
    const nu = Date.now(), vierWeken = 28 * 864e5;
    let recentAlles = 0;
    alleSessies().forEach(({ w, s, id }) => {
      const e = log[id];
      if (!e || !e.done) return;
      const { km, geschat } = kmVan(e);
      const dat = datumVan(w, s);
      const isRecent = dat && nu - dat.getTime() < vierWeken && dat.getTime() <= nu + 864e5;
      if (isRecent) recentAlles += km;
      const p = per[st.koppel[id]];
      if (!p) return;
      p.km += km; p.loop++;
      if (geschat) p.geschat = true;
      if (km > p.langste) p.langste = km;
      const t = typeof parseTime === "function" ? parseTime(e.time) || 0 : 0;
      if (t && !geschat) { p.sec += t; p.kmTijd += km; }
      if (isRecent) p.recent += km;
      if (!p.eerste || (dat && dat < p.eerste)) p.eerste = dat;
      p.laatste.push({ w, s, id, km, geschat, dat, t });
    });
    Object.values(per).forEach((p) => p.laatste.sort((a, b) => (b.dat || 0) - (a.dat || 0)));
    return { per, recentAlles };
  }

  function staat(p, t) {
    const max = getal(p.max) || soortVan(p.soort).max;
    const pct = t.km / max;
    const rest = Math.max(0, max - t.km);
    if (pct >= 1) return { pct, rest, max, niveau: 3, label: "Tijd voor nieuwe", tekst: "De demping is zo goed als op. Merk je pijntjes of voelt de schoen plat, wissel dan nu.", klas: "is-op" };
    if (pct >= 0.85) return { pct, rest, max, niveau: 2, label: "Bijna op", tekst: "Begin alvast aan een nieuw paar en wissel ze af, dan went je lijf er rustig aan.", klas: "is-bijna" };
    if (pct >= 0.4) return { pct, rest, max, niveau: 1, label: "Lekker ingelopen", tekst: "Hij zit perfect: ingelopen en nog volop demping.", klas: "is-goed" };
    return { pct, rest, max, niveau: 0, label: "Nog fris", tekst: p.soort === "wedstrijd" && t.km < 30 ? "Loop hem eerst in: 2 of 3 trainingen voor de wedstrijd, dan weet je zeker dat hij goed zit." : "Nog volop vering. Veel plezier ermee!", klas: "is-fris" };
  }
  function wekenTekst(rest, t, recentAlles) {
    const perWeek = (t.recent || 0) / 4 || 0;
    if (!rest || perWeek < 1) return "";
    const wk = Math.round(rest / perWeek);
    if (wk > 104) return "";
    return wk <= 1 ? "ongeveer een week" : `zo'n ${wk} weken in jouw tempo`;
  }

  /* ----- Beeld: de schoen ------------------------------------------------ */
  let uid = 0;
  function schoen(kleur, opties = {}) {
    const i = ++uid, k = kleur || "#ff6b5e";
    const wit = /eef1f6/i.test(k);
    return `<svg class="sn-schoen${opties.klas ? " " + opties.klas : ""}" viewBox="0 0 220 112" aria-hidden="true" style="--k:${k}">
      <defs>
        <linearGradient id="snBov${i}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style="stop-color:color-mix(in srgb, var(--k) 70%, #fff)"/>
          <stop offset=".55" style="stop-color:var(--k)"/>
          <stop offset="1" style="stop-color:color-mix(in srgb, var(--k) 70%, #000)"/>
        </linearGradient>
        <linearGradient id="snZool${i}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9dde6"/>
        </linearGradient>
        <linearGradient id="snGlans${i}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <ellipse class="sn-schaduw" cx="110" cy="104" rx="92" ry="5"/>
      <path class="sn-buiten" d="M20 86 C16 92 20 97 30 97 L176 97 C194 97 206 92 210 82 L204 80 C198 88 188 91 176 91 L30 91 C24 91 21 89 20 86 Z"/>
      <path d="M16 66 C12 80 18 92 32 92 L176 92 C192 92 204 86 208 74 C209 70 206 68 202 68 L16 62 Z" fill="url(#snZool${i})"/>
      <path class="sn-zoollijn" d="M24 80 C60 84 120 84 200 76" />
      <path d="M16 64 L18 36 C19 25 26 20 36 20 C46 20 50 27 56 31 C64 36 74 34 80 25 L88 16 C92 12 98 14 100 19 C112 40 138 52 166 57 C188 61 204 63 206 70 L16 66 Z" fill="url(#snBov${i})"/>
      <path d="M36 20 C46 20 50 27 56 31 C64 36 74 34 80 25 L84 30 C76 42 62 44 52 38 C46 34 42 28 36 28 Z" class="sn-kraag"/>
      <path d="M156 56 C176 59 198 61 204 66 C206 68 206 69 205 70 L156 69 Z" fill="url(#snGlans${i})" opacity=".55"/>
      <path class="sn-streep" d="M44 62 C74 60 106 52 138 46" />
      <path class="sn-streep is-dun" d="M62 64 C92 62 122 57 152 52" />
      <g class="sn-veters" style="stroke:${wit ? "#8a93a6" : "color-mix(in srgb, var(--k) 35%, #fff)"}">
        <path d="M98 26 l9 -6"/><path d="M106 33 l9 -6"/><path d="M114 39 l9 -6"/><path d="M123 44 l8 -6"/>
      </g>
      <path class="sn-hiel" d="M18 40 C18 30 24 24 32 23 L30 56 L17 58 Z"/>
      <path d="M22 30 C30 22 46 22 54 30" fill="none" stroke="url(#snGlans${i})" stroke-width="3" stroke-linecap="round" opacity=".8"/>
    </svg>`;
  }

  function profiel(pct, groot) {
    const over = Math.max(0, Math.round((1 - Math.min(pct, 1)) * BLOKJES));
    return `<span class="sn-profiel${groot ? " is-groot" : ""}${pct >= 1 ? " is-op" : ""}" role="img" aria-label="Zool nog ${Math.max(0, Math.round((1 - pct) * 100))}% over">${
      Array.from({ length: BLOKJES }, (_, n) => `<i class="${n < over ? "is-vol" : ""}" style="--n:${n}"></i>`).join("")}</span>`;
  }
  function teller(km, geschat) {
    const tekst = String(Math.round(km));
    return `<span class="sn-teller" aria-label="${tekst} kilometer">${geschat ? '<span class="sn-ca">±</span>' : ""}${
      [...tekst].map((c, n) => `<span class="sn-cijfer" style="--d:${c};--n:${n}"><span>${[...Array(10).keys()].map((x) => `<i>${x}</i>`).join("")}</span></span>`).join("")}<small>km</small></span>`;
  }

  /* ----- Paneel op het beginscherm ------------------------------------- */
  function renderPaneel() {
    const ref = byId("recordsPanel") || document.querySelector(".weeks");
    if (!ref) return;
    let sec = byId("snPaneel");
    if (!sec) {
      sec = document.createElement("section");
      sec.id = "snPaneel";
      sec.className = "panel sn-paneel";
      if (ref.id === "recordsPanel") ref.after(sec); else ref.parentNode.insertBefore(sec, ref);
    }
    const st = lees();
    const { per, recentAlles } = telling(st);
    const actief = st.paren.filter((p) => !p.pensioen).sort((a, b) => (b.id === st.standaard) - (a.id === st.standaard));
    const oud = st.paren.filter((p) => p.pensioen);
    const kop = `<h3 class="panel-head">Jouw schoenen${actief.length ? `<button type="button" class="sn-plus" data-sn="nieuw" aria-label="Nieuw paar toevoegen">+ Paar</button>` : ""}</h3>`;
    if (!actief.length) {
      sec.innerHTML = `${kop}
        <button type="button" class="sn-leeg" data-sn="nieuw">
          <span class="sn-leeg-beeld">${schoen("#ff6b5e", { klas: "is-spook" })}</span>
          <span class="sn-leeg-tekst"><b>Hoeveel km zit er op jouw schoenen?</b>
            <span>Voeg je paar toe. Elke training die je afvinkt telt vanzelf mee, en ik zeg het als de demping op raakt.</span>
            <span class="sn-knop">👟 Voeg je schoenen toe</span></span>
        </button>${oud.length ? `<button type="button" class="sn-oud" data-sn="oud">Eerder gedragen · ${oud.length}</button>` : ""}`;
    } else {
      sec.innerHTML = `${kop}<div class="sn-rij${actief.length > 1 ? " is-meer" : ""}">${actief.map((p) => {
        const t = per[p.id], z = staat(p, t);
        return `<button type="button" class="sn-paar ${z.klas}" data-sn="paar" data-id="${esc(p.id)}" style="--k:${esc(p.kleur)}">
          <span class="sn-paar-beeld">${schoen(p.kleur)}${p.id === st.standaard && actief.length > 1 ? '<span class="sn-vast">★ vast</span>' : ""}</span>
          <span class="sn-paar-tekst">
            <span class="sn-paar-naam">${esc(p.naam)}</span>
            <span class="sn-paar-km">${teller(t.km, t.geschat)}<span class="sn-van">van ${z.max}</span></span>
            ${profiel(z.pct)}
            <span class="sn-paar-status"><span class="sn-stip"></span><span>${z.label}${z.niveau < 3 && z.rest ? ` · <span class="sn-nw">nog ${Math.round(z.rest)} km</span>` : ""}</span></span>
          </span>
        </button>`;
      }).join("")}</div>${oud.length ? `<button type="button" class="sn-oud" data-sn="oud">Eerder gedragen · ${oud.length}</button>` : ""}`;
    }
    sec.querySelectorAll("[data-sn]").forEach((b) => b.addEventListener("click", () => {
      const a = b.dataset.sn;
      if (a === "nieuw") open({ modus: "nieuw" });
      else if (a === "paar") open({ modus: "paar", id: b.dataset.id });
      else if (a === "oud") open({ modus: "oud" });
    }));
  }

  /* ----- Meldingen: mijlpalen en slijtage -------------------------------- */
  function meldingen(st) {
    const { per } = telling(st);
    let gewijzigd = false, bericht = "";
    st.paren.filter((p) => !p.pensioen).forEach((p) => {
      const t = per[p.id], z = staat(p, t);
      const m = st.mijl[p.id] || { km: 0, niveau: 0 };
      const mijl = MIJLPALEN.filter((x) => t.km >= x).pop() || 0;
      if (mijl > m.km && !bericht) bericht = `🎉 ${mijl} km op je ${p.naam}!`;
      if (z.niveau > m.niveau && z.niveau >= 2) bericht = z.niveau === 3 ? `👟 Je ${p.naam} is op. Tijd voor een nieuw paar!` : `👟 Je ${p.naam} raakt op: nog ${Math.round(z.rest)} km`;
      if (mijl !== m.km || z.niveau !== m.niveau) { st.mijl[p.id] = { km: mijl, niveau: z.niveau }; gewijzigd = true; }
    });
    return { gewijzigd, bericht };
  }

  /* ----- Venster ---------------------------------------------------------- */
  let beeld = { modus: "nieuw" };
  let concept = null;
  function sluit() {
    const wrap = byId("snVenster");
    if (!wrap || wrap.classList.contains("is-weg")) return;
    wrap.classList.add("is-weg");
    document.documentElement.classList.remove("sn-open");
    setTimeout(() => wrap.remove(), 260);
  }
  function open(b) {
    beeld = b || { modus: "nieuw" };
    concept = null;
    let wrap = byId("snVenster");
    if (wrap) wrap.remove();
    wrap = document.createElement("div");
    wrap.id = "snVenster";
    wrap.className = "sn-wrap";
    wrap.innerHTML = `<div class="sn-backdrop"></div><div class="sn-sheet" role="dialog" aria-modal="true" aria-label="Jouw schoenen"></div>`;
    document.body.appendChild(wrap);
    document.documentElement.classList.add("sn-open");
    wrap.querySelector(".sn-backdrop").addEventListener("click", sluit);
    teken();
  }
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && byId("snVenster")) sluit(); });

  const kop = (tekst) => `<div class="sn-greep" aria-hidden="true"></div>
    <div class="sn-kop"><span class="sn-kicker">👟 ${tekst}</span><button type="button" class="sn-x" data-sn="sluit" aria-label="Sluiten">✕</button></div>`;

  function teken() {
    const sheet = document.querySelector("#snVenster .sn-sheet");
    if (!sheet) return;
    const st = lees();
    if (beeld.modus === "paar" && !st.paren.some((p) => p.id === beeld.id)) beeld = { modus: st.paren.length ? "oud" : "nieuw" };
    if (beeld.modus === "nieuw" || beeld.modus === "bewerk") sheet.innerHTML = formulier(st);
    else if (beeld.modus === "oud") sheet.innerHTML = oudLijst(st);
    else sheet.innerHTML = paarScherm(st);
    koppelVenster(sheet, st);
  }

  function paarScherm(st) {
    const p = st.paren.find((x) => x.id === beeld.id);
    const { per, recentAlles } = telling(st);
    const t = per[p.id], z = staat(p, t), so = soortVan(p.soort);
    const wk = wekenTekst(z.rest, t, recentAlles);
    const tempo = t.kmTijd > 0 ? t.sec / t.kmTijd : 0;
    const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
    const datum = (d) => d ? d.toLocaleDateString("nl-NL", { day: "numeric", month: "short" }).replace(".", "") : "–";
    const actief = st.paren.filter((x) => !x.pensioen);
    return `${kop(p.pensioen ? "Met pensioen" : p.id === st.standaard ? "Je vaste paar" : "Jouw schoenen")}
      <div class="sn-hero ${z.klas}" style="--k:${esc(p.kleur)}">
        <div class="sn-sokkel">${schoen(p.kleur, { klas: "is-groot" })}</div>
        <div class="sn-hero-naam">${esc(p.naam)}</div>
        <div class="sn-hero-soort"><span>${so.ico} ${so.naam}</span>${p.pensioen ? "<span>🏅 met pensioen</span>" : ""}</div>
        <div class="sn-hero-km">${teller(t.km, t.geschat)}</div>
        <div class="sn-meter">
          ${profiel(z.pct, true)}
          <div class="sn-meter-schaal"><span>0</span><span>${Math.round(z.max / 2)}</span><span>${z.max} km</span></div>
        </div>
        <div class="sn-oordeel"><span class="sn-stip"></span><b>${z.label}</b>${z.niveau < 3 && z.rest ? `<span>nog ${Math.round(z.rest)} km${wk ? ` · ${wk}` : ""}</span>` : ""}</div>
        <p class="sn-hero-tekst">${p.pensioen ? "Dit paar heeft zijn werk gedaan. Bedankt voor alle kilometers!" : z.tekst}</p>
      </div>
      <div class="sn-tegels">
        <div><b>${t.loop}</b><span>${t.loop === 1 ? "training" : "trainingen"}</span></div>
        <div><b>${t.langste ? nl(t.langste) : "–"}<small>${t.langste ? " km" : ""}</small></b><span>langste loop</span></div>
        <div><b>${tempo ? mmss(tempo) : "–"}<small>${tempo ? " /km" : ""}</small></b><span>gem. tempo</span></div>
        <div><b>${getal(p.startKm) ? nl(getal(p.startKm), 0) : "0"}<small> km</small></b><span>er al op</span></div>
      </div>
      ${t.laatste.length ? `<div class="sn-blok"><h4>Laatste trainingen op dit paar</h4><ul class="sn-lijst">${t.laatste.slice(0, 5).map((r) => `
        <li><button type="button" data-sn="training" data-week="${r.w.week}" data-day="${esc(r.s.day)}">
          <span class="sn-lijst-datum">${datum(r.dat)}</span>
          <span class="sn-lijst-naam">${esc(r.s.title || "Training")}</span>
          <span class="sn-lijst-km">${r.geschat ? "±" : ""}${nl(r.km)} km</span></button></li>`).join("")}</ul></div>` : ""}
      <div class="sn-acties">
        ${p.pensioen ? `<button type="button" class="sn-actie" data-sn="terug">↩︎ Weer gebruiken</button>` : `
        ${actief.length > 1 && p.id !== st.standaard ? `<button type="button" class="sn-actie is-hoofd" data-sn="vast">★ Maak dit je vaste paar</button>` : ""}
        <button type="button" class="sn-actie" data-sn="bewerk">✏️ Aanpassen</button>
        <button type="button" class="sn-actie" data-sn="pensioen">🏅 Met pensioen</button>`}
        <button type="button" class="sn-actie is-weg" data-sn="wis">Verwijderen</button>
      </div>
      ${actief.length > 1 && p.id === st.standaard ? `<p class="sn-voet">★ Nieuwe trainingen tellen vanzelf op dit paar. In een training kies je zo een ander paar.</p>` : ""}`;
  }

  function oudLijst(st) {
    const { per } = telling(st);
    const oud = st.paren.filter((p) => p.pensioen);
    const totaal = oud.reduce((a, p) => a + per[p.id].km, 0);
    return `${kop("Eerder gedragen")}
      <div class="sn-oud-kop"><b>${Math.round(totaal)} km</b><span>op ${oud.length} ${oud.length === 1 ? "paar" : "paren"} met pensioen</span></div>
      <div class="sn-oud-lijst">${oud.map((p) => `<button type="button" class="sn-oud-paar" data-sn="paar" data-id="${esc(p.id)}" style="--k:${esc(p.kleur)}">
        ${schoen(p.kleur, { klas: "is-mini" })}<span><b>${esc(p.naam)}</b><small>${Math.round(per[p.id].km)} km · ${soortVan(p.soort).naam}</small></span><i>›</i></button>`).join("") || '<p class="sn-voet">Nog geen schoenen met pensioen.</p>'}</div>`;
  }

  function formulier(st) {
    const p = beeld.modus === "bewerk" ? st.paren.find((x) => x.id === beeld.id) : null;
    if (!concept) {
      const eerste = !st.paren.length;
      const gebruikt = st.paren.map((x) => x.kleur);
      concept = p ? { ...p } : { naam: "", soort: "dagelijks", kleur: (KLEUREN.find(([, h]) => !gebruikt.includes(h)) || KLEUREN[0])[1], startKm: "", max: 700, meetellen: eerste };
    }
    const c = concept;
    const losseTrainingen = alleSessies().filter(({ id }) => log[id] && log[id].done && !(id in st.koppel)).length;
    return `${kop(p ? "Paar aanpassen" : "Nieuw paar")}
      <div class="sn-voorbeeld" style="--k:${esc(c.kleur)}">${schoen(c.kleur, { klas: "is-groot" })}
        <div class="sn-voorbeeld-naam">${esc(c.naam) || "Jouw nieuwe paar"}</div></div>
      <label class="sn-veld"><span>Naam</span><input type="text" data-sn="naam" maxlength="32" placeholder="bv. Blauwe trainers" value="${esc(c.naam)}" autocomplete="off"></label>
      <div class="sn-veld"><span>Kleur</span><div class="sn-kleuren" role="radiogroup" aria-label="Kleur">${KLEUREN.map(([n, h]) =>
        `<button type="button" role="radio" aria-checked="${c.kleur === h}" aria-label="${n}" class="sn-kleur${c.kleur === h ? " is-aan" : ""}" data-sn="kleur" data-kleur="${h}" style="--k:${h}"></button>`).join("")}</div></div>
      <div class="sn-veld"><span>Soort</span><div class="sn-soorten">${SOORTEN.map((s) =>
        `<button type="button" class="sn-soort${c.soort === s.key ? " is-aan" : ""}" data-sn="soort" data-soort="${s.key}"><b>${s.ico} ${s.naam}</b><small>${s.uitleg}</small></button>`).join("")}</div></div>
      <div class="sn-duo">
        <label class="sn-veld"><span>Km er al op</span><input type="number" inputmode="decimal" min="0" max="3000" data-sn="start" placeholder="0" value="${esc(c.startKm)}"></label>
        <div class="sn-veld"><span>Vervangen rond</span><output class="sn-max" data-sn="maxuit">${c.max} km</output></div>
      </div>
      <input class="sn-schuif" type="range" min="300" max="1000" step="50" value="${c.max}" data-sn="max" aria-label="Vervangen rond aantal km" style="--v:${((c.max - 300) / 700) * 100}%">
      <p class="sn-hint">De meeste loopschoenen gaan 500 tot 800 km mee. Wedstrijdschoenen met carbonplaat eerder.</p>
      ${!p && losseTrainingen ? `<label class="sn-schakelrij"><span><b>Tel mijn ${losseTrainingen} afgevinkte ${losseTrainingen === 1 ? "training" : "trainingen"} mee</b><small>Liep je die op dit paar? Dan zet ik ze erbij.</small></span>
        <span class="sn-schakel"><input type="checkbox" data-sn="meetellen" ${c.meetellen ? "checked" : ""}><i></i></span></label>` : ""}
      <button type="button" class="sn-opslaan" data-sn="bewaar">${p ? "Opslaan" : "Paar toevoegen"}</button>
      ${p ? `<button type="button" class="sn-terugknop" data-sn="annuleer">Annuleren</button>` : ""}`;
  }

  function koppelVenster(sheet, st) {
    const opnieuw = () => { teken(); renderPaneel(); };
    sheet.querySelectorAll("[data-sn]").forEach((el) => {
      const a = el.dataset.sn;
      if (el.tagName === "INPUT") {
        el.addEventListener("input", () => {
          if (a === "naam") { concept.naam = el.value; const n = sheet.querySelector(".sn-voorbeeld-naam"); if (n) n.textContent = el.value.trim() || "Jouw nieuwe paar"; }
          if (a === "start") concept.startKm = el.value;
          if (a === "max") { concept.max = +el.value; el.style.setProperty("--v", `${((concept.max - 300) / 700) * 100}%`); sheet.querySelector("[data-sn=maxuit]").textContent = `${concept.max} km`; }
          if (a === "meetellen") concept.meetellen = el.checked;
        });
        if (a === "meetellen") el.addEventListener("change", () => (concept.meetellen = el.checked));
        return;
      }
      if (el.tagName === "OUTPUT") return;
      el.addEventListener("click", () => {
        if (a === "sluit") return sluit();
        if (a === "kleur") {
          concept.kleur = el.dataset.kleur;
          sheet.querySelectorAll(".sn-kleur").forEach((k) => { const aan = k === el; k.classList.toggle("is-aan", aan); k.setAttribute("aria-checked", aan); });
          const v = sheet.querySelector(".sn-voorbeeld");
          v.style.setProperty("--k", concept.kleur);
          v.querySelector(".sn-schoen").outerHTML = schoen(concept.kleur, { klas: "is-groot is-wissel" });
          return;
        }
        if (a === "soort") {
          const oudeStandaard = soortVan(concept.soort).max;
          concept.soort = el.dataset.soort;
          if (concept.max === oudeStandaard) {
            concept.max = soortVan(concept.soort).max;
            const r = sheet.querySelector("[data-sn=max]"); r.value = concept.max; r.style.setProperty("--v", `${((concept.max - 300) / 700) * 100}%`);
            sheet.querySelector("[data-sn=maxuit]").textContent = `${concept.max} km`;
          }
          sheet.querySelectorAll(".sn-soort").forEach((k) => k.classList.toggle("is-aan", k === el));
          return;
        }
        if (a === "bewaar") return bewaar(sheet);
        if (a === "annuleer") { beeld = { modus: "paar", id: beeld.id }; concept = null; return teken(); }
        if (a === "paar") { beeld = { modus: "paar", id: el.dataset.id }; return teken(); }
        if (a === "training") { sluit(); setTimeout(() => openDetail(+el.dataset.week, el.dataset.day), 200); return; }
        const s = lees(), p = s.paren.find((x) => x.id === beeld.id);
        if (!p) return;
        if (a === "bewerk") { beeld = { modus: "bewerk", id: p.id }; concept = null; return teken(); }
        if (a === "vast") { koppelNieuw(s); s.standaard = p.id; schrijf(s); toast?.(`★ ${p.naam} is nu je vaste paar`); return opnieuw(); }
        if (a === "pensioen") {
          koppelNieuw(s); p.pensioen = new Date().toISOString().slice(0, 10);
          if (s.standaard === p.id) s.standaard = (s.paren.find((x) => !x.pensioen) || {}).id || "";
          schrijf(s); toast?.(`🏅 ${p.naam} met pensioen. Bedankt, trouwe schoenen!`); return opnieuw();
        }
        if (a === "terug") { delete p.pensioen; if (!s.standaard) s.standaard = p.id; schrijf(s); return opnieuw(); }
        if (a === "wis") {
          if (!el.classList.contains("is-zeker")) { el.classList.add("is-zeker"); el.textContent = "Echt verwijderen? Tik nog een keer"; return; }
          s.paren = s.paren.filter((x) => x.id !== p.id);
          Object.keys(s.koppel).forEach((k) => { if (s.koppel[k] === p.id) s.koppel[k] = ""; });
          delete s.mijl[p.id];
          if (s.standaard === p.id) s.standaard = (s.paren.find((x) => !x.pensioen) || {}).id || "";
          schrijf(s); sluit(); renderPaneel(); return;
        }
      });
    });
  }

  function bewaar(sheet) {
    const st = lees(), c = concept;
    const naam = (c.naam || "").trim();
    if (!naam) {
      const veld = sheet.querySelector("[data-sn=naam]");
      veld.classList.add("is-fout"); veld.focus(); setTimeout(() => veld.classList.remove("is-fout"), 700);
      return;
    }
    const velden = { naam, soort: c.soort, kleur: c.kleur, startKm: Math.max(0, getal(c.startKm)), max: c.max };
    if (beeld.modus === "bewerk") {
      const p = st.paren.find((x) => x.id === beeld.id);
      Object.assign(p, velden);
      const t = telling(st).per[p.id];
      st.mijl[p.id] = { km: MIJLPALEN.filter((x) => t.km >= x).pop() || 0, niveau: staat(p, t).niveau };
      schrijf(st); beeld = { modus: "paar", id: p.id }; concept = null;
      toast?.("Opgeslagen 💾"); teken(); renderPaneel(); return;
    }
    const p = { id: `p${Date.now().toString(36)}`, ...velden, sinds: new Date().toISOString().slice(0, 10) };
    koppelNieuw(st); /* wat al gelopen was blijft bij het oude vaste paar */
    alleSessies().forEach(({ id }) => {
      if (log[id] && log[id].done && !(id in st.koppel)) st.koppel[id] = c.meetellen ? p.id : "";
    });
    st.paren.push(p);
    if (!st.standaard || st.paren.filter((x) => !x.pensioen).length === 1) st.standaard = p.id;
    const { per } = telling(st);
    st.mijl[p.id] = { km: MIJLPALEN.filter((x) => per[p.id].km >= x).pop() || 0, niveau: staat(p, per[p.id]).niveau };
    schrijf(st);
    beeld = { modus: "paar", id: p.id }; concept = null;
    teken(); renderPaneel();
    const hero = document.querySelector("#snVenster .sn-hero"); if (hero) hero.classList.add("is-nieuw");
  }

  /* ----- In de training: op welk paar liep je? --------------------------- */
  function kiezerInDetail(week, day) {
    const st = lees();
    if (!st.paren.length) return;
    const id = sid(week, day);
    const huidig = id in st.koppel ? st.koppel[id] : st.standaard;
    const paren = st.paren.filter((p) => !p.pensioen || p.id === huidig);
    if (!paren.length) return;
    const acties = document.querySelector("#detailBody .detail-actions");
    if (!acties || byId("snKiezer")) return;
    const el = document.createElement("section");
    el.id = "snKiezer";
    el.className = "detail-block sn-kiezer";
    const knoppen = () => `<h4>Gelopen op</h4><div class="sn-kies">${paren.map((p) => `
      <button type="button" class="sn-kies-paar${p.id === kies ? " is-aan" : ""}" data-id="${esc(p.id)}" style="--k:${esc(p.kleur)}" aria-pressed="${p.id === kies}">
        ${schoen(p.kleur, { klas: "is-mini" })}<span>${esc(p.naam)}</span></button>`).join("")}
      <button type="button" class="sn-kies-paar is-geen${kies === "" ? " is-aan" : ""}" data-id="" aria-pressed="${kies === ""}"><span>Ander paar</span></button></div>`;
    let kies = huidig;
    el.innerHTML = knoppen();
    const zet = () => el.querySelectorAll(".sn-kies-paar").forEach((b) => b.addEventListener("click", () => {
      kies = b.dataset.id;
      const s = lees(); s.koppel[id] = kies; schrijf(s);
      el.innerHTML = knoppen(); zet();
    }));
    zet();
    acties.parentNode.insertBefore(el, acties);
  }

  /* ----- Inhaken ----------------------------------------------------------- */
  function bijwerken() {
    const st = lees();
    let gewijzigd = koppelNieuw(st);
    const m = meldingen(st);
    if (gewijzigd || m.gewijzigd) schrijf(st);
    if (m.bericht && typeof toast === "function") setTimeout(() => toast(m.bericht), 900);
  }
  const origineelAlles = renderAll;
  renderAll = function () {
    const r = origineelAlles.apply(this, arguments);
    try { bijwerken(); renderPaneel(); } catch (err) { console.error(err); }
    return r;
  };
  const origineelDetail = openDetail;
  openDetail = function (week, day) {
    const r = origineelDetail.apply(this, arguments);
    try { kiezerInDetail(week, day); } catch (err) { console.error(err); }
    return r;
  };
  const start = () => { try { bijwerken(); renderPaneel(); } catch (err) { console.error(err); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  window.bartlopenSchoenen = { open, lees, telling, staat, schoen };
})();
