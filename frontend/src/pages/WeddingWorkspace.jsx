
import { useEffect, useState } from "react";
import {
  useParams,
  useNavigate,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  LoaderCircle,
  AlertCircle,
  LockKeyhole,
} from "lucide-react";

import Guests from "./Guests.jsx";
import Tables from "./Tables.jsx";
import Constraints from "./Constraints.jsx";
import Optimize from "./Optimize.jsx";
import SeatingChart from "./SeatingChart";
import Reports from "./Reports.jsx";

import { getWedding } from "../api/wedding.api.js";
import WeddingSidebar from "../components/WeddingSidebar.jsx";
import WeddingOverview from "./WeddingOverview.jsx";

// Get today's date in the wedding application's timezone.
const getTodayInIndia = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

export default function WeddingWorkspace() {
  const { weddingId } = useParams();
  const navigate = useNavigate();

  const [wedding, setWedding] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchWedding = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getWedding(weddingId);
        setWedding(response.data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load wedding details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchWedding();
  }, [weddingId]);

  if (loading) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="flex items-center gap-3 text-stone-500">
          <LoaderCircle className="animate-spin" />
          Loading wedding...
        </div>
      </main>
    );
  }

  if (error || !wedding) {
    return (
      <main className="flex-1 p-6 md:p-10">
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-red-700 flex gap-3">
          <AlertCircle size={20} />
          {error || "Wedding not found."}
        </div>

        <button
          onClick={() => navigate("/")}
          className="mt-5 text-rose-600 font-semibold flex items-center gap-2"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>
      </main>
    );
  }

  // A wedding remains editable on its actual wedding date.
  const today = getTodayInIndia();

  const isPastWedding =
    Boolean(wedding.weddingDate) &&
    wedding.weddingDate < today;

  const isReadOnly = isPastWedding;

  return (
    <div className="flex-1 min-w-0 md:flex">

      {/* Wedding-specific navigation */}
      <WeddingSidebar
        weddingId={weddingId}
        isReadOnly={isReadOnly}
      />

      {/* Main workspace */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pt-20 md:pt-8 pb-10">

        {/* Wedding information */}
        <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 mb-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

            <div className="min-w-0">
              <button
                onClick={() => navigate("/")}
                className="flex items-center gap-2 text-sm text-stone-500 hover:text-rose-600 mb-4"
              >
                <ArrowLeft size={16} />
                Back to My Weddings
              </button>

              <p className="text-xs font-semibold text-rose-600 tracking-wider">
                WEDDING WORKSPACE
              </p>

              <h1 className="text-2xl sm:text-3xl font-bold text-stone-800 mt-2 break-words">
                {wedding.weddingName}
              </h1>

              <div className="flex flex-col sm:flex-row gap-3 sm:gap-6 mt-4 text-sm text-stone-500">
                <p className="flex items-center gap-2">
                  <CalendarDays size={16} />
                  {wedding.weddingDate
                    ? new Date(
                        `${wedding.weddingDate}T00:00:00`
                      ).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })
                    : "Date not set"}
                </p>

                <p className="flex items-center gap-2">
                  <MapPin size={16} />
                  {wedding.location || "Location not added"}
                </p>
              </div>
            </div>

            <span
              className={`px-4 py-2 rounded-full text-xs font-semibold w-fit ${
                isReadOnly
                  ? "bg-amber-50 text-amber-700"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {isReadOnly ? "PAST WEDDING" : wedding.status}
            </span>
          </div>
        </section>

        {/* Past wedding read-only banner */}
        {isReadOnly && (
          <div className="mb-7 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
            <div className="shrink-0 rounded-xl bg-amber-100 p-2">
              <LockKeyhole
                size={20}
                className="text-amber-700"
              />
            </div>

            <div>
              <h2 className="text-sm sm:text-base font-semibold text-amber-900">
                Past Wedding — Read Only
              </h2>

              <p className="text-sm text-amber-800 mt-1 leading-relaxed">
                This wedding has already taken place. You can
                view guests, tables, constraints, seating
                arrangements and reports, but editing,
                optimization and publishing are disabled.
              </p>
            </div>
          </div>
        )}

        {/* Nested module routes */}
        <Routes>
          <Route
            index
            element={<Navigate to="overview" replace />}
          />

          <Route
            path="overview"
            element={
              <WeddingOverview
                wedding={wedding}
                isReadOnly={isReadOnly}
              />
            }
          />

          <Route
            path="guests"
            element={<Guests isReadOnly={isReadOnly} />}
          />

          <Route
            path="tables"
            element={<Tables isReadOnly={isReadOnly} />}
          />

          <Route
            path="constraints"
            element={<Constraints isReadOnly={isReadOnly} />}
          />

          <Route
            path="optimize"
            element={<Optimize isReadOnly={isReadOnly} />}
          />

          <Route
            path="seating-chart"
            element={<SeatingChart isReadOnly={isReadOnly} />}
          />

          <Route
            path="reports"
            element={<Reports isReadOnly={isReadOnly} />}
          />

          <Route
            path="*"
            element={<Navigate to="overview" replace />}
          />
        </Routes>
      </main>
    </div>
  );
}
