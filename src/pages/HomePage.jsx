import Hero from "../components/Hero";
import PromoCampaignsBanner from "../components/PromoCampaignsBanner";
import CategoryList from "../components/CategoryList";
import FeaturedProducts from "../components/FeaturedProducts";
import RecentlyViewedSection from "../components/RecentlyViewedSection";
import { HomeRecommendations } from "../components/RecommendationsSection";
import WhyChooseUs from "../components/WhyChooseUs";
import Newsletter from "../components/Newsletter";
import Seo, { absoluteUrl } from "../components/common/Seo";
import { usePublicConfig } from "../lib/catalog";

const HomePage = () => {
  const config = usePublicConfig();
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: config?.business_name || "Ceramicry",
    legalName: config?.legal_name,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/icon-512.png"),
    contactPoint: config?.support_phone
      ? [
          {
            "@type": "ContactPoint",
            telephone: config.support_phone,
            email: config.support_email,
            contactType: "customer service",
            areaServed: "IN",
          },
        ]
      : undefined,
  };
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Ceramicry",
    url: absoluteUrl("/"),
    potentialAction: {
      "@type": "SearchAction",
      target: `${absoluteUrl("/product")}?search={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <div>
      <Seo path="/" jsonLd={[organization, website]} />
      <PromoCampaignsBanner />
      <Hero />
      <CategoryList />
      <FeaturedProducts />
      <RecentlyViewedSection title="Recently Viewed by You" />
      <HomeRecommendations />
      <WhyChooseUs />
      <Newsletter />
    </div>
  );
};

export default HomePage;
