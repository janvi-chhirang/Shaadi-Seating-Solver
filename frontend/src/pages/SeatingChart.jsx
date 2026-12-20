
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Armchair,
  Users,
  Accessibility,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Crown,
  DoorOpen,
  History,
  RotateCcw,
  Trash2,
  Eye,
  X,
  CalendarDays,
  Clock3,
  Lock,
} from "lucide-react";

import {
  getActiveAssignments,
  getAssignments,
  getPublishedVersions,
  restoreAssignmentVersion,
  deletePublishedVersion,
} from "../api/wedding.api";

/*
  Design tokens:
  ivory     #FBF8F3
  linen     #F3EDE3
  rule      #E6DDCF
  ink       #2A2030
  mute      #7A6E80
  aubergine #4B2E5C
  gold      #B08A4B
  sage      #4F7A5E
  rose      #A3424D
*/

const FONT_CSS = `
@keyframes pop-in {
  from { opacity: 0; transform: scale(.97); }
  to { opacity: 1; transform: scale(1); }
}
.pop-in { animation: pop-in .16s ease-out; }
@media (prefers-reduced-motion: reduce) {
  .pop-in { animation: none; }
}
`;

const zoneStyles = {
  FAMILY: "bg-[#A3424D]/10 text-[#7E2F38]",
  FRIENDS: "bg-[#4B2E5C]/10 text-[#4B2E5C]",
  VIP: "bg-[#B08A4B]/20 text-[#7C5F2B]",
  GENERAL: "bg-[#F3EDE3] text-[#5E5364]",
};

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

