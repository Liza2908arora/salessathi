import { Check } from "lucide-react";

export default function WaveArcNode({
  color,
  topArc = true,
  active = false,
  done = false,
  dimmed = false,
  index = 0,
  icon: Icon,
  headerContent,
  footerContent,
  onClick,
  children,
}) {
  const pathD = topArc ? "M 10 48 A 50 50 0 0 1 110 48" : "M 10 42 A 50 50 0 0 0 110 42";
  const fillDelay = `${index * 240}ms`;
  const cycleSec = 8.5;
  const elapsedAtStart = (((0.8 - index * 1.55) % cycleSec) + cycleSec) % cycleSec;
  const trainDelay = `${-elapsedAtStart.toFixed(2)}s`;

  const labelBlock = (
    <div className={`px-1.5 text-center ${topArc ? "mt-2.5" : "mb-2.5"}`}>
      {headerContent}
      {footerContent}
    </div>
  );

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex flex-col items-center justify-center rounded-2xl p-2 transition ${
        active
          ? "bg-slate-50/90 ring-2 ring-indigo-500/40 dark:bg-zinc-800/70 dark:ring-indigo-400/40"
          : "hover:bg-slate-50/70 dark:hover:bg-zinc-800/40"
      }`}
    >
      {!topArc && labelBlock}

      <div className="relative flex h-24 w-32 items-center justify-center">
        <svg viewBox="0 0 120 90" className="absolute inset-0 h-full w-full overflow-visible">
          {/* Base track rail */}
          <path
            d={pathD}
            pathLength="100"
            fill="none"
            stroke={color}
            strokeWidth="12"
            strokeLinecap="butt"
            strokeOpacity={dimmed ? 0.14 : 0.22}
          />
          {/* Staggered track fill sweep on mount */}
          <path
            d={pathD}
            pathLength="100"
            fill="none"
            stroke={color}
            strokeWidth="12"
            strokeLinecap="butt"
            strokeOpacity={dimmed ? 0.28 : 0.92}
            strokeDasharray="100 100"
            style={{ animationDelay: fillDelay }}
            className="wave-arc-fill transition-opacity duration-300 group-hover:opacity-100"
          />
          {/* High-contrast dark carriage outline so train pops on light & bright tracks */}
          <path
            d={pathD}
            pathLength="100"
            fill="none"
            stroke="#0f172a"
            strokeWidth="10"
            strokeLinecap="round"
            strokeOpacity={dimmed ? 0.35 : 0.45}
            strokeDasharray="24 524"
            style={{ animationDelay: trainDelay }}
            className="wave-arc-train pointer-events-none"
          />
          {/* Crisp luminous train body */}
          <path
            d={pathD}
            pathLength="100"
            fill="none"
            stroke="#ffffff"
            strokeWidth="6"
            strokeLinecap="round"
            strokeOpacity={dimmed ? 0.8 : 0.98}
            strokeDasharray="18 530"
            style={{ animationDelay: trainDelay }}
            className="wave-arc-train-body pointer-events-none"
          />
          {/* Bold front locomotive bead */}
          <path
            d={pathD}
            pathLength="100"
            fill="none"
            stroke="#4f46e5"
            strokeWidth="7"
            strokeLinecap="round"
            strokeOpacity={dimmed ? 0.75 : 1}
            strokeDasharray="4 544"
            style={{ animationDelay: trainDelay }}
            className="wave-arc-train-head pointer-events-none"
          />
        </svg>

        {active && (
          <span
            style={{ borderColor: color }}
            className="logo-sonar-ring pointer-events-none absolute h-16 w-16 rounded-full border-2 opacity-50"
          />
        )}

        <span
          style={{
            backgroundColor: dimmed ? undefined : color,
          }}
          className={`relative z-10 flex h-14 w-14 items-center justify-center rounded-full shadow-md transition-transform duration-200 group-hover:scale-105 ${
            dimmed
              ? "border-2 border-slate-200 bg-white text-slate-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-500"
              : "text-white"
          } ${active ? "scale-110 ring-4 ring-white dark:ring-zinc-900" : ""}`}
        >
          {done && !active ? <Check className="h-6 w-6" strokeWidth={2.6} /> : Icon ? <Icon className="h-6 w-6" /> : children}
        </span>
      </div>

      {topArc && labelBlock}
    </button>
  );
}
