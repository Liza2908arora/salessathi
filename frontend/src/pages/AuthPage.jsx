import { useState } from "react";
import { Building2, Check, Eye, EyeOff, Moon, Search, ShieldCheck, Sparkles, Sun, TrendingUp, UserCheck } from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import Pip from "../components/Pip";
import { api } from "../lib/api";

function PasswordInput({ id, value, onChange, placeholder = "••••••••", required = true, minLength }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        required={required}
        minLength={minLength}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Hide password" : "Show password"}
        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export default function AuthPage({ mode, onSwitchMode, onBackHome, onSuccess, theme, onToggleTheme }) {
  const isReg = mode === "register";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register state
  const [accountType, setAccountType] = useState("company");
  const [companyName, setCompanyName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  function switchAuthMode(nextMode) {
    setError("");
    onSwitchMode(nextMode);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api("/api/auth/login", "POST", { email: loginEmail, password: loginPassword });
      await onSuccess(data.account, `Signed in as ${data.account.company_name}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api("/api/auth/register", "POST", {
        account_type: accountType,
        company_name: companyName,
        email: regEmail,
        password: regPassword,
      });
      await onSuccess(data.account, `Welcome, ${data.account.company_name}!`, "onboarding");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[radial-gradient(900px_420px_at_50%_-80px,rgba(79,70,229,0.10),transparent_70%)] px-5 py-6 dark:bg-[radial-gradient(900px_420px_at_50%_-80px,rgba(99,102,241,0.16),transparent_70%)]">
      <div className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(99,102,241,0.16)_1px,transparent_1px)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)] dark:opacity-30" />
      <div className="pointer-events-none absolute left-[8%] top-28 h-24 w-24 rounded-full bg-sky-300/20 blur-3xl animate-float dark:bg-sky-500/10" />
      <div className="pointer-events-none absolute bottom-16 right-[8%] h-32 w-32 rounded-full bg-violet-300/20 blur-3xl animate-float [animation-delay:-2s] dark:bg-violet-500/10" />
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo />
          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="hidden rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-xs font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700 sm:inline-flex dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-300"
            >
              ← Overview
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      <main
        key={mode}
        className="animate-step-enter relative z-10 mx-auto my-5 grid w-full max-w-6xl items-center gap-6 lg:my-8 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-12"
      >
        <div className="order-2 lg:order-1">
          <div className="relative isolate space-y-6 overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/80 to-sky-50/80 p-6 shadow-xl shadow-indigo-950/5 sm:p-8 dark:border-zinc-800 dark:from-zinc-900 dark:via-indigo-950/70 dark:to-zinc-900">
            <div className="orb-drift pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-indigo-300/30 blur-3xl dark:bg-indigo-500/15" />
            <div className="orb-drift pointer-events-none absolute -bottom-24 -left-16 h-48 w-48 rounded-full bg-sky-300/30 blur-3xl [animation-delay:-4.5s] dark:bg-sky-500/10" />
            <div className="relative z-10 space-y-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-gradient-to-r from-orange-50 to-pink-50 px-3 py-1 text-xs font-extrabold text-orange-700 shadow-sm dark:border-orange-500/30 dark:from-orange-500/15 dark:to-pink-500/15 dark:text-orange-300">
                <Sparkles className="h-3.5 w-3.5 text-orange-500" />
                Lead Engine + Done-For-You Growth Campaigns
              </span>
              <div>
                <h1 className="max-w-xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-[44px] sm:leading-[1.08] dark:text-white">
                  Turn cold local businesses into{" "}
                  <span className="gradient-text-flow bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-500 bg-clip-text text-transparent">
                    booked, paying clients.
                  </span>
                </h1>
                <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-600 dark:text-zinc-300">
                  Discover high-intent businesses missing key website features, pitch them with signal-verified openers, and unlock done-for-you ad campaigns when you want to scale faster.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { val: "10x", lbl: "Faster Prospecting" },
                  { val: "7+", lbl: "Live Site Signals" },
                  { val: "Ads Pack", lbl: "Done-For-You Option" },
                ].map((m) => (
                  <div
                    key={m.lbl}
                    className="rounded-2xl border border-white/80 bg-white/80 px-3 py-2.5 text-center shadow-sm dark:border-zinc-700/70 dark:bg-zinc-900/70"
                  >
                    <div className="text-base font-extrabold text-indigo-700 dark:text-indigo-300">{m.val}</div>
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">{m.lbl}</div>
                  </div>
                ))}
              </div>

              <ul className="grid gap-3 pt-1">
                {[
                  { icon: Search, title: "Find high-intent buyers", desc: "Search Google Maps & Web, then audit websites automatically for conversion gaps." },
                  { icon: Sparkles, title: "Launch ad & campaign packs", desc: "Preview AI campaign blueprints or book our team to build your ads & funnel." },
                  { icon: TrendingUp, title: "Close deals in one CRM", desc: "Track every prospect from New → Contacted → Replied → Won with live metrics." },
                ].map(({ icon: Icon, title, desc }) => (
                  <li key={title} className="flex items-start gap-3 rounded-2xl border border-white/80 bg-white/75 p-3 shadow-sm dark:border-zinc-700/70 dark:bg-zinc-900/60">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/20">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-zinc-100">{title}</div>
                      <div className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">{desc}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div
          className="animate-enter order-1 rounded-3xl border border-slate-200 border-t-4 border-t-indigo-600 bg-white p-5 shadow-2xl shadow-indigo-950/10 sm:p-7 lg:order-2 dark:border-zinc-800 dark:border-t-indigo-500 dark:bg-[#0c111e] dark:shadow-black/40"
        >
          <div className="mb-5 grid grid-cols-2 rounded-xl border border-slate-200/80 bg-slate-50/90 p-1 text-xs font-bold dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => switchAuthMode("login")}
              className={`rounded-lg py-2 transition ${
                !isReg
                  ? "bg-white text-slate-950 shadow-sm dark:bg-zinc-800 dark:text-white"
                  : "text-slate-500 hover:text-slate-800 dark:text-zinc-400"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => switchAuthMode("register")}
              className={`rounded-lg py-2 transition ${
                isReg
                  ? "bg-white text-slate-950 shadow-sm dark:bg-zinc-800 dark:text-white"
                  : "text-slate-500 hover:text-slate-800 dark:text-zinc-400"
              }`}
            >
              Create account
            </button>
          </div>
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-950/60 dark:text-red-300">
              {error}
            </div>
          )}

          {!isReg ? (
            <div>
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Sign in to your portal</h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
                    Enter your work email and password to continue.
                  </p>
                </div>
                <Pip pose="guide" className="w-20 shrink-0" />
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="loginEmail" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Work email
                  </label>
                  <input
                    id="loginEmail"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="hello@pixelcraft.in"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>

                <div>
                  <label htmlFor="loginPassword" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Password
                  </label>
                  <PasswordInput
                    id="loginPassword"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="sales-cta w-full rounded-xl py-2.5 text-sm font-bold text-white shadow-sm disabled:opacity-60"
                >
                  {busy ? "Signing in…" : "Sign in to Sales War-Room"}
                </button>
              </form>

              <div className="mt-5 border-t border-slate-200 pt-4 text-center text-sm text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
                New to Sales War-Room?{" "}
                <button
                  type="button"
                  onClick={() => switchAuthMode("register")}
                  className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Create an account
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-6 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
                      Create your account
                    </span>
                  </div>
                  <h2 className="text-[28px] font-extrabold leading-tight tracking-tight text-slate-950 dark:text-white">
                    Let’s set up your workspace
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-zinc-400">
                    Create your account first. You can set up your lead profile next, or skip it for now.
                  </p>
                </div>
                <Pip pose="hello" className="w-24 shrink-0" />
              </div>

              <form onSubmit={handleRegister}>
                  <div className="space-y-4">
                    <fieldset>
                      <legend className="mb-2 block text-xs font-bold text-slate-700 dark:text-zinc-300">
                        How do you work?
                      </legend>
                      <div className="grid gap-2.5 sm:grid-cols-3">
                        {[
                          { id: "freelancer", title: "Freelancer", sub: "Independent pro", icon: UserCheck },
                          { id: "company", title: "Company", sub: "Studio or agency", icon: Building2 },
                          { id: "enterprise", title: "Enterprise", sub: "Multi-team org", icon: ShieldCheck },
                        ].map(({ id, title, sub, icon: Icon }) => {
                          const active = accountType === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setAccountType(id)}
                              className={`relative flex min-h-[74px] items-center gap-3 rounded-2xl border p-3 text-left transition duration-200 ${
                                active
                                  ? "border-indigo-500 bg-indigo-50/80 text-indigo-800 ring-2 ring-indigo-500/10 dark:border-indigo-400 dark:bg-indigo-500/12 dark:text-indigo-200"
                                  : "border-slate-200 bg-white text-slate-700 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md hover:shadow-slate-200/50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-600"
                              }`}
                            >
                              <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                  active
                                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20"
                                    : "bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400"
                                }`}
                              >
                                <Icon className="h-4 w-4" />
                              </span>
                              <span className="min-w-0">
                                <span className="block text-xs font-extrabold">{title}</span>
                                <span className="mt-0.5 block text-[10px] font-medium opacity-65">{sub}</span>
                              </span>
                              {active && (
                                <span className="absolute right-2.5 top-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-white">
                                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    <div>
                      <label htmlFor="regCompany" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                        {accountType === "freelancer"
                          ? "Freelancer / Brand name"
                          : accountType === "enterprise"
                            ? "Organization / Enterprise name"
                            : "Company / Agency name"}
                      </label>
                      <input
                        id="regCompany"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder={
                          accountType === "freelancer"
                            ? "Aarav Web Studio"
                            : accountType === "enterprise"
                              ? "Apex Global Digital"
                              : "PixelCraft Studio"
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="regEmail" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                          Work email
                        </label>
                        <input
                          id="regEmail"
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="hello@pixelcraft.in"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </div>
                      <div>
                        <label htmlFor="regPassword" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                          Password <span className="font-normal text-slate-400">(6+ chars)</span>
                        </label>
                        <PasswordInput
                          id="regPassword"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          minLength={6}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="sales-cta group flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 disabled:opacity-60"
                    >
                      {busy ? "Creating account…" : "Launch my workspace"}
                      {!busy && <span className="transition-transform group-hover:translate-x-1">→</span>}
                    </button>
                  </div>
              </form>

              <div className="mt-5 border-t border-slate-200 pt-4 text-center text-sm text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchAuthMode("login")}
                  className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Sign in
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="relative z-10 text-center text-xs text-slate-400 dark:text-zinc-500">
        Sales Saathi · AI Client Acquisition &amp; Branded Website Audit Platform
      </footer>
    </div>
  );
}
