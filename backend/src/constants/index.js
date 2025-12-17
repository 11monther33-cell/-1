// ═══════════════════════════════════════════════════════════
// Constants
// ═══════════════════════════════════════════════════════════

const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500
};

const MESSAGE_ROLES = {
  USER: 'user',
  ASSISTANT: 'assistant',
  SYSTEM: 'system'
};

const LOG_TYPES = {
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error'
};

const DEFAULT_PAGINATION = {
  PAGE: 1,
  LIMIT: 10,
  MAX_LIMIT: 100
};

module.exports = {
  HTTP_STATUS,
  MESSAGE_ROLES,
  LOG_TYPES,
  DEFAULT_PAGINATION
};

