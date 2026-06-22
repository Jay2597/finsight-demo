# FinSight — Portfolio Intelligence Terminal (Prototype)

A decision-support dashboard concept for Indian retail investors: connect your
broker, see AI-graded fundamentals & technicals, news-to-holding impact, risk &
tax insights — all in one terminal. **Prototype with dummy data; informational
analytics only, not investment advice. Not SEBI-registered.**

## 🔗 Live demo

Once GitHub Pages finishes building: **https://jay2597.github.io/finsight-demo/**

### How to use the demo
1. Open the link — you'll land on the **sign-in** screen.
2. Click any broker (Zerodha / Upstox / Angel One / Dhan) **or** just press
   **"Enter live demo"** (any email/password works — it's a prototype).
3. Explore the tabs: **Overview · Portfolio · Charts · Screener · News ·
   Insights · Rebalance · Tax · Alerts · Plans**, the **✦ Ask FinSight** AI
   assistant, and the **☀/☾ light/dark theme** toggle.

## Features
- Final2-style top-nav command center: portfolio value, capital deployed, daily P&L
- Portfolio health score, risk sentinel, sector allocation, attribution
- Advanced charts (KLineChart) — any symbol, indicators & drawing tools
- News-to-holding sentiment impact; earnings/dividend calendar
- Tax-smart exit planner & loss harvesting; rebalancing assistant
- Two themes: Final2 navy/violet (dark) and Perplexity paper (light)

## Tech
100% static — HTML, CSS, vanilla JS. No build step, no backend. Charting via
[KLineChart](https://github.com/klinecharts/KLineChart) (bundled locally) and
[Lightweight Charts](https://www.tradingview.com/lightweight-charts/). Data is
seeded/illustrative; production would wire to broker APIs (Kite, Upstox, etc.).

## Run locally
Just open `index.html` in a browser (or serve the folder with any static server).
