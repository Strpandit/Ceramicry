import { Truck } from "lucide-react";
import { formatINR } from "../../lib/catalog";

// "Add ₹2,300 more for free delivery" progress bar, driven by the server's pricing.
export default function FreeShippingBar({ subtotal = 0, threshold = 0 }) {
  if (!threshold) return null;
  const remaining = Math.max(0, threshold - subtotal);
  const pct = Math.min(100, Math.round((subtotal / threshold) * 100));

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <p className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-800" aria-live="polite">
        <Truck className="h-4 w-4 text-gray-600" aria-hidden="true" />
        {remaining > 0 ? (
          <span>
            Add <strong>{formatINR(remaining)}</strong> more to get <strong>FREE delivery</strong>
          </span>
        ) : (
          <span className="text-green-700">You have unlocked FREE delivery</span>
        )}
      </p>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-gray-200"
        role="progressbar"
        aria-label="Progress towards free delivery"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div
          className={`h-2 rounded-full transition-all ${remaining > 0 ? "bg-[#A9512A]" : "bg-green-600"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
