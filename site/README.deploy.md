Static production bundle for Darboha (marketing + admin SPA).

## Deploy rule (critical)

`vercel.json` **must** be present in the Vercel deployment **source** files when using
`buildCommand: node fetch-assemble.js` + `outputDirectory: "."`.

If `vercel.json` is only copied into the **output** by assemble, Vercel serves it as a
static file but does **not** apply SPA rewrites. Symptom: `/` → 200, `/admin` →
`x-vercel-error: NOT_FOUND`.

Always upload at least: `vercel.json`, `fetch-assemble.js` (or equivalent),
`package.json`, and a seed `index.html`.
