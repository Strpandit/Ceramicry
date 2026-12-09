import React from "react";
import Hero from "../components/Hero";
import PromoCampaignsBanner from "../components/PromoCampaignsBanner";
import CategoryList from "../components/CategoryList";
import FeaturedProducts from "../components/FeaturedProducts";
import RecentlyViewedSection from "../components/RecentlyViewedSection";
import { HomeRecommendations } from "../components/RecommendationsSection";
import WhyChooseUs from "../components/WhyChooseUs";
import Newsletter from "../components/Newsletter";

const HomePage = () => {
  return (
    <div>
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
