import React from "react";

interface WaveformVisualizerProps {
  active: boolean;
  barCount?: number;
}

export const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({ active, barCount = 28 }) => {
  const bars = Array.from({ length: barCount }, (_, i) => i);

  return (
    <div
      className="flex items-center justify-center gap-1 h-14 px-4"
      aria-label={active ? "Audio waveform active" : "Audio waveform idle"}
    >
      {bars.map((idx) => {
        const baseHeight = 24 + ((idx * 17) % 55);
        const delayMs = (idx % 7) * 90;
        return (
          <span
            key={idx}
            className={`w-1 rounded-full transition-all duration-300 ${
              active ? "bg-emeraldBrand" : "bg-slate-300"
            }`}
            style={{
              height: active ? `${baseHeight}%` : "22%",
              animation: active ? `vpPulseWave 0.9s ease-in-out ${delayMs}ms infinite` : "none",
            }}
          />
        );
      })}
    </div>
  );
};
