import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

const BOOT_MESSAGES = [
  "Warming up Sales War-Room workspace…",
  "Syncing saved pipeline & signals…",
  "Preparing AI discovery radar…",
];

const SCAN_TIPS = [
  "Inspecting live homepage buying signals politely",
  "Scoring mobile layout, booking, and contact flow",
  "Tailoring conversation openers to each prospect",
];

export default function LogoLoader({ variant = "splash", progress = null, message = "" }) {
  const isScan = variant === "scan";
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [pulseCount, setPulseCount] = useState(0);
  const [winking, setWinking] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);

  const pct = Math.max(0, Math.min(100, Number(progress?.pct ?? (isScan ? 18 : 65))));
  const circumference = 2 * Math.PI * 52;
  const dashOffset = circumference - (pct / 100) * circumference;

  useEffect(() => {
    const msgs = isScan ? SCAN_TIPS : BOOT_MESSAGES;
    const id = setInterval(() => setTipIndex((i) => (i + 1) % msgs.length), 2400);
    return () => clearInterval(id);
  }, [isScan]);

  function handlePointerMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 140));
    const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 140));
    setGaze({ x: dx * 2.1, y: dy * 1.8 });
  }

  function triggerPulse() {
    setPulseCount((c) => c + 1);
    setWinking(true);
    setTipIndex((i) => (i + 1) % (isScan ? SCAN_TIPS.length : BOOT_MESSAGES.length));
    setTimeout(() => setWinking(false), 360);
  }

  const interactiveLogo = (
    <button
      type="button"
      onClick={triggerPulse}
      aria-label="Interactive Sales War-Room logo — click to pulse radar"
      className="group relative flex h-32 w-32 shrink-0 cursor-pointer items-center justify-center rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30"
    >
      {/* Expanding radar sonar rings */}
      <span className="logo-sonar-ring pointer-events-none absolute inset-1 rounded-full border border-indigo-400/50 dark:border-indigo-400/40" />
      <span className="logo-sonar-ring logo-sonar-ring-delay pointer-events-none absolute inset-1 rounded-full border border-violet-400/40 dark:border-violet-400/30" />

      {/* User click burst ripple */}
      {pulseCount > 0 && (
        <span
          key={pulseCount}
          className="logo-click-burst pointer-events-none absolute inset-2 rounded-full border-2 border-sky-400/80"
        />
      )}

      {/* Orbiting signal satellite */}
      <span className="logo-orbit pointer-events-none absolute inset-0">
        <span className="absolute -top-0.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-gradient-to-tr from-sky-400 to-indigo-500 shadow-[0_0_10px_rgba(56,189,248,0.85)]" />
      </span>

      {/* Circular SVG progress & rotating scanner arc */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 120 120">
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          className="text-indigo-100 dark:text-zinc-800"
        />
        {isScan ? (
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="url(#loaderArcGrad)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-300 ease-out"
          />
        ) : (
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="url(#loaderArcGrad)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="96 240"
            className="logo-arc-spin origin-center"
          />
        )}
        <defs>
          <linearGradient id="loaderArcGrad" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4F46E5" />
            <stop offset="0.55" stopColor="#7C3AED" />
            <stop offset="1" stopColor="#0EA5E9" />
          </linearGradient>
        </defs>
      </svg>

      {/* Core Sales Saathi emblem with live pointer-tracking eyes & swaying leaf antennae */}
      <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl shadow-xl shadow-indigo-600/25 transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" className="h-full w-full">
          <defs>
            <linearGradient id="logoLoaderBrand" x1="6" y1="2" x2="58" y2="62" gradientUnits="userSpaceOnUse">
              <stop stopColor="#4F46E5" />
              <stop offset=".55" stopColor="#6446E8" />
              <stop offset="1" stopColor="#7C3AED" />
            </linearGradient>
          </defs>
          <rect x="1" y="1" width="62" height="62" rx="19" fill="url(#logoLoaderBrand)" />
          <rect x="2.5" y="2.5" width="59" height="59" rx="17.5" stroke="#FFF" strokeOpacity=".2" />
          <path
            d="M24 24c-4-10-12-10-14-4 2 6 8 8 16 6m14-2c4-10 12-10 14-4-2 6-8 8-16 6"
            fill="none"
            stroke="#FFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="logo-antennae"
          />
          <rect x="13" y="27" width="38" height="27" rx="12" fill="#FFF" />
          {/* Left eye (tracks pointer + blinks cleanly) */}
          <ellipse
            cx={25 + gaze.x}
            cy={39 + gaze.y}
            rx="2.3"
            ry={winking ? "0.45" : "2.3"}
            fill="#4F46E5"
            className="pip-blink transition-all duration-100"
          />
          {/* Right eye */}
          <circle
            cx={39 + gaze.x}
            cy={39 + gaze.y}
            r="2.3"
            fill="#4F46E5"
            className="transition-all duration-100"
          />
          <path
            d={winking ? "M26 45.5c3.5 3.4 8.5 3.4 12 0" : "M27 46c3 2.5 7 2.5 10 0"}
            fill="none"
            stroke="#4F46E5"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </button>
  );

  if (isScan) {
    return (
      <section
        onMouseMove={handlePointerMove}
        onMouseLeave={() => setGaze({ x: 0, y: 0 })}
        className="animate-enter relative overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-white via-indigo-50/40 to-sky-50/50 p-5 shadow-md dark:border-indigo-500/25 dark:from-zinc-900 dark:via-indigo-950/35 dark:to-zinc-900"
      >
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
          {interactiveLogo}
          <div className="w-full min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100/90 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                <Sparkles className="h-3 w-3" />
                {progress?.stage || "Scanning leads"}
              </span>
              <span className="text-sm font-extrabold tabular-nums text-indigo-700 dark:text-indigo-300">
                {pct}%
              </span>
            </div>

            <div className="h-2.5 overflow-hidden rounded-full bg-indigo-100/80 dark:bg-zinc-800">
              <div
                className="progress-shimmer h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-700 dark:text-zinc-200">
                {progress?.message || SCAN_TIPS[tipIndex]}
              </p>
              <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                Click logo to pulse radar
              </span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div
      onMouseMove={handlePointerMove}
      onMouseLeave={() => setGaze({ x: 0, y: 0 })}
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[radial-gradient(820px_380px_at_50%_40%,rgba(79,70,229,0.10),transparent_70%)] px-6 text-slate-900 dark:bg-[#090d16] dark:text-zinc-100"
    >
      <div className="flex flex-col items-center text-center">
        {interactiveLogo}

        <div className="mt-5 flex items-center gap-1.5">
          <span className="font-serif text-3xl font-bold text-indigo-700 dark:text-indigo-300">S</span>
          <div className="text-left leading-none">
            <div className="text-sm font-bold uppercase tracking-[0.14em] text-slate-900 dark:text-white">
              ALES
            </div>
            <div className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-indigo-600 dark:text-indigo-300">
              AATHI
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs font-semibold text-slate-600 dark:text-zinc-300">
          {message || BOOT_MESSAGES[tipIndex]}
        </p>

        {/* Animated equalizer wave */}
        <div className="mt-3 flex h-4 items-end gap-1" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              className="logo-eq-bar w-1 rounded-full bg-gradient-to-t from-indigo-600 to-sky-400"
              style={{ animationDelay: `${idx * 0.12}s` }}
            />
          ))}
        </div>

        <span className="mt-4 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1 text-[10px] font-medium text-slate-400 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-500">
          Move cursor or tap logo to interact
        </span>
      </div>
    </div>
  );
}
