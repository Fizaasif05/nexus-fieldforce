import fs from "fs";
import path from "path";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import { env } from "../config/env.js";
import { AppError } from "../lib/errors.js";
import type { Request } from "express";

const ALLOWED = new Map<string, string>([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

const storage = multer.diskStorage({
  destination(req: Request, _file, cb) {
    const userId = (req as Request & { user?: { id: string } }).user?.id ?? "anonymous";
    const dir = path.join(process.cwd(), env.UPLOAD_DIR, "selfies", userId);
    try {
      ensureDir(dir);
      cb(null, dir);
    } catch (err) {
      cb(err as Error, dir);
    }
  },
  filename(_req, file, cb) {
    const ext = ALLOWED.get(file.mimetype);
    if (!ext) return cb(new AppError("Unsupported file type", 400, "INVALID_FILE_TYPE"), "");
    cb(null, `${uuidv4()}${ext}`);
  },
});

export const selfieUpload = multer({
  storage,
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
  fileFilter(_req, file, cb) {
    if (!ALLOWED.has(file.mimetype)) {
      return cb(new AppError("Only jpeg/png/webp images are allowed", 400, "INVALID_FILE_TYPE"));
    }
    cb(null, true);
  },
});
