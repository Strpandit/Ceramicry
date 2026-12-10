// One shared ActionCable WebSocket per tab, authenticated with a 60-second ticket
// (credentials never go into the URL), with automatic reconnect and re-subscribe.
import Api, { API_ORIGIN } from "../components/Api";
import { hasSession, onSessionChange } from "./authStore";

const CABLE_URL = (import.meta.env.REACT_APP_CABLE_URL || API_ORIGIN.replace(/^http/i, "ws") + "/cable").replace(
  /\/$/,
  ""
);
const MAX_BACKOFF_MS = 30000;

let socket = null;
let connecting = false;
let retries = 0;
let retryTimer = null;
const subscriptions = new Map(); // identifier -> Set(callback)

function send(payload) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
}

function scheduleReconnect() {
  if (retryTimer || subscriptions.size === 0 || !hasSession()) return;
  const delay = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** retries) + Math.floor(Math.random() * 500);
  retries += 1;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    connect();
  }, delay);
}

async function connect() {
  if (connecting || socket || subscriptions.size === 0 || !hasSession()) return;
  connecting = true;
  try {
    const res = await Api.post("cable_ticket");
    const ticket = res.data?.data?.ticket;
    if (!ticket) throw new Error("No cable ticket");

    const ws = new WebSocket(`${CABLE_URL}?ticket=${encodeURIComponent(ticket)}`);
    socket = ws;
    ws.onopen = () => {
      retries = 0;
      subscriptions.forEach((_cbs, identifier) => send({ command: "subscribe", identifier }));
    };
    ws.onmessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!data?.identifier || !data.message) return;
      subscriptions.get(data.identifier)?.forEach((cb) => cb(data.message));
    };
    ws.onclose = () => {
      if (socket === ws) socket = null;
      scheduleReconnect();
    };
    ws.onerror = () => ws.close();
  } catch {
    socket = null;
    scheduleReconnect();
  } finally {
    connecting = false;
  }
}

function disconnect() {
  clearTimeout(retryTimer);
  retryTimer = null;
  retries = 0;
  if (socket) {
    const ws = socket;
    socket = null;
    ws.onclose = null;
    ws.close();
  }
}

onSessionChange((user) => {
  if (!user) {
    subscriptions.clear();
    disconnect();
  }
});

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    retries = 0;
    connect();
  });
}

export function subscribe(channelParams, callback) {
  const identifier = JSON.stringify(channelParams);
  if (!subscriptions.has(identifier)) subscriptions.set(identifier, new Set());
  subscriptions.get(identifier).add(callback);

  if (socket?.readyState === WebSocket.OPEN) send({ command: "subscribe", identifier });
  else connect();

  return () => {
    const set = subscriptions.get(identifier);
    if (!set) return;
    set.delete(callback);
    if (set.size === 0) {
      subscriptions.delete(identifier);
      send({ command: "unsubscribe", identifier });
      if (subscriptions.size === 0) disconnect();
    }
  };
}
