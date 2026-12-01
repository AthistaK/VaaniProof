import React from "react";
import { Link } from "react-router-dom";
import { BrandMark } from "./BrandMark";
import { useAuth } from "../context/AuthContext";

export const Navbar: React.FC = () => {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-30 bg-canvas/90 backdrop-blur-md border-b border-hairline">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="focus:outline-none">
          <BrandMark />
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-navy-700">
          <a href="/#how-it-works" className="hover:text-navy transition-colors">
            How It Works
          </a>
          <a href="/#languages" className="hover:text-navy transition-colors">
            Languages
          </a>
          <a href="/#trust" className="hover:text-navy transition-colors">
            Trust & Privacy
          </a>
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="text-sm font-medium text-navy hover:text-emeraldBrand transition-colors px-3 py-2"
              >
                Dashboard
              </Link>
              <Link
                to="/create"
                className="inline-flex items-center justify-center rounded-xl bg-navy text-white text-sm font-semibold px-4 py-2.5 hover:bg-navy-800 transition-colors shadow-sm"
              >
                Create Agreement
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/auth"
                className="text-sm font-medium text-navy hover:text-emeraldBrand transition-colors px-3 py-2"
              >
                Sign In
              </Link>
              <Link
                to="/auth?mode=register"
                className="inline-flex items-center justify-center rounded-xl bg-navy text-white text-sm font-semibold px-4 py-2.5 hover:bg-navy-800 transition-colors shadow-sm"
              >
                Create Agreement
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
