import { Router } from "express";
import { db, whatsappSessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { ConnectWhatsappBody } from "@workspace/api-zod";
import * as waha from "../lib/waha";

const router = Router();

function getWebhookUrl(req: any): string {
  const domains = process.env.REPLIT_DOMAINS?.split(",")[0];
  const base = domains ? `https://${domains}` : `http://localhost:${process.env.PORT || 5000}`;
  return `${base}/api/whatsapp/webhook`;
}

router.post("/whatsapp/connect", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const parsed = ConnectWhatsappBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { method, phoneNumber } = parsed.data;
  const sessionId = `user_${user.id}`;

  // Check existing session
  const [existing] = await db.select().from(whatsappSessionsTable)
    .where(eq(whatsappSessionsTable.userId, user.id)).limit(1);

  if (!existing) {
    // Create session in WAHA
    try {
      await waha.createSession(sessionId, getWebhookUrl(req));
      await waha.startSession(sessionId);
    } catch (e: any) {
      req.log.warn({ err: e }, "WAHA session creation - may already exist, continuing");
    }
    await db.insert(whatsappSessionsTable).values({
      userId: user.id,
      sessionId,
      status: "connecting",
    });
  }

  let qrCode: string | null = null;
  let pairingCode: string | null = null;

  if (method === "qr") {
    try {
      const qrData = await waha.getQrCode(sessionId);
      qrCode = qrData.qr ?? null;
    } catch (e) {
      req.log.warn({ err: e }, "Could not get QR code yet");
    }
  } else if (method === "phone" && phoneNumber) {
    try {
      pairingCode = await waha.requestPairingCode(sessionId, phoneNumber);
    } catch (e) {
      req.log.warn({ err: e }, "Could not get pairing code");
    }
  }

  res.json({
    sessionId,
    method,
    qrCode,
    pairingCode,
    status: "connecting",
  });
});

router.get("/whatsapp/status", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const [session] = await db.select().from(whatsappSessionsTable)
    .where(eq(whatsappSessionsTable.userId, user.id)).limit(1);

  if (!session) {
    res.json({ status: "disconnected", phoneNumber: null, profileName: null, profilePicture: null, sessionId: null });
    return;
  }

  // Optionally refresh from WAHA
  try {
    const wahaStatus = await waha.getSessionStatus(session.sessionId);
    const mapped = waha.mapWahaStatus(wahaStatus.status);
    await db.update(whatsappSessionsTable).set({ status: mapped }).where(eq(whatsappSessionsTable.id, session.id));
    res.json({
      status: mapped,
      phoneNumber: session.phoneNumber,
      profileName: session.profileName,
      profilePicture: session.profilePicture,
      sessionId: session.sessionId,
    });
  } catch {
    res.json({
      status: session.status,
      phoneNumber: session.phoneNumber,
      profileName: session.profileName,
      profilePicture: session.profilePicture,
      sessionId: session.sessionId,
    });
  }
});

router.post("/whatsapp/disconnect", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const [session] = await db.select().from(whatsappSessionsTable)
    .where(eq(whatsappSessionsTable.userId, user.id)).limit(1);

  if (session) {
    await waha.stopSession(session.sessionId);
    await waha.deleteSession(session.sessionId);
    await db.delete(whatsappSessionsTable).where(eq(whatsappSessionsTable.id, session.id));
  }
  res.json({ success: true });
});

router.get("/whatsapp/qr", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const [session] = await db.select().from(whatsappSessionsTable)
    .where(eq(whatsappSessionsTable.userId, user.id)).limit(1);

  if (!session) {
    res.json({ qrCode: null, status: "disconnected" });
    return;
  }

  try {
    const qrData = await waha.getQrCode(session.sessionId);
    res.json({ qrCode: qrData.qr ?? null, status: session.status });
  } catch {
    res.json({ qrCode: null, status: session.status });
  }
});

// Webhook from WAHA
router.post("/whatsapp/webhook", async (req, res): Promise<void> => {
  const { event, session, payload } = req.body;
  req.log.info({ event, session }, "WAHA webhook received");

  if (event === "session.status" && session && payload?.status) {
    const mapped = waha.mapWahaStatus(payload.status);
    const [sess] = await db.select().from(whatsappSessionsTable)
      .where(eq(whatsappSessionsTable.sessionId, session)).limit(1);
    if (sess) {
      const updates: any = { status: mapped };
      if (payload.me?.id) updates.phoneNumber = payload.me.id.replace("@c.us", "");
      if (payload.me?.pushName) updates.profileName = payload.me.pushName;
      await db.update(whatsappSessionsTable).set(updates).where(eq(whatsappSessionsTable.id, sess.id));
    }
  }

  res.json({ success: true });
});

export default router;
