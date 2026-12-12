import path from "path";
import fs from "fs";
import type { Response } from "express";
import type { AuthedRequest } from "../middleware/auth.js";
import { AppError } from "../lib/errors.js";
import { env } from "../config/env.js";
import { Visit, AuditLog } from "../models/index.js";

export async function uploadSelfieHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const file = req.file;
  if (!file) throw new AppError("No file uploaded", 400, "NO_FILE");

  // store a relative path (not absolute) so it is portable; never expose filesystem layout
  const rel = path.relative(process.cwd(), file.path).split(path.sep).join("/");
  res.status(201).json({ success: true, data: { file: { path: rel, mimeType: file.mimetype, size: file.size } } });
}

export async function serveSelfieHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const { userId, filename } = req.params as { userId: string; filename: string };
  const isObjectId = /^[a-fA-F0-9]{24}$/.test(userId);
  const isUuid = /^[a-fA-F0-9-]{36}$/.test(userId);
  if (!isObjectId && !isUuid) {
    throw new AppError("Invalid path", 400, "INVALID_PATH");
  }
  if (!/^[a-fA-F0-9-]{36}\.(jpg|png|webp)$/.test(filename)) {
    throw new AppError("Invalid filename", 400, "INVALID_FILENAME");
  }

  // Ownership/role check: agent can only access own; manager/distributor can access within distributor via visit record
  if (req.user.role === "agent" && req.user.id !== userId) {
    throw new AppError("Forbidden", 403, "FORBIDDEN");
  }
  const rel = path.posix.join(env.UPLOAD_DIR, "selfies", userId, filename);
  const abs = path.resolve(process.cwd(), rel);
  const base = path.resolve(process.cwd(), env.UPLOAD_DIR, "selfies");
  if (!abs.startsWith(base)) throw new AppError("Forbidden", 403, "FORBIDDEN");

  if (req.user.role !== "agent") {
    // ensure the requested selfie belongs to a visit in same distributor
    const visit = await Visit.findOne({ distributorId: req.user.distributorId ?? undefined, selfieUrl: rel }).select("_id").lean();
    if (!visit) throw new AppError("Forbidden", 403, "FORBIDDEN");
  }

  if (!fs.existsSync(abs)) throw new AppError("File not found", 404, "NOT_FOUND");

  await AuditLog.create({
    actorId: req.user.id,
    actorRole: req.user.role,
    action: "selfie_accessed",
    entityType: "File",
    entityId: rel,
    distributorId: req.user.distributorId ?? null,
  });

  res.sendFile(abs);
}
