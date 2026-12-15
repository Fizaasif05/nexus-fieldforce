import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';
import rateLimit from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
// xss-clean has no types; import as default
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore - no type declarations for xss-clean
import xssClean from 'xss-clean';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { shopsRouter } from './routes/shops.js';
import { routesRouter } from './routes/routes.js';
import { visitsRouter } from './routes/visits.js';
import { ordersRouter } from './routes/orders.js';
import { managerRouter } from './routes/manager.js';
import { attendanceRouter } from './routes/attendance.js';
import { leaveRouter } from './routes/leave.js';
import { agentDashboardRouter } from './routes/agentDashboard.js';
import { analyticsRouter } from './routes/analytics.js';
import { uploadsRouter } from './routes/uploads.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';

export function createApp() {
  const app = express();

  // If behind a proxy in future, this enables correct IP handling for rate limits.
  app.set('trust proxy', 1);

  // 1) Security headers
  app.use(helmet());

  // 2) CORS allowlist from env
  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser tools (no origin) and explicit allowlist
        if (!origin || env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );

  // 3) Body parsing + cookies
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());

  // 4) Sanitization / pollution protection
  app.use(mongoSanitize());
  app.use(xssClean());
  app.use(hpp());

  // 5) Request logging (redacted)
  app.use(
    pinoHttp({
      logger,
      autoLogging: {
        ignore: (req) => req.url === '/health',
      },
    }),
  );

  // 6) Rate limits (general + auth)
  const generalLimiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.NODE_ENV === 'test' ? 10000 : env.RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests', code: 'RATE_LIMITED' },
  });
  const authLimiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.NODE_ENV === 'test' ? 10000 : env.AUTH_RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many auth attempts', code: 'AUTH_RATE_LIMITED' },
  });

  app.use(generalLimiter);
  app.use('/auth', authLimiter);

  // 7) Routes
  app.use(healthRouter);
  app.use(authRouter);
  app.use(shopsRouter);
  app.use(routesRouter);
  app.use(visitsRouter);
  app.use(ordersRouter);
  app.use(managerRouter);
  app.use(attendanceRouter);
  app.use(leaveRouter);
  app.use(agentDashboardRouter);
  app.use(analyticsRouter);
  app.use(uploadsRouter);

  // 8) 404 + error handler
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
