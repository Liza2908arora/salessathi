import { ArrowRight, CheckCircle2, Eye, Globe, Mail, Megaphone, MessageCircle, Radar, Sparkles, Target, TrendingUp } from "lucide-react";

const MARKETING_CHANNELS = [
  { name: "Meta Ads", metric: "Geo-Targeted Hooks", color: "bg-sky-500", icon: Megaphone, delay: "0s" },
  { name: "Google Search", metric: "High-Intent Local", color: "bg-indigo-500", icon: Globe, delay: "-0.7s" },
  { name: "WhatsApp", metric: "1-Tap Direct Pitch", color: "bg-emerald-500", icon: MessageCircle, delay: "-1.4s" },
  { name: "Cold Email", metric: "Signal-Grounded", color: "bg-pink-500", icon: Mail, delay: "-2.1s" },
];

const SALES_OUTCOMES = [
  { title: "Branded Audit Viewed", sub: "Prospect opens 1-page teardown", badge: "3x Views", icon: Eye, tone: "text-indigo-600 bg-indigo-50 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30" },
  { title: "Discovery Call Booked", sub: "AI opener sparks warm reply", badge: "+42% Reply", icon: Target, tone: "text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30" },
  { title: "Client Retainer Won", sub: "Closed inside Deal Pipeline", badge: "Revenue ↑", icon: CheckCircle2, tone: "text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30" },
];

export default function MarketingSalesEngine({ onStart }) {
  return (
    <section className="relative overflow-hidden border-b border-slate-200/70 bg-white py-16 dark:border-zinc-800/80 dark:bg-[#070a12]">
      <div className="orb-drift pointer-events-none absolute top-10 left-[6%] h-64 w-64 rounded-full bg-indigo-400/10 blur-3xl dark:bg-indigo-500/15" />
      <div className="orb-drift pointer-events-none absolute right-[8%] bottom-6 h-64 w-64 rounded-full bg-pink-400/10 blur-3xl [animation-delay:-4s] dark:bg-pink-500/12" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Megaphone className="animate-bob h-3.5 w-3.5" />
              Marketing + Sales Flywheel
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
              Watch marketing reach turn into closed sales deals
            </h2>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="sales-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm"
          >
            Launch Your Flywheel
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-10 grid items-center gap-6 rounded-3xl border border-slate-200/90 bg-slate-50/70 p-5 shadow-xl shadow-indigo-950/5 sm:p-8 lg:grid-cols-[1fr_auto_1fr] dark:border-zinc-800 dark:bg-[#0b101d]">
          {/* Left: Animated Marketing Acquisition Channels */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                01 · Marketing Acquisition
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                <span className="radar-ping h-1.5 w-1.5 rounded-full bg-indigo-500" />
                Campaigns Live
              </span>
            </div>

            {MARKETING_CHANNELS.map((ch) => {
              const Icon = ch.icon;
              return (
                <div
                  key={ch.name}
                  className="relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`animate-bob flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${ch.color}`}
                      style={{ animationDelay: ch.delay }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">{ch.name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400">{ch.metric}</div>
                    </div>
                  </div>

                  {/* Animated Signal Track Flowing Right */}
                  <div className="relative hidden h-1 w-20 overflow-hidden rounded-full bg-slate-100 sm:block dark:bg-zinc-800">
                    <span
                      className="funnel-packet absolute -top-0.5 h-2 w-4 rounded-full bg-gradient-to-r from-indigo-500 to-pink-500"
                      style={{ animationDelay: ch.delay }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Center: Orbiting AI Engine Hub */}
          <div className="flex flex-col items-center justify-center py-4 lg:px-4">
            <div className="relative flex h-36 w-36 items-center justify-center">
              <span className="logo-sonar-ring pointer-events-none absolute inset-0 rounded-full border-2 border-indigo-400/50" />
              <span className="logo-sonar-ring logo-sonar-ring-delay pointer-events-none absolute inset-0 rounded-full border-2 border-pink-400/40" />

              <div className="logo-orbit pointer-events-none absolute inset-1">
                <span className="absolute -top-1 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-500 to-pink-500 shadow-[0_0_10px_rgba(99,102,241,0.9)]" />
                <span className="absolute -bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
              </div>

              <div className="relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full border border-indigo-200 bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-center text-white shadow-2xl shadow-indigo-600/30 dark:border-indigo-400/40">
                <Radar className="h-6 w-6" />
                <span className="mt-1 text-[10px] font-extrabold uppercase tracking-wider">AI Engine</span>
              </div>
            </div>

            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-white px-3 py-1 text-[11px] font-bold text-indigo-700 shadow-sm dark:border-indigo-500/30 dark:bg-zinc-900 dark:text-indigo-300">
              <Sparkles className="h-3 w-3" />
              Audits + Ad Copy Synced
            </div>
          </div>

          {/* Right: Animated Sales Closing Outcomes & Revenue Bars */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                02 · Sales Conversion
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="h-3 w-3" />
                Deals Closing
              </span>
            </div>

            {SALES_OUTCOMES.map((out, idx) => {
              const Icon = out.icon;
              return (
                <div
                  key={out.title}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`animate-bob flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${out.tone}`}
                      style={{ animationDelay: `${idx * -0.8}s` }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">{out.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400">{out.sub}</div>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${out.tone}`}>
                    {out.badge}
                  </span>
                </div>
              );
            })}

            {/* Live Rising Revenue Bar Strip */}
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/80 via-white to-indigo-50/80 px-4 py-3 dark:border-emerald-500/25 dark:from-emerald-950/30 dark:via-zinc-900 dark:to-indigo-950/30">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Pipeline Velocity
                </div>
                <div className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                  Outreach → Calls → Retainers
                </div>
              </div>
              <div className="flex h-8 items-end gap-1" aria-hidden="true">
                {[35, 50, 44, 72, 66, 88, 78, 100].map((h, i) => (
                  <span
                    key={i}
                    className="revenue-bar w-1.5 rounded-t bg-gradient-to-t from-indigo-600 to-emerald-400"
                    style={{ height: `${h}%`, animationDelay: `${i * 0.14}s` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
