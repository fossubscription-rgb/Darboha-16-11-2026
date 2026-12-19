import { getAdminToken, setAdminToken, supabase } from '../lib/supabase'
import { ensurePlaceSlug } from '../lib/publicPlaces'
import { formatPlaceOwner } from './constants'
import { normalizePlacePhotos } from './photos'
import { sortPhotosCoverFirst } from './store'
import type { PlaceReadReceipt, UnreadKind } from './unread'
import type {
  ActivityItem,
  FinanceDraft,
  FinanceStatus,
  Member,
  Place,
  PlaceAmenity,
  PlacePhoto,
  PlaceStatus,
  RoleKey,
  Session,
  VehicleAccess,
  VehicleAccessValue,
} from './types'

export type WaitlistRow = {
  id: string
  email: string
  createdAt: string
}

export type AdminBundle = {
  members: Member[]
  places: Place[]
  finance: FinanceDraft[]
  activity: ActivityItem[]
  waitlist: WaitlistRow[]
  placeReads: PlaceReadReceipt[]
}

type PlaceRow = {
  id: string
  created_by: string
  status: PlaceStatus
  slug: string | null
  name_en: string
  name_ar: string
  summary_en: string
  summary_ar: string
  region: string
  difficulty: string
  season_from: number | null
  season_to: number | null
  distance_km: string
  duration_text: string
  start_place_en: string
  start_place_ar: string
  end_place_en: string
  end_place_ar: string
  nearby_amenities: PlaceAmenity[] | null
  amenities_notes_en: string
  amenities_notes_ar: string
  fragile: boolean
  vehicle_access: VehicleAccess | null
  access_notes_en: string
  access_notes_ar: string
  trailhead_notes_en: string
  trailhead_notes_ar: string
  photos: PlacePhoto[] | null
  updated_at: string
  team_roles?:
    | { display_name: string; role_key?: string }
    | { display_name: string; role_key?: string }[]
    | null
  place_da_notes?:
    | {
        notes_en: string
        notes_ar: string
        updated_at: string | null
      }
    | {
        notes_en: string
        notes_ar: string
        updated_at: string | null
      }[]
    | null
  place_safety_notes?:
    | {
        notes_en: string
        notes_ar: string
        updated_at: string | null
      }
    | {
        notes_en: string
        notes_ar: string
        updated_at: string | null
      }[]
    | null
  place_safety?:
    | {
        hazards: string
        heat: string
        flood: string
        water: string
        signal: string
        emergency: string
        when_not_to_go: string
        kit: string
        emergency_contacts: string
        nearest_clinic: string
        nearest_clinic_place_id: string
        nearest_clinic_lat: number | null
        nearest_clinic_lng: number | null
        nearest_clinic_maps_url: string
        notes_en: string
        notes_ar: string
        completed: boolean
      }
    | {
        hazards: string
        heat: string
        flood: string
        water: string
        signal: string
        emergency: string
        when_not_to_go: string
        kit: string
        emergency_contacts: string
        nearest_clinic: string
        nearest_clinic_place_id: string
        nearest_clinic_lat: number | null
        nearest_clinic_lng: number | null
        nearest_clinic_maps_url: string
        notes_en: string
        notes_ar: string
        completed: boolean
      }[]
    | null
}

type MemberRow = {
  id: string
  role_key: RoleKey | 'social'
  display_name: string
  job_title: string
  is_active: boolean
  has_admin: boolean
  worked_this_week: boolean
}

type FinanceRow = {
  id: string
  created_by: string
  category: string
  who_for: string
  description: string
  amount_omr: string
  status: FinanceStatus
  updated_at: string
}

type ActivityRow = {
  id: string
  actor_label: string
  action: string
  summary: string
  created_at: string
}

function requireClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    )
  }
  return supabase
}

