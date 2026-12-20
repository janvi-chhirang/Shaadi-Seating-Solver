
import { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import {
  Users,
  UserRoundX,
  MapPin,
  Armchair,
  Plus,
  ListChecks,
  LoaderCircle,
  AlertCircle,
  Pencil,
  Trash2,
  X,
  Lock,
} from "lucide-react";

import {
  getConstraints,
  createConstraint,
  updateConstraint,
  deleteConstraint,
} from "../api/wedding.api";

import AddConstraintModal from "../components/AddConstraintModal";

const constraintTypes = [
  {
    type: "MUST_SIT_TOGETHER",
    title: "Must Sit Together",
    description: "Keep selected guests at the same table.",
    icon: Users,
    color: "text-emerald-700",
    bg: "bg-emerald-50",
  },
  {
    type: "CANNOT_SIT_TOGETHER",
    title: "Cannot Sit Together",
    description: "Keep selected guests at separate tables.",
    icon: UserRoundX,
    color: "text-rose-700",
    bg: "bg-rose-50",
  },
  {
    type: "PREFERRED_ZONE",
    title: "Preferred Zone",
    description: "Give guests a preferred seating zone.",
    icon: MapPin,
    color: "text-blue-700",
    bg: "bg-blue-50",
  },
  {
    type: "PREFERRED_TABLE",
    title: "Preferred Table",
    description: "Give guests a preferred table.",
    icon: Armchair,
    color: "text-violet-700",
    bg: "bg-violet-50",
  },
];

export default function Constraints({ isReadOnly = false }) {
  const { weddingId } = useParams();

  const [constraints, setConstraints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingConstraint, setEditingConstraint] = useState(null);
  const [deletingConstraint, setDeletingConstraint] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchConstraints = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getConstraints(weddingId);
      setConstraints(response.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load seating constraints."
      );
    } finally {
      setLoading(false);
    }
  }, [weddingId]);

  useEffect(() => {
    fetchConstraints();
  }, [fetchConstraints]);

  // Close mutation dialogs if the wedding becomes read-only.
  useEffect(() => {
    if (isReadOnly) {
      setShowAddModal(false);
      setEditingConstraint(null);
      setDeletingConstraint(null);
    }
  }, [isReadOnly]);

  const handleCreateConstraint = async (payload) => {
    if (isReadOnly) return;

    await createConstraint(weddingId, payload);

    setShowAddModal(false);
    setSuccess("Constraint created successfully.");

    await fetchConstraints();
  };

  const handleUpdateConstraint = async (payload) => {
    if (isReadOnly || !editingConstraint) return;

    await updateConstraint(
      weddingId,
      editingConstraint.constraintId,
      payload
    );

    setEditingConstraint(null);
    setSuccess("Constraint updated successfully.");

    await fetchConstraints();
  };

  const handleDeleteConstraint = async () => {
    if (!deletingConstraint || deleting || isReadOnly) return;

    try {
      setDeleting(true);
      setError("");

      await deleteConstraint(
        weddingId,
        deletingConstraint.constraintId
      );

      setDeletingConstraint(null);
      setSuccess("Constraint deleted successfully.");

      await fetchConstraints();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete constraint."
      );
      setDeletingConstraint(null);
    } finally {
      setDeleting(false);
    }
  };

  const hardCount = constraints.filter(
    (item) => item.priority === "HARD"
  ).length;

  const softCount = constraints.filter(
    (item) => item.priority === "SOFT"
  ).length;

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-rose-600">
            SEATING CONFIGURATION
          </p>

          <h2 className="text-2xl sm:text-3xl font-bold text-stone-800 mt-2">
            Seating Constraints
          </h2>

          <p className="text-sm text-stone-500 mt-2 max-w-xl">
            {isReadOnly
              ? "View the seating rules and guest preferences configured for this wedding."
              : "Define who should sit together, who should stay apart, and each guest's seating preferences."}
          </p>
        </div>

        {!isReadOnly && (
          <button
            type="button"
            onClick={() => {
              setSuccess("");
              setShowAddModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700 transition"
          >
            <Plus size={18} />
            Add Constraint
          </button>
        )}
      </section>

      {/* Read-only notice */}
      {isReadOnly && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 flex items-start gap-3">
          <Lock size={18} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">
              Seating constraints are read-only
            </p>
            <p className="text-sm mt-1 text-amber-700">
              This wedding has already taken place. You can review
              existing seating rules, but adding, editing and deleting
              constraints is disabled.
            </p>
          </div>
        </div>
      )}

      {/* Feedback */}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl p-4 text-sm">
          {success}
        </div>
      )}

      {error && !loading && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm flex items-center gap-2">
          <AlertCircle size={18} />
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

      {/* Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard
          title="Total Constraints"
          value={constraints.length}
          icon={ListChecks}
          color="text-stone-700"
          bg="bg-stone-100"
        />

        <SummaryCard
          title="Hard Constraints"
          value={hardCount}
          icon={AlertCircle}
          color="text-rose-700"
          bg="bg-rose-50"
        />

        <SummaryCard
          title="Soft Preferences"
          value={softCount}
          icon={MapPin}
          color="text-blue-700"
          bg="bg-blue-50"
        />
      </section>

      {/* Constraint categories */}
      <section>
        <h3 className="text-lg font-bold text-stone-800 mb-4">
          Constraint Types
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {constraintTypes.map((item) => {
            const Icon = item.icon;

            const count = constraints.filter(
              (constraint) =>
                constraint.constraintType === item.type
            ).length;

            return (
              <div
                key={item.type}
                className="bg-white border border-stone-200 rounded-2xl p-5"
              >
                <div
                  className={`w-11 h-11 rounded-xl ${item.bg} ${item.color} flex items-center justify-center`}
                >
                  <Icon size={21} />
                </div>

                <h4 className="font-bold text-stone-800 mt-4">
                  {item.title}
                </h4>

                <p className="text-xs text-stone-500 mt-2 leading-relaxed">
                  {item.description}
                </p>

                <p className="text-sm font-semibold text-stone-700 mt-4">
                  {count} configured
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Configured rules */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6">
        <div className="mb-5">
          <h3 className="text-lg font-bold text-stone-800">
            Configured Rules
          </h3>

          <p className="text-sm text-stone-500 mt-1">
            All seating rules for this wedding.
          </p>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-3 text-stone-500">
            <LoaderCircle className="animate-spin" size={20} />
            Loading constraints...
          </div>
        ) : error && constraints.length === 0 ? (
          <div className="py-8 text-center text-stone-500">
            Unable to display constraints.

            <button
              type="button"
              onClick={fetchConstraints}
              className="block mx-auto mt-3 text-rose-600 font-semibold"
            >
              Retry
            </button>
          </div>
        ) : constraints.length === 0 ? (
          <div className="py-12 text-center">
            <div className="w-14 h-14 bg-stone-100 rounded-2xl flex items-center justify-center mx-auto">
              <ListChecks size={25} className="text-stone-400" />
            </div>

            <h4 className="font-bold text-stone-800 mt-4">
              No constraints configured
            </h4>

            <p className="text-sm text-stone-500 mt-2">
              {isReadOnly
                ? "No seating constraints were configured for this wedding."
                : "Start by defining seating rules for your guests."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {constraints.map((constraint) => {
              const type = constraintTypes.find(
                (item) =>
                  item.type === constraint.constraintType
              );

              return (
                <div
                  key={constraint.constraintId}
                  className="border border-stone-200 rounded-xl p-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="min-w-0">
                      <h4 className="font-semibold text-stone-800">
                        {type?.title || constraint.constraintType}
                      </h4>

                      <p className="text-xs text-stone-500 mt-1">
                        {constraint.guestIds?.length || 0} guests
                        {constraint.description
                          ? ` · ${constraint.description}`
                          : ""}
                      </p>

                      {constraint.zone && (
                        <p className="text-xs text-stone-500 mt-1">
                          Preferred zone: {constraint.zone}
                        </p>
                      )}

                      {constraint.tableId && (
                        <p className="text-xs text-stone-500 mt-1">
                          Preferred table: {constraint.tableId}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <span
                        className={`text-xs font-bold px-3 py-1.5 rounded-full ${
                          constraint.priority === "HARD"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {constraint.priority}
                      </span>

                      {!isReadOnly && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setSuccess("");
                              setEditingConstraint(constraint);
                            }}
                            title="Edit constraint"
                            className="p-2 rounded-lg text-stone-500 hover:text-blue-700 hover:bg-blue-50"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setError("");
                              setDeletingConstraint(constraint);
                            }}
                            title="Delete constraint"
                            className="p-2 rounded-lg text-stone-500 hover:text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 size={17} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Create modal */}
      {!isReadOnly && showAddModal && (
        <AddConstraintModal
          weddingId={weddingId}
          onClose={() => setShowAddModal(false)}
          onCreated={handleCreateConstraint}
        />
      )}

      {/* Edit modal */}
      {!isReadOnly && editingConstraint && (
        <AddConstraintModal
          weddingId={weddingId}
          constraint={editingConstraint}
          onClose={() => setEditingConstraint(null)}
          onCreated={handleUpdateConstraint}
        />
      )}

      {/* Delete confirmation */}
      {!isReadOnly && deletingConstraint && (
        <div className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl">
            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center mb-4">
              <Trash2 size={22} />
            </div>

            <h3 className="text-lg font-bold text-stone-800">
              Delete Constraint?
            </h3>

            <p className="text-sm text-stone-500 mt-2 leading-relaxed">
              Are you sure you want to delete this seating rule?
              This action cannot be undone.
            </p>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 mt-7">
              <button
                type="button"
                onClick={() => setDeletingConstraint(null)}
                disabled={deleting}
                className="px-5 py-3 rounded-xl border border-stone-300 text-stone-700 font-semibold hover:bg-stone-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteConstraint}
                disabled={deleting}
                className="px-5 py-3 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {deleting && (
                  <LoaderCircle size={17} className="animate-spin" />
                )}
                {deleting ? "Deleting..." : "Delete Constraint"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon: Icon, color, bg }) {
  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-stone-500">{title}</p>
        <div
          className={`w-10 h-10 rounded-xl ${bg} ${color} flex items-center justify-center`}
        >
          <Icon size={19} />
        </div>
      </div>

      <p className="text-3xl font-bold text-stone-800 mt-3">
        {value}
      </p>
    </div>
  );
}
