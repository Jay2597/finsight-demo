/* FinSight — login gate. Prototype only: "auth" is a localStorage flag. */
(function () {
  "use strict";
  const AUTH_KEY = "finsight_auth";

  function enter(method) {
    try {
      localStorage.setItem(
        AUTH_KEY,
        JSON.stringify({ method, at: Date.now(), email: document.getElementById("email").value || "demo@finsight.app" })
      );
    } catch (e) {
      /* storage blocked (file://) — proceed anyway for the demo */
    }
    window.location.href = "index.html?demo=1";
  }

  function flash(msg) {
    const el = document.getElementById("status");
    el.textContent = msg;
  }

  // Broker buttons → simulate OAuth connect, then enter.
  document.getElementById("brokers").addEventListener("click", (e) => {
    const btn = e.target.closest(".broker");
    if (!btn) return;
    const broker = btn.dataset.broker;
    flash(`Connecting to ${broker}…`);
    btn.style.borderColor = "var(--gold)";
    setTimeout(() => enter(`broker:${broker}`), 650);
  });

  // Email form → enter demo (any/empty credentials accepted in prototype).
  document.getElementById("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    flash("Entering live demo…");
    setTimeout(() => enter("email"), 450);
  });

  document.getElementById("signup").addEventListener("click", (e) => {
    e.preventDefault();
    flash("Demo account ready — entering…");
    setTimeout(() => enter("signup"), 450);
  });

  // Password show/hide
  const pwToggle = document.getElementById("pw-toggle");
  pwToggle.addEventListener("click", () => {
    const input = document.getElementById("password");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    pwToggle.textContent = show ? "hide" : "show";
  });

  // ===========================================================================
  // Animated "live market" hero background: scrolling chart lines + a drifting
  // node constellation. Performant (canvas + rAF), respects reduced-motion.
  // ===========================================================================
  (function fx() {
    const canvas = document.getElementById("login-fx");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const LINES = [
      { color: "124,108,240", amp: 0.16, speed: 0.9, fill: true, y: [], v: 0 },   // violet (lead)
      { color: "91,157,249", amp: 0.10, speed: 1.3, fill: false, y: [], v: 0 },   // blue
      { color: "63,207,142", amp: 0.07, speed: 1.7, fill: false, y: [], v: 0 },   // green
    ];
    const STEP = 6;            // px between chart samples
    let cols = 0;
    const nodes = [];

    function rand(a, b) { return a + Math.random() * (b - a); }

    function resize() {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(W / STEP) + 2;
      LINES.forEach((ln, i) => {
        const base = H * (0.55 + i * 0.12);
        ln.base = base; ln.v = 0;
        ln.y = Array.from({ length: cols }, () => base + rand(-H * ln.amp, H * ln.amp));
      });
      if (!nodes.length) {
        const n = Math.round((W * H) / 26000);
        for (let i = 0; i < n; i++) nodes.push({ x: rand(0, W), y: rand(0, H), vx: rand(-0.18, 0.18), vy: rand(-0.18, 0.18) });
      }
    }

    function drawGrid() {
      ctx.strokeStyle = "rgba(255,255,255,0.025)";
      ctx.lineWidth = 1;
      const g = 46;
      for (let x = (gridShift % g); x < W; x += g) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += g) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    }

    function drawNodes() {
      for (const p of nodes) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
      }
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 120) { ctx.strokeStyle = `rgba(124,108,240,${0.12 * (1 - d / 120)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
        ctx.fillStyle = "rgba(180,190,255,0.5)"; ctx.beginPath(); ctx.arc(a.x, a.y, 1.4, 0, 7); ctx.fill();
      }
    }

    function drawLine(ln) {
      // advance: shift samples left, append a new random-walk point on the right
      ln.scroll = (ln.scroll || 0) + ln.speed;
      if (ln.scroll >= STEP) {
        ln.scroll -= STEP;
        ln.v = Math.max(-1, Math.min(1, ln.v + rand(-0.35, 0.35))) * 0.9;
        const next = ln.y[ln.y.length - 1] + ln.v * H * ln.amp * 0.5;
        ln.y.push(Math.max(H * 0.12, Math.min(H * 0.95, next)));
        ln.y.shift();
      }
      const x0 = -ln.scroll;
      ctx.beginPath();
      ctx.moveTo(x0, ln.y[0]);
      for (let i = 1; i < ln.y.length; i++) ctx.lineTo(x0 + i * STEP, ln.y[i]);
      if (ln.fill) {
        const grad = ctx.createLinearGradient(0, H * 0.4, 0, H);
        grad.addColorStop(0, `rgba(${ln.color},0.22)`);
        grad.addColorStop(1, `rgba(${ln.color},0)`);
        ctx.lineTo(W + STEP, H); ctx.lineTo(x0, H); ctx.closePath();
        ctx.fillStyle = grad; ctx.fill();
        ctx.beginPath(); ctx.moveTo(x0, ln.y[0]);
        for (let i = 1; i < ln.y.length; i++) ctx.lineTo(x0 + i * STEP, ln.y[i]);
      }
      ctx.strokeStyle = `rgba(${ln.color},${ln.fill ? 0.85 : 0.45})`;
      ctx.lineWidth = ln.fill ? 2 : 1.4;
      ctx.stroke();
      // glowing leading dot
      const lx = x0 + (ln.y.length - 1) * STEP, ly = ln.y[ln.y.length - 1];
      ctx.fillStyle = `rgba(${ln.color},0.95)`;
      ctx.shadowColor = `rgba(${ln.color},0.9)`; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(lx, ly, ln.fill ? 3.2 : 2.2, 0, 7); ctx.fill();
      ctx.shadowBlur = 0;
    }

    let gridShift = 0, raf = 0;
    function frame() {
      ctx.clearRect(0, 0, W, H);
      gridShift = (gridShift + 0.12) % 46;
      drawGrid();
      drawNodes();
      LINES.forEach(drawLine);
      if (!reduce) raf = requestAnimationFrame(frame); // reduced-motion = one static frame
    }

    resize();
    window.addEventListener("resize", () => { cancelAnimationFrame(raf); resize(); frame(); });
    frame();
  })();
})();
