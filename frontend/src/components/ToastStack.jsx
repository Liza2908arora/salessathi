import { AlertCircle, CheckCircle2 } from "lucide-react";

export default function ToastStack({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div className="pointer-events-none fixed top-20 right-5 z-50 grid max-w-sm gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`animate-toast pointer-events-auto flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium shadow-xl backdrop-blur-md ${
            t.kind === "err"
              ? "border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-950/90 dark:text-red-300"
              : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/90 dark:text-emerald-300"
          }`}
        >
          {t.kind === "err" ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}
