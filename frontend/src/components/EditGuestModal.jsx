
import { useEffect, useState } from "react";
import {
  X,
  UserRoundPen,
  LoaderCircle,
  Accessibility,
} from "lucide-react";

import { updateGuest } from "../api/wedding.api";

export default function EditGuestModal({
  weddingId,
  guest,
  onClose,
  onUpdated,
}) {
  const [form, setForm] = useState({
    name: guest.name || "",
    familyId: guest.familyId || "",
    email: guest.email || "",
    phone: guest.phone || "",
    requiresAccessibleSeating:
      guest.requiresAccessibleSeating || false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setForm({
      name: guest.name || "",
      familyId: guest.familyId || "",
      email: guest.email || "",
      phone: guest.phone || "",
      requiresAccessibleSeating:
        guest.requiresAccessibleSeating || false,
    });
  }, [guest]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim() || !form.familyId.trim()) {
      setError("Guest name and Family ID are required.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await updateGuest(weddingId, guest.guestId, {
        name: form.name.trim(),
        familyId: form.familyId.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        requiresAccessibleSeating:
          form.requiresAccessibleSeating,
      });

      await onUpdated();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update guest details."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-3 sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-stone-100">
          <div>
            <div className="flex items-center gap-2">
              <div className="bg-rose-50 p-2 rounded-lg">
                <UserRoundPen
                  className="text-rose-600"
                  size={19}
                />
              </div>

              <h2 className="text-lg font-semibold text-stone-800">
                Edit Guest
              </h2>
            </div>

            <p className="text-sm text-stone-500 mt-2">
              Update guest information.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-2 rounded-lg hover:bg-stone-100 disabled:opacity-50"
          >
            <X size={20} className="text-stone-500" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">
              Guest Name *
            </label>

            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              maxLength={100}
              className="w-full border border-stone-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-200"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">
              Family ID *
            </label>

            <input
              name="familyId"
              value={form.familyId}
              onChange={handleChange}
              required
              maxLength={100}
              className="w-full border border-stone-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-200"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">
              Email
            </label>

            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              maxLength={254}
              className="w-full border border-stone-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-200"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">
              Phone
            </label>

            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              maxLength={20}
              className="w-full border border-stone-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-200"
            />
          </div>

          <label className="flex items-start gap-3 p-3 rounded-xl border border-stone-200 cursor-pointer">
            <input
              type="checkbox"
              name="requiresAccessibleSeating"
              checked={form.requiresAccessibleSeating}
              onChange={handleChange}
              className="mt-1 accent-rose-600"
            />

            <span>
              <span className="flex items-center gap-2 text-sm font-medium text-stone-700">
                <Accessibility size={17} />
                Accessible Seating Required
              </span>

              <span className="block text-xs text-stone-400 mt-1">
                Mark this guest as requiring accessible seating.
              </span>
            </span>
          </label>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-5 py-3 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="px-5 py-3 rounded-xl bg-rose-600 text-white hover:bg-rose-700 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
