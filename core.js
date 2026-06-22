/* ============================================================================
 * core.js — FinSight shared runtime (window.D)
 * Exposes formatters, derived portfolio data, view registry/switching, the
 * upgrade modal, and boot. Feature modules register renderers into D.views.
 * ========================================================================== */
window.D = (function () {
  "use strict";
  const { STOCKS, HOLDINGS, WATCHLIST, AVAILABLE_CASH, ltpOf, prevCloseOf } = DATA;

  // --- Formatters -----------------------------------------------------------
  const inr = (n, dp = 2) =>
    "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: dp, maximumFractionDigits: dp });
  const inrCompact = (n) => {
    const a = Math.abs(n), sign = n < 0 ? "-" : "";
    if (a >= 1e7) return sign + "₹" + (a / 1e7).toFixed(2) + " Cr";
    if (a >= 1e5) return sign + "₹" + (a / 1e5).toFixed(2) + " L";
    return sign + "₹" + a.toLocaleString("en-IN", { maximumFractionDigits: 0 });
  };
  const pct = (n) => (n >= 0 ? "+" : "") + n.toFixed(2) + "%";
  const cls = (n) => (n >= 0 ? "up" : "down");
  const signalClass = (s) => (s === "Strong" ? "strong" : s === "Caution" ? "caution" : "stable");
  const scoreColor = (v) => (v >= 67 ? "var(--up)" : v >= 50 ? "var(--blue)" : "var(--amber)");
  const composite = (sc) => Math.round((sc.fundamental + sc.technical + sc.sentiment) / 3);

  // --- Derived portfolio rows + totals --------------------------------------
  const ROWS = HOLDINGS.map((h) => {
    const s = STOCKS[h.symbol];
    const ltp = ltpOf(h.symbol), prev = prevCloseOf(h.symbol);
    const invested = h.qty * h.avgPrice, current = h.qty * ltp, pnl = current - invested;
    return {
      ...h, s, ltp, prev, dayChgPct: ((ltp - prev) / prev) * 100,
      invested, current, pnl, pnlPct: (pnl / invested) * 100, dayPnl: h.qty * (ltp - prev),
    };
  });
  const totals = ROWS.reduce((a, r) => {
    a.invested += r.invested; a.current += r.current; a.dayPnl += r.dayPnl; return a;
  }, { invested: 0, current: 0, dayPnl: 0 });
  totals.pnl = totals.current - totals.invested;
  totals.pnlPct = (totals.pnl / totals.invested) * 100;
  totals.dayPct = (totals.dayPnl / (totals.current - totals.dayPnl)) * 100;
  totals.netWorth = totals.current + AVAILABLE_CASH;

  // Combined screener universe (held + watchlist).
  const SCREENER_ROWS = [
    ...ROWS.map((r) => ({
      symbol: r.symbol, name: r.s.name, sector: r.s.sector, cap: r.s.cap, price: r.ltp,
      dayChg: r.dayChgPct, marketCap: r.s.fundamentals.marketCap, pe: r.s.fundamentals.pe,
      roe: r.s.fundamentals.roe, revGr: r.s.fundamentals.revenueGrowthYoY,
      f: r.s.scores.fundamental, t: r.s.scores.technical, s: r.s.scores.sentiment,
      comp: composite(r.s.scores), signal: r.s.signal, held: true,
    })),
    ...WATCHLIST.map((w) => ({
      symbol: w.symbol, name: w.name, sector: w.sector, cap: w.cap, price: w.price,
      dayChg: w.dayChg, marketCap: w.marketCap, pe: w.pe, roe: w.roe, revGr: w.revGrowthYoY,
      f: w.scores.fundamental, t: w.scores.technical, s: w.scores.sentiment,
      comp: composite(w.scores), signal: w.signal, held: false,
    })),
  ];

  // --- View registry --------------------------------------------------------
  const views = {};       // name -> render fn
  const rendered = {};    // name -> bool
  const TITLES = {
    overview: "command center · health score",
    portfolio: "portfolio intelligence", charts: "advanced charts · technical analysis",
    screener: "screener · idle-cash analytics",
    news: "news · headlines & impact", calendar: "calendar · earnings & actions",
    insights: "insights · attribution & risk", rebalance: "rebalance · drift & exit planner",
    tax: "tax · gains & harvesting",
    alerts: "alerts · price, news & signals", pricing: "plans & pricing",
  };

  function register(name, fn) { views[name] = fn; }

  function switchView(name) {
    Object.keys(TITLES).forEach((v) => {
      const el = document.getElementById("view-" + v);
      if (el) el.classList.toggle("hidden", v !== name);
    });
    const vt = document.getElementById("view-title");
    if (vt) vt.textContent = TITLES[name] || name;
    document.querySelectorAll(".pill[data-view], .more-item[data-view]").forEach((b) => b.classList.toggle("is-active", b.dataset.view === name));
    const moreBtn = document.getElementById("more-btn");
    if (moreBtn) moreBtn.classList.toggle("is-active", !!document.querySelector('.more-item[data-view="' + name + '"]'));
    const mm = document.getElementById("more-menu");
    if (mm) mm.classList.add("hidden");
    if (views[name] && !rendered[name]) { views[name](); rendered[name] = true; }
    if (name === "portfolio" && D.chart) D.chart.timeScale().fitContent();
  }

  // --- Upgrade modal (shared; body filled by pricing.js) --------------------
  function openUpgrade() {
    if (D.fillUpgradeModal) D.fillUpgradeModal();
    const o = document.getElementById("upgrade-overlay");
    o.classList.remove("hidden");
  }
  function closeUpgrade() { document.getElementById("upgrade-overlay").classList.add("hidden"); }

  // --- Ticker tape ----------------------------------------------------------
  function renderTape() {
    const items = ROWS.map(
      (r) => `<span class="tape-item"><b>${r.symbol}</b> ${inr(r.ltp)} <span class="${cls(r.dayChgPct)}">${pct(r.dayChgPct)}</span></span>`
    ).join("");
    document.getElementById("ticker-tape").innerHTML = items + items;
  }

  // --- Top bar: account menu, upgrade, clock --------------------------------
  function wireTopbar() {
    try {
      const auth = JSON.parse(localStorage.getItem("finsight_auth") || "{}");
      if (auth.email) {
        document.getElementById("am-email").textContent = auth.email;
        document.getElementById("avatar-btn").textContent = (auth.email[0] || "D").toUpperCase();
      }
      if (auth.method && auth.method.startsWith("broker:"))
        document.getElementById("am-broker").textContent = auth.method.split(":")[1] + " · demo";
    } catch (e) {}

    const menu = document.getElementById("account-menu");
    document.getElementById("avatar-btn").addEventListener("click", (e) => { e.stopPropagation(); menu.classList.toggle("hidden"); });
    document.addEventListener("click", () => menu.classList.add("hidden"));
    menu.addEventListener("click", (e) => e.stopPropagation());

    document.getElementById("am-signout").addEventListener("click", () => {
      try { localStorage.removeItem("finsight_auth"); } catch (e) {}
      location.replace("login.html");
    });
    document.getElementById("topbar-upgrade").addEventListener("click", () => switchView("pricing"));
    document.getElementById("am-upgrade").addEventListener("click", () => { menu.classList.add("hidden"); switchView("pricing"); });
  }

  function wireNav() {
    document.querySelectorAll(".pill[data-view], .more-item[data-view]").forEach((b) =>
      b.addEventListener("click", () => switchView(b.dataset.view))
    );
    const moreBtn = document.getElementById("more-btn"), mm = document.getElementById("more-menu");
    if (moreBtn && mm) {
      moreBtn.addEventListener("click", (e) => { e.stopPropagation(); mm.classList.toggle("hidden"); });
      document.addEventListener("click", () => mm.classList.add("hidden"));
      mm.addEventListener("click", (e) => e.stopPropagation());
    }
    const bell = document.getElementById("bell");
    if (bell) bell.addEventListener("click", () => switchView("alerts"));
  }

  function wireTheme() {
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("finsight_theme", next); } catch (e) {}
      if (D.onThemeChange) D.onThemeChange();
    });
  }

  function wireModal() {
    document.getElementById("upgrade-close").addEventListener("click", closeUpgrade);
    document.getElementById("upgrade-overlay").addEventListener("click", (e) => {
      if (e.target.id === "upgrade-overlay") closeUpgrade();
    });
  }

  function tickClock() {
    // IST time + NSE/BSE open status (Mon–Fri 09:15–15:30 IST).
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t)?.value || "";
    const hh = get("hour"), mm = get("minute");
    const clk = document.getElementById("clk-ist");
    if (clk) clk.textContent = `${hh}:${mm}:${get("second")}`;
    const mins = parseInt(hh, 10) * 60 + parseInt(mm, 10);
    const weekday = get("weekday");
    const isWeekday = !["Sat", "Sun"].includes(weekday);
    const open = isWeekday && mins >= 555 && mins <= 930; // 9:15–15:30
    const status = document.getElementById("mkt-status"), state = document.getElementById("mkt-state"), dot = document.getElementById("mkt-dot");
    if (state) state.textContent = open ? "Markets Open" : "Markets Closed";
    if (status) status.classList.toggle("closed", !open);
    if (dot) dot.classList.toggle("dot-live", open);
  }

  // Animated count-up for hero numbers (easeOutCubic). Respects reduced-motion.
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function countUp(el, to, fmt, dur) {
    if (!el) return;
    if (reduceMotion) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    (function tick(now) {
      const p = Math.min(1, (now - t0) / (dur || 950));
      el.textContent = fmt(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    })(performance.now());
  }

  function boot() {
    renderTape();
    wireTopbar();
    wireNav();
    wireTheme();
    wireModal();
    tickClock();
    setInterval(tickClock, 1000);
    if (D.afterBoot) D.afterBoot.forEach((fn) => fn());
    switchView("overview");
  }

  const api = {
    DATA, STOCKS, HOLDINGS, WATCHLIST, AVAILABLE_CASH,
    inr, inrCompact, pct, cls, signalClass, scoreColor, composite,
    ROWS, totals, SCREENER_ROWS,
    views, register, switchView, openUpgrade, closeUpgrade, countUp,
    state: { plan: "Free" },
    afterBoot: [],
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  return api;
})();
