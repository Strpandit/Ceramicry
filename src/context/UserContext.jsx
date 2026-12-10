import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import api, { refreshSession } from "../components/Api";
import {
  clearSession,
  getRefreshToken,
  getStoredUser,
  onSessionChange,
  setSession,
  updateStoredUser,
} from "../lib/authStore";

export const UserContext = createContext({ user: null, ready: false });

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(() => getStoredUser());
  // "ready" becomes true once we know whether the stored session is still valid,
  // so protected pages never flash or redirect too early after a reload.
  const [ready, setReady] = useState(() => !getRefreshToken());

  useEffect(() => onSessionChange(setUser), []);

  useEffect(() => {
    if (!getRefreshToken()) return;
    refreshSession()
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const handleForceLogout = () => {
      clearSession();
      setUser(null);
    };
    window.addEventListener("auth:logout", handleForceLogout);
    return () => window.removeEventListener("auth:logout", handleForceLogout);
  }, []);

  // Accepts the `data` object returned by /login, /signup or /refresh.
  const login = useCallback((session) => {
    setSession(session);
    setReady(true);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    try {
      if (refreshToken) await api.post("logout", { refresh_token: refreshToken });
    } catch {
      /* logging out locally is enough */
    }
    clearSession();
    try {
      sessionStorage.removeItem("activeTab");
    } catch {
      /* ignore */
    }
  }, []);

  const markEmailVerified = useCallback(() => updateStoredUser({ email_verified: true }), []);

  const value = useMemo(
    () => ({ user, ready, isLoggedIn: Boolean(user), login, logout, markEmailVerified }),
    [user, ready, login, logout, markEmailVerified]
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};
