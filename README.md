# The Scoop 🍨

Answer 24 quick questions. Get the scoop on your soul's flavor — honestly, with full receipts.

**Live:** https://the-scoop.pages.dev

## How it works

1. Answer 24 questions (keys 1–5 work too).
2. The Scoop scores you across six flavors — Vanilla, Chocolate, Strawberry, Mint Chip, Pistachio, Cookies & Cream — and shows the whole breakdown, not just a label.
3. Close call? You get a double scoop. Exact tie? You choose your own scoop.
4. Copy your result or share it straight to X.

## Honesty notes

- Every result shows the full score profile (six bars, percentages) — never just a label.
- Near-ties (gap ≤ 2 of 20) are disclosed as a double scoop. The app never names a single winner on a thin margin.
- Ties name every tied flavor and hand the decision back to you.

## Privacy

All answers live in your browser's localStorage. Nothing is sent anywhere. The Scoop keeps no secrets.

## Stack

- Single static page: HTML + CSS + vanilla JS — no framework, no build step
- `js/engine.js` — pure scoring logic (DOM-free, Node-testable)
- `js/app.js` — UI layer
- Hosted on Cloudflare Pages (auto-deploy on push)

## Run tests

```bash
npm install
npm test
```

Tests cover the scoring engine (deterministic scenarios, validation, migration) and the UI in jsdom (full playthrough, keyboard flow, resume, ties, copy, restart) with zero console errors.