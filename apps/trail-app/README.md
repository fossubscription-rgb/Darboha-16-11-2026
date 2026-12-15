# Darboha Trail App — **prototype** (private)

Self-guided trails **map companion** for the Darboha product.

**Not** the marketing site. **Do not** tip-deploy this app to the production marketing alias `darboha.vercel.app`.

## What this is

- Separate app under `apps/trail-app`
- Brand palette from project prefs (navy / turquoise / sky / sand / grey / white)
- Screens:
  - `/` — catalog with difficulty + season filters (stubs + optional published places)
  - `/trail/:slug` — trail detail (cover, start/end, amenities)
  - `/follow/:slug` — map follow (remaining distance, bearing, follow-me, simulate walk, optional device GPS)
- Brand shell: official logo + locked motto (EN/AR); EN ↔ AR toggle with RTL
- First-run onboarding is **not** in this React app yet — exploration lives as a standalone HTML mock only (`media/trail-app/onboarding-path-walk.html` in Project context)
- Optional Supabase: anon read of **`places` where `status = 'published'`** with start/end map coords and optional **`follow_path`** (dense Leaflet polyline). Falls back to start → amenities → end, then stubs.
- First dense example: IRONMAN Oman Muscat (`experience-oman-ironman-oman-muscat`) — see `src/data/paths/` + `supabase/20261212_places_follow_path.sql`
- Does **not** query `place_safety` / admin ownership / DA notes
- `noindex` + prototype banner

## Run locally

```bash
cd apps/trail-app
cp .env.example .env.local   # optional — fill anon key for live published places
npm install
npm run dev
```

Open the URL Vite prints (default **http://localhost:5174**).

```bash
npm run build
npm run preview   # :4174
```

## Private preview (Vercel) — optional

1. Create a **new** Vercel project pointed at this repo with **Root Directory** = `apps/trail-app`
2. Set `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` on that project if you want live published places
3. Use **Preview** deployments only
4. **Do not** assign the production domain / alias `darboha.vercel.app` to this project
5. Prefer a distinct project name such as `darboha-trail-app-prototype`

Marketing stays on its existing project/deploy path, unchanged by this folder.

## Routes

| Path | Screen |
|------|--------|
| `/` | Catalog (live + stubs) |
| `/trail/:slug` | Detail before follow |
| `/follow/:slug` | Map follow mode |
