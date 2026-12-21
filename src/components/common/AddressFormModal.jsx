import { useEffect, useId, useRef, useState } from "react";
import { Briefcase, Home, MapPin, X } from "lucide-react";
import { toast } from "react-hot-toast";
import api, { unwrap } from "../Api";
import { extractApiErrors, extractFieldErrors, validateAddressForm } from "../../utils/validation";

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export const EMPTY_ADDRESS = {
  name: "",
  phone: "",
  address_line1: "",
  address_line2: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
  address_type: "home",
  is_default: false,
  gstin: "",
  company_name: "",
};

const normaliseState = (name) => INDIAN_STATES.find((s) => s.toLowerCase() === String(name || "").toLowerCase()) || "";

// Looks up city/state for a pincode: first our own serviceability data, then India Post's public API.
async function lookupPincode(pin) {
  try {
    const data = unwrap(await api.get("serviceability/check", { params: { pincode: pin } }));
    if (data?.city && data?.state) return { city: data.city, state: normaliseState(data.state) };
  } catch {
    /* fall through */
  }
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
    const json = await res.json();
    const office = json?.[0]?.PostOffice?.[0];
    if (office) return { city: office.District, state: normaliseState(office.State) };
  } catch {
    /* lookup is a convenience only */
  }
  return null;
}

