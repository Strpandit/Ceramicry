import { useState, useEffect, useContext, useCallback } from "react";
import { ShoppingCart, User, Menu, X, ChevronDown, Plus, Minus, Bell, LifeBuoy } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { UserContext } from "../context/UserContext";
import { useCart } from "../context/CartContext";
import api, { metaOf, unwrap } from "../components/Api";
import SearchBar from "../components/SearchBar";
import { subscribeNotifications } from "../utils/notificationCable";
import { categoryPath, useCategories, usePublicConfig } from "../lib/catalog";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openCategories, setOpenCategories] = useState({});
  const [activeCategory, setActiveCategory] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const navigate = useNavigate();
  const { user } = useContext(UserContext);
  const { totalItems } = useCart();
  const categories = useCategories();
  const config = usePublicConfig();

  useEffect(() => {
    if (!user) {
      setUnreadNotifications(0);
      return undefined;
    }
    api
      .get("notifications", { params: { per_page: 1 } })
      .then((res) => setUnreadNotifications(metaOf(res).unread_count || 0))
      .catch(() => {});

    return subscribeNotifications((msg) => {
      if (typeof msg.unread_count === "number") setUnreadNotifications(msg.unread_count);
      else setUnreadNotifications((c) => c + 1);
    });
  }, [user]);

  const fetchSearchSuggestions = useCallback(async (search) => {
    const res = await api.get("products/suggestions", { params: { q: search } });
    return unwrap(res) || { products: [], categories: [], subcategories: [] };
  }, []);

  const handleSuggestionSelect = useCallback(
    (entry) => {
      setIsMenuOpen(false);
      if (entry?.type === "product" && entry.item?.slug) navigate(`/product/${entry.item.slug}`);
      else if (entry?.type === "category" && entry.item?.slug) navigate(categoryPath(entry.item.slug));
      else if (entry?.type === "subcategory" && entry.item?.slug && entry.item.category_slug) {
        navigate(categoryPath(entry.item.category_slug, entry.item.slug));
      } else {
        const text = entry?.item?.name || entry?.name || "";
        if (text) navigate(`/product?search=${encodeURIComponent(text)}`);
      }
    },
    [navigate]
  );

  const handleSearchEnter = useCallback(
    (query) => {
      setIsMenuOpen(false);
      navigate(`/product?search=${encodeURIComponent(query)}`);
    },
    [navigate]
  );

  const supportPhone = config?.support_phone || import.meta.env.REACT_APP_SUPPORT_PHONE || "+91 99900-21009";

  return (
    <header className="sticky top-0 z-50 border-b border-[#E3C79B]/50 bg-white/95 shadow-sm backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-[#E3C79B]/35 bg-[#FAF6F0]/70 px-6 py-1.5 text-xs text-[#4E3122]/80">
        <span className="font-medium tracking-wide">
          Artisanal Ceramic Tableware &bull; Pan-India Shiprocket Delivery
        </span>
        <div className="flex items-center space-x-4">
          <a
            href={`tel:${supportPhone.replace(/[^+\d]/g, "")}`}
            className="hidden transition-colors hover:text-[#A9512A] sm:inline"
          >
            Customer Service: {supportPhone}
          </a>
          <Link
            to={user ? "/support" : "/contact"}
            className="hidden items-center gap-1 transition-colors hover:text-[#A9512A] md:inline-flex"
          >
            <LifeBuoy size={14} aria-hidden="true" />
            <span>Help &amp; Support</span>
          </Link>
          <button
            type="button"
            onClick={() => navigate(user ? "/user-profile" : "/login")}
            className="hidden items-center space-x-1 font-semibold text-[#4E3122] transition-colors hover:text-[#A9512A] lg:flex"
          >
            <User size={15} aria-hidden="true" />
            <span>{user ? user.full_name?.split(" ")[0] || "Account" : "Sign In"}</span>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 bg-white px-6 py-3">
        <NavLink to="/" className="flex-shrink-0" aria-label="Ceramicry home">
          <img src="/logo.png" alt="Ceramicry" width="57" height="48" className="h-12 w-auto object-contain" />
        </NavLink>

        <nav className="relative ml-4 hidden space-x-6 lg:flex" aria-label="Product categories">
          {categories.map((cat) => (
            /* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- hover/focus container for dropdown menu */
            <div
              key={cat.slug}
              className="relative"
              onMouseEnter={() => setActiveCategory(cat.slug)}
              onMouseLeave={() => setActiveCategory(null)}
              onFocus={() => setActiveCategory(cat.slug)}
            >
              <Link
                to={categoryPath(cat.slug)}
                aria-haspopup={cat.subcategories?.length > 0 ? "true" : undefined}
                aria-expanded={activeCategory === cat.slug}
                className="flex items-center space-x-1 py-1 text-sm font-bold uppercase tracking-wider text-[#4E3122] transition-colors duration-200 hover:text-[#A9512A]"
              >
                <span>{cat.name}</span>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </Link>

              {activeCategory === cat.slug && cat.subcategories?.length > 0 && (
                <div className="absolute left-0 top-full z-50 w-52 rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                  {cat.subcategories.map((sub) => (
                    <Link
                      key={sub.slug}
                      to={categoryPath(cat.slug, sub.slug)}
                      onClick={() => setActiveCategory(null)}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      {sub.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="flex max-w-md flex-1 items-center justify-end space-x-4">
          <div className="relative hidden w-full md:block">
            <SearchBar
              placeholder="Search products, materials, categories..."
              fetchSuggestions={fetchSearchSuggestions}
              onSelect={handleSuggestionSelect}
              onEnter={handleSearchEnter}
            />
          </div>

          {user && (
            <Link
              to="/notifications"
              className="relative p-1.5 text-gray-700 transition-colors hover:text-black"
              aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ""}`}
            >
              <Bell size={21} aria-hidden="true" />
              {unreadNotifications > 0 && (
                <span className="absolute -right-1 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              )}
            </Link>
          )}

          <Link
            to="/cart"
            className="relative p-1.5 text-[#4E3122] transition-colors hover:text-[#A9512A]"
            aria-label={`Cart${totalItems ? `, ${totalItems} items` : ""}`}
          >
            <ShoppingCart size={22} aria-hidden="true" />
            {totalItems > 0 && (
              <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#A9512A] px-1 text-[11px] font-bold text-[#FAF6F0]">
                {totalItems > 99 ? "99+" : totalItems}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            className="rounded p-1 text-gray-800 hover:bg-gray-100 lg:hidden"
          >
            {isMenuOpen ? (
              <X className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Menu className="h-6 w-6" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
          onClick={() => setIsMenuOpen(false)}
        />
      )}

      <div
        id="mobile-menu"
        aria-hidden={!isMenuOpen}
        className={`fixed right-0 top-0 z-50 flex h-full w-80 transform flex-col bg-white shadow-xl transition-transform duration-300 lg:hidden ${
          isMenuOpen ? "translate-x-0" : "invisible translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b p-4">
          <span className="text-lg font-semibold">Menu</span>
          <button
            type="button"
            onClick={() => setIsMenuOpen(false)}
            className="rounded p-1 hover:bg-gray-100"
            aria-label="Close menu"
          >
            <X className="h-6 w-6 text-gray-800" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b p-4 md:hidden">
          <SearchBar
            placeholder="Search products..."
            fetchSuggestions={fetchSearchSuggestions}
            onSelect={handleSuggestionSelect}
            onEnter={handleSearchEnter}
          />
        </div>

        <nav className="flex flex-1 flex-col space-y-1 overflow-y-auto p-4" aria-label="Mobile categories">
          {categories.map((cat) => (
            <div key={cat.slug} className="flex flex-col">
              <button
                type="button"
                aria-expanded={!!openCategories[cat.slug]}
                onClick={() => setOpenCategories((prev) => ({ ...prev, [cat.slug]: !prev[cat.slug] }))}
                className="flex w-full items-center justify-between border-b border-gray-100 px-2 py-3 text-left text-gray-700 transition-colors duration-200 hover:bg-gray-50 hover:text-black"
              >
                <span>{cat.name}</span>
                {openCategories[cat.slug] ? (
                  <Minus className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {openCategories[cat.slug] && (
                <div className="ml-4 mt-1 flex flex-col space-y-1">
                  <Link
                    to={categoryPath(cat.slug)}
                    onClick={() => setIsMenuOpen(false)}
                    className="rounded px-2 py-2 font-medium text-gray-700 hover:bg-gray-50"
                  >
                    All {cat.name}
                  </Link>
                  {cat.subcategories?.map((sub) => (
                    <Link
                      key={sub.slug}
                      to={categoryPath(cat.slug, sub.slug)}
                      onClick={() => setIsMenuOpen(false)}
                      className="rounded px-2 py-2 text-gray-600 hover:bg-gray-50 hover:text-black"
                    >
                      {sub.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="mt-auto border-t p-4">
          <button
            type="button"
            onClick={() => {
              setIsMenuOpen(false);
              navigate(user ? "/user-profile" : "/login");
            }}
            className="flex items-center space-x-2 text-gray-700 transition-colors duration-200 hover:text-black"
          >
            <User size={20} aria-hidden="true" />
            <span>{user ? "My Account" : "Sign In"}</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
