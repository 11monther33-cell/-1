// ═══════════════════════════════════════════════════════════
// OpenRouter (Claude AI) Configuration
// ═══════════════════════════════════════════════════════════
const axios = require('axios');

// التحقق من وجود API Key
if (!process.env.OPENROUTER_API_KEY) {
  throw new Error('Missing OPENROUTER_API_KEY environment variable');
}

// ─────────────────────────────────────────────────────────
// Client Configuration
// ─────────────────────────────────────────────────────────
const openRouterClient = axios.create({
  baseURL: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
  headers: {
    'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': process.env.WEBHOOK_BASE_URL || 'http://localhost:3000',
    'X-Title': 'Telegram AI Support Bot Platform'
  },
  timeout: 30000 // 30 ثانية timeout
});

// ─────────────────────────────────────────────────────────
// Configuration Constants
// ─────────────────────────────────────────────────────────
const AI_CONFIG = {
  model: process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-sonnet',
  maxTokens: parseInt(process.env.AI_MAX_TOKENS) || 1000,
  temperature: parseFloat(process.env.AI_TEMPERATURE) || 0.7,
  maxContextMessages: parseInt(process.env.AI_MAX_CONTEXT_MESSAGES) || 10,
};

// ─────────────────────────────────────────────────────────
// Helper Function
// ─────────────────────────────────────────────────────────

/**
 * إرسال طلب إلى Claude AI
 * @param {Array} messages - مصفوفة الرسائل
 * @param {Object} options - خيارات إضافية
 * @returns {Promise} - استجابة الذكاء الاصطناعي
 */
async function sendToAI(messages, options = {}) {
  try {
    const response = await openRouterClient.post('/chat/completions', {
      model: options.model || AI_CONFIG.model,
      messages: messages,
      max_tokens: options.maxTokens || AI_CONFIG.maxTokens,
      temperature: options.temperature || AI_CONFIG.temperature,
    });

    return {
      content: response.data.choices[0].message.content,
      usage: response.data.usage,
      model: response.data.model
    };
  } catch (error) {
    console.error('OpenRouter API Error:', error.response?.data || error.message);
    throw new Error('Failed to generate AI response');
  }
}

module.exports = {
  openRouterClient,
  AI_CONFIG,
  sendToAI
};

