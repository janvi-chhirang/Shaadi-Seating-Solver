
import { useMemo, useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import {
  Brain,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Users,
  Armchair,
  RefreshCw,
  MoveRight,
  X,
  Save,
  ShieldCheck,
  Send,
  Lock,
} from "lucide-react";

import {
  optimizeWedding,
  getAssignments,
  moveGuest,
  publishAssignment,
} from "../api/wedding.api";

export default function Optimize({ isReadOnly = false }) {
  const { weddingId } = useParams();

  const [loading, setLoading] = useState(false);
  const [moving, setMoving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [selectedGuest, setSelectedGuest] = useState(null);
  const [targetTableId, setTargetTableId] = useState("");
  const [targetSeatNumber, setTargetSeatNumber] = useState("");

  const [showPublishModal, setShowPublishModal] = useState(false);

  const isPublished = result?.status === "PUBLISHED";

  // Close mutation dialogs when the wedding becomes read-only.
  useEffect(() => {
    if (isReadOnly) {
      setSelectedGuest(null);
      setShowPublishModal(false);
    }
  }, [isReadOnly]);

  const handleOptimize = async () => {
    if (isReadOnly) return;

    try {
      setLoading(true);
      setError("");
      setNotice("");
      setSelectedGuest(null);
      setShowPublishModal(false);

      const response = await optimizeWedding(weddingId);

      if (!response.success) {
        throw new Error("Optimization failed");
      }

      setResult(response.data);
      setNotice("A new seating draft has been generated.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.detail ||
          err.message ||
          "Unable to optimize seating"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOpenMove = (guest, currentTable) => {
    if (isReadOnly || isPublished) return;

    setError("");
    setNotice("");

    setSelectedGuest({
      ...guest,
      currentTableId: currentTable.tableId,
    });

    setTargetTableId("");
    setTargetSeatNumber("");
  };

  const availableSeats = useMemo(() => {
    if (!result || !targetTableId) return [];

    const table = result.assignments.find(
      (item) => item.tableId === targetTableId
    );

    return table ? table.seats.filter((seat) => !seat.guest) : [];
  }, [result, targetTableId]);

  const handleMoveGuest = async () => {
    if (isReadOnly) return;

    if (!selectedGuest || !targetTableId || !targetSeatNumber) {
      setError("Please select a destination table and empty seat.");
      return;
    }

    try {
      setMoving(true);
      setError("");
      setNotice("");

      await moveGuest(
        weddingId,
        result.version,
        selectedGuest.guestId,
        targetTableId,
        Number(targetSeatNumber)
      );

      const refreshed = await getAssignments(weddingId, result.version);

      if (!refreshed.success) {
        throw new Error("Unable to refresh the seating arrangement.");
      }

      setResult((previous) => ({
        ...previous,
        assignments: refreshed.data,
      }));

      setSelectedGuest(null);

      setNotice(`${selectedGuest.guestName} was moved successfully.`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.detail ||
          err.message ||
          "Unable to move guest"
      );
    } finally {
      setMoving(false);
    }
  };

  const handlePublish = async () => {
    if (isReadOnly) return;

    if (!result || result.status !== "DRAFT") return;

    try {
      setPublishing(true);
      setError("");
      setNotice("");

      const response = await publishAssignment(weddingId, result.version);

      if (!response.success) {
        throw new Error("Unable to publish seating arrangement");
      }

      setResult((previous) => ({
        ...previous,
        status: "PUBLISHED",
        publishedAt: response.data.publishedAt,
      }));

      setShowPublishModal(false);
      setSelectedGuest(null);

      setNotice("Seating arrangement published successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.detail ||
          err.message ||
          "Unable to publish seating arrangement"
      );
    } finally {
      setPublishing(false);
    }
  };

  const totalGuests = result?.assignmentCount || 0;
  const tablesUsed = result?.assignments?.length || 0;

  return (
    <div className="min-h-screen bg-[#faf9f6] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-purple-600">
            <Brain size={18} />
            Smart Seating Optimization
          </div>

          <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
            Optimize Seating
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-gray-500 sm:text-base">
            Generate an optimized seating arrangement using guest preferences,
            table capacities and seating constraints.
          </p>
        </div>

        {/* Read-only notice */}
        {isReadOnly && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
            <Lock size={19} className="mt-0.5 shrink-0" />

            <div>
              <p className="font-semibold text-sm">
                Optimization is disabled
              </p>

              <p className="mt-1 text-sm text-amber-700">
                This wedding has already taken place. Existing seating
                information can be viewed, but generating new arrangements,
                moving guests and publishing changes are disabled.
              </p>
            </div>
          </div>
        )}

        {/* Optimization Action */}
        <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-purple-100 p-3 text-purple-600">
                <Sparkles size={26} />
              </div>

              <div>
                <h2 className="font-semibold text-gray-900">
                  Automated Seating Optimizer
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Find a feasible seating arrangement using your rules and constraints.
                </p>
              </div>
            </div>

            {!isReadOnly && (
              <button
                onClick={handleOptimize}
                disabled={loading || moving || publishing}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Optimizing...
                  </>
                ) : result?.status === "PUBLISHED" ? (
                  <>
                    <RefreshCw size={18} />
                    Create New Draft
                  </>
                ) : result ? (
                  <>
                    <RefreshCw size={18} />
                    Optimize Again
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    Generate Seating
                  </>
                )}
              </button>
            )}
          </div>

          {loading && (
            <div className="mt-5 rounded-xl bg-purple-50 p-4">
              <div className="flex items-center gap-3 text-sm text-purple-700">
                <Loader2 size={18} className="animate-spin" />
                The solver is analyzing your guests, tables and constraints.
              </div>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />

            <div className="min-w-0">
              <p className="font-semibold">Action failed</p>
              <p className="mt-1 text-sm">{error}</p>
            </div>

            <button
              onClick={() => setError("")}
              className="ml-auto"
              aria-label="Dismiss error"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Success Notice */}
        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
            <CheckCircle2 size={18} />
            {notice}
          </div>
        )}

        {/* Results */}
        {result && (
          <>
            <div className="flex items-center gap-2 text-green-700">
              <CheckCircle2 size={20} />

              <span className="font-semibold">
                Optimization completed successfully
              </span>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryCard
                label="Solver Status"
                value={result.solverStatus}
                icon={<Brain size={20} />}
              />

              <SummaryCard
                label="Guests Assigned"
                value={totalGuests}
                icon={<Users size={20} />}
              />

              <SummaryCard
                label="Tables Used"
                value={tablesUsed}
                icon={<Armchair size={20} />}
              />

              <SummaryCard
                label="Objective Value"
                value={result.objectiveValue}
                icon={<Sparkles size={20} />}
              />
            </div>

            {/* Draft / Published Information */}
            <div
              className={`rounded-xl border p-4 ${
                isPublished
                  ? "border-green-200 bg-green-50"
                  : "border-amber-200 bg-amber-50"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p
                    className={`font-semibold ${
                      isPublished ? "text-green-900" : "text-amber-900"
                    }`}
                  >
                    {isPublished
                      ? "Published arrangement"
                      : "Draft arrangement"}
                  </p>

                  <p
                    className={`mt-1 break-all text-xs ${
                      isPublished ? "text-green-700" : "text-amber-700"
                    }`}
                  >
                    Version: {result.version}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    isPublished
                      ? "bg-green-200 text-green-900"
                      : "bg-amber-200 text-amber-900"
                  }`}
                >
                  {result.status}
                </span>
              </div>

              <p
                className={`mt-3 text-sm ${
                  isPublished ? "text-green-800" : "text-amber-800"
                }`}
              >
                {isPublished
                  ? "This arrangement is now the active published seating plan. Manual editing is disabled."
                  : "Review this arrangement and make any required changes before publishing. Your existing published arrangement remains unchanged."}
              </p>

              {isPublished && result.publishedAt && (
                <p className="mt-2 text-xs text-green-700">
                  Published on:{" "}
                  {new Date(result.publishedAt).toLocaleString("en-IN")}
                </p>
              )}
            </div>

            {/* Publish Action */}
            {!isReadOnly && !isPublished && (
              <div className="rounded-xl border border-green-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-green-100 p-2 text-green-700">
                      <ShieldCheck size={22} />
                    </div>

                    <div>
                      <h2 className="font-semibold text-gray-900">
                        Ready to publish?
                      </h2>

                      <p className="mt-1 text-sm text-gray-500">
                        Review your seating arrangement before making it active.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setError("");
                      setShowPublishModal(true);
                    }}
                    disabled={moving || publishing || loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    <Send size={18} />
                    Publish Arrangement
                  </button>
                </div>
              </div>
            )}

            {/* Manual Movement */}
            <div className="rounded-xl border border-purple-100 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-purple-100 p-2 text-purple-600">
                  <MoveRight size={21} />
                </div>

                <div>
                  <h2 className="font-semibold text-gray-900">
                    Manual seating adjustment
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    {isReadOnly
                      ? "This wedding is read-only. Manual seating changes are disabled."
                      : isPublished
                        ? "This arrangement has been published. Manual changes are disabled."
                        : "Move guests between tables while preserving draft validation."}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm text-gray-600">
                {isReadOnly
                  ? "You can review the existing seating arrangement below."
                  : isPublished
                    ? "Generate a new draft if you need to make further changes."
                    : "Use the Move button on an occupied seat to change a guest's table or seat."}
              </p>
            </div>

            {/* Table Assignments */}
            <div>
              <h2 className="mb-4 text-lg font-bold text-gray-900">
                {isPublished
                  ? "Published Seating Arrangement"
                  : "Generated Seating Arrangement"}
              </h2>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {result.assignments.map((table) => {
                  const occupied = table.seats.filter(
                    (seat) => seat.guest
                  ).length;

                  return (
                    <div
                      key={table.tableId}
                      className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            Table {table.tableNumber}
                          </h3>

                          <p className="mt-1 text-xs text-gray-500">
                            {table.zone} Zone
                          </p>
                        </div>

                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                          {occupied}/{table.capacity} seats
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {table.seats.map((seat) => (
                          <div
                            key={seat.seatNumber}
                            className={`min-w-0 rounded-lg border p-3 ${
                              seat.guest
                                ? "border-purple-100 bg-purple-50"
                                : "border-dashed border-gray-200 bg-gray-50"
                            }`}
                          >
                            <p className="text-xs text-gray-400">
                              Seat {seat.seatNumber}
                            </p>

                            <p className="mt-1 truncate text-sm font-medium text-gray-800">
                              {seat.guest?.guestName || "Empty"}
                            </p>

                            {seat.guest && !isPublished && !isReadOnly && (
                              <button
                                onClick={() =>
                                  handleOpenMove(seat.guest, table)
                                }
                                disabled={moving || publishing}
                                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-purple-700 hover:text-purple-900 disabled:opacity-50"
                              >
                                <MoveRight size={13} />
                                Move
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      {table.accessible && (
                        <p className="mt-3 text-xs font-medium text-green-700">
                          Accessible table
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* Empty state for past wedding */}
        {isReadOnly && !result && !loading && !error && (
          <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center">
            <Armchair size={36} className="mx-auto text-stone-300" />

            <h2 className="mt-4 font-semibold text-gray-800">
              No seating result loaded
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              There is no seating arrangement currently loaded for this
              wedding. New optimization is disabled in read-only mode.
            </p>
          </div>
        )}
      </div>

      {/* Move Guest Modal */}
      {!isReadOnly && selectedGuest && !isPublished && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Move Guest
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Moving {selectedGuest.guestName}
                </p>
              </div>

              <button
                onClick={() => setSelectedGuest(null)}
                disabled={moving}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close modal"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Destination table
                </label>

                <select
                  value={targetTableId}
                  onChange={(event) => {
                    setTargetTableId(event.target.value);
                    setTargetSeatNumber("");
                  }}
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                >
                  <option value="">Select a table</option>

                  {result.assignments.map((table) => (
                    <option key={table.tableId} value={table.tableId}>
                      Table {table.tableNumber} — {table.zone}
                      {table.tableId === selectedGuest.currentTableId
                        ? " (Current table)"
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Available seat
                </label>

                <select
                  value={targetSeatNumber}
                  onChange={(event) =>
                    setTargetSeatNumber(event.target.value)
                  }
                  disabled={!targetTableId || availableSeats.length === 0}
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 disabled:bg-gray-100"
                >
                  <option value="">
                    {!targetTableId
                      ? "Select a table first"
                      : availableSeats.length === 0
                        ? "No empty seats available"
                        : "Select an empty seat"}
                  </option>

                  {availableSeats.map((seat) => (
                    <option key={seat.seatNumber} value={seat.seatNumber}>
                      Seat {seat.seatNumber}
                    </option>
                  ))}
                </select>
              </div>

              {targetTableId && (
                <p className="text-xs text-gray-500">
                  {availableSeats.length} empty seat(s) available at the
                  selected table.
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                onClick={() => setSelectedGuest(null)}
                disabled={moving}
                className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={handleMoveGuest}
                disabled={moving || !targetTableId || !targetSeatNumber}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {moving ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={17} />
                    Save Movement
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Publish Confirmation Modal */}
      {!isReadOnly && showPublishModal && result?.status === "DRAFT" && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-green-700">
              <ShieldCheck size={26} />
            </div>

            <h2 className="mt-4 text-xl font-bold text-gray-900">
              Publish seating arrangement?
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-600">
              You are about to publish the seating arrangement for all{" "}
              {totalGuests} guests across {tablesUsed} tables.
            </p>

            <div className="mt-4 rounded-xl bg-gray-50 p-4">
              <p className="text-xs font-medium text-gray-500">
                Draft version
              </p>

              <p className="mt-1 break-all text-sm font-semibold text-gray-800">
                {result.version}
              </p>
            </div>

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-sm text-amber-800">
                Once published, this version becomes the active seating
                arrangement. Manual editing of this version will no longer
                be allowed.
              </p>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                onClick={() => setShowPublishModal(false)}
                disabled={publishing}
                className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Review Again
              </button>

              <button
                onClick={handlePublish}
                disabled={publishing}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {publishing ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Publishing...
                  </>
                ) : (
                  <>
                    <Send size={17} />
                    Confirm Publish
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

function SummaryCard({ label, value, icon }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{label}</p>
        <span className="text-purple-600">{icon}</span>
      </div>

      <p className="mt-3 break-words text-2xl font-bold text-gray-900">
        {value}
      </p>
    </div>
  );
}
