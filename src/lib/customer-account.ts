export interface NotificationPrefs {
  transactional: true;
  priceAlerts: boolean;
  newsletter: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  transactional: true,
  priceAlerts: false,
  newsletter: false,
};

export function normalizeNotificationPrefs(raw: unknown): NotificationPrefs {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_NOTIFICATION_PREFS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    transactional: true, // Always on for transactional updates
    priceAlerts: obj.priceAlerts === true,
    newsletter: obj.newsletter === true,
  };
}

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const ALLOWED_AVATAR_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export function validateAvatarFile(file: { size: number; type: string }): { ok: true } | { ok: false; error: string } {
  if (!ALLOWED_AVATAR_MIME_TYPES.has(file.type)) {
    return { ok: false, error: "Only JPG, PNG, WebP, or AVIF images are allowed." };
  }
  if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
    return { ok: false, error: "Avatar image must be 2 MB or smaller." };
  }
  return { ok: true };
}

export const MAX_RECENT_SEARCHES = 20;

/** Newest first, no duplicates (case-insensitive), at most MAX_RECENT_SEARCHES. */
export function mergeRecentSearch(list: string[], query: string): string[] {
  const q = query.trim().replace(/\s+/g, " ");
  if (!q) return list.slice(0, MAX_RECENT_SEARCHES);
  return [q, ...list.filter((s) => s.toLowerCase() !== q.toLowerCase())].slice(0, MAX_RECENT_SEARCHES);
}

export function computeDeletionSchedule(from = new Date()): Date {
  return new Date(from.getTime() + 30 * 24 * 60 * 60 * 1000);
}

/**
 * Enforces strict customer record ownership: a customer (USER role) may only read/modify
 * records whose userId matches their own authenticated session.userId.
 */
export function assertCustomerOwnership(
  sessionUserId: string | null | undefined,
  recordUserId: string | null | undefined,
): boolean {
  if (!sessionUserId || !recordUserId) return false;
  return sessionUserId === recordUserId;
}