function Field({ id, label, error, children, className = "" }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-gray-700">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export default function AddressFormModal({ initial, addressId, onClose, onSaved }) {
  const [form, setForm] = useState({ ...EMPTY_ADDRESS, ...(initial || {}) });
  const [errors, setErrors] = useState({});
  const [serverErrors, setServerErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [showBusiness, setShowBusiness] = useState(Boolean(initial?.gstin));
  const uid = useId();
  const dialogRef = useRef(null);

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const update = (name, value) => {
    const next = { ...form, [name]: value };
    setForm(next);
    setServerErrors([]);
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: validateAddressForm(next)[name] || "" }));
  };

  const onPincode = async (value) => {
    const pin = value.replace(/\D/g, "").slice(0, 6);
    update("pincode", pin);
    if (pin.length !== 6) return;
    setLookingUp(true);
    const found = await lookupPincode(pin);
    setLookingUp(false);
    if (found)
      setForm((prev) => ({ ...prev, pincode: pin, city: prev.city || found.city, state: found.state || prev.state }));
  };

  const save = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      gstin: showBusiness ? form.gstin.trim().toUpperCase() : "",
      company_name: showBusiness ? form.company_name.trim() : "",
    };
    const validation = validateAddressForm(payload);
    if (showBusiness && payload.gstin && !payload.company_name)
      validation.company_name = "Registered business name is required with a GSTIN";
    setErrors(validation);
    if (Object.keys(validation).length) return;

    setSaving(true);
    try {
      const res = addressId
        ? await api.patch(`addresses/${addressId}`, { address: payload })
        : await api.post("addresses", { address: payload });
      toast.success(res.data?.message || "Address saved");
      onSaved(unwrap(res));
    } catch (err) {
      setErrors((prev) => ({ ...prev, ...extractFieldErrors(err) }));
      const msgs = extractApiErrors(err, "Unable to save address");
      setServerErrors(msgs);
      toast.error(msgs[0]);
    } finally {
      setSaving(false);
    }
  };

  const input = (name, props = {}) => ({
    id: `${uid}-${name}`,
    name,
    value: form[name] ?? "",
    onChange: (e) => update(name, e.target.value),
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${uid}-${name}-error` : undefined,
    className: `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
      errors[name] ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-[#A9512A]/20"
    }`,
    ...props,
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <button type="button" aria-label="Close" className="fixed inset-0 h-full w-full bg-black/60" onClick={onClose} />
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${uid}-title`}
          className="relative w-full max-w-lg overflow-hidden rounded-lg bg-white shadow-xl outline-none"
        >
          <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-4">
            <h2 id={`${uid}-title`} className="text-base font-semibold text-gray-900">
              {addressId ? "Edit Address" : "Add New Address"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-full p-2 text-gray-500 hover:bg-gray-200 hover:text-gray-700"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={save} noValidate>
            <div className="max-h-[65vh] overflow-y-auto px-6 py-6">
              {serverErrors.length > 0 && (
                <div
                  role="alert"
                  className="mb-4 space-y-1 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {serverErrors.map((err, idx) => (
                    <p key={idx}>{err}</p>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Field id={`${uid}-name`} label="Recipient name" error={errors.name} className="col-span-2">
                  <input {...input("name", { autoComplete: "name" })} />
                </Field>
                <Field
                  id={`${uid}-phone`}
                  label="Mobile number (10 digits)"
                  error={errors.phone}
                  className="col-span-2"
                >
                  <input {...input("phone", { type: "tel", inputMode: "tel", autoComplete: "tel" })} />
                </Field>
                <Field
                  id={`${uid}-pincode`}
                  label={lookingUp ? "Pincode (looking up...)" : "Pincode"}
                  error={errors.pincode}
                >
                  <input
                    {...input("pincode", {
                      inputMode: "numeric",
                      autoComplete: "postal-code",
                      maxLength: 6,
                      onChange: (e) => onPincode(e.target.value),
                    })}
                  />
                </Field>
                <Field id={`${uid}-city`} label="City" error={errors.city}>
                  <input {...input("city", { autoComplete: "address-level2" })} />
                </Field>
                <Field id={`${uid}-state`} label="State" error={errors.state} className="col-span-2">
                  <select {...input("state", { autoComplete: "address-level1" })}>
                    <option value="">Select state</option>
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  id={`${uid}-address_line1`}
                  label="House / flat, street"
                  error={errors.address_line1}
                  className="col-span-2"
                >
                  <input {...input("address_line1", { autoComplete: "address-line1" })} />
                </Field>
                <Field
                  id={`${uid}-address_line2`}
                  label="Area, landmark (optional)"
                  error={errors.address_line2}
                  className="col-span-2"
                >
                  <input {...input("address_line2", { autoComplete: "address-line2" })} />
                </Field>

                <fieldset className="col-span-2 mt-2">
                  <legend className="mb-1 text-xs font-medium text-gray-700">Address type</legend>
                  <div className="flex gap-3">
                    {[
                      { value: "home", label: "Home", Icon: Home },
                      { value: "work", label: "Work", Icon: Briefcase },
                      { value: "other", label: "Other", Icon: MapPin },
                    ].map(({ value, label, Icon }) => (
                      <label
                        key={value}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-gray-900 ${
                          form.address_type === value ? "border-gray-900 bg-gray-100 font-medium" : "border-gray-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="address_type"
                          value={value}
                          checked={form.address_type === value}
                          onChange={() => update("address_type", value)}
                          className="sr-only"
                        />
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <label className="col-span-2 flex cursor-pointer items-center space-x-3 rounded-lg bg-gray-50 p-3">
                  <input
                    type="checkbox"
                    checked={showBusiness}
                    onChange={(e) => setShowBusiness(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    This is a business purchase (claim GST input credit)
                  </span>
                </label>
                {showBusiness && (
                  <>
                    <Field
                      id={`${uid}-company_name`}
                      label="Registered business name"
                      error={errors.company_name}
                      className="col-span-2"
                    >
                      <input {...input("company_name", { autoComplete: "organization" })} />
                    </Field>
                    <Field id={`${uid}-gstin`} label="GSTIN" error={errors.gstin} className="col-span-2">
                      <input {...input("gstin", { maxLength: 15, style: { textTransform: "uppercase" } })} />
                    </Field>
                  </>
                )}

                <label className="col-span-2 flex cursor-pointer items-center space-x-3 rounded-lg bg-gray-50 p-3">
                  <input
                    type="checkbox"
                    checked={!!form.is_default}
                    onChange={(e) => update("is_default", e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <span className="text-sm font-medium text-gray-700">Set as default address</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#A9512A] px-5 py-2 text-sm font-medium text-white hover:bg-[#8f4423] disabled:opacity-50"
              >
                {saving ? "Saving..." : addressId ? "Update Address" : "Save Address"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
