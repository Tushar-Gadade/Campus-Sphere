const router = require('express').Router()
const { z } = require('zod')
const { register, login, me } = require('../controllers/authController')
const { verifyToken } = require('../middleware/auth')
const { authLimiter } = require('../middleware/rateLimiter')
const { validate } = require('../lib/validate')

const registerSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters long.'),
  name: z.string().trim().min(2, 'Name must be at least 2 characters long.').max(80),
})

const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
})

router.post('/register', authLimiter, validate(registerSchema), register)
router.post('/login', authLimiter, validate(loginSchema), login)
router.get('/me', verifyToken, me)

module.exports = router
