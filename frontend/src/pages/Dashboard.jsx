
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  CalendarDays,
  MapPin,
  Plus,
  Heart,
  LoaderCircle,
  AlertCircle,
  ArrowUpRight,
  Trash2,
  Clock,
  Archive,
} from "lucide-react";

import { getWeddings, archiveWedding } from "../api/wedding.api";
import CreateWeddingModal from "../components/CreateWeddingModal";

const getTodayString = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function Dashboard() {
  const navigate = useNavigate();

  const [weddings, setWeddings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedWedding, setSelectedWedding] = useState(null);

  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState("");

  const fetchWeddings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getWeddings();
      setWeddings(response.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your weddings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWeddings();
  }, [fetchWeddings]);

  const { upcoming, past, noDate } = useMemo(() => {
    const todayString = getTodayString();

    const upcoming = [];
    const past = [];
    const noDate = [];

    weddings.forEach((wedding) => {
      if (!wedding.weddingDate) {
        noDate.push(wedding);
      } else if (wedding.weddingDate >= todayString) {
        upcoming.push(wedding);
      } else {
        past.push(wedding);
      }
    });

    upcoming.sort((a, b) =>
      a.weddingDate.localeCompare(b.weddingDate)
    );

    past.sort((a, b) =>
      b.weddingDate.localeCompare(a.weddingDate)
    );

    return { upcoming, past, noDate };
  }, [weddings]);

  const handleArchive = async () => {
    if (!selectedWedding) return;

    try {
      setArchiving(true);
      setArchiveError("");

      await archiveWedding(selectedWedding.weddingId);

      setWeddings((previous) =>
        previous.filter(
          (wedding) =>
            wedding.weddingId !== selectedWedding.weddingId
        )
      );

      setSelectedWedding(null);
    } catch (err) {
      setArchiveError(
        err.response?.data?.message ||
          "Unable to archive this wedding."
      );
    } finally {
      setArchiving(false);
    }
  };

  const openWedding = (weddingId) => {
    navigate(`/weddings/${weddingId}`);
  };

  const WeddingCard = ({ wedding }) => (
    <article className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 hover:shadow-md transition min-w-0">
      <div className="flex justify-between items-start gap-3">
        <div className="bg-rose-50 p-3 rounded-xl">
          <Heart className="text-rose-600" size={22} />
        </div>

        <span className="text-xs bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full">
          {wedding.status}
        </span>
      </div>

      <h4 className="text-lg font-semibold text-stone-800 mt-5 break-words">
        {wedding.weddingName}
      </h4>

      <div className="space-y-3 mt-4 text-sm text-stone-500">
        <p className="flex items-center gap-2">
          <CalendarDays size={16} className="shrink-0" />
          {formatDate(wedding.weddingDate)}
        </p>

        <p className="flex items-center gap-2">
          <MapPin size={16} className="shrink-0" />
          {wedding.location || wedding.venue || "Location not added"}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mt-6">
        <button
          onClick={() => openWedding(wedding.weddingId)}
          className="flex-1 bg-rose-600 text-white rounded-xl py-3 text-sm font-semibold hover:bg-rose-700 flex items-center justify-center gap-2"
        >
          Manage Wedding
          <ArrowUpRight size={16} />
        </button>

        <button
          onClick={() => {
            setArchiveError("");
            setSelectedWedding(wedding);
          }}
          className="sm:w-12 border border-red-200 text-red-600 rounded-xl py-3 flex items-center justify-center hover:bg-red-50"
          aria-label={`Archive ${wedding.weddingName}`}
          title="Archive wedding"
        >
          <Trash2 size={17} />
        </button>
      </div>
    </article>
  );

  const SectionHeading = ({
    title,
    subtitle,
    count,
    icon: Icon,
  }) => (
    <div className="flex items-center justify-between gap-3 mb-5">
      <div>
        <div className="flex items-center gap-2">
          <Icon size={20} className="text-rose-600" />
          <h3 className="text-lg font-semibold text-stone-800">
            {title}
          </h3>
        </div>

        <p className="text-sm text-stone-500 mt-1">
          {subtitle}
        </p>
      </div>

      <span className="text-xs bg-stone-100 text-stone-600 px-3 py-1 rounded-full">
        {count}
      </span>
    </div>
  );

  return (
    <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 pt-20 md:pt-8 pb-10">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 mb-8">
        <div>
          <p className="text-sm text-stone-500">
            Organiser Workspace
          </p>

          <h2 className="text-2xl sm:text-3xl font-bold text-stone-800 mt-2">
            Your Weddings
          </h2>

          <p className="text-sm text-stone-500 mt-2">
            Manage all your wedding events from one place.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="w-full sm:w-fit bg-rose-600 text-white px-5 py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-rose-700"
        >
          <Plus size={18} />
          Create Wedding
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-9">
        {[
          { label: "Total Weddings", value: weddings.length },
          { label: "Upcoming Events", value: upcoming.length },
          { label: "Past Events", value: past.length },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white border border-stone-200 rounded-2xl p-5"
          >
            <p className="text-sm text-stone-500">
              {item.label}
            </p>

            <h3 className="text-3xl font-bold text-stone-800 mt-2">
              {loading ? "—" : item.value}
            </h3>
          </div>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex justify-center items-center gap-3 py-20 text-stone-500">
          <LoaderCircle className="animate-spin" />
          Loading weddings...
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-red-700 flex gap-3">
          <AlertCircle size={20} />

          <div>
            {error}

            <button
              onClick={fetchWeddings}
              className="block underline mt-2 text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Wedding Sections */}
      {!loading && !error && (
        <div className="space-y-10">

          {/* Upcoming */}
          <section>
            <SectionHeading
              title="Current & Upcoming Events"
              subtitle="Your upcoming weddings, sorted by date."
              count={upcoming.length}
              icon={CalendarDays}
            />

            {upcoming.length === 0 ? (
              <div className="bg-white border border-dashed border-stone-300 rounded-2xl p-8 text-center">
                <CalendarDays
                  className="mx-auto text-stone-400"
                  size={30}
                />

                <p className="font-medium text-stone-700 mt-3">
                  No upcoming weddings
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {upcoming.map((wedding) => (
                  <WeddingCard
                    key={wedding.weddingId}
                    wedding={wedding}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Past */}
          <section>
            <SectionHeading
              title="Past Events"
              subtitle="Your completed wedding events."
              count={past.length}
              icon={Clock}
            />

            <div className="bg-white border border-stone-200 rounded-2xl divide-y divide-stone-100">
              {past.length === 0 ? (
                <p className="p-6 text-sm text-stone-500 text-center">
                  No past events yet.
                </p>
              ) : (
                past.map((wedding) => (
                  <div
                    key={wedding.weddingId}
                    className="p-4 sm:px-6 flex items-center gap-4 hover:bg-stone-50"
                  >
                    <div className="bg-stone-100 rounded-xl p-3 text-center min-w-14">
                      <p className="text-lg font-bold text-stone-700">
                        {new Date(
                          `${wedding.weddingDate}T00:00:00`
                        ).getDate()}
                      </p>

                      <p className="text-[10px] uppercase text-stone-500">
                        {new Date(
                          `${wedding.weddingDate}T00:00:00`
                        ).toLocaleString("en-IN", {
                          month: "short",
                        })}
                      </p>
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-stone-800 truncate">
                        {wedding.weddingName}
                      </h4>

                      <p className="text-xs text-stone-500 mt-1">
                        {wedding.location ||
                          wedding.venue ||
                          "Location not added"}{" "}
                        ·{" "}
                        {new Date(
                          `${wedding.weddingDate}T00:00:00`
                        ).getFullYear()}
                      </p>
                    </div>

                    <button
                      onClick={() => openWedding(wedding.weddingId)}
                      className="text-sm text-rose-700 font-semibold flex items-center gap-1 shrink-0"
                    >
                      View
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Date Not Set */}
          {noDate.length > 0 && (
            <section>
              <SectionHeading
                title="Date Not Set"
                subtitle="Add a date to classify these events."
                count={noDate.length}
                icon={CalendarDays}
              />

              <div className="bg-white border border-stone-200 rounded-2xl divide-y divide-stone-100">
                {noDate.map((wedding) => (
                  <div
                    key={wedding.weddingId}
                    className="p-4 sm:px-6 flex items-center gap-4"
                  >
                    <div className="bg-amber-50 rounded-xl p-3">
                      <CalendarDays className="text-amber-600" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-stone-800 truncate">
                        {wedding.weddingName}
                      </h4>

                      <p className="text-xs text-stone-500 mt-1">
                        {wedding.location || "Location not added"}
                      </p>
                    </div>

                    <span className="text-xs text-amber-700 bg-amber-50 px-3 py-1 rounded-full">
                      No date
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Archive Confirmation */}
      {selectedWedding && (
        <div className="fixed inset-0 z-[70] bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6">
            <div className="bg-red-50 p-3 rounded-xl w-fit">
              <Archive className="text-red-600" size={23} />
            </div>

            <h3 className="text-xl font-bold text-stone-800 mt-4">
              Archive Wedding?
            </h3>

            <p className="text-sm text-stone-500 mt-2 leading-6">
              Are you sure you want to archive{" "}
              <strong>{selectedWedding.weddingName}</strong>?
              It will disappear from your active events, but its data
              will be preserved.
            </p>

            {archiveError && (
              <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3 mt-4">
                {archiveError}
              </p>
            )}

            <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6">
              <button
                disabled={archiving}
                onClick={() => setSelectedWedding(null)}
                className="flex-1 border border-stone-200 rounded-xl py-3 text-sm font-semibold"
              >
                Cancel
              </button>

              <button
                disabled={archiving}
                onClick={handleArchive}
                className="flex-1 bg-red-600 text-white rounded-xl py-3 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {archiving ? (
                  <LoaderCircle
                    className="animate-spin"
                    size={17}
                  />
                ) : (
                  <Trash2 size={17} />
                )}

                {archiving ? "Archiving..." : "Yes, Archive"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Wedding Modal */}
      {showCreateModal && (
        <CreateWeddingModal
          onClose={() => setShowCreateModal(false)}
          onCreated={fetchWeddings}
        />
      )}
    </main>
  );
}
