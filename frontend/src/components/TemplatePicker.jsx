import { CalendarDays, Check, Gauge, Palette, Search, ShoppingBag, Sparkles } from "lucide-react";
import { SPECIALTIES } from "../lib/api";

const TEMPLATE_META = {
  "Web Design & Redesign": {
    icon: Palette,
    accent: "from-indigo-500 to-violet-600",
    softBg: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30",
    ring: "border-indigo-500 ring-2 ring-indigo-500/15 dark:border-indigo-400",
  },
  "Online Booking & Appointments": {
    icon: CalendarDays,
    accent: "from-sky-500 to-cyan-600",
    softBg: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
    ring: "border-sky-500 ring-2 ring-sky-500/15 dark:border-sky-400",
  },
  "Online Ordering & E-Commerce": {
    icon: ShoppingBag,
    accent: "from-amber-500 to-orange-500",
    softBg: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
    ring: "border-amber-500 ring-2 ring-amber-500/15 dark:border-amber-400",
  },
  "Local SEO & Speed Optimization": {
    icon: Gauge,
    accent: "from-emerald-500 to-teal-600",
    softBg: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    ring: "border-emerald-500 ring-2 ring-emerald-500/15 dark:border-emerald-400",
  },
};

export default function TemplatePicker({ selected, onSelect, columns = 2 }) {
  const gridCls =
    columns === 4
      ? "grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
      : "grid grid-cols-1 gap-3.5 sm:grid-cols-2";

  return (
    <div className={gridCls}>
      {Object.entries(SPECIALTIES).map(([name, template]) => {
        const active = selected === name;
        const meta = TEMPLATE_META[name] || TEMPLATE_META["Web Design & Redesign"];
        const Icon = meta.icon;
        const keywords = String(template.kw || "")
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean);

        return (
          <button
            key={name}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(name)}
            className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition duration-200 ${
              active
                ? `${meta.ring} bg-indigo-50/30 shadow-md dark:bg-zinc-900`
                : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-zinc-700/80 dark:bg-zinc-900/70 dark:hover:border-zinc-600"
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${meta.accent} text-white shadow-sm transition-transform duration-200 group-hover:scale-105`}
                >
                  <Icon className="h-5 w-5" />
                </span>

                <div className="flex items-center gap-1.5">
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.softBg}`}>
                    {template.shortLabel}
                  </span>
                  {active && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3.5 text-sm font-bold text-slate-900 dark:text-zinc-100">{name}</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                {template.description}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {keywords.map((word) => (
                  <span
                    key={word}
                    className="rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  >
                    {word}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] dark:border-zinc-800">
              <span className="flex min-w-0 items-center gap-1 truncate text-slate-400 dark:text-zinc-500">
                <Search className="h-3 w-3 shrink-0" />
                <span className="truncate">{template.examplePrompt}</span>
              </span>
              <span
                className={`inline-flex shrink-0 items-center gap-1 font-semibold ${
                  active ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400 group-hover:text-slate-700 dark:group-hover:text-zinc-200"
                }`}
              >
                {active ? (
                  <>
                    <Sparkles className="h-3 w-3" /> Selected
                  </>
                ) : (
                  "Use template"
                )}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
