/* news.js — Aggregated news feed across ALL holdings + sentiment impact. */
(function () {
  "use strict";
  const D = window.D;
  const { STOCKS, ROWS, totals, inrCompact } = D;

  // Flatten every holding's headlines into one feed, tagged with its stock.
  const FEED = ROWS.flatMap((r) =>
    STOCKS[r.symbol].news.map((n) => ({ ...n, symbol: r.symbol, name: r.s.name }))
  ).sort((a, b) => a.mins - b.mins);

  let sFilter = "All";   // sentiment filter
  let symFilter = "All"; // stock filter

  const ago = (m) => (m < 60 ? m + "m ago" : Math.round(m / 60) + "h ago");

  function pulse() {
    const pos = FEED.filter((n) => n.sentiment === "positive").length;
    const neg = FEED.filter((n) => n.sentiment === "negative").length;
    const neu = FEED.length - pos - neg;
    // holding with the most negative headlines = where to look first
    const negBySym = {};
    FEED.forEach((n) => { if (n.sentiment === "negative") negBySym[n.symbol] = (negBySym[n.symbol] || 0) + 1; });
    const worst = Object.entries(negBySym).sort((a, b) => b[1] - a[1])[0];
    const worstRow = worst && ROWS.find((r) => r.symbol === worst[0]);

    const stat = (k, v, sub, color) => `<div class="tax-stat"><div class="tk">${k}</div><div class="tv" ${color ? `style="color:${color}"` : ""}>${v}</div><div class="tsub">${sub}</div></div>`;
    return `<div class="news-pulse">
      ${stat("Headlines today", FEED.length, `across ${ROWS.length} holdings`)}
      ${stat("Positive", pos, "supportive flow", "var(--up)")}
      ${stat("Negative", neg, "watch for downside", "var(--down)")}
      ${stat("Needs attention", worst ? worst[0] : "—", worst ? `${worst[1]} negative headlines · ${inrCompact(worstRow.current)} exposure` : "no negative flow", "var(--amber)")}
    </div>`;
  }

  function filters() {
    const sChips = ["All", "Positive", "Negative", "Neutral"]
      .map((o) => `<button class="fbtn ${o === sFilter ? "is-active" : ""}" data-s="${o}">${o}</button>`).join("");
    const symChips = ["All", ...ROWS.map((r) => r.symbol)]
      .map((o) => `<button class="fbtn alt ${o === symFilter ? "is-active" : ""}" data-sym="${o}">${o === "All" ? "All stocks" : o}</button>`).join("");
    return `<div class="news-filters"><div class="fgroup">${sChips}</div><div class="fgroup">${symChips}</div></div>`;
  }

  function feedHtml() {
    let rows = FEED.filter((n) => sFilter === "All" || n.sentiment === sFilter.toLowerCase());
    if (symFilter !== "All") rows = rows.filter((n) => n.symbol === symFilter);
    if (!rows.length) return `<div class="empty-mini">No headlines match this filter.</div>`;
    return rows.map((n) => `
      <div class="nfeed ${n.sentiment}" data-sym="${n.symbol}" role="button" tabindex="0">
        <div class="nf-main">
          <div class="nf-top"><span class="nf-sym">${n.symbol}</span><span class="nf-t">${n.t}</span></div>
          <div class="nf-meta"><span>${n.name} · ${n.src}</span><span><span class="stag ${n.sentiment}">${n.sentiment}</span> · ${ago(n.mins)}</span></div>
        </div>
        <span class="nf-go">View ›</span>
      </div>`).join("");
  }

  function bindFeed() {
    document.querySelectorAll("#news-page .nfeed").forEach((el) => {
      const go = () => D.gotoStock(el.dataset.sym);
      el.addEventListener("click", go);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
  }

  function render() {
    const page = document.getElementById("news-page");
    page.innerHTML = `
      ${pulse()}
      <div class="news-shell">
        <div class="news-bar"><h3 class="blk-title">Live headlines · mapped to your holdings</h3>${filters()}</div>
        <div class="news-feed" id="news-feed">${feedHtml()}</div>
      </div>
      <p class="blk-note">Each headline is mapped to the holding it affects and scored for sentiment. Click any item to open that stock's chart &amp; full news-impact analysis. Informational only — not advice.</p>`;

    page.querySelectorAll("[data-s]").forEach((b) => b.addEventListener("click", () => { sFilter = b.dataset.s; rerender(); }));
    page.querySelectorAll("[data-sym]").forEach((b) => b.addEventListener("click", () => { symFilter = b.dataset.sym; rerender(); }));
    bindFeed();
  }

  function rerender() { render(); }

  D.register("news", render);
})();
