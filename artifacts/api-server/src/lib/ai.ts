import OpenAI from "openai";
import { db, aiConfigsTable, knowledgeItemsTable, messagesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENROUTER_API_KEY || "",
});

export async function generateAiResponse(
  userId: number,
  conversationId: number,
  customerMessage: string
): Promise<string | null> {
  // Get AI config
  const [config] = await db
    .select()
    .from(aiConfigsTable)
    .where(eq(aiConfigsTable.userId, userId))
    .limit(1);

  if (!config || !config.isEnabled) return null;

  // Check if message contains human transfer keywords
  if (config.humanTransferKeywords) {
    const keywords = config.humanTransferKeywords.split(",").map((k) => k.trim().toLowerCase());
    const msgLower = customerMessage.toLowerCase();
    if (keywords.some((kw) => kw && msgLower.includes(kw))) {
      return "Vou transferir você para um atendente humano. Aguarde um momento.";
    }
  }

  // Get knowledge base
  const knowledge = await db
    .select()
    .from(knowledgeItemsTable)
    .where(eq(knowledgeItemsTable.userId, userId));

  const knowledgeText = knowledge
    .map((k) => `[${k.category}] ${k.title}: ${k.content}`)
    .join("\n\n");

  // Get last 10 messages for context
  const recentMessages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, conversationId))
    .orderBy(messagesTable.createdAt)
    .limit(10);

  const systemPrompt = `${config.systemPrompt}

${knowledgeText ? `\n\nBase de Conhecimento:\n${knowledgeText}` : ""}

Responda de forma natural e humanizada. Se não souber a resposta, diga honestamente.`;

  const messages: OpenAI.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    ...recentMessages.map((m) => ({
      role: (m.sender === "customer" ? "user" : "assistant") as "user" | "assistant",
      content: m.content,
    })),
    { role: "user", content: customerMessage },
  ];

  try {
    const completion = await openai.chat.completions.create({
      model: config.model || "openai/gpt-4o-mini",
      messages,
      temperature: config.temperature || 0.7,
      max_tokens: 500,
    });
    return completion.choices[0]?.message?.content || null;
  } catch (err) {
    logger.error({ err }, "AI completion failed");
    return null;
  }
}
