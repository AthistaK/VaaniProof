export type LanguageCode = "en" | "hi" | "ta";

export type AgreementStatus =
  | "draft"
  | "awaiting_first_confirmation"
  | "awaiting_second_confirmation"
  | "confirmed_by_both"
  | "correction_requested";

export interface User {
  id: number;
  email: string;
  full_name: string;
  phone?: string | null;
  role_title: string;
  is_demo: boolean;
  preferred_language: LanguageCode;
  accessibility_text_size: "normal" | "large";
  accessibility_high_contrast: boolean;
  accessibility_auto_read: boolean;
  notify_confirmations: boolean;
  notify_corrections: boolean;
  privacy_store_audio: boolean;
  created_at: string;
}

export interface DemoAccountInfo {
  email: string;
  password: string;
  full_name: string;
  role_title: string;
  preferred_language: LanguageCode;
  description: string;
}

export interface ExtractedFields {
  service_title: string | null;
  amount_inr: number | null;
  deadline_text: string | null;
  customer_name: string | null;
  provider_name: string | null;
  description: string;
  responsibilities: string;
  uncertain_fields: string[];
  field_notes: Record<string, string>;
  extraction_mode: "deterministic_fallback" | "ai_llm";
  engine_label: string;
  disclaimer: string;
}

export interface AgreementVersion {
  id: number;
  version_number: number;
  service_title: string;
  amount_inr: number | null;
  deadline_text: string | null;
  description: string;
  responsibilities: string | null;
  raw_transcript: string | null;
  uncertain_fields: string[];
  edited_by_user_id: number;
  change_summary: string;
  created_at: string;
}

export interface Confirmation {
  id: number;
  version_number: number;
  party_role: "customer" | "provider";
  user_id: number;
  user_name: string;
  user_email: string;
  confirmed_at: string;
}

export interface AuditEvent {
  id: number;
  actor_name: string;
  event_type: string;
  version_number: number;
  details: string;
  created_at: string;
}

export interface AgreementDetail {
  id: number;
  agreement_code: string;
  share_token: string;
  created_by_user_id: number;
  customer_user_id?: number | null;
  customer_name: string;
  customer_email: string;
  provider_user_id?: number | null;
  provider_name: string;
  provider_email: string;
  language: LanguageCode;
  status: AgreementStatus;
  current_version: number;
  reviewed_acknowledged: boolean;
  extraction_mode: string;
  correction_note?: string | null;
  correction_requested_by_user_id?: number | null;
  correction_requested_at?: string | null;
  created_at: string;
  updated_at: string;
  current_user_role?: "customer" | "provider" | null;
  can_current_user_confirm: boolean;
  customer_confirmed_current_version: boolean;
  provider_confirmed_current_version: boolean;
  latest_version: AgreementVersion;
  versions: AgreementVersion[];
  confirmations: Confirmation[];
  audit_events: AuditEvent[];
}

export interface AgreementSummary {
  id: number;
  agreement_code: string;
  share_token: string;
  service_title: string;
  amount_inr: number | null;
  deadline_text: string | null;
  customer_name: string;
  customer_email: string;
  provider_name: string;
  provider_email: string;
  language: LanguageCode;
  status: AgreementStatus;
  current_version: number;
  customer_confirmed_current_version: boolean;
  provider_confirmed_current_version: boolean;
  updated_at: string;
  created_at: string;
}