function formatDate(date) {
  if (!date) return "Date unavailable";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Stat({ label, value, note }) {
  return (
    <div className="border-b border-r border-[#E6DDCF] px-5 py-5 [&:nth-child(2n)]:border-r-0 [&:nth-last-child(-n+2)]:border-b-0 lg:border-b-0 lg:[&:nth-child(2n)]:border-r lg:last:border-r-0">
      <dt className="text-sm text-[#7A6E80]">{label}</dt>
      <dd className="mt-1 text-4xl font-semibold text-[#2A2030]">
        {value}
      </dd>
      <p className="mt-0.5 text-xs text-[#A89C8A]">{note}</p>
    </div>
  );
}

function TableCard({ table }) {
  const [selectedSeat, setSelectedSeat] = useState(null);

  const seats = [...table.seats].sort(
    (a, b) => a.seatNumber - b.seatNumber
  );

  const count = seats.length;
  const occupied = seats.filter((seat) => seat.guest).length;

  const percentage = table.capacity
    ? Math.round((occupied / table.capacity) * 100)
    : 0;

  const SEAT = 40;
  const radius = Math.max(
    80,
    Math.ceil((count * (SEAT + 6)) / (2 * Math.PI))
  );

  const size = radius * 2 + SEAT + 12;
  const surface = (radius - SEAT / 2 - 4) * 2;

  return (
    <article className="rounded-3xl border border-[#E6DDCF] bg-white p-5 sm:p-6">
      {/* Heading */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-2xl font-semibold leading-tight text-[#2A2030]">
            Table {table.tableNumber}
          </h3>

          <span
            className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              zoneStyles[table.zone] || zoneStyles.GENERAL
            }`}
          >
            {table.zone || "GENERAL"} zone
          </span>
        </div>

        <div className="text-right">
          <p className="text-3xl font-semibold leading-none text-[#4B2E5C]">
            {occupied}
            <span className="text-lg font-medium text-[#A89C8A]">
              /{table.capacity}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#7A6E80]">seated</p>
        </div>
      </div>

      {/* Occupancy */}
      <div
        className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#F3EDE3]"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Table ${table.tableNumber} occupancy`}
      >
        <div
          className="h-full rounded-full bg-[#B08A4B]"
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Round table */}
      <div className="mt-6 flex justify-center overflow-x-auto">
        <div
          className="relative shrink-0"
          style={{ width: size, height: size }}
        >
          <div
            className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-[#E6DDCF] bg-[#F3EDE3]"
            style={{ width: surface, height: surface }}
          >
            <span className="text-4xl font-semibold leading-none text-[#4B2E5C]">
              {table.tableNumber}
            </span>
            <span className="mt-1 text-xs text-[#7A6E80]">
              {count - occupied} empty
            </span>
          </div>

          {seats.map((seat, index) => {
            const angle =
              (index / count) * Math.PI * 2 - Math.PI / 2;

            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;

            const style = {
              width: SEAT,
              height: SEAT,
              left: `calc(50% + ${x}px)`,
              top: `calc(50% + ${y}px)`,
              transform: "translate(-50%, -50%)",
            };

            const guest = seat.guest;

            if (!guest) {
              return (
                <div
                  key={seat.seatNumber}
                  className="absolute flex items-center justify-center rounded-full border border-dashed border-[#CDBFA9] bg-white text-xs text-[#A89C8A]"
                  style={style}
                  title={`Seat ${seat.seatNumber} – empty`}
                >
                  {seat.seatNumber}
                </div>
              );
            }

            const isSelected =
              selectedSeat?.seatNumber === seat.seatNumber;

            return (
              <button
                key={seat.seatNumber}
                type="button"
                title={`${guest.guestName}, seat ${seat.seatNumber}`}
                aria-label={`${guest.guestName}, seat ${seat.seatNumber}`}
                aria-pressed={isSelected}
                onClick={() =>
                  setSelectedSeat(
                    isSelected
                      ? null
                      : {
                          guest,
                          seatNumber: seat.seatNumber,
                        }
                  )
                }
                className={`absolute flex items-center justify-center rounded-full bg-[#4B2E5C] text-xs font-semibold text-white transition hover:bg-[#6A4580] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B08A4B]/50 ${
                  isSelected ? "ring-4 ring-[#B08A4B]/60" : ""
                }`}
                style={style}
              >
                {getInitials(guest.guestName)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected guest */}
      {selectedSeat ? (
        <div className="pop-in mt-5 rounded-2xl border border-[#B08A4B]/35 bg-[#B08A4B]/[0.07] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#4B2E5C] text-xs font-semibold text-white">
                {getInitials(selectedSeat.guest.guestName)}
              </div>

              <div className="min-w-0">
                <h4 className="break-words text-xl font-semibold leading-tight text-[#2A2030]">
                  {selectedSeat.guest.guestName}
                </h4>
                <p className="text-xs text-[#7A6E80]">
                  Table {table.tableNumber}, seat{" "}
                  {selectedSeat.seatNumber}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedSeat(null)}
              aria-label="Close guest details"
              className="shrink-0 rounded-full p-1.5 text-[#7A6E80] transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B2E5C]"
            >
              <X size={17} />
            </button>
          </div>

          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-xs text-[#7A6E80]">Family ID</dt>
              <dd className="break-all font-medium text-[#2A2030]">
                {selectedSeat.guest.familyId || "Not specified"}
              </dd>
            </div>

            {selectedSeat.guest.email && (
              <div>
                <dt className="text-xs text-[#7A6E80]">Email</dt>
                <dd className="break-all text-[#2A2030]">
                  {selectedSeat.guest.email}
                </dd>
              </div>
            )}
          </dl>
        </div>
      ) : (
        occupied > 0 && (
          <p className="mt-4 text-center text-xs text-[#A89C8A]">
            Select a seat to see guest details.
          </p>
        )
      )}

      {/* Footer */}
      {table.accessible && (
        <div className="mt-4 flex items-center gap-1.5 border-t border-[#EFE8DC] pt-3 text-xs font-semibold text-[#3B6048]">
          <Accessibility size={14} />
          Accessible table
        </div>
      )}
    </article>
  );
}

function ConfirmModal({
  action,
  version,
  busy,
  onCancel,
  onConfirm,
}) {
  if (!action || !version) return null;

  const deleting = action === "delete";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2030]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div className="pop-in w-full max-w-md rounded-3xl bg-[#FBF8F3] p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-full text-white ${
              deleting ? "bg-[#A3424D]" : "bg-[#4B2E5C]"
            }`}
          >
            {deleting ? (
              <Trash2 size={21} />
            ) : (
              <RotateCcw size={21} />
            )}
          </div>

          <button
            onClick={onCancel}
            disabled={busy}
            aria-label="Close"
            className="rounded-full p-2 text-[#7A6E80] transition hover:bg-[#F3EDE3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4B2E5C]"
          >
            <X size={19} />
          </button>
        </div>

        <h2
          id="confirm-title"
          className="mt-4 text-3xl font-semibold leading-tight text-[#2A2030]"
        >
          {deleting
            ? "Delete this arrangement?"
            : "Restore this arrangement?"}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-[#5E5364]">
          {deleting
            ? "This permanently deletes the published arrangement and all its saved guest assignments. You can’t undo this."
            : "This arrangement will become the active seating chart. Your current active arrangement stays in history."}
        </p>

        <div className="mt-4 rounded-xl border border-[#E6DDCF] bg-white p-4">
          <p className="text-xs font-medium text-[#7A6E80]">
            Version
          </p>
          <p className="mt-1 break-all text-sm font-semibold text-[#2A2030]">
            {version.version}
          </p>
        </div>

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            onClick={onCancel}
            disabled={busy}
            className="rounded-full border border-[#D8CCB9] px-6 py-3 text-sm font-semibold text-[#2A2030] transition hover:bg-[#F3EDE3] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#4B2E5C]/15 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            disabled={busy}
            className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition focus:outline-none focus-visible:ring-4 disabled:opacity-60 ${
              deleting
                ? "bg-[#A3424D] hover:bg-[#8A353F] focus-visible:ring-[#A3424D]/30"
                : "bg-[#4B2E5C] hover:bg-[#3C234A] focus-visible:ring-[#4B2E5C]/25"
            }`}
          >
            {busy && (
              <Loader2 size={16} className="animate-spin" />
            )}
            {deleting
              ? "Delete permanently"
              : "Restore arrangement"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SeatingChart({ isReadOnly = false }) {
  const { weddingId } = useParams();

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [activeVersion, setActiveVersion] = useState(null);
  const [selectedVersion, setSelectedVersion] = useState(null);
  const [versions, setVersions] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [confirmAction, setConfirmAction] = useState(null);

  const isPreview = selectedVersion !== activeVersion;

  // Close any pending mutation confirmation when the wedding is read-only.
  useEffect(() => {
    if (isReadOnly) {
      setConfirmAction(null);
    }
  }, [isReadOnly]);

  const fetchHistory = useCallback(async () => {
    try {
      setHistoryLoading(true);

      const response = await getPublishedVersions(weddingId);

      if (!response.success) {
        throw new Error("Unable to load arrangement history.");
      }

      const data = response.data;

      setActiveVersion(data.activeVersion);
      setVersions(data.versions || []);

      return data;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load arrangement history."
      );

      return null;
    } finally {
      setHistoryLoading(false);
    }
  }, [weddingId]);

  const fetchSeating = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getActiveAssignments(weddingId);

      if (!response.success) {
        throw new Error("Unable to load the seating chart.");
      }

      const data = response.data;

      setActiveVersion(data.version);
      setSelectedVersion(data.version);
      setAssignments(data.assignments || []);

      return data;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load seating arrangement."
      );

      return null;
    } finally {
      setLoading(false);
    }
  }, [weddingId]);

  const refreshAll = useCallback(async () => {
    const data = await fetchSeating();
    await fetchHistory();
    return data;
  }, [fetchSeating, fetchHistory]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const previewVersion = async (version) => {
    if (!version || version === selectedVersion) return;

    try {
      setLoading(true);
      setError("");
      setNotice("");

      if (version === activeVersion) {
        const response = await getActiveAssignments(weddingId);

        if (!response.success) {
          throw new Error("Unable to load active arrangement.");
        }

        setAssignments(response.data.assignments || []);
      } else {
        const response = await getAssignments(weddingId, version);

        if (!response.success) {
          throw new Error("Unable to preview arrangement.");
        }

        setAssignments(response.data || []);
      }

      setSelectedVersion(version);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to preview arrangement."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAction = async () => {
    // Frontend guard. Backend also independently enforces read-only.
    if (isReadOnly || !confirmAction) return;

    const { type, version } = confirmAction;

    try {
      setActionLoading(true);
      setError("");
      setNotice("");

      if (type === "restore") {
        const response = await restoreAssignmentVersion(
          weddingId,
          version.version
        );

        if (!response.success) {
          throw new Error("Unable to restore arrangement.");
        }

        setNotice("Arrangement restored and is now active.");
      } else {
        const response = await deletePublishedVersion(
          weddingId,
          version.version
        );

        if (!response.success) {
          throw new Error("Unable to delete arrangement.");
        }

        setNotice("Published arrangement permanently deleted.");
      }

      setConfirmAction(null);
      await refreshAll();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "The requested action could not be completed."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const stats = useMemo(() => {
    const capacity = assignments.reduce(
      (sum, table) => sum + (table.capacity || 0),
      0
    );

    const accessibleTables = assignments.filter(
      (table) => table.accessible
    ).length;

    const guests = assignments.reduce(
      (total, table) =>
        total +
        table.seats.filter((seat) => seat.guest !== null).length,
      0
    );

    return {
      tables: assignments.length,
      guests,
      capacity,
      emptySeats: Math.max(0, capacity - guests),
      accessibleTables,
    };
  }, [assignments]);

  if (loading && !assignments.length) {
    return (
      <div
        role="status"
        className="flex min-h-[65vh] flex-col items-center justify-center gap-3 bg-[#FBF8F3]"
      >
        <style>{FONT_CSS}</style>
        <Loader2
          size={30}
          className="animate-spin text-[#4B2E5C]"
        />
        <p className="text-2xl font-semibold text-[#2A2030]">
          Loading your seating chart
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF8F3] px-4 py-8 text-[#2A2030] sm:px-6 lg:px-10 lg:py-12">
      <style>{FONT_CSS}</style>

      <div className="mx-auto max-w-[1450px] space-y-8">
        {/* Header */}
        <header className="flex flex-col gap-6 border-b border-[#E6DDCF] pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">
              Wedding seating chart
            </h1>

            <p className="mt-3 text-base leading-relaxed text-[#7A6E80]">
              See where every guest is seated, and browse
              previously published arrangements.
            </p>

            {selectedVersion && (
              <div
                className={`mt-4 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  isPreview
                    ? "bg-[#B08A4B]/20 text-[#7C5F2B]"
                    : "bg-[#4F7A5E]/12 text-[#3B6048]"
                }`}
              >
                {isPreview ? (
                  <Eye size={14} />
                ) : (
                  <CheckCircle2 size={14} />
                )}

                {isPreview
                  ? "Previewing"
                  : "Active arrangement"}

                <span className="break-all font-medium opacity-80">
                  {selectedVersion}
                </span>
              </div>
            )}
          </div>

          <button
            onClick={refreshAll}
            disabled={loading || historyLoading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#D8CCB9] bg-white px-6 py-3 text-sm font-semibold text-[#2A2030] transition hover:bg-[#F3EDE3] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#4B2E5C]/15 disabled:opacity-50 sm:w-auto"
          >
            <RefreshCw
              size={16}
              className={
                loading || historyLoading ? "animate-spin" : ""
              }
            />
            Refresh
          </button>
        </header>

        {/* Read-only notice */}
        {isReadOnly && (
          <div className="flex items-start gap-3 rounded-2xl border border-[#B08A4B]/40 bg-[#B08A4B]/10 p-4 text-[#6B5226]">
            <Lock size={19} className="mt-0.5 shrink-0" />

            <div>
              <p className="text-sm font-semibold">
                Past Wedding — Read Only
              </p>

              <p className="mt-1 text-sm">
                You can view the seating chart and browse
                previous arrangements. Restoring or deleting
                seating versions is disabled.
              </p>
            </div>
          </div>
        )}

        {/* Feedback */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-[#A3424D]/25 bg-[#A3424D]/5 p-4 text-[#7E2F38]"
          >
            <AlertCircle size={20} className="mt-0.5 shrink-0" />

            <div className="min-w-0 flex-1">
              <p className="font-semibold">Something went wrong</p>
              <p className="mt-1 break-words text-sm">{error}</p>
            </div>

            <button
              onClick={() => {
                setError("");
                refreshAll();
              }}
              className="shrink-0 rounded-full border border-[#A3424D]/30 px-4 py-1.5 text-sm font-semibold transition hover:bg-[#A3424D]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A3424D]"
            >
              Retry
            </button>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-2xl border border-[#4F7A5E]/25 bg-[#4F7A5E]/5 px-4 py-3.5 text-sm font-medium text-[#3B6048]"
          >
            <CheckCircle2 size={18} />
            {notice}

            <button
              onClick={() => setNotice("")}
              aria-label="Dismiss"
              className="ml-auto rounded-md p-1 hover:bg-[#4F7A5E]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F7A5E]"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Preview notice */}
        {isPreview && selectedVersion && (
          <div className="flex flex-col gap-3 rounded-2xl border border-[#B08A4B]/35 bg-[#B08A4B]/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3 text-[#6B5226]">
              <Eye size={19} className="mt-0.5 shrink-0" />

              <div>
                <p className="text-sm font-semibold">
                  You’re previewing an earlier arrangement.
                </p>
                <p className="mt-0.5 text-sm">
                  Your active seating chart hasn’t changed.
                </p>
              </div>
            </div>

            <button
              onClick={() => previewVersion(activeVersion)}
              disabled={loading}
              className="shrink-0 rounded-full bg-[#B08A4B] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#967339] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B08A4B]/40 disabled:opacity-50"
            >
              Back to active chart
            </button>
          </div>
        )}

        {/* No active arrangement */}
        {!error && !selectedVersion && (
          <div className="rounded-3xl border border-dashed border-[#D8CCB9] bg-white/60 px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F3EDE3] text-[#4B2E5C]">
              <Armchair size={26} />
            </div>

            <h2 className="mt-5 text-2xl font-semibold">
              No published seating chart yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#7A6E80]">
              {isReadOnly
                ? "There is no published seating arrangement available to view for this past wedding."
                : "Generate and publish an arrangement on the Optimize page. It will appear here once it’s published."}
            </p>
          </div>
        )}

        {/* Seating chart */}
        {!error && selectedVersion && (
          <>
            <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-[#E6DDCF] bg-white lg:grid-cols-4">
              <Stat
                label="Guests seated"
                value={stats.guests}
                note="Assigned to a seat"
              />

              <Stat
                label="Tables"
                value={stats.tables}
                note="Across the venue"
              />

              <Stat
                label="Empty seats"
                value={stats.emptySeats}
                note={`Of ${stats.capacity} total`}
              />

              <Stat
                label="Accessible tables"
                value={stats.accessibleTables}
                note="Step-free access"
              />
            </dl>

            <section>
              <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-3xl font-semibold">
                    Venue floor plan
                  </h2>

                  <p className="mt-1 text-sm text-[#7A6E80]">
                    {isPreview
                      ? "Earlier arrangement"
                      : "Current published arrangement"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#7A6E80]">
                  <span className="flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded-full bg-[#4B2E5C]" />
                    Occupied
                  </span>

                  <span className="flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded-full border border-dashed border-[#CDBFA9] bg-white" />
                    Empty
                  </span>

                  <span className="flex items-center gap-1.5">
                    <Accessibility
                      size={14}
                      className="text-[#3B6048]"
                    />
                    Accessible
                  </span>
                </div>
              </div>

              <div
                className={`rounded-3xl border border-[#E6DDCF] bg-[#F7F2EA] p-4 transition-opacity sm:p-8 ${
                  loading ? "opacity-60" : ""
                }`}
                aria-busy={loading}
              >
                <div className="mx-auto mb-8 flex max-w-xs items-center justify-center gap-2.5 rounded-full border border-[#D8CCB9] bg-white px-6 py-3 text-sm font-semibold text-[#5E5364]">
                  <Crown size={17} className="text-[#B08A4B]" />
                  Stage / Mandap
                </div>

                {assignments.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[#7A6E80]">
                    No tables found in this arrangement.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 2xl:grid-cols-3">
                    {assignments.map((table) => (
                      <TableCard
                        key={table.tableId}
                        table={table}
                      />
                    ))}
                  </div>
                )}

                <div className="mx-auto mt-8 flex max-w-xs items-center justify-center gap-2.5 rounded-full border border-[#D8CCB9] bg-white px-6 py-3 text-sm font-semibold text-[#5E5364]">
                  <DoorOpen
                    size={17}
                    className="text-[#7A6E80]"
                  />
                  Main entrance
                </div>
              </div>
            </section>
          </>
        )}

        {/* Arrangement history */}
        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div className="flex items-center gap-3">
              <History size={24} className="text-[#4B2E5C]" />

              <div>
                <h2 className="text-3xl font-semibold leading-tight">
                  Arrangement history
                </h2>

                <p className="mt-0.5 text-sm text-[#7A6E80]">
                  {isReadOnly
                    ? "Browse and preview previously published arrangements."
                    : "Preview, restore or remove published arrangements."}
                </p>
              </div>
            </div>

            <span className="rounded-full bg-[#F3EDE3] px-3 py-1 text-xs font-semibold text-[#5E5364]">
              {versions.length} published{" "}
              {versions.length === 1 ? "version" : "versions"}
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E6DDCF] bg-white">
            {historyLoading ? (
              <div
                role="status"
                className="flex items-center justify-center gap-2 py-10 text-sm text-[#7A6E80]"
              >
                <Loader2 size={18} className="animate-spin" />
                Loading arrangement history…
              </div>
            ) : versions.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#7A6E80]">
                No published arrangements yet.
              </div>
            ) : (
              <ul className="divide-y divide-[#EFE8DC]">
                {versions.map((item) => {
                  const active = item.version === activeVersion;
                  const selected = item.version === selectedVersion;

                  return (
                    <li
                      key={item.version}
                      className={`flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between ${
                        selected ? "bg-[#F7F2EA]" : ""
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="break-all text-sm font-semibold">
                            {item.version}
                          </p>

                          {active && (
                            <span className="rounded-full bg-[#4F7A5E]/15 px-2.5 py-0.5 text-xs font-semibold text-[#3B6048]">
                              Active
                            </span>
                          )}

                          {selected && !active && (
                            <span className="rounded-full bg-[#B08A4B]/20 px-2.5 py-0.5 text-xs font-semibold text-[#7C5F2B]">
                              Previewing
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#7A6E80]">
                          <span className="flex items-center gap-1.5">
                            <Users size={13} />
                            {item.guestCount} guests
                          </span>

                          <span className="flex items-center gap-1.5">
                            <CalendarDays size={13} />
                            {formatDate(item.publishedAt)}
                          </span>

                          {item.lastRestoredAt && (
                            <span className="flex items-center gap-1.5">
                              <Clock3 size={13} />
                              Restored {formatDate(item.lastRestoredAt)}
                            </span>
                          )}
                        </div>

                        {active && (
                          <p className="mt-2 text-xs text-[#3B6048]">
                            This is the live arrangement, so it can’t
                            be restored or deleted.
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => previewVersion(item.version)}
                          disabled={loading || selected}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D8CCB9] bg-white px-4 py-2 text-xs font-semibold transition hover:bg-[#F3EDE3] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#4B2E5C]/15 disabled:cursor-default disabled:opacity-60"
                        >
                          <Eye size={14} />
                          {selected ? "Viewing" : "Preview"}
                        </button>

                        {/* Mutations are hidden for past weddings. */}
                        {!active && !isReadOnly && (
                          <>
                            <button
                              onClick={() =>
                                setConfirmAction({
                                  type: "restore",
                                  version: item,
                                })
                              }
                              disabled={actionLoading}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#4B2E5C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#3C234A] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#4B2E5C]/25 disabled:opacity-50"
                            >
                              <RotateCcw size={13} />
                              Restore
                            </button>

                            <button
                              onClick={() =>
                                setConfirmAction({
                                  type: "delete",
                                  version: item,
                                })
                              }
                              disabled={actionLoading}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#A3424D]/35 bg-white px-4 py-2 text-xs font-semibold text-[#A3424D] transition hover:bg-[#A3424D]/5 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#A3424D]/20 disabled:opacity-50"
                            >
                              <Trash2 size={13} />
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Confirmation modal only exists for editable weddings. */}
      {!isReadOnly && (
        <ConfirmModal
          action={confirmAction?.type}
          version={confirmAction?.version}
          busy={actionLoading}
          onCancel={() => setConfirmAction(null)}
          onConfirm={handleConfirmAction}
        />
      )}
    </div>
  );
}
