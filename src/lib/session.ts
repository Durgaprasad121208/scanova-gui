/**
 * Browser-side storage for the admin login and viewer unlock tokens.
 * Viewer tokens are kept per scanner link (slug).
 */
const ADMIN_TOKEN = 'scanova.admin.token';
const ADMIN_USER = 'scanova.admin.user';
const viewerKey = (slug: string) => `scanova.viewer.${slug}`;

const isBrowser = () => typeof window !== 'undefined';

export function getAdminToken(): string | null {
  return isBrowser() ? localStorage.getItem(ADMIN_TOKEN) : null;
}

export function saveAdminSession(token: string, user: { name: string; email: string }) {
  localStorage.setItem(ADMIN_TOKEN, token);
  localStorage.setItem(ADMIN_USER, JSON.stringify(user));
}

export function getAdminUser(): { name: string; email: string } | null {
  if (!isBrowser()) return null;
  try {
    return JSON.parse(localStorage.getItem(ADMIN_USER) ?? 'null');
  } catch {
    return null;
  }
}

export function clearAdminSession() {
  localStorage.removeItem(ADMIN_TOKEN);
  localStorage.removeItem(ADMIN_USER);
}

interface StoredViewerToken {
  token: string;
  expiresAt: string;
}

/** "Keep unlocked" uses localStorage; otherwise the token lives only for this browser tab. */
export function saveViewerToken(slug: string, token: string, expiresAt: string, remember: boolean) {
  const value = JSON.stringify({ token, expiresAt } satisfies StoredViewerToken);
  (remember ? localStorage : sessionStorage).setItem(viewerKey(slug), value);
}

export function getViewerSession(slug: string): StoredViewerToken | null {
  if (!isBrowser()) return null;
  const raw = sessionStorage.getItem(viewerKey(slug)) ?? localStorage.getItem(viewerKey(slug));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredViewerToken;
    if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
      clearViewerToken(slug);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getViewerToken(slug: string): string | null {
  return getViewerSession(slug)?.token ?? null;
}

export function clearViewerToken(slug: string) {
  sessionStorage.removeItem(viewerKey(slug));
  localStorage.removeItem(viewerKey(slug));
}

/** Remembers the project header for the files pages, so they don't count as another scan. */
export function cacheViewerProject(slug: string, project: unknown) {
  sessionStorage.setItem(`scanova.viewer.project.${slug}`, JSON.stringify(project));
}

export function getCachedViewerProject<T>(slug: string): T | null {
  if (!isBrowser()) return null;
  try {
    return JSON.parse(sessionStorage.getItem(`scanova.viewer.project.${slug}`) ?? 'null') as T | null;
  } catch {
    return null;
  }
}
