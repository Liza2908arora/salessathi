import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronDown,
  Eye,
  FileCheck2,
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
} from "lucide-react";
import BrandLogo from "../components/BrandLogo";

const PLANS = [
  {
    name: "Starter Server",
    price: "$29",
    badge: "Solo Sellers",
    desc: "Cover your lead engine costs and run consistent local prospecting.",
    features: [
      "250 monthly lead discovery credits",
      "Google Maps + Web website audits",
      "Fact-checked AI openers & WhatsApp links",
      "Shareable branded 1-page audit reports",
    ],
  },
  {
    name: "Growth Pro",
    price: "$79",
    badge: "Most Popular",
    featured: true,
    desc: "Built for active small agencies closing high-intent local retainers.",
    features: [
      "1,200 monthly lead discovery credits",
      "5 team seats + shared deal pipeline CRM",
      "Gemini AI query planner & custom tone",
      "Slack, Discord & webhook real-time alerts",
    ],
  },
  {
    name: "Agency Scale",
    price: "$199",
    badge: "High Volume",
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
    price: "$299",
    unit: "one-time",
    desc: "Custom ICP positioning, tuned War-Room buying signals, and a 3-step cold outreach script pack.",
  },
  {
    name: "Paid Ads & Campaign Launch Pack",
    price: "$599",
    unit: "one-time",
    desc: "Done-for-you Meta & Google Search ad copy, audience geo-targeting, and landing page conversion audit.",
  },
  {
    name: "Done-For-You Growth Retainer",
    price: "$1,299",
    unit: "/month",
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
  onNavigateLegal,
  onNavigateWorkspace,
  onStartDemoSearch,
}) {
  const [demoPrompt, setDemoPrompt] = useState("dental clinics in Mumbai");
  const [activeFlow, setActiveFlow] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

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
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-[radial-gradient(1000px_500px_at_50%_-120px,rgba(79,70,229,0.10),transparent_70%)] px-4 pt-14 pb-16 sm:px-6 lg:px-8 lg:pt-20 lg:pb-24 dark:border-zinc-800/80 dark:bg-[radial-gradient(1000px_500px_at_50%_-120px,rgba(99,102,241,0.18),transparent_70%)]">
        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-semibold text-slate-700 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            AI Client-Acquisition Platform for Agencies &amp; Freelancers
          </span>

          <h1 className="mt-6 text-4xl font-extrabold tracking-[-0.03em] text-slate-950 sm:text-6xl sm:leading-[1.06] dark:text-white">
            Find local businesses ready to buy.{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-500 bg-clip-text text-transparent">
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

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 dark:text-zinc-400">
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

        {/* Clean Browser Window Product Showcase (Linear / Vercel / Clay style) */}
        <div className="mx-auto mt-12 max-w-6xl overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/10 dark:border-zinc-800 dark:bg-[#0c101b]">
          {/* Mock Window Chrome */}
          <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/90 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/90">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-zinc-700" />
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-1 text-[11px] font-medium text-slate-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-400">
              app.saleswarroom.io/dashboard
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Live
            </span>
          </div>

          {/* Mock Top-Nav Inside Frame */}
          <div className="border-b border-slate-100 px-6 py-3 dark:border-zinc-800/80">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs font-semibold">
                <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-white dark:bg-white dark:text-slate-950">
                  War-Room
                </span>
                <span className="text-slate-500 dark:text-zinc-400">Lead Radar</span>
                <span className="text-slate-500 dark:text-zinc-400">Pipeline (14)</span>
                <span className="text-slate-500 dark:text-zinc-400">Growth &amp; Ads</span>
              </div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                1,140 credits remaining
              </span>
            </div>
          </div>

          {/* Mock Live Prospect Cards */}
          <div className="grid gap-5 p-6 lg:grid-cols-[1.2fr_1fr]">
            <div className="space-y-3">
              {[
                {
                  name: "Bright Smile Dental",
                  city: "Pune",
                  score: 9,
                  signals: ["No online booking found", "Missing mobile viewport"],
                  views: "Audit viewed 3x",
                },
                {
                  name: "Vogue Aesthetics Clinic",
                  city: "Mumbai",
                  score: 8,
                  signals: ["Not HTTPS (Not Secure)", "No contact form"],
                  views: "Audit ready",
                },
              ].map((lead) => (
                <div
                  key={lead.name}
                  className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/60"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {lead.name} <span className="font-medium text-slate-500">· {lead.city}</span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {lead.signals.map((s) => (
                          <span
                            key={s}
                            className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        <Eye className="h-3 w-3" /> {lead.views}
                      </span>
                      <span className="rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
                        Score {lead.score}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/60 p-5 dark:border-indigo-500/25 dark:from-indigo-950/40 dark:via-zinc-900 dark:to-violet-950/20">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Fact-Checked AI Opener
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                    WhatsApp + Email Ready
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-zinc-200">
                  &ldquo;Hi Bright Smile Dental team, I was reviewing dental clinics in Pune and noticed visitors on
                  mobile can&apos;t book an appointment online yet. I put together a 1-page audit showing two quick fixes
                  — happy to share?&rdquo;
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-indigo-100 pt-3 text-xs font-semibold text-indigo-700 dark:border-indigo-500/20 dark:text-indigo-300">
                <span className="inline-flex items-center gap-1.5">
                  <FileCheck2 className="h-4 w-4" /> Branded Audit Link Attached
                </span>
                <span>0.4s generated</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Audience Strip */}
      <section className="border-b border-slate-200/70 bg-slate-50/60 py-6 dark:border-zinc-800/80 dark:bg-zinc-950/50">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-2 px-4 text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-zinc-500">
          <span>Web Design Studios</span>
          <span>Local SEO Agencies</span>
          <span>Performance Marketers</span>
          <span>Automation Consultants</span>
          <span>Solo Freelancers</span>
        </div>
      </section>

      {/* Interactive 4-Step Workflow */}
      <section id="workflow" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            How It Works
          </span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            One unified workflow from cold search to signed client
          </h2>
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

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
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
      <section id="features" className="border-y border-slate-200/70 bg-slate-50/60 py-20 dark:border-zinc-800 dark:bg-zinc-950/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Capabilities
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
              Built to win local clients without enterprise bloat
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-3 dark:border-zinc-800 dark:bg-zinc-900">
              <Share2 className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              <h3 className="mt-4 text-lg font-extrabold text-slate-950 dark:text-white">
                Shareable Branded 1-Page Audit Links
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                Turn any lead into a custom branded prospect report showing exact revenue leaks, Print/PDF export,
                direct WhatsApp/Email reply buttons, and live view-count tracking.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-3 dark:border-zinc-800 dark:bg-zinc-900">
              <ShieldCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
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
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <Icon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="mt-3 text-base font-extrabold text-slate-950 dark:text-white">{title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing & Ads Add-on */}
      <section id="pricing" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Transparent Pricing
          </span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            Predictable server plans. Optional campaign packs.
          </h2>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {PLANS.map((p) => (
            <div
              key={p.name}
              className={`flex flex-col justify-between rounded-3xl border p-6 ${
                p.featured
                  ? "border-indigo-500 bg-white ring-2 ring-indigo-500/15 shadow-xl dark:border-indigo-400 dark:bg-zinc-900"
                  : "border-slate-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-base font-extrabold text-slate-950 dark:text-white">{p.name}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                      p.featured
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
                    }`}
                  >
                    {p.badge}
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-slate-950 dark:text-white">{p.price}</span>
                  <span className="text-xs font-semibold text-slate-500">/ month</span>
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-zinc-400">{p.desc}</p>
                <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 dark:border-zinc-800">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-slate-700 dark:text-zinc-300">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => (account ? onOpenDashboard?.() : onNavigateAuth("register"))}
                className={`mt-6 w-full rounded-xl py-2.5 text-xs font-extrabold transition ${
                  p.featured
                    ? "sales-cta text-white shadow-sm"
                    : "bg-slate-950 text-white hover:bg-indigo-600 dark:bg-zinc-800"
                }`}
              >
                {account ? "Manage in War-Room →" : "Start with " + p.name}
              </button>
            </div>
          ))}
        </div>

        {/* Optional Ads Add-on Module */}
        <div className="mt-8 rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                Optional Marketing &amp; Ads Add-Ons
              </span>
              <h3 className="mt-1 text-xl font-extrabold text-slate-950 dark:text-white">
                Need strategy, ad creatives, or full campaign setup?
              </h3>
            </div>
            <button
              type="button"
              onClick={() => (account ? onOpenDashboard?.() : onNavigateAuth("register"))}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-900 shadow-sm hover:border-indigo-300 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            >
              Preview AI Blueprint Free →
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {ADDONS.map((a) => (
              <div
                key={a.name}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div className="text-sm font-extrabold text-slate-950 dark:text-white">{a.name}</div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">{a.price}</span>
                  <span className="text-xs font-semibold text-slate-500">{a.unit}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">{a.desc}</p>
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
                  <p className="border-t border-slate-100 px-5 py-3.5 text-xs leading-relaxed text-slate-600 dark:border-zinc-800 dark:text-zinc-400">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Full SaaS Footer */}
      <footer className="border-t border-slate-200/80 bg-slate-50 dark:border-zinc-800 dark:bg-[#05070e]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand & CTA */}
            <div className="lg:col-span-5">
              <BrandLogo size="small" />
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                AI client-acquisition War-Room for agencies, web studios, and freelancers. Discover local businesses,
                audit live websites for conversion leaks, send branded 1-page reports, and close deals faster.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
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
                  <button
                    type="button"
                    onClick={() => onNavigateAuth("register")}
                    className="sales-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm"
                  >
                    Start Free
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
                <a
                  href="#pricing"
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-white"
                >
                  View Plans
                </a>
              </div>
            </div>

            {/* Product */}
            <div className="lg:col-span-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                Product
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs font-medium text-slate-600 dark:text-zinc-400">
                <li>
                  <a href="#workflow" className="transition hover:text-indigo-600 dark:hover:text-indigo-400">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="#features" className="transition hover:text-indigo-600 dark:hover:text-indigo-400">
                    Capabilities
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="transition hover:text-indigo-600 dark:hover:text-indigo-400">
                    Pricing &amp; Ads Packs
                  </a>
                </li>
                <li>
                  <a href="#faq" className="transition hover:text-indigo-600 dark:hover:text-indigo-400">
                    FAQ
                  </a>
                </li>
              </ul>
            </div>

            {/* Workspace */}
            <div className="lg:col-span-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                Workspace
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs font-medium text-slate-600 dark:text-zinc-400">
                <li>
                  <button
                    type="button"
                    onClick={() => (account ? onNavigateWorkspace?.("finder") : onNavigateAuth("register"))}
                    className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    Lead Radar
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => (account ? onNavigateWorkspace?.("pipeline") : onNavigateAuth("register"))}
                    className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    Deal Pipeline
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => (account ? onNavigateWorkspace?.("growth") : onNavigateAuth("register"))}
                    className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    Growth &amp; Ads Studio
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => (account ? onOpenDashboard?.() : onNavigateAuth("login"))}
                    className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    {account ? "Dashboard" : "Sign In"}
                  </button>
                </li>
              </ul>
            </div>

            {/* Legal & Support */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                Legal &amp; Support
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs font-medium text-slate-600 dark:text-zinc-400">
                <li>
                  <a
                    href="/terms"
                    onClick={(e) => {
                      if (onNavigateLegal) {
                        e.preventDefault();
                        onNavigateLegal("terms");
                      }
                    }}
                    className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a
                    href="/privacy"
                    onClick={(e) => {
                      if (onNavigateLegal) {
                        e.preventDefault();
                        onNavigateLegal("privacy");
                      }
                    }}
                    className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="/refund"
                    onClick={(e) => {
                      if (onNavigateLegal) {
                        e.preventDefault();
                        onNavigateLegal("refund");
                      }
                    }}
                    className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    Refund &amp; Cancellation
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:support@salessaathi.com"
                    className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    support@salessaathi.com
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row dark:border-zinc-800 dark:text-zinc-400">
            <p>© {new Date().getFullYear()} Sales Saathi · Sales War-Room. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live Website Audits &amp; Pipeline
              </span>
              <span className="hidden text-slate-300 sm:inline dark:text-zinc-700">|</span>
              <span>Built for Agencies &amp; Freelancers</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
