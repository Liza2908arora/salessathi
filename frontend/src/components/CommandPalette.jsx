import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Clock,
  CornerDownLeft,
  LayoutDashboard,
  Megaphone,
  Moon,
  Rocket,
  Search,
  Settings,
  Sun,
  X,
} from "lucide-react";

export default function CommandPalette({
  open,
  onClose,
  onNavigate,
  onOpenRun,
  onQuickSearch,
  savedProjects = [],
  recentRuns = [],
  theme,
  onToggleTheme,
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(0);
      return;
    }
    const id = setTimeout(() => inputRef.current?.focus(), 30);
    return () => clearTimeout(id);
  }, [open]);

  const actions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = [
      { id: "nav-dashboard", group: "Navigate", label: "Dashboard", hint: "Metrics & charts", icon: LayoutDashboard, run: () => onNavigate("dashboard") },
      { id: "nav-finder", group: "Navigate", label: "Lead Radar", hint: "Discover new leads", icon: Search, run: () => onNavigate("finder") },
      { id: "nav-pipeline", group: "Navigate", label: "Deal Pipeline", hint: `${savedProjects.length} saved leads`, icon: Bookmark, run: () => onNavigate("pipeline") },
      { id: "nav-growth", group: "Monetize & Scale", label: "Growth & Ads Studio", hint: "Plans, credits & done-for-you campaigns", icon: Megaphone, run: () => onNavigate("growth") },
      { id: "nav-history", group: "Navigate", label: "Mission History", hint: `${recentRuns.length} past runs`, icon: Clock, run: () => onNavigate("history") },
      { id: "nav-onboarding", group: "Workspace", label: "Setup Wizard", hint: "4-stage workspace pipeline", icon: Rocket, run: () => onNavigate("onboarding") },
      { id: "nav-landing", group: "Workspace", label: "Public Landing Page", hint: "Preview marketing landing page", icon: LayoutDashboard, run: () => onNavigate("landing") },
      { id: "nav-settings", group: "Workspace", label: "Organization & Team Settings", hint: "Profile, ICP & seats", icon: Settings, run: () => onNavigate("settings") },
      {
        id: "act-theme",
        group: "Preferences",
        label: theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
        hint: "Toggle color theme",
        icon: theme === "dark" ? Sun : Moon,
        run: () => onToggleTheme?.(),
      },
    ];

    const matchedProjects = savedProjects
      .filter((p) => !q || `${p.name} ${p.city} ${p.status}`.toLowerCase().includes(q))
      .slice(0, 4)
      .map((p) => ({
        id: `proj-${p.id}`,
        group: "Saved Leads",
        label: `${p.name}${p.city ? ` · ${p.city}` : ""}`,
        hint: `Stage: ${p.status} · Score ${p.score}`,
        icon: Bookmark,
        run: () => onNavigate("pipeline"),
      }));

    const matchedRuns = recentRuns
      .filter((r) => !q || `${r.niche} ${r.prompt} ${r.location}`.toLowerCase().includes(q))
      .slice(0, 3)
      .map((r) => ({
        id: `run-${r.id}`,
        group: "Past Searches",
        label: r.niche || r.prompt,
        hint: `${r.listed_count} projects · ${r.location || "Any city"}`,
        icon: Clock,
        run: () => onOpenRun?.(r.id),
      }));

    const quickPrompt =
      q.length >= 3
        ? [
            {
              id: "quick-search",
              group: "Run Discovery",
              label: `Find leads for “${query.trim()}”`,
              hint: "Open directly in Lead Radar",
              icon: Search,
              run: () => onQuickSearch?.(query.trim()),
            },
          ]
        : [];

    const filteredBase = q
      ? base.filter((item) => `${item.label} ${item.hint} ${item.group}`.toLowerCase().includes(q))
      : base;

    return [...quickPrompt, ...filteredBase, ...matchedProjects, ...matchedRuns];
  }, [query, savedProjects, recentRuns, theme, onNavigate, onOpenRun, onQuickSearch, onToggleTheme]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    function onKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onClose(true);
        return;
      }
      if (!open) return;
      if (e.key === "Escape") {
        onClose(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (actions.length ? (prev + 1) % actions.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (actions.length ? (prev - 1 + actions.length) % actions.length : 0));
      } else if (e.key === "Enter" && actions[activeIndex]) {
        e.preventDefault();
        const chosen = actions[activeIndex];
        onClose(false);
        chosen.run();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, actions, activeIndex]);

  if (!open) return null;

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 px-4 pt-[11vh] backdrop-blur-sm"
      onClick={() => onClose(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick command palette"
        onClick={(e) => e.stopPropagation()}
        className="animate-enter w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-2xl shadow-slate-950/20 backdrop-blur-xl dark:border-zinc-700/90 dark:bg-[#0e1424]/95"
      >
        <div className="flex items-center gap-3 border-b border-slate-200/80 px-4 py-3.5 dark:border-zinc-800">
          <Search className="h-4 w-4 shrink-0 text-indigo-500" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page, saved lead, past search, or type a new search…"
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-zinc-100"
          />
          <button
            type="button"
            onClick={() => onClose(false)}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800"
            aria-label="Close quick palette"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {actions.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">No matching commands or leads</div>
          ) : (
            actions.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onClose(false);
                    item.run();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                    isSelected
                      ? "bg-indigo-50/90 ring-1 ring-indigo-500/20 dark:bg-indigo-500/15 dark:ring-indigo-400/30"
                      : "hover:bg-slate-50 dark:hover:bg-zinc-800/70"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                        isSelected
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-slate-900 dark:text-zinc-100">{item.label}</div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                        {item.group} · {item.hint}
                      </div>
                    </div>
                  </div>
                  {isSelected ? (
                    <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-4 py-2 text-[11px] text-slate-400 dark:border-zinc-800 dark:bg-zinc-950/60">
          <span>↑↓ Navigate · ↵ Run · Type a niche + city to hunt leads</span>
          <span className="font-mono">ESC</span>
        </div>
      </div>
    </div>
  );
}
