import type { User } from "@/types/auth";

export const AUTH_TOKEN_COOKIE = "localmind_token";
export const AUTH_USER_COOKIE = "localmind_user";
const DEFAULT_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function setCookie(
  name: string,
  value: string,
  maxAgeSeconds = DEFAULT_MAX_AGE_SECONDS,
): void {
  if (typeof document === "undefined") return;
  const encoded = encodeURIComponent(value);
  document.cookie = `${name}=${encoded}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
}

export function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const cookies = document.cookie ? document.cookie.split(";") : [];
  for (const item of cookies) {
    const trimmed = item.trim();
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex);
    if (key === name) {
      try {
        return decodeURIComponent(trimmed.slice(eqIndex + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function deleteCookie(name: string): void {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

export function setAuthCookies(token: string, user: User): void {
  setCookie(AUTH_TOKEN_COOKIE, token);
  setCookie(AUTH_USER_COOKIE, JSON.stringify(user));
}

export function getAuthToken(): string | null {
  return getCookie(AUTH_TOKEN_COOKIE);
}

export function getStoredUser(): User | null {
  const raw = getCookie(AUTH_USER_COOKIE);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function clearAuthCookies(): void {
  deleteCookie(AUTH_TOKEN_COOKIE);
  deleteCookie(AUTH_USER_COOKIE);
}
