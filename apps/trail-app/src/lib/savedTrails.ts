const KEY = 'darboha.trail-app.saved-slugs'

export function loadSavedSlugs(): Set<string> {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return new Set()
    return new Set(parsed.filter((s): s is string => typeof s === 'string'))
  } catch {
    return new Set()
  }
}

export function persistSavedSlugs(slugs: Set<string>) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...slugs]))
  } catch {
    // ignore quota / private mode
  }
}

export function toggleSavedSlug(slug: string): boolean {
  const set = loadSavedSlugs()
  if (set.has(slug)) set.delete(slug)
  else set.add(slug)
  persistSavedSlugs(set)
  return set.has(slug)
}

export function isSlugSaved(slug: string): boolean {
  return loadSavedSlugs().has(slug)
}
