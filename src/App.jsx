import { lazy, Suspense, useEffect } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Header from "./components/Header";
import PromoCampaignsBanner from "./components/PromoCampaignsBanner";
import Footer from "./components/Footer";
import GoToTopButton from "./components/GoToTopButton";
import ConsentBanner from "./components/common/ConsentBanner";
import ErrorBoundary from "./components/common/ErrorBoundary";
import PageLoader from "./components/common/PageLoader";
import RequireAuth from "./components/common/RequireAuth";
import Seo from "./components/common/Seo";
import HomePage from "./pages/HomePage";
import { cachedGet } from "./lib/catalog";
import { initAnalytics } from "./utils/analytics";

// Route-level code splitting: each page is downloaded only when it is visited.
const ContactPage = lazy(() => import("./pages/ContactPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const ProductPage = lazy(() => import("./pages/ProductPage"));
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const UserProfilePage = lazy(() => import("./pages/UserProfilePage"));
const Cart = lazy(() => import("./components/Cart"));
const OrderDetails = lazy(() => import("./pages/OrderDetails"));
const OrderTrack = lazy(() => import("./pages/OrderTrack"));
const Checkout = lazy(() => import("./pages/Checkout"));
const ShippingPolicy = lazy(() => import("./components/Policies/ShippingPolicy"));
const PrivacyPolicy = lazy(() => import("./components/Policies/PrivacyPolicy"));
const FAQ = lazy(() => import("./components/Policies/Faq"));
const TermsConditions = lazy(() => import("./components/Policies/TermsConditions"));
const CookiesPolicy = lazy(() => import("./components/Policies/CookiesPolicy"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"));
const PaymentFailed = lazy(() => import("./pages/PaymentFailed"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const SupportDashboard = lazy(() => import("./pages/SupportDashboard"));
const SupportTicketDetails = lazy(() => import("./pages/SupportTicketDetails"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage"));
const ReturnsPage = lazy(() => import("./pages/ReturnsPage"));
const LegalPage = lazy(() => import("./pages/LegalPage"));
const NewsletterPage = lazy(() => import("./pages/NewsletterPage"));

const NotFound = () => (
  <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
    <Seo title="Page not found" noindex />
    <h1 className="mb-3 text-4xl font-bold text-gray-900">404 - Page Not Found</h1>
    <p className="mb-6 text-gray-600">The page you are looking for does not exist or has been moved.</p>
    <Link
      to="/"
      className="rounded-lg bg-gray-900 px-6 py-3 font-medium text-white transition-colors hover:bg-gray-800"
    >
      Back to Home
    </Link>
  </div>
);

const authed = (element) => <RequireAuth>{element}</RequireAuth>;

function App() {
  useEffect(() => {
    cachedGet("config/public")
      .then((config) => {
        if (config) initAnalytics(config);
      })
      .catch(() => {});
  }, []);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[70] focus:rounded focus:bg-white focus:px-4 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <Toaster
        position="top-right"
        toastOptions={{ duration: 3500, style: { borderRadius: "10px", fontSize: "14px" } }}
      />
      <PromoCampaignsBanner />
      <Header />
      <main id="main-content">
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/product" element={<ProductPage />} />
              <Route path="/category/:categorySlug" element={<ProductPage />} />
              <Route path="/category/:categorySlug/:subcategorySlug" element={<ProductPage />} />
              <Route path="/product/:slug" element={<ProductDetails />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/user-profile" element={authed(<UserProfilePage />)} />
              <Route path="/support" element={authed(<SupportDashboard />)} />
              <Route path="/support/:ticketNumber" element={authed(<SupportTicketDetails />)} />
              <Route path="/notifications" element={authed(<NotificationsPage />)} />
              <Route path="/returns" element={authed(<ReturnsPage />)} />
              <Route path="/cart" element={authed(<Cart />)} />
              <Route path="/checkout" element={authed(<Checkout />)} />
              <Route path="/orders/:slug" element={authed(<OrderDetails />)} />
              <Route path="/orders/:slug/track" element={authed(<OrderTrack />)} />
              <Route path="/payment-success" element={<PaymentSuccess />} />
              <Route path="/payment-failed" element={<PaymentFailed />} />
              <Route path="/shipping-return" element={<ShippingPolicy />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/faq" element={<FAQ />} />
              <Route path="/terms-conditions" element={<TermsConditions />} />
              <Route path="/cookies-policy" element={<CookiesPolicy />} />
              <Route path="/legal/:slug" element={<LegalPage />} />
              <Route path="/newsletter/:action" element={<NewsletterPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <GoToTopButton />
      <Footer />
      <ConsentBanner />
    </>
  );
}

export default App;
