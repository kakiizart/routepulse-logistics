const isBrowser = typeof window !== 'undefined';

export function sessionGet<T>(key: string, defaultValue: T): T {
  if (!isBrowser) return defaultValue;
  try {
    const raw = sessionStorage.getItem(key);
    if (raw === null) return defaultValue;
    return JSON.parse(raw) as T;
  } catch {
    return defaultValue;
  }
}

export function sessionSet<T>(key: string, value: T): void {
  if (!isBrowser) return;
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // quota exceeded or private browsing
  }
}

export function sessionRemove(key: string): void {
  if (!isBrowser) return;
  try {
    sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}
