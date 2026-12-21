import { Link } from "react-router-dom";
import { Facebook, Instagram, Linkedin, Mail, Phone, MapPin } from "lucide-react";
import XIcon from "./common/XIcon";
import { usePublicConfig } from "../lib/catalog";

// The developer's profiles, shown as small icon buttons next to the credit line.
const DEVELOPER_LINKS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/company/preview-tax", Icon: Linkedin },
  { label: "Instagram", href: "https://www.instagram.com/preview_tax", Icon: Instagram },
  { label: "X", href: "https://x.com/preview_tax", Icon: XIcon },
];

const Footer = () => {
  const config = usePublicConfig();
  const supportEmail = config?.support_email || "ceramicry@gmail.com";
  const supportPhone = config?.support_phone || "+91 99900-21009";
  const address = config?.address || "H-105, Street No. 13, Jai Prakash Nagar, Ghonda, Delhi-110053";

  const footerLinks = {
    "Quick Links": [
      { name: "About Us", href: "/about" },
      { name: "Contact Us", href: "/contact" },
      { name: "Help & Support", href: "/support" },
      { name: "Returns & Refunds", href: "/returns" },
      { name: "Shipping & Returns", href: "/shipping-return" },
    ],
    Collections: [
      { name: "Dinnerware", href: "/category/dinnerware" },
      { name: "Drinkware", href: "/category/drinkware" },
      { name: "Serveware", href: "/category/serveware" },
      { name: "Complete Sets", href: "/category/sets" },
    ],
  };

  return (
    <footer className="bg-gradient-to-b from-[#FAF6F0] via-[#F4E9D8] to-[#EBDCBF] px-3 py-14 text-[#4E3122] sm:px-6 lg:px-10">
      <div className="mx-auto flex max-w-[86rem] items-center justify-center gap-4 xl:gap-8">
        {/* Left Table Setting: Artisanal Dinner Fork */}
        <div
          aria-hidden="true"
          className="hidden select-none flex-col items-center justify-center rounded-full border border-[#E3C79B]/70 bg-[#FAF6F0]/75 px-3 py-6 shadow-md lg:flex"
        >
          <svg viewBox="0 0 64 260" className="h-56 w-11 drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Fork Tines */}
            <path d="M18 12V68M27 12V68M37 12V68M46 12V68" stroke="#4E3122" strokeWidth="4" strokeLinecap="round" />
            {/* Fork Shoulder & Neck */}
            <path d="M16 64C16 84 26 90 29 98V132H35V98C38 90 48 84 48 64H16Z" fill="#4E3122" />
            {/* Ceramic Terracotta Handle */}
            <rect x="24" y="130" width="16" height="114" rx="8" fill="#A9512A" />
            <rect x="27" y="138" width="4" height="96" rx="2" fill="#E3C79B" fillOpacity="0.45" />
          </svg>
        </div>

        {/* Centerpiece Ceramic Dinner Plate */}
        <div className="w-full max-w-5xl rounded-[2.75rem] border-[8px] border-[#DFC496] bg-gradient-to-b from-[#FCF8F0] via-[#F2E3C9] to-[#E6CFA8] p-2.5 shadow-[0_30px_70px_-15px_rgba(78,49,34,0.32)] sm:p-4 lg:rounded-[11rem]">
          {/* Glazed Rim Accent Ring */}
          <div className="rounded-[2.25rem] border-2 border-[#A9512A]/45 p-1.5 lg:rounded-[10rem]">
            {/* Inner Sunken Porcelain Plate Well */}
            <div className="rounded-[1.9rem] bg-[#FFFCF7] px-4 py-7 shadow-[inset_0_12px_32px_rgba(78,49,34,0.12),inset_0_2px_6px_rgba(78,49,34,0.08)] sm:px-10 sm:py-9 lg:rounded-[9.25rem]">
              {/* Top Row: Three Ceramic Katori Bowls */}
              <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-3">
                {/* Left Katori: Quick Links */}
                <div className="flex flex-col items-center justify-center rounded-[2.5rem] border-[3px] border-[#E3C79B] bg-gradient-to-b from-white to-[#FAF4E8] px-6 py-5 text-center shadow-[0_8px_18px_rgba(78,49,34,0.08),inset_0_4px_12px_rgba(78,49,34,0.07)]">
                  <h3 className="mb-3 border-b border-[#E3C79B] pb-1.5 text-xs font-extrabold uppercase tracking-[0.22em] text-[#A9512A]">
                    Quick Links
                  </h3>
                  <ul className="space-y-2">
                    {footerLinks["Quick Links"].map((link) => (
                      <li key={link.name}>
                        <Link
                          to={link.href}
                          className="text-sm font-medium text-[#4E3122]/85 transition-colors hover:text-[#A9512A]"
                        >
                          {link.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Center Main Katori: Brand Serving Bowl */}
                <div className="flex flex-col items-center justify-between rounded-[2.75rem] border-[3px] border-[#A9512A]/45 bg-gradient-to-b from-[#FAF5EB] to-white px-6 py-6 text-center shadow-[0_12px_24px_rgba(169,81,42,0.12),inset_0_4px_14px_rgba(78,49,34,0.08)]">
                  <div className="flex flex-col items-center">
                    <div className="mb-2.5 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#E3C79B] bg-white p-2 shadow-sm">
                      <img src="/logo.png" alt="Ceramicry" className="h-full w-full object-contain" />
                    </div>
                    <h2 className="text-xl font-extrabold tracking-tight text-[#4E3122]">Ceramicry</h2>
                    <span className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#A9512A]">
                      Artisanal Stoneware
                    </span>
                    <p className="mt-3 text-xs leading-relaxed text-[#4E3122]/75">
                      Handcrafted dinnerware &amp; serveware since 2017, kiln-fired and safely shipped across India.
                    </p>
                  </div>

                  {/* Coaster Social Buttons */}
                  <div className="mt-4 flex items-center justify-center gap-2.5">
                    <a
                      href="https://www.facebook.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E3C79B] bg-white text-[#4E3122] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#A9512A] hover:bg-[#A9512A] hover:text-[#FAF6F0]"
                      aria-label="Facebook"
                    >
                      <Facebook size={15} aria-hidden="true" />
                    </a>
                    <a
                      href="https://www.instagram.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E3C79B] bg-white text-[#4E3122] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#A9512A] hover:bg-[#A9512A] hover:text-[#FAF6F0]"
                      aria-label="Instagram"
                    >
                      <Instagram size={15} aria-hidden="true" />
                    </a>
                    <a
                      href="https://www.twitter.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E3C79B] bg-white text-[#4E3122] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#A9512A] hover:bg-[#A9512A] hover:text-[#FAF6F0]"
                      aria-label="X"
                    >
                      <XIcon size={15} aria-hidden="true" />
                    </a>
                  </div>
                </div>

                {/* Right Katori: Collections */}
                <div className="flex flex-col items-center justify-center rounded-[2.5rem] border-[3px] border-[#E3C79B] bg-gradient-to-b from-white to-[#FAF4E8] px-6 py-5 text-center shadow-[0_8px_18px_rgba(78,49,34,0.08),inset_0_4px_12px_rgba(78,49,34,0.07)]">
                  <h3 className="mb-3 border-b border-[#E3C79B] pb-1.5 text-xs font-extrabold uppercase tracking-[0.22em] text-[#A9512A]">
                    Collections
                  </h3>
                  <ul className="space-y-2">
                    {footerLinks.Collections.map((link) => (
                      <li key={link.name}>
                        <Link
                          to={link.href}
                          className="text-sm font-medium text-[#4E3122]/85 transition-colors hover:text-[#A9512A]"
                        >
                          {link.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Lower Oval Chutney / Dip Bowl: Stay Connected */}
              <div className="mx-auto mt-5 max-w-3xl rounded-[2rem] border-[3px] border-[#E3C79B] bg-gradient-to-r from-[#FAF5EB] via-white to-[#FAF5EB] px-6 py-4 shadow-[0_6px_16px_rgba(78,49,34,0.07),inset_0_3px_10px_rgba(78,49,34,0.06)] sm:rounded-full">
                <div className="flex flex-col items-center justify-center gap-3 text-xs text-[#4E3122]/85 lg:flex-row lg:gap-6">
                  <a
                    href={`mailto:${supportEmail}`}
                    className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[#A9512A]"
                  >
                    <Mail size={14} className="flex-shrink-0 text-[#A9512A]" aria-hidden="true" />
                    <span className="whitespace-nowrap">{supportEmail}</span>
                  </a>
                  <span aria-hidden="true" className="hidden text-[#E3C79B] lg:inline">
                    &bull;
                  </span>
                  <a
                    href={`tel:${supportPhone.replace(/[^+\d]/g, "")}`}
                    className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[#A9512A]"
                  >
                    <Phone size={14} className="flex-shrink-0 text-[#A9512A]" aria-hidden="true" />
                    <span className="whitespace-nowrap">{supportPhone}</span>
                  </a>
                  <span aria-hidden="true" className="hidden text-[#E3C79B] lg:inline">
                    &bull;
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-center lg:text-left">
                    <MapPin size={14} className="flex-shrink-0 text-[#A9512A]" aria-hidden="true" />
                    <span>{address}</span>
                  </span>
                </div>
              </div>

              {/* Miniature Horizontal Dessert Spoon Accent */}
              <div aria-hidden="true" className="my-4 flex justify-center">
                <svg
                  viewBox="0 0 220 24"
                  className="h-5 w-44 opacity-80"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <ellipse cx="32" cy="12" rx="22" ry="9" fill="#E3C79B" stroke="#4E3122" strokeWidth="1.5" />
                  <rect x="53" y="10" width="70" height="4" rx="2" fill="#4E3122" />
                  <rect x="120" y="7" width="84" height="10" rx="5" fill="#A9512A" />
                </svg>
              </div>

              {/* Platter Bottom Rim Legal Strip */}
              <div className="flex flex-col items-center justify-center gap-2 text-center text-xs text-[#4E3122]/75">
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                  <Link to="/privacy-policy" className="transition-colors hover:text-[#A9512A]">
                    Privacy Policy
                  </Link>
                  <span aria-hidden="true" className="text-[#E3C79B]">
                    &bull;
                  </span>
                  <Link to="/terms-conditions" className="transition-colors hover:text-[#A9512A]">
                    Terms of Service
                  </Link>
                  <span aria-hidden="true" className="text-[#E3C79B]">
                    &bull;
                  </span>
                  <Link to="/legal/cancellation-policy" className="transition-colors hover:text-[#A9512A]">
                    Cancellation Policy
                  </Link>
                  <span aria-hidden="true" className="text-[#E3C79B]">
                    &bull;
                  </span>
                  <Link to="/legal/grievance-redressal" className="transition-colors hover:text-[#A9512A]">
                    Grievance Redressal
                  </Link>
                  <span aria-hidden="true" className="text-[#E3C79B]">
                    &bull;
                  </span>
                  <Link to="/cookies-policy" className="transition-colors hover:text-[#A9512A]">
                    Cookie Policy
                  </Link>
                  <span aria-hidden="true" className="text-[#E3C79B]">
                    &bull;
                  </span>
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new Event("consent:open"))}
                    className="font-medium transition-colors hover:text-[#A9512A]"
                  >
                    Cookie Settings
                  </button>
                </div>
                <p className="font-semibold text-[#4E3122]">
                  &copy; {new Date().getFullYear()} Ceramicry. All Rights Reserved.
                </p>
                <div className="mt-2 flex flex-col items-center gap-2 text-xs">
                  <span>
                    Developed by <span className="font-semibold text-[#4E3122]">Previewtax Private Limited</span>
                  </span>
                  <div className="flex items-center gap-2">
                    {DEVELOPER_LINKS.map(({ label, href, Icon }) => (
                      <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Previewtax Private Limited on ${label}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E3C79B] bg-white text-[#4E3122] transition-colors hover:border-[#A9512A] hover:bg-[#A9512A] hover:text-[#FAF6F0]"
                      >
                        <Icon size={13} aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Table Setting: Artisanal Knife & Spoon */}
        <div
          aria-hidden="true"
          className="hidden select-none items-center justify-center gap-1 rounded-full border border-[#E3C79B]/70 bg-[#FAF6F0]/75 px-3 py-6 shadow-md lg:flex"
        >
          {/* Dinner Knife */}
          <svg viewBox="0 0 40 260" className="h-56 w-7 drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 12C28 24 30 74 26 128H15C14 82 14 28 20 12Z" fill="#4E3122" />
            <rect x="13" y="128" width="15" height="116" rx="7.5" fill="#A9512A" />
            <rect x="16" y="136" width="3.5" height="98" rx="1.75" fill="#E3C79B" fillOpacity="0.45" />
          </svg>
          {/* Dinner Spoon */}
          <svg viewBox="0 0 56 260" className="h-56 w-9 drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="28" cy="44" rx="16" ry="28" fill="#4E3122" />
            <ellipse cx="28" cy="42" rx="10" ry="20" fill="#E3C79B" fillOpacity="0.22" />
            <rect x="25" y="70" width="6" height="62" rx="3" fill="#4E3122" />
            <rect x="20" y="130" width="16" height="114" rx="8" fill="#A9512A" />
            <rect x="23" y="138" width="4" height="96" rx="2" fill="#E3C79B" fillOpacity="0.45" />
          </svg>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
