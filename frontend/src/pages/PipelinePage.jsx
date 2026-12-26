import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  ArrowRight,
  Bookmark,
  BookmarkPlus,
  Check,
  Columns3,
  Copy,
  Download,
  ExternalLink,
  Globe,
  LayoutGrid,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  Send,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Trophy,
  X,
} from "lucide-react";
import CallScriptCard from "../components/CallScriptCard";
import EmptyState from "../components/EmptyState";
import LeadCard from "../components/LeadCard";
import PhoneShareModal from "../components/PhoneShareModal";
import WaveArcNode from "../components/WaveArcNode";
import { apiUrl, STATUS_BADGE, STATUS_OPTIONS } from "../lib/api";

const WAVE_STAGES = [
  {
    key: "new",
    label: "New",
    desc: "Freshly saved leads ready to pitch",
    color: "#ec6e82",
    topArc: true,
    icon: BookmarkPlus,
  },
  {
    key: "contacted",
    label: "Contacted",
    desc: "Outreach message sent",
    color: "#fbbf49",
    topArc: false,
    icon: Send,
  },
  {
    key: "replied",
    label: "Replied",
    desc: "Prospect responded & interested",
    color: "#22a7ff",
    topArc: true,
    icon: MessageSquare,
  },
  {
    key: "won",
    label: "Won",
    desc: "Converted into active client",
    color: "#854cff",
    topArc: false,
    icon: Trophy,
  },
  {
    key: "archived",
    label: "Archived",
    desc: "Paused or not a fit right now",
    color: "#64748b",
    topArc: true,
    icon: Archive,
  },
];

