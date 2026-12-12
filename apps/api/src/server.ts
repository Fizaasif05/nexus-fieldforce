import http from "http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { connectDB, disconnectDB } from "./db/connect.js";
import { initSocket } from "./lib/socket.js";

async function main() {
  await connectDB();

  const app = createApp();
  const server = http.createServer(app);
  initSocket(server);

  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, "API server listening");
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, "Shutting down server");
    server.close(async () => {
      try {
        await disconnectDB();
      } finally {
        process.exit(0);
      }
    });
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  // Do not log secrets; logger redacts known fields.
  logger.fatal({ err }, "Failed to start server");
  process.exit(1);
});
