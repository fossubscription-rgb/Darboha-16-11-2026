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

type AppPrefs = {
  theme: ThemeMode
  glass: GlassMode
  navLabels: boolean
  setTheme: (theme: ThemeMode) => void
  setGlass: (glass: GlassMode) => void
  setNavLabels: (on: boolean) => void
}

const STORAGE_KEY = 'darboha-trail-prefs'

type Stored = {
  theme?: ThemeMode
  glass?: GlassMode
  navLabels?: boolean
}

const AppPrefsContext = createContext<AppPrefs | null>(null)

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
  const [navLabels, setNavLabelsState] = useState<boolean>(
    initial.navLabels ?? true,
  )

  const persist = useCallback(
    (patch: Partial<Stored>) => {
      const current = readStored()
      writeStored({ ...current, ...patch })
    },
    [],
  )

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

  const setNavLabels = useCallback(
    (on: boolean) => {
      setNavLabelsState(on)
      persist({ navLabels: on })
    },
    [persist],
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.glass = glass
  }, [theme, glass])

  const value = useMemo<AppPrefs>(
    () => ({
      theme,
      glass,
      navLabels,
      setTheme,
      setGlass,
      setNavLabels,
    }),
    [theme, glass, navLabels, setTheme, setGlass, setNavLabels],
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
