// Session storage for the storefront.
// - The short-lived access token (15 min) lives only in memory, so a stolen localStorage
//   dump never contains a usable API credential.
// - The refresh token is rotated on every use and the API revokes the whole session if an
//   old one is replayed.
const REFRESH_KEY = "ceramicry_refresh_token";
const USER_KEY = "ceramicry_user";
const LEGACY_KEYS = ["token", "refresh_token", "userId", "userInfo"];

let accessToken = null;
const listeners = new Set();

function safeStorage(fn, fallback = null) {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

// One-time migration from the old storage layout.
safeStorage(() => {
  const legacyRefresh = localStorage.getItem("refresh_token");
  if (legacyRefresh && !localStorage.getItem(REFRESH_KEY)) localStorage.setItem(REFRESH_KEY, legacyRefresh);
  LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
});

export function getAccessToken() {
  return accessToken;
}

export function getRefreshToken() {
  return safeStorage(() => localStorage.getItem(REFRESH_KEY));
}

export function getStoredUser() {
  return safeStorage(() => JSON.parse(localStorage.getItem(USER_KEY) || "null"));
}

export function hasSession() {
  return Boolean(accessToken || getRefreshToken());
}

export function setSession({ token, refresh_token: refreshToken, user }) {
  if (token) accessToken = token;
  safeStorage(() => {
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
    if (user) {
      localStorage.setItem(
        USER_KEY,
        JSON.stringify({
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          email_verified: user.email_verified,
        })
      );
    }
  });
  listeners.forEach((fn) => fn(getStoredUser()));
}

export function updateStoredUser(patch) {
  const current = getStoredUser();
  if (!current) return;
  safeStorage(() => localStorage.setItem(USER_KEY, JSON.stringify({ ...current, ...patch })));
  listeners.forEach((fn) => fn(getStoredUser()));
}

export function clearSession() {
  accessToken = null;
  safeStorage(() => {
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  });
  listeners.forEach((fn) => fn(null));
}

export function onSessionChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
