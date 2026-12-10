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
      color: "bg-rose-100 text-rose-600",
    },
    {
      icon: Award,
      title: "Premium Quality Materials",
      description:
        "We use only the finest ceramic clay and non-toxic glazes to ensure durability and food safety for your family.",
      color: "bg-amber-100 text-amber-600",
    },
    {
      icon: Leaf,
      title: "Eco-Friendly Production",
      description:
        "Our sustainable manufacturing process minimizes environmental impact while creating beautiful, long-lasting products.",
      color: "bg-green-100 text-green-600",
    },
    {
      icon: Shield,
      title: "100% Safe & Non-Toxic",
      description: "All our products are lead-free, microwave safe, and dishwasher friendly for your peace of mind.",
      color: "bg-blue-100 text-blue-600",
    },
    {
      icon: Truck,
      title: "Free Delivery & Easy Returns",
      description: `Free delivery on orders of ${threshold} or more, and returns within 7 days of delivery for eligible items.`,
      color: "bg-purple-100 text-purple-600",
    },
    {
      icon: Users,
      title: "Family Business Legacy",
      description:
        "Three generations of ceramic expertise, bringing you authentic craftsmanship and personalized service.",
      color: "bg-indigo-100 text-indigo-600",
    },
  ];

  return (
    <section className="py-16 bg-gradient-to-br from-slate-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-6 md:px-16">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Why Choose
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-600 to-amber-600 ml-3">
              Ceramicry?
            </span>
          </h2>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Discover the difference that authentic craftsmanship, premium materials, and passionate dedication make in
            every piece we create.
          </p>
        </div>

        {/* Main Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2"
            >
              <div
                className={`w-16 h-16 rounded-full ${feature.color} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}
              >
                <feature.icon size={28} strokeWidth={2} aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">{feature.title}</h3>
              <p className="text-gray-600 leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>

        {/* Quality Guarantee */}
        <div className="bg-gradient-to-r from-rose-600 to-amber-600 rounded-3xl p-8 md:p-12 text-center text-white">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <CheckCircle size={40} aria-hidden="true" />
            </div>
          </div>
          <h3 className="text-3xl md:text-4xl font-bold mb-6">Our Quality Promise</h3>
          <p className="text-xl mb-8 max-w-3xl mx-auto opacity-95">
            Every order is packed to protect fragile ceramics. If something arrives damaged, tell us within 7 days of
            delivery and we will make it right.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <div className="flex items-center justify-center bg-white/10 rounded-lg px-6 py-3">
              <Gift className="mr-3" size={20} aria-hidden="true" />
              <span className="font-medium">7-Day Returns</span>
            </div>
            <div className="flex items-center justify-center bg-white/10 rounded-lg px-6 py-3">
              <Clock className="mr-3" size={20} aria-hidden="true" />
              <span className="font-medium">GST Tax Invoice</span>
            </div>
            <div className="flex items-center justify-center bg-white/10 rounded-lg px-6 py-3">
              <Shield className="mr-3" size={20} aria-hidden="true" />
              <span className="font-medium">Secure Payments</span>
            </div>
          </div>
        </div>

        {/* Call to Action */}
        <div className="text-center mt-16">
          <Link
            to="/product"
            className="inline-block bg-gradient-to-r from-rose-600 to-amber-600 text-white px-8 py-4 rounded-full text-lg font-semibold hover:shadow-lg transform hover:scale-105 transition-all duration-300"
          >
            Shop Our Collection
          </Link>
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUs;
