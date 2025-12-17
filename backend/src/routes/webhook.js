// ═══════════════════════════════════════════════════════════
// Telegram Webhook Route
// ═══════════════════════════════════════════════════════════
const express = require('express');
const router = express.Router();
const { supabase } = require('../config/supabase');
const { createBot } = require('../config/telegram');
const { sendMessage } = require('../services/telegramService');
const { generateAIResponse, saveMessage } = require('../services/aiService');
const { updateDailyAnalytics } = require('../services/analyticsService');
const { logError, logInfo } = require('../services/logService');
const { webhookLimiter } = require('../middleware/rateLimiter');
const logger = require('../utils/logger');

/**
 * POST /api/webhook/:botToken - Webhook endpoint للتليجرام
 */
router.post('/:botToken', webhookLimiter, async (req, res) => {
  // الرد الفوري للتليجرام
  res.status(200).send('OK');

  try {
    const { botToken } = req.params;
    const update = req.body;

    // التحقق من وجود البوت
    const { data: bot, error: botError } = await supabase
      .from('bots')
      .select('*')
      .eq('bot_token', botToken)
      .eq('is_active', true)
      .single();

    if (botError || !bot) {
      logger.error(`Bot not found or inactive: ${botToken}`);
      return;
    }

    // معالجة الرسائل فقط
    if (!update.message || !update.message.text) {
      return;
    }

    const message = update.message;
    const chatId = message.chat.id;
    const userId = message.from.id;
    const userMessage = message.text;
    const username = message.from.username;
    const firstName = message.from.first_name;
    const lastName = message.from.last_name;

    logger.info(`Received message from user ${userId} in bot ${bot.id}`);

    // البحث عن محادثة موجودة أو إنشاء جديدة
    let { data: conversation, error: convError } = await supabase
      .from('conversations')
      .select('*')
      .eq('bot_id', bot.id)
      .eq('telegram_user_id', userId)
      .eq('is_archived', false)
      .single();

    if (convError && convError.code === 'PGRST116') {
      // لا توجد محادثة، إنشاء جديدة
      const { data: newConversation, error: createError } = await supabase
        .from('conversations')
        .insert({
          bot_id: bot.id,
          telegram_user_id: userId,
          telegram_username: username,
          telegram_first_name: firstName,
          telegram_last_name: lastName
        })
        .select()
        .single();

      if (createError) {
        logger.error('Failed to create conversation:', createError);
        return;
      }

      conversation = newConversation;
    } else if (convError) {
      logger.error('Failed to get conversation:', convError);
      return;
    }

    // تحديث معلومات المستخدم
    await supabase
      .from('conversations')
      .update({
        telegram_username: username,
        telegram_first_name: firstName,
        telegram_last_name: lastName
      })
      .eq('id', conversation.id);

    // حفظ رسالة المستخدم
    await saveMessage(conversation.id, 'user', userMessage);

    try {
      // توليد رد من الذكاء الاصطناعي
      const aiResponse = await generateAIResponse(
        bot.id,
        conversation.id,
        userMessage
      );

      // حفظ رد الذكاء الاصطناعي
      await saveMessage(
        conversation.id,
        'assistant',
        aiResponse.content,
        aiResponse.tokensUsed,
        aiResponse.model
      );

      // إرسال الرد للمستخدم
      await sendMessage(botToken, chatId, aiResponse.content);

      // تحديث الإحصائيات
      await updateDailyAnalytics(bot.id, aiResponse.tokensUsed);

      logInfo(bot.id, `Message processed successfully for user ${userId}`);
    } catch (aiError) {
      logger.error('AI processing error:', aiError);
      
      // إرسال رسالة خطأ للمستخدم
      const errorMessage = 'عذراً، حدث خطأ أثناء معالجة رسالتك. يرجى المحاولة مرة أخرى لاحقاً.';
      await sendMessage(botToken, chatId, errorMessage);
      
      logError(bot.id, `AI processing failed: ${aiError.message}`, {
        userId,
        conversationId: conversation.id
      });
    }
  } catch (error) {
    logger.error('Webhook processing error:', error);
  }
});

module.exports = router;

