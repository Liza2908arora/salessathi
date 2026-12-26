import { useEffect, useState } from "react";
import { Check, Copy, Loader2, Phone, PhoneCall, ShieldAlert, Sparkles } from "lucide-react";
import { api } from "../lib/api";

export default function CallScriptCard({ lead, account, onToast }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeObj, setActiveObj] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setResult(null);
    setActiveObj(0);
  }, [lead?.name, lead?.id]);

  async function handleGenerate() {
    if (!lead?.name) return;
    setLoading(true);
    try {
      const res = await api("/api/growth/call-script", "POST", {
        name: lead.name,
        city: lead.city || "",
        website: lead.website || "",
        reasons: lead.reasons || [],
        service_offer: account?.service_offer || "",
        use_llm: true,
      });
      setResult(res);
      setActiveObj(0);
      onToast?.("Call script & objection card ready", "ok");
    } catch (err) {
      onToast?.(err.message, "err");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopyScript() {
    const s = result?.script;
    if (!s) return;
    const text = [
      `30s Opener:\n${s.hook_30s}`,
      `Qualifying Question:\n${s.discovery_question}`,
      `Audit Close:\n${s.cta_close}`,
    ].join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
      onToast?.("Call script copied", "ok");
    } catch {
      onToast?.("Press Ctrl+C to copy", "err");
    }
  }

  const script = result?.script;
  const objections = script?.objections || [];

  return (
    <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 via-white to-violet-50/60 p-4 dark:border-indigo-500/25 dark:from-indigo-950/35 dark:via-zinc-900 dark:to-violet-950/25">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <PhoneCall className="h-3.5 w-3.5" />
          </span>
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              AI Voice Pitch &amp; Objection Card
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              {result
                ? result.ai_unlocked && script?.from_llm
                  ? "Tailored by Growth Pro Gemini AI"
                  : result.ai_unlocked
                    ? "Growth Pro Ready Script"
                    : "Starter Call Script (Growth Pro unlocks Gemini tailoring)"
                : "Instant 30-second spoken hook + objection cheat sheet"}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGenerate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-600 disabled:opacity-60 dark:bg-white dark:text-slate-950"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {loading ? "Drafting…" : script ? "Refresh Script" : "Generate Call Script"}
        </button>
      </div>

      {script && (
        <div className="animate-enter mt-4 space-y-3 border-t border-indigo-100 pt-3 dark:border-indigo-500/20">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                30-Second Spoken Opener
              </span>
              <div className="flex items-center gap-2">
                {lead?.phone && (
                  <a
                    href={`tel:${lead.phone}`}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-700"
                  >
                    <Phone className="h-2.5 w-2.5" /> Dial
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
            <p className="rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200">
              “{script.hook_30s}”
            </p>
          </div>

          <div>
            <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Qualifying Question
            </div>
            <p className="rounded-xl border border-slate-200/80 bg-white/80 px-3 py-2 text-xs font-medium text-slate-700 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
              {script.discovery_question}
            </p>
          </div>

          {objections.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                <ShieldAlert className="h-3 w-3" />
                Live Objection Rebuttals
              </div>
              <div className="flex flex-wrap gap-1.5">
                {objections.map((obj, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveObj(idx)}
                    className={`rounded-lg border px-2.5 py-1 text-left text-[11px] font-semibold transition ${
                      activeObj === idx
                        ? "border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400 dark:bg-amber-500/20 dark:text-amber-200"
                        : "border-slate-200 bg-white text-slate-600 hover:border-amber-300 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-400"
                    }`}
                  >
                    {obj.objection}
                  </button>
                ))}
              </div>
              {objections[activeObj] && (
                <div className="mt-2 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
                  {objections[activeObj].rebuttal}
                </div>
              )}
            </div>
          )}

          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-xs font-medium text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
            <strong>Next Step Close:</strong> {script.cta_close}
          </div>
        </div>
      )}
    </div>
  );
}
