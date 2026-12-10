import { useState, useEffect, useCallback, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../components/Api";
import Seo from "../components/common/Seo";
import EmailVerificationCard from "../components/common/EmailVerificationCard";
import { UserContext } from "../context/UserContext";
import Profile from "../components/user_profile/Profile";
import Orders from "../components/user_profile/Orders";
import Addresses from "../components/user_profile/Addresses";
import Security from "../components/user_profile/Security";
import { User, Package, MapPin, LogOut, Shield, Calendar, LifeBuoy, Bell, RefreshCw } from "lucide-react";
import { extractApiError } from "../utils/validation";

const UserProfile = () => {
  const [activeTab, setActiveTab] = useState(() => sessionStorage.getItem("activeTab") || "profile");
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
      setLoading(true);
      await api.patch("profile", {
        account: {
          full_name: updatedData.fullName,
          mobile: updatedData.phone,
        },
      });
      setProfileData((prev) => ({
        ...prev,
        fullName: updatedData.fullName,
        phone: updatedData.phone,
      }));
      toast.success("Profile updated successfully");
      return { success: true };
    } catch (err) {
      const message = extractApiError(err, "Failed to update profile");
      toast.error(message);
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: "profile", name: "Profile", icon: User },
    { id: "orders", name: "Orders", icon: Package },
    { id: "addresses", name: "Addresses", icon: MapPin },
    { id: "security", name: "Security", icon: Shield },
  ];

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    sessionStorage.setItem("activeTab", tabId);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "profile":
        return (
          <Profile
            profileData={profileData}
            setProfileData={setProfileData}
            isEditing={isEditing}
            setIsEditing={setIsEditing}
            updateProfile={updateProfile}
            loading={loading}
            fetchProfile={fetchProfile}
          />
        );
      case "orders":
        return <Orders />;
      case "addresses":
        return <Addresses profileData={profileData} fetchProfile={fetchProfile} />;
      case "security":
        return <Security />;
      default:
        return null;
    }
  };

  if (loading && !profileData.id) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-blue-600 mx-auto mb-6" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Loading your profile</h3>
          <p className="text-gray-600">Please wait while we fetch your information...</p>
        </div>
      </div>
    );
  }

  if (error && !profileData.id) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <p className="text-red-600 mb-4">{error}</p>
        <button
          onClick={fetchProfile}
          className="px-5 py-2.5 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500" />
        <div className="absolute inset-0 bg-black/10" />
        <div className="relative max-w-7xl mx-auto px-4 py-12">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center space-x-6">
              <div className="relative">
                <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white border-2 border-white/20">
                  <User className="w-9 h-9" />
                </div>
                {profileData.status && (
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-white" />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white mb-1">{profileData.fullName || "User"}</h1>
                <p className="text-white/85 text-sm">{profileData.email}</p>
                <div className="flex items-center space-x-1 text-white/75 mt-1">
                  <Calendar className="w-4 h-4" />
                  <span className="text-xs">
                    Member since {profileData.created_at ? new Date(profileData.created_at).getFullYear() : ""}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center space-x-2 px-4 py-2 bg-red-500/85 text-white rounded-xl hover:bg-red-600 transition-all duration-200"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">Logout</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 -mt-8 relative z-10">
        <Seo title="My account" noindex />
        {!profileData.emailVerified && (
          <div className="mb-6">
            <EmailVerificationCard
              email={profileData.email}
              onVerified={() => setProfileData((prev) => ({ ...prev, emailVerified: true }))}
            />
          </div>
        )}
        <div className="grid lg:grid-cols-4 gap-8">
          <aside className="hidden lg:block lg:col-span-1">
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-6 sticky top-24">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Account Settings</h3>
              <nav className="space-y-2">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => handleTabChange(tab.id)}
                      className={`w-full rounded-xl transition-all duration-200 ${
                        isActive
                          ? "bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-lg"
                          : "text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center space-x-4 px-4 py-2.5">
                        <div className={`p-2 rounded-lg ${isActive ? "bg-white/20" : "bg-gray-100"}`}>
                          <Icon className={`w-5 h-5 ${isActive ? "text-white" : "text-gray-600"}`} />
                        </div>
                        <span className="font-medium">{tab.name}</span>
                      </div>
                    </button>
                  );
                })}
                <div className="pt-4 mt-4 border-t border-gray-200 space-y-2">
                  <button
                    onClick={() => navigate("/support")}
                    className="w-full flex items-center space-x-3 px-4 py-2 rounded-xl text-gray-700 hover:bg-gray-50 text-sm font-medium"
                  >
                    <LifeBuoy className="w-4 h-4 text-gray-600" />
                    <span>Support Tickets</span>
                  </button>
                  <button
                    onClick={() => navigate("/notifications")}
                    className="w-full flex items-center space-x-3 px-4 py-2 rounded-xl text-gray-700 hover:bg-gray-50 text-sm font-medium"
                  >
                    <Bell className="w-4 h-4 text-gray-600" />
                    <span>Notifications &amp; Preferences</span>
                  </button>
                  <button
                    onClick={() => navigate("/returns")}
                    className="w-full flex items-center space-x-3 px-4 py-2 rounded-xl text-gray-700 hover:bg-gray-50 text-sm font-medium"
                  >
                    <RefreshCw className="w-4 h-4 text-gray-600" />
                    <span>Returns &amp; Refunds</span>
                  </button>
                </div>
              </nav>
            </div>
          </aside>

          <main className="lg:col-span-3">
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
              <div className="p-4 lg:p-8">{renderTabContent()}</div>
            </div>
          </main>
        </div>

        <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-200 z-40">
          <div className="grid grid-cols-4 gap-1 p-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl ${
                    isActive ? "bg-gradient-to-r from-rose-500 to-amber-500 text-white" : "text-gray-600"
                  }`}
                >
                  <Icon className="w-5 h-5 mb-1" />
                  <span className="text-xs font-medium">{tab.name}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="lg:hidden h-20" />
      </div>
    </div>
  );
};

export default UserProfile;
