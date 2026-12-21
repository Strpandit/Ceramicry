import { useState } from "react";
import { Check } from "lucide-react";
import ProductReviews from "./ProductReviews";

const TABS = [
  { key: "description", label: "Description" },
  { key: "specifications", label: "Specifications" },
  { key: "reviews", label: "Reviews" },
];

export default function ProductInfoTabs({ product, onReviewAdded }) {
  const [active, setActive] = useState("description");
  const features = product.features || [];
  const included = product.whats_included || [];
  const specs = Object.entries(product.specifications || {});

  const onKeyDown = (e) => {
    const idx = TABS.findIndex((t) => t.key === active);
    if (e.key === "ArrowRight") setActive(TABS[(idx + 1) % TABS.length].key);
    if (e.key === "ArrowLeft") setActive(TABS[(idx - 1 + TABS.length) % TABS.length].key);
  };

  return (
    <div className="mb-12 rounded-2xl bg-white p-8 shadow-lg">
      <div
        className="mb-8 flex flex-wrap border-b border-gray-200"
        role="tablist"
        aria-label="Product information"
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={`tab-${tab.key}`}
            aria-selected={active === tab.key}
            aria-controls={`panel-${tab.key}`}
            tabIndex={active === tab.key ? 0 : -1}
            onClick={() => setActive(tab.key)}
            className={`relative px-6 py-3 font-semibold transition-colors ${
              active === tab.key ? "text-gray-900" : "text-gray-500 hover:text-gray-900"
            }`}
          >
            {tab.key === "reviews" ? `Reviews (${product.review_count || 0})` : tab.label}
            {active === tab.key && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#A9512A]" />}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`}>
        {active === "description" && (
          <div className="space-y-6">
            <div>
              <h2 className="mb-4 text-2xl font-bold text-gray-900">Product Description</h2>
              <p className="mb-6 whitespace-pre-line leading-relaxed text-gray-700">{product.description}</p>
            </div>
            {features.length > 0 && (
              <div>
                <h3 className="mb-4 text-xl font-bold text-gray-900">Key Features</h3>
                <ul className="grid gap-3 md:grid-cols-2">
                  {features.map((feature, index) => (
                    <li key={index} className="flex items-start space-x-3">
                      <Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600" aria-hidden="true" />
                      <span className="text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {included.length > 0 && (
              <div>
                <h3 className="mb-4 text-xl font-bold text-gray-900">What&apos;s Included</h3>
                <ul className="grid gap-3 rounded-lg bg-gray-50 p-6 md:grid-cols-2">
                  {included.map((item, index) => (
                    <li key={index} className="flex items-center space-x-2">
                      <span className="h-2 w-2 rounded-full bg-[#A9512A]" aria-hidden="true" />
                      <span className="text-gray-700">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {active === "specifications" && (
          <div>
            <h2 className="mb-6 text-2xl font-bold text-gray-900">Technical Specifications</h2>
            {specs.length === 0 ? (
              <p className="text-gray-600">Specifications will be added soon.</p>
            ) : (
              <dl className="space-y-4">
                {specs.map(([key, value]) => (
                  <div key={key} className="flex flex-col border-b border-gray-200 pb-4 sm:flex-row sm:items-start">
                    <dt className="mb-1 font-semibold text-gray-900 sm:mb-0 sm:w-1/3">{key}</dt>
                    <dd className="text-gray-700 sm:w-2/3">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}

        {active === "reviews" && <ProductReviews product={product} onReviewAdded={onReviewAdded} />}
      </div>
    </div>
  );
}
