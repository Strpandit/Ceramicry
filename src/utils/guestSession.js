const GUEST_TOKEN_KEY = "ceramicry_guest_token";

function newToken() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return `gst_${crypto.randomUUID()}`;
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return `gst_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

export function getGuestToken() {
  try {
    let token = localStorage.getItem(GUEST_TOKEN_KEY);
    if (!token || token.length < 16) {
      token = newToken();
      localStorage.setItem(GUEST_TOKEN_KEY, token);
    }
    return token;
  } catch {
    return newToken();
  }
}

export function setGuestToken(token) {
  try {
    if (token) localStorage.setItem(GUEST_TOKEN_KEY, token);
  } catch {
    /* storage unavailable */
  }
}
