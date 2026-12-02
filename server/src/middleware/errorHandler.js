/**
 * Central error handler middleware.
 * Returns standard envelope: { success: false, status, message, error: { code, message, details? } }
 * Stack traces are hidden when NODE_ENV === 'production'.
 */
function errorHandler(err, req, res, _next) {
  const isProd = process.env.NODE_ENV === 'production'

  // Operational errors we threw intentionally
  if (err.isOperational) {
    const status = err.status || 400
    return res.status(status).json({
      success: false,
      status,
      message: err.message,
      error: {
        code: err.code || 'CLIENT_ERROR',
        message: err.message,
        ...(err.details && { details: err.details }),
      },
    })
  }

  // Malformed JSON payload
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      status: 400,
      message: 'Invalid JSON in request body.',
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid JSON in request body.',
      },
    })
  }

  // Prisma known request errors (unique constraint, foreign key, not found)
  if (err.code && typeof err.code === 'string' && err.code.startsWith('P')) {
    const status = err.code === 'P2002' ? 409 : err.code === 'P2025' ? 404 : 400
    const code = err.code === 'P2002' ? 'CONFLICT' : err.code === 'P2025' ? 'NOT_FOUND' : 'DATABASE_ERROR'
    const message =
      err.code === 'P2002'
        ? 'A record with this value already exists.'
        : err.code === 'P2025'
          ? 'Requested record was not found.'
          : !isProd
            ? err.message
            : 'A database error occurred.'

    return res.status(status).json({
      success: false,
      status,
      message,
      error: { code, message },
    })
  }

  // Unexpected programmer/system error
  console.error('[Unhandled Error]', err)
  return res.status(500).json({
    success: false,
    status: 500,
    message: 'An unexpected error occurred.',
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
      ...(!isProd && { stack: err.stack }),
    },
  })
}

/**
 * Helper to create a consistent operational error.
 * Usage: throw createError(401, 'UNAUTHORIZED', 'Token missing or invalid')
 */
function createError(status, code, message, details = null) {
  const err = new Error(message)
  err.isOperational = true
  err.status = status
  err.code = code
  if (details) err.details = details
  return err
}

module.exports = { errorHandler, createError }
