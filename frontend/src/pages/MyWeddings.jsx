
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  MapPin,
  Building2,
  Search,
  Plus,
  RefreshCw,
  Archive,
  ArchiveRestore,
  Clock3,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Heart,
  ChevronRight,
  FolderOpen,
} from "lucide-react";

import {
  getWeddings,
  getArchivedWeddings,
  archiveWedding,
  restoreWedding,
} from "../api/wedding.api";

const getTodayInIndia = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const getWeddingCategory = (wedding) => {
  if (wedding.deletedAt || wedding.status === "ARCHIVED") {
    return "ARCHIVED";
  }

  return wedding.weddingDate < getTodayInIndia()
    ? "PAST"
    : "UPCOMING";
};

const categoryConfig = {
  UPCOMING: {
    label: "Upcoming",
    className: "bg-emerald-50 text-emerald-700",
    description: "Upcoming wedding",
  },
  PAST: {
    label: "Past",
    className: "bg-amber-50 text-amber-700",
    description: "Read-only wedding",
  },
  ARCHIVED: {
    label: "Archived",
    className: "bg-stone-100 text-stone-600",
    description: "Archived wedding",
  },
};

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-stone-500">{label}</p>
        <div className={`rounded-xl p-2.5 ${color}`}>
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-3 text-3xl font-bold text-stone-800">
        {value}
      </p>
    </div>
  );
}

