import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, Lock, Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from "lucide-react";
import { toast } from "react-hot-toast";
import api, { unwrap } from "../components/Api";
import { useCart } from "../context/CartContext";
import { extractApiError } from "../utils/validation";
import { formatINR } from "../lib/catalog";
import Seo from "./common/Seo";
import PageLoader from "./common/PageLoader";
import FreeShippingBar from "./cart/FreeShippingBar";
import PaymentPendingBanner from "./cart/PaymentPendingBanner";

const Cart = () => {
  const navigate = useNavigate();
  const {
    cart,
    cartItems,
    pricing,
    coupon,
    cartLoading,
    fetchCart,
    updateCartItemQuantity,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const [updating, setUpdating] = useState({});
  const [couponCode, setCouponCode] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);
  const [showCouponInput, setShowCouponInput] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetchCart().finally(() => setLoaded(true));
    api
      .get("offers")
      .then((res) => setAvailableCoupons(unwrap(res) || []))
      .catch(() => setAvailableCoupons([]));
  }, [fetchCart]);

  const withBusy = async (itemId, fn, failMsg) => {
    setUpdating((prev) => ({ ...prev, [itemId]: true }));
    try {
      await fn();
    } catch (err) {
      toast.error(extractApiError(err, failMsg));
    } finally {
      setUpdating((prev) => ({ ...prev, [itemId]: false }));
    }
  };

  const submitCoupon = async (code) => {
    const clean = String(code || "")
      .trim()
      .toUpperCase();
    if (!clean) {
      toast.error("Please enter a coupon code");
      return;
    }
    setCouponBusy(true);
    try {
      await applyCoupon(clean);
      setCouponCode("");
      setShowCouponInput(false);
      toast.success(`Coupon ${clean} applied`);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to apply coupon"));
    } finally {
      setCouponBusy(false);
    }
  };

  const dropCoupon = async () => {
    setCouponBusy(true);
    try {
      await removeCoupon();
      toast.success("Coupon removed");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to remove coupon"));
    } finally {
      setCouponBusy(false);
    }
  };

  if (!loaded && cartLoading) return <PageLoader />;

  if (!cartItems.length) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-gray-50 p-4">
        <Seo title="Your cart" noindex />
        <div className="text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gray-200">
            <ShoppingBag className="h-10 w-10 text-gray-500" aria-hidden="true" />
          </div>
          <h1 className="mb-3 text-3xl font-bold text-gray-900">Your Cart is Empty</h1>
          <p className="mb-8 text-lg text-gray-600">Add some beautiful crockery to get started!</p>
          <Link
            to="/product"
            className="inline-block rounded-lg bg-[#A9512A] px-8 py-3 font-semibold text-white transition-colors hover:bg-[#8f4423]"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const unavailable = cartItems.some((i) => !i.available);
  const productSavings = cartItems.reduce((sum, i) => {
    const original = Number(i.variant?.original_price || 0);
    const price = Number(i.unit_price || 0);
    return sum + (original > price ? (original - price) * i.qty : 0);
  }, 0);
  const couponDiscount = Number(pricing?.discount_amount || 0);
  const autoDiscount = Number(pricing?.automatic_discount_amount || 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <Seo title="Your cart" noindex />
      <div className="sticky top-0 z-30 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Shopping Cart</h1>
            <p className="mt-1 text-gray-600">
              {cart.total_items} {cart.total_items === 1 ? "item" : "items"} in your cart
            </p>
          </div>
          <Link to="/product" className="font-medium text-gray-600 transition-colors hover:text-gray-900">
            Continue Shopping
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8">
        <PaymentPendingBanner />
        <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
          <div className="space-y-4 lg:col-span-2">
            {pricing && <FreeShippingBar subtotal={pricing.subtotal} threshold={pricing.free_shipping_threshold} />}

            <ul className="space-y-4" aria-label="Cart items">
              {cartItems.map((item) => {
                const product = item.product || {};
                const v = item.variant || {};
                const busy = updating[item.id];
                const maxQty = Number(v.available_quantity || 0);
                return (
                  <li key={item.id} className="rounded-lg bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
                    <div className="flex flex-col gap-6 sm:flex-row">
                      <div className="h-32 w-32 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                        <img
                          src={product.image || "/placeholder.webp"}
                          alt={product.name || "Product"}
                          width="128"
                          height="128"
                          loading="lazy"
                          className="h-32 w-32 object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex items-start justify-between">
                          <div>
                            <Link
                              to={`/product/${product.slug}`}
                              className="mb-1 block text-lg font-semibold text-gray-900 hover:underline"
                            >
                              {product.name}
                            </Link>
                            <p className="text-sm text-gray-600">{product.material}</p>
                            {(v.size || v.color) && (
                              <p className="mt-1 text-xs text-gray-500">
                                {[v.size && `Size: ${v.size}`, v.color && `Colour: ${v.color}`]
                                  .filter(Boolean)
                                  .join(" | ")}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => withBusy(item.id, () => removeFromCart(item.id), "Unable to remove item")}
                            disabled={busy}
                            aria-label={`Remove ${product.name} from cart`}
                            className="p-2 text-gray-500 transition-colors hover:text-red-600"
                          >
                            <Trash2 className="h-5 w-5" aria-hidden="true" />
                          </button>
                        </div>

                        {item.available ? (
                          <p className="mb-4 flex items-center space-x-2 text-sm text-green-700">
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span>{maxQty <= 5 ? `Only ${maxQty} left` : "In stock"}</span>
                          </p>
                        ) : (
                          <p className="mb-4 text-sm font-medium text-red-600" role="alert">
                            {maxQty > 0
                              ? `Only ${maxQty} available - please reduce the quantity`
                              : "Out of stock - please remove this item"}
                          </p>
                        )}

                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div className="flex items-center space-x-2">
                            <span className="text-2xl font-bold text-gray-900">{formatINR(item.unit_price)}</span>
                            {Number(v.original_price) > Number(item.unit_price) && (
                              <span className="text-lg text-gray-400 line-through">{formatINR(v.original_price)}</span>
                            )}
                          </div>

                          <div
                            className="flex items-center self-start rounded-lg border border-gray-300"
                            role="group"
                            aria-label={`Quantity for ${product.name}`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                withBusy(
                                  item.id,
                                  () => updateCartItemQuantity(item.id, item.qty - 1),
                                  "Unable to update quantity"
                                )
                              }
                              className="p-2 hover:bg-gray-100 disabled:opacity-40"
                              disabled={busy || item.qty <= 1}
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <span className="px-4 font-semibold" aria-live="polite">
                              {busy ? "..." : item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                withBusy(
                                  item.id,
                                  () => updateCartItemQuantity(item.id, item.qty + 1),
                                  "Unable to update quantity"
                                )
                              }
                              disabled={busy || item.qty >= maxQty}
                              className="p-2 hover:bg-gray-100 disabled:opacity-40"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4">
                          <span className="text-gray-600">Item Total:</span>
                          <span className="text-xl font-bold text-gray-900">{formatINR(item.line_total)}</span>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {availableCoupons.length > 0 && (
              <div className="rounded-lg bg-white p-6 shadow-sm">
                <h2 className="mb-4 flex items-center text-lg font-semibold text-gray-900">
                  <Tag className="mr-2 h-5 w-5" aria-hidden="true" />
                  Available Offers
                </h2>
                <ul className="space-y-3">
                  {availableCoupons.map((offer) => {
                    const applied = coupon?.code === offer.code && coupon?.valid;
                    return (
                      <li
                        key={offer.code}
                        className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-gray-300 p-4 transition-colors hover:border-gray-400"
                      >
                        <div>
                          <span className="rounded bg-gray-100 px-2 py-1 font-mono text-sm font-bold text-gray-900">
                            {offer.code}
                          </span>
                          {offer.description && <p className="mt-1 text-sm text-gray-600">{offer.description}</p>}
                        </div>
                        <button
                          type="button"
                          disabled={applied || couponBusy}
                          onClick={() => submitCoupon(offer.code)}
                          className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
                            applied
                              ? "cursor-default border-green-600 bg-green-600 text-white"
                              : "border-gray-900 text-gray-900 hover:bg-[#A9512A] hover:text-white"
                          }`}
                        >
                          {applied ? "Applied" : "Apply"}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          <aside className="lg:col-span-1" aria-label="Order summary">
            <div className="sticky top-24 rounded-lg bg-white p-6 shadow-sm">
              <h2 className="mb-6 text-2xl font-bold text-gray-900">Order Summary</h2>

              {coupon ? (
                <div
                  className={`mb-6 flex items-start justify-between rounded-lg border p-4 ${coupon.valid ? "border-green-200 bg-green-50" : "border-amber-300 bg-amber-50"}`}
                >
                  <div>
                    <p className={`font-semibold ${coupon.valid ? "text-green-900" : "text-amber-900"}`}>
                      {coupon.valid ? "Coupon applied" : "Coupon not applied"}: {coupon.code}
                    </p>
                    {!coupon.valid && coupon.message && <p className="text-sm text-amber-800">{coupon.message}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={dropCoupon}
                    disabled={couponBusy}
                    aria-label="Remove coupon"
                    className="text-gray-600 hover:text-gray-900"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="mb-6">
                  {!showCouponInput ? (
                    <button
                      type="button"
                      onClick={() => setShowCouponInput(true)}
                      className="flex w-full items-center justify-center space-x-2 rounded-lg border-2 border-dashed border-gray-300 py-3 text-gray-600 hover:border-gray-400 hover:text-gray-900"
                    >
                      <Tag className="h-5 w-5" aria-hidden="true" />
                      <span>Apply Coupon Code</span>
                    </button>
                  ) : (
                    <form
                      className="flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        submitCoupon(couponCode);
                      }}
                    >
                      <label htmlFor="coupon-code" className="sr-only">
                        Coupon code
                      </label>
                      <input
                        id="coupon-code"
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        placeholder="Enter coupon code"
                        className="flex-1 rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#A9512A]"
                      />
                      <button
                        type="submit"
                        disabled={couponBusy}
                        className="rounded-lg bg-[#A9512A] px-5 py-2 font-semibold text-white hover:bg-[#8f4423] disabled:opacity-60"
                      >
                        Apply
                      </button>
                    </form>
                  )}
                </div>
              )}

              {pricing && (
                <dl className="mb-6 space-y-4 border-b border-gray-200 pb-6">
                  <div className="flex justify-between text-gray-700">
                    <dt>Subtotal</dt>
                    <dd className="font-semibold">{formatINR(pricing.subtotal)}</dd>
                  </div>
                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-green-700">
                      <dt>Coupon discount</dt>
                      <dd className="font-semibold">-{formatINR(couponDiscount)}</dd>
                    </div>
                  )}
                  {autoDiscount > 0 && (
                    <div className="flex justify-between text-green-700">
                      <dt>Offer discount</dt>
                      <dd className="font-semibold">-{formatINR(autoDiscount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between text-gray-700">
                    <dt>GST</dt>
                    <dd className="font-semibold">{formatINR(pricing.tax_amount)}</dd>
                  </div>
                  <div className="flex justify-between text-gray-700">
                    <dt>Delivery</dt>
                    <dd className="font-semibold">
                      {Number(pricing.shipping_amount) === 0 ? "FREE" : formatINR(pricing.shipping_amount)}
                    </dd>
                  </div>
                  <p className="text-xs text-gray-500">
                    Final GST and delivery are confirmed for your address at checkout.
                  </p>
                </dl>
              )}

              <div className="mb-6 flex items-center justify-between text-xl">
                <span className="font-bold text-gray-900">Estimated Total</span>
                <span className="font-bold text-gray-900">{formatINR(pricing?.total_amount ?? cart.subtotal)}</span>
              </div>

              {productSavings + couponDiscount + autoDiscount > 0 && (
                <p className="mb-6 rounded-lg bg-green-50 p-3 text-center text-sm font-semibold text-green-800">
                  You&apos;re saving {formatINR(productSavings + couponDiscount + autoDiscount)} on this order
                </p>
              )}

              <button
                type="button"
                onClick={() => navigate("/checkout")}
                disabled={unavailable}
                className="mb-2 flex w-full items-center justify-center space-x-2 rounded-lg bg-[#A9512A] py-4 font-semibold text-white transition-colors hover:bg-[#8f4423] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>
              {unavailable && (
                <p className="mb-4 text-center text-sm text-red-600">Please fix the highlighted items to continue.</p>
              )}

              <ul className="space-y-3 border-t border-gray-200 pt-6 text-sm text-gray-600">
                <li className="flex items-center space-x-3">
                  <Lock className="h-5 w-5 text-gray-500" aria-hidden="true" />
                  <span>Secure checkout</span>
                </li>
                <li className="flex items-center space-x-3">
                  <Truck className="h-5 w-5 text-gray-500" aria-hidden="true" />
                  <span>Tracked delivery with Shiprocket</span>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Cart;
