// ═══════════════════════════════════════════════════════════
// Prompts Routes
// ═══════════════════════════════════════════════════════════
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { validatePrompt, validateBotId } = require('../middleware/validation');
const { supabase } = require('../config/supabase');
const logger = require('../utils/logger');

/**
 * GET /api/bots/:botId/prompts - الحصول على جميع البرومبتات
 */
router.get('/:botId/prompts', authenticate, validateBotId, async (req, res, next) => {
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

    const { data: prompts, error } = await supabase
      .from('prompts')
      .select('*')
      .eq('bot_id', req.params.botId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({
      success: true,
      data: prompts
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/bots/:botId/prompts - إنشاء برومبت جديد
 */
router.post('/:botId/prompts', authenticate, validateBotId, validatePrompt, async (req, res, next) => {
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

    const { content, system_prompt } = req.body;

    // إذا كان البرومبت الجديد نشط، نعطل الباقي
    let isActive = req.body.is_active || false;
    
    if (isActive) {
      await supabase
        .from('prompts')
        .update({ is_active: false })
        .eq('bot_id', req.params.botId)
        .eq('is_active', true);
    }

    // الحصول على آخر رقم إصدار
    const { data: lastPrompt } = await supabase
      .from('prompts')
      .select('version')
      .eq('bot_id', req.params.botId)
      .order('version', { ascending: false })
      .limit(1)
      .single();

    const version = lastPrompt ? lastPrompt.version + 1 : 1;

    // إنشاء البرومبت
    const { data: prompt, error } = await supabase
      .from('prompts')
      .insert({
        bot_id: req.params.botId,
        content,
        system_prompt: system_prompt || 'You are a helpful customer support assistant.',
        is_active: isActive,
        version
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      success: true,
      data: prompt
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/prompts/:id - تحديث البرومبت
 */
router.put('/:id', authenticate, validatePrompt, async (req, res, next) => {
  try {
    const { content, system_prompt, is_active } = req.body;

    // الحصول على البرومبت والتحقق من الملكية
    const { data: prompt, error: fetchError } = await supabase
      .from('prompts')
      .select(`
        *,
        bots!inner(user_id)
      `)
      .eq('id', req.params.id)
      .single();

    if (fetchError) throw fetchError;
    if (!prompt || prompt.bots.user_id !== req.userId) {
      return res.status(404).json({
        success: false,
        error: 'Prompt not found'
      });
    }

    // إذا كان البرومبت سيصبح نشطاً، نعطل الباقي
    if (is_active === true) {
      await supabase
        .from('prompts')
        .update({ is_active: false })
        .eq('bot_id', prompt.bot_id)
        .eq('is_active', true)
        .neq('id', req.params.id);
    }

    // تحديث البرومبت
    const updates = {};
    if (content) updates.content = content;
    if (system_prompt !== undefined) updates.system_prompt = system_prompt;
    if (typeof is_active === 'boolean') updates.is_active = is_active;

    const { data: updatedPrompt, error } = await supabase
      .from('prompts')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      data: updatedPrompt
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/prompts/:id - حذف البرومبت
 */
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    // التحقق من الملكية
    const { data: prompt, error: fetchError } = await supabase
      .from('prompts')
      .select(`
        *,
        bots!inner(user_id)
      `)
      .eq('id', req.params.id)
      .single();

    if (fetchError) throw fetchError;
    if (!prompt || prompt.bots.user_id !== req.userId) {
      return res.status(404).json({
        success: false,
        error: 'Prompt not found'
      });
    }

    // حذف البرومبت
    const { error } = await supabase
      .from('prompts')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;

    res.json({
      success: true,
      message: 'Prompt deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