function mapPlace(row: PlaceRow): Place {
  const safetyRaw = row.place_safety
  const safety = Array.isArray(safetyRaw) ? safetyRaw[0] : safetyRaw
  const ownerRaw = row.team_roles
  const owner = Array.isArray(ownerRaw) ? ownerRaw[0] : ownerRaw
  const notesRaw = row.place_da_notes
  const daNotes = Array.isArray(notesRaw) ? notesRaw[0] : notesRaw
  const safetyNotesRaw = row.place_safety_notes
  const safetyRoleNotes = Array.isArray(safetyNotesRaw)
    ? safetyNotesRaw[0]
    : safetyNotesRaw
  return {
    id: row.id,
    createdBy: row.created_by,
    ownerLabel: formatPlaceOwner(owner?.display_name, owner?.role_key),
    ownerRoleKey: owner?.role_key,
    status: row.status,
    slug: row.slug?.trim() || null,
    nameEn: row.name_en,
    nameAr: row.name_ar,
    summaryEn: row.summary_en,
    summaryAr: row.summary_ar,
    region: row.region,
    difficulty: row.difficulty,
    seasonFrom: row.season_from,
    seasonTo: row.season_to,
    distanceKm: row.distance_km,
    durationText: row.duration_text,
    startPlaceEn: row.start_place_en ?? '',
    startPlaceAr: row.start_place_ar ?? '',
    endPlaceEn: row.end_place_en ?? '',
    endPlaceAr: row.end_place_ar ?? '',
    nearbyAmenities: Array.isArray(row.nearby_amenities)
      ? row.nearby_amenities.map((a) => ({
          id: a.id || crypto.randomUUID(),
          kind: a.kind || 'other',
          nameEn: a.nameEn || '',
          nameAr: a.nameAr || '',
          placeId: a.placeId || '',
          lat: typeof a.lat === 'number' ? a.lat : null,
          lng: typeof a.lng === 'number' ? a.lng : null,
          mapsUrl: a.mapsUrl || '',
          notesEn: a.notesEn,
          notesAr: a.notesAr,
        }))
      : [],
    amenitiesNotesEn: row.amenities_notes_en ?? '',
    amenitiesNotesAr: row.amenities_notes_ar ?? '',
    fragile: row.fragile,
    vehicleAccess: (row.vehicle_access ?? '') as VehicleAccessValue,
    accessNotesEn: row.access_notes_en,
    accessNotesAr: row.access_notes_ar,
    trailheadNotesEn: row.trailhead_notes_en,
    trailheadNotesAr: row.trailhead_notes_ar,
    photos: sortPhotosCoverFirst(
      normalizePlacePhotos(Array.isArray(row.photos) ? row.photos : []),
    ),
    daNotesEn: daNotes?.notes_en ?? '',
    daNotesAr: daNotes?.notes_ar ?? '',
    daNotesUpdatedAt: daNotes?.updated_at ?? null,
    safetyRoleNotesEn: safetyRoleNotes?.notes_en ?? '',
    safetyRoleNotesAr: safetyRoleNotes?.notes_ar ?? '',
    safetyRoleNotesUpdatedAt: safetyRoleNotes?.updated_at ?? null,
    safety: {
      hazards: safety?.hazards ?? '',
      heat: safety?.heat ?? '',
      flood: safety?.flood ?? '',
      water: safety?.water ?? '',
      signal: safety?.signal ?? '',
      emergency: safety?.emergency ?? '',
      whenNotToGo: safety?.when_not_to_go ?? '',
      kit: safety?.kit ?? '',
      emergencyContacts: safety?.emergency_contacts ?? '',
      nearestClinic: safety?.nearest_clinic ?? '',
      nearestClinicPlaceId: safety?.nearest_clinic_place_id ?? '',
      nearestClinicLat:
        typeof safety?.nearest_clinic_lat === 'number'
          ? safety.nearest_clinic_lat
          : null,
      nearestClinicLng:
        typeof safety?.nearest_clinic_lng === 'number'
          ? safety.nearest_clinic_lng
          : null,
      nearestClinicMapsUrl: safety?.nearest_clinic_maps_url ?? '',
      notesEn: safety?.notes_en ?? '',
      notesAr: safety?.notes_ar ?? '',
      completed: safety?.completed ?? false,
    },
    updatedAt: row.updated_at,
  }
}

