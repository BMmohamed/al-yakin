/**
 * Browser-side throttle for the dashboard password forms. It stops someone
 * guessing through the page; it does not protect the Supabase API itself,
 * which has its own server-side rate limits.
 */
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOGIN_WINDOW_MS = 3 * 60 * 1000;

const STORAGE_KEY = "al_yaqeen_login_failures";

// Used when localStorage is unavailable (blocked or full).
let memoryFailures: number[] = [];

function recentFailures(now: number): number[] {
  let stored = memoryFailures;
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? "[]"
    );
    if (Array.isArray(parsed)) stored = parsed;
  } catch {
    // Keep the in-memory list.
  }
  return stored.filter(
    (at) => typeof at === "number" && at <= now && now - at < LOGIN_WINDOW_MS
  );
}

function save(failures: number[]) {
  memoryFailures = failures;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(failures));
  } catch {
    // The in-memory list still applies until the page reloads.
  }
}

/** Milliseconds until another attempt is allowed; 0 when allowed now. */
export function loginLockRemainingMs(now = Date.now()): number {
  const failures = recentFailures(now);
  if (failures.length < MAX_LOGIN_ATTEMPTS) return 0;
  const oldest = failures[failures.length - MAX_LOGIN_ATTEMPTS];
  return oldest + LOGIN_WINDOW_MS - now;
}

export function recordLoginFailure(now = Date.now()) {
  save([...recentFailures(now), now]);
}

export function clearLoginFailures() {
  save([]);
}

export function formatLockMessage(remainingMs: number): string {
  const seconds = Math.ceil(remainingMs / 1000);
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return `محاولات كثيرة خاطئة. حاول مرة أخرى بعد ${clock}.`;
}
