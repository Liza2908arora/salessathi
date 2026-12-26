import { AlertCircle, CheckCircle2 } from "lucide-react";

export default function ToastStack({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div className="pointer-events-none fixed top-16 right-4 z-50 grid max-w-sm gap-2 sm:right-5">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`animate-toast pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold shadow-xl backdrop-blur-xl ${
            t.kind === "err"
              ? "border-rose-200/90 bg-white/95 text-rose-700 ring-1 ring-rose-500/10 dark:border-rose-500/30 dark:bg-[#1a0d14]/95 dark:text-rose-300"
              : "border-emerald-200/90 bg-white/95 text-emerald-800 ring-1 ring-emerald-500/10 dark:border-emerald-500/30 dark:bg-[#0b1915]/95 dark:text-emerald-300"
          }`}
        >
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
              t.kind === "err"
                ? "bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400"
                : "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
            }`}
          >
            {t.kind === "err" ? <AlertCircle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          </span>
          <span className="leading-snug">{t.text}</span>
        </div>
      ))}
    </div>
  );
}
