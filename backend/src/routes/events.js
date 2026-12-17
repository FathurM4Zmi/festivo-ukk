import { Router } from "express";
import {
  createEvent,
  deleteEvent,
  getEventAdmin,
  getEventPublic,
  getEventStats,
  listEventsAdmin,
  listEventsPublic,
  reviewEvent,
  setSalesStatus,
  updateEvent,
} from "../controllers/eventController.js";
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from "../controllers/categoryController.js";
import {
  createEventTrack,
  deleteEventTrack,
  listEventTracksAdmin,
  listEventTracksPublic,
  resolveEventTrackAudio,
  updateEventTrack,
  uploadEventAudio,
} from "../controllers/eventTrackController.js";
import { eventRules, reviewRules, salesStatusRules } from "../validators/eventValidator.js";
import { categoryRules } from "../validators/categoryValidator.js";
import { eventTrackRules } from "../validators/eventTrackValidator.js";
import { validate } from "../middleware/validate.js";
import { uploadAudio } from "../middleware/upload.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const router = Router();

// --- publik (dipakai aplikasi mobile) ---
router.get("/", listEventsPublic);
router.get("/:id/stats", getEventStats);
router.get("/:id/tracks", listEventTracksPublic);
router.get("/:id", getEventPublic);

// --- admin (web) ---
router.get("/admin/all", requireAuth, requireAdmin, listEventsAdmin);
router.get("/admin/:id", requireAuth, requireAdmin, getEventAdmin);
router.post("/admin", requireAuth, requireAdmin, eventRules, validate, createEvent);
router.put("/admin/:id", requireAuth, requireAdmin, eventRules, validate, updateEvent);
router.delete("/admin/:id", requireAuth, requireAdmin, deleteEvent);
router.patch("/admin/:id/sales-status", requireAuth, requireAdmin, salesStatusRules, validate, setSalesStatus);
router.patch("/admin/:id/review", requireAuth, requireAdmin, reviewRules, validate, reviewEvent);

// --- musik / lagu per konser (admin) ---
router.post("/admin/tracks/resolve", requireAuth, requireAdmin, resolveEventTrackAudio);
router.post("/admin/tracks/upload", requireAuth, requireAdmin, uploadAudio.single("audio"), uploadEventAudio);
router.get("/admin/:id/tracks", requireAuth, requireAdmin, listEventTracksAdmin);
router.post("/admin/:id/tracks", requireAuth, requireAdmin, eventTrackRules, validate, createEventTrack);
router.put("/admin/tracks/:trackId", requireAuth, requireAdmin, eventTrackRules, validate, updateEventTrack);
router.delete("/admin/tracks/:trackId", requireAuth, requireAdmin, deleteEventTrack);

// --- kategori tiket per konser (admin) ---
router.get("/:eventId/categories", requireAuth, requireAdmin, listCategories);
router.post("/:eventId/categories", requireAuth, requireAdmin, categoryRules, validate, createCategory);
router.put("/categories/:id", requireAuth, requireAdmin, categoryRules, validate, updateCategory);
router.delete("/categories/:id", requireAuth, requireAdmin, deleteCategory);

export default router;
