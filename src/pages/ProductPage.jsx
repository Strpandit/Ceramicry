import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ChevronDown, Grid, List, SlidersHorizontal, X } from "lucide-react";
import api, { metaOf, unwrap } from "../components/Api";
import ProductCard from "../components/ProductCard";
import SkeletonCard from "../components/SkeletonCard";
import Seo, { absoluteUrl } from "../components/common/Seo";
import { extractApiError } from "../utils/validation";
import { cachedGet, categoryPath, useCategories } from "../lib/catalog";

const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "popular", label: "Most Popular" },
  { value: "top_rated", label: "Top Rated" },
  { value: "low_to_high", label: "Price: Low to High" },
  { value: "high_to_low", label: "Price: High to Low" },
  { value: "newest", label: "Newest First" },
];

const ProductsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { categorySlug = "", subcategorySlug = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const categories = useCategories();

  // Filters live in the URL so a filtered listing can be shared, bookmarked and indexed.
  const query = searchParams.get("search") || "";
  const sortBy = searchParams.get("sort_by") || (query ? "relevance" : "featured");
  const material = searchParams.get("material") || "";
  const brand = searchParams.get("brand") || "";
  const inStockOnly = searchParams.get("in_stock") === "true";
  const minPrice = searchParams.get("min_price") || "";
  const maxPrice = searchParams.get("max_price") || "";

  const [viewMode, setViewMode] = useState("grid");
  const [showFilters, setShowFilters] = useState(true);
  const [priceFrom, setPriceFrom] = useState(minPrice);
  const [priceTo, setPriceTo] = useState(maxPrice);
  const [facets, setFacets] = useState({ materials: [], brands: [] });
  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const abortRef = useRef(null);
  const sentinelRef = useRef(null);

  const category = categories.find((c) => c.slug === categorySlug);
  const subcategory = category?.subcategories?.find((s) => s.slug === subcategorySlug);

  const setParam = useCallback(
    (key, value) => {
      const next = new URLSearchParams(searchParams);
      if (value === "" || value === null || value === undefined || value === false) next.delete(key);
      else next.set(key, String(value));
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    cachedGet("products/facets")
      .then((data) => setFacets({ materials: data?.materials || [], brands: data?.brands || [] }))
      .catch(() => {});
  }, []);

  // Debounce the price inputs into the URL.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (priceFrom !== minPrice) setParam("min_price", priceFrom);
      if (priceTo !== maxPrice) setParam("max_price", priceTo);
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priceFrom, priceTo]);

  const filterKey = `${categorySlug}|${subcategorySlug}|${searchParams.toString()}`;

  const fetchProducts = useCallback(
    async (pageToLoad) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      pageToLoad === 1 ? setLoading(true) : setLoadingMore(true);
      setFetchError(null);

      const params = { page: pageToLoad, per_page: 12 };
      if (sortBy !== "relevance") params.sort_by = sortBy;
      if (query) params.search = query;
      if (categorySlug) params.category = categorySlug;
      if (subcategorySlug) params.subcategory = subcategorySlug;
      if (minPrice) params.min_price = minPrice;
      if (maxPrice) params.max_price = maxPrice;
      if (material) params.material = material;
      if (brand) params.brand = brand;
      if (inStockOnly) params.in_stock = true;

      try {
        const res = await api.get("products", { params, signal: controller.signal });
        const list = unwrap(res) || [];
        const pagination = metaOf(res).pagination;
        setProducts((prev) => (pageToLoad === 1 ? list : [...prev, ...list]));
        setTotalCount(pagination?.total_count ?? null);
        setHasMore(Boolean(pagination && pagination.current_page < pagination.total_pages));
      } catch (err) {
        if (err.name !== "CanceledError") setFetchError(extractApiError(err, "Unable to load products"));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filterKey]
  );

  useEffect(() => {
    setPage(1);
    fetchProducts(1);
    return () => abortRef.current?.abort();
  }, [fetchProducts]);

  useEffect(() => {
    if (page > 1) fetchProducts(page);
  }, [page, fetchProducts]);

  // Infinite scroll without a scroll listener on every pixel.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading && !loadingMore) setPage((p) => p + 1);
      },
      { rootMargin: "400px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore]);

  const clearFilters = () => {
    setPriceFrom("");
    setPriceTo("");
    navigate(query ? `/product?search=${encodeURIComponent(query)}` : "/product");
  };

  const heading = subcategory?.name || category?.name || (query ? `Results for "${query}"` : "All Products");
  const canonicalPath = categorySlug ? categoryPath(categorySlug, subcategorySlug) : "/product";

  const jsonLd = useMemo(() => {
    const crumbs = [
      { name: "Home", path: "/" },
      { name: "Products", path: "/product" },
    ];
    if (category) crumbs.push({ name: category.name, path: categoryPath(category.slug) });
    if (subcategory) crumbs.push({ name: subcategory.name, path: categoryPath(category.slug, subcategory.slug) });
    return [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: c.name,
          item: absoluteUrl(c.path),
        })),
      },
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        itemListElement: products
          .slice(0, 12)
          .map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/product/${p.slug}`) })),
      },
    ];
  }, [category, subcategory, products]);

  // Old links (/product?category=x&subcategory=y) move to the clean URL.
  const legacyCategory = !categorySlug && searchParams.get("category");
  if (legacyCategory) {
    const next = new URLSearchParams(searchParams);
    const sub = next.get("subcategory");
    next.delete("category");
    next.delete("subcategory");
    const rest = next.toString();
    return <Navigate to={`${categoryPath(legacyCategory, sub)}${rest ? `?${rest}` : ""}`} replace />;
  }

  const activeChips = [
    material && { key: "material", label: material },
    brand && { key: "brand", label: brand },
    inStockOnly && { key: "in_stock", label: "In stock" },
    (minPrice || maxPrice) && { key: "price", label: `₹${minPrice || 0} - ${maxPrice ? `₹${maxPrice}` : "any"}` },
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-gray-50">
      <Seo
        title={query ? `Search: ${query}` : heading}
        description={
          subcategory?.name || category?.name
            ? `Shop ${heading} from Ceramicry: handcrafted ceramic tableware with GST invoice and pan-India delivery.`
            : undefined
        }
        path={canonicalPath}
        noindex={Boolean(query) || activeChips.length > 0}
        jsonLd={jsonLd}
      />
      <div className="sticky top-0 z-30 border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <nav aria-label="Breadcrumb" className="mb-2 text-sm text-gray-500">
            <ol className="flex flex-wrap items-center gap-1">
              <li>
                <Link to="/" className="hover:text-gray-900">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link to="/product" className="hover:text-gray-900">
                  Products
                </Link>
              </li>
              {category && (
                <>
                  <li aria-hidden="true">/</li>
                  <li>
                    <Link to={categoryPath(category.slug)} className="hover:text-gray-900">
                      {category.name}
                    </Link>
                  </li>
                </>
              )}
              {subcategory && (
                <>
                  <li aria-hidden="true">/</li>
                  <li aria-current="page" className="text-gray-900">
                    {subcategory.name}
                  </li>
                </>
              )}
            </ol>
          </nav>

          <div className="mb-4 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{heading}</h1>
              {totalCount !== null && !loading && (
                <p className="mt-1 text-sm text-gray-600" aria-live="polite">
                  {totalCount} {totalCount === 1 ? "product" : "products"}
                </p>
              )}
            </div>
            <div className="flex items-center space-x-2" role="group" aria-label="Layout">
              <button
                type="button"
                aria-pressed={viewMode === "grid"}
                aria-label="Grid view"
                onClick={() => setViewMode("grid")}
                className={`rounded-lg p-2 transition-colors ${viewMode === "grid" ? "bg-[#A9512A] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
              >
                <Grid className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "list"}
                aria-label="List view"
                onClick={() => setViewMode("list")}
                className={`rounded-lg p-2 transition-colors ${viewMode === "list" ? "bg-[#A9512A] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
              >
                <List className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              aria-expanded={showFilters}
              aria-controls="product-filters"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center space-x-2 rounded-lg bg-[#A9512A] px-4 py-2 text-sm text-white hover:bg-[#8f4423]"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Filters</span>
            </button>

            <div className="relative">
              <label htmlFor="sort-by" className="sr-only">
                Sort products
              </label>
              <select
                id="sort-by"
                value={sortBy}
                onChange={(e) =>
                  setParam(
                    "sort_by",
                    e.target.value === "featured" || e.target.value === "relevance" ? "" : e.target.value
                  )
                }
                className="appearance-none rounded-lg border border-gray-300 bg-white py-2 pl-4 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#A9512A]"
              >
                {query && <option value="relevance">Relevance</option>}
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
            </div>

            <div className="relative">
              <label htmlFor="category-select" className="sr-only">
                Category
              </label>
              <select
                id="category-select"
                value={categorySlug}
                onChange={(e) => navigate(`${categoryPath(e.target.value)}${location.search}`)}
                className="appearance-none rounded-lg border border-gray-300 bg-white py-2 pl-4 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#A9512A]"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
            </div>

            <label className="ml-1 inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setParam("in_stock", e.target.checked ? "true" : "")}
                className="rounded border-gray-300"
              />
              <span>In Stock Only</span>
            </label>
          </div>

          {activeChips.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Active filters">
              {activeChips.map((chip) => (
                <li
                  key={chip.key}
                  className="inline-flex items-center rounded-full bg-gray-200 px-3 py-1 text-xs font-medium text-gray-800"
                >
                  {chip.label}
                  <button
                    type="button"
                    aria-label={`Remove filter ${chip.label}`}
                    className="ml-1.5 rounded-full hover:text-black"
                    onClick={() => {
                      if (chip.key === "price") {
                        setPriceFrom("");
                        setPriceTo("");
                        const next = new URLSearchParams(searchParams);
                        next.delete("min_price");
                        next.delete("max_price");
                        setSearchParams(next, { replace: true });
                      } else {
                        setParam(chip.key, "");
                      }
                    }}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-col gap-8 lg:flex-row">
          {showFilters && (
            <aside id="product-filters" className="flex-shrink-0 lg:w-64" aria-label="Filters">
              <div className="sticky top-28 space-y-6 rounded-lg bg-white p-6 shadow-sm">
                {category?.subcategories?.length > 0 && (
                  <div>
                    <h2 className="mb-3 text-base font-semibold text-gray-900">Collections</h2>
                    <div className="space-y-1.5">
                      {category.subcategories.map((sc) => (
                        <Link
                          key={sc.slug}
                          to={`${categoryPath(category.slug, sc.slug)}${location.search}`}
                          aria-current={subcategorySlug === sc.slug ? "page" : undefined}
                          className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                            subcategorySlug === sc.slug ? "bg-[#A9512A] text-white" : "text-gray-700 hover:bg-gray-100"
                          }`}
                        >
                          {sc.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {facets.materials.length > 0 && (
                  <fieldset>
                    <legend className="mb-3 text-base font-semibold text-gray-900">Material</legend>
                    <div className="space-y-2">
                      {facets.materials.map((m) => (
                        <label key={m} className="flex cursor-pointer items-center space-x-2 text-sm">
                          <input
                            type="radio"
                            name="material"
                            value={m}
                            checked={material === m}
                            onChange={() => setParam("material", m)}
                            className="h-4 w-4 border-gray-300 text-gray-900"
                          />
                          <span className="text-gray-700">{m}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}

                {facets.brands.length > 0 && (
                  <fieldset>
                    <legend className="mb-3 text-base font-semibold text-gray-900">Brand</legend>
                    <div className="space-y-2">
                      {facets.brands.map((b) => (
                        <label key={b} className="flex cursor-pointer items-center space-x-2 text-sm">
                          <input
                            type="radio"
                            name="brand"
                            value={b}
                            checked={brand === b}
                            onChange={() => setParam("brand", b)}
                            className="h-4 w-4 border-gray-300 text-gray-900"
                          />
                          <span className="text-gray-700">{b}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}

                <fieldset>
                  <legend className="mb-3 text-base font-semibold text-gray-900">Price Range (&#8377;)</legend>
                  <div className="flex gap-2">
                    <label className="sr-only" htmlFor="price-min">
                      Minimum price
                    </label>
                    <input
                      id="price-min"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      placeholder="Min"
                      value={priceFrom}
                      onChange={(e) => setPriceFrom(e.target.value)}
                      className="w-1/2 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                    <label className="sr-only" htmlFor="price-max">
                      Maximum price
                    </label>
                    <input
                      id="price-max"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      placeholder="Max"
                      value={priceTo}
                      onChange={(e) => setPriceTo(e.target.value)}
                      className="w-1/2 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                </fieldset>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="w-full rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
                >
                  Clear All Filters
                </button>
              </div>
            </aside>
          )}

          <section className="flex-1" aria-label="Products" aria-busy={loading}>
            {loading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }, (_, idx) => (
                  <SkeletonCard key={idx} />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-lg bg-white py-16 text-center shadow-sm">
                <h2 className="mb-2 text-xl font-semibold text-gray-900">No products found</h2>
                {fetchError && (
                  <p className="mb-2 text-sm text-red-600" role="alert">
                    {fetchError}
                  </p>
                )}
                <p className="mb-4 text-sm text-gray-600">Try adjusting your filters or search query</p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg bg-[#A9512A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#8f4423]"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div
                  className={
                    viewMode === "grid"
                      ? "grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
                      : "mx-auto grid max-w-xl grid-cols-1 gap-6"
                  }
                >
                  {products.map((product, idx) => (
                    <ProductCard key={product.slug} product={product} priority={idx < 3} />
                  ))}
                </div>
                <div ref={sentinelRef} aria-hidden="true" />
                {loadingMore && (
                  <div className="py-8 text-center" role="status">
                    <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-900 border-t-transparent" />
                    <p className="mt-2 text-sm text-gray-600">Loading more products...</p>
                  </div>
                )}
                {hasMore && !loadingMore && (
                  <div className="mt-8 text-center">
                    <button
                      type="button"
                      onClick={() => setPage((p) => p + 1)}
                      className="rounded-lg border border-gray-300 bg-white px-6 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
                    >
                      Load more products
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;
