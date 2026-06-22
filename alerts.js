/* alerts.js — Price / news / signal alerts + create form. */
(function () {
  "use strict";
  const D = window.D;
  const { DATA, SCREENER_ROWS } = D;
  let alerts = DATA.ALERTS.slice();

  function toneClass(t) { return t === "negative" ? "negative" : t === "warning" ? "warning" : "neutral"; }

  function listHtml() {
    return alerts.map((a) => `
      <div class="alert-item ${toneClass(a.tone)}">
        <div class="al-left">
          <div class="al-top"><span class="al-sym">${a.symbol}</span><span class="al-type">${a.type}</span></div>
          <div class="al-cond">${a.cond}</div>
        </div>
        <div class="al-right">
          <span class="al-status ${a.status === "Triggered" ? "trig" : "active"}">${a.status}</span>
          <span class="al-when">${a.when}</span>
        </div>
      </div>`).join("");
  }

  function setBadge() {
    const n = alerts.filter((a) => a.status === "Triggered").length;
    const el = document.getElementById("rail-alert-badge");
    if (!el) return;
    el.textContent = n || "";
    el.style.display = n ? "grid" : "none";
  }

  function render() {
    const syms = SCREENER_ROWS.map((r) => r.symbol);
    document.getElementById("alerts-page").innerHTML = `
      <div class="page-grid">
        <section class="card-blk span-7">
          <h3 class="blk-title">Your alerts</h3>
          <div class="alerts-list" id="alerts-list">${listHtml()}</div>
        </section>
        <section class="card-blk span-5">
          <h3 class="blk-title">Create an alert</h3>
          <form id="alert-form" class="alert-form">
            <label class="afld"><span>Instrument</span><select id="al-sym">${syms.map((s) => `<option>${s}</option>`).join("")}</select></label>
            <label class="afld"><span>Trigger type</span><select id="al-type"><option>Price</option><option>Signal</option><option>News</option></select></label>
            <label class="afld"><span>Condition</span><input id="al-cond" placeholder="e.g. LTP crosses ₹1,500" /></label>
            <button type="submit" class="afld-btn">+ Create alert</button>
          </form>
          <p class="blk-note">Free plan includes 3 active alerts. <a href="#" data-upgrade>Upgrade to Pro</a> for unlimited real-time alerts across price, news &amp; AI signals.</p>
        </section>
      </div>`;

    document.getElementById("alert-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const sym = document.getElementById("al-sym").value;
      const type = document.getElementById("al-type").value;
      const cond = document.getElementById("al-cond").value.trim() || `${type} alert on ${sym}`;
      alerts = [{ id: Date.now(), symbol: sym, type, cond, status: "Active", when: "—", tone: "neutral" }, ...alerts];
      document.getElementById("alerts-list").innerHTML = listHtml();
      document.getElementById("al-cond").value = "";
      setBadge();
    });

    document.getElementById("alerts-page").querySelectorAll("[data-upgrade]").forEach((b) =>
      b.addEventListener("click", (e) => { e.preventDefault(); D.openUpgrade(); })
    );
  }

  D.register("alerts", render);
  D.afterBoot.push(setBadge);
})();
