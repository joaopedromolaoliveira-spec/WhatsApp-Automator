import { Router } from "express";
import { db, usersTable, plansTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";
import { AdminUpdateUserBody, CreatePlanBody, UpdatePlanBody } from "@workspace/api-zod";

const router = Router();

router.get("/admin/users", requireAdmin, async (req, res): Promise<void> => {
  const limit = parseInt(req.query.limit as string || "50", 10);
  const offset = parseInt(req.query.offset as string || "0", 10);

  const users = await db.select().from(usersTable).limit(limit).offset(offset);

  const result = await Promise.all(users.map(async (u) => {
    let planName: string | null = null;
    if (u.planId) {
      const [plan] = await db.select().from(plansTable).where(eq(plansTable.id, u.planId)).limit(1);
      planName = plan?.name ?? null;
    }
    return {
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      planId: u.planId,
      planName,
      isBlocked: u.isBlocked,
      trialEndsAt: u.trialEndsAt?.toISOString() ?? null,
      stripeCustomerId: u.stripeCustomerId,
      whatsappStatus: null,
      createdAt: u.createdAt.toISOString(),
    };
  }));

  res.json(result);
});

router.patch("/admin/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const parsed = AdminUpdateUserBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [user] = await db.update(usersTable).set(parsed.data).where(eq(usersTable.id, id)).returning();
  if (!user) { res.status(404).json({ error: "Not found" }); return; }

  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    planId: user.planId,
    planName: null,
    isBlocked: user.isBlocked,
    trialEndsAt: user.trialEndsAt?.toISOString() ?? null,
    stripeCustomerId: user.stripeCustomerId,
    whatsappStatus: null,
    createdAt: user.createdAt.toISOString(),
  });
});

router.post("/admin/users/:id/block", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.update(usersTable).set({ isBlocked: true }).where(eq(usersTable.id, id));
  res.json({ success: true });
});

router.post("/admin/users/:id/unblock", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.update(usersTable).set({ isBlocked: false }).where(eq(usersTable.id, id));
  res.json({ success: true });
});

router.patch("/admin/users/:id/plan", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { planId } = req.body;
  const [user] = await db.update(usersTable).set({ planId: planId ?? null, isBlocked: false }).where(eq(usersTable.id, id)).returning();
  if (!user) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ success: true });
});

// Admin plan management (all plans, incl. inactive)
router.get("/admin/plans", requireAdmin, async (req, res): Promise<void> => {
  const plans = await db.select().from(plansTable);
  res.json(plans.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    price: p.price,
    interval: p.interval,
    stripePriceId: p.stripePriceId,
    maxConversations: p.maxConversations,
    maxKnowledgeItems: p.maxKnowledgeItems,
    aiEnabled: p.aiEnabled,
    isActive: p.isActive,
  })));
});

router.post("/admin/plans", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreatePlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [plan] = await db.insert(plansTable).values(parsed.data).returning();
  res.status(201).json({ id: plan.id, name: plan.name, description: plan.description, price: plan.price, interval: plan.interval, stripePriceId: plan.stripePriceId, maxConversations: plan.maxConversations, maxKnowledgeItems: plan.maxKnowledgeItems, aiEnabled: plan.aiEnabled, isActive: plan.isActive });
});

router.put("/admin/plans/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = UpdatePlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [plan] = await db.update(plansTable).set(parsed.data).where(eq(plansTable.id, id)).returning();
  if (!plan) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ id: plan.id, name: plan.name, description: plan.description, price: plan.price, interval: plan.interval, stripePriceId: plan.stripePriceId, maxConversations: plan.maxConversations, maxKnowledgeItems: plan.maxKnowledgeItems, aiEnabled: plan.aiEnabled, isActive: plan.isActive });
});

router.delete("/admin/plans/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(plansTable).where(eq(plansTable.id, id));
  res.sendStatus(204);
});

export default router;
