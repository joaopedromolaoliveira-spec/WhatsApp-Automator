import { Router } from "express";
import Stripe from "stripe";
import { db, usersTable, plansTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { CreateCheckoutSessionBody } from "@workspace/api-zod";
import { logger } from "../lib/logger";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", { apiVersion: "2026-06-24.dahlia" });
const router = Router();

function getBaseUrl(): string {
  const domains = process.env.REPLIT_DOMAINS?.split(",")[0];
  return domains ? `https://${domains}` : "http://localhost:3000";
}

router.post("/billing/subscribe", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const parsed = CreateCheckoutSessionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [plan] = await db.select().from(plansTable).where(eq(plansTable.id, parsed.data.planId)).limit(1);
  if (!plan) { res.status(404).json({ error: "Plan not found" }); return; }
  if (!plan.stripePriceId) { res.status(400).json({ error: "Plan has no Stripe price configured" }); return; }

  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({ email: user.email, name: user.name });
    customerId = customer.id;
    await db.update(usersTable).set({ stripeCustomerId: customerId }).where(eq(usersTable.id, user.id));
  }

  const base = getBaseUrl();
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{ price: plan.stripePriceId, quantity: 1 }],
    success_url: `${base}/billing?success=1`,
    cancel_url: `${base}/plans?canceled=1`,
    metadata: { userId: String(user.id), planId: String(plan.id) },
  });

  res.json({ url: session.url });
});

router.post("/billing/portal", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  if (!user.stripeCustomerId) {
    res.status(400).json({ error: "No billing account found" });
    return;
  }
  const base = getBaseUrl();
  const portal = await stripe.billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: `${base}/billing`,
  });
  res.json({ url: portal.url });
});

router.get("/billing/subscription", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;

  // Check trial
  if (!user.planId && user.trialEndsAt) {
    const trialEnd = new Date(user.trialEndsAt);
    if (trialEnd > new Date()) {
      res.json({ status: "trial", planId: null, planName: null, currentPeriodEnd: null, trialEndsAt: user.trialEndsAt.toISOString() });
      return;
    }
  }

  if (!user.stripeSubscriptionId) {
    res.json({ status: user.planId ? "active" : "none", planId: user.planId, planName: null, currentPeriodEnd: null, trialEndsAt: user.trialEndsAt?.toISOString() ?? null });
    return;
  }

  try {
    const sub = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);
    res.json({
      status: sub.status === "active" ? "active" : sub.status === "canceled" ? "canceled" : "expired",
      planId: user.planId,
      planName: null,
      currentPeriodEnd: new Date((sub as any).current_period_end * 1000).toISOString(),
      trialEndsAt: user.trialEndsAt?.toISOString() ?? null,
    });
  } catch {
    res.json({ status: "none", planId: null, planName: null, currentPeriodEnd: null, trialEndsAt: null });
  }
});

router.post("/billing/webhook", async (req, res): Promise<void> => {
  const sig = req.headers["stripe-signature"] as string;
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET || "");
  } catch (err: any) {
    logger.warn({ err }, "Stripe webhook signature error");
    res.status(400).json({ error: "Invalid signature" });
    return;
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as any;
    const userId = parseInt(session.metadata?.userId || "0", 10);
    const planId = parseInt(session.metadata?.planId || "0", 10);
    if (userId && planId) {
      await db.update(usersTable).set({
        planId,
        stripeSubscriptionId: session.subscription as string,
        subscriptionStatus: "active",
        isBlocked: false,
      }).where(eq(usersTable.id, userId));
    }
  }

  if (event.type === "customer.subscription.deleted" || event.type === "customer.subscription.updated") {
    const sub = event.data.object as Stripe.Subscription;
    const customer = await stripe.customers.retrieve(sub.customer as string);
    if (!customer.deleted && customer.email) {
      const [user] = await db.select().from(usersTable).where(eq(usersTable.stripeCustomerId, sub.customer as string)).limit(1);
      if (user) {
        const status = sub.status === "active" ? "active" : "canceled";
        await db.update(usersTable).set({
          subscriptionStatus: status,
          isBlocked: sub.status !== "active",
        }).where(eq(usersTable.id, user.id));
      }
    }
  }

  res.json({ success: true });
});

export default router;
