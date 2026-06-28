import bcrypt from "bcrypt";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { Request, Response, NextFunction } from "express";
import { logger } from "./logger";

const SALT_ROUNDS = 10;
const COOKIE_NAME = "session_uid";
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function setSessionCookie(res: Response, userId: number): void {
  res.cookie(COOKIE_NAME, String(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    signed: true,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME);
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const signedCookies = (req as any).signedCookies;
  const rawUid = signedCookies?.[COOKIE_NAME];

  if (!rawUid) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const uid = parseInt(rawUid, 10);
  if (isNaN(uid)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, uid)).limit(1);
  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  // Auto-block users whose trial expired and have no paid plan
  if (!user.isBlocked && !user.planId && user.trialEndsAt && user.trialEndsAt < new Date()) {
    await db.update(usersTable).set({ isBlocked: true }).where(eq(usersTable.id, uid));
    user.isBlocked = true;
  }

  (req as any).user = user;
  next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  await requireAuth(req, res, () => {
    const user = (req as any).user;
    if (!user || user.role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  });
}

export const ADMIN_EMAILS = [
  "joaopedromoladeoliveira@gmail.com",
  "localboostwhatsapp@gmail.com",
];
