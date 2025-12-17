// ═══════════════════════════════════════════════════════════
// Bots Routes
// ═══════════════════════════════════════════════════════════
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { validateBotToken, validateBotId, validatePagination } = require('../middleware/validation');
const { supabase } = require('../config/supabase');
const { validateBotToken: validateTelegramToken, setupWebhook, deleteWebhook } = require('../config/telegram');
const { sanitizeBotData } = require('../utils/helpers');
const { calculatePagination } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * GET /api/bots - الحصول على جميع البوتات
 */
router.get('/', authenticate, validatePagination, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const { data: bots, error, count } = await supabase
      .from('bots')
      .select('*', { count: 'exact' })
      .eq('user_id', req.userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    const pagination = calculatePagination(page, limit, count);

    res.json({
      success: true,
      data: bots.map(sanitizeBotData),
      pagination
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/bots/:id - الحصول على بوت محدد
 */
router.get('/:id', authenticate, validateBotId, async (req, res, next) => {
  try {
    const { data: bot, error } = await supabase
      .from('bots')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.userId)
      .single();

    if (error) throw error;
    if (!bot) {
      return res.status(404).json({
        success: false,
        error: 'Bot not found'
      });
    }

    res.json({
      success: true,
      data: sanitizeBotData(bot)
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/bots - إنشاء بوت جديد
 */
router.post('/', authenticate, validateBotToken, async (req, res, next) => {
  try {
    const { bot_token } = req.body;

    // التحقق من صحة التوكن
    const validation = await validateTelegramToken(bot_token);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: 'Invalid bot token',
        message: validation.error
      });
    }

    // التحقق من عدم وجود البوت مسبقاً
    const { data: existing } = await supabase
      .from('bots')
      .select('id')
      .eq('bot_token', bot_token)
      .single();

    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'Bot already exists'
      });
    }

    // إنشاء البوت
    const webhookUrl = `${process.env.WEBHOOK_BASE_URL}/api/webhook/${bot_token}`;
    
    const { data: bot, error } = await supabase
      .from('bots')
      .insert({
        user_id: req.userId,
        bot_token,
        bot_username: validation.username,
        bot_name: validation.first_name,
        webhook_url: webhookUrl,
        is_active: false
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      success: true,
      data: sanitizeBotData(bot)
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/bots/:id - تحديث البوت
 */
router.put('/:id', authenticate, validateBotId, async (req, res, next) => {
  try {
    const { is_active } = req.body;

    // التحقق من ملكية البوت
    const { data: bot, error: fetchError } = await supabase
      .from('bots')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.userId)
      .single();

    if (fetchError) throw fetchError;
    if (!bot) {
      return res.status(404).json({
        success: false,
        error: 'Bot not found'
      });
    }

    // تحديث حالة البوت
    const updates = {};
    if (typeof is_active === 'boolean') {
      updates.is_active = is_active;
      
      // إعداد أو حذف Webhook
      if (is_active) {
        await setupWebhook(bot.bot_token, bot.webhook_url);
        logger.info(`Webhook setup for bot ${bot.id}`);
      } else {
        await deleteWebhook(bot.bot_token);
        logger.info(`Webhook deleted for bot ${bot.id}`);
      }
    }

    const { data: updatedBot, error } = await supabase
      .from('bots')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      data: sanitizeBotData(updatedBot)
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/bots/:id - حذف البوت
 */
router.delete('/:id', authenticate, validateBotId, async (req, res, next) => {
  try {
    // التحقق من ملكية البوت
    const { data: bot, error: fetchError } = await supabase
      .from('bots')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.userId)
      .single();

    if (fetchError) throw fetchError;
    if (!bot) {
      return res.status(404).json({
        success: false,
        error: 'Bot not found'
      });
    }

    // حذف Webhook
    await deleteWebhook(bot.bot_token);

    // حذف البوت (سيحذف تلقائياً البرومبتات والمحادثات بسبب CASCADE)
    const { error } = await supabase
      .from('bots')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;

    res.json({
      success: true,
      message: 'Bot deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

