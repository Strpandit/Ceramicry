import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, Star, Sparkles } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "./Api";
import { useCart } from "../context/CartContext";
import { getGuestToken } from "../utils/guestSession";
import { extractApiError } from "../utils/validation";

export const RecommendationRow = ({ title, products = [] }) => {
  const navigate = useNavigate();
  const { addToCart, isProductInCart } = useCart();
  const [addingSlug, setAddingSlug] = useState(null);

  if (!products || products.length === 0) return null;

  const handleAdd = async (item) => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }
    const v = item.variants?.find((vr) => vr.stock_quantity > 0) || item.variants?.[0];
    if (!v) return;
    setAddingSlug(item.slug);
    try {
      await addToCart(item.slug, v.id, 1);
      toast.success("Added to cart");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to add item"));
    } finally {
      setAddingSlug(null);
    }
  };

  return (
    <section className="py-10 px-4 bg-gray-50 border-t border-gray-100">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-2 mb-6">
          <Sparkles className="w-5 h-5 text-amber-600" />
          <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((item) => {
            const v = item.variants?.find((vr) => vr.stock_quantity > 0) || item.variants?.[0] || {};
            const inStock = Number(v.stock_quantity || 0) > 0;
            return (
              <div key={item.slug} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
                <Link to={`/product/${item.slug}`} className="aspect-square bg-gray-100 overflow-hidden block group">
                  <img
                    src={v.product_images?.[0] || "/img.png"}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </Link>
                <div className="p-4 flex flex-col flex-1">
                  <Link to={`/product/${item.slug}`} className="font-semibold text-gray-900 hover:underline line-clamp-1">
                    {item.name}
                  </Link>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {item.pieces_count} Pieces • {item.material}
                  </p>
                  <div className="flex items-center gap-1 mt-2">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="text-xs text-gray-600">
                      {item.average_rating || 0} ({item.review_count || 0})
                    </span>
                  </div>
                  <div className="mt-2 mb-4 flex items-center gap-2">
                    <span className="text-lg font-bold text-gray-900">₹{Number(v.price || 0).toLocaleString("en-IN")}</span>
                    {Number(v.original_price || 0) > Number(v.price || 0) && (
                      <span className="text-xs text-gray-400 line-through">
                        ₹{Number(v.original_price).toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                  {isProductInCart(item.id) ? (
                    <button
                      onClick={() => navigate("/cart")}
                      className="mt-auto w-full py-2 bg-yellow-500 text-white rounded-lg text-sm font-semibold hover:bg-yellow-600"
                    >
                      Go to Cart
                    </button>
                  ) : (
                    <button
                      onClick={() => handleAdd(item)}
                      disabled={!inStock || addingSlug === item.slug}
                      className="mt-auto w-full py-2 bg-gray-900 text-white rounded-lg text-sm font-semibold hover:bg-gray-800 disabled:opacity-50 flex items-center justify-center gap-1.5"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>{addingSlug === item.slug ? "Adding..." : inStock ? "Add to Cart" : "Out of Stock"}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export const HomeRecommendations = () => {
  const [sections, setSections] = useState([]);

  useEffect(() => {
    api
      .get("recommendations", { params: { home: true, guest_token: getGuestToken() } })
      .then((res) => setSections(Array.isArray(res.data?.data) ? res.data.data : []))
      .catch(() => setSections([]));
  }, []);

  if (sections.length === 0) return null;

  return (
    <>
      {sections.map((sec) => (
        <RecommendationRow key={sec.key} title={sec.title} products={sec.products} />
      ))}
    </>
  );
};

export const ProductRecommendations = ({ productSlug, type, title, limit = 4 }) => {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    if (!productSlug) return;
    api
      .get("recommendations", {
        params: { product_slug: productSlug, type, limit, guest_token: getGuestToken() },
      })
      .then((res) => setProducts(Array.isArray(res.data?.data) ? res.data.data : []))
      .catch(() => setProducts([]));
  }, [productSlug, type, limit]);

  return <RecommendationRow title={title} products={products} />;
};
