// ═══════════════════════════════════════════════════════════
// Auth Routes (للتحقق من المصادقة فقط)
// ═══════════════════════════════════════════════════════════
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');

/**
 * GET /api/auth/me - الحصول على بيانات المستخدم الحالي
 */
router.get('/me', authenticate, async (req, res) => {
  res.json({
    success: true,
    data: {
      id: req.user.id,
      email: req.user.email,
      created_at: req.user.created_at
    }
  });
});

module.exports = router;

