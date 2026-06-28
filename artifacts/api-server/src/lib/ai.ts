import OpenAI from "openai";
import { db, aiConfigsTable, knowledgeItemsTable, messagesTable, conversationsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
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

  // Get conversation info for context
  const [convo] = await db.select().from(conversationsTable).where(eq(conversationsTable.id, conversationId)).limit(1);

  // Get last 20 messages ordered desc, then reverse for chronological order
  const rawMessages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, conversationId))
    .orderBy(desc(messagesTable.createdAt))
    .limit(20);
  const recentMessages = rawMessages.reverse();

  const systemPrompt = [
    config.systemPrompt || "Você é um assistente de atendimento ao cliente profissional e humanizado.",
    "",
    "REGRAS DE ATENDIMENTO:",
    "- Responda sempre em português, de forma natural e amigável.",
    "- Considere todo o histórico da conversa antes de responder.",
    "- Interprete perguntas mesmo com erros de digitação.",
    "- Faça perguntas quando faltar informação para ajudar melhor o cliente.",
    "- Nunca use respostas genéricas quando souber a resposta específica.",
    "- Priorize sempre as informações da base de conhecimento da empresa.",
    "- Se não souber a resposta, seja honesto e ofereça ajuda alternativa.",
    ...(convo ? [`- Você está atendendo: ${convo.contactName} (${convo.contactPhone})`] : []),
    ...(knowledgeText ? ["", "BASE DE CONHECIMENTO DA EMPRESA:", knowledgeText] : []),
  ].join("\n");

  const chatMessages: OpenAI.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    ...recentMessages
      .filter((m) => m.content && m.content.trim())
      .map((m) => ({
        role: (m.sender === "customer" ? "user" : "assistant") as "user" | "assistant",
        content: m.content,
      })),
    { role: "user", content: customerMessage },
  ];

  try {
    const completion = await openai.chat.completions.create({
      model: config.model || "openai/gpt-4o-mini",
      messages: chatMessages,
      temperature: config.temperature ?? 0.7,
      max_tokens: 800,
    });
    const text = completion.choices[0]?.message?.content?.trim() || null;
    logger.info({ conversationId, userId, model: config.model }, "AI response generated");
    return text;
  } catch (err) {
    logger.error({ err }, "AI completion failed");
    return null;
  }
}

// Auto-create default AI config for a user if none exists
export async function ensureAiConfig(userId: number): Promise<void> {
  const [existing] = await db.select().from(aiConfigsTable).where(eq(aiConfigsTable.userId, userId)).limit(1);
  if (!existing) {
    await db.insert(aiConfigsTable).values({
      userId,
      isEnabled: true,
      model: "openai/gpt-4o-mini",
      systemPrompt: "Você é um assistente de atendimento ao cliente profissional, amigável e prestativo. Responda sempre em português, de forma clara e objetiva. Utilize as informações da base de conhecimento para responder às perguntas dos clientes.",
      temperature: 0.7,
      humanTransferKeywords: "falar com humano,atendente,pessoa real,suporte humano",
    }).onConflictDoNothing();
  }
}
