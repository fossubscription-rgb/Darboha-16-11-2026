import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type ThemeMode = 'light' | 'dark'
export type GlassMode = 'liquid' | 'solid'

/** Opacity of liquid glass fill, 15–90 (percent). Higher = more opaque. */
export const GLASS_OPACITY_MIN = 15
export const GLASS_OPACITY_MAX = 90
export const GLASS_OPACITY_DEFAULT = 55

type AppPrefs = {
  theme: ThemeMode
  glass: GlassMode
  glassOpacity: number
  navLabels: boolean
  setTheme: (theme: ThemeMode) => void
  setGlass: (glass: GlassMode) => void
  setGlassOpacity: (opacity: number) => void
  setNavLabels: (on: boolean) => void
}

const STORAGE_KEY = 'darboha-trail-prefs'

type Stored = {
  theme?: ThemeMode
  glass?: GlassMode
  glassOpacity?: number
  navLabels?: boolean
}

const AppPrefsContext = createContext<AppPrefs | null>(null)

function clampOpacity(n: number): number {
  if (!Number.isFinite(n)) return GLASS_OPACITY_DEFAULT
  return Math.min(GLASS_OPACITY_MAX, Math.max(GLASS_OPACITY_MIN, Math.round(n)))
}

function readStored(): Stored {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Stored
  } catch {
    return {}
  }
}

function writeStored(next: Stored) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
}

export function AppPrefsProvider({ children }: { children: ReactNode }) {
  const initial = typeof window === 'undefined' ? {} : readStored()
  const [theme, setThemeState] = useState<ThemeMode>(initial.theme || 'light')
  const [glass, setGlassState] = useState<GlassMode>(initial.glass || 'liquid')
  const [glassOpacity, setGlassOpacityState] = useState<number>(
    clampOpacity(initial.glassOpacity ?? GLASS_OPACITY_DEFAULT),
  )
  const [navLabels, setNavLabelsState] = useState<boolean>(
    initial.navLabels ?? true,
  )

  const persist = useCallback((patch: Partial<Stored>) => {
    const current = readStored()
    writeStored({ ...current, ...patch })
  }, [])

  const setTheme = useCallback(
    (next: ThemeMode) => {
      setThemeState(next)
      persist({ theme: next })
    },
    [persist],
  )

  const setGlass = useCallback(
    (next: GlassMode) => {
      setGlassState(next)
      persist({ glass: next })
    },
    [persist],
  )

  const setGlassOpacity = useCallback(
    (next: number) => {
      const clamped = clampOpacity(next)
      setGlassOpacityState(clamped)
      persist({ glassOpacity: clamped })
    },
    [persist],
  )

  const setNavLabels = useCallback(
    (on: boolean) => {
      setNavLabelsState(on)
      persist({ navLabels: on })
    },
    [persist],
  )

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.glass = glass
    root.style.setProperty('--nav-glass-opacity', String(glassOpacity))
  }, [theme, glass, glassOpacity])

  const value = useMemo<AppPrefs>(
    () => ({
      theme,
      glass,
      glassOpacity,
      navLabels,
      setTheme,
      setGlass,
      setGlassOpacity,
      setNavLabels,
    }),
    [
      theme,
      glass,
      glassOpacity,
      navLabels,
      setTheme,
      setGlass,
      setGlassOpacity,
      setNavLabels,
    ],
  )

  return (
    <AppPrefsContext.Provider value={value}>{children}</AppPrefsContext.Provider>
  )
}

export function useAppPrefs(): AppPrefs {
  const ctx = useContext(AppPrefsContext)
  if (!ctx) throw new Error('useAppPrefs must be used within AppPrefsProvider')
  return ctx
}
