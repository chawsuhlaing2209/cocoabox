const STORAGE_KEY = "chocobox_anon_id";

function generateAnonId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  // Fallback: simple random string
  return (
    "anon-" +
    Math.random().toString(36).slice(2) +
    "-" +
    Date.now().toString(36)
  );
}

/**
 * Returns a stable anonymous identifier for this browser.
 * Stored in localStorage under "chocobox_anon_id".
 */
export function getOrCreateAnonId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const existing = window.localStorage.getItem(STORAGE_KEY);
    if (existing) return existing;

    const next = generateAnonId();
    window.localStorage.setItem(STORAGE_KEY, next);
    return next;
  } catch {
    return null;
  }
}

