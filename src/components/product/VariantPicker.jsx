import { formatINR } from "../../lib/catalog";

export default function VariantPicker({ variants = [], selectedId, onSelect }) {
  if (variants.length <= 1) return null;

  return (
    <fieldset className="mb-6">
      <legend className="mb-3 text-sm font-semibold text-gray-900">Select colour &amp; size</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {variants.map((variant) => {
          const soldOut = Number(variant.available_quantity ?? variant.stock_quantity ?? 0) <= 0;
          const label = [variant.color, variant.size].filter(Boolean).join(" / ") || variant.sku;
          return (
            <label
              key={variant.id}
              className={`relative flex cursor-pointer flex-col items-center rounded-lg border-2 p-2 transition-all focus-within:ring-2 focus-within:ring-gray-900 ${
                selectedId === variant.id ? "border-gray-900 bg-gray-50" : "border-gray-300 hover:border-gray-400"
              } ${soldOut ? "opacity-60" : ""}`}
            >
              <input
                type="radio"
                name="variant"
                value={variant.id}
                checked={selectedId === variant.id}
                onChange={() => onSelect(variant)}
                className="sr-only"
              />
              {variant.color && (
                <span
                  aria-hidden="true"
                  className="mb-2 h-8 w-8 rounded-full border-2 border-gray-300"
                  style={{ backgroundColor: variant.color }}
                />
              )}
              <span className="text-xs text-gray-700">{label}</span>
              <span className="mt-1 text-xs font-semibold text-gray-900">{formatINR(variant.price)}</span>
              {soldOut && <span className="mt-1 text-[11px] font-medium text-red-600">Sold out</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
