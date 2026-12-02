const jwt = require('jsonwebtoken')
const prisma = require('../lib/prisma')
const { createError } = require('./errorHandler')

function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.')
  }
  return secret
}

/**
 * verifyToken — reads Authorization: Bearer <token>, verifies JWT,
 * ensures user exists and is not suspended, and attaches { id, role, email } to req.user.
 */
async function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(createError(401, 'UNAUTHORIZED', 'Authentication token is missing.'))
    }

    const token = authHeader.slice(7).trim()
    if (!token) {
      return next(createError(401, 'UNAUTHORIZED', 'Authentication token is missing.'))
    }

    let decoded
    try {
      decoded = jwt.verify(token, getJwtSecret())
    } catch {
      return next(createError(401, 'UNAUTHORIZED', 'Invalid or expired authentication token.'))
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true, suspended: true },
    })

    if (!user) {
      return next(createError(401, 'UNAUTHORIZED', 'User account no longer exists.'))
    }

    if (user.suspended) {
      return next(createError(403, 'FORBIDDEN', 'Your account has been suspended.'))
    }

    req.user = { id: user.id, email: user.email, role: user.role }
    return next()
  } catch (err) {
    return next(err)
  }
}

/**
 * optionalAuth — attaches req.user if a valid Bearer token is present, otherwise continues.
 */
async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next()
  }
  try {
    const token = authHeader.slice(7).trim()
    const decoded = jwt.verify(token, getJwtSecret())
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true, suspended: true },
    })
    if (user && !user.suspended) {
      req.user = { id: user.id, email: user.email, role: user.role }
    }
  } catch {
    // Ignore invalid optional token
  }
  return next()
}

/**
 * requireRole — checks req.user.role against allowed roles.
 * Must be used after verifyToken.
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(createError(401, 'UNAUTHORIZED', 'Authentication required.'))
    }
    if (!roles.includes(req.user.role)) {
      return next(createError(403, 'FORBIDDEN', 'You do not have permission to perform this action.'))
    }
    return next()
  }
}

module.exports = { verifyToken, optionalAuth, requireRole, getJwtSecret }
