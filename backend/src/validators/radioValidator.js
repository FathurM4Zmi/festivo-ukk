import { body } from "express-validator";
import { isValidSpotifyUrl } from "../utils/spotify.js";

export const radioRules = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Judul lagu/playlist wajib diisi.")
    .isLength({ max: 150 })
    .withMessage("Judul maksimal 150 karakter."),
  body("artist")
    .trim()
    .notEmpty()
    .withMessage("Nama artis wajib diisi.")
    .isLength({ max: 150 })
    .withMessage("Nama artis maksimal 150 karakter."),
  body("spotify_url")
    .trim()
    .notEmpty()
    .withMessage("Link Spotify wajib diisi.")
    .custom((value) => {
      if (!isValidSpotifyUrl(value)) {
        throw new Error("Link Spotify tidak valid. Contoh: https://open.spotify.com/album/...");
      }
      return true;
    }),
  body("is_active").optional().isBoolean().withMessage("Status aktif harus boolean."),
];

export const radioActiveRules = [
  body("is_active").isBoolean().withMessage("Status aktif harus boolean."),
];
