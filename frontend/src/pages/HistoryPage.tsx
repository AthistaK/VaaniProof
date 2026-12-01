import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Eye, Search } from "lucide-react";
import { AgreementStatus, AgreementSummary, api } from "../api/client";
import { AppShell } from "../components/AppShell";
import { StatusBadge } from "../components/StatusBadge";
import { formatDateShort, formatINR } from "../utils/format";

export const HistoryPage: React.FC = () => {
  const [agreements, setAgreements] = useState<AgreementSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | AgreementStatus>("");

  useEffect(() => {
    setLoading(true);
    api
      .listAgreements()
      .then((data) => {
        setAgreements(data);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load history"))
      .finally(() => setLoading(false));
  }, []);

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

  const handleDownload = async (ag: AgreementSummary) => {
    try {
      await api.downloadReceiptPdf(
        ag.id,
        false,
        `VaaniProof-Receipt-${ag.agreement_code}-v${ag.current_version}.pdf`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download PDF");
    }
  };

  return (
    <AppShell>
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-emeraldBrand">
          Permanent Records
        </p>
        <h1 className="font-serif text-2xl sm:text-3xl text-navy mt-1">Agreement History</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Search across all drafts, awaiting confirmations, and mutually verified receipts.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-surface border border-hairline rounded-2xl p-4 shadow-card mb-5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Agreement ID, service description, customer, or provider..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-hairline bg-canvas text-sm text-navy focus:outline-none focus:ring-2 focus:ring-emeraldBrand/30"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "" | AgreementStatus)}
          className="px-3.5 py-2.5 rounded-xl border border-hairline bg-canvas text-sm text-navy"
        >
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="awaiting_first_confirmation">Awaiting first confirmation</option>
          <option value="awaiting_second_confirmation">Awaiting second confirmation</option>
          <option value="confirmed_by_both">Confirmed by both</option>
          <option value="correction_requested">Correction requested</option>
        </select>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="bg-surface border border-hairline rounded-2xl shadow-card overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading agreement history...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No agreements match your current search criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-mutedSurface/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Agreement ID</th>
                  <th className="py-3.5 px-4">Service Description</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Participants</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-sm">
                {filtered.map((ag) => (
                  <tr key={ag.id} className="hover:bg-canvas/60 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600">
                      {formatDateShort(ag.created_at)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-mono text-xs font-semibold text-navy">
                      {ag.agreement_code}
                      <span className="text-slate-400 font-normal"> · v{ag.current_version}</span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-navy max-w-xs truncate">
                      {ag.service_title}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-mono font-semibold text-navy">
                      {formatINR(ag.amount_inr)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <div>{ag.customer_name}</div>
                      <div className="text-slate-400">↔ {ag.provider_name}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={ag.status} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/agreements/${ag.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs font-semibold text-navy hover:bg-mutedSurface"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </Link>
                        {ag.status === "confirmed_by_both" && (
                          <button
                            type="button"
                            onClick={() => handleDownload(ag)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emeraldBrand-border bg-emeraldBrand-light px-2.5 py-1.5 text-xs font-semibold text-emeraldBrand-dark hover:bg-emeraldBrand hover:text-white transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Receipt
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
};
