import { AgreementStatus, LanguageCode } from "../api/client";

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "Not specified";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function languageLabel(code: LanguageCode): string {
  switch (code) {
    case "hi":
      return "हिन्दी (Hindi)";
    case "ta":
      return "தமிழ் (Tamil)";
    default:
      return "English (India)";
  }
}

export function speechLocale(code: LanguageCode): string {
  switch (code) {
    case "hi":
      return "hi-IN";
    case "ta":
      return "ta-IN";
    default:
      return "en-IN";
  }
}

export function statusLabel(status: AgreementStatus): string {
  switch (status) {
    case "draft":
      return "Draft";
    case "awaiting_first_confirmation":
      return "Awaiting first confirmation";
    case "awaiting_second_confirmation":
      return "Awaiting second confirmation";
    case "confirmed_by_both":
      return "Confirmed by both";
    case "correction_requested":
      return "Correction requested";
  }
}
