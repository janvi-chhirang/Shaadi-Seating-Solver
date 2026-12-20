import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import {
  Users,
  UsersRound,
  Armchair,
  CheckCircle2,
  CalendarDays,
  MapPin,
  Building2,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { getGuests, getTables, getActiveAssignments } from "../api/wedding.api";

export default function WeddingOverview({ wedding }) {
  const { weddingId } = useParams();

  const [stats, setStats] = useState({
    guests: 0,
    families: 0,
    tables: 0,
    assigned: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      setError("");

      const [guestResponse, tableResponse, assignmentResponse] =
        await Promise.all([
          getGuests(weddingId),
          getTables(weddingId),
          getActiveAssignments(weddingId),
        ]);

      const guests = guestResponse.data || [];
      const tables = tableResponse.data || [];
      const activeAssignments = assignmentResponse.data || {};

      // Count unique families using familyId.
      const familyIds = new Set(
        guests.map((guest) => guest.familyId).filter(Boolean),
      );

      setStats({
        guests: guests.length,
        families: familyIds.size,
        tables: tables.length,
        assigned: activeAssignments.assignedCount || 0,
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load wedding statistics.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatistics();
  }, [weddingId]);

  const statCards = [
    {
      label: "Total Guests",
      value: stats.guests,
      icon: Users,
      description: "Registered attendees",
    },
    {
      label: "Families",
      value: stats.families,
      icon: UsersRound,
      description: "Unique guest families",
    },
    {
      label: "Tables",
      value: stats.tables,
      icon: Armchair,
      description: "Configured tables",
    },
    {
      label: "Assigned Guests",
      value: stats.assigned,
      icon: CheckCircle2,
      description: "Guests with published seats",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <p className="text-sm text-stone-500">Wedding Overview</p>

        <h1 className="text-2xl sm:text-3xl font-bold text-stone-800 mt-2">
          Welcome to {wedding.weddingName}
        </h1>

        <p className="text-sm text-stone-500 mt-2">
          Here's an overview of your wedding planning progress.
        </p>
      </div>

      {/* Wedding Details */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6">
        <h2 className="font-semibold text-stone-800 mb-5">Wedding Details</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
          {/* Wedding Date */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-rose-50 p-2.5 rounded-xl shrink-0">
              <CalendarDays className="text-rose-600" size={20} />
            </div>

            <div className="min-w-0">
              <p className="text-xs text-stone-400">Wedding Date</p>

              <p className="text-sm font-medium text-stone-700 break-words">
                {wedding.weddingDate
                  ? new Date(
                      `${wedding.weddingDate}T00:00:00`,
                    ).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  : "Not set"}
              </p>
            </div>
          </div>

          {/* Location */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-rose-50 p-2.5 rounded-xl shrink-0">
              <MapPin className="text-rose-600" size={20} />
            </div>

            <div className="min-w-0">
              <p className="text-xs text-stone-400">Location</p>

              <p className="text-sm font-medium text-stone-700 break-words">
                {wedding.location || "Not added"}
              </p>
            </div>
          </div>

          {/* Venue */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-rose-50 p-2.5 rounded-xl shrink-0">
              <Building2 className="text-rose-600" size={20} />
            </div>

            <div className="min-w-0">
              <p className="text-xs text-stone-400">Venue</p>

              <p className="text-sm font-medium text-stone-700 break-words">
                {wedding.venue || "Not added"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section>
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="font-semibold text-stone-800">Planning Statistics</h2>

          <button
            onClick={fetchStatistics}
            disabled={loading}
            className="flex items-center gap-2 text-sm text-rose-600 hover:text-rose-700 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-10 flex items-center justify-center gap-3 text-stone-500">
            <LoaderCircle className="animate-spin" />
            Loading statistics...
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-red-700">
              <AlertCircle size={20} />
              <p className="text-sm">{error}</p>
            </div>

            <button
              onClick={fetchStatistics}
              className="text-sm text-red-700 underline mt-3"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {statCards.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="bg-white border border-stone-200 rounded-2xl p-5 hover:shadow-sm transition"
                >
                  <div className="flex items-center justify-between">
                    <div className="bg-rose-50 p-3 rounded-xl">
                      <Icon className="text-rose-600" size={21} />
                    </div>

                    <span className="text-2xl font-bold text-stone-800">
                      {stat.value}
                    </span>
                  </div>

                  <h3 className="font-semibold text-stone-700 mt-5">
                    {stat.label}
                  </h3>

                  <p className="text-xs text-stone-400 mt-1">
                    {stat.description}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Planning Progress */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6">
        <h2 className="font-semibold text-stone-800">Planning Progress</h2>

        <p className="text-sm text-stone-500 mt-2">
          Start by adding guests and configuring your tables. Then define
          seating constraints and generate an optimized arrangement.
        </p>

        {!loading && !error && (
          <div className="mt-5">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-stone-500">Guest seating completion</span>

              <span className="font-semibold text-stone-700">
                {stats.guests > 0
                  ? Math.round((stats.assigned / stats.guests) * 100)
                  : 0}
                %
              </span>
            </div>

            <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-rose-500 rounded-full transition-all"
                style={{
                  width: `${
                    stats.guests > 0
                      ? Math.min((stats.assigned / stats.guests) * 100, 100)
                      : 0
                  }%`,
                }}
              />
            </div>

            <p className="text-xs text-stone-400 mt-2">
              {stats.assigned} of {stats.guests} guests assigned.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
