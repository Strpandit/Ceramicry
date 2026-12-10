import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatINR, usePublicConfig } from "../lib/catalog";

// Lightweight CSS carousel (replaces react-slick + jQuery-era CSS).
// Pauses on hover/focus and respects "reduce motion".
const SLIDES = [
  {
    id: 1,
    subtitle: "NEW COLLECTION",
    title: "Elegant Ceramic Dinnerware",
    description: "Handcrafted plates, bowls and dinner sets made to be used every day and passed on for years.",
    cta: { label: "Shop dinnerware", to: "/product?sort_by=newest" },
  },
  {
    id: 2,
    subtitle: "FEATURED COLLECTION",
    title: "Stylish Ceramic Drinkware",
    description: "Mugs and cups with a comfortable grip and glazes that stay bright wash after wash.",
    cta: { label: "Shop featured", to: "/product?sort_by=featured" },
  },
  {
    id: 3,
    subtitle: "BEST SELLERS",
    title: "Premium Ceramic Serveware",
    description: "Platters and serving bowls that make everyday meals feel like an occasion.",
    cta: { label: "Shop best sellers", to: "/product?sort_by=popular" },
  },
];

const AUTOPLAY_MS = 5000;

const Hero = () => {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const config = usePublicConfig();

  const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const next = useCallback(() => setCurrent((c) => (c + 1) % SLIDES.length), []);

  useEffect(() => {
    if (paused || reduceMotion) return undefined;
    const timer = setInterval(next, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [paused, reduceMotion, next]);

  return (
    <section
      className="w-full overflow-hidden bg-gray-50 py-10"
      aria-roledescription="carousel"
      aria-label="Featured collections"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <h1 className="sr-only">Ceramicry - handcrafted ceramic dinnerware, drinkware and serveware</h1>
      <div className="relative">
        <div
          className="flex transition-transform duration-700 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {SLIDES.map((slide, idx) => (
            <div
              key={slide.id}
              className="w-full flex-shrink-0"
              role="group"
              aria-roledescription="slide"
              aria-label={`${idx + 1} of ${SLIDES.length}`}
              aria-hidden={idx !== current}
            >
              <div className="mx-auto flex max-w-7xl flex-col items-center justify-between px-6 md:px-16 lg:flex-row">
                <div className="order-2 mt-6 w-full text-left lg:order-1 lg:mt-0 lg:w-1/2">
                  <p className="text-sm font-semibold uppercase tracking-wide text-gray-600">{slide.subtitle}</p>
                  <h2 className="mt-4 text-4xl font-bold leading-tight text-gray-900 md:text-5xl lg:text-6xl">
                    {slide.title}
                  </h2>
                  <p className="mt-6 text-lg leading-relaxed text-gray-600">{slide.description}</p>
                  <div className="mt-8">
                    <Link
                      to={slide.cta.to}
                      tabIndex={idx === current ? 0 : -1}
                      className="inline-block rounded-md bg-black px-8 py-3 font-semibold text-white shadow-lg transition-colors duration-300 hover:bg-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                    >
                      {slide.cta.label}
                    </Link>
                  </div>
                </div>

                <div className="relative order-1 flex w-full justify-center lg:order-2 lg:w-1/2 lg:pl-12">
                  <div className="relative">
                    <picture>
                      <source media="(max-width: 768px)" srcSet="/hero-768.webp" />
                      <img
                        src="/hero.webp"
                        alt=""
                        width="1536"
                        height="1024"
                        loading={idx === 0 ? "eager" : "lazy"}
                        fetchPriority={idx === 0 ? "high" : "auto"}
                        decoding="async"
                        className="h-[300px] w-full max-w-lg rounded-2xl object-cover shadow-2xl md:h-[500px] lg:h-[600px]"
                      />
                    </picture>
                    {config && (
                      <div className="absolute -bottom-4 -right-4 flex h-24 w-24 items-center justify-center rounded-full bg-black text-white shadow-xl">
                        <span className="text-center text-xs font-semibold">
                          FREE DELIVERY
                          <br />
                          {formatINR(config.free_shipping_threshold)}+
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 flex justify-center space-x-3">
        {SLIDES.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            onClick={() => setCurrent(index)}
            aria-label={`Show slide ${index + 1}: ${slide.title}`}
            aria-current={index === current}
            className={`h-2 rounded-full transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
              index === current ? "w-8 bg-black" : "w-2 bg-gray-300 hover:bg-gray-400"
            }`}
          />
        ))}
      </div>
    </section>
  );
};

export default Hero;
