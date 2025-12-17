// ═══════════════════════════════════════════════════════════
// Main Server File
// ═══════════════════════════════════════════════════════════
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { generalLimiter } = require('./middleware/rateLimiter');
const logger = require('./utils/logger');

// Import Routes
const authRoutes = require('./routes/auth');
const botsRoutes = require('./routes/bots');
const promptsRoutes = require('./routes/prompts');
const conversationsRoutes = require('./routes/conversations');
const webhookRoutes = require('./routes/webhook');

// Initialize Express App
const app = express();
const PORT = process.env.PORT || 3000;

// ─────────────────────────────────────────────────────────
// Middleware
// ─────────────────────────────────────────────────────────

// Security
app.use(helmet());

// CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

// Body Parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Rate Limiting
app.use(generalLimiter);

// ─────────────────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────────────────

// Health Check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/bots', botsRoutes);
app.use('/api/bots', promptsRoutes);
app.use('/api/bots', conversationsRoutes);
app.use('/api/webhook', webhookRoutes);

// Error Handling
app.use(notFound);
app.use(errorHandler);

// ─────────────────────────────────────────────────────────
// Start Server
// ─────────────────────────────────────────────────────────

app.listen(PORT, () => {
  logger.info(`Server is running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error('Unhandled Promise Rejection:', err);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});

module.exports = app;

