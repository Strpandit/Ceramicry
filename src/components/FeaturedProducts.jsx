import React, { useState, useEffect } from "react";
import { ShoppingCartIcon, Star } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { useCart } from "../context/CartContext";
import api from "../components/Api";
import { extractApiError } from "../utils/validation";

const FeaturedProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(null);
  const { isProductInCart, addToCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await api.get("products", { params: { sort_by: "featured", per_page: 8 } });
        setProducts(response.data?.data || []);
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const handleAddToCart = async (item) => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    setAddingToCart(item.slug);
    try {
      const variantId = item?.variants?.[0]?.id;
      await addToCart(item.slug, variantId, 1);
      toast.success("Item added to cart!");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to add item to cart"));
    } finally {
      setAddingToCart(null);
    }
  };

  if (loading) {
    return (
      <section className="py-12 px-4 bg-gray-50 text-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-gray-700 mx-auto mb-3" />
        <p className="text-gray-600 text-sm">Loading featured products...</p>
      </section>
    );
  }

  return (
    <section className="py-10 px-4 relative overflow-hidden bg-gray-50">
      <div className="max-w-7xl mx-auto mb-10 text-center md:text-left">
        <h1 className="text-4xl font-semibold mb-3">Featured Products</h1>
        <p className="text-gray-500">Handpicked favourites from our artisan ceramic collection</p>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {products.map((item) => {
          const firstVariant = item?.variants?.[0] || {};
          const inStock = Number(firstVariant.stock_quantity || 0) > 0;
          return (
            <div key={item.slug} className="bg-white rounded-lg shadow-md overflow-hidden w-full flex flex-col">
              <Link to={`/product/${item.slug}`} className="relative w-full h-56 overflow-hidden group block">
                <img
                  src={firstVariant.product_images?.[0] || "/img.png"}
                  alt={item.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </Link>

              <div className="p-4 flex flex-col flex-1">
                <Link to={`/product/${item.slug}`}>
                  <h3 className="text-lg font-bold text-black hover:underline">{item.name}</h3>
                </Link>
                <p className="flex items-center space-x-1 mt-2">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.floor(item.average_rating || 0) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
                      }`}
                    />
                  ))}
                  <span className="text-sm text-gray-400 ml-2">({item.review_count || 0})</span>
                </p>
                <div className="mt-2">
                  {firstVariant.original_price > firstVariant.price && (
                    <span className="text-sm text-gray-400 line-through mr-2">₹{firstVariant.original_price}</span>
                  )}
                  <span className="text-black font-bold">₹{firstVariant.price}</span>
                </div>

                {isProductInCart(item.id) ? (
                  <button
                    onClick={() => navigate("/cart")}
                    className="mt-auto pt-4"
                  >
                    <span className="w-full py-2 px-6 space-x-2 rounded-md font-semibold flex items-center justify-center bg-yellow-500 text-white hover:bg-yellow-600">
                      <ShoppingCartIcon className="w-4 h-4" />
                      <span>Go to Cart</span>
                    </span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleAddToCart(item)}
                    disabled={!inStock || addingToCart === item.slug}
                    className={`mt-auto mt-4 py-2 px-6 space-x-2 rounded-md font-semibold flex items-center justify-center transition-all ${
                      inStock ? "bg-gray-900 text-white hover:bg-gray-800" : "bg-gray-200 text-red-500 cursor-not-allowed"
                    }`}
                  >
                    <ShoppingCartIcon className="w-4 h-4" />
                    <span>{addingToCart === item.slug ? "Adding..." : inStock ? "Add to Cart" : "Out of Stock"}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-center mt-10">
        <button
          onClick={() => navigate("/product")}
          className="bg-black text-white text-md px-6 py-2.5 rounded-md hover:bg-gray-800"
        >
          View All Products
        </button>
      </div>
    </section>
  );
};

export default FeaturedProducts;
