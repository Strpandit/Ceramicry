import { useState } from "react";
import { MapPin, Plus } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../Api";
import { extractApiError } from "../../utils/validation";
import AddressFormModal from "../common/AddressFormModal";
import { Button, Card, EmptyState } from "./ui";

const Addresses = ({ profileData, fetchProfile }) => {
  const [modal, setModal] = useState(null); // { id, initial } | null
  const [busyId, setBusyId] = useState(null);
  const addresses = profileData?.addresses || [];

  const run = async (id, request, success, failure) => {
    setBusyId(id);
    try {
      const res = await request();
      await fetchProfile();
      toast.success(res?.data?.message || success);
    } catch (err) {
      toast.error(extractApiError(err, failure));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (address) => {
    if (!window.confirm(`Delete the address for ${address.name}?`)) return;
    run(address.id, () => api.delete(`addresses/${address.id}`), "Address deleted", "Unable to delete address");
  };

  const handleMakeDefault = (address) =>
    run(
      address.id,
      () => api.patch(`addresses/${address.id}`, { address: { is_default: true } }),
      "Default address updated",
      "Unable to update address"
    );

  const addButton = (
    <Button variant="primary" size="xs" onClick={() => setModal({ id: null, initial: null })}>
      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      Add address
    </Button>
  );

  return (
    <>
      <Card
        title="Addresses"
        description={`${addresses.length} saved ${addresses.length === 1 ? "address" : "addresses"}`}
        action={addresses.length > 0 && addButton}
        bodyClassName={addresses.length ? "p-4 sm:p-5" : ""}
      >
        {addresses.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No saved addresses"
            text="Add a delivery address to check out faster."
            action={addButton}
          />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {addresses.map((address) => (
              <li
                key={address.id}
                className={`flex flex-col rounded-lg border p-4 ${
                  address.is_default ? "border-gray-900" : "border-gray-200"
                }`}
              >
                <div className="mb-2 flex items-center gap-2">
                  <span className="font-medium text-gray-900">{address.name}</span>
                  <span className="rounded border border-gray-200 px-1.5 py-0.5 text-[11px] capitalize text-gray-500">
                    {address.address_type}
                  </span>
                  {address.is_default && (
                    <span className="ml-auto rounded bg-[#A9512A] px-1.5 py-0.5 text-[11px] font-medium text-white">
                      Default
                    </span>
                  )}
                </div>

                <address className="flex-1 not-italic leading-relaxed text-gray-600">
                  {address.address_line1}
                  {address.address_line2 ? `, ${address.address_line2}` : ""}
                  <br />
                  {address.city}, {address.state} {address.pincode}
                  <span className="mt-1 block text-xs text-gray-500">Phone: {address.phone}</span>
                  {address.gstin && (
                    <span className="block text-xs text-gray-500">
                      {address.company_name} · GSTIN {address.gstin}
                    </span>
                  )}
                </address>

                <div className="mt-3 flex items-center gap-1 border-t border-gray-100 pt-3">
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => setModal({ id: address.id, initial: address })}
                    aria-label={`Edit address for ${address.name}`}
                  >
                    Edit
                  </Button>
                  {!address.is_default && (
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => handleMakeDefault(address)}
                      disabled={busyId === address.id}
                    >
                      Set as default
                    </Button>
                  )}
                  <Button
                    variant="danger"
                    size="xs"
                    className="ml-auto"
                    onClick={() => handleDelete(address)}
                    disabled={busyId === address.id}
                    aria-label={`Delete address for ${address.name}`}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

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
    </>
  );
};

export default Addresses;
