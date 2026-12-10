import { useState } from "react";
import { HomeIcon, Edit3, Trash2, MapPin, CheckCircle } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../Api";
import { extractApiError } from "../../utils/validation";
import AddressFormModal from "../common/AddressFormModal";

const Addresses = ({ profileData, fetchProfile }) => {
  const [modal, setModal] = useState(null); // { id, initial } | null
  const [loading, setLoading] = useState(false);

  const openAddModal = () => setModal({ id: null, initial: null });
  const openEditModal = (address) => setModal({ id: address.id, initial: address });

  const handleDeleteAddress = async (addressId) => {
    if (!window.confirm("Delete this address?")) return;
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
          <HomeIcon className="w-5 h-5" aria-hidden="true" />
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
                  <CheckCircle className="w-4 h-4" aria-hidden="true" />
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
                {address.gstin && (
                  <p className="text-sm text-gray-700">
                    {address.company_name} &middot; GSTIN {address.gstin}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => openEditModal(address)}
                  className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 font-medium"
                >
                  <Edit3 className="w-4 h-4" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(address.id)}
                  disabled={loading}
                  className="flex items-center space-x-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-xl font-medium"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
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

      {modal && (
        <AddressFormModal
          addressId={modal.id}
          initial={modal.initial}
          onClose={() => setModal(null)}
          onSaved={async () => {
            setModal(null);
            await fetchProfile();
          }}
        />
      )}
    </div>
  );
};

export default Addresses;
