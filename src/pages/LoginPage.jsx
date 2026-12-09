import React, { useState, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock, User, ArrowRight } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../components/Api";
import { UserContext } from "../context/UserContext";
import { getGuestToken } from "../utils/guestSession";
import {
  validateEmail,
  validateFullName,
  validatePassword,
  checkPasswordRules,
  extractApiErrors,
} from "../utils/validation";

const LoginPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverErrors, setServerErrors] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const navigate = useNavigate();
  const { login } = useContext(UserContext);

  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
    password_confirmation: "",
    agreeTerms: false,
  });

  const validateField = (name, value, nextData = formData) => {
    if (name === "full_name" && !isLogin) return validateFullName(value);
    if (name === "email") return validateEmail(value);
    if (name === "password") {
      if (isLogin) return value ? "" : "Password is required";
      return validatePassword(value);
    }
    if (name === "password_confirmation" && !isLogin) {
      if (!value) return "Please confirm your password";
      return value === nextData.password ? "" : "Passwords do not match";
    }
    if (name === "agreeTerms" && !isLogin) {
      return value ? "" : "Please accept the Terms of Service and Privacy Policy";
    }
    return "";
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const nextValue = type === "checkbox" ? checked : value;
    const nextData = { ...formData, [name]: nextValue };
    setFormData(nextData);
    setServerErrors([]);

    if (touched[name] || name === "password_confirmation") {
      const err = validateField(name, nextValue, nextData);
      setFieldErrors((prev) => ({ ...prev, [name]: err }));
    }
    if (name === "password" && !isLogin && touched.password_confirmation) {
      const confirmErr = validateField("password_confirmation", nextData.password_confirmation, nextData);
      setFieldErrors((prev) => ({ ...prev, password_confirmation: confirmErr }));
    }
  };

  const handleBlur = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === "checkbox" ? checked : value;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, val) }));
  };

  const validateAll = () => {
    const fields = isLogin
      ? ["email", "password"]
      : ["full_name", "email", "password", "password_confirmation", "agreeTerms"];
    const nextErrors = {};
    const nextTouched = {};
    fields.forEach((f) => {
      nextTouched[f] = true;
      const err = validateField(f, formData[f]);
      if (err) nextErrors[f] = err;
    });
    setTouched((prev) => ({ ...prev, ...nextTouched }));
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerErrors([]);
    if (!validateAll()) return;

    setLoading(true);
    try {
      if (isLogin) {
        const res = await api.post("login", {
          email: formData.email.trim(),
          password: formData.password,
          guest_token: getGuestToken(),
        });
        login({
          id: res.data.id,
          full_name: res.data.name,
          email: res.data.email || formData.email.trim(),
          token: res.data.token,
          refresh_token: res.data.refresh_token,
        });
        toast.success(res.data.message || "Signed in successfully");
      } else {
        const res = await api.post("signup", {
          guest_token: getGuestToken(),
          account: {
            full_name: formData.full_name.trim(),
            email: formData.email.trim(),
            password: formData.password,
            password_confirmation: formData.password_confirmation,
          },
        });
        login({
          id: res.data.account.id,
          full_name: res.data.account.full_name,
          email: res.data.account.email,
          token: res.data.token,
          refresh_token: res.data.refresh_token,
        });
        toast.success(res.data.message || "Account created successfully");
      }
      navigate("/user-profile");
    } catch (err) {
      const errs = extractApiErrors(err, "Authentication failed. Please try again.");
      setServerErrors(errs);
      toast.error(errs[0]);
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setServerErrors([]);
    setFieldErrors({});
    setTouched({});
    setFormData({
      full_name: "",
      email: "",
      password: "",
      password_confirmation: "",
      agreeTerms: false,
    });
  };

  const pwdRules = checkPasswordRules(formData.password);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="grid lg:grid-cols-2 min-h-[600px]">
          <div className="hidden lg:flex bg-gradient-to-br from-gray-900 to-gray-800 p-12 flex-col justify-center text-white relative overflow-hidden">
            <div className="relative z-10">
              <div className="mb-8">
                <h1 className="text-4xl font-bold mb-2">Ceramicry</h1>
                <div className="w-20 h-1 bg-white" />
              </div>
              <h2 className="text-3xl font-bold mb-6">
                {isLogin ? "Welcome Back!" : "Join Our Family"}
              </h2>
              <p className="text-gray-300 text-lg mb-8 leading-relaxed">
                {isLogin
                  ? "Sign in to access your account and continue your journey with premium crockery collections."
                  : "Create an account to discover our curated collection of premium dinnerware and start creating memorable dining experiences."}
              </p>
              <div className="space-y-4 text-gray-300">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-white rounded-full" />
                  <span>Premium Quality Products</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-white rounded-full" />
                  <span>Fast & Secure Delivery</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-white rounded-full" />
                  <span>Live Order Tracking</span>
                </div>
              </div>
            </div>
            <div className="absolute top-10 right-10 w-32 h-32 bg-white opacity-5 rounded-full" />
            <div className="absolute bottom-10 right-20 w-20 h-20 bg-white opacity-5 rounded-full" />
          </div>

          <div className="p-8 sm:p-12 flex flex-col justify-center">
            <div className="w-full max-w-md mx-auto">
              <div className="text-center mb-8">
                <h3 className="text-3xl font-bold text-gray-900 mb-2">
                  {isLogin ? "Sign In" : "Create Account"}
                </h3>
                <p className="text-gray-600">
                  {isLogin ? "Enter your credentials to access your account" : "Fill your information to get started"}
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {!isLogin && (
                  <div>
                    <div className="relative">
                      <User className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                      <input
                        type="text"
                        name="full_name"
                        placeholder="Full Name"
                        value={formData.full_name}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        className={`w-full pl-11 pr-4 py-3 border rounded-lg focus:ring-2 focus:outline-none bg-gray-50 focus:bg-white ${
                          fieldErrors.full_name
                            ? "border-red-500 focus:ring-red-200"
                            : "border-gray-300 focus:ring-gray-500"
                        }`}
                      />
                    </div>
                    {fieldErrors.full_name && (
                      <p className="text-xs text-red-600 mt-1">{fieldErrors.full_name}</p>
                    )}
                  </div>
                )}

                <div>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                    <input
                      type="email"
                      name="email"
                      placeholder="Email address"
                      value={formData.email}
                      onChange={handleInputChange}
                      onBlur={handleBlur}
                      className={`w-full pl-11 pr-4 py-3 border rounded-lg focus:ring-2 focus:outline-none bg-gray-50 focus:bg-white ${
                        fieldErrors.email
                          ? "border-red-500 focus:ring-red-200"
                          : "border-gray-300 focus:ring-gray-500"
                      }`}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
                  )}
                </div>

                <div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Password"
                      value={formData.password}
                      onChange={handleInputChange}
                      onBlur={handleBlur}
                      className={`w-full pl-11 pr-12 py-3 border rounded-lg focus:ring-2 focus:outline-none bg-gray-50 focus:bg-white ${
                        fieldErrors.password
                          ? "border-red-500 focus:ring-red-200"
                          : "border-gray-300 focus:ring-gray-500"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.password}</p>
                  )}
                  {!isLogin && formData.password && (
                    <div className="mt-2 grid grid-cols-2 gap-1 text-[11px]">
                      <span className={pwdRules.minLength ? "text-green-600" : "text-gray-500"}>
                        • 8+ characters
                      </span>
                      <span className={pwdRules.hasUpper ? "text-green-600" : "text-gray-500"}>
                        • Uppercase letter
                      </span>
                      <span className={pwdRules.hasLower ? "text-green-600" : "text-gray-500"}>
                        • Lowercase letter
                      </span>
                      <span className={pwdRules.hasNumber ? "text-green-600" : "text-gray-500"}>
                        • Number
                      </span>
                      <span className={pwdRules.hasSpecial ? "text-green-600" : "text-gray-500"}>
                        • Special character
                      </span>
                    </div>
                  )}
                </div>

                {!isLogin && (
                  <div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        name="password_confirmation"
                        placeholder="Confirm password"
                        value={formData.password_confirmation}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        className={`w-full pl-11 pr-12 py-3 border rounded-lg focus:ring-2 focus:outline-none bg-gray-50 focus:bg-white ${
                          fieldErrors.password_confirmation
                            ? "border-red-500 focus:ring-red-200"
                            : "border-gray-300 focus:ring-gray-500"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600"
                      >
                        {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {fieldErrors.password_confirmation && (
                      <p className="text-xs text-red-600 mt-1">{fieldErrors.password_confirmation}</p>
                    )}
                  </div>
                )}

                <div>
                  {isLogin ? (
                    <div className="flex justify-end">
                      <Link to="/forgot-password" className="text-sm text-gray-600 hover:text-gray-900 underline">
                        Forgot Password?
                      </Link>
                    </div>
                  ) : (
                    <div>
                      <label className="flex items-start space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          name="agreeTerms"
                          checked={formData.agreeTerms}
                          onChange={handleInputChange}
                          className="w-4 h-4 mt-0.5 text-gray-600 border-gray-300 rounded focus:ring-gray-500"
                        />
                        <span className="text-sm text-gray-600">
                          I agree to the{" "}
                          <Link to="/terms-conditions" className="text-gray-900 underline hover:text-gray-700">
                            Terms of Service
                          </Link>{" "}
                          and{" "}
                          <Link to="/privacy-policy" className="text-gray-900 underline hover:text-gray-700">
                            Privacy Policy
                          </Link>
                        </span>
                      </label>
                      {fieldErrors.agreeTerms && (
                        <p className="text-xs text-red-600 mt-1">{fieldErrors.agreeTerms}</p>
                      )}
                    </div>
                  )}
                </div>

                {serverErrors.length > 0 && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm space-y-1">
                    {serverErrors.map((errMsg, index) => (
                      <p key={index}>{errMsg}</p>
                    ))}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gray-900 text-white py-3 rounded-lg font-semibold hover:bg-gray-800 disabled:opacity-60 transition-all duration-200 flex items-center justify-center space-x-2 group"
                >
                  <span>{loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}</span>
                  {!loading && <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
                </button>

                <div className="text-center mt-6">
                  <span className="text-gray-600">
                    {isLogin ? "Don't have an account? " : "Already have an account? "}
                  </span>
                  <button
                    type="button"
                    onClick={toggleMode}
                    className="text-gray-900 font-semibold hover:underline"
                  >
                    {isLogin ? "Sign Up" : "Sign In"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
