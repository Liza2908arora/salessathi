import { Clock } from "lucide-react";
import EmptyState from "../components/EmptyState";

export default function HistoryPage({ runs, onNavigate, onOpenRun }) {
  return (
    <div className="surface-card animate-enter p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-zinc-800/80">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-950 dark:text-white">Mission History</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
            Reopen any past search instantly without spending Serper credits.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("finder")}
          className="sales-cta rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm"
        >
          + New Search
        </button>
      </div>

      {!runs.length ? (
        <EmptyState
          icon={Clock}
          title="No searches recorded yet"
          description="Run your first client discovery search to build your history."
          actionLabel="Find Projects"
          onAction={() => onNavigate("finder")}
        />
      ) : (
        <div className="grid gap-3.5 lg:grid-cols-2">
          {runs.map((r, idx) => (
            <div
              key={r.id}
              style={{ animationDelay: `${Math.min(idx, 8) * 35}ms` }}
              className="animate-enter surface-card-hover flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:bg-zinc-900"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold text-slate-900 dark:text-zinc-100">
                  {r.niche || r.prompt}
                  {r.location ? ` · ${r.location}` : ""}
                </div>
                <div className="tabular-nums mt-1 text-xs text-slate-500 dark:text-zinc-400">
                  Prompt: &ldquo;{r.prompt}&rdquo; · {r.listed_count} projects · {r.serper_requests || 0} Serper requests ·{" "}
                  {(r.created_at || "").slice(0, 10)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenRun(r.id)}
                className="shrink-0 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-sm transition hover:border-indigo-300 hover:text-indigo-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                Open Results
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
