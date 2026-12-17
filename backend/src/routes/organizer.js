import { Router } from "express";
import {
  createOrganizerEvent,
  deleteOrganizerEvent,
  getOrganizerEvent,
  listOrganizerEvents,
  updateOrganizerEvent,
} from "../controllers/eventController.js";
import { eventRules } from "../validators/eventValidator.js";
import { validate } from "../middleware/validate.js";
import { requireAuth, requireOrganizer } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth, requireOrganizer);

router.get("/events", listOrganizerEvents);
router.get("/events/:id", getOrganizerEvent);
router.post("/events", eventRules, validate, createOrganizerEvent);
router.put("/events/:id", eventRules, validate, updateOrganizerEvent);
router.delete("/events/:id", deleteOrganizerEvent);

export default router;
