import { useId, useState } from "react";
import { MapPin, Truck, CheckCircle2, AlertCircle } from "lucide-react";
import api, { unwrap } from "./Api";
import { extractApiError } from "../utils/validation";

const PincodeChecker = ({ productSlug = null, cod = true, weight = 0.5, initialPincode = "" }) => {
  const [pincode, setPincode] = useState(initialPincode);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const inputId = useId();

  const handleCheck = async (e) => {
    if (e) e.preventDefault();
    const clean = pincode.trim();
    if (!/^[0-9]{6}$/.test(clean)) {
      setError("Please enter a valid 6-digit Indian pincode");
      setResult(null);
      return;
    }

    setChecking(true);
    setError("");
    try {
      const res = await api.get("serviceability/check", {
        params: { pincode: clean, product_slug: productSlug || undefined, cod, weight },
      });
      setResult(unwrap(res) || null);
    } catch (err) {
      setResult(null);
      setError(extractApiError(err, "Unable to verify pincode delivery"));
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-6">
      <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-2">
        <MapPin className="w-4 h-4 text-gray-700" aria-hidden="true" />
        <label htmlFor={inputId}>Check Delivery &amp; Estimated Arrival</label>
      </div>
      <form onSubmit={handleCheck} className="flex gap-2">
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          value={pincode}
          onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
          placeholder="Enter 6-digit pincode (e.g. 110001)"
          className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#A9512A]"
        />
        <button
          type="submit"
          disabled={checking}
          className="px-4 py-2 bg-[#A9512A] text-white text-sm font-medium rounded-lg hover:bg-[#8f4423] disabled:opacity-50"
        >
          {checking ? "Checking..." : "Check"}
        </button>
      </form>

      {error && (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-red-600" role="alert">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="mt-3 text-xs space-y-1">
          {result.serviceable ? (
            <div className="text-green-700 bg-green-50 border border-green-200 rounded-lg p-2.5 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>{result.message}</span>
              </div>
              <div className="flex items-center gap-3 flex-wrap text-green-800">
                <span className="inline-flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5" />
                  {result.courier_name}
                </span>
                <span>•</span>
                <span>{result.cod_available ? "Cash on Delivery Available" : "Prepaid Only"}</span>
                {typeof result.applicable_shipping_fee === "number" && (
                  <>
                    <span>•</span>
                    <span>
                      Shipping ₹{result.applicable_shipping_fee}
                      {result.free_shipping_threshold
                        ? ` (Free above ₹${Number(result.free_shipping_threshold).toLocaleString("en-IN")})`
                        : ""}
                    </span>
                  </>
                )}
              </div>
              {!result.is_live_courier_quote && (
                <p className="text-[11px] text-green-700/80">
                  * Estimate based on configured dispatch &amp; transit rules (not guaranteed).
                </p>
              )}
            </div>
          ) : (
            <div className="text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{result.message || "Delivery unavailable to this pincode."}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PincodeChecker;
