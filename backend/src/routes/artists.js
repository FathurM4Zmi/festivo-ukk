import { Router } from "express";
import {
  createArtist,
  deleteArtist,
  getArtist,
  listArtists,
  updateArtist,
} from "../controllers/artistController.js";
import { artistRules } from "../validators/artistValidator.js";
import { validate } from "../middleware/validate.js";
import { requireAdmin, requireAuth, requireStaff } from "../middleware/auth.js";

const router = Router();

// Organizer perlu membaca daftar artis untuk mengisi line-up pengajuan konser.
router.get("/", requireAuth, requireStaff, listArtists);
router.get("/:id", requireAuth, requireStaff, getArtist);

router.use(requireAuth, requireAdmin);
router.post("/", artistRules, validate, createArtist);
router.put("/:id", artistRules, validate, updateArtist);
router.delete("/:id", deleteArtist);

export default router;
