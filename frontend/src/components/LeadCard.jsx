import { useEffect, useState } from "react";
import {
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  Eye,
  FileCheck2,
  Globe,
  GlobeLock,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  RotateCcw,
  Share2,
  Trash2,
} from "lucide-react";
import { STATUS_BADGE, STATUS_OPTIONS } from "../lib/api";

export default function LeadCard({
  item,
  index = 0,
  mode = "finder", // "finder" | "pipeline"
  saved = false,
  onSave,
  onCopy,
  onStatusChange,
  onSaveNote,
  onDelete,
  selected = false,
  onToggleSelect,
  onViewDetails,
  onSignalClick,
  existingAudit = null,
  onShareAudit,
}) {
  const [copied, setCopied] = useState(false);
  const [sharingAudit, setSharingAudit] = useState(false);
  const [editingOpener, setEditingOpener] = useState(false);
  const [openerDraft, setOpenerDraft] = useState(item.opener || "");
  const [note, setNote] = useState(item.notes || "");
  const [savingNote, setSavingNote] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const noteDirty = note !== (item.notes || "");

  useEffect(() => {
    setOpenerDraft(item.opener || "");
  }, [item.opener]);

  useEffect(() => {
    setNote(item.notes || "");
  }, [item.notes]);

  const activeOpener = openerDraft;

  const whatsappDigits = String(item.phone || "").replace(/[^\d]/g, "");
  const whatsappUrl =
    whatsappDigits.length >= 7
      ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(activeOpener)}`
      : null;
  const mailtoUrl = item.email
    ? `mailto:${item.email}?subject=${encodeURIComponent(`Quick idea for ${item.name}`)}&body=${encodeURIComponent(
        activeOpener
      )}`
    : null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeOpener);
      setCopied(true);
      onCopy?.();
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onCopy?.(true);
    }
  }

  async function handleSaveNote() {
    if (!onSaveNote) return;
    setSavingNote(true);
    try {
      await onSaveNote(item.id, note);
    } finally {
      setSavingNote(false);
    }
  }

  function handleRemoveClick() {
    if (!confirmRemove) {
      setConfirmRemove(true);
      setTimeout(() => setConfirmRemove(false), 3000);
      return;
    }
    onDelete?.(item.id);
  }

  async function handleShareAuditClick() {
    if (!onShareAudit) return;
    setSharingAudit(true);
    try {
      await onShareAudit(item);
    } finally {
      setSharingAudit(false);
    }
  }

  const scoreNum = Math.max(0, Math.min(10, Number(item.score) || 0));
  const scoreCircumference = 2 * Math.PI * 16;
  const scoreOffset = scoreCircumference - (scoreNum / 10) * scoreCircumference;
  const isHot = scoreNum >= 7;

  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      className="animate-enter spotlight-card surface-card surface-card-hover p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {mode === "pipeline" && onToggleSelect && (
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggleSelect(item.id)}
              aria-label={`Select ${item.name}`}
              className="mt-2 h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          )}
          {mode === "finder" ? (
            <span className="tabular-nums mt-0.5 flex h-8 min-w-8 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-2 text-xs font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
              #{item.rank}
            </span>
          ) : (
            <span
              className={`mt-1 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                STATUS_BADGE[item.status] || STATUS_BADGE.new
              }`}
            >
              {item.status}
            </span>
          )}

          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100">
              {item.name}
              {item.city ? <span className="font-medium text-slate-500 dark:text-zinc-400"> · {item.city}</span> : null}
            </h3>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-zinc-400">
              {item.website ? (
                <a
                  href={item.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span className="max-w-xs truncate">{item.website}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <GlobeLock className="h-3.5 w-3.5 text-slate-400" />
                  No website listed
                </span>
              )}

              {item.phone && (
                <a href={`tel:${item.phone}`} className="inline-flex items-center gap-1 hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">
                  <Phone className="h-3.5 w-3.5" />
                  {item.phone}
                </a>
              )}

              {item.email && (
                <a href={mailtoUrl} className="inline-flex items-center gap-1 hover:text-indigo-600 hover:underline dark:hover:text-indigo-400">
                  <Mail className="h-3.5 w-3.5" />
                  {item.email}
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isHot && (
            <span className="rounded-full border border-orange-200 bg-gradient-to-r from-orange-50 to-rose-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-orange-700 dark:border-orange-500/30 dark:from-orange-500/15 dark:to-rose-500/15 dark:text-orange-300">
              Hot
            </span>
          )}
          <div
            className="relative flex h-11 w-11 shrink-0 items-center justify-center"
            title={`${isHot ? "Hot " : ""}Score ${item.score}/10`}
            aria-label={`${isHot ? "Hot " : ""}Score ${item.score}`}
          >
            <svg className="h-full w-full -rotate-90" viewBox="0 0 40 40">
              <circle
                cx="20"
                cy="20"
                r="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                className="text-slate-100 dark:text-zinc-800"
              />
              <circle
                cx="20"
                cy="20"
                r="16"
                fill="none"
                stroke={isHot ? "#f97316" : scoreNum >= 4 ? "#6366f1" : "#94a3b8"}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={scoreCircumference}
                strokeDashoffset={scoreOffset}
                className="transition-all duration-500"
              />
            </svg>
            <span className="tabular-nums absolute text-xs font-extrabold text-slate-900 dark:text-white">
              {item.score}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase dark:text-zinc-500">
          Why they need you
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(item.reasons || []).map((r, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onSignalClick?.(r)}
              disabled={!onSignalClick}
              className={`inline-flex items-center gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50/70 px-2.5 py-1 text-left text-xs font-medium text-amber-900 transition dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200 ${
                onSignalClick ? "cursor-pointer hover:border-amber-400 hover:bg-amber-100/80" : "cursor-default"
              }`}
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
              <span>{r}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase dark:text-zinc-500">
            {mode === "finder" ? "Suggested opener" : "Outreach opener"}
          </span>
          <div className="flex items-center gap-2">
            {openerDraft !== (item.opener || "") && (
              <button
                type="button"
                onClick={() => setOpenerDraft(item.opener || "")}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-zinc-400"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditingOpener((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <Pencil className="h-3 w-3" />
              {editingOpener ? "Done" : "Edit pitch"}
            </button>
          </div>
        </div>

        {editingOpener ? (
          <textarea
            rows={3}
            value={openerDraft}
            onChange={(e) => setOpenerDraft(e.target.value)}
            className="w-full rounded-xl border border-indigo-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-indigo-500/50 dark:bg-zinc-950 dark:text-zinc-100"
          />
        ) : (
          <div className="rounded-xl border border-slate-200 border-l-[3px] border-l-indigo-600 bg-slate-50 px-3.5 py-3 text-sm whitespace-pre-wrap text-slate-800 dark:border-zinc-700 dark:border-l-indigo-400 dark:bg-zinc-800/70 dark:text-zinc-200">
            {activeOpener}
          </div>
        )}
      </div>

      {mode === "finder" ? (
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          {onViewDetails && (
            <button
              type="button"
              onClick={() => onViewDetails({ ...item, opener: activeOpener })}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <Eye className="h-3.5 w-3.5" />
              Inspect
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied!" : "Copy message"}
          </button>

          <button
            type="button"
            disabled={saved}
            onClick={() => onSave?.({ ...item, opener: activeOpener })}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-sm transition ${
              saved
                ? "cursor-not-allowed border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-indigo-500/50"
            }`}
          >
            {saved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
            {saved ? "Saved to Pipeline" : "Save to Pipeline"}
          </button>

          {onShareAudit && (
            <button
              type="button"
              disabled={sharingAudit}
              onClick={handleShareAuditClick}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-100 disabled:opacity-60 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              {existingAudit ? <FileCheck2 className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              {sharingAudit ? "Creating…" : existingAudit ? `Audit Link (${existingAudit.views} views)` : "Share Audit Link"}
            </button>
          )}

          {existingAudit && (
            <a
              href={existingAudit.share_path}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <ExternalLink className="h-3 w-3" />
              Open
            </a>
          )}

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          )}

          {mailtoUrl && (
            <a
              href={mailtoUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300"
            >
              <Mail className="h-3.5 w-3.5" />
              Email
            </a>
          )}
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3.5 dark:border-zinc-800">
          {onViewDetails && (
            <button
              type="button"
              onClick={() => onViewDetails(item)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <Eye className="h-3.5 w-3.5" />
              Details
            </button>
          )}
          <select
            value={item.status}
            onChange={(e) => onStatusChange?.(item.id, e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                Stage: {st}
              </option>
            ))}
          </select>

          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSaveNote();
              }
            }}
            placeholder="Add outreach note… (Enter to save)"
            className="min-w-44 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          />

          <button
            type="button"
            disabled={savingNote}
            onClick={handleSaveNote}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
              noteDirty
                ? "border-indigo-500 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            }`}
          >
            {savingNote ? "Saving…" : noteDirty ? "Save note *" : "Save note"}
          </button>

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
              title="Open WhatsApp with pre-filled opener"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WA
            </a>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied!" : "Copy"}
          </button>

          {onShareAudit && (
            <button
              type="button"
              disabled={sharingAudit}
              onClick={handleShareAuditClick}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              {existingAudit ? <FileCheck2 className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              {sharingAudit ? "Creating…" : existingAudit ? `Copy Audit (${existingAudit.views})` : "Share Audit Link"}
            </button>
          )}

          {existingAudit && (
            <a
              href={existingAudit.share_path}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <ExternalLink className="h-3 w-3" />
              Open
            </a>
          )}

          <button
            type="button"
            onClick={handleRemoveClick}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              confirmRemove
                ? "border border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300"
                : "text-slate-500 hover:bg-slate-100 hover:text-red-600 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            {confirmRemove ? "Confirm remove?" : "Remove"}
          </button>
        </div>
      )}
    </article>
  );
}
