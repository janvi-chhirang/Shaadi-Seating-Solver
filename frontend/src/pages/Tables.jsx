
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Plus,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  Users,
  Armchair,
  Accessibility,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Utensils,
  Lock,
} from "lucide-react";

import {
  getTables,
  getActiveAssignments,
  createTable,
  updateTable,
  deleteTable,
} from "../api/wedding.api";

const ZONES = ["FAMILY", "FRIENDS", "VIP", "GENERAL"];

const EMPTY_FORM = {
  tableNumber: "",
  capacity: 10,
  zone: "GENERAL",
  accessible: false,
};

const zoneStyles = {
  FAMILY: "bg-rose-50 text-rose-700",
  FRIENDS: "bg-blue-50 text-blue-700",
  VIP: "bg-amber-50 text-amber-700",
  GENERAL: "bg-stone-100 text-stone-700",
};

export default function Tables({ isReadOnly = false }) {
  const { weddingId } = useParams();

  const [tables, setTables] = useState([]);
  const [occupancy, setOccupancy] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [deletingTable, setDeletingTable] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const fetchTables = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [tableResponse, assignmentResponse] = await Promise.all([
        getTables(weddingId),
        getActiveAssignments(weddingId),
      ]);

      const tableList = tableResponse.data || [];
      const assignments = assignmentResponse.data?.assignments || [];

      const occupancyMap = {};

      assignments.forEach((table) => {
        occupancyMap[table.tableId] =
          table.seats?.filter((seat) => seat.guest?.guestId).length || 0;
      });

      setTables(tableList);
      setOccupancy(occupancyMap);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load tables.");
    } finally {
      setLoading(false);
    }
  }, [weddingId]);

  useEffect(() => {
    fetchTables();
  }, [fetchTables]);

  // Close mutation dialogs if the wedding becomes read-only.
  useEffect(() => {
    if (isReadOnly) {
      setShowModal(false);
      setEditingTable(null);
      setDeletingTable(null);
      setForm(EMPTY_FORM);
    }
  }, [isReadOnly]);

  const totalCapacity = tables.reduce(
    (sum, table) => sum + table.capacity,
    0
  );

  const totalOccupied = Object.values(occupancy).reduce(
    (sum, count) => sum + count,
    0
  );

  const accessibleCount = tables.filter(
    (table) => table.accessible
  ).length;

  const openCreateModal = () => {
    if (isReadOnly) return;

    setEditingTable(null);
    setForm(EMPTY_FORM);
    setError("");
    setShowModal(true);
  };

  const openEditModal = (table) => {
    if (isReadOnly) return;

    setEditingTable(table);
    setForm({
      tableNumber: String(table.tableNumber),
      capacity: table.capacity,
      zone: table.zone,
      accessible: table.accessible,
    });
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingTable(null);
    setForm(EMPTY_FORM);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (saving || isReadOnly) return;

    const tableData = {
      tableNumber: Number(form.tableNumber),
      capacity: Number(form.capacity),
      zone: form.zone,
      accessible: form.accessible,
    };

    if (
      !Number.isInteger(tableData.tableNumber) ||
      tableData.tableNumber <= 0 ||
      !Number.isInteger(tableData.capacity) ||
      tableData.capacity <= 0
    ) {
      setError("Enter valid positive table number and capacity.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setNotice("");

      if (editingTable) {
        await updateTable(weddingId, editingTable.tableId, tableData);
        setNotice("Table updated successfully.");
      } else {
        await createTable(weddingId, tableData);
        setNotice("Table created successfully.");
      }

      setShowModal(false);
      setEditingTable(null);
      setForm(EMPTY_FORM);
      await fetchTables();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save table.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingTable || deleting || isReadOnly) return;

    try {
      setDeleting(true);
      setError("");
      setNotice("");

      await deleteTable(weddingId, deletingTable.tableId);

      setTables((previous) =>
        previous.filter(
          (table) => table.tableId !== deletingTable.tableId
        )
      );

      setNotice(
        `Table ${deletingTable.tableNumber} deleted successfully.`
      );
      setDeletingTable(null);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        "Unable to delete table. It may contain assigned guests.";

      setError(message);
      setDeletingTable(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm text-stone-500">Wedding Management</p>

          <h1 className="text-2xl sm:text-3xl font-bold text-stone-800 mt-1">
            Tables
          </h1>

          <p className="text-sm text-stone-500 mt-2">
            {isReadOnly
              ? "View seating capacity, zones and accessibility."
              : "Manage seating capacity, zones and accessibility."}
          </p>
        </div>

        {!isReadOnly && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-rose-600 text-white rounded-xl hover:bg-rose-700 transition"
          >
            <Plus size={18} />
            Add Table
          </button>
        )}
      </div>

      {/* Read-only notice */}
      {isReadOnly && (
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl">
          <Lock size={18} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">
              Table configuration is read-only
            </p>
            <p className="text-sm mt-1 text-amber-700">
              This wedding has already taken place. You can view table
              details and occupancy, but creating, editing and deleting
              tables is disabled.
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

      {error && !showModal && (
        <div className="flex items-start gap-2 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
          <AlertCircle size={18} className="shrink-0" />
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

      {/* Statistics */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          icon={<Armchair size={21} />}
          label="Total Tables"
          value={tables.length}
        />
        <StatCard
          icon={<Users size={21} />}
          label="Total Capacity"
          value={totalCapacity}
        />
        <StatCard
          icon={<Utensils size={21} />}
          label="Assigned Guests"
          value={totalOccupied}
        />
        <StatCard
          icon={<Accessibility size={21} />}
          label="Accessible Tables"
          value={accessibleCount}
        />
      </div>

      {/* Table Section */}
      <section className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-stone-100 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-stone-800">All Tables</h2>
            <p className="text-xs text-stone-400 mt-1">
              {tables.length} tables configured
            </p>
          </div>

          <button
            type="button"
            onClick={fetchTables}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2 border border-stone-200 rounded-lg text-sm text-stone-600 hover:bg-stone-50 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="p-12 flex justify-center items-center gap-3 text-stone-500">
            <LoaderCircle className="animate-spin" />
            Loading tables...
          </div>
        ) : error && tables.length === 0 ? (
          <div className="p-10 text-center">
            <AlertCircle className="mx-auto text-red-500 mb-3" />
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={fetchTables}
              className="mt-3 text-sm text-rose-600 underline"
            >
              Try again
            </button>
          </div>
        ) : tables.length === 0 ? (
          <div className="p-12 text-center">
            <Armchair size={34} className="mx-auto text-stone-300 mb-3" />

            <p className="font-medium text-stone-700">
              No tables added yet
            </p>

            <p className="text-sm text-stone-400 mt-1">
              {isReadOnly
                ? "No table records are available for this wedding."
                : "Start by creating your first seating table."}
            </p>

            {!isReadOnly && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 px-4 py-2 bg-rose-600 text-white rounded-lg text-sm"
              >
                Add your first table
              </button>
            )}
          </div>
        ) : (
          <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {tables
              .slice()
              .sort((a, b) => a.tableNumber - b.tableNumber)
              .map((table) => {
                const occupied = occupancy[table.tableId] || 0;

                const percentage = Math.min(
                  100,
                  Math.round((occupied / table.capacity) * 100)
                );

                return (
                  <div
                    key={table.tableId}
                    className="border border-stone-200 rounded-2xl p-4 hover:border-rose-200 transition"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
                          <Armchair size={22} />
                        </div>

                        <div>
                          <h3 className="font-semibold text-stone-800">
                            Table {table.tableNumber}
                          </h3>
                          <p className="text-xs text-stone-400">
                            {table.tableId.slice(0, 8)}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`text-xs px-3 py-1 rounded-full ${
                          zoneStyles[table.zone] || zoneStyles.GENERAL
                        }`}
                      >
                        {table.zone}
                      </span>
                    </div>

                    <div className="mt-5 flex justify-between text-sm">
                      <span className="text-stone-500">Occupancy</span>
                      <span className="font-semibold text-stone-800">
                        {occupied} / {table.capacity}
                      </span>
                    </div>

                    <div className="mt-2 h-2 bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-rose-500 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-4">
                      {table.accessible && (
                        <span className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-lg">
                          <Accessibility size={13} />
                          Accessible
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 text-xs bg-stone-100 text-stone-600 px-2 py-1 rounded-lg">
                        <Users size={13} />
                        Capacity {table.capacity}
                      </span>
                    </div>

                    {!isReadOnly && (
                      <div className="flex gap-2 mt-5 pt-4 border-t border-stone-100">
                        <button
                          type="button"
                          onClick={() => openEditModal(table)}
                          className="flex-1 inline-flex items-center justify-center gap-2 py-2 text-sm text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition"
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingTable(table)}
                          className="flex-1 inline-flex items-center justify-center gap-2 py-2 text-sm text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition"
                        >
                          <Trash2 size={15} />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        )}
      </section>

      {/* Create / Edit Modal */}
      {!isReadOnly && showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold text-stone-800">
                  {editingTable ? "Edit Table" : "Create Table"}
                </h2>
                <p className="text-sm text-stone-500 mt-1">
                  Configure table details.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="p-2 hover:bg-stone-100 rounded-lg"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Table Number
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.tableNumber}
                onChange={(e) =>
                  setForm({ ...form, tableNumber: e.target.value })
                }
                placeholder="e.g. 4"
                className="w-full px-4 py-3 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Seating Capacity
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.capacity}
                onChange={(e) =>
                  setForm({ ...form, capacity: e.target.value })
                }
                className="w-full px-4 py-3 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Table Zone
              </label>
              <select
                value={form.zone}
                onChange={(e) =>
                  setForm({ ...form, zone: e.target.value })
                }
                className="w-full px-4 py-3 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-200"
              >
                {ZONES.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-3 p-4 border border-stone-200 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={form.accessible}
                onChange={(e) =>
                  setForm({ ...form, accessible: e.target.checked })
                }
                className="w-4 h-4 accent-rose-600"
              />
              <div>
                <p className="text-sm font-medium text-stone-800">
                  Wheelchair Accessible
                </p>
                <p className="text-xs text-stone-500">
                  Suitable for guests requiring accessible seating.
                </p>
              </div>
            </label>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="px-4 py-3 border border-stone-200 text-stone-600 rounded-xl"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-rose-600 text-white rounded-xl hover:bg-rose-700 disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Saving...
                  </>
                ) : editingTable ? (
                  "Save Changes"
                ) : (
                  "Create Table"
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation */}
      {!isReadOnly && deletingTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6"
          >
            <div className="flex items-center gap-3">
              <div className="p-3 bg-red-50 rounded-xl">
                <Trash2 className="text-red-600" size={22} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-stone-800">
                  Delete Table?
                </h2>
                <p className="text-sm text-stone-500">
                  This action cannot be undone.
                </p>
              </div>
            </div>

            <p className="text-sm text-stone-600 mt-5">
              Are you sure you want to delete Table{" "}
              <strong>{deletingTable.tableNumber}</strong>? Tables with
              assigned guests cannot be deleted.
            </p>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 mt-7">
              <button
                type="button"
                onClick={() => setDeletingTable(null)}
                disabled={deleting}
                className="px-4 py-3 border border-stone-200 rounded-xl text-stone-600"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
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
                    Delete Table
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

function StatCard({ icon, label, value }) {
  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5">
      <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-3">
        {icon}
      </div>
      <p className="text-2xl font-bold text-stone-800">{value}</p>
      <p className="text-xs sm:text-sm text-stone-500 mt-1">{label}</p>
    </div>
  );
}
