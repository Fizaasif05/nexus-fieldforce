import http from 'http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { connectDB } from './db/connect.js';

const app = createApp();

// Connect to DB for Vercel Serverless
connectDB().catch((err) => {
  logger.fatal({ err }, 'Failed to connect to MongoDB');
});

// Start local server ONLY if not on Vercel
if (process.env.VERCEL !== '1') {
  const server = http.createServer(app);
  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'API server listening locally');
  });
}

export default app;
