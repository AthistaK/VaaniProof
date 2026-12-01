import React from "react";

interface BrandMarkProps {
  size?: number;
  showWordmark?: boolean;
  light?: boolean;
}

/**
 * Minimal VaaniProof brand mark:
 * Combines a verified document outline with a subtle three-bar speech waveform
 * and an emerald confirmation seal.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ size = 34, showWordmark = true, light = false }) => {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          x="3"
          y="3"
          width="34"
          height="34"
          rx="10"
          fill={light ? "#172B4F" : "#0F1F3D"}
        />
        {/* Document outline */}
        <path
          d="M12.5 11.5C12.5 10.6716 13.1716 10 14 10H22.5L27.5 15V28.5C27.5 29.3284 26.8284 30 26 30H14C13.1716 30 12.5 29.3284 12.5 28.5V11.5Z"
          stroke="#FAF9F6"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Speech waveform bars inside the document */}
        <path d="M16.5 19.5V22.5" stroke="#FAF9F6" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M20 17V25" stroke="#34D399" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M23.5 19.5V22.5" stroke="#FAF9F6" strokeWidth="1.8" strokeLinecap="round" />
        {/* Verified emerald seal dot */}
        <circle cx="27.5" cy="27.5" r="5.5" fill="#0D7A5F" stroke={light ? "#172B4F" : "#FAF9F6"} strokeWidth="1.5" />
        <path
          d="M25.4 27.6L26.8 29L29.6 26"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className={`text-[17px] font-bold tracking-tight ${light ? "text-white" : "text-navy"}`}>
            Vaani<span className="text-emeraldBrand">Proof</span>
          </span>
          <span className={`text-[10px] tracking-wide mt-0.5 ${light ? "text-slate-300" : "text-slate-500"}`}>
            Every Promise Deserves Proof.
          </span>
        </div>
      )}
    </div>
  );
};
