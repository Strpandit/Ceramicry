import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Download } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../components/Api";
import { extractApiError } from "../utils/validation";

import Seo from "../components/common/Seo";
const ReturnsPage = () => {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("returns")
      .then((res) => setReturns(Array.isArray(res.data?.data) ? res.data.data : []))
      .catch((err) => toast.error(extractApiError(err, "Failed to load return requests")))
      .finally(() => setLoading(false));
  }, []);

  const downloadCreditNote = async (returnNumber) => {
    try {
      const res = await api.get(`returns/${returnNumber}/credit_note`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `credit-note-${returnNumber}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractApiError(err, "Credit note not available yet"));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <Seo title="My returns" noindex />
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 bg-[#A9512A] text-white rounded-xl flex items-center justify-center">
            <RefreshCw className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Returns &amp; Refunds</h1>
            <p className="text-sm text-gray-600">Track return approvals, quality inspection, and refund credit notes</p>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-gray-500">Loading return requests...</div>
        ) : returns.length === 0 ? (
          <div className="bg-white rounded-2xl border p-12 text-center">
            <p className="text-gray-600 mb-4">You have no return requests.</p>
            <Link to="/user-profile" className="px-5 py-2.5 bg-[#A9512A] text-white rounded-lg text-sm font-medium">
              View My Orders
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {returns.map((r) => (
              <div key={r.return_number} className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
                <div className="flex items-start justify-between flex-wrap gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-gray-900">{r.return_number}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#A9512A] text-white capitalize">
                        {r.status.replaceAll("_", " ")}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs bg-amber-100 text-amber-800 capitalize">
                        Inspection: {r.inspection_status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">
                      Order:{" "}
                      <Link to={`/orders/${r.order_number}`} className="text-[#A9512A] underline font-medium">
                        #{r.order_number}
                      </Link>{" "}
                      • Reason: {r.reason}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">Refund Amount</p>
                    <p className="text-lg font-bold text-gray-900">
                      ₹{Number(r.refund_amount || 0).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                {r.items?.length > 0 && (
                  <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                    {r.items.map((item) => (
                      <div key={item.id} className="flex justify-between">
                        <span>
                          {item.product_name} × {item.quantity} ({item.condition})
                        </span>
                        <span className="capitalize text-gray-600">{item.disposition}</span>
                      </div>
                    ))}
                  </div>
                )}

                {r.credit_note && (
                  <div className="flex items-center justify-between pt-2 border-t text-sm">
                    <span className="text-green-700 font-medium">
                      Credit Note {r.credit_note.credit_note_number} issued
                    </span>
                    <button
                      onClick={() => downloadCreditNote(r.return_number)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#A9512A] text-white rounded-lg text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Credit Note PDF</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReturnsPage;