function placeToRow(place: Place) {
  const slug = ensurePlaceSlug({
    id: place.id,
    slug: place.slug,
    nameEn: place.nameEn,
    status: place.status,
  })
  return {
    id: place.id,
    created_by: place.createdBy,
    status: place.status,
    slug,
    name_en: place.nameEn,
    name_ar: place.nameAr,
    summary_en: place.summaryEn,
    summary_ar: place.summaryAr,
    region: place.region,
    difficulty: place.difficulty,
    season_from: place.seasonFrom,
    season_to: place.seasonTo,
    distance_km: place.distanceKm,
    duration_text: place.durationText,
    start_place_en: place.startPlaceEn,
    start_place_ar: place.startPlaceAr,
    end_place_en: place.endPlaceEn,
    end_place_ar: place.endPlaceAr,
    nearby_amenities: place.nearbyAmenities,
    amenities_notes_en: place.amenitiesNotesEn,
    amenities_notes_ar: place.amenitiesNotesAr,
    fragile: place.fragile,
    vehicle_access: place.vehicleAccess || null,
    access_notes_en: place.accessNotesEn,
    access_notes_ar: place.accessNotesAr,
    trailhead_notes_en: place.trailheadNotesEn,
    trailhead_notes_ar: place.trailheadNotesAr,
    photos: sortPhotosCoverFirst(normalizePlacePhotos(place.photos)),
    updated_at: place.updatedAt,
  }
}

function mapMember(row: MemberRow): Member {
  return {
    id: row.id,
    roleKey: row.role_key,
    displayName: row.display_name,
    jobTitle: row.job_title,
    password: '',
    isActive: row.is_active,
    hasAdmin: row.has_admin,
    workedThisWeek: row.worked_this_week,
  }
}

function mapFinance(row: FinanceRow): FinanceDraft {
  return {
    id: row.id,
    createdBy: row.created_by,
    category: row.category,
    whoFor: row.who_for,
    description: row.description,
    amountOmr: row.amount_omr,
    status: row.status,
    updatedAt: row.updated_at,
  }
}

function financeToRow(draft: FinanceDraft) {
  return {
    id: draft.id,
    created_by: draft.createdBy,
    category: draft.category,
    who_for: draft.whoFor,
    description: draft.description,
    amount_omr: draft.amountOmr,
    status: draft.status,
    updated_at: draft.updatedAt,
  }
}

export async function loginWithPasswordApi(
  password: string,
): Promise<Session | null> {
  const client = requireClient()
  const { data, error } = await client.rpc('admin_login', {
    p_password: password.trim(),
  })
  if (error) throw error
  const result = data as {
    ok?: boolean
    token?: string
    memberId?: string
    roleKey?: RoleKey
    displayName?: string
  } | null
  if (!result?.ok || !result.token || !result.memberId || !result.roleKey) {
    return null
  }
  setAdminToken(result.token)
  return {
    memberId: result.memberId,
    roleKey: result.roleKey,
    displayName: result.displayName ?? result.roleKey,
    token: result.token,
  }
}

export async function logoutApi() {
  const client = supabase
  const token = getAdminToken()
  if (client && token) {
    try {
      await client.rpc('admin_logout')
    } catch {
      /* ignore */
    }
  }
  setAdminToken(null)
}

export async function logActivityApi(action: string, summary: string) {
  const client = requireClient()
  const { error } = await client.rpc('admin_log_activity', {
    p_action: action,
    p_summary: summary,
  })
  if (error) throw error
}

