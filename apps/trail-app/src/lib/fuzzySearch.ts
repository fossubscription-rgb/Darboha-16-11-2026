/**
 * Lightweight fuzzy match for trail search — typos, spacing, and keyword aliases.
 * No dependency; good enough for a small catalog.
 */

const KEYWORD_ALIASES: Record<string, string[]> = {
  // Trip types / terrain
  wadi: ['wady', 'wade', 'وادي', 'واديًا'],
  coast: ['coastal', 'beach', 'shore', 'sea', 'seaside', 'ساحل', 'شاطئ', 'بحر'],
  hike: ['hiking', 'trek', 'trekking', 'walk', 'trail', 'مشي', 'درب', 'نزهة'],
  // Places / known trails
  muscat: ['muskut', 'muscut', 'maskat', 'مسقط'],
  qurum: ['qurum', 'qurm', 'korum', 'قورم'],
  ironman: ['iron man', 'iron-man', 'ايرونمان', 'آيرونمان'],
  oman: ['عمان', 'عُمان'],
  // Difficulty
  easy: ['eas', 'beginner', 'سهل'],
  moderate: ['medium', 'modrate', 'moderete', 'متوسط'],
  hard: ['dificult', 'difficult', 'tough', 'صعب'],
  expert: ['advanced', 'pro', 'خبير'],
}

function stripDiacritics(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
}

export function normalizeSearchText(s: string): string {
  return stripDiacritics(s)
    .toLowerCase()
    .replace(/[_/\\|+]+/g, ' ')
    .replace(/[^a-z0-9\u0600-\u06ff\s-]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j]
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + cost)
      prev = tmp
    }
  }
  return row[b.length]
}

function maxEditDistance(tokenLen: number): number {
  if (tokenLen <= 3) return 1
  if (tokenLen <= 6) return 2
  return 3
}

/** Expand query tokens with known aliases (both directions). */
function expandToken(token: string): string[] {
  const out = new Set<string>([token])
  for (const [canon, aliases] of Object.entries(KEYWORD_ALIASES)) {
    const bucket = [canon, ...aliases].map(normalizeSearchText)
    if (bucket.some((a) => a === token || a.includes(token) || token.includes(a))) {
      for (const a of bucket) out.add(a)
    }
  }
  return [...out]
}

function tokenMatchesHay(token: string, hayTokens: string[], hayJoined: string): boolean {
  if (!token) return true
  if (hayJoined.includes(token)) return true

  const candidates = expandToken(token)
  for (const cand of candidates) {
    if (hayJoined.includes(cand)) return true
    for (const ht of hayTokens) {
      if (ht.includes(cand) || cand.includes(ht)) return true
      const dist = levenshtein(cand, ht)
      if (dist <= maxEditDistance(Math.min(cand.length, ht.length))) return true
    }
  }
  return false
}

/**
 * True when query roughly matches haystack (substring, alias, or typo-tolerant tokens).
 */
export function fuzzyIncludes(haystack: string, query: string): boolean {
  const q = normalizeSearchText(query)
  if (!q) return true
  const hay = normalizeSearchText(haystack)
  if (!hay) return false
  if (hay.includes(q)) return true

  const qTokens = q.split(' ').filter(Boolean)
  const hayTokens = hay.split(' ').filter(Boolean)
  if (!qTokens.length) return true

  // Every query token must match something in the haystack (AND).
  return qTokens.every((tok) => tokenMatchesHay(tok, hayTokens, hay))
}

/** Soft ranking: lower is better. Used to sort fuzzy hits. */
export function fuzzyScore(haystack: string, query: string): number {
  const q = normalizeSearchText(query)
  const hay = normalizeSearchText(haystack)
  if (!q) return 0
  if (hay.startsWith(q)) return 0
  if (hay.includes(q)) return 1
  if (!fuzzyIncludes(haystack, query)) return 999
  const qTokens = q.split(' ').filter(Boolean)
  const hayTokens = hay.split(' ').filter(Boolean)
  let score = 10
  for (const tok of qTokens) {
    let best = 8
    for (const ht of hayTokens) {
      if (ht === tok) best = Math.min(best, 2)
      else if (ht.includes(tok) || tok.includes(ht)) best = Math.min(best, 3)
      else best = Math.min(best, 4 + levenshtein(tok, ht))
    }
    score += best
  }
  return score
}