function PipelineWaveStepper({ counts, activeStage, onSelect, onOpenShare, onAddLead }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/90">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Pipeline Journey</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click any stage node to filter, or drag deals across columns below
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onAddLead && (
            <button
              type="button"
              onClick={onAddLead}
              className="sales-cta inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-white shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Lead
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelect("all")}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              activeStage === "all"
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            All ({counts.all})
          </button>
          <a
            href={apiUrl("/api/projects/csv")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
          <button
            type="button"
            onClick={onOpenShare}
            disabled={!counts.all}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Send to Phone / Slack
          </button>
        </div>
      </div>

      {/* Alternating Semi-Circle Wave Stepper */}
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto grid min-w-[680px] grid-cols-5 gap-1 pt-4 pb-2">
          {WAVE_STAGES.map((st, idx) => {
            const active = activeStage === st.key;
            const count = counts[st.key] ?? 0;
            return (
              <WaveArcNode
                key={st.key}
                index={idx}
                color={st.color}
                topArc={st.topArc}
                active={active}
                icon={st.icon}
                onClick={() => onSelect(active ? "all" : st.key)}
                headerContent={
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {st.label}{" "}
                    <span
                      className="ml-1 inline-flex items-center rounded-full px-1.5 py-0.5 text-[11px] font-bold text-white"
                      style={{ backgroundColor: st.color }}
                    >
                      {count}
                    </span>
                  </div>
                }
                footerContent={
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">{st.desc}</p>
                }
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function PipelinePage({
  account,
  projects,
  audits = [],
  initialStage = "all",
  initialQuery = "",
  onNavigate,
  onAddProject,
  onStatusChange,
  onSaveNote,
  onDelete,
  onShareAudit,
  onToast,
  onBulkStatusChange,
}) {
  const [stageFilter, setStageFilter] = useState(initialStage);
  const [viewMode, setViewMode] = useState("kanban"); // "kanban" | "grid"
  const [showFilters, setShowFilters] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [newLead, setNewLead] = useState({ name: "", city: "", website: "", phone: "", email: "", score: 7, opener: "" });
  const [addingLead, setAddingLead] = useState(false);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState("");
  const [query, setQuery] = useState(initialQuery);
  const [cityFilter, setCityFilter] = useState("");
  const [websiteFilter, setWebsiteFilter] = useState("all");
  const [minScore, setMinScore] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkStage, setBulkStage] = useState("contacted");
  const [detailsLead, setDetailsLead] = useState(null);
  const [drawerNote, setDrawerNote] = useState("");
  const [savingDrawerNote, setSavingDrawerNote] = useState(false);
  const [copiedDrawer, setCopiedDrawer] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    setDrawerNote(detailsLead?.notes || "");
  }, [detailsLead]);

  const counts = useMemo(() => {
    const map = { all: projects.length, new: 0, contacted: 0, replied: 0, won: 0, archived: 0 };
    projects.forEach((p) => {
      if (map[p.status] !== undefined) map[p.status] += 1;
    });
    return map;
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = minScore === "" ? null : Number(minScore);
    const matches = projects.filter((p) => {
      if (stageFilter !== "all" && p.status !== stageFilter) return false;
      if (cityFilter && p.city !== cityFilter) return false;
      if (websiteFilter === "site" && !p.website) return false;
      if (websiteFilter === "nosite" && p.website) return false;
      if (min !== null && Number(p.score) < min) return false;
      if (!q) return true;
      return [p.name, p.city, p.website, p.notes, ...(p.reasons || [])].some((v) =>
        String(v || "").toLowerCase().includes(q)
      );
    });
    return matches.sort((a, b) => {
      if (sortBy === "score-desc") return Number(b.score) - Number(a.score);
      if (sortBy === "score-asc") return Number(a.score) - Number(b.score);
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "city") return (a.city || "").localeCompare(b.city || "");
      return String(b.created_at || "").localeCompare(String(a.created_at || ""));
    });
  }, [projects, stageFilter, cityFilter, websiteFilter, minScore, query, sortBy]);

  const cities = useMemo(
    () => [...new Set(projects.map((project) => project.city).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [projects]
  );
  const topSignals = useMemo(() => {
    const map = new Map();
    projects.forEach((p) => {
      (p.reasons || []).forEach((r) => map.set(r, (map.get(r) || 0) + 1));
    });
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, count]) => ({ label, count }));
  }, [projects]);

  const hasActiveFilters = Boolean(
    stageFilter !== "all" || query || cityFilter || websiteFilter !== "all" || minScore !== ""
  );
  const visibleSelected = filtered.length > 0 && filtered.every((project) => selectedIds.has(project.id));

  function clearFilters() {
    setStageFilter("all");
    setQuery("");
    setCityFilter("");
    setWebsiteFilter("all");
    setMinScore("");
  }

  async function handleDropOnStage(nextStage) {
    setDragOverStage("");
    if (!draggedId) return;
    const item = projects.find((p) => p.id === draggedId);
    setDraggedId(null);
    if (!item || item.status === nextStage) return;
    await onStatusChange?.(item.id, nextStage);
  }

  function toggleSelected(id) {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleVisibleSelection() {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (visibleSelected) filtered.forEach((project) => next.delete(project.id));
      else filtered.forEach((project) => next.add(project.id));
      return next;
    });
  }

  async function applyBulkStatus(status) {
    const completed = await onBulkStatusChange?.([...selectedIds], status);
    const completedIds = new Set(completed || []);
    setSelectedIds((previous) => new Set([...previous].filter((id) => !completedIds.has(id))));
  }

  async function handleCreateManualLead(e) {
    e.preventDefault();
    if (!newLead.name.trim() || !onAddProject) return;
    setAddingLead(true);
    try {
      await onAddProject({
        name: newLead.name.trim(),
        city: newLead.city.trim(),
        website: newLead.website.trim(),
        phone: newLead.phone.trim(),
        email: newLead.email.trim(),
        score: Number(newLead.score) || 7,
        reasons: ["Manually added prospect"],
        opener:
          newLead.opener.trim() ||
          `Hi ${newLead.name.trim()} team, quick idea to help grow your inbound leads — open to a brief chat?`,
      });
      setAddOpen(false);
      setNewLead({ name: "", city: "", website: "", phone: "", email: "", score: 7, opener: "" });
    } finally {
      setAddingLead(false);
    }
  }

  return (
    <div className="animate-enter space-y-4">
      <PipelineWaveStepper
        counts={counts}
        activeStage={stageFilter}
        onSelect={setStageFilter}
        onOpenShare={() => setShareOpen(true)}
        onAddLead={onAddProject ? () => setAddOpen(true) : null}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Showing {filtered.length} of {projects.length} saved projects
            {stageFilter !== "all" ? ` · Stage: ${stageFilter}` : ""}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              Reset filters
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              showFilters
                ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                viewMode === "kanban"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                  : "text-slate-500 hover:text-slate-900 dark:text-zinc-400"
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                viewMode === "grid"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                  : "text-slate-500 hover:text-slate-900 dark:text-zinc-400"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </button>
          </div>

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pipeline…"
            className="w-48 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {projects.length > 0 && showFilters && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/90">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              City
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="">All cities</option>
                {cities.map((city) => <option key={city} value={city}>{city}</option>)}
              </select>
            </label>
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Website
              <select
                value={websiteFilter}
                onChange={(e) => setWebsiteFilter(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="all">Any</option>
                <option value="site">Has website</option>
                <option value="nosite">No website</option>
              </select>
            </label>
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Minimum score
              <input
                type="number"
                min="0"
                max="10"
                value={minScore}
                onChange={(e) => setMinScore(e.target.value)}
                placeholder="Any score"
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              />
            </label>
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Sort by
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="newest">Recently saved</option>
                <option value="score-desc">Highest score</option>
                <option value="score-asc">Lowest score</option>
                <option value="name">Name A–Z</option>
                <option value="city">City A–Z</option>
              </select>
            </label>
          </div>
          {topSignals.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Top signals:</span>
              {topSignals.map((sig) => {
                const active = query.toLowerCase() === sig.label.toLowerCase();
                return (
                  <button
                    key={sig.label}
                    type="button"
                    onClick={() => setQuery(active ? "" : sig.label)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                      active
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    }`}
                  >
                    {sig.label} ({sig.count})
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={visibleSelected}
                onChange={toggleVisibleSelection}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Select visible ({filtered.length})
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {selectedIds.size} selected
              </span>
              {selectedIds.size > 0 && (
                <>
                  <select
                    value={bulkStage}
                    onChange={(e) => setBulkStage(e.target.value)}
                    aria-label="Set selected lead stage"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {["new", "contacted", "replied", "won", "archived"].map((stage) => (
                      <option key={stage} value={stage}>{stage}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => applyBulkStatus(bulkStage)}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Update stage
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBulkStatus("archived")}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    Archive
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="px-2 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                  >
                    Clear
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {!projects.length ? (
        <EmptyState
          icon={Bookmark}
          title="Your pipeline is empty"
          description="Run a search in Find Projects and click Save to Pipeline on promising leads."
          actionLabel="Find Projects"
          onAction={() => onNavigate("finder")}
        />
      ) : !filtered.length ? (
        <EmptyState
          icon={Bookmark}
          title="No matching projects"
          description="Try clearing your search box or clicking another stage in the wave above."
        />
      ) : viewMode === "kanban" ? (
        <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[960px] grid-cols-5 gap-3.5">
            {WAVE_STAGES.map((st) => {
              const colItems = filtered.filter((p) => p.status === st.key);
              const isDropTarget = dragOverStage === st.key;
              const nextStageIdx = Math.min(WAVE_STAGES.length - 2, WAVE_STAGES.findIndex((x) => x.key === st.key) + 1);
              const nextStage = st.key !== "won" && st.key !== "archived" ? WAVE_STAGES[nextStageIdx] : null;
              return (
                <div
                  key={st.key}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverStage !== st.key) setDragOverStage(st.key);
                  }}
                  onDragLeave={() => {
                    if (dragOverStage === st.key) setDragOverStage("");
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOnStage(st.key);
                  }}
                  className={`flex min-h-[340px] flex-col rounded-2xl border p-3 transition-all duration-200 ${
                    isDropTarget
                      ? "scale-[1.01] border-indigo-500 bg-indigo-50/80 shadow-lg ring-2 ring-indigo-500/25 dark:border-indigo-400 dark:bg-indigo-950/35"
                      : "border-slate-200/90 bg-slate-50/70 dark:border-zinc-800 dark:bg-zinc-900/50"
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${st.key === "won" ? "radar-ping" : ""}`}
                        style={{ backgroundColor: st.color }}
                      />
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white">{st.label}</span>
                    </div>
                    <span className="tabular-nums rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600 shadow-sm dark:bg-zinc-800 dark:text-zinc-300">
                      {colItems.length}
                    </span>
                  </div>

                  <div className="flex-1 space-y-2.5">
                    {colItems.length === 0 ? (
                      <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-slate-200 text-[11px] text-slate-400 dark:border-zinc-800">
                        Drop lead here
                      </div>
                    ) : (
                      colItems.map((p) => (
                        <div
                          key={p.id}
                          draggable
                          onDragStart={() => setDraggedId(p.id)}
                          onDragEnd={() => {
                            setDraggedId(null);
                            setDragOverStage("");
                          }}
                          onClick={() => setDetailsLead(p)}
                          className="cursor-grab rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md active:cursor-grabbing dark:border-zinc-800 dark:bg-zinc-900"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                                {p.name}
                              </div>
                              {p.city && (
                                <div className="text-[11px] text-slate-500 dark:text-zinc-400">{p.city}</div>
                              )}
                            </div>
                            <span className="shrink-0 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-extrabold text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
                              {p.score}
                            </span>
                          </div>
                          {p.reasons?.[0] && (
                            <p className="mt-2 truncate text-[11px] text-slate-600 dark:text-zinc-300">
                              • {p.reasons[0]}
                            </p>
                          )}
                          <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-slate-100 pt-2 dark:border-zinc-800">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigator.clipboard?.writeText(p.opener || "").catch(() => {});
                                  onToast?.("Opener copied!", "ok");
                                }}
                                title="Copy pitch opener"
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-zinc-800"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                              {onShareAudit && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onShareAudit(p, p.id);
                                  }}
                                  title="Copy branded audit link"
                                  className="rounded p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-zinc-800"
                                >
                                  <Share2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                            {nextStage && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onStatusChange?.(p.id, nextStage.key);
                                }}
                                className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-300"
                              >
                                {nextStage.label} <ArrowRight className="h-2.5 w-2.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((p, idx) => {
            const existingAudit = audits.find(
              (a) =>
                a.project_id === p.id ||
                (a.name.toLowerCase() === (p.name || "").toLowerCase() && (a.website || "") === (p.website || ""))
            );
            return (
              <LeadCard
                key={p.id}
                item={p}
                index={idx}
                mode="pipeline"
                existingAudit={existingAudit}
                onStatusChange={onStatusChange}
                onSaveNote={onSaveNote}
                onDelete={onDelete}
                onShareAudit={(lead) => onShareAudit?.(lead, p.id)}
                onSignalClick={(sig) => setQuery((prev) => (prev === sig ? "" : sig))}
                selected={selectedIds.has(p.id)}
                onToggleSelect={toggleSelected}
                onViewDetails={setDetailsLead}
                onCopy={(err) => onToast(err ? "Press Ctrl+C to copy" : "Opener copied to clipboard", err ? "err" : "ok")}
              />
            );
          })}
        </div>
      )}

      {selectedIds.size > 0 && (
        <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-950 px-4 py-2.5 text-white shadow-2xl dark:border-zinc-700">
          <span className="text-xs font-extrabold">{selectedIds.size} selected</span>
          <select
            value={bulkStage}
            onChange={(e) => setBulkStage(e.target.value)}
            aria-label="Floating bulk stage selector"
            className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white focus:outline-none"
          >
            {STATUS_OPTIONS.map((stage) => (
              <option key={stage} value={stage} className="text-slate-900">
                Move to {stage}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => applyBulkStatus(bulkStage)}
            className="rounded-lg bg-indigo-500 px-3 py-1 text-xs font-bold text-white hover:bg-indigo-400"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={() => applyBulkStatus("archived")}
            className="rounded-lg border border-white/20 px-2.5 py-1 text-xs font-semibold hover:bg-white/10"
          >
            Archive
          </button>
          <button
            type="button"
            onClick={() => setSelectedIds(new Set())}
            className="px-1.5 text-xs text-slate-300 hover:text-white"
          >
            Clear
          </button>
        </div>
      )}

      {detailsLead && (
        <div className="animate-backdrop fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm" onClick={() => setDetailsLead(null)}>
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="lead-details-title"
            className="animate-drawer-right h-full w-full max-w-lg overflow-y-auto border-l border-slate-200 bg-white p-5 shadow-2xl dark:border-zinc-800 dark:bg-[#0c111e] sm:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">Lead details</p>
                <h2 id="lead-details-title" className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                  {detailsLead.name}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {[detailsLead.city, `Score ${detailsLead.score}`, detailsLead.status].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close lead details"
                onClick={() => setDetailsLead(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Move Stage
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {STATUS_OPTIONS.map((st) => {
                    const active = detailsLead.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={async () => {
                          await onStatusChange?.(detailsLead.id, st);
                          setDetailsLead((prev) => (prev ? { ...prev, status: st } : null));
                        }}
                        className={`rounded-full border px-3 py-1 text-xs font-bold uppercase transition ${
                          active
                            ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                            : `${STATUS_BADGE[st] || STATUS_BADGE.new} opacity-75 hover:opacity-100`
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 text-sm">
                {detailsLead.website && (
                  <a href={detailsLead.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-indigo-600 hover:underline dark:text-indigo-400">
                    <Globe className="h-4 w-4" /> Website <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {detailsLead.phone && <a href={`tel:${detailsLead.phone}`} className="flex items-center gap-2 text-slate-700 dark:text-slate-200"><Phone className="h-4 w-4" />{detailsLead.phone}</a>}
                {detailsLead.email && <a href={`mailto:${detailsLead.email}`} className="flex items-center gap-2 text-slate-700 dark:text-slate-200"><Mail className="h-4 w-4" />{detailsLead.email}</a>}
                {!detailsLead.website && !detailsLead.phone && !detailsLead.email && (
                  <p className="text-slate-500 dark:text-slate-400">No contact details are available for this lead.</p>
                )}
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Opportunity signals</h3>
                {detailsLead.reasons?.length ? (
                  <ul className="mt-2 space-y-2 text-sm text-slate-700 dark:text-slate-200">
                    {detailsLead.reasons.map((reason, index) => <li key={`${reason}-${index}`} className="rounded-lg bg-slate-50 px-3 py-2 dark:bg-zinc-800">{reason}</li>)}
                  </ul>
                ) : <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">No signals recorded.</p>}
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Outreach opener</h3>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(detailsLead.opener || "").catch(() => {});
                      setCopiedDrawer(true);
                      onToast?.("Opener copied to clipboard", "ok");
                      setTimeout(() => setCopiedDrawer(false), 1600);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {copiedDrawer ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedDrawer ? "Copied!" : "Copy"}
                  </button>
                </div>
                <p className="mt-2 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                  {detailsLead.opener || "No opener recorded."}
                </p>
              </div>
              <CallScriptCard lead={detailsLead} account={account} onToast={onToast} />
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Notes</h3>
                <textarea
                  rows={3}
                  value={drawerNote}
                  onChange={(e) => setDrawerNote(e.target.value)}
                  placeholder="Add call notes, follow-up dates, or deal value…"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={savingDrawerNote}
                    onClick={async () => {
                      setSavingDrawerNote(true);
                      try {
                        await onSaveNote?.(detailsLead.id, drawerNote);
                        setDetailsLead((prev) => (prev ? { ...prev, notes: drawerNote } : null));
                      } finally {
                        setSavingDrawerNote(false);
                      }
                    }}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {savingDrawerNote ? "Saving…" : "Save Note"}
                  </button>

                  <div className="flex flex-wrap gap-2">
                    {onShareAudit && (
                      <button
                        type="button"
                        onClick={() => onShareAudit(detailsLead, detailsLead.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        Audit Link
                      </button>
                    )}
                    {String(detailsLead.phone || "").replace(/[^\d]/g, "").length >= 7 && (
                      <a
                        href={`https://wa.me/${String(detailsLead.phone).replace(/[^\d]/g, "")}?text=${encodeURIComponent(detailsLead.opener || "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
      {addOpen && (
        <div
          className="animate-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm"
          onClick={() => setAddOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-enter w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-700 dark:bg-[#0c111e]"
          >
            <h3 className="text-lg font-extrabold text-slate-950 dark:text-white">Add Lead to Pipeline</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
              Add a referral or warm prospect directly into your Kanban board.
            </p>
            <form onSubmit={handleCreateManualLead} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  Business Name *
                </label>
                <input
                  required
                  value={newLead.name}
                  onChange={(e) => setNewLead((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Apex Dental Care"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">City</label>
                  <input
                    value={newLead.city}
                    onChange={(e) => setNewLead((p) => ({ ...p, city: e.target.value }))}
                    placeholder="Pune"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Score (1-10)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newLead.score}
                    onChange={(e) => setNewLead((p) => ({ ...p, score: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Phone</label>
                  <input
                    value={newLead.phone}
                    onChange={(e) => setNewLead((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+91 98200 12345"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Website</label>
                  <input
                    value={newLead.website}
                    onChange={(e) => setNewLead((p) => ({ ...p, website: e.target.value }))}
                    placeholder="https://example.com"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingLead}
                  className="sales-cta rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-60"
                >
                  {addingLead ? "Adding…" : "Save to Pipeline"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PhoneShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={`Pipeline Client Report${stageFilter !== "all" ? ` (${stageFilter})` : ""}`}
        leads={filtered}
        account={account}
        onToast={onToast}
      />
    </div>
  );
}
