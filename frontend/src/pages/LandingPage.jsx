import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronDown,
  Clock,
  Crown,
  Eye,
  FileCheck2,
  Flame,
  Globe,
  Megaphone,
  MessageCircle,
  Moon,
  Radar,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  Zap,
} from "lucide-react";
import BackgroundMotionCanvas from "../components/BackgroundMotionCanvas";
import BrandLogo from "../components/BrandLogo";
import MarketingSalesEngine from "../components/MarketingSalesEngine";
import SignalRadarShowcase from "../components/SignalRadarShowcase";

const PLANS = [
  {
    id: "starter",
    name: "Starter Server",
    priceMonthly: 29,
    credits: 250,
    seats: "2 seats",
    badge: "Solo Sellers",
    icon: Zap,
    desc: "Cover your lead engine costs and run consistent local prospecting.",
    features: [
      "250 monthly lead discovery credits",
      "Google Maps + Web website audits",
      "Fact-checked AI openers & WhatsApp links",
      "Shareable branded 1-page audit reports",
    ],
  },
  {
    id: "growth",
    name: "Growth Pro",
    priceMonthly: 79,
    credits: 1200,
    seats: "5 seats",
    badge: "Most Popular",
    featured: true,
    icon: Flame,
    desc: "Built for active small agencies closing high-intent local retainers.",
    features: [
      "1,200 monthly lead discovery credits",
      "5 team seats + shared deal pipeline CRM",
      "Gemini AI query planner & custom tone",
      "Slack, Discord & webhook real-time alerts",
    ],
  },
  {
    id: "agency",
    name: "Agency Scale",
    priceMonthly: 199,
    credits: 5000,
    seats: "20 seats",
    badge: "High Volume",
    icon: Crown,
    desc: "Multi-city agency outbound with full reporting and team seats.",
    features: [
      "5,000 monthly lead discovery credits",
      "20 team seats across SDRs & closers",
      "Priority website checking & CSV/HTML export",
      "Preferential pricing on Ads Launch Packs",
    ],
  },
];

const ADDONS = [
  {
    name: "Growth Strategy Blueprint",
    priceUsd: 299,
    unit: "one-time",
    turnaround: "3–5 business days",
    badge: "Positioning & Scripts",
    desc: "Custom ICP positioning, tuned War-Room buying signals, and a 3-step cold outreach script pack.",
  },
  {
    name: "Paid Ads & Campaign Launch Pack",
    priceUsd: 599,
    unit: "one-time",
    turnaround: "5–7 business days",
    badge: "Most Booked",
    featured: true,
    desc: "Done-for-you Meta & Google Search ad copy, audience geo-targeting, and landing page conversion audit.",
  },
  {
    name: "Done-For-You Growth Retainer",
    priceUsd: 1299,
    unit: "/month",
    turnaround: "Weekly optimization",
    badge: "Full Hands-Free",
    desc: "Our team launches, tests, and optimizes your weekly ad campaigns and outbound funnel hands-free.",
  },
];

const FAQS = [
  {
    q: "How is Sales War-Room different from Google Maps scrapers like Outscraper?",
    a: "Scrapers hand you a raw spreadsheet of phone numbers. Sales War-Room uses AI to visit each business's homepage, detect missing conversion signals (no online booking, broken mobile view, no SSL, slow load), rank the hottest prospects, write a fact-checked pitch, and generate a branded 1-page audit link you can send immediately.",
  },
  {
    q: "Do I need separate tools like Clay, Apollo, and My Web Audit?",
    a: "No. Sales War-Room combines local discovery, website conversion auditing, AI pitch writing, shareable prospect audit links, and deal pipeline tracking inside one unified workspace.",
  },
  {
    q: "How does the Marketing & Ads Add-On work?",
    a: "Every workspace includes the self-serve lead engine. Whenever you want extra firepower to close clients faster—or want ads built for your agency—you can preview a live AI campaign blueprint and book a fixed-scope Strategy or Paid Ads Launch Pack inside Growth & Ads.",
  },
];

