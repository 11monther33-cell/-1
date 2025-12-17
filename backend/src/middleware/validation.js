// ═══════════════════════════════════════════════════════════
// Validation Middleware
// ═══════════════════════════════════════════════════════════
const { body, param, query, validationResult } = require('express-validator');

/**
 * معالج نتائج التحقق
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      errors: errors.array()
    });
  }
  next();
};

// ─────────────────────────────────────────────────────────
// Validation Rules
// ─────────────────────────────────────────────────────────

const validateBotToken = [
  body('bot_token')
    .notEmpty()
    .withMessage('Bot token is required')
    .isString()
    .withMessage('Bot token must be a string')
    .matches(/^\d+:[A-Za-z0-9_-]+$/)
    .withMessage('Invalid bot token format'),
  handleValidationErrors
];

const validateBotId = [
  param('id')
    .isUUID()
    .withMessage('Invalid bot ID format'),
  handleValidationErrors
];

const validatePrompt = [
  body('content')
    .notEmpty()
    .withMessage('Prompt content is required')
    .isString()
    .withMessage('Prompt content must be a string')
    .isLength({ min: 10, max: 5000 })
    .withMessage('Prompt content must be between 10 and 5000 characters'),
  body('system_prompt')
    .optional()
    .isString()
    .withMessage('System prompt must be a string')
    .isLength({ max: 1000 })
    .withMessage('System prompt must be less than 1000 characters'),
  handleValidationErrors
];

const validateConversationId = [
  param('id')
    .isUUID()
    .withMessage('Invalid conversation ID format'),
  handleValidationErrors
];

const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  handleValidationErrors
];

module.exports = {
  validateBotToken,
  validateBotId,
  validatePrompt,
  validateConversationId,
  validatePagination,
  handleValidationErrors
};