export async function fetchAdminBundle(
  roleKey: RoleKey,
): Promise<AdminBundle> {
  const client = requireClient()

  const membersQuery = client
    .from('team_roles')
    .select(
      'id, role_key, display_name, job_title, is_active, has_admin, worked_this_week',
    )
    .order('display_name')

  const placesQuery = client
    .from('places')
    .select(
      `id, created_by, status, slug, name_en, name_ar, summary_en, summary_ar, region, difficulty,
       season_from, season_to, distance_km, duration_text,
       start_place_en, start_place_ar, end_place_en, end_place_ar,
       nearby_amenities, amenities_notes_en, amenities_notes_ar,
       fragile, vehicle_access,
       access_notes_en, access_notes_ar, trailhead_notes_en, trailhead_notes_ar, photos, updated_at,
       team_roles!places_created_by_fkey(display_name, role_key),
       place_safety(*),
       place_da_notes(notes_en, notes_ar, updated_at),
       place_safety_notes(notes_en, notes_ar, updated_at)`,
    )
    .order('updated_at', { ascending: false })

  const [membersRes, placesRes] = await Promise.all([
    membersQuery,
    placesQuery,
  ])

  if (membersRes.error) throw membersRes.error
  if (placesRes.error) throw placesRes.error

  let finance: FinanceDraft[] = []
  let activity: ActivityItem[] = []
  let waitlist: WaitlistRow[] = []

  if (roleKey === 'ceo' || roleKey === 'cfo') {
    const financeRes = await client
      .from('cfo_drafts')
      .select(
        'id, created_by, category, who_for, description, amount_omr, status, updated_at',
      )
      .order('updated_at', { ascending: false })
    if (financeRes.error) throw financeRes.error
    finance = (financeRes.data as FinanceRow[]).map(mapFinance)

    const activityRes = await client
      .from('activity_log')
      .select('id, actor_label, action, summary, created_at')
      .order('created_at', { ascending: false })
      .limit(100)
    if (activityRes.error) throw activityRes.error
    activity = (activityRes.data as ActivityRow[]).map((row) => ({
      id: row.id,
      actor: row.actor_label,
      action: row.action,
      summary: row.summary,
      createdAt: row.created_at,
    }))
  }

  if (roleKey === 'ceo') {
    const waitRes = await client
      .from('waitlist')
      .select('id, email, created_at')
      .order('created_at', { ascending: false })
    if (waitRes.error) throw waitRes.error
    waitlist = (waitRes.data ?? []).map((row) => ({
      id: row.id as string,
      email: row.email as string,
      createdAt: row.created_at as string,
    }))
  }

  const readsRes = await client
    .from('admin_place_reads')
    .select('place_id, kind, read_at')
  if (readsRes.error) throw readsRes.error
  const placeReads: PlaceReadReceipt[] = (readsRes.data ?? []).flatMap(
    (row) => {
      const kind = row.kind as UnreadKind
      if (
        kind !== 'awaiting_safety' &&
        kind !== 'needs_changes' &&
        kind !== 'ready' &&
        kind !== 'da_notes'
      ) {
        return []
      }
      return [
        {
          placeId: row.place_id as string,
          kind,
          readAt: row.read_at as string,
        },
      ]
    },
  )

  return {
    members: (membersRes.data as MemberRow[]).map(mapMember),
    places: (placesRes.data as unknown as PlaceRow[]).map(mapPlace),
    finance,
    activity,
    waitlist,
    placeReads,
  }
}

/** Persist that the current admin has seen role-relevant kinds on a place. */
export async function markPlaceReadApi(
  placeId: string,
  kinds: UnreadKind[],
): Promise<void> {
  if (!placeId || kinds.length === 0) return
  const client = requireClient()
  const { data, error } = await client.rpc('admin_mark_place_read', {
    p_place_id: placeId,
    p_kinds: kinds,
  })
  if (error) {
    throw new Error(apiErrorMessage(error, 'Could not mark place as read'))
  }
  const result = data as { ok?: boolean; marked?: number } | null
  if (result && result.ok === false) {
    throw new Error('Could not mark place as read')
  }
}

function apiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message
    if (typeof message === 'string' && message.trim()) return message
  }
  return fallback
}

/**
 * Persist a place row. Prefer UPDATE for existing ids so RLS UPDATE policies
 * apply (CEO / coworker DA edits). A blind upsert also evaluates INSERT
 * WITH CHECK (`created_by = current admin`), which blocks editing another
 * member's place even when UPDATE is allowed.
 */
