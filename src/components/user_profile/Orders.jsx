import { useEffect, useState } from "react";
import { ChevronRight, Package, Truck, CheckCircle, Clock, Eye, Download, XCircle, RotateCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import api, { unwrap, metaOf } from "../Api";
import { useCart } from "../../context/CartContext";
import { extractApiError } from "../../utils/validation";

const Orders = () => {
  const navigate = useNavigate();
  const { fetchCart } = useCart();
  const [orders, setOrders] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reordering, setReordering] = useState(null);
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const res = await api.get(`orders?page=${page}&per_page=${perPage}`);
        const list = unwrap(res) || [];
        setOrders(Array.isArray(list) ? list : []);
        setTotalCount(metaOf(res)?.pagination?.total_count ?? list.length);
      } catch (err) {
        toast.error(extractApiError(err, "Failed to load orders"));
        setOrders([]);
        setTotalCount(0);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [page]);

  const handleBuyAgain = async (orderNumber) => {
    setReordering(orderNumber);
    try {
      const res = await api.post(`orders/${orderNumber}/reorder`);
      const data = res.data?.data || {};
      await fetchCart();
      if (data.price_changes?.length > 0) {
        toast("Note: Some item prices or tax rates have updated since your last order.", { icon: "ℹ️" });
      }
      if (data.unavailable_items?.length > 0) {
        toast(`${data.unavailable_items.length} item(s) were unavailable and skipped.`, { icon: "⚠️" });
      }
      toast.success(res.data?.message || "Items added to cart at current prices");
      navigate("/cart");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to reorder items"));
    } finally {
      setReordering(null);
    }
  };

  const handleDownloadInvoice = async (order) => {
    try {
      const res = await api.get(`orders/${order.order_number}/invoice`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${order.order_number}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractApiError(err, "Invoice is not available yet"));
    }
  };

  const getStatusColor = (status) => {
    switch (String(status || "").toLowerCase()) {
      case "delivered":
        return "bg-green-100 text-green-800 border-green-200";
      case "confirmed":
      case "processing":
      case "packed":
      case "ready_to_ship":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "shipped":
      case "in_transit":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "out_for_delivery":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "cancelled":
      case "payment_failed":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusIcon = (status) => {
    switch (String(status || "").toLowerCase()) {
      case "delivered":
        return <CheckCircle className="w-4 h-4" />;
      case "confirmed":
      case "processing":
      case "packed":
        return <Clock className="w-4 h-4" />;
      case "shipped":
      case "in_transit":
      case "out_for_delivery":
        return <Truck className="w-4 h-4" />;
      case "cancelled":
        return <XCircle className="w-4 h-4" />;
      default:
        return <Package className="w-4 h-4" />;
    }
  };

  const formatPrice = (price) => `₹${Number(price || 0).toLocaleString("en-IN")}`;

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-gray-200 border-t-gray-700 mx-auto mb-4" />
        <p className="text-gray-600">Loading orders…</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">My Orders</h2>
        <p className="text-gray-600">Track and manage your recent orders</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 border border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-600 font-medium">Total Orders</p>
              <p className="text-2xl font-bold text-blue-900">{totalCount}</p>
            </div>
            <Package className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6 border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-600 font-medium">Delivered</p>
              <p className="text-2xl font-bold text-green-900">
                {orders.filter((o) => o.status === "delivered").length}
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-2xl p-6 border border-yellow-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-600 font-medium">Processing</p>
              <p className="text-2xl font-bold text-yellow-900">
                {orders.filter((o) => ["pending", "confirmed", "processing", "packed"].includes(o.status)).length}
              </p>
            </div>
            <Clock className="w-8 h-8 text-yellow-600" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-6 border border-purple-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-600 font-medium">In Transit</p>
              <p className="text-2xl font-bold text-purple-900">
                {orders.filter((o) => ["shipped", "in_transit", "out_for_delivery"].includes(o.status)).length}
              </p>
            </div>
            <Truck className="w-8 h-8 text-purple-600" />
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {orders.map((order) => (
          <div
            key={order.order_number}
            className="bg-white border-2 border-gray-100 rounded-2xl p-6 hover:shadow-xl hover:border-blue-200 transition-all duration-300"
          >
            <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                  <Package className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-1">Order {order.order_number}</h3>
                  {order.created_at && (
                    <p className="text-gray-600 text-sm">
                      Placed on{" "}
                      {new Date(order.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  )}
                </div>
              </div>
              <span
                className={`px-4 py-2 rounded-full text-sm font-semibold border flex items-center space-x-2 ${getStatusColor(
                  order.status
                )}`}
              >
                {getStatusIcon(order.status)}
                <span>{(order.status_display || order.status || "").replaceAll("_", " ")}</span>
              </span>
            </div>

            <div className="space-y-3 mb-6">
              {(order.items || []).map((oi) => (
                <div key={oi.id} className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
                  <img
                    src={oi.image || "/placeholder.webp"}
                    alt=""
                    width="48"
                    height="48"
                    loading="lazy"
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate">{oi.product_name}</p>
                    <p className="text-sm text-gray-600">Quantity: {oi.quantity}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-6 border-t border-gray-200 flex-wrap gap-4">
              <div className="flex items-center space-x-6">
                <div className="text-sm text-gray-600">
                  {order.total_items} {order.total_items === 1 ? "item" : "items"}
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Amount</p>
                  <p className="text-xl font-bold text-gray-900">{formatPrice(order.total_amount)}</p>
                </div>
              </div>
              <div className="flex items-center flex-wrap gap-2">
                <button
                  onClick={() => handleBuyAgain(order.order_number)}
                  disabled={reordering === order.order_number}
                  className="flex items-center space-x-1.5 px-4 py-2 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors text-sm font-medium disabled:opacity-50"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>{reordering === order.order_number ? "Adding..." : "Buy Again"}</span>
                </button>
                {order.can_retry_payment && (
                  <button
                    type="button"
                    onClick={() => navigate(`/orders/${order.order_number}`)}
                    className="flex items-center space-x-2 px-4 py-2 bg-amber-500 text-white rounded-xl hover:bg-amber-600 text-sm font-medium"
                  >
                    <span>Complete payment</span>
                  </button>
                )}
                {order.invoice_available && (
                  <button
                    type="button"
                    onClick={() => handleDownloadInvoice(order)}
                    className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors text-sm"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Invoice</span>
                  </button>
                )}
                <button
                  onClick={() => navigate(`/orders/${order.order_number}`)}
                  className="flex items-center space-x-2 px-5 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-200 shadow-lg text-sm"
                >
                  <Eye className="w-4 h-4" />
                  <span>View Details</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {totalCount > perPage && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-2 border rounded disabled:opacity-50"
          >
            Prev
          </button>
          <span className="text-sm text-gray-600">
            Page {page} of {Math.ceil(totalCount / perPage)}
          </span>
          <button
            disabled={page >= Math.ceil(totalCount / perPage)}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-2 border rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}

      {orders.length === 0 && (
        <div className="text-center py-12">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Package className="w-12 h-12 text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No orders yet</h3>
          <p className="text-gray-600 mb-6">Your order history will appear here once you make your first purchase.</p>
          <button
            onClick={() => navigate("/product")}
            className="px-6 py-3 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors"
          >
            Start Shopping
          </button>
        </div>
      )}
    </div>
  );
};

export default Orders;
