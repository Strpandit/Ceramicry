export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
export const MAX_UPLOAD_SIZE_MB = Number(process.env.REACT_APP_MAX_UPLOAD_SIZE_MB || 5);
export const MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024;

export function extractApiError(err, fallback = "Something went wrong. Please try again.") {
  const data = err?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    const first = data.errors[0];
    return typeof first === "string" ? first : fallback;
  }
  if (typeof data?.errors === "string" && data.errors.trim()) {
    return data.errors;
  }
  if (typeof data?.error === "string" && data.error.trim()) {
    return data.error;
  }
  if (typeof data?.message === "string" && data.message.trim()) {
    return data.message;
  }
  if (err?.message && !err.message.includes("status code")) {
    return err.message;
  }
  return fallback;
}

export function extractApiErrors(err, fallback = "Something went wrong. Please try again.") {
  const data = err?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((item) => (typeof item === "string" ? item : fallback));
  }
  return [extractApiError(err, fallback)];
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
  if (!/^[a-zA-Z ]+$/.test(value)) return "Name can only contain letters and spaces";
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
