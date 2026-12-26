import { useState } from "react";
import { X } from "lucide-react";
import Pip from "./Pip";

const TIPS = {
  login: "Welcome back! Your saved searches and client pipeline are right where you left them.",
  register: "Let’s get your account ready. You can set up your lead profile after signup.",
  onboarding: "Choose a service focus to personalize your search defaults, or skip and explore first.",
  finder: "Describe the kind of businesses you want to work with. I’ll help surface good prospects.",
  dashboard: "Your client-finding workspace at a glance. Start a new search whenever you’re ready.",
  pipeline: "Keep promising prospects here and move them through your follow-up stages.",
  growth: "Manage your server credits or book a done-for-you ad & marketing campaign pack!",
  history: "Your past searches are saved here, so you can revisit results any time.",
  settings: "Update your profile defaults here. You can still customize each client search.",
};

export default function SignalCompanion({ route }) {
  const [open, setOpen] = useState(false);

  return (
    <aside className="signal-companion fixed bottom-4 right-4 z-[60]">
      {open && (
        <div
          id="signal-companion-tip"
          className="animate-enter mb-2 w-64 rounded-2xl border border-violet-100 bg-white p-3.5 shadow-xl shadow-violet-950/15 dark:border-zinc-700 dark:bg-zinc-900"
          role="status"
        >
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white">Pip, your sidekick</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
              aria-label="Close mascot tip"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-zinc-300">
            {TIPS[route] || TIPS.dashboard}
          </p>
        </div>
      )}
      <button
        type="button"
        aria-label={open ? "Close Signal helper" : "Open Signal helper"}
        aria-expanded={open}
        aria-controls="signal-companion-tip"
        onClick={() => setOpen((value) => !value)}
        className="signal-companion-button ml-auto flex h-28 w-28 items-center justify-center rounded-2xl border-0 bg-transparent p-0 shadow-none transition duration-300 hover:-translate-y-1 hover:scale-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30 sm:h-32 sm:w-32"
      >
        <Pip pose={route === "register" ? "hello" : "guide"} className="w-full" />
      </button>
    </aside>
  );
}
