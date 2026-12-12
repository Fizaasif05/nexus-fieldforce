import http from "http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { connectDB, disconnectDB } from "./db/connect.js";
import { initSocket } from "./lib/socket.js";

// 1. App ko top level par create karein taake Vercel isko export kar sake
const app = createApp();

// 2. Server start karne ka function sirf local environment ke liye
async function startLocalServer() {
  await connectDB();

  const server = http.createServer(app);
  
  // Vercel par sockets kaam nahi karte, isliye sirf local par init karein
  if (process.env.NODE_ENV !== "production") {
    initSocket(server);
  }

  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, "API server listening locally");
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

// 3. DB Connect karein (Vercel par bhi zaroori hai)
connectDB().catch((err) => {
  logger.fatal({ err }, "Failed to connect to MongoDB");
});

// 4. Agar local par hain, toh server start karein. Vercel par yeh skip hoga.
if (process.env.VERCEL !== "1") {
  startLocalServer().catch((err) => {
    logger.fatal({ err }, "Failed to start server");
    process.exit(1);
  });
}

// 5. Vercel ke liye App export karein (Sabse Zaroori Step)
export default app;