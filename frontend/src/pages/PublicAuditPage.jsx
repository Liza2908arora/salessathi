import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  Globe,
  Mail,
  MessageCircle,
  Phone,
  Printer,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import LogoLoader from "../components/LogoLoader";
import { api } from "../lib/api";

function explainSignal(reason) {
  const r = String(reason || "").toLowerCase();
  if (r.includes("no website") || r.includes("website not found")) {
    return {
      impact: "Local customers searching Google cannot verify your services, hours, or credibility online and pick competitors who appear first.",
      fix: "Launch a fast, mobile-first conversion website with clear services, trust proof, and 1-tap booking/contact.",
    };
  }
  if (r.includes("https") || r.includes("ssl") || r.includes("secure")) {
    return {
      impact: "Modern browsers display a 'Not Secure' warning to visitors, causing immediate trust drop-offs before they read your offer.",
      fix: "Install an SSL certificate and enforce HTTPS redirects across all pages.",
    };
  }
  if (r.includes("mobile") || r.includes("viewport")) {
    return {
      impact: "Over 70% of local searches happen on phones. Without a mobile viewport, visitors must pinch-and-zoom and bounce within seconds.",
      fix: "Upgrade to a responsive layout with tap-friendly buttons and click-to-call actions.",
    };
  }
  if (r.includes("slow")) {
    return {
      impact: "Slow-loading pages cut mobile conversions sharply and hurt Google Maps / local search rankings.",
      fix: "Compress media, streamline scripts, and optimize server caching for sub-2s mobile loads.",
    };
  }
  if (r.includes("footer") || r.includes("outdated") || r.includes("year")) {
    return {
      impact: "Outdated copyright dates and older templates make active businesses look inactive or behind competitors.",
      fix: "Refresh visual trust cues, recent client proof, and current branding.",
    };
  }
  if (r.includes("contact") || r.includes("form")) {
    return {
      impact: "Visitors who want a quote or callback have no frictionless way to submit an inquiry right away.",
      fix: "Add a short, high-converting 3-field inquiry form + instant WhatsApp CTA above the fold.",
    };
  }
  return {
    impact: "Visitors looking to take immediate action face friction on the homepage, letting ready-to-buy leads slip away.",
    fix: "Add a clear, visible conversion path above the fold tailored to how your customers buy.",
  };
}

