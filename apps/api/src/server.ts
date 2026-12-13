import http from 'http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { connectDB } from './db/connect.js';

const app = createApp();

// DB connection (Vercel serverless aur Render dono ke liye)
connectDB().catch((err) => {
  logger.fatal({ err }, 'Failed to connect to MongoDB');
  console.error('Failed to connect to MongoDB:', err);
});

// Local server / Render par server start karein (Vercel par nahi)
if (process.env.VERCEL !== '1') {
  // Render apna PORT env var deta hai, isliye usay sab se pehle priority di hai
  const port = Number(process.env.PORT) || Number(env.PORT) || 4000;
  const server = http.createServer(app);

  // '0.0.0.0' zaroori hai, warna Render ko open port nahi dikhta
  server.listen(port, '0.0.0.0', () => {
    console.log(`API listening on ${port}`);
    logger.info({ port, env: env.NODE_ENV }, 'API server listening');
  });

  server.on('error', (err) => {
    console.error('Server error:', err);
    logger.fatal({ err }, 'HTTP server error');
    process.exit(1);
  });
}

export default app;
