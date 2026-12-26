import { useEffect, useState } from "react";
import { Bell, CheckCircle2, Hash, Link2, Pause, Play, Send, Trash2, Webhook, XCircle } from "lucide-react";
import { api } from "../lib/api";

const EVENT_OPTIONS = [
  { id: "run.completed", label: "Search completed (top leads digest)" },
  { id: "lead.saved", label: "Lead saved to pipeline" },
  { id: "lead.replied", label: "Lead marked Replied" },
  { id: "lead.won", label: "Client marked Won" },
];

export default function IntegrationsPanel({ onToast }) {
  const [channels, setChannels] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [name, setName] = useState("");
  const [channelType, setChannelType] = useState("slack");
  const [targetUrl, setTargetUrl] = useState("");
  const [secret, setSecret] = useState("");
  const [events, setEvents] = useState(["run.completed", "lead.won"]);
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState("");

  useEffect(() => {
    let active = true;
    api("/api/integrations")
      .then((res) => {
        if (!active) return;
        setChannels(res.channels || []);
        setDeliveries(res.deliveries || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function toggleEvent(evId) {
    setEvents((prev) => (prev.includes(evId) ? prev.filter((e) => e !== evId) : [...prev, evId]));
  }

  async function handleAddChannel(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api("/api/integrations", "POST", {
        name: name.trim(),
        channel_type: channelType,
        target_url: targetUrl.trim(),
        secret: secret.trim(),
        events,
      });
      setChannels(res.channels || []);
      setName("");
      setTargetUrl("");
      setSecret("");
      onToast?.("Integration channel connected", "ok");
    } catch (err) {
      onToast?.(err.message, "err");
    } finally {
      setSaving(false);
    }
  }

  async function handleTest(chId) {
    setTestingId(chId);
    try {
      const res = await api(`/api/integrations/${chId}/test`, "POST");
      setDeliveries(res.deliveries || []);
      const ok = res.delivery?.status === "sent";
      onToast?.(
        ok ? "Test alert delivered!" : `Delivery failed: ${res.delivery?.detail || "check URL"}`,
        ok ? "ok" : "err"
      );
    } catch (err) {
      onToast?.(err.message, "err");
    } finally {
      setTestingId("");
    }
  }

  async function handleToggle(ch) {
    try {
      const res = await api(`/api/integrations/${ch.id}`, "PATCH", { enabled: !ch.enabled });
      setChannels(res.channels || []);
      onToast?.(ch.enabled ? "Channel paused" : "Channel enabled", "ok");
    } catch (err) {
      onToast?.(err.message, "err");
    }
  }

  async function handleDelete(chId) {
    try {
      const res = await api(`/api/integrations/${chId}`, "DELETE");
      setChannels(res.channels || []);
      onToast?.("Integration removed", "ok");
    } catch (err) {
      onToast?.(err.message, "err");
    }
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Bell className="h-4 w-4 text-indigo-500" /> Slack, Discord &amp; Mobile Webhook Alerts
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
            Connect incoming webhooks to send lead reports and client updates straight to Slack mobile, Discord, Zapier, or your CRM.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "slack", label: "Slack", placeholder: "Sales Team Slack", icon: Hash },
            { id: "discord", label: "Discord", placeholder: "Discord #leads", icon: Link2 },
            { id: "webhook", label: "Custom Webhook", placeholder: "Zapier / n8n / CRM", icon: Webhook },
          ].map((preset) => {
            const Icon = preset.icon;
            const active = channelType === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setChannelType(preset.id);
                  if (!name) setName(preset.placeholder);
                }}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300"
                    : "border-slate-200 text-slate-600 hover:border-slate-300 dark:border-zinc-700 dark:text-zinc-400"
                }`}
              >
                <Icon className="h-3 w-3" />
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleAddChannel} className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Channel name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sales Team Slack"
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Platform</label>
            <select value={channelType} onChange={(e) => setChannelType(e.target.value)} className={inputCls}>
              <option value="slack">Slack Incoming Webhook</option>
              <option value="discord">Discord Webhook</option>
              <option value="webhook">Zapier / n8n / Custom JSON</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Webhook URL</label>
            <input
              required
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder={
                channelType === "slack"
                  ? "https://hooks.slack.com/services/T000/B000/XXXX"
                  : channelType === "discord"
                    ? "https://discord.com/api/webhooks/..."
                    : "https://hooks.zapier.com/hooks/catch/..."
              }
              className={inputCls}
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-3">
            {EVENT_OPTIONS.map((ev) => (
              <label key={ev.id} className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-700 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={events.includes(ev.id)}
                  onChange={() => toggleEvent(ev.id)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                {ev.label}
              </label>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            {saving ? "Connecting…" : "Add Channel"}
          </button>
        </div>

        {channelType === "webhook" && (
          <div className="mt-3">
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Signing secret <span className="font-normal text-slate-400">(optional HMAC SHA-256)</span>
            </label>
            <input
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="Optional secret for X-SalesSaathi-Signature header"
              className={inputCls}
            />
          </div>
        )}
      </form>

      {channels.length > 0 && (
        <div className="mt-4 grid gap-2.5 lg:grid-cols-2">
          {channels.map((ch) => (
            <div
              key={ch.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 dark:border-zinc-800 dark:bg-zinc-950/60"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-xs font-bold text-slate-900 dark:text-white">{ch.name}</span>
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    {ch.channel_type}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      ch.enabled
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400"
                    }`}
                  >
                    {ch.enabled ? "Active" : "Paused"}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-zinc-400">{ch.target_url}</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {(ch.events || []).map((ev) => (
                    <span
                      key={ev}
                      className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-zinc-800 dark:text-zinc-400"
                    >
                      {ev}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={testingId === ch.id}
                  onClick={() => handleTest(ch.id)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  {testingId === ch.id ? "Testing…" : "Test"}
                </button>
                <button
                  type="button"
                  onClick={() => handleToggle(ch)}
                  title={ch.enabled ? "Pause alerts" : "Resume alerts"}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  {ch.enabled ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(ch.id)}
                  title="Remove integration"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {deliveries.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-3 dark:border-zinc-800">
          <div className="mb-2 text-xs font-semibold text-slate-500 dark:text-zinc-400">Recent alert deliveries</div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {deliveries.slice(0, 6).map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-[11px] dark:bg-zinc-950"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  {d.status === "sent" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 shrink-0 text-red-500" />
                  )}
                  <span className="truncate font-semibold text-slate-800 dark:text-zinc-200">{d.channel_name || "Webhook"}</span>
                  <span className="text-slate-400">· {d.event_type}</span>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-slate-500">
                  {d.status_code ? `HTTP ${d.status_code}` : d.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
