export const SPECIALTIES = {
  "Web Design & Redesign": {
    service: "a modern mobile-friendly website",
    kw: "contact, portfolio, services",
    label: "modern website",
    shortLabel: "Website leads",
    description: "Find businesses whose websites need a redesign or stronger contact flow.",
    checks: "Mobile layout, portfolio, and contact options",
    examplePrompt: "architects in Pune",
  },
  "Online Booking & Appointments": {
    service: "a website with online booking",
    kw: "book, appointment, schedule",
    label: "online booking",
    shortLabel: "Booking leads",
    description: "Find service businesses that could make appointments easier to book online.",
    checks: "Booking, appointment, and scheduling options",
    examplePrompt: "dental clinics in Indore",
  },
  "Online Ordering & E-Commerce": {
    service: "online ordering and menu setup",
    kw: "order online, add to cart, menu",
    label: "online ordering",
    shortLabel: "Ordering leads",
    description: "Find local sellers that could improve their online menu or ordering experience.",
    checks: "Online ordering, cart, and menu options",
    examplePrompt: "bakeries in Pune",
  },
  "Local SEO & Speed Optimization": {
    service: "SEO optimization and faster website",
    kw: "reviews, blog, contact",
    label: "SEO setup",
    shortLabel: "SEO leads",
    description: "Find local businesses with opportunities to improve visibility and site basics.",
    checks: "Reviews, useful content, and contact information",
    examplePrompt: "accounting firms in Jaipur",
  },
};

export const COMPANY_SIZES = [
  "Solo / 1 person",
  "2-10 employees",
  "11-50 employees",
  "51-200 employees",
  "201-500 employees",
  "500+ enterprise",
];

export const INDUSTRIES = [
  "Software & IT Services",
  "Digital Marketing & Creative Agency",
  "Web & App Development Studio",
  "Consulting & Advisory",
  "E-Commerce & Retail Solutions",
  "SaaS / B2B Tech",
  "Real Estate & Architecture",
  "Healthcare & Clinics",
  "Other B2B Services",
];

export const TARGET_COMPANY_SIZES = [
  "Local SMBs (1-20 staff)",
  "Growing Mid-Market (20-200 staff)",
  "Enterprise (200+ staff)",
  "Multi-location franchises",
  "All business sizes",
];

export const TONE_OPTIONS = [
  {
    id: "friendly",
    label: "Friendly & Helpful",
    hint: "Warm, peer-to-peer opener focused on quick helpful observation.",
  },
  {
    id: "consultative",
    label: "Consultative Advisory",
    hint: "Strategic, metric-minded B2B framing around missed customer conversion.",
  },
  {
    id: "executive",
    label: "Executive Direct",
    hint: "Crisp, boardroom-ready 2-sentence note tailored for decision makers.",
  },
];

export const TEAM_ROLES = [
  { id: "admin", label: "Admin" },
  { id: "manager", label: "Sales Manager" },
  { id: "member", label: "SDR / AE" },
  { id: "viewer", label: "Viewer" },
];

export const ACCOUNT_TYPE_META = {
  freelancer: { label: "Freelancer", short: "Solo", badge: "Solo" },
  company: { label: "Company / Agency", short: "Company", badge: "Company" },
  enterprise: { label: "Enterprise", short: "Enterprise", badge: "Enterprise" },
};

export const STATUS_OPTIONS = ["new", "contacted", "replied", "won", "archived"];

export const STATUS_BADGE = {
  new: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30",
  contacted: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
  replied: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
  won: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
  archived: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700",
};

export const ORDER_STATUS_BADGE = {
  requested: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
  in_progress: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
  cancelled: "bg-slate-100 text-slate-500 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700",
};

export const AD_CHANNEL_OPTIONS = [
  "Meta Ads",
  "Google Search",
  "Cold Email / WhatsApp",
  "LinkedIn Outreach",
];

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

export function apiUrl(path) {
  if (!path) return API_BASE_URL;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function api(url, method = "GET", body = null) {
  const opts = {
    method,
    credentials: "include",
    headers: {},
  };
  if (body !== null) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(apiUrl(url), opts);
  const text = await res.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: `Unexpected server response (HTTP ${res.status})` };
    }
  }
  if (!res.ok) {
    throw new Error(data.error || data.detail || `Request failed (HTTP ${res.status})`);
  }
  return data;
}
