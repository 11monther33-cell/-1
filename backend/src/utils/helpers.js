// ═══════════════════════════════════════════════════════════
// Helper Functions
// ═══════════════════════════════════════════════════════════

/**
 * حساب عدد الصفحات
 */
function calculatePagination(page = 1, limit = 10, total) {
  const currentPage = parseInt(page) || 1;
  const pageSize = parseInt(limit) || 10;
  const totalPages = Math.ceil(total / pageSize);
  
  return {
    currentPage,
    pageSize,
    totalPages,
    total,
    hasNext: currentPage < totalPages,
    hasPrev: currentPage > 1
  };
}

/**
 * تنظيف البيانات الحساسة قبل الإرسال
 */
function sanitizeBotData(bot) {
  if (!bot) return null;
  
  const { bot_token, ...safeData } = bot;
  return safeData;
}

/**
 * تنسيق التاريخ
 */
function formatDate(date) {
  return new Date(date).toISOString();
}

/**
 * التحقق من صحة UUID
 */
function isValidUUID(uuid) {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

module.exports = {
  calculatePagination,
  sanitizeBotData,
  formatDate,
  isValidUUID
};

