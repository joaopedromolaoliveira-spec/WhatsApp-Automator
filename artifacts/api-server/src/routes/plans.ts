import { Router } from "express";
import { db, plansTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";
import { CreatePlanBody, UpdatePlanBody, UpdatePlanParams, DeletePlanParams } from "@workspace/api-zod";

const router = Router();

router.get("/plans", requireAuth, async (req, res): Promise<void> => {
  const plans = await db.select().from(plansTable).where(eq(plansTable.isActive, true));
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

router.post("/plans", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreatePlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [plan] = await db.insert(plansTable).values(parsed.data).returning();
  res.status(201).json({
    id: plan.id,
    name: plan.name,
    description: plan.description,
    price: plan.price,
    interval: plan.interval,
    stripePriceId: plan.stripePriceId,
    maxConversations: plan.maxConversations,
    maxKnowledgeItems: plan.maxKnowledgeItems,
    aiEnabled: plan.aiEnabled,
    isActive: plan.isActive,
  });
});

router.put("/plans/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const parsed = UpdatePlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [plan] = await db.update(plansTable).set(parsed.data).where(eq(plansTable.id, id)).returning();
  if (!plan) { res.status(404).json({ error: "Not found" }); return; }

  res.json({
    id: plan.id,
    name: plan.name,
    description: plan.description,
    price: plan.price,
    interval: plan.interval,
    stripePriceId: plan.stripePriceId,
    maxConversations: plan.maxConversations,
    maxKnowledgeItems: plan.maxKnowledgeItems,
    aiEnabled: plan.aiEnabled,
    isActive: plan.isActive,
  });
});

router.delete("/plans/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(plansTable).where(eq(plansTable.id, id));
  res.sendStatus(204);
});

export default router;
