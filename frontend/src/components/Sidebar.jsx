
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import useAuth from "../context/useAuth";

export default function Sidebar() {
  const navigate = useNavigate();
  const { organizer, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const navigation = [
    {
      name: "Dashboard",
      path: "/",
      icon: "▦",
      end: true,
    },
    {
      name: "My Weddings",
      path: "/my-weddings",
      icon: "♥",
    },
  ];

  const closeMobile = () => setMobileOpen(false);

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-6 py-6 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600 text-xl">
            ♥
          </div>

          <div>
            <h1 className="text-xl font-bold text-gray-900">
              ShaadiSolver
            </h1>
            <p className="text-xs text-gray-500">
              Wedding Management
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 py-6 flex-1">
        <p className="px-3 mb-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
          Workspace
        </p>

        <nav className="space-y-2">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              onClick={closeMobile}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? "bg-rose-50 text-rose-700"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`
              }
            >
              <span className="text-lg w-5 text-center">
                {item.icon}
              </span>
              {item.name}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="border-t border-gray-100 p-4">
        <div className="flex items-center gap-3 px-2 py-3 mb-2">
          <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center font-semibold">
            {organizer?.name?.charAt(0)?.toUpperCase() || "O"}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-800 truncate">
              {organizer?.name || "Organizer"}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {organizer?.email || "Wedding Organizer"}
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 transition"
        >
          <span className="text-lg">↪</span>
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="text-rose-600 text-xl">♥</span>
          <span className="font-bold text-gray-900">ShaadiSolver</span>
        </div>

        <button
          onClick={() => setMobileOpen((prev) => !prev)}
          className="p-2 rounded-lg hover:bg-gray-100 text-gray-700"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? "✕" : "☰"}
        </button>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 min-h-screen bg-white border-r border-gray-200 flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="w-72 max-w-[85vw] bg-white shadow-xl">
            {sidebarContent}
          </div>

          <button
            onClick={closeMobile}
            className="flex-1 bg-black/40"
            aria-label="Close navigation"
          />
        </div>
      )}
    </>
  );
}

