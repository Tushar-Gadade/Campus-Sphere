const rateLimit = require('express-rate-limit')

/**
 * Rate limiter for authentication endpoints (20 requests per 15 minutes per IP).
 * Skipped during automated test runs to keep test suites deterministic.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    status: 429,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many authentication attempts. Please try again in 15 minutes.',
    },
  },
})

module.exports = { authLimiter }
