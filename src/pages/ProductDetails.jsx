import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Check, Minus, Package, Plus, RefreshCw, Share2, Shield, ShoppingCart, Star, Truck } from "lucide-react";
import { toast } from "react-hot-toast";
import { useCart } from "../context/CartContext";
import { UserContext } from "../context/UserContext";
import api, { unwrap } from "../components/Api";
import { extractApiError, extractErrorCode } from "../utils/validation";
import PincodeChecker from "../components/PincodeChecker";
import RecentlyViewedSection from "../components/RecentlyViewedSection";
import { ProductRecommendations, RecommendationRow } from "../components/RecommendationsSection";
import ProductGallery from "../components/product/ProductGallery";
import VariantPicker from "../components/product/VariantPicker";
import ProductInfoTabs from "../components/product/ProductInfoTabs";
import Seo, { absoluteUrl } from "../components/common/Seo";
import PageLoader from "../components/common/PageLoader";
import { getGuestToken, setGuestToken } from "../utils/guestSession";
import { trackCommerceEvent } from "../utils/analytics";
import { categoryPath, formatINR, usePublicConfig } from "../lib/catalog";

const firstAvailable = (variants = []) => variants.find((v) => Number(v.available_quantity) > 0) || variants[0] || null;

const ProductDetailsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { slug } = useParams();
  const { user } = useContext(UserContext);
  const { isProductInCart, addToCart } = useCart();
  const config = usePublicConfig();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [similar, setSimilar] = useState([]);

  useEffect(() => {
    let alive = true;
    // Reset everything when moving between products so the old product never flashes.
    setLoading(true);
    setNotFound(false);
    setProduct(null);
    setSelectedVariant(null);
    setQuantity(1);
    setSimilar([]);

    api
      .get(`products/${slug}`)
      .then((res) => {
        if (!alive) return;
        const loaded = unwrap(res);
        setProduct(loaded);
        setSelectedVariant(firstAvailable(loaded?.variants));
        api
          .post("recently_viewed", { product_slug: loaded.slug, guest_token: getGuestToken() })
          .then((r) => r.data?.meta?.guest_token && setGuestToken(r.data.meta.guest_token))
          .catch(() => {});
        api
          .get("products/similar_product", { params: { product_slug: loaded.slug } })
          .then((r) => alive && setSimilar(unwrap(r) || []))
          .catch(() => {});
        const v = firstAvailable(loaded?.variants);
        trackCommerceEvent("view_item", {
          currency: "INR",
          value: Number(v?.price || 0),
          items: [{ item_id: v?.sku || loaded.sku, item_name: loaded.name }],
        });
      })
      .catch((err) => {
        if (!alive) return;
        // A renamed product: follow it to its new address.
        if (err.response?.status === 301 && extractErrorCode(err) === "moved") {
          const newSlug = err.response.data.errors[0].field;
          navigate(`/product/${newSlug}`, { replace: true });
          return;
        }
        setNotFound(true);
        if (err.response?.status !== 404) toast.error(extractApiError(err, "Failed to load product"));
      })
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, [slug, navigate]);

  const jsonLd = useMemo(() => {
    if (!product) return null;
    const url = absoluteUrl(`/product/${product.slug}`);
    const offers = (product.variants || []).map((v) => ({
      "@type": "Offer",
      sku: v.sku,
      priceCurrency: "INR",
      price: Number(v.price).toFixed(2),
      availability: Number(v.available_quantity) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url,
      itemCondition: "https://schema.org/NewCondition",
    }));
    const data = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      sku: product.sku,
      description: product.description,
      brand: { "@type": "Brand", name: product.brand || "Ceramicry" },
      material: product.material,
      image: (product.variants || []).flatMap((v) => v.product_images || []).slice(0, 6),
      offers:
        offers.length === 1
          ? offers[0]
          : {
              "@type": "AggregateOffer",
              priceCurrency: "INR",
              lowPrice: Math.min(...offers.map((o) => Number(o.price))),
              highPrice: Math.max(...offers.map((o) => Number(o.price))),
              offerCount: offers.length,
              offers,
            },
    };
    if (product.review_count > 0) {
      data.aggregateRating = {
        "@type": "AggregateRating",
        ratingValue: product.average_rating,
        reviewCount: product.review_count,
      };
    }
    const crumbs = [
      { name: "Home", item: absoluteUrl("/") },
      product.category && { name: product.category.name, item: absoluteUrl(categoryPath(product.category.slug)) },
      product.subcategory &&
        product.category && {
          name: product.subcategory.name,
          item: absoluteUrl(categoryPath(product.category.slug, product.subcategory.slug)),
        },
      { name: product.name, item: url },
    ].filter(Boolean);
    return [
      data,
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
      },
    ];
  }, [product]);

  if (loading) return <PageLoader />;

  if (notFound || !product) {
    return (
      <div className="w-full py-20 text-center text-gray-600">
        <Seo title="Product not found" noindex />
        <p className="mb-4">This product is no longer available.</p>
        <Link to="/product" className="font-medium text-gray-900 underline">
          Browse all products
        </Link>
      </div>
    );
  }

  const variant = selectedVariant || product.variants?.[0] || {};
  const price = Number(variant.price || 0);
  const originalPrice = Number(variant.original_price || 0);
  const available = Number(variant.available_quantity ?? variant.stock_quantity ?? 0);
  const inStock = available > 0;
  const hasDiscount = originalPrice > price;
  const inCart = isProductInCart(product.id);
  const threshold = config?.free_shipping_threshold ?? 10000;

  const requireLogin = () => {
    if (user) return false;
    navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
    return true;
  };

  const add = async ({ goToCheckout = false } = {}) => {
    if (requireLogin()) return;
    if (!variant?.id || !inStock) {
      toast.error("Please select an in-stock option");
      return;
    }
    setAdding(true);
    try {
      if (!inCart || goToCheckout) {
        await addToCart(product.slug, variant.id, quantity);
        trackCommerceEvent("add_to_cart", {
          currency: "INR",
          value: price * quantity,
          items: [{ item_id: variant.sku, item_name: product.name, price, quantity }],
        });
      }
      if (goToCheckout) navigate("/checkout");
      else toast.success(`${product.name} added to cart`);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to add item to cart"));
    } finally {
      setAdding(false);
    }
  };

  const share = async () => {
    const shareUrl = absoluteUrl(`/product/${product.slug}`);
    try {
      if (navigator.share) await navigator.share({ title: product.name, url: shareUrl });
      else {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Product link copied");
      }
    } catch {
      /* user cancelled sharing */
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Seo
        title={product.name}
        description={(product.description || `${product.name} by Ceramicry`).slice(0, 160)}
        path={`/product/${product.slug}`}
        image={variant.product_images?.[0]}
        type="product"
        jsonLd={jsonLd}
      />
      <div className="border-b border-gray-200 bg-white">
        <nav aria-label="Breadcrumb" className="mx-auto max-w-7xl px-4 py-4">
          <ol className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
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
            {product.category && (
              <>
                <li aria-hidden="true">/</li>
                <li>
                  <Link to={categoryPath(product.category.slug)} className="hover:text-gray-900">
                    {product.category.name}
                  </Link>
                </li>
              </>
            )}
            {product.subcategory && product.category && (
              <>
                <li aria-hidden="true">/</li>
                <li>
                  <Link
                    to={categoryPath(product.category.slug, product.subcategory.slug)}
                    className="hover:text-gray-900"
                  >
                    {product.subcategory.name}
                  </Link>
                </li>
              </>
            )}
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-gray-900">
              {product.name}
            </li>
          </ol>
        </nav>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-12 grid gap-12 lg:grid-cols-2">
          <ProductGallery
            images={variant.product_images || []}
            thumbnails={variant.product_image_thumbnails || []}
            name={product.name}
            discount={hasDiscount ? variant.discount_percentage : 0}
          />

          <div>
            <div className="mb-4">
              <h1 className="mb-2 text-3xl font-bold text-gray-900 lg:text-4xl">{product.name}</h1>
              {product.brand && <p className="text-gray-600">by {product.brand}</p>}
            </div>

            <div className="mb-6 flex items-center space-x-4 border-b border-gray-200 pb-6">
              <span
                className="flex items-center"
                aria-label={`Rated ${Number(product.average_rating).toFixed(1)} out of 5`}
              >
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star
                    key={i}
                    aria-hidden="true"
                    className={`h-5 w-5 ${i <= Math.round(product.average_rating) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`}
                  />
                ))}
              </span>
              <span className="text-lg font-semibold">{Number(product.average_rating || 0).toFixed(1)}</span>
              <span className="text-gray-600">({product.review_count} reviews)</span>
            </div>

            <div className="mb-6">
              <div className="mb-2 flex items-center space-x-3">
                <span className="text-4xl font-bold text-gray-900">{formatINR(price)}</span>
                {hasDiscount && <span className="text-2xl text-gray-400 line-through">{formatINR(originalPrice)}</span>}
              </div>
              {hasDiscount && (
                <p className="font-medium text-green-700">
                  You save {formatINR(originalPrice - price)} ({variant.discount_percentage}% off)
                </p>
              )}
              <p className="mt-1 text-sm text-gray-500">
                {product.tax_inclusive ? "Inclusive of all taxes" : `+ ${product.tax_rate}% GST at checkout`}
              </p>
            </div>

            <div className="mb-6" aria-live="polite">
              {inStock ? (
                <p className="flex items-center space-x-2 text-green-700">
                  <Check className="h-5 w-5" aria-hidden="true" />
                  <span className="font-medium">{available <= 5 ? `Only ${available} left in stock` : "In stock"}</span>
                </p>
              ) : (
                <p className="font-medium text-red-600">Out of stock</p>
              )}
            </div>

            <dl className="mb-6 grid grid-cols-2 gap-4 border-b border-gray-200 pb-6">
              <div>
                <dt className="text-sm text-gray-600">Material</dt>
                <dd className="font-semibold text-gray-900">{product.material}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">Pieces</dt>
                <dd className="font-semibold text-gray-900">{product.pieces_count}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">SKU</dt>
                <dd className="font-semibold text-gray-900">{variant.sku || product.sku}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-600">Category</dt>
                <dd className="font-semibold text-gray-900">{product.subcategory?.name}</dd>
              </div>
            </dl>

            <VariantPicker
              variants={product.variants}
              selectedId={variant.id}
              onSelect={(v) => {
                setSelectedVariant(v);
                setQuantity(1);
              }}
            />

            <div className="mb-6">
              <span id="qty-label" className="mb-3 block font-semibold text-gray-900">
                Quantity
              </span>
              <div className="flex items-center space-x-4">
                <div
                  className="flex items-center rounded-lg border border-gray-300"
                  role="group"
                  aria-labelledby="qty-label"
                >
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                    className="p-3 transition-colors hover:bg-gray-100 disabled:opacity-40"
                  >
                    <Minus className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <span className="px-6 text-lg font-semibold" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(available || 1, q + 1))}
                    disabled={quantity >= (available || 1)}
                    aria-label="Increase quantity"
                    className="p-3 transition-colors hover:bg-gray-100 disabled:opacity-40"
                  >
                    <Plus className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
                <span className="text-gray-600">
                  Total: <span className="font-bold text-gray-900">{formatINR(price * quantity)}</span>
                </span>
              </div>
            </div>

            <div className="mb-4 flex gap-4">
              {inCart ? (
                <button
                  type="button"
                  onClick={() => navigate("/cart")}
                  className="flex flex-1 items-center justify-center space-x-2 rounded-lg bg-amber-500 py-4 font-semibold text-white transition-colors hover:bg-amber-600"
                >
                  <ShoppingCart className="h-5 w-5" aria-hidden="true" />
                  <span>Go to Cart</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => add()}
                  disabled={!inStock || adding}
                  className="flex flex-1 items-center justify-center space-x-2 rounded-lg bg-gray-900 py-4 font-semibold text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingCart className="h-5 w-5" aria-hidden="true" />
                  <span>{adding ? "Adding..." : inStock ? "Add to Cart" : "Out of Stock"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={share}
                aria-label="Share this product"
                className="rounded-lg border-2 border-gray-300 p-4 transition-colors hover:border-gray-400"
              >
                <Share2 className="h-6 w-6 text-gray-600" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => add({ goToCheckout: true })}
              disabled={!inStock || adding}
              className="mb-6 w-full rounded-lg bg-gray-100 py-4 font-semibold text-gray-900 transition-colors hover:bg-gray-200 disabled:opacity-50"
            >
              {adding ? "Processing..." : "Buy Now"}
            </button>

            <ul className="grid grid-cols-2 gap-4 border-t border-gray-200 pt-6">
              <li className="flex items-start space-x-3">
                <Truck className="h-6 w-6 flex-shrink-0 text-gray-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-gray-900">Free Delivery</p>
                  <p className="text-sm text-gray-600">On orders of {formatINR(threshold)}+</p>
                </div>
              </li>
              <li className="flex items-start space-x-3">
                <Shield className="h-6 w-6 flex-shrink-0 text-gray-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-gray-900">Secure Payment</p>
                  <p className="text-sm text-gray-600">UPI, cards, netbanking or COD</p>
                </div>
              </li>
              <li className="flex items-start space-x-3">
                <RefreshCw className="h-6 w-6 flex-shrink-0 text-gray-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-gray-900">Easy Returns</p>
                  <p className="text-sm text-gray-600">7-day return policy</p>
                </div>
              </li>
              <li className="flex items-start space-x-3">
                <Package className="h-6 w-6 flex-shrink-0 text-gray-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-gray-900">GST Invoice</p>
                  <p className="text-sm text-gray-600">Add your GSTIN at checkout</p>
                </div>
              </li>
            </ul>

            <div className="mt-6">
              <PincodeChecker productSlug={product.slug} />
            </div>
          </div>
        </div>

        <ProductInfoTabs product={product} />

        {similar.length > 0 && (
          <div className="-mx-4">
            <RecommendationRow title="You May Also Like" products={similar} />
          </div>
        )}
      </div>

      <ProductRecommendations
        productSlug={product.slug}
        type="frequently_bought_together"
        title="Frequently Bought Together"
        limit={4}
      />
      <ProductRecommendations
        productSlug={product.slug}
        type="customers_also_viewed"
        title="Customers Also Viewed"
        limit={4}
      />
      <RecentlyViewedSection title="Your Recently Viewed Items" excludeSlug={product.slug} />
    </div>
  );
};

export default ProductDetailsPage;