export default function LandingPage({
  account = null,
  theme = "light",
  onToggleTheme,
  onNavigateAuth,
  onOpenDashboard,
  onStartDemoSearch,
}) {
  const [demoPrompt, setDemoPrompt] = useState("dental clinics in Mumbai");
  const [activeFlow, setActiveFlow] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const [billing, setBilling] = useState("monthly");
  const [currency, setCurrency] = useState("USD"); // "USD" | "INR"
  const [planVolume, setPlanVolume] = useState(1200);
  const [showCompare, setShowCompare] = useState(false);
  const [roiLeads, setRoiLeads] = useState(250);
  const [roiRetainer, setRoiRetainer] = useState(800);

  const recommendedPlanId = planVolume <= 250 ? "starter" : planVolume <= 1200 ? "growth" : "agency";
  const formatPrice = (usd) =>
    currency === "INR" ? `₹${(usd * 85).toLocaleString("en-IN")}` : `$${usd.toLocaleString()}`;

  const roiHoursSaved = Math.round((roiLeads * 6) / 60);
  const roiDeals = Math.max(1, Math.round(roiLeads * 0.02));
  const roiRevenue = roiDeals * roiRetainer;

  const flowSteps = [
    {
      step: "01",
      title: "Describe your ideal client in one sentence",
      sub: "Google Maps + Web Discovery",
      detail:
        'Type "dental clinics in Pune" or "architects in Mumbai". Sales War-Room plans search queries, extracts verified contacts, and filters duplicates automatically.',
      previewTitle: "Query Planner Output",
      previewBody: 'Niche: Dental Clinics · City: Pune · Queries: ["dental clinics in Pune"]',
    },
    {
      step: "02",
      title: "AI audits every live website politely",
      sub: "7+ Conversion Signals",
      detail:
        "Inspects each business homepage for missing online booking, broken mobile viewport, missing HTTPS, slow speed, and outdated copyright years.",
      previewTitle: "Signals Detected on Bright Smile Dental",
      previewBody: "Hot Score 9/10 · No online booking found · Missing mobile viewport",
    },
    {
      step: "03",
      title: "Send a branded audit link & tailored opener",
      sub: "Zero Hallucinations",
      detail:
        "Generates a custom 1-page prospect audit link with live view tracking plus a fact-checked WhatsApp & Email message ready in one click.",
      previewTitle: "Shareable Audit Link Ready",
      previewBody: "/audit/bright-smile · Viewed 3 times · Print/PDF + WhatsApp CTA",
    },
    {
      step: "04",
      title: "Scale faster with Done-For-You Ads Packs",
      sub: "Optional Growth Add-On",
      detail:
        "Combine outbound pipeline wins with custom Meta & Google Search ad creatives, geo-targeting blueprints, and 3-step follow-up sequences.",
      previewTitle: "Campaign Launch Pack",
      previewBody: "3 Channel Ad Hooks · Local Geo-Fence · 3-Day Follow-Up Cadence",
    },
  ];

  function handleHeroSubmit(e) {
    e.preventDefault();
    onStartDemoSearch?.(demoPrompt.trim());
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-[#070a12] dark:text-zinc-100">
      {/* Clean Top Navigation (No Sidebar) */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-[#070a12]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <BrandLogo size="small" />

          <nav className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50/80 p-1 text-xs font-semibold text-slate-600 md:flex dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300">
            {[
              ["#workflow", "Workflow"],
              ["#features", "Capabilities"],
              ["#pricing", "Pricing & Ads"],
              ["#faq", "FAQ"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="rounded-full px-3.5 py-1.5 transition hover:bg-white hover:text-slate-950 hover:shadow-sm dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {account ? (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="sales-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm"
              >
                Open War-Room
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigateAuth("login")}
                  className="rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateAuth("register")}
                  className="sales-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm"
                >
                  Start free
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Editorial SaaS Hero + Full-Width Product Preview Window */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-[radial-gradient(1000px_500px_at_50%_-120px,rgba(79,70,229,0.12),transparent_70%)] px-4 pt-14 pb-16 sm:px-6 lg:px-8 lg:pt-20 lg:pb-24 dark:border-zinc-800/80 dark:bg-[radial-gradient(1000px_500px_at_50%_-120px,rgba(99,102,241,0.20),transparent_70%)]">
        {/* Moving Background Layer: Panning Grid + Aurora Wave + Light Beams + Signal Constellation */}
        <div className="landing-moving-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_88%)]" />
        <div className="landing-aurora pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-500/20 via-violet-500/15 to-pink-500/20 blur-3xl dark:from-indigo-500/25 dark:via-violet-500/20 dark:to-pink-500/20" />
        <div className="landing-beam pointer-events-none absolute top-16 left-0 h-24 w-[420px] rounded-full bg-gradient-to-r from-transparent via-indigo-400/25 to-transparent blur-2xl dark:via-indigo-400/20" />
        <div className="landing-beam pointer-events-none absolute top-56 left-0 h-20 w-[360px] rounded-full bg-gradient-to-r from-transparent via-pink-400/20 to-transparent blur-2xl [animation-delay:-4.5s]" />
        <div className="orb-drift pointer-events-none absolute -top-16 left-[10%] h-64 w-64 rounded-full bg-indigo-400/20 blur-3xl dark:bg-indigo-500/20" />
        <div className="orb-drift pointer-events-none absolute top-28 right-[8%] h-72 w-72 rounded-full bg-pink-400/20 blur-3xl [animation-delay:-4s] dark:bg-pink-500/15" />
        <BackgroundMotionCanvas theme={theme} />

        <div className="animate-enter relative z-10 mx-auto max-w-4xl text-center">
          <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.03em] text-slate-950 sm:text-6xl sm:leading-[1.06] dark:text-white">
            Find local businesses ready to buy.{" "}
            <span className="gradient-text-flow bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-500 bg-clip-text text-transparent">
              Close them in one War-Room.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-zinc-400">
            Discover local businesses via Google Maps &amp; Web, audit their websites for missing revenue features, send
            branded 1-page audit links, and scale with done-for-you ad campaigns.
          </p>

          <form
            onSubmit={handleHeroSubmit}
            className="mx-auto mt-8 flex max-w-xl flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/5 sm:flex-row dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={demoPrompt}
                onChange={(e) => setDemoPrompt(e.target.value)}
                placeholder="Try: dental clinics in Mumbai..."
                className="w-full bg-transparent py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="sales-cta inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm"
            >
              Hunt Leads Free
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="text-[11px] font-semibold text-slate-400">Try:</span>
            {[
              "dental clinics in Mumbai",
              "architects in Pune",
              "bakeries in Indore",
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setDemoPrompt(chip)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                  demoPrompt.toLowerCase() === chip.toLowerCase()
                    ? "border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300"
                    : "border-slate-200 bg-white/80 text-slate-600 hover:border-indigo-200 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
                }`}
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> 1-sentence AI search
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> Live website gap scoring
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> Shareable client audit links
            </span>
          </div>
        </div>

        <SignalRadarShowcase onLaunchSearch={(p) => onStartDemoSearch?.(p)} />
      </section>

      {/* Continuous Moving Live Signal Marquee Ticker */}
      <section className="marquee-group overflow-hidden border-b border-slate-200/70 bg-slate-50/80 py-4 dark:border-zinc-800/80 dark:bg-zinc-950/60">
        <div className="animate-marquee items-center gap-4">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center gap-4 pr-4" aria-hidden={dup === 1}>
              {[
                { name: "Bright Smile Dental · Pune", tag: "Score 9/10 · Missing Online Booking", tone: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300" },
                { name: "Meta + Google Ad Pack · Mumbai", tag: "3 Ad Hooks Live · +42% Reply Lift", tone: "bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-300" },
                { name: "Urban Bakehouse · Indore", tag: "Score 9/10 · No Online Ordering", tone: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300" },
                { name: "Vogue Aesthetics · Delhi", tag: "Audit Viewed 4x · Retainer Won $", tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" },
                { name: "Vertex Architects · Bengaluru", tag: "WhatsApp Pitch + Geo-Fenced Ads", tone: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300" },
              ].map((item) => (
                <div
                  key={`${dup}-${item.name}`}
                  className="inline-flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-white px-3.5 py-1.5 text-xs shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <span className="radar-ping h-2 w-2 rounded-full bg-indigo-500" />
                  <span className="font-bold text-slate-900 dark:text-white">{item.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${item.tone}`}>
                    {item.tag}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* Interactive 4-Step Workflow */}
      <section id="workflow" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              How It Works
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
              One unified workflow from cold search to signed client
            </h2>
          </div>

          {/* Animated Sales Deal-Flow Track */}
          <div className="relative flex w-full max-w-md items-center justify-between rounded-2xl border border-slate-200/90 bg-slate-50/90 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/80">
            <div className="pointer-events-none absolute right-8 left-8 top-1/2 h-0.5 -translate-y-1/2 bg-gradient-to-r from-indigo-200 via-violet-300 to-emerald-300 dark:from-indigo-500/30 dark:via-violet-500/30 dark:to-emerald-500/40">
              <span className="funnel-packet absolute -top-[5px] h-3 w-3.5 rounded-full bg-gradient-to-r from-indigo-500 via-pink-500 to-emerald-400 shadow-[0_0_12px_rgba(99,102,241,0.9)]" />
              <span className="funnel-packet absolute -top-[5px] h-3 w-3.5 rounded-full bg-gradient-to-r from-indigo-500 via-pink-500 to-emerald-400 shadow-[0_0_12px_rgba(236,72,153,0.8)] [animation-delay:-1.8s]" />
            </div>
            {[
              { label: "Discover", tone: "border-indigo-300 bg-white text-indigo-700 dark:border-indigo-500/40 dark:bg-zinc-950 dark:text-indigo-300" },
              { label: "Audit", tone: "border-amber-300 bg-white text-amber-700 dark:border-amber-500/40 dark:bg-zinc-950 dark:text-amber-300" },
              { label: "Pitch", tone: "border-pink-300 bg-white text-pink-700 dark:border-pink-500/40 dark:bg-zinc-950 dark:text-pink-300" },
              { label: "Deal Won", tone: "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-300" },
            ].map((node) => (
              <span
                key={node.label}
                className={`relative z-10 rounded-full border px-2.5 py-1 text-[10px] font-extrabold shadow-sm ${node.tone}`}
              >
                {node.label}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:items-center">
          <div className="space-y-3">
            {flowSteps.map((s, idx) => {
              const active = activeFlow === idx;
              return (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setActiveFlow(idx)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-indigo-500 bg-indigo-50/40 shadow-sm dark:border-indigo-400 dark:bg-indigo-500/10"
                      : "border-slate-200 bg-white hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-900/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                        {s.step}
                      </span>
                      <span className="text-sm font-extrabold text-slate-900 dark:text-white">{s.title}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">{s.sub}</span>
                  </div>
                  {active && (
                    <p className="mt-2 pl-7 text-xs leading-relaxed text-slate-600 dark:text-zinc-300">{s.detail}</p>
                  )}
                </button>
              );
            })}
          </div>

          <div key={activeFlow} className="animate-tab rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-indigo-600 shadow-sm dark:bg-zinc-800 dark:text-indigo-300">
              Stage {flowSteps[activeFlow].step} Preview
            </span>
            <h3 className="mt-4 text-xl font-extrabold text-slate-950 dark:text-white">
              {flowSteps[activeFlow].previewTitle}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
              {flowSteps[activeFlow].detail}
            </p>
            <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 font-mono text-xs text-slate-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200">
              {flowSteps[activeFlow].previewBody}
            </div>
            <button
              type="button"
              onClick={() => (account ? onOpenDashboard?.() : onNavigateAuth("register"))}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-indigo-600 dark:bg-white dark:text-slate-950"
            >
              {account ? "Open Live Workspace" : "Try this in your workspace"}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Bento Capabilities */}
      <section id="features" className="relative overflow-hidden border-y border-slate-200/70 bg-slate-50/60 py-20 dark:border-zinc-800 dark:bg-zinc-950/60">
        <div className="landing-moving-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_85%)]" />
        <div className="orb-drift pointer-events-none absolute -top-20 right-[12%] h-64 w-64 rounded-full bg-indigo-400/15 blur-3xl dark:bg-indigo-500/15" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Capabilities
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
              Built to win local clients without enterprise bloat
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-6">
            <div className="spotlight-card rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-0.5 md:col-span-3 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="animate-bob inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <Share2 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-slate-950 dark:text-white">
                Shareable Branded 1-Page Audit Links
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                Turn any lead into a custom branded prospect report showing exact revenue leaks, Print/PDF export,
                direct WhatsApp/Email reply buttons, and live view-count tracking.
              </p>
            </div>

            <div className="spotlight-card rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-0.5 md:col-span-3 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="animate-bob [animation-delay:-1.4s] inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-slate-950 dark:text-white">
                Zero-Hallucination AI Openers
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                Every pitch is strictly grounded in verified signals found on the prospect&apos;s actual homepage—never
                inventing fake numbers or generic flattery.
              </p>
            </div>

            {[
              {
                icon: Radar,
                title: "7+ Website Signals",
                desc: "Detects no website, non-HTTPS, missing mobile layout, slow load, outdated footer, and missing booking/cart flows.",
              },
              {
                icon: MessageCircle,
                title: "WhatsApp, Email & Slack",
                desc: "Launch outreach in 1 click or push live lead digests straight to Slack, Discord, or CRM webhooks.",
              },
              {
                icon: Megaphone,
                title: "Done-For-You Ads Add-On",
                desc: "Generate instant ad angles or book fixed-scope Strategy & Paid Ads Campaign Packs for your agency.",
              },
            ].map(({ icon: Icon, title, desc }, idx) => (
              <div
                key={title}
                onMouseMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
                  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
                }}
                className="spotlight-card rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md md:col-span-2 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-indigo-500/40"
              >
                <div
                  className="animate-bob inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
                  style={{ animationDelay: `${idx * -0.9}s` }}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h3 className="mt-3 text-base font-extrabold text-slate-950 dark:text-white">{title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Marketing + Sales Flywheel Animation Section */}
      <MarketingSalesEngine onStart={() => (account ? onOpenDashboard?.() : onNavigateAuth("register"))} />

      {/* Interactive Agency ROI & Time-Saved Simulator */}
      <section className="border-b border-slate-200/70 bg-gradient-to-b from-white to-slate-50/70 py-16 dark:border-zinc-800/80 dark:from-[#070a12] dark:to-[#0a0f1d]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 rounded-3xl border border-indigo-200/70 bg-white p-6 shadow-xl shadow-indigo-950/5 sm:p-9 lg:grid-cols-[1.1fr_1fr] lg:items-center dark:border-indigo-500/25 dark:bg-[#0c111e]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                <TrendingUp className="h-3.5 w-3.5" /> Interactive Pipeline ROI Simulator
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                See how fast War-Room pays for itself
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                Slide your monthly outreach volume and average client retainer to estimate manual hours saved and pipeline potential.
              </p>

              <div className="mt-6 space-y-5">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700 dark:text-zinc-300">Prospects audited &amp; pitched / month</span>
                    <span className="tabular-nums text-indigo-600 dark:text-indigo-400">{roiLeads} leads</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={1000}
                    step={25}
                    value={roiLeads}
                    onChange={(e) => setRoiLeads(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700 dark:text-zinc-300">Average client deal / retainer value</span>
                    <span className="tabular-nums text-indigo-600 dark:text-indigo-400">${roiRetainer.toLocaleString()}</span>
                  </div>
                  <input
                    type="range"
                    min={300}
                    max={3000}
                    step={100}
                    value={roiRetainer}
                    onChange={(e) => setRoiRetainer(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer accent-indigo-600"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Manual Time Saved</div>
                <div className="tabular-nums mt-1.5 text-3xl font-extrabold text-slate-950 dark:text-white">
                  {roiHoursSaved} hrs
                </div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">vs. manual Maps + site checks</div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Est. Deals (2% Close)</div>
                <div className="tabular-nums mt-1.5 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  +{roiDeals} clients
                </div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">from targeted warm pitches</div>
              </div>

              <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-5 text-white shadow-lg shadow-indigo-600/20 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-100">
                    Projected Monthly Pipeline Added
                  </span>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold">
                    {Math.round(roiRevenue / 79)}x Growth Pro ROI
                  </span>
                </div>
                <div className="tabular-nums mt-2 text-4xl font-extrabold tracking-tight">
                  ${roiRevenue.toLocaleString()}<span className="text-base font-semibold text-indigo-100">/mo</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing & Ads Add-on */}
      <section id="pricing" className="relative overflow-hidden mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="orb-drift pointer-events-none absolute top-12 left-[6%] h-64 w-64 rounded-full bg-indigo-400/10 blur-3xl dark:bg-indigo-500/15" />
        <div className="orb-drift pointer-events-none absolute right-[8%] bottom-24 h-64 w-64 rounded-full bg-pink-400/10 blur-3xl [animation-delay:-4s] dark:bg-pink-500/12" />

        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            Transparent Pricing
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            Predictable server plans. Optional campaign packs.
          </h2>
          <p className="mt-2.5 text-sm text-slate-600 dark:text-zinc-400">
            Start with the credit volume you need today, or pair your workspace with done-for-you ad packs.
          </p>

          {/* Controls Bar: Billing Cycle + Currency Switcher + Volume Matcher */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 p-1 text-xs font-bold dark:border-zinc-800 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setBilling("monthly")}
                className={`rounded-full px-4 py-1.5 transition ${
                  billing === "monthly"
                    ? "bg-white text-slate-950 shadow-sm dark:bg-zinc-800 dark:text-white"
                    : "text-slate-500 hover:text-slate-900 dark:text-zinc-400"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBilling("annual")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 transition ${
                  billing === "annual"
                    ? "bg-white text-slate-950 shadow-sm dark:bg-zinc-800 dark:text-white"
                    : "text-slate-500 hover:text-slate-900 dark:text-zinc-400"
                }`}
              >
                Annual
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  Save 20%
                </span>
              </button>
            </div>

            <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 p-1 text-xs font-bold dark:border-zinc-800 dark:bg-zinc-900">
              {[
                { id: "USD", label: "$ USD" },
                { id: "INR", label: "₹ INR" },
              ].map((cur) => (
                <button
                  key={cur.id}
                  type="button"
                  onClick={() => setCurrency(cur.id)}
                  className={`rounded-full px-3.5 py-1.5 transition ${
                    currency === cur.id
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-500 hover:text-slate-900 dark:text-zinc-400"
                  }`}
                >
                  {cur.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Monthly Volume Recommender */}
          <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-200/90 bg-slate-50/80 px-4 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/80">
            <span className="font-semibold text-slate-500 dark:text-zinc-400">Your monthly volume:</span>
            {[
              { vol: 250, label: "Up to 250 leads" },
              { vol: 1200, label: "Up to 1,200 leads" },
              { vol: 5000, label: "5,000+ leads" },
            ].map((opt) => (
              <button
                key={opt.vol}
                type="button"
                onClick={() => setPlanVolume(opt.vol)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  planVolume === opt.vol
                    ? "bg-slate-950 text-white shadow-sm dark:bg-white dark:text-slate-950"
                    : "text-slate-600 hover:bg-white hover:text-slate-950 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Modern 3-Tier Ticket Plan Cards */}
        <div className="relative z-10 mt-10 grid gap-6 lg:grid-cols-3">
          {PLANS.map((p) => {
            const PlanIcon = p.icon;
            const isPopular = Boolean(p.featured);
            const isRecommended = p.id === recommendedPlanId;
            const monthlyPrice = billing === "annual" ? Math.round(p.priceMonthly * 0.8) : p.priceMonthly;
            const perLeadUsd = (monthlyPrice / p.credits).toFixed(2);

            return (
              <div
                key={p.id}
                onMouseMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
                  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
                }}
                className={`spotlight-card group relative flex flex-col justify-between overflow-hidden rounded-[28px] border transition-all duration-300 hover:-translate-y-1.5 ${
                  isPopular
                    ? "border-indigo-500/80 bg-gradient-to-br from-[#0e1329] via-[#1c184c] to-[#34135a] text-white shadow-2xl shadow-indigo-950/25 ring-2 ring-indigo-500/30"
                    : isRecommended
                      ? "border-indigo-500 bg-white shadow-xl ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-zinc-900"
                      : "border-slate-200/90 bg-white shadow-sm hover:border-indigo-300 hover:shadow-xl dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-indigo-500/40"
                }`}
              >
                <div
                  className={`h-1.5 w-full ${
                    isPopular
                      ? "top-flow-bar"
                      : p.id === "agency"
                        ? "bg-gradient-to-r from-violet-500 to-amber-400"
                        : "bg-gradient-to-r from-sky-400 to-indigo-500"
                  }`}
                />

                <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`animate-bob flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${
                            isPopular
                              ? "bg-white/15 text-amber-300 backdrop-blur-sm"
                              : p.id === "agency"
                                ? "bg-violet-600 text-white shadow-sm"
                                : "bg-indigo-600 text-white shadow-sm"
                          }`}
                        >
                          <PlanIcon className="h-4.5 w-4.5" />
                        </span>
                        <div>
                          <div className={`text-base font-extrabold ${isPopular ? "text-white" : "text-slate-950 dark:text-white"}`}>
                            {p.name}
                          </div>
                          <div className={`text-[11px] font-semibold ${isPopular ? "text-indigo-200/80" : "text-slate-500 dark:text-zinc-400"}`}>
                            {p.credits.toLocaleString()} credits · {p.seats}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
                          isRecommended
                            ? "bg-gradient-to-r from-amber-400 to-pink-500 text-slate-950 shadow-sm"
                            : isPopular
                              ? "bg-white/15 text-white"
                              : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        {isRecommended ? "Best Match" : p.badge}
                      </span>
                    </div>

                    <div className="mt-6 flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className={`tabular-nums text-4xl font-extrabold tracking-tight ${isPopular ? "text-white" : "text-slate-950 dark:text-white"}`}>
                          {formatPrice(monthlyPrice)}
                        </span>
                        <span className={`text-xs font-semibold ${isPopular ? "text-indigo-200/75" : "text-slate-500"}`}>
                          / month
                        </span>
                      </div>
                      <span
                        className={`tabular-nums rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                          isPopular
                            ? "bg-white/10 text-emerald-300"
                            : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                        }`}
                      >
                        ~${perLeadUsd}/lead
                      </span>
                    </div>

                    {billing === "annual" && (
                      <div className={`mt-1 text-[11px] font-semibold ${isPopular ? "text-emerald-300" : "text-emerald-600 dark:text-emerald-400"}`}>
                        Billed annually · save {formatPrice((p.priceMonthly - monthlyPrice) * 12)}/yr
                      </div>
                    )}

                    <p className={`mt-3 text-xs leading-relaxed ${isPopular ? "text-indigo-100/85" : "text-slate-600 dark:text-zinc-400"}`}>
                      {p.desc}
                    </p>

                    <ul className={`mt-5 space-y-2.5 border-t pt-5 ${isPopular ? "border-white/15" : "border-slate-100 dark:border-zinc-800"}`}>
                      {p.features.map((f) => (
                        <li
                          key={f}
                          className={`flex items-start gap-2.5 text-xs ${isPopular ? "text-indigo-50" : "text-slate-700 dark:text-zinc-300"}`}
                        >
                          <span
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                              isPopular
                                ? "bg-emerald-400/20 text-emerald-300"
                                : "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
                            }`}
                          >
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                          </span>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => (account ? onOpenDashboard?.() : onNavigateAuth("register"))}
                    className={`mt-7 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-extrabold transition ${
                      isPopular
                        ? "bg-white text-slate-950 shadow-lg hover:-translate-y-0.5 hover:bg-indigo-50"
                        : "sales-cta text-white shadow-sm"
                    }`}
                  >
                    {account ? "Manage in War-Room" : "Start with " + p.name}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Expandable Compare Matrix */}
        <div className="relative z-10 mt-6 text-center">
          <button
            type="button"
            onClick={() => setShowCompare((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 shadow-sm transition hover:border-indigo-300 hover:text-indigo-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          >
            <span>{showCompare ? "Hide Plan Comparison" : "Compare All Plan Features"}</span>
            <ChevronDown className={`h-3.5 w-3.5 transition ${showCompare ? "rotate-180" : ""}`} />
          </button>

          {showCompare && (
            <div className="animate-tab mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white text-left shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <table className="w-full min-w-[560px] text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:border-zinc-800 dark:bg-zinc-950">
                  <tr>
                    <th className="px-5 py-3">Feature</th>
                    <th className="px-5 py-3">Starter</th>
                    <th className="px-5 py-3 text-indigo-600 dark:text-indigo-400">Growth Pro</th>
                    <th className="px-5 py-3">Agency Scale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {[
                    ["Monthly Discovery Credits", "250", "1,200", "5,000"],
                    ["Team Seats", "2 seats", "5 seats", "20 seats"],
                    ["Branded 1-Page Audit Links", "Included", "Included", "Included"],
                    ["Gemini AI Query & Tone Planner", "Standard", "Custom Tone", "Priority + Custom"],
                    ["Slack / Discord / CRM Webhooks", "—", "Real-time", "Real-time"],
                  ].map(([feat, s, g, a]) => (
                    <tr key={feat} className="text-slate-700 dark:text-zinc-300">
                      <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">{feat}</td>
                      <td className="tabular-nums px-5 py-3">{s}</td>
                      <td className="tabular-nums px-5 py-3 font-bold text-indigo-600 dark:text-indigo-400">{g}</td>
                      <td className="tabular-nums px-5 py-3">{a}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Upgraded Marketing & Ads Add-On Module */}
        <div className="relative z-10 mt-10 overflow-hidden rounded-3xl border border-slate-200/90 bg-slate-50/90 p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-[#0b101d]">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
                <Megaphone className="animate-bob h-3 w-3" />
                Optional Marketing &amp; Ads Add-Ons
              </span>
              <h3 className="mt-2 text-xl font-extrabold text-slate-950 sm:text-2xl dark:text-white">
                Need strategy, ad creatives, or full campaign setup?
              </h3>
            </div>
            <button
              type="button"
              onClick={() => (account ? onOpenDashboard?.() : onNavigateAuth("register"))}
              className="sales-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold text-white shadow-sm"
            >
              Preview AI Blueprint Free
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {ADDONS.map((a) => (
              <div
                key={a.name}
                onMouseMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
                  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
                }}
                className={`spotlight-card flex flex-col justify-between rounded-2xl border p-5 transition duration-200 hover:-translate-y-1 ${
                  a.featured
                    ? "border-indigo-400 bg-white shadow-lg ring-1 ring-indigo-500/20 dark:border-indigo-500/60 dark:bg-zinc-900"
                    : "border-slate-200 bg-white shadow-sm hover:border-indigo-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {a.badge}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                      <Clock className="h-3 w-3" /> {a.turnaround}
                    </span>
                  </div>
                  <div className="mt-3 text-sm font-extrabold text-slate-950 dark:text-white">{a.name}</div>
                  <div className="mt-1.5 flex items-baseline gap-1">
                    <span className="tabular-nums text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                      {formatPrice(a.priceUsd)}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">{a.unit}</span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">{a.desc}</p>
                </div>

                <button
                  type="button"
                  onClick={() => (account ? onOpenDashboard?.() : onNavigateAuth("register"))}
                  className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-800 transition hover:border-indigo-400 hover:bg-indigo-50/70 hover:text-indigo-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  Book or Preview Pack
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 pb-20 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-extrabold text-slate-950 dark:text-white">
          Frequently Asked Questions
        </h2>
        <div className="mt-6 space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 dark:text-white"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 transition ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <p className="animate-tab border-t border-slate-100 px-5 py-3.5 text-xs leading-relaxed text-slate-600 dark:border-zinc-800 dark:text-zinc-400">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Modernized Animated SaaS Footer */}
      <footer className="relative overflow-hidden border-t border-slate-200/80 bg-gradient-to-b from-slate-50 via-white to-slate-50 dark:border-zinc-800/80 dark:from-[#070a12] dark:via-[#090e1c] dark:to-[#05070e]">
        <div className="top-flow-bar relative z-10 h-0.5 w-full" />
        <div className="landing-moving-grid pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_bottom,black_25%,transparent_82%)]" />
        <div className="orb-drift pointer-events-none absolute -bottom-24 left-[8%] h-64 w-64 rounded-full bg-indigo-400/15 blur-3xl dark:bg-indigo-500/15" />
        <div className="orb-drift pointer-events-none absolute -bottom-20 right-[10%] h-64 w-64 rounded-full bg-violet-400/15 blur-3xl [animation-delay:-4s] dark:bg-violet-500/12" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 pt-12 pb-10 sm:px-6 lg:px-8">
          {/* Sleek Footer Top CTA Strip */}
          <div className="mb-12 flex flex-col items-start justify-between gap-5 rounded-3xl border border-indigo-200/70 bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-xl shadow-indigo-950/15 sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-50 backdrop-blur-sm">
                <span className="radar-ping h-2 w-2 rounded-full bg-emerald-300" />
                Live Prospecting &amp; Audits
              </div>
              <h2 className="mt-3 text-xl font-extrabold tracking-tight sm:text-2xl">
                Ready to fill your pipeline with high-intent local clients?
              </h2>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-3">
              {account ? (
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:-translate-y-0.5 hover:bg-indigo-50"
                >
                  Open War-Room
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigateAuth("register")}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:-translate-y-0.5 hover:bg-indigo-50"
                >
                  Start Hunting Free
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              <a
                href="#pricing"
                className="rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                Compare Plans
              </a>
            </div>
          </div>

          {/* Footer Columns */}
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <BrandLogo size="small" />
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                Discover local businesses, audit live websites for conversion leaks, share branded 1-page prospect
                reports, and manage your deal pipeline in one unified workspace.
              </p>
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                Product
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs font-medium text-slate-600 dark:text-zinc-400">
                {[
                  ["#workflow", "How It Works"],
                  ["#features", "Capabilities"],
                  ["#pricing", "Pricing & Ads Packs"],
                  ["#faq", "FAQ"],
                ].map(([href, label]) => (
                  <li key={href}>
                    <a
                      href={href}
                      className="group inline-flex items-center gap-1 transition hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      <span>{label}</span>
                      <ArrowRight className="h-3 w-3 opacity-0 transition-all group-hover:translate-x-1 group-hover:opacity-100" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                Workspace
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs font-medium text-slate-600 dark:text-zinc-400">
                {[
                  { label: "Lead Radar", action: () => (account ? onOpenDashboard?.() : onNavigateAuth("register")) },
                  { label: "Deal Pipeline", action: () => (account ? onOpenDashboard?.() : onNavigateAuth("register")) },
                  { label: "Growth & Ads", action: () => (account ? onOpenDashboard?.() : onNavigateAuth("register")) },
                  { label: account ? "Open War-Room" : "Sign In", action: () => (account ? onOpenDashboard?.() : onNavigateAuth("login")) },
                ].map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={item.action}
                      className="group inline-flex items-center gap-1 transition hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="h-3 w-3 opacity-0 transition-all group-hover:translate-x-1 group-hover:opacity-100" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Animated Live Marketing & Sales Pulse Card */}
            <div className="lg:col-span-4">
              <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-sm backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900/90">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    <Megaphone className="animate-bob h-3.5 w-3.5 text-pink-500" />
                    Marketing &amp; Sales Pulse
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <span className="radar-ping h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Closing Flow
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {[
                    { label: "Meta Ads", dot: "bg-sky-500" },
                    { label: "Google Search", dot: "bg-indigo-500" },
                    { label: "WhatsApp", dot: "bg-emerald-500" },
                  ].map((ch) => (
                    <span
                      key={ch.label}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${ch.dot}`} />
                      {ch.label}
                    </span>
                  ))}
                </div>

                <div className="mt-3 flex h-10 items-end gap-1.5 px-0.5" aria-hidden="true">
                  {[36, 52, 46, 68, 60, 82, 74, 94, 86, 100].map((h, i) => (
                    <span
                      key={i}
                      className="revenue-bar flex-1 rounded-t-md bg-gradient-to-t from-indigo-600 via-pink-500 to-emerald-400"
                      style={{ height: `${h}%`, animationDelay: `${i * 0.14}s` }}
                    />
                  ))}
                </div>

                <div className="relative mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[10px] font-bold text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
                  <span>Ad Click</span>
                  <span className="relative mx-2 h-0.5 flex-1 bg-slate-200 dark:bg-zinc-800">
                    <span className="funnel-packet absolute -top-1 h-2.5 w-2.5 rounded-full bg-pink-500 shadow-[0_0_8px_rgba(236,72,153,0.9)]" />
                  </span>
                  <span>Site Audit</span>
                  <span className="relative mx-2 h-0.5 flex-1 bg-slate-200 dark:bg-zinc-800">
                    <span className="funnel-packet absolute -top-1 h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.9)] [animation-delay:-1.2s]" />
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400">Deal Won $</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row dark:border-zinc-800 dark:text-zinc-400">
            <p>© {new Date().getFullYear()} Sales Saathi · Sales War-Room. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="radar-ping h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live Website Audits &amp; AI Outreach
              </span>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              >
                Back to top ↑
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
