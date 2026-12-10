/**
 * Token utility functions for mobile authentication
 */

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

/**
 * Get token expiration time in milliseconds
 */
export function getTokenExpiration(token: string): number | null {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") return null;
  return payload.exp * 1000;
}

/**
 * Check if a JWT token is expired or will expire soon
 */
export function isTokenExpired(token: string, bufferMinutes: number = 2): boolean {
  const expirationTime = getTokenExpiration(token);
  if (expirationTime === null) return true;
  const bufferTime = bufferMinutes * 60 * 1000;
  return Date.now() >= expirationTime - bufferTime;
}
