import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { stripe } from "@/lib/stripe";

export async function POST() {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user?.stripeCustomerId) {
    return NextResponse.json({ error: "Aucun customer Stripe trouvé" }, { status: 400 });
  }

  // Récupérer l'abonnement actif directement depuis Stripe
  const subscriptions = await stripe.subscriptions.list({
    customer: user.stripeCustomerId,
    status: "active",
    limit: 1,
  });

  // On prend le premier abonnement actif, cancel_at_period_end ou non
  const subscription = subscriptions.data[0];

  if (!subscription) {
    return NextResponse.json({ error: "Aucun abonnement actif trouvé" }, { status: 400 });
  }

  const subscriptionId = subscription.id;
  const currentBilling = subscription.items.data[0].price.recurring?.interval === "year"
    ? "annual"
    : "monthly";

  const newPriceId = currentBilling === "annual"
    ? process.env.STRIPE_YEARLY_MAX!
    : process.env.STRIPE_MONTHLY_MAX!;

  try {
    // Met à jour le price sur l'abonnement existant, Stripe gère la proration
    await stripe.subscriptions.update(subscriptionId, {
      items: [{ id: subscription.items.data[0].id, price: newPriceId }],
      proration_behavior: "create_prorations",
      cancel_at_period_end: false,
    });
  } catch (err) {
    console.error("[upgrade] stripe.subscriptions.update error:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      stripeSubscriptionId: subscriptionId,
      stripePriceId: newPriceId,
      stripeStatus: "active",
    },
  });

  return NextResponse.json({ success: true });
}
