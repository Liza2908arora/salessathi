import { useState } from "react";

const MARK_SIZE = {
  small: "h-9 w-9",
  medium: "h-11 w-11",
};

export default function BrandLogo({ size = "medium", className = "" }) {
  const markSize = MARK_SIZE[size] || MARK_SIZE.medium;
  const compact = size === "small";
  const [pulseKey, setPulseKey] = useState(0);
  const [wink, setWink] = useState(false);

  function handleLogoTap() {
    setPulseKey((k) => k + 1);
    setWink(true);
    setTimeout(() => setWink(false), 380);
  }

  return (
    <span
      onClick={handleLogoTap}
      className={`group inline-flex cursor-pointer select-none items-center gap-2.5 ${className}`}
      role="img"
      aria-label="Sales Saathi — AI Sales War-Room"
    >
      <span className={`relative inline-flex ${markSize} shrink-0 items-center justify-center`}>
        <span className="pointer-events-none absolute -inset-1 rounded-[22px] bg-gradient-to-tr from-indigo-500/0 via-violet-500/0 to-pink-500/0 opacity-0 transition duration-300 group-hover:from-indigo-500/25 group-hover:via-violet-500/25 group-hover:to-pink-500/25 group-hover:opacity-100" />
        {pulseKey > 0 && (
          <span
            key={pulseKey}
            className="logo-click-burst pointer-events-none absolute -inset-1.5 rounded-[22px] border-2 border-indigo-400/70"
          />
        )}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 64 64"
          fill="none"
          className="relative h-full w-full transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:rotate-[-3deg] group-active:scale-95"
        >
          <defs>
            <linearGradient id="brandMarkGrad" x1="6" y1="2" x2="58" y2="62" gradientUnits="userSpaceOnUse">
              <stop stopColor="#4F46E5" />
              <stop offset=".55" stopColor="#7C3AED" />
              <stop offset="1" stopColor="#EC4899" />
            </linearGradient>
          </defs>
          <rect x="1" y="1" width="62" height="62" rx="19" fill="url(#brandMarkGrad)" />
          <rect x="2.5" y="2.5" width="59" height="59" rx="17.5" stroke="#FFF" strokeOpacity=".22" />
          <path
            d="M24 24c-4-10-12-10-14-4 2 6 8 8 16 6m14-2c4-10 12-10 14-4-2 6-8 8-16 6"
            fill="none"
            stroke="#FFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="logo-antennae-hover"
          />
          <rect x="13" y="27" width="38" height="27" rx="12" fill="#FFF" />
          <ellipse cx="25" cy="39" rx="2" ry={wink ? "0.4" : "2"} fill="#4F46E5" className="pip-blink" />
          <circle cx="39" cy="39" r="2" fill="#4F46E5" className="pip-blink pip-blink-right" />
          <path
            d={wink ? "M26 45.5c3.5 3.3 8.5 3.3 12 0" : "M27 46c3 2.5 7 2.5 10 0"}
            fill="none"
            stroke="#4F46E5"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span
            className={`font-serif font-bold leading-[0.8] text-indigo-700 transition-colors group-hover:text-indigo-600 dark:text-indigo-300 ${
              compact ? "text-[30px]" : "text-[38px]"
            }`}
          >
            S
          </span>
          <span className="flex flex-col justify-center">
            <span
              className={`font-bold uppercase leading-none tracking-[0.12em] text-slate-900 dark:text-white ${
                compact ? "text-[12px]" : "text-[14px]"
              }`}
            >
              ALES
            </span>
            <span
              className={`mt-1 font-semibold uppercase leading-none tracking-[0.2em] text-indigo-600 dark:text-indigo-300 ${
                compact ? "text-[8px]" : "text-[9px]"
              }`}
            >
              AATHI
            </span>
          </span>
        </span>
        {!compact && (
          <span className="mt-1.5 whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
            AI Sales War-Room
          </span>
        )}
      </span>
    </span>
  );
}
