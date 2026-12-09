import { createContext, useState, useEffect, useCallback } from "react";
import api from "../components/Api";

export const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const userInfo = localStorage.getItem("userInfo");
      return userInfo ? JSON.parse(userInfo) : null;
    } catch {
      return null;
    }
  });

  const login = useCallback((userData) => {
    if (userData.token) localStorage.setItem("token", userData.token);
    if (userData.refresh_token) localStorage.setItem("refresh_token", userData.refresh_token);
    if (userData.id) localStorage.setItem("userId", String(userData.id));
    const safeUser = {
      id: userData.id,
      full_name: userData.full_name || userData.name,
      email: userData.email,
    };
    localStorage.setItem("userInfo", JSON.stringify(safeUser));
    setUser(safeUser);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem("refresh_token");
    try {
      if (refreshToken) {
        await api.post("logout", { refresh_token: refreshToken });
      }
    } catch {}
    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("userId");
    localStorage.removeItem("userInfo");
    sessionStorage.removeItem("activeTab");
    setUser(null);
  }, []);

  useEffect(() => {
    const handleForceLogout = () => setUser(null);
    window.addEventListener("auth:logout", handleForceLogout);
    return () => window.removeEventListener("auth:logout", handleForceLogout);
  }, []);

  return (
    <UserContext.Provider value={{ user, login, logout }}>
      {children}
    </UserContext.Provider>
  );
};
