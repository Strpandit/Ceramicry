export function subscribeNotifications(onNotification) {
  const token = localStorage.getItem("token");
  if (!token) return () => {};

  const apiBase = process.env.REACT_APP_API_URL || "http://localhost:3000/api/";
  const defaultWs = apiBase.replace(/^http/i, "ws").replace(/\/api\/?$/, "/cable");
  const cableBase = process.env.REACT_APP_CABLE_URL || defaultWs;
  const wsUrl = `${cableBase}?token=${encodeURIComponent(token)}`;

  const identifier = JSON.stringify({ channel: "NotificationChannel" });
  let ws;

  try {
    ws = new WebSocket(wsUrl);
    ws.onopen = () => {
      ws.send(JSON.stringify({ command: "subscribe", identifier }));
    };
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "ping" || data.type === "welcome" || data.type === "confirm_subscription") return;
        if (data.identifier === identifier && data.message) {
          onNotification(data.message);
        }
      } catch {}
    };
    ws.onerror = () => {};
  } catch {
    return () => {};
  }

  return () => {
    try {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ command: "unsubscribe", identifier }));
      }
      ws?.close();
    } catch {}
  };
}
