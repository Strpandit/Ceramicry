import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LifeBuoy, Plus, MessageSquare, Clock, ChevronRight, X } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../components/Api";
import { extractApiError } from "../utils/validation";

import Seo from "../components/common/Seo";
const CATEGORIES = [
  { value: "order_issue", label: "Order Issue" },
  { value: "payment_issue", label: "Payment Issue" },
  { value: "delivery_issue", label: "Delivery Issue" },
  { value: "cancellation", label: "Cancellation" },
  { value: "return_refund", label: "Return / Refund" },
  { value: "product_issue", label: "Product Issue" },
  { value: "damaged_product", label: "Damaged Product" },
  { value: "account_issue", label: "Account Issue" },
  { value: "general_inquiry", label: "General Inquiry" },
];

const STATUS_BADGE = {
  open: "bg-[#F3EBDD] text-[#A9512A]",
  in_progress: "bg-amber-100 text-amber-800",
  waiting_for_customer: "bg-purple-100 text-purple-700",
  waiting_for_support: "bg-yellow-100 text-yellow-800",
  resolved: "bg-green-100 text-green-700",
  closed: "bg-gray-100 text-gray-700",
};

const SupportDashboard = () => {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    category: "order_issue",
    order_number: "",
    priority: "normal",
    subject: "",
    description: "",
  });
  const [files, setFiles] = useState([]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [tRes, oRes] = await Promise.all([api.get("support/tickets"), api.get("orders?per_page=20")]);
      setTickets(Array.isArray(tRes.data?.data) ? tRes.data.data : []);
      setOrders(Array.isArray(oRes.data?.data) ? oRes.data.data : []);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load support tickets"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (form.subject.trim().length < 3 || form.description.trim().length < 5) {
      toast.error("Please enter a valid subject and description");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("category", form.category);
      if (form.order_number) fd.append("order_number", form.order_number);
      fd.append("priority", form.priority);
      fd.append("subject", form.subject.trim());
      fd.append("description", form.description.trim());
      Array.from(files).forEach((file) => fd.append("attachments[]", file));

      const res = await api.post("support/tickets", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(res.data?.message || "Support ticket created");
      setShowCreate(false);
      setForm({ category: "order_issue", order_number: "", priority: "normal", subject: "", description: "" });
      setFiles([]);
      const created = res.data?.data;
      if (created?.ticket_number) {
        navigate(`/support/${created.ticket_number}`);
      } else {
        fetchData();
      }
    } catch (err) {
      toast.error(extractApiError(err, "Unable to create ticket"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <Seo title="Support" noindex />
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between flex-wrap gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#A9512A] text-white flex items-center justify-center">
              <LifeBuoy className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Help &amp; Support</h1>
              <p className="text-sm text-gray-600">
                Raise complaints, track resolutions, and chat with Ceramicry Support
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#A9512A] text-white rounded-xl font-semibold hover:bg-[#8f4423]"
          >
            <Plus className="w-4 h-4" />
            <span>Create Support Ticket</span>
          </button>
        </div>

        {loading ? (
          <div className="py-16 text-center text-gray-600">Loading support tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <h2 className="text-lg font-semibold text-gray-900 mb-1">No support tickets yet</h2>
            <p className="text-sm text-gray-600 mb-6">
              Need help with an order, delivery, or refund? Create a ticket and our team will assist you.
            </p>
            <button
              onClick={() => setShowCreate(true)}
              className="px-6 py-2.5 bg-[#A9512A] text-white rounded-xl text-sm font-semibold hover:bg-[#8f4423]"
            >
              Create Your First Ticket
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {tickets.map((t) => (
              <Link
                key={t.ticket_number}
                to={`/support/${t.ticket_number}`}
                className="block bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-mono text-xs font-bold text-gray-500">{t.ticket_number}</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_BADGE[t.status] || "bg-gray-100 text-gray-700"}`}
                      >
                        {t.status.replaceAll("_", " ")}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-700 capitalize">
                        {t.category.replaceAll("_", " ")}
                      </span>
                      {t.order_number && (
                        <span className="text-xs text-[#A9512A] font-medium">Order #{t.order_number}</span>
                      )}
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">{t.subject}</h3>
                    <p className="text-sm text-gray-600 line-clamp-1 mt-1">{t.description}</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(t.created_at).toLocaleDateString("en-IN")}
                    </span>
                    <ChevronRight className="w-5 h-5 text-gray-400" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowCreate(false)}
              className="absolute right-4 top-4 p-1.5 text-gray-500 hover:text-gray-800"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Create Support Ticket</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="supportdashboard-5" className="block text-sm font-medium text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    id="supportdashboard-5"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="supportdashboard-4" className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
                  <select
                    id="supportdashboard-4"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="supportdashboard-3" className="block text-sm font-medium text-gray-700 mb-1">
                  Related Order (Optional)
                </label>
                <select
                  id="supportdashboard-3"
                  value={form.order_number}
                  onChange={(e) => setForm({ ...form, order_number: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">None / General</option>
                  {orders.map((o) => (
                    <option key={o.order_number} value={o.order_number}>
                      #{o.order_number} — ₹{Number(o.total_amount).toLocaleString("en-IN")} ({o.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="supportdashboard-2" className="block text-sm font-medium text-gray-700 mb-1">
                  Subject
                </label>
                <input
                  id="supportdashboard-2"
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Brief summary of your issue"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="supportdashboard-1" className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  id="supportdashboard-1"
                  rows={4}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the issue in detail..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="supportdashboard-0" className="block text-sm font-medium text-gray-700 mb-1">
                  Attachments (Images or PDF, max 5MB each)
                </label>
                <input
                  id="supportdashboard-0"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setFiles(e.target.files)}
                  className="w-full text-sm text-gray-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 border rounded-lg text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#A9512A] text-white rounded-lg text-sm font-semibold hover:bg-[#8f4423] disabled:opacity-50"
                >
                  {submitting ? "Submitting..." : "Submit Ticket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupportDashboard;
