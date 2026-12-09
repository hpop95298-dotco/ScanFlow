/**
 * Per-browser UI preferences (language, theme). Storage may be unavailable
 * (private mode, blocked site data), so every access is guarded and the app
 * works without it. Never store business or sensitive data here.
 */
export function readPreference(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writePreference(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Preference simply won't persist.
  }
}
