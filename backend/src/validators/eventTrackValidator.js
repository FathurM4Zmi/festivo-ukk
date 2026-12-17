import { body } from "express-validator";

export const eventTrackRules = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Judul lagu wajib diisi.")
    .isLength({ max: 150 })
    .withMessage("Judul maksimal 150 karakter."),
  body("audio_url")
    .trim()
    .notEmpty()
    .withMessage("URL/file audio wajib diisi.")
    .isLength({ max: 500 })
    .withMessage("URL audio maksimal 500 karakter."),
  body("sort_order")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Urutan harus angka bulat minimal 0."),
  body("is_active").optional().isBoolean().withMessage("Status aktif harus boolean."),
];
