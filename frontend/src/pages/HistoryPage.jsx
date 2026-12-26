import { Clock } from "lucide-react";
import EmptyState from "../components/EmptyState";

export default function HistoryPage({ runs, onNavigate, onOpenRun }) {
  return (
    <div className="animate-enter rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Search History</h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Reopen any past search instantly without spending Serper credits.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("finder")}
          className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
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
          {runs.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:border-indigo-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/50 dark:hover:border-indigo-500/40 dark:hover:bg-zinc-900"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-slate-900 dark:text-zinc-100">
                  {r.niche || r.prompt}
                  {r.location ? ` · ${r.location}` : ""}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                  Prompt: &ldquo;{r.prompt}&rdquo; · {r.listed_count} projects · {r.serper_requests || 0} Serper requests ·{" "}
                  {(r.created_at || "").slice(0, 10)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenRun(r.id)}
                className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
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