export async function upsertPlaceApi(place: Place) {
  const client = requireClient()
  const row = placeToRow(place)

  const { data, error: updateError } = await client
    .from('places')
    .update(row)
    .eq('id', place.id)
    .select('id')

  if (updateError) {
    throw new Error(apiErrorMessage(updateError, 'Place update failed'))
  }
  if (data && data.length > 0) return

  const { error: insertError } = await client.from('places').insert(row)
  if (insertError) {
    throw new Error(apiErrorMessage(insertError, 'Place create failed'))
  }
}

/**
 * CFO/VP (and optionally Safety/CEO) status-only patch — avoids full place
 * upsert so RLS column guard for CFO stays clean.
 */
export async function patchPlaceStatusApi(
  placeId: string,
  status: PlaceStatus,
) {
  const client = requireClient()
  const { data, error } = await client
    .from('places')
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq('id', placeId)
    .select('id')

  if (error) {
    throw new Error(apiErrorMessage(error, 'Status update failed'))
  }
  if (!data || data.length === 0) {
    throw new Error('Place not found or status update not permitted')
  }
}

/** CEO / CFO bilingual notes for DAs. */
export async function upsertPlaceDaNotesApi(
  placeId: string,
  notesEn: string,
  notesAr: string,
  actorId: string,
) {
  const client = requireClient()
  const { error } = await client.from('place_da_notes').upsert({
    place_id: placeId,
    notes_en: notesEn,
    notes_ar: notesAr,
    updated_by: actorId,
    updated_at: new Date().toISOString(),
  })
  if (error) {
    throw new Error(apiErrorMessage(error, 'Notes save failed'))
  }
}

/** CEO / Safety bilingual notes for the Safety role (admin-only). */
export async function upsertPlaceSafetyNotesApi(
  placeId: string,
  notesEn: string,
  notesAr: string,
  actorId: string,
) {
  const client = requireClient()
  const { error } = await client.from('place_safety_notes').upsert({
    place_id: placeId,
    notes_en: notesEn,
    notes_ar: notesAr,
    updated_by: actorId,
    updated_at: new Date().toISOString(),
  })
  if (error) {
    throw new Error(apiErrorMessage(error, 'Safety notes save failed'))
  }
}

export async function upsertPlaceSafetyApi(place: Place, actorId: string) {
  const client = requireClient()
  const { error } = await client.from('place_safety').upsert({
    place_id: place.id,
    hazards: place.safety.hazards,
    heat: place.safety.heat,
    flood: place.safety.flood,
    water: place.safety.water,
    signal: place.safety.signal,
    emergency: place.safety.emergency,
    when_not_to_go: place.safety.whenNotToGo,
    kit: place.safety.kit,
    emergency_contacts: place.safety.emergencyContacts,
    nearest_clinic: place.safety.nearestClinic,
    nearest_clinic_place_id: place.safety.nearestClinicPlaceId,
    nearest_clinic_lat: place.safety.nearestClinicLat,
    nearest_clinic_lng: place.safety.nearestClinicLng,
    nearest_clinic_maps_url: place.safety.nearestClinicMapsUrl,
    notes_en: place.safety.notesEn,
    notes_ar: place.safety.notesAr,
    completed: place.safety.completed,
    updated_by: actorId,
  })
  if (error) {
    throw new Error(apiErrorMessage(error, 'Safety save failed'))
  }
}

export async function deletePlaceApi(id: string) {
  const client = requireClient()
  const { error } = await client.from('places').delete().eq('id', id)
  if (error) throw error
}

/** Eligible place owners: active CEO / DA teammates. */
export function canOwnPlace(member: Member): boolean {
  return (
    member.isActive &&
    (member.roleKey === 'ceo' ||
      member.roleKey === 'da1' ||
      member.roleKey === 'da2')
  )
}

/**
 * Transfer place ownership (created_by). CEO and DAs only — enforced by
 * trigger `places_lock_created_by`. Updates Whose work via team_roles join
 * on the next fetch.
 */
export async function transferPlaceOwnershipApi(
  placeId: string,
  newOwnerId: string,
) {
  const client = requireClient()
  const { data, error } = await client
    .from('places')
    .update({
      created_by: newOwnerId,
      updated_at: new Date().toISOString(),
    })
    .eq('id', placeId)
    .select('id, created_by')

  if (error) {
    throw new Error(apiErrorMessage(error, 'Ownership transfer failed'))
  }
  if (!data || data.length === 0) {
    throw new Error('Place not found or transfer not permitted')
  }
}

