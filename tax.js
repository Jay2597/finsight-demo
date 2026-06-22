/* tax.js — Capital gains & loss-harvesting (Indian equity rules, informational). */
(function () {
  "use strict";
  const D = window.D;
  const { inr, inrCompact, cls, ROWS, DATA } = D;
  const STCG_RATE = 0.20;          // short-term equity
  const LTCG_RATE = 0.125;         // long-term equity
  const LTCG_EXEMPTION = 125000;   // ₹1.25L per FY

  function render() {
    const trades = DATA.REALIZED_TRADES;
    const realizedSTCG = trades.filter((t) => t.term === "STCG").reduce((a, t) => a + t.pnl, 0);
    const realizedLTCG = trades.filter((t) => t.term === "LTCG").reduce((a, t) => a + t.pnl, 0);
    const realizedNet = realizedSTCG + realizedLTCG;
    const stcgTax = Math.max(0, realizedSTCG) * STCG_RATE;
    const ltcgTaxable = Math.max(0, realizedLTCG - LTCG_EXEMPTION);
    const ltcgTax = ltcgTaxable * LTCG_RATE;
    const estTax = stcgTax + ltcgTax;

    // Unrealized (current holdings)
    const unreal = ROWS.map((r) => ({ sym: r.symbol, pnl: r.pnl, term: r.heldDays > 365 ? "LTCG" : "STCG", days: r.heldDays }));
    const unrealLTCG = unreal.filter((u) => u.term === "LTCG").reduce((a, u) => a + u.pnl, 0);
    const unrealSTCG = unreal.filter((u) => u.term === "STCG").reduce((a, u) => a + u.pnl, 0);
    const harvest = unreal.filter((u) => u.pnl < 0).sort((a, b) => a.pnl - b.pnl);
    const harvestable = harvest.reduce((a, u) => a + u.pnl, 0);

    const stat = (k, v, sub, color) => `<div class="tax-stat"><div class="tk">${k}</div><div class="tv num" ${color ? `style="color:${color}"` : ""}>${v}</div><div class="tsub">${sub}</div></div>`;

    document.getElementById("tax-page").innerHTML = `
      <div class="pro-ribbon"><div><b>Tax loss-harvesting</b> is a Pro feature. Sample computation on demo data — verify with a tax professional.</div><button class="ribbon-cta" data-upgrade>Unlock live</button></div>

      <div class="tax-stats">
        ${stat("Realized gains · FY26-27", (realizedNet >= 0 ? "+" : "") + inrCompact(realizedNet), `STCG ${inrCompact(realizedSTCG)} · LTCG ${inrCompact(realizedLTCG)}`, realizedNet >= 0 ? "var(--up)" : "var(--down)")}
        ${stat("Est. tax liability", inrCompact(estTax), `STCG@20% + LTCG@12.5% over ₹1.25L`, "var(--amber)")}
        ${stat("Unrealized gains", (unrealLTCG + unrealSTCG >= 0 ? "+" : "") + inrCompact(unrealLTCG + unrealSTCG), `LTCG ${inrCompact(unrealLTCG)} · STCG ${inrCompact(unrealSTCG)}`)}
        ${stat("Harvestable losses", inrCompact(harvestable), `${harvest.length} position${harvest.length === 1 ? "" : "s"} in loss`, "var(--down)")}
      </div>

      <div class="page-grid">
        <section class="card-blk span-7">
          <h3 class="blk-title">Realized trades · this financial year</h3>
          <table class="mini-table">
            <thead><tr><th>Instrument</th><th>Qty</th><th>Sold</th><th>Term</th><th>P&amp;L</th></tr></thead>
            <tbody>${trades.map((t) => `<tr><td class="lft">${t.symbol}</td><td>${t.qty}</td><td>${t.sell}</td><td><span class="term ${t.term.toLowerCase()}">${t.term}</span></td><td class="num ${cls(t.pnl)}">${(t.pnl >= 0 ? "+" : "") + inr(t.pnl, 0)}</td></tr>`).join("")}</tbody>
          </table>
        </section>

        <section class="card-blk span-5">
          <h3 class="blk-title">Loss-harvesting opportunities</h3>
          ${harvest.length ? harvest.map((u) => `
            <div class="harvest"><div class="hv-top"><span class="hv-sym">${u.sym}</span><span class="num down">${inrCompact(u.pnl)}</span></div>
            <div class="hv-desc">Booking this <b>${u.term}</b> loss could offset up to <b>${inrCompact(Math.abs(u.pnl))}</b> of realized ${u.term} gains, lowering taxable gains this FY. Mind the 30-day wash-sale style re-entry and your conviction (informational).</div></div>`).join("")
            : `<div class="empty-mini">No positions currently in loss — nothing to harvest.</div>`}
          <p class="blk-note">Total potential offset: <b>${inrCompact(Math.abs(harvestable))}</b>. This is analytics, not tax or investment advice.</p>
        </section>
      </div>`;

    document.getElementById("tax-page").querySelectorAll("[data-upgrade]").forEach((b) => b.addEventListener("click", () => D.openUpgrade()));
  }

  D.register("tax", render);
})();
