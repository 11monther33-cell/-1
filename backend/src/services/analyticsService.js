// ═══════════════════════════════════════════════════════════
// Analytics Service
// ═══════════════════════════════════════════════════════════
const { supabase } = require('../config/supabase');
const logger = require('../utils/logger');

/**
 * تحديث الإحصائيات اليومية
 */
async function updateDailyAnalytics(botId, tokensUsed = 0) {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    // التحقق من وجود سجل اليوم
    const { data: existing } = await supabase
      .from('analytics')
      .select('*')
      .eq('bot_id', botId)
      .eq('date', today)
      .single();

    if (existing) {
      // تحديث السجل الموجود
      const { data, error } = await supabase
        .from('analytics')
        .update({
          total_messages: existing.total_messages + 1,
          total_tokens: existing.total_tokens + tokensUsed
        })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } else {
      // إنشاء سجل جديد
      const { data, error } = await supabase
        .from('analytics')
        .insert({
          bot_id: botId,
          date: today,
          total_messages: 1,
          total_tokens: tokensUsed,
          unique_users: 0,
          total_conversations: 0
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  } catch (error) {
    logger.error('Failed to update analytics:', error);
    // لا نرمي خطأ هنا لأن الإحصائيات ليست حرجة
  }
}

/**
 * الحصول على إحصائيات البوت
 */
async function getBotAnalytics(botId, days = 30) {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const { data, error } = await supabase
      .from('analytics')
      .select('*')
      .eq('bot_id', botId)
      .gte('date', startDate.toISOString().split('T')[0])
      .order('date', { ascending: true });

    if (error) throw error;

    // حساب الإجماليات
    const totals = data.reduce((acc, day) => ({
      totalMessages: acc.totalMessages + day.total_messages,
      totalTokens: acc.totalTokens + day.total_tokens,
      totalConversations: acc.totalConversations + day.total_conversations,
      uniqueUsers: Math.max(acc.uniqueUsers, day.unique_users)
    }), {
      totalMessages: 0,
      totalTokens: 0,
      totalConversations: 0,
      uniqueUsers: 0
    });

    return {
      daily: data,
      totals
    };
  } catch (error) {
    logger.error('Failed to get analytics:', error);
    throw error;
  }
}

/**
 * تحديث عدد المستخدمين الفريدين
 */
async function updateUniqueUsers(botId) {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    // حساب عدد المستخدمين الفريدين لهذا البوت
    const { data: conversations, error } = await supabase
      .from('conversations')
      .select('telegram_user_id')
      .eq('bot_id', botId);

    if (error) throw error;

    const uniqueUsers = new Set(conversations.map(c => c.telegram_user_id)).size;

    // تحديث الإحصائيات
    const { data: existing } = await supabase
      .from('analytics')
      .select('*')
      .eq('bot_id', botId)
      .eq('date', today)
      .single();

    if (existing) {
      await supabase
        .from('analytics')
        .update({ unique_users: uniqueUsers })
        .eq('id', existing.id);
    }

    return uniqueUsers;
  } catch (error) {
    logger.error('Failed to update unique users:', error);
  }
}

module.exports = {
  updateDailyAnalytics,
  getBotAnalytics,
  updateUniqueUsers
};

