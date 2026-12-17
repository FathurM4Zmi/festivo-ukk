import { Router } from "express";
import {
  createCharge,
  getPayment,
  listPayments,
  payPayment,
  paymentWebhook,
} from "../controllers/paymentController.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const router = Router();

// --- publik (dipakai payment page / provider) ---
router.post("/webhook", paymentWebhook);
router.get("/:reference", getPayment);
router.post("/:reference/pay", payPayment);

// --- customer ---
router.post("/charge", requireAuth, createCharge);

// --- admin ---
router.get("/admin/all", requireAuth, requireAdmin, listPayments);

export default router;
