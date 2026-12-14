import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAdmin } from '../AdminContext'
import {
  daCanSubmit,
  daRequiredProgress,
  safetyComplete,
  sortPhotosCoverFirst,
} from '../store'
import {
  canFullyEditCeoOwnedPlace,
  canTransferPlaceOwnership,
  DIFFICULTY_OPTIONS,
  formatPlaceOwner,
  isCeoOwnedPlace,
  isDataAnalystRole,
  MONTHS,
  SAFETY_DROPDOWNS,
} from '../constants'
import type {
  Place,
  PlaceAmenity,
  PlacePhoto,
  RoleKey,
  VehicleAccessValue,
} from '../types'
import { StatusChip } from './StatusChip'
import { ClinicMapPicker } from './ClinicMapPicker'
import { AmenityMapPicker } from './AmenityMapPicker'
import { PlacePhotoCardImage } from './PlaceCoverThumb'
import {
  deletePlacePhotoObject,
  normalizePlacePhotos,
  uploadPlacePhotoFile,
} from '../photos'
import {
  canOwnPlace,
  logActivityApi,
  notifyPlaceStatusApi,
  transferPlaceOwnershipApi,
} from '../api'

type Mode = 'da' | 'safety' | 'ceo' | 'readonly'

const VEHICLE_OPTIONS: { value: VehicleAccessValue; label: string }[] = [
  { value: '', label: 'Select…' },
  { value: 'two_wd', label: '2WD OK' },
  { value: 'four_wd', label: '4WD recommended' },
  { value: 'four_x4_recommended', label: '4x4 recommended' },
  { value: 'other', label: 'Other / walk-in' },
]

const AMENITY_KINDS: { value: PlaceAmenity['kind']; label: string }[] = [
  { value: 'cafe', label: 'Cafe / coffee' },
  { value: 'shop', label: 'Shop / services' },
  { value: 'restroom', label: 'Restroom' },
  { value: 'water', label: 'Water point' },
  { value: 'parking', label: 'Parking' },
  { value: 'other', label: 'Other' },
]

function modeFor(role: RoleKey, place: Place, _memberId: string): Mode {
  // CEO-owned places: CEO + VP/CFO full edit; Safety keeps Safety-tab;
  // DAs and everyone else are view-only on trail content.
  if (isCeoOwnedPlace(place)) {
    if (canFullyEditCeoOwnedPlace(role)) return 'ceo'
    if (role === 'safety') return 'safety'
    return 'readonly'
  }
  if (role === 'safety') return 'safety'
  if (role === 'ceo') return 'ceo'
  if (role === 'cfo') return 'readonly'
  // DAs may edit coworkers' (non-CEO) places; Whose work stays on created_by until transfer.
  if (isDataAnalystRole(role)) return 'da'
  return 'readonly'
}

