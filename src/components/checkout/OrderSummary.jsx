import { formatINR } from "../../lib/catalog";

// Totals always come from the server (POST /orders/order_review); nothing is calculated here.
export default function OrderSummary({ items = [], review, loading }) {
  return (
    <aside className="sticky top-24 rounded-lg bg-white p-6 shadow-sm" aria-label="Order summary" aria-busy={loading}>
      <h2 className="mb-4 text-lg font-semibold">Order Summary</h2>
      <ul className="mb-4 max-h-64 space-y-3 overflow-y-auto">
        {items.map((it) => (
          <li key={it.id} className="flex items-center gap-3">
            <img
              src={it.product?.image || "/placeholder.webp"}
              alt=""
              width="48"
              height="48"
              loading="lazy"
              className="h-12 w-12 rounded border object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{it.product?.name}</p>
              <p className="text-xs text-gray-600">Qty {it.qty}</p>
            </div>
            <span className="text-sm font-semibold">{formatINR(it.line_total)}</span>
          </li>
        ))}
      </ul>

      {review ? (
        <dl className="space-y-2 border-t pt-4 text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatINR(review.subtotal)}</dd>
          </div>
          {review.discount_amount > 0 && (
            <div className="flex justify-between text-green-700">
              <dt>Coupon{review.offer_code ? ` (${review.offer_code})` : ""}</dt>
              <dd>-{formatINR(review.discount_amount)}</dd>
            </div>
          )}
          {review.automatic_discount_amount > 0 && (
            <div className="flex justify-between text-green-700">
              <dt>Offer discount</dt>
              <dd>-{formatINR(review.automatic_discount_amount)}</dd>
            </div>
          )}
          {review.gst_type === "igst" ? (
            <div className="flex justify-between">
              <dt>IGST</dt>
              <dd>{formatINR(review.igst_amount)}</dd>
            </div>
          ) : (
            <>
              <div className="flex justify-between">
                <dt>CGST</dt>
                <dd>{formatINR(review.cgst_amount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>SGST</dt>
                <dd>{formatINR(review.sgst_amount)}</dd>
              </div>
            </>
          )}
          <div className="flex justify-between">
            <dt>Delivery</dt>
            <dd>{Number(review.shipping_amount) === 0 ? "FREE" : formatINR(review.shipping_amount)}</dd>
          </div>
          <div className="flex justify-between border-t pt-2 text-base font-bold">
            <dt>Total</dt>
            <dd>{formatINR(review.total_amount)}</dd>
          </div>
          {review.place_of_supply && <p className="text-xs text-gray-500">Place of supply: {review.place_of_supply}</p>}
        </dl>
      ) : (
        <p className="border-t pt-4 text-sm text-gray-600">
          {loading ? "Calculating your total..." : "Select a delivery address to see the final total."}
        </p>
      )}
    </aside>
  );
}
