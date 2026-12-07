/* ================================================================== *
 *  Deelkaart · bartlopen Run Coach
 *  Na een afgevinkte training maakt de app een Instagram-story (1080 x 1920)
 *  met afstand, tijd, tempo, gevoel en de voortgang naar het doel.
 *  Kleuren, silhouet en logo komen uit de app zelf, dus elke loper
 *  krijgt een kaart in de eigen stijl. Delen via het deelmenu van de
 *  telefoon (Instagram, WhatsApp, Foto's bewaren).
 *  Hetzelfde bestand in elke app.
 * ================================================================== */
(() => {
  if (typeof PLAN === "undefined" || typeof openDetail !== "function" || typeof renderAll !== "function") return;

  const W = 1080, H = 1920, M = 84, VOET = 150, DECOR_H = 300, DECOR_TOP = H - VOET - DECOR_H;
  const F = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  const GEVOEL = [null, ["😣", "Slecht"], ["😕", "Matig"], ["🙂", "Oké"], ["😊", "Goed"], ["🤩", "Top"]];
  const ZWAARTE = [null, "heel licht", "heel licht", "licht", "rustig", "stevig", "pittig", "zwaar", "heel zwaar", "bijna alles", "alles gegeven"];
  const OUD_GEVOEL = { 1: 2, 2: 3, 3: 5, 4: 7, 5: 9 };
  const MIJLPAAL = /^(Mijlpaal|Testloop|Tijdrit|Generale|Tussendoel)$/i;
  const byId = (x) => document.getElementById(x);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ----- Gegevens uit de app ------------------------------------------ */
  function zoek(week, day) {
    const w = PLAN.find((x) => x.week === week);
    const s = w && w.sessions.find((x) => x.day === day);
    return s ? { w, s, id: sid(week, day) } : null;
  }
  const slotNaam = (s) => (/^d\d+$/.test(s.day) ? `Training ${s.day.slice(1)}` : s.dayLabel || "");
  const isWedstrijd = (w, s) => !!((w.race || w.tuneup) && !w.finish && s.day === w.sessions[w.sessions.length - 1].day);
  const wie = () => (typeof wieBenIk === "function" && wieBenIk()) || "";
  const voornaam = () => wie() || String(typeof RUNNER !== "undefined" ? RUNNER : "").split(/\s|&/)[0] || "Ik";
  function doelTekst() {
    const p = typeof GOAL_PERSOON !== "undefined" && GOAL_PERSOON ? GOAL_PERSOON[wie()] : "";
    return p || (typeof GOAL !== "undefined" ? GOAL : "") || "Mijn doel";
  }
  const getal = (v) => parseFloat(String(v ?? "").replace(",", ".")) || 0;
  const nl = (n) => String(Math.round(n * 100) / 100).replace(".", ",");
  function tijdNetjes(t) {
    const sec = typeof parseTime === "function" ? parseTime(t) : 0;
    if (!sec) return "";
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.round(sec % 60);
    return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
  }

  function kaartData(week, day) {
    const gev = zoek(week, day);
    if (!gev) return null;
    const { w, s, id } = gev, e = log[id] || {};
    const tegels = [];
    const km = getal(e.distance);
    const tijd = tijdNetjes(e.time);
    if (km) tegels.push(["afstand", `${nl(km)} km`]);
    if (tijd) tegels.push(["tijd", tijd]);
    if (km && tijd) {
      const p = typeof paceSeconds === "function" ? paceSeconds(e.distance, e.time) : 0;
      const t = p && typeof fmtPace === "function" ? String(fmtPace(p)).replace(/\s*\/\s*km/, "") : "";
      if (t) tegels.push(["tempo /km", t]);
    }
    const rpe = e.rpe || OUD_GEVOEL[parseInt(e.feel, 10)] || 0;
    const plan = typeof UNIT !== "undefined" && s[UNIT] ? `${nl(s[UNIT])} ${UNIT}` : "";
    if (tegels.length < 3 && plan && !(UNIT === "km" && km)) tegels.push(["gepland", plan]);
    if (tegels.length < 3 && rpe) tegels.push(["zwaarte", `${rpe}/10`]);
    const st = typeof computeStats === "function" ? computeStats() : { done: 0, total: 0, km: 0 };
    /* De hoeveelste training was dit? */
    let nr = 0;
    for (const x of PLAN) for (const y of x.sessions) {
      if (nr < 0) break;
      if ((log[sid(x.week, y.day)] || {}).done) nr++;
      if (x === w && y === s) nr = -nr;
    }
    nr = Math.max(1, -nr);
    if (tegels.length < 3) tegels.push(["training nr.", String(nr)]);
    if (tegels.length < 3 && st.km) tegels.push(["km totaal", nl(Math.round(st.km))]);
    if (tegels.length < 3) tegels.push(["week", `${w.week}/${PLAN.length}`]);

    let mood = "✅", gevoel = "Weer een training in de pocket";
    const rpeTegel = tegels.slice(0, 3).some(([lab]) => lab === "zwaarte");
    if (e.mood && GEVOEL[e.mood]) {
      mood = GEVOEL[e.mood][0];
      gevoel = `Voelde ${GEVOEL[e.mood][1].toLowerCase()}` + (rpe ? (rpeTegel ? ` · ${ZWAARTE[rpe]}` : ` · zwaarte ${rpe}/10`) : "");
    } else if (rpe && !rpeTegel) {
      mood = "💪";
      gevoel = `Zwaarte ${rpe}/10 · ${ZWAARTE[rpe]}`;
    }

    const totaal = st.total || (typeof totalSessions !== "undefined" ? totalSessions : 0) || 1;
    const pct = Math.max(0, Math.min(100, Math.round(((st.done || 0) / totaal) * 100)));
    const aftelEl = byId("raceCountdown");
    const aftel = aftelEl ? aftelEl.textContent.replace(/^[^\p{L}\d]+/u, "").trim() : `${st.done} van ${totaal} trainingen gedaan`;

    let lint = "";
    if (isWedstrijd(w, s) && w.race) lint = "🏅 FINISHER";
    else if (MIJLPAAL.test(s.kind || "") || s.mijlpaal) lint = "🎉 MIJLPAAL BEHAALD";
    else if (isWedstrijd(w, s)) lint = "🏁 WEDSTRIJD GELOPEN";
    else if (nr === 1) lint = "🎉 EERSTE TRAINING";

    return {
      bestand: `bartlopen-week${w.week}-${String(s.day)}.png`,
      kicker: `Week ${w.week} van ${PLAN.length}${slotNaam(s) ? ` · ${slotNaam(s)}` : ""}`,
      titel: String(s.title || "Training").trim(),
      naam: voornaam(), sub: s.kind || "",
      tegels: tegels.slice(0, 3), mood, gevoel,
      doel: doelTekst(), pct, aftel, lint,
    };
  }

  /* ----- Kleuren en beeld uit de app ----------------------------------- */
  function naarHex(css) {
    const c = document.createElement("canvas"); c.width = c.height = 1;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.fillStyle = "#000"; x.fillStyle = css; x.fillRect(0, 0, 1, 1);
    const [r, g, b] = x.getImageData(0, 0, 1, 1).data;
    return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
  }
  function kleuren() {
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);
    const lees = (v) => { probe.style.color = ""; probe.style.color = v; return naarHex(getComputedStyle(probe).color); };
    const k = {
      a: lees("var(--dv-a, var(--magma, #ff7a2f))"),
      b: lees("var(--dv-b, var(--flame, var(--pastel-blue, #ff2d78)))"),
      c: lees("var(--dv-c, var(--pastel-purple, #b96bff))"),
      bg0: lees("var(--bg-0, #14101c)"),
      bg1: lees("var(--bg-1, #201828)"),
    };
    /* Duo-apps: de kaart in het eigen accent van wie er kiest */
    if (document.body.dataset.wie) {
      const ik = getComputedStyle(document.body).getPropertyValue("--ik").trim();
      const ik2 = getComputedStyle(document.body).getPropertyValue("--ik-2").trim();
      if (ik) k.a = lees(ik);
      if (ik2) k.b = lees(ik2);
    }
    probe.remove();
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(k.a.slice(i, i + 2), 16) / 255);
    k.ink = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6 ? k.bg0 : "#ffffff";
    return k;
  }
  function decor() {
    const hero = document.querySelector(".hero");
    if (!hero) return null;
    const cs = getComputedStyle(hero, "::after");
    const url = (v) => { const m = /url\(["']?([^"')]+)["']?\)/.exec(v || ""); return m ? m[1] : ""; };
    const masker = url(cs.webkitMaskImage) || url(cs.maskImage);
    if (masker) return { src: masker, kleur: false };
    const bg = url(cs.backgroundImage);
    return bg ? { src: bg, kleur: true } : null;
  }
  const laad = (src) => new Promise((ok) => {
    if (!src) return ok(null);
    const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src;
  });

  /* ----- Tekenen ------------------------------------------------------- */
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    r = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  const spatie = (ctx, px) => { if ("letterSpacing" in ctx) ctx.letterSpacing = `${px}px`; };
  function regelsVan(ctx, tekst, maxB) {
    const uit = []; let r = "";
    for (const w of tekst.split(" ")) {
      const t = r ? `${r} ${w}` : w;
      if (ctx.measureText(t).width > maxB && r) { uit.push(r); r = w; } else r = t;
    }
    if (r) uit.push(r);
    return uit;
  }
  function pasIn(ctx, tekst, gewicht, px, maxB, min) {
    let p = px;
    do { ctx.font = `${gewicht} ${p}px ${F}`; p -= 2; } while (ctx.measureText(tekst).width > maxB && p >= min);
  }

  async function teken(d) {
    const k = kleuren(), dec = decor();
    const [logo, decBeeld] = await Promise.all([laad("coach-logo.png"), laad(dec && dec.src)]);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");

    /* Achtergrond met gloed in de kleuren van de app */
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, k.bg1); g.addColorStop(1, k.bg0);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const gloed = (x, y, r, kleur, a) => {
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, kleur + a); rg.addColorStop(1, kleur + "00");
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    };
    gloed(80, 120, 900, k.a, "66"); gloed(1060, 700, 760, k.b, "40"); gloed(540, 1900, 1000, k.c, "4d");

    /* Kop: logo + bartlopen */
    if (logo) { ctx.save(); rr(ctx, M, 110, 128, 128, 32); ctx.clip(); ctx.drawImage(logo, M, 110, 128, 128); ctx.restore(); }
    ctx.fillStyle = "#ffffff"; ctx.font = `800 50px ${F}`; ctx.fillText("bartlopen", M + 158, 168);
    ctx.fillStyle = "rgba(255,255,255,.65)"; ctx.font = `700 28px ${F}`; spatie(ctx, 6);
    ctx.fillText("RUN COACH", M + 160, 214); spatie(ctx, 0);

    /* Inhoud meten: titel maximaal twee regels, en nooit over het silhouet heen */
    const KOP = 280, RUIM = DECOR_TOP - 10 - KOP;
    let tPx = d.titel.length > 14 ? 124 : 148, regels, titelLH, hoogte;
    let LINT = d.lint ? 110 : 0, th = 270, s1 = 60, s2 = 50, s3 = 90;
    for (;;) {
      ctx.font = `900 ${tPx}px ${F}`;
      regels = regelsVan(ctx, d.titel, W - 2 * M);
      titelLH = Math.round(tPx * 1.06);
      hoogte = LINT + 44 + regels.length * titelLH + 70 + s1 + th + s2 + 140 + s3 + 150;
      const past = regels.length <= 2 && regels.every((r) => ctx.measureText(r).width <= W - 2 * M);
      if (past && hoogte > RUIM && th === 270) { LINT = LINT && 100; th = 230; s1 = 30; s2 = 34; s3 = 66; continue; }
      if ((past && hoogte <= RUIM) || tPx <= 72) break;
      tPx -= 8;
    }
    const titelFont = ctx.font;
    const gap = Math.max(0, RUIM - hoogte) / 5;
    let y = KOP + gap;

    if (d.lint) {
      ctx.font = `900 36px ${F}`; spatie(ctx, 4);
      const lb = ctx.measureText(d.lint).width + 70;
      const lg = ctx.createLinearGradient(M, 0, M + lb, 0); lg.addColorStop(0, k.a); lg.addColorStop(1, k.b);
      ctx.fillStyle = lg; rr(ctx, M, y, lb, 80, 40); ctx.fill();
      ctx.fillStyle = k.ink; ctx.fillText(d.lint, M + 35, y + 54); spatie(ctx, 0);
      y += LINT;
    }
    /* Week en dag */
    ctx.fillStyle = k.b; spatie(ctx, 5); pasIn(ctx, d.kicker.toUpperCase(), 800, 36, W - 2 * M, 24);
    ctx.fillText(d.kicker.toUpperCase(), M, y + 36); spatie(ctx, 0);
    y += 44;
    /* Titel */
    ctx.fillStyle = "#ffffff"; ctx.font = titelFont;
    regels.forEach((r, i) => ctx.fillText(r, M - 4, y + titelLH * (i + 1) - Math.round(tPx * 0.15)));
    y += regels.length * titelLH;
    const sub = d.sub ? `${d.naam} · ${d.sub}` : d.naam;
    ctx.fillStyle = "rgba(255,255,255,.75)"; pasIn(ctx, sub, 650, 50, W - 2 * M, 30);
    ctx.fillText(sub, M, y + 52);
    y += 70 + s1 + gap;

    /* Drie cijfers */
    const tb = (W - 2 * M - 2 * 26) / 3, kl = [[k.a, k.b], [k.b, k.c], [k.c, k.a]];
    d.tegels.forEach(([lab, val], i) => {
      const x = M + i * (tb + 26);
      ctx.fillStyle = "rgba(255,255,255,.08)"; rr(ctx, x, y, tb, th, 38); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 2; ctx.stroke();
      const sg = ctx.createLinearGradient(x, 0, x + tb, 0); sg.addColorStop(0, kl[i][0]); sg.addColorStop(1, kl[i][1]);
      ctx.fillStyle = sg; rr(ctx, x + tb * 0.2, y, tb * 0.6, 9, 5); ctx.fill();
      ctx.textAlign = "center"; ctx.fillStyle = "#ffffff";
      pasIn(ctx, val, 900, val.length > 6 ? 74 : 88, tb - 30, 44);
      ctx.fillText(val, x + tb / 2, y + Math.round(th * 0.555));
      ctx.fillStyle = "rgba(255,255,255,.62)"; ctx.font = `700 34px ${F}`; ctx.fillText(lab, x + tb / 2, y + th - 56);
      ctx.textAlign = "left";
    });
    y += th + s2 + gap;

    /* Gevoel */
    ctx.fillStyle = "rgba(255,255,255,.09)"; rr(ctx, M, y, W - 2 * M, 140, 70); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = `76px ${F}`; ctx.fillText(d.mood, M + 34, y + 98);
    pasIn(ctx, d.gevoel, 700, 46, W - 2 * M - 180, 30); ctx.fillText(d.gevoel, M + 144, y + 86);
    y += 140 + s3 + gap;

    /* Voortgang naar het doel */
    ctx.fillStyle = "rgba(255,255,255,.8)"; pasIn(ctx, d.doel, 700, 40, W - 2 * M - 170, 26); ctx.fillText(d.doel, M, y);
    ctx.textAlign = "right"; ctx.fillStyle = "#ffffff"; ctx.font = `900 44px ${F}`; ctx.fillText(`${d.pct}%`, W - M, y); ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,255,255,.12)"; rr(ctx, M, y + 30, W - 2 * M, 30, 15); ctx.fill();
    const pg = ctx.createLinearGradient(M, 0, W - M, 0); pg.addColorStop(0, k.a); pg.addColorStop(0.5, k.b); pg.addColorStop(1, k.c);
    ctx.fillStyle = pg; rr(ctx, M, y + 30, Math.max(30, ((W - 2 * M) * d.pct) / 100), 30, 15); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.66)"; pasIn(ctx, d.aftel, 600, 36, W - 2 * M, 24); ctx.fillText(d.aftel, M, y + 116);

    /* Silhouet onderin */
    if (decBeeld) {
      if (dec.kleur) ctx.drawImage(decBeeld, 0, DECOR_TOP, W, DECOR_H);
      else {
        const o = document.createElement("canvas"); o.width = W; o.height = DECOR_H;
        const oc = o.getContext("2d");
        oc.drawImage(decBeeld, 0, 0, W, DECOR_H); oc.globalCompositeOperation = "source-in";
        const sg = oc.createLinearGradient(0, 0, W, 0); sg.addColorStop(0, k.a); sg.addColorStop(0.55, k.b); sg.addColorStop(1, k.c);
        oc.fillStyle = sg; oc.fillRect(0, 0, W, DECOR_H);
        ctx.globalAlpha = 0.8; ctx.drawImage(o, 0, DECOR_TOP); ctx.globalAlpha = 1;
      }
    }
    /* Voet */
    const vg = ctx.createLinearGradient(0, 0, W, 0); vg.addColorStop(0, k.a); vg.addColorStop(0.5, k.b); vg.addColorStop(1, k.c);
    ctx.fillStyle = k.bg0; ctx.fillRect(0, H - VOET, W, VOET);
    ctx.fillStyle = vg; ctx.fillRect(0, H - VOET, W, 6);
    ctx.fillStyle = "#ffffff"; ctx.font = `800 44px ${F}`; ctx.textAlign = "center";
    ctx.fillText("@bartlopen · Run Coach", W / 2, H - 58);
    ctx.textAlign = "left";
    return cv;
  }

  /* ----- Venster met voorbeeld en deelknop ----------------------------- */
  function sluit(wrap) {
    if (!wrap || wrap.classList.contains("is-weg")) return;
    wrap.classList.add("is-weg");
    document.documentElement.classList.remove("dk-open");
    setTimeout(() => { if (wrap._url) URL.revokeObjectURL(wrap._url); wrap.remove(); }, 260);
  }
  async function open(week, day) {
    const d = kaartData(week, day);
    if (!d) return;
    const oud = byId("dkVenster");
    if (oud) oud.remove();
    const wrap = document.createElement("div");
    wrap.id = "dkVenster";
    wrap.className = "dk-wrap";
    wrap.innerHTML = `
      <div class="dk-backdrop"></div>
      <div class="dk-sheet" role="dialog" aria-modal="true" aria-label="Deel je training">
        <div class="dk-plaat"><span class="dk-laden">Kaart maken…</span></div>
        <p class="dk-tip">Zet 'm in je story en tag <strong>@bartlopen</strong> 📸</p>
        <div class="dk-acties">
          <button type="button" class="btn-ghost dk-sluit">Sluiten</button>
          <button type="button" class="btn-primary dk-deel" disabled>Delen</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    document.documentElement.classList.add("dk-open");
    wrap.querySelector(".dk-backdrop").addEventListener("click", () => sluit(wrap));
    wrap.querySelector(".dk-sluit").addEventListener("click", () => sluit(wrap));
    const opEsc = (ev) => { if (ev.key === "Escape") { sluit(wrap); document.removeEventListener("keydown", opEsc); } };
    document.addEventListener("keydown", opEsc);

    let cv;
    try { cv = await teken(d); } catch (err) { console.error(err); }
    if (!cv) { wrap.querySelector(".dk-laden").textContent = "Dat lukte even niet 😕"; return; }
    const blob = await new Promise((ok) => cv.toBlob(ok, "image/png"));
    if (!blob || !wrap.isConnected) return;
    const url = (wrap._url = URL.createObjectURL(blob));
    const plaat = wrap.querySelector(".dk-plaat");
    plaat.innerHTML = `<img src="${url}" alt="Deelkaart: ${esc(d.titel)}">`;

    const bestand = typeof File === "function" ? new File([blob], d.bestand, { type: "image/png" }) : null;
    const kanDelen = !!(bestand && navigator.canShare && navigator.canShare({ files: [bestand] }));
    const knop = wrap.querySelector(".dk-deel");
    knop.disabled = false;
    if (kanDelen) {
      knop.textContent = "📤 Delen of bewaren";
      knop.addEventListener("click", () => {
        navigator.share({ files: [bestand], title: "Mijn training · bartlopen" }).catch(() => {});
      });
    } else {
      knop.textContent = "⬇️ Bewaar foto";
      knop.addEventListener("click", () => {
        const a = document.createElement("a");
        a.href = url; a.download = d.bestand;
        document.body.appendChild(a); a.click(); a.remove();
      });
      wrap.querySelector(".dk-tip").insertAdjacentHTML("beforeend", "<br><span>Of houd de foto ingedrukt om 'm te bewaren.</span>");
    }
  }

  /* ----- Knoppen in de app --------------------------------------------- */
  const knopHtml = (extra) => `<button type="button" class="dk-knop ${extra || ""}">📸 Deel je training</button>`;
  let laatste = null;

  function verrijkDetail(week, day) {
    laatste = { week, day };
    const e = log[sid(week, day)];
    const acties = document.querySelector("#detailBody .detail-actions");
    if (!acties || !e || !e.done || acties.querySelector(".dk-knop")) return;
    acties.insertAdjacentHTML("beforeend", knopHtml("dk-in-detail"));
    acties.querySelector(".dk-knop").addEventListener("click", () => open(week, day));
  }

  /* Na het gevoel-venster ("Top, dank je!") meteen de deelknop aanbieden */
  new MutationObserver(() => {
    const antw = document.querySelector("#gvVenster .gv-antwoord");
    if (!antw || antw.querySelector(".dk-knop") || !laatste) return;
    const { week, day } = laatste;
    if (!(log[sid(week, day)] || {}).done) return;
    const klaar = antw.querySelector(".gv-klaar");
    const div = document.createElement("div");
    div.innerHTML = knopHtml("dk-in-gevoel");
    const knop = div.firstElementChild;
    knop.addEventListener("click", () => {
      const v = byId("gvVenster");
      if (v) { v.classList.add("is-weg"); document.documentElement.classList.remove("gv-open"); setTimeout(() => v.remove(), 260); }
      open(week, day);
    });
    if (klaar) klaar.before(knop); else antw.appendChild(knop);
  }).observe(document.body, { childList: true, subtree: true });

  const origineelDetail = openDetail;
  openDetail = function (week, day) {
    const r = origineelDetail.apply(this, arguments);
    try { verrijkDetail(week, day); } catch (err) { console.error(err); }
    return r;
  };

  window.bartlopenDeelkaart = { open, kaartData, teken };
})();
