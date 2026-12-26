import { useEffect, useState } from "react";
import { ArrowRight, Eye, FileCheck2, Globe, Mail, MessageCircle, Pause, Play, Radar, ShieldAlert, Sparkles } from "lucide-react";

const PROSPECTS = [
  {
    id: "bright-smile",
    name: "Bright Smile Dental",
    niche: "Dental Clinics",
    city: "Pune",
    domain: "brightsmilepune.in",
    score: 9,
    x: 70,
    y: 28,
    views: "3 live views",
    signals: [
      { label: "No online booking found", impact: "Patients leave after clinic hours" },
      { label: "Missing mobile viewport", impact: "Pinch-to-zoom on 74% mobile traffic" },
    ],
    whatsapp:
      "Hi Bright Smile Dental team, I checked your site while reviewing clinics in Pune and noticed mobile visitors can't book appointments online yet. Made a 1-page teardown—want me to send it?",
    email:
      "Subject: Quick booking fix for Bright Smile Dental\n\nHi team, noticed your Pune clinic site lacks an online booking button and mobile viewport tag. Here's your free 1-page audit.",
    auditHeadline: "2 high-impact conversion leaks detected on brightsmilepune.in",
    searchPrompt: "dental clinics in Pune",
  },
  {
    id: "vogue-aesthetics",
    name: "Vogue Aesthetics",
    niche: "Skin & Medspa",
    city: "Mumbai",
    domain: "vogueaesthetics.co.in",
    score: 8,
    x: 30,
    y: 35,
    views: "Audit ready",
    signals: [
      { label: "Not HTTPS (Not Secure)", impact: "Chrome warns new visitors away" },
      { label: "No inquiry form above fold", impact: "High-ticket leads bounce" },
    ],
    whatsapp:
      "Hi Vogue Aesthetics team, quick heads-up—Chrome flags your homepage as Not Secure and there's no instant consultation form above the fold. Put together a quick 1-page audit for you.",
    email:
      "Subject: HTTPS + consultation form check for Vogue Aesthetics\n\nHi team, noticed a browser security warning on your Mumbai studio site. Attached a 60-second fix checklist.",
    auditHeadline: "SSL trust warning + missing consultation CTA on vogueaesthetics.co.in",
    searchPrompt: "skin clinics in Mumbai",
  },
  {
    id: "urban-bakehouse",
    name: "Urban Bakehouse",
    niche: "Artisan Bakery",
    city: "Indore",
    domain: "urbanbakehouse.in",
    score: 9,
    x: 68,
    y: 72,
    views: "5 live views",
    signals: [
      { label: "No online ordering / cart", impact: "Losing repeat weekend cake orders" },
      { label: "Outdated 2021 footer", impact: "Looks inactive on local search" },
    ],
    whatsapp:
      "Hey Urban Bakehouse team! Love your reviews in Indore—noticed customers can't place custom cake orders directly on your site yet. Built a quick 1-page audit showing how to add it.",
    email:
      "Subject: Online cake orders for Urban Bakehouse\n\nHi team, your Indore storefront gets great search visibility, but your site has no direct order flow. Here's a quick blueprint.",
    auditHeadline: "Missing online ordering flow on urbanbakehouse.in",
    searchPrompt: "bakeries in Indore",
  },
  {
    id: "vertex-arch",
    name: "Vertex Architects",
    niche: "Architecture Studio",
    city: "Bengaluru",
    domain: "vertexarch.in",
    score: 7,
    x: 28,
    y: 70,
    views: "2 live views",
    signals: [
      { label: "Slow 4.8s mobile load", impact: "Uncompressed hero portfolio images" },
      { label: "No project quote CTA", impact: "Prospects hunt for contact info" },
    ],
    whatsapp:
      "Hi Vertex Architects team, was browsing Bengaluru studios—your portfolio looks great, though your mobile page takes ~4.8s to load and hides the inquiry CTA. Want the quick audit?",
    email:
      "Subject: Portfolio speed & inquiry flow for Vertex Architects\n\nHi team, compressing hero assets and adding a sticky quote CTA could lift inbound project inquiries.",
    auditHeadline: "Slow mobile load + buried inquiry CTA on vertexarch.in",
    searchPrompt: "architects in Bengaluru",
  },
];

