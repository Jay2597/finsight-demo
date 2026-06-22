/* assistant.js — "Ask FinSight" slide-over. Scripted, data-aware, informational. */
(function () {
  "use strict";
  const D = window.D;
  const { inrCompact, pct, ROWS, totals, SCREENER_ROWS } = D;

  const SUGGESTIONS = [
    "Why did my portfolio move today?",
    "Which holding looks weakest?",
    "Where could I deploy idle cash?",
    "How much tax could I save?",
  ];

  function answer(q) {
    const t = q.toLowerCase();

    if (/today|move|change|why/.test(t)) {
      const sorted = ROWS.slice().sort((a, b) => b.dayPnl - a.dayPnl);
      const up = sorted[0], down = sorted[sorted.length - 1];
      return `Today your portfolio moved <b>${(totals.dayPnl >= 0 ? "+" : "") + inrCompact(totals.dayPnl)}</b> (${pct(totals.dayPct)}). The biggest positive contributor was <b>${up.symbol}</b> (${(up.dayPnl >= 0 ? "+" : "") + inrCompact(up.dayPnl)}); the biggest drag was <b>${down.symbol}</b> (${inrCompact(down.dayPnl)}). See <b>Insights → attribution</b> for the full breakdown.`;
    }
    if (/weak|worst|risk|sell|caution|drop/.test(t)) {
      const weak = ROWS.slice().sort((a, b) => D.composite(a.s.scores) - D.composite(b.s.scores))[0];
      return `On the data, <b>${weak.symbol}</b> screens weakest: composite <b>${D.composite(weak.s.scores)}/100</b>, signal <b>${weak.s.signal}</b>. ${weak.s.aiSummary} <i>This is informational analytics, not advice to sell.</i>`;
    }
    if (/cash|deploy|buy|invest|idle|best/.test(t)) {
      const top = SCREENER_ROWS.filter((r) => !r.held).sort((a, b) => b.comp - a.comp).slice(0, 3);
      return `You have <b>${inrCompact(D.AVAILABLE_CASH)}</b> idle. Highest composite scores in your watch universe: ${top.map((r) => `<b>${r.symbol}</b> (${r.comp})`).join(", ")}. Open the <b>Screener</b> to sort by fundamental, technical or growth. <i>Informational only.</i>`;
    }
    if (/tax|harvest|save|gain|ltcg|stcg/.test(t)) {
      const loss = ROWS.filter((r) => r.pnl < 0);
      const total = loss.reduce((a, r) => a + r.pnl, 0);
      return loss.length
        ? `You hold <b>${loss.length}</b> position(s) in loss (${loss.map((r) => r.symbol).join(", ")}), totalling <b>${inrCompact(total)}</b>. Booking these could offset realized gains and reduce taxable gains this FY — see <b>Tax → harvesting</b>. <i>Verify with a tax professional.</i>`
        : `No positions are currently in loss, so there's nothing to harvest right now. Check <b>Tax</b> for your realized STCG/LTCG and estimated liability.`;
    }
    if (/news|sentiment/.test(t)) {
      return `I map every headline to the holdings it affects and score sentiment. <b>INFY</b> currently has the most negative news flow, which is reflected in its softer signal. Open a holding's <b>News &amp; impact</b> tab for the per-stock view.`;
    }
    // default
    return `Your net worth is <b>${inrCompact(totals.netWorth)}</b> across ${ROWS.length} holdings, overall <b>${pct(totals.pnlPct)}</b>. Ask me about today's moves, your weakest holding, where to deploy cash, or tax harvesting. <i>I provide analytics, not investment advice.</i>`;
  }

  function bubble(role, html) {
    const body = document.getElementById("assistant-body");
    const el = document.createElement("div");
    el.className = "as-msg " + role;
    el.innerHTML = html;
    body.appendChild(el);
    body.scrollTop = body.scrollHeight;
    return el;
  }

  function ask(q) {
    if (!q.trim()) return;
    bubble("user", q);
    const thinking = bubble("ai thinking", "<span class='typing'><i></i><i></i><i></i></span>");
    setTimeout(() => { thinking.classList.remove("thinking"); thinking.innerHTML = answer(q); document.getElementById("assistant-body").scrollTop = 1e9; }, 600);
  }

  function open() {
    document.getElementById("assistant").classList.remove("hidden");
    document.getElementById("assistant-overlay").classList.remove("hidden");
    if (!document.getElementById("assistant-body").dataset.greeted) {
      bubble("ai", "Hi — I'm FinSight. Ask me anything about your portfolio. I summarise data and signals; I don't give buy/sell advice.");
      document.getElementById("assistant-body").dataset.greeted = "1";
    }
  }
  function close() {
    document.getElementById("assistant").classList.add("hidden");
    document.getElementById("assistant-overlay").classList.add("hidden");
  }

  function wire() {
    document.getElementById("assistant-suggest").innerHTML = SUGGESTIONS.map((s) => `<button class="as-chip">${s}</button>`).join("");
    document.querySelectorAll(".as-chip").forEach((c) => c.addEventListener("click", () => ask(c.textContent)));
    document.getElementById("open-assistant").addEventListener("click", open);
    document.getElementById("assistant-close").addEventListener("click", close);
    document.getElementById("assistant-overlay").addEventListener("click", close);
    document.getElementById("assistant-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("assistant-text");
      ask(input.value);
      input.value = "";
    });
  }

  D.afterBoot.push(wire);
})();
