import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, KeyRound, Sparkles, UserCheck } from "lucide-react";
import { api, DemoAccountInfo, LanguageCode } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { BrandMark } from "../components/BrandMark";
import { ROLE_TEMPLATES } from "../utils/i18n";

export const AuthPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";
  const [mode, setMode] = useState<"login" | "register">(initialMode);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [roleTitle, setRoleTitle] = useState("Customer");
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>("en");

  const [demoAccounts, setDemoAccounts] = useState<DemoAccountInfo[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || "/dashboard";

  useEffect(() => {
    api.getDemoAccounts().then(setDemoAccounts).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register({
          email,
          full_name: fullName,
          password,
          phone: phone || undefined,
          role_title: roleTitle,
          preferred_language: preferredLanguage,
        });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (acc: DemoAccountInfo) => {
    setError(null);
    setSubmitting(true);
    try {
      await login(acc.email, acc.password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo sign-in failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="px-4 sm:px-6 py-4 border-b border-hairline bg-surface">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link to="/">
            <BrandMark />
          </Link>
          <Link to="/" className="text-sm font-medium text-slate-600 hover:text-navy">
            Back to Home
          </Link>
        </div>
      </header>

      <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Card */}
        <div className="lg:col-span-6 bg-surface border border-hairline rounded-2xl shadow-card p-6 sm:p-8">
          <div className="flex rounded-xl bg-mutedSurface p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-colors ${
                mode === "login" ? "bg-surface text-navy shadow-sm" : "text-slate-600 hover:text-navy"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-colors ${
                mode === "register" ? "bg-surface text-navy shadow-sm" : "text-slate-600 hover:text-navy"
              }`}
            >
              Create Account
            </button>
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl text-navy mb-1">
            {mode === "login" ? "Welcome back to VaaniProof" : "Create your VaaniProof account"}
          </h1>
          <p className="text-sm text-slate-500 mb-6">
            {mode === "login"
              ? "Sign in to create voice agreements or independently confirm an awaiting record."
              : "Every participant signs in with their own account for genuine two-party verification."}
          </p>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-navy mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Priya Menon"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-emeraldBrand/30 focus:border-emeraldBrand"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-navy mb-1.5">Primary Role</label>
                    <select
                      value={roleTitle}
                      onChange={(e) => setRoleTitle(e.target.value)}
                      className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-emeraldBrand/30"
                    >
                      {ROLE_TEMPLATES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-navy mb-1.5">Preferred Language</label>
                    <select
                      value={preferredLanguage}
                      onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
                      className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-emeraldBrand/30"
                    >
                      <option value="en">English (India)</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                      <option value="ta">தமிழ் (Tamil)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy mb-1.5">Phone (optional)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-emeraldBrand/30"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-emeraldBrand/30 focus:border-emeraldBrand"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "register" ? "Minimum 6 characters" : "Enter your password"}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-emeraldBrand/30 focus:border-emeraldBrand"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-navy text-white font-semibold py-3 hover:bg-navy-800 transition-colors disabled:opacity-60"
            >
              {submitting ? "Signing in..." : mode === "login" ? "Sign In" : "Create Account"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Clearly Labelled Demo Accounts for Local Evaluation */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-surface border border-hairline rounded-2xl p-6 shadow-card">
            <div className="flex items-center justify-between mb-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" />
                Demo Mode · Local Evaluation Accounts
              </div>
            </div>
            <h2 className="text-lg font-bold text-navy mb-1">Test Independent Two-Party Confirmation</h2>
            <p className="text-xs sm:text-sm text-slate-600 mb-5">
              Sign in as <strong>Ananya (Customer)</strong> to create and confirm an electrical repair
              agreement (₹1,200 by Friday), then sign out and sign in as{" "}
              <strong>Karthik (Electrician)</strong> to confirm the other side.
            </p>

            <div className="space-y-3">
              {demoAccounts.map((acc) => (
                <div
                  key={acc.email}
                  className="rounded-xl border border-hairline bg-canvas p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-emeraldBrand/50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-emeraldBrand shrink-0" />
                      <p className="text-sm font-bold text-navy truncate">{acc.full_name}</p>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-navy-50 text-navy">
                        {acc.role_title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{acc.description}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[11px] font-mono text-slate-500">
                      <span>{acc.email}</span>
                      <span className="inline-flex items-center gap-1">
                        <KeyRound className="w-3 h-3" />
                        {acc.password}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDemoLogin(acc)}
                    className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emeraldBrand text-white text-xs font-semibold px-4 py-2.5 hover:bg-emeraldBrand-dark transition-colors disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Use Account
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
