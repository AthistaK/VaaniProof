import React from "react";
import { AlertCircle, CheckCircle2, Clock, FileEdit, ShieldCheck } from "lucide-react";
import { AgreementStatus } from "../api/client";
import { statusLabel } from "../utils/format";

const STYLES: Record<AgreementStatus, { bg: string; text: string; border: string; icon: React.ReactNode }> = {
  draft: {
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
    icon: <FileEdit className="w-3.5 h-3.5" />,
  },
  awaiting_first_confirmation: {
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200",
    icon: <Clock className="w-3.5 h-3.5" />,
  },
  awaiting_second_confirmation: {
    bg: "bg-sky-50",
    text: "text-sky-800",
    border: "border-sky-200",
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
  },
  confirmed_by_both: {
    bg: "bg-emeraldBrand-light",
    text: "text-emeraldBrand-dark",
    border: "border-emeraldBrand-border",
    icon: <ShieldCheck className="w-3.5 h-3.5" />,
  },
  correction_requested: {
    bg: "bg-rose-50",
    text: "text-rose-800",
    border: "border-rose-200",
    icon: <AlertCircle className="w-3.5 h-3.5" />,
  },
};

export const StatusBadge: React.FC<{ status: AgreementStatus }> = ({ status }) => {
  const cfg = STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {cfg.icon}
      {statusLabel(status)}
    </span>
  );
};
