import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Megaphone, ArrowRight } from "lucide-react";
import api from "./Api";

const PromoCampaignsBanner = () => {
  const [campaigns, setCampaigns] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("marketing/campaigns")
      .then((res) => setCampaigns(Array.isArray(res.data?.data) ? res.data.data : []))
      .catch(() => setCampaigns([]));
  }, []);

  if (campaigns.length === 0) return null;

  const handleClick = async (campaign) => {
    try {
      await api.post(`marketing/campaigns/${campaign.slug}/track_click`);
    } catch {
      /* non-critical: ignore */
    }
    navigate(campaign.cta_url || "/product");
  };

  return (
    <section className="px-4 py-4 bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 text-white">
      <div className="max-w-7xl mx-auto space-y-3">
        {campaigns.slice(0, 2).map((c) => (
          <div key={c.slug} className="flex flex-col sm:flex-row items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-3 text-center sm:text-left">
              <Megaphone className="w-5 h-5 text-amber-400 flex-shrink-0" />
              <div>
                <span className="font-semibold">{c.banner_title || c.title}</span>
                {c.banner_subtitle && <span className="text-gray-300 text-sm ml-2">{c.banner_subtitle}</span>}
                {c.offer_code && (
                  <span className="ml-2 px-2 py-0.5 bg-amber-500 text-gray-900 font-mono text-xs font-bold rounded">
                    CODE: {c.offer_code}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={() => handleClick(c)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-white text-gray-900 rounded-lg text-sm font-semibold hover:bg-gray-100 flex-shrink-0"
            >
              <span>{c.cta_text || "Shop Offer"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};

export default PromoCampaignsBanner;
