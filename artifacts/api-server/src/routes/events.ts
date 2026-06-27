import { Router } from "express";
import { requireAuth } from "../lib/auth";
import { subscribe } from "../lib/sse";

const router = Router();

router.get("/events", requireAuth, (req, res): void => {
  const user = (req as any).user;
  const unsubscribe = subscribe(user.id, res);

  req.on("close", () => unsubscribe());
});

export default router;
