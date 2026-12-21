import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Circle,
  Truck,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  PackageCheck,
  Clock,
  MapPin,
  KeyRound,
  RotateCcw,
  Check,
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
      <div className="flex min-h-screen items-center justify-center bg-[#FAF6F0]">
        <div
          className="h-12 w-12 animate-spin rounded-full border-4 border-[#E3C79B] border-t-[#A9512A]"
          role="status"
          aria-label="Loading tracking details"
        />
      </div>
    );
  }

  if (error || !data?.order) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-[#FAF6F0] px-4 text-center">
        <p className="mb-4 font-medium text-[#4E3122]">{error || "No tracking data found for this order."}</p>
        <Link
          to="/user-profile"
          className="rounded-lg bg-[#A9512A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#8f4423]"
        >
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

  const currentMilestone = milestones[lastReachedIndex];
  const returns = Array.isArray(order.return_requests) ? order.return_requests : [];
  const showOtp = order.status === "out_for_delivery" && order.delivery_otp && !order.delivery_otp_verified;
  const progress = milestones.length > 1 ? Math.max(0, lastReachedIndex) / (milestones.length - 1) : 0;
  const RETURN_STEPS = {
    requested: "Return requested, awaiting approval",
    approved: "Approved, pickup being arranged",
    pickup_scheduled: "Pickup scheduled",
    received: "Received at our warehouse",
    inspected: "Item checked, refund being processed",
    refunded: "Refunded",
    rejected: "Return declined",
    closed: "Closed",
  };

  const card = "rounded-xl border border-[#E3C79B]/70 bg-white shadow-sm";

  return (
    <div className="min-h-screen bg-[#FAF6F0] pb-12 text-[#4E3122]">
      <Seo title={`Track order ${order.order_number}`} noindex />
      <div className="border-b border-[#E3C79B]/70 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to={`/orders/${order.order_number}`}
              className="rounded-lg p-2 hover:bg-[#FAF6F0]"
              aria-label="Back to order details"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium uppercase tracking-wide text-[#4E3122]/60">Track order</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-medium text-green-700">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-600" aria-hidden="true" />
                  Live
                </span>
              </div>
              <h1 className="truncate text-lg font-bold">Order {order.order_number}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchTrack({ silent: true })}
            disabled={refreshing}
            className="flex flex-shrink-0 items-center gap-1.5 rounded-lg border border-[#E3C79B] px-3 py-1.5 text-sm hover:bg-[#FAF6F0] disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
            <span className="hidden sm:inline">Refresh</span>
            <span className="sr-only sm:hidden">Refresh</span>
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:py-8">
        <section className={`${card} p-5 sm:p-6`} aria-label="Order progress">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#4E3122]/60">Current status</p>
              <p className="text-xl font-bold text-[#A9512A] sm:text-2xl">
                {currentMilestone?.name || (order.status_display || order.status || "").replaceAll("_", " ")}
              </p>
              {currentMilestone?.explanation && (
                <p className="mt-1 text-sm text-[#4E3122]/75">{currentMilestone.explanation}</p>
              )}
            </div>
            {order.estimated_delivery && !isTerminalAlt && order.status !== "delivered" && (
              <div className="rounded-lg bg-[#FAF6F0] px-4 py-2 text-right">
                <p className="text-[11px] uppercase tracking-wider text-[#4E3122]/60">Estimated delivery</p>
                <p className="text-sm font-semibold">
                  {new Date(order.estimated_delivery).toLocaleDateString("en-IN", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })}
                </p>
                <p className="text-[10px] text-[#4E3122]/50">Not guaranteed</p>
              </div>
            )}
          </div>

          {milestones.length > 1 && (
            <div
              className="mt-6"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
              aria-label="Order progress"
            >
              <div className="h-2 overflow-hidden rounded-full bg-[#E3C79B]/40">
                <div
                  className="h-full rounded-full bg-[#A9512A] transition-all duration-500"
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
              <ol className="mt-2 hidden justify-between text-[11px] font-medium sm:flex">
                {milestones.map((m, idx) => (
                  <li
                    key={m.key}
                    className={`text-center ${m.reached ? "text-[#A9512A]" : "text-[#4E3122]/40"} ${idx === lastReachedIndex ? "font-bold" : ""}`}
                  >
                    {m.name}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>

        {showOtp && (
          <section
            className="flex items-start gap-3 rounded-xl border border-[#A9512A]/40 bg-[#A9512A]/10 p-5"
            aria-label="Delivery code"
          >
            <KeyRound className="mt-0.5 h-5 w-5 flex-shrink-0 text-[#A9512A]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Your delivery code</p>
              <p className="my-1 font-mono text-2xl font-bold tracking-[0.3em] text-[#A9512A]">{order.delivery_otp}</p>
              <p className="text-xs text-[#4E3122]/75">
                Give this code to the delivery person only when you have received your parcel. We have also emailed it
                to you.
              </p>
            </div>
          </section>
        )}

        {hasDeliveryException && !hasRto && (
          <section className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-5">
            <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" aria-hidden="true" />
            <div>
              <h2 className="font-semibold text-amber-900">Delivery attempt could not be completed</h2>
              <p className="mt-1 text-sm text-amber-800">
                {order.ndr_reason || "The courier could not complete delivery on the latest attempt."}
              </p>
              {order.ndr_attempts > 0 && (
                <p className="mt-1 text-xs text-amber-700">Delivery attempts so far: {order.ndr_attempts}</p>
              )}
            </div>
          </section>
        )}

        {hasRto && (
          <section className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5">
            <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" aria-hidden="true" />
            <div>
              <h2 className="font-semibold text-red-900">
                Returning to us ({(order.rto_status || order.status || "").replaceAll("_", " ")})
              </h2>
              <p className="mt-1 text-sm text-red-800">
                This parcel is on its way back to our warehouse. Please contact support for help or a replacement.
              </p>
            </div>
          </section>
        )}

        {order.shiprocket ? (
          <section className={`${card} p-5`} aria-label="Courier details">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-[#A9512A]/10 p-2.5 text-[#A9512A]">
                  <Truck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="text-sm">
                  <h2 className="font-semibold">Courier details</h2>
                  <p className="mt-1 text-[#4E3122]/80">
                    Courier:{" "}
                    <span className="font-medium text-[#4E3122]">
                      {order.shiprocket.courier_name || "Being assigned"}
                    </span>
                  </p>
                  <p className="text-[#4E3122]/80">
                    AWB:{" "}
                    <span className="font-mono font-semibold text-[#4E3122]">
                      {order.shiprocket.awb_code || "Will appear once assigned"}
                    </span>
                  </p>
                  {order.shiprocket.pickup_status && (
                    <p className="mt-1 text-xs capitalize text-[#4E3122]/70">
                      Pickup: {order.shiprocket.pickup_status.replaceAll("_", " ")}
                      {order.shiprocket.pickup_scheduled_date &&
                        ` • ${formatDateTime(order.shiprocket.pickup_scheduled_date)}`}
                    </p>
                  )}
                  {order.shiprocket.last_status && (
                    <p className="mt-1 text-xs text-[#A9512A]">
                      Latest: {order.shiprocket.last_status}
                      {order.shiprocket.last_synced_at && ` (${formatDateTime(order.shiprocket.last_synced_at)})`}
                    </p>
                  )}
                </div>
              </div>
              {order.shiprocket.tracking_url && (
                <a
                  href={order.shiprocket.tracking_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#A9512A] px-4 py-2 text-sm font-medium text-white hover:bg-[#8f4423]"
                >
                  <span>Track on courier site</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </section>
        ) : (
          <section className={`${card} flex items-center gap-3 p-5 text-sm text-[#4E3122]/80`}>
            <PackageCheck className="h-5 w-5 flex-shrink-0 text-[#A9512A]" aria-hidden="true" />
            <span>
              Your order is being prepared for dispatch. Courier and AWB details will appear here once assigned.
            </span>
          </section>
        )}

        {returns.length > 0 && (
          <section className={`${card} p-5 sm:p-6`} aria-label="Returns">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
              <RotateCcw className="h-5 w-5 text-[#A9512A]" aria-hidden="true" />
              Your return
            </h2>
            <div className="space-y-3">
              {returns.map((rr) => (
                <div key={rr.id} className="rounded-lg bg-[#FAF6F0] p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold">{rr.return_number}</span>
                    <span className="font-semibold text-[#A9512A]">
                      {RETURN_STEPS[rr.status] || rr.status.replaceAll("_", " ")}
                    </span>
                  </div>
                  {rr.pickup_awb && (
                    <p className="mt-1 text-xs text-[#4E3122]/75">
                      Pickup by {rr.pickup_courier || "our courier partner"} · AWB{" "}
                      <span className="font-mono font-semibold text-[#4E3122]">{rr.pickup_awb}</span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <section className={`${card} p-5 sm:p-6`} aria-label="Order timeline">
          <h2 className="mb-5 text-lg font-bold">Order journey</h2>
          <ol className="relative">
            {milestones.map((m, idx) => {
              const isCurrent = idx === lastReachedIndex;
              return (
                <li
                  key={m.key}
                  className="relative flex gap-4 pb-7 last:pb-0"
                  aria-current={isCurrent ? "step" : undefined}
                >
                  <div className="flex flex-col items-center">
                    <div
                      className={`z-10 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full ${
                        m.reached
                          ? isCurrent
                            ? "bg-[#A9512A] text-white ring-4 ring-[#A9512A]/20"
                            : "bg-[#A9512A]/15 text-[#A9512A]"
                          : "bg-[#E3C79B]/30 text-[#4E3122]/40"
                      }`}
                    >
                      {m.reached ? (
                        <Check className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Circle className="h-4 w-4" aria-hidden="true" />
                      )}
                    </div>
                    {idx < milestones.length - 1 && (
                      <div
                        className={`mt-1 w-0.5 flex-1 ${m.reached && idx < lastReachedIndex ? "bg-[#A9512A]" : "bg-[#E3C79B]/60"}`}
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 pt-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-0.5">
                      <h3 className={`font-semibold ${m.reached ? "" : "text-[#4E3122]/40"}`}>{m.name}</h3>
                      {m.reached_at && (
                        <span className="text-xs font-medium text-[#4E3122]/60">{formatDateTime(m.reached_at)}</span>
                      )}
                    </div>
                    <p className={`mt-0.5 text-sm ${m.reached ? "text-[#4E3122]/75" : "text-[#4E3122]/40"}`}>
                      {m.explanation}
                    </p>
                    {m.notes && (
                      <p className="mt-2 rounded-md border border-[#E3C79B]/60 bg-[#FAF6F0] px-3 py-1.5 text-xs text-[#4E3122]/80">
                        {m.notes}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {trackingEvents.length > 0 && (
          <section className={`${card} p-5 sm:p-6`} aria-label="Courier updates">
            <h2 className="mb-4 text-lg font-bold">Courier updates</h2>
            <ul className="space-y-4">
              {trackingEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="flex flex-col gap-1 border-b border-[#E3C79B]/50 pb-3 last:border-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-sm font-semibold">{ev.status}</div>
                    {ev.description && ev.description !== ev.status && (
                      <div className="text-xs text-[#4E3122]/75">{ev.description}</div>
                    )}
                    {ev.location && (
                      <div className="inline-flex items-center gap-1 text-xs text-[#4E3122]/60">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{ev.location}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex-shrink-0 text-xs text-[#4E3122]/60 sm:text-right">
                    <div className="font-medium text-[#4E3122]/80">{formatDate(ev.event_time)}</div>
                    <div className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      <span>{formatTime(ev.event_time)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
};

export default OrderTrack;
