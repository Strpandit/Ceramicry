import React, { useEffect } from "react";
import { Routes, Route, Navigate, Link } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import HomePage from "./pages/HomePage";
import ContactPage from "./pages/ContactPage";
import AboutPage from "./pages/AboutPage";
import Header from "./components/Header";
import Footer from "./components/Footer";
import GoToTopButton from "./components/GoToTopButton";
import ProductPage from "./pages/ProductPage";
import ProductDetails from "./pages/ProductDetails";
import LoginPage from "./pages/LoginPage";
import UserProfilePage from "./pages/UserProfilePage";
import Cart from "./components/Cart";
import OrderDetails from "./pages/OrderDetails";
import OrderTrack from "./pages/OrderTrack";
import Checkout from "./pages/Checkout";
import ShippingPolicy from "./components/Policies/ShippingPolicy";
import PrivacyPolicy from "./components/Policies/PrivacyPolicy";
import FAQ from "./components/Policies/Faq";
import TermsConditions from "./components/Policies/TermsConditions";
import CookiesPolicy from "./components/Policies/CookiesPolicy";
import PaymentSuccess from "./pages/PaymentSuccess";
import PaymentFailed from "./pages/PaymentFailed";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import SupportDashboard from "./pages/SupportDashboard";
import SupportTicketDetails from "./pages/SupportTicketDetails";
import NotificationsPage from "./pages/NotificationsPage";
import ReturnsPage from "./pages/ReturnsPage";
import LegalPage from "./pages/LegalPage";
import api from "./components/Api";
import { initAnalytics } from "./utils/analytics";

const RequireAuth = ({ children }) => {
  const token = localStorage.getItem("token");
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const NotFound = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
    <h1 className="text-4xl font-bold text-gray-900 mb-3">404 - Page Not Found</h1>
    <p className="text-gray-600 mb-6">The page you are looking for does not exist or has been moved.</p>
    <Link
      to="/"
      className="px-6 py-3 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 transition-colors"
    >
      Back to Home
    </Link>
  </div>
);

function App() {
  useEffect(() => {
    api
      .get("config/public")
      .then((res) => {
        if (res.data?.data) initAnalytics(res.data.data);
      })
      .catch(() => {});
  }, []);

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: { borderRadius: "10px", fontSize: "14px" },
        }}
      />
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/product" element={<ProductPage />} />
        <Route path="/product/:slug" element={<ProductDetails />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route
          path="/user-profile"
          element={
            <RequireAuth>
              <UserProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="/support"
          element={
            <RequireAuth>
              <SupportDashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/support/:ticketNumber"
          element={
            <RequireAuth>
              <SupportTicketDetails />
            </RequireAuth>
          }
        />
        <Route
          path="/notifications"
          element={
            <RequireAuth>
              <NotificationsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/returns"
          element={
            <RequireAuth>
              <ReturnsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/cart"
          element={
            <RequireAuth>
              <Cart />
            </RequireAuth>
          }
        />
        <Route
          path="/checkout"
          element={
            <RequireAuth>
              <Checkout />
            </RequireAuth>
          }
        />
        <Route
          path="/orders/:slug"
          element={
            <RequireAuth>
              <OrderDetails />
            </RequireAuth>
          }
        />
        <Route
          path="/orders/:slug/track"
          element={
            <RequireAuth>
              <OrderTrack />
            </RequireAuth>
          }
        />
        <Route path="/payment-success" element={<PaymentSuccess />} />
        <Route path="/payment-failed" element={<PaymentFailed />} />
        <Route path="/shipping-return" element={<ShippingPolicy />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/terms-conditions" element={<TermsConditions />} />
        <Route path="/cookies-policy" element={<CookiesPolicy />} />
        <Route path="/legal/:slug" element={<LegalPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <GoToTopButton />
      <Footer />
    </>
  );
}

export default App;
