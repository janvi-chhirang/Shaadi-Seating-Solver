
import { useState } from "react";
import { X, CalendarDays, MapPin, Heart, LoaderCircle } from "lucide-react";
import { createWedding } from "../api/wedding.api";

export default function CreateWeddingModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    weddingName: "",
    weddingDate: "",
    venue: "",
    location: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.weddingName.trim()) {
      setError("Please enter a wedding name.");
      return;
    }

    try {
      setLoading(true);

      await createWedding({
        weddingName: form.weddingName.trim(),
        weddingDate: form.weddingDate || null,
        venue: form.venue.trim() || null,
        location: form.location.trim() || null,
      });

      await onCreated();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create wedding."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/40 flex items-end sm:items-center justify-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl p-5 sm:p-7 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start mb-6">
          <div>
            <div className="bg-rose-50 p-3 rounded-xl w-fit mb-3">
              <Heart className="text-rose-600" size={23} />
            </div>

            <h2 className="text-xl font-bold text-stone-800">
              Create New Wedding
            </h2>

            <p className="text-sm text-stone-500 mt-1">
              Add the details of your new wedding event.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-2 rounded-lg hover:bg-stone-100 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={21} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              Wedding Name *
            </label>
            <input
              name="weddingName"
              value={form.weddingName}
              onChange={handleChange}
              placeholder="e.g. Rahul & Sneha Wedding"
              maxLength={100}
              required
              className="w-full border border-stone-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-200 focus:border-rose-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              Wedding Date
            </label>
            <div className="relative">
              <CalendarDays className="absolute left-4 top-3.5 text-stone-400" size={18} />
              <input
                type="date"
                name="weddingDate"
                value={form.weddingDate}
                required
                onChange={handleChange}
                className="w-full border border-stone-200 rounded-xl pl-11 pr-4 py-3 outline-none focus:ring-2 focus:ring-rose-200 focus:border-rose-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              Venue
            </label>
            <input
              name="venue"
              value={form.venue}
              onChange={handleChange}
              placeholder="e.g. The Grand Palace"
              className="w-full border border-stone-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-200 focus:border-rose-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              City / Location
            </label>
            <div className="relative">
              <MapPin className="absolute left-4 top-3.5 text-stone-400" size={18} />
              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. Jaipur"
                className="w-full border border-stone-200 rounded-xl pl-11 pr-4 py-3 outline-none focus:ring-2 focus:ring-rose-200 focus:border-rose-400"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 border border-stone-200 rounded-xl py-3 font-medium text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-rose-600 text-white rounded-xl py-3 font-semibold hover:bg-rose-700 disabled:opacity-60 flex justify-center items-center gap-2"
            >
              {loading ? (
                <>
                  <LoaderCircle className="animate-spin" size={18} />
                  Creating...
                </>
              ) : (
                "Create Wedding"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
