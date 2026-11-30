import type { Place, RoleKey } from './types'

/** Role-relevant inbox kinds for in-admin unread badges (no email). */
export type UnreadKind =
  | 'awaiting_safety'
  | 'needs_changes'
  | 'ready'
  | 'da_notes'

export type PlaceReadReceipt = {
  placeId: string
  kind: UnreadKind
  readAt: string
}

export type UnreadBadges = {
  awaiting_safety: number
  needs_changes: number
  ready: number
  da_notes: number
  total: number
  /** placeId → unread kinds for that place */
  byPlace: Record<string, UnreadKind[]>
}

const EMPTY: UnreadBadges = {
  awaiting_safety: 0,
  needs_changes: 0,
  ready: 0,
  da_notes: 0,
  total: 0,
  byPlace: {},
}

export function emptyUnreadBadges(): UnreadBadges {
  return { ...EMPTY, byPlace: {} }
}

/** Which kinds each role should see in badges. */
export function relevantKindsForRole(roleKey: RoleKey): UnreadKind[] {
  switch (roleKey) {
    case 'safety':
    case 'cfo':
      return ['awaiting_safety']
    case 'ceo':
      return ['awaiting_safety', 'ready']
    case 'da1':
    case 'da2':
      return ['needs_changes', 'da_notes']
    default:
      return []
  }
}

function hasDaNotes(place: Place): boolean {
  return (
    place.daNotesEn.trim().length > 0 || place.daNotesAr.trim().length > 0
  )
}

function eventTimeForKind(place: Place, kind: UnreadKind): string | null {
  if (kind === 'da_notes') {
    if (!hasDaNotes(place)) return null
    return place.daNotesUpdatedAt ?? place.updatedAt
  }
  if (kind === 'awaiting_safety' && place.status === 'awaiting_safety') {
    return place.updatedAt
  }
  if (kind === 'needs_changes' && place.status === 'needs_changes') {
    return place.updatedAt
  }
  if (kind === 'ready' && place.status === 'ready') {
    return place.updatedAt
  }
  return null
}

function isUnread(
  place: Place,
  kind: UnreadKind,
  reads: PlaceReadReceipt[],
): boolean {
  const eventAt = eventTimeForKind(place, kind)
  if (!eventAt) return false
  const receipt = reads.find(
    (r) => r.placeId === place.id && r.kind === kind,
  )
  if (!receipt) return true
  return new Date(eventAt).getTime() > new Date(receipt.readAt).getTime()
}

/** Compute badge counts + per-place unread kinds for the signed-in role. */
export function computeUnreadBadges(
  roleKey: RoleKey,
  places: Place[],
  reads: PlaceReadReceipt[],
): UnreadBadges {
  const kinds = relevantKindsForRole(roleKey)
  if (kinds.length === 0) return emptyUnreadBadges()

  const counts: Omit<UnreadBadges, 'total' | 'byPlace'> = {
    awaiting_safety: 0,
    needs_changes: 0,
    ready: 0,
    da_notes: 0,
  }
  const byPlace: Record<string, UnreadKind[]> = {}

  for (const place of places) {
    const unreadHere: UnreadKind[] = []
    for (const kind of kinds) {
      if (!isUnread(place, kind, reads)) continue
      counts[kind] += 1
      unreadHere.push(kind)
    }
    if (unreadHere.length > 0) byPlace[place.id] = unreadHere
  }

  return {
    ...counts,
    total:
      counts.awaiting_safety +
      counts.needs_changes +
      counts.ready +
      counts.da_notes,
    byPlace,
  }
}

/**
 * Kinds to mark read when opening a place detail for this role.
 * Only marks kinds that currently apply to the place.
 */
export function kindsToMarkOnOpen(
  roleKey: RoleKey,
  place: Place,
): UnreadKind[] {
  return relevantKindsForRole(roleKey).filter(
    (kind) => eventTimeForKind(place, kind) !== null,
  )
}

/** Nav path → which unread counts to sum for the badge on that link. */
export function navBadgeCount(
  to: string,
  roleKey: RoleKey,
  badges: UnreadBadges,
): number {
  if (roleKey === 'safety' && to === '/admin/safety') {
    return badges.awaiting_safety
  }
  if (roleKey === 'cfo' && to === '/admin/cfo/places') {
    return badges.awaiting_safety
  }
  if (roleKey === 'ceo') {
    if (to === '/admin/ceo') {
      return badges.awaiting_safety + badges.ready
    }
    if (to === '/admin/ceo/places') {
      return badges.ready
    }
  }
  if (
    (roleKey === 'da1' || roleKey === 'da2') &&
    (to === '/admin/da' || to === '/admin/da/team')
  ) {
    // Both DA navs share the same pool; show full DA unread on My places only
    // so the sidebar doesn't double-count visually.
    if (to === '/admin/da') {
      return badges.needs_changes + badges.da_notes
    }
  }
  return 0
}

export function formatBadgeCount(n: number): string {
  if (n <= 0) return ''
  if (n > 99) return '99+'
  return String(n)
}
