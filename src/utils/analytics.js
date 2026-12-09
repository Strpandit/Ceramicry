let initialized = false;

export function initAnalytics(config = {}) {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  const { ga4_measurement_id, meta_pixel_id } = config;

  if (ga4_measurement_id) {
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
    /* eslint-disable */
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
    /* eslint-enable */
  }
}

export function trackCommerceEvent(eventName, payload = {}, eventId = null) {
  try {
    if (typeof window === "undefined") return;
    const eventPayload = eventId ? { ...payload, event_id: eventId } : payload;
    if (typeof window.gtag === "function") {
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
  } catch {}
}
