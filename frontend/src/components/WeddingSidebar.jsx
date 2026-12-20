
import { useState } from "react";
import { NavLink, Link } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Armchair,
  ListChecks,
  Brain,
  Grid3X3,
  FileChartColumn,
  Menu,
  X,
  Heart,
  LockKeyhole,
} from "lucide-react";

const menuItems = [
  { label: "Overview", path: "overview", icon: LayoutDashboard },
  { label: "Guests", path: "guests", icon: Users },
  { label: "Tables", path: "tables", icon: Armchair },
  { label: "Constraints", path: "constraints", icon: ListChecks },
  { label: "Optimize Seating", path: "optimize", icon: Brain },
  { label: "Seating Chart", path: "seating-chart", icon: Grid3X3 },
  { label: "Reports", path: "reports", icon: FileChartColumn },
];

export default function WeddingSidebar({
  weddingId,
  isReadOnly = false,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobileMenu = () => setMobileOpen(false);

  const Brand = () => (
    <Link
      to="/"
      onClick={closeMobileMenu}
      className="flex items-center gap-2 rounded-lg hover:opacity-80 transition"
      aria-label="Go to Shaadi Solver Dashboard"
    >
      <Heart className="text-rose-600" size={21} />

      <div>
        <h2 className="font-bold text-stone-800 text-sm">
          Wedding Manager
        </h2>

        <p className="text-[10px] text-stone-400 tracking-wider">
          EVENT WORKSPACE
        </p>
      </div>
    </Link>
  );

  const sidebarContent = (
    <>
      {/* Brand */}
      <div className="px-5 py-5 border-b border-stone-200">
        <Brand />
      </div>

      {/* Read-only indicator */}
      {isReadOnly && (
        <div className="mx-3 mt-3 rounded-xl bg-amber-50 border border-amber-200 p-3">
          <div className="flex items-center gap-2 text-amber-800">
            <LockKeyhole size={15} />

            <span className="text-xs font-semibold">
              Read-only workspace
            </span>
          </div>

          <p className="text-[11px] text-amber-700 mt-1">
            Past wedding · Viewing only
          </p>
        </div>
      )}

      {/* Wedding Navigation */}
      <nav className="p-3 space-y-1">
        <p className="px-3 pt-3 pb-2 text-[10px] font-semibold text-stone-400 tracking-widest">
          WEDDING MENU
        </p>

        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={`/weddings/${weddingId}/${item.path}`}
              end
              onClick={closeMobileMenu}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? "bg-rose-50 text-rose-700"
                    : "text-stone-600 hover:bg-stone-100"
                }`
              }
            >
              <Icon size={18} />

              <span className="flex-1">{item.label}</span>

              {isReadOnly && item.path === "optimize" && (
                <LockKeyhole
                  size={14}
                  className="text-amber-600"
                />
              )}
            </NavLink>
          );
        })}
      </nav>
    </>
  );

  return (
    <>
      {/* Mobile Header */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-stone-200 px-4 py-3 flex items-center justify-between">
        <Brand />

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg hover:bg-stone-100"
          aria-label="Toggle wedding navigation"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 md:hidden"
          onClick={closeMobileMenu}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-64 bg-white border-r border-stone-200 overflow-y-auto transform transition-transform duration-300 md:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex justify-end p-2">
          <button
            type="button"
            onClick={closeMobileMenu}
            className="p-2 rounded-lg hover:bg-stone-100"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        {sidebarContent}
      </aside>

      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-60 shrink-0 bg-white border-r border-stone-200 min-h-screen">
        {sidebarContent}
      </aside>
    </>
  );
}
