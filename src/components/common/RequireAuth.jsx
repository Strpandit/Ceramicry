import { useContext } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { UserContext } from "../../context/UserContext";
import PageLoader from "./PageLoader";

// Waits for the session check after a reload, then sends signed-out visitors to /login
// with a redirect back to the page they wanted.
export default function RequireAuth({ children }) {
  const { user, ready } = useContext(UserContext);
  const location = useLocation();

  if (!ready) return <PageLoader />;
  if (!user) {
    const back = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(back)}`} replace />;
  }
  return children;
}

// Only same-site relative paths are allowed as a post-login destination.
export function safeRedirect(target, fallback = "/user-profile") {
  if (typeof target !== "string" || !target.startsWith("/") || target.startsWith("//")) return fallback;
  return target;
}
