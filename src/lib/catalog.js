// Small in-memory cache so shared data (categories, store config) is fetched once per visit
// instead of separately by the header, home page and listing page.
import { useEffect, useState } from "react";
import api, { unwrap } from "../components/Api";

const cache = new Map();
const TTL_MS = 5 * 60 * 1000;

export function cachedGet(path, params) {
  const key = `${path}?${JSON.stringify(params || {})}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.promise;
  const promise = api.get(path, { params }).then(unwrap);
  promise.catch(() => cache.delete(key));
  cache.set(key, { at: Date.now(), promise });
  return promise;
}

function useCached(path, params, fallback) {
  const [data, setData] = useState(fallback);
  const key = JSON.stringify(params || {});
  useEffect(() => {
    let alive = true;
    cachedGet(path, params)
      .then((d) => alive && setData(d ?? fallback))
      .catch(() => alive && setData(fallback));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, key]);
  return data;
}

export const useCategories = () => useCached("categories", null, []);
export const usePublicConfig = () => useCached("config/public", null, null);

export function formatINR(value) {
  const n = Number(value || 0);
  return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
}

// Clean, crawlable listing URLs.
export function categoryPath(categorySlug, subcategorySlug) {
  if (!categorySlug) return "/product";
  return subcategorySlug ? `/category/${categorySlug}/${subcategorySlug}` : `/category/${categorySlug}`;
}
