import { useEffect, useState } from "react";
import {
  Bell,
  Building2,
  CheckCircle2,
  Mail,
  Rocket,
  Search,
  Shield,
  Sliders,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import IntegrationsPanel from "../components/IntegrationsPanel";
import TemplatePicker from "../components/TemplatePicker";
import {
  COMPANY_SIZES,
  INDUSTRIES,
  SPECIALTIES,
  TARGET_COMPANY_SIZES,
  TEAM_ROLES,
  TONE_OPTIONS,
  api,
} from "../lib/api";

const TABS = [
  { id: "organization", label: "Organization & ICP", icon: Building2 },
  { id: "signals", label: "Search Signals", icon: Sliders },
  { id: "team", label: "Team Seats", icon: Users },
  { id: "alerts", label: "Slack & Alerts", icon: Bell },
  { id: "security", label: "Security", icon: Shield },
];

export default function SettingsPage({
  account,
  onAccountUpdated,
  onAccountDeleted,
  onOpenOnboarding,
  onToast,
}) {
  const [activeTab, setActiveTab] = useState("organization");

  const [accountType, setAccountType] = useState(account?.account_type || "company");
  const [companyName, setCompanyName] = useState(account?.company_name || "");
  const [contactName, setContactName] = useState(account?.contact_name || "");
  const [jobTitle, setJobTitle] = useState(account?.job_title || "");
  const [phone, setPhone] = useState(account?.phone || "");
  const [companySize, setCompanySize] = useState(account?.company_size || "");
  const [industry, setIndustry] = useState(account?.industry || "");
  const [companyWebsite, setCompanyWebsite] = useState(account?.company_website || "");
  const [specialty, setSpecialty] = useState(account?.specialty || "");
  const [serviceOffer, setServiceOffer] = useState(account?.service_offer || "");
  const [actionKeywords, setActionKeywords] = useState(account?.action_keywords || "");
  const [actionLabel, setActionLabel] = useState(account?.action_label || "");
  const [defaultCity, setDefaultCity] = useState(account?.default_city || "");
  const [country, setCountry] = useState(account?.country || "in");
  const [targetIndustries, setTargetIndustries] = useState(account?.target_industries || "");
  const [targetCompanySize, setTargetCompanySize] = useState(account?.target_company_size || "");
  const [monthlyLeadGoal, setMonthlyLeadGoal] = useState(account?.monthly_lead_goal || 25);
  const [outreachTone, setOutreachTone] = useState(account?.outreach_tone || "friendly");
  const [savingProfile, setSavingProfile] = useState(false);

  const [team, setTeam] = useState([]);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [inviting, setInviting] = useState(false);

  const [curPwd, setCurPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdErr, setPwdErr] = useState("");

  const [delPwd, setDelPwd] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [delErr, setDelErr] = useState("");

  useEffect(() => {
    if (!account) return;
    setAccountType(account.account_type || "company");
    setCompanyName(account.company_name || "");
    setContactName(account.contact_name || "");
    setJobTitle(account.job_title || "");
    setPhone(account.phone || "");
    setCompanySize(account.company_size || "");
    setIndustry(account.industry || "");
    setCompanyWebsite(account.company_website || "");
    setSpecialty(account.specialty || "");
    setServiceOffer(account.service_offer || "");
    setActionKeywords(account.action_keywords || "");
    setActionLabel(account.action_label || "");
    setDefaultCity(account.default_city || "");
    setCountry(account.country || "in");
    setTargetIndustries(account.target_industries || "");
    setTargetCompanySize(account.target_company_size || "");
    setMonthlyLeadGoal(account.monthly_lead_goal || 25);
    setOutreachTone(account.outreach_tone || "friendly");
  }, [account]);

  useEffect(() => {
    let active = true;
    api("/api/onboarding/team")
      .then((res) => {
        if (active) setTeam(res.team || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function handleSelectTemplate(name) {
    const template = SPECIALTIES[name];
    if (!template) return;
    setSpecialty(name);
    setServiceOffer(template.service);
    setActionKeywords(template.kw);
    setActionLabel(template.label);
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const data = await api("/api/auth/profile", "POST", {
        account_type: accountType,
        company_name: companyName,
        contact_name: contactName,
        job_title: jobTitle,
        phone,
        company_size: companySize,
        industry,
        company_website: companyWebsite,
        specialty,
        service_offer: serviceOffer,
        action_keywords: actionKeywords,
        action_label: actionLabel,
        default_city: defaultCity,
        country,
        target_industries: targetIndustries,
        target_company_size: targetCompanySize,
        monthly_lead_goal: Number(monthlyLeadGoal) || 25,
        outreach_tone: outreachTone,
      });
      onAccountUpdated(data.account);
      onToast("Workspace settings saved", "ok");
    } catch (err) {
      onToast(err.message, "err");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleInvite(e) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      const res = await api("/api/onboarding/team", "POST", {
        name: inviteName.trim(),
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      setTeam(res.team || []);
      setInviteName("");
      setInviteEmail("");
      onToast(`Invited ${res.member?.email || "team member"}`, "ok");
    } catch (err) {
      onToast(err.message, "err");
    } finally {
      setInviting(false);
    }
  }

  async function handleRemoveMember(id) {
    try {
      const res = await api(`/api/onboarding/team/${id}`, "DELETE");
      setTeam(res.team || []);
      onToast("Removed team member", "ok");
    } catch (err) {
      onToast(err.message, "err");
    }
  }

  async function handlePassword(e) {
    e.preventDefault();
    setPwdErr("");
    setSavingPwd(true);
    try {
      await api("/api/auth/password", "POST", { current_password: curPwd, new_password: newPwd });
      setCurPwd("");
      setNewPwd("");
      onToast("Password updated", "ok");
    } catch (err) {
      setPwdErr(err.message);
    } finally {
      setSavingPwd(false);
    }
  }

  async function handleDelete(e) {
    e.preventDefault();
    setDelErr("");
    setDeleting(true);
    try {
      await api("/api/auth/account", "DELETE", { password: delPwd });
      onAccountDeleted();
    } catch (err) {
      setDelErr(err.message);
    } finally {
      setDeleting(false);
    }
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

  const tierLabel =
    accountType === "enterprise" ? "Enterprise" : accountType === "freelancer" ? "Freelancer" : "Company / Agency";

  return (
    <div className="animate-enter space-y-5">
      {/* Workspace Header Card + Horizontal Navigation Tabs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-base font-extrabold text-white shadow-md shadow-indigo-500/20">
              {(companyName || "SS").slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {companyName || "Your Workspace"}
                </h2>
                <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                  {tierLabel}
                </span>
                {account?.onboarding_completed ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    Setup complete
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                    Setup step {account?.onboarding_step || 1}/4
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                {account?.email}
                {industry ? ` · ${industry}` : ""}
                {companySize ? ` · ${companySize}` : ""}
              </p>
            </div>
          </div>

          {onOpenOnboarding && (
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              <Rocket className="h-3.5 w-3.5" />
              {account?.onboarding_completed ? "Re-run Setup Wizard" : "Continue Setup Wizard"}
            </button>
          )}
        </div>

        {/* Clean Segmented Tabs */}
        <div className="mt-5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3.5 dark:border-zinc-800" role="tablist">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/20"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {tab.id === "team" && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
                    }`}
                  >
                    {team.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Tab 1: Organization & Target ICP */}
      {activeTab === "organization" && (
        <form
          onSubmit={handleSaveProfile}
          className="animate-enter space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-zinc-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Organization &amp; Target ICP</h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                Manage your organization details, primary contact, buyer profile, and Gemini outreach voice.
              </p>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingProfile ? "Saving…" : "Save Changes"}
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Workspace tier</label>
              <select value={accountType} onChange={(e) => setAccountType(e.target.value)} className={inputCls}>
                <option value="company">Company / Agency</option>
                <option value="enterprise">Enterprise Organization</option>
                <option value="freelancer">Freelancer / Solo</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Organization / display name
              </label>
              <input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Industry</label>
              <select value={industry} onChange={(e) => setIndustry(e.target.value)} className={inputCls}>
                <option value="">Select industry…</option>
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Company size</label>
              <select value={companySize} onChange={(e) => setCompanySize(e.target.value)} className={inputCls}>
                <option value="">Select size…</option>
                {COMPANY_SIZES.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Contact name</label>
              <input value={contactName} onChange={(e) => setContactName(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Job title</label>
              <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Website</label>
              <input value={companyWebsite} onChange={(e) => setCompanyWebsite(e.target.value)} placeholder="https://" className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                WhatsApp / Phone <span className="font-normal text-slate-400">(for mobile reports)</span>
              </label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98200 12345" className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Monthly lead goal</label>
              <input
                type="number"
                min={1}
                max={10000}
                value={monthlyLeadGoal}
                onChange={(e) => setMonthlyLeadGoal(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Target industries</label>
              <input value={targetIndustries} onChange={(e) => setTargetIndustries(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Target buyer size</label>
              <select value={targetCompanySize} onChange={(e) => setTargetCompanySize(e.target.value)} className={inputCls}>
                <option value="">Any size…</option>
                {TARGET_COMPANY_SIZES.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                AI outreach opener tone
              </label>
              <select value={outreachTone} onChange={(e) => setOutreachTone(e.target.value)} className={inputCls}>
                {TONE_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      )}

      {/* Tab 2: Search Signals & Templates */}
      {activeTab === "signals" && (
        <form onSubmit={handleSaveProfile} className="animate-enter space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-zinc-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Service Blueprint Templates</h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                  Pick a ready-made blueprint to auto-fill your offer, signal keywords, and report framing.
                </p>
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                {savingProfile ? "Saving…" : "Save Search Defaults"}
              </button>
            </div>

            <TemplatePicker selected={specialty} onSelect={handleSelectTemplate} columns={4} />
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Customize Offer &amp; Signal Rules</h4>
              <p className="mt-0.5 mb-4 text-xs text-slate-500 dark:text-zinc-400">
                Tailor the wording and default location used in Find Projects and Gemini outreach drafts.
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Specialty name
                  </label>
                  <input value={specialty} onChange={(e) => setSpecialty(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Signal name in reports
                  </label>
                  <input value={actionLabel} onChange={(e) => setActionLabel(e.target.value)} placeholder="online booking" className={inputCls} />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    What service do you offer?
                  </label>
                  <input value={serviceOffer} onChange={(e) => setServiceOffer(e.target.value)} className={inputCls} />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Feature keywords <span className="font-normal text-slate-400">(comma separated)</span>
                  </label>
                  <input value={actionKeywords} onChange={(e) => setActionKeywords(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Default city</label>
                  <input value={defaultCity} onChange={(e) => setDefaultCity(e.target.value)} placeholder="Mumbai" className={inputCls} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Country code</label>
                  <input maxLength={2} value={country} onChange={(e) => setCountry(e.target.value)} placeholder="in" className={inputCls} />
                </div>
              </div>
            </div>

            <aside className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 p-6 text-white shadow-sm dark:border-zinc-800">
              <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-indigo-500/20 blur-2xl" />
              <div className="relative space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                    <Sparkles className="h-3.5 w-3.5" /> Live Signal Preview
                  </span>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    Active Blueprint
                  </span>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3.5">
                  <div className="text-[11px] font-medium text-slate-400">Sample Search Default</div>
                  <div className="mt-1 flex items-center gap-2 text-sm font-bold text-white">
                    <Search className="h-4 w-4 text-indigo-400" />
                    <span className="truncate">
                      {SPECIALTIES[specialty]?.examplePrompt || `${targetIndustries.split(",")[0] || "local businesses"} in ${defaultCity || "Mumbai"}`}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Checks websites for
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {String(actionKeywords || "")
                      .split(",")
                      .map((k) => k.trim())
                      .filter(Boolean)
                      .map((kw) => (
                        <span
                          key={kw}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-100"
                        >
                          <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                          {kw}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="rounded-xl border border-indigo-400/20 bg-indigo-500/10 p-3.5 text-xs leading-relaxed text-slate-200">
                  <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                    Audit Flag Preview
                  </div>
                  “No <span className="font-semibold text-white">{actionLabel || "key feature"}</span> found on homepage — pitching{" "}
                  <span className="font-semibold text-white">{serviceOffer || "your service"}</span>.”
                </div>
              </div>
            </aside>
          </div>
        </form>
      )}

      {/* Tab 3: Team Seats */}
      {activeTab === "team" && (
        <div className="animate-enter rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="border-b border-slate-100 pb-4 dark:border-zinc-800">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Users className="h-4 w-4 text-indigo-500" /> Workspace Team Seats ({team.length})
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
              Invite company or enterprise colleagues and manage seat roles.
            </p>
          </div>

          <form onSubmit={handleInvite} className="mt-4 grid gap-2.5 sm:grid-cols-12">
            <input
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Full name"
              className={`${inputCls} sm:col-span-4`}
            />
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="colleague@company.com"
              className={`${inputCls} sm:col-span-4`}
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className={`${inputCls} sm:col-span-2`}
            >
              {TEAM_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={inviting}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 sm:col-span-2"
            >
              <UserPlus className="h-3.5 w-3.5" /> {inviting ? "Adding…" : "Invite"}
            </button>
          </form>

          <div className="mt-4 grid gap-2.5 lg:grid-cols-2">
            {team.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-3 dark:border-zinc-800 dark:bg-zinc-950/60"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                    {(m.name || m.email || "?").slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-900 dark:text-white">{m.name}</div>
                    <div className="flex items-center gap-1 truncate text-[11px] text-slate-500 dark:text-zinc-400">
                      <Mail className="h-3 w-3" /> {m.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-700 ring-1 ring-slate-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700">
                    {m.role}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      m.status === "active"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                    }`}
                  >
                    {m.status}
                  </span>
                  {m.email?.toLowerCase() !== account?.email?.toLowerCase() && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/60"
                      title="Remove team member"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Slack, Discord & Mobile Webhook Alerts */}
      {activeTab === "alerts" && (
        <div className="animate-enter">
          <IntegrationsPanel onToast={onToast} />
        </div>
      )}

      {/* Tab 5: Password & Account Danger Zone */}
      {activeTab === "security" && (
        <div className="animate-enter grid gap-5 lg:grid-cols-2">
          <form
            onSubmit={handlePassword}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
          >
            <h3 className="mb-1 text-base font-bold text-slate-900 dark:text-white">Change Password</h3>
            <p className="mb-4 text-xs text-slate-500 dark:text-zinc-400">
              Update your account sign-in credentials.
            </p>
            {pwdErr && (
              <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/60 dark:text-red-300">
                {pwdErr}
              </div>
            )}
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  Current password
                </label>
                <input type="password" required value={curPwd} onChange={(e) => setCurPwd(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  New password <span className="font-normal text-slate-400">(6+ chars)</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingPwd}
              className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingPwd ? "Updating…" : "Update Password"}
            </button>
          </form>

          <form
            onSubmit={handleDelete}
            className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm dark:border-red-500/30 dark:bg-zinc-900"
          >
            <h3 className="text-base font-bold text-red-600 dark:text-red-400">Delete Workspace Account</h3>
            <p className="mt-1 mb-4 text-xs text-slate-500 dark:text-zinc-400">
              Permanently deletes your organization profile, team seats, webhooks, saved projects, and search history.
            </p>
            {delErr && (
              <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/60 dark:text-red-300">
                {delErr}
              </div>
            )}
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Confirm your password to delete
            </label>
            <input
              type="password"
              required
              value={delPwd}
              onChange={(e) => setDelPwd(e.target.value)}
              placeholder="Enter your password"
              className={inputCls}
            />
            <button
              type="submit"
              disabled={deleting}
              className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-60"
            >
              {deleting ? "Deleting…" : "Delete Account Permanently"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