export default function PublicAuditPage({ token }) {
  const [loading, setLoading] = useState(true);
  const [audit, setAudit] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    api(`/api/public/audits/${encodeURIComponent(token)}`)
      .then((res) => {
        if (!active) return;
        setAudit(res.audit || null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Audit report not found.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return <LogoLoader variant="splash" />;
  }

  if (error || !audit) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-900">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="mt-3 text-xl font-extrabold">Audit Report Unavailable</h1>
          <p className="mt-2 text-sm text-slate-500">{error || "This audit link may have expired or been removed."}</p>
        </div>
      </div>
    );
  }

  const agency = audit.agency || {};
  const agencyName = agency.company_name || "Agency Growth Partner";
  const urgency =
    audit.score >= 7
      ? { label: "High Conversion Opportunity", tone: "from-orange-500 to-rose-500", bg: "bg-orange-50 text-orange-700 border-orange-200" }
      : audit.score >= 4
        ? { label: "Moderate Growth Opportunity", tone: "from-indigo-600 to-violet-600", bg: "bg-indigo-50 text-indigo-700 border-indigo-200" }
        : { label: "Quick Optimization Wins", tone: "from-emerald-500 to-teal-600", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" };

  const waDigits = String(agency.phone || "").replace(/[^\d]/g, "");
  const agencyWaUrl =
    waDigits.length >= 7
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
          `Hi ${agency.contact_name || agencyName}, I reviewed the website audit for ${audit.name} and would like to discuss fixing these gaps.`
        )}`
      : null;
  const agencyMailUrl = agency.email
    ? `mailto:${agency.email}?subject=${encodeURIComponent(`Website Audit Walkthrough for ${audit.name}`)}`
    : null;

  return (
    <div className="min-h-screen bg-[#f6f7fb] px-4 py-8 text-slate-900 sm:px-6 lg:px-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Top Agency Brand Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm print:shadow-none">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                Custom Conversion Audit
              </div>
              <div className="text-sm font-extrabold text-slate-900">
                Prepared by {agencyName}
                {agency.contact_name ? ` · ${agency.contact_name}` : ""}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {agency.company_website && (
              <a
                href={agency.company_website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Globe className="h-3.5 w-3.5" />
                Visit Agency
              </a>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
          </div>
        </header>

        {/* Hero Report Card */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0e1326] via-[#211b52] to-[#431667] p-6 text-white shadow-xl sm:p-8 print:bg-slate-900">
          <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-pink-500/25 blur-3xl print:hidden" />

          <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold text-amber-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Prepared exclusively for {audit.name}
              </span>

              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {audit.custom_headline ||
                  `How ${audit.name}${audit.city ? ` (${audit.city})` : ""} can capture more inbound leads`}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-xs text-indigo-100/85">
                {audit.website && (
                  <a
                    href={audit.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline decoration-white/40 hover:text-white"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    {audit.website}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {audit.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" />
                    {audit.phone}
                  </span>
                )}
              </div>
            </div>

            <div className="shrink-0 rounded-2xl border border-white/20 bg-white/10 p-5 text-center backdrop-blur-md">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-200">
                Opportunity Score
              </div>
              <div className="mt-1 text-4xl font-extrabold text-white">{audit.score}</div>
              <div className="mt-1 text-[11px] font-semibold text-amber-200">
                {(audit.reasons || []).length} key gap{(audit.reasons || []).length === 1 ? "" : "s"} found
              </div>
            </div>
          </div>
        </section>

        {/* Urgency Banner */}
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 ${urgency.bg}`}>
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide">
            <ShieldCheck className="h-4 w-4" />
            {urgency.label}
          </div>
          <span className="text-xs font-semibold">
            Generated {(audit.created_at || "").slice(0, 10)} · {audit.views} report view{audit.views === 1 ? "" : "s"}
          </span>
        </div>

        {/* Findings List */}
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-slate-900">
            What We Found on Your Online Presence
          </h2>

          {!(audit.reasons || []).length ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
              Your site passed our baseline checks. Ask {agencyName} for a deeper conversion &amp; local ads review.
            </div>
          ) : (
            <div className="grid gap-4">
              {audit.reasons.map((reason, idx) => {
                const detail = explainSignal(reason);
                return (
                  <div
                    key={`${reason}-${idx}`}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 font-extrabold text-xs">
                        0{idx + 1}
                      </span>
                      <div className="flex-1 space-y-2.5">
                        <h3 className="text-base font-extrabold text-slate-900">{reason}</h3>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-3">
                            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-700">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Why it costs you leads
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-700">{detail.impact}</p>
                          </div>
                          <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3">
                            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                              <Wrench className="h-3.5 w-3.5" />
                              Recommended fix
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-700">{detail.fix}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recommended Offer & Personal Note */}
        {(audit.custom_note || audit.opener || agency.service_offer) && (
          <section className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/60 p-6 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-700">
              <CheckCircle2 className="h-4 w-4" />
              How {agencyName} Can Help
            </div>
            {agency.service_offer && (
              <h3 className="mt-1.5 text-lg font-extrabold text-slate-900">
                Recommended Upgrade: {agency.service_offer}
              </h3>
            )}
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {audit.custom_note || audit.opener}
            </p>
          </section>
        )}

        {/* Direct Agency Contact Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-md print:shadow-none">
          <div>
            <div className="text-base font-extrabold text-slate-900">
              Want a 10-minute walkthrough of these fixes?
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Reach out directly to {agency.contact_name ? `${agency.contact_name} at ` : ""}
              {agencyName}
              {agency.job_title ? ` (${agency.job_title})` : ""}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            {agencyWaUrl && (
              <a
                href={agencyWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
            )}
            {agencyMailUrl && (
              <a
                href={agencyMailUrl}
                className="sales-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold text-white shadow-sm"
              >
                <Mail className="h-4 w-4" />
                Reply by Email
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
