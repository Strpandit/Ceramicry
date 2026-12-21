// Puts each product's own title, description and image into the page HTML before it is sent.
// WhatsApp, Facebook and many crawlers do not run JavaScript, so without this every product link would
// show the home page's tags. If anything fails the normal page is served unchanged.
const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export async function onRequestGet({ request, env, params, next }) {
  const response = await next();
  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/html")) return response;

  try {
    const origin = (env.API_ORIGIN || "https://ceramicry.onrender.com").replace(/\/$/, "");
    const api = await fetch(`${origin}/api/v1/products/${encodeURIComponent(params.slug)}`, {
      cf: { cacheTtl: 300, cacheEverything: true },
    });
    if (!api.ok) return response;
    const product = (await api.json())?.data;
    if (!product?.name) return response;

    const url = new URL(request.url);
    const canonical = `${url.origin}/product/${product.slug || params.slug}`;
    const variant = (product.variants || []).find((v) => v.product_images?.length) || product.variants?.[0];
    const image = variant?.product_images?.[0] || `${url.origin}/hero.webp`;
    const title = `${product.name} | Ceramicry`;
    const plain = String(product.description || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    const description = (plain || `Buy ${product.name} from Ceramicry. Handcrafted ceramic tableware with GST invoice and pan-India delivery.`).slice(0, 300);

    const set = (value) => ({
      element(el) {
        el.setAttribute("content", value);
      },
    });
    return new HTMLRewriter()
      .on("title", {
        element(el) {
          el.setInnerContent(title);
        },
      })
      .on('meta[name="description"]', set(description))
      .on('meta[property="og:title"]', set(title))
      .on('meta[property="og:description"]', set(description))
      .on('meta[property="og:image"]', set(image))
      .on('meta[property="og:url"]', set(canonical))
      .on("head", {
        element(el) {
          el.append(
            `<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">` +
              `<meta property="og:image" content="${esc(image)}"><meta property="og:url" content="${esc(canonical)}">` +
              `<meta property="og:type" content="product"><link rel="canonical" href="${esc(canonical)}">`,
            { html: true }
          );
        },
      })
      .transform(response);
  } catch {
    return response;
  }
}
