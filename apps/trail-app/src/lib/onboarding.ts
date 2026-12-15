const KEY = 'darboha.trail-app.onboarding-seen'

export function hasSeenOnboarding(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return true
  }
}

export function markOnboardingSeen() {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    // ignore quota / private mode
  }
}

/** Dev/settings helper — not wired to UI yet. */
export function resetOnboardingSeen() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}
