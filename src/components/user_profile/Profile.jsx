import { useState } from "react";
import { Edit, Mail, Phone, Save } from "lucide-react";
import { validateFullName, validatePhone } from "../../utils/validation";

const Profile = ({ profileData, setProfileData, fetchProfile, updateProfile, isEditing, setIsEditing }) => {
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const validate = () => {
    const next = {};
    const nameErr = validateFullName(profileData.fullName);
    if (nameErr) next.fullName = nameErr;
    if (profileData.phone) {
      const phoneErr = validatePhone(profileData.phone);
      if (phoneErr) next.phone = phoneErr;
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSaveProfile = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const result = await updateProfile({
        fullName: profileData.fullName.trim(),
        phone: profileData.phone?.trim() || "",
      });
      if (result?.success) {
        if (fetchProfile) await fetchProfile();
        setIsEditing(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    if (fetchProfile) await fetchProfile();
    setFieldErrors({});
    setIsEditing(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Personal Information</h2>
          <p className="text-gray-600">Manage your personal details</p>
        </div>
        {!isEditing ? (
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center space-x-2 px-5 py-2.5 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl shadow-md hover:shadow-lg"
          >
            <Edit className="w-5 h-5" />
            <span className="font-medium">Edit Profile</span>
          </button>
        ) : (
          <div className="flex space-x-3">
            <button
              onClick={handleSaveProfile}
              disabled={saving}
              className="flex items-center space-x-2 px-6 py-2.5 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-xl hover:from-green-600 hover:to-teal-700 disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              <span className="font-medium">{saving ? "Saving..." : "Save Changes"}</span>
            </button>
            <button
              onClick={handleCancel}
              className="px-6 py-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 font-medium"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      <div className="space-y-6">
        <div>
          <label htmlFor="profile-2" className="block text-gray-700 font-semibold mb-2 text-sm">
            Full Name
          </label>
          <input
            id="profile-2"
            type="text"
            value={profileData?.fullName || ""}
            onChange={(e) => {
              const val = e.target.value;
              setProfileData({ ...profileData, fullName: val });
              if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: validateFullName(val) }));
            }}
            disabled={!isEditing}
            className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 disabled:bg-gray-50 disabled:text-gray-600 ${
              fieldErrors.fullName ? "border-red-500 focus:ring-red-200" : "border-gray-200 focus:border-blue-500"
            }`}
            placeholder="Enter your full name"
          />
          {fieldErrors.fullName && <p className="text-xs text-red-600 mt-1">{fieldErrors.fullName}</p>}
        </div>

        <div>
          <label htmlFor="profile-1" className="block text-gray-700 font-semibold mb-2 text-sm">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-4 top-3.5 text-gray-400 w-5 h-5" />
            <input
              id="profile-1"
              type="email"
              value={profileData?.email || ""}
              disabled
              className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 text-gray-600"
            />
          </div>
        </div>

        <div>
          <label htmlFor="profile-0" className="block text-gray-700 font-semibold mb-2 text-sm">
            Phone Number
          </label>
          <div className="relative">
            <Phone className="absolute left-4 top-3.5 text-gray-400 w-5 h-5" />
            <input
              id="profile-0"
              type="tel"
              value={profileData?.phone || ""}
              onChange={(e) => {
                const val = e.target.value;
                setProfileData({ ...profileData, phone: val });
                if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: val ? validatePhone(val) : "" }));
              }}
              disabled={!isEditing}
              className={`w-full pl-12 pr-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 disabled:bg-gray-50 disabled:text-gray-600 ${
                fieldErrors.phone ? "border-red-500 focus:ring-red-200" : "border-gray-200 focus:border-blue-500"
              }`}
              placeholder="Enter your phone number"
            />
          </div>
          {fieldErrors.phone && <p className="text-xs text-red-600 mt-1">{fieldErrors.phone}</p>}
        </div>
      </div>
    </div>
  );
};

export default Profile;
