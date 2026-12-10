import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const PLACEHOLDER = "/placeholder.webp";

export default function ProductGallery({ images = [], thumbnails = [], name, discount = 0 }) {
  const gallery = images.length ? images : [PLACEHOLDER];
  const thumbs = thumbnails.length === images.length && thumbnails.length ? thumbnails : gallery;
  const [selected, setSelected] = useState(0);

  useEffect(() => setSelected(0), [images]);

  const go = (delta) => setSelected((i) => (i + delta + gallery.length) % gallery.length);

  return (
    <div>
      <div className="mb-4 overflow-hidden rounded-2xl bg-white shadow-lg">
        <div className="group relative flex aspect-square items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- broken image fallback handler */}
          <img
            src={gallery[selected]}
            alt={`${name}, view ${selected + 1} of ${gallery.length}`}
            width="1200"
            height="1200"
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover"
            onError={(e) => {
              if (!e.currentTarget.src.endsWith(PLACEHOLDER)) e.currentTarget.src = PLACEHOLDER;
            }}
          />
          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous image"
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white p-2 shadow-lg opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
              >
                <ChevronLeft className="h-6 w-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next image"
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white p-2 shadow-lg opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
              >
                <ChevronRight className="h-6 w-6" aria-hidden="true" />
              </button>
            </>
          )}
          {discount > 0 && (
            <span className="absolute left-4 top-4 rounded-full bg-red-600 px-3 py-1 text-sm font-semibold text-white">
              {discount}% OFF
            </span>
          )}
        </div>
      </div>

      {gallery.length > 1 && (
        <div className="grid grid-cols-4 gap-3" aria-label="Product images">
          {thumbs.map((img, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setSelected(index)}
              aria-label={`Show image ${index + 1}`}
              aria-current={selected === index}
              className={`aspect-square overflow-hidden rounded-lg bg-gray-100 transition-all ${
                selected === index ? "ring-2 ring-gray-900" : "ring-gray-300 hover:ring-2"
              }`}
            >
              <img
                src={img}
                alt=""
                loading="lazy"
                decoding="async"
                width="160"
                height="160"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
