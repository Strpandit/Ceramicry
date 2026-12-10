import { useContext, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShoppingCart, Star } from "lucide-react";
import { toast } from "react-hot-toast";
import { useCart } from "../context/CartContext";
import { UserContext } from "../context/UserContext";
import { extractApiError } from "../utils/validation";
import { formatINR } from "../lib/catalog";

const PLACEHOLDER = "/placeholder.webp";

// Card for the compact product payload returned by listing, search and recommendation APIs.
export default function ProductCard({ product, priority = false, variant = "default" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useContext(UserContext);
  const { addToCart, isProductInCart } = useCart();
  const [adding, setAdding] = useState(false);
  const inCart = isProductInCart(product.id);
  const rating = Number(product.average_rating || 0);
  const hasDiscount = Number(product.original_price || 0) > Number(product.price || 0);

  const handleAdd = async () => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    if (!product.default_variant_id) return;
    setAdding(true);
    try {
      await addToCart(product.slug, product.default_variant_id, 1);
      toast.success(`${product.name} added to cart`);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to add item to cart"));
    } finally {
      setAdding(false);
    }
  };

  return (
    <article
      className={`flex w-full flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-gray-200 ${
        variant === "compact" ? "" : "transition-shadow hover:shadow-md"
      }`}
    >
      <Link to={`/product/${product.slug}`} className="group relative block aspect-square overflow-hidden bg-gray-100">
        <img
          src={product.image || PLACEHOLDER}
          alt={product.name}
          width="600"
          height="600"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={(e) => {
            if (!e.currentTarget.src.endsWith(PLACEHOLDER)) e.currentTarget.src = PLACEHOLDER;
          }}
        />
        {hasDiscount && product.discount_percentage > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white">
            {product.discount_percentage}% off
          </span>
        )}
        {!product.in_stock && (
          <span className="absolute right-2 top-2 rounded-full bg-gray-900/80 px-2 py-0.5 text-xs font-semibold text-white">
            Sold out
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <Link to={`/product/${product.slug}`} className="line-clamp-2 font-semibold text-gray-900 hover:underline">
          {product.name}
        </Link>
        {product.material && <p className="mt-0.5 text-xs text-gray-500">{product.material}</p>}

        <div
          className="mt-2 flex items-center gap-1"
          aria-label={`Rated ${rating.toFixed(1)} out of 5 from ${product.review_count || 0} reviews`}
        >
          {[1, 2, 3, 4, 5].map((i) => (
            <Star
              key={i}
              aria-hidden="true"
              className={`h-4 w-4 ${i <= Math.round(rating) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`}
            />
          ))}
          <span className="ml-1 text-xs text-gray-500">({product.review_count || 0})</span>
        </div>

        <div className="mb-4 mt-2 flex items-baseline gap-2">
          <span className="text-lg font-bold text-gray-900">{formatINR(product.price)}</span>
          {hasDiscount && (
            <span className="text-sm text-gray-400 line-through">{formatINR(product.original_price)}</span>
          )}
        </div>

        {inCart ? (
          <button
            type="button"
            onClick={() => navigate("/cart")}
            className="mt-auto w-full rounded-lg bg-amber-500 py-2 text-sm font-semibold text-white hover:bg-amber-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
          >
            Go to Cart
          </button>
        ) : (
          <button
            type="button"
            onClick={handleAdd}
            disabled={!product.in_stock || adding}
            aria-label={product.in_stock ? `Add ${product.name} to cart` : `${product.name} is out of stock`}
            className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-900 py-2 text-sm font-semibold text-white hover:bg-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            <span>{adding ? "Adding..." : product.in_stock ? "Add to Cart" : "Out of Stock"}</span>
          </button>
        )}
      </div>
    </article>
  );
}
