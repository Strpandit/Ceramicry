import { useEffect, useMemo, useState, useCallback } from "react";
import { ArrowLeft, Package, MapPin, CreditCard, Download, Phone, Mail, RotateCw, X } from "lucide-react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { load } from "@cashfreepayments/cashfree-js";
import api, { unwrap } from "../components/Api";
import Seo from "../components/common/Seo";
import { useCart } from "../context/CartContext";
import { subscribeOrderTracking } from "../utils/orderCable";
import { extractApiError } from "../utils/validation";

const RETURN_STATUS_TEXT = {
  requested: "Return requested, awaiting approval",
  approved: "Approved, pickup being arranged",
  pickup_scheduled: "Pickup scheduled",
  received: "Received at our warehouse",
  inspected: "Item checked, refund being processed",
  refunded: "Refunded",
  rejected: "Return declined",
  closed: "Closed",
};

const REFUND_STATUS_TEXT = {
  pending: "Being confirmed with the payment gateway",
  initiated: "Refund initiated, it can take 5 to 7 working days",
  completed: "Refunded to your original payment method",
  failed: "Refund failed, our team will retry",
};

const OrderDetails = () => {
  const navigate = useNavigate();
  const { slug } = useParams();
  const { fetchCart } = useCart();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelNotes, setCancelNotes] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [retryingPayment, setRetryingPayment] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState("");
  const [returnComments, setReturnComments] = useState("");
  const [returnQuantities, setReturnQuantities] = useState({});
  const [returnImages, setReturnImages] = useState([]);
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!slug) return;
    try {
      setLoading(true);
      const res = await api.get(`orders/${slug}`);
      const loaded = res.data?.data || null;
      setOrder(loaded);
      if (loaded?.order_items) {
        const initQty = {};
        loaded.order_items.forEach((oi) => {
          initQty[oi.id] = oi.returnable_quantity ?? oi.active_quantity ?? oi.quantity;
        });
        setReturnQuantities(initQty);
      }
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load order"));
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    if (!slug) return undefined;
    return subscribeOrderTracking(slug, (liveUpdate) => {
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              status: liveUpdate.status ?? prev.status,
              payment_status: liveUpdate.payment_status ?? prev.payment_status,
              can_be_cancelled: liveUpdate.can_cancel ?? prev.can_be_cancelled,
              can_be_returned: liveUpdate.can_return ?? prev.can_be_returned,
              shiprocket: liveUpdate.shiprocket ?? prev.shiprocket,
            }
          : prev
      );
    });
  }, [slug]);

  const formatPrice = (price) => `₹${Number(price || 0).toLocaleString("en-IN")}`;

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const getStatusBadge = useMemo(() => {
    const status = order?.status || "";
    switch (status) {
      case "delivered":
        return "bg-green-100 text-green-700";
      case "out_for_delivery":
        return "bg-[#F3EBDD] text-[#A9512A]";
      case "shipped":
      case "in_transit":
        return "bg-purple-100 text-purple-700";
      case "pending":
      case "pending_payment":
      case "confirmed":
      case "processing":
      case "packed":
      case "ready_to_ship":
        return "bg-yellow-100 text-yellow-700";
      case "cancelled":
      case "payment_failed":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  }, [order]);

  const canCancel =
    order?.can_be_cancelled ??
    ["pending", "pending_payment", "confirmed", "processing", "packed"].includes(order?.status);
  const canReturn = order?.can_be_returned ?? false;
  const canRetryPayment = Boolean(order?.can_retry_payment);

  const handleReorder = async (itemIds = null) => {
    if (!order) return;
    setReordering(true);
    try {
      const res = await api.post(`orders/${order.order_number}/reorder`, itemIds ? { order_item_ids: itemIds } : {});
      const data = res.data?.data || {};
      await fetchCart();
      if (data.price_changes?.length > 0) {
        toast("Note: Current product prices or tax rates differ from this past order.", { icon: "ℹ️" });
      }
      if (data.unavailable_items?.length > 0) {
        toast(`${data.unavailable_items.length} item(s) unavailable and skipped.`, { icon: "⚠️" });
      }
      toast.success(res.data?.message || "Added to cart");
      navigate("/cart");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to reorder"));
    } finally {
      setReordering(false);
    }
  };

  const handleDownloadInvoice = async () => {
    if (!order) return;
    try {
      const res = await api.get(`orders/${order.order_number}/invoice`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${order.order_number}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractApiError(err, "Invoice is not available yet"));
    }
  };

  const handleRetryPayment = async () => {
    if (!order) return;
    setRetryingPayment(true);
    try {
      const res = await api.post(`orders/${order.order_number}/retry_payment`);
      const payment = unwrap(res)?.payment || unwrap(res) || {};
      const modeEnv = (import.meta.env.VITE_CASHFREE_MODE || "sandbox").toLowerCase();
      const cashfree = await load({ mode: modeEnv === "production" ? "production" : "sandbox" });
      const cfRes = await cashfree.checkout({ paymentSessionId: payment.payment_session_id, redirectTarget: "_modal" });
      if (cfRes?.error) toast.error(cfRes.error.message || "Payment was not completed");
      // The server confirms the real status with Cashfree.
      navigate(
        `/payment-success?order_id=${encodeURIComponent(order.order_number)}&token=${encodeURIComponent(payment.token)}`
      );
    } catch (err) {
      toast.error(extractApiError(err, "Unable to initiate payment"));
    } finally {
      setRetryingPayment(false);
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    try {
      setCancelling(true);
      const res = await api.patch(`orders/${order.order_number}/cancel`, {
        notes: cancelNotes.trim() || "Customer requested cancellation",
      });
      setOrder(res.data?.data);
      toast.success(res.data?.message || "Order cancelled");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to cancel order"));
    } finally {
      setCancelling(false);
    }
  };

  const handleCancelSingleItem = async (orderItemId, qty) => {
    if (!order) return;
    try {
      const res = await api.post(`orders/${order.order_number}/cancel_items`, {
        items: [{ order_item_id: orderItemId, quantity: qty }],
        reason: "Customer cancelled item",
      });
      setOrder(res.data?.data);
      toast.success(res.data?.message || "Item cancelled");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to cancel item"));
    }
  };

  const DAMAGE_REASONS = { "Damaged item received": "damaged", "Defective / chipped ceramic": "defective" };
  const needsPhotos = Boolean(DAMAGE_REASONS[returnReason]);

  const handleSubmitReturn = async (e) => {
    e.preventDefault();
    if (!order) return;
    if (!returnReason) {
      toast.error("Please select a reason for the return");
      return;
    }
    if (!Object.values(returnQuantities).some((q) => Number(q) > 0)) {
      toast.error("Select at least one item to return");
      return;
    }
    if (returnImages.length > 5) {
      toast.error("You can upload up to 5 photos");
      return;
    }
    if (needsPhotos && returnImages.length === 0) {
      toast.error("Please upload at least one clear photo of the damaged item and its packaging");
      return;
    }
    setSubmittingReturn(true);
    try {
      const fd = new FormData();
      fd.append("order_number", order.order_number);
      fd.append("reason", returnReason);
      if (returnComments.trim()) fd.append("comments", returnComments.trim());

      Object.entries(returnQuantities).forEach(([oiId, qty], idx) => {
        if (Number(qty) > 0) {
          fd.append(`items[${idx}][order_item_id]`, oiId);
          fd.append(`items[${idx}][quantity]`, qty);
          fd.append(`items[${idx}][condition]`, DAMAGE_REASONS[returnReason] || "unopened");
        }
      });
      Array.from(returnImages).forEach((f) => fd.append("images[]", f));

      await api.post("returns", fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Return request submitted");
      setShowReturnModal(false);
      await fetchOrder();
    } catch (err) {
      toast.error(extractApiError(err, "Unable to submit return request"));
    } finally {
      setSubmittingReturn(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-gray-700 mx-auto mb-4" />
          <p className="text-gray-600">Loading order…</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <p className="text-gray-600 mb-4">Order not found</p>
        <Link to="/user-profile" className="px-5 py-2.5 bg-[#A9512A] text-white rounded-lg text-sm font-medium">
          Back to My Orders
        </Link>
      </div>
    );
  }

  const subtotal = Number(order.subtotal || 0);
  const tax = Number(order.tax_amount || 0);
  const shipping = Number(order.shipping_amount || 0);
  const total = Number(order.total_amount || 0);
  const discountToShow = Number(order.discount_amount || 0) + Number(order.automatic_discount_amount || 0);
  const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || "ceramicry@gmail.com";
  const supportPhone = import.meta.env.VITE_SUPPORT_PHONE || "+91 99900-21009";

  return (
    <div className="min-h-screen bg-gray-50">
      <Seo title={`Order ${order.order_number}`} noindex />
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center space-x-4">
            <button onClick={() => navigate("/user-profile")} className="p-2 hover:bg-gray-100 rounded-lg">
              <ArrowLeft className="w-6 h-6 text-gray-700" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Order Details</h1>
              <p className="text-gray-600 text-sm">
                Order {order.order_number}
                {order.invoice_number ? ` • Invoice ${order.invoice_number}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              onClick={() => handleReorder()}
              disabled={reordering}
              className="flex items-center space-x-1.5 px-4 py-2 border border-gray-900 text-gray-900 rounded-lg hover:bg-gray-100 text-sm font-semibold disabled:opacity-50"
            >
              <RotateCw className="w-4 h-4" />
              <span>{reordering ? "Adding..." : "Reorder All"}</span>
            </button>
            {order.invoice_available && (
              <button
                type="button"
                onClick={handleDownloadInvoice}
                className="flex items-center space-x-2 px-4 py-2 bg-[#A9512A] text-white rounded-lg hover:bg-[#8f4423] text-sm font-medium"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Tax Invoice PDF</span>
              </button>
            )}
            <span className={`px-4 py-2 rounded-full text-sm font-semibold capitalize ${getStatusBadge}`}>
              {(order.status_display || order.status || "").replaceAll("_", " ")}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {order.delivery_otp && (
          <div role="status" className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4">
            <p className="text-sm text-amber-900">
              Your order is out for delivery. Share this code with the delivery partner only when you receive the
              parcel.
            </p>
            <p className="mt-2 text-2xl font-bold tracking-widest text-amber-900">{order.delivery_otp}</p>
          </div>
        )}
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <p className="text-sm text-gray-600">Estimated Delivery</p>
                  <p className="font-medium text-gray-900">{formatDate(order.estimated_delivery)}</p>
                </div>
                <Link
                  to={`/orders/${order.order_number}/track`}
                  className="px-4 py-2 bg-[#A9512A] text-white rounded-lg hover:bg-[#8f4423] font-medium text-sm"
                >
                  Track Order Live
                </Link>
              </div>
              {order.shiprocket && (
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between flex-wrap gap-2 text-sm">
                  <div className="text-gray-700">
                    Courier:{" "}
                    <span className="font-medium text-gray-900">{order.shiprocket.courier_name || "Shiprocket"}</span>
                    {order.shiprocket.awb_code ? (
                      <>
                        {" "}
                        • AWB:{" "}
                        <span className="font-mono font-semibold text-gray-900">{order.shiprocket.awb_code}</span>
                      </>
                    ) : null}
                  </div>
                  {order.shiprocket.tracking_url && (
                    <a
                      href={order.shiprocket.tracking_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#A9512A] hover:underline font-medium"
                    >
                      Open Shiprocket Tracking
                    </a>
                  )}
                </div>
              )}
              {order.ndr_status && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Delivery Exception (NDR): {order.ndr_reason || "Delivery attempt unsuccessful"}
                </div>
              )}
              {order.rto_status && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900">
                  Return to Origin Status: {order.rto_status.replaceAll("_", " ")}
                </div>
              )}
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Order Items</h2>
              <div className="space-y-4">
                {(order.order_items || []).map((item) => (
                  <div key={item.id} className="flex gap-4 pb-4 border-b border-gray-200 last:border-0">
                    <div className="w-20 h-20 flex-shrink-0 bg-gray-100 rounded-lg flex items-center justify-center">
                      <Package className="w-8 h-8 text-gray-500" />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h3 className="font-semibold text-gray-900 mb-1">
                            {item.product_name_with_variant || item.product_name}
                          </h3>
                          <p className="text-xs text-gray-500">
                            {item.variant_details} {item.hsn_code ? `• HSN ${item.hsn_code}` : ""}
                          </p>
                        </div>
                        <span className="text-xs font-semibold capitalize px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                          {item.status || "active"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-2 flex-wrap gap-2">
                        <span className="text-gray-600 text-sm">
                          Qty: {item.quantity}
                          {item.cancelled_quantity > 0 ? ` (${item.cancelled_quantity} cancelled)` : ""}
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleReorder([item.id])}
                            className="text-xs font-semibold text-gray-700 hover:text-gray-900 underline"
                          >
                            Buy Again
                          </button>
                          {canCancel && (item.active_quantity ?? item.quantity) > 0 && order.order_items.length > 1 && (
                            <button
                              onClick={() => handleCancelSingleItem(item.id, item.active_quantity ?? item.quantity)}
                              className="text-xs font-semibold text-red-600 hover:text-red-800 underline"
                            >
                              Cancel Item
                            </button>
                          )}
                          <span className="text-lg font-bold text-gray-900">{formatPrice(item.total_price)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {order.activities?.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Order Activity Timeline</h2>
                <div className="space-y-3">
                  {order.activities.map((act) => (
                    <div
                      key={act.id}
                      className="flex justify-between text-sm border-b border-gray-100 pb-2 last:border-0"
                    >
                      <span className="text-gray-800">{act.description}</span>
                      <span className="text-xs text-gray-400 flex-shrink-0 ml-4">
                        {new Date(act.created_at).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(order.refunds?.length > 0 || order.return_requests?.length > 0) && (
              <div className="bg-white rounded-lg shadow-sm p-6 space-y-4">
                <h2 className="text-lg font-bold text-gray-900">Returns &amp; Refunds</h2>
                {order.return_requests?.map((rr) => (
                  <div key={rr.id} className="p-3 bg-gray-50 rounded-lg text-sm flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="font-mono font-semibold">{rr.return_number}</span> — {rr.reason}
                    </div>
                    <span className="font-semibold">
                      {RETURN_STATUS_TEXT[rr.status] || rr.status.replaceAll("_", " ")}
                    </span>
                    {rr.pickup_awb && (
                      <p className="mt-1 text-xs text-gray-600 basis-full">
                        Pickup by {rr.pickup_courier || "our courier partner"} · AWB{" "}
                        <span className="font-mono font-semibold text-gray-900">{rr.pickup_awb}</span>
                      </p>
                    )}
                  </div>
                ))}
                {order.refunds?.map((rf) => (
                  <div
                    key={rf.id}
                    className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm flex flex-wrap justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono font-semibold">{rf.refund_number}</span> — {rf.reason}
                    </div>
                    <span className="font-bold text-green-800">
                      {formatPrice(rf.amount)} · {REFUND_STATUS_TEXT[rf.status] || rf.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                  <MapPin className="w-5 h-5 mr-2" />
                  Shipping Address
                </h2>
                <div className="text-gray-700 text-sm space-y-1">
                  <p className="font-semibold text-gray-900">{order.shipping_address?.name}</p>
                  <p>{order.shipping_address?.phone}</p>
                  <p>{order.shipping_address?.address_line1}</p>
                  {order.shipping_address?.address_line2 && <p>{order.shipping_address.address_line2}</p>}
                  <p>
                    {order.shipping_address?.city}, {order.shipping_address?.state} {order.shipping_address?.pincode}
                  </p>
                  <p>{order.shipping_address?.country}</p>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                  <MapPin className="w-5 h-5 mr-2" />
                  Billing Address
                </h2>
                <div className="text-gray-700 text-sm space-y-1">
                  <p className="font-semibold text-gray-900">{order.billing_address?.name}</p>
                  <p>{order.billing_address?.phone}</p>
                  <p>{order.billing_address?.address_line1}</p>
                  {order.billing_address?.address_line2 && <p>{order.billing_address.address_line2}</p>}
                  <p>
                    {order.billing_address?.city}, {order.billing_address?.state} {order.billing_address?.pincode}
                  </p>
                  <p>{order.billing_address?.country}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6 sticky top-24 space-y-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-gray-700">
                    <span>Subtotal</span>
                    <span className="font-semibold">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-gray-700">
                    <span>Tax (GST)</span>
                    <span className="font-semibold">{formatPrice(tax)}</span>
                  </div>
                  {order.gst_type && (
                    <div className="text-xs text-gray-500">
                      {order.gst_type === "cgst_sgst"
                        ? `CGST ${formatPrice(order.cgst_amount)} + SGST ${formatPrice(order.sgst_amount)}`
                        : `IGST ${formatPrice(order.igst_amount)}`}
                    </div>
                  )}
                  <div className="flex justify-between text-gray-700">
                    <span>Shipping</span>
                    <span className="font-semibold">
                      {shipping === 0 ? <span className="text-green-600">FREE</span> : formatPrice(shipping)}
                    </span>
                  </div>
                  {discountToShow > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount</span>
                      <span className="font-semibold">-{formatPrice(discountToShow)}</span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-gray-200 flex justify-between items-center">
                    <span className="text-lg font-bold text-gray-900">Total</span>
                    <span className="text-2xl font-bold text-gray-900">{formatPrice(total)}</span>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-gray-200">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <CreditCard className="w-5 h-5 mr-2" />
                  Payment Information
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Method</span>
                    <span className="font-medium text-gray-900 capitalize">
                      {(order.payment_method || "").replaceAll("_", " ")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Status</span>
                    <span className="px-2.5 py-0.5 bg-gray-100 text-gray-700 text-xs font-semibold rounded-full capitalize">
                      {(order.payment_status_display || order.payment_status || "").replaceAll("_", " ")}
                    </span>
                  </div>
                </div>
                {canRetryPayment && (
                  <button
                    onClick={handleRetryPayment}
                    disabled={retryingPayment}
                    className="mt-4 w-full px-4 py-2.5 bg-[#A9512A] text-white rounded-lg hover:bg-[#8f4423] font-medium text-sm disabled:opacity-60"
                  >
                    {retryingPayment ? "Opening Cashfree..." : "Complete Online Payment"}
                  </button>
                )}
              </div>

              {canCancel && (
                <div className="pt-6 border-t border-gray-200 space-y-3">
                  <textarea
                    value={cancelNotes}
                    onChange={(e) => setCancelNotes(e.target.value)}
                    rows="2"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    placeholder="Reason for cancellation (optional)"
                  />
                  <button
                    disabled={cancelling}
                    onClick={handleCancel}
                    className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium disabled:opacity-60"
                  >
                    {cancelling ? "Cancelling…" : "Cancel Order"}
                  </button>
                </div>
              )}

              {canReturn && (
                <div className="pt-4">
                  <button
                    onClick={() => setShowReturnModal(true)}
                    className="w-full px-4 py-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 font-medium"
                  >
                    Request Return (7-Day Policy)
                  </button>
                </div>
              )}

              <div className="pt-6 border-t border-gray-200">
                <h3 className="font-semibold text-gray-900 mb-3">Need Assistance?</h3>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center space-x-2">
                    <Phone className="w-4 h-4" />
                    <span>{supportPhone}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4" />
                    <span>{supportEmail}</span>
                  </div>
                  <Link to="/support" className="inline-block mt-2 text-[#A9512A] underline font-medium">
                    Open Support Ticket
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showReturnModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="return-title"
            className="bg-white rounded-2xl w-full max-w-lg p-6 relative max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              aria-label="Close"
              onClick={() => setShowReturnModal(false)}
              className="absolute right-4 top-4 p-1.5 text-gray-500"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            <h2 id="return-title" className="text-xl font-bold text-gray-900 mb-4">
              Request Return
            </h2>
            <form onSubmit={handleSubmitReturn} className="space-y-4">
              <div>
                <p className="block text-sm font-medium text-gray-700 mb-1">Select Items &amp; Quantities</p>
                <div className="space-y-2 border rounded-lg p-3">
                  {(order.order_items || []).map((oi) => {
                    const maxQ = oi.returnable_quantity ?? oi.active_quantity ?? oi.quantity;
                    if (maxQ <= 0) return null;
                    return (
                      <div key={oi.id} className="flex items-center justify-between text-sm gap-2">
                        <label htmlFor={`return-qty-${oi.id}`} className="truncate">
                          {oi.product_name}
                        </label>
                        <input
                          id={`return-qty-${oi.id}`}
                          type="number"
                          min={0}
                          max={maxQ}
                          value={returnQuantities[oi.id] ?? maxQ}
                          onChange={(e) =>
                            setReturnQuantities({ ...returnQuantities, [oi.id]: Number(e.target.value) })
                          }
                          className="w-16 border rounded px-2 py-1 text-center"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="return-reason" className="block text-sm font-medium text-gray-700 mb-1">
                  Reason
                </label>
                <select
                  id="return-reason"
                  required
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">Select a reason</option>
                  <option>Damaged item received</option>
                  <option>Wrong item or variant delivered</option>
                  <option>Defective / chipped ceramic</option>
                  <option>Item not as described</option>
                </select>
              </div>

              <div>
                <label htmlFor="return-comments" className="block text-sm font-medium text-gray-700 mb-1">
                  Additional Details
                </label>
                <textarea
                  id="return-comments"
                  maxLength={1000}
                  rows={3}
                  value={returnComments}
                  onChange={(e) => setReturnComments(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  placeholder="Describe the issue..."
                />
              </div>

              <div>
                <label htmlFor="return-photos" className="block text-sm font-medium text-gray-700 mb-1">
                  {needsPhotos ? "Upload Photos (Required, up to 5)" : "Upload Photos (Optional, up to 5)"}
                </label>
                {needsPhotos && (
                  <p className="mb-1 text-xs text-gray-600">
                    Please include the damaged item and the outer packaging, so we can resolve your request quickly.
                  </p>
                )}
                <input
                  id="return-photos"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  required={needsPhotos}
                  onChange={(e) => setReturnImages(e.target.files)}
                  className="w-full text-sm text-gray-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReturnModal(false)}
                  className="px-4 py-2 border rounded-lg text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReturn}
                  className="px-5 py-2 bg-[#A9512A] text-white rounded-lg text-sm font-semibold disabled:opacity-50"
                >
                  {submittingReturn ? "Submitting..." : "Submit Return Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderDetails;
