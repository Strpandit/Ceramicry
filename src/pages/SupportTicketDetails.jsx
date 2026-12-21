import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Send, Paperclip, RotateCcw } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../components/Api";
import { extractApiError } from "../utils/validation";

import Seo from "../components/common/Seo";
const SupportTicketDetails = () => {
  const { ticketNumber } = useParams();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [replyBody, setReplyBody] = useState("");
  const [sending, setSending] = useState(false);

  const fetchTicket = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get(`support/tickets/${ticketNumber}`);
      setTicket(res.data?.data || null);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to load support ticket"));
      setTicket(null);
    } finally {
      setLoading(false);
    }
  }, [ticketNumber]);

  useEffect(() => {
    fetchTicket();
  }, [fetchTicket]);

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyBody.trim()) return;
    setSending(true);
    try {
      const res = await api.post(`support/tickets/${ticketNumber}/reply`, { body: replyBody.trim() });
      setTicket(res.data?.data);
      setReplyBody("");
      toast.success("Reply sent");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to send reply"));
    } finally {
      setSending(false);
    }
  };

  const handleReopen = async () => {
    try {
      const res = await api.post(`support/tickets/${ticketNumber}/reopen`, { reason: "Issue still persists" });
      setTicket(res.data?.data);
      toast.success("Ticket reopened");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to reopen ticket"));
    }
  };

  if (loading) {
    return <div className="min-h-[60vh] flex items-center justify-center text-gray-600">Loading ticket...</div>;
  }

  if (!ticket) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-4">
        <p className="text-gray-600 mb-4">Support ticket not found</p>
        <Link to="/support" className="px-5 py-2 bg-[#A9512A] text-white rounded-lg text-sm">
          Back to Support
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <Seo title="Support ticket" noindex />
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Link to="/support" className="p-2 bg-white border rounded-lg hover:bg-gray-50">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <p className="font-mono text-xs text-gray-500">{ticket.ticket_number}</p>
              <h1 className="text-xl font-bold text-gray-900">{ticket.subject}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#A9512A] text-white capitalize">
              {ticket.status.replaceAll("_", " ")}
            </span>
            {ticket.can_reopen && (
              <button
                onClick={handleReopen}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 bg-white rounded-lg text-xs font-semibold hover:bg-gray-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reopen Ticket</span>
              </button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-3">
          <div className="flex flex-wrap gap-4 text-xs text-gray-600 border-b pb-3">
            <span>
              Category: <strong className="text-gray-900 capitalize">{ticket.category.replaceAll("_", " ")}</strong>
            </span>
            <span>
              Priority: <strong className="text-gray-900 capitalize">{ticket.priority}</strong>
            </span>
            {ticket.order_number && (
              <span>
                Order:{" "}
                <Link to={`/orders/${ticket.order_number}`} className="text-[#A9512A] underline font-semibold">
                  #{ticket.order_number}
                </Link>
              </span>
            )}
            <span>Created: {new Date(ticket.created_at).toLocaleString("en-IN")}</span>
          </div>
          <p className="text-gray-800 whitespace-pre-line">{ticket.description}</p>
          {ticket.attachments?.length > 0 && (
            <div className="pt-3 border-t flex flex-wrap gap-2">
              {ticket.attachments.map((att) => (
                <a
                  key={att.id}
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 rounded-lg text-xs text-gray-700 hover:bg-gray-200"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>{att.filename}</span>
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Conversation History</h2>
          {ticket.messages?.length === 0 ? (
            <p className="text-sm text-gray-500">No replies yet. Our support team will respond shortly.</p>
          ) : (
            <div className="space-y-3">
              {ticket.messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-4 rounded-xl border ${
                    m.sender_type === "support"
                      ? "bg-[#FAF6F0] border-[#E3C79B] ml-0 mr-8"
                      : "bg-gray-50 border-gray-200 ml-8 mr-0"
                  }`}
                >
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span className="font-semibold text-gray-900">{m.sender_name}</span>
                    <span>{new Date(m.created_at).toLocaleString("en-IN")}</span>
                  </div>
                  <p className="text-sm text-gray-800 whitespace-pre-line">{m.body}</p>
                </div>
              ))}
            </div>
          )}

          {ticket.status !== "closed" && (
            <form onSubmit={handleReply} className="pt-4 border-t flex gap-2">
              <input
                type="text"
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                placeholder="Write a reply..."
                className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#A9512A]"
              />
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#A9512A] text-white rounded-lg text-sm font-semibold hover:bg-[#8f4423] disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{sending ? "Sending..." : "Send"}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupportTicketDetails;
