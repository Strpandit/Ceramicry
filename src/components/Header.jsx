import React, { useState, useEffect, useContext, useCallback } from "react";
import { ShoppingCart, User, Menu, X, ChevronDown, Plus, Minus, Bell, LifeBuoy } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { UserContext } from "../context/UserContext";
import { useCart } from "../context/CartContext";
import api from "../components/Api";
import SearchBar from "../components/SearchBar";
import { subscribeNotifications } from "../utils/notificationCable";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState({});
  const [openCategories, setOpenCategories] = useState({});
  const [activeCategory, setActiveCategory] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const navigate = useNavigate();
  const { user } = useContext(UserContext);
  const { totalItems } = useCart();

  useEffect(() => {
    if (!user) {
      setUnreadNotifications(0);
      return undefined;
    }
    api
      .get("notifications", { params: { per_page: 1 } })
      .then((res) => setUnreadNotifications(res.data?.unread_count || 0))
      .catch(() => {});

    return subscribeNotifications((msg) => {
      if (typeof msg.unread_count === "number") {
        setUnreadNotifications(msg.unread_count);
      } else {
        setUnreadNotifications((c) => c + 1);
      }
    });
  }, [user]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.get("categories");
        setCategories(res.data?.data || []);
      } catch {
        setCategories([]);
      }
    };
    fetchCategories();
  }, []);

  const fetchSubcategories = useCallback(
    async (slug) => {
      if (subcategories[slug]) return;
      try {
        const res = await api.get(`categories/${slug}/subcategories`);
        setSubcategories((prev) => ({
          ...prev,
          [slug]: res.data?.data || [],
        }));
      } catch {
        setSubcategories((prev) => ({ ...prev, [slug]: [] }));
      }
    },
    [subcategories]
  );

  const toggleCategory = (slug) => {
    setOpenCategories((prev) => ({ ...prev, [slug]: !prev[slug] }));
    if (!openCategories[slug]) {
      fetchSubcategories(slug);
    }
  };

  const fetchSearchSuggestions = useCallback(async (search) => {
    const res = await api.get("products/suggestions", { params: { q: search } });
    return res.data?.data || { products: [], categories: [], subcategories: [] };
  }, []);

  const handleSuggestionSelect = useCallback(
    (entry) => {
      setIsMenuOpen(false);
      if (entry?.type === "product" && entry.item?.slug) {
        navigate(`/product/${entry.item.slug}`);
      } else if (entry?.type === "category" && entry.item?.slug) {
        navigate(`/product?category=${encodeURIComponent(entry.item.slug)}`);
      } else if (entry?.type === "subcategory" && entry.item?.slug) {
        const cat = entry.item.category_slug ? `category=${encodeURIComponent(entry.item.category_slug)}&` : "";
        navigate(`/product?${cat}subcategory=${encodeURIComponent(entry.item.slug)}`);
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

  const supportPhone = process.env.REACT_APP_SUPPORT_PHONE || "+91 99900-21009";

  return (
    <header className="sticky top-0 z-50 bg-white shadow-md">
      <div className="flex justify-between items-center px-6 py-2 text-sm text-gray-600 border-b bg-white">
        <span>Free shipping on orders above ₹10,000</span>
        <div className="flex items-center space-x-4">
          <span className="hidden sm:inline">Customer Service: {supportPhone}</span>
          <Link to={user ? "/support" : "/contact"} className="hidden md:inline-flex items-center gap-1 hover:text-black">
            <LifeBuoy size={14} />
            <span>Help &amp; Support</span>
          </Link>
          <button
            onClick={() => navigate(user ? "/user-profile" : "/login")}
            className="hidden lg:flex items-center space-x-1 hover:text-black"
          >
            <User size={16} />
            <span>{user ? user.full_name?.split(" ")[0] || "Account" : "Sign In"}</span>
          </button>
        </div>
      </div>

      <div className="flex justify-between items-center px-6 py-3 bg-white gap-4">
        <NavLink to="/" className="cursor-pointer flex-shrink-0">
          <img src="/logo.png" alt="Ceramicry" className="h-12 w-auto object-contain" />
        </NavLink>

        <nav className="hidden lg:flex space-x-6 ml-4 relative">
          {categories.map((cat) => (
            <div
              key={cat.slug}
              className="relative"
              onMouseEnter={() => {
                setActiveCategory(cat.slug);
                fetchSubcategories(cat.slug);
              }}
              onMouseLeave={() => setActiveCategory(null)}
            >
              <Link
                to={`/product?category=${encodeURIComponent(cat.slug)}`}
                className="cursor-pointer flex items-center space-x-1 text-gray-700 hover:text-black transition-colors duration-200 py-1"
              >
                <span>{cat.name}</span>
                <ChevronDown className="w-4 h-4" />
              </Link>

              {activeCategory === cat.slug && subcategories[cat.slug]?.length > 0 && (
                <div className="absolute top-full left-0 w-52 bg-white shadow-lg rounded-lg border border-gray-200 z-50 py-1">
                  {subcategories[cat.slug].map((sub) => (
                    <Link
                      key={sub.slug}
                      to={`/product?category=${encodeURIComponent(cat.slug)}&subcategory=${encodeURIComponent(sub.slug)}`}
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

        <div className="flex items-center space-x-4 flex-1 justify-end max-w-md">
          <div className="hidden md:block relative w-full">
            <SearchBar
              placeholder="Search products, materials, categories..."
              fetchSuggestions={fetchSearchSuggestions}
              onSelect={handleSuggestionSelect}
              onEnter={handleSearchEnter}
            />
          </div>

          {user && (
            <Link to="/notifications" className="relative p-1.5 text-gray-700 hover:text-black transition-colors" aria-label="Notifications">
              <Bell size={21} />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[10px] font-bold rounded-full min-w-[17px] h-[17px] px-1 flex items-center justify-center">
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              )}
            </Link>
          )}

          <Link to="/cart" className="relative p-1.5 text-gray-700 hover:text-black transition-colors">
            <ShoppingCart size={22} />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 bg-gray-900 text-white text-[11px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">
                {totalItems > 99 ? "99+" : totalItems}
              </span>
            )}
          </Link>

          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle Menu"
            className="lg:hidden text-gray-800 p-1 hover:bg-gray-100 rounded"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setIsMenuOpen(false)}
        />
      )}

      <div
        className={`fixed top-0 right-0 h-full w-80 bg-white shadow-xl transform transition-transform duration-300 z-50 lg:hidden flex flex-col ${
          isMenuOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex justify-between items-center p-4 border-b">
          <span className="text-lg font-semibold">Menu</span>
          <button onClick={() => setIsMenuOpen(false)} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-6 h-6 text-gray-800" />
          </button>
        </div>

        <div className="p-4 border-b md:hidden">
          <SearchBar
            placeholder="Search products..."
            fetchSuggestions={fetchSearchSuggestions}
            onSelect={handleSuggestionSelect}
            onEnter={handleSearchEnter}
          />
        </div>

        <nav className="flex flex-col p-4 space-y-1 overflow-y-auto flex-1">
          {categories.map((cat) => (
            <div key={cat.slug} className="flex flex-col">
              <button
                onClick={() => toggleCategory(cat.slug)}
                className="flex justify-between items-center py-3 px-2 w-full text-left border-b border-gray-100 text-gray-700 hover:text-black hover:bg-gray-50 transition-colors duration-200"
              >
                <span>{cat.name}</span>
                {openCategories[cat.slug] ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </button>

              {openCategories[cat.slug] && subcategories[cat.slug]?.length > 0 && (
                <div className="flex flex-col ml-4 mt-1 space-y-1">
                  {subcategories[cat.slug].map((sub) => (
                    <Link
                      key={sub.slug}
                      to={`/product?category=${encodeURIComponent(cat.slug)}&subcategory=${encodeURIComponent(sub.slug)}`}
                      onClick={() => setIsMenuOpen(false)}
                      className="py-2 px-2 text-gray-600 hover:text-black hover:bg-gray-50 rounded"
                    >
                      {sub.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t mt-auto">
          <button
            onClick={() => {
              setIsMenuOpen(false);
              navigate(user ? "/user-profile" : "/login");
            }}
            className="flex items-center space-x-2 text-gray-700 hover:text-black transition-colors duration-200"
          >
            <User size={20} />
            <span>{user ? "My Account" : "Sign In"}</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
