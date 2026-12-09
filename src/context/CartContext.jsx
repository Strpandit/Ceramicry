import React, { createContext, useState, useContext, useEffect, useCallback } from "react";
import api from "../components/Api";
import { UserContext } from "./UserContext";

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);
  const { user } = useContext(UserContext);

  const fetchCart = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setCartItems([]);
      return;
    }

    try {
      setCartLoading(true);
      const res = await api.get("cart");
      const items = res.data?.data?.cart_items;
      setCartItems(Array.isArray(items) ? items : []);
    } catch {
      setCartItems([]);
    } finally {
      setCartLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [user, fetchCart]);

  const isProductInCart = useCallback(
    (productId) => cartItems.some((item) => item.product?.id === productId),
    [cartItems]
  );

  const addToCart = async (productIdentifier, variantId = null, quantity = 1) => {
    const token = localStorage.getItem("token");
    if (!token) {
      throw new Error("Please sign in to add items to your cart");
    }

    const payload =
      typeof productIdentifier === "string"
        ? { product_slug: productIdentifier, variant_id: variantId, qty: quantity }
        : { product_id: productIdentifier, variant_id: variantId, qty: quantity };

    const res = await api.post("cart/add_item", payload);
    const items = res.data?.data?.cart_items;
    if (Array.isArray(items)) {
      setCartItems(items);
    } else {
      await fetchCart();
    }
    return true;
  };

  const removeFromCart = async (cartItemId) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const res = await api.delete("cart/remove_item", {
      data: { cart_item_id: cartItemId },
    });
    const items = res.data?.data?.cart_items;
    setCartItems(Array.isArray(items) ? items : []);
  };

  const updateCartItemQuantity = async (cartItemId, quantity) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const res = await api.patch("cart/update_item", {
      cart_item_id: cartItemId,
      qty: quantity,
    });
    const items = res.data?.data?.cart_items;
    if (Array.isArray(items)) {
      setCartItems(items);
    } else {
      await fetchCart();
    }
  };

  const totalItems = cartItems.reduce((sum, item) => sum + (item.qty || 0), 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartLoading,
        totalItems,
        fetchCart,
        isProductInCart,
        addToCart,
        removeFromCart,
        updateCartItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
