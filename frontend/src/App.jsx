import { useCallback, useEffect, useState } from "react";
import { Command, Flame, Megaphone, Menu, Moon, Plus, Sun } from "lucide-react";
import CommandPalette from "./components/CommandPalette";
import Sidebar from "./components/Sidebar";
import SignalCompanion from "./components/SignalCompanion";
import ToastStack from "./components/ToastStack";
import LogoLoader from "./components/LogoLoader";
import { api, apiUrl } from "./lib/api";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import FinderPage from "./pages/FinderPage";
import GrowthPage from "./pages/GrowthPage";
import HistoryPage from "./pages/HistoryPage";
import LandingPage from "./pages/LandingPage";
import OnboardingPage from "./pages/OnboardingPage";
import PipelinePage from "./pages/PipelinePage";
import PublicAuditPage from "./pages/PublicAuditPage";
import SettingsPage from "./pages/SettingsPage";

const TITLES = {
  dashboard: "Sales War-Room",
  finder: "Lead Radar · Sales War-Room",
  pipeline: "Deal Pipeline",
  growth: "Growth & Ads Studio",
  history: "Mission History",
  settings: "War-Room Settings",
  onboarding: "War-Room Setup",
};

export default function App() {
  const publicAuditMatch = window.location.pathname.match(/^\/audit\/([^/]+)\/?$/);
  const publicAuditToken = publicAuditMatch ? decodeURIComponent(publicAuditMatch[1]) : "";

  const [theme, setTheme] = useState(() => localStorage.getItem("ls_theme") || "light");
  const [ready, setReady] = useState(() => Boolean(publicAuditToken));
  const [health, setHealth] = useState(null);
  const [account, setAccount] = useState(null);
  const [route, setRoute] = useState("landing");
  const [pendingDemoPrompt, setPendingDemoPrompt] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [dashboardRange, setDashboardRange] = useState("30d");

  const [dashboard, setDashboard] = useState(null);
  const [savedProjects, setSavedProjects] = useState([]);
  const [recentRuns, setRecentRuns] = useState([]);
  const [audits, setAudits] = useState([]);
  const [growthData, setGrowthData] = useState(null);
  const [growthPrefill, setGrowthPrefill] = useState(null);
  const [activeJob, setActiveJob] = useState(null);
  const [pipelineStage, setPipelineStage] = useState("all");
  const [pipelineQuery, setPipelineQuery] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [liveStatus, setLiveStatus] = useState("connecting");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [liveActiveJobs, setLiveActiveJobs] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("ls_theme", theme);
  }, [theme]);

  const addToast = useCallback((text, kind = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text, kind }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2600);
  }, []);

  const refreshWorkspaceData = useCallback(async (range = "30d") => {
    const [dash, pipe, growth, aud] = await Promise.all([
      api(`/api/dashboard?range=${range}`),
      api("/api/projects"),
      api("/api/growth").catch(() => null),
      api("/api/audits").catch(() => null),
    ]);
    setDashboard(dash);
    setSavedProjects(pipe.projects || []);
    setRecentRuns(pipe.runs || []);
    if (growth) setGrowthData(growth);
    if (aud?.audits) setAudits(aud.audits);
    setLastUpdated(new Date().toISOString());
  }, []);

  const navigate = useCallback(
    (nextRoute, push = true) => {
      const clean = String(nextRoute || "").replace(/^\/+/, "");
      if (!account) {
        const authTarget = clean === "register" ? "register" : clean === "login" ? "login" : "landing";
        const urlPath = authTarget === "landing" ? "/" : `/${authTarget}`;
        if (push && window.location.pathname !== urlPath) {
          window.history.pushState(null, "", urlPath);
        }
        setRoute(authTarget);
        return;
      }
      const target = clean === "landing" ? "landing" : TITLES[clean] ? clean : "dashboard";
      if (push && window.location.pathname !== `/${target}`) {
        window.history.pushState(null, "", `/${target}`);
      }
      setRoute(target);
      if (target === "dashboard" || target === "pipeline" || target === "history") {
        refreshWorkspaceData(dashboardRange).catch(() => {});
      }
    },
    [account, dashboardRange, refreshWorkspaceData]
  );

  useEffect(() => {
    if (publicAuditToken) return;
    (async () => {
      try {
        const [h, me] = await Promise.all([api("/api/health"), api("/api/auth/me")]);
        setHealth(h);
        const acct = me.account || null;
        setAccount(acct);
        const path = window.location.pathname.replace(/^\/+/, "");
        if (acct) {
          await refreshWorkspaceData("30d");
          const target = path === "landing" ? "landing" : TITLES[path] ? path : "dashboard";
          if (window.location.pathname !== `/${target}`) {
            window.history.replaceState(null, "", `/${target}`);
          }
          setRoute(target);
        } else {
          const authTarget =
            path === "register" ? "register" : path === "login" ? "login" : "landing";
          const urlPath = authTarget === "landing" ? "/" : `/${authTarget}`;
          if (window.location.pathname !== urlPath) {
            window.history.replaceState(null, "", urlPath);
          }
          setRoute(authTarget);
        }
      } catch (err) {
        addToast(err?.message || "Unable to connect to Sales War-Room API.", "err");
      } finally {
        setReady(true);
      }
    })();
  }, [refreshWorkspaceData, addToast, publicAuditToken]);

  useEffect(() => {
    if (publicAuditToken) return;
    const onPop = () => navigate(window.location.pathname, false);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [navigate, publicAuditToken]);

  useEffect(() => {
    if (!account?.id || typeof EventSource === "undefined") return;
    setLiveStatus("connecting");
    const es = new EventSource(apiUrl(`/api/dashboard/stream?range=${encodeURIComponent(dashboardRange)}`), {
      withCredentials: true,
    });
    const applyLive = (raw, isUpdate = false) => {
      try {
        const msg = JSON.parse(raw);
        if (msg.summary) setDashboard(msg.summary);
        if (Array.isArray(msg.active_jobs)) setLiveActiveJobs(msg.active_jobs);
        setLastUpdated(msg.updated_at || new Date().toISOString());
        setLiveStatus("live");
        if (isUpdate && (msg.kind === "projects_changed" || msg.kind === "job_done" || msg.kind === "workspace_changed")) {
          Promise.all([
            api("/api/projects"),
            api("/api/growth").catch(() => null),
            api("/api/audits").catch(() => null),
          ])
            .then(([pipe, growth, aud]) => {
              setSavedProjects(pipe.projects || []);
              setRecentRuns(pipe.runs || []);
              if (growth) setGrowthData(growth);
              if (aud?.audits) setAudits(aud.audits);
            })
            .catch(() => {});
        }
      } catch {
        // Ignore malformed SSE chunks cleanly
      }
    };
    es.onopen = () => setLiveStatus("live");
    es.addEventListener("snapshot", (e) => applyLive(e.data, false));
    es.addEventListener("update", (e) => applyLive(e.data, true));
    es.onerror = () => setLiveStatus("reconnecting");
    return () => {
      es.close();
    };
  }, [account?.id, dashboardRange]);

  async function handleAuthSuccess(acct, msg, nextRoute = "dashboard") {
    setAccount(acct);
    await refreshWorkspaceData(dashboardRange);
    if (pendingDemoPrompt) {
      setActiveJob({ prompt: pendingDemoPrompt, leads: [], stats: {} });
      setPendingDemoPrompt("");
    }
    window.history.pushState(null, "", `/${nextRoute}`);
    setRoute(nextRoute);
    if (nextRoute !== "onboarding") {
      addToast(msg, "ok");
    }
  }

  async function handleLogout() {
    await api("/api/auth/logout", "POST", {});
    setAccount(null);
    setDashboard(null);
    setSavedProjects([]);
    setRecentRuns([]);
    setAudits([]);
    setGrowthData(null);
    setGrowthPrefill(null);
    setLiveActiveJobs([]);
    setLastUpdated(null);
    setActiveJob(null);
    window.history.pushState(null, "", "/login");
    setRoute("login");
  }

  async function handleManualRefresh() {
    setRefreshing(true);
    try {
      await refreshWorkspaceData(dashboardRange);
    } catch (err) {
      addToast(err.message, "err");
    } finally {
      setRefreshing(false);
    }
  }

  async function handleSaveProject(lead, jobId) {
    try {
      const data = await api("/api/projects", "POST", { ...lead, job_id: jobId });
      setSavedProjects((prev) => (prev.some((p) => p.id === data.project.id) ? prev : [data.project, ...prev]));
      addToast(`Saved ${lead.name} to pipeline`, "ok");
    } catch (err) {
      addToast(err.message, "err");
    }
  }

  async function handleBulkSaveProjects(leadsList, jobId) {
    const results = await Promise.allSettled(
      leadsList.map((lead) => api("/api/projects", "POST", { ...lead, job_id: jobId }))
    );
    const created = results.filter((r) => r.status === "fulfilled").map((r) => r.value.project);
    if (created.length) {
      setSavedProjects((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...created.filter((p) => !seen.has(p.id)), ...prev];
      });
    }
    const failed = results.length - created.length;
    addToast(
      failed
        ? `Saved ${created.length} leads; ${failed} could not be saved.`
        : `Saved ${created.length} leads to pipeline`,
      failed ? "err" : "ok"
    );
  }

  async function handleStatusChange(id, status) {
    try {
      const data = await api(`/api/projects/${id}`, "POST", { status });
      setSavedProjects((prev) => prev.map((p) => (p.id === id ? data.project : p)));
      refreshWorkspaceData(dashboardRange).catch(() => {});
      addToast(`Moved to ${status}`, "ok");
    } catch (err) {
      addToast(err.message, "err");
    }
  }

  async function handleBulkStatusChange(ids, status) {
    const results = await Promise.allSettled(ids.map((id) => api(`/api/projects/${id}`, "POST", { status })));
    const updated = results
      .filter((result) => result.status === "fulfilled")
      .map((result) => result.value.project);
    if (updated.length) {
      const byId = new Map(updated.map((project) => [project.id, project]));
      setSavedProjects((prev) => prev.map((project) => byId.get(project.id) || project));
      refreshWorkspaceData(dashboardRange).catch((err) => addToast(err.message, "err"));
    }
    const failed = results.length - updated.length;
    addToast(
      failed
        ? `Updated ${updated.length}; ${failed} failed. Please retry the failed leads.`
        : `Updated ${updated.length} leads to ${status}`,
      failed ? "err" : "ok"
    );
    return updated.map((project) => project.id);
  }

  async function handleSaveNote(id, notes) {
    try {
      const data = await api(`/api/projects/${id}`, "POST", { notes });
      setSavedProjects((prev) => prev.map((p) => (p.id === id ? data.project : p)));
      addToast("Note saved", "ok");
    } catch (err) {
      addToast(err.message, "err");
    }
  }

  async function handleDeleteProject(id) {
    try {
      await api(`/api/projects/${id}`, "DELETE");
      setSavedProjects((prev) => prev.filter((p) => p.id !== id));
      addToast("Project removed from pipeline", "ok");
    } catch (err) {
      addToast(err.message, "err");
    }
  }

  function handleOpenPipeline(stage = "all", searchQuery = "") {
    setPipelineStage(stage);
    setPipelineQuery(searchQuery);
    navigate("pipeline");
  }

  function handleQuickSearch(promptText) {
    setActiveJob({ prompt: promptText, leads: [], stats: {} });
    navigate("finder");
  }

  function handleOpenGrowth(prefillData = null) {
    if (prefillData) setGrowthPrefill(prefillData);
    navigate("growth");
  }

  async function handleShareAudit(lead, projectId = "") {
    try {
      const existing = audits.find(
        (a) =>
          (projectId && a.project_id === projectId) ||
          (a.name.toLowerCase() === (lead.name || "").toLowerCase() && (a.website || "") === (lead.website || ""))
      );
      let targetAudit = existing;
      if (!targetAudit) {
        const res = await api("/api/audits", "POST", {
          project_id: projectId || "",
          name: lead.name || "",
          city: lead.city || "",
          website: lead.website || "",
          phone: lead.phone || "",
          email: lead.email || "",
          score: Number(lead.score) || 0,
          reasons: lead.reasons || [],
          opener: lead.opener || "",
        });
        targetAudit = res.audit;
        setAudits((prev) => [targetAudit, ...prev]);
      }
      const fullUrl = `${window.location.origin}${targetAudit.share_path}`;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl).catch(() => {});
      }
      addToast(`Branded audit link copied for ${lead.name}!`, "ok");
      return targetAudit;
    } catch (err) {
      addToast(err.message, "err");
      return null;
    }
  }

  async function handleOpenRun(runId) {
    try {
      const run = await api(`/api/runs/${runId}`);
      run.from_history = true;
      setActiveJob(run);
      navigate("finder");
    } catch (err) {
      addToast(err.message, "err");
    }
  }

  if (publicAuditToken) {
    return <PublicAuditPage token={publicAuditToken} />;
  }

  if (!ready) {
    return <LogoLoader variant="splash" />;
  }

  if (!account) {
    if (route === "landing") {
      return (
        <>
          <LandingPage
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            onNavigateAuth={(m) => navigate(m)}
            onStartDemoSearch={(promptText) => {
              if (promptText) setPendingDemoPrompt(promptText);
              navigate("register");
            }}
          />
          <ToastStack toasts={toasts} />
        </>
      );
    }
    return (
      <>
        <AuthPage
          mode={route === "register" ? "register" : "login"}
          onSwitchMode={(m) => navigate(m)}
          onBackHome={() => navigate("landing")}
          onSuccess={handleAuthSuccess}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        />
        {route !== "register" && route !== "login" && <SignalCompanion route={route} />}
        <ToastStack toasts={toasts} />
      </>
    );
  }

  if (route === "landing") {
    return (
      <>
        <LandingPage
          account={account}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          onNavigateAuth={(m) => navigate(m)}
          onOpenDashboard={() => navigate("dashboard")}
          onStartDemoSearch={(promptText) => {
            if (account) {
              if (promptText) setActiveJob({ prompt: promptText, leads: [], stats: {} });
              navigate("finder");
            } else {
              if (promptText) setPendingDemoPrompt(promptText);
              navigate("register");
            }
          }}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  if (route === "onboarding") {
    return (
      <>
        <OnboardingPage
          account={account}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          onComplete={(updatedAccount) => {
            setAccount(updatedAccount);
            navigate("dashboard");
          }}
          onToast={addToast}
        />
        <SignalCompanion route={route} />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  return (
    <div className="sales-surface flex min-h-screen flex-col">
      <Sidebar
        route={route}
        onNavigate={(r) => navigate(r)}
        account={account}
        pipeCount={savedProjects.length}
        subscription={growthData?.subscription}
        health={health}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onOpenPalette={() => setPaletteOpen(true)}
        onLogout={handleLogout}
        mobileOpen={mobileNav}
        onOpenMobile={() => setMobileNav(true)}
        onCloseMobile={() => setMobileNav(false)}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {health && !health.serper_key && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-amber-200/90 bg-amber-50/90 px-4 py-3 text-xs font-medium text-amber-900 shadow-sm dark:border-amber-500/30 dark:bg-amber-950/60 dark:text-amber-300">
            <span>
              <strong>Action needed:</strong> <code>SERPER_API_KEY</code> is not set. Add it to your <code>.env</code> file and restart <code>leadsignal-web</code> to run live searches.
            </span>
          </div>
        )}

        <div key={route} className="animate-tab">
          {route === "dashboard" && (
            <DashboardPage
              account={account}
              dashboard={dashboard}
              growth={growthData}
              audits={audits}
              dateRange={dashboardRange}
              liveStatus={liveStatus}
              lastUpdated={lastUpdated}
              activeJobs={liveActiveJobs}
              refreshing={refreshing}
              onRefresh={handleManualRefresh}
              onDateRangeChange={(range) => {
                setDashboardRange(range);
                refreshWorkspaceData(range).catch((err) => addToast(err.message, "err"));
              }}
              onNavigate={navigate}
              onOpenGrowth={handleOpenGrowth}
              onOpenPipeline={handleOpenPipeline}
              onOpenRun={handleOpenRun}
              onQuickSearch={handleQuickSearch}
              onStatusChange={handleStatusChange}
              onToast={addToast}
            />
          )}

          {route === "finder" && (
            <FinderPage
              account={account}
              health={health}
              subscription={growthData?.subscription}
              savedProjects={savedProjects}
              audits={audits}
              activeJob={activeJob}
              onJobLoaded={(job) => {
                setActiveJob(job);
                if (job) refreshWorkspaceData(dashboardRange).catch(() => {});
              }}
              onOpenGrowth={handleOpenGrowth}
              onSaveProject={handleSaveProject}
              onBulkSaveProjects={handleBulkSaveProjects}
              onShareAudit={handleShareAudit}
              onToast={addToast}
            />
          )}

          {route === "growth" && (
            <GrowthPage
              account={account}
              growth={growthData}
              prefill={growthPrefill}
              onPlanUpdated={(updatedAccount, subscription) => {
                if (updatedAccount) setAccount(updatedAccount);
                setGrowthData((prev) => ({ ...(prev || {}), subscription }));
              }}
              onGrowthUpdated={(nextGrowth) => setGrowthData(nextGrowth)}
              onToast={addToast}
            />
          )}

          {route === "pipeline" && (
            <PipelinePage
              key={`${pipelineStage}-${pipelineQuery}`}
              account={account}
              projects={savedProjects}
              audits={audits}
              initialStage={pipelineStage}
              initialQuery={pipelineQuery}
              onNavigate={navigate}
              onAddProject={(lead) => handleSaveProject(lead, "")}
              onStatusChange={handleStatusChange}
              onBulkStatusChange={handleBulkStatusChange}
              onSaveNote={handleSaveNote}
              onDelete={handleDeleteProject}
              onShareAudit={handleShareAudit}
              onToast={addToast}
            />
          )}

          {route === "history" && (
            <HistoryPage runs={recentRuns} onNavigate={navigate} onOpenRun={handleOpenRun} />
          )}

          {route === "settings" && (
            <SettingsPage
              account={account}
              onAccountUpdated={(acct) => setAccount(acct)}
              onAccountDeleted={() => {
                setAccount(null);
                setDashboard(null);
                setSavedProjects([]);
                setRecentRuns([]);
                setActiveJob(null);
                window.history.pushState(null, "", "/login");
                setRoute("login");
              }}
              onOpenOnboarding={() => navigate("onboarding")}
              onToast={addToast}
            />
          )}
        </div>
      </main>

      <footer className="relative overflow-hidden border-t border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-[#090d16]/90">
        <div className="top-flow-bar h-[2px] w-full opacity-90" />
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8 dark:text-zinc-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
              <span className={`h-2 w-2 rounded-full ${liveStatus === "live" ? "radar-ping bg-emerald-500" : "bg-amber-500"}`} />
              Marketing &amp; Sales War-Room
              <span className="inline-flex h-3 items-end gap-0.5" aria-hidden="true">
                {[45, 75, 55, 100].map((h, i) => (
                  <span
                    key={i}
                    className="revenue-bar w-0.5 rounded-full bg-gradient-to-t from-indigo-500 to-pink-500"
                    style={{ height: `${h}%`, animationDelay: `${i * 0.16}s` }}
                  />
                ))}
              </span>
            </span>
            <span className="hidden text-[11px] text-slate-400 sm:inline">{TITLES[route] || "Workspace"}</span>
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-1 rounded-full border border-slate-200/80 bg-slate-50/80 p-1 text-[11px] dark:border-zinc-800 dark:bg-zinc-900/80" aria-label="Footer navigation">
            {[
              ["dashboard", "War-Room"],
              ["finder", "Lead Radar"],
              ["pipeline", "Pipeline"],
              ["growth", "Growth & Ads"],
              ["settings", "Settings"],
            ].map(([r, label]) => (
              <button
                key={r}
                type="button"
                onClick={() => navigate(r)}
                className={`rounded-full px-2.5 py-1 font-semibold transition ${
                  route === r
                    ? "bg-white text-indigo-600 shadow-sm dark:bg-zinc-800 dark:text-indigo-400"
                    : "text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          >
            <Command className="h-3 w-3 text-indigo-500" /> Quick Jump
            <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] dark:bg-zinc-800">Ctrl+K</kbd>
          </button>
        </div>
      </footer>

      <CommandPalette
        open={paletteOpen}
        onClose={(val) => setPaletteOpen((prev) => (typeof val === "boolean" && val === true ? !prev : Boolean(val)))}
        onNavigate={navigate}
        onOpenRun={handleOpenRun}
        onQuickSearch={handleQuickSearch}
        savedProjects={savedProjects}
        recentRuns={recentRuns}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
      />
      {route !== "dashboard" && <SignalCompanion route={route} />}
      <ToastStack toasts={toasts} />
    </div>
  );
}
