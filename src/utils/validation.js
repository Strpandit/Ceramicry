export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
export const MAX_UPLOAD_SIZE_MB = Number(import.meta.env.REACT_APP_MAX_UPLOAD_SIZE_MB || 5);
export const MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024;

const errorMessage = (item) => (typeof item === "string" ? item : item?.message);

// Reads the API error envelope: { success: false, errors: [{ code, message, field }] }.
export function extractApiError(err, fallback = "Something went wrong. Please try again.") {
  if (!err?.response && err?.message === "Network Error") {
    return "Cannot reach the server. Please check your internet connection.";
  }
  const data = err?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return errorMessage(data.errors[0]) || fallback;
  }
  if (typeof data?.message === "string" && data.message.trim()) return data.message;
  if (err?.message && !err.message.includes("status code") && !err.response) return err.message;
  return fallback;
}

export function extractApiErrors(err, fallback = "Something went wrong. Please try again.") {
  const data = err?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((item) => errorMessage(item) || fallback);
  }
  return [extractApiError(err, fallback)];
}

export function extractErrorCode(err) {
  const first = err?.response?.data?.errors?.[0];
  return typeof first === "object" ? first?.code : undefined;
}

// Field-level errors keyed by field name, for inline form messages.
export function extractFieldErrors(err) {
  const out = {};
  (err?.response?.data?.errors || []).forEach((item) => {
    if (item && typeof item === "object" && item.field && !out[item.field]) out[item.field] = item.message;
  });
  return out;
}

export function validateEmail(email) {
  const value = String(email || "").trim();
  if (!value) return "Email address is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address";
  return "";
}

export function validateFullName(name) {
  const value = String(name || "").trim();
  if (!value) return "Full name is required";
  if (value.length < 2) return "Name must be at least 2 characters";
  if (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(value)) {
    return "Name can only contain letters, spaces, apostrophes, dots and hyphens";
  }
  return "";
}

export function checkPasswordRules(password) {
  const value = String(password || "");
  return {
    minLength: value.length >= 8,
    hasUpper: /[A-Z]/.test(value),
    hasLower: /[a-z]/.test(value),
    hasNumber: /\d/.test(value),
    hasSpecial: /[\W_]/.test(value),
  };
}

export function validatePassword(password) {
  if (!password) return "Password is required";
  const rules = checkPasswordRules(password);
  if (!rules.minLength) return "Password must be at least 8 characters";
  if (!rules.hasUpper || !rules.hasLower || !rules.hasNumber || !rules.hasSpecial) {
    return "Password must include uppercase, lowercase, number, and special character";
  }
  return "";
}

export function validatePhone(phone) {
  const value = String(phone || "").replace(/[\s-]/g, "");
  if (!value) return "Phone number is required";
  if (!/^[+]?[0-9]{10,15}$/.test(value)) return "Enter a valid 10 to 15 digit phone number";
  return "";
}

export function validatePincode(pincode) {
  const value = String(pincode || "").trim();
  if (!value) return "Pincode is required";
  if (!/^[0-9]{6}$/.test(value)) return "Pincode must be a 6-digit number";
  return "";
}

export function validateAddressForm(form) {
  const errors = {};
  if (!String(form.name || "").trim() || String(form.name).trim().length < 2) {
    errors.name = "Recipient name must be at least 2 characters";
  }
  const phoneErr = validatePhone(form.phone);
  if (phoneErr) errors.phone = phoneErr;
  if (!String(form.address_line1 || "").trim() || String(form.address_line1).trim().length < 5) {
    errors.address_line1 = "Street address must be at least 5 characters";
  }
  if (!String(form.city || "").trim()) errors.city = "City is required";
  if (!String(form.state || "").trim()) errors.state = "State is required";
  const pinErr = validatePincode(form.pincode);
  if (pinErr) errors.pincode = pinErr;
  if (!String(form.country || "").trim()) errors.country = "Country is required";
  if (!String(form.address_type || "").trim()) errors.address_type = "Address type is required";
  const gstin = String(form.gstin || "")
    .trim()
    .toUpperCase();
  if (gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin))
    errors.gstin = "Enter a valid 15-character GSTIN";
  return errors;
}

export function validateImageFile(file) {
  if (!file) return "Please select an image file";
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Only JPG, PNG, or WebP images are allowed";
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return `Image size must be smaller than ${MAX_UPLOAD_SIZE_MB} MB`;
  }
  return "";
}
