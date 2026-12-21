import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import api, { unwrap } from "../Api";
import { extractApiError, extractErrorCode } from "../../utils/validation";

// Cash-on-delivery orders are verified with a 6-digit OTP emailed to the customer.
// The OTP is sent as soon as this box appears; once it is verified the box collapses to a short status line.
export default function CodCodeBox({ verified, onVerified }) {
  const [sentTo, setSentTo] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const autoSent = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendOtp = useCallback(async (manual) => {
    setBusy(true);
    setError("");
    try {
      const data = unwrap(await api.post("orders/send_cod_code"));
      setSentTo(data?.sent_to || "your email");
      setCooldown(60);
      if (manual) toast.success("OTP sent. Please check your email.");
    } catch (err) {
      if (extractErrorCode(err) === "cod_code_too_soon") {
        // An OTP was sent a moment ago (for example, the customer went back and forward): keep using it.
        setSentTo((s) => s || "your email");
        setCooldown(60);
      } else {
        setError(extractApiError(err, "We could not send the OTP. Please try again."));
      }
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (verified || autoSent.current) return;
    autoSent.current = true;
    sendOtp(false);
  }, [verified, sendOtp]);

  const verify = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter the 6-digit OTP.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api.post("orders/verify_cod_code", { code: otp });
      onVerified(true);
    } catch (err) {
      setError(extractApiError(err, "That OTP is not valid. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  if (verified) {
    return (
      <p className="mb-4 text-sm font-medium text-[#4E3122]" role="status">
        Your order is verified. You can place it now.
      </p>
    );
  }

  return (
    <form onSubmit={verify} className="mb-4 rounded-lg border border-[#E3C79B] bg-[#FAF6F0] p-4">
      <h3 className="font-semibold text-[#4E3122]">Verify your cash-on-delivery order</h3>
      <p className="mt-1 text-sm text-gray-600">
        {sentTo
          ? `We have emailed a 6-digit OTP to ${sentTo}. It is valid for 10 minutes.`
          : "We are emailing a 6-digit OTP to your registered email address."}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label htmlFor="cod-otp" className="sr-only">
          6-digit OTP
        </label>
        <input
          id="cod-otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          className="w-36 rounded-lg border px-3 py-2 text-center tracking-widest"
          placeholder="000000"
        />
        <button
          type="submit"
          disabled={busy || otp.length !== 6}
          className="rounded-lg bg-[#A9512A] px-4 py-2 text-sm font-medium text-white hover:bg-[#8f4423] disabled:opacity-50"
        >
          Verify
        </button>
        <button
          type="button"
          onClick={() => sendOtp(true)}
          disabled={busy || cooldown > 0}
          className="text-sm text-[#A9512A] underline disabled:text-gray-400 disabled:no-underline"
        >
          {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
        </button>
      </div>
      {error && (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
