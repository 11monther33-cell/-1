// ═══════════════════════════════════════════════════════════
// AI Service (Claude via OpenRouter)
// ═══════════════════════════════════════════════════════════
const { sendToAI, AI_CONFIG } = require('../config/openrouter');
const { supabase } = require('../config/supabase');
const logger = require('../utils/logger');

/**
 * الحصول على البرومبت النشط للبوت
 */
async function getActivePrompt(botId) {
  try {
    const { data, error } = await supabase
      .from('prompts')
      .select('*')
      .eq('bot_id', botId)
      .eq('is_active', true)
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    logger.error('Failed to get active prompt:', error);
    return null;
  }
}

/**
 * الحصول على سياق المحادثة (آخر N رسائل)
 */
async function getConversationContext(conversationId, maxMessages = null) {
  try {
    const limit = maxMessages || AI_CONFIG.maxContextMessages;
    
    const { data, error } = await supabase
      .from('messages')
      .select('role, content')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) throw error;
    return data || [];
  } catch (error) {
    logger.error('Failed to get conversation context:', error);
    return [];
  }
}

/**
 * توليد رد من الذكاء الاصطناعي
 */
async function generateAIResponse(botId, conversationId, userMessage) {
  try {
    // الحصول على البرومبت النشط
    const prompt = await getActivePrompt(botId);
    
    if (!prompt) {
      throw new Error('No active prompt found for this bot');
    }

    // الحصول على سياق المحادثة
    const contextMessages = await getConversationContext(conversationId);

    // بناء مصفوفة الرسائل
    const messages = [
      {
        role: 'system',
        content: prompt.system_prompt || 'You are a helpful customer support assistant.'
      },
      {
        role: 'system',
        content: prompt.content
      },
      ...contextMessages.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      {
        role: 'user',
        content: userMessage
      }
    ];

    // إرسال الطلب إلى Claude
    const aiResponse = await sendToAI(messages, {
      maxTokens: AI_CONFIG.maxTokens,
      temperature: AI_CONFIG.temperature
    });

    return {
      content: aiResponse.content,
      tokensUsed: aiResponse.usage?.total_tokens || 0,
      model: aiResponse.model
    };
  } catch (error) {
    logger.error('Failed to generate AI response:', error);
    throw error;
  }
}

/**
 * حفظ رسالة في قاعدة البيانات
 */
async function saveMessage(conversationId, role, content, tokensUsed = 0, modelUsed = null) {
  try {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        role,
        content,
        tokens_used: tokensUsed,
        model_used: modelUsed
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    logger.error('Failed to save message:', error);
    throw error;
  }
}

module.exports = {
  getActivePrompt,
  getConversationContext,
  generateAIResponse,
  saveMessage
};

