export function subscribeOrderTracking(orderNumber, onUpdate) {
  const token = localStorage.getItem("token");
  if (!token || !orderNumber) return () => {};

  const apiBase = process.env.REACT_APP_API_URL || "http://localhost:3000/api/";
  const defaultWs = apiBase
    .replace(/^http/i, "ws")
    .replace(/\/api\/?$/, "/cable");
  const cableBase = process.env.REACT_APP_CABLE_URL || defaultWs;
  const wsUrl = `${cableBase}?token=${encodeURIComponent(token)}`;

  const identifier = JSON.stringify({
    channel: "OrderTrackingChannel",
    order_number: orderNumber,
  });

  let ws;
  let closedByCaller = false;

  try {
    ws = new WebSocket(wsUrl);
    ws.onopen = () => {
      ws.send(JSON.stringify({ command: "subscribe", identifier }));
    };
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "ping" || data.type === "welcome" || data.type === "confirm_subscription") {
          return;
        }
        if (data.identifier === identifier && data.message) {
          onUpdate(data.message);
        }
      } catch {}
    };
    ws.onerror = () => {};
    ws.onclose = () => {
      if (!closedByCaller) {
        ws = null;
      }
    };
  } catch {
    return () => {};
  }

  return () => {
    closedByCaller = true;
    try {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ command: "unsubscribe", identifier }));
      }
      ws?.close();
    } catch {}
  };
}
