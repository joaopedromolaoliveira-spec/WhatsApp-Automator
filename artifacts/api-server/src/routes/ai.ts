import { Router } from "express";
import { db, aiConfigsTable, knowledgeItemsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { UpdateAiConfigBody, CreateKnowledgeItemBody, UpdateKnowledgeItemBody, UpdateKnowledgeItemParams, DeleteKnowledgeItemParams } from "@workspace/api-zod";

const router = Router();

// AI Config
router.get("/ai/config", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const [config] = await db.select().from(aiConfigsTable)
    .where(eq(aiConfigsTable.userId, user.id)).limit(1);

  if (!config) {
    // Create default config
    const [newConfig] = await db.insert(aiConfigsTable).values({ userId: user.id }).returning();
    res.json({
      id: newConfig.id,
      systemPrompt: newConfig.systemPrompt,
      isEnabled: newConfig.isEnabled,
      model: newConfig.model,
      temperature: newConfig.temperature,
      humanTransferKeywords: newConfig.humanTransferKeywords,
    });
    return;
  }

  res.json({
    id: config.id,
    systemPrompt: config.systemPrompt,
    isEnabled: config.isEnabled,
    model: config.model,
    temperature: config.temperature,
    humanTransferKeywords: config.humanTransferKeywords,
  });
});

router.put("/ai/config", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const parsed = UpdateAiConfigBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [existing] = await db.select().from(aiConfigsTable)
    .where(eq(aiConfigsTable.userId, user.id)).limit(1);

  let config;
  if (existing) {
    [config] = await db.update(aiConfigsTable).set(parsed.data).where(eq(aiConfigsTable.userId, user.id)).returning();
  } else {
    [config] = await db.insert(aiConfigsTable).values({ userId: user.id, ...parsed.data }).returning();
  }

  res.json({
    id: config.id,
    systemPrompt: config.systemPrompt,
    isEnabled: config.isEnabled,
    model: config.model,
    temperature: config.temperature,
    humanTransferKeywords: config.humanTransferKeywords,
  });
});

// Knowledge Base
router.get("/knowledge", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const items = await db.select().from(knowledgeItemsTable)
    .where(eq(knowledgeItemsTable.userId, user.id))
    .orderBy(knowledgeItemsTable.createdAt);
  res.json(items.map((k) => ({
    id: k.id,
    title: k.title,
    content: k.content,
    category: k.category,
    createdAt: k.createdAt.toISOString(),
  })));
});

router.post("/knowledge", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const parsed = CreateKnowledgeItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [item] = await db.insert(knowledgeItemsTable).values({ userId: user.id, ...parsed.data }).returning();
  res.status(201).json({
    id: item.id,
    title: item.title,
    content: item.content,
    category: item.category,
    createdAt: item.createdAt.toISOString(),
  });
});

router.put("/knowledge/:id", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const parsed = UpdateKnowledgeItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [item] = await db.update(knowledgeItemsTable).set(parsed.data)
    .where(and(eq(knowledgeItemsTable.id, id), eq(knowledgeItemsTable.userId, user.id))).returning();
  if (!item) { res.status(404).json({ error: "Not found" }); return; }

  res.json({
    id: item.id,
    title: item.title,
    content: item.content,
    category: item.category,
    createdAt: item.createdAt.toISOString(),
  });
});

router.delete("/knowledge/:id", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  await db.delete(knowledgeItemsTable)
    .where(and(eq(knowledgeItemsTable.id, id), eq(knowledgeItemsTable.userId, user.id)));
  res.sendStatus(204);
});

export default router;
