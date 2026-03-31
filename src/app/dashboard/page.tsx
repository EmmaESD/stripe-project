import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { stripe } from "@/lib/stripe";
import { Suspense } from "react";
import { SubscriptionPlans } from "./subscription-plans";
import { RefreshOnSuccess } from "./refresh-on-success";

const PREMIUM_PRICE_IDS = [
  process.env.STRIPE_MONTHLY_PREMIUM,
  process.env.STRIPE_YEARLY_PREMIUM,
];

const MAX_PRICE_IDS = [
  process.env.STRIPE_MONTHLY_MAX,
  process.env.STRIPE_YEARLY_MAX,
];

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user?.email) {
    redirect("/auth/signin");
  }

  let user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: {
      id: true,
      name: true,
      email: true,
      stripeCustomerId: true,
      stripeSubscriptionId: true,
      stripePriceId: true,
      stripeStatus: true,
    },
  });

  // Si la DB ne montre pas d'abonnement actif mais qu'un customer Stripe existe,
  // on vérifie directement chez Stripe (cas où le webhook n'a pas été reçu)
  if (user?.stripeCustomerId && user.stripeStatus !== "active") {
    const subscriptions = await stripe.subscriptions.list({
      customer: user.stripeCustomerId,
      status: "active",
      limit: 1,
    });

    // On ignore les abonnements en cours d'annulation (cancel_at_period_end)
    const activeSub = subscriptions.data.find((s) => !s.cancel_at_period_end);
    if (activeSub) {
      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
          stripeSubscriptionId: activeSub.id,
          stripePriceId: activeSub.items.data[0].price.id,
          stripeStatus: activeSub.status,
        },
        select: {
          id: true,
          name: true,
          email: true,
          stripeCustomerId: true,
          stripeSubscriptionId: true,
          stripePriceId: true,
          stripeStatus: true,
        },
      });
      user = updatedUser;
    }
  }

  const isSubscribed = user?.stripeStatus === "active";

  const currentPlan = isSubscribed
    ? PREMIUM_PRICE_IDS.includes(user?.stripePriceId ?? "")
      ? "premium"
      : MAX_PRICE_IDS.includes(user?.stripePriceId ?? "")
        ? "premium_max"
        : null
    : null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black p-4">
      <div className="w-full max-w-3xl rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h1 className="mb-6 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Dashboard
        </h1>

        <div className="flex gap-6">
          {/* Colonne gauche — infos utilisateur */}
          <div className="flex-1 space-y-4">
            <p className="text-zinc-600 dark:text-zinc-400">
              Bienvenue, {user?.name} !
            </p>
            <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-900 space-y-2">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                <span className="font-medium text-zinc-900 dark:text-zinc-50">Email :</span>{" "}
                {user?.email}
              </p>
            </div>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <button
                type="submit"
                className="w-full rounded-lg border border-zinc-300 px-4 py-2.5 font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Se déconnecter
              </button>
            </form>
          </div>

          {/* Séparateur vertical */}
          <div className="w-px bg-zinc-200 dark:bg-zinc-800" />

          {/* Colonne droite — abonnement */}
          <div className="flex-1 space-y-4">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              {isSubscribed ? "Mon abonnement" : "Abonnement"}
            </h2>
            <Suspense>
              <RefreshOnSuccess />
            </Suspense>
            <SubscriptionPlans isSubscribed={isSubscribed} currentPlan={currentPlan} />
          </div>
        </div>
      </div>
    </div>
  );
}
