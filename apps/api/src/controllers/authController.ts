import type { Request, Response } from "express";
import { login, refresh, getMe, logout, registerUser, deleteUser } from "../services/authService.js";
import type { LoginInput, RegisterUserInput } from "../schemas/auth.js";
import { env } from "../config/env.js";
import type { AuthedRequest } from "../middleware/auth.js";
import { AppError } from "../lib/errors.js";

const REFRESH_COOKIE = "nff_refresh";

function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAMESITE,
    path: "/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE, { path: "/auth" });
}

export async function loginHandler(req: Request<unknown, unknown, LoginInput>, res: Response) {
  const { user, tokens } = await login(req.body, {
    ip: req.ip,
    userAgent: req.headers["user-agent"],
  });
  setRefreshCookie(res, tokens.refreshToken);
  res.status(200).json({
    success: true,
    data: { user, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken },
  });
}

export async function refreshHandler(req: Request, res: Response) {
  const token =
    (req.cookies?.[REFRESH_COOKIE] as string | undefined) ||
    (typeof req.body?.refreshToken === "string" ? (req.body.refreshToken as string) : undefined);
  if (!token) throw new AppError("Refresh token missing", 401, "INVALID_REFRESH_TOKEN");
  const { user, tokens } = await refresh(token);
  setRefreshCookie(res, tokens.refreshToken);
  res.status(200).json({
    success: true,
    data: { user, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken },
  });
}

export async function logoutHandler(req: AuthedRequest, res: Response) {
  if (req.user) {
    await logout(req.user.id);
  }
  clearRefreshCookie(res);
  res.status(200).json({ success: true, data: { loggedOut: true } });
}

export async function meHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const user = await getMe(req.user.id);
  res.status(200).json({ success: true, data: { user } });
}

export async function registerUserHandler(
  req: AuthedRequest & { body: RegisterUserInput },
  res: Response,
) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  const user = await registerUser(req.body, req.user);
  res.status(201).json({ success: true, data: { user } });
}

export async function deleteUserHandler(req: AuthedRequest, res: Response) {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  await deleteUser(String(req.params.id || ""), req.user);
  res.status(200).json({ success: true, data: { deleted: true } });
}
