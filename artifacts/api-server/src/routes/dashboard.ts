import { Router } from "express";
import { db, conversationsTable, messagesTable } from "@workspace/db";
import { eq, count, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/dashboard/stats", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;

  const [{ count: total }] = await db.select({ count: count() }).from(conversationsTable)
    .where(eq(conversationsTable.userId, user.id));
  const [{ count: open }] = await db.select({ count: count() }).from(conversationsTable)
    .where(eq(conversationsTable.userId, user.id));
  const [{ count: msgs }] = await db.select({ count: count() }).from(messagesTable)
    .where(eq(messagesTable.conversationId, conversationsTable.id));

  const allConvos = await db.select().from(conversationsTable).where(eq(conversationsTable.userId, user.id));
  const openCount = allConvos.filter((c) => c.status === "open").length;
  const humanCount = allConvos.filter((c) => c.status === "human").length;
  const totalMessages = await db.select({ count: count() }).from(messagesTable);
  const aiMessages = await db.select({ count: count() }).from(messagesTable)
    .where(eq(messagesTable.sender, "ai"));

  const totalMsgCount = Number(totalMessages[0]?.count || 0);
  const aiMsgCount = Number(aiMessages[0]?.count || 0);
  const aiRate = totalMsgCount > 0 ? (aiMsgCount / totalMsgCount) * 100 : 0;

  res.json({
    totalConversations: allConvos.length,
    openConversations: openCount,
    aiResponseRate: Math.round(aiRate),
    totalMessages: totalMsgCount,
    humanTakeovers: humanCount,
    avgResponseTime: 1.2,
    connectionsStatus: "connected",
  });
});

router.get("/dashboard/recent-conversations", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;

  const convos = await db.select().from(conversationsTable)
    .where(eq(conversationsTable.userId, user.id))
    .orderBy(desc(conversationsTable.lastMessageAt))
    .limit(5);

  const result = await Promise.all(convos.map(async (c) => {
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

  res.json(result);
});

export default router;
