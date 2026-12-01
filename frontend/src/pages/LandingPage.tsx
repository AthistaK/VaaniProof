import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Globe2,
  Lock,
  Mic,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Navbar } from "../components/Navbar";
import { ConfirmationIllustration } from "../components/ConfirmationIllustration";
import { BrandMark } from "../components/BrandMark";
import { useAuth } from "../context/AuthContext";

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const primaryTarget = user ? "/create" : "/auth";

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      {/* Hero Section */}
      <section className="pt-12 pb-16 sm:pt-20 sm:pb-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface border border-hairline text-xs font-semibold text-navy-700 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emeraldBrand" />
              Voice-First Mutual Agreement Platform for India
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] tracking-tight text-navy">
              A promise spoken.{" "}
              <span className="italic text-emeraldBrand">A commitment remembered.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              VaaniProof transforms everyday verbal agreements between customers, technicians,
              domestic helpers, and freelancers into clear, editable, two-party confirmed records —
              in Tamil, Hindi, and English.
            </p>

            <div className="flex flex-col sm:flex-row gap-3.5 pt-2">
              <Link
                to={primaryTarget}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy text-white font-semibold px-6 py-3.5 hover:bg-navy-800 transition-colors shadow-card"
              >
                <Mic className="w-4 h-4 text-emerald-300" />
                Create an Agreement
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-surface border border-hairline text-navy font-semibold px-6 py-3.5 hover:bg-mutedSurface transition-colors"
              >
                Explore How It Works
              </a>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emeraldBrand" />
                Independent two-party confirmation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-emeraldBrand" />
                Audio never stored by default
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-emeraldBrand" />
                Instant PDF receipt
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <ConfirmationIllustration />
          </div>
        </div>
      </section>

      {/* Three-Step Explanation: Speak, Verify, Confirm */}
      <section id="how-it-works" className="py-16 sm:py-20 bg-surface border-y border-hairline px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-emeraldBrand mb-2">
              How VaaniProof Works
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-navy">
              From a quick conversation to a shared record in under a minute.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                title: "Speak",
                icon: <Mic className="w-5 h-5 text-emeraldBrand" />,
                desc: "Record or type what was agreed — for example, repairing a water pump for ₹1,500 by Friday — in Tamil, Hindi, or English.",
              },
              {
                step: "02",
                title: "Verify",
                icon: <FileCheck2 className="w-5 h-5 text-emeraldBrand" />,
                desc: "VaaniProof structures the service, fee, and deadline, flags any uncertain or missing fields, and lets you listen back or edit.",
              },
              {
                step: "03",
                title: "Confirm",
                icon: <ShieldCheck className="w-5 h-5 text-emeraldBrand" />,
                desc: "Both customer and service provider review and confirm the exact same version independently to unlock a verifiable PDF receipt.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-canvas border border-hairline p-6 sm:p-7 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="font-mono text-xs font-semibold text-slate-400">STEP {item.step}</span>
                    <div className="w-10 h-10 rounded-xl bg-emeraldBrand-light border border-emeraldBrand-border flex items-center justify-center">
                      {item.icon}
                    </div>
                  </div>
                  <h3 className="text-xl font-bold text-navy mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits for Workers and Customers */}
      <section className="py-16 sm:py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-emeraldBrand mb-2">
              Built for Everyday Trust
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-navy">
              Clarity for both sides of every service.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface border border-hairline rounded-2xl p-7 shadow-card">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-navy bg-navy-50 px-3 py-1 rounded-full mb-4">
                <Users className="w-3.5 h-3.5" />
                For Technicians, Workers & Freelancers
              </div>
              <h3 className="text-xl font-bold text-navy mb-3">Protect your quoted price and scope</h3>
              <ul className="space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emeraldBrand shrink-0 mt-0.5" />
                  Avoid last-minute fee disputes after completing electrical, plumbing, or repair work.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emeraldBrand shrink-0 mt-0.5" />
                  Create records by voice in seconds without typing long English forms.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emeraldBrand shrink-0 mt-0.5" />
                  Request corrections transparently if spare parts or additional scope change the fee.
                </li>
              </ul>
            </div>

            <div className="bg-surface border border-hairline rounded-2xl p-7 shadow-card">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emeraldBrand-dark bg-emeraldBrand-light px-3 py-1 rounded-full mb-4">
                <ShieldCheck className="w-3.5 h-3.5" />
                For Customers & Households
              </div>
              <h3 className="text-xl font-bold text-navy mb-3">Remember every commitment & deadline</h3>
              <ul className="space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emeraldBrand shrink-0 mt-0.5" />
                  Keep a dated record of agreed charges, deadlines, and material responsibilities.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emeraldBrand shrink-0 mt-0.5" />
                  Listen to the structured summary via voice read-back before confirming.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emeraldBrand shrink-0 mt-0.5" />
                  Download or share a clean PDF receipt only after both parties confirm the same version.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Regional Language Support */}
      <section id="languages" className="py-16 sm:py-20 bg-surface border-y border-hairline px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-emeraldBrand mb-2">
                <Globe2 className="w-4 h-4" />
                Multilingual by Design
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl text-navy">
                Speak in the language you trust.
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md">
              Native speech recognition and deterministic extraction across English, Hindi, and Tamil —
              with audio read-back for accessible review.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                lang: "English (India)",
                native: "English",
                sample: "“Electrical repair for ₹1,200, complete by Friday.”",
              },
              {
                lang: "Hindi",
                native: "हिन्दी",
                sample: "“बिजली की मरम्मत 1200 रुपये में शुक्रवार तक पूरी करनी है।”",
              },
              {
                lang: "Tamil",
                native: "தமிழ்",
                sample: "“மின்சார பழுது 1200 ரூபாய் வெள்ளிக்கிழமைக்குள் முடிக்க வேண்டும்.”",
              },
            ].map((item) => (
              <div key={item.lang} className="rounded-2xl bg-canvas border border-hairline p-6">
                <p className="text-2xl font-bold text-navy">{item.native}</p>
                <p className="text-xs font-medium text-slate-500 mt-0.5 mb-4">{item.lang}</p>
                <p className="text-sm text-navy-700 bg-surface border border-hairline rounded-xl p-3.5 italic">
                  {item.sample}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust, Privacy and Transparency */}
      <section id="trust" className="py-16 sm:py-20 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto bg-navy text-white rounded-3xl p-8 sm:p-12 shadow-elevated">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
                Trust, Privacy & Transparency
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl leading-tight">
                Honest records. Zero fabricated details.
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                VaaniProof never invents missing prices or deadlines, never confirms an agreement on
                someone else’s behalf, and never stores raw microphone recordings by default. Any edit to
                a confirmed agreement creates a new version requiring fresh confirmation from both sides.
              </p>
            </div>
            <div className="lg:col-span-5 bg-navy-800 border border-white/10 rounded-2xl p-6 space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                <span className="text-slate-200">Two independent accounts required for confirmation</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                <span className="text-slate-200">Only verified text terms saved — no raw audio stored</span>
              </div>
              <div className="flex items-start gap-2.5">
                <FileCheck2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                <span className="text-slate-200">
                  Clearly marked as a record of mutual agreement, not legal certification
                </span>
              </div>
              <div className="pt-2">
                <Link
                  to={primaryTarget}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emeraldBrand text-white font-semibold px-5 py-3 hover:bg-emeraldBrand-dark transition-colors"
                >
                  Try Interactive Demo
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-hairline bg-surface py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <BrandMark size={30} />
            <p className="text-xs text-slate-500 mt-3 max-w-md">
              VaaniProof is a digital record of mutual agreement between customers and service providers.
              It does not replace formal legal contracts or serve as proof of payment.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs font-medium text-slate-600">
            <Link to="/auth" className="hover:text-navy">Sign In & Demo Accounts</Link>
            <a href="#how-it-works" className="hover:text-navy">How It Works</a>
            <a href="#languages" className="hover:text-navy">Languages</a>
            <a href="#trust" className="hover:text-navy">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
