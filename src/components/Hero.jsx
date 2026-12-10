import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { formatINR, usePublicConfig } from "../lib/catalog";

// Logo-matched editorial studio carousel (pauses automatically on hover/focus and under reduced motion).
const SLIDES = [
  {
    id: 1,
    eyebrow: "Daily Rituals, Hosting & Gifting",
    subtitle: "NEW COLLECTION",
    titlePrefix: "Handcrafted ",
    titleAccent: "Dinnerware",
    titleSuffix: " for Timeless Gatherings",
    description:
      "Tactile stoneware plates, deep serving bowls, and heirloom dinner sets kiln-fired to elevate everyday meals.",
    cta: { label: "Shop Dinnerware", to: "/product?sort_by=newest" },
    secondaryCta: { label: "Explore All Pieces", to: "/product" },
  },
  {
    id: 2,
    eyebrow: "Small-Batch Kiln Craft",
    subtitle: "FEATURED COLLECTION",
    titlePrefix: "Sculpted ",
    titleAccent: "Drinkware",
    titleSuffix: " Shaped for Morning Rituals",
    description:
      "Weighted mugs, chai cups, and espresso tumblers with organic lead-free glazes that retain warmth beautifully.",
    cta: { label: "Shop Drinkware", to: "/product?sort_by=featured" },
    secondaryCta: { label: "Explore All Pieces", to: "/product" },
  },
  {
    id: 3,
    eyebrow: "Studio Table Curations",
    subtitle: "BEST SELLERS",
    titlePrefix: "Curated ",
    titleAccent: "Serveware",
    titleSuffix: " Crafted to Center the Table",
    description:
      "Hand-thrown platters, katori duos, and deep serving bowls designed for effortless hosting and gifting.",
    cta: { label: "Shop Serveware", to: "/product?sort_by=popular" },
    secondaryCta: { label: "Explore All Pieces", to: "/product" },
  },
];

const TRUST_POINTS = ["Kiln-Fired at 1200°C", "Lead-Free Glazes", "Pan-India Insured Dispatch"];

const AUTOPLAY_MS = 5200;

