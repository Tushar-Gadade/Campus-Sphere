const router = require('express').Router()
const { z } = require('zod')
const { getUserProfile, updateUserProfile } = require('../controllers/userController')
const { verifyToken } = require('../middleware/auth')
const { validate } = require('../lib/validate')

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80).optional(),
  department: z.string().trim().max(100).nullable().optional(),
  year: z.coerce.number().int().min(1).max(6).nullable().optional(),
  bio: z.string().trim().max(500).nullable().optional(),
  skills: z.array(z.string().trim().max(40)).max(15).optional(),
  avatarUrl: z
    .string()
    .trim()
    .refine((val) => !val || /^https?:\/\//i.test(val), 'Avatar URL must be a valid http(s) URL.')
    .nullable()
    .optional(),
})

router.get('/:id', getUserProfile)
router.put('/:id', verifyToken, validate(updateProfileSchema), updateUserProfile)

module.exports = router
