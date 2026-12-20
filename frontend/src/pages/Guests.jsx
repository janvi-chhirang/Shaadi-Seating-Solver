
import { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";

import {
  Search,
  UserPlus,
  Users,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Lock,
} from "lucide-react";

import { getGuests, deleteGuest } from "../api/wedding.api";
import AddGuestModal from "../components/AddGuestModal";
import EditGuestModal from "../components/EditGuestModal";

export default function Guests({ isReadOnly = false }) {
  const { weddingId } = useParams();

  const [guests, setGuests] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [guestToDelete, setGuestToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchGuests = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getGuests(weddingId);
      setGuests(response.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load guests."
      );
    } finally {
      setLoading(false);
    }
  }, [weddingId]);

  useEffect(() => {
    fetchGuests();
  }, [fetchGuests]);

  // Close mutation dialogs if this wedding becomes read-only.
  useEffect(() => {
    if (isReadOnly) {
      setShowAddModal(false);
      setSelectedGuest(null);
      setGuestToDelete(null);
    }
  }, [isReadOnly]);

  const handleDeleteGuest = async () => {
    if (!guestToDelete || deleting || isReadOnly) return;

    try {
      setDeleting(true);
      setError("");
      setNotice("");

      await deleteGuest(weddingId, guestToDelete.guestId);

      setGuests((previousGuests) =>
        previousGuests.filter(
          (guest) => guest.guestId !== guestToDelete.guestId
        )
      );

      setNotice(`${guestToDelete.name} was deleted successfully.`);
      setGuestToDelete(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete this guest."
      );
    } finally {
      setDeleting(false);
    }
  };

  const filteredGuests = guests.filter((guest) => {
    const query = search.toLowerCase();

    return (
      guest.name?.toLowerCase().includes(query) ||
      guest.email?.toLowerCase().includes(query) ||
      guest.phone?.toLowerCase().includes(query) ||
      guest.familyId?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm text-stone-500">
            Wedding Management
          </p>

          <h1 className="text-2xl sm:text-3xl font-bold text-stone-800 mt-1">
            Guests
          </h1>

          <p className="text-sm text-stone-500 mt-2">
            {isReadOnly
              ? "View registered wedding attendees and their details."
              : "Manage your wedding attendees and their details."}
          </p>
        </div>

        {!isReadOnly && (
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-rose-600 text-white rounded-xl hover:bg-rose-700 transition shadow-sm"
          >
            <UserPlus size={18} />
            Add Guest
          </button>
        )}
      </div>

      {/* Read-only notice */}
      {isReadOnly && (
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl">
          <Lock size={18} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">
              Guest records are read-only
            </p>
            <p className="text-sm mt-1 text-amber-700">
              This wedding has already taken place. You can view and
              search guest details, but adding, editing, and deleting
              guests is disabled.
            </p>
          </div>
        </div>
      )}

      {/* Notifications */}
      {notice && (
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm">
          <CheckCircle2 size={18} />
          {notice}
          <button
            type="button"
            onClick={() => setNotice("")}
            className="ml-auto"
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="ml-auto"
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Guest Count */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 flex items-center gap-4">
        <div className="bg-rose-50 p-3 rounded-xl">
          <Users className="text-rose-600" size={22} />
        </div>

        <div>
          <p className="text-2xl font-bold text-stone-800">
            {guests.length}
          </p>
          <p className="text-sm text-stone-500">
            Registered Guests
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, phone or family..."
              className="w-full pl-10 pr-4 py-3 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-200"
            />
          </div>

          <button
            type="button"
            onClick={fetchGuests}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-3 border border-stone-200 rounded-xl text-stone-600 hover:bg-stone-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Guest List */}
      <section className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-stone-100">
          <h2 className="font-semibold text-stone-800">
            Guest List
          </h2>

          <p className="text-xs text-stone-400 mt-1">
            Showing {filteredGuests.length} of {guests.length} guests
          </p>
        </div>

        {loading ? (
          <div className="p-12 flex items-center justify-center gap-3 text-stone-500">
            <LoaderCircle className="animate-spin" />
            Loading guests...
          </div>
        ) : error && guests.length === 0 ? (
          <div className="p-8 text-center">
            <AlertCircle className="mx-auto text-red-500 mb-3" />
            <p className="text-sm text-red-600">{error}</p>

            <button
              type="button"
              onClick={fetchGuests}
              className="mt-3 text-sm text-rose-600 underline"
            >
              Try again
            </button>
          </div>
        ) : filteredGuests.length === 0 ? (
          <div className="p-12 text-center">
            <Users
              size={32}
              className="mx-auto text-stone-300 mb-3"
            />

            <p className="font-medium text-stone-700">
              {search
                ? "No matching guests found"
                : "No guests registered yet"}
            </p>

            <p className="text-sm text-stone-400 mt-1">
              {search
                ? "Try another search term."
                : "Your registered guests will appear here."}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-stone-50 text-xs text-stone-500">
                  <tr>
                    <th className="px-5 py-4 font-medium">Guest</th>
                    <th className="px-5 py-4 font-medium">Email</th>
                    <th className="px-5 py-4 font-medium">Phone</th>
                    <th className="px-5 py-4 font-medium">Family ID</th>
                    {!isReadOnly && (
                      <th className="px-5 py-4 font-medium text-right">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-stone-100">
                  {filteredGuests.map((guest) => (
                    <tr
                      key={guest.guestId}
                      className="hover:bg-stone-50 transition"
                    >
                      <td className="px-5 py-4">
                        <span className="font-medium text-stone-800">
                          {guest.name || "Unnamed Guest"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-stone-600">
                        {guest.email || "—"}
                      </td>

                      <td className="px-5 py-4 text-sm text-stone-600">
                        {guest.phone || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <span className="text-xs bg-rose-50 text-rose-700 px-3 py-1 rounded-full">
                          {guest.familyId || "Not assigned"}
                        </span>
                      </td>

                      {!isReadOnly && (
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedGuest(guest)}
                              className="inline-flex items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            >
                              <Pencil size={15} />
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => setGuestToDelete(guest)}
                              className="inline-flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition"
                            >
                              <Trash2 size={15} />
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-stone-100">
              {filteredGuests.map((guest) => (
                <div
                  key={guest.guestId}
                  className="p-4 space-y-3"
                >
                  <div>
                    <p className="font-semibold text-stone-800">
                      {guest.name || "Unnamed Guest"}
                    </p>

                    <p className="text-sm text-stone-500 break-all mt-1">
                      {guest.email || "No email"}
                    </p>

                    <p className="text-sm text-stone-500 mt-1">
                      {guest.phone || "No phone"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs bg-rose-50 text-rose-700 px-3 py-1 rounded-full">
                      {guest.familyId || "Not assigned"}
                    </span>

                    {!isReadOnly && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedGuest(guest)}
                          className="inline-flex items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 rounded-lg"
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => setGuestToDelete(guest)}
                          className="inline-flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 size={15} />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Add Guest Modal */}
      {!isReadOnly && showAddModal && (
        <AddGuestModal
          weddingId={weddingId}
          onClose={() => setShowAddModal(false)}
          onCreated={fetchGuests}
        />
      )}

      {/* Edit Guest Modal */}
      {!isReadOnly && selectedGuest && (
        <EditGuestModal
          weddingId={weddingId}
          guest={selectedGuest}
          onClose={() => setSelectedGuest(null)}
          onUpdated={fetchGuests}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {!isReadOnly && guestToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-guest-title"
            className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-red-50 rounded-xl">
                  <Trash2 className="text-red-600" size={22} />
                </div>

                <div>
                  <h2
                    id="delete-guest-title"
                    className="text-lg font-bold text-stone-800"
                  >
                    Delete Guest?
                  </h2>
                  <p className="text-sm text-stone-500 mt-1">
                    This action cannot be undone.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setGuestToDelete(null)}
                disabled={deleting}
                className="p-2 text-stone-400 hover:bg-stone-100 rounded-lg disabled:opacity-50"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-sm text-stone-600 mt-5">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-stone-800">
                {guestToDelete.name}
              </span>
              ?
            </p>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 mt-7">
              <button
                type="button"
                onClick={() => setGuestToDelete(null)}
                disabled={deleting}
                className="px-4 py-3 border border-stone-200 text-stone-600 rounded-xl hover:bg-stone-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteGuest}
                disabled={deleting}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={17} />
                    Delete Guest
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
