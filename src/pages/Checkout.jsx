import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, CreditCard, ClipboardCheck, Plus, X, Home, Briefcase, Check, ArrowRight } from "lucide-react";
import { toast } from "react-hot-toast";
import { load } from "@cashfreepayments/cashfree-js";
import api from "../components/Api";
import { useCart } from "../context/CartContext";
import { validateAddressForm, extractApiError } from "../utils/validation";
import { trackCommerceEvent } from "../utils/analytics";

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

const EMPTY_ADDRESS = {
  name: "",
  phone: "",
  address_line1: "",
  address_line2: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
  address_type: "home",
  is_default: false,
};

const Checkout = () => {
  const navigate = useNavigate();
  const { fetchCart } = useCart();
  const [step, setStep] = useState(1);
  const [addresses, setAddresses] = useState([]);
  const [shippingAddressId, setShippingAddressId] = useState("");
  const [billingAddressId, setBillingAddressId] = useState("");
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddress, setNewAddress] = useState(EMPTY_ADDRESS);
  const [addressErrors, setAddressErrors] = useState({});
  const [savingAddress, setSavingAddress] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("cash_on_delivery");
  const [notes, setNotes] = useState("");
  const [placing, setPlacing] = useState(false);
  const [cityLoading, setCityLoading] = useState(false);
  const [cityName, setCityName] = useState("");
  const [orderReviewData, setOrderReviewData] = useState(null);
  const [loadingReview, setLoadingReview] = useState(false);
  const [serviceability, setServiceability] = useState(null);
  const [checkingPincode, setCheckingPincode] = useState(false);

  const selectedShippingAddress = useMemo(
    () => addresses.find((a) => String(a.id) === String(shippingAddressId)) || null,
    [addresses, shippingAddressId]
  );

  useEffect(() => {
    const pin = selectedShippingAddress?.pincode;
    if (!pin || !/^[0-9]{6}$/.test(pin)) {
      setServiceability(null);
      return;
    }
    setCheckingPincode(true);
    api
      .get("serviceability/check", {
        params: { pincode: pin, cod: paymentMethod === "cash_on_delivery" },
      })
      .then((res) => {
        const info = res.data?.data || null;
        setServiceability(info);
        if (info && info.serviceable && info.cod_available === false) {
          setPaymentMethod("online_payment");
        }
      })
      .catch(() => setServiceability(null))
      .finally(() => setCheckingPincode(false));
  }, [selectedShippingAddress, paymentMethod]);

  useEffect(() => {
    const init = async () => {
      try {
        const [profileRes, cartRes] = await Promise.all([api.get("profile"), api.get("cart")]);
        const user = profileRes.data?.data;
        const addr = Array.isArray(user?.addresses) ? user.addresses : [];
        setAddresses(addr);

        if (addr.length > 0) {
          const def = addr.find((a) => a.is_default) || addr[0];
          setShippingAddressId(String(def.id));
          setBillingAddressId(String(def.id));
          setSameAsShipping(true);
        }
        const cart = cartRes.data?.data;
        setCartItems(Array.isArray(cart?.cart_items) ? cart.cart_items : []);
      } catch (err) {
        toast.error(extractApiError(err, "Failed to load checkout data"));
      }
    };

    init();
  }, []);

  const appliedCoupon = useMemo(() => {
    try {
      const saved = localStorage.getItem("appliedCoupon");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }, []);

  const getMatchedVariant = (item) => {
    const variants = item?.product?.variants || [];
    if (variants.length === 0) return {};
    if (item.variant_id) {
      const match = variants.find((v) => v.id === item.variant_id);
      if (match) return match;
    }
    return variants[0];
  };

  const subtotal = useMemo(
    () =>
      cartItems.reduce((sum, item) => {
        const v = getMatchedVariant(item);
        return sum + parseFloat(v.price || 0) * item.qty;
      }, 0),
    [cartItems]
  );

  const taxAmount = useMemo(
    () =>
      cartItems.reduce((sum, item) => {
        const v = getMatchedVariant(item);
        const price = parseFloat(v.price || 0);
        const rate = parseFloat(item.product?.tax_rate || 0);
        return sum + ((price * rate) / 100) * item.qty;
      }, 0),
    [cartItems]
  );

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.finalAmount != null && !isNaN(appliedCoupon.finalAmount)) {
      return Math.max(0, subtotal - Number(appliedCoupon.finalAmount));
    }
    return parseFloat(appliedCoupon.discount) || 0;
  }, [appliedCoupon, subtotal]);

  const shippingFee = useMemo(() => (subtotal > 10000 ? 0 : 199), [subtotal]);

  const total = useMemo(
    () => Math.max(0, subtotal - couponDiscount + taxAmount + shippingFee),
    [subtotal, couponDiscount, taxAmount, shippingFee]
  );

  const canGoNextFromAddress = shippingAddressId && (sameAsShipping || billingAddressId);

  useEffect(() => {
    const rapidKey = process.env.REACT_APP_RAPIDAPI_KEY;
    if (!rapidKey || !cityName || cityName.length < 3) return;

    const timer = setTimeout(async () => {
      try {
        setCityLoading(true);
        const response = await fetch(
          `https://wft-geo-db.p.rapidapi.com/v1/geo/cities?namePrefix=${encodeURIComponent(cityName)}&limit=1`,
          {
            method: "GET",
            headers: {
              "X-RapidAPI-Key": rapidKey,
              "X-RapidAPI-Host": "wft-geo-db.p.rapidapi.com",
            },
          }
        );
        const result = await response.json();
        const cityData = result.data?.[0];
        if (cityData) {
          setNewAddress((prev) => ({
            ...prev,
            city: cityData.city || prev.city,
            state: cityData.region || prev.state,
            country: cityData.country || prev.country,
          }));
        }
      } catch {}
      finally {
        setCityLoading(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [cityName]);

  const handleAddressFieldChange = (name, value) => {
    const next = { ...newAddress, [name]: value };
    setNewAddress(next);
    if (addressErrors[name]) {
      const errs = validateAddressForm(next);
      setAddressErrors((prev) => ({ ...prev, [name]: errs[name] || "" }));
    }
  };

  const handleAddAddress = async () => {
    const errs = validateAddressForm(newAddress);
    setAddressErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingAddress(true);
    try {
      const res = await api.post("addresses", { address: newAddress });
      const createdAddress = res.data?.data;
      toast.success("Address added successfully");
      setShowAddAddress(false);
      setNewAddress(EMPTY_ADDRESS);
      setAddressErrors({});

      const profileRes = await api.get("profile");
      const addr = Array.isArray(profileRes.data?.data?.addresses) ? profileRes.data.data.addresses : [];
      setAddresses(addr);
      if (createdAddress?.id) {
        setShippingAddressId(String(createdAddress.id));
        if (sameAsShipping) setBillingAddressId(String(createdAddress.id));
      }
    } catch (err) {
      toast.error(extractApiError(err, "Failed to add address"));
    } finally {
      setSavingAddress(false);
    }
  };

  const handleReviewOrder = async () => {
    try {
      setLoadingReview(true);
      const reviewBody = {
        shipping_address_id: Number(shippingAddressId),
        billing_address_id: Number(sameAsShipping ? shippingAddressId : billingAddressId),
        payment_method: paymentMethod,
        notes: notes || undefined,
        offer_code: appliedCoupon?.code || undefined,
      };
      const res = await api.post("orders/order_review", reviewBody);
      setOrderReviewData(res.data?.data);
      trackCommerceEvent("begin_checkout", { currency: "INR", value: Number(res.data?.data?.total_amount || total) });
      setStep(3);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to review order"));
    } finally {
      setLoadingReview(false);
    }
  };

  const placeOrder = async () => {
    if (!paymentMethod) {
      toast.error("Please select a payment method");
      return;
    }

    const body = {
      shipping_address_id: Number(shippingAddressId),
      billing_address_id: Number(sameAsShipping ? shippingAddressId : billingAddressId),
      payment_method: paymentMethod,
      notes: notes || undefined,
      offer_code: appliedCoupon?.code || undefined,
    };

    setPlacing(true);
    trackCommerceEvent("add_payment_info", { currency: "INR", payment_type: paymentMethod, value: Number(orderReviewData?.total_amount || total) });
    if (paymentMethod === "online_payment") {
      try {
        const payRes = await api.post("orders/checkout", body);
        const payment_session_id = payRes?.data?.data?.payment_session_id;
        const orderNumber = payRes?.data?.data?.order_number;
        const checkoutToken = payRes?.data?.data?.token;
        const modeEnv = (process.env.REACT_APP_CASHFREE_MODE || "sandbox").toLowerCase();
        const cfMode = modeEnv === "production" ? "production" : "sandbox";
        const cashfree = await load({ mode: cfMode });

        const cfRes = await cashfree.checkout({
          paymentSessionId: payment_session_id,
          redirectTarget: "_modal",
          style: {
            backgroundColor: "#ffffff",
            color: "#000000",
            fontFamily: "Poppins",
            fontSize: "14px",
          },
        });

        if (cfRes.paymentDetails?.paymentMessage === "Payment finished. Check status.") {
          const verify = await api.get(`payments/verify_payment/${orderNumber}`);
          const payload = verify.data?.data || verify.data || {};
          const paymentStatus = payload.order_status || payload.payment_status || "";

          if (["paid", "success"].includes(String(paymentStatus).toLowerCase())) {
            await fetchCart();
            navigate(`/payment-success?order_id=${encodeURIComponent(orderNumber)}&token=${encodeURIComponent(checkoutToken)}`);
          } else {
            toast.error("Payment was not completed.");
            navigate("/payment-failed");
          }
        } else {
          toast.error("Payment was cancelled or incomplete.");
        }
      } catch (e) {
        toast.error(extractApiError(e, "Failed to initiate online payment"));
      } finally {
        setPlacing(false);
      }
      return;
    }

    try {
      const res = await api.post("orders/checkout", body);
      const created = res.data?.data;
      localStorage.removeItem("appliedCoupon");
      await fetchCart();
      trackCommerceEvent("purchase", { transaction_id: created?.order_number, currency: "INR", value: Number(created?.total_amount || total) }, created?.order_number);
      toast.success(res.data?.message || "Order placed successfully!");
      navigate(`/orders/${created?.order_number}`);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to place order"));
    } finally {
      setPlacing(false);
    }
  };

  const reviewItems = orderReviewData?.items || orderReviewData?.order_items || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-2xl font-bold text-gray-900">Checkout</h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <Step active={step >= 1} icon={MapPin} label="Address" />
          <div className={`flex-1 h-0.5 mx-2 ${step >= 2 ? "bg-gray-900" : "bg-gray-200"}`} />
          <Step active={step >= 2} icon={CreditCard} label="Payment" />
          <div className={`flex-1 h-0.5 mx-2 ${step >= 3 ? "bg-gray-900" : "bg-gray-200"}`} />
          <Step active={step >= 3} icon={ClipboardCheck} label="Review" />
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {step === 1 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold">Select Address</h2>
                  <button
                    onClick={() => setShowAddAddress(true)}
                    className="px-3 py-2 border rounded-lg flex items-center gap-2 text-sm hover:bg-gray-50"
                  >
                    <Plus className="w-4 h-4" /> Add New
                  </button>
                </div>

                <div className="mb-4">
                  <label className="block text-sm mb-2">Shipping Address</label>
                  <select
                    value={shippingAddressId}
                    onChange={(e) => setShippingAddressId(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2"
                  >
                    <option value="">Select address</option>
                    {addresses.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} • {a.address_line1}, {a.city} {a.pincode}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="inline-flex items-center gap-2 mb-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sameAsShipping}
                    onChange={(e) => setSameAsShipping(e.target.checked)}
                  />
                  <span className="text-sm">Billing address same as shipping</span>
                </label>

                {selectedShippingAddress && (
                  <div className="mt-4 p-3 rounded-lg border text-xs bg-gray-50">
                    {checkingPincode ? (
                      <span className="text-gray-600">Checking delivery availability for {selectedShippingAddress.pincode}...</span>
                    ) : serviceability ? (
                      serviceability.serviceable ? (
                        <div className="text-green-700 space-y-0.5">
                          <p className="font-semibold">{serviceability.message}</p>
                          <p>
                            {serviceability.courier_name} • {serviceability.cod_available ? "COD Available" : "Prepaid Only (COD unavailable for this pincode)"}
                          </p>
                        </div>
                      ) : (
                        <p className="text-red-600 font-semibold">{serviceability.message}</p>
                      )
                    ) : null}
                  </div>
                )}

                {!sameAsShipping && (
                  <div className="mt-2">
                    <label className="block text-sm mb-2">Billing Address</label>
                    <select
                      value={billingAddressId}
                      onChange={(e) => setBillingAddressId(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2"
                    >
                      <option value="">Select address</option>
                      {addresses.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} • {a.address_line1}, {a.city} {a.pincode}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex justify-between mt-6">
                  <button onClick={() => navigate("/cart")} className="px-6 py-2 border rounded-lg">
                    Back
                  </button>
                  <button
                    disabled={!canGoNextFromAddress || (serviceability && !serviceability.serviceable)}
                    onClick={() => setStep(2)}
                    className="px-6 py-2 bg-gray-900 text-white rounded-lg disabled:opacity-50 flex items-center gap-2"
                  >
                    Continue <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-lg font-semibold mb-4">Payment Method</h2>
                <div className="space-y-3">
                  <label className={`flex items-center justify-between border rounded-lg p-4 ${serviceability && !serviceability.cod_available ? "opacity-50 cursor-not-allowed bg-gray-50" : "cursor-pointer"}`}>
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="pm"
                        disabled={Boolean(serviceability && !serviceability.cod_available)}
                        checked={paymentMethod === "cash_on_delivery"}
                        onChange={() => setPaymentMethod("cash_on_delivery")}
                      />
                      <div>
                        <span className="font-medium">Cash on Delivery (COD)</span>
                        {serviceability && !serviceability.cod_available && (
                          <p className="text-xs text-red-600">COD is not available for the selected pincode</p>
                        )}
                      </div>
                    </div>
                    <Check
                      className={`w-5 h-5 ${paymentMethod === "cash_on_delivery" ? "text-green-600" : "text-gray-300"}`}
                    />
                  </label>

                  <label className="flex items-center justify-between border rounded-lg p-4 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="pm"
                        checked={paymentMethod === "online_payment"}
                        onChange={() => setPaymentMethod("online_payment")}
                      />
                      <span className="font-medium">Online Payment (UPI / Card / Netbanking via Cashfree)</span>
                    </div>
                    <Check
                      className={`w-5 h-5 ${paymentMethod === "online_payment" ? "text-green-600" : "text-gray-300"}`}
                    />
                  </label>
                </div>

                <div className="mt-6">
                  <label className="block text-sm mb-2">Order Notes (optional)</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows="2"
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder="Delivery instructions"
                  />
                </div>

                <div className="flex justify-between mt-6">
                  <button onClick={() => setStep(1)} className="px-6 py-2 border rounded-lg">
                    Back
                  </button>
                  <button
                    onClick={handleReviewOrder}
                    disabled={loadingReview}
                    className="px-6 py-2 bg-gray-900 text-white rounded-lg disabled:opacity-50 flex items-center gap-2"
                  >
                    {loadingReview ? "Reviewing..." : "Review Order"}
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-lg font-semibold mb-4">Review & Place Order</h2>
                <div className="space-y-3">
                  {reviewItems.map((item, index) => (
                    <div key={item.id || index} className="flex justify-between text-sm border-b py-2">
                      <div>
                        {item.product?.name || item.product_name} × {item.qty || item.quantity}
                      </div>
                      <div>₹{parseFloat(item.total_price || 0).toLocaleString("en-IN")}</div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between mt-6">
                  <button onClick={() => setStep(2)} className="px-6 py-2 border rounded-lg">
                    Back
                  </button>
                  <button
                    disabled={placing}
                    onClick={placeOrder}
                    className="px-6 py-2 bg-gray-900 text-white rounded-lg disabled:opacity-50"
                  >
                    {placing ? "Placing..." : "Place Order"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {placing && (
            <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
              <div className="bg-white p-6 rounded-2xl shadow-lg text-center">
                <p className="text-lg font-semibold mb-2">Processing your order...</p>
                <p className="text-sm text-gray-500">Please do not refresh or close this window.</p>
              </div>
            </div>
          )}

          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6 sticky top-24">
              <h3 className="text-lg font-semibold mb-4">Order Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>
                    ₹{parseFloat(orderReviewData ? orderReviewData.subtotal : subtotal).toLocaleString("en-IN")}
                  </span>
                </div>
                {(orderReviewData?.discount_amount > 0 || (!orderReviewData && couponDiscount > 0)) && (
                  <div className="flex justify-between text-green-700">
                    <span>Discount</span>
                    <span>
                      -₹
                      {parseFloat(orderReviewData ? orderReviewData.discount_amount : couponDiscount).toLocaleString("en-IN")}
                    </span>
                  </div>
                )}
                {(orderReviewData?.automatic_discount_amount > 0) && (
                  <div className="flex justify-between text-green-700">
                    <span>Automatic Offer</span>
                    <span>
                      -₹{parseFloat(orderReviewData.automatic_discount_amount).toLocaleString("en-IN")}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Tax (GST)</span>
                  <span>
                    ₹{parseFloat(orderReviewData ? orderReviewData.tax_amount : taxAmount).toLocaleString("en-IN")}
                  </span>
                </div>
                {orderReviewData?.gst_type && (
                  <div className="text-xs text-gray-500 pl-2">
                    {orderReviewData.gst_type === "cgst_sgst"
                      ? `CGST: ₹${orderReviewData.cgst_amount} + SGST: ₹${orderReviewData.sgst_amount} (${orderReviewData.place_of_supply})`
                      : `IGST: ₹${orderReviewData.igst_amount} (${orderReviewData.place_of_supply})`}
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>
                    {(orderReviewData ? orderReviewData.shipping_amount : shippingFee) === 0
                      ? "FREE"
                      : `₹${parseFloat(orderReviewData ? orderReviewData.shipping_amount : shippingFee).toLocaleString("en-IN")}`}
                  </span>
                </div>
                <div className="pt-2 border-t flex justify-between font-semibold text-base">
                  <span>Total</span>
                  <span>
                    ₹{parseFloat(orderReviewData ? orderReviewData.total_amount : total).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showAddAddress && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6 relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setShowAddAddress(false)} className="absolute right-3 top-3 p-2">
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-semibold mb-4">Add New Address</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <input
                  className={`border rounded px-3 py-2 w-full ${addressErrors.name ? "border-red-500" : "border-gray-300"}`}
                  placeholder="Full Name"
                  value={newAddress.name}
                  onChange={(e) => handleAddressFieldChange("name", e.target.value)}
                />
                {addressErrors.name && <p className="text-xs text-red-600 mt-1">{addressErrors.name}</p>}
              </div>

              <div className="col-span-2">
                <input
                  className={`border rounded px-3 py-2 w-full ${addressErrors.phone ? "border-red-500" : "border-gray-300"}`}
                  placeholder="Phone (10 digits)"
                  value={newAddress.phone}
                  onChange={(e) => handleAddressFieldChange("phone", e.target.value)}
                />
                {addressErrors.phone && <p className="text-xs text-red-600 mt-1">{addressErrors.phone}</p>}
              </div>

              <div className="col-span-2">
                <input
                  className={`border rounded px-3 py-2 w-full ${addressErrors.address_line1 ? "border-red-500" : "border-gray-300"}`}
                  placeholder="Address Line 1"
                  value={newAddress.address_line1}
                  onChange={(e) => handleAddressFieldChange("address_line1", e.target.value)}
                />
                {addressErrors.address_line1 && <p className="text-xs text-red-600 mt-1">{addressErrors.address_line1}</p>}
              </div>

              <div className="col-span-2">
                <input
                  className="border border-gray-300 rounded px-3 py-2 w-full"
                  placeholder="Address Line 2 (Optional)"
                  value={newAddress.address_line2}
                  onChange={(e) => handleAddressFieldChange("address_line2", e.target.value)}
                />
              </div>

              <div className="relative">
                <input
                  className={`border rounded px-3 py-2 w-full ${addressErrors.city ? "border-red-500" : "border-gray-300"}`}
                  placeholder="City"
                  value={newAddress.city}
                  onChange={(e) => {
                    handleAddressFieldChange("city", e.target.value);
                    setCityName(e.target.value);
                  }}
                />
                {cityLoading && (
                  <div className="absolute right-3 top-3">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-300 border-t-gray-600" />
                  </div>
                )}
                {addressErrors.city && <p className="text-xs text-red-600 mt-1">{addressErrors.city}</p>}
              </div>

              <div>
                <select
                  className={`border rounded px-3 py-2 w-full ${addressErrors.state ? "border-red-500" : "border-gray-300"}`}
                  value={newAddress.state}
                  onChange={(e) => handleAddressFieldChange("state", e.target.value)}
                >
                  <option value="">Select State</option>
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                {addressErrors.state && <p className="text-xs text-red-600 mt-1">{addressErrors.state}</p>}
              </div>

              <div>
                <input
                  className={`border rounded px-3 py-2 w-full ${addressErrors.pincode ? "border-red-500" : "border-gray-300"}`}
                  placeholder="6-digit Pincode"
                  maxLength={6}
                  value={newAddress.pincode}
                  onChange={(e) => handleAddressFieldChange("pincode", e.target.value)}
                />
                {addressErrors.pincode && <p className="text-xs text-red-600 mt-1">{addressErrors.pincode}</p>}
              </div>

              <div>
                <select
                  className="border border-gray-300 rounded px-3 py-2 w-full"
                  value={newAddress.country}
                  onChange={(e) => handleAddressFieldChange("country", e.target.value)}
                >
                  <option value="India">India</option>
                </select>
              </div>

              <div className="col-span-2 flex gap-3 mt-1">
                {[
                  { value: "home", label: "Home", Icon: Home },
                  { value: "work", label: "Work", Icon: Briefcase },
                  { value: "other", label: "Other", Icon: MapPin },
                ].map(({ value, label, Icon }) => (
                  <label
                    key={value}
                    className={`flex items-center gap-1.5 border rounded-lg px-3 py-2 cursor-pointer text-sm ${
                      newAddress.address_type === value ? "border-gray-900 bg-gray-100" : "border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="checkout_address_type"
                      value={value}
                      checked={newAddress.address_type === value}
                      onChange={(e) => handleAddressFieldChange("address_type", e.target.value)}
                      className="hidden"
                    />
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <label className="col-span-2 inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAddress.is_default}
                  onChange={(e) => handleAddressFieldChange("is_default", e.target.checked)}
                />
                <span>Set as default</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowAddAddress(false)} className="px-4 py-2 border rounded-lg">
                Cancel
              </button>
              <button
                onClick={handleAddAddress}
                disabled={savingAddress}
                className="px-4 py-2 bg-gray-900 text-white rounded-lg disabled:opacity-50"
              >
                {savingAddress ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Step = ({ active, icon: Icon, label }) => (
  <div className="flex items-center gap-2">
    <div
      className={`w-9 h-9 rounded-full flex items-center justify-center ${
        active ? "bg-gray-900 text-white" : "bg-gray-200 text-gray-500"
      }`}
    >
      <Icon className="w-5 h-5" />
    </div>
    <div className={`text-sm font-medium ${active ? "text-gray-900" : "text-gray-400"}`}>{label}</div>
  </div>
);

export default Checkout;