function ConfirmationModal({
  action,
  wedding,
  loading,
  onCancel,
  onConfirm,
}) {
  if (!action || !wedding) return null;

  const isArchive = action === "archive";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirmation-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div
            className={`rounded-2xl p-3 ${
              isArchive
                ? "bg-amber-50 text-amber-700"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {isArchive ? (
              <Archive size={23} />
            ) : (
              <ArchiveRestore size={23} />
            )}
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-full p-2 text-stone-400 hover:bg-stone-100"
            aria-label="Close confirmation"
          >
            <X size={20} />
          </button>
        </div>

        <h2
          id="confirmation-title"
          className="mt-5 text-2xl font-bold text-stone-800"
        >
          {isArchive ? "Archive wedding?" : "Restore wedding?"}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-stone-500">
          {isArchive
            ? "This wedding will be moved to your Archived section. Its guests, tables, constraints and seating history will be preserved."
            : "This wedding will be moved back to your active wedding list. Its existing data will remain intact."}
        </p>

        <div className="mt-4 rounded-xl bg-stone-50 p-4">
          <p className="text-sm font-semibold text-stone-800">
            {wedding.weddingName}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {formatDate(wedding.weddingDate)}
          </p>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-xl border border-stone-200 px-5 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${
              isArchive
                ? "bg-amber-600 hover:bg-amber-700"
                : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
            {loading && (
              <Loader2 size={16} className="animate-spin" />
            )}
            {isArchive ? "Archive wedding" : "Restore wedding"}
          </button>
        </div>
      </div>
    </div>
  );
}

function WeddingCard({ wedding, onArchive, onRestore, onOpen }) {
  const category = getWeddingCategory(wedding);
  const config = categoryConfig[category];

  const isArchived = category === "ARCHIVED";
  const isPast = category === "PAST";

  return (
    <article className="group overflow-hidden rounded-2xl border border-stone-200 bg-white transition duration-200 hover:-translate-y-1 hover:border-rose-200 hover:shadow-lg">
      <div className="h-1.5 bg-gradient-to-r from-rose-500 via-pink-400 to-amber-400" />

      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Heart size={22} />
            </div>

            <div className="min-w-0">
              <h3 className="break-words text-lg font-bold text-stone-800">
                {wedding.weddingName}
              </h3>
              <p className="mt-0.5 text-xs text-stone-400">
                Wedding workspace
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${config.className}`}
          >
            {config.label}
          </span>
        </div>

        <div className="mt-5 space-y-3 border-t border-stone-100 pt-4">
          <div className="flex items-center gap-3 text-sm text-stone-600">
            <CalendarDays size={17} className="shrink-0 text-rose-500" />
            <span>{formatDate(wedding.weddingDate)}</span>
          </div>

          {wedding.venue && (
            <div className="flex items-center gap-3 text-sm text-stone-600">
              <Building2 size={17} className="shrink-0 text-rose-500" />
              <span className="break-words">{wedding.venue}</span>
            </div>
          )}

          <div className="flex items-center gap-3 text-sm text-stone-600">
            <MapPin size={17} className="shrink-0 text-rose-500" />
            <span className="break-words">{wedding.location}</span>
          </div>
        </div>

        {isPast && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-700">
            <Clock3 size={15} />
            This wedding is read-only because its date has passed.
          </div>
        )}

        {isArchived && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-stone-50 px-3 py-2.5 text-xs font-medium text-stone-500">
            <Archive size={15} />
            Archived on{" "}
            {wedding.deletedAt
              ? new Date(wedding.deletedAt).toLocaleDateString("en-IN")
              : "an earlier date"}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2 border-t border-stone-100 pt-4 sm:flex-row">
          <button
            type="button"
            onClick={() => onOpen(wedding.weddingId)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700"
          >
            <FolderOpen size={16} />
            Open Workspace
            <ChevronRight size={15} />
          </button>

          {isArchived ? (
            <button
              type="button"
              onClick={() => onRestore(wedding)}
              className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
            >
              <ArchiveRestore size={16} />
              Restore
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onArchive(wedding)}
              className="flex items-center justify-center gap-2 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-500 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700"
            >
              <Archive size={16} />
              Archive
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default function MyWeddings() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("ALL");
  const [search, setSearch] = useState("");

  const [weddings, setWeddings] = useState([]);
  const [archivedWeddings, setArchivedWeddings] = useState([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [confirmation, setConfirmation] = useState(null);

  const fetchWeddings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [activeResponse, archivedResponse] = await Promise.all([
        getWeddings(),
        getArchivedWeddings(),
      ]);

      setWeddings(activeResponse.data || []);
      setArchivedWeddings(archivedResponse.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load your weddings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWeddings();
  }, [fetchWeddings]);

  const allWeddings = useMemo(() => {
    return [
      ...weddings.filter(
        (wedding) => !wedding.deletedAt && wedding.status !== "ARCHIVED"
      ),
      ...archivedWeddings.filter(
        (wedding) => wedding.deletedAt || wedding.status === "ARCHIVED"
      ),
    ];
  }, [weddings, archivedWeddings]);

  const counts = useMemo(() => {
    const upcoming = allWeddings.filter(
      (wedding) => getWeddingCategory(wedding) === "UPCOMING"
    ).length;

    const past = allWeddings.filter(
      (wedding) => getWeddingCategory(wedding) === "PAST"
    ).length;

    return {
      all: weddings.length,
      upcoming,
      past,
      archived: archivedWeddings.length,
    };
  }, [allWeddings, weddings, archivedWeddings]);

  const filteredWeddings = useMemo(() => {
    const query = search.trim().toLowerCase();

    return allWeddings.filter((wedding) => {
      const category = getWeddingCategory(wedding);

      const matchesTab =
        activeTab === "ALL" ||
        (activeTab === "UPCOMING" && category === "UPCOMING") ||
        (activeTab === "PAST" && category === "PAST") ||
        (activeTab === "ARCHIVED" && category === "ARCHIVED");

      const matchesSearch =
        !query ||
        wedding.weddingName?.toLowerCase().includes(query) ||
        wedding.location?.toLowerCase().includes(query) ||
        wedding.venue?.toLowerCase().includes(query);

      return matchesTab && matchesSearch;
    });
  }, [allWeddings, activeTab, search]);

  const handleConfirmAction = async () => {
    if (!confirmation) return;

    const { type, wedding } = confirmation;

    try {
      setActionLoading(true);
      setError("");
      setNotice("");

      if (type === "archive") {
        await archiveWedding(wedding.weddingId);
        setNotice(`${wedding.weddingName} was archived successfully.`);
      } else {
        await restoreWedding(wedding.weddingId);
        setNotice(`${wedding.weddingName} was restored successfully.`);
      }

      setConfirmation(null);
      await fetchWeddings();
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

  const tabs = [
    { id: "ALL", label: "All Weddings", count: counts.all },
    { id: "UPCOMING", label: "Upcoming", count: counts.upcoming },
    { id: "PAST", label: "Past", count: counts.past },
    { id: "ARCHIVED", label: "Archived", count: counts.archived },
  ];

  return (
    <div className="min-h-screen bg-[#faf9f6] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        {/* Page heading */}
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-500">
              Organiser workspace
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-stone-800 sm:text-4xl">
              My Weddings
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-500">
              Manage your wedding events, view seating workspaces,
              and keep your past and archived weddings organised.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700"
          >
            <Plus size={18} />
            Dashboard
          </button>
        </header>

        {/* Stats */}
        <section className="mt-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
          <StatCard
            label="Active weddings"
            value={counts.all}
            icon={Heart}
            color="bg-rose-50 text-rose-600"
          />

          <StatCard
            label="Upcoming"
            value={counts.upcoming}
            icon={CalendarDays}
            color="bg-emerald-50 text-emerald-600"
          />

          <StatCard
            label="Past weddings"
            value={counts.past}
            icon={Clock3}
            color="bg-amber-50 text-amber-600"
          />

          <StatCard
            label="Archived"
            value={counts.archived}
            icon={Archive}
            color="bg-stone-100 text-stone-600"
          />
        </section>

        {/* Tabs and search */}
        <section className="mt-9">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    activeTab === tab.id
                      ? "bg-rose-600 text-white shadow-sm"
                      : "border border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  {tab.label}

                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      activeTab === tab.id
                        ? "bg-white/20 text-white"
                        : "bg-stone-100 text-stone-500"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1 lg:w-72">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search weddings..."
                  className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-stone-400 focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                />
              </div>

              <button
                type="button"
                onClick={fetchWeddings}
                disabled={loading}
                aria-label="Refresh weddings"
                className="flex shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-white px-3 text-stone-600 transition hover:bg-stone-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Feedback */}
        {error && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <span className="flex-1">{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <CheckCircle2 size={18} />
            <span className="flex-1">{notice}</span>

            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss notification"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Wedding cards */}
        <section className="mt-7">
          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-stone-200 bg-white">
              <Loader2
                size={30}
                className="animate-spin text-rose-600"
              />
              <p className="text-sm font-medium text-stone-500">
                Loading your weddings...
              </p>
            </div>
          ) : filteredWeddings.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-5 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
                <CalendarDays size={27} />
              </div>

              <h2 className="mt-4 text-xl font-bold text-stone-800">
                {search
                  ? "No matching weddings"
                  : activeTab === "ARCHIVED"
                    ? "No archived weddings"
                    : "No weddings found"}
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-relaxed text-stone-500">
                {search
                  ? "Try searching with another wedding name, venue or location."
                  : activeTab === "ARCHIVED"
                    ? "Weddings that you archive will appear here. You can restore them whenever needed."
                    : "Your weddings will appear here once they have been created."}
              </p>

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="mt-5 rounded-xl bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-stone-500">
                  Showing{" "}
                  <span className="font-semibold text-stone-800">
                    {filteredWeddings.length}
                  </span>{" "}
                  {filteredWeddings.length === 1
                    ? "wedding"
                    : "weddings"}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
                {filteredWeddings.map((wedding) => (
                  <WeddingCard
                    key={wedding.weddingId}
                    wedding={wedding}
                    onOpen={(id) => navigate(`/weddings/${id}`)}
                    onArchive={(item) =>
                      setConfirmation({
                        type: "archive",
                        wedding: item,
                      })
                    }
                    onRestore={(item) =>
                      setConfirmation({
                        type: "restore",
                        wedding: item,
                      })
                    }
                  />
                ))}
              </div>
            </>
          )}
        </section>

        {/* Footer */}
        <footer className="mt-10 border-t border-stone-200 py-5 text-center text-xs text-stone-400">
          Shaadi Solver · Your weddings, thoughtfully organised.
        </footer>
      </div>

      {/* Archive / restore confirmation */}
      <ConfirmationModal
        action={confirmation?.type}
        wedding={confirmation?.wedding}
        loading={actionLoading}
        onCancel={() => {
          if (!actionLoading) setConfirmation(null);
        }}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}
