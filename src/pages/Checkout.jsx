import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CalendarCheck, Check, ClipboardCheck, CreditCard, MapPin, Plus } from "lucide-react";
import { toast } from "react-hot-toast";
import { load } from "@cashfreepayments/cashfree-js";
import api, { unwrap } from "../components/Api";
import CodCodeBox from "../components/checkout/CodCodeBox";
import { useCart } from "../context/CartContext";
import { UserContext } from "../context/UserContext";
import { extractApiError, extractErrorCode } from "../utils/validation";
import { trackCommerceEvent } from "../utils/analytics";
import { formatINR } from "../lib/catalog";
import Seo from "../components/common/Seo";
import AddressFormModal from "../components/common/AddressFormModal";
import EmailVerificationCard from "../components/common/EmailVerificationCard";
import OrderSummary from "../components/checkout/OrderSummary";
import PaymentPendingBanner from "../components/cart/PaymentPendingBanner";

const newIdempotencyKey = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

const Step = ({ active, done, icon: Icon, label, number }) => (
  <li className="flex items-center gap-2" aria-current={active ? "step" : undefined}>
    <span
      className={`flex h-9 w-9 items-center justify-center rounded-full ${active || done ? "bg-[#A9512A] text-white" : "bg-gray-200 text-gray-600"}`}
    >
      {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
    </span>
    <span className={`text-sm font-medium ${active ? "text-gray-900" : "text-gray-600"}`}>
      <span className="sr-only">Step {number}: </span>
      {label}
    </span>
  </li>
);

const Checkout = () => {
  const navigate = useNavigate();
  const { user } = useContext(UserContext);
  const { cartItems, fetchCart } = useCart();
  const [step, setStep] = useState(1);
  const [addresses, setAddresses] = useState([]);
  const [emailVerified, setEmailVerified] = useState(user?.email_verified !== false);
  const [shippingId, setShippingId] = useState("");
  const [billingId, setBillingId] = useState("");
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [addressModal, setAddressModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("online_payment");
  const [notes, setNotes] = useState("");
  const [review, setReview] = useState(null);
  const [reviewError, setReviewError] = useState("");
  const [loadingReview, setLoadingReview] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [codVerified, setCodVerified] = useState(false);
  const [codAvailable, setCodAvailable] = useState(true);
  const [reviewNonce, setReviewNonce] = useState(0);
  // One key per checkout attempt: a double click or network retry can never create two orders.
  const idempotencyKey = useRef(newIdempotencyKey());

  const effectiveBillingId = sameAsShipping ? shippingId : billingId;

  const loadProfile = useCallback(async () => {
    const profile = unwrap(await api.get("profile"));
    const list = profile?.addresses || [];
    setAddresses(list);
    setEmailVerified(Boolean(profile?.email_verified));
    return list;
  }, []);

  useEffect(() => {
    fetchCart();
    loadProfile()
      .then((list) => {
        const def = list.find((a) => a.is_default) || list[0];
        if (def) setShippingId(String(def.id));
      })
      .catch((err) => toast.error(extractApiError(err, "Failed to load checkout data")));
  }, [fetchCart, loadProfile]);

  // Server-side pricing is refreshed whenever anything that affects the total changes.
  useEffect(() => {
    if (!shippingId || !effectiveBillingId || cartItems.length === 0) {
      setReview(null);
      return undefined;
    }
    let alive = true;
    setLoadingReview(true);
    setReviewError("");
    api
      .post("orders/order_review", {
        shipping_address_id: Number(shippingId),
        billing_address_id: Number(effectiveBillingId),
        payment_method: paymentMethod,
      })
      .then((res) => {
        if (!alive) return;
        const data = unwrap(res);
        setReview(data);
        setCodAvailable(data?.cod_available !== false);
        if (data?.cod_available === false && paymentMethod === "cash_on_delivery") setPaymentMethod("online_payment");
      })
      .catch((err) => {
        if (!alive) return;
        setReview(null);
        if (extractErrorCode(err) === "email_not_verified") setEmailVerified(false);
        setReviewError(extractApiError(err, "Unable to calculate your total"));
      })
      .finally(() => alive && setLoadingReview(false));
    return () => {
      alive = false;
    };
  }, [shippingId, effectiveBillingId, paymentMethod, cartItems, reviewNonce]);

  const selectedAddress = useMemo(
    () => addresses.find((a) => String(a.id) === String(shippingId)),
    [addresses, shippingId]
  );

  const goToPayment = () => {
    if (!review) {
      toast.error(reviewError || "Please select a deliverable address");
      return;
    }
    setStep(2);
  };

  const goToReview = () => {
    trackCommerceEvent("begin_checkout", { currency: "INR", value: Number(review?.total_amount || 0) });
    setStep(3);
  };

  const finishOrder = async (order) => {
    await fetchCart();
    trackCommerceEvent(
      "purchase",
      {
        transaction_id: order.order_number,
        currency: "INR",
        value: Number(order.total_amount || 0),
        payment_type: order.payment_method,
      },
      order.order_number
    );
    toast.success("Order placed successfully!");
    navigate(`/orders/${order.order_number}`);
  };

  const payOnline = async (payment) => {
    const modeEnv = (import.meta.env.VITE_CASHFREE_MODE || "sandbox").toLowerCase();
    const cashfree = await load({ mode: modeEnv === "production" ? "production" : "sandbox" });
    const result = await cashfree.checkout({ paymentSessionId: payment.payment_session_id, redirectTarget: "_modal" });

    if (result?.error) {
      toast.error(result.error.message || "Payment was not completed");
    }
    // Whatever the modal reports, ask our server (which asks Cashfree) for the real status.
    navigate(
      `/payment-success?order_id=${encodeURIComponent(payment.order_number)}&token=${encodeURIComponent(payment.token)}`
    );
  };

  const placeOrder = async () => {
    setPlacing(true);
    trackCommerceEvent("add_payment_info", {
      currency: "INR",
      payment_type: paymentMethod,
      value: Number(review?.total_amount || 0),
    });
    try {
      const res = await api.post(
        "orders/checkout",
        {
          shipping_address_id: Number(shippingId),
          billing_address_id: Number(effectiveBillingId),
          payment_method: paymentMethod,
          notes: notes.trim() || undefined,
        },
        { headers: { "Idempotency-Key": idempotencyKey.current } }
      );
      const { order, payment } = unwrap(res) || {};
      if (payment?.payment_session_id) await payOnline(payment);
      else if (order) await finishOrder(order);
    } catch (err) {
      if (extractErrorCode(err) === "email_not_verified") setEmailVerified(false);
      if (extractErrorCode(err) === "cod_verification_required") setCodVerified(false);
      toast.error(extractApiError(err, "Failed to place order"));
      // A failed attempt gets a fresh key so the customer can try again.
      idempotencyKey.current = newIdempotencyKey();
    } finally {
      setPlacing(false);
    }
  };

  if (cartItems.length === 0 && !placing) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <Seo title="Checkout" noindex />
        <h1 className="mb-3 text-2xl font-bold text-gray-900">Your cart is empty</h1>
        <button
          type="button"
          onClick={() => navigate("/product")}
          className="rounded-lg bg-[#A9512A] px-6 py-3 font-medium text-white hover:bg-[#8f4423]"
        >
          Continue shopping
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Seo title="Checkout" noindex />
      <div className="border-b bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6">
          <h1 className="text-2xl font-bold text-gray-900">Checkout</h1>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8">
        <PaymentPendingBanner />
        <ol className="mb-8 flex items-center justify-between gap-2" aria-label="Checkout progress">
          <Step number={1} active={step === 1} done={step > 1} icon={MapPin} label="Address" />
          <li aria-hidden="true" className={`mx-2 h-0.5 flex-1 ${step >= 2 ? "bg-[#A9512A]" : "bg-gray-200"}`} />
          <Step number={2} active={step === 2} done={step > 2} icon={CreditCard} label="Payment" />
          <li aria-hidden="true" className={`mx-2 h-0.5 flex-1 ${step >= 3 ? "bg-[#A9512A]" : "bg-gray-200"}`} />
          <Step number={3} active={step === 3} done={false} icon={ClipboardCheck} label="Review" />
        </ol>

        {!emailVerified && (
          <div className="mb-6">
            <EmailVerificationCard
              email={user?.email}
              onVerified={() => {
                setEmailVerified(true);
                setReviewNonce((n) => n + 1);
              }}
            />
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {step === 1 && (
              <section className="rounded-lg bg-white p-6 shadow-sm" aria-labelledby="address-heading">
                <div className="mb-4 flex items-center justify-between">
                  <h2 id="address-heading" className="text-lg font-semibold">
                    Delivery Address
                  </h2>
                  <button
                    type="button"
                    onClick={() => setAddressModal(true)}
                    className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" /> Add New
                  </button>
                </div>

                {addresses.length === 0 ? (
                  <p className="text-sm text-gray-600">Add a delivery address to continue.</p>
                ) : (
                  <fieldset>
                    <legend className="sr-only">Choose a delivery address</legend>
                    <div className="space-y-3">
                      {addresses.map((a) => (
                        <label
                          key={a.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 focus-within:ring-2 focus-within:ring-gray-900 ${
                            String(a.id) === String(shippingId) ? "border-gray-900 bg-gray-50" : "border-gray-200"
                          }`}
                        >
                          <input
                            type="radio"
                            name="shipping"
                            value={a.id}
                            checked={String(a.id) === String(shippingId)}
                            onChange={() => setShippingId(String(a.id))}
                            className="mt-1"
                          />
                          <span className="text-sm">
                            <span className="block font-semibold text-gray-900">
                              {a.name}{" "}
                              <span className="ml-1 text-xs font-normal capitalize text-gray-500">
                                ({a.address_type})
                              </span>
                            </span>
                            <span className="block text-gray-700">
                              {[a.address_line1, a.address_line2, a.city, a.state, a.pincode]
                                .filter(Boolean)
                                .join(", ")}
                            </span>
                            <span className="block text-gray-600">{a.phone}</span>
                            {a.gstin && <span className="block text-gray-600">GSTIN {a.gstin}</span>}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}

                <label className="mt-4 inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={sameAsShipping}
                    onChange={(e) => setSameAsShipping(e.target.checked)}
                  />
                  <span className="text-sm">Billing address same as delivery address</span>
                </label>

                {!sameAsShipping && (
                  <div className="mt-3">
                    <label htmlFor="billing-address" className="mb-2 block text-sm font-medium">
                      Billing address (use the address with your GSTIN for a business invoice)
                    </label>
                    <select
                      id="billing-address"
                      value={billingId}
                      onChange={(e) => setBillingId(e.target.value)}
                      className="w-full rounded-lg border px-3 py-2"
                    >
                      <option value="">Select address</option>
                      {addresses.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} - {a.address_line1}, {a.city} {a.pincode}
                          {a.gstin ? ` (GSTIN ${a.gstin})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedAddress && (
                  <div className="mt-4 rounded-lg border bg-gray-50 p-3 text-sm" aria-live="polite">
                    {loadingReview ? (
                      <span className="text-gray-600">Checking delivery to {selectedAddress.pincode}...</span>
                    ) : review ? (
                      <p className="flex items-center gap-2 font-medium text-green-800">
                        <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                        {review.estimated_delivery_label
                          ? `Delivery by ${review.estimated_delivery_label}`
                          : "Delivery available to this pincode"}
                        {!review.cod_available && (
                          <span className="font-normal text-gray-600"> &middot; Prepaid only for this pincode</span>
                        )}
                      </p>
                    ) : (
                      reviewError && (
                        <p className="font-medium text-red-700" role="alert">
                          {reviewError}
                        </p>
                      )
                    )}
                  </div>
                )}

                <div className="mt-6 flex justify-end">
                  <button
                    type="button"
                    disabled={!review || !emailVerified}
                    onClick={goToPayment}
                    className="flex items-center gap-2 rounded-lg bg-[#A9512A] px-6 py-2 text-white disabled:opacity-50"
                  >
                    Continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </section>
            )}

            {step === 2 && (
              <section className="rounded-lg bg-white p-6 shadow-sm" aria-labelledby="payment-heading">
                <h2 id="payment-heading" className="mb-4 text-lg font-semibold">
                  Payment Method
                </h2>
                <fieldset className="space-y-3">
                  <legend className="sr-only">Choose how to pay</legend>
                  <label className="flex cursor-pointer items-center justify-between rounded-lg border p-4 focus-within:ring-2 focus-within:ring-gray-900">
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment"
                        value="online_payment"
                        checked={paymentMethod === "online_payment"}
                        onChange={() => setPaymentMethod("online_payment")}
                      />
                      <span>
                        <span className="block font-medium">Pay online</span>
                        <span className="block text-xs text-gray-600">
                          UPI, cards, netbanking and wallets via Cashfree
                        </span>
                      </span>
                    </span>
                  </label>
                  <label
                    className={`flex items-center justify-between rounded-lg border p-4 ${codAvailable ? "cursor-pointer focus-within:ring-2 focus-within:ring-gray-900" : "cursor-not-allowed bg-gray-50 opacity-60"}`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment"
                        value="cash_on_delivery"
                        disabled={!codAvailable}
                        checked={paymentMethod === "cash_on_delivery"}
                        onChange={() => setPaymentMethod("cash_on_delivery")}
                      />
                      <span>
                        <span className="block font-medium">Cash on Delivery</span>
                        <span className="block text-xs text-gray-600">
                          {codAvailable ? "Pay when the order arrives" : "Not available for this pincode"}
                        </span>
                      </span>
                    </span>
                  </label>
                </fieldset>

                <label htmlFor="order-notes" className="mb-2 mt-6 block text-sm">
                  Order notes (optional)
                </label>
                <textarea
                  id="order-notes"
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2"
                  rows={3}
                />

                <div className="mt-6 flex justify-between">
                  <button type="button" onClick={() => setStep(1)} className="rounded-lg border px-6 py-2">
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!review || loadingReview}
                    onClick={goToReview}
                    className="rounded-lg bg-[#A9512A] px-6 py-2 text-white disabled:opacity-50"
                  >
                    Review Order
                  </button>
                </div>
              </section>
            )}

            {step === 3 && review && (
              <section className="rounded-lg bg-white p-6 shadow-sm" aria-labelledby="review-heading">
                <h2 id="review-heading" className="mb-4 text-lg font-semibold">
                  Review &amp; Place Order
                </h2>
                <dl className="mb-4 grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-gray-600">Deliver to</dt>
                    <dd className="font-medium">
                      {selectedAddress?.name}, {selectedAddress?.city} {selectedAddress?.pincode}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-600">Expected delivery</dt>
                    <dd className="font-medium">{review.estimated_delivery_label || "Shown after dispatch"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-600">Payment</dt>
                    <dd className="font-medium">
                      {paymentMethod === "online_payment" ? "Pay online" : "Cash on Delivery"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-600">Amount payable</dt>
                    <dd className="font-bold">{formatINR(review.total_amount)}</dd>
                  </div>
                </dl>
                <p className="mb-6 text-xs text-gray-500">
                  By placing the order you agree to our Terms &amp; Conditions. Your GST tax invoice will be emailed
                  when the order is shipped.
                </p>
                {paymentMethod === "cash_on_delivery" && (
                  <CodCodeBox verified={codVerified} onVerified={setCodVerified} />
                )}
                <div className="flex justify-between">
                  <button type="button" onClick={() => setStep(2)} className="rounded-lg border px-6 py-2">
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={placing || !emailVerified || (paymentMethod === "cash_on_delivery" && !codVerified)}
                    onClick={placeOrder}
                    className="rounded-lg bg-[#A9512A] px-6 py-2 text-white disabled:opacity-50"
                  >
                    {placing
                      ? "Processing..."
                      : paymentMethod === "online_payment"
                        ? `Pay ${formatINR(review.total_amount)}`
                        : "Place Order"}
                  </button>
                </div>
              </section>
            )}
          </div>

          <div>
            <OrderSummary items={review?.items || cartItems} review={review} loading={loadingReview} />
          </div>
        </div>
      </div>

      {addressModal && (
        <AddressFormModal
          onClose={() => setAddressModal(false)}
          onSaved={async (created) => {
            setAddressModal(false);
            await loadProfile();
            if (created?.id) setShippingId(String(created.id));
          }}
        />
      )}
    </div>
  );
};

export default Checkout;
