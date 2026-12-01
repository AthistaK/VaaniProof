import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  Edit3,
  FileCheck2,
  History,
  Lock,
  MessageSquareWarning,
  Save,
  Send,
  ShieldCheck,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AgreementDetail, api, ExtractedFields, LanguageCode } from "../api/client";
import { AppShell } from "../components/AppShell";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { formatDateTime, formatINR, languageLabel, speechLocale } from "../utils/format";

export const AgreementDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = location.state as { justExtracted?: ExtractedFields; isDemoElectrician?: boolean } | null;

  const [agreement, setAgreement] = useState<AgreementDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Editable form state
  const [editing, setEditing] = useState(false);
  const [serviceTitle, setServiceTitle] = useState("");
  const [amountInr, setAmountInr] = useState<string>("");
  const [deadlineText, setDeadlineText] = useState("");
  const [description, setDescription] = useState("");
  const [responsibilities, setResponsibilities] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [providerName, setProviderName] = useState("");
  const [providerEmail, setProviderEmail] = useState("");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [reviewedAck, setReviewedAck] = useState(false);
  const [changeSummary, setChangeSummary] = useState("");

  // Correction request
  const [showCorrectionBox, setShowCorrectionBox] = useState(false);
  const [correctionNote, setCorrectionNote] = useState("");

  // Busy states & TTS
  const [saving, setSaving] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const populateForm = useCallback((ag: AgreementDetail) => {
    const v = ag.latest_version;
    setServiceTitle(v.service_title);
    setAmountInr(v.amount_inr !== null && v.amount_inr !== undefined ? String(v.amount_inr) : "");
    setDeadlineText(v.deadline_text || "");
    setDescription(v.description);
    setResponsibilities(v.responsibilities || "");
    setCustomerName(ag.customer_name);
    setCustomerEmail(ag.customer_email);
    setProviderName(ag.provider_name);
    setProviderEmail(ag.provider_email);
    setLanguage(ag.language);
    setReviewedAck(ag.reviewed_acknowledged);
    setChangeSummary("");
    setEditing(ag.status === "draft" || ag.status === "correction_requested");
  }, []);

  const loadAgreement = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await api.getAgreement(id);
      setAgreement(data);
      populateForm(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load agreement.");
    } finally {
      setLoading(false);
    }
  }, [id, populateForm]);

  useEffect(() => {
    void loadAgreement();
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [loadAgreement]);

  // Auto-read TTS if user enabled accessibility_auto_read
  useEffect(() => {
    if (agreement && user?.accessibility_auto_read && !speaking) {
      // Only trigger manually via button unless user explicitly wants auto-read on load
    }
  }, [agreement, user?.accessibility_auto_read, speaking]);

  const handleListen = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("Text-to-speech is not supported in this browser.");
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (!agreement) return;
    const text = `Agreement ${agreement.agreement_code}. Service: ${serviceTitle}. Agreed amount: ${
      amountInr ? `${amountInr} rupees` : "not specified"
    }. Deadline: ${deadlineText || "not specified"}. Customer: ${customerName}. Service provider: ${providerName}. Description: ${description}`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLocale(language);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleSave = async (sendAfterSave = false) => {
    if (!agreement) return;
    setError(null);
    setActionMessage(null);

    const parsedAmount = amountInr.trim() ? Number(amountInr) : null;
    if (sendAfterSave) {
      if (!reviewedAck) {
        setError("Please check the review confirmation box before sending for confirmation.");
        return;
      }
      if (!parsedAmount || parsedAmount <= 0 || Number.isNaN(parsedAmount)) {
        setError("Please enter a valid agreed amount (₹) before sending for confirmation.");
        return;
      }
      if (!deadlineText.trim()) {
        setError("Please specify a completion deadline before sending for confirmation.");
        return;
      }
    }

    setSaving(true);
    try {
      let updated = await api.updateAgreement(agreement.id, {
        service_title: serviceTitle,
        amount_inr: parsedAmount && !Number.isNaN(parsedAmount) ? parsedAmount : null,
        deadline_text: deadlineText,
        description,
        responsibilities,
        customer_name: customerName,
        customer_email: customerEmail,
        provider_name: providerName,
        provider_email: providerEmail,
        language,
        reviewed_acknowledged: reviewedAck,
        change_summary: changeSummary.trim() || undefined,
      });

      if (sendAfterSave) {
        updated = await api.sendForConfirmation(updated.id, true);
        setActionMessage(
          `Version ${updated.current_version} sent for independent two-party confirmation.`
        );
      } else {
        setActionMessage(
          updated.current_version > agreement.current_version
            ? `Saved as Version ${updated.current_version}. Both parties must confirm this updated version.`
            : "Draft changes saved."
        );
      }
      setAgreement(updated);
      populateForm(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save agreement.");
    } finally {
      setSaving(false);
    }
  };

  const handleSendExistingDraft = async () => {
    if (!agreement) return;
    if (editing) {
      await handleSave(true);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const updated = await api.sendForConfirmation(agreement.id, reviewedAck);
      setAgreement(updated);
      populateForm(updated);
      setActionMessage("Agreement sent for independent two-party confirmation.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send for confirmation.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async () => {
    if (!agreement) return;
    setSaving(true);
    setError(null);
    setActionMessage(null);
    try {
      const updated = await api.confirmAgreement(agreement.id);
      setAgreement(updated);
      populateForm(updated);
      setActionMessage(
        updated.status === "confirmed_by_both"
          ? "Confirmed by both parties! Your verifiable Digital Agreement Receipt is now ready."
          : "Your confirmation has been recorded with timestamp. Waiting for the other participant."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Confirmation failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleRequestCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreement || !correctionNote.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await api.requestCorrection(agreement.id, correctionNote.trim());
      setAgreement(updated);
      populateForm(updated);
      setShowCorrectionBox(false);
      setCorrectionNote("");
      setActionMessage("Correction request sent. Terms can now be edited into a new version.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not request correction.");
    } finally {
      setSaving(false);
    }
  };

  const handleSwitchAccountForDemo = () => {
    logout();
    navigate("/auth", { state: { from: `/agreements/${id}` } });
  };

  if (loading) {
    return (
      <AppShell>
        <div className="py-16 text-center text-sm text-slate-500">Loading agreement record...</div>
      </AppShell>
    );
  }

  if (!agreement) {
    return (
      <AppShell>
        <div className="bg-surface border border-hairline rounded-2xl p-8 text-center">
          <p className="text-base font-bold text-navy mb-2">Agreement not accessible</p>
          <p className="text-sm text-slate-600 mb-4">{error || "Record not found."}</p>
          <Link to="/dashboard" className="text-sm font-semibold text-emeraldBrand hover:underline">
            Return to Dashboard
          </Link>
        </div>
      </AppShell>
    );
  }

  const uncertain = new Set(agreement.latest_version.uncertain_fields);
  const currentVersionConfirmations = agreement.confirmations.filter(
    (c) => c.version_number === agreement.current_version
  );
  const customerConf = currentVersionConfirmations.find((c) => c.party_role === "customer");
  const providerConf = currentVersionConfirmations.find((c) => c.party_role === "provider");

  const isConfirmedByBoth = agreement.status === "confirmed_by_both";
  const isAwaiting =
    agreement.status === "awaiting_first_confirmation" ||
    agreement.status === "awaiting_second_confirmation";

  return (
    <AppShell>
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-2xl sm:text-3xl text-navy">
              {agreement.latest_version.service_title}
            </h1>
            <StatusBadge status={agreement.status} />
          </div>
          <p className="text-xs font-mono text-slate-500 mt-1">
            ID: {agreement.agreement_code} · Version {agreement.current_version} ·{" "}
            {languageLabel(agreement.language)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleListen}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              speaking
                ? "bg-navy text-white border-navy"
                : "bg-surface border-hairline text-navy hover:bg-mutedSurface"
            }`}
          >
            {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-emeraldBrand" />}
            {speaking ? "Stop Voice" : "Listen to Agreement"}
          </button>

          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-navy hover:bg-mutedSurface"
          >
            <FileCheck2 className="w-4 h-4 text-navy-600" />
            {showPreview ? "Hide Preview" : "Document Preview"}
          </button>

          {isConfirmedByBoth && (
            <Link
              to={`/agreements/${agreement.id}/receipt`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emeraldBrand text-white px-4 py-2 text-xs font-semibold hover:bg-emeraldBrand-dark shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              Open Digital Receipt
            </Link>
          )}
        </div>
      </div>

      {/* Extraction Engine Transparency Banner */}
      {agreement.extraction_mode !== "manual" && (
        <div className="mb-5 rounded-xl bg-surface border border-hairline px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-navy">
            <Cpu className="w-4 h-4 text-emeraldBrand shrink-0" />
            <span>
              Extracted via{" "}
              <strong>
                {agreement.extraction_mode === "ai_llm"
                  ? "Configured AI Model"
                  : "Local Rule-Based Multilingual Engine (Demo / Offline Fallback)"}
              </strong>
              .{" "}
              {navState?.justExtracted?.disclaimer ||
                "Fields marked uncertain were not explicitly stated and must be verified by you."}
            </span>
          </div>
          {uncertain.size > 0 && (
            <span className="shrink-0 inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
              <AlertTriangle className="w-3.5 h-3.5" />
              {uncertain.size} field(s) need verification
            </span>
          )}
        </div>
      )}

      {/* Feedback Alerts */}
      {error && (
        <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {actionMessage && (
        <div className="mb-5 rounded-xl bg-emeraldBrand-light border border-emeraldBrand-border px-4 py-3 text-sm text-emeraldBrand-dark flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{actionMessage}</span>
        </div>
      )}
      {agreement.status === "correction_requested" && agreement.correction_note && (
        <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-900">
          <p className="font-bold flex items-center gap-1.5">
            <MessageSquareWarning className="w-4 h-4" />
            Correction Requested
          </p>
          <p className="mt-1">{agreement.correction_note}</p>
          <p className="text-xs text-rose-700 mt-1">
            Update the terms below to create Version {agreement.current_version + 1} and send again for confirmation.
          </p>
        </div>
      )}

      {/* Main Layout: Document Review (Left) + Two-Party Confirmation Panel (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Document Review & Editable Form */}
        <div className="lg:col-span-7 space-y-5">
          {showPreview ? (
            <div className="bg-surface border border-hairline rounded-2xl shadow-elevated p-6 sm:p-8 space-y-5">
              <div className="border-b border-hairline pb-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-mono text-slate-500">
                    DOCUMENT PREVIEW · {agreement.agreement_code} · v{agreement.current_version}
                  </p>
                  <h2 className="font-serif text-2xl text-navy mt-1">{serviceTitle}</h2>
                </div>
                <p className="font-mono text-xl font-bold text-navy">
                  {amountInr ? formatINR(Number(amountInr)) : "Amount TBD"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Completion Deadline</p>
                  <p className="font-semibold text-navy mt-0.5">{deadlineText || "Not specified"}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Agreement Language</p>
                  <p className="font-semibold text-navy mt-0.5">{languageLabel(language)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Customer</p>
                  <p className="font-semibold text-navy mt-0.5">{customerName}</p>
                  <p className="text-xs font-mono text-slate-500">{customerEmail}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Service Provider</p>
                  <p className="font-semibold text-navy mt-0.5">{providerName}</p>
                  <p className="text-xs font-mono text-slate-500">{providerEmail}</p>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Description
                </p>
                <p className="text-sm text-navy leading-relaxed">{description}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Responsibilities & Scope
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {responsibilities || "No additional responsibilities noted."}
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-surface border border-hairline rounded-2xl shadow-card p-5 sm:p-7">
              <div className="flex items-center justify-between border-b border-hairline pb-4 mb-5">
                <div>
                  <h2 className="text-base font-bold text-navy">Smart Agreement Review</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {editing
                      ? "Verify or correct every field. Missing details are never auto-filled."
                      : "Read-only view of the active version. Editing creates a new version."}
                  </p>
                </div>
                {!editing && (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-navy hover:bg-mutedSurface"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Terms
                  </button>
                )}
              </div>

              {editing && agreement.status !== "draft" && (
                <div className="mb-5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
                  <strong>Versioning Protection:</strong> Saving edits to this agreement will create{" "}
                  <strong>Version {agreement.current_version + 1}</strong> and reset confirmations so
                  both parties independently confirm the updated terms.
                </div>
              )}

              {agreement.latest_version.raw_transcript && (
                <div className="mb-5 rounded-xl bg-mutedSurface border border-hairline p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Original Spoken Transcript
                  </p>
                  <p className="text-sm text-navy italic">
                    “{agreement.latest_version.raw_transcript}”
                  </p>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-navy">Service Title *</label>
                    {uncertain.has("service_title") && (
                      <span className="text-[11px] font-semibold text-amber-700">Verify field</span>
                    )}
                  </div>
                  <input
                    type="text"
                    disabled={!editing}
                    value={serviceTitle}
                    onChange={(e) => setServiceTitle(e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-navy disabled:bg-mutedSurface/60 ${
                      uncertain.has("service_title") ? "border-amber-400 bg-amber-50/40" : "border-hairline bg-canvas"
                    }`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-navy">Agreed Amount (₹ INR) *</label>
                      {uncertain.has("amount_inr") && (
                        <span className="text-[11px] font-semibold text-amber-700">Uncertain / Missing</span>
                      )}
                    </div>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      disabled={!editing}
                      value={amountInr}
                      onChange={(e) => setAmountInr(e.target.value)}
                      placeholder="e.g., 1200"
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-mono text-navy disabled:bg-mutedSurface/60 ${
                        uncertain.has("amount_inr") ? "border-amber-400 bg-amber-50/40" : "border-hairline bg-canvas"
                      }`}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-navy">Completion Deadline *</label>
                      {uncertain.has("deadline_text") && (
                        <span className="text-[11px] font-semibold text-amber-700">Uncertain / Missing</span>
                      )}
                    </div>
                    <input
                      type="text"
                      disabled={!editing}
                      value={deadlineText}
                      onChange={(e) => setDeadlineText(e.target.value)}
                      placeholder="e.g., Friday, 5 PM"
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-navy disabled:bg-mutedSurface/60 ${
                        uncertain.has("deadline_text") ? "border-amber-400 bg-amber-50/40" : "border-hairline bg-canvas"
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="rounded-xl border border-hairline bg-canvas p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-navy">Customer</span>
                      {uncertain.has("customer_name") && (
                        <span className="text-[10px] font-semibold text-amber-700">Verify</span>
                      )}
                    </div>
                    <input
                      type="text"
                      disabled={!editing}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Customer full name"
                      className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-navy disabled:bg-mutedSurface/60"
                    />
                    <input
                      type="email"
                      disabled={!editing}
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="customer@example.com"
                      className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-mono text-navy disabled:bg-mutedSurface/60"
                    />
                  </div>

                  <div className="rounded-xl border border-hairline bg-canvas p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-navy">
                        Service Provider
                      </span>
                      {uncertain.has("provider_name") && (
                        <span className="text-[10px] font-semibold text-amber-700">Verify</span>
                      )}
                    </div>
                    <input
                      type="text"
                      disabled={!editing}
                      value={providerName}
                      onChange={(e) => setProviderName(e.target.value)}
                      placeholder="Provider full name"
                      className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-navy disabled:bg-mutedSurface/60"
                    />
                    <input
                      type="email"
                      disabled={!editing}
                      value={providerEmail}
                      onChange={(e) => setProviderEmail(e.target.value)}
                      placeholder="provider@example.com"
                      className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-mono text-navy disabled:bg-mutedSurface/60"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy mb-1.5">
                    Description of Work *
                  </label>
                  <textarea
                    rows={3}
                    disabled={!editing}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-xl border border-hairline bg-canvas p-3.5 text-sm text-navy disabled:bg-mutedSurface/60"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-navy">
                      Responsibilities, Materials & Payment Notes
                    </label>
                    {uncertain.has("responsibilities") && (
                      <span className="text-[11px] font-semibold text-amber-700">Optional — add if agreed</span>
                    )}
                  </div>
                  <textarea
                    rows={2}
                    disabled={!editing}
                    value={responsibilities}
                    onChange={(e) => setResponsibilities(e.target.value)}
                    placeholder="e.g., Spare parts billed separately with receipt; payment via UPI upon completion."
                    className="w-full rounded-xl border border-hairline bg-canvas p-3.5 text-sm text-navy disabled:bg-mutedSurface/60"
                  />
                </div>

                {editing && agreement.status !== "draft" && (
                  <div>
                    <label className="block text-xs font-semibold text-navy mb-1.5">
                      Reason for Revision (for audit log)
                    </label>
                    <input
                      type="text"
                      value={changeSummary}
                      onChange={(e) => setChangeSummary(e.target.value)}
                      placeholder="e.g., Adjusted fee for spare parts"
                      className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-navy"
                    />
                  </div>
                )}

                {/* Mandatory Review Acknowledgement */}
                {(editing || agreement.status === "draft" || agreement.status === "correction_requested") && (
                  <label className="flex items-start gap-3 rounded-xl border border-hairline bg-mutedSurface/70 p-3.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reviewedAck}
                      onChange={(e) => setReviewedAck(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emeraldBrand focus:ring-emeraldBrand"
                    />
                    <span className="text-xs text-navy leading-relaxed">
                      I have reviewed the service description, agreed amount (₹), deadline, and both
                      participant emails, and confirm these details accurately reflect our verbal agreement.
                    </span>
                  </label>
                )}

                {editing && (
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSave(false)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-surface px-4 py-2.5 text-sm font-semibold text-navy hover:bg-mutedSurface disabled:opacity-60"
                    >
                      <Save className="w-4 h-4" />
                      {agreement.status === "draft" ? "Save Draft" : "Save as New Version"}
                    </button>

                    <button
                      type="button"
                      disabled={saving || !reviewedAck}
                      onClick={() => handleSave(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-navy text-white px-5 py-2.5 text-sm font-semibold hover:bg-navy-800 disabled:opacity-50"
                    >
                      <Send className="w-4 h-4 text-emerald-300" />
                      Send for Two-Party Confirmation
                    </button>
                  </div>
                )}

                {!editing && (agreement.status === "draft" || agreement.status === "correction_requested") && (
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      disabled={saving || !reviewedAck}
                      onClick={handleSendExistingDraft}
                      className="inline-flex items-center gap-2 rounded-xl bg-navy text-white px-5 py-2.5 text-sm font-semibold hover:bg-navy-800 disabled:opacity-50"
                    >
                      <Send className="w-4 h-4 text-emerald-300" />
                      Send for Two-Party Confirmation
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Two-Party Independent Confirmation Panel */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-surface border border-hairline rounded-2xl shadow-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-navy">Two-Party Confirmation</h2>
                <p className="text-xs text-slate-500">
                  Version {agreement.current_version} · Both parties must confirm independently
                </p>
              </div>
              <Lock className="w-4 h-4 text-emeraldBrand" />
            </div>

            {/* Customer Card */}
            <div
              className={`rounded-xl border p-4 ${
                customerConf
                  ? "bg-emeraldBrand-light/60 border-emeraldBrand-border"
                  : "bg-canvas border-hairline"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Party 1 · Customer
                </span>
                {customerConf ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emeraldBrand-dark">
                    <Check className="w-3.5 h-3.5" />
                    Confirmed
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                    <Clock className="w-3.5 h-3.5" />
                    Pending
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-navy">{agreement.customer_name}</p>
              <p className="text-xs font-mono text-slate-500">{agreement.customer_email}</p>
              {customerConf ? (
                <p className="text-[11px] font-mono text-emeraldBrand-dark mt-2">
                  Confirmed: {formatDateTime(customerConf.confirmed_at)}
                </p>
              ) : (
                agreement.current_user_role === "customer" &&
                isAwaiting && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleConfirm}
                    className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emeraldBrand text-white text-xs font-semibold py-2.5 hover:bg-emeraldBrand-dark transition-colors disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Confirm Agreement as Customer
                  </button>
                )
              )}
            </div>

            {/* Service Provider Card */}
            <div
              className={`rounded-xl border p-4 ${
                providerConf
                  ? "bg-emeraldBrand-light/60 border-emeraldBrand-border"
                  : "bg-canvas border-hairline"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Party 2 · Service Provider
                </span>
                {providerConf ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emeraldBrand-dark">
                    <Check className="w-3.5 h-3.5" />
                    Confirmed
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                    <Clock className="w-3.5 h-3.5" />
                    Pending
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-navy">{agreement.provider_name}</p>
              <p className="text-xs font-mono text-slate-500">{agreement.provider_email}</p>
              {providerConf ? (
                <p className="text-[11px] font-mono text-emeraldBrand-dark mt-2">
                  Confirmed: {formatDateTime(providerConf.confirmed_at)}
                </p>
              ) : (
                agreement.current_user_role === "provider" &&
                isAwaiting && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleConfirm}
                    className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emeraldBrand text-white text-xs font-semibold py-2.5 hover:bg-emeraldBrand-dark transition-colors disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Confirm Agreement as Service Provider
                  </button>
                )
              )}
            </div>

            {/* Rule Explanation / Demo Account Switcher Helper */}
            {isAwaiting && !agreement.can_current_user_confirm && (
              <div className="rounded-xl bg-navy-50 border border-hairline p-3.5 text-xs text-navy space-y-2">
                <p className="font-semibold">Independent Confirmation Required</p>
                <p className="text-slate-600 leading-relaxed">
                  You cannot confirm on behalf of the other participant.{" "}
                  {!providerConf ? agreement.provider_name : agreement.customer_name} must sign in
                  with their account ({!providerConf ? agreement.provider_email : agreement.customer_email})
                  to confirm Version {agreement.current_version}.
                </p>
                {user?.is_demo && (
                  <button
                    type="button"
                    onClick={handleSwitchAccountForDemo}
                    className="inline-flex items-center gap-1.5 font-semibold text-emeraldBrand hover:underline"
                  >
                    Sign out & switch to the other demo account →
                  </button>
                )}
              </div>
            )}

            {/* Request Correction Action */}
            {agreement.status !== "draft" && (
              <div className="pt-2 border-t border-hairline">
                {!showCorrectionBox ? (
                  <button
                    type="button"
                    onClick={() => setShowCorrectionBox(true)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-canvas py-2 text-xs font-semibold text-slate-700 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 transition-colors"
                  >
                    <MessageSquareWarning className="w-3.5 h-3.5" />
                    Request a Correction
                  </button>
                ) : (
                  <form onSubmit={handleRequestCorrection} className="space-y-2.5">
                    <textarea
                      rows={2}
                      required
                      value={correctionNote}
                      onChange={(e) => setCorrectionNote(e.target.value)}
                      placeholder="Explain what needs to be changed (e.g., fee, deadline, or materials)..."
                      className="w-full rounded-xl border border-hairline bg-canvas p-3 text-xs text-navy"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 rounded-xl bg-rose-600 text-white text-xs font-semibold py-2 hover:bg-rose-700"
                      >
                        Submit Correction Request
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCorrectionBox(false)}
                        className="rounded-xl border border-hairline px-3 py-2 text-xs font-semibold text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Version & Audit Timeline */}
          <div className="bg-surface border border-hairline rounded-2xl shadow-card p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <History className="w-4 h-4 text-navy-600" />
              <h3 className="text-sm font-bold text-navy">Version & Activity Trail</h3>
            </div>
            <div className="space-y-3">
              {agreement.audit_events.map((evt) => (
                <div key={evt.id} className="text-xs border-l-2 border-emeraldBrand/40 pl-3 py-0.5">
                  <p className="font-semibold text-navy">
                    {evt.actor_name} · <span className="font-mono text-[11px] text-slate-500">v{evt.version_number}</span>
                  </p>
                  <p className="text-slate-600 mt-0.5">{evt.details}</p>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5">{formatDateTime(evt.created_at)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
