import { Router } from "express";
import { db, usersTable, plansTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword, verifyPassword, setSessionCookie, clearSessionCookie, requireAuth, ADMIN_EMAILS } from "../lib/auth";
import { RegisterBody, LoginBody } from "@workspace/api-zod";

const router = Router();

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { email, password, name } = parsed.data;

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existing) {
    res.status(400).json({ error: "Email already in use" });
    return;
  }

  const passwordHash = await hashPassword(password);
  const isAdmin = ADMIN_EMAILS.includes(email.toLowerCase());
  const trialEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const [user] = await db.insert(usersTable).values({
    email: email.toLowerCase(),
    passwordHash,
    name,
    role: isAdmin ? "admin" : "user",
    trialEndsAt,
  }).returning();

  setSessionCookie(res, user.id);

  res.status(201).json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      planId: user.planId,
      planName: null,
      trialEndsAt: user.trialEndsAt?.toISOString() ?? null,
      isBlocked: user.isBlocked,
      stripeCustomerId: user.stripeCustomerId,
      createdAt: user.createdAt.toISOString(),
    },
  });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { email, password } = parsed.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase())).limit(1);
  if (!user) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  let planName: string | null = null;
  if (user.planId) {
    const [plan] = await db.select().from(plansTable).where(eq(plansTable.id, user.planId)).limit(1);
    planName = plan?.name ?? null;
  }

  setSessionCookie(res, user.id);

  res.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      planId: user.planId,
      planName,
      trialEndsAt: user.trialEndsAt?.toISOString() ?? null,
      isBlocked: user.isBlocked,
      stripeCustomerId: user.stripeCustomerId,
      createdAt: user.createdAt.toISOString(),
    },
  });
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  clearSessionCookie(res);
  res.json({ success: true });
});

router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  let planName: string | null = null;
  if (user.planId) {
    const [plan] = await db.select().from(plansTable).where(eq(plansTable.id, user.planId)).limit(1);
    planName = plan?.name ?? null;
  }
  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    planId: user.planId,
    planName,
    trialEndsAt: user.trialEndsAt?.toISOString() ?? null,
    isBlocked: user.isBlocked,
    stripeCustomerId: user.stripeCustomerId,
    createdAt: user.createdAt.toISOString(),
  });
});

export default router;
