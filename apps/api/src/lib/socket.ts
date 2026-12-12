import { Server as SocketIOServer } from "socket.io";
import type { Server as HttpServer } from "http";
import { env } from "../config/env.js";
import { verifyAccessToken } from "../lib/jwt.js";
import { logger } from "../lib/logger.js";
import type { AuthUser } from "../middleware/auth.js";

let io: SocketIOServer | null = null;

export function initSocket(server: HttpServer): SocketIOServer {
  io = new SocketIOServer(server, {
    cors: {
      origin: env.corsOrigins,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ||
      (typeof socket.handshake.headers.authorization === "string" &&
      socket.handshake.headers.authorization.startsWith("Bearer ")
        ? socket.handshake.headers.authorization.slice(7)
        : undefined);
    if (!token) return next(new Error("Unauthorized"));
    try {
      const payload = verifyAccessToken(token);
      const user: AuthUser = { id: payload.sub, userId: payload.sub, role: payload.role, distributorId: payload.distributorId ?? null };
      socket.data.user = user;
      return next();
    } catch {
      return next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user as AuthUser | undefined;
    if (!user) {
      socket.disconnect(true);
      return;
    }
    socket.join(`user:${user.id}`);
    if (user.distributorId) {
      socket.join(`distributor:${user.distributorId}`);
    }
    if (user.role === "manager" || user.role === "distributor") {
      socket.join(`managers:${user.distributorId ?? "global"}`);
    }
    logger.info({ userId: user.id, role: user.role }, "socket connected");

    socket.on("disconnect", () => {
      logger.info({ userId: user.id }, "socket disconnected");
    });
  });

  return io;
}

export function getIO(): SocketIOServer | null {
  return io;
}

export function emitToDistributor(distributorId: string, event: string, payload: unknown) {
  if (!io) return;
  // Emit to manager/distributor room for this distributor.
  io.to(`managers:${distributorId}`).emit(event, payload);
  io.to(`distributor:${distributorId}`).emit(event, payload);
}
