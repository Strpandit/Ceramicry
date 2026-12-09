import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle, XCircle } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../components/Api";
import { extractApiError } from "../utils/validation";

export default function PaymentSuccess() {
  const navigate = useNavigate();
  const [orderNumber, setOrderNumber] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [status, setStatus] = useState("Verifying...");
  const [errorMsg, setErrorMsg] = useState("");
  const [searchParams] = useSearchParams();

  const checkoutToken = searchParams.get("checkoutToken") || searchParams.get("token");
  const orderId =
    searchParams.get("order_id") ||
    searchParams.get("orderNumber") ||
    searchParams.get("orderId");

  useEffect(() => {
    const verifyPayment = async () => {
      if (!checkoutToken || !orderId) {
        setErrorMsg("Payment verification details are missing.");
        setStatus("Failed");
        toast.error("Payment verification details are missing");
        return;
      }

      try {
        const res = await api.post("payments/cashfree_return", {
          order_id: orderId,
          token: checkoutToken,
        });

        if (res.data?.success) {
          localStorage.removeItem("appliedCoupon");
          toast.success("Payment verified and order confirmed!");
          const createdOrderNumber = res.data.order_number;
          setOrderNumber(createdOrderNumber);
          setAmountPaid(res.data.total_amount);
          setStatus("Paid");

          setTimeout(() => navigate(`/orders/${createdOrderNumber}`), 3500);
        } else {
          const msg = res.data?.message || "Payment verification failed";
          setErrorMsg(msg);
          setStatus("Failed");
          toast.error(msg);
        }
      } catch (error) {
        const msg = extractApiError(error, "Error verifying payment");
        setErrorMsg(msg);
        setStatus("Failed");
        toast.error(msg);
      }
    };

    verifyPayment();
  }, [checkoutToken, orderId, navigate]);

  const isPaid = status.toLowerCase() === "paid";

  return (
    <div className="px-4 py-16 text-center bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center min-h-screen">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center">
          <div
            className={`inline-flex items-center justify-center w-20 h-20 rounded-full mb-6 ${
              isPaid ? "bg-green-100" : status === "Failed" ? "bg-red-100" : "bg-blue-100"
            }`}
          >
            {status === "Failed" ? (
              <XCircle className="w-12 h-12 text-red-600" />
            ) : (
              <CheckCircle className={`w-12 h-12 ${isPaid ? "text-green-600" : "text-blue-600"}`} />
            )}
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {isPaid ? "Payment Successful!" : status === "Failed" ? "Verification Issue" : "Verifying Payment..."}
          </h1>

          <p className="text-gray-600 mb-8">
            {errorMsg || "Thank you for your purchase. Your order is being confirmed."}
          </p>

          <div className="bg-gray-50 rounded-lg p-6 mb-6 text-left">
            <div className="flex justify-between mb-3">
              <span className="text-gray-600">Order Number</span>
              <span className="font-semibold text-gray-900">{orderNumber || orderId || "-"}</span>
            </div>
            {amountPaid !== "" && (
              <div className="flex justify-between mb-3">
                <span className="text-gray-600">Amount Paid</span>
                <span className="font-semibold text-gray-900">₹{Number(amountPaid).toLocaleString("en-IN")}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-600">Status</span>
              <span className={`font-semibold ${isPaid ? "text-green-600" : status === "Failed" ? "text-red-600" : "text-blue-600"}`}>
                {status}
              </span>
            </div>
          </div>

          {orderNumber ? (
            <button
              onClick={() => navigate(`/orders/${orderNumber}`)}
              className="w-full py-3 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800"
            >
              View Order Details
            </button>
          ) : (
            <button
              onClick={() => navigate("/checkout")}
              className="w-full py-3 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800"
            >
              Return to Checkout
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
