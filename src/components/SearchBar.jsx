import { useState, useEffect, useRef } from "react";
import { Search, X, Tag, ArrowUpRight } from "lucide-react";

const EMPTY = { products: [], categories: [], subcategories: [], related: [], popular: [], popularCategories: [] };

const normalise = (result) => {
  if (Array.isArray(result)) return { ...EMPTY, products: result };
  return {
    products: result?.products || [],
    categories: result?.categories || [],
    subcategories: result?.subcategories || [],
    related: result?.related || [],
    popular: result?.popular || [],
    popularCategories: result?.categories_popular || [],
  };
};

const rupees = (value) => `₹${Number(value).toLocaleString("en-IN")}`;

const SectionTitle = ({ children }) => (
  <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#4E3122]/50">{children}</div>
);

const SearchBar = ({ placeholder = "Search ceramics, dinnerware, mugs...", onSelect, fetchSuggestions, onEnter }) => {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions(EMPTY);
      setShowSuggestions(false);
      return undefined;
    }

    setShowSuggestions(true);
    setLoading(true);
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const result = await fetchSuggestions(trimmed);
        if (!cancelled) setSuggestions(normalise(result));
      } catch {
        if (!cancelled) setSuggestions(EMPTY);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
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

  // One flat list in on-screen order, so the arrow keys walk through every row.
  const flatItems = [
    ...suggestions.categories.map((c) => ({ type: "category", item: c })),
    ...suggestions.subcategories.map((s) => ({ type: "subcategory", item: s })),
    ...suggestions.products.map((p) => ({ type: "product", item: p })),
    ...suggestions.related.map((p) => ({ type: "product", item: p })),
    ...suggestions.popularCategories.map((c) => ({ type: "category", item: c })),
    ...suggestions.popular.map((p) => ({ type: "product", item: p })),
  ];

  let cursor = -1;
  const nextIndex = () => {
    cursor += 1;
    return cursor;
  };

  const handleSelectEntry = (entry) => {
    setQuery("");
    setSuggestions(EMPTY);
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
    setSuggestions(EMPTY);
    setShowSuggestions(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const rowClass = (idx) =>
    `w-full text-left px-3 py-2 flex items-center justify-between gap-3 text-sm hover:bg-[#FAF6F0] ${
      activeIndex === idx ? "bg-[#FAF6F0]" : ""
    }`;

  const CollectionRow = ({ entry, label }) => {
    const idx = nextIndex();
    return (
      <button
        type="button"
        role="option"
        aria-selected={activeIndex === idx}
        onClick={() => handleSelectEntry(entry)}
        className={rowClass(idx)}
      >
        <span className="flex items-center gap-2 text-[#4E3122]">
          <Tag className="h-3.5 w-3.5 text-[#A9512A]" aria-hidden="true" />
          <span>{entry.item.name}</span>
        </span>
        <span className="text-xs text-[#4E3122]/50">{label}</span>
      </button>
    );
  };

  const ProductRow = ({ product }) => {
    const idx = nextIndex();
    const onSale = Number(product.original_price) > Number(product.price);
    return (
      <button
        type="button"
        role="option"
        aria-selected={activeIndex === idx}
        onClick={() => handleSelectEntry({ type: "product", item: product })}
        className={rowClass(idx)}
      >
        <div className="flex min-w-0 items-center gap-3">
          {product.image ? (
            <img
              src={product.image}
              alt=""
              loading="lazy"
              width="40"
              height="40"
              className="h-10 w-10 flex-shrink-0 rounded border border-[#E3C79B] object-cover"
            />
          ) : (
            <div className="h-10 w-10 flex-shrink-0 rounded bg-[#FAF6F0]" />
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[#4E3122]">{product.name}</p>
            <p className="truncate text-xs text-[#4E3122]/60">
              {[product.category?.name ?? product.category, product.material].filter(Boolean).join(" • ")}
            </p>
          </div>
        </div>
        <div className="flex flex-shrink-0 items-center gap-2">
          {product.price != null && (
            <span className="text-right">
              <span className="block text-sm font-semibold text-[#A9512A]">{rupees(product.price)}</span>
              {onSale && (
                <span className="block text-[11px] text-[#4E3122]/50">
                  <span className="line-through">{rupees(product.original_price)}</span>
                  {product.discount_percentage > 0 && (
                    <span className="ml-1 font-semibold text-green-700">{product.discount_percentage}% off</span>
                  )}
                </span>
              )}
            </span>
          )}
          <ArrowUpRight className="hidden h-4 w-4 text-[#4E3122]/40 sm:block" aria-hidden="true" />
        </div>
      </button>
    );
  };

  const hasResults =
    suggestions.products.length > 0 || suggestions.categories.length > 0 || suggestions.subcategories.length > 0;
  const hasFallback = suggestions.popular.length > 0 || suggestions.popularCategories.length > 0;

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
        className="w-full rounded-lg border border-[#E3C79B] bg-[#FAF6F0] py-2 pl-10 pr-9 text-sm text-[#4E3122] transition-colors placeholder:text-[#4E3122]/50 focus:border-transparent focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#A9512A]"
        onFocus={() => query.trim().length >= 2 && setShowSuggestions(true)}
        autoComplete="off"
      />
      <Search className="pointer-events-none absolute left-3 top-2.5 text-[#4E3122]/50" size={18} aria-hidden="true" />
      {query && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute right-2.5 top-2 text-[#4E3122]/50 hover:text-[#4E3122]"
        >
          <X size={18} />
        </button>
      )}

      {showSuggestions && (
        <div
          id="search-suggestions"
          role="listbox"
          className="absolute z-50 mt-1.5 max-h-[70vh] w-full overflow-auto rounded-xl border border-[#E3C79B] bg-white shadow-xl"
        >
          {loading ? (
            <div className="px-4 py-3 text-sm text-[#4E3122]/60">Searching catalog...</div>
          ) : (
            <div className="py-1">
              {hasResults ? (
                <>
                  {(suggestions.categories.length > 0 || suggestions.subcategories.length > 0) && (
                    <div className="mb-1 border-b border-[#E3C79B]/60 pb-1">
                      <SectionTitle>Collections</SectionTitle>
                      {suggestions.categories.map((cat) => (
                        <CollectionRow
                          key={`cat-${cat.slug}`}
                          entry={{ type: "category", item: cat }}
                          label="Category"
                        />
                      ))}
                      {suggestions.subcategories.map((sub) => (
                        <CollectionRow
                          key={`sub-${sub.slug}`}
                          entry={{ type: "subcategory", item: sub }}
                          label="Collection"
                        />
                      ))}
                    </div>
                  )}

                  {suggestions.products.length > 0 && (
                    <div>
                      <SectionTitle>Products</SectionTitle>
                      {suggestions.products.map((prod) => (
                        <ProductRow key={`p-${prod.slug}`} product={prod} />
                      ))}
                    </div>
                  )}

                  {suggestions.related.length > 0 && (
                    <div className="mt-1 border-t border-[#E3C79B]/60 pt-1">
                      <SectionTitle>You may also like</SectionTitle>
                      {suggestions.related.map((prod) => (
                        <ProductRow key={`r-${prod.slug}`} product={prod} />
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="px-4 py-3 text-sm text-[#4E3122]/70">
                  No matches for &ldquo;{query.trim()}&rdquo;.
                  {hasFallback && " Here is what other shoppers love:"}
                </div>
              )}

              {!hasResults && suggestions.popularCategories.length > 0 && (
                <div className="border-t border-[#E3C79B]/60 pt-1">
                  <SectionTitle>Browse collections</SectionTitle>
                  {suggestions.popularCategories.map((cat) => (
                    <CollectionRow key={`pc-${cat.slug}`} entry={{ type: "category", item: cat }} label="Category" />
                  ))}
                </div>
              )}

              {!hasResults && suggestions.popular.length > 0 && (
                <div className="border-t border-[#E3C79B]/60 pt-1">
                  <SectionTitle>Popular right now</SectionTitle>
                  {suggestions.popular.map((prod) => (
                    <ProductRow key={`pp-${prod.slug}`} product={prod} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
