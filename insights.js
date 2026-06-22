/* insights.js — Insights: allocation, sector exposure, risk, daily attribution. */
(function () {
  "use strict";
  const D = window.D;
  const { inrCompact, pct, cls, ROWS, totals } = D;
  const PALETTE = ["#7c6cf0", "#3fcf8e", "#f5b544", "#5b9df9", "#f0656a", "#22d3ee", "#a78bfa"];

  function proRibbon() {
    return `<div class="pro-ribbon"><div><b>Portfolio attribution &amp; risk</b> is a Pro+ feature. You're viewing sample analytics on demo data.</div><button class="ribbon-cta" data-upgrade>Unlock live</button></div>`;
  }

  function donut(slices) {
    let acc = 0; const stops = [];
    slices.forEach((s, i) => { const c = PALETTE[i % PALETTE.length]; stops.push(`${c} ${acc}deg ${acc + s.deg}deg`); acc += s.deg; });
    return `<div class="donut" style="background:conic-gradient(${stops.join(",")})"><div class="donut-hole"><span class="dh-v">${inrCompact(totals.current)}</span><span class="dh-k">invested value</span></div></div>`;
  }

  function render() {
    const page = document.getElementById("insights-page");

    // Allocation by holding
    const byHolding = ROWS.map((r) => ({ label: r.symbol, value: r.current, deg: (r.current / totals.current) * 360 }))
      .sort((a, b) => b.value - a.value);

    // Sector exposure
    const sectorMap = {};
    ROWS.forEach((r) => { const k = r.s.sector.split(" / ")[0].split(" (")[0]; sectorMap[k] = (sectorMap[k] || 0) + r.current; });
    const sectors = Object.entries(sectorMap).map(([label, value]) => ({ label, value, p: (value / totals.current) * 100 })).sort((a, b) => b.value - a.value);

    // Risk metrics
    const top = byHolding[0];
    const topPct = (top.value / totals.current) * 100;
    const hhi = byHolding.reduce((a, h) => a + Math.pow((h.value / totals.current) * 100, 2), 0);
    const diversification = Math.max(0, Math.min(100, Math.round(100 - (hhi - 100 / byHolding.length) / 60)));
    const equityPct = 100; // demo: all equity

    // Attribution (today)
    const attr = ROWS.map((r) => ({ sym: r.symbol, v: r.dayPnl })).sort((a, b) => b.v - a.v);
    const maxAbs = Math.max(...attr.map((a) => Math.abs(a.v)), 1);

    page.innerHTML = `
      ${proRibbon()}
      <div class="page-grid">
        <section class="card-blk span-5">
          <h3 class="blk-title">Allocation by holding</h3>
          <div class="alloc-wrap">
            ${donut(byHolding)}
            <ul class="legend">${byHolding.map((h, i) => `<li><span class="dot2" style="background:${PALETTE[i % PALETTE.length]}"></span><span class="lg-l">${h.label}</span><span class="lg-v num">${((h.value / totals.current) * 100).toFixed(1)}%</span></li>`).join("")}</ul>
          </div>
        </section>

        <section class="card-blk span-7">
          <h3 class="blk-title">Why did your portfolio move today?</h3>
          <p class="blk-sub">Each position's contribution to today's <b class="${cls(totals.dayPnl)}">${(totals.dayPnl >= 0 ? "+" : "") + inrCompact(totals.dayPnl)}</b> change.</p>
          <div class="attr">${attr.map((a) => {
            const w = (Math.abs(a.v) / maxAbs) * 100;
            return `<div class="attr-row"><span class="attr-sym">${a.sym}</span><div class="attr-track"><i class="${a.v >= 0 ? "pos" : "neg"}" style="width:${w}%"></i></div><span class="attr-val num ${cls(a.v)}">${(a.v >= 0 ? "+" : "") + inrCompact(a.v)}</span></div>`;
          }).join("")}</div>
        </section>

        <section class="card-blk span-7">
          <h3 class="blk-title">Sector exposure</h3>
          <div class="sectors">${sectors.map((s, i) => `<div class="sec-row"><span class="sec-l">${s.label}</span><div class="sec-track"><i style="width:${s.p}%;background:${PALETTE[i % PALETTE.length]}"></i></div><span class="sec-v num">${s.p.toFixed(1)}%</span></div>`).join("")}</div>
          <p class="blk-note">Concentration note: top sector is <b>${sectors[0].label}</b> at ${sectors[0].p.toFixed(1)}%. Single-sector exposure above ~35% raises idiosyncratic risk (informational).</p>
        </section>

        <section class="card-blk span-5">
          <h3 class="blk-title">Risk &amp; concentration</h3>
          <div class="risk-grid">
            <div class="risk"><div class="rk">Largest position</div><div class="rv">${top.label} · ${topPct.toFixed(1)}%</div></div>
            <div class="risk"><div class="rk">Positions</div><div class="rv">${byHolding.length}</div></div>
            <div class="risk"><div class="rk">Diversification</div><div class="rv">${diversification}/100</div></div>
            <div class="risk"><div class="rk">Asset mix</div><div class="rv">${equityPct}% equity</div></div>
          </div>
          <p class="blk-note">${topPct > 30 ? `<b class="down">Heads-up:</b> ${top.label} is ${topPct.toFixed(1)}% of holdings — a large single-name concentration.` : "Concentration looks balanced across positions."}</p>
        </section>
      </div>`;

    page.querySelectorAll("[data-upgrade]").forEach((b) => b.addEventListener("click", () => D.openUpgrade()));
  }

  D.register("insights", render);
})();
