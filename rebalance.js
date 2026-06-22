/* rebalance.js — Rebalancing assistant + tax-optimized exit planner. */
(function () {
  "use strict";
  const D = window.D;
  const { inr, inrCompact, cls, ROWS, totals, DATA } = D;
  const LTCG_RATE = 0.125, STCG_RATE = 0.20, LTCG_EXEMPT = 125000;

  let raiseTarget = 200000;

  // --- Rebalancing rows -----------------------------------------------------
  function rebalRows() {
    const tot = totals.current;
    return ROWS.map((r) => {
      const cur = (r.current / tot) * 100;
      const tgt = DATA.TARGET_ALLOCATION[r.symbol] || 0;
      const targetVal = (tgt / 100) * tot;
      const trade = targetVal - r.current; // +buy / -sell
      return { sym: r.symbol, cur, tgt, drift: cur - tgt, trade };
    });
  }

  // --- Tax-smart exit plan: raise `target` for least tax --------------------
  function planExit(target) {
    const cands = ROWS.map((r) => ({ sym: r.symbol, value: r.current, gain: r.pnl, term: r.heldDays > 365 ? "LTCG" : "STCG" }));
    // Sell order: losses first (harvest), then low-rate LTCG, then STCG. Key = tax per ₹ raised.
    cands.sort((a, a2) => key(a) - key(a2));
    function key(c) {
      const g = c.gain / c.value;
      if (c.gain < 0) return -1000 + g;
      return g * (c.term === "LTCG" ? LTCG_RATE : STCG_RATE);
    }
    let remaining = target, exempt = LTCG_EXEMPT, tax = 0;
    const plan = [];
    for (const c of cands) {
      if (remaining <= 0) break;
      const sell = Math.min(c.value, remaining);
      const frac = sell / c.value;
      const gainR = c.gain * frac;
      let t = 0;
      if (gainR > 0) {
        if (c.term === "LTCG") { const taxable = Math.max(0, gainR - exempt); exempt = Math.max(0, exempt - gainR); t = taxable * LTCG_RATE; }
        else t = gainR * STCG_RATE;
      }
      plan.push({ sym: c.sym, sell, gainR, term: c.term, tax: t });
      tax += t; remaining -= sell;
    }
    return { plan, tax, raised: target - Math.max(0, remaining) };
  }

  // Naive proportional sell, for the savings comparison.
  function naiveTax(target) {
    const tot = totals.current;
    let exempt = LTCG_EXEMPT, tax = 0;
    // LTCG first for exemption fairness
    const rows = ROWS.map((r) => ({ gain: r.pnl, value: r.current, term: r.heldDays > 365 ? "LTCG" : "STCG" }))
      .sort((a, b) => (a.term === "LTCG" ? -1 : 1));
    rows.forEach((r) => {
      const sell = target * (r.value / tot);
      const gainR = r.gain * (sell / r.value);
      if (gainR > 0) {
        if (r.term === "LTCG") { const taxable = Math.max(0, gainR - exempt); exempt = Math.max(0, exempt - gainR); tax += taxable * LTCG_RATE; }
        else tax += gainR * STCG_RATE;
      }
    });
    return tax;
  }

  function render() {
    const rows = rebalRows();
    const turnover = rows.reduce((a, r) => a + Math.abs(r.trade), 0) / 2;
    const maxAbsDrift = Math.max(...rows.map((r) => Math.abs(r.drift)), 1);

    const { plan, tax, raised } = planExit(raiseTarget);
    const naive = naiveTax(raiseTarget);
    const savings = Math.max(0, naive - tax);
    const effRate = raised > 0 ? (tax / raised) * 100 : 0;

    document.getElementById("rebalance-page").innerHTML = `
      <div class="page-grid">
        <section class="card-blk span-7">
          <h3 class="blk-title">Allocation drift &amp; rebalancing</h3>
          <p class="blk-sub">Current vs your target weights. Suggested trades bring you back to target.</p>
          <div class="rebal">
            <div class="rebal-head"><span>Holding</span><span>Current → Target</span><span>Drift</span><span>Suggested</span></div>
            ${rows.map((r) => {
              const w = (Math.abs(r.drift) / maxAbsDrift) * 100;
              return `<div class="rebal-row">
                <span class="rb-sym">${r.sym}</span>
                <div class="rb-bars"><div class="rb-track"><i class="cur" style="width:${r.cur}%"></i><i class="tgt" style="left:${r.tgt}%"></i></div><span class="rb-nums num">${r.cur.toFixed(1)}% → ${r.tgt.toFixed(1)}%</span></div>
                <span class="rb-drift num ${r.drift > 0 ? "over" : "under"}">${(r.drift >= 0 ? "+" : "") + r.drift.toFixed(1)}%</span>
                <span class="rb-trade num ${r.trade >= 0 ? "up" : "down"}">${r.trade >= 0 ? "Buy " : "Trim "}${inrCompact(Math.abs(r.trade))}</span>
              </div>`;
            }).join("")}
          </div>
          <p class="blk-note">Total rebalancing turnover ≈ <b>${inrCompact(turnover)}</b>. <span class="rb-leg"><i class="cur"></i> current <i class="tgt"></i> target</span> Informational — not advice.</p>
        </section>

        <section class="card-blk span-5">
          <h3 class="blk-title">Tax-smart exit planner</h3>
          <p class="blk-sub">Need to raise cash? We pick the lots that cost the least tax (losses &amp; LTCG first).</p>
          <label class="afld"><span>Amount to raise (₹)</span><input id="raise-input" type="number" min="10000" step="10000" value="${raiseTarget}" /></label>
          <div class="exit-plan">
            <div class="exit-head"><span>Sell</span><span>Amount</span><span>Gain</span><span>Tax</span></div>
            ${plan.map((p) => `<div class="exit-row"><span class="ex-sym">${p.sym}<span class="term ${p.term.toLowerCase()}">${p.term}</span></span><span class="num">${inrCompact(p.sell)}</span><span class="num ${cls(p.gainR)}">${(p.gainR >= 0 ? "+" : "") + inrCompact(p.gainR)}</span><span class="num">${inrCompact(p.tax)}</span></div>`).join("")}
          </div>
          <div class="exit-summary">
            <div><span>Raised</span><b class="num">${inrCompact(raised)}</b></div>
            <div><span>Est. tax</span><b class="num" style="color:var(--amber)">${inrCompact(tax)}</b></div>
            <div><span>Eff. rate</span><b class="num">${effRate.toFixed(1)}%</b></div>
          </div>
          <p class="blk-note">${savings > 0 ? `Saves <b style="color:var(--up)">${inrCompact(savings)}</b> vs selling everything proportionally.` : "Already the most tax-efficient route for this amount."} Verify with a tax professional.</p>
        </section>
      </div>`;

    const input = document.getElementById("raise-input");
    input.addEventListener("change", () => {
      const v = parseInt(input.value, 10);
      raiseTarget = isNaN(v) ? 200000 : Math.max(10000, Math.min(v, Math.round(totals.current)));
      render();
    });
  }

  D.register("rebalance", render);
})();
