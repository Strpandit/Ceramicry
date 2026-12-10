import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package } from "lucide-react";
import api, { metaOf, unwrap } from "../Api";
import { formatINR } from "../../lib/catalog";
import { validateFullName, validatePhone } from "../../utils/validation";
import { Button, Card, EmptyState, Stat, StatusBadge, formatDate, inputClass } from "./ui";

const IN_PROGRESS = [
  "pending",
  "confirmed",
  "processing",
  "packed",
  "ready_to_ship",
  "shipped",
  "in_transit",
  "out_for_delivery",
];

function Field({ id, label, error, children, hint }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-gray-600">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>
      )}
    </div>
  );
}

const Profile = ({ profileData, setProfileData, fetchProfile, updateProfile, isEditing, setIsEditing, onOpenTab }) => {
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [recent, setRecent] = useState({ orders: [], total: null, loading: true });

  useEffect(() => {
    let alive = true;
    api
      .get("orders", { params: { page: 1, per_page: 5 } })
      .then((res) => {
        if (!alive) return;
        const list = unwrap(res) || [];
        setRecent({ orders: list, total: metaOf(res)?.pagination?.total_count ?? list.length, loading: false });
      })
      .catch(() => alive && setRecent({ orders: [], total: null, loading: false }));
    return () => {
      alive = false;
    };
  }, []);

  const validate = () => {
    const next = {};
    const nameErr = validateFullName(profileData.fullName);
    if (nameErr) next.fullName = nameErr;
    if (profileData.phone) {
      const phoneErr = validatePhone(profileData.phone);
      if (phoneErr) next.phone = phoneErr;
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const result = await updateProfile({
        fullName: profileData.fullName.trim(),
        phone: profileData.phone?.trim() || "",
      });
      if (result?.success) setIsEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    await fetchProfile?.();
    setFieldErrors({});
    setIsEditing(false);
  };

  const inProgress = recent.orders.filter((o) => IN_PROGRESS.includes(o.status)).length;
  const defaultAddress = profileData.addresses?.find((a) => a.is_default) || profileData.addresses?.[0];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total orders" value={recent.total ?? "–"} />
        <Stat label="In progress" value={recent.loading ? "–" : inProgress} hint="From recent orders" />
        <Stat label="Saved addresses" value={profileData.addresses?.length || 0} />
        <Stat
          label="Member since"
          value={formatDate(profileData.created_at, { month: "short", year: "numeric" }) || "–"}
        />
      </div>

      <Card
        title="Personal information"
        description="Your name and mobile number are used on orders and invoices."
        action={
          !isEditing && (
            <Button variant="secondary" size="xs" onClick={() => setIsEditing(true)}>
              Edit
            </Button>
          )
        }
      >
        <form onSubmit={handleSave} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="profile-name" label="Full name" error={fieldErrors.fullName}>
              <input
                id="profile-name"
                type="text"
                autoComplete="name"
                value={profileData?.fullName || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setProfileData({ ...profileData, fullName: val });
                  if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: validateFullName(val) }));
                }}
                disabled={!isEditing}
                aria-invalid={Boolean(fieldErrors.fullName)}
                className={inputClass(fieldErrors.fullName)}
              />
            </Field>
            <Field id="profile-phone" label="Mobile number" error={fieldErrors.phone}>
              <input
                id="profile-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={profileData?.phone || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setProfileData({ ...profileData, phone: val });
                  if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: val ? validatePhone(val) : "" }));
                }}
                disabled={!isEditing}
                aria-invalid={Boolean(fieldErrors.phone)}
                placeholder="10-digit mobile number"
                className={inputClass(fieldErrors.phone)}
              />
            </Field>
            <Field
              id="profile-email"
              label="Email address"
              hint={profileData.emailVerified ? "Verified" : "Not verified yet"}
            >
              <input
                id="profile-email"
                type="email"
                value={profileData?.email || ""}
                disabled
                className={inputClass(false)}
              />
            </Field>
          </div>

          {isEditing && (
            <div className="mt-5 flex justify-end gap-2 border-t border-gray-100 pt-4">
              <Button variant="secondary" onClick={handleCancel} disabled={saving}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          )}
        </form>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          title="Recent orders"
          action={
            recent.orders.length > 0 && (
              <Button variant="ghost" size="xs" onClick={() => onOpenTab?.("orders")}>
                View all
              </Button>
            )
          }
          bodyClassName=""
        >
          {recent.loading ? (
            <p className="px-5 py-6 text-xs text-gray-500">Loading orders...</p>
          ) : recent.orders.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No orders yet"
              text="Your orders will show here after your first purchase."
            />
          ) : (
            <ul className="divide-y divide-gray-100">
              {recent.orders.map((o) => (
                <li key={o.order_number}>
                  <Link
                    to={`/orders/${o.order_number}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-gray-50 focus:outline-none focus-visible:bg-gray-50 sm:px-5"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900">{o.order_number}</p>
                      <p className="text-xs text-gray-500">
                        {formatDate(o.created_at)} · {o.total_items} {o.total_items === 1 ? "item" : "items"}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <StatusBadge status={o.status} label={o.status_display} />
                      <span className="hidden w-20 text-right font-medium text-gray-900 tabular-nums sm:block">
                        {formatINR(o.total_amount)}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Default address"
          action={
            <Button variant="ghost" size="xs" onClick={() => onOpenTab?.("addresses")}>
              Manage
            </Button>
          }
        >
          {defaultAddress ? (
            <address className="not-italic leading-relaxed text-gray-600">
              <span className="block font-medium text-gray-900">{defaultAddress.name}</span>
              {defaultAddress.address_line1}
              {defaultAddress.address_line2 ? `, ${defaultAddress.address_line2}` : ""}
              <br />
              {defaultAddress.city}, {defaultAddress.state} {defaultAddress.pincode}
              <span className="mt-1 block text-xs text-gray-500">{defaultAddress.phone}</span>
            </address>
          ) : (
            <p className="text-xs text-gray-500">No saved address yet.</p>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Profile;
