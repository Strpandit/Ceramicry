import { Award, Shield, Truck, Heart, Leaf, Users, Clock, Gift, CheckCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { formatINR, usePublicConfig } from "../lib/catalog";

// Shipping and return terms come from Business Settings so this section never contradicts checkout.
// Customer counts and testimonials were placeholders and have been removed: show real numbers and
// real reviews here once you have them.
const WhyChooseUs = () => {
  const config = usePublicConfig();
  const threshold = formatINR(config?.free_shipping_threshold ?? 10000);
  const features = [
    {
      icon: Heart,
      title: "Handcrafted Excellence",
      description:
        "Each piece is lovingly handmade by skilled artisans using traditional techniques passed down through generations.",
    },
    {
      icon: Award,
      title: "Premium Quality Materials",
      description:
        "We use only the finest ceramic clay and non-toxic glazes to ensure durability and food safety for your family.",
    },
    {
      icon: Leaf,
      title: "Eco-Friendly Production",
      description:
        "Our sustainable manufacturing process minimizes environmental impact while creating beautiful, long-lasting products.",
    },
    {
      icon: Shield,
      title: "100% Safe & Non-Toxic",
      description: "All our products are lead-free, microwave safe, and dishwasher friendly for your peace of mind.",
    },
    {
      icon: Truck,
      title: "Free Delivery & Easy Returns",
      description: `Free delivery on orders of ${threshold} or more, and returns within 7 days of delivery for eligible items.`,
    },
    {
      icon: Users,
      title: "Family Business Legacy",
      description:
        "Three generations of ceramic expertise, bringing you authentic craftsmanship and personalized service.",
    },
  ];

  return (
    <section className="relative overflow-hidden bg-[#FAF6F0] py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[#E3C79B]/30 blur-3xl"
      />
      <div className="relative mx-auto max-w-7xl px-6 md:px-12">
        {/* Header */}
        <div className="mb-16 text-center">
          <span className="mb-4 inline-block rounded-full bg-[#A9512A]/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.25em] text-[#A9512A]">
            The Ceramicry Craft
          </span>
          <h2 className="text-4xl font-extrabold tracking-tight text-[#4E3122] md:text-5xl">
            Why Choose <span className="italic text-[#A9512A]">Ceramicry?</span>
          </h2>
          <div className="mx-auto mt-4 h-1 w-16 rounded-full bg-gradient-to-r from-[#A9512A] to-[#E3C79B]" />
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#4E3122]/75 md:text-lg">
            Discover the difference that authentic craftsmanship, premium materials, and passionate dedication make in
            every piece we create.
          </p>
        </div>

        {/* Main Features Grid */}
        <div className="mb-16 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group relative overflow-hidden rounded-[2rem] border border-[#E3C79B]/55 bg-white/85 p-8 shadow-sm backdrop-blur-md transition-all duration-500 hover:-translate-y-2 hover:border-[#A9512A]/35 hover:shadow-[0_32px_60px_-15px_rgba(169,81,42,0.18)]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#A9512A]/[0.05] via-transparent to-[#E3C79B]/20 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />
              <div className="relative">
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E3C79B]/60 bg-[#FAF6F0] text-[#A9512A] shadow-sm transition-all duration-500 group-hover:-rotate-6 group-hover:scale-110 group-hover:border-[#A9512A] group-hover:bg-[#A9512A] group-hover:text-[#FAF6F0]">
                  <feature.icon size={26} strokeWidth={2} aria-hidden="true" />
                </div>
                <h3 className="mb-3 text-xl font-bold text-[#4E3122] transition-transform duration-300 group-hover:translate-x-1.5">
                  {feature.title}
                </h3>
                <p className="leading-relaxed text-[#4E3122]/70 transition-colors duration-300 group-hover:text-[#4E3122]">
                  {feature.description}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-1 w-full origin-left scale-x-0 bg-gradient-to-r from-[#A9512A] via-[#E3C79B] to-[#4E3122] transition-transform duration-500 group-hover:scale-x-100"
              />
            </div>
          ))}
        </div>

        {/* Quality Guarantee */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#4E3122] via-[#7A3B22] to-[#A9512A] p-8 text-center text-[#FAF6F0] shadow-xl md:p-12">
          <div className="mb-6 flex justify-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#E3C79B]/35 bg-white/10 backdrop-blur-md">
              <CheckCircle size={40} className="text-[#E3C79B]" aria-hidden="true" />
            </div>
          </div>
          <h3 className="mb-4 text-3xl font-extrabold tracking-tight md:text-4xl">
            Our Quality <span className="italic text-[#E3C79B]">Promise</span>
          </h3>
          <p className="mx-auto mb-8 max-w-3xl text-lg text-[#FAF6F0]/90 md:text-xl">
            Every order is packed to protect fragile ceramics. If something arrives damaged, tell us within 7 days of
            delivery and we will make it right.
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <div className="flex items-center justify-center rounded-xl border border-[#E3C79B]/25 bg-white/10 px-6 py-3 backdrop-blur-sm">
              <Gift className="mr-3 text-[#E3C79B]" size={20} aria-hidden="true" />
              <span className="font-medium">7-Day Returns</span>
            </div>
            <div className="flex items-center justify-center rounded-xl border border-[#E3C79B]/25 bg-white/10 px-6 py-3 backdrop-blur-sm">
              <Clock className="mr-3 text-[#E3C79B]" size={20} aria-hidden="true" />
              <span className="font-medium">GST Tax Invoice</span>
            </div>
            <div className="flex items-center justify-center rounded-xl border border-[#E3C79B]/25 bg-white/10 px-6 py-3 backdrop-blur-sm">
              <Shield className="mr-3 text-[#E3C79B]" size={20} aria-hidden="true" />
              <span className="font-medium">Secure Payments</span>
            </div>
          </div>

          <div className="mt-10">
            <Link
              to="/product"
              className="inline-block rounded-xl bg-[#FAF6F0] px-9 py-4 text-base font-bold text-[#4E3122] shadow-lg transition-all duration-300 hover:scale-105 hover:bg-[#E3C79B] active:scale-95"
            >
              Shop Our Collection
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUs;
