// Small, neutral building blocks shared by the account dashboard sections.

export function Card({ title, description, action, children, className = "", bodyClassName = "p-4 sm:p-5" }) {
  return (
    <section className={`rounded-lg border border-gray-200 bg-white ${className}`}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 sm:px-5">
          <div>
            {title && <h2 className="text-sm font-semibold text-gray-900">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-gray-500">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function Button({ variant = "secondary", size = "sm", className = "", ...props }) {
  const base =
    "inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50";
  const sizes = { xs: "px-2.5 py-1 text-xs", sm: "px-3 py-1.5 text-sm" };
  const variants = {
    primary: "bg-[#A9512A] text-white hover:bg-[#8f4423]",
    secondary: "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
    ghost: "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
    danger: "text-gray-600 hover:bg-red-50 hover:text-red-600",
  };
  return <button type="button" className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...props} />;
}

const STATUS_TONE = {
  delivered: "bg-emerald-500",
  returned: "bg-gray-400",
  refunded: "bg-gray-400",
  cancelled: "bg-red-500",
  payment_failed: "bg-red-500",
  pending: "bg-amber-500",
  pending_payment: "bg-amber-500",
  shipped: "bg-sky-500",
  in_transit: "bg-sky-500",
  out_for_delivery: "bg-sky-500",
};

export function StatusBadge({ status, label }) {
  const key = String(status || "").toLowerCase();
  const text = (label || key).replaceAll("_", " ");
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-gray-200 bg-white px-2 py-0.5 text-xs font-medium capitalize text-gray-700">
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_TONE[key] || "bg-[#A9512A]"}`} aria-hidden="true" />
      {text}
    </span>
  );
}

export function Stat({ label, value, hint }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-4 py-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-gray-900 tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      {Icon && (
        <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
          <Icon className="h-5 w-5 text-gray-500" aria-hidden="true" />
        </span>
      )}
      <p className="font-medium text-gray-900">{title}</p>
      {text && <p className="mt-1 max-w-sm text-xs text-gray-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const formatDate = (value, opts = { day: "numeric", month: "short", year: "numeric" }) =>
  value ? new Date(value).toLocaleDateString("en-IN", opts) : "";

export const inputClass = (hasError) =>
  `block w-full rounded-md border px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 disabled:bg-gray-50 disabled:text-gray-500 ${
    hasError ? "border-red-400 focus:ring-red-100" : "border-gray-300 focus:border-gray-900 focus:ring-[#A9512A]/10"
  }`;
