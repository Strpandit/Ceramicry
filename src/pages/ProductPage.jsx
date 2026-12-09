import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Grid, List, ShoppingCart, Star, SlidersHorizontal, ChevronDown, X } from "lucide-react";
import { toast } from "react-hot-toast";
import { useCart } from "../context/CartContext";
import api from "../components/Api";
import SkeletonCard from "../components/SkeletonCard";
import { extractApiError } from "../utils/validation";

const ProductsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const query = searchParams.get("search") || "";
  const urlCategory = searchParams.get("category") || "";
  const urlSubcategory = searchParams.get("subcategory") || "";

  const [viewMode, setViewMode] = useState("grid");
  const [showFilters, setShowFilters] = useState(true);
  const [sortBy, setSortBy] = useState(query ? "relevance" : "featured");
  const [priceFrom, setPriceFrom] = useState("");
  const [priceTo, setPriceTo] = useState("");
  const [debouncedPriceFrom, setDebouncedPriceFrom] = useState("");
  const [debouncedPriceTo, setDebouncedPriceTo] = useState("");
  const [selectedMaterial, setSelectedMaterial] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(urlCategory);
  const [selectedSubcategory, setSelectedSubcategory] = useState(urlSubcategory);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [facets, setFacets] = useState({
    materials: ["Porcelain", "Ceramic", "Stoneware", "Melamine", "Fine bone china"],
    brands: [],
  });
  const [fetchError, setFetchError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const abortRef = useRef(null);

  useEffect(() => {
    setSelectedCategory(urlCategory);
    setSelectedSubcategory(urlSubcategory);
  }, [urlCategory, urlSubcategory]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPriceFrom(priceFrom);
      setDebouncedPriceTo(priceTo);
    }, 400);
    return () => clearTimeout(timer);
  }, [priceFrom, priceTo]);

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const [catRes, facetRes] = await Promise.all([api.get("categories"), api.get("products/facets")]);
        setCategories(catRes.data?.data || []);
        const facetData = facetRes.data?.data;
        if (facetData) {
          setFacets({
            materials: facetData.materials?.length ? facetData.materials : ["Porcelain", "Ceramic", "Stoneware"],
            brands: facetData.brands || [],
          });
        }
      } catch {}
    };
    loadInitial();
  }, []);

  useEffect(() => {
    if (!selectedCategory) {
      setSubcategories([]);
      return;
    }
    api
      .get(`categories/${selectedCategory}/subcategories`)
      .then((res) => setSubcategories(res.data?.data || []))
      .catch(() => setSubcategories([]));
  }, [selectedCategory]);

  const fetchProducts = useCallback(
    async ({ pageToLoad, reset }) => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      reset ? setLoading(true) : setLoadingMore(true);
      setFetchError(null);

      try {
        const params = {
          page: pageToLoad,
          per_page: 12,
          sort_by: sortBy || "featured",
        };

        if (query) params.search = query;
        if (selectedCategory) params.category = selectedCategory;
        if (selectedSubcategory) params.subcategory = selectedSubcategory;
        if (debouncedPriceFrom) params.min_price = debouncedPriceFrom;
        if (debouncedPriceTo) params.max_price = debouncedPriceTo;
        if (selectedMaterial) params.material = selectedMaterial;
        if (selectedBrand) params.brand = selectedBrand;
        if (inStockOnly) params.in_stock = true;

        const res = await api.get("products", { params, signal: controller.signal });
        const newProducts = res.data?.data || [];
        const pagination = res.data?.pagination;

        setProducts((prev) => (reset ? newProducts : [...prev, ...newProducts]));
        setHasMore(Boolean(pagination && pagination.current_page < pagination.total_pages));
      } catch (err) {
        if (err.name !== "CanceledError") {
          setFetchError(extractApiError(err, "Unable to load products"));
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [
      query,
      selectedCategory,
      selectedSubcategory,
      debouncedPriceFrom,
      debouncedPriceTo,
      selectedMaterial,
      selectedBrand,
      inStockOnly,
      sortBy,
    ]
  );

  useEffect(() => {
    setPage(1);
    fetchProducts({ pageToLoad: 1, reset: true });
  }, [fetchProducts]);

  useEffect(() => {
    if (page > 1) {
      fetchProducts({ pageToLoad: page, reset: false });
    }
  }, [page, fetchProducts]);

  useEffect(() => {
    const onScroll = () => {
      if (!hasMore || loadingMore || loading) return;
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 400) {
        setPage((prev) => prev + 1);
      }
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, [hasMore, loading, loadingMore]);

  const handleClearFilters = () => {
    setSortBy("featured");
    setSelectedCategory("");
    setSelectedSubcategory("");
    setPriceFrom("");
    setPriceTo("");
    setDebouncedPriceFrom("");
    setDebouncedPriceTo("");
    setSelectedMaterial("");
    setSelectedBrand("");
    setInStockOnly(false);
    navigate("/product");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold text-gray-900">Our Products</h1>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === "grid" ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                <Grid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === "list" ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>

          {query && (
            <p className="text-gray-600 my-2 text-sm">
              Showing results for <span className="font-semibold text-gray-900">&ldquo;{query}&rdquo;</span>
            </p>
          )}

          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 text-sm"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
            </button>

            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="appearance-none pl-4 pr-10 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                {query && <option value="relevance">Relevance</option>}
                <option value="featured">Featured</option>
                <option value="popular">Most Popular</option>
                <option value="top_rated">Top Rated</option>
                <option value="low_to_high">Price: Low to High</option>
                <option value="high_to_low">Price: High to Low</option>
                <option value="newest">Newest First</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setSelectedSubcategory("");
                }}
                className="appearance-none pl-4 pr-10 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer ml-1">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="rounded border-gray-300"
              />
              <span>In Stock Only</span>
            </label>
          </div>

          {(selectedSubcategory || selectedMaterial || selectedBrand || inStockOnly) && (
            <div className="flex flex-wrap gap-2 mt-4">
              {selectedSubcategory && (
                <span className="inline-flex items-center px-3 py-1 bg-gray-200 text-gray-800 rounded-full text-xs font-medium">
                  {subcategories.find((s) => s.slug === selectedSubcategory)?.name || selectedSubcategory}
                  <X className="w-3.5 h-3.5 ml-1.5 cursor-pointer" onClick={() => setSelectedSubcategory("")} />
                </span>
              )}
              {selectedMaterial && (
                <span className="inline-flex items-center px-3 py-1 bg-gray-200 text-gray-800 rounded-full text-xs font-medium">
                  {selectedMaterial}
                  <X className="w-3.5 h-3.5 ml-1.5 cursor-pointer" onClick={() => setSelectedMaterial("")} />
                </span>
              )}
              {selectedBrand && (
                <span className="inline-flex items-center px-3 py-1 bg-gray-200 text-gray-800 rounded-full text-xs font-medium">
                  {selectedBrand}
                  <X className="w-3.5 h-3.5 ml-1.5 cursor-pointer" onClick={() => setSelectedBrand("")} />
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {showFilters && (
            <aside className="lg:w-64 flex-shrink-0">
              <div className="bg-white rounded-lg shadow-sm p-6 sticky top-28 space-y-6">
                {subcategories.length > 0 && (
                  <div>
                    <h3 className="text-base font-semibold text-gray-900 mb-3">Collections</h3>
                    <div className="space-y-1.5">
                      {subcategories.map((sc) => (
                        <button
                          key={sc.slug}
                          className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                            selectedSubcategory === sc.slug ? "bg-gray-900 text-white" : "hover:bg-gray-100 text-gray-700"
                          }`}
                          onClick={() => setSelectedSubcategory(sc.slug)}
                        >
                          {sc.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="text-base font-semibold text-gray-900 mb-3">Material</h3>
                  <div className="space-y-2">
                    {facets.materials.map((material) => (
                      <label key={material} className="flex items-center space-x-2 cursor-pointer text-sm">
                        <input
                          type="radio"
                          name="material"
                          value={material}
                          checked={selectedMaterial === material}
                          onChange={() => setSelectedMaterial(material)}
                          className="w-4 h-4 text-gray-900 border-gray-300"
                        />
                        <span className="text-gray-700">{material}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {facets.brands.length > 0 && (
                  <div>
                    <h3 className="text-base font-semibold text-gray-900 mb-3">Brand</h3>
                    <div className="space-y-2">
                      {facets.brands.map((brand) => (
                        <label key={brand} className="flex items-center space-x-2 cursor-pointer text-sm">
                          <input
                            type="radio"
                            name="brand"
                            value={brand}
                            checked={selectedBrand === brand}
                            onChange={() => setSelectedBrand(brand)}
                            className="w-4 h-4 text-gray-900 border-gray-300"
                          />
                          <span className="text-gray-700">{brand}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="text-base font-semibold text-gray-900 mb-3">Price Range (₹)</h3>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      placeholder="Min"
                      value={priceFrom}
                      onChange={(e) => setPriceFrom(e.target.value)}
                      className="w-1/2 border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Max"
                      value={priceTo}
                      onChange={(e) => setPriceTo(e.target.value)}
                      className="w-1/2 border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <button
                  onClick={handleClearFilters}
                  className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-medium"
                >
                  Clear All Filters
                </button>
              </div>
            </aside>
          )}

          <main className="flex-1">
            {loading ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <SkeletonCard key={idx} />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-lg shadow-sm">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No products found</h3>
                {fetchError && <p className="text-red-600 text-sm mb-2">{fetchError}</p>}
                <p className="text-gray-600 text-sm mb-4">Try adjusting your filters or search query</p>
                <button
                  onClick={handleClearFilters}
                  className="px-5 py-2.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 text-sm font-medium"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className={viewMode === "grid" ? "grid sm:grid-cols-2 lg:grid-cols-3 gap-6" : "space-y-4"}>
                  {products.map((product) => (
                    <ProductItemCard key={product.slug || product.id} product={product} viewMode={viewMode} />
                  ))}
                </div>
                {loadingMore && (
                  <div className="py-8 text-center">
                    <div className="animate-spin h-8 w-8 border-4 border-gray-900 border-t-transparent rounded-full mx-auto" />
                    <p className="text-gray-600 text-sm mt-2">Loading more products...</p>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

const ProductItemCard = ({ product, viewMode }) => {
  const navigate = useNavigate();
  const { isProductInCart, addToCart } = useCart();
  const [adding, setAdding] = useState(false);

  const firstVariant = product?.variants?.[0] || {};
  const inStock = Number(firstVariant.stock_quantity || 0) > 0;

  const handleAddToCart = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    setAdding(true);
    try {
      await addToCart(product.slug, firstVariant.id, 1);
      toast.success("Item added to cart!");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to add item to cart"));
    } finally {
      setAdding(false);
    }
  };

  if (viewMode === "list") {
    return (
      <div className="bg-white rounded-lg shadow-sm hover:shadow-lg transition-all duration-300 p-4 sm:p-6 flex gap-6">
        <Link to={`/product/${product.slug}`} className="w-32 h-32 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
          <img
            src={firstVariant.product_images?.[0] || "/img.png"}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </Link>

        <div className="flex-1 flex flex-col justify-between">
          <div>
            <div className="mb-2">
              {product.is_new && (
                <span className="inline-block px-2 py-0.5 bg-black text-white text-xs rounded-full mr-2">NEW</span>
              )}
              {firstVariant.discount_percentage > 0 && (
                <span className="inline-block px-2 py-0.5 bg-red-100 text-red-600 text-xs rounded-full font-semibold">
                  {firstVariant.discount_percentage}% OFF
                </span>
              )}
              <Link to={`/product/${product.slug}`}>
                <h3 className="text-xl font-semibold text-gray-900 mt-1 hover:underline">{product.name}</h3>
              </Link>
              <p className="text-sm text-gray-600">
                {product.pieces_count} Pieces • {product.material}
              </p>
            </div>

            <div className="flex items-center space-x-2 mb-3">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < Math.floor(product.average_rating || 0) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm text-gray-600">
                {product.average_rating || 0} ({product.review_count || 0} reviews)
              </span>
            </div>
          </div>

          <div className="mt-auto">
            <div className="flex items-center space-x-2 mb-3">
              <span className="text-2xl font-bold text-gray-900">₹{firstVariant.price}</span>
              {firstVariant.original_price > firstVariant.price && (
                <span className="text-lg text-gray-400 line-through">₹{firstVariant.original_price}</span>
              )}
            </div>
            {isProductInCart(product.id) ? (
              <button
                onClick={() => navigate("/cart")}
                className="w-full py-2 rounded-lg font-medium flex items-center justify-center space-x-2 bg-yellow-500 text-white hover:bg-yellow-600"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Go to Cart</span>
              </button>
            ) : (
              <button
                onClick={handleAddToCart}
                disabled={!inStock || adding}
                className={`w-full py-2 rounded-lg font-medium flex items-center justify-center space-x-2 ${
                  inStock ? "bg-gray-900 text-white hover:bg-gray-800" : "bg-gray-200 text-red-600 cursor-not-allowed"
                }`}
              >
                <ShoppingCart className="w-4 h-4" />
                <span>{adding ? "Adding..." : inStock ? "Add to Cart" : "Out of Stock"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group flex flex-col">
      <div className="relative">
        <Link to={`/product/${product.slug}`} className="block aspect-square bg-gray-100 overflow-hidden">
          <img
            src={firstVariant.product_images?.[0] || "/img.png"}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>

        {product.is_new && (
          <span className="absolute top-3 left-3 px-2.5 py-1 bg-black text-white text-xs font-semibold rounded-full">
            NEW
          </span>
        )}
        {firstVariant.discount_percentage > 0 && (
          <span className="absolute bottom-3 left-3 px-2.5 py-1 bg-red-500 text-white text-xs font-semibold rounded-full">
            {firstVariant.discount_percentage}% OFF
          </span>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        <Link to={`/product/${product.slug}`}>
          <h3 className="text-lg font-semibold text-gray-900 mb-1 line-clamp-2 hover:underline">{product.name}</h3>
        </Link>
        <p className="text-sm text-gray-600 mb-3">
          {product.pieces_count} Pieces • {product.material}
        </p>

        <div className="flex items-center space-x-1 mb-3">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              className={`w-4 h-4 ${
                i < Math.floor(product.average_rating || 0) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
              }`}
            />
          ))}
          <span className="text-xs text-gray-600 ml-1">
            {product.average_rating || 0} ({product.review_count || 0})
          </span>
        </div>

        <div className="flex items-center space-x-2 mb-4 mt-auto">
          <span className="text-xl font-bold text-gray-900">₹{firstVariant.price}</span>
          {firstVariant.original_price > firstVariant.price && (
            <span className="text-sm text-gray-400 line-through">₹{firstVariant.original_price}</span>
          )}
        </div>

        {isProductInCart(product.id) ? (
          <button
            onClick={() => navigate("/cart")}
            className="w-full py-2.5 rounded-lg font-medium flex items-center justify-center space-x-2 bg-yellow-500 text-white hover:bg-yellow-600"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Go to Cart</span>
          </button>
        ) : (
          <button
            onClick={handleAddToCart}
            disabled={!inStock || adding}
            className={`w-full py-2.5 rounded-lg font-medium flex items-center justify-center space-x-2 ${
              inStock ? "bg-gray-900 text-white hover:bg-gray-800" : "bg-gray-200 text-red-600 cursor-not-allowed"
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>{adding ? "Adding..." : inStock ? "Add to Cart" : "Out of Stock"}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default ProductsPage;
