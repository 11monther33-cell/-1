// ═══════════════════════════════════════════════════════════
// Log Service
// ═══════════════════════════════════════════════════════════
const { supabase } = require('../config/supabase');
const { LOG_TYPES } = require('../constants');
const logger = require('../utils/logger');

/**
 * حفظ سجل في قاعدة البيانات
 */
async function logEvent(botId, logType, message, metadata = null) {
  try {
    const { error } = await supabase
      .from('bot_logs')
      .insert({
        bot_id: botId,
        log_type: logType,
        message,
        metadata: metadata ? JSON.stringify(metadata) : null
      });

    if (error) {
      logger.error('Failed to save log to database:', error);
    }
  } catch (error) {
    logger.error('Log service error:', error);
  }
}

/**
 * حفظ سجل معلومات
 */
async function logInfo(botId, message, metadata = null) {
  return logEvent(botId, LOG_TYPES.INFO, message, metadata);
}

/**
 * حفظ سجل تحذير
 */
async function logWarning(botId, message, metadata = null) {
  return logEvent(botId, LOG_TYPES.WARNING, message, metadata);
}

/**
 * حفظ سجل خطأ
 */
async function logError(botId, message, metadata = null) {
  return logEvent(botId, LOG_TYPES.ERROR, message, metadata);
}

/**
 * الحصول على السجلات
 */
async function getLogs(botId, limit = 100) {
  try {
    const { data, error } = await supabase
      .from('bot_logs')
      .select('*')
      .eq('bot_id', botId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  } catch (error) {
    logger.error('Failed to get logs:', error);
    throw error;
  }
}

module.exports = {
  logEvent,
  logInfo,
  logWarning,
  logError,
  getLogs
};

