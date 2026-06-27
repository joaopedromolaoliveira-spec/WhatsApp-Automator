import { pgTable, text, serial, timestamp, integer, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const aiConfigsTable = pgTable("ai_configs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().unique(),
  systemPrompt: text("system_prompt").notNull().default("You are a helpful customer service assistant."),
  isEnabled: boolean("is_enabled").notNull().default(true),
  model: text("model").notNull().default("openai/gpt-4o-mini"),
  temperature: real("temperature").notNull().default(0.7),
  humanTransferKeywords: text("human_transfer_keywords").notNull().default("falar com atendente,falar com humano,atendente,humano"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const knowledgeItemsTable = pgTable("knowledge_items", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull().default("general"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertAiConfigSchema = createInsertSchema(aiConfigsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertKnowledgeItemSchema = createInsertSchema(knowledgeItemsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAiConfig = z.infer<typeof insertAiConfigSchema>;
export type AiConfig = typeof aiConfigsTable.$inferSelect;
export type KnowledgeItem = typeof knowledgeItemsTable.$inferSelect;
