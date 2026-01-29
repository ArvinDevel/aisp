import express, { Express } from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import config from './config';
import logger from './utils/logger';
import sessionRoutes from './api/routes/sessionRoutes';
import authRoutes from './api/routes/authRoutes';
import simpleCasesRoutes from './api/routes/simpleCasesRoutes';
import studentRoutes from './api/routes/studentRoutes';
import reportRoutes from './api/routes/reportRoutes';
import { setupWebSocket } from './api/websocket/socketHandler';

const app: Express = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingTimeout: config.websocket.pingTimeout,
  pingInterval: config.websocket.pingInterval,
});

// Security middleware
app.use(helmet());
app.use(cors());

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: {
    success: false,
    code: 429,
    message: '请求过于频繁，请稍后再试',
  },
});
app.use('/api', limiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'AISP Backend API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/training', sessionRoutes);
app.use('/api/v1/cases', simpleCasesRoutes);
app.use('/api/v1/students', studentRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/reports', reportRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    code: 404,
    message: '请求的资源不存在',
  });
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    success: false,
    code: err.status || 500,
    message: err.message || '服务器内部错误',
    errors: config.server.env === 'development' ? [err.stack] : [],
  });
});

// Setup WebSocket
setupWebSocket(io);

// Start server
const PORT = config.server.port;
httpServer.listen(PORT, () => {
  logger.info(`=================================`);
  logger.info(`🚀 AISP Backend API`);
  logger.info(`=================================`);
  logger.info(`Environment: ${config.server.env}`);
  logger.info(`HTTP Server: http://localhost:${PORT}`);
  logger.info(`WebSocket Server: ws://localhost:${PORT}`);
  logger.info(`=================================`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully...');
  httpServer.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully...');
  httpServer.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

// Export app for testing
export { app };
