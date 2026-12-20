
import { useEffect, useMemo, useState } from "react";
import {
  X,
  Search,
  LoaderCircle,
  AlertCircle,
  Lock,
} from "lucide-react";
import { getGuests, getTables } from "../api/wedding.api";

const TYPES = [
  { value: "MUST_SIT_TOGETHER", label: "Must Sit Together" },
  { value: "CANNOT_SIT_TOGETHER", label: "Cannot Sit Together" },
  { value: "PREFERRED_ZONE", label: "Preferred Zone" },
  { value: "PREFERRED_TABLE", label: "Preferred Table" },
];

const getInitialForm = (constraint) => ({
  constraintType: constraint?.constraintType || "MUST_SIT_TOGETHER",
  guestIds: constraint?.guestIds || [],
  priority:
    constraint?.priority ||
    (["MUST_SIT_TOGETHER", "CANNOT_SIT_TOGETHER"].includes(
      constraint?.constraintType
    )
      ? "HARD"
      : "SOFT"),
  zone: constraint?.zone || "",
  tableId: constraint?.tableId || "",
  description: constraint?.description || "",
});

export default function AddConstraintModal({
  weddingId,
  onClose,
  onCreated,
  constraint = null,
}) {
  const isEditing = Boolean(constraint);

  const [guests, setGuests] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(() => getInitialForm(constraint));

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const [guestResponse, tableResponse] = await Promise.all([
          getGuests(weddingId),
          getTables(weddingId),
        ]);

        setGuests(guestResponse.data || []);
        setTables(tableResponse.data || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load guests and tables."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [weddingId]);

  const zones = useMemo(
    () =>
      [...new Set(tables.map((table) => table.zone).filter(Boolean))].sort(),
    [tables]
  );

  const filteredGuests = useMemo(() => {
    const query = search.toLowerCase().trim();

    if (!query) return guests;

    return guests.filter(
      (guest) =>
        guest.name?.toLowerCase().includes(query) ||
        guest.familyId?.toLowerCase().includes(query)
    );
  }, [guests, search]);

  const isGroupConstraint = [
    "MUST_SIT_TOGETHER",
    "CANNOT_SIT_TOGETHER",
  ].includes(form.constraintType);

  const updateField = (field, value) => {
    setForm((previous) => {
      const updated = { ...previous, [field]: value };

      if (field === "constraintType") {
        updated.priority = [
          "MUST_SIT_TOGETHER",
          "CANNOT_SIT_TOGETHER",
        ].includes(value)
          ? "HARD"
          : "SOFT";

        updated.zone = "";
        updated.tableId = "";
      }

      return updated;
    });

    setError("");
  };

  const toggleGuest = (guestId) => {
    setForm((previous) => ({
      ...previous,
      guestIds: previous.guestIds.includes(guestId)
        ? previous.guestIds.filter((id) => id !== guestId)
        : [...previous.guestIds, guestId],
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (form.guestIds.length === 0) {
      setError("Please select at least one guest.");
      return;
    }

    if (isGroupConstraint && form.guestIds.length < 2) {
      setError("Please select at least two guests for this constraint.");
      return;
    }

    if (form.constraintType === "PREFERRED_ZONE" && !form.zone) {
      setError("Please select a preferred zone.");
      return;
    }

    if (form.constraintType === "PREFERRED_TABLE" && !form.tableId) {
      setError("Please select a preferred table.");
      return;
    }

    const payload = {
      constraintType: form.constraintType,
      guestIds: form.guestIds,
      priority: form.priority,
      ...(form.constraintType === "PREFERRED_ZONE" && {
        zone: form.zone,
      }),
      ...(form.constraintType === "PREFERRED_TABLE" && {
        tableId: form.tableId,
      }),
      description: form.description.trim(),
    };

    try {
      setSaving(true);
      await onCreated(payload);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          `Unable to ${isEditing ? "update" : "create"} constraint.`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl shadow-xl">
        {/* Header */}
        <div className="sticky top-0 bg-white z-10 border-b border-stone-200 px-5 sm:px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-stone-800">
              {isEditing ? "Edit Constraint" : "Add Constraint"}
            </h2>

            <p className="text-sm text-stone-500 mt-1">
              {isEditing
                ? "Update this seating rule."
                : "Define a seating rule for your guests."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="p-2 rounded-lg hover:bg-stone-100 text-stone-500 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {loading ? (
            <div className="py-12 flex justify-center items-center gap-3 text-stone-500">
              <LoaderCircle className="animate-spin" />
              Loading guests and tables...
            </div>
          ) : (
            <>
              {/* Constraint Type */}
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">
                  Constraint Type
                </label>

                <select
                  value={form.constraintType}
                  disabled={isEditing}
                  onChange={(e) =>
                    updateField("constraintType", e.target.value)
                  }
                  className="w-full border border-stone-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-200 disabled:bg-stone-100 disabled:text-stone-500 disabled:cursor-not-allowed"
                >
                  {TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>

                {isEditing && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-stone-500">
                    <Lock size={13} />
                    Constraint type cannot be changed after creation.
                  </p>
                )}
              </div>

              {/* Guest Selection */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-semibold text-stone-700">
                    Select Guests
                  </label>

                  <span className="text-xs text-rose-600 font-semibold">
                    {form.guestIds.length} selected
                  </span>
                </div>

                <div className="relative mb-3">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
                  />

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by guest name or family ID..."
                    className="w-full border border-stone-300 rounded-xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-rose-200"
                  />
                </div>

                <div className="border border-stone-200 rounded-xl max-h-52 overflow-y-auto divide-y divide-stone-100">
                  {filteredGuests.length === 0 ? (
                    <p className="p-5 text-center text-sm text-stone-500">
                      No guests found.
                    </p>
                  ) : (
                    filteredGuests.map((guest) => (
                      <label
                        key={guest.guestId}
                        className="flex items-center gap-3 p-3 hover:bg-stone-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={form.guestIds.includes(guest.guestId)}
                          onChange={() => toggleGuest(guest.guestId)}
                          className="w-4 h-4 accent-rose-600"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-stone-800">
                            {guest.name}
                          </p>

                          <p className="text-xs text-stone-500">
                            Family: {guest.familyId || "Not assigned"}
                          </p>
                        </div>

                        {guest.requiresAccessibleSeating && (
                          <span className="text-xs text-blue-700 bg-blue-50 px-2 py-1 rounded-lg shrink-0">
                            Accessible
                          </span>
                        )}
                      </label>
                    ))
                  )}
                </div>

                {form.guestIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((previous) => ({
                        ...previous,
                        guestIds: [],
                      }))
                    }
                    className="text-xs text-rose-600 font-semibold mt-2"
                  >
                    Clear selection
                  </button>
                )}
              </div>

              {/* Preferred Zone */}
              {form.constraintType === "PREFERRED_ZONE" && (
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-2">
                    Preferred Zone
                  </label>

                  <select
                    value={form.zone}
                    onChange={(e) => updateField("zone", e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-200"
                  >
                    <option value="">Select a zone</option>

                    {zones.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}

                    {form.zone && !zones.includes(form.zone) && (
                      <option value={form.zone}>{form.zone}</option>
                    )}
                  </select>

                  {zones.length === 0 && (
                    <p className="text-xs text-amber-700 mt-2">
                      Create a table first to configure available zones.
                    </p>
                  )}
                </div>
              )}

              {/* Preferred Table */}
              {form.constraintType === "PREFERRED_TABLE" && (
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-2">
                    Preferred Table
                  </label>

                  <select
                    value={form.tableId}
                    onChange={(e) => updateField("tableId", e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-200"
                  >
                    <option value="">Select a table</option>

                    {tables.map((table) => (
                      <option key={table.tableId} value={table.tableId}>
                        Table {table.tableNumber} · {table.zone} · Capacity{" "}
                        {table.capacity}
                      </option>
                    ))}

                    {form.tableId &&
                      !tables.some(
                        (table) => table.tableId === form.tableId
                      ) && (
                        <option value={form.tableId}>
                          Previously selected table
                        </option>
                      )}
                  </select>
                </div>
              )}

              {/* Priority */}
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">
                  Priority
                </label>

                <div className="grid grid-cols-2 gap-3">
                  {["HARD", "SOFT"].map((priority) => (
                    <button
                      key={priority}
                      type="button"
                      onClick={() => updateField("priority", priority)}
                      className={`rounded-xl border p-3 text-sm font-semibold transition ${
                        form.priority === priority
                          ? priority === "HARD"
                            ? "border-rose-500 bg-rose-50 text-rose-700"
                            : "border-blue-500 bg-blue-50 text-blue-700"
                          : "border-stone-200 text-stone-600 hover:bg-stone-50"
                      }`}
                    >
                      {priority}
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">
                  Description (Optional)
                </label>

                <textarea
                  value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  rows={3}
                  maxLength={300}
                  placeholder="Add a note about this seating rule..."
                  className="w-full border border-stone-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-rose-200 resize-none"
                />
              </div>
            </>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Footer */}
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-5 py-3 rounded-xl border border-stone-300 text-stone-700 font-semibold hover:bg-stone-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || saving}
              className="px-5 py-3 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700 disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {saving && (
                <LoaderCircle size={17} className="animate-spin" />
              )}

              {saving
                ? isEditing
                  ? "Updating..."
                  : "Creating..."
                : isEditing
                  ? "Save Changes"
                  : "Create Constraint"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
