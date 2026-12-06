# Darboha Trail App — **prototype** (private)

Self-guided trails **map companion** for the Darboha product.

**Not** the marketing site. **Do not** tip-deploy this app to the production marketing alias `darboha.vercel.app`.

## What this is

- Separate app under `apps/trail-app`
- Brand palette from project prefs (navy / turquoise / sky / sand / grey / white)
- First screens: trail list + **Follow on map** (Leaflet + OpenStreetMap stub routes)
- Simulated “walk along the route” for UX — no real GPS / Supabase places yet
- `noindex` + prototype banner; EN-only for now (AR/RTL later)

## Run locally

```bash
cd apps/trail-app
npm install
npm run dev
```

Open the URL Vite prints (default **http://localhost:5174**).

```bash
npm run build    # production build → dist/
npm run preview  # serve dist on :4174
```

## Private preview (Vercel) — optional

If you need a shareable preview:

1. Create a **new** Vercel project pointed at this repo with **Root Directory** = `apps/trail-app`
2. Use **Preview** deployments only
3. **Do not** assign the production domain / alias `darboha.vercel.app` to this project
4. Prefer a distinct project name such as `darboha-trail-app-prototype`

Marketing stays on its existing project/deploy path, unchanged by this folder.

## Routes

| Path | Screen |
|------|--------|
| `/` | Stub trail list |
| `/follow/:slug` | Map follow mode (`wadi-glow-loop`, `coast-spur`) |
