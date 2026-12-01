import React from "react";
import { Check, Mic, ShieldCheck } from "lucide-react";

/**
 * Editorial product preview card showing two independent parties (Customer & Service Provider)
 * reviewing and confirming one shared agreement record.
 */
export const ConfirmationIllustration: React.FC = () => {
  return (
    <div className="relative bg-surface border border-hairline rounded-2xl shadow-elevated p-6 sm:p-7 max-w-lg w-full mx-auto">
      {/* Top verification header */}
      <div className="flex items-center justify-between border-b border-hairline pb-4 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-navy text-white flex items-center justify-center">
            <Mic className="w-4 h-4 text-emerald-300" />
          </div>
          <div>
            <p className="text-xs font-mono text-slate-500">VP-2026-1042 · v1</p>
            <p className="text-sm font-semibold text-navy">Water Pump Repair Agreement</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emeraldBrand-light text-emeraldBrand-dark border border-emeraldBrand-border">
          <ShieldCheck className="w-3.5 h-3.5" />
          Confirmed by both
        </span>
      </div>

      {/* Spoken quote strip */}
      <div className="bg-mutedSurface rounded-xl p-3.5 mb-5 border border-hairline/70">
        <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 mb-1">
          Spoken Promise · English / हिन्दी / தமிழ்
        </p>
        <p className="text-sm text-navy font-medium italic">
          “Repair my water pump for ₹1,500 and complete it by Friday.”
        </p>
      </div>

      {/* Structured summary */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-canvas rounded-xl p-3 border border-hairline">
          <p className="text-[11px] text-slate-500">Service</p>
          <p className="text-xs sm:text-sm font-semibold text-navy mt-0.5">Water Pump</p>
        </div>
        <div className="bg-canvas rounded-xl p-3 border border-hairline">
          <p className="text-[11px] text-slate-500">Agreed Fee</p>
          <p className="text-xs sm:text-sm font-mono font-semibold text-navy mt-0.5">₹1,500</p>
        </div>
        <div className="bg-canvas rounded-xl p-3 border border-hairline">
          <p className="text-[11px] text-slate-500">Deadline</p>
          <p className="text-xs sm:text-sm font-semibold text-navy mt-0.5">Friday</p>
        </div>
      </div>

      {/* Two independent parties */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-emeraldBrand-border bg-emeraldBrand-light/60 p-3.5 vp-float-slow">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-emeraldBrand-dark">
              Customer
            </span>
            <span className="w-5 h-5 rounded-full bg-emeraldBrand text-white flex items-center justify-center">
              <Check className="w-3 h-3" />
            </span>
          </div>
          <p className="text-sm font-semibold text-navy">Ananya Sharma</p>
          <p className="text-[11px] text-slate-600 mt-0.5 font-mono">Confirmed · 10:14 AM</p>
        </div>

        <div
          className="rounded-xl border border-emeraldBrand-border bg-emeraldBrand-light/60 p-3.5 vp-float-slow"
          style={{ animationDelay: "1.1s" }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-emeraldBrand-dark">
              Service Provider
            </span>
            <span className="w-5 h-5 rounded-full bg-emeraldBrand text-white flex items-center justify-center">
              <Check className="w-3 h-3" />
            </span>
          </div>
          <p className="text-sm font-semibold text-navy">Ramesh Verma</p>
          <p className="text-[11px] text-slate-600 mt-0.5 font-mono">Confirmed · 10:19 AM</p>
        </div>
      </div>
    </div>
  );
};
