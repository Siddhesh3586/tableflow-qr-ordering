# TableFlow — QR Table Ordering & Kitchen Rail

Scan the table, order from the card, watch your ticket ride the brass rail.

A bistro chalkboard + cream menu-card ordering app: pick a table (T1–T8), see its
QR-style code (drawn on canvas in the browser, encoding the table link — demo),
order from a veg/non-veg sample menu, and follow the perforated ticket across the
kitchen rail: **New → Preparing → Ready → Served**. The bill adds GST 5%
(CGST 2.5% + SGST 2.5%), splits between any number of people, and shows a clearly
labelled demo UPI intent.

## Features

- **Table selector T1–T8** with open-ticket dots; `?table=T3` deep link (what a real
  printed QR would open) preselects the table
- **QR-style code drawn on canvas** from the table link text (deterministic module
  pattern + finder squares) — labelled demo, link shown with copy button
- **Sample menu (demo, labelled)** — 18 dishes, 4 categories, veg/non-veg marks,
  spice + bestseller tags, veg-only toggle, category chips
- **Cart ticket** with quantities, kitchen note, GST-inclusive total, sticky mobile bar
- **Kitchen rail** — 4 stage columns of perforated tickets hanging from brass clips,
  advance buttons, ticket age, optional auto demo timer (advances oldest ticket
  every 9s), load-demo-ticket and clear-served controls
- **Bill & split** — per-table merged bill, CGST/SGST split, split-between stepper,
  per-person amount, demo UPI QR-style code + copyable `upi://` intent (placeholder
  payee `demo@upi` — no real money can move), mark-paid, print bill
- **Persistence** — table, cart, orders and split count in `localStorage`
  (`tableflow-v1`); two demo tickets seed the rail on first visit
- **Design** — deep-green chalkboard, cream menu card, tomato red, brass rail,
  Fraunces serif display + Caveat chalk handwriting; mobile-first
- **GSAP** (CDN, fail-soft) — chalk letters, swaying rail tickets, stamp bounce;
  nothing is hidden if GSAP fails or reduced motion is preferred

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# http://localhost:8000/?table=T3
```

## Notes

- The QR-style codes are drawings generated from the link/UPI text, not scannable
  QR codes — that's why the link text is always shown next to them.
- No backend: a production version would sync tickets to the kitchen in real time
  (e.g. Supabase Realtime + a real QR library + Razorpay/UPI collect).
