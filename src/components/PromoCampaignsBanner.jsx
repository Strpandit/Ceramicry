import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, ArrowRight, X } from "lucide-react";
import api from "./Api";
import { formatINR, usePublicConfig } from "../lib/catalog";

const PromoCampaignsBanner = () => {
  const [campaigns, setCampaigns] = useState([]);
  const [dismissed, setDismissed] = useState(false);
  const navigate = useNavigate();
  const config = usePublicConfig();

  useEffect(() => {
    api
      .get("marketing/campaigns")
      .then((res) => setCampaigns(Array.isArray(res.data?.data) ? res.data.data : []))
      .catch(() => setCampaigns([]));
  }, []);

  if (dismissed) return null;

  const activeCampaign = campaigns[0];
  const threshold = config?.free_shipping_threshold ?? 10000;

  const handleClick = async () => {
    if (activeCampaign) {
      try {
        await api.post(`marketing/campaigns/${activeCampaign.slug}/track_click`);
      } catch {
        /* non-critical: ignore */
      }
      navigate(activeCampaign.cta_url || "/product");
      return;
    }
    navigate("/product");
  };

  return (
    <div
      role="region"
      aria-label="Special offers"
      className="relative z-[60] overflow-hidden bg-gradient-to-r from-[#4E3122] via-[#A9512A] to-[#4E3122] text-[#FAF6F0] shadow-md"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#E3C79B]/20 to-transparent animate-shimmer-sweep"
      />
      <div className="relative mx-auto flex max-w-7xl items-center justify-center gap-3 px-10 py-2.5 text-center text-xs sm:text-sm">
        <Sparkles className="hidden h-4 w-4 flex-shrink-0 text-[#E3C79B] sm:inline" aria-hidden="true" />
        <p className="font-medium tracking-wide text-[#FAF6F0]/95">
          {activeCampaign ? (
            <>
              <span className="font-bold text-white">{activeCampaign.banner_title || activeCampaign.title}</span>
              {activeCampaign.banner_subtitle && (
                <span className="ml-2 hidden text-[#E3C79B] md:inline">{activeCampaign.banner_subtitle}</span>
              )}
              {activeCampaign.offer_code && (
                <span className="ml-2 inline-block rounded-full bg-[#FAF6F0] px-3 py-0.5 font-mono text-xs font-extrabold tracking-tight text-[#A9512A] shadow-sm">
                  {activeCampaign.offer_code}
                </span>
              )}
            </>
          ) : (
            <>
              <span>Handcrafted Tableware —</span>
              <span className="mx-1.5 font-extrabold text-[#E3C79B]">FREE SHIPPING</span>
              <span>on orders above</span>
              <span className="ml-2 inline-block rounded-full bg-[#FAF6F0] px-3 py-0.5 text-xs font-extrabold tracking-tight text-[#4E3122] shadow-sm">
                {formatINR(threshold)}+
              </span>
            </>
          )}
        </p>
        <button
          type="button"
          onClick={handleClick}
          className="hidden items-center gap-1 rounded-full border border-[#E3C79B]/40 bg-[#4E3122]/60 px-3 py-0.5 text-xs font-semibold text-[#E3C79B] transition-all duration-300 hover:bg-[#FAF6F0] hover:text-[#4E3122] sm:inline-flex"
        >
          <span>{activeCampaign?.cta_text || "Shop Now"}</span>
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#E3C79B]/80 transition-colors hover:bg-black/15 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default PromoCampaignsBanner;
