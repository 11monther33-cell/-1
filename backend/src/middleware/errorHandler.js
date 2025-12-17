// ═══════════════════════════════════════════════════════════
// Error Handler Middleware
// ═══════════════════════════════════════════════════════════

/**
 * معالج الأخطاء المركزي
 */
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // خطأ التحقق من المدخلات
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      message: err.message,
      details: err.errors
    });
  }

  // خطأ في المصادقة
  if (err.name === 'UnauthorizedError' || err.status === 401) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: err.message || 'Authentication required'
    });
  }

  // خطأ غير موجود
  if (err.status === 404) {
    return res.status(404).json({
      success: false,
      error: 'Not Found',
      message: err.message || 'Resource not found'
    });
  }

  // خطأ افتراضي
  const statusCode = err.statusCode || err.status || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'Internal server error' 
    : err.message;

  res.status(statusCode).json({
    success: false,
    error: 'Internal Server Error',
    message: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

/**
 * معالج للـ 404
 */
const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  error.status = 404;
  next(error);
};

module.exports = {
  errorHandler,
  notFound
};

