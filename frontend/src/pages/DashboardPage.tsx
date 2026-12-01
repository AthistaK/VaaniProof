import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Mic,
  Search,
  Sparkles,
} from "lucide-react";
import { AgreementStatus, AgreementSummary, api } from "../api/client";
import { AppShell } from "../components/AppShell";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { formatDateShort, formatINR } from "../utils/format";

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [agreements, setAgreements] = useState<AgreementSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | AgreementStatus>("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .listAgreements()
      .then((data) => {
        if (active) {
          setAgreements(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load agreements");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = agreements.length;
    const awaiting = agreements.filter(
      (a) => a.status === "awaiting_first_confirmation" || a.status === "awaiting_second_confirmation"
    ).length;
    const confirmed = agreements.filter((a) => a.status === "confirmed_by_both").length;
    return { total, awaiting, confirmed };
  }, [agreements]);

  const filtered = useMemo(() => {
    return agreements.filter((a) => {
      if (statusFilter && a.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          a.agreement_code.toLowerCase().includes(q) ||
          a.service_title.toLowerCase().includes(q) ||
          a.customer_name.toLowerCase().includes(q) ||
          a.provider_name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [agreements, search, statusFilter]);

  return (
    <AppShell>
      {/* Welcome & Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emeraldBrand">
            Agreement Workspace
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl text-navy mt-1">
            Namaste, {user?.full_name.split(" ")[0]}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track spoken promises, pending confirmations, and verified receipts.
          </p>
        </div>

        <Link
          to="/create"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy text-white text-sm font-semibold px-5 py-3 hover:bg-navy-800 transition-colors shadow-card shrink-0"
        >
          <Mic className="w-4 h-4 text-emerald-300" />
          Create Agreement
        </Link>
      </div>

      {/* Guided Demo Scenario Callout */}
      <div className="mb-7 rounded-2xl bg-surface border border-hairline p-5 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emeraldBrand-light border border-emeraldBrand-border flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-emeraldBrand" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-navy">
                Interactive Demo Scenario: Customer & Electrician (₹1,200 by Friday)
              </h2>
              <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                Demo Walkthrough
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Launch the voice creator pre-loaded with the ₹1,200 electrical repair scenario, confirm
              as Customer, then switch to Karthik (Electrician) to complete two-party verification.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate("/create?demo=electrician")}
          className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emeraldBrand text-white text-xs font-semibold px-4 py-2.5 hover:bg-emeraldBrand-dark transition-colors"
        >
          Start Demo Scenario
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
        <div className="bg-surface border border-hairline rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Agreements
            </span>
            <FileText className="w-4 h-4 text-navy-600" />
          </div>
          <p className="text-3xl font-bold font-mono text-navy mt-2">{stats.total}</p>
          <p className="text-xs text-slate-500 mt-1">All active & archived records</p>
        </div>

        <div className="bg-surface border border-hairline rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Awaiting Confirmation
            </span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-3xl font-bold font-mono text-navy mt-2">{stats.awaiting}</p>
          <p className="text-xs text-slate-500 mt-1">Needs 1st or 2nd party sign-off</p>
        </div>

        <div className="bg-surface border border-hairline rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Confirmed Agreements
            </span>
            <CheckCircle2 className="w-4 h-4 text-emeraldBrand" />
          </div>
          <p className="text-3xl font-bold font-mono text-emeraldBrand mt-2">{stats.confirmed}</p>
          <p className="text-xs text-slate-500 mt-1">Mutually verified with PDF receipt</p>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-surface border border-hairline rounded-2xl shadow-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-navy">Recent Agreement Activity</h2>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, service, or party..."
                className="w-full sm:w-56 pl-9 pr-3 py-2 rounded-xl border border-hairline bg-canvas text-xs sm:text-sm text-navy focus:outline-none focus:ring-2 focus:ring-emeraldBrand/30"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "" | AgreementStatus)}
              aria-label="Filter by status"
              className="px-3 py-2 rounded-xl border border-hairline bg-canvas text-xs sm:text-sm text-navy focus:outline-none focus:ring-2 focus:ring-emeraldBrand/30"
            >
              <option value="">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="awaiting_first_confirmation">Awaiting first confirmation</option>
              <option value="awaiting_second_confirmation">Awaiting second confirmation</option>
              <option value="confirmed_by_both">Confirmed by both</option>
              <option value="correction_requested">Correction requested</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading agreements...</div>
        ) : error ? (
          <div className="p-6 text-center text-sm text-rose-700 bg-rose-50">{error}</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-navy">No matching agreements found</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Create your first voice agreement in English, Hindi, or Tamil, or clear your search filters.
            </p>
            <Link
              to="/create"
              className="inline-flex items-center gap-2 rounded-xl bg-navy text-white text-xs font-semibold px-4 py-2.5"
            >
              <Mic className="w-3.5 h-3.5 text-emerald-300" />
              Create Voice Agreement
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            {filtered.map((ag) => (
              <div
                key={ag.id}
                className="p-4 sm:p-5 hover:bg-canvas/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {ag.agreement_code}
                    </span>
                    <span className="text-xs text-slate-400">· v{ag.current_version}</span>
                    <StatusBadge status={ag.status} />
                  </div>
                  <Link
                    to={`/agreements/${ag.id}`}
                    className="block text-base font-bold text-navy hover:text-emeraldBrand transition-colors truncate"
                  >
                    {ag.service_title}
                  </Link>
                  <p className="text-xs text-slate-600">
                    Customer: <strong className="font-semibold">{ag.customer_name}</strong> · Provider:{" "}
                    <strong className="font-semibold">{ag.provider_name}</strong>
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="text-left sm:text-right">
                    <p className="font-mono text-base font-bold text-navy">{formatINR(ag.amount_inr)}</p>
                    <p className="text-xs text-slate-500">
                      Due: {ag.deadline_text || "Not specified"} · {formatDateShort(ag.updated_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {ag.status === "confirmed_by_both" && (
                      <Link
                        to={`/agreements/${ag.id}/receipt`}
                        className="rounded-lg border border-emeraldBrand-border bg-emeraldBrand-light text-emeraldBrand-dark text-xs font-semibold px-3 py-1.5 hover:bg-emeraldBrand hover:text-white transition-colors"
                      >
                        View Receipt
                      </Link>
                    )}
                    <Link
                      to={`/agreements/${ag.id}`}
                      className="rounded-lg border border-hairline bg-surface text-navy text-xs font-semibold px-3 py-1.5 hover:bg-mutedSurface transition-colors"
                    >
                      Open
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
};
