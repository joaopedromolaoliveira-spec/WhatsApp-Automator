import { Router, type IRouter } from "express";
import authRouter from "./auth";
import whatsappRouter from "./whatsapp";
import conversationsRouter from "./conversations";
import aiRouter from "./ai";
import plansRouter from "./plans";
import billingRouter from "./billing";
import adminRouter from "./admin";
import dashboardRouter from "./dashboard";
import eventsRouter from "./events";

const router: IRouter = Router();

router.get("/healthz", (_req, res) => {
  res.json({ status: "ok" });
});

router.use(authRouter);
router.use(whatsappRouter);
router.use(conversationsRouter);
router.use(aiRouter);
router.use(plansRouter);
router.use(billingRouter);
router.use(adminRouter);
router.use(dashboardRouter);
router.use(eventsRouter);

export default router;
