import { useState, useContext } from "react";
import { Lock, Eye, EyeOff, Shield, AlertTriangle, HelpCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../Api";
import { setSession } from "../../lib/authStore";
import { UserContext } from "../../context/UserContext";
import { validatePassword, checkPasswordRules, extractApiError, extractApiErrors } from "../../utils/validation";

const Security = () => {
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeletePopup, setShowDeletePopup] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverErrors, setServerErrors] = useState([]);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const navigate = useNavigate();
  const { logout } = useContext(UserContext);

  const validateChangePassword = () => {
    const next = {};
    if (!currentPassword) next.currentPassword = "Current password is required";
    const pwdErr = validatePassword(newPassword);
    if (pwdErr) next.newPassword = pwdErr;
    if (!confirmPassword) next.confirmPassword = "Please confirm your new password";
    else if (newPassword !== confirmPassword) next.confirmPassword = "Passwords do not match";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const changePass = async () => {
    setServerErrors([]);
    if (!validateChangePassword()) return;

    setLoading(true);
    try {
      const response = await api.post("change_password", {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      // Changing the password signs out every other device; this one gets fresh tokens.
      const fresh = response.data?.data;
      if (fresh?.token) setSession(fresh);

      toast.success(response.data?.message || "Password updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setFieldErrors({});
      setShowPasswordFields(false);
    } catch (err) {
      const errs = extractApiErrors(err, "Unable to update password");
      setServerErrors(errs);
      toast.error(errs[0]);
    } finally {
      setLoading(false);
    }
  };

  const exportMyData = async () => {
    try {
      const res = await api.get("account/export_data");
      const blob = new Blob([JSON.stringify(res.data?.data || {}, null, 2)], { type: "application/json" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "ceramicry-my-data.json";
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success("Your account data has been downloaded");
    } catch (err) {
      toast.error(extractApiError(err, "Unable to export personal data"));
    }
  };

  const deleteAccount = async () => {
    setDeleteError("");
    if (!deletePassword) {
      setDeleteError("Enter your current password");
      return;
    }

    setDeleting(true);
    try {
      const response = await api.post("account/request_deletion", {
        password: deletePassword,
      });

      toast.success(response.data?.message || "Account deactivated successfully");
      await logout();
      navigate("/login");
    } catch (error) {
      const msg = extractApiError(error, "Incorrect password");
      setDeleteError(msg);
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  const rules = checkPasswordRules(newPassword);

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-gray-900">Security</h2>
        <p className="text-xs text-gray-500">Password, your data and account deletion</p>
      </div>

      <div className="space-y-4">
        <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <div className="flex items-center space-x-4">
              <Shield className="w-5 h-5 text-gray-500" />
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-1">Password</h3>
                <p className="text-xs text-gray-500">Update your account password</p>
              </div>
            </div>
            <button
              onClick={() => {
                setShowPasswordFields(!showPasswordFields);
                setFieldErrors({});
                setServerErrors([]);
              }}
              className="px-4 py-2 bg-[#A9512A] text-white rounded-md shadow-md hover: font-medium"
            >
              {showPasswordFields ? "Cancel" : "Change Password"}
            </button>
          </div>

          {showPasswordFields && (
            <div className="space-y-4 mt-4 pt-4 border-t border-gray-200">
              {serverErrors.length > 0 && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm space-y-1">
                  {serverErrors.map((err, idx) => (
                    <p key={idx}>{err}</p>
                  ))}
                </div>
              )}

              <div>
                <label htmlFor="security-2" className="block text-gray-700 font-medium mb-1.5 text-sm">
                  Current Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 text-gray-400 w-5 h-5" />
                  <input
                    id="security-2"
                    type={showCurrentPassword ? "text" : "password"}
                    className={`w-full pl-10 pr-12 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                      fieldErrors.currentPassword
                        ? "border-red-500 focus:ring-red-200"
                        : "border-gray-300 focus:ring-[#A9512A]"
                    }`}
                    placeholder="Enter current password"
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (fieldErrors.currentPassword) {
                        setFieldErrors((p) => ({
                          ...p,
                          currentPassword: e.target.value ? "" : "Current password is required",
                        }));
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                  >
                    {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {fieldErrors.currentPassword && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.currentPassword}</p>
                )}
              </div>

              <div>
                <label htmlFor="security-1" className="block text-gray-700 font-medium mb-1.5 text-sm">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 text-gray-400 w-5 h-5" />
                  <input
                    id="security-1"
                    type={showNewPassword ? "text" : "password"}
                    className={`w-full pl-10 pr-12 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                      fieldErrors.newPassword
                        ? "border-red-500 focus:ring-red-200"
                        : "border-gray-300 focus:ring-[#A9512A]"
                    }`}
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setFieldErrors((p) => ({ ...p, newPassword: validatePassword(e.target.value) }));
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                  >
                    {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {fieldErrors.newPassword && <p className="text-xs text-red-600 mt-1">{fieldErrors.newPassword}</p>}
              </div>

              <div>
                <label htmlFor="security-0" className="block text-gray-700 font-medium mb-1.5 text-sm">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 text-gray-400 w-5 h-5" />
                  <input
                    id="security-0"
                    type="password"
                    className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                      fieldErrors.confirmPassword
                        ? "border-red-500 focus:ring-red-200"
                        : "border-gray-300 focus:ring-[#A9512A]"
                    }`}
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setFieldErrors((p) => ({
                        ...p,
                        confirmPassword: e.target.value === newPassword ? "" : "Passwords do not match",
                      }));
                    }}
                  />
                </div>
                {fieldErrors.confirmPassword && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.confirmPassword}</p>
                )}
              </div>

              <div className="bg-gray-50/70 p-4 rounded-md border border-gray-200">
                <p className="text-xs text-gray-700 font-semibold mb-2">Password Requirements:</p>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <span className={rules.minLength ? "text-green-700 font-medium" : "text-gray-600"}>
                    • 8+ characters
                  </span>
                  <span className={rules.hasNumber ? "text-green-700 font-medium" : "text-gray-600"}>• One number</span>
                  <span className={rules.hasSpecial ? "text-green-700 font-medium" : "text-gray-600"}>
                    • One special char
                  </span>
                  <span className={rules.hasUpper && rules.hasLower ? "text-green-700 font-medium" : "text-gray-600"}>
                    • Upper & lower case
                  </span>
                </div>
              </div>

              <button
                onClick={changePass}
                disabled={loading}
                className="w-full px-4 py-3 bg-[#A9512A] text-white rounded-md font-semibold hover:bg-[#8f4423] disabled:opacity-50"
              >
                {loading ? "Updating..." : "Update Password"}
              </button>
            </div>
          )}
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-1">Data Privacy &amp; Export</h3>
              <p className="text-xs text-gray-500">
                Download a copy of your profile, addresses, orders, and support tickets
              </p>
            </div>
            <button
              onClick={exportMyData}
              className="px-4 py-2 bg-[#A9512A] text-white rounded-md hover:bg-[#8f4423] font-medium text-sm"
            >
              Export My Data (JSON)
            </button>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center space-x-4">
              <HelpCircle className="w-7 h-7 text-gray-700" />
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-1">Need Help?</h3>
                <p className="text-xs text-gray-500">
                  If you&apos;re having trouble changing your password or need assistance, raise a support ticket
                </p>
              </div>
            </div>
            <Link
              to="/support"
              className="px-4 py-2 bg-[#A9512A] text-white rounded-md hover:bg-[#8f4423] font-medium text-sm"
            >
              Contact Support
            </Link>
          </div>
        </div>

        <div className="border border-gray-200 rounded-lg p-4 sm:p-5">
          <div className="flex items-center space-x-4 mb-4">
            <AlertTriangle className="w-5 h-5 text-gray-500" />
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-1">Delete account</h3>
              <p className="text-xs text-gray-500">Once you delete your account, there is no going back.</p>
            </div>
          </div>
          <button
            onClick={() => setShowDeletePopup(true)}
            disabled={deleting}
            type="button"
            className="px-3 py-1.5 text-sm rounded-md font-medium text-red-600 border border-red-200 bg-white hover:bg-red-50 disabled:opacity-50"
          >
            {deleting ? "Deleting..." : "Delete My Account"}
          </button>
        </div>
      </div>

      {showDeletePopup && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-md p-6 w-full max-w-sm ">
            <h3 className="text-sm font-semibold mb-2">Confirm Account Deletion</h3>
            <p className="text-sm text-gray-600 mb-4">Enter your current password to continue.</p>

            <input
              type="password"
              value={deletePassword}
              onChange={(e) => {
                setDeletePassword(e.target.value);
                setDeleteError("");
              }}
              placeholder="Current Password"
              className={`w-full p-3 border rounded-lg mb-2 focus:outline-none focus:ring-2 ${
                deleteError ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-[#A9512A]"
              }`}
            />
            {deleteError && <p className="text-red-600 text-xs mb-2">{deleteError}</p>}

            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => {
                  setShowDeletePopup(false);
                  setDeletePassword("");
                  setDeleteError("");
                }}
                className="px-4 py-2 bg-gray-200 rounded-lg text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={deleteAccount}
                disabled={deleting}
                className="px-4 py-2 rounded-lg text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 text-sm font-medium"
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Security;
