import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Info,
  Languages,
  Mic,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Wand2,
} from "lucide-react";
import { api, ExtractedFields, LanguageCode } from "../api/client";
import { AppShell } from "../components/AppShell";
import { WaveformVisualizer } from "../components/WaveformVisualizer";
import { useAuth } from "../context/AuthContext";
import { speechLocale } from "../utils/format";
import { LANGUAGE_OPTIONS } from "../utils/i18n";

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

export const VoiceCreatePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isDemoElectrician = searchParams.get("demo") === "electrician";

  const [language, setLanguage] = useState<LanguageCode>(user?.preferred_language || "en");
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState(
    isDemoElectrician ? "Electrical repair for 1200 rupees, complete by Friday." : ""
  );
  const [interimText, setInterimText] = useState("");
  const [statusMessage, setStatusMessage] = useState<string>(
    isDemoElectrician
      ? "Demo scenario loaded. You can speak into the mic or click Extract Agreement Details."
      : "Tap the microphone and speak naturally, or type your agreement terms below."
  );
  const [micError, setMicError] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const speechCtor =
    typeof window !== "undefined"
      ? ((window as unknown as Record<string, unknown>).SpeechRecognition ||
          (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as
          | (new () => SpeechRecognitionInstance)
          | undefined
      : undefined;

  const speechSupported = Boolean(speechCtor);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, []);

  const selectedLangInfo = LANGUAGE_OPTIONS.find((l) => l.code === language) || LANGUAGE_OPTIONS[0];

  const startRecording = async () => {
    setMicError(null);
    setExtractError(null);

    if (!speechCtor) {
      setMicError(
        "Your current browser does not support Web Speech API live transcription. Please use Chrome/Edge or type/paste your agreement text directly below."
      );
      return;
    }

    try {
      // Request mic permission explicitly first so permission errors are clean & clear
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        // Immediately release audio track; we do NOT store or record raw audio by default
        stream.getTracks().forEach((t) => t.stop());
      }
    } catch {
      setMicError(
        "Microphone permission was denied or no microphone was detected. Allow microphone access in browser settings or type the agreement text below."
      );
      return;
    }

    try {
      const recognition = new speechCtor();
      recognition.lang = speechLocale(language);
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        let finalChunk = "";
        let interimChunk = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || "";
          if (event.results[i].isFinal) {
            finalChunk += piece + " ";
          } else {
            interimChunk += piece;
          }
        }
        if (finalChunk) {
          setTranscript((prev) => `${prev.trim()} ${finalChunk.trim()}`.trim());
        }
        setInterimText(interimChunk);
      };

      recognition.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setMicError("Microphone access was blocked. Please grant permission or use the text box below.");
        } else if (event.error === "no-speech") {
          setStatusMessage("No speech detected yet — speak clearly near your microphone or retry.");
        } else if (event.error === "audio-capture") {
          setMicError("No microphone device found. You can still type or load a sample prompt below.");
        } else {
          setMicError(`Speech recognition error (${event.error}). You can edit or type the text directly.`);
        }
        setRecording(false);
        setInterimText("");
      };

      recognition.onend = () => {
        setRecording(false);
        setInterimText("");
        setStatusMessage("Recording stopped. Review your transcript and continue when ready.");
      };

      recognitionRef.current = recognition;
      recognition.start();
      setRecording(true);
      setStatusMessage(`Listening in ${selectedLangInfo.englishName}... Speak clearly.`);
    } catch {
      setMicError("Could not start browser speech recognition. Please type your agreement text below.");
      setRecording(false);
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setRecording(false);
    setInterimText("");
    setStatusMessage("Recording stopped. Edit any words if needed, then extract structured details.");
  };

  const handleRetry = () => {
    stopRecording();
    setTranscript("");
    setInterimText("");
    setMicError(null);
    setExtractError(null);
    setStatusMessage("Cleared. Tap the microphone to speak again or enter text.");
  };

  const handleContinue = async () => {
    const clean = transcript.trim();
    if (clean.length < 4) {
      setExtractError("Please speak or enter at least a short agreement statement before continuing.");
      return;
    }

    setExtracting(true);
    setExtractError(null);

    try {
      const extracted: ExtractedFields = await api.extractTerms(clean, language);

      // Persist draft directly into the database immediately so refresh never loses it,
      // then open Smart Agreement Review!
      const defaultCustomerName =
        extracted.customer_name ||
        (user?.role_title.toLowerCase() === "customer" ? user.full_name : "Ananya Sharma");
      const defaultCustomerEmail =
        user?.role_title.toLowerCase() === "customer" ? user.email : "customer@vaaniproof.demo";

      const defaultProviderName =
        extracted.provider_name ||
        (isDemoElectrician
          ? "Karthik Nair"
          : user?.role_title.toLowerCase() !== "customer"
          ? user?.full_name || "Karthik Nair"
          : "Karthik Nair");
      const defaultProviderEmail = isDemoElectrician
        ? "electrician@vaaniproof.demo"
        : user?.role_title.toLowerCase() !== "customer"
        ? user?.email || "electrician@vaaniproof.demo"
        : "electrician@vaaniproof.demo";

      // Ensure customer and provider emails never collide
      const finalProviderEmail =
        defaultProviderEmail === defaultCustomerEmail ? "electrician@vaaniproof.demo" : defaultProviderEmail;

      const created = await api.createAgreement({
        service_title: extracted.service_title || "Service agreement (needs title review)",
        amount_inr: extracted.amount_inr,
        deadline_text: extracted.deadline_text || "",
        description: extracted.description,
        responsibilities: extracted.responsibilities,
        raw_transcript: clean,
        uncertain_fields: extracted.uncertain_fields,
        extraction_mode: extracted.extraction_mode,
        customer_name: defaultCustomerName,
        customer_email: defaultCustomerEmail,
        provider_name: defaultProviderName,
        provider_email: finalProviderEmail,
        language,
        reviewed_acknowledged: false,
        send_for_confirmation: false,
      });

      navigate(`/agreements/${created.id}`, {
        state: {
          justExtracted: extracted,
          isDemoElectrician,
        },
      });
    } catch (err) {
      setExtractError(err instanceof Error ? err.message : "Could not process transcript");
    } finally {
      setExtracting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emeraldBrand mb-1">
            <Mic className="w-3.5 h-3.5" />
            Voice Agreement Studio
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl text-navy">
            Speak your agreement. Verify every detail.
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Audio is transcribed locally in your browser — VaaniProof does not store microphone recordings.
          </p>
        </div>

        {/* Language Selector */}
        <div className="bg-surface border border-hairline rounded-2xl p-4 sm:p-5 shadow-card mb-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            <Languages className="w-4 h-4 text-emeraldBrand" />
            Select Spoken Language
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = language === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  disabled={recording}
                  onClick={() => setLanguage(opt.code)}
                  className={`rounded-xl border px-3 py-3 text-left transition-all ${
                    active
                      ? "bg-navy text-white border-navy shadow-sm"
                      : "bg-canvas text-navy border-hairline hover:bg-mutedSurface"
                  } disabled:opacity-60`}
                >
                  <p className="text-base font-bold leading-tight">{opt.nativeName}</p>
                  <p className={`text-[11px] mt-0.5 ${active ? "text-slate-300" : "text-slate-500"}`}>
                    {opt.englishName}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Core Recording Stage */}
        <div className="bg-surface border border-hairline rounded-3xl p-6 sm:p-8 shadow-elevated mb-5 text-center">
          <div className="mb-4">
            <span
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold ${
                recording
                  ? "bg-emeraldBrand-light text-emeraldBrand-dark border border-emeraldBrand-border"
                  : "bg-mutedSurface text-slate-600"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  recording ? "bg-emeraldBrand animate-ping" : "bg-slate-400"
                }`}
              />
              {recording ? `Recording (${selectedLangInfo.nativeName})` : "Ready to listen"}
            </span>
          </div>

          {/* Large Microphone Button */}
          <div className="flex flex-col items-center justify-center my-4">
            <button
              type="button"
              onClick={recording ? stopRecording : startRecording}
              aria-label={recording ? "Stop recording" : "Start voice recording"}
              className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center transition-all shadow-elevated focus:outline-none focus:ring-4 focus:ring-emeraldBrand/30 ${
                recording
                  ? "bg-rose-600 hover:bg-rose-700 text-white scale-105"
                  : "bg-navy hover:bg-navy-800 text-white"
              }`}
            >
              {recording ? <Square className="w-9 h-9 fill-current" /> : <Mic className="w-10 h-10 text-emerald-300" />}
            </button>
            <p className="text-xs font-semibold text-navy mt-3">
              {recording ? "Tap to Stop Recording" : "Tap Microphone to Speak"}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md">{selectedLangInfo.speechHint}</p>
          </div>

          {/* Waveform */}
          <div className="my-4 bg-canvas border border-hairline rounded-2xl py-2">
            <WaveformVisualizer active={recording} />
          </div>

          <p className="text-xs text-slate-600 mb-3">{statusMessage}</p>

          {!speechSupported && (
            <div className="text-left rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 mb-4 flex items-start gap-2.5">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Live browser speech recognition is unavailable in this browser. Type or paste your spoken
                agreement below, or use one of the quick sample phrases.
              </span>
            </div>
          )}

          {micError && (
            <div className="text-left rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800 mb-4 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{micError}</span>
            </div>
          )}

          {/* Transcription Preview & Editable Text Alternative */}
          <div className="text-left mt-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label htmlFor="transcript-box" className="text-xs font-semibold uppercase tracking-wider text-navy">
                Spoken Transcript / Editable Text Alternative
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTranscript(selectedLangInfo.demoElectricianPrompt)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emeraldBrand-light text-emeraldBrand-dark border border-emeraldBrand-border hover:bg-emeraldBrand hover:text-white transition-colors"
                >
                  <Sparkles className="w-3 h-3" />
                  Demo: Electrician ₹1,200
                </button>
                <button
                  type="button"
                  onClick={() => setTranscript(selectedLangInfo.sampleVoicePrompt)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-mutedSurface text-navy hover:bg-hairline transition-colors"
                >
                  Sample: Water Pump ₹1,500
                </button>
              </div>
            </div>

            <textarea
              id="transcript-box"
              rows={4}
              value={transcript + (interimText ? ` ${interimText}` : "")}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder='Example: "Repair my water pump for 1500 rupees and complete it by Friday."'
              className="w-full rounded-2xl border border-hairline bg-canvas p-4 text-sm sm:text-base text-navy leading-relaxed focus:outline-none focus:ring-2 focus:ring-emeraldBrand/30 focus:border-emeraldBrand"
            />
          </div>

          {extractError && (
            <div className="mt-4 text-left rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-800">
              {extractError}
            </div>
          )}

          {/* Controls: Stop, Retry, Continue */}
          <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {recording && (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-sm font-semibold px-4 py-2.5 hover:bg-rose-100"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  Stop
                </button>
              )}
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-surface text-navy text-sm font-semibold px-4 py-2.5 hover:bg-mutedSurface"
              >
                <RotateCcw className="w-4 h-4" />
                Retry / Clear
              </button>
            </div>

            <button
              type="button"
              disabled={extracting || !transcript.trim()}
              onClick={handleContinue}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emeraldBrand text-white text-sm font-semibold px-6 py-3 hover:bg-emeraldBrand-dark transition-colors shadow-card disabled:opacity-50"
            >
              <Wand2 className="w-4 h-4" />
              {extracting ? "Extracting Structured Terms..." : "Continue to Smart Review"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Privacy Assurance Strip */}
        <div className="flex items-center gap-2.5 text-xs text-slate-500 justify-center">
          <ShieldCheck className="w-4 h-4 text-emeraldBrand shrink-0" />
          <span>
            Privacy-first: Only the text you review is saved to your agreement draft. Raw voice audio is never uploaded.
          </span>
        </div>
      </div>
    </AppShell>
  );
};
