import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../components/Api";
import { validatePassword, checkPasswordRules, extractApiError } from "../utils/validation";

import Seo from "../components/common/Seo";
export default function ResetPassword() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});

  const email = state?.email;
  const resetToken = state?.resetToken;

  useEffect(() => {
    if (!email || !resetToken) {
      navigate("/forgot-password", { replace: true });
    }
  }, [email, resetToken, navigate]);

  const validate = () => {
    const next = {};
    const pwdErr = validatePassword(password);
    if (pwdErr) next.password = pwdErr;
    if (!confirm) next.confirm = "Please confirm your new password";
    else if (password !== confirm) next.confirm = "Passwords do not match";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await api.post("/reset_user_password", {
        email,
        reset_token: resetToken,
        new_password: password,
        password_confirmation: confirm,
      });

      toast.success("Password reset successfully! Please sign in.");
      navigate("/login");
    } catch (error) {
      toast.error(extractApiError(error, "Unable to reset password"));
    } finally {
      setLoading(false);
    }
  };

  if (!email || !resetToken) return null;

  const rules = checkPasswordRules(password);

  return (
    <div className="max-w-md mx-auto px-6 py-16">
      <Seo title="Reset password" noindex />
      <h1 className="text-2xl font-bold mb-2">Reset Password</h1>
      <p className="text-sm text-gray-600 mb-6">Create a strong new password for {email}.</p>

      <form onSubmit={resetPassword} noValidate className="space-y-4">
        <div>
          <input
            type="password"
            placeholder="New Password"
            className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 ${
              errors.password ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-[#A9512A]"
            }`}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setErrors((prev) => ({ ...prev, password: validatePassword(e.target.value) }));
            }}
          />
          {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password}</p>}
          <div className="mt-2 grid grid-cols-2 gap-1 text-[11px]">
            <span className={rules.minLength ? "text-green-600" : "text-gray-500"}>• 8+ chars</span>
            <span className={rules.hasUpper ? "text-green-600" : "text-gray-500"}>• Uppercase</span>
            <span className={rules.hasLower ? "text-green-600" : "text-gray-500"}>• Lowercase</span>
            <span className={rules.hasNumber ? "text-green-600" : "text-gray-500"}>• Number</span>
            <span className={rules.hasSpecial ? "text-green-600" : "text-gray-500"}>• Special char</span>
          </div>
        </div>

        <div>
          <input
            type="password"
            placeholder="Confirm Password"
            className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 ${
              errors.confirm ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-[#A9512A]"
            }`}
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              setErrors((prev) => ({
                ...prev,
                confirm: e.target.value === password ? "" : "Passwords do not match",
              }));
            }}
          />
          {errors.confirm && <p className="text-xs text-red-600 mt-1">{errors.confirm}</p>}
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-full p-3 rounded-lg font-medium text-white ${
            loading ? "bg-gray-400 cursor-not-allowed" : "bg-[#A9512A] hover:bg-[#8f4423]"
          }`}
        >
          {loading ? "Resetting..." : "Reset Password"}
        </button>
      </form>
    </div>
  );
}
