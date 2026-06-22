/* screener.js — Screener / idle-cash analytics view. */
(function () {
  "use strict";
  const D = window.D;
  const { inr, pct, cls, signalClass, scoreColor, SCREENER_ROWS, AVAILABLE_CASH } = D;

  const COLUMNS = [
    { key: "symbol", label: "Instrument", get: (r) => r.symbol, sortVal: (r) => r.symbol },
    { key: "price", label: "LTP", get: (r) => inr(r.price), sortVal: (r) => r.price },
    { key: "dayChg", label: "Day", get: (r) => `<span class="${cls(r.dayChg)}">${pct(r.dayChg)}</span>`, sortVal: (r) => r.dayChg },
    { key: "marketCap", label: "Mkt cap", get: (r) => r.marketCap, sortVal: (r) => parseFloat(r.marketCap.replace(/[^\d.]/g, "")) },
    { key: "pe", label: "P/E", get: (r) => r.pe.toFixed(1), sortVal: (r) => r.pe },
    { key: "roe", label: "ROE", get: (r) => r.roe.toFixed(1) + "%", sortVal: (r) => r.roe },
    { key: "revGr", label: "Rev gr", get: (r) => r.revGr.toFixed(1) + "%", sortVal: (r) => r.revGr },
    { key: "f", label: "Fund", get: (r) => r.f, sortVal: (r) => r.f },
    { key: "t", label: "Tech", get: (r) => r.t, sortVal: (r) => r.t },
    { key: "s", label: "Sent", get: (r) => r.s, sortVal: (r) => r.s },
    { key: "comp", label: "Composite", get: (r) => `<span class="cbar"><span class="track"><i style="width:${r.comp}%;background:${scoreColor(r.comp)}"></i></span><span class="cval">${r.comp}</span></span>`, sortVal: (r) => r.comp },
    { key: "signal", label: "Signal", get: (r) => `<span class="chip ${signalClass(r.signal)}">${r.signal}</span>`, sortVal: (r) => ({ Strong: 3, Stable: 2, Caution: 1 }[r.signal]) },
  ];

  let sortKey = "comp", sortDir = "desc", filter = "All";

  function renderDeploy() {
    const top = SCREENER_ROWS.filter((r) => !r.held).sort((a, b) => b.comp - a.comp).slice(0, 2);
    document.getElementById("sh-deploy").innerHTML = `
      <div class="amt">${inr(AVAILABLE_CASH, 0)}</div>
      <div class="meta"><div class="k">Idle cash available to deploy</div><div class="d">Highest composite scores in your watch universe right now: <b style="color:var(--gold)">${top.map((r) => r.symbol).join(", ")}</b>. Sort &amp; filter below — informational only.</div></div>`;
  }

  function renderFilters() {
    const opts = ["All", "Strong", "Stable", "Caution"];
    document.getElementById("sh-filters").innerHTML = opts.map((o) => `<button class="fbtn ${o === filter ? "is-active" : ""}" data-f="${o}">${o}</button>`).join("");
    document.querySelectorAll(".fbtn").forEach((b) => b.addEventListener("click", () => { filter = b.dataset.f; renderFilters(); renderTable(); }));
  }

  function renderTable() {
    const thead = document.getElementById("screener-thead");
    thead.innerHTML = "<tr>" + COLUMNS.map((c) => {
      const arrow = c.key === sortKey ? `<span class="arrow">${sortDir === "desc" ? "▼" : "▲"}</span>` : "";
      const aria = c.key === sortKey ? (sortDir === "desc" ? "descending" : "ascending") : "none";
      return `<th data-key="${c.key}" aria-sort="${aria}">${c.label}${arrow}</th>`;
    }).join("") + "</tr>";
    thead.querySelectorAll("th").forEach((th) =>
      th.addEventListener("click", () => {
        const k = th.dataset.key;
        if (k === sortKey) sortDir = sortDir === "desc" ? "asc" : "desc";
        else { sortKey = k; sortDir = k === "symbol" ? "asc" : "desc"; }
        renderTable();
      })
    );

    const col = COLUMNS.find((c) => c.key === sortKey);
    let rows = SCREENER_ROWS.filter((r) => filter === "All" || r.signal === filter);
    rows = rows.slice().sort((a, b) => {
      const av = col.sortVal(a), bv = col.sortVal(b);
      const r = typeof av === "string" ? av.localeCompare(bv) : av - bv;
      return sortDir === "desc" ? -r : r;
    });

    const tbody = document.getElementById("screener-tbody");
    if (!rows.length) { tbody.innerHTML = `<tr><td colspan="${COLUMNS.length}" style="text-align:center;color:var(--text-mute);padding:40px">No instruments match this filter.</td></tr>`; return; }
    tbody.innerHTML = rows.map((r) => "<tr>" + COLUMNS.map((c) => {
      if (c.key === "symbol")
        return `<td><div class="scr-sym">${r.held ? '<span class="star" title="In your holdings">★</span>' : ""}${r.symbol}<span class="scr-cap">${r.cap}</span></div><div class="scr-sub">${r.name} · ${r.sector}</div></td>`;
      return `<td>${c.get(r)}</td>`;
    }).join("") + "</tr>").join("");
  }

  D.register("screener", function () { renderDeploy(); renderFilters(); renderTable(); });
})();
