import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useAuth } from "../context/AuthContext";
import { languageLabel } from "../utils/format";

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
    { to: "/create", label: "Voice Agreement", icon: <Mic className="w-4 h-4" /> },
    { to: "/history", label: "Agreement History", icon: <History className="w-4 h-4" /> },
    { to: "/settings", label: "Settings", icon: <Settings className="w-4 h-4" /> },
  ];

  const handleLogout = () => {
    logout();
    navigate("/auth");
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div>
        <Link to="/" className="block px-2 py-2 mb-6">
          <BrandMark size={32} />
        </Link>

        <Link
          to="/create"
          onClick={() => setMobileOpen(false)}
          className="w-full mb-5 inline-flex items-center justify-center gap-2 rounded-xl bg-navy text-white text-sm font-semibold px-4 py-2.5 hover:bg-navy-800 transition-colors shadow-sm"
        >
          <Mic className="w-4 h-4 text-emerald-300" />
          New Voice Agreement
        </Link>

        <nav className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-emeraldBrand-light text-emeraldBrand-dark border border-emeraldBrand-border"
                    : "text-navy-700 hover:bg-mutedSurface hover:text-navy"
                }`
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="pt-4 border-t border-hairline space-y-3">
        {user?.is_demo && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
            <div className="flex items-center gap-1.5 font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
              Demo Evaluation Account
            </div>
            <p className="text-[11px] text-amber-800 mt-0.5">
              Switch accounts on the Sign In page to test the other party’s confirmation.
            </p>
          </div>
        )}

        <div className="px-2 py-1">
          <p className="text-sm font-semibold text-navy truncate">{user?.full_name}</p>
          <p className="text-xs text-slate-500 truncate">{user?.role_title} · {user ? languageLabel(user.preferred_language) : ""}</p>
          <p className="text-[11px] font-mono text-slate-400 truncate mt-0.5">{user?.email}</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out / Switch User
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-surface border-r border-hairline sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Topbar */}
      <header className="lg:hidden sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-hairline px-4 h-14 flex items-center justify-between">
        <Link to="/dashboard">
          <BrandMark size={28} />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/create"
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy text-white text-xs font-semibold px-3 py-1.5"
          >
            <Mic className="w-3.5 h-3.5 text-emerald-300" />
            Record
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation"
            className="p-2 rounded-lg text-navy hover:bg-mutedSurface"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-navy/30" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-surface h-full shadow-elevated z-50">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">{children}</div>
      </main>
    </div>
  );
};
