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
    <section className="relative overflow-hidden bg-gray-50 px-4 py-10" aria-labelledby="featured-heading">
      <div className="mx-auto mb-10 max-w-7xl text-center md:text-left">
        <h2 id="featured-heading" className="mb-3 text-4xl font-semibold">
          Featured Products
        </h2>
        <p className="text-gray-600">Handpicked favourites from our ceramic collection</p>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }, (_, i) => <SkeletonCard key={i} />)
          : products.map((item, idx) => <ProductCard key={item.slug} product={item} priority={idx < 2} />)}
      </div>

      <div className="mt-10 flex items-center justify-center">
        <Link to="/product" className="rounded-md bg-black px-6 py-2.5 text-white hover:bg-gray-800">
          View All Products
        </Link>
      </div>
    </section>
  );
};

export default FeaturedProducts;
