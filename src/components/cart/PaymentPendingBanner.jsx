import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import api, { unwrap } from "../Api";
import { formatINR } from "../../lib/catalog";

// Shown when an online payment was started but not completed. The items stay in the cart,
// so the customer can either finish paying for that order or check out again.
export default function PaymentPendingBanner() {
  const [order, setOrder] = useState(null);

  useEffect(() => {
    let alive = true;
    api
      .get("orders", { params: { awaiting_payment: 1, per_page: 1 } })
      .then((res) => {
        const pending = (unwrap(res) || []).find((o) => o.can_retry_payment);
        const recent = pending && Date.now() - new Date(pending.created_at).getTime() < 12 * 60 * 60 * 1000;
        if (alive) setOrder(recent ? pending : null);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!order) return null;

  return (
    <div
      role="status"
      className="mb-6 flex flex-col gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" aria-hidden="true" />
        <div>
          <p className="font-semibold text-amber-900">Your payment was not completed</p>
          <p className="text-sm text-amber-800">
            Order {order.order_number} ({formatINR(order.total_amount)}) is awaiting payment. Your items are still in
            your cart. Please complete the payment to confirm your order.
          </p>
        </div>
      </div>
      <Link
        to={`/orders/${order.order_number}`}
        className="shrink-0 rounded-lg bg-amber-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-amber-700"
      >
        Complete payment
      </Link>
    </div>
  );
}
