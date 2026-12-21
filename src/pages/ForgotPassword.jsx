import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import Seo from "../components/common/Seo";
import api from "../components/Api";
import { validateEmail, extractApiError } from "../utils/validation";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [showOtpPopup, setShowOtpPopup] = useState(false);
  const [otp, setOtp] = useState(new Array(6).fill(""));
  const [otpError, setOtpError] = useState("");
  const [timer, setTimer] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const inputRefs = useRef([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const sendOTP = async () => {
    const err = validateEmail(email);
    setEmailError(err);
    if (err) return;

    if (attempts >= 5 && timer > 0) {
      toast.error("Too many attempts. Please try again after cooldown.");
      return;
    }

    setSendingOtp(true);
    try {
      const res = await api.post("/forgot_password", { email: email.trim() });
      toast.success(res.data?.message || "OTP sent to your email.");
      setAttempts((prev) => prev + 1);
      setTimer(attempts + 1 >= 5 ? 300 : 60);
      setOtp(new Array(6).fill(""));
      setOtpError("");
      setShowOtpPopup(true);
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    } catch (error) {
      toast.error(extractApiError(error, "Unable to send OTP"));
    } finally {
      setSendingOtp(false);
    }
  };

  const handleOtpChange = (value, index) => {
    if (!/^[0-9]?$/.test(value)) return;
    const updated = [...otp];
    updated[index] = value;
    setOtp(updated);
    setOtpError("");
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const verifyOtp = async () => {
    const enteredOtp = otp.join("");
    if (enteredOtp.length !== 6) {
      setOtpError("Enter the 6-digit OTP");
      return;
    }

    setVerifyingOtp(true);
    try {
      const res = await api.post("/otp_confirmation", {
        email: email.trim(),
        otp: enteredOtp,
      });
      toast.success("OTP verified successfully");
      navigate("/reset-password", {
        state: { email: email.trim(), resetToken: res.data?.data?.reset_token },
      });
    } catch (error) {
      const msg = extractApiError(error, "Invalid OTP");
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setVerifyingOtp(false);
    }
  };

  return (
    <>
      <Seo title="Forgot password" noindex />
      <div className="max-w-md mx-auto px-6 py-16">
        <h1 className="text-2xl font-bold mb-2">Forgot Password</h1>
        <p className="text-sm text-gray-600 mb-6">
          Enter your registered email address and we&apos;ll send you a 6-digit OTP.
        </p>

        <div className="mb-4">
          <input
            type="email"
            placeholder="Enter your email"
            className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 ${
              emailError ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-[#A9512A]"
            }`}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(validateEmail(e.target.value));
            }}
            onBlur={() => setEmailError(validateEmail(email))}
          />
          {emailError && <p className="text-xs text-red-600 mt-1">{emailError}</p>}
        </div>

        <button
          onClick={sendOTP}
          disabled={sendingOtp || (timer > 0 && attempts >= 5)}
          className={`w-full p-3 rounded-lg font-medium text-white transition-colors ${
            sendingOtp || (timer > 0 && attempts >= 5)
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-[#A9512A] hover:bg-[#8f4423]"
          }`}
        >
          {sendingOtp
            ? "Sending..."
            : attempts >= 5 && timer > 0
              ? `Try again in ${timer}s`
              : timer > 0
                ? `Resend in ${timer}s`
                : "Send OTP"}
        </button>
      </div>

      {showOtpPopup && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center px-4 z-50">
          <div className="bg-white rounded-xl shadow-xl p-8 w-full max-w-md text-center">
            <h1 className="text-2xl font-semibold mb-2">Enter OTP</h1>
            <p className="text-gray-500 mb-6">
              OTP sent to <strong>{email}</strong>
            </p>

            <div className="flex justify-center gap-2 mb-3">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength="1"
                  value={digit}
                  onChange={(e) => handleOtpChange(e.target.value, index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  className="w-12 h-12 border rounded-lg text-center text-xl font-bold focus:outline-none focus:ring-2 focus:ring-[#A9512A]"
                />
              ))}
            </div>
            {otpError && <p className="text-xs text-red-600 mb-3">{otpError}</p>}

            <button
              onClick={verifyOtp}
              disabled={verifyingOtp}
              className="w-full py-3 bg-[#A9512A] text-white rounded-lg font-medium hover:bg-[#8f4423] disabled:opacity-60 mb-3"
            >
              {verifyingOtp ? "Verifying..." : "Verify OTP"}
            </button>

            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={() => setShowOtpPopup(false)}
                className="text-gray-500 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={timer > 0 || sendingOtp}
                onClick={sendOTP}
                className={`${timer > 0 ? "text-gray-400 cursor-not-allowed" : "text-gray-900 underline"}`}
              >
                {timer > 0 ? `Resend in ${timer}s` : "Resend OTP"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
