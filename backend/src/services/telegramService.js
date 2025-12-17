// ═══════════════════════════════════════════════════════════
// Telegram Service
// ═══════════════════════════════════════════════════════════
const { createBot } = require('../config/telegram');
const logger = require('../utils/logger');

/**
 * إرسال رسالة عبر البوت
 */
async function sendMessage(botToken, chatId, text, options = {}) {
  try {
    const bot = createBot(botToken);
    const result = await bot.sendMessage(chatId, text, options);
    return { success: true, messageId: result.message_id };
  } catch (error) {
    logger.error('Failed to send Telegram message:', error);
    throw new Error(`Failed to send message: ${error.message}`);
  }
}

/**
 * إرسال رسالة مع Markdown
 */
async function sendMarkdownMessage(botToken, chatId, text) {
  return sendMessage(botToken, chatId, text, { parse_mode: 'Markdown' });
}

/**
 * إرسال رسالة مع HTML
 */
async function sendHTMLMessage(botToken, chatId, text) {
  return sendMessage(botToken, chatId, text, { parse_mode: 'HTML' });
}

/**
 * الحصول على معلومات البوت
 */
async function getBotInfo(botToken) {
  try {
    const bot = createBot(botToken);
    return await bot.getMe();
  } catch (error) {
    logger.error('Failed to get bot info:', error);
    throw new Error(`Failed to get bot info: ${error.message}`);
  }
}

module.exports = {
  sendMessage,
  sendMarkdownMessage,
  sendHTMLMessage,
  getBotInfo
};

