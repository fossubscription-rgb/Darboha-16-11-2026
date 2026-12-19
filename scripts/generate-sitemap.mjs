/**
 * Rebuild public/sitemap.xml (+ site/sitemap.xml when present) from
 * published places. Empty catalogue → home-only sitemap (valid).
 *
 * Usage:
 *   VITE_SUPABASE_URL=… VITE_SUPABASE_ANON_KEY=… node scripts/generate-sitemap.mjs
 *
 * Or with .env.local already loaded by the shell.
 */
import { writeFileSync, existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')

function loadEnvLocal() {
  const path = join(root, '.env.local')
  if (!existsSync(path)) return
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq < 0) continue
    const key = trimmed.slice(0, eq).trim()
    const value = trimmed.slice(eq + 1).trim()
    if (!process.env[key]) process.env[key] = value
  }
}

loadEnvLocal()

const ORIGIN = 'https://darboha.vercel.app'
const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_ANON_KEY

function slugify(name) {
  return String(name || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function placePath(place) {
  const slug = (place.slug && String(place.slug).trim()) || slugify(place.name_en)
  if (slug) return `/places/${slug}`
  return `/places/${place.id}`
}

function staticPageBlock(path, priority = '0.8') {
  const loc = `${ORIGIN}${path}`
  return `  <url>
    <loc>${loc}</loc>
    <xhtml:link
      rel="alternate"
      hreflang="en"
      href="${loc}?lang=en"
    />
    <xhtml:link
      rel="alternate"
      hreflang="ar"
      href="${loc}?lang=ar"
    />
    <xhtml:link
      rel="alternate"
      hreflang="x-default"
      href="${loc}"
    />
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`
}

function buildXml(places) {
  const home = staticPageBlock('/', '1.0')
  const marketing = [
    staticPageBlock('/Healthandsafety', '0.85'),
    staticPageBlock('/Howitworks', '0.85'),
    staticPageBlock('/Roadmap', '0.8'),
  ]

  const placeBlocks = places.map((place) => {
    const loc = `${ORIGIN}${placePath(place)}`
    return `  <url>
    <loc>${loc}</loc>
    <xhtml:link
      rel="alternate"
      hreflang="en"
      href="${loc}?lang=en"
    />
    <xhtml:link
      rel="alternate"
      hreflang="ar"
      href="${loc}?lang=ar"
    />
    <xhtml:link
      rel="alternate"
      hreflang="x-default"
      href="${loc}"
    />
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`
  })

  const body = [home, ...marketing, ...placeBlocks].join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml"
>
${body}
</urlset>
`
}

async function fetchPublished() {
  if (!url || !key) {
    console.warn('No Supabase env — writing home-only sitemap.')
    return []
  }
  const endpoint = `${url.replace(/\/$/, '')}/rest/v1/places?select=id,slug,name_en&status=eq.published&order=updated_at.desc`
  const res = await fetch(endpoint, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
    },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Supabase places fetch failed: ${res.status} ${text}`)
  }
  return res.json()
}

const places = await fetchPublished()
const xml = buildXml(places)
const targets = [join(root, 'public/sitemap.xml')]
if (existsSync(join(root, 'site'))) {
  targets.push(join(root, 'site/sitemap.xml'))
}
for (const target of targets) {
  writeFileSync(target, xml)
  console.log(`Wrote ${target} (${places.length} published place URL(s))`)
}