export function PlaceEditor({
  placeId,
  backTo,
}: {
  placeId: string
  backTo: string
}) {
  const {
    session,
    store,
    markPlaceOpened,
    savePlace,
    setPlaceStatus,
    saveDaNotes,
    saveSafetyNotes,
    removePlace,
    refresh,
  } = useAdmin()
  const navigate = useNavigate()
  const original = store.places.find((p) => p.id === placeId)
  const [place, setPlace] = useState<Place | null>(() =>
    original ? structuredClone(original) : null,
  )
  /** Separate from place so typing notes does not trip draft autosave. */
  const [notesEn, setNotesEn] = useState(() => original?.daNotesEn ?? '')
  const [notesAr, setNotesAr] = useState(() => original?.daNotesAr ?? '')
  const [notesUpdatedAt, setNotesUpdatedAt] = useState<string | null>(
    () => original?.daNotesUpdatedAt ?? null,
  )
  const [safetyNotesEn, setSafetyNotesEn] = useState(
    () => original?.safetyRoleNotesEn ?? '',
  )
  const [safetyNotesAr, setSafetyNotesAr] = useState(
    () => original?.safetyRoleNotesAr ?? '',
  )
  const [safetyNotesUpdatedAt, setSafetyNotesUpdatedAt] = useState<
    string | null
  >(() => original?.safetyRoleNotesUpdatedAt ?? null)
  const [tab, setTab] = useState<'basics' | 'access' | 'photos' | 'safety'>(
    'basics',
  )
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [transferOpen, setTransferOpen] = useState(false)
  const [transferTargetId, setTransferTargetId] = useState('')
  const [autosaveState, setAutosaveState] = useState<
    'idle' | 'pending' | 'saved' | 'error'
  >('idle')
  const [notesAutosaveState, setNotesAutosaveState] = useState<
    'idle' | 'pending' | 'saved' | 'error'
  >('idle')
  const [safetyNotesAutosaveState, setSafetyNotesAutosaveState] = useState<
    'idle' | 'pending' | 'saved' | 'error'
  >('idle')
  const skipAutosave = useRef(true)
  const skipDaNotesAutosave = useRef(true)
  const skipSafetyNotesAutosave = useRef(true)
  const placeRef = useRef(place)
  placeRef.current = place
  const daNotesRef = useRef({ en: notesEn, ar: notesAr })
  daNotesRef.current = { en: notesEn, ar: notesAr }
  const safetyNotesRef = useRef({ en: safetyNotesEn, ar: safetyNotesAr })
  safetyNotesRef.current = { en: safetyNotesEn, ar: safetyNotesAr }
  const lastPersistedDaNotes = useRef({
    en: original?.daNotesEn ?? '',
    ar: original?.daNotesAr ?? '',
  })
  const lastPersistedSafetyNotes = useRef({
    en: original?.safetyRoleNotesEn ?? '',
    ar: original?.safetyRoleNotesAr ?? '',
  })

  useEffect(() => {
    const next = store.places.find((p) => p.id === placeId)
    if (next) {
      skipAutosave.current = true
      skipDaNotesAutosave.current = true
      skipSafetyNotesAutosave.current = true
      setPlace(structuredClone(next))
      setNotesEn(next.daNotesEn ?? '')
      setNotesAr(next.daNotesAr ?? '')
      setNotesUpdatedAt(next.daNotesUpdatedAt ?? null)
      lastPersistedDaNotes.current = {
        en: next.daNotesEn ?? '',
        ar: next.daNotesAr ?? '',
      }
      setSafetyNotesEn(next.safetyRoleNotesEn ?? '')
      setSafetyNotesAr(next.safetyRoleNotesAr ?? '')
      setSafetyNotesUpdatedAt(next.safetyRoleNotesUpdatedAt ?? null)
      lastPersistedSafetyNotes.current = {
        en: next.safetyRoleNotesEn ?? '',
        ar: next.safetyRoleNotesAr ?? '',
      }
    }
  }, [store.places, placeId])

  // Opening a place clears role-relevant unread badges (persisted in Supabase).
  useEffect(() => {
    if (!session || !original) return
    void markPlaceOpened(original)
    // Primitive deps avoid re-marking on every store object refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [
    session?.memberId,
    placeId,
    original?.status,
    original?.updatedAt,
    original?.daNotesUpdatedAt,
    markPlaceOpened,
  ])

  const mode = useMemo(() => {
    if (!session || !place) return 'readonly' as Mode
    return modeFor(session.roleKey, place, session.memberId)
  }, [session, place])

  const progress = useMemo(
    () => (place ? daRequiredProgress(place) : null),
    [place],
  )

  // Autosave drafts for DA (and CEO editing drafts). Silent refresh — no Shell
  // loading banner / toast card. Status is the fixed-size top icon only.
  useEffect(() => {
    if (!place || !session) return
    if (mode !== 'da' && !(mode === 'ceo' && place.status === 'draft')) return
    if (place.status !== 'draft' && mode === 'da') return
    if (skipAutosave.current) {
      skipAutosave.current = false
      return
    }
    setAutosaveState('pending')
    const timer = window.setTimeout(() => {
      const snapshot = placeRef.current
      if (!snapshot) return
      void savePlace(
        {
          ...snapshot,
          photos: sortPhotosCoverFirst(snapshot.photos),
          updatedAt: new Date().toISOString(),
        },
        { withSafety: false, silent: true },
      )
        .then(() => setAutosaveState('saved'))
        .catch(() => setAutosaveState('error'))
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [place, mode, session, savePlace])

  const canEditDaNotes =
    !!session && (session.roleKey === 'ceo' || session.roleKey === 'cfo')
  const canEditSafetyNotes =
    !!session && (session.roleKey === 'ceo' || session.roleKey === 'safety')

  // Notes for DAs — autosave like other place fields; sets Needs Changes.
  useEffect(() => {
    if (!session || !place || !canEditDaNotes) return
    if (skipDaNotesAutosave.current) {
      skipDaNotesAutosave.current = false
      return
    }
    const persisted = lastPersistedDaNotes.current
    if (notesEn === persisted.en && notesAr === persisted.ar) return
    setNotesAutosaveState('pending')
    const timer = window.setTimeout(() => {
      const snap = daNotesRef.current
      if (snap.en === persisted.en && snap.ar === persisted.ar) return
      void saveDaNotes(place.id, snap.en, snap.ar, {
        silent: true,
        setNeedsChanges: true,
        activity: {
          action: 'place.da_notes',
          summary: `Updated notes for DAs on ${place.nameEn || 'place'} (→ Needs changes)`,
        },
      })
        .then(() => {
          lastPersistedDaNotes.current = { en: snap.en, ar: snap.ar }
          setNotesUpdatedAt(new Date().toISOString())
          setNotesAutosaveState('saved')
          skipAutosave.current = true
        })
        .catch(() => setNotesAutosaveState('error'))
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [notesEn, notesAr, canEditDaNotes, place, session, saveDaNotes])

  // Notes for Safety — autosave; does NOT auto-set Needs Changes (see product note).
  useEffect(() => {
    if (!session || !place || !canEditSafetyNotes) return
    if (skipSafetyNotesAutosave.current) {
      skipSafetyNotesAutosave.current = false
      return
    }
    const persisted = lastPersistedSafetyNotes.current
    if (safetyNotesEn === persisted.en && safetyNotesAr === persisted.ar) return
    setSafetyNotesAutosaveState('pending')
    const timer = window.setTimeout(() => {
      const snap = safetyNotesRef.current
      if (snap.en === persisted.en && snap.ar === persisted.ar) return
      void saveSafetyNotes(place.id, snap.en, snap.ar, {
        silent: true,
        activity: {
          action: 'place.safety_notes',
          summary: `Updated notes for Safety on ${place.nameEn || 'place'}`,
        },
      })
        .then(() => {
          lastPersistedSafetyNotes.current = { en: snap.en, ar: snap.ar }
          setSafetyNotesUpdatedAt(new Date().toISOString())
          setSafetyNotesAutosaveState('saved')
        })
        .catch(() => setSafetyNotesAutosaveState('error'))
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [
    safetyNotesEn,
    safetyNotesAr,
    canEditSafetyNotes,
    place,
    session,
    saveSafetyNotes,
  ])

  if (!session || !place) {
    return (
      <div className="admin-panel">
        <p>Place not found.</p>
        <Link to={backTo}>Back</Link>
      </div>
    )
  }

  const ceoOwned = isCeoOwnedPlace(place)
  const daEditable = mode === 'da' || mode === 'ceo'
  const safetyEditable = mode === 'safety' || mode === 'ceo'
  const showSafetyTab = mode !== 'da'
  /** Safety, CEO, and CFO/VP — Mark Ready / Needs changes / Reject. */
  const canStatusAct =
    mode === 'safety' ||
    mode === 'ceo' ||
    session.roleKey === 'cfo'
  const isOwnPlace = place.createdBy === session.memberId
  const editingCoworkerPlace =
    mode === 'da' && isDataAnalystRole(session.roleKey) && !isOwnPlace
  /** Delete stays CEO-only (or DA on own non-CEO place) — VP full edit does not imply delete. */
  const canDeletePlace =
    session.roleKey === 'ceo' || (mode === 'da' && isOwnPlace)
  const canTransfer =
    canTransferPlaceOwnership(session.roleKey) &&
    (mode === 'da' || (mode === 'ceo' && session.roleKey === 'ceo'))
  const transferCandidates = store.members.filter(
    (m) => canOwnPlace(m) && m.id !== place.createdBy,
  )
  const hasDaNotes =
    Boolean(notesEn.trim()) || Boolean(notesAr.trim())

  function openTransferModal() {
    setTransferTargetId(transferCandidates[0]?.id ?? '')
    setTransferOpen(true)
    setMsg(null)
  }

  async function confirmTransfer() {
    if (!place || !session || !transferTargetId) return
    const target = store.members.find((m) => m.id === transferTargetId)
    if (!target || !canOwnPlace(target)) {
      setMsg('Pick an active CEO or Data Analyst as the new owner.')
      return
    }
    setBusy(true)
    setMsg(null)
    try {
      await transferPlaceOwnershipApi(place.id, transferTargetId)
      const newLabel = formatPlaceOwner(target.displayName, target.roleKey)
      await logActivityApi(
        'place.ownership_transferred',
        `Transferred “${place.nameEn || 'place'}” → ${newLabel}`,
      )
      skipAutosave.current = true
      setTransferOpen(false)
      await refresh({ silent: true })
      setMsg(`Ownership transferred. Whose work is now ${newLabel}.`)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Ownership transfer failed')
    } finally {
      setBusy(false)
    }
  }

  function patch(partial: Partial<Place>) {
    // Never reassign ownership via local edits — created_by / owner stay put.
    const { createdBy: _cb, ownerLabel: _ol, ownerRoleKey: _ork, ...safe } =
      partial
    setPlace((p) => (p ? { ...p, ...safe } : p))
  }

  function patchSafety(partial: Partial<Place['safety']>) {
    setPlace((p) =>
      p ? { ...p, safety: { ...p.safety, ...partial } } : p,
    )
  }

  async function save(
    extra?: Partial<Place>,
    activitySummary?: string,
    withSafety = false,
  ) {
    if (!place || !session) return
    setBusy(true)
    setMsg(null)
    try {
      let next: Place = {
        ...place,
        ...extra,
        // Preserve original ownership even if extra tried to change it.
        createdBy: place.createdBy,
        ownerLabel: place.ownerLabel,
        ownerRoleKey: place.ownerRoleKey,
        photos: sortPhotosCoverFirst((extra?.photos ?? place.photos)),
        updatedAt: new Date().toISOString(),
      }

      const returnedToSafety =
        place.status === 'published' &&
        (mode === 'da' || mode === 'ceo') &&
        !extra?.status
      if (returnedToSafety) {
        next = { ...next, status: 'awaiting_safety' }
        setMsg('Published place edited — returned to Awaiting safety.')
      }

      await savePlace(next, {
        withSafety: withSafety || mode === 'safety' || mode === 'ceo',
        activity: activitySummary
          ? { action: 'place.saved', summary: activitySummary }
          : undefined,
      })
      skipAutosave.current = true
      setPlace(next)
      if (!msg) setMsg('Saved to Supabase.')
      setAutosaveState('saved')
      if (returnedToSafety) {
        void notifyAwaitingSafety(next)
      }
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : err &&
              typeof err === 'object' &&
              'message' in err &&
              typeof (err as { message: unknown }).message === 'string'
            ? (err as { message: string }).message
            : 'Save failed'
      setMsg(message)
    } finally {
      setBusy(false)
    }
  }

  async function notifyAwaitingSafety(p: Place) {
    const result = await notifyPlaceStatusApi({
      kind: 'awaiting_safety',
      placeId: p.id,
      nameEn: p.nameEn,
      nameAr: p.nameAr,
    })
    if (!result.ok) {
      setMsg(
        (prev) =>
          `${prev ? `${prev} ` : ''}Alert email to HSE failed: ${result.message || 'unknown'}`,
      )
    } else if (result.message) {
      setMsg((prev) => `${prev ? `${prev} ` : ''}${result.message}`)
    }
  }

  async function notifyReady(p: Place) {
    const result = await notifyPlaceStatusApi({
      kind: 'ready',
      placeId: p.id,
      nameEn: p.nameEn,
      nameAr: p.nameAr,
    })
    if (!result.ok) {
      setMsg(
        (prev) =>
          `${prev ? `${prev} ` : ''}Alert email to CEO/CFO failed: ${result.message || 'unknown'}`,
      )
    } else if (result.message) {
      setMsg((prev) => `${prev ? `${prev} ` : ''}${result.message}`)
    }
  }

  async function submitSafety() {
    if (!place) return
    const err = daCanSubmit(place)
    if (err) {
      setMsg(err)
      return
    }
    setBusy(true)
    setMsg(null)
    try {
      const next: Place = {
        ...place,
        status: 'awaiting_safety',
        photos: sortPhotosCoverFirst(place.photos),
        updatedAt: new Date().toISOString(),
      }
      await savePlace(next, {
        activity: {
          action: 'place.submitted',
          summary: `Submitted ${place.nameEn || 'place'} for safety`,
        },
      })
      skipAutosave.current = true
      setPlace(next)
      setMsg('Submitted → Awaiting safety.')
      void notifyAwaitingSafety(next)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Submit failed')
    } finally {
      setBusy(false)
    }
  }

  async function markReady() {
    if (!place || !session) return
    if (!place.vehicleAccess) {
      setMsg('Choose vehicle access before Ready.')
      setTab('access')
      return
    }
    const err = safetyComplete(place)
    if (err) {
      setMsg(err)
      setTab('safety')
      return
    }
    setBusy(true)
    setMsg(null)
    try {
      // CFO/VP: status-only (no trail/safety mass edit). Safety/CEO: full save + completed.
      if (session.roleKey === 'cfo') {
        await setPlaceStatus(place.id, 'ready', {
          action: 'vp.ready',
          summary: `Marked ${place.nameEn || 'place'} Ready`,
        })
        const next: Place = {
          ...place,
          status: 'ready',
          updatedAt: new Date().toISOString(),
        }
        skipAutosave.current = true
        setPlace(next)
        setMsg('Marked Ready.')
        void notifyReady(next)
      } else {
        const next: Place = {
          ...place,
          safety: { ...place.safety, completed: true },
          status: 'ready',
          updatedAt: new Date().toISOString(),
        }
        await savePlace(next, {
          withSafety: true,
          activity: {
            action: 'safety.ready',
            summary: `Marked ${next.nameEn} Ready`,
          },
        })
        skipAutosave.current = true
        setPlace(next)
        setMsg('Marked Ready.')
        void notifyReady(next)
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed')
    } finally {
      setBusy(false)
    }
  }

  async function publish() {
    if (!place) return
    if (place.status !== 'ready') {
      setMsg('Only Ready places can be published.')
      return
    }
    if (!place.vehicleAccess) {
      setMsg('Choose vehicle access before Publish.')
      setTab('access')
      return
    }
    const err = safetyComplete(place)
    if (err) {
      setMsg(err)
      setTab('safety')
      return
    }
    setBusy(true)
    try {
      const next: Place = {
        ...place,
        status: 'published',
        updatedAt: new Date().toISOString(),
      }
      await savePlace(next, {
        withSafety: true,
        activity: {
          action: 'place.published',
          summary: `Published ${place.nameEn}`,
        },
      })
      skipAutosave.current = true
      setPlace(next)
      setMsg('Published.')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Publish failed')
    } finally {
      setBusy(false)
    }
  }

  async function sendBack(status: 'needs_changes' | 'rejected') {
    if (!place || !session) return
    if (session.roleKey === 'cfo') {
      setBusy(true)
      setMsg(null)
      try {
        await setPlaceStatus(place.id, status, {
          action: status === 'rejected' ? 'vp.rejected' : 'vp.needs_changes',
          summary: `Set ${place.nameEn || 'place'} to ${status.replace('_', ' ')}`,
        })
        const next: Place = {
          ...place,
          status,
          updatedAt: new Date().toISOString(),
        }
        skipAutosave.current = true
        setPlace(next)
        setMsg(`Set to ${status.replace('_', ' ')}.`)
      } catch (e) {
        setMsg(e instanceof Error ? e.message : 'Failed')
      } finally {
        setBusy(false)
      }
      return
    }
    await save(
      { status },
      `Set ${place.nameEn} to ${status.replace('_', ' ')}`,
      true,
    )
  }

  async function saveNotesForDas() {
    if (!place || !session || !canEditDaNotes) return
    setBusy(true)
    setMsg(null)
    try {
      await saveDaNotes(place.id, notesEn, notesAr, {
        silent: false,
        setNeedsChanges: true,
        activity: {
          action: 'place.da_notes',
          summary: `Updated notes for DAs on ${place.nameEn || 'place'} (→ Needs changes)`,
        },
      })
      const stamped = new Date().toISOString()
      skipAutosave.current = true
      skipDaNotesAutosave.current = true
      lastPersistedDaNotes.current = { en: notesEn, ar: notesAr }
      setNotesUpdatedAt(stamped)
      setNotesAutosaveState('saved')
      setPlace({
        ...place,
        status: 'needs_changes',
        daNotesEn: notesEn,
        daNotesAr: notesAr,
        daNotesUpdatedAt: stamped,
      })
      setMsg('Notes for DAs saved — status set to Needs changes.')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Notes save failed')
    } finally {
      setBusy(false)
    }
  }

  async function onUploadPhotos(files: FileList | null) {
    if (!place || !files?.length || !daEditable) return
    const remaining = 10 - place.photos.length
    if (remaining <= 0) {
      setMsg('Maximum 10 photos.')
      return
    }
    const selected = Array.from(files).slice(0, remaining)
    setBusy(true)
    setMsg(`Uploading ${selected.length} photo${selected.length === 1 ? '' : 's'}…`)
    try {
      const existing = place.photos
      const uploaded: PlacePhoto[] = []
      for (const [i, file] of selected.entries()) {
        const photo = await uploadPlacePhotoFile(place.id, file)
        photo.isCover = existing.length === 0 && uploaded.length === 0 && i === 0
        uploaded.push(photo)
      }
      patch({
        photos: sortPhotosCoverFirst(
          normalizePlacePhotos([...existing, ...uploaded]),
        ),
      })
      setMsg(
        uploaded.length === 1
          ? 'Photo uploaded.'
          : `${uploaded.length} photos uploaded.`,
      )
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Photo upload failed')
    } finally {
      setBusy(false)
    }
  }

  function setCover(id: string) {
    if (!place) return
    patch({
      photos: sortPhotosCoverFirst(
        place.photos.map((p) => ({ ...p, isCover: p.id === id })),
      ),
    })
  }

  async function removePhoto(id: string) {
    if (!place) return
    const target = place.photos.find((p) => p.id === id)
    let photos = place.photos.filter((p) => p.id !== id)
    if (photos.length && !photos.some((p) => p.isCover)) {
      photos = [{ ...photos[0], isCover: true }, ...photos.slice(1)]
    }
    patch({ photos: sortPhotosCoverFirst(photos) })
    if (target?.path) await deletePlacePhotoObject(target.path)
  }

  function patchPhoto(id: string, partial: Partial<PlacePhoto>) {
    if (!place) return
    patch({
      photos: place.photos.map((p) =>
        p.id === id ? { ...p, ...partial } : p,
      ),
    })
  }

  async function onDelete() {
    if (!place || !session) return
    if (!confirm('Delete this place?')) return
    if (!canDeletePlace) return
    setBusy(true)
    try {
      await removePlace(place.id, {
        action: 'place.deleted',
        summary: `Deleted ${place.nameEn || place.id}`,
      })
      navigate(backTo)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Delete failed')
      setBusy(false)
    }
  }

  const tabs: { id: typeof tab; label: string }[] = [
    { id: 'basics', label: 'Basics' },
    { id: 'access', label: 'Access' },
    { id: 'photos', label: 'Photos' },
  ]
  if (showSafetyTab) tabs.push({ id: 'safety', label: 'Safety' })

  // Reserve icon slot whenever this editor can autosave drafts so idle ↔
  // saving ↔ saved never reflows the page head.
  const showAutosaveSlot =
    (mode === 'da' || mode === 'ceo') && place.status === 'draft'
  const autosaveTitle =
    autosaveState === 'pending'
      ? 'Saving…'
      : autosaveState === 'saved'
        ? 'Saved'
        : autosaveState === 'error'
          ? 'Autosave failed'
          : 'Autosave idle'

  return (
    <div>
      <div className="admin-crumb">
        <Link to={backTo}>Places</Link> / {place.nameEn || 'Untitled'}
      </div>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-place-title">
            <span className="admin-place-title-text">
              {place.nameEn || 'Untitled place'}
            </span>
            {showAutosaveSlot && (
              <span
                className={`admin-autosave-icon admin-autosave-icon--${autosaveState}`}
                title={autosaveTitle}
                aria-label={autosaveTitle}
                role="status"
              >
                {autosaveState === 'pending' ? (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <circle
                      cx="8"
                      cy="8"
                      r="5.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeDasharray="20 10"
                    />
                  </svg>
                ) : autosaveState === 'saved' ? (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path
                      d="M3.5 8.2 6.4 11l6.1-6.2"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : autosaveState === 'error' ? (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path
                      d="M8 3.2v6.2M8 12.2h.01"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="8"
                      cy="8"
                      r="6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                  </svg>
                ) : (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <circle
                      cx="8"
                      cy="8"
                      r="2"
                      fill="currentColor"
                      opacity="0.35"
                    />
                  </svg>
                )}
              </span>
            )}
          </h1>
          <p>
            <StatusChip status={place.status} />{' '}
            <span className="admin-owner-pill" title="Whose work this place is">
              Whose work: {place.ownerLabel}
            </span>
          </p>
        </div>
        <div className="admin-actions" style={{ marginTop: 0 }}>
          {daEditable && (
            <button
              type="button"
              className="admin-btn secondary"
              disabled={busy}
              onClick={() =>
                void save(undefined, `Saved ${place.nameEn || 'place'}`)
              }
            >
              Save
            </button>
          )}
          {mode === 'safety' && (
            <button
              type="button"
              className="admin-btn secondary"
              disabled={busy}
              onClick={() =>
                void save(undefined, `Updated safety for ${place.nameEn}`, true)
              }
            >
              Save safety
            </button>
          )}
          {mode === 'da' && place.status === 'draft' && (
            <button
              type="button"
              className="admin-btn"
              disabled={busy}
              onClick={() => void submitSafety()}
            >
              Submit for safety
            </button>
          )}
          {canStatusAct &&
            (place.status === 'awaiting_safety' ||
              place.status === 'needs_changes') && (
              <>
                <button
                  type="button"
                  className="admin-btn"
                  disabled={busy}
                  onClick={() => void markReady()}
                >
                  Mark Ready
                </button>
                <button
                  type="button"
                  className="admin-btn sand"
                  disabled={busy}
                  onClick={() => void sendBack('needs_changes')}
                >
                  Needs changes
                </button>
                <button
                  type="button"
                  className="admin-btn danger"
                  disabled={busy}
                  onClick={() => void sendBack('rejected')}
                >
                  Reject
                </button>
              </>
            )}
          {canEditDaNotes && (
            <button
              type="button"
              className="admin-btn secondary"
              disabled={busy}
              onClick={() => void saveNotesForDas()}
            >
              Save notes for DAs
            </button>
          )}
          {mode === 'ceo' && place.status === 'ready' && (
            <button
              type="button"
              className="admin-btn"
              disabled={busy}
              onClick={() => void publish()}
            >
              Publish
            </button>
          )}
          {canTransfer && (
            <button
              type="button"
              className="admin-btn secondary"
              disabled={busy || transferCandidates.length === 0}
              onClick={openTransferModal}
              title={
                transferCandidates.length === 0
                  ? 'No other eligible owners'
                  : 'Transfer Whose work / ownership'
              }
            >
              Transfer ownership
            </button>
          )}
          {canDeletePlace && (
            <button
              type="button"
              className="admin-btn danger"
              disabled={busy}
              onClick={() => void onDelete()}
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {editingCoworkerPlace && (
        <div className="admin-banner info">
          Editing a coworker’s place — this is{' '}
          <strong>{place.ownerLabel}</strong>’s work. Saves keep that ownership
          unless you use <strong>Transfer ownership</strong>. You cannot delete
          their place.
        </div>
      )}

      {transferOpen && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onClick={() => !busy && setTransferOpen(false)}
        >
          <div
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="transfer-ownership-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="transfer-ownership-title">
              Transfer ownership
              <span className="admin-modal-title-ar" lang="ar" dir="rtl">
                نقل الملكية
              </span>
            </h2>

            <div className="admin-transfer-warning" lang="en">
              <strong>Warning</strong>
              <p>
                This changes <em>Whose work</em> for this place. The new owner
                becomes the creator for lists, attribution, and DA delete
                rights. Ordinary Save does not reassign ownership — only this
                confirmed transfer does.
              </p>
            </div>
            <div
              className="admin-transfer-warning admin-transfer-warning-ar"
              lang="ar"
              dir="rtl"
            >
              <strong>تحذير</strong>
              <p>
                سيغيّر هذا «عمل من» لهذا المكان. يصبح المالك الجديد هو المنشئ في
                القوائم والإسناد وحقوق حذف المحللين. الحفظ العادي لا ينقل
                الملكية — فقط هذا النقل المؤكَّد يفعل ذلك.
              </p>
            </div>

            <p className="admin-muted" style={{ margin: '0.75rem 0 0.35rem' }}>
              Current / الحالي:{' '}
              <span className="admin-owner-pill">{place.ownerLabel}</span>
            </p>

            <label className="admin-field" style={{ display: 'block' }}>
              <span>New owner / المالك الجديد</span>
              <select
                value={transferTargetId}
                disabled={busy}
                onChange={(e) => setTransferTargetId(e.target.value)}
              >
                {transferCandidates.length === 0 && (
                  <option value="">No eligible teammates</option>
                )}
                {transferCandidates.map((m) => (
                  <option key={m.id} value={m.id}>
                    {formatPlaceOwner(m.displayName, m.roleKey)}
                  </option>
                ))}
              </select>
            </label>

            <div className="admin-actions" style={{ marginTop: '1.1rem' }}>
              <button
                type="button"
                className="admin-btn"
                disabled={busy || !transferTargetId}
                onClick={() => void confirmTransfer()}
              >
                Confirm transfer / تأكيد النقل
              </button>
              <button
                type="button"
                className="admin-btn secondary"
                disabled={busy}
                onClick={() => setTransferOpen(false)}
              >
                Cancel / إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {mode === 'da' && progress && (
        <div className="admin-panel" style={{ marginBottom: '0.85rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '1rem',
              marginBottom: '0.45rem',
            }}
          >
            <strong style={{ fontSize: '0.92rem' }}>
              Required fields · {progress.done}/{progress.total}
            </strong>
            <span className="admin-muted">{progress.percent}%</span>
          </div>
          <div
            style={{
              height: 8,
              borderRadius: 999,
              background: '#e2ebe5',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${progress.percent}%`,
                height: '100%',
                background: progress.percent === 100 ? '#1F8A7A' : '#E6C989',
              }}
            />
          </div>
          {progress.missing.length > 0 && (
            <p className="admin-muted" style={{ margin: '0.55rem 0 0' }}>
              Still needed: {progress.missing.join(' · ')}
            </p>
          )}
        </div>
      )}

      {mode === 'ceo' &&
        ceoOwned &&
        session.roleKey === 'cfo' && (
          <div className="admin-banner info">
            CEO-owned place — as VP/CFO you can fully edit trail + Safety. DAs
            stay view-only on CEO-owned places.
          </div>
        )}
      {mode === 'readonly' && session.roleKey === 'cfo' && !ceoOwned && (
        <div className="admin-banner info">
          Trail fields are read-only. As VP you can Mark Ready, Needs changes,
          or Reject when status is Awaiting safety / Needs changes. As CFO you
          can leave notes for DAs below.
        </div>
      )}
      {mode === 'readonly' &&
        (ceoOwned || session.roleKey !== 'cfo') && (
          <div className="admin-banner">
            {ceoOwned
              ? `View only — CEO-owned place (${place.ownerLabel}). Only CEO and VP/CFO can edit trail content.`
              : `View only — owned by ${place.ownerLabel}. Fields are read-only (no edits).`}
          </div>
        )}
      {mode === 'safety' && (
        <div className="admin-banner info">
          {ceoOwned
            ? 'CEO-owned place — trail fields are read-only. You can still complete the Safety tab, then Mark Ready / Needs changes / Reject.'
            : 'DA fields are read-only. Complete Safety dropdowns + emergency contacts, then pick nearest clinic on the OSM map before Mark Ready.'}
        </div>
      )}
      {mode === 'da' && hasDaNotes && (
        <div className="admin-banner info">
          CEO/CFO left notes for you on this place — see Notes for DAs below.
        </div>
      )}
      {msg && <div className="admin-banner info">{msg}</div>}

      <div className="admin-panel" style={{ marginBottom: '0.85rem' }}>
        <h3 style={{ margin: '0 0 0.35rem', fontSize: '1rem' }}>
          Notes for DAs{' '}
          <span className="admin-muted" lang="ar" dir="rtl">
            ملاحظات للمحللين
          </span>
          {canEditDaNotes && (
            <span
              className={`admin-autosave-icon admin-autosave-icon--${notesAutosaveState}`}
              title={
                notesAutosaveState === 'pending'
                  ? 'Saving notes…'
                  : notesAutosaveState === 'saved'
                    ? 'Notes saved (Needs changes)'
                    : notesAutosaveState === 'error'
                      ? 'Notes save failed'
                      : 'Notes autosave'
              }
              aria-label="Notes for DAs autosave"
              style={{ marginInlineStart: '0.35rem' }}
            >
              {notesAutosaveState === 'pending'
                ? '…'
                : notesAutosaveState === 'saved'
                  ? '✓'
                  : notesAutosaveState === 'error'
                    ? '!'
                    : '·'}
            </span>
          )}
        </h3>
        <p className="admin-muted" style={{ margin: '0 0 0.75rem' }}>
          {canEditDaNotes
            ? 'CEO and CFO only — autosaves; saving updates status to Needs changes.'
            : 'Read-only guidance from CEO/CFO on this place.'}
        </p>
        <div className="admin-form-grid">
          <Field
            label="Notes for DAs (EN)"
            value={notesEn}
            disabled={!canEditDaNotes}
            textarea
            onChange={setNotesEn}
          />
          <Field
            label="ملاحظات للمحللين (AR)"
            value={notesAr}
            disabled={!canEditDaNotes}
            textarea
            dir="rtl"
            onChange={setNotesAr}
          />
        </div>
        {notesUpdatedAt && (
          <p className="admin-muted" style={{ margin: '0.55rem 0 0' }}>
            Last updated {new Date(notesUpdatedAt).toLocaleString()}
          </p>
        )}
      </div>

      <div className="admin-panel">
        <div className="admin-tabs" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={tab === t.id ? 'active' : undefined}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'basics' && (
          <div className="admin-form-grid">
            <Field
              label="Name (EN)"
              value={place.nameEn}
              disabled={!daEditable}
              onChange={(v) => patch({ nameEn: v })}
            />
            <Field
              label="الاسم (AR)"
              value={place.nameAr}
              disabled={!daEditable}
              dir="rtl"
              onChange={(v) => patch({ nameAr: v })}
            />
            <Field
              label="Summary (EN)"
              value={place.summaryEn}
              disabled={!daEditable}
              textarea
              className="full"
              onChange={(v) => patch({ summaryEn: v })}
            />
            <Field
              label="الملخص (AR)"
              value={place.summaryAr}
              disabled={!daEditable}
              textarea
              dir="rtl"
              className="full"
              onChange={(v) => patch({ summaryAr: v })}
            />
            <Field
              label="Region"
              value={place.region}
              disabled={!daEditable}
              onChange={(v) => patch({ region: v })}
            />
            <div className="admin-field">
              <label>Difficulty</label>
              <select
                value={place.difficulty}
                disabled={!daEditable}
                onChange={(e) => patch({ difficulty: e.target.value })}
              >
                {DIFFICULTY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div className="admin-field">
              <label>Season from</label>
              <select
                value={place.seasonFrom ?? ''}
                disabled={!daEditable}
                onChange={(e) =>
                  patch({
                    seasonFrom: e.target.value
                      ? Number(e.target.value)
                      : null,
                  })
                }
              >
                <option value="">Select month</option>
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.en} · {m.ar}
                  </option>
                ))}
              </select>
            </div>
            <div className="admin-field">
              <label>Season to</label>
              <select
                value={place.seasonTo ?? ''}
                disabled={!daEditable}
                onChange={(e) =>
                  patch({
                    seasonTo: e.target.value ? Number(e.target.value) : null,
                  })
                }
              >
                <option value="">Select month</option>
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.en} · {m.ar}
                  </option>
                ))}
              </select>
            </div>
            <Field
              label="Hike length (km)"
              value={place.distanceKm}
              disabled={!daEditable}
              onChange={(v) => patch({ distanceKm: v })}
            />
            <Field
              label="Estimated time"
              value={place.durationText}
              disabled={!daEditable}
              onChange={(v) => patch({ durationText: v })}
            />
            <Field
              label="Start place (EN)"
              value={place.startPlaceEn}
              disabled={!daEditable}
              onChange={(v) => patch({ startPlaceEn: v })}
            />
            <Field
              label="نقطة البداية (AR)"
              value={place.startPlaceAr}
              disabled={!daEditable}
              dir="rtl"
              onChange={(v) => patch({ startPlaceAr: v })}
            />
            <Field
              label="End place (EN)"
              value={place.endPlaceEn}
              disabled={!daEditable}
              onChange={(v) => patch({ endPlaceEn: v })}
            />
            <Field
              label="نقطة النهاية (AR)"
              value={place.endPlaceAr}
              disabled={!daEditable}
              dir="rtl"
              onChange={(v) => patch({ endPlaceAr: v })}
            />
            <div className="admin-field full">
              <label>
                <input
                  type="checkbox"
                  checked={place.fragile}
                  disabled={!daEditable}
                  onChange={(e) => patch({ fragile: e.target.checked })}
                />{' '}
                Fragile place?{' '}
                <span className="admin-muted" lang="ar" dir="rtl">
                  مكان هش؟
                </span>
              </label>
              <p className="admin-muted" style={{ margin: '0.35rem 0 0' }}>
                Sensitive land or culture — not trail difficulty.
              </p>
              <p
                className="admin-muted"
                lang="ar"
                dir="rtl"
                style={{ margin: '0.2rem 0 0' }}
              >
                أرض أو ثقافة حساسة — وليس صعوبة المسار.
              </p>
            </div>
          </div>
        )}

        {tab === 'access' && (
          <div className="admin-form-grid">
            <div className="admin-field">
              <label>Vehicle access</label>
              <select
                value={place.vehicleAccess}
                disabled={!daEditable}
                required
                onChange={(e) =>
                  patch({
                    vehicleAccess: e.target.value as VehicleAccessValue,
                  })
                }
              >
                {VEHICLE_OPTIONS.map((o) => (
                  <option key={o.value || 'empty'} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div />
            <Field
              label="Access notes (EN)"
              value={place.accessNotesEn}
              disabled={!daEditable}
              textarea
              className="full"
              onChange={(v) => patch({ accessNotesEn: v })}
            />
            <Field
              label="ملاحظات الوصول (AR)"
              value={place.accessNotesAr}
              disabled={!daEditable}
              textarea
              dir="rtl"
              className="full"
              onChange={(v) => patch({ accessNotesAr: v })}
            />
            <Field
              label="Trailhead / parking (EN)"
              value={place.trailheadNotesEn}
              disabled={!daEditable}
              textarea
              className="full"
              onChange={(v) => patch({ trailheadNotesEn: v })}
            />
            <Field
              label="نقطة البداية / الموقف (AR)"
              value={place.trailheadNotesAr}
              disabled={!daEditable}
              textarea
              dir="rtl"
              className="full"
              onChange={(v) => patch({ trailheadNotesAr: v })}
            />
            <div className="admin-field full">
              <label>Nearby amenities (OpenStreetMap)</label>
              <p className="admin-muted" style={{ margin: '0 0 0.65rem' }}>
                Search and pick coffee shops / services on the free OSM map
                (same pattern as Safety clinic). Each item stores name, place
                id, lat/lng, and maps URL. Bilingual notes below are optional
                extras.
              </p>
              {place.nearbyAmenities.map((am, idx) => (
                <AmenityMapPicker
                  key={am.id}
                  value={am}
                  disabled={!daEditable}
                  kindOptions={AMENITY_KINDS}
                  onChange={(next) => {
                    const list = [...place.nearbyAmenities]
                    list[idx] = next
                    patch({ nearbyAmenities: list })
                  }}
                  onRemove={
                    daEditable
                      ? () =>
                          patch({
                            nearbyAmenities: place.nearbyAmenities.filter(
                              (a) => a.id !== am.id,
                            ),
                          })
                      : undefined
                  }
                />
              ))}
              {daEditable && (
                <button
                  type="button"
                  className="admin-btn secondary"
                  style={{ marginBottom: '0.85rem' }}
                  onClick={() =>
                    patch({
                      nearbyAmenities: [
                        ...place.nearbyAmenities,
                        {
                          id: crypto.randomUUID(),
                          kind: 'cafe',
                          nameEn: '',
                          nameAr: '',
                          placeId: '',
                          lat: null,
                          lng: null,
                          mapsUrl: '',
                        },
                      ],
                    })
                  }
                >
                  Add amenity
                </button>
              )}
            </div>
            <Field
              label="Amenities notes (EN)"
              value={place.amenitiesNotesEn}
              disabled={!daEditable}
              textarea
              className="full"
              onChange={(v) => patch({ amenitiesNotesEn: v })}
            />
            <Field
              label="ملاحظات الخدمات القريبة (AR)"
              value={place.amenitiesNotesAr}
              disabled={!daEditable}
              textarea
              dir="rtl"
              className="full"
              onChange={(v) => patch({ amenitiesNotesAr: v })}
            />
          </div>
        )}

        {tab === 'photos' && (
          <div>
            <p className="admin-muted" style={{ marginBottom: '0.75rem' }}>
              2–10 photos, one cover (shown first). Each photo needs EN + AR
              captions. Images upload to Supabase Storage so every admin role
              can see the same previews.
            </p>
            {daEditable && (
              <div className="admin-actions" style={{ marginTop: 0 }}>
                <label
                  className="admin-btn secondary"
                  style={{
                    cursor: busy ? 'wait' : 'pointer',
                    opacity: busy ? 0.7 : 1,
                  }}
                >
                  {busy ? 'Uploading…' : 'Add photos'}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    disabled={busy}
                    onChange={(e) => {
                      void onUploadPhotos(e.target.files)
                      e.target.value = ''
                    }}
                  />
                </label>
              </div>
            )}
            {place.photos.length === 0 ? (
              <div className="admin-empty" style={{ marginTop: '0.85rem' }}>
                No photos yet — add at least two before submitting for safety.
              </div>
            ) : (
              <div className="admin-photo-grid" style={{ marginTop: '0.85rem' }}>
                {sortPhotosCoverFirst(place.photos).map((ph) => (
                  <div key={ph.id} className="admin-photo">
                    <PlacePhotoCardImage photo={ph} />
                    <div className="meta">
                      {ph.isCover ? (
                        <strong>Cover (first)</strong>
                      ) : daEditable ? (
                        <button
                          type="button"
                          className="admin-btn secondary"
                          style={{
                            padding: '0.25rem 0.45rem',
                            fontSize: '0.72rem',
                          }}
                          onClick={() => setCover(ph.id)}
                        >
                          Set cover
                        </button>
                      ) : (
                        <span>Photo</span>
                      )}
                      {daEditable && (
                        <button
                          type="button"
                          className="admin-btn danger"
                          style={{
                            padding: '0.25rem 0.45rem',
                            fontSize: '0.72rem',
                          }}
                          onClick={() => void removePhoto(ph.id)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div style={{ padding: '0.45rem 0.5rem 0.6rem' }}>
                      <input
                        placeholder="Caption EN"
                        value={ph.captionEn ?? ''}
                        disabled={!daEditable}
                        onChange={(e) =>
                          patchPhoto(ph.id, { captionEn: e.target.value })
                        }
                        style={{
                          width: '100%',
                          marginBottom: 4,
                          border: '1px solid #d5e0d9',
                          borderRadius: 6,
                          padding: '0.3rem 0.4rem',
                          fontSize: '0.78rem',
                        }}
                      />
                      <input
                        placeholder="التعليق AR"
                        dir="rtl"
                        value={ph.captionAr ?? ''}
                        disabled={!daEditable}
                        onChange={(e) =>
                          patchPhoto(ph.id, { captionAr: e.target.value })
                        }
                        style={{
                          width: '100%',
                          border: '1px solid #d5e0d9',
                          borderRadius: 6,
                          padding: '0.3rem 0.4rem',
                          fontSize: '0.78rem',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'safety' && (
          <div className="admin-form-grid">
            {(
              [
                ['hazards', 'Hazards'],
                ['heat', 'Heat'],
                ['flood', 'Flood'],
                ['water', 'Water'],
                ['signal', 'Signal'],
                ['whenNotToGo', 'When not to go'],
                ['kit', 'Kit'],
              ] as const
            ).map(([key, label]) => (
              <div className="admin-field" key={key}>
                <label>{label}</label>
                <select
                  value={place.safety[key]}
                  disabled={!safetyEditable}
                  onChange={(e) => patchSafety({ [key]: e.target.value })}
                >
                  <option value="">Select…</option>
                  {SAFETY_DROPDOWNS[key].map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
            <Field
              label="Emergency contacts (required)"
              value={place.safety.emergencyContacts}
              disabled={!safetyEditable}
              textarea
              className="full"
              onChange={(v) => patchSafety({ emergencyContacts: v })}
            />
            <ClinicMapPicker
              disabled={!safetyEditable}
              value={{
                nearestClinic: place.safety.nearestClinic,
                nearestClinicPlaceId: place.safety.nearestClinicPlaceId,
                nearestClinicLat: place.safety.nearestClinicLat,
                nearestClinicLng: place.safety.nearestClinicLng,
                nearestClinicMapsUrl: place.safety.nearestClinicMapsUrl,
              }}
              onChange={(clinic) => patchSafety(clinic)}
            />
            <Field
              label="Extra notes (EN)"
              value={place.safety.notesEn}
              disabled={!safetyEditable}
              textarea
              className="full"
              onChange={(v) => patchSafety({ notesEn: v })}
            />
            <Field
              label="ملاحظات إضافية (AR)"
              value={place.safety.notesAr}
              disabled={!safetyEditable}
              textarea
              dir="rtl"
              className="full"
              onChange={(v) => patchSafety({ notesAr: v })}
            />

            <div className="full" style={{ marginTop: '0.75rem' }}>
              <h3 style={{ margin: '0 0 0.35rem', fontSize: '1rem' }}>
                Notes for Safety{' '}
                <span className="admin-muted" lang="ar" dir="rtl">
                  ملاحظات للسلامة
                </span>
                {canEditSafetyNotes && (
                  <span
                    className={`admin-autosave-icon admin-autosave-icon--${safetyNotesAutosaveState}`}
                    title={
                      safetyNotesAutosaveState === 'pending'
                        ? 'Saving Safety notes…'
                        : safetyNotesAutosaveState === 'saved'
                          ? 'Safety notes saved'
                          : safetyNotesAutosaveState === 'error'
                            ? 'Safety notes save failed'
                            : 'Safety notes autosave'
                    }
                    aria-label="Notes for Safety autosave"
                    style={{ marginInlineStart: '0.35rem' }}
                  >
                    {safetyNotesAutosaveState === 'pending'
                      ? '…'
                      : safetyNotesAutosaveState === 'saved'
                        ? '✓'
                        : safetyNotesAutosaveState === 'error'
                          ? '!'
                          : '·'}
                  </span>
                )}
              </h3>
              <p className="admin-muted" style={{ margin: '0 0 0.75rem' }}>
                {canEditSafetyNotes
                  ? 'CEO and Safety only — autosaves. Does not change place status (use Needs changes / Mark Ready explicitly). Separate from public Extra notes above.'
                  : 'Read-only notes for the Safety role (admin-only).'}
              </p>
              <div className="admin-form-grid">
                <Field
                  label="Notes for Safety (EN)"
                  value={safetyNotesEn}
                  disabled={!canEditSafetyNotes}
                  textarea
                  onChange={setSafetyNotesEn}
                />
                <Field
                  label="ملاحظات للسلامة (AR)"
                  value={safetyNotesAr}
                  disabled={!canEditSafetyNotes}
                  textarea
                  dir="rtl"
                  onChange={setSafetyNotesAr}
                />
              </div>
              {safetyNotesUpdatedAt && (
                <p className="admin-muted" style={{ margin: '0.55rem 0 0' }}>
                  Last updated{' '}
                  {new Date(safetyNotesUpdatedAt).toLocaleString()}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  disabled,
  textarea,
  dir,
  className,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  disabled?: boolean
  textarea?: boolean
  dir?: string
  className?: string
}) {
  return (
    <div className={`admin-field ${className || ''}`}>
      <label>{label}</label>
      {textarea ? (
        <textarea
          value={value}
          disabled={disabled}
          dir={dir}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          value={value}
          disabled={disabled}
          dir={dir}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  )
}
