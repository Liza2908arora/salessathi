import { useEffect, useMemo, useState } from "react";
import { Check, Copy, MessageCircle, Send, Share2, Smartphone, X } from "lucide-react";
import { api } from "../lib/api";

function formatMobileDigest(title, leads, workspace) {
  const lines = [
    `*${title || `${workspace} Lead Report`}*`,
    `Prepared by ${workspace} · ${leads.length} lead${leads.length === 1 ? "" : "s"}`,
    "",
  ];
  leads.slice(0, 5).forEach((l, i) => {
    const city = l.city ? ` (${l.city})` : "";
    const site = l.website || "No website";
    const phone = l.phone || "No phone";
    const reasons = (l.reasons || []).slice(0, 2).join(", ");
    lines.push(`${i + 1}. *${l.name}*${city} — Score ${l.score}`);
    lines.push(`   ${site} | ${phone}`);
    if (reasons) lines.push(`   Signal: ${reasons}`);
    if (l.opener) lines.push(`   Opener: ${l.opener}`);
    lines.push("");
  });
  if (leads.length > 5) {
    lines.push(`+ ${leads.length - 5} more leads inside ${workspace}.`);
  }
  return lines.join("\n").trim();
}

export default function PhoneShareModal({ open, onClose, title, niche = "", location = "", leads = [], account, onToast }) {
  const [phone, setPhone] = useState(account?.phone || "");
  const [sendingSlack, setSendingSlack] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open && account?.phone && !phone) {
      setPhone(account.phone);
    }
  }, [open, account?.phone]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const workspace = account?.company_name || account?.contact_name || "Sales War-Room";
  const digest = useMemo(() => formatMobileDigest(title, leads, workspace), [title, leads, workspace]);

  if (!open) return null;

  const cleanDigits = String(phone || "").replace(/[^\d]/g, "");
  const waUrl = cleanDigits
    ? `https://wa.me/${cleanDigits}?text=${encodeURIComponent(digest)}`
    : `https://wa.me/?text=${encodeURIComponent(digest)}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(digest);
      setCopied(true);
      onToast?.("Report copied for phone / SMS / WhatsApp", "ok");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast?.("Press Ctrl+C to copy", "err");
    }
  }

  async function handleNativeShare() {
    if (!navigator.share) {
      handleCopy();
      return;
    }
    try {
      await navigator.share({ title: title || "Sales War-Room Report", text: digest });
    } catch {
      // User dismissed native share sheet
    }
  }

  async function handleSendSlack() {
    setSendingSlack(true);
    try {
      const res = await api("/api/integrations/send-report", "POST", {
        title,
        niche,
        location,
        leads: leads.slice(0, 10),
      });
      onToast?.(`Sent report to ${res.sent}/${res.total} Slack & webhook channel(s)`, res.sent > 0 ? "ok" : "err");
      if (res.sent > 0) onClose();
    } catch (err) {
      onToast?.(err.message, "err");
    } finally {
      setSendingSlack(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Send report to phone or Slack"
        onClick={(e) => e.stopPropagation()}
        className="animate-enter w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
              <Smartphone className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Send Report to Phone or Slack</h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Deliver top ranked leads straight to WhatsApp mobile or connected Slack channels.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close mobile share modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Recipient WhatsApp / Phone number <span className="font-normal text-slate-400">(optional, include country code)</span>
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98200 12345 (leave blank to pick contact in WhatsApp)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <div className="mb-1 text-xs font-semibold text-slate-700 dark:text-zinc-300">Mobile report preview</div>
            <pre className="max-h-52 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
              {digest}
            </pre>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Send via WhatsApp
          </a>

          <button
            type="button"
            disabled={sendingSlack}
            onClick={handleSendSlack}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            {sendingSlack ? "Sending…" : "Send to Slack / Webhooks"}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied!" : "Copy text"}
          </button>

          {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