export default function SignalRadarShowcase({ onLaunchSearch }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [channel, setChannel] = useState("whatsapp"); // "whatsapp" | "email" | "audit"
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!autoPlay) return;
    const id = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % PROSPECTS.length);
    }, 4200);
    return () => clearInterval(id);
  }, [autoPlay]);

  const active = PROSPECTS[activeIdx] || PROSPECTS[0];
  const ringCircumference = 2 * Math.PI * 22;
  const ringOffset = ringCircumference - (active.score / 10) * ringCircumference;

  return (
    <div className="mx-auto mt-12 max-w-6xl overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xl shadow-indigo-950/10 dark:border-zinc-800 dark:bg-[#0a0f1d] dark:shadow-black/50">
      {/* Command Window Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50/90 px-5 py-3 dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Radar className="h-4 w-4" />
          </span>
          <div className="text-left">
            <div className="text-xs font-extrabold text-slate-900 dark:text-white">
              Interactive Signal Radar &amp; Website X-Ray
            </div>
            <div className="text-[10px] text-slate-500 dark:text-zinc-400">
              Click any blip on the radar to inspect live leaks and generated outreach
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
          >
            {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {autoPlay ? "Auto-scan" : "Paused"}
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
            <span className="radar-ping h-2 w-2 rounded-full bg-emerald-500" />
            Live Engine
          </span>
        </div>
      </div>

      {/* Main Split Theater */}
      <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[0.95fr_1.25fr] lg:items-center">
        {/* Left: Interactive Radar Dish */}
        <div className="relative flex flex-col items-center">
          <div className="relative aspect-square w-full max-w-[330px] overflow-hidden rounded-full border border-indigo-200/80 bg-[radial-gradient(circle_at_center,rgba(79,70,229,0.08)_0%,rgba(79,70,229,0.02)_60%,transparent_72%)] shadow-inner dark:border-indigo-500/25 dark:bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.16)_0%,rgba(15,23,42,0.7)_65%,rgba(10,15,29,0.95)_100%)]">
            {/* Concentric Rings + Crosshairs */}
            <div className="pointer-events-none absolute inset-[16%] rounded-full border border-dashed border-indigo-300/60 dark:border-indigo-500/25" />
            <div className="pointer-events-none absolute inset-[33%] rounded-full border border-indigo-300/50 dark:border-indigo-500/25" />
            <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-indigo-200/60 dark:bg-indigo-500/20" />
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-indigo-200/60 dark:bg-indigo-500/20" />

            {/* Rotating Conic Radar Sweep + Leading Edge Laser */}
            <div
              className="radar-sweep pointer-events-none absolute inset-0 rounded-full"
              style={{
                background:
                  "conic-gradient(from 0deg at 50% 50%, rgba(99,102,241,0.42) 0deg, rgba(168,85,247,0.12) 48deg, transparent 78deg, transparent 360deg)",
              }}
            >
              <div className="absolute top-0 left-1/2 h-1/2 w-0.5 -translate-x-1/2 bg-gradient-to-b from-indigo-400 via-violet-500 to-transparent shadow-[0_0_12px_rgba(99,102,241,0.9)]" />
            </div>

            {/* Orbiting Satellite Signal */}
            <div className="logo-orbit pointer-events-none absolute inset-3">
              <span className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.95)]" />
            </div>

            {/* Center Radar Core with Expanding Sonar Rings */}
            <span className="logo-sonar-ring pointer-events-none absolute top-1/2 left-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-indigo-400/50" />
            <span className="logo-sonar-ring logo-sonar-ring-delay pointer-events-none absolute top-1/2 left-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-violet-400/40" />
            <div className="pointer-events-none absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-indigo-300 bg-white shadow-md dark:border-indigo-400/50 dark:bg-zinc-900">
              <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            </div>

            {/* Interactive Prospect Blips */}
            {PROSPECTS.map((p, idx) => {
              const isSelected = idx === activeIdx;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActiveIdx(idx);
                    setAutoPlay(false);
                  }}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                  aria-label={`Inspect ${p.name}`}
                >
                  <span
                    className={`relative flex h-5 w-5 items-center justify-center rounded-full border-2 transition-all duration-200 ${
                      isSelected
                        ? "scale-125 border-white bg-gradient-to-br from-orange-500 to-rose-500 shadow-lg shadow-orange-500/50 dark:border-zinc-950"
                        : "border-white bg-indigo-600/90 hover:scale-110 dark:border-zinc-900 dark:bg-indigo-400"
                    }`}
                  >
                    {isSelected && <span className="radar-ping h-full w-full rounded-full bg-orange-400" />}
                  </span>
                  <span
                    className={`mt-1 block whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-bold shadow-sm transition ${
                      isSelected
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                        : "bg-white/90 text-slate-700 group-hover:bg-slate-900 group-hover:text-white dark:bg-zinc-900/90 dark:text-zinc-300"
                    }`}
                  >
                    {p.name.split(" ")[0]} · {p.score}/10
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {PROSPECTS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setActiveIdx(idx);
                  setAutoPlay(false);
                }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  idx === activeIdx
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
                }`}
              >
                {p.city}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Website X-Ray + AI Pitch Stream */}
        <div
          key={active.id}
          className="animate-tab flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/70 p-5 dark:border-zinc-800 dark:bg-zinc-900/60"
        >
          {/* Prospect Header + Animated Score Ring */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-zinc-800">
            <div className="min-w-0 text-left">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  {active.niche}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <Eye className="h-3 w-3" /> {active.views}
                </span>
              </div>
              <h3 className="mt-1.5 text-lg font-extrabold text-slate-950 dark:text-white">
                {active.name} <span className="font-medium text-slate-500">· {active.city}</span>
              </h3>
              <div className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                <Globe className="h-3.5 w-3.5" />
                {active.domain}
              </div>
            </div>

            {/* Animated SVG Hot Score Gauge */}
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r="22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  className="text-slate-200 dark:text-zinc-800"
                />
                <circle
                  cx="28"
                  cy="28"
                  r="22"
                  fill="none"
                  stroke="url(#scoreGaugeGrad)"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500 ease-out"
                />
                <defs>
                  <linearGradient id="scoreGaugeGrad" x1="0" y1="0" x2="56" y2="56" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#f97316" />
                    <stop offset="1" stopColor="#ec4899" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute text-center leading-none">
                <div className="tabular-nums text-sm font-extrabold text-slate-950 dark:text-white">{active.score}</div>
                <div className="text-[9px] font-bold text-slate-400">/10</div>
              </div>
            </div>
          </div>

          {/* Mini Website X-Ray Scanner */}
          <div className="relative mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="xray-beam pointer-events-none absolute right-0 left-0 h-0.5 bg-gradient-to-r from-transparent via-indigo-500 to-transparent shadow-[0_0_12px_rgba(99,102,241,0.9)]" />
            <div className="mb-2 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                <ShieldAlert className="h-3.5 w-3.5" /> Live Homepage X-Ray
              </span>
              <span>{active.signals.length} revenue leaks</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {active.signals.map((sig) => (
                <div
                  key={sig.label}
                  className="rounded-lg border border-amber-200/80 bg-amber-50/70 p-2.5 text-left dark:border-amber-500/25 dark:bg-amber-500/10"
                >
                  <div className="text-xs font-bold text-amber-950 dark:text-amber-200">✗ {sig.label}</div>
                  <div className="mt-0.5 text-[11px] text-amber-800/80 dark:text-amber-300/80">{sig.impact}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Channel Switcher + Generated Pitch */}
          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-bold dark:border-zinc-800 dark:bg-zinc-950">
                {[
                  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
                  { id: "email", label: "Email", icon: Mail },
                  { id: "audit", label: "Audit Link", icon: FileCheck2 },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setChannel(id)}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                      channel === id
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-900 dark:text-zinc-400"
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onLaunchSearch?.(active.searchPrompt)}
                className="sales-cta inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold text-white shadow-sm"
              >
                Hunt &ldquo;{active.searchPrompt}&rdquo;
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div
              key={`${active.id}-${channel}`}
              className="animate-tab mt-2.5 whitespace-pre-line rounded-xl border border-indigo-200/80 bg-white p-3.5 text-left text-xs leading-relaxed text-slate-700 shadow-sm dark:border-indigo-500/25 dark:bg-zinc-950 dark:text-zinc-200"
            >
              {channel === "whatsapp"
                ? active.whatsapp
                : channel === "email"
                  ? active.email
                  : `${active.auditHeadline}\n→ Shareable /audit/${active.id} link generated with Print/PDF export & live view counter.`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
