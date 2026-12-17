import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import { HttpError } from "../utils/http.js";

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.join(import.meta.dirname, "../../uploads")),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`);
  },
});

const AUDIO_DIR = path.join(import.meta.dirname, "../../uploads/audio");
fs.mkdirSync(AUDIO_DIR, { recursive: true });

const AUDIO_EXT = [".mp3", ".m4a", ".aac", ".ogg", ".wav", ".webm"];

const audioStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, AUDIO_DIR),
  filename: (_req, file, cb) => {
    const original = path.extname(file.originalname).toLowerCase();
    const ext = AUDIO_EXT.includes(original) ? original : ".mp3";
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`);
  },
});

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/jpg"];

export const uploadImage = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) {
      return cb(new HttpError(422, "File harus berupa gambar (JPG, PNG, atau WEBP)."));
    }
    cb(null, true);
  },
});

const ALLOWED_AUDIO = [
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/x-m4a",
  "audio/aac",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/webm",
];

export const uploadAudio = multer({
  storage: audioStorage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_AUDIO.includes(file.mimetype)) {
      return cb(new HttpError(422, "File harus berupa audio (MP3, M4A, AAC, OGG, atau WAV)."));
    }
    cb(null, true);
  },
});

