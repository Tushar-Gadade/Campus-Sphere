const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const prisma = require('../lib/prisma')
const { createError } = require('../middleware/errorHandler')
const { getJwtSecret } = require('../middleware/auth')

const SALT_ROUNDS = 10

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, getJwtSecret(), { expiresIn: '7d' })
}

function formatUser(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    suspended: user.suspended,
    createdAt: user.createdAt,
    profile: user.profile || null,
  }
}

async function register(req, res, next) {
  try {
    const { email, password, name } = req.body
    const normalizedEmail = email.trim().toLowerCase()

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
    if (existing) {
      return next(createError(409, 'CONFLICT', 'An account with this email already exists.'))
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: passwordHash,
        role: 'STUDENT',
        profile: {
          create: {
            name: name.trim(),
            skills: [],
          },
        },
      },
      include: { profile: true },
    })

    const token = signToken(user)
    return res.status(201).json({
      success: true,
      data: {
        token,
        user: formatUser(user),
      },
    })
  } catch (err) {
    return next(err)
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body
    const normalizedEmail = email.trim().toLowerCase()

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { profile: true },
    })

    if (!user) {
      return next(createError(401, 'UNAUTHORIZED', 'Invalid email or password.'))
    }

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      return next(createError(401, 'UNAUTHORIZED', 'Invalid email or password.'))
    }

    if (user.suspended) {
      return next(createError(403, 'FORBIDDEN', 'Your account has been suspended.'))
    }

    const token = signToken(user)
    return res.json({
      success: true,
      data: {
        token,
        user: formatUser(user),
      },
    })
  } catch (err) {
    return next(err)
  }
}

async function me(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { profile: true },
    })

    if (!user) {
      return next(createError(404, 'NOT_FOUND', 'User not found.'))
    }

    return res.json({
      success: true,
      data: formatUser(user),
    })
  } catch (err) {
    return next(err)
  }
}

module.exports = { register, login, me, formatUser }
