import type { Response } from "express";

interface SseClient {
  userId: number;
  res: Response;
}

const clients = new Map<number, Set<Response>>();

export function subscribe(userId: number, res: Response): () => void {
  if (!clients.has(userId)) clients.set(userId, new Set());
  clients.get(userId)!.add(res);

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  res.write("data: {\"type\":\"connected\"}\n\n");

  const keepAlive = setInterval(() => {
    if (!res.writableEnded) {
      res.write(": ping\n\n");
    }
  }, 25000);

  return () => {
    clearInterval(keepAlive);
    clients.get(userId)?.delete(res);
    if (clients.get(userId)?.size === 0) clients.delete(userId);
  };
}

export function emit(userId: number, eventType: string, data: unknown): void {
  const userClients = clients.get(userId);
  if (!userClients || userClients.size === 0) return;

  const payload = `data: ${JSON.stringify({ type: eventType, ...( data as object) })}\n\n`;
  for (const res of userClients) {
    if (!res.writableEnded) res.write(payload);
  }
}
