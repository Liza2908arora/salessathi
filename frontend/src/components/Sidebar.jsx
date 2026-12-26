import { useState } from "react";
import {
  Bookmark,
  ChevronDown,
  Clock,
  Command,
  Flame,
  Globe,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  X,
} from "lucide-react";
import BrandLogo from "./BrandLogo";

const PRIMARY_TABS = [
  { route: "dashboard", label: "War-Room", icon: LayoutDashboard },
  { route: "finder", label: "Lead Radar", icon: Search },
  { route: "pipeline", label: "Pipeline", icon: Bookmark, hasCount: true },
  { route: "growth", label: "Growth & Ads", icon: Megaphone, badge: "Add-on" },
];

const NAV_ITEMS = [
  ...PRIMARY_TABS,
  { route: "history", label: "History", icon: Clock },
  { route: "settings", label: "Settings", icon: Settings },
];

function initials(name) {
  const parts = String(name || "SW").trim().split(/\s+/);
  return ((parts[0]?.[0] || "S") + (parts[1]?.[0] || parts[0]?.[1] || "W")).toUpperCase();
}

export default function Sidebar({
  route,
  onNavigate,
  account,
  pipeCount,
  subscription,
  health,
  theme,
  onToggleTheme,
  onOpenPalette,
  onLogout,
  mobileOpen,
  onOpenMobile,
  onCloseMobile,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const used = subscription?.credits_used ?? 0;
  const limit = subscription?.credits_limit ?? 250;
  const remaining = subscription?.credits_remaining ?? Math.max(0, limit - used);
  const usagePct = subscription?.usage_percent ?? 0;
  const planName = subscription?.plan_name || "Starter";

  return (
    <>
      {/* Clean 2-tier Top SaaS Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl transition-colors dark:border-zinc-800/80 dark:bg-[#090d16]/85">
        <div className="top-flow-bar h-[2px] w-full" />
        {/* Tier 1: Brand + Clean Utility Actions */}
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onOpenMobile}
              className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50 lg:hidden dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("dashboard")}
              className="shrink-0 text-left focus:outline-none"
            >
              <BrandLogo size="small" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {health && !health.serper_key && (
              <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 xl:inline-flex dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                Serper key missing
              </span>
            )}

            {onOpenPalette && (
              <button
                type="button"
                onClick={onOpenPalette}
                aria-label="Open quick search palette"
                title="Quick Jump (Ctrl+K)"
                className="hidden items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:border-indigo-300 hover:bg-white hover:text-slate-900 sm:inline-flex dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-400 dark:hover:border-indigo-500/40 dark:hover:text-white"
              >
                <Command className="h-3.5 w-3.5 text-indigo-500" />
                <span className="hidden md:inline">Quick Jump…</span>
                <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-400 shadow-sm ring-1 ring-slate-200/80 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-zinc-700">
                  ⌘K
                </kbd>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate("history")}
              className={`hidden items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition md:inline-flex ${
                route === "history"
                  ? "bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-950"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
              }`}
              title="Search History"
            >
              <Clock className="h-3.5 w-3.5" />
              History
            </button>

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle theme"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/90 text-slate-600 transition hover:bg-slate-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            )}

            {subscription && (
              <button
                type="button"
                onClick={() => onNavigate("growth")}
                title={`${remaining} of ${limit} monthly credits remaining (${planName})`}
                className="hidden items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700 md:inline-flex dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <svg className="h-4 w-4 -rotate-90" viewBox="0 0 20 20" aria-hidden="true">
                  <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-slate-200 dark:text-zinc-700" />
                  <circle
                    cx="10"
                    cy="10"
                    r="7"
                    fill="none"
                    stroke={usagePct >= 85 ? "#f59e0b" : "#6366f1"}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray={44}
                    strokeDashoffset={44 - (Math.max(6, 100 - usagePct) / 100) * 44}
                  />
                </svg>
                <span className="tabular-nums font-bold">{remaining}</span>
                <span className="text-[10px] text-slate-400">credits</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate("finder")}
              className="sales-cta hidden items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-white shadow-sm sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              Hunt Leads
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Account menu"
                className="flex items-center gap-2 rounded-full border border-slate-200/90 bg-white p-0.5 pr-2.5 transition hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-[10px] font-extrabold text-white">
                  {initials(account?.company_name)}
                </span>
                <span className="hidden max-w-[110px] truncate text-xs font-semibold text-slate-700 sm:inline dark:text-zinc-200">
                  {account?.company_name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                  <div className="animate-enter absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="border-b border-slate-100 px-3 py-2 dark:border-zinc-800">
                      <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                        {account?.company_name}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                        {account?.email}
                      </div>
                    </div>

                    {/* Live Plan & Credits Meter inside Account Menu */}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate("growth");
                      }}
                      className="mt-2 w-full rounded-xl border border-slate-100 bg-slate-50/90 p-2.5 text-left transition hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-zinc-800 dark:bg-zinc-950/70 dark:hover:border-indigo-500/40"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1 font-bold text-slate-800 dark:text-zinc-200">
                          <Flame className="h-3 w-3 text-orange-500" />
                          {planName}
                        </span>
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                          {remaining} / {limit} left
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200/80 dark:bg-zinc-800">
                        <div
                          className={`h-full rounded-full transition-all ${
                            usagePct >= 85 ? "bg-amber-500" : "bg-indigo-600"
                          }`}
                          style={{ width: `${Math.max(4, usagePct)}%` }}
                        />
                      </div>
                    </button>

                    <div className="mt-1.5 grid gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onNavigate("growth");
                        }}
                        className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      >
                        <span>Plans &amp; Ads Add-On</span>
                        <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[9px] font-extrabold text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
                          PRO
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onNavigate(account?.onboarding_completed ? "settings" : "onboarding");
                        }}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      >
                        <Settings className="h-3.5 w-3.5 text-slate-400" />
                        {account?.onboarding_completed ? "Workspace Settings" : "Complete Setup"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onNavigate("landing");
                        }}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      >
                        <Globe className="h-3.5 w-3.5 text-slate-400" />
                        View Public Landing Page
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onLogout();
                        }}
                        className="mt-1 flex items-center gap-2 border-t border-slate-100 px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-zinc-800 dark:text-rose-400 dark:hover:bg-rose-500/10"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Tier 2: Crisp Underline Navigation Tabs (Core Revenue Workflow) */}
        <nav
          className="mx-auto hidden h-10 max-w-[1440px] items-center gap-1 border-t border-slate-100 px-4 sm:px-6 lg:flex lg:px-8 dark:border-zinc-800/70"
          aria-label="Primary navigation"
        >
          {PRIMARY_TABS.map(({ route: r, label, icon: Icon, hasCount, badge }) => {
            const active = route === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => onNavigate(r)}
                className={`relative inline-flex h-full items-center gap-1.5 px-3 text-xs font-semibold transition ${
                  active
                    ? "text-slate-950 dark:text-white"
                    : "text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-indigo-600 dark:text-indigo-400" : ""}`} />
                <span>{label}</span>
                {hasCount && (
                  <span className="rounded-full bg-slate-100 px-1.5 py-0.2 text-[10px] font-bold text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                    {pipeCount}
                  </span>
                )}
                {badge && (
                  <span className="rounded-full bg-orange-100 px-1.5 py-0.2 text-[9px] font-extrabold uppercase text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
                    {badge}
                  </span>
                )}
                {active && (
                  <span className="absolute right-2 bottom-0 left-2 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="animate-backdrop fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm" onClick={onCloseMobile} />
          <aside className="animate-enter fixed inset-y-0 left-0 z-50 flex w-72 flex-col justify-between border-r border-slate-200 bg-white p-4 shadow-2xl dark:border-zinc-800 dark:bg-[#0c101b]">
            <div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-zinc-800">
                <BrandLogo size="small" />
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
                  aria-label="Close navigation"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="mt-4 grid gap-1">
                {NAV_ITEMS.map(({ route: r, label, icon: Icon, hasCount, badge }) => {
                  const active = route === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        onNavigate(r);
                        onCloseMobile();
                      }}
                      className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold ${
                        active
                          ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                          : "text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4" />
                        {label}
                      </span>
                      {hasCount && (
                        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700 dark:bg-zinc-700 dark:text-zinc-200">
                          {pipeCount}
                        </span>
                      )}
                      {badge && (
                        <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onLogout();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 dark:border-zinc-700 dark:text-zinc-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </aside>
        </div>
      )}
    </>
  );
}
