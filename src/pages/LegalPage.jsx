import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../components/Api";

import Seo from "../components/common/Seo";
const LegalPage = () => {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`legal_pages/${slug}`)
      .then((res) => setPage(res.data?.data || null))
      .catch(() => setPage(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <div className="min-h-[50vh] flex items-center justify-center text-gray-600">Loading document...</div>;
  }

  if (!page) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center p-4">
        <p className="text-gray-600 mb-4">Policy document not found.</p>
        <Link to="/" className="px-4 py-2 bg-[#A9512A] text-white rounded-lg text-sm">
          Home
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0]/60 py-12 px-4">
      <Seo title={page.title} />
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-[#E3C79B]/60 p-8">
        <h1 className="text-3xl font-bold text-[#4E3122] mb-2 border-b border-[#E3C79B] pb-4">{page.title}</h1>
        <p className="text-xs text-[#4E3122]/60 mb-6 mt-3">
          Version {page.version}{" "}
          {page.published_at ? `• Effective ${new Date(page.published_at).toLocaleDateString("en-IN")}` : ""}
        </p>
        <div className="prose max-w-none text-[#4E3122]/85 whitespace-pre-line leading-relaxed">{page.content}</div>
      </div>
    </div>
  );
};

export default LegalPage;
