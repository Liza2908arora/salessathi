import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookmarkPlus,
  ChevronDown,
  Download,
  ExternalLink,
  Flame,
  Globe,
  Loader2,
  Mail,
  Megaphone,
  MessageCircle,
  Phone,
  Search,
  Share2,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import CallScriptCard from "../components/CallScriptCard";
import EmptyState from "../components/EmptyState";
import LeadCard from "../components/LeadCard";
import LogoLoader from "../components/LogoLoader";
import PhoneShareModal from "../components/PhoneShareModal";
import Pip from "../components/Pip";
import { api, apiUrl, SPECIALTIES } from "../lib/api";

const EXAMPLES = [
  { label: "Film studios in Mumbai", prompt: "film studios in Mumbai", service: "a modern portfolio website", kw: "showreel, portfolio, contact, book" },
  { label: "Dental clinics in Indore", prompt: "dental clinics in Indore", service: "a website with online booking", kw: "book, appointment" },
  { label: "Bakeries in Pune", prompt: "bakeries in Pune", service: "online ordering", kw: "order online, add to cart, menu" },
];

export default function FinderPage({
  account,
  health,
  subscription,
  savedProjects,
  audits = [],
  activeJob,
  onJobLoaded,
  onOpenGrowth,
  onSaveProject,
  onBulkSaveProjects,
  onShareAudit,
  onToast,
}) {
  const [prompt, setPrompt] = useState(activeJob?.prompt || "");
  const [service, setService] = useState(account?.service_offer || "");
  const [actionKeywords, setActionKeywords] = useState(account?.action_keywords || "");
  const [actionLabel, setActionLabel] = useState(account?.action_label || "");
  const [location, setLocation] = useState(account?.default_city || "");
  const [mode, setMode] = useState("");
  const [limit, setLimit] = useState(20);
  const [top, setTop] = useState(10);
  const [country, setCountry] = useState(account?.country || "in");
  const [useLlm, setUseLlm] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);

  const [planning, setPlanning] = useState(false);
  const [plan, setPlan] = useState(activeJob?.plan || null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ pct: 0, stage: "", message: "" });
  const [errMsg, setErrMsg] = useState("");
  const [siteFilter, setSiteFilter] = useState("all");
  const [sortBy, setSortBy] = useState("rank");
  const [textFilter, setTextFilter] = useState("");
  const [inspectLead, setInspectLead] = useState(null);
  const [savingAll, setSavingAll] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const timerRef = useRef(null);
  const resultsRef = useRef(null);

  useEffect(() => {
    if (activeJob) {
      if (activeJob.prompt) setPrompt(activeJob.prompt);
      if (activeJob.plan) setPlan(activeJob.plan);
    }
  }, [activeJob]);

  useEffect(() => () => clearInterval(timerRef.current), []);

  function loadProfileDefaults() {
    if (!account) return;
    setService(account.service_offer || "");
    setActionKeywords(account.action_keywords || "");
    setActionLabel(account.action_label || "");
    setLocation(account.default_city || "");
    setCountry(account.country || "in");
    onToast("Loaded your profile defaults", "ok");
  }

  function buildPayload() {
    return {
      prompt,
      service,
      action_keywords: actionKeywords,
      action_label: actionLabel,
      location,
      mode,
      limit: Number(limit),
      top: Number(top),
      country,
      no_llm: health?.llm ? !useLlm : true,
    };
  }

  async function handlePreviewPlan() {
    setErrMsg("");
    setPlanning(true);
    try {
      const p = await api("/api/plan", "POST", buildPayload());
      setPlan(p);
    } catch (err) {
      setErrMsg(err.message);
    } finally {
      setPlanning(false);
    }
  }

  async function handleRun(e) {
    e.preventDefault();
    setErrMsg("");
    setPlan(null);
    onJobLoaded(null);
    setRunning(true);
    setProgress({ pct: 5, stage: "Starting…", message: "" });

    try {
      const { id } = await api("/api/run", "POST", buildPayload());
      clearInterval(timerRef.current);
      timerRef.current = setInterval(async () => {
        try {
          const job = await api(`/api/jobs/${id}`);
          if (job.plan) setPlan(job.plan);
          const pct = Math.round(
            job.stage === "checking" && job.total
              ? 20 + (68 * job.done) / job.total
              : job.stage === "drafting" && job.total
                ? 88 + (8 * job.done) / job.total
                : { planning: 8, searching: 15, drafting: 90, exporting: 97 }[job.stage] || 5
          );
          const stageLabel =
            {
              planning: "Planning",
              searching: "Searching",
              checking: "Checking websites",
              drafting: "Drafting AI pitches",
              exporting: "Finishing",
            }[job.stage] || "Working…";
          setProgress({ pct, stage: stageLabel, message: job.message || "" });

          if (job.stage === "done") {
            clearInterval(timerRef.current);
            setRunning(false);
            onJobLoaded(job);
            onToast(`Found ${(job.leads || []).length} client projects`, "ok");
            setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
          } else if (job.stage === "error") {
            clearInterval(timerRef.current);
            setRunning(false);
            setErrMsg(job.message || "Search failed");
          }
        } catch {
          clearInterval(timerRef.current);
          setRunning(false);
          setErrMsg("Lost connection to the server. Is leadsignal-web still running?");
        }
      }, 500);
    } catch (err) {
      setRunning(false);
      setErrMsg(err.message);
    }
  }

  const leads = activeJob?.leads || [];
  const withSiteCount = useMemo(() => leads.filter((l) => !!l.website).length, [leads]);
  const noSiteCount = leads.length - withSiteCount;
  const hotCount = useMemo(() => leads.filter((l) => Number(l.score) >= 7).length, [leads]);

  const topSignals = useMemo(() => {
    const counts = new Map();
    leads.forEach((l) => {
      (l.reasons || []).forEach((r) => counts.set(r, (counts.get(r) || 0) + 1));
    });
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, count]) => ({ label, count }));
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = textFilter.trim().toLowerCase();
    const rows = leads.filter((l) => {
      if (siteFilter === "site" && !l.website) return false;
      if (siteFilter === "nosite" && l.website) return false;
      if (siteFilter === "hot" && Number(l.score) < 7) return false;
      if (!q) return true;
      return [l.name, l.city, l.website, ...(l.reasons || [])].some((v) =>
        String(v || "").toLowerCase().includes(q)
      );
    });
    return [...rows].sort((a, b) => {
      if (sortBy === "score-desc") return Number(b.score) - Number(a.score);
      if (sortBy === "name") return String(a.name || "").localeCompare(String(b.name || ""));
      return Number(a.rank || 0) - Number(b.rank || 0);
    });
  }, [leads, siteFilter, sortBy, textFilter]);

  const template = SPECIALTIES[account?.specialty];
  const quickFills = [
    ...(template
      ? [{
          label: `Your template · ${template.shortLabel}`,
          prompt: template.examplePrompt,
          service: template.service,
          kw: template.kw,
          actionLabel: template.label,
        }]
      : []),
    ...EXAMPLES,
  ];

  function isSaved(lead) {
    return savedProjects.some(
      (p) => p.name.toLowerCase() === (lead.name || "").toLowerCase() && (p.website || "") === (lead.website || "")
    );
  }

  function findAudit(lead) {
    return audits.find(
      (a) => a.name.toLowerCase() === (lead.name || "").toLowerCase() && (a.website || "") === (lead.website || "")
    );
  }

  const maxLimit = health?.max_limit || 50;
  const unsavedFiltered = useMemo(() => filteredLeads.filter((l) => !isSaved(l)), [filteredLeads, savedProjects]);

  async function handleSaveVisible() {
    if (!onBulkSaveProjects || !unsavedFiltered.length) return;
    setSavingAll(true);
    try {
      await onBulkSaveProjects(unsavedFiltered, activeJob?.id || "");
    } finally {
      setSavingAll(false);
    }
  }
  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

  return (
    <div className="animate-enter space-y-5">
      {/* Clean Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-zinc-800">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            Lead Radar
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
            Search Google Maps &amp; Web, score live websites for gaps, and draft personalized pitches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {subscription && (
            <button
              type="button"
              onClick={() => onOpenGrowth?.()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              <Flame className="h-3.5 w-3.5 text-orange-500" />
              {subscription.credits_remaining} / {subscription.credits_limit} credits left
            </button>
          )}
          <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            Max {maxLimit} sites / run
          </span>
        </div>
      </div>

      {/* Interactive 2-Column Search Studio */}
      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <form
          onSubmit={handleRun}
          autoComplete="off"
          className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Pip pose={prompt.trim() ? "thinking" : "guide"} className="w-9 shrink-0" />
              <label htmlFor="finderPrompt" className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                Describe who you want to pitch{" "}
                <span className="font-normal text-slate-500 dark:text-zinc-400">(1 sentence works best)</span>
              </label>
            </div>
            <button
              type="button"
              onClick={loadProfileDefaults}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              Load defaults
            </button>
          </div>

          <input
            id="finderPrompt"
            required
            maxLength={200}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. dental clinics in Mumbai, I build websites with online booking"
            className={inputCls}
          />

          {/* Interactive Clickable Niche Cards */}
          <div className="mt-3">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Interactive Presets (Click to auto-fill)
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {quickFills.map((ex) => {
                const selected = prompt.trim().toLowerCase() === ex.prompt.toLowerCase();
                return (
                  <button
                    key={ex.label}
                    type="button"
                    onClick={() => {
                      setPrompt(ex.prompt);
                      setService(ex.service);
                      setActionKeywords(ex.kw);
                      if (ex.actionLabel) setActionLabel(ex.actionLabel);
                    }}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      selected
                        ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-500/15"
                        : "border-slate-200 bg-slate-50/60 hover:border-indigo-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/60"
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{ex.label}</div>
                    <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-zinc-400">
                      Pitch: {ex.service}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                What do you sell? <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                value={service}
                onChange={(e) => setService(e.target.value)}
                placeholder="a modern mobile-friendly website"
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Feature keywords <span className="font-normal text-slate-400">(comma separated)</span>
              </label>
              <input
                value={actionKeywords}
                onChange={(e) => setActionKeywords(e.target.value)}
                placeholder="showreel, portfolio, contact, book"
                className={inputCls}
              />
            </div>
          </div>

          {/* Interactive Scan Depth Slider */}
          <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-3 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-zinc-300">Scan depth (businesses to audit)</span>
              <span className="font-extrabold text-indigo-600 dark:text-indigo-400">
                {limit} sites · top {top} leads
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={maxLimit}
              step={5}
              value={limit}
              onChange={(e) => {
                const val = Number(e.target.value);
                setLimit(val);
                if (Number(top) > val) setTop(val);
              }}
              className="mt-2 w-full accent-indigo-600"
            />
          </div>

          <div className="mt-3 border-t border-slate-100 pt-3 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <ChevronDown className={`h-3.5 w-3.5 transition ${moreOpen ? "rotate-180" : ""}`} />
              Advanced options (city, search mode, country)
            </button>

            {moreOpen && (
              <div className="mt-3 grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Name of that feature
                  </label>
                  <input
                    value={actionLabel}
                    onChange={(e) => setActionLabel(e.target.value)}
                    placeholder="online booking"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    City (if not in the prompt)
                  </label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Mumbai"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Search where</label>
                  <select value={mode} onChange={(e) => setMode(e.target.value)} className={inputCls}>
                    <option value="">Both Maps + Web (recommended)</option>
                    <option value="maps">Google Maps (local businesses)</option>
                    <option value="search">Google Web (businesses with websites)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    How many leads to list
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={maxLimit}
                    value={top}
                    onChange={(e) => setTop(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Country code</label>
                  <input
                    maxLength={2}
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            )}
          </div>

          {health?.llm && (
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={useLlm}
                onChange={(e) => setUseLlm(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Use Gemini AI for query planning &amp; custom openers
            </label>
          )}

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={planning || running}
              onClick={handlePreviewPlan}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-55 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              {planning ? "Planning…" : "Preview plan (free)"}
            </button>

            <button
              type="submit"
              disabled={running}
              className="sales-cta inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold text-white shadow-sm disabled:opacity-55"
            >
              {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              {running ? "Hunting leads…" : "Hunt leads"}
            </button>
          </div>
        </form>

        {/* Right: Real-Time Radar Telemetry Preview */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                Live Radar Scope
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
                {mode === "maps" ? "Maps Only" : mode === "search" ? "Web Only" : "Maps + Web"}
              </span>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/90 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Target Search</div>
              <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {prompt.trim() || "Waiting for your niche & city…"}
              </div>
              {service.trim() && (
                <div className="mt-1 text-xs text-slate-500 dark:text-zinc-400">Pitching: {service}</div>
              )}
            </div>

            <div>
              <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Signals Checked on Every Site
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "No website",
                  "Not HTTPS",
                  "Mobile viewport",
                  "Contact form",
                  "Page speed",
                  ...(actionLabel ? [`Missing ${actionLabel}`] : []),
                ].map((sig) => (
                  <span
                    key={sig}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    {sig}
                  </span>
                ))}
              </div>
            </div>

            {actionKeywords.trim() && (
              <div>
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Keywords Indicating They Already Have It
                </div>
                <div className="flex flex-wrap gap-1">
                  {actionKeywords
                    .split(",")
                    .map((k) => k.trim())
                    .filter(Boolean)
                    .slice(0, 6)
                    .map((kw) => (
                      <span
                        key={kw}
                        className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                      >
                        {kw}
                      </span>
                    ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
            Polite crawler: obeys <code className="font-mono">robots.txt</code>, skips 403/429 blocks, and estimates up to{" "}
            <strong className="text-slate-800 dark:text-zinc-200">{top} credits</strong> for this run.
          </div>
        </aside>
      </div>

      {errMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-950/60 dark:text-red-300">
          <Pip pose="oops" className="w-14 shrink-0" />
          <span>{errMsg}</span>
        </div>
      )}

      {plan && (
        <section className="animate-enter rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Search plan</h3>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                plan.from_llm
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                  : "border-slate-200 bg-slate-50 text-slate-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
              }`}
            >
              {plan.from_llm && <Sparkles className="h-3 w-3" />}
              {plan.from_llm ? "Planned by Gemini AI" : "From your typed inputs"}
            </span>
          </div>
          <dl className="grid gap-2.5 sm:grid-cols-2">
            {[
              [
                "Looking for",
                plan.niche +
                  (plan.location && !plan.niche.toLowerCase().includes(plan.location.toLowerCase())
                    ? ` in ${plan.location}`
                    : ""),
              ],
              ["You sell", plan.service || "(not set)"],
              ["Checks for", plan.action_keywords?.length ? plan.action_keywords.join(", ") : "(general website checks only)"],
              ["Searches", `${(plan.queries || []).join(" | ")} via ${plan.mode}`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-800/60">
                <dt className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">{k}</dt>
                <dd className="mt-0.5 text-xs font-semibold break-words text-slate-800 dark:text-zinc-200">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {running && (
        <div className="space-y-4">
          <LogoLoader variant="scan" progress={progress} />
          <div className="grid gap-4 xl:grid-cols-2">
            {[0, 1].map((sk) => (
              <div
                key={sk}
                className="surface-card animate-pulse p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-slate-200 dark:bg-zinc-800" />
                    <div className="space-y-1.5">
                      <div className="h-4 w-40 rounded bg-slate-200 dark:bg-zinc-800" />
                      <div className="h-3 w-24 rounded bg-slate-100 dark:bg-zinc-800/70" />
                    </div>
                  </div>
                  <div className="h-6 w-20 rounded-full bg-slate-200 dark:bg-zinc-800" />
                </div>
                <div className="mt-4 flex gap-2">
                  <div className="h-5 w-28 rounded-md bg-slate-100 dark:bg-zinc-800/70" />
                  <div className="h-5 w-32 rounded-md bg-slate-100 dark:bg-zinc-800/70" />
                </div>
                <div className="mt-4 h-16 rounded-xl bg-slate-100 dark:bg-zinc-800/60" />
              </div>
            ))}
          </div>
        </div>
      )}

      {activeJob && (
        <section ref={resultsRef} className="animate-tab space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {leads.length > 0 && <Pip pose="celebrate" className="w-14 shrink-0" />}
                <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Checked {activeJob.stats?.total ?? leads.length} businesses, listed {activeJob.stats?.listed ?? leads.length} projects
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[
                    ["Checked", activeJob.stats?.total ?? leads.length],
                    ["Listed", activeJob.stats?.listed ?? leads.length],
                    ["With website", withSiteCount],
                    ["No website", noSiteCount],
                    ...(activeJob.serper_requests ? [["Serper requests", activeJob.serper_requests]] : []),
                  ].map(([lbl, val]) => (
                    <span
                      key={lbl}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      <strong className="text-slate-900 dark:text-white">{val}</strong> {lbl}
                    </span>
                  ))}
                </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {leads.length > 0 && onOpenGrowth && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenGrowth({
                        niche: activeJob?.plan?.niche || activeJob?.prompt || "",
                        location: activeJob?.plan?.location || account?.default_city || "",
                      })
                    }
                    className="hot-cta inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold text-white shadow-sm"
                  >
                    <Megaphone className="h-3.5 w-3.5" />
                    Build Ads &amp; Campaign Pack
                  </button>
                )}
                {leads.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShareOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Send to Phone / Slack
                  </button>
                )}
                {onBulkSaveProjects && unsavedFiltered.length > 0 && (
                  <button
                    type="button"
                    disabled={savingAll}
                    onClick={handleSaveVisible}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    {savingAll ? "Saving…" : `Save all visible (${unsavedFiltered.length})`}
                  </button>
                )}
                {activeJob.has_files !== false && !activeJob.from_history && (
                  <>
                    <a
                      href={apiUrl(`/api/jobs/${activeJob.id}/csv`)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download CSV
                    </a>
                    <a
                      href={apiUrl(`/api/jobs/${activeJob.id}/html`)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download HTML report
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>

          {leads.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ["all", `All (${leads.length})`],
                    ["hot", `Hot 7+ (${hotCount})`],
                    ["site", `Has website (${withSiteCount})`],
                    ["nosite", `No website (${noSiteCount})`],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSiteFilter(key)}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        siteFilter === key
                          ? key === "hot"
                            ? "border-orange-500 bg-orange-500 text-white"
                            : "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {key === "hot" && <Flame className="h-3 w-3" />}
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sort leads"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    <option value="rank">Sort: Best match</option>
                    <option value="score-desc">Sort: Highest score</option>
                    <option value="name">Sort: Name A–Z</option>
                  </select>

                  <input
                    type="search"
                    value={textFilter}
                    onChange={(e) => setTextFilter(e.target.value)}
                    placeholder="Filter projects or signals…"
                    className="w-56 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>

              {topSignals.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 dark:border-zinc-800">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Filter by gap:</span>
                  {topSignals.map((sig) => {
                    const active = textFilter.toLowerCase() === sig.label.toLowerCase();
                    return (
                      <button
                        key={sig.label}
                        type="button"
                        onClick={() => setTextFilter(active ? "" : sig.label)}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                          active
                            ? "border-amber-500 bg-amber-500 text-white"
                            : "border-amber-200 bg-amber-50/70 text-amber-800 hover:border-amber-400 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                        }`}
                      >
                        {sig.label} ({sig.count})
                      </button>
                    );
                  })}
                  {textFilter && (
                    <button
                      type="button"
                      onClick={() => setTextFilter("")}
                      className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {!leads.length ? (
            <EmptyState
              mascotPose="oops"
              title="No matching businesses scored high enough"
              description="Try another search query or check more businesses."
            />
          ) : !filteredLeads.length ? (
            <EmptyState title="No projects match this filter" description="Try clearing the filter text or selecting All." />
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {filteredLeads.map((l, idx) => (
                <LeadCard
                  key={`${l.rank}-${l.name}`}
                  item={l}
                  index={idx}
                  mode="finder"
                  saved={isSaved(l)}
                  existingAudit={findAudit(l)}
                  onSave={(lead) => onSaveProject(lead, activeJob.id)}
                  onShareAudit={(lead) => onShareAudit?.(lead)}
                  onViewDetails={setInspectLead}
                  onSignalClick={(sig) => setTextFilter((prev) => (prev === sig ? "" : sig))}
                  onCopy={(err) => onToast(err ? "Press Ctrl+C to copy" : "Opener copied to clipboard", err ? "err" : "ok")}
                />
              ))}
            </div>
          )}
        </section>
      )}
      {inspectLead && (
        <div className="animate-backdrop fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm" onClick={() => setInspectLead(null)}>
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Inspect prospect"
            className="animate-drawer-right h-full w-full max-w-lg overflow-y-auto border-l border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#0c111e]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-zinc-800">
              <div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  Rank #{inspectLead.rank} · Score {inspectLead.score}
                </span>
                <h2 className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">{inspectLead.name}</h2>
                {inspectLead.city && <p className="text-xs text-slate-500 dark:text-zinc-400">{inspectLead.city}</p>}
              </div>
              <button
                type="button"
                onClick={() => setInspectLead(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
                aria-label="Close inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div className="flex flex-wrap gap-3 text-xs">
                {inspectLead.website && (
                  <a
                    href={inspectLead.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    <Globe className="h-3.5 w-3.5" /> {inspectLead.website} <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {inspectLead.phone && (
                  <a href={`tel:${inspectLead.phone}`} className="inline-flex items-center gap-1.5 text-slate-700 dark:text-zinc-300">
                    <Phone className="h-3.5 w-3.5" /> {inspectLead.phone}
                  </a>
                )}
                {inspectLead.email && (
                  <a href={`mailto:${inspectLead.email}`} className="inline-flex items-center gap-1.5 text-slate-700 dark:text-zinc-300">
                    <Mail className="h-3.5 w-3.5" /> {inspectLead.email}
                  </a>
                )}
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Detected Website Gaps</h3>
                <ul className="mt-2 space-y-2">
                  {(inspectLead.reasons || []).map((r, i) => (
                    <li key={i} className="rounded-xl border border-amber-200/70 bg-amber-50/70 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                      {r}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Pitch Message</h3>
                <div className="mt-2 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
                  {inspectLead.opener}
                </div>
              </div>

              <CallScriptCard lead={inspectLead} account={account} onToast={onToast} />

              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-zinc-800">
                <button
                  type="button"
                  disabled={isSaved(inspectLead)}
                  onClick={() => onSaveProject(inspectLead, activeJob.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  {isSaved(inspectLead) ? "Saved to Pipeline" : "Save to Pipeline"}
                </button>
                {onShareAudit && (
                  <button
                    type="button"
                    onClick={() => onShareAudit(inspectLead)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share Audit Link
                  </button>
                )}
                {String(inspectLead.phone || "").replace(/[^\d]/g, "").length >= 7 && (
                  <a
                    href={`https://wa.me/${String(inspectLead.phone).replace(/[^\d]/g, "")}?text=${encodeURIComponent(inspectLead.opener || "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
      <PhoneShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={`Lead Report: ${activeJob?.plan?.niche || activeJob?.prompt || "Search Results"}`}
        niche={activeJob?.plan?.niche || ""}
        location={activeJob?.plan?.location || ""}
        leads={filteredLeads}
        account={account}
        onToast={onToast}
      />
    </div>
  );
}
