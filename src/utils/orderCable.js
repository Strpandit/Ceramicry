import { subscribe } from "../lib/cable";
import { hasSession } from "../lib/authStore";

export function subscribeOrderTracking(orderNumber, onUpdate) {
  if (!hasSession() || !orderNumber) return () => {};
  return subscribe({ channel: "OrderTrackingChannel", order_number: orderNumber }, onUpdate);
}
