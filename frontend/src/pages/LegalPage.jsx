import { ArrowLeft, ArrowRight, FileText, Moon, RefreshCw, ShieldCheck, Sun } from "lucide-react";
import BrandLogo from "../components/BrandLogo";

const DOCS = {
  terms: {
    id: "terms",
    title: "Terms of Service",
    subtitle: "Usage guidelines, workspace credits, and service scope for Sales Saathi.",
    icon: FileText,
    updated: "Last updated: December 2026",
    sections: [
      {
        heading: "1. Platform Scope & Eligibility",
        body: "Sales Saathi ('Sales War-Room') provides AI-assisted local business discovery, automated website conversion audits, shareable prospect audit reports, CRM pipeline management, and optional Growth & Ads campaign blueprints for agencies, studios, and freelancers.",
      },
      {
        heading: "2. Acceptable Use & Fair Website Auditing",
        body: "You agree to use Sales Saathi strictly for legitimate B2B prospecting and client outreach. Automated website audits check publicly accessible homepage metadata using polite rate limits and a verifiable contact User-Agent. You are responsible for complying with applicable anti-spam, privacy, and outreach laws (such as CAN-SPAM, GDPR, or local telecom regulations) in your region.",
      },
      {
        heading: "3. Subscriptions, Credits & Add-On Packages",
        body: "Monthly and annual server plans allocate monthly lead discovery credits and workspace seats as displayed in Growth & Ads Studio. Unused monthly discovery credits reset each billing cycle. Fixed-scope Marketing & Ads Packs (such as Growth Strategy Blueprint or Paid Ads Launch Pack) include deliverables scoped over 3–7 business days from intake confirmation.",
      },
      {
        heading: "4. Account Responsibility",
        body: "You are responsible for safeguarding your workspace credentials and any third-party API keys or webhook URLs (Slack, Discord, CRM webhooks) connected to your account.",
      },
    ],
  },
  privacy: {
    id: "privacy",
    title: "Privacy Policy",
    subtitle: "How Sales Saathi handles account data, session cookies, and prospect records.",
    icon: ShieldCheck,
    updated: "Last updated: December 2026",
    sections: [
      {
        heading: "1. Information We Collect",
        body: "When you enroll, we store your workspace profile details (name, email, agency/company name, service offer, target niche, and city) along with the leads, notes, audit reports, and campaign orders you create inside your War-Room.",
      },
      {
        heading: "2. Authentication & Session Cookies",
        body: "Sales Saathi uses an HTTP-only session cookie (ls_session) strictly for workspace authentication and security. We do not sell your workspace data or client pipeline lists to third-party data brokers.",
      },
      {
        heading: "3. Third-Party Processors",
        body: "Search queries, AI copy generation, and payments are processed through configured providers (such as Serper for search results, Google Gemini for query planning/copy, and Razorpay or Stripe for payment checkout). Payment card and UPI details are handled directly by Razorpay or Stripe and are never stored on Sales Saathi servers.",
      },
      {
        heading: "4. Data Deletion",
        body: "You may update your profile or permanently delete your workspace account and associated pipeline data at any time from War-Room Settings.",
      },
    ],
  },
  refund: {
    id: "refund",
    title: "Refund & Cancellation Policy",
    subtitle: "Clear rules for SaaS subscriptions and fixed-scope Marketing & Ads packs.",
    icon: RefreshCw,
    updated: "Last updated: December 2026",
    sections: [
      {
        heading: "1. Monthly & Annual Server Plans",
        body: "You may cancel or change your subscription plan at any time. Cancellations stop future renewals immediately while preserving access through the end of the active billing period. If a billing error or duplicate charge occurs, contact support within 7 days for a full refund.",
      },
      {
        heading: "2. Unused Plan Refunds",
        body: "New starter or growth subscriptions with zero or minimal credit usage may request a full refund within 7 days of initial purchase.",
      },
      {
        heading: "3. Marketing & Ads Add-On Packs",
        body: "Because Strategy Blueprints, Paid Ads Launch Packs, and Done-For-You Retainers involve custom agency work and campaign creative production, add-on orders are eligible for a 100% refund prior to kickoff/delivery, or a prorated refund if cancelled before final creative delivery.",
      },
      {
        heading: "4. How to Request a Refund",
        body: "Email your workspace email address and transaction/order reference ID to support@salessaathi.com. Approved refunds are processed back to the original payment method within 5–7 business days.",
      },
    ],
  },
};

export default function LegalPage({
  doc = "terms",
  account = null,
  theme = "light",
  onToggleTheme,
  onSelectDoc,
  onBackHome,
  onOpenDashboard,
}) {
  const active = DOCS[doc] || DOCS.terms;
  const Icon = active.icon;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070a12] dark:text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-zinc-800 dark:bg-[#070a12]/90">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <button type="button" onClick={onBackHome} className="text-left">
            <BrandLogo size="small" />
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </button>

            {account && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="sales-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm"
              >
                War-Room
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap gap-2">
          {Object.values(DOCS).map((item) => {
            const isCurrent = item.id === active.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectDoc?.(item.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  isCurrent
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                }`}
              >
                {item.title}
              </button>
            );
          })}
        </div>

        <article className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-start gap-3.5 border-b border-slate-100 pb-6 dark:border-zinc-800">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                {active.title}
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">{active.subtitle}</p>
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                {active.updated}
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-7">
            {active.sections.map((sec) => (
              <section key={sec.heading}>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">{sec.heading}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">{sec.body}</p>
              </section>
            ))}
          </div>
        </article>
      </main>
    </div>
  );
}
