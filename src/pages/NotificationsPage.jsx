import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Trash2, Settings } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../components/Api";
import { subscribeNotifications } from "../utils/notificationCable";
import { extractApiError } from "../utils/validation";

import Seo from "../components/common/Seo";
const NotificationsPage = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState("list");
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [prefs, setPrefs] = useState({
    in_app_enabled: true,
    email_enabled: true,
    push_enabled: true,
    order_updates: true,
    payment_updates: true,
    delivery_updates: true,
    support_updates: true,
    promotional_opt_in: false,
  });

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get(`notifications?page=${page}&per_page=15`);
      setNotifications(Array.isArray(res.data?.data) ? res.data.data : []);
      setUnreadCount(res.data?.meta?.unread_count || 0);
      setTotalPages(res.data?.meta?.pagination?.total_pages || 1);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load notifications"));
    } finally {
      setLoading(false);
    }
  }, [page]);

  const fetchPrefs = useCallback(async () => {
    try {
      const res = await api.get("notifications/preferences");
      if (res.data?.data) setPrefs(res.data.data);
    } catch {
      /* non-critical: ignore */
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    fetchPrefs();
  }, [fetchNotifications, fetchPrefs]);

  useEffect(() => {
    return subscribeNotifications((incoming) => {
      setNotifications((prev) => [incoming, ...prev]);
      setUnreadCount(incoming.unread_count ?? ((c) => c + 1));
    });
  }, []);

  const handleMarkRead = async (item) => {
    if (!item.read) {
      try {
        const res = await api.patch(`notifications/${item.id}/read`);
        setUnreadCount(res.data?.meta?.unread_count ?? Math.max(0, unreadCount - 1));
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, read: true, read_at: new Date().toISOString() } : n))
        );
      } catch {
        /* non-critical: ignore */
      }
    }
    if (item.action_url) navigate(item.action_url);
  };

  const handleMarkAllRead = async () => {
    try {
      await api.post("notifications/mark_all_read");
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success("All notifications marked as read");
    } catch {
      /* non-critical: ignore */
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await api.delete(`notifications/${id}`);
      setUnreadCount(res.data?.meta?.unread_count ?? unreadCount);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch {
      /* non-critical: ignore */
    }
  };

  const handleSavePrefs = async (nextPrefs) => {
    setPrefs(nextPrefs);
    try {
      await api.patch("notifications/preferences", nextPrefs);
      toast.success("Notification preferences saved");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update preferences"));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <Seo title="Notifications" noindex />
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-[#A9512A] text-white rounded-xl flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Notification Center</h1>
              <p className="text-sm text-gray-600">{unreadCount} unread notifications</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab("list")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${tab === "list" ? "bg-[#A9512A] text-white" : "bg-white border text-gray-700"}`}
            >
              Notifications
            </button>
            <button
              onClick={() => setTab("preferences")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold ${tab === "preferences" ? "bg-[#A9512A] text-white" : "bg-white border text-gray-700"}`}
            >
              <Settings className="w-4 h-4" />
              <span>Preferences</span>
            </button>
          </div>
        </div>

        {tab === "list" ? (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-3 border-b flex justify-between items-center bg-gray-50">
              <span className="text-sm font-medium text-gray-700">Recent Updates</span>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A9512A] hover:text-[#8f4423]"
                >
                  <CheckCheck className="w-4 h-4" />
                  <span>Mark all as read</span>
                </button>
              )}
            </div>

            {loading ? (
              <div className="p-10 text-center text-gray-500">Loading notifications...</div>
            ) : notifications.length === 0 ? (
              <div className="p-12 text-center text-gray-500">You have no notifications yet.</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-5 flex items-start justify-between gap-4 hover:bg-gray-50 transition-colors ${!n.read ? "bg-[#FAF6F0]/40" : ""}`}
                  >
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n)}
                      className="flex-1 cursor-pointer text-left rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900"
                    >
                      <span className="flex items-center gap-2 mb-1">
                        {!n.read && <span className="w-2 h-2 rounded-full bg-[#A9512A]" />}
                        <span className="font-semibold text-gray-900 text-sm">{n.title}</span>
                      </span>
                      <span className="block text-sm text-gray-600">{n.message}</span>
                      <span className="block text-xs text-gray-400 mt-1.5">
                        {new Date(n.created_at).toLocaleString("en-IN")}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(n.id)}
                      className="p-2 text-gray-400 hover:text-red-600 rounded-lg"
                      title="Dismiss"
                      aria-label={`Dismiss notification: ${n.title}`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="p-4 border-t flex justify-center gap-3">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1.5 border rounded text-sm disabled:opacity-50"
                >
                  Prev
                </button>
                <span className="text-sm text-gray-600 self-center">
                  Page {page} of {totalPages}
                </span>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1.5 border rounded text-sm disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 mb-3">Notification Channels</h2>
              <div className="space-y-3">
                {[
                  { key: "in_app_enabled", label: "In-App Notifications" },
                  { key: "email_enabled", label: "Email Notifications" },
                  { key: "push_enabled", label: "Browser Push Notifications" },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between p-3 border rounded-xl cursor-pointer"
                  >
                    <span className="text-sm font-medium text-gray-800">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(prefs[item.key])}
                      onChange={(e) => handleSavePrefs({ ...prefs, [item.key]: e.target.checked })}
                      className="w-4 h-4"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-gray-900 mb-3">Notification Topics</h2>
              <div className="space-y-3">
                {[
                  { key: "order_updates", label: "Order Status Updates" },
                  { key: "payment_updates", label: "Payment & Refund Alerts" },
                  { key: "delivery_updates", label: "Shipment & Delivery Alerts" },
                  { key: "support_updates", label: "Support Ticket Replies" },
                  { key: "promotional_opt_in", label: "Promotional Offers, Coupons & Cart Reminders (Consent)" },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between p-3 border rounded-xl cursor-pointer"
                  >
                    <span className="text-sm font-medium text-gray-800">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(prefs[item.key])}
                      onChange={(e) => handleSavePrefs({ ...prefs, [item.key]: e.target.checked })}
                      className="w-4 h-4"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
