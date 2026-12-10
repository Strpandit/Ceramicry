import axios from "axios";
import { getGuestToken } from "../utils/guestSession";
import { clearSession, getAccessToken, getRefreshToken, setSession } from "../lib/authStore";

// Accepts the old REACT_APP_API_URL value (".../api/") and points it at the versioned API.
function resolveApiBase() {
  const raw = (import.meta.env.REACT_APP_API_URL || "http://localhost:3000/api/").trim();
  const withSlash = raw.endsWith("/") ? raw : `${raw}/`;
  if (/\/api\/v\d+\/$/.test(withSlash)) return withSlash;
  if (/\/api\/$/.test(withSlash)) return `${withSlash}v1/`;
  return `${withSlash}api/v1/`;
}

export const API_BASE_URL = resolveApiBase();
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v\d+\/$/, "");

const Api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
});

let refreshPromise = null;

// Exchanges the stored refresh token for a new access token. Concurrent callers share one request.
export function refreshSession() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return Promise.reject(new Error("No session"));

  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_BASE_URL}refresh`, { refresh_token: refreshToken }, { timeout: 15000 })
      .then((res) => {
        const data = res.data?.data || {};
        if (!data.token) throw new Error("Session expired");
        setSession(data);
        return data;
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          clearSession();
          window.dispatchEvent(new Event("auth:logout"));
        }
        throw err;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

Api.interceptors.request.use(async (config) => {
  const isAuthCall = /(^|\/)(login|signup|refresh)$/.test(config.url || "");
  // Access token is memory-only: after a page reload, get one before the first authenticated call.
  if (!isAuthCall && !getAccessToken() && getRefreshToken()) {
    try {
      await refreshSession();
    } catch {
      /* the request continues without auth and the API answers 401 */
    }
  }
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers["X-Guest-Token"] = getGuestToken();
  return config;
});

Api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config || {};
    const status = error.response?.status;
    const url = originalRequest.url || "";

    if (
      status === 401 &&
      !originalRequest._retry &&
      !/(^|\/)(login|signup|refresh|logout)$/.test(url) &&
      getRefreshToken()
    ) {
      originalRequest._retry = true;
      try {
        await refreshSession();
        originalRequest.headers.Authorization = `Bearer ${getAccessToken()}`;
        return Api(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError?.response ? refreshError : error);
      }
    }
    return Promise.reject(error);
  }
);

// Returns the `data` part of the standard { success, data, meta } envelope.
export const unwrap = (res) => res?.data?.data;
export const metaOf = (res) => res?.data?.meta || {};

export default Api;
