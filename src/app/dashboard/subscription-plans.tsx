"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const PLANS = [
  {
    id: "premium",
    name: "Premium",
    description: "L'essentiel pour bien démarrer.",
    monthly: 12.90,
    annual: 150,
    features: ["Accès complet aux fonctionnalités", "Support par email", "1 utilisateur"],
  },
  {
    id: "premium_max",
    name: "Max",
    description: "La puissance maximale, sans compromis.",
    monthly: 25.90,
    annual: 285,
    features: [
      "Tout ce qu'inclut Premium",
      "Support prioritaire 24/7",
      "Jusqu'à 5 utilisateurs",
      "Fonctionnalités avancées",
    ],
    highlighted: true,
  },
];

type Props = {
  isSubscribed: boolean;
  currentPlan?: "premium" | "premium_max" | null;
};

export function SubscriptionPlans({ isSubscribed, currentPlan }: Props) {
  const router = useRouter();
  const [billing, setBilling] = useState<"monthly" | "annual">("monthly");
  const [loading, setLoading] = useState<string | null>(null);

  const handleSubscribe = async (planId: string) => {
    setLoading(planId);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId, billing }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } finally {
      setLoading(null);
    }
  };

  const handleCancel = async () => {
    setLoading("cancel");
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (data.success) router.refresh();
    } finally {
      setLoading(null);
    }
  };

  const handleUpgrade = async () => {
    setLoading("upgrade");
    try {
      await fetch("/api/stripe/upgrade", { method: "POST" });
      router.refresh();
    } finally {
      setLoading(null);
    }
  };

  if (isSubscribed) {
    const plan = PLANS.find((p) => p.id === currentPlan);

    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-900 space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              {plan?.name ?? "Plan actif"}
            </p>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
              Actif
            </span>
          </div>
          {plan && (
            <ul className="mt-2 space-y-1">
              {plan.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                  <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="none">
                    <path d="M3 8l3.5 3.5L13 4.5" stroke="#71717a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {f}
                </li>
              ))}
            </ul>
          )}
        </div>

        {currentPlan === "premium" && (
          <button
            onClick={handleUpgrade}
            disabled={loading === "upgrade"}
            className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {loading === "upgrade" ? "Mise à jour…" : "Passer à Max"}
          </button>
        )}

        <button
          onClick={handleCancel}
          disabled={loading === "cancel"}
          className="w-full rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
        >
          {loading === "cancel" ? "Redirection…" : "Se désabonner"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toggle mensuel / annuel */}
      <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-900 w-fit">
        <button
          onClick={() => setBilling("monthly")}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            billing === "monthly"
              ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-50"
              : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
          }`}
        >
          Mensuel
        </button>
        <button
          onClick={() => setBilling("annual")}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            billing === "annual"
              ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-50"
              : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
          }`}
        >
          Annuel
          <span className="ml-1.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
            -15%
          </span>
        </button>
      </div>

      {/* Cartes des plans */}
      <div className="flex flex-col gap-3">
        {PLANS.map((plan) => (
          <div
            key={plan.id}
            className={`rounded-xl border p-4 space-y-3 transition-colors ${
              plan.highlighted
                ? "border-zinc-900 bg-zinc-900 dark:border-zinc-100 dark:bg-zinc-950"
                : "border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900"
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className={`font-semibold text-sm ${plan.highlighted ? "text-white dark:text-zinc-50" : "text-zinc-900 dark:text-zinc-50"}`}>
                  {plan.name}
                </p>
                <p className={`text-xs mt-0.5 ${plan.highlighted ? "text-zinc-400" : "text-zinc-500 dark:text-zinc-400"}`}>
                  {plan.description}
                </p>
              </div>
              <div className="text-right">
                <span className={`text-lg font-bold ${plan.highlighted ? "text-white dark:text-zinc-50" : "text-zinc-900 dark:text-zinc-50"}`}>
                  {billing === "monthly" ? `${plan.monthly} €` : `${plan.annual} €`}
                </span>
                <span className={`text-xs block ${plan.highlighted ? "text-zinc-400" : "text-zinc-500 dark:text-zinc-400"}`}>
                  {billing === "monthly" ? "/ mois" : "/ an"}
                </span>
              </div>
            </div>

            <ul className="space-y-1">
              {plan.features.map((f) => (
                <li key={f} className={`flex items-center gap-2 text-xs ${plan.highlighted ? "text-zinc-300" : "text-zinc-600 dark:text-zinc-400"}`}>
                  <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="none">
                    <path d="M3 8l3.5 3.5L13 4.5" stroke={plan.highlighted ? "#a1a1aa" : "#71717a"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {f}
                </li>
              ))}
            </ul>

            <button
              onClick={() => handleSubscribe(plan.id)}
              disabled={loading === plan.id}
              className={`w-full rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                plan.highlighted
                  ? "bg-white text-zinc-900 hover:bg-zinc-100 dark:bg-zinc-50 dark:hover:bg-zinc-200"
                  : "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
              }`}
            >
              {loading === plan.id ? "Redirection…" : "Choisir ce plan"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
