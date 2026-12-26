import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Flame,
  Loader2,
  Megaphone,
  MessageSquare,
  RefreshCw,
  Rocket,
  Search,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  AiAutomationHero,
  LeadsAreaChart,
  OutreachGaugeCard,
  PipelineHealthCard,
  SlimBarsActivityCard,
  TopSignalsChart,
} from "../components/DashboardCharts";
import EmptyState from "../components/EmptyState";
import { STATUS_OPTIONS } from "../lib/api";

function useCountUp(target, duration = 420) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const end = Number(target) || 0;
    if (end === 0) {
      setVal(0);
      return;
    }
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(end * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return val;
}

function AnimatedKpi({ label, hint, value, icon: Icon, delay, onClick, suffix = "", iconTone }) {
  const count = useCountUp(value);
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ animationDelay: `${delay}ms` }}
      className="kpi-card animate-enter group flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-950/5 dark:border-slate-800/80 dark:bg-slate-900/90 dark:hover:border-indigo-500/40"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400">
          {label}
          <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
        </div>
        <div className="tabular-nums mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {count}
          {suffix}
        </div>
        {hint && <div className="mt-0.5 truncate text-[11px] font-medium text-slate-400 dark:text-slate-500">{hint}</div>}
      </div>
      <span
        style={{ animationDelay: `${delay * 1.5}ms` }}
        className={`animate-bob flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-105 ${iconTone}`}
      >
        <Icon className="h-5 w-5" />
      </span>
    </button>
  );
}

function formatAgo(iso, nowMs) {
  if (!iso) return "Live";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "Live";
  const secs = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (secs < 5) return "Updated just now";
  if (secs < 60) return `Updated ${secs}s ago`;
  const mins = Math.floor(secs / 60);
  return `Updated ${mins}m ago`;
}

