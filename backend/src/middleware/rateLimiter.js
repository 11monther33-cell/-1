// ═══════════════════════════════════════════════════════════
// Rate Limiting Middleware
// ═══════════════════════════════════════════════════════════
const rateLimit = require('express-rate-limit');

// ─────────────────────────────────────────────────────────
// General Rate Limiter
// ─────────────────────────────────────────────────────────
const generalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 دقيقة
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // 100 طلب
  message: {
    success: false,
    error: 'Too many requests',
    message: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─────────────────────────────────────────────────────────
// Strict Rate Limiter (للمصادقة)
// ─────────────────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 دقيقة
  max: 5, // 5 محاولات فقط
  message: {
    success: false,
    error: 'Too many authentication attempts',
    message: 'Too many login attempts, please try again after 15 minutes.'
  },
  skipSuccessfulRequests: true,
});

// ─────────────────────────────────────────────────────────
// API Rate Limiter (لـ API endpoints)
// ─────────────────────────────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 دقيقة
  max: 200, // 200 طلب
  message: {
    success: false,
    error: 'API rate limit exceeded',
    message: 'Too many API requests, please try again later.'
  },
});

// ─────────────────────────────────────────────────────────
// Webhook Rate Limiter (أكثر تساهلاً)
// ─────────────────────────────────────────────────────────
const webhookLimiter = rateLimit({
  windowMs: 60 * 1000, // دقيقة واحدة
  max: 1000, // 1000 طلب
  message: {
    success: false,
    error: 'Webhook rate limit exceeded'
  },
});

module.exports = {
  generalLimiter,
  authLimiter,
  apiLimiter,
  webhookLimiter
};

