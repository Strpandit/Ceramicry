import { useState, useEffect, useRef } from "react";
import { Search, X, Tag, ArrowUpRight } from "lucide-react";

const SearchBar = ({ placeholder = "Search ceramics, dinnerware, mugs...", onSelect, fetchSuggestions, onEnter }) => {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState({ products: [], categories: [], subcategories: [] });
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions({ products: [], categories: [], subcategories: [] });
      setShowSuggestions(false);
      return;
    }

    setShowSuggestions(true);
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const result = await fetchSuggestions(trimmed);
        if (Array.isArray(result)) {
          setSuggestions({ products: result, categories: [], subcategories: [] });
        } else {
          setSuggestions({
            products: result?.products || [],
            categories: result?.categories || [],
            subcategories: result?.subcategories || [],
          });
        }
      } catch {
        setSuggestions({ products: [], categories: [], subcategories: [] });
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, fetchSuggestions]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const flatItems = [
    ...suggestions.categories.map((c) => ({ type: "category", item: c })),
    ...suggestions.subcategories.map((s) => ({ type: "subcategory", item: s })),
    ...suggestions.products.map((p) => ({ type: "product", item: p })),
  ];

  const handleSelectEntry = (entry) => {
    setQuery("");
    setSuggestions({ products: [], categories: [], subcategories: [] });
    setShowSuggestions(false);
    setActiveIndex(-1);
    if (onSelect) onSelect(entry);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev < flatItems.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : flatItems.length - 1));
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && flatItems[activeIndex]) {
        handleSelectEntry(flatItems[activeIndex]);
      } else if (onEnter && query.trim()) {
        setShowSuggestions(false);
        onEnter(query.trim());
        setQuery("");
      }
    }
  };

  const handleClear = () => {
    setQuery("");
    setSuggestions({ products: [], categories: [], subcategories: [] });
    setShowSuggestions(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const hasResults = flatItems.length > 0;

  return (
    <div ref={containerRef} className="relative w-full">
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-label={placeholder}
        aria-expanded={showSuggestions}
        aria-autocomplete="list"
        aria-controls="search-suggestions"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="w-full pr-9 py-2 pl-10 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-700 focus:border-transparent bg-gray-50 focus:bg-white transition-colors"
        onFocus={() => query.trim() && setShowSuggestions(true)}
        autoComplete="off"
      />
      <Search className="absolute left-3 top-2.5 text-gray-400 pointer-events-none" size={18} />
      {query && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute right-2.5 top-2 text-gray-400 hover:text-gray-700"
        >
          <X size={18} />
        </button>
      )}

      {showSuggestions && (
        <div
          id="search-suggestions"
          role="listbox"
          className="absolute z-50 w-full bg-white border border-gray-200 mt-1.5 rounded-xl shadow-xl max-h-96 overflow-auto"
        >
          {loading ? (
            <div className="px-4 py-3 text-sm text-gray-500">Searching catalog...</div>
          ) : hasResults ? (
            <div className="py-1">
              {(suggestions.categories.length > 0 || suggestions.subcategories.length > 0) && (
                <div className="border-b border-gray-100 pb-1 mb-1">
                  <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Collections
                  </div>
                  {suggestions.categories.map((cat, idx) => {
                    const entryIdx = idx;
                    return (
                      <button
                        key={`cat-${cat.slug}`}
                        type="button"
                        onClick={() => handleSelectEntry({ type: "category", item: cat })}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between text-sm hover:bg-gray-50 ${
                          activeIndex === entryIdx ? "bg-gray-100" : ""
                        }`}
                      >
                        <span className="flex items-center gap-2 text-gray-800">
                          <Tag className="w-3.5 h-3.5 text-gray-400" />
                          <span>{cat.name}</span>
                        </span>
                        <span className="text-xs text-gray-400">Category</span>
                      </button>
                    );
                  })}
                  {suggestions.subcategories.map((sub, idx) => {
                    const entryIdx = suggestions.categories.length + idx;
                    return (
                      <button
                        key={`sub-${sub.slug}`}
                        type="button"
                        onClick={() => handleSelectEntry({ type: "subcategory", item: sub })}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between text-sm hover:bg-gray-50 ${
                          activeIndex === entryIdx ? "bg-gray-100" : ""
                        }`}
                      >
                        <span className="flex items-center gap-2 text-gray-800">
                          <Tag className="w-3.5 h-3.5 text-gray-400" />
                          <span>{sub.name}</span>
                        </span>
                        <span className="text-xs text-gray-400">Collection</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {suggestions.products.length > 0 && (
                <div>
                  <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Products
                  </div>
                  {suggestions.products.map((prod, idx) => {
                    const entryIdx = suggestions.categories.length + suggestions.subcategories.length + idx;
                    return (
                      <button
                        key={prod.slug || idx}
                        type="button"
                        onClick={() => handleSelectEntry({ type: "product", item: prod })}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between gap-3 hover:bg-gray-50 ${
                          activeIndex === entryIdx ? "bg-gray-100" : ""
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {prod.image ? (
                            <img
                              src={prod.image}
                              alt=""
                              loading="lazy"
                              width="36"
                              height="36"
                              className="w-9 h-9 rounded object-cover border border-gray-200 flex-shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded bg-gray-100 flex-shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{prod.name}</p>
                            <p className="text-xs text-gray-500 truncate">
                              {[prod.category?.name ?? prod.category, prod.material].filter(Boolean).join(" • ")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {prod.price != null && (
                            <span className="text-sm font-semibold text-gray-900">
                              ₹{Number(prod.price).toLocaleString("en-IN")}
                            </span>
                          )}
                          <ArrowUpRight className="w-4 h-4 text-gray-400" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="px-4 py-3 text-sm text-gray-500">No matching products for &ldquo;{query.trim()}&rdquo;</div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
