import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import api from "../components/Api";
import Seo from "../components/common/Seo";
import { extractApiError } from "../utils/validation";

// Handles /newsletter/confirm?token=... and /newsletter/unsubscribe?token=... links from emails.
export default function NewsletterPage() {
  const { action } = useParams();
  const [params] = useSearchParams();
  const [state, setState] = useState({ loading: true, ok: false, message: "" });

  useEffect(() => {
    const token = params.get("token");
    const endpoint = action === "unsubscribe" ? "subscribes/unsubscribe" : "subscribes/confirm";
    if (!token) {
      setState({ loading: false, ok: false, message: "This link is incomplete." });
      return;
    }
    api
      .post(endpoint, { token })
      .then((res) => setState({ loading: false, ok: true, message: res.data?.message }))
      .catch((err) =>
        setState({ loading: false, ok: false, message: extractApiError(err, "This link is invalid or has expired.") })
      );
  }, [action, params]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-4 text-center">
      <Seo title="Newsletter" noindex />
      <h1 className="mb-3 text-2xl font-bold text-gray-900">
        {action === "unsubscribe" ? "Newsletter preferences" : "Newsletter subscription"}
      </h1>
      <p className={`mb-6 ${state.ok ? "text-gray-700" : "text-red-600"}`} role="status">
        {state.loading ? "Please wait..." : state.message}
      </p>
      <Link to="/" className="rounded-lg bg-[#A9512A] px-6 py-3 font-medium text-white hover:bg-[#8f4423]">
        Continue shopping
      </Link>
    </div>
  );
}
