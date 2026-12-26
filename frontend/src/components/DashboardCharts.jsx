import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  CheckCircle2,
  Clock3,
  MousePointerClick,
  Radar,
  Search,
  Sparkles,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";

export function AiAutomationHero({
  account,
  dashboard,
  growth,
  onAction,
  onQuickSearch,
  onOpenPipeline,
  onOpenGrowth,
}) {
  const [quickQuery, setQuickQuery] = useState("");
  const [activeStage, setActiveStage] = useState(0);
  const [simTone, setSimTone] = useState(account?.outreach_tone || "friendly");

  const savedCount = dashboard?.projects_total ?? 0;
  const wonCount = dashboard?.by_status?.won ?? 0;
  const runsCount = dashboard?.runs_count ?? 0;
  const series = dashboard?.runs_series || [];
  const totalChecked = series.reduce((acc, s) => acc + (s.checked_count || 0), 0);
  const hoursSaved = Math.round((totalChecked * 6) / 60);
  const goal = Math.max(1, Number(account?.monthly_lead_goal) || 25);
  const goalPct = Math.min(100, Math.round((savedCount / goal) * 100));

  const targetNiche =
    (account?.target_industries || "").split(",")[0]?.trim() ||
    account?.specialty ||
    "Dental Clinics";
  const targetCity = account?.default_city || "Mumbai";
  const offer = account?.service_offer || "a conversion-ready website & online booking";
  const actionLabel = account?.action_label || "online booking";

  const toneSamples = {
    friendly: `"Hi team, I was reviewing ${targetNiche} in ${targetCity} and noticed visitors can't find ${actionLabel} on your homepage yet. Happy to share a quick walkthrough on ${offer}?"`,
    consultative: `"While auditing ${targetNiche} in ${targetCity}, we spotted missing ${actionLabel} on mobile—which typically drops inquiry conversion. Adding ${offer} captures those missed leads."`,
    executive: `"We help ${targetNiche} in ${targetCity} capture missed inbound bookings by upgrading to ${offer}. Open to a 10-minute teardown this week?"`,
  };

  const stages = [
    {
      step: "01",
      title: "AI Discovers",
      sub: "Maps + Web search",
      icon: Search,
      accent: "from-sky-400 to-indigo-400",
      badge: `${runsCount} searches`,
      headline: "Natural-language prospecting replaces hours of manual Google Maps digging.",
      detail: `Prompt: "${targetNiche} in ${targetCity}" → AI extracts verified local businesses, phone numbers, emails & websites in seconds.`,
      ctaLabel: "Try Discovery",
      onCta: () => onQuickSearch?.(`${targetNiche} in ${targetCity}`),
    },
    {
      step: "02",
      title: "AI Audits Sites",
      sub: "7+ buying signals",
      icon: Radar,
      accent: "from-amber-400 to-orange-500",
      badge: `${totalChecked} audited`,
      headline: "Every homepage is automatically scored for real revenue & UX gaps.",
      detail: `Checks SSL, mobile viewport, speed, outdated copyright & missing "${actionLabel}" — ranking the hottest agency prospects first.`,
      ctaLabel: "Inspect Finder",
      onCta: () => onAction?.(),
    },
    {
      step: "03",
      title: "AI Writes Pitches",
      sub: "Fact-checked openers",
      icon: Sparkles,
      accent: "from-fuchsia-400 to-pink-500",
      badge: `${simTone} tone`,
      headline: "Hyper-personalized first messages & ad angles grounded in real audit facts.",
      detail: toneSamples[simTone] || toneSamples.friendly,
      ctaLabel: "Preview Ad Strategy",
      onCta: () => onOpenGrowth?.({ niche: targetNiche, location: targetCity }),
    },
    {
      step: "04",
      title: "Agency Closes",
      sub: "CRM + Ads scale",
      icon: Trophy,
      accent: "from-emerald-400 to-teal-400",
      badge: `${wonCount} won`,
      headline: "Track replies in your pipeline and launch Done-For-You ad campaigns to multiply wins.",
      detail: `Sync hot leads to WhatsApp, Email, Slack or CRM webhooks, or order a Campaign Launch Pack to fill your agency calendar.`,
      ctaLabel: "Open Pipeline",
      onCta: () => onOpenPipeline?.("all"),
    },
  ];

  const currentStage = stages[activeStage] || stages[0];
  const StageIcon = currentStage.icon;

  const demoPrompts = [
    `${targetNiche} in ${targetCity}`,
    "Boutique bakeries in Pune",
    "Architecture studios in Bengaluru",
  ];

  function submitQuick(e) {
    e.preventDefault();
    if (quickQuery.trim()) {
      onQuickSearch?.(quickQuery.trim());
    } else {
      onAction?.();
    }
  }

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0e1326] via-[#1f194e] to-[#3f1464] p-6 text-white shadow-2xl shadow-indigo-950/25 sm:p-7">
      <div className="agency-hero-grid pointer-events-none absolute inset-0 opacity-35" />
      <div className="orb-drift pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-pink-500/25 blur-3xl" />
      <div className="orb-drift pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-indigo-500/30 blur-3xl [animation-delay:-4s]" />

      <div className="relative z-10 grid gap-6 xl:grid-cols-[1.12fr_1.18fr] xl:items-stretch">
        {/* Left: Executive Agency Hero + Quick Launcher */}
        <div className="flex flex-col justify-between space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-[11px] font-extrabold text-emerald-200 backdrop-blur-sm">
                <Bot className="h-3.5 w-3.5 text-emerald-300" />
                AI Sales Autopilot · {account?.company_name}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-amber-200">
                <Zap className="h-3 w-3 text-amber-300" />
                {growth?.subscription?.plan_name || "Starter Server"}
              </span>
            </div>

            <h2 className="mt-3.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl sm:leading-[1.15]">
              Turn cold local businesses into{" "}
              <span className="gradient-text-flow bg-gradient-to-r from-amber-300 via-pink-300 to-cyan-300 bg-clip-text text-transparent">
                booked agency retainers
              </span>{" "}
              on autopilot.
            </h2>

            <p className="mt-2.5 max-w-xl text-xs leading-relaxed text-indigo-100/85 sm:text-sm">
              Instead of manual spreadsheets and generic cold emails, Sales War-Room uses AI to discover businesses,
              audit their live websites for missing revenue features, and write pitches you can send in one click.
            </p>
          </div>

          {/* Honest Impact Telemetry Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-3 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-200/80">
                <Radar className="h-3.5 w-3.5 text-amber-300" />
                Sites Audited
              </div>
              <div className="mt-1 text-xl font-extrabold text-white">{totalChecked}</div>
              <div className="text-[10px] text-indigo-200/65">Across {runsCount} AI runs</div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-3 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-200/80">
                <Clock3 className="h-3.5 w-3.5 text-cyan-300" />
                Time Saved
              </div>
              <div className="mt-1 text-xl font-extrabold text-white">
                {totalChecked > 0 ? `${hoursSaved}h` : "6m/lead"}
              </div>
              <div className="text-[10px] text-indigo-200/65">Est. ~6 min audit/site</div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-3 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-200/80">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                Monthly Goal
              </div>
              <div className="mt-1 text-xl font-extrabold text-white">
                {savedCount}/{goal}
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/15">
                <div
                  className="progress-shimmer h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400"
                  style={{ width: `${Math.max(6, goalPct)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Quick Launcher */}
          <div className="space-y-2">
            <form onSubmit={submitQuick} className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-indigo-200/80" />
                <input
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder={`Try "${targetNiche} in ${targetCity}"…`}
                  className="w-full rounded-xl border border-white/20 bg-white/10 py-2.5 pr-3 pl-10 text-xs text-white placeholder-indigo-200/70 backdrop-blur-sm transition focus:border-amber-300/70 focus:bg-white/15 focus:outline-none sm:text-sm"
                />
              </div>
              <button
                type="submit"
                className="hot-cta inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-extrabold text-white shadow-lg sm:text-sm"
              >
                Hunt Leads Now
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-indigo-200/70">Live demo prompts:</span>
              {demoPrompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onQuickSearch?.(p)}
                  className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-100 transition hover:border-amber-300/50 hover:bg-white/20"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Interactive 4-Step AI Automation Engine */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-slate-950/45 p-4 backdrop-blur-md sm:p-5">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="radar-ping flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-100">
                  How AI Automates Your Agency Growth
                </span>
              </div>
              <span className="text-[11px] font-semibold text-indigo-200/75">Click any stage to inspect</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {stages.map((st, idx) => {
                const Icon = st.icon;
                const active = activeStage === idx;
                return (
                  <button
                    key={st.step}
                    type="button"
                    onClick={() => setActiveStage(idx)}
                    className={`group relative flex flex-col justify-between rounded-xl border p-3 text-left transition-all duration-200 ${
                      active
                        ? "border-amber-300/60 bg-white/15 shadow-lg shadow-indigo-950/40 ring-1 ring-amber-300/30"
                        : "border-white/10 bg-white/[0.05] hover:border-white/25 hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${st.accent} text-white shadow-sm transition-transform group-hover:scale-105`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="font-mono text-[10px] font-bold text-indigo-200/70">{st.step}</span>
                    </div>
                    <div className="mt-2.5">
                      <div className="text-xs font-extrabold text-white">{st.title}</div>
                      <div className="text-[10px] text-indigo-200/75">{st.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Stage Inspector */}
          <div className="mt-4 rounded-2xl border border-white/15 bg-gradient-to-br from-white/10 to-white/[0.04] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br ${currentStage.accent} text-white`}
                >
                  <StageIcon className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-extrabold text-white">
                  Stage {currentStage.step}: {currentStage.title}
                </span>
              </div>
              <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                {currentStage.badge}
              </span>
            </div>

            <div className="mt-2.5 text-sm font-bold text-white">{currentStage.headline}</div>
            {activeStage === 2 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-200/75">Try AI tone:</span>
                {["friendly", "consultative", "executive"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSimTone(t)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold capitalize transition ${
                      simTone === t
                        ? "bg-white text-slate-950"
                        : "border border-white/20 bg-white/10 text-indigo-100 hover:bg-white/20"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
            <p className="mt-2 rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2.5 text-xs leading-relaxed text-indigo-100/90">
              {currentStage.detail}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-indigo-200/75">
                {activeStage < 3 ? "Next in flow → " + stages[activeStage + 1].title : "Ready to scale your pipeline"}
              </span>
              <button
                type="button"
                onClick={currentStage.onCta}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-slate-900 shadow-sm transition hover:bg-amber-200"
              >
                {currentStage.ctaLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function WelcomeHeroCard({ account, onAction, onQuickSearch, savedCount = 0 }) {
  const [quickQuery, setQuickQuery] = useState("");
  const goal = Math.max(1, Number(account?.monthly_lead_goal) || 25);
  const goalPct = Math.min(100, Math.round((savedCount / goal) * 100));

  function submitQuick(e) {
    e.preventDefault();
    if (quickQuery.trim()) {
      onQuickSearch?.(quickQuery.trim());
    } else {
      onAction?.();
    }
  }

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#12172b] via-[#2b1f63] to-[#4c1d95] p-6 text-white shadow-xl shadow-indigo-950/20">
      <div className="pointer-events-none absolute -right-12 -bottom-14 h-52 w-52 rounded-full bg-pink-500/30 blur-3xl" />
      <div className="pointer-events-none absolute right-6 top-4 h-28 w-28 rounded-full bg-amber-400/20 blur-2xl" />

      <div className="relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-amber-200 backdrop-blur-sm">
            <Sparkles className="h-3 w-3 text-amber-300" />
            Sales War-Room
          </span>
          <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-200">
            Goal: {savedCount}/{goal} leads ({goalPct}%)
          </span>
        </div>

        <h2 className="mt-3 text-2xl font-extrabold tracking-tight">{account?.company_name}</h2>
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-indigo-100/85">
          {account?.service_offer
            ? `Pitching ${account.service_offer}. Find high-intent prospects below and close more deals.`
            : "Your revenue engine is ready. Enter a niche and city below to uncover hot prospects."}
        </p>

        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-pink-400 to-emerald-400 transition-all duration-500"
            style={{ width: `${Math.max(4, goalPct)}%` }}
          />
        </div>
      </div>

      <form onSubmit={submitQuick} className="relative z-10 mt-5 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-indigo-200/80" />
          <input
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Hunt leads (e.g. dental clinics in Pune)…"
            className="w-full rounded-xl border border-white/20 bg-white/10 py-2.5 pr-3 pl-8 text-xs text-white placeholder-indigo-200/70 backdrop-blur-sm transition focus:border-amber-300/70 focus:bg-white/15 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="hot-cta inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold text-white shadow-md"
        >
          Hunt Leads
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}

export function OutreachGaugeCard({ byStatus = {}, total = 0, onSelectStage }) {
  const [metric, setMetric] = useState("outreach"); // "outreach" | "win"
  const reached = (byStatus.contacted || 0) + (byStatus.replied || 0) + (byStatus.won || 0);
  const won = byStatus.won || 0;

  const numerator = metric === "outreach" ? reached : won;
  const pct = total > 0 ? Math.round((numerator / total) * 100) : 0;
  const radius = 58;
  const halfCirc = Math.PI * radius;
  const dash = (pct / 100) * halfCirc;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 dark:border-slate-800/80 dark:bg-slate-900/90 dark:hover:border-slate-700">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {metric === "outreach" ? "Outreach Rate" : "Win Rate"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {metric === "outreach" ? "Saved leads contacted or won" : "Saved leads converted to clients"}
          </p>
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-800">
          {[
            ["outreach", "Outreach"],
            ["win", "Won"],
          ].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setMetric(k)}
              className={`rounded-md px-2 py-0.5 transition ${
                metric === k
                  ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-300"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div
        onClick={() => onSelectStage?.(metric === "outreach" ? "contacted" : "won")}
        className="group relative mx-auto my-2 flex w-44 cursor-pointer flex-col items-center"
        title="Click to view in Pipeline"
      >
        <svg viewBox="0 0 140 84" className="w-full overflow-visible">
          <defs>
            <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={metric === "outreach" ? "#6366f1" : "#10b981"} />
              <stop offset="100%" stopColor={metric === "outreach" ? "#06b6d4" : "#34d399"} />
            </linearGradient>
          </defs>
          <path
            d="M 12 72 A 58 58 0 0 1 128 72"
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            strokeLinecap="round"
            className="text-slate-100 dark:text-slate-800"
          />
          <path
            d="M 12 72 A 58 58 0 0 1 128 72"
            fill="none"
            stroke="url(#gaugeGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${halfCirc}`}
            className="transition-all duration-700 ease-out"
          />
        </svg>

        <div className="-mt-9 flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-white shadow-md shadow-indigo-500/30 transition group-hover:scale-110">
          <MousePointerClick className="h-4 w-4" />
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/70">
        <span className="text-[11px] font-medium text-slate-400">0%</span>
        <div className="text-center">
          <div className="text-xl font-extrabold text-slate-900 dark:text-white">{pct}%</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {numerator} of {total} leads
          </div>
        </div>
        <span className="text-[11px] font-medium text-slate-400">100%</span>
      </div>
    </div>
  );
}

export function PipelineHealthCard({ byStatus = {}, total = 0, onSelectStage }) {
  const active = (byStatus.new || 0) + (byStatus.contacted || 0) + (byStatus.replied || 0);
  const won = byStatus.won || 0;
  const repliedPlusWon = (byStatus.replied || 0) + won;
  const score = total > 0 ? Math.min(10, Number(((repliedPlusWon / total) * 10).toFixed(1))) : 0;
  const radius = 46;
  const circ = 2 * Math.PI * radius;
  const dash = (score / 10) * circ;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 dark:border-slate-800/80 dark:bg-slate-900/90 dark:hover:border-slate-700">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Pipeline Health</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Click a box to jump to stage</p>
        </div>
        <button
          type="button"
          onClick={() => onSelectStage?.("all")}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          title="Open Pipeline"
        >
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-4">
        <div className="grid flex-1 gap-2.5">
          <button
            type="button"
            onClick={() => onSelectStage?.("new")}
            className="group rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-left transition hover:border-indigo-200 hover:bg-indigo-50/60 dark:border-slate-800 dark:bg-slate-950/70 dark:hover:border-indigo-500/40"
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <span>Active Leads</span>
              <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
            </div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">{active}</div>
          </button>

          <button
            type="button"
            onClick={() => onSelectStage?.("won")}
            className="group rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-left transition hover:border-emerald-200 hover:bg-emerald-50/60 dark:border-slate-800 dark:bg-slate-950/70 dark:hover:border-emerald-500/40"
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <span>Won Clients</span>
              <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
            </div>
            <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">{won}</div>
          </button>
        </div>

        <div
          onClick={() => onSelectStage?.("replied")}
          className="relative h-28 w-28 shrink-0 cursor-pointer transition hover:scale-105"
          title="Click to inspect replied leads"
        >
          <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
            <defs>
              <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
            </defs>
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              className="text-slate-100 dark:text-slate-800"
            />
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke="url(#ringGrad)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circ}`}
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-semibold text-slate-400 uppercase">Score</span>
            <span className="text-xl font-extrabold text-slate-900 dark:text-white">{score.toFixed(1)}</span>
            <span className="text-[10px] text-slate-400">of 10</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function buildSmoothPath(points) {
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function LeadsAreaChart({ series = [], onOpenRun }) {
  const [hovered, setHovered] = useState(null);
  const [range, setRange] = useState("all"); // "5" | "all"
  const [showChecked, setShowChecked] = useState(true);
  const [showListed, setShowListed] = useState(true);

  const sliced = range === "5" ? series.slice(-5) : series;
  const w = 520;
  const h = 180;
  const padX = 24;
  const padY = 18;
  const maxVal = Math.max(10, ...sliced.map((s) => Math.max(s.checked_count || 0, s.listed_count || 0)));

  const toPoints = (key) =>
    sliced.map((item, i) => {
      const x = sliced.length === 1 ? w / 2 : padX + (i / (sliced.length - 1)) * (w - padX * 2);
      const val = item[key] || 0;
      const y = h - padY - (val / maxVal) * (h - padY * 2);
      return { x, y, val, item };
    });

  const checkedPts = toPoints("checked_count");
  const listedPts = toPoints("listed_count");
  const checkedPath = buildSmoothPath(checkedPts);
  const listedPath = buildSmoothPath(listedPts);
  const listedArea =
    listedPts.length > 1
      ? `${listedPath} L ${listedPts[listedPts.length - 1].x} ${h - padY} L ${listedPts[0].x} ${h - padY} Z`
      : "";

  const activePoint = hovered !== null ? listedPts[hovered] : null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/90">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <TrendingUp className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />
            Leads &amp; Checks Overview
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Click any point to reopen that search</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowChecked((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
              showChecked
                ? "border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-500/30 dark:bg-cyan-500/15 dark:text-cyan-300"
                : "border-slate-200 text-slate-400 dark:border-slate-700"
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-cyan-400" /> Checked
          </button>
          <button
            type="button"
            onClick={() => setShowListed((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
              showListed
                ? "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                : "border-slate-200 text-slate-400 dark:border-slate-700"
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-indigo-600" /> Listed
          </button>

          {series.length > 5 && (
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-800">
              {[
                ["5", "Last 5"],
                ["all", "All"],
              ].map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setRange(k)}
                  className={`rounded-md px-2 py-0.5 ${
                    range === k ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-300" : "text-slate-500"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {!sliced.length ? (
        <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400 dark:border-slate-800">
          Run a search to view your area trend chart
        </div>
      ) : (
        <div className="relative">
          {activePoint && (
            <div
              style={{ left: `${Math.min(72, Math.max(6, (activePoint.x / w) * 100 - 14))}%` }}
              className="pointer-events-none absolute top-0 z-20 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/95"
            >
              <div className="font-bold text-slate-900 dark:text-white">{activePoint.item.label}</div>
              <div className="mt-0.5 text-slate-600 dark:text-slate-300">
                Checked <strong>{activePoint.item.checked_count}</strong> · Listed{" "}
                <strong className="text-indigo-600 dark:text-indigo-300">{activePoint.item.listed_count}</strong>
              </div>
              <div className="text-[10px] text-slate-400">{(activePoint.item.created_at || "").slice(0, 10)} · Click to open</div>
            </div>
          )}

          <svg viewBox={`0 0 ${w} ${h}`} className="h-48 w-full overflow-visible">
            <defs>
              <linearGradient id="areaIndigo" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {[0.25, 0.5, 0.75].map((f) => {
              const y = padY + f * (h - padY * 2);
              return (
                <line
                  key={f}
                  x1={padX}
                  x2={w - padX}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  strokeDasharray="4 4"
                  className="text-slate-100 dark:text-slate-800"
                />
              );
            })}

            {activePoint && (
              <line
                x1={activePoint.x}
                x2={activePoint.x}
                y1={padY}
                y2={h - padY}
                stroke="#6366f1"
                strokeWidth="1.5"
                strokeDasharray="3 3"
                opacity="0.55"
              />
            )}

            {showListed && listedArea && <path d={listedArea} fill="url(#areaIndigo)" />}
            {showChecked && checkedPath && (
              <path d={checkedPath} fill="none" stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" />
            )}
            {showListed && listedPath && (
              <path d={listedPath} fill="none" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" />
            )}

            {listedPts.map((pt, i) => (
              <g
                key={pt.item.id}
                className="cursor-pointer"
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onOpenRun?.(pt.item.id)}
              >
                <rect x={pt.x - 20} y={0} width={40} height={h} fill="transparent" />
                {showChecked && (
                  <circle
                    cx={pt.x}
                    cy={checkedPts[i].y}
                    r={hovered === i ? "5" : "3.5"}
                    fill="#22d3ee"
                    className="transition-all"
                  />
                )}
                {showListed && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hovered === i ? "6" : "4"}
                    fill="#6366f1"
                    stroke="#fff"
                    strokeWidth="2"
                    className="transition-all"
                  />
                )}
              </g>
            ))}
          </svg>

          <div className="mt-1 flex justify-between gap-2 px-2">
            {sliced.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onOpenRun?.(s.id)}
                className={`truncate text-[11px] hover:underline ${
                  hovered === i ? "font-semibold text-indigo-600 dark:text-indigo-300" : "text-slate-400"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SlimBarsActivityCard({ series = [], runsCount = 0, totalSaved = 0, onOpenRun, onNavigate }) {
  const [hovered, setHovered] = useState(null);
  const maxVal = Math.max(10, ...series.map((s) => s.listed_count || 0));
  const totalChecked = series.reduce((a, b) => a + (b.checked_count || 0), 0);
  const totalSerper = series.reduce((a, b) => a + (b.serper_requests || 0), 0);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/90">
      <div>
        <div className="mb-4 rounded-xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4 text-white">
          <div className="mb-2 flex items-center justify-between text-xs text-indigo-200/80">
            <span className="flex items-center gap-1.5 font-semibold text-white">
              <BarChart3 className="h-3.5 w-3.5 text-cyan-400" />
              Leads Per Search
            </span>
            <span className="font-semibold text-cyan-300">
              {hovered !== null && series[hovered]
                ? `${series[hovered].label}: ${series[hovered].listed_count} (click to open)`
                : "Click a bar"}
            </span>
          </div>

          {!series.length ? (
            <div className="flex h-32 items-center justify-center text-xs text-indigo-200/60">No runs yet</div>
          ) : (
            <div className="flex h-32 items-end justify-around gap-2 pt-3">
              {series.map((item, idx) => {
                const pct = Math.max(12, Math.round(((item.listed_count || 0) / maxVal) * 100));
                const active = hovered === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setHovered(idx)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => onOpenRun?.(item.id)}
                    className="group flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
                    title={`${item.label}: ${item.listed_count} leads — click to open`}
                  >
                    {active && (
                      <span className="mb-1 text-[10px] font-bold text-cyan-300">{item.listed_count}</span>
                    )}
                    <div
                      style={{ height: `${pct}%`, animationDelay: `${idx * 45}ms` }}
                      className={`animate-bar-y w-2.5 rounded-full transition-all duration-150 ${
                        active ? "w-3 bg-cyan-300 shadow-sm shadow-cyan-400/50" : "bg-white/90 group-hover:bg-cyan-200"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Discovery Volume</h3>
        <p className="text-xs text-emerald-600 dark:text-emerald-400">Interactive metrics across recent runs</p>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {[
          { label: "Searches", val: runsCount, route: "history" },
          { label: "Checked", val: totalChecked, route: "finder" },
          { label: "Saved", val: totalSaved, route: "pipeline" },
          { label: "Credits", val: totalSerper, route: "history" },
        ].map((m) => (
          <button
            key={m.label}
            type="button"
            onClick={() => onNavigate?.(m.route)}
            className="rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-left transition hover:border-indigo-200 hover:bg-indigo-50/60 dark:border-slate-800 dark:bg-slate-950/70 dark:hover:border-indigo-500/40"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{m.label}</div>
            <div className="mt-0.5 text-sm font-extrabold text-slate-900 dark:text-white">{m.val}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function TopSignalsChart({ signals = [], onSelectSignal }) {
  const [hovered, setHovered] = useState(null);
  const max = Math.max(1, ...signals.map((s) => s.count));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/90">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Top Website Problems Found
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click a problem to filter matching saved projects in Pipeline
          </p>
        </div>
      </div>

      {!signals.length ? (
        <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400 dark:border-slate-800">
          Website problem breakdown appears after your first search
        </div>
      ) : (
        <div className="space-y-2.5">
          {signals.map((s, idx) => {
            const pct = Math.round((s.count / max) * 100);
            const active = hovered === idx;
            return (
              <button
                key={s.label}
                type="button"
                onMouseEnter={() => setHovered(idx)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelectSignal?.(s.label)}
                className={`block w-full rounded-xl p-2 text-left transition ${
                  active ? "bg-slate-50 dark:bg-slate-800/60" : ""
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                  <span className="truncate font-medium text-slate-700 dark:text-slate-300" title={s.label}>
                    {s.label}
                  </span>
                  <span className="shrink-0 font-bold text-slate-900 dark:text-white">
                    {s.count} {active ? "→" : ""}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="animate-bar-x h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-400"
                    style={{ width: `${pct}%`, animationDelay: `${idx * 65}ms` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
