/** Public place URL helpers — prefer readable name slug; fall back to ID. */

export type PlaceUrlFields = {
  id: string
  slug?: string | null
  nameEn?: string | null
}

/** Turn an English place name into a URL-safe slug (empty if not useful). */
export function slugifyPlaceName(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return slug
}

/** Canonical public path: `/places/:slug` when set, else `/places/:id`. */
export function placePath(place: PlaceUrlFields): string {
  const slug = place.slug?.trim() || slugifyPlaceName(place.nameEn ?? '')
  if (slug) return `/places/${slug}`
  return `/places/${place.id}`
}

export function placeAbsoluteUrl(place: PlaceUrlFields): string {
  const origin = 'https://darboha.vercel.app'
  return `${origin}${placePath(place)}`
}

export function isUuidParam(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  )
}

/**
 * Build sitemap `<url>` blocks for published places.
 * Empty input → empty string (home-only sitemap stays valid).
 */
export function buildPlaceSitemapEntries(
  places: PlaceUrlFields[],
  origin = 'https://darboha.vercel.app',
): string {
  if (places.length === 0) return ''

  return places
    .map((place) => {
      const path = placePath(place)
      const loc = `${origin}${path}`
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
    .join('\n')
}

/** Full sitemap XML: home + published place URLs (places may be empty). */
export function buildSitemapXml(
  places: PlaceUrlFields[] = [],
  origin = 'https://darboha.vercel.app',
): string {
  const home = `  <url>
    <loc>${origin}/</loc>
    <xhtml:link
      rel="alternate"
      hreflang="en"
      href="${origin}/?lang=en"
    />
    <xhtml:link
      rel="alternate"
      hreflang="ar"
      href="${origin}/?lang=ar"
    />
    <xhtml:link
      rel="alternate"
      hreflang="x-default"
      href="${origin}/"
    />
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>`

  const placeEntries = buildPlaceSitemapEntries(places, origin)
  const body = placeEntries ? `${home}\n${placeEntries}` : home

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml"
>
${body}
</urlset>
`
}
