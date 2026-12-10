import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api, { unwrap } from "../components/Api";
import { UserContext } from "./UserContext";

const CartContext = createContext(null);

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within a CartProvider");
  return context;
};

const EMPTY_CART = { cart_items: [], total_items: 0, subtotal: 0, coupon: null, pricing: null };

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(false);
  const { user, ready } = useContext(UserContext);

  const applyResponse = useCallback((res) => {
    const data = unwrap(res);
    setCart(data ? { ...EMPTY_CART, ...data } : EMPTY_CART);
    return data;
  }, []);

  const fetchCart = useCallback(async () => {
    if (!user) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }
    setCartLoading(true);
    try {
      return applyResponse(await api.get("cart"));
    } catch {
      return null;
    } finally {
      setCartLoading(false);
    }
  }, [user, applyResponse]);

  useEffect(() => {
    if (ready) fetchCart();
  }, [ready, fetchCart]);

  const requireUser = () => {
    if (!user) throw new Error("Please sign in to add items to your cart");
  };

  const addToCart = async (productSlug, variantId, quantity = 1) => {
    requireUser();
    applyResponse(await api.post("cart/items", { product_slug: productSlug, variant_id: variantId, qty: quantity }));
    return true;
  };

  const updateCartItemQuantity = async (cartItemId, quantity) => {
    requireUser();
    applyResponse(await api.patch(`cart/items/${cartItemId}`, { qty: quantity }));
  };

  const removeFromCart = async (cartItemId) => {
    requireUser();
    applyResponse(await api.delete(`cart/items/${cartItemId}`));
  };

  const applyCoupon = async (code) => {
    requireUser();
    return applyResponse(await api.post("cart/coupon", { code }));
  };

  const removeCoupon = async () => {
    requireUser();
    return applyResponse(await api.delete("cart/coupon"));
  };

  const isProductInCart = useCallback(
    (productId) => cart.cart_items.some((item) => item.product?.id === productId),
    [cart.cart_items]
  );

  const value = useMemo(
    () => ({
      cart,
      cartItems: cart.cart_items,
      totalItems: cart.total_items || 0,
      pricing: cart.pricing,
      coupon: cart.coupon,
      cartLoading,
      fetchCart,
      isProductInCart,
      addToCart,
      updateCartItemQuantity,
      removeFromCart,
      applyCoupon,
      removeCoupon,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cart, cartLoading, fetchCart, isProductInCart, user]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
