import React, { useState } from "react";
import { CheckCircle2, Eye, Globe2, Lock, Save, User as UserIcon } from "lucide-react";
import { api, LanguageCode } from "../api/client";
import { AppShell } from "../components/AppShell";
import { useAuth } from "../context/AuthContext";
import { ROLE_TEMPLATES } from "../utils/i18n";

export const SettingsPage: React.FC = () => {
  const { user, updateUserState } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [roleTitle, setRoleTitle] = useState(user?.role_title || "Customer");
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(
    user?.preferred_language || "en"
  );
  const [textSize, setTextSize] = useState<"normal" | "large">(
    user?.accessibility_text_size || "normal"
  );
  const [highContrast, setHighContrast] = useState(Boolean(user?.accessibility_high_contrast));
  const [autoRead, setAutoRead] = useState(Boolean(user?.accessibility_auto_read));
  const [notifyConfirmations, setNotifyConfirmations] = useState(
    user?.notify_confirmations ?? true
  );
  const [notifyCorrections, setNotifyCorrections] = useState(user?.notify_corrections ?? true);
  const [privacyStoreAudio, setPrivacyStoreAudio] = useState(
    user?.privacy_store_audio ?? false
  );

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setError(null);
    try {
      const updated = await api.updateSettings({
        full_name: fullName,
        phone: phone || null,
        role_title: roleTitle,
        preferred_language: preferredLanguage,
        accessibility_text_size: textSize,
        accessibility_high_contrast: highContrast,
        accessibility_auto_read: autoRead,
        notify_confirmations: notifyConfirmations,
        notify_corrections: notifyCorrections,
        privacy_store_audio: privacyStoreAudio,
      });
      updateUserState(updated);
      setSavedMsg("Settings saved and applied.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-emeraldBrand">
            Account & Preferences
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl text-navy mt-1">Settings</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage your profile, voice language, accessibility options, notifications, and privacy.
          </p>
        </div>

        {savedMsg && (
          <div className="mb-5 rounded-xl bg-emeraldBrand-light border border-emeraldBrand-border px-4 py-3 text-sm text-emeraldBrand-dark flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {savedMsg}
          </div>
        )}
        {error && (
          <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Profile Settings */}
          <section className="bg-surface border border-hairline rounded-2xl p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2 border-b border-hairline pb-3">
              <UserIcon className="w-4 h-4 text-emeraldBrand" />
              <h2 className="text-base font-bold text-navy">Profile Settings</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-navy"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-navy"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">Primary Role</label>
                <select
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-navy"
                >
                  {ROLE_TEMPLATES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">Email Address</label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ""}
                  className="w-full rounded-xl border border-hairline bg-mutedSurface px-3.5 py-2.5 text-sm font-mono text-slate-500"
                />
              </div>
            </div>
          </section>

          {/* Language Preference */}
          <section className="bg-surface border border-hairline rounded-2xl p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2 border-b border-hairline pb-3">
              <Globe2 className="w-4 h-4 text-emeraldBrand" />
              <h2 className="text-base font-bold text-navy">Voice & Display Language</h2>
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Default Speech Recognition & Read-Back Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
                className="w-full sm:w-72 rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-navy"
              >
                <option value="en">English (India)</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="ta">தமிழ் (Tamil)</option>
              </select>
            </div>
          </section>

          {/* Accessibility Options */}
          <section className="bg-surface border border-hairline rounded-2xl p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2 border-b border-hairline pb-3">
              <Eye className="w-4 h-4 text-emeraldBrand" />
              <h2 className="text-base font-bold text-navy">Accessibility Options</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">Text Size</label>
                <select
                  value={textSize}
                  onChange={(e) => setTextSize(e.target.value as "normal" | "large")}
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-navy"
                >
                  <option value="normal">Standard (16px)</option>
                  <option value="large">Large & Easy-to-Read (18px)</option>
                </select>
              </div>
            </div>

            <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-navy">High-Contrast Typography</p>
                <p className="text-xs text-slate-500">Increases ink contrast on bright outdoor screens</p>
              </div>
              <input
                type="checkbox"
                checked={highContrast}
                onChange={(e) => setHighContrast(e.target.checked)}
                className="h-4 w-4 rounded text-emeraldBrand focus:ring-emeraldBrand"
              />
            </label>

            <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-navy">Prefer Audio Read-Back Guidance</p>
                <p className="text-xs text-slate-500">Highlights Listen to Agreement controls during review</p>
              </div>
              <input
                type="checkbox"
                checked={autoRead}
                onChange={(e) => setAutoRead(e.target.checked)}
                className="h-4 w-4 rounded text-emeraldBrand focus:ring-emeraldBrand"
              />
            </label>
          </section>

          {/* Notification & Privacy Controls */}
          <section className="bg-surface border border-hairline rounded-2xl p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2 border-b border-hairline pb-3">
              <Lock className="w-4 h-4 text-emeraldBrand" />
              <h2 className="text-base font-bold text-navy">Notifications & Privacy Controls</h2>
            </div>

            <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-navy">Confirmation Alerts</p>
                <p className="text-xs text-slate-500">Notify when the other participant confirms an agreement</p>
              </div>
              <input
                type="checkbox"
                checked={notifyConfirmations}
                onChange={(e) => setNotifyConfirmations(e.target.checked)}
                className="h-4 w-4 rounded text-emeraldBrand focus:ring-emeraldBrand"
              />
            </label>

            <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-navy">Correction Request Alerts</p>
                <p className="text-xs text-slate-500">Notify when a participant flags an agreement for changes</p>
              </div>
              <input
                type="checkbox"
                checked={notifyCorrections}
                onChange={(e) => setNotifyCorrections(e.target.checked)}
                className="h-4 w-4 rounded text-emeraldBrand focus:ring-emeraldBrand"
              />
            </label>

            <label className="flex items-center justify-between gap-4 py-2 px-3.5 rounded-xl bg-canvas border border-hairline cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-navy">Store Raw Microphone Recordings</p>
                <p className="text-xs text-slate-500">
                  Disabled by default. VaaniProof processes speech in-browser and saves only reviewed text.
                </p>
              </div>
              <input
                type="checkbox"
                checked={privacyStoreAudio}
                onChange={(e) => setPrivacyStoreAudio(e.target.checked)}
                className="h-4 w-4 rounded text-emeraldBrand focus:ring-emeraldBrand"
              />
            </label>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-navy text-white text-sm font-semibold px-6 py-3 hover:bg-navy-800 transition-colors shadow-card disabled:opacity-60"
            >
              <Save className="w-4 h-4 text-emerald-300" />
              {saving ? "Saving..." : "Save Preferences"}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
};
