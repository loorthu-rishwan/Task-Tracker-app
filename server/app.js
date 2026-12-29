import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { pingDatabase } from './config/database.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';

export function createApp() {
  const app = express();
  const nodeEnv = process.env.NODE_ENV || 'development';

  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  // Security & HTTP middleware
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser clients (curl, Postman, health checks) and configured origins.
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  if (nodeEnv === 'development') {
    app.use(morgan('dev'));
  }

  app.use(express.json({ limit: '1mb' }));

  // Root API welcome endpoint
  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'Welcome to the Task Tracker API',
      version: '1.0.0',
      health: '/api/health',
    });
  });

  // Live health check reflecting real MongoDB connectivity
  app.get('/api/health', async (_req, res) => {
    const isConnected = await pingDatabase();

    if (!isConnected) {
      return res.status(503).json({
        success: false,
        message: 'API is running, but database is disconnected',
        database: 'disconnected',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'API is running',
      database: 'connected',
    });
  });

  // Feature routes
  app.use('/api/auth', authRoutes);
  app.use('/api/tasks', taskRoutes);

  // 404 & centralized error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
