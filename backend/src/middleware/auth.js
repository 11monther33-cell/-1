// ═══════════════════════════════════════════════════════════
// Authentication Middleware
// ═══════════════════════════════════════════════════════════
const { verifyUserToken } = require('../config/supabase');

/**
 * Middleware للتحقق من المصادقة
 */
const authenticate = async (req, res, next) => {
  try {
    // الحصول على Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({ 
        success: false,
        error: 'Authorization header is required' 
      });
    }

    // التحقق من صيغة Bearer Token
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid authorization format. Use: Bearer ' 
      });
    }

    // استخراج التوكن
    const token = authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ 
        success: false,
        error: 'Token is missing' 
      });
    }

    // التحقق من صحة التوكن
    const user = await verifyUserToken(token);
    
    if (!user) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid or expired token' 
      });
    }

    // إضافة بيانات المستخدم إلى الطلب
    req.user = user;
    req.userId = user.id;
    req.userEmail = user.email;

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    
    return res.status(401).json({ 
      success: false,
      error: 'Authentication failed',
      message: error.message 
    });
  }
};

/**
 * Middleware اختياري للمصادقة (لا يرفض الطلب إذا لم يكن هناك توكن)
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const user = await verifyUserToken(token);
      
      if (user) {
        req.user = user;
        req.userId = user.id;
      }
    }
    
    next();
  } catch (error) {
    // لا نرفض الطلب، فقط نواصل بدون مستخدم
    next();
  }
};

module.exports = {
  authenticate,
  optionalAuth
};

