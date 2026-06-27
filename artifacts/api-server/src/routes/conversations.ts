import { Router } from "express";
import { db, conversationsTable, messagesTable, whatsappSessionsTable } from "@workspace/db";
import { eq, desc, count, and, ilike, or } from "drizzle-orm";
import { emit } from "../lib/sse";
import { requireAuth } from "../lib/auth";
import { ListConversationsQueryParams, SendMessageBody, SendMessageParams, GetConversationParams, TakeoverConversationParams, ReleaseConversationParams } from "@workspace/api-zod";
import * as waha from "../lib/waha";
import { generateAiResponse } from "../lib/ai";

const router = Router();

router.get("/conversations", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const qp = ListConversationsQueryParams.safeParse(req.query);
  const { status, search, limit = 50, offset = 0 } = qp.success ? qp.data : { status: undefined, search: undefined, limit: 50, offset: 0 };

  let query = db.select().from(conversationsTable).where(eq(conversationsTable.userId, user.id));

  const convos = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.userId, user.id))
    .orderBy(desc(conversationsTable.lastMessageAt))
    .limit(limit || 50)
    .offset(offset || 0);

  const withCounts = await Promise.all(convos.map(async (c) => {
    const [lastMsg] = await db.select().from(messagesTable)
      .where(eq(messagesTable.conversationId, c.id))
      .orderBy(desc(messagesTable.createdAt)).limit(1);
    const [{ count: msgCount }] = await db.select({ count: count() }).from(messagesTable)
      .where(eq(messagesTable.conversationId, c.id));
    return {
      id: c.id,
      contactName: c.contactName,
      contactPhone: c.contactPhone,
      status: c.status,
      lastMessage: lastMsg?.content ?? null,
      lastMessageAt: c.lastMessageAt.toISOString(),
      messageCount: Number(msgCount),
      isAiActive: c.isAiActive,
      unreadCount: 0,
    };
  }));

  const filtered = status && status !== "all"
    ? withCounts.filter((c) => c.status === status)
    : withCounts;

  const searched = search
    ? filtered.filter((c) => c.contactName.toLowerCase().includes(search.toLowerCase()) || c.contactPhone.includes(search))
    : filtered;

  res.json({ conversations: searched, total: searched.length });
});

router.get("/conversations/:id", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [convo] = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.id, id), eq(conversationsTable.userId, user.id))).limit(1);
  if (!convo) { res.status(404).json({ error: "Not found" }); return; }

  const messages = await db.select().from(messagesTable)
    .where(eq(messagesTable.conversationId, id))
    .orderBy(messagesTable.createdAt);

  res.json({
    id: convo.id,
    contactName: convo.contactName,
    contactPhone: convo.contactPhone,
    status: convo.status,
    isAiActive: convo.isAiActive,
    messages: messages.map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      content: m.content,
      sender: m.sender,
      createdAt: m.createdAt.toISOString(),
    })),
  });
});

router.post("/conversations/:id/takeover", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [convo] = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.id, id), eq(conversationsTable.userId, user.id))).limit(1);
  if (!convo) { res.status(404).json({ error: "Not found" }); return; }

  await db.update(conversationsTable).set({ isAiActive: false, status: "human" }).where(eq(conversationsTable.id, id));
  res.json({ success: true });
});

router.post("/conversations/:id/release", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [convo] = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.id, id), eq(conversationsTable.userId, user.id))).limit(1);
  if (!convo) { res.status(404).json({ error: "Not found" }); return; }

  await db.update(conversationsTable).set({ isAiActive: true, status: "open" }).where(eq(conversationsTable.id, id));
  res.json({ success: true });
});

router.post("/conversations/:id/messages", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [convo] = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.id, id), eq(conversationsTable.userId, user.id))).limit(1);
  if (!convo) { res.status(404).json({ error: "Not found" }); return; }

  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const { content } = parsed.data;

  const [msg] = await db.insert(messagesTable).values({
    conversationId: id,
    content,
    sender: "agent",
  }).returning();

  await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, id));

  // Send via WAHA
  const [session] = await db.select().from(whatsappSessionsTable)
    .where(eq(whatsappSessionsTable.userId, user.id)).limit(1);
  if (session && session.status === "connected") {
    try {
      await waha.sendTextMessage(session.sessionId, `${convo.contactPhone}@c.us`, content);
    } catch (e) {
      req.log.warn({ err: e }, "Failed to send via WAHA");
    }
  }

  emit(user.id, "message.new", {
    conversationId: id,
    messageId: msg.id,
    sender: "agent",
    content: msg.content,
    contactName: convo.contactName,
    contactPhone: convo.contactPhone,
  });

  res.status(201).json({
    id: msg.id,
    conversationId: msg.conversationId,
    content: msg.content,
    sender: msg.sender,
    createdAt: msg.createdAt.toISOString(),
  });
});

export default router;
