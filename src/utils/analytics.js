// Tracking scripts (GA4, Meta Pixel) load ONLY after the visitor accepts analytics cookies
// (Digital Personal Data Protection Act 2023: consent before processing for marketing).
const CONSENT_KEY = "ceramicry_cookie_consent";
let initialized = false;
let pendingConfig = null;

export function getConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY); // "accepted" | "rejected" | null
  } catch {
    return null;
  }
}

export function setConsent(value) {
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent("consent:changed", { detail: value }));
  if (value === "accepted" && pendingConfig) loadTrackers(pendingConfig);
}

export function initAnalytics(config = {}) {
  if (typeof window === "undefined") return;
  pendingConfig = config;
  if (getConsent() === "accepted") loadTrackers(config);
}

function loadTrackers(config) {
  if (initialized) return;
  initialized = true;

  const { ga4_measurement_id, meta_pixel_id, gtm_container_id } = config;

  // Google Tag Manager: the container decides what runs (Analytics, Ads and so on), and the shop's shopping
  // events go to its dataLayer. Analytics is then not loaded a second time, so nothing is counted twice.
  if (gtm_container_id && /^GTM-[A-Z0-9]{4,10}$/.test(gtm_container_id)) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm_container_id)}`;
    document.head.appendChild(script);
    window.__gtmActive = true;
  } else if (ga4_measurement_id) {
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4_measurement_id)}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", ga4_measurement_id);
  }

  if (meta_pixel_id && !window.fbq) {
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", meta_pixel_id);
    window.fbq("track", "PageView");
  }
}

export function trackCommerceEvent(eventName, payload = {}, eventId = null) {
  try {
    if (typeof window === "undefined" || getConsent() !== "accepted") return;
    const eventPayload = eventId ? { ...payload, event_id: eventId } : payload;
    if (window.__gtmActive) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: eventName, ecommerce: eventPayload, ...eventPayload });
    } else if (typeof window.gtag === "function") {
      window.gtag("event", eventName, eventPayload);
    }
    if (typeof window.fbq === "function") {
      const fbMap = {
        view_item: "ViewContent",
        search: "Search",
        add_to_cart: "AddToCart",
        begin_checkout: "InitiateCheckout",
        add_payment_info: "AddPaymentInfo",
        purchase: "Purchase",
      };
      const fbName = fbMap[eventName];
      if (fbName) {
        window.fbq("track", fbName, payload, eventId ? { eventID: eventId } : undefined);
      }
    }
  } catch {
    /* non-critical: ignore */
  }
}

let firstPageView = true;

// A single-page shop never reloads, so each new screen is reported by hand (the first one is reported by the trackers themselves).
export function trackPageView(path) {
  try {
    if (typeof window === "undefined" || getConsent() !== "accepted") return;
    if (firstPageView) {
      firstPageView = false;
      return;
    }
    if (window.__gtmActive) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: "page_view", page_path: path });
    }
    // Google Analytics (gtag) already reports route changes itself, so it is not sent again here.
    if (typeof window.fbq === "function") window.fbq("track", "PageView");
  } catch {
    /* non-critical: ignore */
  }
}