function AgencyGrowthCard({ growth, onOpenGrowth }) {
  const sub = growth?.subscription;
  const ordersCount = growth?.orders?.length ?? 0;

  return (
    <div className="surface-card surface-card-hover flex flex-col justify-between p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Flame className="animate-bob h-3 w-3 text-orange-500" /> Growth Add-On
          </span>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-3.5 items-end gap-0.5" aria-hidden="true">
              {[45, 70, 58, 95].map((h, i) => (
                <span
                  key={i}
                  className="revenue-bar w-0.5 rounded-full bg-emerald-500"
                  style={{ height: `${h}%`, animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
              {sub ? `${sub.credits_remaining} credits left` : "Starter Plan"}
            </span>
          </div>
        </div>

        <h3 className="mt-3.5 text-sm font-bold text-slate-900 dark:text-white">
          Marketing &amp; Paid Ads Launch Pack
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
          Generate live ad angles &amp; follow-up sequences or book a done-for-you campaign pack for your niche.
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {["Strategy Sprint", "Meta & Google Ads", "3-Step Sequence"].map((tag) => (
            <span
              key={tag}
              className="rounded-lg border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-zinc-800">
        <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
          {ordersCount ? `${ordersCount} active order${ordersCount === 1 ? "" : "s"}` : "Free live blueprint preview"}
        </span>
        <button
          type="button"
          onClick={() => onOpenGrowth?.()}
          className="sales-cta inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-sm"
        >
          <Rocket className="h-3.5 w-3.5" />
          Open Studio
        </button>
      </div>
    </div>
  );
}

export default function DashboardPage({
  account,
  dashboard,
  growth,
  audits = [],
  onNavigate,
  onOpenGrowth,
  onOpenPipeline,
  onOpenRun,
  onQuickSearch,
  onStatusChange,
  onToast,
  dateRange = "30d",
  onDateRangeChange,
  liveStatus = "live",
  lastUpdated = null,
  activeJobs = [],
  refreshing = false,
  onRefresh,
}) {
  const [projFilter, setProjFilter] = useState("all");
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);

  const kpis = [
    {
      label: "Searches Run",
      hint: "AI discovery sessions",
      value: dashboard?.runs_count ?? 0,
      icon: Search,
      iconTone: "bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25",
      onClick: () => onNavigate("history"),
    },
    {
      label: "Saved Projects",
      hint: "Qualified prospects",
      value: dashboard?.projects_total ?? 0,
      icon: Bookmark,
      iconTone: "bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/25",
      onClick: () => onOpenPipeline("all"),
    },
    {
      label: "Replied Leads",
      hint: "Warm conversations",
      value: dashboard?.by_status?.replied ?? 0,
      icon: MessageSquare,
      iconTone: "bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-orange-500/25",
      onClick: () => onOpenPipeline("replied"),
    },
    {
      label: "Won Clients",
      hint: "Closed deals",
      value: dashboard?.by_status?.won ?? 0,
      icon: CheckCircle2,
      iconTone: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25",
      onClick: () => onOpenPipeline("won"),
    },
    {
      label: "Win Rate",
      hint: "Saved → Won conversion",
      value: dashboard?.projects_total
        ? Math.round(((dashboard.by_status?.won ?? 0) / dashboard.projects_total) * 100)
        : 0,
      icon: TrendingUp,
      iconTone: "bg-gradient-to-br from-fuchsia-500 to-pink-600 text-white shadow-md shadow-pink-500/25",
      onClick: () => onOpenPipeline("won"),
      suffix: "%",
    },
  ];

  const statuses = dashboard?.by_status || {};
  const repliedCount = statuses.replied ?? 0;
  const newCount = statuses.new ?? 0;
  const contactedCount = statuses.contacted ?? 0;
  let nextMove;
  if (!dashboard?.runs_count) {
    nextMove = {
      icon: Search,
      title: "Run your first AI client hunt",
      description: "Pick a niche and city above to watch Sales War-Room audit homepages and draft custom pitches.",
      action: "Launch AI Finder",
      onAction: () => onNavigate("finder"),
    };
  } else if (!dashboard?.projects_total) {
    nextMove = {
      icon: Bookmark,
      title: "Save top-scoring businesses to your CRM",
      description: "Your searches ran! Save the highest-scoring prospects to track outreach and replies.",
      action: "Open Find Projects",
      onAction: () => onNavigate("finder"),
    };
  } else if (repliedCount > 0) {
    nextMove = {
      icon: MessageSquare,
      title: "Follow up on warm replies right now",
      description: `${repliedCount} lead${repliedCount === 1 ? " has" : "s have"} replied. Book the discovery call while intent is high.`,
      action: "View replies",
      onAction: () => onOpenPipeline("replied"),
    };
  } else if (newCount > 0) {
    nextMove = {
      icon: Sparkles,
      title: "Send your AI-drafted openers",
      description: `${newCount} saved lead${newCount === 1 ? " is" : "s are"} queued in New with personalized messages ready.`,
      action: "Pitch new leads",
      onAction: () => onOpenPipeline("new"),
    };
  } else if (contactedCount > 0) {
    nextMove = {
      icon: Megaphone,
      title: "Follow up or layer in Paid Ads",
      description: `${contactedCount} lead${contactedCount === 1 ? " has" : "s have"} been contacted. Keep momentum with a quick bump or retargeting pack.`,
      action: "View contacted",
      onAction: () => onOpenPipeline("contacted"),
    };
  } else {
    nextMove = {
      icon: Search,
      title: "Keep your agency pipeline full",
      description: "Launch another search to uncover fresh businesses needing your service.",
      action: "Find more leads",
      onAction: () => onNavigate("finder"),
    };
  }

  const runs = dashboard?.recent_runs || [];
  const projects = (dashboard?.recent_projects || []).filter(
    (p) => projFilter === "all" || p.status === projFilter
  );
  const hasDashboardActivity = (dashboard?.runs_count ?? 0) > 0 || (dashboard?.projects_total ?? 0) > 0;
  const NextMoveIcon = nextMove.icon;

  return (
    <div className="animate-enter space-y-5">
      {account && !account.onboarding_completed && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-sky-50 px-5 py-4 shadow-sm dark:border-indigo-500/30 dark:from-indigo-950/60 dark:via-zinc-900 dark:to-sky-950/40">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                Step {Math.min(4, Math.max(1, account.onboarding_step || 1))} of 4
              </span>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Finish your agency workspace onboarding
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-zinc-400">
              Add organization size, target ICP, AI outreach tone, and team seats for higher conversion.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate?.("onboarding")}
            className="sales-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm"
          >
            Continue Setup →
          </button>
        </div>
      )}

      {/* Top Live Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
              liveStatus === "live"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                liveStatus === "live" ? "radar-ping bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {liveStatus === "live" ? "Real-time Live" : liveStatus === "reconnecting" ? "Reconnecting…" : "Connecting…"}
          </span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {formatAgo(lastUpdated, nowMs)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={nextMove.onAction}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
            title={nextMove.description}
          >
            <NextMoveIcon className="h-3.5 w-3.5" />
            Next: {nextMove.action}
            <ArrowRight className="h-3 w-3" />
          </button>
          {onRefresh && (
            <button
              type="button"
              disabled={refreshing}
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              title="Refresh workspace metrics"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          )}
          {hasDashboardActivity && (
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              Date range
              <select
                value={dateRange}
                onChange={(e) => onDateRangeChange?.(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="all">All time</option>
              </select>
            </label>
          )}
        </div>
      </div>

      {/* Live Background Job Progress */}
      {activeJobs.length > 0 && (
        <section className="animate-enter space-y-2 rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-50 via-white to-indigo-50 p-4 shadow-sm dark:border-sky-500/30 dark:from-sky-950/40 dark:via-slate-900 dark:to-indigo-950/40">
          {activeJobs.map((job) => {
            const pct = job.total > 0 ? Math.min(95, Math.round((job.done / job.total) * 100)) : job.stage === "searching" ? 30 : 15;
            return (
              <div key={job.id} className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-600 dark:text-indigo-400" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-900 dark:text-white">
                      <span className="truncate">Live discovery: {job.prompt || job.stage}</span>
                      <span className="shrink-0 text-indigo-600 dark:text-indigo-300">{pct}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200/80 dark:bg-zinc-800">
                      <div
                        className="progress-shimmer h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">{job.message}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("finder")}
                  className="shrink-0 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
                >
                  Open Live View →
                </button>
              </div>
            );
          })}
        </section>
      )}

      {/* Flagship AI Automation Showcase Hero */}
      <AiAutomationHero
        account={account}
        dashboard={dashboard}
        growth={growth}
        onAction={() => onNavigate("finder")}
        onQuickSearch={onQuickSearch}
        onOpenPipeline={onOpenPipeline}
        onOpenGrowth={onOpenGrowth}
      />

      {/* Row 1: Interactive KPI scorecards */}
      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-5">
        {kpis.map((k, idx) => (
          <AnimatedKpi key={k.label} {...k} delay={idx * 50} />
        ))}
      </div>

      {/* Row 2: Conversion Gauges + Done-For-You Ads Card */}
      <div className="grid gap-5 lg:grid-cols-3">
        <OutreachGaugeCard
          byStatus={dashboard?.by_status || {}}
          total={dashboard?.projects_total ?? 0}
          onSelectStage={onOpenPipeline}
        />
        <PipelineHealthCard
          byStatus={dashboard?.by_status || {}}
          total={dashboard?.projects_total ?? 0}
          onSelectStage={onOpenPipeline}
        />
        <AgencyGrowthCard growth={growth} onOpenGrowth={onOpenGrowth} />
      </div>

      {/* Row 3: Interactive Area Chart + Clickable Slim Bars */}
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <LeadsAreaChart series={dashboard?.runs_series || []} onOpenRun={onOpenRun} />
        <SlimBarsActivityCard
          series={dashboard?.runs_series || []}
          runsCount={dashboard?.runs_count ?? 0}
          totalSaved={dashboard?.projects_total ?? 0}
          onOpenRun={onOpenRun}
          onNavigate={onNavigate}
        />
      </div>

      {/* Row 4: Clickable Website Problems + Interactive Recent Lists */}
      <div className="grid gap-5 xl:grid-cols-[1.15fr_1fr_1fr]">
        <TopSignalsChart
          signals={dashboard?.top_signals || []}
          onSelectSignal={(label) => onOpenPipeline("all", label)}
        />

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/90">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Searches</h3>
            <button
              type="button"
              onClick={() => onNavigate("history")}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
            >
              View all →
            </button>
          </div>
          {runs.length ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {runs.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      {r.niche || r.prompt}
                      {r.location ? ` · ${r.location}` : ""}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {r.listed_count} projects · {(r.created_at || "").slice(0, 10)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenRun(r.id)}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Open Results
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No searches yet"
              description="Run your first search to discover businesses ready for your service."
              actionLabel="Find Projects"
              onAction={() => onNavigate("finder")}
            />
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/90">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Latest Saved Projects</h3>
            <div className="flex items-center gap-1">
              {["all", "new", "contacted", "won"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setProjFilter(st)}
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize transition ${
                    projFilter === st
                      ? "bg-indigo-600 text-white"
                      : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
          {projects.length ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {projects.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      {p.name}
                      {p.city ? ` · ${p.city}` : ""}
                    </div>
                    <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                      Score {p.score} · {p.reasons?.[0] || ""}
                    </div>
                  </div>
                  <select
                    value={p.status}
                    onChange={(e) => onStatusChange?.(p.id, e.target.value)}
                    aria-label={`Change stage for ${p.name}`}
                    className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold uppercase text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Bookmark}
              title="No matching saved projects"
              description="Save leads from your search results or switch filter above."
              actionLabel="Find Projects"
              onAction={() => onNavigate("finder")}
            />
          )}
        </div>
      </div>

      {audits.length > 0 && (
        <section className="rounded-2xl border border-indigo-200/80 bg-white p-5 shadow-sm dark:border-indigo-500/25 dark:bg-slate-900/90">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Shared Prospect Audit Links ({audits.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Branded 1-page audit reports sent to prospects — track live report views
              </p>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {audits.slice(0, 6).map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                    {a.name}
                    {a.city ? ` · ${a.city}` : ""}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                      <Eye className="h-3 w-3" /> {a.views} view{a.views === 1 ? "" : "s"}
                    </span>
                    <span>· Score {a.score}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(`${window.location.origin}${a.share_path}`).catch(() => {});
                      onToast?.("Audit link copied!", "ok");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                  <a
                    href={a.share_path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
