import { useState, useEffect, useCallback, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { Bell, LifeBuoy, LogOut, MapPin, Package, RefreshCw, Shield, User } from "lucide-react";
import api from "../components/Api";
import Seo from "../components/common/Seo";
import EmailVerificationCard from "../components/common/EmailVerificationCard";
import { UserContext } from "../context/UserContext";
import Profile from "../components/user_profile/Profile";
import Orders from "../components/user_profile/Orders";
import Addresses from "../components/user_profile/Addresses";
import Security from "../components/user_profile/Security";
import { extractApiError } from "../utils/validation";

const TABS = [
  { id: "profile", name: "Profile", icon: User },
  { id: "orders", name: "Orders", icon: Package },
  { id: "addresses", name: "Addresses", icon: MapPin },
  { id: "security", name: "Security", icon: Shield },
];

const LINKS = [
  { to: "/returns", name: "Returns & refunds", icon: RefreshCw },
  { to: "/support", name: "Support tickets", icon: LifeBuoy },
  { to: "/notifications", name: "Notifications", icon: Bell },
];

const initials = (name) =>
  String(name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "U";

const UserProfile = () => {
  const [activeTab, setActiveTab] = useState(() => {
    const saved = sessionStorage.getItem("activeTab");
    return TABS.some((t) => t.id === saved) ? saved : "profile";
  });
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState({
    fullName: "",
    email: "",
    phone: "",
    id: null,
    status: null,
    emailVerified: true,
    addresses: [],
    created_at: null,
    updated_at: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { logout } = useContext(UserContext);

  const handleLogout = useCallback(async () => {
    await logout();
    toast.success("Signed out successfully");
    navigate("/login");
  }, [logout, navigate]);

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("profile");
      const user = response.data.data;
      setProfileData({
        fullName: user.full_name || "",
        email: user.email || "",
        phone: user.mobile || "",
        id: user.id,
        status: user.status,
        emailVerified: Boolean(user.email_verified),
        addresses: user.addresses || [],
        created_at: user.created_at,
        updated_at: user.updated_at,
      });
    } catch (err) {
      if (err.response?.status === 401) {
        await handleLogout();
        return;
      }
      setError(extractApiError(err, "Failed to load profile data"));
    } finally {
      setLoading(false);
    }
  }, [handleLogout]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const updateProfile = async (updatedData) => {
    try {
      await api.patch("profile", { account: { full_name: updatedData.fullName, mobile: updatedData.phone } });
      setProfileData((prev) => ({ ...prev, fullName: updatedData.fullName, phone: updatedData.phone }));
      toast.success("Profile updated");
      return { success: true };
    } catch (err) {
      const message = extractApiError(err, "Failed to update profile");
      toast.error(message);
      return { success: false, message };
    }
  };

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    sessionStorage.setItem("activeTab", tabId);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "orders":
        return <Orders />;
      case "addresses":
        return <Addresses profileData={profileData} fetchProfile={fetchProfile} />;
      case "security":
        return <Security />;
      default:
        return (
          <Profile
            profileData={profileData}
            setProfileData={setProfileData}
            isEditing={isEditing}
            setIsEditing={setIsEditing}
            updateProfile={updateProfile}
            fetchProfile={fetchProfile}
            onOpenTab={handleTabChange}
          />
        );
    }
  };

  if (loading && !profileData.id) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-gray-50" role="status">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-gray-900" />
        <span className="sr-only">Loading your account</span>
      </div>
    );
  }

  if (error && !profileData.id) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <p className="mb-4 text-sm text-red-600">{error}</p>
        <button
          type="button"
          onClick={fetchProfile}
          className="rounded-md bg-[#A9512A] px-4 py-2 text-sm font-medium text-white hover:bg-[#8f4423]"
        >
          Retry
        </button>
      </div>
    );
  }

  const memberSince = profileData.created_at
    ? new Date(profileData.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })
    : null;

  return (
    <div className="min-h-screen bg-gray-50 text-sm text-gray-700">
      <Seo title="My account" noindex />
      <div className="mx-auto max-w-6xl px-4 py-6 lg:py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">My account</h1>
            <p className="text-xs text-gray-500">Manage your details, orders and saved addresses</p>
          </div>
        </div>

        {!profileData.emailVerified && (
          <div className="mb-5">
            <EmailVerificationCard
              email={profileData.email}
              onVerified={() => setProfileData((prev) => ({ ...prev, emailVerified: true }))}
            />
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[232px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-lg border border-gray-200 bg-white">
              <div className="flex items-center gap-3 border-b border-gray-100 p-4">
                <span
                  className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#A9512A] text-sm font-semibold text-white"
                  aria-hidden="true"
                >
                  {initials(profileData.fullName)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium text-gray-900">{profileData.fullName || "Customer"}</p>
                  <p className="truncate text-xs text-gray-500">
                    {memberSince ? `Member since ${memberSince}` : profileData.email}
                  </p>
                </div>
              </div>

              <nav className="p-2" aria-label="Account sections">
                {TABS.map(({ id, name, icon: Icon }) => {
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleTabChange(id)}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 ${
                        isActive
                          ? "bg-gray-100 font-medium text-gray-900"
                          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {name}
                    </button>
                  );
                })}
              </nav>

              <div className="border-t border-gray-100 p-2">
                {LINKS.map(({ to, name, icon: Icon }) => (
                  <button
                    key={to}
                    type="button"
                    onClick={() => navigate(to)}
                    className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-gray-600 hover:bg-gray-50 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-gray-600 hover:bg-gray-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            </div>
          </aside>

          <main className="min-w-0">
            <nav
              className="-mx-4 mb-4 flex gap-1 overflow-x-auto border-b border-gray-200 px-4 lg:hidden"
              aria-label="Account sections"
            >
              {TABS.map(({ id, name }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleTabChange(id)}
                  aria-current={activeTab === id ? "page" : undefined}
                  className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm ${
                    activeTab === id ? "border-gray-900 font-medium text-gray-900" : "border-transparent text-gray-500"
                  }`}
                >
                  {name}
                </button>
              ))}
            </nav>
            {renderTabContent()}
            <div className="mt-6 flex flex-wrap gap-2 lg:hidden">
              {LINKS.map(({ to, name }) => (
                <button
                  key={to}
                  type="button"
                  onClick={() => navigate(to)}
                  className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-700"
                >
                  {name}
                </button>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-700"
              >
                Sign out
              </button>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
