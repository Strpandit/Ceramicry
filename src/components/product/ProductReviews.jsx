import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BadgeCheck, ImagePlus, Star, X } from "lucide-react";
import { toast } from "react-hot-toast";
import api, { metaOf, unwrap } from "../Api";
import { UserContext } from "../../context/UserContext";
import { extractApiError, validateImageFile } from "../../utils/validation";

const MAX_PHOTOS = 5;

function Stars({ value, size = "h-4 w-4" }) {
  return (
    <span className="flex items-center" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={`${size} ${i <= Math.round(value) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`}
        />
      ))}
    </span>
  );
}

function ReviewForm({ productSlug, onClose, onCreated }) {
  const [form, setForm] = useState({ title: "", comment: "", rating: 0 });
  const [photos, setPhotos] = useState([]);
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.preview)), [photos]);

  const addPhotos = (fileList) => {
    const files = Array.from(fileList || []);
    const next = [...photos];
    for (const file of files) {
      if (next.length >= MAX_PHOTOS) {
        toast.error(`You can add up to ${MAX_PHOTOS} photos`);
        break;
      }
      const error = validateImageFile(file);
      if (error) {
        toast.error(error);
        continue;
      }
      next.push({ file, preview: URL.createObjectURL(file) });
    }
    setPhotos(next);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.rating) return toast.error("Please select a star rating");
    if (!form.title.trim()) return toast.error("Please enter a review title");
    if (form.comment.trim().length < 5) return toast.error("Review comment must be at least 5 characters");

    const fd = new FormData();
    fd.append("review[title]", form.title.trim());
    fd.append("review[comment]", form.comment.trim());
    fd.append("review[rating]", String(form.rating));
    photos.forEach((p) => fd.append("review[images][]", p.file));

    setSaving(true);
    try {
      const res = await api.post(`products/${productSlug}/reviews`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Thank you! Your review has been posted.");
      onCreated(unwrap(res));
      onClose();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to post review"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-dialog-title"
        tabIndex={-1}
        className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 text-gray-500 hover:text-gray-700"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <h2 id="review-dialog-title" className="mb-4 text-2xl font-bold text-gray-900">
          Write a Review
        </h2>
        <form onSubmit={submit}>
          <fieldset className="mb-4">
            <legend className="mb-2 text-sm font-medium text-gray-700">Your rating</legend>
            <div className="flex items-center space-x-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`${star} star${star > 1 ? "s" : ""}`}
                  aria-pressed={form.rating === star}
                  onClick={() => setForm({ ...form, rating: star })}
                  className="rounded p-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-900"
                >
                  <Star
                    className={`h-7 w-7 ${star <= form.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </fieldset>

          <label htmlFor="review-title" className="mb-1 block text-sm font-medium text-gray-700">
            Title
          </label>
          <input
            id="review-title"
            type="text"
            maxLength={80}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="mb-4 w-full rounded-lg border border-gray-300 p-3"
          />

          <label htmlFor="review-comment" className="mb-1 block text-sm font-medium text-gray-700">
            Your review
          </label>
          <textarea
            id="review-comment"
            value={form.comment}
            onChange={(e) => setForm({ ...form, comment: e.target.value })}
            className="mb-4 h-32 w-full rounded-lg border border-gray-300 p-3"
          />

          <div className="mb-4">
            <span className="mb-2 block text-sm font-medium text-gray-700">Photos (optional, up to {MAX_PHOTOS})</span>
            <div className="flex flex-wrap gap-2">
              {photos.map((p, idx) => (
                <div key={p.preview} className="relative h-16 w-16 overflow-hidden rounded-lg border">
                  <img src={p.preview} alt={`Upload preview ${idx + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    aria-label={`Remove photo ${idx + 1}`}
                    onClick={() => setPhotos(photos.filter((_, i) => i !== idx))}
                    className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
              {photos.length < MAX_PHOTOS && (
                <label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-gray-300 text-gray-500 hover:border-gray-500 focus-within:ring-2 focus-within:ring-gray-900">
                  <ImagePlus className="h-6 w-6" aria-hidden="true" />
                  <span className="sr-only">Add photos</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      addPhotos(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-[#A9512A] py-3 font-semibold text-white transition-colors hover:bg-[#8f4423] disabled:opacity-60"
          >
            {saving ? "Posting..." : "Submit Review"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ProductReviews({ product, onReviewAdded }) {
  const { user } = useContext(UserContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [lightbox, setLightbox] = useState(null);

  const load = useCallback(
    async (pageToLoad) => {
      setLoading(true);
      try {
        const res = await api.get(`products/${product.slug}/reviews`, { params: { page: pageToLoad, per_page: 10 } });
        const list = unwrap(res) || [];
        const meta = metaOf(res);
        setReviews((prev) => (pageToLoad === 1 ? list : [...prev, ...list]));
        setSummary(meta.summary || null);
        setHasMore(Boolean(meta.pagination && meta.pagination.current_page < meta.pagination.total_pages));
      } catch {
        if (pageToLoad === 1) setReviews([]);
      } finally {
        setLoading(false);
      }
    },
    [product.slug]
  );

  useEffect(() => {
    setPage(1);
    load(1);
  }, [load]);

  const total = summary?.review_count ?? product.review_count ?? 0;
  const average = summary?.average_rating ?? product.average_rating ?? 0;

  const openForm = () => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
      return;
    }
    setShowForm(true);
  };

  return (
    <div>
      {total > 0 && (
        <div className="mb-8 grid gap-8 border-b border-gray-200 pb-8 md:grid-cols-2">
          <div className="text-center">
            <div className="mb-2 text-6xl font-bold text-gray-900">{Number(average).toFixed(1)}</div>
            <div className="mb-2 flex justify-center">
              <Stars value={average} size="h-6 w-6" />
            </div>
            <p className="text-gray-600">
              Based on {total} {total === 1 ? "review" : "reviews"}
            </p>
          </div>
          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = summary?.distribution?.[stars] || 0;
              const pct = total ? Math.round((count / total) * 100) : 0;
              return (
                <div key={stars} className="flex items-center space-x-3">
                  <span className="w-8 text-sm text-gray-600">{stars} &#9733;</span>
                  <div
                    className="h-2 flex-1 rounded-full bg-gray-200"
                    role="img"
                    aria-label={`${pct}% of reviews give ${stars} stars`}
                  >
                    <div className="h-2 rounded-full bg-yellow-400" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-12 text-right text-sm text-gray-600">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {reviews.length > 0 ? (
        <ul className="space-y-6">
          {reviews.map((review) => (
            <li key={review.id} className="border-b border-gray-200 pb-6 last:border-0">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="font-semibold text-gray-900">{review.author}</span>
                {review.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Verified Buyer
                  </span>
                )}
              </div>
              <div className="mb-2 flex items-center gap-2">
                <Stars value={review.rating} />
                <span className="text-sm text-gray-600">{review.date}</span>
              </div>
              <h3 className="mb-1 font-semibold text-gray-900">{review.title}</h3>
              <p className="mb-3 whitespace-pre-line text-gray-700">{review.comment}</p>
              {review.images?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {review.images.map((src, idx) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setLightbox(src)}
                      aria-label={`Open photo ${idx + 1} from ${review.author}`}
                      className="h-20 w-20 overflow-hidden rounded-lg border"
                    >
                      <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        !loading && (
          <div className="rounded-lg bg-gray-50 py-10 text-center">
            <p className="font-medium text-gray-700">No reviews yet. Be the first to review this product.</p>
          </div>
        )
      )}

      {hasMore && (
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            const next = page + 1;
            setPage(next);
            load(next);
          }}
          className="mt-6 w-full rounded-lg border border-gray-300 py-2 text-sm font-medium hover:bg-gray-50"
        >
          {loading ? "Loading..." : "Show more reviews"}
        </button>
      )}

      <button
        type="button"
        onClick={openForm}
        className="mt-6 w-full rounded-lg border-2 border-gray-300 py-3 font-semibold text-gray-900 transition-colors hover:bg-gray-50"
      >
        Write a Review
      </button>

      {showForm && (
        <ReviewForm
          productSlug={product.slug}
          onClose={() => setShowForm(false)}
          onCreated={(review) => {
            setReviews((prev) => [review, ...prev]);
            load(1);
            onReviewAdded?.();
          }}
        />
      )}

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Review photo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <button
            type="button"
            aria-label="Close photo"
            onClick={() => setLightbox(null)}
            className="absolute right-4 top-4 text-white"
          >
            <X className="h-8 w-8" aria-hidden="true" />
          </button>
          <img src={lightbox} alt="Customer review" className="max-h-[85vh] max-w-full rounded-lg" />
        </div>
      )}
    </div>
  );
}
