
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Users,
  Armchair,
  Table2,
  Search,
  Download,
  Printer,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Accessibility,
  FileSpreadsheet,
} from "lucide-react";

import {
  getWedding,
  getGuests,
  getTables,
  getActiveAssignments,
} from "../api/wedding.api";

const FONT_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700&display=swap');
.font-display { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
@media print {
  body { background: white !important; }
  .no-print { display: none !important; }
  .print-area { padding: 0 !important; }
  .report-table { break-inside: avoid; }
}
`;

const zoneStyles = {
  FAMILY: "bg-[#A3424D]/10 text-[#7E2F38]",
  FRIENDS: "bg-[#4B2E5C]/10 text-[#4B2E5C]",
  VIP: "bg-[#B08A4B]/20 text-[#7C5F2B]",
  GENERAL: "bg-[#F3EDE3] text-[#5E5364]",
};

function StatCard({ label, value, note, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-[#E6DDCF] bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#7A6E80]">{label}</p>
        <Icon size={19} className="text-[#B08A4B]" />
      </div>
      <p className=" mt-3 text-4xl font-semibold text-[#2A2030]">
        {value}
      </p>
      <p className="mt-1 text-xs text-[#A89C8A]">{note}</p>
    </div>
  );
}

function downloadCSV(rows, filename) {
  const escapeCSV = (value) =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

  const csv = rows.map((row) => row.map(escapeCSV).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const { weddingId } = useParams();

  const [wedding, setWedding] = useState(null);
  const [guests, setGuests] = useState([]);
  const [tables, setTables] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [activeVersion, setActiveVersion] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setNotice("");

      const [weddingRes, guestsRes, tablesRes, assignmentRes] =
        await Promise.all([
          getWedding(weddingId),
          getGuests(weddingId),
          getTables(weddingId),
          getActiveAssignments(weddingId),
        ]);

      if (
        !weddingRes.success ||
        !guestsRes.success ||
        !tablesRes.success ||
        !assignmentRes.success
      ) {
        throw new Error("Unable to load all report data.");
      }

      setWedding(weddingRes.data);
      setGuests(guestsRes.data || []);
      setTables(tablesRes.data || []);
      setAssignments(assignmentRes.data.assignments || []);
      setActiveVersion(assignmentRes.data.version || null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load reports."
      );
    } finally {
      setLoading(false);
    }
  }, [weddingId]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const report = useMemo(() => {
    const rows = assignments.flatMap((table) =>
      (table.seats || [])
        .filter((seat) => seat.guest)
        .map((seat) => ({
          guestId: seat.guest.guestId,
          name: seat.guest.guestName,
          tableNumber: table.tableNumber,
          tableId: table.tableId,
          seatNumber: seat.seatNumber,
          zone: table.zone || "GENERAL",
          accessible: Boolean(table.accessible),
        }))
    );

    const assignedIds = new Set(rows.map((row) => row.guestId));

    return {
      rows,
      seated: rows.length,
      unassigned: guests.filter((guest) => !assignedIds.has(guest.guestId)),
      capacity: assignments.reduce(
        (sum, table) => sum + (Number(table.capacity) || 0),
        0
      ),
      accessibleTables: assignments.filter((table) => table.accessible).length,
    };
  }, [assignments, guests]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    return report.rows
      .filter((row) =>
        `${row.name} ${row.tableNumber} ${row.zone}`
          .toLowerCase()
          .includes(query)
      )
      .sort(
        (a, b) =>
          a.tableNumber - b.tableNumber || a.seatNumber - b.seatNumber
      );
  }, [report.rows, search]);

  const exportGuestCSV = () => {
    const rows = [
      ["Guest Name", "Table Number", "Seat Number", "Zone"],
      ...report.rows.map((row) => [
        row.name,
        row.tableNumber,
        row.seatNumber,
        row.zone,
      ]),
    ];

    downloadCSV(rows, "wedding-seating-report.csv");
    setNotice("Seating report downloaded successfully.");
  };

  const exportTableCSV = () => {
    const rows = [
      ["Table Number", "Zone", "Capacity", "Occupied", "Accessible"],
      ...assignments.map((table) => [
        table.tableNumber,
        table.zone || "GENERAL",
        table.capacity,
        (table.seats || []).filter((seat) => seat.guest).length,
        table.accessible ? "Yes" : "No",
      ]),
    ];

    downloadCSV(rows, "wedding-table-report.csv");
    setNotice("Table report downloaded successfully.");
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 bg-[#FBF8F3]">
        <Loader2 size={30} className="animate-spin text-[#4B2E5C]" />
        <p className=" text-xl font-semibold text-[#2A2030]">
          Preparing wedding reports...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF8F3] px-4 py-8 text-[#2A2030] sm:px-6 lg:px-10 lg:py-12">
      <style>{FONT_CSS}</style>

      <div className="print-area mx-auto max-w-[1450px] space-y-8">
        <header className="flex flex-col gap-5 border-b border-[#E6DDCF] pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B08A4B]">
              Wedding analytics
            </p>
            <h1 className=" mt-2 text-4xl font-semibold sm:text-5xl">
              Reports & Exports
            </h1>
            <p className="mt-2 text-sm text-[#7A6E80]">
              {wedding?.weddingName || "Wedding"} · Seating overview and guest reports
            </p>
            {activeVersion && (
              <p className="mt-2 break-all text-xs text-[#A89C8A]">
                Published version: {activeVersion}
              </p>
            )}
          </div>

          <div className="no-print flex flex-wrap gap-2">
            <button
              onClick={fetchReports}
              className="inline-flex items-center gap-2 rounded-full border border-[#D8CCB9] bg-white px-5 py-3 text-sm font-semibold hover:bg-[#F3EDE3]"
            >
              <RefreshCw size={16} /> Refresh
            </button>
            <button
              onClick={() => window.print()}
              disabled={!activeVersion}
              className="inline-flex items-center gap-2 rounded-full bg-[#4B2E5C] px-5 py-3 text-sm font-semibold text-white hover:bg-[#3C234A] disabled:opacity-50"
            >
              <Printer size={16} /> Print
            </button>
          </div>
        </header>

        {error && (
          <div role="alert" className="flex gap-3 rounded-2xl border border-[#A3424D]/25 bg-white p-4 text-[#7E2F38]">
            <AlertCircle size={20} />
            <div>
              <p className="font-semibold">Unable to load reports</p>
              <p className="mt-1 text-sm">{error}</p>
            </div>
          </div>
        )}

        {notice && (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-[#4F7A5E]/25 bg-white p-3 text-sm text-[#3B6048]">
            <CheckCircle2 size={17} />
            {notice}
          </div>
        )}

        {!activeVersion && !error && (
          <div className="rounded-2xl border border-[#E6DDCF] bg-white p-6 text-center">
            <Armchair className="mx-auto text-[#B08A4B]" size={30} />
            <h2 className="mt-3 text-2xl font-semibold">
              No published seating arrangement
            </h2>
            <p className="mt-2 text-sm text-[#7A6E80]">
              Publish a seating arrangement before generating seating reports.
            </p>
          </div>
        )}

        {activeVersion && (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Registered guests"
                value={guests.length}
                note="Total guest records"
                icon={Users}
              />
              <StatCard
                label="Guests seated"
                value={report.seated}
                note={`${report.unassigned.length} not assigned`}
                icon={Armchair}
              />
              <StatCard
                label="Tables used"
                value={assignments.length}
                note={`${report.capacity} total seats`}
                icon={Table2}
              />
              <StatCard
                label="Empty seats"
                value={Math.max(0, report.capacity - report.seated)}
                note={`${report.accessibleTables} accessible tables`}
                icon={Accessibility}
              />
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-3xl border border-[#E6DDCF] bg-white p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-[#7A6E80]">Seating occupancy</p>
                    <p className=" mt-2 text-4xl font-semibold">
                      {report.capacity
                        ? Math.round((report.seated / report.capacity) * 100)
                        : 0}%
                    </p>
                  </div>
                  <div className="rounded-full bg-[#F3EDE3] p-4 text-[#4B2E5C]">
                    <Armchair size={24} />
                  </div>
                </div>
                <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#F3EDE3]">
                  <div
                    className="h-full rounded-full bg-[#B08A4B]"
                    style={{
                      width: `${
                        report.capacity
                          ? Math.min(100, (report.seated / report.capacity) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div className="rounded-3xl border border-[#E6DDCF] bg-white p-6">
                <p className="text-sm text-[#7A6E80]">Export reports</p>
                <h2 className=" mt-2 text-2xl font-semibold">
                  Download your data
                </h2>
                <div className="no-print mt-5 flex flex-wrap gap-3">
                  <button
                    onClick={exportGuestCSV}
                    className="inline-flex items-center gap-2 rounded-full bg-[#4B2E5C] px-5 py-3 text-sm font-semibold text-white hover:bg-[#3C234A]"
                  >
                    <Download size={16} /> Guest CSV
                  </button>
                  <button
                    onClick={exportTableCSV}
                    className="inline-flex items-center gap-2 rounded-full border border-[#D8CCB9] px-5 py-3 text-sm font-semibold hover:bg-[#F3EDE3]"
                  >
                    <FileSpreadsheet size={16} /> Table CSV
                  </button>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-[#E6DDCF] bg-white p-5 sm:p-7">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className=" text-2xl font-semibold">
                    Guest seating directory
                  </h2>
                  <p className="mt-1 text-sm text-[#7A6E80]">
                    Every assigned guest with their table and seat number.
                  </p>
                </div>

                <div className="no-print relative w-full sm:max-w-xs">
                  <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A89C8A]" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search guest, table or zone..."
                    className="w-full rounded-full border border-[#D8CCB9] bg-[#FBF8F3] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#4B2E5C]"
                  />
                </div>
              </div>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[580px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E6DDCF] text-xs uppercase tracking-wide text-[#7A6E80]">
                      <th className="px-3 py-3">Guest</th>
                      <th className="px-3 py-3">Table</th>
                      <th className="px-3 py-3">Seat</th>
                      <th className="px-3 py-3">Zone</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE8DC]">
                    {filteredRows.map((row) => (
                      <tr key={`${row.guestId}-${row.seatNumber}`} className="hover:bg-[#FBF8F3]">
                        <td className="px-3 py-4 font-semibold">{row.name}</td>
                        <td className="px-3 py-4">Table {row.tableNumber}</td>
                        <td className="px-3 py-4">{row.seatNumber}</td>
                        <td className="px-3 py-4">
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${zoneStyles[row.zone] || zoneStyles.GENERAL}`}>
                            {row.zone}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {filteredRows.length === 0 && (
                      <tr>
                        <td colSpan="4" className="py-10 text-center text-[#7A6E80]">
                          No matching guests found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h2 className=" mb-4 text-2xl font-semibold">
                Table-wise seating summary
              </h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {assignments.map((table) => {
                  const seated = (table.seats || []).filter((seat) => seat.guest);
                  return (
                    <article key={table.tableId} className="report-table rounded-2xl border border-[#E6DDCF] bg-white p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className=" text-xl font-semibold">
                            Table {table.tableNumber}
                          </h3>
                          <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${zoneStyles[table.zone] || zoneStyles.GENERAL}`}>
                            {table.zone || "GENERAL"}
                          </span>
                        </div>
                        <p className=" text-2xl font-semibold text-[#4B2E5C]">
                          {seated.length}/{table.capacity}
                        </p>
                      </div>

                      <div className="mt-4 space-y-2">
                        {seated.sort((a, b) => a.seatNumber - b.seatNumber).map((seat) => (
                          <div key={seat.seatNumber} className="flex items-center justify-between gap-3 border-b border-[#EFE8DC] pb-2 text-sm">
                            <span className="min-w-0 break-words font-medium">
                              {seat.guest.guestName}
                            </span>
                            <span className="shrink-0 text-xs text-[#7A6E80]">
                              Seat {seat.seatNumber}
                            </span>
                          </div>
                        ))}
                        {seated.length === 0 && (
                          <p className="text-sm text-[#7A6E80]">No guests assigned.</p>
                        )}
                      </div>

                      {table.accessible && (
                        <div className="mt-4 flex items-center gap-2 border-t border-[#EFE8DC] pt-3 text-xs font-semibold text-[#3B6048]">
                          <Accessibility size={14} /> Accessible table
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
