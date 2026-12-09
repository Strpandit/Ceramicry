import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, Tag, Truck, Lock, Gift, X, Check } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../components/Api";
import { useCart } from "../context/CartContext";
import { extractApiError } from "../utils/validation";

const Cart = () => {
  const navigate = useNavigate();
  const { cartItems, cartLoading, fetchCart, updateCartItemQuantity, removeFromCart } = useCart();
  const [updating, setUpdating] = useState({});
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [showCouponInput, setShowCouponInput] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState([]);

  const fetchAvailableCoupons = useCallback(async () => {
    try {
      const res = await api.get("offers");
      setAvailableCoupons(res.data?.data || []);
    } catch {
      setAvailableCoupons([]);
    }
  }, []);

  useEffect(() => {
    fetchCart();
    fetchAvailableCoupons();
    try {
      const savedCoupon = localStorage.getItem("appliedCoupon");
      if (savedCoupon) setAppliedCoupon(JSON.parse(savedCoupon));
    } catch {
      localStorage.removeItem("appliedCoupon");
    }
  }, [fetchCart, fetchAvailableCoupons]);

  useEffect(() => {
    if (!cartItems || cartItems.length === 0) {
      localStorage.removeItem("appliedCoupon");
      setAppliedCoupon(null);
    }
  }, [cartItems]);

  const getMatchedVariant = (item) => {
    const variants = item?.product?.variants || [];
    if (variants.length === 0) return {};
    if (item.variant_id) {
      const byId = variants.find((v) => v.id === item.variant_id);
      if (byId) return byId;
    }
    const unitPrice = item.qty ? parseFloat(item.total_price) / item.qty : 0;
    return variants.find((v) => parseFloat(v.price) === unitPrice) || variants[0];
  };

  const calculateSubtotal = () =>
    cartItems.reduce((sum, item) => {
      const matchedVariant = getMatchedVariant(item);
      const price = parseFloat(matchedVariant.price || 0);
      return sum + price * item.qty;
    }, 0);

  const calculateTax = () =>
    cartItems.reduce((sum, item) => {
      const matchedVariant = getMatchedVariant(item);
      const price = parseFloat(matchedVariant.price || 0);
      const taxRate = parseFloat(item.product?.tax_rate || 0);
      return sum + ((price * taxRate) / 100) * item.qty;
    }, 0);

  const calculateSavings = () =>
    cartItems.reduce((sum, item) => {
      const matchedVariant = getMatchedVariant(item);
      const price = parseFloat(matchedVariant.price || 0);
      const original = parseFloat(matchedVariant.original_price || price);
      const diff = original - price;
      return sum + (diff > 0 ? diff : 0) * item.qty;
    }, 0);

  const calculateDiscount = () => {
    if (!appliedCoupon) return 0;
    const subtotal = calculateSubtotal();
    if (appliedCoupon.finalAmount != null) {
      return Math.max(0, subtotal - Number(appliedCoupon.finalAmount));
    }
    return parseFloat(appliedCoupon.discount || 0);
  };

  const calculateShipping = () => (calculateSubtotal() > 10000 ? 0 : 199);

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const tax = calculateTax();
    const shipping = calculateShipping();
    const discount = calculateDiscount();
    return Math.max(0, subtotal - discount + tax + shipping);
  };

  const updateQuantity = async (itemId, qty) => {
    if (qty < 1) return;
    setUpdating((prev) => ({ ...prev, [itemId]: true }));
    try {
      await updateCartItemQuantity(itemId, qty);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to update quantity"));
    } finally {
      setUpdating((prev) => ({ ...prev, [itemId]: false }));
    }
  };

  const handleRemoveItem = async (itemId) => {
    setUpdating((prev) => ({ ...prev, [itemId]: true }));
    try {
      await removeFromCart(itemId);
      toast.success("Item removed from cart");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to remove item"));
    } finally {
      setUpdating((prev) => ({ ...prev, [itemId]: false }));
    }
  };

  const applyCouponViaApi = async (code) => {
    const cleanCode = String(code || "").trim().toUpperCase();
    if (!cleanCode) {
      toast.error("Please enter a coupon code");
      return;
    }

    try {
      const totalAmount = calculateSubtotal();
      const res = await api.post(`offers/${cleanCode}/apply`, { total_amount: totalAmount });
      const data = res.data;
      const applied = {
        code: cleanCode,
        discount: data.discount,
        message: data.message,
        finalAmount: data.final_amount,
      };
      setAppliedCoupon(applied);
      localStorage.setItem("appliedCoupon", JSON.stringify(applied));
      setCouponCode("");
      setShowCouponInput(false);
      toast.success("Coupon applied successfully!");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to apply coupon"));
      setCouponCode("");
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    localStorage.removeItem("appliedCoupon");
    toast.success("Coupon removed");
  };

  if (cartLoading && cartItems.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-700 mx-auto mb-4" />
          <p className="text-gray-600">Loading your cart...</p>
        </div>
      </div>
    );
  }

  if (!cartItems || cartItems.length === 0) {
    return (
      <div className="min-h-[70vh] bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShoppingBag className="w-10 h-10 text-gray-500" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Your Cart is Empty</h2>
          <p className="text-gray-600 mb-8 text-lg">Add some beautiful crockery to get started!</p>
          <Link
            to="/product"
            className="inline-block px-8 py-3 bg-gray-900 text-white rounded-lg font-semibold hover:bg-gray-800 transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-6 flex items-center justify-between gap-2">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Shopping Cart</h1>
            <p className="text-gray-600 mt-1">
              {cartItems.length} {cartItems.length === 1 ? "item" : "items"} in your cart
            </p>
          </div>
          <Link to="/product" className="text-gray-600 hover:text-gray-900 transition-colors font-medium">
            Continue Shopping
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-6 lg:gap-8">
          <div className="lg:col-span-2 space-y-4">
            {cartItems.map((item) => {
              const product = item.product || {};
              const matchedVariant = getMatchedVariant(item);

              return (
                <div key={item.id} className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
                  <div className="flex gap-6 flex-col sm:flex-row">
                    <div className="w-32 h-32 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
                      <img
                        src={matchedVariant?.product_images?.[0] || "/img.png"}
                        alt={product.name || "Product"}
                        className="w-32 h-32 object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <Link to={`/product/${product.slug}`}>
                            <h3 className="text-lg font-semibold text-gray-900 mb-1 hover:underline">{product.name}</h3>
                          </Link>
                          <p className="text-sm text-gray-600">
                            {product.pieces_count} Pieces • {product.material}
                          </p>
                          {(matchedVariant.size || matchedVariant.color) && (
                            <div className="text-xs text-gray-500 mt-1">
                              {matchedVariant.size && <span>Size: {matchedVariant.size}</span>}
                              {matchedVariant.size && matchedVariant.color && <span> | </span>}
                              {matchedVariant.color && (
                                <span>
                                  Color:{" "}
                                  <span
                                    style={{
                                      background: matchedVariant.color,
                                      display: "inline-block",
                                      width: 10,
                                      height: 10,
                                      borderRadius: "50%",
                                      verticalAlign: "middle",
                                      marginRight: 4,
                                    }}
                                  />
                                  {matchedVariant.color}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => handleRemoveItem(item.id)}
                          disabled={updating[item.id]}
                          className="text-gray-400 hover:text-red-500 transition-colors p-2"
                          title="Remove item"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>

                      {matchedVariant.stock_quantity > 0 ? (
                        <div className="flex items-center space-x-2 text-green-600 text-sm mb-4">
                          <Check className="w-4 h-4" />
                          <span>In Stock ({matchedVariant.stock_quantity} available)</span>
                        </div>
                      ) : (
                        <div className="text-red-600 text-sm mb-4">Out of Stock</div>
                      )}

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="text-2xl font-bold text-gray-900">
                              ₹{parseFloat(matchedVariant.price || 0).toLocaleString("en-IN")}
                            </span>
                            {matchedVariant.original_price > matchedVariant.price && (
                              <span className="text-lg text-gray-400 line-through">
                                ₹{parseFloat(matchedVariant.original_price).toLocaleString("en-IN")}
                              </span>
                            )}
                          </div>
                          {matchedVariant.original_price > matchedVariant.price && (
                            <p className="text-sm text-green-600 font-medium">
                              You save ₹
                              {(parseFloat(matchedVariant.original_price) - parseFloat(matchedVariant.price)).toLocaleString("en-IN")}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center border border-gray-300 rounded-lg self-start">
                          <button
                            onClick={() => updateQuantity(item.id, item.qty - 1)}
                            className="p-2 hover:bg-gray-100 disabled:opacity-40"
                            disabled={updating[item.id] || item.qty <= 1}
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="px-4 font-semibold">{updating[item.id] ? "..." : item.qty}</span>
                          <button
                            onClick={() => updateQuantity(item.id, item.qty + 1)}
                            disabled={updating[item.id] || (matchedVariant.stock_quantity != null && item.qty >= matchedVariant.stock_quantity)}
                            className="p-2 hover:bg-gray-100 disabled:opacity-40"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-gray-200 flex justify-between items-center">
                        <span className="text-gray-600">Item Total:</span>
                        <span className="text-xl font-bold text-gray-900">
                          ₹{parseFloat(item.total_price || 0).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {availableCoupons.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center mb-4">
                  <Tag className="w-5 h-5 mr-2" />
                  Available Offers
                </h3>
                <div className="space-y-3">
                  {availableCoupons.map((coupon) => (
                    <div
                      key={coupon.code}
                      className="border border-dashed border-gray-300 rounded-lg p-4 hover:border-gray-400 transition-colors flex justify-between items-center gap-3"
                    >
                      <div>
                        <span className="font-mono font-bold text-gray-900 bg-gray-100 px-2 py-1 rounded text-sm">
                          {coupon.code}
                        </span>
                        <p className="text-sm text-gray-600 mt-1">{coupon.description}</p>
                      </div>
                      <button
                        disabled={appliedCoupon?.code === coupon.code}
                        onClick={() => applyCouponViaApi(coupon.code)}
                        className={`px-4 py-2 text-sm font-semibold border rounded-lg transition-colors ${
                          appliedCoupon?.code === coupon.code
                            ? "bg-green-600 text-white border-green-600 cursor-default"
                            : "text-gray-900 border-gray-900 hover:bg-gray-900 hover:text-white"
                        }`}
                      >
                        {appliedCoupon?.code === coupon.code ? "Applied" : "Apply"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6 sticky top-24">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Order Summary</h2>

              {!appliedCoupon ? (
                <div className="mb-6">
                  {!showCouponInput ? (
                    <button
                      onClick={() => setShowCouponInput(true)}
                      className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-gray-400 hover:text-gray-900 flex items-center justify-center space-x-2"
                    >
                      <Tag className="w-5 h-5" />
                      <span>Apply Coupon Code</span>
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        placeholder="Enter coupon code"
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-500"
                      />
                      <button
                        onClick={() => applyCouponViaApi(couponCode)}
                        className="px-5 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-semibold"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex justify-between items-start">
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <Check className="w-4 h-4 text-green-600" />
                      <span className="font-semibold text-green-900">Coupon Applied</span>
                    </div>
                    <p className="text-sm text-green-700">Code: {appliedCoupon.code}</p>
                  </div>
                  <button onClick={removeCoupon} className="text-green-600 hover:text-green-800">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              )}

              <div className="space-y-4 mb-6 pb-6 border-b border-gray-200">
                <div className="flex justify-between text-gray-700">
                  <span>Subtotal</span>
                  <span className="font-semibold">₹{calculateSubtotal().toLocaleString("en-IN")}</span>
                </div>

                {calculateSavings() > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Product Discount</span>
                    <span className="font-semibold">-₹{calculateSavings().toLocaleString("en-IN")}</span>
                  </div>
                )}

                {appliedCoupon && (
                  <div className="flex justify-between text-green-600">
                    <span>Coupon Discount</span>
                    <span className="font-semibold">-₹{calculateDiscount().toLocaleString("en-IN")}</span>
                  </div>
                )}

                <div className="flex justify-between text-gray-700">
                  <span>Tax (GST)</span>
                  <span className="font-semibold">₹{calculateTax().toLocaleString("en-IN")}</span>
                </div>

                <div className="flex justify-between text-gray-700">
                  <span className="flex items-center">
                    Shipping
                    {calculateShipping() === 0 && (
                      <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">FREE</span>
                    )}
                  </span>
                  <span className="font-semibold">
                    {calculateShipping() === 0 ? "FREE" : `₹${calculateShipping().toLocaleString("en-IN")}`}
                  </span>
                </div>

                {calculateShipping() > 0 && (
                  <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                    Add ₹{(10001 - calculateSubtotal()).toLocaleString("en-IN")} more to get FREE shipping
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center mb-6 text-xl">
                <span className="font-bold text-gray-900">Total Amount</span>
                <span className="font-bold text-gray-900">₹{calculateTotal().toLocaleString("en-IN")}</span>
              </div>

              {calculateSavings() + calculateDiscount() > 0 && (
                <div className="mb-6 p-3 bg-green-50 rounded-lg text-center">
                  <p className="text-green-700 font-semibold text-sm">
                    You&apos;re saving ₹{(calculateSavings() + calculateDiscount()).toLocaleString("en-IN")} on this order!
                  </p>
                </div>
              )}

              <button
                onClick={() => navigate("/checkout")}
                className="w-full bg-gray-900 text-white py-4 rounded-lg font-semibold hover:bg-gray-800 transition-colors flex items-center justify-center space-x-2 mb-4"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-5 h-5" />
              </button>

              <div className="space-y-3 pt-6 border-t border-gray-200">
                <div className="flex items-center space-x-3 text-sm text-gray-600">
                  <Lock className="w-5 h-5 text-gray-400" />
                  <span>Secure checkout with SSL encryption</span>
                </div>
                <div className="flex items-center space-x-3 text-sm text-gray-600">
                  <Truck className="w-5 h-5 text-gray-400" />
                  <span>Free shipping on orders above ₹10,000</span>
                </div>
                <div className="flex items-center space-x-3 text-sm text-gray-600">
                  <Gift className="w-5 h-5 text-gray-400" />
                  <span>Tracked Shiprocket delivery</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