export async function upsertFinanceApi(draft: FinanceDraft) {
  const client = requireClient()
  const { error } = await client.from('cfo_drafts').upsert(financeToRow(draft))
  if (error) throw error
}

export async function updateMemberMetaApi(
  id: string,
  patch: { jobTitle?: string; isActive?: boolean; displayName?: string },
) {
  const client = requireClient()
  const row: Record<string, unknown> = {}
  if (patch.jobTitle !== undefined) row.job_title = patch.jobTitle
  if (patch.isActive !== undefined) row.is_active = patch.isActive
  if (patch.displayName !== undefined) row.display_name = patch.displayName
  const { error } = await client.from('team_roles').update(row).eq('id', id)
  if (error) throw error
}

export async function setMemberPasswordApi(id: string, password: string) {
  const client = requireClient()
  const { data, error } = await client.rpc('admin_set_password', {
    p_role_id: id,
    p_new_password: password,
  })
  if (error) throw error
  const result = data as { ok?: boolean; error?: string } | null
  if (!result?.ok) {
    throw new Error(result?.error ?? 'password_update_failed')
  }
}

export async function joinWaitlistApi(email: string) {
  const client = requireClient()
  const { data, error } = await client.rpc('join_waitlist', {
    p_email: email.trim().toLowerCase(),
  })
  if (error) throw error
  const result = data as { ok?: boolean; error?: string } | null
  if (!result?.ok) {
    throw new Error(result?.error ?? 'waitlist_failed')
  }
}

export type AlertEmails = {
  hseEmail: string
  ceoEmail: string
  cfoEmail: string
}

export async function fetchAlertEmailsApi(): Promise<AlertEmails> {
  const client = requireClient()
  const { data, error } = await client
    .from('admin_settings')
    .select('hse_email, ceo_email, cfo_email')
    .eq('id', 'default')
    .maybeSingle()
  if (error) throw error
  return {
    hseEmail: (data?.hse_email as string | undefined) ?? '',
    ceoEmail: (data?.ceo_email as string | undefined) ?? '',
    cfoEmail: (data?.cfo_email as string | undefined) ?? '',
  }
}

export async function saveAlertEmailsApi(
  emails: AlertEmails,
  actorId: string,
): Promise<void> {
  const client = requireClient()
  const { error } = await client.from('admin_settings').upsert({
    id: 'default',
    hse_email: emails.hseEmail.trim(),
    ceo_email: emails.ceoEmail.trim(),
    cfo_email: emails.cfoEmail.trim(),
    updated_at: new Date().toISOString(),
    updated_by: actorId,
  })
  if (error) {
    throw new Error(apiErrorMessage(error, 'Could not save alert emails'))
  }
}

/**
 * Fire-and-forget status alert via Vercel /api (Resend).
 * Failures are returned as soft messages — place save already succeeded.
 */
export async function notifyPlaceStatusApi(input: {
  kind: 'awaiting_safety' | 'ready'
  placeId: string
  nameEn: string
  nameAr: string
}): Promise<{ ok: boolean; message?: string }> {
  const token = getAdminToken()
  if (!token) return { ok: false, message: 'Not signed in' }

  try {
    const res = await fetch('/api/notify-place-status', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-admin-session': token,
      },
      body: JSON.stringify(input),
    })
    const body = (await res.json().catch(() => ({}))) as {
      ok?: boolean
      skipped?: boolean
      reason?: string
      error?: string
      note?: string
      detail?: unknown
    }
    if (!res.ok) {
      const detail =
        typeof body.error === 'string'
          ? body.error
          : `HTTP ${res.status}`
      const note = typeof body.note === 'string' ? ` ${body.note}` : ''
      return { ok: false, message: `${detail}.${note}`.trim() }
    }
    if (body.skipped) {
      return { ok: true, message: body.reason || 'Alert skipped' }
    }
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : 'Could not reach /api/notify-place-status',
    }
  }
}
