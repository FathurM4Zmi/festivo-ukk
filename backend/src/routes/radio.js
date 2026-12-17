import { Router } from "express";
import {
  createRadioTrack,
  deleteRadioTrack,
  listRadioAdmin,
  listRadioPublic,
  setRadioActive,
  updateRadioTrack,
} from "../controllers/radioController.js";
import { radioActiveRules, radioRules } from "../validators/radioValidator.js";
import { validate } from "../middleware/validate.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const router = Router();

// publik — dipakai landing page & aplikasi mobile
router.get("/", listRadioPublic);

// admin
router.get("/admin", requireAuth, requireAdmin, listRadioAdmin);
router.post("/admin", requireAuth, requireAdmin, radioRules, validate, createRadioTrack);
router.put("/admin/:id", requireAuth, requireAdmin, radioRules, validate, updateRadioTrack);
router.patch("/admin/:id/active", requireAuth, requireAdmin, radioActiveRules, validate, setRadioActive);
router.delete("/admin/:id", requireAuth, requireAdmin, deleteRadioTrack);

export default router;
