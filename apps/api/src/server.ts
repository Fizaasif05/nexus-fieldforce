import http from "http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { connectDB, disconnectDB } from "./db/connect.js";
import { initSocket } from "./lib/socket.js";

const app = createApp();

async function startLocalServer() {
  await connectDB();
  const server = http.createServer(app);
  if (process.env.NODE_ENV !== "production") {
    initSocket(server);
  }
  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, "API server listening locally");
  });
  const shutdown = (signal: string) => {
    logger.info({ signal }, "Shutting down server");
    server.close(async () => {
      try { await disconnectDB(); } finally { process.exit(0); }
    });
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

connectDB().catch((err) => {
  logger.fatal({ err }, "Failed to connect to MongoDB");
});

if (process.env.VERCEL !== "1") {
  startLocalServer().catch((err) => {
    logger.fatal({ err }, "Failed to start server");
    process.exit(1);
  });
}

// YEH LINE SABSE ZAROORI HAI
export default app; 