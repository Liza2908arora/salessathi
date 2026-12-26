import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Globe,
  Mail,
  Moon,
  Phone,
  Rocket,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Target,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import TemplatePicker from "../components/TemplatePicker";
import WaveArcNode from "../components/WaveArcNode";
import {
  COMPANY_SIZES,
  INDUSTRIES,
  SPECIALTIES,
  TARGET_COMPANY_SIZES,
  TEAM_ROLES,
  TONE_OPTIONS,
  api,
} from "../lib/api";

const STEPS = [
  { id: 1, title: "Organization", subtitle: "Tier, size & contact profile", color: "#ec6e82", topArc: true, icon: Building2 },
  { id: 2, title: "Offer & Signals", subtitle: "What you sell & inspect", color: "#fbbf49", topArc: false, icon: Sliders },
  { id: 3, title: "Target ICP & Tone", subtitle: "Ideal buyers & AI voice", color: "#22a7ff", topArc: true, icon: Target },
  { id: 4, title: "Team & Launch", subtitle: "Invite seats & go live", color: "#854cff", topArc: false, icon: Rocket },
];

export default function OnboardingPage({ account, theme = "light", onToggleTheme, onComplete, onToast }) {
  const [step, setStep] = useState(Math.min(4, Math.max(1, account?.onboarding_step || 1)));
  const [saving, setSaving] = useState(false);

  // Step 1: Organization
  const [accountType, setAccountType] = useState(account?.account_type || "company");
  const [companyName, setCompanyName] = useState(account?.company_name || "");
  const [companySize, setCompanySize] = useState(account?.company_size || "11-50 employees");
  const [industry, setIndustry] = useState(account?.industry || "Digital Marketing & Creative Agency");
  const [companyWebsite, setCompanyWebsite] = useState(account?.company_website || "");
  const [contactName, setContactName] = useState(account?.contact_name || "");
  const [jobTitle, setJobTitle] = useState(account?.job_title || "");
  const [phone, setPhone] = useState(account?.phone || "");

  // Step 2: Offer & Signals
  const [specialty, setSpecialty] = useState(account?.specialty || "Web Design & Redesign");
  const [serviceOffer, setServiceOffer] = useState(
    account?.service_offer || SPECIALTIES["Web Design & Redesign"].service
  );
  const [actionKeywords, setActionKeywords] = useState(
    account?.action_keywords || SPECIALTIES["Web Design & Redesign"].kw
  );
  const [actionLabel, setActionLabel] = useState(
    account?.action_label || SPECIALTIES["Web Design & Redesign"].label
  );

  // Step 3: Target ICP & AI Tone
  const [defaultCity, setDefaultCity] = useState(account?.default_city || "Mumbai");
  const [country, setCountry] = useState(account?.country || "in");
  const [targetIndustries, setTargetIndustries] = useState(
    account?.target_industries || "Dental clinics, boutiques, architecture studios"
  );
  const [targetCompanySize, setTargetCompanySize] = useState(
    account?.target_company_size || TARGET_COMPANY_SIZES[0]
  );
  const [monthlyLeadGoal, setMonthlyLeadGoal] = useState(account?.monthly_lead_goal || 50);
  const [outreachTone, setOutreachTone] = useState(account?.outreach_tone || "consultative");

  // Step 4: Team seats
  const [team, setTeam] = useState([]);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    let active = true;
    api("/api/onboarding")
      .then((res) => {
        if (!active) return;
        const a = res.account || account;
        if (a) {
          setAccountType(a.account_type || "company");
          setCompanyName(a.company_name || "");
          setCompanySize(a.company_size || (a.account_type === "freelancer" ? "Solo / 1 person" : "11-50 employees"));
          setIndustry(a.industry || "Digital Marketing & Creative Agency");
          setCompanyWebsite(a.company_website || "");
          setContactName(a.contact_name || "");
          setJobTitle(a.job_title || "");
          setPhone(a.phone || "");
          if (a.specialty) setSpecialty(a.specialty);
          if (a.service_offer) setServiceOffer(a.service_offer);
          if (a.action_keywords) setActionKeywords(a.action_keywords);
          if (a.action_label) setActionLabel(a.action_label);
          if (a.default_city) setDefaultCity(a.default_city);
          if (a.country) setCountry(a.country);
          if (a.target_industries) setTargetIndustries(a.target_industries);
          if (a.target_company_size) setTargetCompanySize(a.target_company_size);
          if (a.monthly_lead_goal) setMonthlyLeadGoal(a.monthly_lead_goal);
          if (a.outreach_tone) setOutreachTone(a.outreach_tone);
        }
        setTeam(res.team || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function selectTemplate(name) {
    const t = SPECIALTIES[name];
    if (!t) return;
    setSpecialty(name);
    setServiceOffer(t.service);
    setActionKeywords(t.kw);
    setActionLabel(t.label);
  }

  const previewSample = useMemo(() => {
    const sampleBiz = targetIndustries.split(",")[0]?.trim() || "local businesses";
    const city = defaultCity.trim() || "Mumbai";
    const toneLine =
      outreachTone === "executive"
        ? `We help ${sampleBiz} capture missed inbound revenue with ${serviceOffer || "modern web upgrades"}. Open to a 10-minute review this week?`
        : outreachTone === "consultative"
          ? `While reviewing ${sampleBiz} in ${city}, we noticed ${actionLabel || "key conversion flow"} isn't active on the homepage — adding ${serviceOffer || "this upgrade"} typically lifts inquiries.`
          : `Hi team! We noticed your ${sampleBiz} site in ${city} doesn't show ${actionLabel || "key features"} yet. Would you be open to a quick idea on ${serviceOffer || "adding it"}?`;
    return {
      query: `${sampleBiz} in ${city} (${country.toUpperCase()})`,
      opener: toneLine,
    };
  }, [targetIndustries, defaultCity, country, outreachTone, serviceOffer, actionLabel]);

  async function persistStep(nextStep, completeNow = false) {
    setSaving(true);
    try {
      const payload = {
        step: nextStep,
        completed: completeNow ? true : undefined,
        account_type: accountType,
        company_name: companyName.trim() || account?.company_name,
        company_size: accountType === "freelancer" ? "Solo / 1 person" : companySize,
        industry,
        company_website: companyWebsite.trim(),
        contact_name: contactName.trim(),
        job_title: jobTitle.trim(),
        phone: phone.trim(),
        specialty,
        service_offer: serviceOffer.trim(),
        action_keywords: actionKeywords.trim(),
        action_label: actionLabel.trim(),
        default_city: defaultCity.trim(),
        country: country.trim().toLowerCase() || "in",
        target_industries: targetIndustries.trim(),
        target_company_size: targetCompanySize,
        monthly_lead_goal: Number(monthlyLeadGoal) || 25,
        outreach_tone: outreachTone,
      };
      const res = await api("/api/onboarding", "POST", payload);
      if (completeNow) {
        onToast?.("Workspace setup complete — welcome to Sales War-Room!", "ok");
        onComplete?.(res.account);
      } else {
        setStep(nextStep);
      }
    } catch (err) {
      onToast?.(err.message, "err");
    } finally {
      setSaving(false);
    }
  }

  async function handleSkip() {
    setSaving(true);
    try {
      const res = await api("/api/onboarding/skip", "POST");
      onToast?.("Workspace ready — you can customize onboarding anytime in Settings.", "ok");
      onComplete?.(res.account);
    } catch (err) {
      onToast?.(err.message, "err");
    } finally {
      setSaving(false);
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
      onToast?.(`Added ${res.member?.email || "team member"} to workspace`, "ok");
    } catch (err) {
      onToast?.(err.message, "err");
    } finally {
      setInviting(false);
    }
  }

  async function handleRemoveMember(id) {
    try {
      const res = await api(`/api/onboarding/team/${id}`, "DELETE");
      setTeam(res.team || []);
      onToast?.("Removed workspace seat", "ok");
    } catch (err) {
      onToast?.(err.message, "err");
    }
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8 dark:bg-[#090d16] dark:text-zinc-100">
      <div className="mx-auto w-full max-w-[1440px] space-y-6">
        {/* Header bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <span className="hidden rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 sm:inline-flex dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
              Enterprise Workspace Setup
            </span>
          </div>
          <div className="flex items-center gap-3">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle theme"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>
            )}
            <button
              type="button"
              onClick={handleSkip}
              disabled={saving}
              className="text-xs font-semibold text-slate-500 transition hover:text-slate-900 disabled:opacity-50 dark:text-zinc-400 dark:hover:text-white"
            >
              Skip to dashboard →
            </button>
          </div>
        </div>

        {/* 4-Stage S-Wave Onboarding Pipeline */}
        <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900/90">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Onboarding Pipeline</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Click any stage along the pipeline to review or configure your workspace setup
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
              Stage {step} of {STEPS.length} · {Math.round((step / STEPS.length) * 100)}%
            </span>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="mx-auto grid min-w-[620px] grid-cols-4 gap-2 pt-2 pb-1">
              {STEPS.map((s, idx) => {
                const active = step === s.id;
                const done = step > s.id;
                const dimmed = step < s.id;
                return (
                  <WaveArcNode
                    key={s.id}
                    index={idx}
                    color={s.color}
                    topArc={s.topArc}
                    active={active}
                    done={done}
                    dimmed={dimmed}
                    icon={s.icon}
                    onClick={() => setStep(s.id)}
                    headerContent={
                      <div className="flex flex-wrap items-center justify-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                        <span>
                          {s.id}. {s.title}
                        </span>
                        <span
                          style={{ backgroundColor: done ? "#10b981" : active ? s.color : undefined }}
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                            done || active
                              ? "text-white"
                              : "bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400"
                          }`}
                        >
                          {done ? "Done" : active ? "Active" : "Next"}
                        </span>
                      </div>
                    }
                    footerContent={
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-zinc-400">
                        {s.subtitle}
                      </p>
                    }
                  />
                );
              })}
            </div>
          </div>
        </section>

        {/* Main Workspace Card */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-slate-200/50 sm:p-7 lg:col-span-8 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-none">
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Building2 className="h-3.5 w-3.5" /> Step 1 of 4
                  </span>
                  <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    Tell us about your organization
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
                    Configure workspace tier, industry, and primary contact details for branded reports & outreach.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Workspace tier
                  </label>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {[
                      { id: "freelancer", title: "Freelancer", desc: "Solo consultant", icon: Briefcase },
                      { id: "company", title: "Company / Agency", desc: "2-50 team seats", icon: Building2 },
                      { id: "enterprise", title: "Enterprise", desc: "Multi-team org", icon: ShieldCheck },
                    ].map((tier) => {
                      const TierIcon = tier.icon;
                      const selected = accountType === tier.id;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => setAccountType(tier.id)}
                          className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                            selected
                              ? "border-indigo-500 bg-indigo-50/80 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-500/15"
                              : "border-slate-200 hover:border-slate-300 dark:border-zinc-700 dark:hover:border-zinc-600"
                          }`}
                        >
                          <TierIcon
                            className={`mt-0.5 h-4 w-4 shrink-0 ${selected ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400"}`}
                          />
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white">{tier.title}</div>
                            <div className="text-[11px] text-slate-500 dark:text-zinc-400">{tier.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Organization / display name
                    </label>
                    <input
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Acme Digital Labs"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Primary industry
                    </label>
                    <select value={industry} onChange={(e) => setIndustry(e.target.value)} className={inputCls}>
                      {INDUSTRIES.map((ind) => (
                        <option key={ind} value={ind}>
                          {ind}
                        </option>
                      ))}
                    </select>
                  </div>
                  {accountType !== "freelancer" && (
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                        Company size
                      </label>
                      <select value={companySize} onChange={(e) => setCompanySize(e.target.value)} className={inputCls}>
                        {COMPANY_SIZES.filter((s) => !s.startsWith("Solo")).map((sz) => (
                          <option key={sz} value={sz}>
                            {sz}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Company website <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <div className="relative">
                      <Globe className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
                      <input
                        value={companyWebsite}
                        onChange={(e) => setCompanyWebsite(e.target.value)}
                        placeholder="https://acmedigital.io"
                        className={`${inputCls} pl-9`}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Your full name
                    </label>
                    <input
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Rohan Mehta"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Role / job title
                    </label>
                    <input
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="Head of Growth"
                      className={inputCls}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Direct phone / WhatsApp <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98200 12345"
                        className={`${inputCls} pl-9`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Sliders className="h-3.5 w-3.5" /> Step 2 of 4
                  </span>
                  <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    Configure your offer & buying signals
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
                    Pick a proven blueprint or customize the exact website signals Sales War-Room checks for every lead.
                  </p>
                </div>

                <div>
                  <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Service blueprint
                  </span>
                  <TemplatePicker selected={specialty} onSelect={selectTemplate} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      What service do you pitch?
                    </label>
                    <input
                      value={serviceOffer}
                      onChange={(e) => setServiceOffer(e.target.value)}
                      placeholder="a modern mobile-friendly website"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Keywords showing they already have it
                    </label>
                    <input
                      value={actionKeywords}
                      onChange={(e) => setActionKeywords(e.target.value)}
                      placeholder="book, appointment, schedule"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Signal label in reports
                    </label>
                    <input
                      value={actionLabel}
                      onChange={(e) => setActionLabel(e.target.value)}
                      placeholder="online booking"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Target className="h-3.5 w-3.5" /> Step 3 of 4
                  </span>
                  <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    Target ICP, volume goals & AI tone
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
                    Define your ideal customer market and how Gemini drafts every outbound conversation starter.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Target industries
                    </label>
                    <input
                      value={targetIndustries}
                      onChange={(e) => setTargetIndustries(e.target.value)}
                      placeholder="Dental clinics, boutiques, architecture studios"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Target buyer size
                    </label>
                    <select
                      value={targetCompanySize}
                      onChange={(e) => setTargetCompanySize(e.target.value)}
                      className={inputCls}
                    >
                      {TARGET_COMPANY_SIZES.map((sz) => (
                        <option key={sz} value={sz}>
                          {sz}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Primary target city / region
                    </label>
                    <input
                      value={defaultCity}
                      onChange={(e) => setDefaultCity(e.target.value)}
                      placeholder="Mumbai"
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                        Country
                      </label>
                      <input
                        maxLength={2}
                        value={country}
                        onChange={(e) => setCountry(e.target.value.toLowerCase())}
                        placeholder="in"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                        Monthly lead goal
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={5000}
                        value={monthlyLeadGoal}
                        onChange={(e) => setMonthlyLeadGoal(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    AI outreach tone
                  </label>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {TONE_OPTIONS.map((t) => {
                      const active = outreachTone === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setOutreachTone(t.id)}
                          className={`rounded-xl border p-3 text-left transition ${
                            active
                              ? "border-indigo-500 bg-indigo-50/80 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-500/15"
                              : "border-slate-200 hover:border-slate-300 dark:border-zinc-700 dark:hover:border-zinc-600"
                          }`}
                        >
                          <div className="text-xs font-bold text-slate-900 dark:text-white">{t.label}</div>
                          <div className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-zinc-400">
                            {t.hint}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Users className="h-3.5 w-3.5" /> Step 4 of 4
                  </span>
                  <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    Invite your team & launch workspace
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
                    Provision seats for account executives, SDRs, or managers — or launch right away and invite later.
                  </p>
                </div>

                <form onSubmit={handleInvite} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50">
                  <div className="mb-2.5 text-xs font-bold text-slate-700 dark:text-zinc-300">Add a team seat</div>
                  <div className="grid gap-2.5 sm:grid-cols-12">
                    <input
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                      placeholder="Teammate name"
                      className={`${inputCls} sm:col-span-4`}
                    />
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="teammate@company.com"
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
                      disabled={inviting || !inviteEmail.trim()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50 sm:col-span-2 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    Workspace members ({team.length})
                  </div>
                  {team.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/80"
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
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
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
                            title="Remove member"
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

            {/* Navigation Footer */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-zinc-800">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
              ) : (
                <span className="text-xs text-slate-400">All fields sync cleanly to your profile</span>
              )}

              {step < 4 ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistStep(step + 1, false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-105 disabled:opacity-60"
                >
                  {saving ? "Saving…" : "Save & Continue"} <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistStep(4, true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-emerald-500/20 transition hover:brightness-105 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {saving ? "Launching…" : "Launch Sales War-Room"}
                </button>
              )}
            </div>
          </div>

          {/* Right Live Preview Rail */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Live Workspace Preview
                </span>
                <Sparkles className="h-4 w-4 text-indigo-500" />
              </div>

              <div className="mt-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-zinc-950">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {companyName || "Your Organization"}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                  {accountType === "enterprise" ? "Enterprise" : accountType === "freelancer" ? "Freelancer" : "Company"}{" "}
                  · {industry}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800">
                    Goal: {monthlyLeadGoal || 25} leads/mo
                  </span>
                  <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800">
                    {team.length || 1} seat{team.length === 1 ? "" : "s"}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 text-xs">
                <div>
                  <div className="text-[11px] font-semibold text-slate-400">Default search</div>
                  <div className="mt-0.5 font-medium text-slate-800 dark:text-zinc-200">{previewSample.query}</div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-400">Signal check</div>
                  <div className="mt-0.5 text-slate-700 dark:text-zinc-300">
                    Missing <span className="font-semibold text-indigo-600 dark:text-indigo-400">{actionLabel}</span>{" "}
                    or outdated site
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-400">Sample Gemini opener ({outreachTone})</div>
                  <p className="mt-1 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-[11px] leading-relaxed text-slate-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-zinc-300">
                    “{previewSample.opener}”
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
