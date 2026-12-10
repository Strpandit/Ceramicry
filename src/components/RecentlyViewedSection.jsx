import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Clock, Trash2, Star } from "lucide-react";
import api, { metaOf, unwrap } from "./Api";
import { formatINR } from "../lib/catalog";
import { getGuestToken, setGuestToken } from "../utils/guestSession";

const RecentlyViewedSection = ({ title = "Recently Viewed", excludeSlug = null }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRecentlyViewed = useCallback(async () => {
    try {
      setLoading(true);
      const guestToken = getGuestToken();
      const res = await api.get("recently_viewed", {
        params: { limit: 10, guest_token: guestToken },
      });
      if (metaOf(res).guest_token) setGuestToken(metaOf(res).guest_token);
      const list = unwrap(res) || [];
      setProducts(excludeSlug ? list.filter((p) => p.slug !== excludeSlug) : list);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [excludeSlug]);

  useEffect(() => {
    fetchRecentlyViewed();
  }, [fetchRecentlyViewed]);

  const handleClear = async () => {
    try {
      await api.delete("recently_viewed", { params: { guest_token: getGuestToken() } });
      setProducts([]);
    } catch {
      /* keep the list if clearing fails */
    }
  };

  if (loading || products.length === 0) return null;

  return (
    <section className="py-10 px-4 bg-white border-t border-gray-100">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-gray-700" aria-hidden="true" />
            <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-red-600 transition-colors"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Clear History</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {products.map((item) => {
            return (
              <Link
                key={item.slug}
                to={`/product/${item.slug}`}
                className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-all group"
              >
                <div className="aspect-square bg-gray-100 overflow-hidden">
                  <img
                    src={item.image || "/placeholder.webp"}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                    width="300"
                    height="300"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-3">
                  <h3 className="font-semibold text-gray-900 text-sm line-clamp-1">{item.name}</h3>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="font-bold text-gray-900 text-sm">{formatINR(item.price)}</span>
                    <span className="inline-flex items-center gap-0.5 text-xs text-gray-600">
                      <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" aria-hidden="true" />
                      <span className="sr-only">Rating </span>
                      {Number(item.average_rating || 0).toFixed(1)}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default RecentlyViewedSection;
