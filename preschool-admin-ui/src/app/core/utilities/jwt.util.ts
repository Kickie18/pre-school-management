/** Decodes a JWT payload without verifying the signature (client-side display only). */
export function decodeJwtPayload<T = Record<string, unknown>>(token: string): T | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = atob(normalized);
    return JSON.parse(decodeURIComponent(escape(decoded))) as T;
  } catch {
    return null;
  }
}

export function isJwtExpired(token: string, skewSeconds = 0): boolean {
  const payload = decodeJwtPayload<{ exp?: number }>(token);
  if (!payload?.exp) return true;
  const expiryMs = payload.exp * 1000 - skewSeconds * 1000;
  return Date.now() >= expiryMs;
}