const Hero = () => {
  const sectionRef = useRef(null);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const config = usePublicConfig();

  const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const next = useCallback(() => setCurrent((c) => (c + 1) % SLIDES.length), []);
  const prev = useCallback(() => setCurrent((c) => (c - 1 + SLIDES.length) % SLIDES.length), []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;
    const onEnter = () => setPaused(true);
    const onLeave = () => setPaused(false);
    el.addEventListener("mouseenter", onEnter);
    el.addEventListener("mouseleave", onLeave);
    el.addEventListener("focusin", onEnter);
    el.addEventListener("focusout", onLeave);
    return () => {
      el.removeEventListener("mouseenter", onEnter);
      el.removeEventListener("mouseleave", onLeave);
      el.removeEventListener("focusin", onEnter);
      el.removeEventListener("focusout", onLeave);
    };
  }, []);

  useEffect(() => {
    if (paused || reduceMotion) return undefined;
    const timer = setInterval(next, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [paused, reduceMotion, next]);

  return (
    <section
      ref={sectionRef}
      className="relative w-full overflow-hidden bg-[#FAF6F0] py-10 md:py-14"
      aria-roledescription="carousel"
      aria-label="Featured Ceramicry collections"
    >
      {/* Subtle Logo-Matched Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-20 h-80 w-80 rounded-full bg-[#E3C79B]/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-20 h-96 w-96 rounded-full bg-[#A9512A]/12 blur-3xl"
      />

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
              <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-10 px-6 md:px-14 lg:flex-row">
                {/* Left Editorial Copy */}
                <div className="order-2 w-full text-left lg:order-1 lg:w-1/2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#E3C79B] bg-white/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#A9512A] shadow-sm">
                    <Sparkles className="h-3.5 w-3.5 text-[#A9512A]" aria-hidden="true" />
                    <span>{slide.eyebrow}</span>
                  </div>

                  <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-[#4E3122]/60">
                    {slide.subtitle}
                  </p>

                  <h2 className="mt-2.5 text-4xl font-extrabold leading-[1.08] tracking-tight text-[#4E3122] md:text-5xl lg:text-[3.4rem]">
                    {slide.titlePrefix}
                    <span className="font-serif italic font-normal text-[#A9512A]">{slide.titleAccent}</span>
                    {slide.titleSuffix}
                  </h2>

                  <p className="mt-5 max-w-xl text-base leading-relaxed text-[#4E3122]/75 md:text-lg">
                    {slide.description}
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-3.5">
                    <Link
                      to={slide.cta.to}
                      tabIndex={idx === current ? 0 : -1}
                      className="group inline-flex items-center gap-2.5 rounded-full bg-[#A9512A] px-7 py-3.5 text-sm font-semibold text-[#FAF6F0] shadow-lg shadow-[#4E3122]/15 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#924320] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4E3122]"
                    >
                      <span>{slide.cta.label}</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>

                    <Link
                      to={slide.secondaryCta.to}
                      tabIndex={idx === current ? 0 : -1}
                      className="inline-flex items-center gap-2 rounded-full border border-[#4E3122]/20 bg-white/80 px-6 py-3.5 text-sm font-semibold text-[#4E3122] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#A9512A]/40 hover:bg-white"
                    >
                      <span>{slide.secondaryCta.label}</span>
                    </Link>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#4E3122]/75">
                    {TRUST_POINTS.map((point) => (
                      <span key={point} className="inline-flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#A9512A]" aria-hidden="true" />
                        {point}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right Ceramic Studio Hero Visual */}
                <div className="relative order-1 flex w-full justify-center lg:order-2 lg:w-1/2 lg:pl-8">
                  <div className="relative w-full max-w-lg">
                    <div className="overflow-hidden rounded-3xl border border-[#E3C79B]/70 bg-white p-2 shadow-2xl shadow-[#4E3122]/15">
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
                          className="h-[300px] w-full rounded-2xl object-cover transition-transform duration-700 hover:scale-[1.03] md:h-[460px] lg:h-[520px]"
                        />
                      </picture>
                    </div>

                    {/* Top-Left Craft Spec Pill */}
                    <div className="animate-fadeInUp absolute -left-3 top-6 rounded-2xl border border-[#E3C79B] bg-[#FAF6F0] px-4 py-2.5 shadow-lg shadow-[#4E3122]/12">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#A9512A]">Kiln Fired</p>
                      <p className="text-xs font-extrabold text-[#4E3122]">1200°C Stoneware</p>
                    </div>

                    {/* Bottom-Right Free Delivery Badge */}
                    <div className="animate-pulse-slow absolute -bottom-4 -right-3 flex h-24 w-24 items-center justify-center rounded-full border-4 border-[#FAF6F0] bg-[#4E3122] text-[#FAF6F0] shadow-xl shadow-[#4E3122]/25">
                      <span className="text-center text-[11px] font-bold leading-tight">
                        FREE SHIPPING
                        <br />
                        <span className="text-[#E3C79B]">{formatINR(config?.free_shipping_threshold ?? 10000)}+</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Controls & Slide Dots */}
      <div className="mx-auto mt-10 flex max-w-7xl items-center justify-center gap-4 px-6">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous slide"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E3C79B] bg-white text-[#4E3122] shadow-sm transition-colors hover:border-[#A9512A] hover:text-[#A9512A]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center space-x-2.5">
          {SLIDES.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setCurrent(index)}
              aria-label={`Show slide ${index + 1}: ${slide.titleAccent}`}
              aria-current={index === current}
              className={`h-2.5 rounded-full transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4E3122] ${
                index === current ? "w-8 bg-[#A9512A]" : "w-2.5 bg-[#E3C79B] hover:bg-[#A9512A]/60"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={next}
          aria-label="Next slide"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E3C79B] bg-white text-[#4E3122] shadow-sm transition-colors hover:border-[#A9512A] hover:text-[#A9512A]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};

export default Hero;
