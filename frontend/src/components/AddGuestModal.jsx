
import { useState } from "react";
import { X, UserPlus, LoaderCircle, Accessibility } from "lucide-react";
import { createGuest } from "../api/wedding.api";

export default function AddGuestModal({ weddingId, onClose, onCreated }) {
  const [form, setForm] = useState({
    name: "",
    familyId: "",
    email: "",
    phone: "",
    requiresAccessibleSeating: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

      await createGuest(weddingId, {
        name: form.name.trim(),
        familyId: form.familyId.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        requiresAccessibleSeating: form.requiresAccessibleSeating,
      });

      await onCreated();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to register guest."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-3 sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-stone-100">
          <div>
            <div className="flex items-center gap-2">
              <div className="bg-rose-50 p-2 rounded-lg">
                <UserPlus className="text-rose-600" size={19} />
              </div>

              <h2 className="text-lg font-semibold text-stone-800">
                Add Guest
              </h2>
            </div>

            <p className="text-sm text-stone-500 mt-2">
              Register a new wedding attendee.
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
              Guest Name <span className="text-rose-600">*</span>
            </label>

            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter guest name"
              required
              maxLength={100}
              className="w-full border border-stone-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-200"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">
              Family ID <span className="text-rose-600">*</span>
            </label>

            <input
              name="familyId"
              value={form.familyId}
              onChange={handleChange}
              placeholder="Example: FAM001"
              required
              maxLength={100}
              className="w-full border border-stone-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-200"
            />

            <p className="text-xs text-stone-400 mt-1">
              Guests with the same Family ID belong to the same family.
            </p>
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
              placeholder="guest@example.com"
              maxLength={254}
              className="w-full border border-stone-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-200"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">
              Phone Number
            </label>

            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="Enter phone number"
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
                  <LoaderCircle size={17} className="animate-spin" />
                  Registering...
                </>
              ) : (
                <>
                  <UserPlus size={17} />
                  Register Guest
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