export interface ReceiptData {
  agreement_code: string;
  share_token: string;
  status: AgreementStatus;
  verification_status_label: string;
  service_title: string;
  description: string;
  responsibilities: string;
  amount_inr: number;
  deadline_text: string;
  language: LanguageCode;
  version_number: number;
  customer_name: string;
  customer_email: string;
  customer_confirmed_at: string;
  provider_name: string;
  provider_email: string;
  provider_confirmed_at: string;
  created_at: string;
  legal_disclaimer: string;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const TOKEN_STORAGE_KEY = "vaaniproof_token";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}, auth = true): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (Array.isArray(data.detail) && data.detail.length > 0) {
        message = data.detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join("; ");
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string; ai_mode: string; ai_provider: string }>("/health", {}, false),

  getDemoAccounts: () => request<DemoAccountInfo[]>("/auth/demo-accounts", {}, false),

  login: (email: string, password: string) =>
    request<{ access_token: string; user: User }>(
      "/auth/login",
      { method: "POST", body: JSON.stringify({ email, password }) },
      false
    ),

  register: (payload: {
    email: string;
    full_name: string;
    password: string;
    phone?: string;
    role_title: string;
    preferred_language: LanguageCode;
  }) =>
    request<{ access_token: string; user: User }>(
      "/auth/register",
      { method: "POST", body: JSON.stringify(payload) },
      false
    ),

  getMe: () => request<User>("/auth/me"),

  updateSettings: (payload: Partial<User>) =>
    request<User>("/auth/settings", { method: "PATCH", body: JSON.stringify(payload) }),

  extractTerms: (transcript: string, language: LanguageCode) =>
    request<ExtractedFields>("/extract", {
      method: "POST",
      body: JSON.stringify({ transcript, language }),
    }),

  listAgreements: (params?: { search?: string; status?: string; language?: string }) => {
    const sp = new URLSearchParams();
    if (params?.search) sp.set("search", params.search);
    if (params?.status) sp.set("status", params.status);
    if (params?.language) sp.set("language", params.language);
    const qs = sp.toString();
    return request<AgreementSummary[]>(`/agreements${qs ? `?${qs}` : ""}`);
  },

  createAgreement: (payload: {
    service_title: string;
    amount_inr: number | null;
    deadline_text: string;
    description: string;
    responsibilities: string;
    raw_transcript?: string | null;
    uncertain_fields: string[];
    extraction_mode: "manual" | "deterministic_fallback" | "ai_llm";
    customer_name: string;
    customer_email: string;
    provider_name: string;
    provider_email: string;
    language: LanguageCode;
    reviewed_acknowledged: boolean;
    send_for_confirmation: boolean;
  }) => request<AgreementDetail>("/agreements", { method: "POST", body: JSON.stringify(payload) }),

  getAgreement: (id: number | string) => request<AgreementDetail>(`/agreements/${id}`),

  updateAgreement: (
    id: number | string,
    payload: {
      service_title: string;
      amount_inr: number | null;
      deadline_text: string;
      description: string;
      responsibilities: string;
      customer_name: string;
      customer_email: string;
      provider_name: string;
      provider_email: string;
      language: LanguageCode;
      reviewed_acknowledged: boolean;
      change_summary?: string;
    }
  ) => request<AgreementDetail>(`/agreements/${id}`, { method: "PUT", body: JSON.stringify(payload) }),

  sendForConfirmation: (id: number | string, reviewed_acknowledged = true) =>
    request<AgreementDetail>(`/agreements/${id}/send`, {
      method: "POST",
      body: JSON.stringify({ reviewed_acknowledged }),
    }),

  confirmAgreement: (id: number | string) =>
    request<AgreementDetail>(`/agreements/${id}/confirm`, { method: "POST" }),

  requestCorrection: (id: number | string, note: string) =>
    request<AgreementDetail>(`/agreements/${id}/request-correction`, {
      method: "POST",
      body: JSON.stringify({ note }),
    }),

  getReceipt: (id: number | string) => request<ReceiptData>(`/agreements/${id}/receipt`),

  getPublicReceipt: (shareToken: string) =>
    request<ReceiptData>(`/public/receipts/${shareToken}`, {}, false),

  downloadReceiptPdf: async (idOrToken: number | string, isPublic = false, filename = "VaaniProof-Receipt.pdf") => {
    const path = isPublic ? `/public/receipts/${idOrToken}/pdf` : `/agreements/${idOrToken}/receipt.pdf`;
    const headers: Record<string, string> = {};
    if (!isPublic) {
      const token = getStoredToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(`${API_BASE}${path}`, { headers });
    if (!res.ok) {
      throw new Error("Could not download PDF receipt.");
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
