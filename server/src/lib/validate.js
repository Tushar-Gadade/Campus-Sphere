/**
 * Zod validation middleware and error formatter.
 * Works cleanly with Zod v4 (issues array).
 */
const { createError } = require('../middleware/errorHandler')

function formatZodIssues(issues = []) {
  const details = {}
  for (const issue of issues) {
    const key = issue.path && issue.path.length > 0 ? issue.path.join('.') : '_root'
    if (!details[key]) {
      details[key] = issue.message
    }
  }
  return details
}

/**
 * Express middleware factory for validating req.body (or query/params).
 * Replaces req[source] with parsed data on success.
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source])
    if (!result.success) {
      const details = formatZodIssues(result.error.issues)
      const firstMsg = Object.values(details)[0] || 'Validation failed'
      return next(createError(400, 'VALIDATION_ERROR', firstMsg, details))
    }
    if (source === 'body') {
      req.body = result.data
    } else {
      req.validated = req.validated || {}
      req.validated[source] = result.data
    }
    return next()
  }
}

module.exports = { validate, formatZodIssues }
