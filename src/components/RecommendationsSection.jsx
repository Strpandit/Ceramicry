import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import api, { unwrap } from "./Api";
import ProductCard from "./ProductCard";
import { getGuestToken } from "../utils/guestSession";

export const RecommendationRow = ({ title, products = [] }) => {
  if (!products || products.length === 0) return null;

  return (
    <section className="border-t border-[#E3C79B]/40 bg-white px-4 py-12" aria-label={title}>
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF6F0] text-[#A9512A] ring-1 ring-[#E3C79B]/60">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-[0.25em] text-[#A9512A]">
              Curated For You
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#4E3122]">{title}</h2>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((item) => (
            <ProductCard key={item.slug} product={item} />
          ))}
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
      .then((res) => setSections(unwrap(res) || []))
      .catch(() => setSections([]));
  }, []);

  return sections.map((sec) => <RecommendationRow key={sec.key} title={sec.title} products={sec.products} />);
};

export const ProductRecommendations = ({ productSlug, type, title, limit = 4 }) => {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    if (!productSlug) return;
    api
      .get("recommendations", { params: { product_slug: productSlug, type, limit, guest_token: getGuestToken() } })
      .then((res) => setProducts(unwrap(res) || []))
      .catch(() => setProducts([]));
  }, [productSlug, type, limit]);

  return <RecommendationRow title={title} products={products} />;
};
