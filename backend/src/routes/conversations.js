// ═══════════════════════════════════════════════════════════
// Conversations Routes
// ═══════════════════════════════════════════════════════════
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { validateBotId, validateConversationId, validatePagination } = require('../middleware/validation');
const { supabase } = require('../config/supabase');
const { calculatePagination } = require('../utils/helpers');

/**
 * GET /api/bots/:botId/conversations - الحصول على جميع المحادثات
 */
router.get('/:botId/conversations', authenticate, validateBotId, validatePagination, async (req, res, next) => {
  try {
    // التحقق من ملكية البوت
    const { data: bot } = await supabase
      .from('bots')
      .select('id')
      .eq('id', req.params.botId)
      .eq('user_id', req.userId)
      .single();

    if (!bot) {
      return res.status(404).json({
        success: false,
        error: 'Bot not found'
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const { data: conversations, error, count } = await supabase
      .from('conversations')
      .select('*', { count: 'exact' })
      .eq('bot_id', req.params.botId)
      .eq('is_archived', false)
      .order('last_message_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    const pagination = calculatePagination(page, limit, count);

    res.json({
      success: true,
      data: conversations,
      pagination
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/conversations/:id - الحصول على محادثة محددة
 */
router.get('/:id', authenticate, validateConversationId, async (req, res, next) => {
  try {
    // التحقق من الملكية
    const { data: conversation, error } = await supabase
      .from('conversations')
      .select(`
        *,
        bots!inner(user_id)
      `)
      .eq('id', req.params.id)
      .single();

    if (error) throw error;
    if (!conversation || conversation.bots.user_id !== req.userId) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      });
    }

    // الحصول على الرسائل
    const { data: messages, error: messagesError } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', req.params.id)
      .order('created_at', { ascending: true });

    if (messagesError) throw messagesError;

    res.json({
      success: true,
      data: {
        ...conversation,
        messages: messages || []
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/conversations/:id/archive - أرشفة المحادثة
 */
router.post('/:id/archive', authenticate, validateConversationId, async (req, res, next) => {
  try {
    // التحقق من الملكية
    const { data: conversation, error: fetchError } = await supabase
      .from('conversations')
      .select(`
        *,
        bots!inner(user_id)
      `)
      .eq('id', req.params.id)
      .single();

    if (fetchError) throw fetchError;
    if (!conversation || conversation.bots.user_id !== req.userId) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      });
    }

    // أرشفة المحادثة
    const { data: archived, error } = await supabase
      .from('conversations')
      .update({ is_archived: true })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      data: archived
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

