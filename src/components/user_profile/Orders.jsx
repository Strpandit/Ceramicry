import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Package } from "lucide-react";
import { toast } from "react-hot-toast";
import api, { unwrap, metaOf } from "../Api";
import { useCart } from "../../context/CartContext";
import { formatINR } from "../../lib/catalog";
import { extractApiError } from "../../utils/validation";
import { Button, Card, EmptyState, StatusBadge, formatDate } from "./ui";

const FILTERS = [
  { id: "", label: "All" },
  { id: "active", label: "In progress" },
  { id: "delivered", label: "Delivered" },
  { id: "returns", label: "Returns" },
  { id: "cancelled", label: "Cancelled" },
];
const PER_PAGE = 10;

function Thumbs({ items = [] }) {
  const shown = items.slice(0, 3);
  const extra = items.length - shown.length;
  return (
    <div className="flex items-center -space-x-2">
      {shown.map((it) => (
        <img
          key={it.id}
          src={it.image || "/placeholder.webp"}
          alt=""
          width="32"
          height="32"
          loading="lazy"
          className="h-8 w-8 rounded-md border-2 border-white bg-gray-100 object-cover"
        />
      ))}
      {extra > 0 && (
        <span className="flex h-8 w-8 items-center justify-center rounded-md border-2 border-white bg-gray-100 text-[11px] font-medium text-gray-600">
          +{extra}
        </span>
      )}
    </div>
  );
}

const itemSummary = (order) => {
  const first = order.items?.[0]?.product_name;
  const count = order.total_items ?? order.items?.length ?? 0;
  if (!first) return `${count} ${count === 1 ? "item" : "items"}`;
  return count > 1 ? `${first} + ${count - 1} more` : first;
};

