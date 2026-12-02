/* ================================================================== *
 *  Weekrapport · bartlopen Run Coach
 *  Elke week een overzicht zoals Coopah dat geeft: trainingen, volume,
 *  gevoel, hoogtepunten en de focus voor volgende week. Altijd positief
 *  (geen schuldgevoel zoals bij Strava's weekoverzicht), op echte
 *  schemaweken van maandag t/m zondag. Met één tik naar de coach via
 *  WhatsApp. Hetzelfde bestand in elke app; kleuren uit de app zelf.
 * ================================================================== */
(() => {
  if (typeof PLAN === "undefined" || typeof renderAll !== "function" || typeof currentWeek !== "function") return;

  const GEVOEL = [null, "😣", "😕", "🙂", "😊", "🤩"];
  const GEVOEL_WOORD = [null, "slecht", "matig", "oké", "goed", "top"];
  const OUD_GEVOEL = { 1: 2, 2: 3, 3: 5, 4: 7, 5: 9 };
  const FALLBACK = { herstel: [1, 2], duur: [3, 4], lang: [3, 4], opbouw: [3, 4], doel: [5, 6], tempo: [6, 7], interval: [7, 8], tienkm: [5, 7] };
  const kleur = (r) => (r <= 2 ? "#6fe3c1" : r <= 4 ? "#a6e36f" : r <= 6 ? "#ffd84d" : r <= 8 ? "#ff9a4d" : "#ff5a6e");
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const kies = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const byId = (x) => document.getElementById(x);
  const isMin = typeof UNIT !== "undefined" && UNIT === "min";

  /* ----- Rekenwerk -------------------------------------------------- */
  const wie = () => (typeof wieBenIk === "function" ? wieBenIk() : "");
  const isSlot = (d) => /^d\d+$/.test(d);
  const slotKort = (s) => (isSlot(s.day) ? `T${s.day.slice(1)}` : s.dayLabel.slice(0, 2).toLowerCase());
  const rpeVan = (e) => (e && (e.rpe || OUD_GEVOEL[parseInt(e.feel, 10)])) || 0;
  const pijnDelen = (e) => (e && Array.isArray(e.pijn) ? e.pijn.filter((p) => p !== "Nergens") : []);
  function gepland(w, s) {
    const z = zoneByKey[s.zone];
    const m = /RPE\s*(\d+)(?:\s*[-–]\s*(\d+))?/i.exec((z && z.info) || "");
    return m ? [+m[1], +(m[2] || m[1])] : FALLBACK[s.zone] || [3, 5];
  }
  const isWedstrijd = (w, s) => !!((w.race || w.tuneup) && !w.finish && s.day === w.sessions[w.sessions.length - 1].day);
  function volume(s, e) {
    if (isMin) {
      const t = e && e.time ? Math.round((parseTime(e.time) || 0) / 60) : 0;
      return t > 0 ? t : +s[UNIT] || 0;
    }
    const d = parseFloat(String((e && e.distance) || "").replace(",", "."));
    return d > 0 ? d : +s[UNIT] || 0;
  }
  function fmtVol(v) {
    if (isMin) {
      const m = Math.round(v);
      return m >= 60 ? `${Math.floor(m / 60)}u${m % 60 ? ` ${m % 60}m` : ""}` : `${m} min`;
    }
    return `${String(Math.round(v * 10) / 10).replace(".", ",")} km`;
  }
  /* "50 min rustig (50 min)" voorkomen: alleen het volume erbij als het niet al in de titel staat. */
  function metVol(s) {
    const v = +s[UNIT] || 0;
    const dubbel = !v || new RegExp(`(^|[^\\d,.])${String(v).replace(".", "[.,]")}([^\\d,.]|$)`).test(String(s.title));
    return dubbel ? esc(s.title) : `${esc(s.title)} (${fmtVol(v)})`;
  }
  function fmtDuur(sec) {
    const m = Math.round(sec / 60);
    return m >= 60 ? `${Math.floor(m / 60)}u ${String(m % 60).padStart(2, "0")}m` : `${m} min`;
  }
  const getal = (x) => String(Math.round(x * 10) / 10).replace(".", ",");
  const dagIndex = () => Math.floor((Date.now() - schedStartMs()) / 864e5);
  const ruweWeek = () => Math.floor(dagIndex() / 7) + 1;
  const eersteWeek = () => {
    const w = PLAN.find((x) => !(typeof voorInstap === "function" && voorInstap(x.week)));
    return w ? w.week : PLAN[0].week;
  };
  const laatsteWeek = () => PLAN[PLAN.length - 1].week;

  function weekData(week) {
    const w = PLAN.find((x) => x.week === week);
    if (!w) return null;
    const rij = w.sessions.map((s) => ({ s, e: log[sid(w.week, s.day)] || {} }));
    const gedaan = rij.filter((x) => x.e.done);
    const r = {
      w, rij, gedaan,
      n: gedaan.length, t: rij.length,
      gepland: rij.reduce((a, x) => a + (+x.s[UNIT] || 0), 0),
      gelopen: gedaan.reduce((a, x) => a + volume(x.s, x.e), 0),
      afgelopen: week < ruweWeek(),
    };
    r.lopend = !r.afgelopen;
    const rpes = gedaan.map((x) => rpeVan(x.e)).filter(Boolean);
    r.rpe = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : 0;
    const moods = gedaan.map((x) => x.e.mood).filter(Boolean);
    r.mood = moods.length ? Math.round(moods.reduce((a, b) => a + b, 0) / moods.length) : 0;
    r.zwaarder = gedaan.filter((x) => { const v = rpeVan(x.e); return v && !isWedstrijd(w, x.s) && v >= gepland(w, x.s)[1] + 2; }).length;
    const telling = {};
    gedaan.forEach((x) => pijnDelen(x.e).forEach((p) => { telling[p] = (telling[p] || 0) + 1; }));
    r.pijn = Object.keys(telling).sort((a, b) => telling[b] - telling[a]);
    /* Laatste check zegt "Nergens"? Dan is de last voorbij: niet meer als aandachtspunt. */
    const laatsteCheck = gedaan.filter((x) => Array.isArray(x.e.pijn) && x.e.pijn.length).pop();
    r.pijnOver = !!(laatsteCheck && laatsteCheck.e.pijn.includes("Nergens"));
    r.notities = gedaan.filter((x) => x.e.note).map((x) => ({ s: x.s, note: x.e.note }));
    const tijd = gedaan.map((x) => (x.e.time ? parseTime(x.e.time) || 0 : 0));
    r.tijd = tijd.reduce((a, b) => a + b, 0);
    r.langste = gedaan.slice().sort((a, b) => volume(b.s, b.e) - volume(a.s, a.e))[0] || null;
    const tempos = isMin ? [] : gedaan.map((x) => paceSeconds(x.e.distance, x.e.time)).filter((p) => p && isFinite(p) && p > 120);
    r.snelst = tempos.length ? Math.min(...tempos) : 0;
    r.race = gedaan.find((x) => isWedstrijd(w, x.s)) || null;
    return r;
  }

  function kop(d) {
    const { w, n, t } = d;
    const rust = w.recovery || w.taper;
    if (d.race) return ["🏅", w.raceLabel ? w.raceLabel.replace(/^\S+\s*/, "") : "Wedstrijd gelopen!", "Wat een prestatie. Geniet ervan, en gun je lijf de rust."];
    if (d.lopend) {
      if (n === t) return ["🔥", "Deze week al compleet!", "Alles gedaan. Geniet van je rust tot maandag."];
      if (!n) return ["⏳", "Je week loopt nog", `${t} ${t === 1 ? "training" : "trainingen"} op het programma. Je hebt alle tijd.`];
      return ["⏳", "Je week loopt nog", `${n} van ${t} gedaan, nog ${t - n} te gaan. Lekker bezig!`];
    }
    if (n === t) return ["🔥", "Week compleet!", rust ? "Rustweek netjes afgemaakt. Zo word je sterker." : "Alle trainingen gedaan. Zo bouw je het op."];
    if (n >= t / 2) return ["💪", "Lekker bezig", `${n} van ${t} gedaan. Mooi meegenomen.`];
    if (n > 0) return ["👍", "Toch gelopen", "Niet alles lukte, en dat is oké. Elke training telt."];
    return ["🌱", "Nieuwe week, nieuwe kans", "Het leven gebeurt. Pak de draad gewoon weer op."];
  }

  function focus(d) {
    const regels = [];
    if (d.lopend) {
      const nog = d.rij.filter((x) => !x.e.done);
      if (nog.length) regels.push(`Nog te gaan: ${nog.map((x) => metVol(x.s)).join(", ")}.`);
    } else {
      const nw = PLAN.find((x) => x.week === d.w.week + 1);
      if (!nw) regels.push("Dit was de laatste week van je schema. Wat een reis! 🏅");
      else if (nw.race || nw.tuneup) regels.push(`Volgende week: ${esc(nw.raceLabel || "je wedstrijd")}! Hou de dagen ervoor rustig en slaap goed.`);
      else if (nw.recovery) regels.push("Volgende week is een rustweek: minder lopen, en dat is precies goed.");
      else {
        const sleutel = nw.sessions.slice().sort((a, b) => (+b[UNIT] || 0) - (+a[UNIT] || 0))[0];
        if (sleutel) regels.push(`Sleuteltraining volgende week: ${metVol(sleutel)}.`);
      }
    }
    if (d.pijn.length && !d.pijnOver) regels.push(`Hou je ${esc(d.pijn[0].toLowerCase())} in de gaten. Zakt het niet? Laat het me weten.`);
    if (d.zwaarder >= 2 && !d.race) regels.push("Het voelde zwaar. Begin de komende trainingen extra rustig en slaap goed.");
    if (!d.lopend && d.n < d.t && d.n > 0) regels.push("Gemiste training niet inhalen. Gewoon verder met het schema.");
    if (!d.lopend && d.n === d.t && (!d.pijn.length || d.pijnOver) && d.zwaarder < 2) regels.push(kies(["Precies zo doorgaan!", "Hou dit ritme vast, het werkt.", "Zo doe je dat. Volgende week weer!"]));
    return regels.slice(0, 3);
  }

  function bericht(d) {
    const naam = wie() || (typeof RUNNER !== "undefined" ? RUNNER : "");
    const regels = [
      `Hoi Bart! ${d.lopend ? "Tussenstand van" : "Mijn weekrapport van"} week ${d.w.week} (${weekDateLabel(d.w)}):`,
      "",
      `✅ Trainingen: ${d.n} van ${d.t}`,
      `🏃 ${isMin ? "Gelopen" : "Gelopen"}: ${fmtVol(d.gelopen)} (gepland ${fmtVol(d.gepland)})`,
    ];
    if (d.tijd && !isMin) regels.push(`⏱️ Op de benen: ${fmtDuur(d.tijd)}`);
    if (d.rpe || d.mood) regels.push(`💬 Gevoel: ${d.rpe ? `${d.n > 1 ? "gem. " : ""}zwaarte ${getal(d.rpe)}/10` : ""}${d.rpe && d.mood ? ", " : ""}${d.mood ? `${GEVOEL[d.mood]} ${GEVOEL_WOORD[d.mood]}` : ""}`);
    if (d.pijn.length) regels.push(`🩹 Last van: ${d.pijn.join(", ").toLowerCase()}`);
    d.notities.slice(0, 3).forEach((x) => regels.push(`📝 ${x.s.title}: "${x.note}"`));
    if (naam) regels.push("", `Groetjes, ${naam}`);
    return regels.join("\n");
  }

  /* Derde tegel: groei t.o.v. vorige week, anders iets wat ertoe doet. */
  function derdeTegel(d, verschil) {
    /* Alleen groei laten zien: minder dan vorige week is geen nieuws om je slecht over te voelen. */
    if (verschil !== null && verschil > 0) return `<strong class="wr-op">↑ ${verschil}%</strong><span>meer dan vorige week</span>`;
    if (d.lopend) {
      const nog = 6 - (((dagIndex() % 7) + 7) % 7);
      return nog ? `<strong>${nog} ${nog === 1 ? "dag" : "dagen"}</strong><span>tot zondag</span>` : `<strong>Vandaag</strong><span>laatste dag</span>`;
    }
    if (d.tijd && !isMin) return `<strong>${fmtDuur(d.tijd)}</strong><span>op de benen</span>`;
    return `<strong>${d.n}</strong><span>${d.n === 1 ? "training" : "trainingen"}</span>`;
  }

  /* ----- Tekenen ---------------------------------------------------- */
  let toonWeek = null, toonVoor = null;
  function standaardWeek() {
    const rw = ruweWeek();
    if (rw > laatsteWeek()) return laatsteWeek();
    const zondag = ((dagIndex() % 7) + 7) % 7 === 6;
    let w = Math.max(eersteWeek(), Math.min(laatsteWeek(), zondag ? rw : rw - 1));
    /* Vorige week niets afgevinkt, deze week wel? Dan liever de lopende week dan een leeg rapport. */
    if (w < rw && rw <= laatsteWeek()) {
      const vorige = weekData(w), nu = weekData(rw);
      if (vorige && nu && !vorige.n && nu.n) w = rw;
    }
    return w;
  }
  function render() {
    const vanaf = byId("consistencyStrip") || document.querySelector(".stats-grid");
    if (!vanaf) return;
    let sec = byId("wrKaart");
    if (Date.now() < schedStartMs()) { if (sec) sec.remove(); document.body.classList.remove("wr-nieuw"); return; }
    if (!sec) {
      sec = document.createElement("section");
      sec.id = "wrKaart";
      sec.className = "panel wr-kaart";
      sec.addEventListener("click", (ev) => {
        const pijl = ev.target.closest("[data-wr-naar]");
        if (pijl && !pijl.disabled) { toonWeek = +pijl.dataset.wrNaar; render(); return; }
        const ses = ev.target.closest(".wr-ses");
        if (ses && typeof openDetail === "function") openDetail(+ses.dataset.week, ses.dataset.day);
      });
    }
    if (sec.previousElementSibling !== vanaf) vanaf.parentNode.insertBefore(sec, vanaf.nextSibling);
    /* Andere loper gekozen (Rotterdam)? Dan weer bij de standaardweek beginnen. */
    if (toonVoor !== wie()) { toonWeek = null; toonVoor = wie(); }
    const min = eersteWeek(), max = Math.min(laatsteWeek(), Math.max(min, ruweWeek()));
    const week = Math.max(min, Math.min(max, toonWeek ?? standaardWeek()));
    const d = weekData(week);
    if (!d) { sec.remove(); return; }
    /* Nog nooit iets afgevinkt? Dan geen "0 van 3", maar uitleg hoe het werkt. */
    const nieuw = !Object.values(log).some((e) => e && e.done);
    document.body.classList.toggle("wr-nieuw", nieuw);
    if (nieuw) {
      const R0 = 22, C0 = 2 * Math.PI * R0;
      sec.classList.add("is-intro");
      sec.innerHTML = `
        <span class="wr-kicker">Weekrapport</span>
        <div class="wr-intro">
          <div class="wr-intro-ring" aria-hidden="true">
            <svg viewBox="0 0 56 56"><circle class="wr-ring-bg" cx="28" cy="28" r="${R0}"/><circle class="wr-ring-fg" cx="28" cy="28" r="${R0}" style="stroke-dasharray:${C0};stroke-dashoffset:${C0 / 3}"/></svg>
            <span>✓</span>
          </div>
          <div>
            <h3>Elke week jouw rapport</h3>
            <p>Vink je trainingen af en vertel in drie tikjes hoe het ging. Dan staat hier elke zondag je weekoverzicht klaar${wie() === "Bart" ? "" : ", en stuur je het met één tik naar Bart"}.</p>
          </div>
        </div>`;
      return;
    }
    sec.classList.remove("is-intro");
    const vorige = week > min ? weekData(week - 1) : null;
    const [emo, titel, sub] = kop(d);
    const pct = d.t ? d.n / d.t : 0, R = 34, C = 2 * Math.PI * R;
    const verschil = vorige && vorige.gelopen > 0 && !d.lopend ? Math.round(((d.gelopen - vorige.gelopen) / vorige.gelopen) * 100) : null;
    const hoog = [];
    if (d.langste && d.n > 1) hoog.push(`⭐ Langste: <b>${fmtVol(volume(d.langste.s, d.langste.e))}</b>`);
    if (d.snelst) hoog.push(`⚡ Snelste tempo: <b>${fmtPace(d.snelst)}</b>`);
    const tegel3 = derdeTegel(d, verschil);
    if (d.tijd && !isMin && !tegel3.includes("op de benen")) hoog.push(`⏱️ Op de benen: <b>${fmtDuur(d.tijd)}</b>`);
    const foto = (typeof CONFIG !== "undefined" && CONFIG.coachPhoto) || "coach.jpg";
    const init = typeof COACH_INITIAL !== "undefined" ? COACH_INITIAL : "B";
    const regels = focus(d);
    sec.innerHTML = `
      <div class="wr-top">
        <div class="wr-titel">
          <span class="wr-kicker">Weekrapport${d.lopend ? ` <i class="wr-live">loopt nog</i>` : ""}</span>
          <h3>Week ${week} <small>${esc(weekDateLabel(d.w))}</small></h3>
        </div>
        <div class="wr-nav">
          <button type="button" class="wr-pijl" data-wr-naar="${week - 1}" ${week <= min ? "disabled" : ""} aria-label="Vorige week">‹</button>
          <button type="button" class="wr-pijl" data-wr-naar="${week + 1}" ${week >= max ? "disabled" : ""} aria-label="Volgende week">›</button>
        </div>
      </div>
      <div class="wr-held">
        <div class="wr-ring" aria-hidden="true">
          <svg viewBox="0 0 80 80"><circle class="wr-ring-bg" cx="40" cy="40" r="${R}"/><circle class="wr-ring-fg" cx="40" cy="40" r="${R}" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - pct)}"/></svg>
          <span><b>${d.n}/${d.t}</b><small>gedaan</small></span>
        </div>
        <div class="wr-oordeel">
          <strong>${emo} ${esc(titel)}</strong>
          <p>${esc(sub)}</p>
        </div>
      </div>
      <div class="wr-sessies">
        ${d.rij.map(({ s, e }) => {
          const st = e.done ? "is-gedaan" : d.afgelopen ? "is-gemist" : "is-open";
          return `<button type="button" class="wr-ses ${st}" data-week="${week}" data-day="${s.day}" style="--zc:var(--z-${s.zone}, var(--volt))">
            <i>${e.done ? "✓" : d.afgelopen ? "–" : ""}</i><span>${esc(slotKort(s))} · ${esc(s.title)}</span></button>`;
        }).join("")}
      </div>
      <div class="wr-tegels">
        <div><strong>${fmtVol(d.gelopen)}</strong><span>van ${fmtVol(d.gepland)}</span></div>
        <div><strong style="${d.rpe ? `color:${kleur(Math.round(d.rpe))}` : ""}">${d.rpe ? getal(d.rpe) : d.mood ? GEVOEL[d.mood] : "–"}</strong><span>${d.rpe ? `zwaarte${d.mood ? ` · ${GEVOEL[d.mood]}` : ""}` : "gevoel"}</span></div>
        <div>${tegel3}</div>
      </div>
      ${hoog.length ? `<p class="wr-hoog">${hoog.join("<span>·</span>")}</p>` : ""}
      ${regels.length ? `<div class="wr-coach">
        <div class="coach-ava wr-ava"><img src="${esc(foto)}" alt="" onerror="this.style.display='none'"><span>${esc(init)}</span></div>
        <div><strong>${d.lopend ? "Deze week" : week < laatsteWeek() ? `Focus voor week ${week + 1}` : "Tot slot"}</strong>
          <ul>${regels.map((r) => `<li>${r}</li>`).join("")}</ul></div>
      </div>` : ""}
      ${wie() === "Bart" || !d.n ? "" : `<a class="wr-wa" href="https://wa.me/?text=${encodeURIComponent(bericht(d))}" target="_blank" rel="noopener">💬 Stuur ${d.lopend ? "tussenstand" : "weekrapport"} naar Bart</a>`}`;
  }

  const origineelAlles = renderAll;
  renderAll = function () { const r = origineelAlles.apply(this, arguments); try { render(); } catch (err) { console.error(err); } return r; };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { try { render(); } catch (err) { console.error(err); } });
  else { try { render(); } catch (err) { console.error(err); } }
})();
