import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  deletePlaceApi,
  fetchAdminBundle,
  logActivityApi,
  logoutApi,
  markPlaceReadApi,
  patchPlaceStatusApi,
  setMemberPasswordApi,
  updateMemberMetaApi,
  upsertFinanceApi,
  upsertPlaceApi,
  upsertPlaceDaNotesApi,
  upsertPlaceSafetyApi,
  upsertPlaceSafetyNotesApi,
  type WaitlistRow,
} from './api'
import { readSession, writeSession } from './auth'
import { setAdminToken } from '../lib/supabase'
import type {
  FinanceDraft,
  FinanceStatus,
  Member,
  Place,
  PlaceStatus,
  Session,
} from './types'
import {
  daCanSubmit,
  safetyComplete,
  type AdminStore,
} from './store'
import {
  computeUnreadBadges,
  emptyUnreadBadges,
  kindsToMarkOnOpen,
  type PlaceReadReceipt,
  type UnreadBadges,
  type UnreadKind,
} from './unread'

type Ctx = {
  session: Session | null
  setSession: (s: Session | null) => void
  store: AdminStore
  waitlist: WaitlistRow[]
  unread: UnreadBadges
  loading: boolean
  error: string | null
  refresh: (opts?: { silent?: boolean }) => Promise<void>
  markPlaceOpened: (place: Place) => Promise<void>
  savePlace: (
    place: Place,
    opts?: {
      withSafety?: boolean
      silent?: boolean
      activity?: { action: string; summary: string }
    },
  ) => Promise<void>
  setPlaceStatus: (
    placeId: string,
    status: PlaceStatus,
    activity?: { action: string; summary: string },
  ) => Promise<void>
  saveDaNotes: (
    placeId: string,
    notesEn: string,
    notesAr: string,
    opts?: {
      silent?: boolean
      /** When true (default), set place status to needs_changes after notes persist. */
      setNeedsChanges?: boolean
      activity?: { action: string; summary: string }
    },
  ) => Promise<void>
  saveSafetyNotes: (
    placeId: string,
    notesEn: string,
    notesAr: string,
    opts?: {
      silent?: boolean
      activity?: { action: string; summary: string }
    },
  ) => Promise<void>
  removePlace: (
    id: string,
    activity?: { action: string; summary: string },
  ) => Promise<void>
  saveFinance: (
    draft: FinanceDraft,
    activity?: { action: string; summary: string },
  ) => Promise<void>
  setFinanceStatusRemote: (
    id: string,
    status: FinanceStatus,
    activity?: { action: string; summary: string },
  ) => Promise<void>
  saveMemberMeta: (id: string, patch: Partial<Member>) => Promise<void>
  saveMemberPassword: (id: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const emptyStore = (): AdminStore => ({
  members: [],
  places: [],
  finance: [],
  activity: [],
})

const AdminCtx = createContext<Ctx | null>(null)

export function AdminProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<Session | null>(() =>
    readSession(),
  )
  const [store, setStore] = useState<AdminStore>(emptyStore)
  const [waitlist, setWaitlist] = useState<WaitlistRow[]>([])
  const [placeReads, setPlaceReads] = useState<PlaceReadReceipt[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const unread = useMemo(() => {
    if (!session) return emptyUnreadBadges()
    return computeUnreadBadges(session.roleKey, store.places, placeReads)
  }, [session, store.places, placeReads])

  const setSession = useCallback((s: Session | null) => {
    writeSession(s)
    setAdminToken(s?.token ?? null)
    setSessionState(s)
    if (!s) {
      setStore(emptyStore())
      setWaitlist([])
      setPlaceReads([])
    }
  }, [])

  const refresh = useCallback(async (opts?: { silent?: boolean }) => {
    if (!session) {
      setStore(emptyStore())
      setWaitlist([])
      setPlaceReads([])
      return
    }
    // Silent refreshes (autosave) must not toggle the Shell loading banner —
    // that banner was the floating "card" users saw on every draft keystroke.
    if (!opts?.silent) setLoading(true)
    setError(null)
    try {
      const bundle = await fetchAdminBundle(session.roleKey)
      setStore({
        members: bundle.members,
        places: bundle.places,
        finance: bundle.finance,
        activity: bundle.activity,
      })
      setWaitlist(bundle.waitlist)
      setPlaceReads(bundle.placeReads)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load admin data'
      setError(message)
    } finally {
      if (!opts?.silent) setLoading(false)
    }
  }, [session])

  const markPlaceOpened = useCallback(
    async (place: Place) => {
      if (!session) return
      const kinds = kindsToMarkOnOpen(session.roleKey, place)
      if (kinds.length === 0) return
      const now = new Date().toISOString()
      // Optimistic local clear so the nav badge drops immediately.
      setPlaceReads((prev) => {
        const next = prev.filter(
          (r) =>
            !(r.placeId === place.id && (kinds as UnreadKind[]).includes(r.kind)),
        )
        for (const kind of kinds) {
          next.push({ placeId: place.id, kind, readAt: now })
        }
        return next
      })
      try {
        await markPlaceReadApi(place.id, kinds)
      } catch {
        // Soft-fail: next refresh restores accurate receipts.
        await refresh({ silent: true })
      }
    },
    [refresh, session],
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  const savePlace = useCallback(
    async (
      place: Place,
      opts?: {
        withSafety?: boolean
        silent?: boolean
        activity?: { action: string; summary: string }
      },
    ) => {
      await upsertPlaceApi(place)
      if (opts?.withSafety) {
        await upsertPlaceSafetyApi(place, session!.memberId)
      }
      if (opts?.activity) {
        await logActivityApi(opts.activity.action, opts.activity.summary)
      }
      await refresh({ silent: opts?.silent })
    },
    [refresh, session],
  )

  const setPlaceStatus = useCallback(
    async (
      placeId: string,
      status: PlaceStatus,
      activity?: { action: string; summary: string },
    ) => {
      await patchPlaceStatusApi(placeId, status)
      if (activity) {
        await logActivityApi(activity.action, activity.summary)
      }
      await refresh()
    },
    [refresh],
  )

  const saveDaNotes = useCallback(
    async (
      placeId: string,
      notesEn: string,
      notesAr: string,
      opts?: {
        silent?: boolean
        setNeedsChanges?: boolean
        activity?: { action: string; summary: string }
      },
    ) => {
      if (!session) throw new Error('Not signed in')
      await upsertPlaceDaNotesApi(placeId, notesEn, notesAr, session.memberId)
      const shouldSetNeedsChanges = opts?.setNeedsChanges !== false
      if (shouldSetNeedsChanges) {
        const current = store.places.find((p) => p.id === placeId)
        if (current && current.status !== 'needs_changes') {
          try {
            await patchPlaceStatusApi(placeId, 'needs_changes')
            if (!opts?.activity) {
              await logActivityApi(
                'place.da_notes_needs_changes',
                `Notes for DAs updated — set ${current.nameEn || 'place'} to Needs changes`,
              )
            }
          } catch {
            // Notes already saved. CFO may be blocked from status on some
            // statuses (trigger); CEO path should succeed. Soft-fail status.
          }
        }
      }
      if (opts?.activity) {
        await logActivityApi(opts.activity.action, opts.activity.summary)
      }
      await refresh({ silent: opts?.silent })
    },
    [refresh, session, store.places],
  )

  const saveSafetyNotes = useCallback(
    async (
      placeId: string,
      notesEn: string,
      notesAr: string,
      opts?: {
        silent?: boolean
        activity?: { action: string; summary: string }
      },
    ) => {
      if (!session) throw new Error('Not signed in')
      await upsertPlaceSafetyNotesApi(
        placeId,
        notesEn,
        notesAr,
        session.memberId,
      )
      if (opts?.activity) {
        await logActivityApi(opts.activity.action, opts.activity.summary)
      }
      await refresh({ silent: opts?.silent })
    },
    [refresh, session],
  )

  const removePlace = useCallback(
    async (
      id: string,
      activity?: { action: string; summary: string },
    ) => {
      await deletePlaceApi(id)
      if (activity) await logActivityApi(activity.action, activity.summary)
      await refresh()
    },
    [refresh],
  )

  const saveFinance = useCallback(
    async (
      draft: FinanceDraft,
      activity?: { action: string; summary: string },
    ) => {
      await upsertFinanceApi(draft)
      if (activity) await logActivityApi(activity.action, activity.summary)
      await refresh()
    },
    [refresh],
  )

  const setFinanceStatusRemote = useCallback(
    async (
      id: string,
      status: FinanceStatus,
      activity?: { action: string; summary: string },
    ) => {
      const existing = store.finance.find((f) => f.id === id)
      if (!existing) throw new Error('Draft not found')
      await upsertFinanceApi({
        ...existing,
        status,
        updatedAt: new Date().toISOString(),
      })
      if (activity) await logActivityApi(activity.action, activity.summary)
      await refresh()
    },
    [refresh, store.finance],
  )

  const saveMemberMeta = useCallback(
    async (id: string, patch: Partial<Member>) => {
      await updateMemberMetaApi(id, {
        jobTitle: patch.jobTitle,
        isActive: patch.isActive,
        displayName: patch.displayName,
      })
      if (
        session &&
        session.memberId === id &&
        typeof patch.displayName === 'string' &&
        patch.displayName.trim()
      ) {
        setSession({ ...session, displayName: patch.displayName.trim() })
      }
      await refresh()
    },
    [refresh, session, setSession],
  )

  const saveMemberPassword = useCallback(
    async (id: string, password: string) => {
      await setMemberPasswordApi(id, password)
      await refresh()
    },
    [refresh],
  )

  const logout = useCallback(async () => {
    await logoutApi()
    setSession(null)
  }, [setSession])

  const value = useMemo(
    () => ({
      session,
      setSession,
      store,
      waitlist,
      unread,
      loading,
      error,
      refresh,
      markPlaceOpened,
      savePlace,
      setPlaceStatus,
      saveDaNotes,
      saveSafetyNotes,
      removePlace,
      saveFinance,
      setFinanceStatusRemote,
      saveMemberMeta,
      saveMemberPassword,
      logout,
    }),
    [
      session,
      setSession,
      store,
      waitlist,
      unread,
      loading,
      error,
      refresh,
      markPlaceOpened,
      savePlace,
      setPlaceStatus,
      saveDaNotes,
      saveSafetyNotes,
      removePlace,
      saveFinance,
      setFinanceStatusRemote,
      saveMemberMeta,
      saveMemberPassword,
      logout,
    ],
  )

  return <AdminCtx.Provider value={value}>{children}</AdminCtx.Provider>
}

export function useAdmin() {
  const ctx = useContext(AdminCtx)
  if (!ctx) throw new Error('useAdmin outside provider')
  return ctx
}

export { daCanSubmit, safetyComplete }
