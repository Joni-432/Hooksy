# Hooksy

Frontend template for a webhook delivery dashboard. Sample data only — there is no real webhook backend.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

Demo login: `maya@acme.shop` / `demo`

## What to try

- Landing page, API docs, and dashboard navigation
- Add an endpoint, including the SSRF rejection for private addresses
- Search events and open an event detail
- Watch a retrying delivery fail, then succeed
- Replay one dead letter or replay all
- Send a duplicate event with the same idempotency key

## Build

```bash
npm run build
npm run preview
```
