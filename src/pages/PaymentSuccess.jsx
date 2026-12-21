import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle, Clock, XCircle } from "lucide-react";
import api, { unwrap } from "../components/Api";
import { useCart } from "../context/CartContext";
import { extractApiError } from "../utils/validation";
import { trackCommerceEvent } from "../utils/analytics";
import { formatINR } from "../lib/catalog";
import Seo from "../components/common/Seo";

// Landing page after the Cashfree modal/redirect. The server asks Cashfree for the real
// status, so the result shown here never depends on what the browser was told.
export default function PaymentSuccess() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { fetchCart } = useCart();
  const [state, setState] = useState({ status: "verifying", message: "", order: null });
  const tracked = useRef(false);

  const token = searchParams.get("token");
  const orderId = searchParams.get("order_id");

  useEffect(() => {
    if (!token || !orderId) {
      setState({ status: "failed", message: "Payment verification details are missing.", order: null });
      return;
    }
    let alive = true;
    api
      .post("payments/cashfree_return", { order_id: orderId, token })
      .then((res) => {
        if (!alive) return;
        const data = unwrap(res) || {};
        if (data.paid && data.status !== "refund_started") {
          setState({ status: "paid", message: res.data?.message, order: data });
          fetchCart();
          if (!tracked.current) {
            tracked.current = true;
            trackCommerceEvent(
              "purchase",
              {
                transaction_id: data.order_number,
                currency: "INR",
                value: Number(data.total_amount || 0),
                payment_type: "online_payment",
              },
              data.order_number
            );
          }
          setTimeout(() => navigate(`/orders/${data.order_number}`), 3500);
        } else if (data.paid) {
          setState({ status: "refund", message: res.data?.message, order: data });
        } else {
          setState({ status: "pending", message: res.data?.message, order: data });
        }
      })
      .catch((err) => {
        if (!alive) return;
        setState({
          status: "failed",
          message: extractApiError(err, "We could not confirm your payment."),
          order: { order_number: orderId },
        });
      });
    return () => {
      alive = false;
    };
  }, [token, orderId, navigate, fetchCart]);

  const { status, message, order } = state;
  const view = {
    verifying: { icon: Clock, tone: "text-[#A9512A] bg-[#F3EBDD]", title: "Confirming your payment..." },
    paid: { icon: CheckCircle, tone: "text-green-600 bg-green-100", title: "Payment successful" },
    pending: { icon: Clock, tone: "text-amber-600 bg-amber-100", title: "Payment is being processed" },
    refund: { icon: XCircle, tone: "text-amber-600 bg-amber-100", title: "Order could not be completed" },
    failed: { icon: XCircle, tone: "text-red-600 bg-red-100", title: "Payment not completed" },
  }[status];
  const Icon = view.icon;

  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-gray-50 px-4 py-16">
      <Seo title="Payment status" noindex />
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl" role="status" aria-live="polite">
        <div className={`mb-6 inline-flex h-20 w-20 items-center justify-center rounded-full ${view.tone}`}>
          <Icon className="h-12 w-12" aria-hidden="true" />
        </div>
        <h1 className="mb-2 text-3xl font-bold text-gray-900">{view.title}</h1>
        <p className="mb-8 text-gray-600">
          {status === "failed"
            ? "Your payment was not completed and you have not been charged. Your items are still in your cart, so you can try again whenever you are ready."
            : message || (status === "verifying" ? "Please wait, this takes a few seconds." : "")}
        </p>

        {order?.order_number && (
          <dl className="mb-6 rounded-lg bg-gray-50 p-6 text-left">
            <div className="mb-3 flex justify-between">
              <dt className="text-gray-600">Order number</dt>
              <dd className="font-semibold text-gray-900">{order.order_number}</dd>
            </div>
            {status === "paid" && order.total_amount != null && (
              <div className="flex justify-between">
                <dt className="text-gray-600">Amount paid</dt>
                <dd className="font-semibold text-gray-900">{formatINR(order.total_amount)}</dd>
              </div>
            )}
          </dl>
        )}

        {status === "paid" || status === "pending" || status === "refund" ? (
          <Link
            to={`/orders/${order?.order_number}`}
            className="block w-full rounded-lg bg-[#A9512A] py-3 font-medium text-white hover:bg-[#8f4423]"
          >
            View order details
          </Link>
        ) : status === "failed" ? (
          <div className="space-y-3">
            {order?.order_number && (
              <Link
                to={`/orders/${order.order_number}`}
                className="block w-full rounded-lg bg-[#A9512A] py-3 font-medium text-white hover:bg-[#8f4423]"
              >
                Retry payment
              </Link>
            )}
            <Link
              to="/cart"
              className="block w-full rounded-lg border border-gray-300 py-3 font-medium text-gray-800 hover:bg-gray-50"
            >
              Back to cart
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
