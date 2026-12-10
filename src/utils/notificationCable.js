import { subscribe } from "../lib/cable";
import { hasSession } from "../lib/authStore";

export function subscribeNotifications(onNotification) {
  if (!hasSession()) return () => {};
  return subscribe({ channel: "NotificationChannel" }, onNotification);
}
