import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  CreditCard,
  Crown,
  FileText,
  Layers,
  Lock,
  Megaphone,
  PhoneCall,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Zap,
} from "lucide-react";
import { AD_CHANNEL_OPTIONS, ORDER_STATUS_BADGE, api } from "../lib/api";

function loadRazorpayCheckout() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const PAGE_TABS = [
  { id: "all", label: "Overview" },
  { id: "plans", label: "Plans & Usage" },
  { id: "addons", label: "Marketing & Ads Packs" },
  { id: "studio", label: "AI Blueprint Studio" },
  { id: "orders", label: "Orders & History" },
];

export default function GrowthPage({
  account,
  growth,
  prefill,
  onPlanUpdated,
  onGrowthUpdated,
  onToast,
}) {
  const subscription = growth?.subscription || {
    plan_tier: account?.plan_tier || "starter",
    plan_name: "Starter Server",
    price_label: "$29/mo",
    credits_used: 0,
    credits_limit: 250,
    credits_remaining: 250,
    usage_percent: 0,
    seats_used: 1,
    max_seats: 2,
  };
  const plans = growth?.plans || [];
  const addons = growth?.addons || [];
  const orders = growth?.orders || [];

  const [sectionTab, setSectionTab] = useState("all");
  const [billingCycle, setBillingCycle] = useState("monthly"); // "monthly" | "annual"
  const [planView, setPlanView] = useState("cards"); // "cards" | "compare"
  const [targetLeadVolume, setTargetLeadVolume] = useState(600);
  const [switchingPlan, setSwitchingPlan] = useState("");
  const [niche, setNiche] = useState(
    prefill?.niche || account?.target_industries || account?.specialty || "dental clinics"
  );
  const [location, setLocation] = useState(
    prefill?.location || account?.default_city || "Mumbai"
  );
  const [serviceOffer, setServiceOffer] = useState(
    account?.service_offer || "a modern website with online booking"
  );
  const [goal, setGoal] = useState("Book 15+ qualified client strategy calls this month");
  const [channels, setChannels] = useState(["Meta Ads", "Google Search", "Cold Email / WhatsApp"]);
  const [generating, setGenerating] = useState(false);
  const [blueprint, setBlueprint] = useState(null);
  const [copiedKey, setCopiedKey] = useState("");

  // Booking modal & gateway state
  const [bookingPkg, setBookingPkg] = useState(null);
  const [budget, setBudget] = useState("$500 - $1,500 / mo ad spend");
  const [notes, setNotes] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [paymentConfig, setPaymentConfig] = useState({
    razorpay_enabled: false,
    stripe_enabled: false,
    live_mode: false,
    razorpay_currency: "INR",
    usd_to_inr: 85,
  });
  const [transactions, setTransactions] = useState([]);
  const [selectedGateway, setSelectedGateway] = useState("razorpay");

  useEffect(() => {
    api("/api/payments/config")
      .then((cfg) => {
        setPaymentConfig(cfg);
        setTransactions(cfg.transactions || []);
        if (cfg.stripe_enabled && !cfg.razorpay_enabled) setSelectedGateway("stripe");
        else if (cfg.razorpay_enabled) setSelectedGateway("razorpay");
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentState = params.get("payment");
    const sessionId = params.get("session_id");
    if (!paymentState) return;
    if (paymentState === "cancelled") {
      onToast?.("Checkout cancelled — no charge was made.", "err");
      window.history.replaceState(null, "", window.location.pathname);
      return;
    }
    if (paymentState === "success" && sessionId) {
      api("/api/payments/stripe/verify", "POST", { session_id: sessionId })
        .then((res) => {
          if (res.subscription) onPlanUpdated?.(res.account, res.subscription);
          if (res.orders) onGrowthUpdated?.({ ...growth, orders: res.orders });
          if (res.transactions) setTransactions(res.transactions);
          onToast?.("Stripe payment verified and activated!", "ok");
        })
        .catch((err) => onToast?.(err.message, "err"))
        .finally(() => {
          window.history.replaceState(null, "", window.location.pathname);
        });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (prefill?.niche) {
      setNiche(prefill.niche);
      setSectionTab("all");
    }
    if (prefill?.location) setLocation(prefill.location);
  }, [prefill]);

  function toggleChannel(ch) {
    setChannels((prev) =>
      prev.includes(ch) ? (prev.length > 1 ? prev.filter((c) => c !== ch) : prev) : [...prev, ch]
    );
  }

  async function launchGatewayCheckout({ itemType, itemId, provider, extraMeta = {} }) {
    const res = await api("/api/payments/checkout", "POST", {
      item_type: itemType,
      item_id: itemId,
      billing_cycle: billingCycle,
      provider,
      ...extraMeta,
    });
    if (res.provider === "stripe" && res.checkout_url) {
      window.location.href = res.checkout_url;
      return true;
    }
    if (res.provider === "razorpay" && res.razorpay) {
      const ok = await loadRazorpayCheckout();
      if (!ok || !window.Razorpay) {
        throw new Error("Could not load Razorpay Checkout script.");
      }
      await new Promise((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: res.razorpay.key_id,
          amount: res.razorpay.amount,
          currency: res.razorpay.currency,
          name: res.razorpay.name,
          description: res.razorpay.description,
          order_id: res.razorpay.order_id,
          prefill: res.razorpay.prefill,
          theme: { color: "#4f46e5" },
          modal: {
            ondismiss: () => reject(new Error("Razorpay checkout closed before completion.")),
          },
          handler: async (response) => {
            try {
              const verified = await api("/api/payments/razorpay/verify", "POST", {
                transaction_id: res.transaction.id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              if (verified.subscription) onPlanUpdated?.(verified.account, verified.subscription);
              if (verified.orders) onGrowthUpdated?.({ ...growth, orders: verified.orders });
              if (verified.transactions) setTransactions(verified.transactions);
              resolve(verified);
            } catch (err) {
              reject(err);
            }
          },
        });
        rzp.open();
      });
      return true;
    }
    return false;
  }

  async function handleSelectPlan(planId) {
    if (planId === subscription.plan_tier) return;
    setSwitchingPlan(planId);
    try {
      const useLive =
        paymentConfig.live_mode &&
        ((selectedGateway === "razorpay" && paymentConfig.razorpay_enabled) ||
          (selectedGateway === "stripe" && paymentConfig.stripe_enabled));

      if (useLive) {
        await launchGatewayCheckout({
          itemType: "plan",
          itemId: planId,
          provider: selectedGateway,
        });
        onToast?.("Payment verified — workspace plan upgraded!", "ok");
      } else {
        const res = await api("/api/growth/plan", "POST", { plan_tier: planId });
        onPlanUpdated?.(res.account, res.subscription);
        onToast?.(`Switched server plan to ${res.subscription?.plan_name || planId} (Dev Mode)`, "ok");
      }
    } catch (err) {
      onToast?.(err.message, "err");
    } finally {
      setSwitchingPlan("");
    }
  }

  async function handleGenerateBlueprint(e) {
    e?.preventDefault();
    setGenerating(true);
    try {
      const res = await api("/api/growth/preview-blueprint", "POST", {
        niche,
        service_offer: serviceOffer,
        location,
        channels,
        goal,
        use_llm: true,
      });
      setBlueprint(res.blueprint);
      onToast?.("Generated live marketing & ad blueprint!", "ok");
    } catch (err) {
      onToast?.(err.message, "err");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSubmitOrder(e, forcedProvider = null) {
    e?.preventDefault?.();
    if (!bookingPkg) return;
    setSubmittingOrder(true);
    try {
      const chosenProvider =
        forcedProvider ||
        (paymentConfig.live_mode &&
        ((selectedGateway === "razorpay" && paymentConfig.razorpay_enabled) ||
          (selectedGateway === "stripe" && paymentConfig.stripe_enabled))
          ? selectedGateway
          : null);

      if (chosenProvider) {
        await launchGatewayCheckout({
          itemType: "addon",
          itemId: bookingPkg.id,
          provider: chosenProvider,
          extraMeta: {
            target_niche: niche,
            target_location: location,
            monthly_ad_budget: budget,
            channels,
            goal,
            notes,
          },
        });
        setBookingPkg(null);
        setNotes("");
        onToast?.(`Payment verified & ${bookingPkg.name} booked!`, "ok");
        return;
      }

      const res = await api("/api/growth/orders", "POST", {
        package_id: bookingPkg.id,
        target_niche: niche,
        target_location: location,
        monthly_ad_budget: budget,
        channels,
        goal,
        notes,
      });
      onGrowthUpdated?.({
        ...growth,
        orders: res.orders || [res.order, ...orders],
      });
      setExpandedOrder(res.order?.id || null);
      setBookingPkg(null);
      setNotes("");
      onToast?.(`${bookingPkg.name} booked! Initial campaign blueprint is ready below.`, "ok");
    } catch (err) {
      onToast?.(err.message, "err");
    } finally {
      setSubmittingOrder(false);
    }
  }

  async function handleOrderStatus(orderId, status) {
    try {
      const res = await api(`/api/growth/orders/${orderId}`, "PATCH", { status });
      onGrowthUpdated?.({
        ...growth,
        orders: orders.map((o) => (o.id === orderId ? res.order : o)),
      });
      onToast?.(`Order marked as ${status.replace("_", " ")}`, "ok");
    } catch (err) {
      onToast?.(err.message, "err");
    }
  }

  async function copyText(key, text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 1600);
      onToast?.("Copied to clipboard", "ok");
    } catch {
      onToast?.("Press Ctrl+C to copy", "err");
    }
  }

  const showPlans = sectionTab === "all" || sectionTab === "plans";
  const showAddons = sectionTab === "all" || sectionTab === "addons";
  const showStudio = sectionTab === "all" || sectionTab === "studio";
  const showOrders = sectionTab === "all" || sectionTab === "orders";

  const seatPct = subscription.max_seats
    ? Math.min(100, Math.round((subscription.seats_used / subscription.max_seats) * 100))
    : 0;
  const creditBarColor =
    subscription.usage_percent >= 85
      ? "bg-amber-500"
      : "bg-indigo-600";

  const recommendedPlanId =
    targetLeadVolume <= 250 ? "starter" : targetLeadVolume <= 1200 ? "growth" : "agency";
  const recommendedPlan = plans.find((p) => p.id === recommendedPlanId);

  async function handlePreviewAddon(addon) {
    setSectionTab("studio");
    setGoal(`Launch ${addon.name} to book qualified client calls`);
    await handleGenerateBlueprint();
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

  return (
    <div className="animate-enter space-y-6">
      {/* Dribbble-style Clean Billing Header + Segmented Navigation */}
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-zinc-800">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            Billing, Plans &amp; Growth Add-Ons
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
            Manage your server subscription, monthly lead credit usage, and done-for-you campaign packages.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200/90 bg-slate-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900">
          {PAGE_TABS.map((t) => {
            const active = sectionTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSectionTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-white text-slate-950 shadow-sm dark:bg-zinc-800 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                {t.label}
                {t.id === "orders" && orders.length > 0 ? ` (${orders.length})` : ""}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dribbble Top Summary Row: Current Plan Summary + Metered Usage Cards */}
      {showPlans && (
        <section className="grid gap-5 lg:grid-cols-[1fr_1.35fr]">
          {/* Current Plan Hero Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Active Subscription
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                  <CreditCard className="h-3.5 w-3.5" /> Monthly Cycle
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-3">
                <div>
                  <h3 className="text-xl font-extrabold text-slate-950 dark:text-white">
                    {subscription.plan_name}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                    Workspace: {account?.company_name}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-extrabold text-slate-950 dark:text-white">
                    {subscription.price_label}
                  </div>
                  <div className="text-[11px] text-slate-400">Resets 1st of month</div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-zinc-800">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                  <Lock className="h-3.5 w-3.5 text-slate-400" />
                  {paymentConfig.live_mode ? "Live Gateway Ready:" : "Gateway Status:"}
                </span>
                {paymentConfig.razorpay_enabled && (
                  <button
                    type="button"
                    onClick={() => setSelectedGateway("razorpay")}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold transition ${
                      selectedGateway === "razorpay"
                        ? "bg-indigo-600 text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    }`}
                  >
                    Razorpay ({paymentConfig.razorpay_currency})
                  </button>
                )}
                {paymentConfig.stripe_enabled && (
                  <button
                    type="button"
                    onClick={() => setSelectedGateway("stripe")}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold transition ${
                      selectedGateway === "stripe"
                        ? "bg-indigo-600 text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    }`}
                  >
                    Stripe (USD)
                  </button>
                )}
                {!paymentConfig.live_mode && (
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                    Dev Mode (Set Razorpay/Stripe keys in .env)
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSectionTab("addons")}
                className="text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Explore Ads Add-Ons →
              </button>
            </div>
          </div>

          {/* Metered Usage Progress Bars Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">Plan Usage &amp; Quotas</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Real-time consumption for the current billing month
                </p>
              </div>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                {subscription.credits_remaining} credits left
              </span>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-zinc-300">Monthly Lead Credits</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {subscription.credits_used.toLocaleString()} / {subscription.credits_limit.toLocaleString()} ({subscription.usage_percent}%)
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                  <div
                    className={`relative h-full overflow-hidden rounded-full transition-all duration-500 ${creditBarColor}`}
                    style={{ width: `${Math.max(3, subscription.usage_percent)}%` }}
                  >
                    <span className="progress-shimmer absolute inset-0" />
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-zinc-300">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    Workspace Team Seats
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {subscription.seats_used} / {subscription.max_seats} seats
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${Math.max(8, seatPct)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Dribbble Pricing Switcher + Clean 3-Column Plan Grid */}
      {showPlans && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-950 dark:text-white">Available Server Plans</h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Switch plans anytime as your lead volume and team size grow.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setPlanView("cards")}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    planView === "cards"
                      ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                      : "text-slate-600 hover:text-slate-900 dark:text-zinc-400"
                  }`}
                >
                  Ticket Cards
                </button>
                <button
                  type="button"
                  onClick={() => setPlanView("compare")}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    planView === "compare"
                      ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                      : "text-slate-600 hover:text-slate-900 dark:text-zinc-400"
                  }`}
                >
                  Compare Matrix
                </button>
              </div>

              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setBillingCycle("monthly")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    billingCycle === "monthly"
                      ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                      : "text-slate-600 hover:text-slate-900 dark:text-zinc-400"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle("annual")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    billingCycle === "annual"
                      ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                      : "text-slate-600 hover:text-slate-900 dark:text-zinc-400"
                  }`}
                >
                  Annual
                  <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                    -20%
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Monthly Lead Volume Calculator */}
          <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/70 via-white to-violet-50/60 p-4 shadow-sm dark:border-indigo-500/25 dark:from-indigo-950/35 dark:via-zinc-900 dark:to-violet-950/25">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                  Interactive Credit Estimator:{" "}
                  <span className="text-indigo-600 dark:text-indigo-400">
                    {targetLeadVolume.toLocaleString()} leads / month
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                  Drag to estimate how many leads you need each month and find your best-fit plan.
                </p>
              </div>
              {recommendedPlan && (
                <div className="rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm dark:border-indigo-500/30 dark:bg-zinc-950 dark:text-zinc-100">
                  Recommended: <span className="text-indigo-600 dark:text-indigo-400">{recommendedPlan.name}</span> · ~${(
                    (billingCycle === "annual"
                      ? Math.round(recommendedPlan.price_monthly * 0.8)
                      : recommendedPlan.price_monthly) / Math.max(1, targetLeadVolume)
                  ).toFixed(2)}
                  /lead
                </div>
              )}
            </div>
            <input
              type="range"
              min={100}
              max={5000}
              step={100}
              value={targetLeadVolume}
              onChange={(e) => setTargetLeadVolume(Number(e.target.value))}
              className="mt-3 w-full accent-indigo-600"
            />
            <div className="mt-1 flex justify-between text-[10px] font-semibold text-slate-400">
              <span>100 leads (Starter)</span>
              <span>1,200 leads (Growth Pro)</span>
              <span>5,000 leads (Agency Scale)</span>
            </div>
          </div>

          {planView === "compare" ? (
            <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50/80 dark:border-zinc-800 dark:bg-zinc-950/70">
                    <tr>
                      <th className="px-6 py-4 font-bold uppercase tracking-wider text-slate-400">Capability</th>
                      {plans.map((p) => {
                        const isCurrent = p.id === subscription.plan_tier;
                        const price = billingCycle === "annual" ? Math.round(p.price_monthly * 0.8) : p.price_monthly;
                        return (
                          <th key={p.id} className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-extrabold text-slate-950 dark:text-white">{p.name}</span>
                              {isCurrent && (
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-extrabold uppercase text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                                  Active
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-lg font-extrabold text-indigo-600 dark:text-indigo-400">
                              ${price}/mo
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {[
                      ["Monthly Lead Credits", (p) => `${p.monthly_credits.toLocaleString()} credits`],
                      [
                        "Cost per Lead",
                        (p) =>
                          `$${(
                            (billingCycle === "annual" ? Math.round(p.price_monthly * 0.8) : p.price_monthly) /
                            p.monthly_credits
                          ).toFixed(3)}`,
                      ],
                      ["Workspace Seats", (p) => `${p.max_seats} seats`],
                      ["AI Call Script & Objection Card", (p) => (p.id === "starter" ? "Template" : "Gemini Tailored")],
                      ["AI Query Planner & Openers", () => "Included"],
                      ["Branded Shareable Audit Links", () => "Unlimited"],
                      ["Slack / Webhook Automation", (p) => (p.id === "starter" ? "Basic" : "Full Suite")],
                      ["Growth, Ads & Voice AI Packs", (p) => (p.id === "agency" ? "Priority Discounts" : "Standard Add-On")],
                    ].map(([label, getter]) => (
                      <tr key={label} className="hover:bg-slate-50/60 dark:hover:bg-zinc-950/40">
                        <td className="px-6 py-3.5 font-semibold text-slate-700 dark:text-zinc-300">{label}</td>
                        {plans.map((p) => (
                          <td key={p.id} className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">
                            {getter(p)}
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr>
                      <td className="px-6 py-4" />
                      {plans.map((p) => {
                        const isCurrent = p.id === subscription.plan_tier;
                        return (
                          <td key={p.id} className="px-5 py-4">
                            <button
                              type="button"
                              disabled={isCurrent || switchingPlan === p.id}
                              onClick={() => handleSelectPlan(p.id)}
                              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                                isCurrent
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                  : "sales-cta text-white shadow-sm"
                              }`}
                            >
                              {isCurrent ? "Current Plan" : `Select ${p.name}`}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-3">
              {plans.map((p) => {
                const isCurrent = p.id === subscription.plan_tier;
                const isPopular = p.id === "growth";
                const isAgency = p.id === "agency";
                const isRecommended = p.id === recommendedPlanId;
                const PlanIcon = isAgency ? Crown : isPopular ? Sparkles : Layers;
                const displayPrice =
                  billingCycle === "annual" ? Math.round(p.price_monthly * 0.8) : p.price_monthly;
                const costPerLead = (displayPrice / Math.max(1, p.monthly_credits)).toFixed(2);

                const topSurface = isPopular
                  ? "bg-gradient-to-br from-[#0e1329] via-[#1d194d] to-[#36145d] text-white"
                  : isAgency
                    ? "bg-gradient-to-br from-violet-50/90 via-white to-amber-50/70 text-slate-950 dark:from-violet-950/40 dark:via-zinc-900 dark:to-amber-950/20 dark:text-white"
                    : "bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/50 text-slate-950 dark:from-sky-950/35 dark:via-zinc-900 dark:to-indigo-950/20 dark:text-white";

                return (
                  <div
                    key={p.id}
                    className={`group relative flex flex-col justify-between overflow-hidden rounded-[26px] border bg-white transition-all duration-300 hover:-translate-y-1.5 dark:bg-zinc-900 ${
                      isRecommended
                        ? "border-indigo-500 ring-2 ring-indigo-500/25 shadow-2xl shadow-indigo-950/15 dark:border-indigo-400"
                        : isCurrent
                          ? "border-emerald-400 ring-1 ring-emerald-500/20 shadow-lg"
                          : "border-slate-200/90 shadow-md shadow-slate-900/5 hover:border-indigo-300 hover:shadow-xl dark:border-zinc-800 dark:hover:border-indigo-500/40"
                    }`}
                  >
                    {/* Iridescent top accent rail */}
                    <div
                      className={`h-1.5 w-full ${
                        isPopular
                          ? "bg-gradient-to-r from-amber-400 via-pink-500 to-indigo-400"
                          : isAgency
                            ? "bg-gradient-to-r from-violet-500 to-amber-400"
                            : "bg-gradient-to-r from-sky-400 to-indigo-500"
                      }`}
                    />

                    {/* Top Ticket Header Zone */}
                    <div className={`relative p-6 pb-5 ${topSurface}`}>
                      {isPopular && (
                        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-pink-500/25 blur-2xl" />
                      )}

                      <div className="relative z-10 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${
                              isPopular
                                ? "bg-white/15 text-amber-300 backdrop-blur-sm"
                                : isAgency
                                  ? "bg-violet-600 text-white shadow-sm"
                                  : "bg-indigo-600 text-white shadow-sm"
                            }`}
                          >
                            <PlanIcon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-sm font-extrabold tracking-tight">{p.name}</div>
                            <div
                              className={`text-[10px] font-semibold ${
                                isPopular ? "text-indigo-200/80" : "text-slate-500 dark:text-zinc-400"
                              }`}
                            >
                              {isRecommended ? "Best match for your volume" : p.badge}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
                            isCurrent
                              ? isPopular
                                ? "bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-400/40"
                                : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                              : isRecommended
                                ? "bg-gradient-to-r from-amber-400 to-pink-500 text-slate-950 shadow-sm"
                                : isPopular
                                  ? "bg-white/15 text-white"
                                  : "bg-white/90 text-slate-700 ring-1 ring-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700"
                          }`}
                        >
                          {isCurrent ? "Active" : isRecommended ? "Recommended" : p.badge}
                        </span>
                      </div>

                      <div className="relative z-10 mt-5 flex items-end justify-between gap-2">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-4xl font-extrabold tracking-tight tabular-nums">${displayPrice}</span>
                          <span
                            className={`text-xs font-semibold ${
                              isPopular ? "text-indigo-200/75" : "text-slate-500 dark:text-zinc-400"
                            }`}
                          >
                            /mo
                          </span>
                        </div>
                        <span
                          className={`rounded-lg px-2 py-1 font-mono text-[10px] font-bold ${
                            isPopular
                              ? "bg-white/10 text-amber-200"
                              : "bg-white/90 text-indigo-700 ring-1 ring-indigo-100 dark:bg-zinc-950 dark:text-indigo-300 dark:ring-zinc-800"
                          }`}
                        >
                          ~${costPerLead}/lead
                        </span>
                      </div>

                      <p
                        className={`relative z-10 mt-2 text-xs leading-relaxed ${
                          isPopular ? "text-indigo-100/80" : "text-slate-600 dark:text-zinc-400"
                        }`}
                      >
                        {p.tagline}
                      </p>

                      {/* 2-Cell Mini Stat Passport Strip */}
                      <div className="relative z-10 mt-4 grid grid-cols-2 gap-2">
                        <div
                          className={`rounded-xl px-3 py-2 ${
                            isPopular
                              ? "border border-white/10 bg-white/[0.08]"
                              : "border border-slate-200/80 bg-white/80 dark:border-zinc-800 dark:bg-zinc-950/60"
                          }`}
                        >
                          <div
                            className={`text-[10px] font-bold uppercase tracking-wider ${
                              isPopular ? "text-indigo-200/70" : "text-slate-400"
                            }`}
                          >
                            Credits
                          </div>
                          <div className="mt-0.5 text-sm font-extrabold tabular-nums">
                            {p.monthly_credits.toLocaleString()}/mo
                          </div>
                        </div>
                        <div
                          className={`rounded-xl px-3 py-2 ${
                            isPopular
                              ? "border border-white/10 bg-white/[0.08]"
                              : "border border-slate-200/80 bg-white/80 dark:border-zinc-800 dark:bg-zinc-950/60"
                          }`}
                        >
                          <div
                            className={`text-[10px] font-bold uppercase tracking-wider ${
                              isPopular ? "text-indigo-200/70" : "text-slate-400"
                            }`}
                          >
                            Team
                          </div>
                          <div className="mt-0.5 text-sm font-extrabold tabular-nums">{p.max_seats} seats</div>
                        </div>
                      </div>
                    </div>

                    {/* Perforated Ticket Divider with Side Notches */}
                    <div className="relative flex items-center bg-white dark:bg-zinc-900">
                      <span className="-ml-3 h-6 w-6 shrink-0 rounded-full border-r border-slate-200 bg-[#f6f7fb] dark:border-zinc-800 dark:bg-[#070a12]" />
                      <div className="h-px w-full border-t border-dashed border-slate-200 dark:border-zinc-700" />
                      <span className="-mr-3 h-6 w-6 shrink-0 rounded-full border-l border-slate-200 bg-[#f6f7fb] dark:border-zinc-800 dark:bg-[#070a12]" />
                    </div>

                    {/* Bottom Deliverables + CTA Zone */}
                    <div className="flex flex-1 flex-col justify-between bg-white p-6 pt-4 dark:bg-zinc-900">
                      <ul className="space-y-2.5">
                        {(p.features || []).map((f) => (
                          <li key={f} className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-zinc-300">
                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                              <Check className="h-2.5 w-2.5" strokeWidth={3} />
                            </span>
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>

                      <button
                        type="button"
                        disabled={isCurrent || switchingPlan === p.id}
                        onClick={() => handleSelectPlan(p.id)}
                        className={`mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                          isCurrent
                            ? "cursor-default border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : isPopular
                              ? "sales-cta text-white shadow-md"
                              : "bg-slate-950 text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 dark:hover:bg-indigo-400"
                        }`}
                      >
                        {isCurrent ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Active on Workspace
                          </>
                        ) : switchingPlan === p.id ? (
                          "Updating…"
                        ) : (
                          <>
                            Choose {p.name} <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {transactions.length > 0 && (
            <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-4 dark:border-zinc-800 dark:bg-zinc-950/40">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Gateway Payment Receipts ({transactions.length})
              </div>
              <div className="space-y-2">
                {transactions.slice(0, 6).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{tx.item_name}</span>
                      <span className="ml-2 text-[11px] text-slate-400 uppercase">{tx.provider}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-slate-700 dark:text-zinc-200">
                        {tx.currency} {(tx.amount_minor / 100).toLocaleString()}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          tx.status === "paid"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                        }`}
                      >
                        {tx.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Done-For-You Marketing & Ads Add-On Cards */}
      {showAddons && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-950 dark:text-white">
                <Megaphone className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Marketing Strategy, Ads &amp; Campaign Add-Ons
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Optional one-time or retainer packages when you want our team to build and launch your campaigns.
              </p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {addons.map((a) => {
              const featured = a.id === "ads_launch";
              const isRetainer = a.id === "managed_growth";
              const isVoice = a.id === "voice_pitch";
              const AddonIcon = isVoice ? PhoneCall : isRetainer ? ShieldCheck : featured ? Rocket : Zap;
              return (
                <div
                  key={a.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-6 transition-all duration-200 dark:bg-zinc-900 ${
                    featured
                      ? "border-indigo-500 ring-2 ring-indigo-500/15 shadow-lg dark:border-indigo-400"
                      : "border-slate-200/90 shadow-sm hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-zinc-800"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          featured
                            ? "bg-indigo-600 text-white"
                            : "border border-slate-200 bg-slate-50 text-slate-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        <AddonIcon className="h-3 w-3" /> {a.badge}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                        <Clock className="h-3 w-3" />
                        {a.turnaround}
                      </span>
                    </div>

                    <h4 className="mt-4 text-base font-extrabold text-slate-950 dark:text-white">{a.name}</h4>
                    <div className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                      {a.price_label}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">{a.summary}</p>

                    <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                      <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Deliverables
                      </div>
                      <ul className="space-y-2">
                        {(a.deliverables || []).map((d) => (
                          <li key={d} className="flex items-start gap-2 text-xs text-slate-700 dark:text-zinc-300">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-2">
                    <button
                      type="button"
                      onClick={() => setBookingPkg(a)}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                        featured
                          ? "sales-cta text-white shadow-sm"
                          : "border border-slate-200 bg-slate-950 text-white hover:bg-indigo-600 dark:border-zinc-700 dark:bg-white dark:text-slate-950"
                      }`}
                    >
                      <Rocket className="h-3.5 w-3.5" />
                      Book {a.badge} Pack
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePreviewAddon(a)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                    >
                      <Sparkles className="h-3 w-3" />
                      Preview AI Blueprint First
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Interactive Live Strategy & Ad Blueprint Studio */}
      {showStudio && (
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                <Sparkles className="h-3 w-3" /> Interactive Preview Studio
              </span>
              <h3 className="mt-1.5 text-base font-extrabold text-slate-950 dark:text-white">
                Preview Your Marketing Strategy &amp; Ad Copy Live
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Test how a tailored ad &amp; outreach campaign looks for your niche before ordering a full launch pack.
              </p>
            </div>
            <div className="relative flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-slate-50 px-3.5 py-2 text-[11px] font-bold dark:border-zinc-800 dark:bg-zinc-950">
              <Megaphone className="animate-bob h-3.5 w-3.5 text-pink-500" />
              <span className="text-slate-700 dark:text-zinc-300">Ads</span>
              <span className="relative h-0.5 w-10 bg-slate-200 dark:bg-zinc-800">
                <span className="funnel-packet absolute -top-1 h-2.5 w-2.5 rounded-full bg-pink-500" />
              </span>
              <span className="text-slate-700 dark:text-zinc-300">Audit</span>
              <span className="relative h-0.5 w-10 bg-slate-200 dark:bg-zinc-800">
                <span className="funnel-packet absolute -top-1 h-2.5 w-2.5 rounded-full bg-emerald-500 [animation-delay:-1.4s]" />
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">Sales Calls</span>
            </div>
          </div>

          <form onSubmit={handleGenerateBlueprint} className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Target Niche</label>
              <input
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="e.g. dental clinics"
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">City / Market</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Mumbai"
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Your Offer</label>
              <input
                value={serviceOffer}
                onChange={(e) => setServiceOffer(e.target.value)}
                placeholder="a website with online booking"
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">Campaign Goal</label>
              <input
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="Book 15+ sales calls"
                className={inputCls}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 lg:col-span-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Channels:</span>
                {AD_CHANNEL_OPTIONS.map((ch) => {
                  const active = channels.includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => toggleChannel(ch)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        active
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200"
                          : "border-slate-200 bg-slate-50 text-slate-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400"
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={generating}
                className="sales-cta inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold text-white shadow-sm disabled:opacity-60"
              >
                <Target className="h-3.5 w-3.5" />
                {generating ? "Building Strategy…" : "Generate Live Campaign Blueprint"}
              </button>
            </div>
          </form>

          {blueprint && (
            <div className="animate-enter mt-6 space-y-5 border-t border-slate-200 pt-5 dark:border-zinc-800">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-500/25 dark:bg-indigo-950/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">{blueprint.headline}</h4>
                  <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    {blueprint.from_llm ? "Gemini AI Strategy" : "Blueprint Engine"}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
                  <strong>Positioning:</strong> {blueprint.positioning}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                  <strong>Target Audience:</strong> {blueprint.target_audience}
                </p>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                {(blueprint.ad_angles || []).map((ad, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                          {ad.channel}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(`ad-${idx}`, `${ad.hook}\n\n${ad.primary_text}\nCTA: ${ad.cta}`)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          {copiedKey === `ad-${idx}` ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          {copiedKey === `ad-${idx}` ? "Copied" : "Copy Ad"}
                        </button>
                      </div>
                      <div className="mt-2 text-xs font-extrabold text-slate-900 dark:text-white">{ad.hook}</div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-zinc-300">
                        {ad.primary_text}
                      </p>
                    </div>
                    <div className="mt-3 inline-flex w-fit rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                      CTA: {ad.cta}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {(blueprint.outreach_sequence || []).map((stepItem, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        {stepItem.day}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(`seq-${idx}`, stepItem.message)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600 dark:text-zinc-400"
                      >
                        {copiedKey === `seq-${idx}` ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        Copy
                      </button>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-zinc-300">{stepItem.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {transactions.length > 0 && (
            <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-4 dark:border-zinc-800 dark:bg-zinc-950/40">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Gateway Payment Receipts ({transactions.length})
              </div>
              <div className="space-y-2">
                {transactions.slice(0, 6).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{tx.item_name}</span>
                      <span className="ml-2 text-[11px] text-slate-400 uppercase">{tx.provider}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-slate-700 dark:text-zinc-200">
                        {tx.currency} {(tx.amount_minor / 100).toLocaleString()}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          tx.status === "paid"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                        }`}
                      >
                        {tx.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Dribbble-style Orders & Billing History Table */}
      {showOrders && (
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-4 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <FileText className="h-4 w-4 text-slate-400" />
              <div>
                <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                  Campaign Orders &amp; Billing History ({orders.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Track add-on packages, deliverables, and status updates
                </p>
              </div>
            </div>
          </div>

          {!orders.length ? (
            <div className="p-10 text-center">
              <p className="text-sm font-bold text-slate-800 dark:text-zinc-200">No campaign orders yet</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                Your booked strategy &amp; ads add-ons will appear in this billing ledger with instant deliverable kits.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
              <div className="hidden grid-cols-[1.4fr_1.1fr_0.7fr_0.7fr_auto] gap-4 bg-slate-50/70 px-6 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 md:grid dark:bg-zinc-950/60 dark:text-zinc-400">
                <span>Package</span>
                <span>Target Market</span>
                <span>Price</span>
                <span>Status</span>
                <span className="text-right">Action</span>
              </div>

              {orders.map((ord) => {
                const isOpen = expandedOrder === ord.id;
                return (
                  <div key={ord.id} className="px-6 py-4">
                    <div className="grid items-center gap-3 md:grid-cols-[1.4fr_1.1fr_0.7fr_0.7fr_auto] md:gap-4">
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">{ord.package_name}</div>
                        <div className="text-[11px] text-slate-400">
                          #{(ord.id || "").slice(0, 8)} · {(ord.created_at || "").slice(0, 10)}
                        </div>
                      </div>

                      <div className="text-xs text-slate-600 dark:text-zinc-300">
                        <span className="font-semibold">{ord.target_niche}</span> · {ord.target_location}
                        {ord.monthly_ad_budget ? <div className="text-[11px] text-slate-400">{ord.monthly_ad_budget}</div> : null}
                      </div>

                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">{ord.price_label}</div>

                      <div>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                            ORDER_STATUS_BADGE[ord.status] || ORDER_STATUS_BADGE.requested
                          }`}
                        >
                          {ord.status.replace("_", " ")}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedOrder(isOpen ? null : ord.id)}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                        >
                          {isOpen ? "Hide Kit" : "View Kit"}
                        </button>
                        {ord.status !== "cancelled" && ord.status !== "delivered" && (
                          <button
                            type="button"
                            onClick={() => handleOrderStatus(ord.id, "cancelled")}
                            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-zinc-400 dark:hover:bg-red-500/10"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>

                    {isOpen && ord.deliverable && (
                      <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {ord.deliverable.headline}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-zinc-300">
                          {ord.deliverable.positioning}
                        </p>
                        <div className="grid gap-3 md:grid-cols-3">
                          {(ord.deliverable.ad_angles || []).map((ad, i) => (
                            <div
                              key={i}
                              className="rounded-lg border border-slate-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
                            >
                              <div className="text-[10px] font-extrabold uppercase text-indigo-600 dark:text-indigo-400">
                                {ad.channel}
                              </div>
                              <div className="mt-1 text-xs font-bold text-slate-900 dark:text-white">{ad.hook}</div>
                              <p className="mt-1 text-[11px] text-slate-600 dark:text-zinc-400">{ad.primary_text}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {transactions.length > 0 && (
            <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-4 dark:border-zinc-800 dark:bg-zinc-950/40">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Gateway Payment Receipts ({transactions.length})
              </div>
              <div className="space-y-2">
                {transactions.slice(0, 6).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{tx.item_name}</span>
                      <span className="ml-2 text-[11px] text-slate-400 uppercase">{tx.provider}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-slate-700 dark:text-zinc-200">
                        {tx.currency} {(tx.amount_minor / 100).toLocaleString()}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          tx.status === "paid"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                        }`}
                      >
                        {tx.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Booking Modal */}
      {bookingPkg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm"
          onClick={() => setBookingPkg(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-enter w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  {bookingPkg.price_label}
                </span>
                <h3 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">{bookingPkg.name}</h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">{bookingPkg.summary}</p>
              </div>
            </div>

            <form onSubmit={handleSubmitOrder} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Target Niche
                  </label>
                  <input required value={niche} onChange={(e) => setNiche(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Target City / Region
                  </label>
                  <input required value={location} onChange={(e) => setLocation(e.target.value)} className={inputCls} />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  Target Channels
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {AD_CHANNEL_OPTIONS.map((ch) => {
                    const active = channels.includes(ch);
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => toggleChannel(ch)}
                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          active
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200"
                            : "border-slate-200 bg-slate-50 text-slate-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400"
                        }`}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  Planned Monthly Ad Spend
                </label>
                <input
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="e.g. $500 - $1,500 / mo"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  Campaign Goal &amp; Notes
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any specific offer details, landing page link, or target client profile…"
                  className={inputCls}
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setBookingPkg(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                {paymentConfig.razorpay_enabled && (
                  <button
                    type="button"
                    disabled={submittingOrder}
                    onClick={() => handleSubmitOrder(null, "razorpay")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    Pay with Razorpay ({paymentConfig.razorpay_currency})
                  </button>
                )}
                {paymentConfig.stripe_enabled && (
                  <button
                    type="button"
                    disabled={submittingOrder}
                    onClick={() => handleSubmitOrder(null, "stripe")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    Pay with Stripe (USD)
                  </button>
                )}
                {!paymentConfig.live_mode && (
                  <button
                    type="submit"
                    disabled={submittingOrder}
                    className="sales-cta inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-extrabold text-white shadow-sm disabled:opacity-60"
                  >
                    <Rocket className="h-3.5 w-3.5" />
                    {submittingOrder ? "Submitting…" : `Confirm ${bookingPkg.price_label}`}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
