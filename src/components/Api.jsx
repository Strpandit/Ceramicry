import axios from "axios";
import { getGuestToken } from "../utils/guestSession";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:3000/api/";

const Api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

let refreshPromise = null;

const clearCustomerSession = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("userId");
  localStorage.removeItem("userInfo");
  window.dispatchEvent(new Event("auth:logout"));
};

Api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers["Authorization"] = `Bearer ${token}`;
    config.headers["Token"] = `Bearer ${token}`;
  }
  config.headers["X-Guest-Token"] = getGuestToken();
  return config;
});

Api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || "";

    if (
      status === 401 &&
      !originalRequest?._retry &&
      !url.includes("login") &&
      !url.includes("signup") &&
      !url.includes("refresh")
    ) {
      const refreshToken = localStorage.getItem("refresh_token");
      if (!refreshToken) {
        clearCustomerSession();
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${API_BASE_URL}refresh`, { refresh_token: refreshToken })
            .finally(() => {
              refreshPromise = null;
            });
        }

        const res = await refreshPromise;
        const newToken = res.data?.token;
        const newRefreshToken = res.data?.refresh_token;

        if (!newToken) {
          clearCustomerSession();
          return Promise.reject(error);
        }

        localStorage.setItem("token", newToken);
        if (newRefreshToken) {
          localStorage.setItem("refresh_token", newRefreshToken);
        }

        originalRequest.headers["Authorization"] = `Bearer ${newToken}`;
        originalRequest.headers["Token"] = `Bearer ${newToken}`;
        return Api(originalRequest);
      } catch (refreshError) {
        clearCustomerSession();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default Api;
