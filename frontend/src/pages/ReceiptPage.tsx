import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import { api, ReceiptData } from "../api/client";
import { AppShell } from "../components/AppShell";
import { BrandMark } from "../components/BrandMark";
import { Navbar } from "../components/Navbar";
import { formatDateTime, formatINR, languageLabel } from "../utils/format";

interface ReceiptPageProps {
  isPublic?: boolean;
}

export const ReceiptPage: React.FC<ReceiptPageProps> = ({ isPublic = false }) => {
  const { id, shareToken } = useParams<{ id?: string; shareToken?: string }>();
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const promise =
      isPublic && shareToken
        ? api.getPublicReceipt(shareToken)
        : id
        ? api.getReceipt(id)
        : Promise.reject(new Error("Missing receipt identifier"));

    promise
      .then((data) => {
        if (active) {
          setReceipt(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load receipt.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, shareToken, isPublic]);

  const shareUrl = receipt
    ? `${window.location.origin}/receipt/${receipt.share_token}`
    : "";

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleDownloadPdf = async () => {
    if (!receipt) return;
    setDownloading(true);
    try {
      const target = isPublic ? receipt.share_token : id!;
      await api.downloadReceiptPdf(
        target,
        isPublic,
        `VaaniProof-Receipt-${receipt.agreement_code}-v${receipt.version_number}.pdf`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF download failed.");
    } finally {
      setDownloading(false);
    }
  };

  const content = (
    <div className="max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 no-print">
        {!isPublic && id ? (
          <Link
            to={`/agreements/${id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Agreement
          </Link>
        ) : (
          <span className="text-xs font-mono text-slate-500">Verified Public Receipt Link</span>
        )}

        {receipt && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-navy hover:bg-mutedSurface"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emeraldBrand" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Share Link Copied" : "Copy Shareable Link"}
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy text-white px-4 py-2 text-xs font-semibold hover:bg-navy-800 disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5 text-emerald-300" />
              {downloading ? "Preparing PDF..." : "Download PDF"}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-surface border border-hairline rounded-2xl p-12 text-center text-sm text-slate-500">
          Loading digital receipt...
        </div>
      ) : error || !receipt ? (
        <div className="bg-surface border border-hairline rounded-2xl p-8 text-center">
          <p className="text-base font-bold text-navy mb-2">Digital Receipt Unavailable</p>
          <p className="text-sm text-slate-600 mb-4">{error}</p>
          <Link to="/dashboard" className="text-sm font-semibold text-emeraldBrand hover:underline">
            Return to Dashboard
          </Link>
        </div>
      ) : (
        <div className="bg-surface border border-hairline rounded-3xl shadow-elevated overflow-hidden">
          {/* Document Navy Header */}
          <div className="bg-navy text-white px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <BrandMark light size={34} />
            <div className="sm:text-right">
              <p className="text-[11px] uppercase tracking-widest text-emerald-300 font-semibold">
                Digital Agreement Receipt
              </p>
              <p className="font-mono text-sm font-semibold mt-0.5">
                {receipt.agreement_code} · Version {receipt.version_number}
              </p>
            </div>
          </div>

          {/* Verification Status Strip */}
          <div className="bg-emeraldBrand-light border-b border-emeraldBrand-border px-6 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emeraldBrand-dark text-xs sm:text-sm font-bold">
              <ShieldCheck className="w-4 h-4" />
              {receipt.verification_status_label}
            </div>
            <span className="text-xs font-mono text-emeraldBrand-dark">
              Language: {languageLabel(receipt.language)}
            </span>
          </div>

          {/* Main Body */}
          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <p className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                Agreed Service
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl text-navy mt-1">{receipt.service_title}</h1>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-canvas border border-hairline p-4">
                <p className="text-xs text-slate-500">Agreed Amount</p>
                <p className="font-mono text-2xl font-bold text-navy mt-1">
                  {formatINR(receipt.amount_inr)}
                </p>
              </div>
              <div className="rounded-2xl bg-canvas border border-hairline p-4">
                <p className="text-xs text-slate-500">Completion Deadline</p>
                <p className="text-lg font-bold text-navy mt-1">{receipt.deadline_text}</p>
              </div>
              <div className="rounded-2xl bg-canvas border border-hairline p-4">
                <p className="text-xs text-slate-500">Confirmed Version</p>
                <p className="font-mono text-lg font-bold text-navy mt-1">
                  v{receipt.version_number} (Final)
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Agreement Description
                </h2>
                <p className="text-sm text-navy leading-relaxed">{receipt.description}</p>
              </div>

              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Responsibilities & Scope Notes
                </h2>
                <p className="text-sm text-slate-700 leading-relaxed">{receipt.responsibilities}</p>
              </div>
            </div>

            {/* Both Independent Confirmation Timestamps */}
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Independent Two-Party Confirmations
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-emeraldBrand-border bg-emeraldBrand-light/40 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emeraldBrand-dark">
                    Customer Confirmed
                  </p>
                  <p className="text-base font-bold text-navy mt-1">{receipt.customer_name}</p>
                  <p className="text-xs font-mono text-slate-600">{receipt.customer_email}</p>
                  <p className="text-xs font-mono text-emeraldBrand-dark mt-2">
                    {formatDateTime(receipt.customer_confirmed_at)}
                  </p>
                </div>

                <div className="rounded-2xl border border-emeraldBrand-border bg-emeraldBrand-light/40 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emeraldBrand-dark">
                    Service Provider Confirmed
                  </p>
                  <p className="text-base font-bold text-navy mt-1">{receipt.provider_name}</p>
                  <p className="text-xs font-mono text-slate-600">{receipt.provider_email}</p>
                  <p className="text-xs font-mono text-emeraldBrand-dark mt-2">
                    {formatDateTime(receipt.provider_confirmed_at)}
                  </p>
                </div>
              </div>
            </div>

            {/* Shareable link box */}
            <div className="rounded-xl bg-canvas border border-hairline p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs no-print">
              <div className="min-w-0">
                <p className="font-semibold text-navy">Shareable Verification Link</p>
                <p className="font-mono text-slate-500 truncate">{shareUrl}</p>
              </div>
              {!isPublic && (
                <Link
                  to={`/receipt/${receipt.share_token}`}
                  target="_blank"
                  className="shrink-0 inline-flex items-center gap-1 font-semibold text-emeraldBrand hover:underline"
                >
                  Open Public View
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            {/* Explicit Legal / Payment Disclaimer */}
            <div className="rounded-xl bg-mutedSurface border border-hairline p-4 text-xs text-slate-600 leading-relaxed">
              <strong className="text-navy">Notice:</strong> {receipt.legal_disclaimer}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (isPublic) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col">
        <Navbar />
        <main className="flex-1 px-4 sm:px-6 py-8">{content}</main>
      </div>
    );
  }

  return <AppShell>{content}</AppShell>;
};
