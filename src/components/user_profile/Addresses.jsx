import React, { useState } from "react";
import { HomeIcon, X, Edit3, Trash2, MapPin, CheckCircle, Briefcase } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../Api";
import { validateAddressForm, extractApiError, extractApiErrors } from "../../utils/validation";

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

const EMPTY_ADDRESS = {
  name: "",
  phone: "",
  address_line1: "",
  address_line2: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
  address_type: "home",
  is_default: false,
};

const Addresses = ({ profileData, fetchProfile }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverErrors, setServerErrors] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formData, setFormData] = useState(EMPTY_ADDRESS);
  const [editingId, setEditingId] = useState(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const nextValue = type === "checkbox" ? checked : value;
    const nextForm = { ...formData, [name]: nextValue };
    setFormData(nextForm);
    setServerErrors([]);
    if (fieldErrors[name]) {
      const nextErrs = validateAddressForm(nextForm);
      setFieldErrors((prev) => ({ ...prev, [name]: nextErrs[name] || "" }));
    }
  };

  const openAddModal = () => {
    setFormData(EMPTY_ADDRESS);
    setEditingId(null);
    setServerErrors([]);
    setFieldErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (address) => {
    setFormData({
      name: address.name || "",
      phone: address.phone || "",
      address_line1: address.address_line1 || "",
      address_line2: address.address_line2 || "",
      city: address.city || "",
      state: address.state || "",
      pincode: address.pincode || "",
      country: address.country || "India",
      address_type: address.address_type || "home",
      is_default: !!address.is_default,
    });
    setEditingId(address.id);
    setServerErrors([]);
    setFieldErrors({});
    setIsModalOpen(true);
  };

  const handleDeleteAddress = async (addressId) => {
    setLoading(true);
    try {
      const response = await api.delete(`addresses/${addressId}`);
      await fetchProfile();
      toast.success(response?.data?.message || "Address deleted successfully");
    } catch (error) {
      toast.error(extractApiError(error, "Unable to delete address"));
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAddress = async () => {
    const validation = validateAddressForm(formData);
    setFieldErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setLoading(true);
    setServerErrors([]);
    try {
      const response = editingId
        ? await api.put(`addresses/${editingId}`, { address: formData })
        : await api.post("addresses", { address: formData });

      await fetchProfile();
      setIsModalOpen(false);
      setEditingId(null);
      setFormData(EMPTY_ADDRESS);
      toast.success(response.data?.message || "Address saved successfully");
    } catch (error) {
      const errs = extractApiErrors(error, "Unable to save address");
      setServerErrors(errs);
      toast.error(errs[0]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Saved Addresses</h2>
          <p className="text-gray-600">Manage your delivery addresses</p>
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl"
        >
          <HomeIcon className="w-5 h-5" />
          <span className="font-medium">Add New Address</span>
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {profileData?.addresses?.length > 0 ? (
          profileData.addresses.map((address) => (
            <div
              key={address.id}
              className="bg-white border border-gray-100 rounded-2xl p-6 hover:shadow-lg transition-all duration-300 relative"
            >
              {address.is_default && (
                <div className="absolute top-4 right-4 flex items-center space-x-1 px-3 py-1 bg-green-100 text-green-800 text-sm font-semibold rounded-full border border-green-200">
                  <CheckCircle className="w-4 h-4" />
                  <span>Default</span>
                </div>
              )}

              <div className="flex items-start space-x-4 mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl flex items-center justify-center">
                  <MapPin className="w-6 h-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 mb-1 capitalize">{address.address_type}</h3>
                  <p className="font-semibold text-gray-900 text-lg">{address.name}</p>
                  <p className="text-gray-600">{address.phone}</p>
                </div>
              </div>

              <div className="text-gray-700 mb-6 space-y-1">
                <p className="font-medium">{address.address_line1}</p>
                {address.address_line2 && <p>{address.address_line2}</p>}
                <p className="text-gray-600">
                  {address.city}, {address.state} {address.pincode}
                </p>
                <p className="text-gray-600">{address.country}</p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <button
                  onClick={() => openEditModal(address)}
                  className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 font-medium"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => handleDeleteAddress(address.id)}
                  disabled={loading}
                  className="flex items-center space-x-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-xl font-medium"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full text-center py-12">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <MapPin className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No addresses saved</h3>
            <p className="text-gray-600 mb-6">Add your first delivery address to get started.</p>
            <button
              onClick={openAddModal}
              className="px-6 py-3 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors"
            >
              Add Your First Address
            </button>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-4">
                <h2 className="text-xl font-bold text-gray-900">
                  {editingId ? "Edit Address" : "Add New Address"}
                </h2>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-full p-2 text-gray-400 hover:bg-gray-200 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="max-h-[65vh] overflow-y-auto px-6 py-6">
                {serverErrors.length > 0 && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm space-y-1">
                    {serverErrors.map((err, idx) => (
                      <p key={idx}>{err}</p>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { name: "name", label: "Recipient Name" },
                    { name: "phone", label: "Phone Number (10 digits)" },
                    { name: "address_line1", label: "Address Line 1" },
                    { name: "address_line2", label: "Address Line 2 (Optional)" },
                  ].map((field) => (
                    <div key={field.name} className="col-span-2">
                      <input
                        type="text"
                        name={field.name}
                        placeholder={field.label}
                        value={formData[field.name]}
                        onChange={handleChange}
                        className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                          fieldErrors[field.name]
                            ? "border-red-500 focus:ring-red-200"
                            : "border-gray-300 focus:ring-blue-500/20"
                        }`}
                      />
                      {fieldErrors[field.name] && (
                        <p className="text-xs text-red-600 mt-1">{fieldErrors[field.name]}</p>
                      )}
                    </div>
                  ))}

                  <div>
                    <input
                      type="text"
                      name="city"
                      placeholder="City"
                      value={formData.city}
                      onChange={handleChange}
                      className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                        fieldErrors.city ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-blue-500/20"
                      }`}
                    />
                    {fieldErrors.city && <p className="text-xs text-red-600 mt-1">{fieldErrors.city}</p>}
                  </div>

                  <div>
                    <select
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                        fieldErrors.state ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-blue-500/20"
                      }`}
                    >
                      <option value="">Select State</option>
                      {INDIAN_STATES.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.state && <p className="text-xs text-red-600 mt-1">{fieldErrors.state}</p>}
                  </div>

                  <div>
                    <input
                      type="text"
                      name="pincode"
                      placeholder="6-digit Pincode"
                      maxLength={6}
                      value={formData.pincode}
                      onChange={handleChange}
                      className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                        fieldErrors.pincode ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-blue-500/20"
                      }`}
                    />
                    {fieldErrors.pincode && <p className="text-xs text-red-600 mt-1">{fieldErrors.pincode}</p>}
                  </div>

                  <div>
                    <select
                      name="country"
                      value={formData.country}
                      onChange={handleChange}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    >
                      <option value="India">India</option>
                    </select>
                  </div>

                  <div className="col-span-2 flex gap-3 mt-2">
                    {[
                      { value: "home", label: "Home", Icon: HomeIcon },
                      { value: "work", label: "Work", Icon: Briefcase },
                      { value: "other", label: "Other", Icon: MapPin },
                    ].map(({ value, label, Icon }) => (
                      <label
                        key={value}
                        className={`flex items-center gap-1.5 border rounded-lg px-3 py-2 cursor-pointer text-sm ${
                          formData.address_type === value ? "border-gray-900 bg-gray-100 font-medium" : "border-gray-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="address_type"
                          value={value}
                          checked={formData.address_type === value}
                          onChange={handleChange}
                          className="hidden"
                        />
                        <Icon className="w-4 h-4" />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>

                  <label className="col-span-2 flex items-center space-x-3 rounded-lg bg-gray-50 p-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="is_default"
                      checked={formData.is_default}
                      onChange={handleChange}
                      className="h-4 w-4 rounded border-gray-300 text-blue-600"
                    />
                    <span className="text-sm font-medium text-gray-700">Set as default address</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveAddress}
                  disabled={loading}
                  className="rounded-lg bg-gray-900 px-5 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                >
                  {loading ? "Saving..." : editingId ? "Update Address" : "Save Address"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Addresses;
