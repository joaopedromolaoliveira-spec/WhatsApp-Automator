import { logger } from "./logger";

const WAHA_URL = process.env.WAHA_URL || "";
const WAHA_API_KEY = process.env.WAHA_API_KEY || "";

const headers: Record<string, string> = {
  "Content-Type": "application/json",
  ...(WAHA_API_KEY ? { "X-Api-Key": WAHA_API_KEY } : {}),
};

async function wahaFetch(path: string, options: RequestInit = {}) {
  const url = `${WAHA_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: { ...headers, ...(options.headers as Record<string, string> || {}) },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`WAHA error ${res.status}: ${text}`);
  }
  return res.json();
}

export async function createSession(sessionId: string, webhookUrl: string): Promise<void> {
  await wahaFetch("/api/sessions", {
    method: "POST",
    body: JSON.stringify({
      name: sessionId,
      config: {
        webhooks: [
          {
            url: webhookUrl,
            events: ["message", "session.status"],
          },
        ],
      },
    }),
  });
}

export async function startSession(sessionId: string): Promise<void> {
  await wahaFetch(`/api/sessions/${sessionId}/start`, { method: "POST" });
}

export async function stopSession(sessionId: string): Promise<void> {
  try {
    await wahaFetch(`/api/sessions/${sessionId}/stop`, { method: "POST" });
  } catch (e) {
    logger.warn({ err: e }, "Failed to stop session");
  }
}

export async function deleteSession(sessionId: string): Promise<void> {
  try {
    await wahaFetch(`/api/sessions/${sessionId}`, { method: "DELETE" });
  } catch (e) {
    logger.warn({ err: e }, "Failed to delete session");
  }
}

export async function getSessionStatus(sessionId: string): Promise<{
  status: string;
  me?: { id: string; pushName?: string };
}> {
  const data = await wahaFetch(`/api/sessions/${sessionId}`) as any;
  return data;
}

export async function getQrCode(sessionId: string): Promise<{ qr?: string }> {
  try {
    const data = await wahaFetch(`/api/${sessionId}/auth/qr?format=base64`) as any;
    return { qr: data.value || data.qr || data };
  } catch {
    return { qr: undefined };
  }
}

export async function requestPairingCode(sessionId: string, phoneNumber: string): Promise<string> {
  const data = await wahaFetch(`/api/${sessionId}/auth/request-code`, {
    method: "POST",
    body: JSON.stringify({ phoneNumber }),
  }) as any;
  return data.code || data.pairingCode || "";
}

export async function sendTextMessage(sessionId: string, to: string, text: string): Promise<void> {
  await wahaFetch(`/api/sendText`, {
    method: "POST",
    body: JSON.stringify({ session: sessionId, chatId: to, text }),
  });
}

export function mapWahaStatus(wahaStatus: string): string {
  const map: Record<string, string> = {
    STARTING: "connecting",
    SCAN_QR_CODE: "qr_ready",
    WORKING: "connected",
    FAILED: "disconnected",
    STOPPED: "disconnected",
    PAIRING: "pairing",
  };
  return map[wahaStatus] || "disconnected";
}
