import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Truck,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  PackageCheck,
  Clock,
  MapPin,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api, { unwrap } from "../components/Api";
import Seo from "../components/common/Seo";
import { subscribeOrderTracking } from "../utils/orderCable";
import { extractApiError } from "../utils/validation";

const OrderTrack = () => {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchTrack = useCallback(
    async ({ silent = false } = {}) => {
      if (!slug) return;
      try {
        if (!silent) setLoading(true);
        else setRefreshing(true);

        const res = await api.get(`orders/${slug}/track`);
        const payload = unwrap(res);
        setData(payload ? { order: payload } : null);
        setError("");
      } catch (err) {
        const msg = extractApiError(err, "Unable to fetch tracking details");
        setError(msg);
        if (!silent) toast.error(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [slug]
  );

  useEffect(() => {
    fetchTrack();
  }, [fetchTrack]);

  useEffect(() => {
    if (!slug) return undefined;
    const unsubscribe = subscribeOrderTracking(slug, (liveUpdate) => {
      setData((prev) => {
        if (!prev?.order) return prev;
        return {
          ...prev,
          order: {
            ...prev.order,
            status: liveUpdate.status ?? prev.order.status,
            payment_status: liveUpdate.payment_status ?? prev.order.payment_status,
            estimated_delivery: liveUpdate.estimated_delivery ?? prev.order.estimated_delivery,
            ndr_status: liveUpdate.ndr_status ?? prev.order.ndr_status,
            ndr_reason: liveUpdate.ndr_reason ?? prev.order.ndr_reason,
            rto_status: liveUpdate.rto_status ?? prev.order.rto_status,
            milestones: liveUpdate.milestones ?? prev.order.milestones,
            tracking_events: liveUpdate.tracking_events ?? prev.order.tracking_events,
            shiprocket: liveUpdate.shiprocket ?? prev.order.shiprocket,
          },
        };
      });
      toast.success(`Order update: ${(liveUpdate.status || "").replaceAll("_", " ")}`);
    });

    const pollInterval = setInterval(() => {
      fetchTrack({ silent: true });
    }, 20000);

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
      clearInterval(pollInterval);
    };
  }, [slug, fetchTrack]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-gray-700" />
      </div>
    );
  }

  if (error || !data?.order) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <p className="text-gray-700 font-medium mb-4">{error || "No tracking data found for this order."}</p>
        <Link to="/user-profile" className="px-5 py-2.5 bg-gray-900 text-white rounded-lg text-sm font-medium">
          Back to Orders
        </Link>
      </div>
    );
  }

  const { order } = data;
  const rawMilestones = Array.isArray(order?.milestones) ? order.milestones : [];
  const isTerminalAlt = [
    "cancelled",
    "returned",
    "refunded",
    "rto_initiated",
    "rto_in_transit",
    "rto_delivered",
  ].includes(order.status);
  const milestones = rawMilestones.filter((m) => {
    if (isTerminalAlt) {
      return m.reached || m.key === order.status;
    }
    return !["cancelled", "returned", "refunded"].includes(m.key);
  });

  const lastReachedIndex = milestones.reduce((acc, m, i) => (m.reached ? i : acc), -1);
  const trackingEvents = Array.isArray(order.tracking_events) ? order.tracking_events : [];

  const formatDate = (iso) => {
    if (!iso) return "";
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (iso) => {
    if (!iso) return "";
    return new Date(iso).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDateTime = (iso) => {
    if (!iso) return "";
    return `${formatDate(iso)}, ${formatTime(iso)}`;
  };

  const hasDeliveryException = ["delivery_failed", "ndr_pending"].includes(order.status) || Boolean(order.ndr_status);
  const hasRto =
    ["rto_initiated", "rto_in_transit", "rto_delivered"].includes(order.status) || Boolean(order.rto_status);

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <Seo title={`Track order ${order.order_number}`} noindex />
      <div className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to={`/orders/${order.order_number}`} className="p-2 hover:bg-gray-100 rounded-lg">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium uppercase tracking-wide text-gray-500">Real-Time Tracking</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-green-100 text-green-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-pulse" />
                  Live
                </span>
              </div>
              <div className="text-lg font-bold text-gray-900">Order {order.order_number}</div>
            </div>
          </div>

          <button
            onClick={() => fetchTrack({ silent: true })}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm border rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {order.estimated_delivery && !isTerminalAlt && order.status !== "delivered" && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-gray-500">Estimated Delivery (Not Guaranteed)</p>
              <p className="text-lg font-semibold text-gray-900">
                {new Date(order.estimated_delivery).toLocaleDateString("en-IN", {
                  weekday: "short",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700 capitalize">
              {(order.status_display || order.status || "").replaceAll("_", " ")}
            </span>
          </div>
        )}

        {hasDeliveryException && !hasRto && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-amber-900">Delivery Attempt Exception (NDR)</h3>
              <p className="text-sm text-amber-800 mt-1">
                {order.ndr_reason || "Courier could not complete delivery on the latest attempt."}
              </p>
              {order.ndr_attempts > 0 && (
                <p className="text-xs text-amber-700 mt-1">Delivery attempts recorded: {order.ndr_attempts}</p>
              )}
            </div>
          </div>
        )}

        {hasRto && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-900">
                Return to Origin ({(order.rto_status || order.status || "").replaceAll("_", " ")})
              </h3>
              <p className="text-sm text-red-800 mt-1">
                This shipment is being returned to the seller warehouse. Please contact support for assistance or a
                replacement.
              </p>
            </div>
          </div>
        )}

        {order.shiprocket ? (
          <div className="bg-blue-50 rounded-xl border border-blue-200 p-5">
            <div className="flex flex-wrap items-center gap-4 justify-between">
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-blue-100 rounded-lg text-blue-700">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-semibold text-blue-950">Shiprocket Courier Shipment</div>
                  <div className="text-sm text-gray-700 mt-1">
                    Courier Partner:{" "}
                    <span className="font-medium">{order.shiprocket.courier_name || "Assigning courier"}</span>
                  </div>
                  <div className="text-sm text-gray-700">
                    AWB Number:{" "}
                    <span className="font-mono font-semibold text-gray-900">
                      {order.shiprocket.awb_code || "Pending AWB Assignment"}
                    </span>
                  </div>
                  {order.shiprocket.pickup_status && (
                    <div className="text-xs text-gray-700 mt-1 capitalize">
                      Pickup Status: {order.shiprocket.pickup_status.replaceAll("_", " ")}
                      {order.shiprocket.pickup_scheduled_date &&
                        ` • Scheduled: ${formatDateTime(order.shiprocket.pickup_scheduled_date)}`}
                    </div>
                  )}
                  {order.shiprocket.last_status && (
                    <div className="text-xs text-blue-800 mt-1">
                      Latest Courier Status: {order.shiprocket.last_status}
                      {order.shiprocket.last_synced_at && ` (${formatDateTime(order.shiprocket.last_synced_at)})`}
                    </div>
                  )}
                </div>
              </div>
              {order.shiprocket.tracking_url && (
                <a
                  href={order.shiprocket.tracking_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
                >
                  <span>Track on Shiprocket</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-3 text-sm text-gray-600">
            <PackageCheck className="w-5 h-5 text-gray-500 flex-shrink-0" />
            <span>
              Your order is being prepared for dispatch via Shiprocket. Courier &amp; AWB details will appear here once
              assigned.
            </span>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-6">Order Milestones</h2>
          <div className="relative">
            {milestones.map((m, idx) => {
              const isCurrent = idx === lastReachedIndex;
              return (
                <div key={m.key} className="flex gap-4 pb-8 last:pb-0 relative">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center z-10 ${
                        m.reached
                          ? isCurrent
                            ? "bg-green-600 text-white ring-4 ring-green-100"
                            : "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      {m.reached ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                    </div>
                    {idx < milestones.length - 1 && (
                      <div className={`w-0.5 flex-1 mt-1 ${m.reached ? "bg-green-500" : "bg-gray-200"}`} />
                    )}
                  </div>

                  <div className="flex-1 pt-1">
                    <div className="flex justify-between items-start gap-2 flex-wrap">
                      <h3 className={`font-semibold ${m.reached ? "text-gray-900" : "text-gray-400"}`}>{m.name}</h3>
                      {m.reached_at && (
                        <span className="text-xs font-medium text-gray-500">{formatDateTime(m.reached_at)}</span>
                      )}
                    </div>
                    <p className={`text-sm mt-0.5 ${m.reached ? "text-gray-600" : "text-gray-400"}`}>{m.explanation}</p>
                    {m.notes && (
                      <p className="text-xs text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-3 py-1.5 mt-2">
                        {m.notes}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {trackingEvents.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Courier Tracking Timeline</h2>
            <div className="space-y-4">
              {trackingEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start justify-between gap-4 border-b border-gray-100 pb-3 last:border-0 last:pb-0"
                >
                  <div className="space-y-1">
                    <div className="font-semibold text-sm text-gray-900">{ev.status}</div>
                    {ev.description && ev.description !== ev.status && (
                      <div className="text-xs text-gray-600">{ev.description}</div>
                    )}
                    {ev.location && (
                      <div className="inline-flex items-center gap-1 text-xs text-gray-500">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{ev.location}</span>
                      </div>
                    )}
                  </div>
                  <div className="text-right text-xs text-gray-500 flex-shrink-0">
                    <div className="font-medium text-gray-700">{formatDate(ev.event_time)}</div>
                    <div className="inline-flex items-center gap-1 justify-end">
                      <Clock className="w-3 h-3" />
                      <span>{formatTime(ev.event_time)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderTrack;