const Orders = () => {
  const navigate = useNavigate();
  const { fetchCart } = useCart();
  const [orders, setOrders] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .get("orders", { params: { page, per_page: PER_PAGE, status_group: filter || undefined } })
      .then((res) => {
        if (!alive) return;
        const list = unwrap(res) || [];
        setOrders(Array.isArray(list) ? list : []);
        setTotalCount(metaOf(res)?.pagination?.total_count ?? list.length);
      })
      .catch((err) => {
        if (!alive) return;
        toast.error(extractApiError(err, "Failed to load orders"));
        setOrders([]);
        setTotalCount(0);
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [page, filter]);

  const changeFilter = (id) => {
    setFilter(id);
    setPage(1);
  };

  const handleBuyAgain = async (orderNumber) => {
    setBusy(orderNumber);
    try {
      const res = await api.post(`orders/${orderNumber}/reorder`);
      const data = res.data?.data || {};
      await fetchCart();
      if (data.unavailable_items?.length > 0) {
        toast(`${data.unavailable_items.length} item(s) are unavailable and were skipped.`);
      }
      if (data.price_changes?.length > 0) toast("Some prices have changed since your last order.");
      toast.success(res.data?.message || "Items added to cart");
      navigate("/cart");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to reorder items"));
    } finally {
      setBusy(null);
    }
  };

  const handleDownloadInvoice = async (order) => {
    setBusy(`inv-${order.order_number}`);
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
    } finally {
      setBusy(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / PER_PAGE));

  const actions = (order) => (
    <div className="flex items-center justify-end gap-1">
      {order.can_retry_payment && (
        <Button variant="primary" size="xs" onClick={() => navigate(`/orders/${order.order_number}`)}>
          Pay now
        </Button>
      )}
      {order.invoice_available && (
        <Button
          variant="ghost"
          size="xs"
          onClick={() => handleDownloadInvoice(order)}
          disabled={busy === `inv-${order.order_number}`}
          aria-label={`Download invoice for ${order.order_number}`}
        >
          Invoice
        </Button>
      )}
      {["delivered", "cancelled", "returned", "refunded"].includes(order.status) && (
        <Button
          variant="ghost"
          size="xs"
          onClick={() => handleBuyAgain(order.order_number)}
          disabled={busy === order.order_number}
        >
          {busy === order.order_number ? "Adding..." : "Buy again"}
        </Button>
      )}
      <Button
        variant="secondary"
        size="xs"
        onClick={() => navigate(`/orders/${order.order_number}`)}
        aria-label={`View order ${order.order_number}`}
      >
        View
      </Button>
    </div>
  );

  return (
    <Card
      title="Orders"
      description={loading ? "Loading..." : `${totalCount} ${totalCount === 1 ? "order" : "orders"}`}
      bodyClassName=""
    >
      <div
        className="flex gap-1 overflow-x-auto border-b border-gray-100 px-3 py-2 sm:px-4"
        role="tablist"
        aria-label="Filter orders"
      >
        {FILTERS.map((f) => (
          <button
            key={f.id || "all"}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            onClick={() => changeFilter(f.id)}
            className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 ${
              filter === f.id ? "bg-[#A9512A] text-white" : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <ul className="divide-y divide-gray-100" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="flex items-center gap-4 px-5 py-4">
              <div className="h-8 w-8 animate-pulse rounded-md bg-gray-100" />
              <div className="h-3 w-40 animate-pulse rounded bg-gray-100" />
              <div className="ml-auto h-3 w-16 animate-pulse rounded bg-gray-100" />
            </li>
          ))}
        </ul>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title={filter ? "No orders here" : "No orders yet"}
          text={filter ? "Try another filter." : "Your order history will appear here after your first purchase."}
          action={
            !filter && (
              <Button variant="primary" onClick={() => navigate("/product")}>
                Start shopping
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop: table */}
          <table className="hidden w-full text-left md:table">
            <thead>
              <tr className="border-b border-gray-100 text-xs text-gray-500">
                <th scope="col" className="px-5 py-2 font-medium">
                  Order
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Items
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Status
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Total
                </th>
                <th scope="col" className="px-5 py-2 text-right font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((order) => (
                <tr key={order.order_number} className="hover:bg-gray-50/70">
                  <td className="px-5 py-3 align-middle">
                    <Link to={`/orders/${order.order_number}`} className="font-medium text-gray-900 hover:underline">
                      {order.order_number}
                    </Link>
                    <p className="text-xs text-gray-500">{formatDate(order.created_at)}</p>
                  </td>
                  <td className="px-3 py-3 align-middle">
                    <div className="flex items-center gap-3">
                      <Thumbs items={order.items} />
                      <span className="max-w-[220px] truncate text-gray-600">{itemSummary(order)}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 align-middle">
                    <StatusBadge status={order.status} label={order.status_display} />
                  </td>
                  <td className="px-3 py-3 text-right align-middle font-medium text-gray-900 tabular-nums">
                    {formatINR(order.total_amount)}
                  </td>
                  <td className="px-5 py-3 align-middle">{actions(order)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile: stacked list */}
          <ul className="divide-y divide-gray-100 md:hidden">
            {orders.map((order) => (
              <li key={order.order_number} className="space-y-3 px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link to={`/orders/${order.order_number}`} className="font-medium text-gray-900">
                      {order.order_number}
                    </Link>
                    <p className="text-xs text-gray-500">{formatDate(order.created_at)}</p>
                  </div>
                  <StatusBadge status={order.status} label={order.status_display} />
                </div>
                <div className="flex items-center gap-3">
                  <Thumbs items={order.items} />
                  <span className="min-w-0 flex-1 truncate text-gray-600">{itemSummary(order)}</span>
                  <span className="font-medium text-gray-900 tabular-nums">{formatINR(order.total_amount)}</span>
                </div>
                {actions(order)}
              </li>
            ))}
          </ul>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-1">
                <Button
                  variant="secondary"
                  size="xs"
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button
                  variant="secondary"
                  size="xs"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  aria-label="Next page"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
};

export default Orders;
