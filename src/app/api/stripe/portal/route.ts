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
    return NextResponse.json({ error: "Aucun customer Stripe trouvé" }, { status: 404 });
  }

  let subscriptionId = user.stripeSubscriptionId;

  // Si l'ID n'est pas en DB, on le récupère directement depuis Stripe
  if (!subscriptionId) {
    const subscriptions = await stripe.subscriptions.list({
      customer: user.stripeCustomerId,
      status: "active",
      limit: 1,
    });
    subscriptionId = subscriptions.data[0]?.id ?? null;
  }

  if (!subscriptionId) {
    return NextResponse.json({ error: "Aucun abonnement actif trouvé" }, { status: 404 });
  }

  await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: true,
  });

  await prisma.user.update({
    where: { id: user.id },
    data: {
      stripeStatus: "canceled",
      stripeSubscriptionId: subscriptionId,
    },
  });

  return NextResponse.json({ success: true });
}
