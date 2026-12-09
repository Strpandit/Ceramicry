const GUEST_TOKEN_KEY = "ceramicry_guest_token";

export function getGuestToken() {
  let token = localStorage.getItem(GUEST_TOKEN_KEY);
  if (!token) {
    token = `gst_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    localStorage.setItem(GUEST_TOKEN_KEY, token);
  }
  return token;
}

export function setGuestToken(token) {
  if (token) {
    localStorage.setItem(GUEST_TOKEN_KEY, token);
  }
}
