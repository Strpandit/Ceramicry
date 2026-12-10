import { useContext, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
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
      className={`group flex w-full flex-col overflow-hidden rounded-2xl border border-[#E3C79B]/45 bg-white p-2.5 shadow-sm transition-all duration-500 ${
        variant === "compact"
          ? ""
          : "hover:-translate-y-1 hover:border-[#A9512A]/40 hover:shadow-[0_24px_48px_-12px_rgba(78,49,34,0.14)]"
      }`}
    >
      <Link
        to={`/product/${product.slug}`}
        className="relative block aspect-square overflow-hidden rounded-xl bg-[#FAF6F0]"
      >
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- broken image fallback handler */}
        <img
          src={product.image || PLACEHOLDER}
          alt={product.name}
          width="600"
          height="600"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
          onError={(e) => {
            if (!e.currentTarget.src.endsWith(PLACEHOLDER)) e.currentTarget.src = PLACEHOLDER;
          }}
        />
        {hasDiscount && product.discount_percentage > 0 && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-[#A9512A] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#FAF6F0] shadow-sm">
            {product.discount_percentage}% OFF
          </span>
        )}
        {!product.in_stock && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-[#4E3122]/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#FAF6F0]">
            Sold out
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col px-2 pb-2 pt-3.5">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/product/${product.slug}`}
            className="line-clamp-2 text-sm font-bold text-[#4E3122] transition-colors duration-300 group-hover:text-[#A9512A] sm:text-base"
          >
            {product.name}
          </Link>
        </div>

        <div className="mt-1.5 mb-4 flex items-center justify-between gap-2">
          {product.material ? (
            <span className="rounded-full border border-[#E3C79B]/60 bg-[#FAF6F0] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#4E3122]/80">
              {product.material}
            </span>
          ) : (
            <span />
          )}
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-extrabold text-[#A9512A]">{formatINR(product.price)}</span>
            {hasDiscount && (
              <span className="text-xs text-[#4E3122]/45 line-through">{formatINR(product.original_price)}</span>
            )}
          </div>
        </div>

        {inCart ? (
          <button
            type="button"
            onClick={() => navigate("/cart")}
            className="mt-auto w-full rounded-xl bg-[#E3C79B] py-2.5 text-sm font-bold text-[#4E3122] transition-all duration-300 hover:bg-[#d7b57f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A9512A]"
          >
            Go to Cart
          </button>
        ) : (
          <button
            type="button"
            onClick={handleAdd}
            disabled={!product.in_stock || adding}
            aria-label={product.in_stock ? `Add ${product.name} to cart` : `${product.name} is out of stock`}
            className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#4E3122] py-2.5 text-sm font-semibold text-[#FAF6F0] transition-all duration-300 hover:bg-[#A9512A] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A9512A] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            <span>{adding ? "Adding..." : product.in_stock ? "Add to Cart" : "Out of Stock"}</span>
          </button>
        )}
      </div>
    </article>
  );
}
