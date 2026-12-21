import { useContext, useState } from "react";
import { MailCheck } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../Api";
import { UserContext } from "../../context/UserContext";
import { extractApiError } from "../../utils/validation";

// Lets a customer confirm their email with the 6-digit code we sent at sign-up.
export default function EmailVerificationCard({ email, onVerified }) {
  const { markEmailVerified } = useContext(UserContext);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const resend = async () => {
    setBusy(true);
    try {
      const res = await api.post("email_verification");
      setSent(true);
      toast.success(res.data?.message || "Verification code sent");
    } catch (err) {
      toast.error(extractApiError(err, "Could not send the code"));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      toast.error("Enter the 6-digit code from your email");
      return;
    }
    setBusy(true);
    try {
      await api.post("email_verification/confirm", { otp });
      markEmailVerified();
      toast.success("Email verified");
      onVerified?.();
    } catch (err) {
      toast.error(extractApiError(err, "That code did not work"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4" role="region" aria-label="Verify your email">
      <div className="mb-3 flex items-start gap-3">
        <MailCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-700" aria-hidden="true" />
        <div>
          <p className="font-semibold text-amber-900">Please verify your email address</p>
          <p className="text-sm text-amber-800">
            We sent a 6-digit code to {email ? <strong>{email}</strong> : "your email"}. Verify it to place orders and
            receive invoices.
          </p>
        </div>
      </div>
      <form onSubmit={confirm} className="flex flex-wrap gap-2">
        <label htmlFor="email-otp" className="sr-only">
          Verification code
        </label>
        <input
          id="email-otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          placeholder="6-digit code"
          className="w-36 rounded-lg border border-gray-300 px-3 py-2 text-sm tracking-widest"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-[#A9512A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8f4423] disabled:opacity-60"
        >
          Verify
        </button>
        <button
          type="button"
          onClick={resend}
          disabled={busy}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-60"
        >
          {sent ? "Resend code" : "Send a new code"}
        </button>
      </form>
    </div>
  );
}
