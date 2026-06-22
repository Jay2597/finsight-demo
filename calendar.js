/* calendar.js — Earnings & corporate-actions calendar for your holdings. */
(function () {
  "use strict";
  const D = window.D;
  const { inrCompact, inr, ROWS, DATA } = D;
  const TODAY = new Date(2026, 5, 21);
  const daysUntil = (d) => Math.round((new Date(d) - TODAY) / 86400000);
  const qtyOf = (sym) => { const r = ROWS.find((x) => x.symbol === sym); return r ? r.qty : 0; };

  const TYPE_META = {
    Results: { c: "var(--purple)", bg: "var(--purple-soft)" },
    Dividend: { c: "var(--up)", bg: "var(--up-soft)" },
    AGM: { c: "var(--blue)", bg: "rgba(96,165,250,0.12)" },
  };

  let typeFilter = "All";

  function fmtDate(d) {
    return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }

  // Upcoming dividend income forecast: parse "₹NN" from dividend details × qty held.
  function dividendForecast() {
    let total = 0; const lines = [];
    DATA.EVENTS.filter((e) => e.type === "Dividend" && daysUntil(e.date) >= 0).forEach((e) => {
      const m = e.detail.match(/₹([\d.]+)/);
      if (!m) return;
      const amt = parseFloat(m[1]) * qtyOf(e.symbol);
      total += amt;
      lines.push({ sym: e.symbol, perShare: m[1], amt });
    });
    return { total, lines };
  }

  function eventRow(e) {
    const d = daysUntil(e.date);
    const when = d === 0 ? "Today" : d > 0 ? `in ${d}d` : `${-d}d ago`;
    const meta = TYPE_META[e.type] || { c: "var(--text-mute)", bg: "var(--surface-3)" };
    return `<div class="cal-row" data-sym="${e.symbol}" role="button" tabindex="0">
      <div class="cal-date"><span class="cd-day">${new Date(e.date).getDate()}</span><span class="cd-mon">${new Date(e.date).toLocaleDateString("en-IN", { month: "short" })}</span></div>
      <div class="cal-main"><div class="cal-top"><span class="cal-sym">${e.symbol}</span><span class="cal-type" style="color:${meta.c};background:${meta.bg}">${e.type}</span></div><div class="cal-detail">${e.detail}</div></div>
      <div class="cal-when">${when}</div>
    </div>`;
  }

  function group(label, list) {
    if (!list.length) return "";
    return `<div class="cal-group"><div class="cal-glabel">${label} <span>${list.length}</span></div>${list.map(eventRow).join("")}</div>`;
  }

  function render() {
    const events = DATA.EVENTS
      .filter((e) => typeFilter === "All" || e.type === typeFilter)
      .filter((e) => daysUntil(e.date) >= -3)
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    const thisWeek = events.filter((e) => daysUntil(e.date) <= 7);
    const thisMonth = events.filter((e) => { const d = daysUntil(e.date); return d > 7 && d <= 31; });
    const later = events.filter((e) => daysUntil(e.date) > 31);

    const fc = dividendForecast();
    const nextResult = DATA.EVENTS.filter((e) => e.type === "Results" && daysUntil(e.date) >= 0).sort((a, b) => new Date(a.date) - new Date(b.date))[0];

    const chips = ["All", "Results", "Dividend", "AGM"].map((o) => `<button class="fbtn ${o === typeFilter ? "is-active" : ""}" data-t="${o}">${o}</button>`).join("");

    const stat = (k, v, sub, color) => `<div class="tax-stat"><div class="tk">${k}</div><div class="tv" ${color ? `style="color:${color}"` : ""}>${v}</div><div class="tsub">${sub}</div></div>`;

    document.getElementById("calendar-page").innerHTML = `
      <div class="news-pulse">
        ${stat("Upcoming dividend income", inrCompact(fc.total), `${fc.lines.length} ex-dates ahead · on your qty`, "var(--up)")}
        ${stat("Next earnings", nextResult ? nextResult.symbol : "—", nextResult ? `${fmtDate(nextResult.date)} · in ${daysUntil(nextResult.date)}d` : "none scheduled", "var(--purple)")}
        ${stat("Events this week", thisWeek.length, "results, dividends & AGMs", "var(--gold)")}
        ${stat("Tracked", events.length, "across your holdings")}
      </div>
      <div class="news-shell">
        <div class="news-bar"><h3 class="blk-title">Corporate-actions calendar · your holdings</h3><div class="fgroup">${chips}</div></div>
        ${group("This week", thisWeek)}${group("This month", thisMonth)}${group("Later", later)}
        ${events.length ? "" : '<div class="empty-mini">No events match this filter.</div>'}
      </div>
      <p class="blk-note">Only events for stocks you hold are shown. Dividend income is an estimate on your current quantity (ex-date basis). Click any row to open that stock.</p>`;

    document.querySelectorAll("#calendar-page [data-t]").forEach((b) => b.addEventListener("click", () => { typeFilter = b.dataset.t; render(); }));
    document.querySelectorAll("#calendar-page .cal-row").forEach((el) => {
      const go = () => D.gotoStock(el.dataset.sym);
      el.addEventListener("click", go);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
  }

  D.register("calendar", render);
})();
