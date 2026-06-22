/* pricing.js — Plans grid + shared upgrade modal (conversion surface). */
(function () {
  "use strict";
  const D = window.D;
  const PLANS = D.DATA.PLANS;

  function priceLabel(p) { return p.price === 0 ? "Free" : `₹${p.price}<small>/mo</small>`; }

  function planCard(p) {
    const isCurrent = D.state.plan === p.name;
    const cta = isCurrent ? "Current plan" : p.cta;
    return `
      <div class="plan ${p.highlight ? "feat" : ""} ${isCurrent ? "current" : ""}">
        ${p.badge ? `<div class="plan-badge">${p.badge}</div>` : ""}
        <div class="plan-name">${p.name}</div>
        <div class="plan-tag">${p.tagline}</div>
        <div class="plan-price">${priceLabel(p)}</div>
        <ul class="plan-feats">${p.features.map((f) => `<li>${f}</li>`).join("")}</ul>
        <button class="plan-cta ${p.highlight ? "primary" : ""}" data-plan="${p.name}" ${isCurrent ? "disabled" : ""}>${cta}</button>
      </div>`;
  }

  function subscribe(name) {
    if (name === "Free") return;
    D.state.plan = name;
    document.getElementById("plan-pill").textContent = name;
    document.getElementById("plan-pill").classList.add("paid");
    const up = document.getElementById("topbar-upgrade");
    up.textContent = name === "Pro+" ? "Pro+ ✓" : "Pro ✓";
    up.classList.add("subbed");
    D.closeUpgrade();
    render(); // refresh CTAs
    D.switchView("pricing");
  }

  function render() {
    document.getElementById("pricing-page").innerHTML = `
      <div class="pricing-head">
        <h2>Choose your plan</h2>
        <p>Start free. Upgrade when you want all brokers, unlimited AI analysis, real-time alerts and tax tools. Cancel anytime.</p>
      </div>
      <div class="plans">${PLANS.map(planCard).join("")}</div>
      <p class="pricing-foot">Prototype — no real payment. FinSight provides analytics only, not investment advice.</p>`;
    document.querySelectorAll("#pricing-page .plan-cta").forEach((b) =>
      b.addEventListener("click", () => subscribe(b.dataset.plan))
    );
  }

  // Shared modal (opened from Pro-locked features)
  D.fillUpgradeModal = function () {
    const pro = PLANS.find((p) => p.name === "Pro");
    document.getElementById("upgrade-modal-body").innerHTML = `
      <div class="um-spark">✦</div>
      <h2 class="um-title">Unlock FinSight Pro</h2>
      <p class="um-sub">This feature uses live, premium analytics. Go Pro to enable it across your real portfolio.</p>
      <ul class="um-feats">${pro.features.map((f) => `<li>${f}</li>`).join("")}</ul>
      <div class="um-price">₹${pro.price}<small>/mo</small></div>
      <button class="plan-cta primary" id="um-sub">Upgrade to Pro</button>
      <button class="um-secondary" id="um-see">See all plans</button>`;
    document.getElementById("um-sub").addEventListener("click", () => subscribe("Pro"));
    document.getElementById("um-see").addEventListener("click", () => { D.closeUpgrade(); D.switchView("pricing"); });
  };

  D.register("pricing", render);
})();
