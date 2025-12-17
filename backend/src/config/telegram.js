// ═══════════════════════════════════════════════════════════
// Telegram Bot Configuration
// ═══════════════════════════════════════════════════════════
const TelegramBot = require('node-telegram-bot-api');

/**
 * إنشاء بوت تليجرام جديد
 * @param {string} token - توكن البوت
 * @returns {TelegramBot}
 */
function createBot(token) {
  return new TelegramBot(token, { polling: false });
}

/**
 * التحقق من صحة توكن البوت
 * @param {string} token 
 * @returns {Promise} - معلومات البوت
 */
async function validateBotToken(token) {
  try {
    const bot = createBot(token);
    const botInfo = await bot.getMe();
    return {
      valid: true,
      id: botInfo.id,
      username: botInfo.username,
      first_name: botInfo.first_name,
      can_join_groups: botInfo.can_join_groups,
      can_read_all_group_messages: botInfo.can_read_all_group_messages
    };
  } catch (error) {
    return {
      valid: false,
      error: error.message
    };
  }
}

/**
 * إعداد Webhook للبوت
 * @param {string} token 
 * @param {string} webhookUrl 
 * @returns {Promise}
 */
async function setupWebhook(token, webhookUrl) {
  try {
    const bot = createBot(token);
    await bot.setWebHook(webhookUrl);
    return true;
  } catch (error) {
    console.error('Webhook setup error:', error);
    return false;
  }
}

/**
 * حذف Webhook للبوت
 * @param {string} token 
 * @returns {Promise}
 */
async function deleteWebhook(token) {
  try {
    const bot = createBot(token);
    await bot.deleteWebHook();
    return true;
  } catch (error) {
    console.error('Webhook deletion error:', error);
    return false;
  }
}

module.exports = {
  createBot,
  validateBotToken,
  setupWebhook,
  deleteWebhook
};

