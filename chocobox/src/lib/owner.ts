const OWNER_BOXES_KEY = "chocobox_owner_boxes";

function readOwnerBoxIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OWNER_BOXES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeOwnerBoxIds(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OWNER_BOXES_KEY, JSON.stringify(ids));
  } catch {
    // Silent: not critical for runtime.
  }
}

export function addOwnerBoxId(boxId: string) {
  const ids = readOwnerBoxIds();
  if (ids.includes(boxId)) return;
  ids.push(boxId);
  writeOwnerBoxIds(ids);
}

export function isOwnerBox(boxId: string): boolean {
  return readOwnerBoxIds().includes(boxId);
}

