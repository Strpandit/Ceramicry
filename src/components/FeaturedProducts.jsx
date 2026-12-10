import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { unwrap } from "../components/Api";
import ProductCard from "./ProductCard";
import SkeletonCard from "./SkeletonCard";

const FeaturedProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("products", { params: { sort_by: "featured", per_page: 8 } })
      .then((res) => setProducts(unwrap(res) || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  if (!loading && products.length === 0) return null;

  return (
    <section className="relative overflow-hidden bg-white px-4 py-14" aria-labelledby="featured-heading">
      <div className="mx-auto mb-10 flex max-w-7xl flex-col items-center justify-between gap-4 md:flex-row md:items-end">
        <div className="text-center md:text-left">
          <span className="mb-2 inline-block text-xs font-bold uppercase tracking-[0.25em] text-[#A9512A]">
            Studio Favourites
          </span>
          <h2 id="featured-heading" className="text-3xl font-extrabold tracking-tight text-[#4E3122] md:text-4xl">
            <span className="border-b-4 border-[#A9512A] pb-1">Featured</span>{" "}
            <span className="italic text-[#A9512A]">Products</span>
          </h2>
          <p className="mt-3 text-[#4E3122]/70">Handpicked pieces from our artisanal ceramic studio</p>
        </div>
        <Link
          to="/product"
          className="rounded-full border border-[#E3C79B] bg-[#FAF6F0] px-6 py-2.5 text-sm font-bold text-[#4E3122] transition-all duration-300 hover:border-[#A9512A] hover:bg-[#A9512A] hover:text-[#FAF6F0]"
        >
          View All Products
        </Link>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }, (_, i) => <SkeletonCard key={i} />)
          : products.map((item, idx) => <ProductCard key={item.slug} product={item} priority={idx < 2} />)}
      </div>

      <div className="mt-10 flex items-center justify-center md:hidden">
        <Link
          to="/product"
          className="rounded-full bg-[#4E3122] px-8 py-3 font-semibold text-[#FAF6F0] shadow-md transition-all duration-300 hover:bg-[#A9512A]"
        >
          View All Products
        </Link>
      </div>
    </section>
  );
};

export default FeaturedProducts;
